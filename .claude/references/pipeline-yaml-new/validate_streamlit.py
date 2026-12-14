#!/usr/bin/env python3
"""Static validation of Streamlit apps under snowflake/streamlit/.

Layout (DEV names are committed; the CD pipelines convert them):
    snowflake/streamlit/<database>/<schema>/<stage>/<app>/
        snowflake.yml, <main_file>, environment.yml, [pages/, ...],
        [grants.uat.sql], [grants.prod.sql]   (real UAT / PROD names, optional)

Usage:
    python scripts/validate_streamlit.py --changed-files changed.txt
    python scripts/validate_streamlit.py --all

No Snowflake connection is needed. Exit code 1 when any error is found.
"""
import argparse
import ast
import fnmatch
import os
import re
import sys

try:
    import yaml
except ImportError:
    print("##vso[task.logissue type=error]PyYAML is required (pip install pyyaml)")
    sys.exit(2)

ROOT = "snowflake/streamlit"
TARGET = "DEV"
NAME_RE = re.compile(r"^[a-z][a-z0-9_]{0,99}$")
ALLOWED_EXT = {".py", ".yml", ".yaml", ".txt", ".md", ".json", ".csv", ".toml",
               ".png", ".jpg", ".jpeg", ".svg", ".ico", ".sql"}
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".svg", ".ico"}
GRANT_FILES = {"grants.uat.sql": "uat", "grants.prod.sql": "prod"}
FORBIDDEN_FILES = re.compile(r"(\.p8|\.pem|\.key|\.pfx|\.env)$|^secrets\.toml$", re.I)
MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_APP_BYTES = 20 * 1024 * 1024
PIN_RE = re.compile(r"^[A-Za-z0-9_.\-]+=[0-9][A-Za-z0-9_.\-*]*$")
SECRET_PATTERNS = [
    re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
    re.compile(r"(?i)\b(password|passwd|pwd|secret|api[_-]?key|token)\b['\"]?\s*[:=]\s*['\"][^'\"\s]{6,}['\"]"),
    re.compile(r"AKIA[0-9A-Z]{16}"),
]
ENV_LITERALS = re.compile(r"(?i)devsnowflakeacct|snowflakecomputing\.com|(?<![A-Za-z0-9])(dev|uat|prod)(?![A-Za-z0-9])")
MODULE_TO_PACKAGE = {"sklearn": "scikit-learn", "PIL": "pillow", "yaml": "pyyaml",
                     "cv2": "opencv", "dateutil": "python-dateutil", "bs4": "beautifulsoup4"}
GRANT_RE = re.compile(
    r"^GRANT\s+[A-Z ,]+\s+ON\s+STREAMLIT\s+([A-Za-z0-9_$.\"]+)\s+TO\s+ROLE\s+[A-Za-z0-9_$\"]+$", re.I)

errors, warnings = [], []


def err(path, msg):
    errors.append(f"{path}: {msg}")
    print(f"##vso[task.logissue type=error]{path}: {msg}")


def warn(path, msg):
    warnings.append(f"{path}: {msg}")
    print(f"##vso[task.logissue type=warning]{path}: {msg}")


def token_re(word):
    return re.compile(rf"(?<![A-Za-z0-9]){word}(?![A-Za-z0-9])", re.I)


def literal_re():
    if TARGET == "DEV":
        return ENV_LITERALS
    others = [w for w in ("dev", "uat", "prod") if w != TARGET.lower()]
    return re.compile(r"(?i)devsnowflakeacct|(?<![A-Za-z0-9])(" + "|".join(others) + r")(?![A-Za-z0-9])")


def read(path):
    with open(path, "r", encoding="utf-8-sig", errors="replace") as fh:
        return fh.read()


def find_apps_from_changes(changed):
    """Map changed files to app directories; report files that sit outside a valid app path."""
    apps, deleted = set(), set()
    for f in changed:
        f = f.replace("\\", "/").strip()
        if not f.startswith(ROOT + "/"):
            continue
        parts = f[len(ROOT) + 1:].split("/")
        if len(parts) < 5:
            err(f, f"file must be inside {ROOT}/<database>/<schema>/<stage>/<app>/")
            continue
        app_dir = "/".join([ROOT] + parts[:4])
        (apps if os.path.isdir(app_dir) else deleted).add(app_dir)
    return sorted(apps), sorted(deleted)


def find_all_apps():
    return find_apps_from_root()


def check_environment_yml(app):
    path = f"{app}/environment.yml"
    if not os.path.isfile(path):
        err(path, "environment.yml is missing")
        return set()
    try:
        env = yaml.safe_load(read(path)) or {}
    except yaml.YAMLError as e:
        err(path, f"invalid YAML: {e}")
        return set()
    if (env.get("channels") or []) != ["snowflake"]:
        err(path, "channels must be exactly ['snowflake'] (no conda-forge/defaults)")
    packages = set()
    saw_python = saw_streamlit = False
    for dep in env.get("dependencies") or []:
        if isinstance(dep, dict):
            err(path, "pip dependencies are not supported in Streamlit in Snowflake")
            continue
        dep = str(dep).strip()
        if not PIN_RE.match(dep):
            err(path, f"dependency '{dep}' must be pinned as name=version")
            continue
        name = dep.split("=")[0].lower()
        packages.add(name)
        saw_python |= name == "python"
        saw_streamlit |= name == "streamlit"
    if not saw_python:
        err(path, "python version must be pinned (python=x.y)")
    if not saw_streamlit:
        err(path, "streamlit must be listed in dependencies")
    return packages


