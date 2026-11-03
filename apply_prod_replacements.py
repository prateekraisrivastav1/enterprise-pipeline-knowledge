#!/usr/bin/env python3
"""
apply_prod_replacements.py
Reads prod-replacements.json and applies PROD-specific variable/path replacements
to deployed files. Runs AFTER the standard DEV→PROD transform in the pipeline.

Usage:
  python3 apply_prod_replacements.py --config <path-to-json> --deploy-dir <deploy-root> [--dry-run]

File types supported:
  - "data" (.bat, .txt): replaces SET VARIABLE=value lines
  - "sql"  (.sql): replaces DEFINE/SET variable=value assignments
  - "js7"  (.json): replaces JSON values for named params/variables in JS7 workflow JSON
"""

import argparse
import fnmatch
import glob
import json
import os
import re
import sys


def load_config(config_path):
    with open(config_path, 'r', encoding='utf-8') as f:
        return json.load(f)


def find_matching_files(deploy_dir, file_pattern):
    """Find files matching a glob pattern under deploy_dir."""
    pattern = os.path.join(deploy_dir, file_pattern)
    matches = glob.glob(pattern, recursive=True)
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


def main():
    parser = argparse.ArgumentParser(description='Apply PROD-specific replacements')
    parser.add_argument('--config', required=True, help='Path to prod-replacements.json')
    parser.add_argument('--deploy-dir', required=True, help='Root of the deployment package')
    parser.add_argument('--dry-run', action='store_true', help='Log changes without applying')
    args = parser.parse_args()

    config = load_config(args.config)
    replacements = config.get('replacements', [])
    deploy_dir = args.deploy_dir

    if not os.path.isdir(deploy_dir):
        print(f"  [ERROR] Deploy directory not found: {deploy_dir}")
        sys.exit(1)

    print("==========================================")
    print("  Applying PROD-Specific Replacements")
    if args.dry_run:
        print("  MODE: DRY RUN (no changes written)")
    print(f"  Config: {args.config}")
    print(f"  Deploy: {deploy_dir}")
    print(f"  Rules:  {len(replacements)}")
    print("==========================================")
    print()

    applied_count = 0
    skipped_count = 0
    not_found_count = 0

    for rule in replacements:
        rule_id = rule.get('id', '?')
        desc = rule.get('description', '')
        rule_type = rule.get('type', 'data')
        file_pattern = rule.get('filePattern', '')
        variable = rule.get('variable', '')
        new_value = rule.get('newValue', '')

        if not file_pattern or not variable:
            print(f"  [SKIP] Rule {rule_id}: missing filePattern or variable")
            skipped_count += 1
            continue

        matching_files = find_matching_files(deploy_dir, file_pattern)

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
            else:
                changed = apply_data_replacement(fpath, variable, new_value, args.dry_run)

            if changed:
                action = "WOULD REPLACE" if args.dry_run else "REPLACED"
                print(f"  [{action}] Rule {rule_id} | {rel_path} | {variable}")
                applied_count += 1
            else:
                print(f"  [NO CHANGE] Rule {rule_id} | {rel_path} | {variable} (value already correct or not found)")
                skipped_count += 1

    print()
    print("==========================================")
    print(f"  Applied:   {applied_count}")
    print(f"  No change: {skipped_count}")
    print(f"  Not found: {not_found_count} (files not in this deployment - OK)")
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
