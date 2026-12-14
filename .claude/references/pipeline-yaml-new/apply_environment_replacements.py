#!/usr/bin/env python3
"""
apply_environment_replacements.py
Reads an environment replacements JSON (prod-replacements.json or uat-replacements.json)
and applies the environment-specific replacements to the deployed files.

PROD: runs AFTER the standard DEV->PROD transform and applies PROD-specific rules.
UAT:  performs the whole DEV->UAT transform (BOM strip, content rules, file renames).

Usage:
  python3 apply_environment_replacements.py --config <path-to-json> --deploy-dir <deploy-root> \
      [--label PROD|UAT] [--dry-run]

Rule types ("replacements" array, applied in order):
  - "data"    (.bat, .txt): replaces SET VARIABLE=value lines
  - "sql"     (.sql): replaces DEFINE/SET variable=value assignments
  - "js7"     (.json): replaces JSON values for named params/variables in JS7 workflow JSON
  - "literal": replaces an exact text value anywhere in a matching file
              (oldValue -> newValue, optional "ignoreCase": true)
  - "word":    replaces oldValue only as a whole word (not preceded by a letter, backslash
              or %, not followed by a letter, digit or %), e.g. DEV -> UAT
  - "email":   replaces email addresses with newValue. "mode": "single" replaces each
              address on its own (safe for JSON); "list" collapses address lists and a
              trailing ; or , into one address. "keepValues" lists addresses to preserve.

Regular expressions are defined in this script only; config values are always escaped,
so the JSON cannot supply arbitrary (potentially catastrophic) patterns.

Optional rule field "excludeFilePattern" skips files matching that glob.

Optional top-level config sections:
  - "scope":    limits which files are processed (text extensions, streamlit-only
                extensions, binary extensions to skip) and can strip a leading UTF-8 BOM.
                When present, hidden folders such as .streamlit are included.
  - "renames":  file renames applied after all replacements ("target": "files").
  - "logNoChange": false hides the per-file [NO CHANGE] lines (default true).
"""

import argparse
import fnmatch
import glob
import json
import os
import re
import sys

UTF8_BOM = b'\xef\xbb\xbf'

_EMAIL = r'(?<!\\)[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}'
EMAIL_PATTERNS = {
    'single': re.compile(_EMAIL),
    'list': re.compile(_EMAIL + r'(\s*[;,]\s*' + _EMAIL + r')*(\s*[;,]\s*)?'),
}


def load_config(config_path):
    with open(config_path, 'r', encoding='utf-8') as f:
        return json.load(f)


def glob_to_regex(pattern):
    """Translate a glob (supporting **) to an anchored regex matched against a '/' relative path."""
    pattern = pattern.replace('\\', '/')
    out = []
    i = 0
    while i < len(pattern):
        if pattern.startswith('**/', i):
            out.append('(?:.*/)?')
            i += 3
        elif pattern.startswith('**', i):
            out.append('.*')
            i += 2
        elif pattern[i] == '*':
            out.append('[^/]*')
            i += 1
        elif pattern[i] == '?':
            out.append('[^/]')
            i += 1
        else:
            out.append(re.escape(pattern[i]))
            i += 1
    return re.compile(''.join(out) + r'\Z')


def in_scope(rel_path, scope):
    """True if the file is a text file the transform should touch."""
    name = os.path.basename(rel_path)
    ext = os.path.splitext(name)[1]
    if ext in scope.get('skipBinaryExtensions', []):
        return False
    if ext in scope.get('textFileExtensions', []):
        return True
    if ext in scope.get('streamlitOnlyExtensions', []):
        return '/streamlit/' in '/' + rel_path
    return False


def list_scoped_files(deploy_dir, scope):
    """All in-scope files as (full_path, posix_relative_path), including hidden folders."""
    files = []
    for root, _dirs, names in os.walk(deploy_dir):
        for name in names:
            full = os.path.join(root, name)
            rel = os.path.relpath(full, deploy_dir).replace(os.sep, '/')
            if in_scope(rel, scope):
                files.append((full, rel))
    files.sort(key=lambda item: item[1])
    return files