def local_module_names(app):
    names = set()
    for entry in os.listdir(app):
        full = os.path.join(app, entry)
        names.add(os.path.splitext(entry)[0] if os.path.isfile(full) else entry)
    return names


def check_python(app, packages):
    stdlib = getattr(sys, "stdlib_module_names", set())
    literals = literal_re()
    local = local_module_names(app)
    for dirpath, _, files in os.walk(app):
        for name in files:
            if not name.endswith(".py"):
                continue
            path = os.path.join(dirpath, name).replace("\\", "/")
            src = read(path)
            try:
                tree = ast.parse(src, filename=path)
            except SyntaxError as e:
                err(path, f"syntax error line {e.lineno}: {e.msg}")
                continue
            for node in ast.walk(tree):
                if isinstance(node, ast.Constant) and isinstance(node.value, str) and literals.search(node.value):
                    err(path, f"line {node.lineno}: hard-coded environment/account string; read it from the session instead")
            for node in ast.walk(tree):
                mods = []
                if isinstance(node, ast.Import):
                    mods = [a.name for a in node.names]
                elif isinstance(node, ast.ImportFrom) and node.level == 0 and node.module:
                    mods = [node.module]
                for mod in mods:
                    top = mod.split(".")[0]
                    if top in stdlib or top in local or top in ("streamlit", "snowflake", "_snowflake"):
                        continue
                    pkg = MODULE_TO_PACKAGE.get(top, top).lower()
                    if pkg not in packages and pkg.replace("_", "-") not in packages:
                        err(path, f"line {node.lineno}: import '{top}' is not listed in environment.yml")


def check_secrets_and_files(app):
    total = 0
    for dirpath, _, files in os.walk(app):
        for name in files:
            path = os.path.join(dirpath, name).replace("\\", "/")
            ext = os.path.splitext(name)[1].lower()
            size = os.path.getsize(path)
            total += size
            if FORBIDDEN_FILES.search(name):
                err(path, "secret/key file must not be committed (use Snowflake SECRETS)")
                continue
            if ext not in ALLOWED_EXT:
                err(path, f"file type '{ext}' is not allowed in a Streamlit app")
            if ext == ".sql" and name not in GRANT_FILES:
                err(path, "only grants.uat.sql and grants.prod.sql are allowed as .sql files")
            if size > MAX_FILE_BYTES:
                err(path, f"file exceeds {MAX_FILE_BYTES // (1024 * 1024)} MB")
            if ext in IMAGE_EXT:
                continue
            text = read(path)
            for pat in SECRET_PATTERNS:
                if pat.search(text):
                    err(path, "possible secret/credential found")
                    break
    if total > MAX_APP_BYTES:
        err(app, f"app exceeds {MAX_APP_BYTES // (1024 * 1024)} MB")


def check_grants(app, database, schema, name):
    for fname, env in GRANT_FILES.items():
        if TARGET != "DEV" and env != TARGET.lower():
            continue
        path = f"{app}/{fname}"
        if not os.path.isfile(path):
            continue
        expected_db = re.sub(r"(?<![A-Za-z0-9])dev(?![A-Za-z0-9])", env, database) if TARGET == "DEV" else database
        expected_obj = f"{expected_db}.{schema}.{name}".lower()
        forbidden = [w for w in ("dev", "uat", "prod") if w != env]
        text = re.sub(r"--[^\n]*", "", read(path))
        statements = [s.strip() for s in text.split(";") if s.strip()]
        if not statements:
            err(path, "file contains no GRANT statements")
        for stmt in statements:
            flat = " ".join(stmt.split())
            m = GRANT_RE.match(flat)
            if not m:
                err(path, f"only 'GRANT <privilege> ON STREAMLIT <db>.<schema>.<app> TO ROLE <role>' is allowed: {flat[:80]}")
                continue
            if m.group(1).replace('"', "").lower() != expected_obj:
                err(path, f"grant must target {expected_obj}, found {m.group(1)}")
            for word in forbidden:
                if token_re(word).search(flat):
                    err(path, f"{fname} must not reference '{word.upper()}' names: {flat[:80]}")