def find_matching_files(deploy_dir, file_pattern, scoped_files=None):
    """Find files matching a glob pattern under deploy_dir."""
    if scoped_files is not None:
        matcher = glob_to_regex(file_pattern)
        return [full for full, rel in scoped_files if matcher.match(rel)]

    pattern = os.path.join(deploy_dir, file_pattern)
    matches = [m for m in glob.glob(pattern, recursive=True) if os.path.isfile(m)]
    # Also try case-insensitive matching by checking filenames
    if not matches:
        # Fallback: search by basename pattern (last segment of the glob)
        basename_pattern = os.path.basename(file_pattern)
        for root, dirs, files in os.walk(deploy_dir):
            for fname in files:
                if fnmatch.fnmatch(fname.lower(), basename_pattern.lower()):
                    full_path = os.path.join(root, fname)
                    # Simple heuristic: if the filename matches, include it
                    matches.append(full_path)
    return matches


def read_text(file_path):
    """Read a file without translating line endings. Falls back to latin-1 so
    non-UTF-8 bytes survive a read/write round trip unchanged."""
    with open(file_path, 'rb') as f:
        raw = f.read()
    try:
        return raw.decode('utf-8'), 'utf-8'
    except UnicodeDecodeError:
        return raw.decode('latin-1'), 'latin-1'


def write_text(file_path, content, encoding):
    with open(file_path, 'wb') as f:
        f.write(content.encode(encoding))


def strip_bom(file_path, dry_run=False):
    """Remove a leading UTF-8 BOM. Snowflake/schemachange reject it
    ("syntax error line 1 at position 0 unexpected '<U+FEFF>C'")."""
    with open(file_path, 'rb') as f:
        raw = f.read()
    if not raw.startswith(UTF8_BOM):
        return False
    if not dry_run:
        with open(file_path, 'wb') as f:
            f.write(raw[len(UTF8_BOM):])
    return True


def apply_data_replacement(file_path, variable, new_value, dry_run=False):
    """Replace SET VARIABLE=<old_value> with SET VARIABLE=<new_value> in batch/text files."""
    # newline='' preserves original line endings (CRLF) instead of translating
    # them to LF, so Windows .bat/.cmd files stay Windows-formatted.
    with open(file_path, 'r', encoding='utf-8', errors='replace', newline='') as f:
        content = f.read()

    # Match: SET VARIABLE=anything (case-insensitive SET, exact variable name)
    # Handles optional spaces around =
    pattern = re.compile(
        r'((?:SET\s+)?' + re.escape(variable) + r'\s*=\s*)(.+)',
        re.IGNORECASE
    )

    matches = pattern.findall(content)
    if not matches:
        return False

    # Use a callable replacement so backslashes in Windows paths are inserted
    # literally. A string template would treat "\g", "\1", etc. specially and
    # under-escape/corrupt UNC paths.
    new_content = pattern.sub(lambda m: m.group(1) + new_value, content)

    if new_content == content:
        return False

    if not dry_run:
        with open(file_path, 'w', encoding='utf-8', newline='') as f:
            f.write(new_content)
    return True


def apply_sql_replacement(file_path, variable, new_value, dry_run=False):
    """Replace variable assignments in SQL files.

    Supports:
      - DEFINE variable = 'value'  (Snowflake/Oracle style)
      - SET variable = 'value'     (SQL Server style)
      - DECLARE @variable = 'value'
      - Plain: variable = 'value'  (in stored proc parameter blocks)
    """
    with open(file_path, 'r', encoding='utf-8', errors='replace') as f:
        content = f.read()

    original = content

    # Pattern 1: DEFINE/SET/DECLARE @?variable = 'value' or bare value
    pattern_keyword = re.compile(
        r"((?:DEFINE|SET|DECLARE)\s+@?" + re.escape(variable) + r"\s*=\s*)('[^']*'|[^\s;]+)",
        re.IGNORECASE
    )
    if pattern_keyword.search(content):
        def _replace_keyword(m):
            prefix = m.group(1)
            old_val = m.group(2)
            if old_val.startswith("'"):
                return prefix + "'" + new_value + "'"
            return prefix + new_value
        content = pattern_keyword.sub(_replace_keyword, content)

    # Pattern 2: Plain variable = 'value' (fallback for param blocks)
    if content == original:
        pattern_plain = re.compile(
            r"(" + re.escape(variable) + r"\s*=\s*)('[^']*'|[^\s;,]+)",
            re.IGNORECASE
        )
        if pattern_plain.search(content):
            def _replace_plain(m):
                prefix = m.group(1)
                old_val = m.group(2)
                if old_val.startswith("'"):
                    return prefix + "'" + new_value + "'"
                return prefix + new_value
            content = pattern_plain.sub(_replace_plain, content)

    if content == original:
        return False

    if not dry_run:
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content)
    return True