def validate_app(app):
    database, schema, stage, name = app[len(ROOT) + 1:].split("/")
    print(f"Validating {app}")
    for label, value in (("database", database), ("schema", schema), ("stage", stage), ("app", name)):
        if not NAME_RE.match(value):
            err(app, f"{label} folder '{value}' must be lowercase [a-z][a-z0-9_]* (max 100)")
    env_word = TARGET.lower()
    if not token_re(env_word).search(database):
        err(app, f"database folder '{database}' must be the {TARGET} name (e.g. act_{env_word}_source)")

    yml_path = f"{app}/snowflake.yml"
    if not os.path.isfile(yml_path):
        err(yml_path, "snowflake.yml is missing")
        return
    try:
        cfg = yaml.safe_load(read(yml_path)) or {}
    except yaml.YAMLError as e:
        err(yml_path, f"invalid YAML: {e}")
        return
    if cfg.get("definition_version") not in (2, "2"):
        err(yml_path, "definition_version must be 2")
    entities = cfg.get("entities") or {}
    if len(entities) != 1:
        err(yml_path, "exactly one entity of type 'streamlit' is required")
        return
    key, ent = next(iter(entities.items()))
    if not isinstance(ent, dict) or ent.get("type") != "streamlit":
        err(yml_path, "entity type must be 'streamlit'")
        return
    ident = ent.get("identifier")
    if not isinstance(ident, dict):
        err(yml_path, "identifier must define name, database and schema")
        ident = {}
    for req in ("stage", "query_warehouse", "main_file", "artifacts"):
        if not ent.get(req):
            err(yml_path, f"'{req}' is required")
    for req in ("name", "database", "schema"):
        if not ident.get(req):
            err(yml_path, f"identifier.{req} is required")
    if key != name or ident.get("name") != name:
        err(yml_path, f"entity key and identifier.name must equal the app folder '{name}'")
    for field, expected in (("database", database), ("schema", schema)):
        if ident.get(field) and str(ident[field]).lower() != expected:
            err(yml_path, f"identifier.{field} '{ident[field]}' must equal the '{expected}' folder")
    if ent.get("stage") and str(ent["stage"]).lower() != stage:
        err(yml_path, f"stage '{ent['stage']}' must equal the '{stage}' folder")
    for field, value in (("identifier.database", ident.get("database")), ("query_warehouse", ent.get("query_warehouse"))):
        for word in [w for w in ("dev", "uat", "prod") if w != TARGET.lower()]:
            if value and token_re(word).search(str(value)):
                err(yml_path, f"{field} '{value}' must be a {TARGET} value")

    main_file = ent.get("main_file")
    if main_file and not os.path.isfile(f"{app}/{main_file}"):
        err(yml_path, f"main_file '{main_file}' does not exist")
    artifacts = [str(a.get("src") if isinstance(a, dict) else a) for a in (ent.get("artifacts") or [])]
    if main_file and main_file not in artifacts:
        err(yml_path, "main_file must be listed in artifacts")
    if not any(fnmatch.fnmatch("environment.yml", a.rstrip("/")) or a in (".", "./") for a in artifacts):
        err(yml_path, "environment.yml must be listed in artifacts (directly or through a pattern), or its dependencies are not uploaded")
    for art in artifacts:
        if os.path.isabs(art) or ".." in art.replace("\\", "/").split("/"):
            err(yml_path, f"artifact '{art}' must be a relative path inside the app folder")
        elif not os.path.exists(os.path.join(app, art.rstrip("/*"))):
            err(yml_path, f"artifact '{art}' does not exist")

    packages = check_environment_yml(app)
    check_python(app, packages)
    check_secrets_and_files(app)
    check_grants(app, database, schema, name)


def find_apps_from_root():
    apps = set()
    for dirpath, _, files in os.walk(ROOT):
        for name in files:
            rel = os.path.relpath(os.path.join(dirpath, name), ROOT).replace("\\", "/")
            parts = rel.split("/")
            if len(parts) < 5:
                err(rel, "file must sit inside <database>/<schema>/<stage>/<app>/")
                continue
            apps.add("/".join([ROOT] + parts[:4]))
    return sorted(apps)


def main():
    global ROOT, TARGET
    parser = argparse.ArgumentParser()
    parser.add_argument("--changed-files", help="text file with one changed path per line")
    parser.add_argument("--all", action="store_true", help="validate every app")
    parser.add_argument("--root", help="folder holding <database>/<schema>/<stage>/<app> (CD packages)")
    parser.add_argument("--target", default="DEV", choices=["DEV", "UAT", "PROD"],
                        help="environment the names in --root must already be converted to")
    args = parser.parse_args()
    TARGET = args.target

    if args.root:
        if not os.path.isdir(args.root):
            print(f"[SKIP] {args.root} not found - no Streamlit apps to validate")
            sys.exit(0)
        ROOT = os.path.abspath(args.root).replace("\\", "/")
        apps, deleted = find_apps_from_root(), []
    elif args.all:
        apps, deleted = find_all_apps(), []
    elif args.changed_files:
        with open(args.changed_files, encoding="utf-8") as fh:
            changed = [line.strip() for line in fh if line.strip()]
        apps, deleted = find_apps_from_changes(changed)
    else:
        parser.error("use --changed-files, --all or --root")

    for app in deleted:
        warn(app, "app folder was deleted; the pipeline does not drop apps, request a manual DROP STREAMLIT")
    for app in apps:
        validate_app(app)

    print(f"\nApps validated: {len(apps)} | errors: {len(errors)} | warnings: {len(warnings)}")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