def apply_js7_replacement(file_path, variable, new_value, dry_run=False):
    """Replace a named variable/parameter value in a JS7 JSON file.
    
    Handles three patterns found in JS7 workflow JSON:
      1. JSON key-value: "var_name" : "value"  (in defaultArguments, env, etc.)
      2. Embedded batch SET: set \"var_name=value\"  (inside "script" strings)
      3. Embedded batch SET without quotes: set var_name=value  (inside "script" strings)
    """
    with open(file_path, 'r', encoding='utf-8', errors='replace') as f:
        content = f.read()

    original = content

    # Pattern 1: JSON key-value — "variable_name" : "old_value"    # Use json.dumps() to produce a correctly escaped JSON string literal
    # (handles backslashes in UNC paths, quotes, etc.) and a callable
    # replacement so re.sub does not treat backslashes in the value specially.
    pattern_json = re.compile(
        r'("' + re.escape(variable) + r'"\s*:\s*)"([^"]*)"',
        re.IGNORECASE
    )
    if pattern_json.search(content):
        json_value_literal = json.dumps(new_value)  # includes surrounding quotes
        content = pattern_json.sub(
            lambda m: m.group(1) + json_value_literal, content
        )

    # Pattern 2: Embedded SET in script strings — set \"variable=value\"
    # In JSON strings, quotes are escaped as \" and backslashes as \\
    # So: set \"src_dir=H:\\ACTUARIAL_STAGING\\...\\%pyear%-%pmonth%\"
    # Build the value as it must appear *inside* a JSON string by taking
    # json.dumps() and stripping the surrounding quotes. This correctly
    # escapes backslashes (UNC paths), quotes and control chars. A callable
    # replacement keeps the value literal (no re.sub template interpretation).
    json_escaped_new = json.dumps(new_value)[1:-1]
    pattern_set_quoted = re.compile(
        r'(set\s+\\"' + re.escape(variable) + r'=)([^"]*?)(\\")',
        re.IGNORECASE
    )
    if pattern_set_quoted.search(content):
        content = pattern_set_quoted.sub(
            lambda m: m.group(1) + json_escaped_new + m.group(3), content
        )

    # Pattern 3: Embedded SET without surrounding quotes — set variable=value (up to \\n or ")
    pattern_set_bare = re.compile(
        r'(set\s+' + re.escape(variable) + r'=)([^"\\]*?)(?=\\n|")',
        re.IGNORECASE
    )
    if pattern_set_bare.search(content) and not pattern_set_quoted.search(original):
        content = pattern_set_bare.sub(
            lambda m: m.group(1) + json_escaped_new, content
        )

    if content == original:
        return False

    if not dry_run:
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content)
    return True


def apply_literal_replacement(file_path, old_value, new_value, ignore_case=False, dry_run=False):
    """Replace every exact occurrence of old_value in a matching text file."""
    content, encoding = read_text(file_path)

    if ignore_case:
        new_content = re.sub(re.escape(old_value), lambda m: new_value, content, flags=re.IGNORECASE)
    else:
        new_content = content.replace(old_value, new_value)

    if new_content == content:
        return False

    if not dry_run:
        write_text(file_path, new_content, encoding)
    return True


def build_word_regex(word):
    """Whole-word match for an environment token such as DEV. The word must not be
    preceded by a letter, backslash or % (paths, %VAR%) nor followed by a letter,
    digit or %."""
    return re.compile(r'(?<![a-zA-Z\\%])' + re.escape(word) + r'(?![a-zA-Z0-9%])')


def apply_pattern_replacement(file_path, compiled, new_value, keep_values=(), dry_run=False):
    """Replace every match of a built-in pattern with new_value (inserted literally),
    one line at a time (including the line terminator).

    keep_values are matched case-insensitively, protected during the replacement and
    restored to their canonical spelling afterwards.
    """
    content, encoding = read_text(file_path)

    placeholders = []
    work = content
    for index, keep in enumerate(keep_values):
        token = f"__KEEP_VALUE_{index}__"
        placeholders.append((token, keep))
        work = re.sub(re.escape(keep), lambda m: token, work, flags=re.IGNORECASE)

    work = ''.join(compiled.sub(lambda m: new_value, line) for line in work.splitlines(keepends=True))

    for token, keep in placeholders:
        work = work.replace(token, keep)

    if work == content:
        return False

    if not dry_run:
        write_text(file_path, work, encoding)
    return True


def apply_renames(deploy_dir, renames, dry_run=False):
    """Rename files whose name contains an oldValue (all renames applied to the name in order)."""
    file_renames = []
    for rename in renames:
        target = rename.get('target', 'files')
        if target != 'files' or not rename.get('oldValue'):
            print(f"  [SKIP] Rename {rename.get('id', '?')}: only target 'files' with an oldValue is supported")
            continue
        file_renames.append((rename['oldValue'], rename.get('newValue', '')))

    renamed = 0
    all_files = []
    for root, _dirs, names in os.walk(deploy_dir):
        for name in names:
            all_files.append(os.path.join(root, name))
    for path in sorted(all_files):
        base = os.path.basename(path)
        new_name = base
        for old, new in file_renames:
            new_name = new_name.replace(old, new)
        if new_name == base:
            continue
        target_path = os.path.join(os.path.dirname(path), new_name)
        if os.path.exists(target_path):
            print(f"  [WARN] Cannot rename {base} -> {new_name} (target exists)")
            continue
        action = "WOULD RENAME" if dry_run else "File renamed"
        print(f"  {action}: {base} -> {new_name}")
        if not dry_run:
            os.rename(path, target_path)
        renamed += 1
    return renamed


def main():
    parser = argparse.ArgumentParser(description='Apply environment-specific replacements')
    parser.add_argument('--config', required=True, help='Path to the replacements JSON (prod-replacements.json / uat-replacements.json)')
    parser.add_argument('--deploy-dir', required=True, help='Root of the deployment package')
    parser.add_argument('--label', default='PROD', help='Environment label used in the log output')
    parser.add_argument('--dry-run', action='store_true', help='Log changes without applying')
    args = parser.parse_args()

    config = load_config(args.config)
    replacements = config.get('replacements', [])
    scope = config.get('scope')
    log_no_change = config.get('logNoChange', True)
    deploy_dir = args.deploy_dir

    if not os.path.isdir(deploy_dir):
        print(f"  [ERROR] Deploy directory not found: {deploy_dir}")
        sys.exit(1)

    print("==========================================")
    print(f"  Applying {args.label}-Specific Replacements")
    if args.dry_run:
        print("  MODE: DRY RUN (no changes written)")
    print(f"  Config: {args.config}")
    print(f"  Deploy: {deploy_dir}")
    print(f"  Rules:  {len(replacements)}")
    print("==========================================")
    print()

    scoped_files = None
    if scope is not None:
        scoped_files = list_scoped_files(deploy_dir, scope)
        print(f"  Files in scope: {len(scoped_files)}")
        if scope.get('stripUtf8Bom'):
            stripped = [rel for full, rel in scoped_files if strip_bom(full, args.dry_run)]
            for rel in stripped:
                print(f"  [BOM STRIPPED] {rel}")
            print(f"  UTF-8 BOMs stripped: {len(stripped)}")
        print()

    applied_count = 0
    skipped_count = 0
    not_found_count = 0

    for rule in replacements:
        rule_id = rule.get('id', '?')
        desc = rule.get('description', '')
        rule_type = rule.get('type', 'data')
        file_pattern = rule.get('filePattern', '')
        exclude_pattern = rule.get('excludeFilePattern', '')
        variable = rule.get('variable', '')
        old_value = rule.get('oldValue', '')
        new_value = rule.get('newValue', '')
        ignore_case = bool(rule.get('ignoreCase', False))

        if not file_pattern:
            print(f"  [SKIP] Rule {rule_id}: missing filePattern")
            skipped_count += 1
            continue

        compiled = None
        if rule_type == 'literal':
            if not old_value:
                print(f"  [SKIP] Rule {rule_id}: literal rule missing oldValue")
                skipped_count += 1
                continue
            target = old_value
        elif rule_type == 'word':
            if not old_value:
                print(f"  [SKIP] Rule {rule_id}: word rule missing oldValue")
                skipped_count += 1
                continue
            compiled = build_word_regex(old_value)
            target = old_value
        elif rule_type == 'email':
            mode = rule.get('mode', 'list')
            if mode not in EMAIL_PATTERNS:
                print(f"  [SKIP] Rule {rule_id}: email rule mode must be one of {sorted(EMAIL_PATTERNS)}")
                skipped_count += 1
                continue
            if not new_value:
                print(f"  [SKIP] Rule {rule_id}: email rule missing newValue")
                skipped_count += 1
                continue
            compiled = EMAIL_PATTERNS[mode]
            target = f"email addresses ({mode})"
        elif rule_type in ('data', 'sql', 'js7'):
            if not variable:
                print(f"  [SKIP] Rule {rule_id}: missing variable")
                skipped_count += 1
                continue
            target = variable
        else:
            print(f"  [SKIP] Rule {rule_id}: unknown type '{rule_type}'")
            skipped_count += 1
            continue

        matching_files = find_matching_files(deploy_dir, file_pattern, scoped_files)
        if exclude_pattern:
            exclude_re = glob_to_regex(exclude_pattern)
            matching_files = [
                f for f in matching_files
                if not exclude_re.match(os.path.relpath(f, deploy_dir).replace(os.sep, '/'))
            ]

        if not matching_files:
            print(f"  [NOT FOUND] Rule {rule_id}: no files match '{file_pattern}'")
            print(f"              {desc}")
            not_found_count += 1
            continue

        for fpath in matching_files:
            rel_path = os.path.relpath(fpath, deploy_dir)
            if rule_type == 'js7':
                changed = apply_js7_replacement(fpath, variable, new_value, args.dry_run)
            elif rule_type == 'sql':
                changed = apply_sql_replacement(fpath, variable, new_value, args.dry_run)
            elif rule_type == 'literal':
                changed = apply_literal_replacement(fpath, old_value, new_value, ignore_case, args.dry_run)
            elif rule_type in ('word', 'email'):
                changed = apply_pattern_replacement(
                    fpath, compiled, new_value, rule.get('keepValues', []), args.dry_run)
            else:
                changed = apply_data_replacement(fpath, variable, new_value, args.dry_run)

            if changed:
                action = "WOULD REPLACE" if args.dry_run else "REPLACED"
                print(f"  [{action}] Rule {rule_id} | {rel_path} | {target}")
                applied_count += 1
            else:
                if log_no_change:
                    print(f"  [NO CHANGE] Rule {rule_id} | {rel_path} | {target} (value already correct or not found)")
                skipped_count += 1

    renamed_count = 0
    renames = config.get('renames', [])
    if renames:
        print()
        print("--- Renaming files ---")
        renamed_count = apply_renames(deploy_dir, renames, args.dry_run)

    print()
    print("==========================================")
    print(f"  Applied:   {applied_count}")
    print(f"  No change: {skipped_count}")
    print(f"  Not found: {not_found_count} (files not in this deployment - OK)")
    if renames:
        print(f"  Renamed:   {renamed_count}")
    print("==========================================")

    # Post-deploy folders (just log them - actual creation happens on Windows stage)
    post_folders = config.get('postDeployFolders', [])
    if post_folders:
        print()
        print("  Post-deploy folders to create (handled by datafiles-deploy stage):")
        for folder in post_folders:
            print(f"    - {folder.get('path', '')}  ({folder.get('description', '')})")


if __name__ == '__main__':
    main()
