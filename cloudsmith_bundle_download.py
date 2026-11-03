#!/usr/bin/env python3
"""Download Cloudsmith raw bundles and restore the legacy artifact layout."""
import argparse
import datetime
import json
import os
import pathlib
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile


API_ROOT = "https://api.cloudsmith.io/v1"
PACKAGE_NAME = "actuarial-it"
PACKAGE_VERSION_RE = re.compile(r"^(AIST-\d+)-PR-(\d+)$")
MAX_ATTEMPTS = 8
MAX_DELAY_SECONDS = 30
TIMEOUT_SECONDS = 120
SLUG_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$")
ALLOWED_HOST_SUFFIX = ".cloudsmith.io"
# Cloudsmith custom download domain.
CUSTOM_DOWNLOAD_HOSTS = {"artifacts.aflac.com"}
EXTRA_ALLOWED_HOSTS = CUSTOM_DOWNLOAD_HOSTS | {
    host.strip().lower()
    for host in os.environ.get("CLOUDSMITH_ALLOWED_HOSTS", "").split(",")
    if host.strip()
}


def slug(value):
    if not SLUG_RE.match(value):
        raise argparse.ArgumentTypeError(f"invalid Cloudsmith identifier: {value!r}")
    return value


def safe_url(url):
    parts = urllib.parse.urlsplit(url)
    host = (parts.hostname or "").lower()
    host_ok = host == "cloudsmith.io" or host.endswith(ALLOWED_HOST_SUFFIX) or host in EXTRA_ALLOWED_HOSTS
    if parts.scheme != "https" or not host_ok or parts.username or parts.password:
        raise ValueError(f"Refusing to fetch non-Cloudsmith URL: {parts.scheme}://{host}")
    return urllib.parse.urlunsplit(parts)


def fetch_bytes(url):
    request = urllib.request.Request(
        safe_url(url), headers={"X-Api-Key": os.environ["CLOUDSMITH_API_KEY"]}
    )
    for attempt in range(1, MAX_ATTEMPTS):
        try:
            with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
                return response.read()
        except urllib.error.HTTPError as exc:
            if exc.code not in (429, 500, 502, 503, 504):
                raise
            error = exc
        except OSError as exc:  # includes URLError, ConnectionResetError, timeouts
            error = exc
        delay = min(2 ** attempt, MAX_DELAY_SECONDS)
        print(f"WARNING: {error} fetching {url.split('?')[0]} (attempt {attempt}/{MAX_ATTEMPTS}); retrying in {delay}s")
        time.sleep(delay)
    with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
        return response.read()


def request_json(url):
    return json.loads(fetch_bytes(url))


def get_packages(org, repo, query=None):
    # The Cloudsmith packages endpoint returns a bare JSON array and paginates
    # via ?page=N (not a "next" field in the body), so page explicitly until a
    # short page comes back - otherwise anything past page 1 (e.g. an older
    # upload buried by newer packages) is silently never seen.
    packages = []
    page = 1
    page_size = 25
    while True:
        params = {"page_size": page_size, "page": page}
        if query:
            params["query"] = query
        url = f"{API_ROOT}/packages/{urllib.parse.quote(org, safe='')}/{urllib.parse.quote(repo, safe='')}/?{urllib.parse.urlencode(params)}"
        response = request_json(url)
        data = response if isinstance(response, list) else response.get("data", [])
        if not data:
            break
        packages.extend(data)
        if len(data) < page_size:
            break
        page += 1
    return packages


def package_identity(package):
    if package.get("name") != PACKAGE_NAME:
        return None
    match = PACKAGE_VERSION_RE.match(package.get("version", ""))
    if not match:
        return None
    return match.group(1), int(match.group(2))


def package_url(package):
    for file in package.get("files", []) or []:
        if file.get("download_url"):
            return file["download_url"]
    return package.get("cdn_url") or package.get("download_url")


def download(package, destination):
    url = package_url(package)
    if not url:
        raise RuntimeError(f"No download URL for package {package.get('name')}")
    destination.write_bytes(fetch_bytes(url))


def requested_stories(args):
    stories = set()
    if args.story:
        stories.add(args.story)
    if args.stories:
        stories.update(
            value.strip()
            for value in re.split(r"[,;]", args.stories)
            if value.strip()
        )
    return stories


def candidate_packages(args, stories):
    # Server-side search keeps responses small; the network path resets large listings.
    if not stories:
        return get_packages(args.org, args.repo)
    candidates = []
    for story in sorted(stories):
        version = f"{story}-PR-{args.pr}" if args.pr is not None else story
        found = get_packages(args.org, args.repo, f"name:{PACKAGE_NAME} AND version:{version}")
        if not found:
            print(f"WARNING: Cloudsmith search found nothing for {version}; falling back to full listing")
            return get_packages(args.org, args.repo)
        candidates.extend(found)
    return candidates


def matching_packages(args):
    stories = requested_stories(args)
    matches = []
    seen = set()
    for package in candidate_packages(args, stories):
        identity = package_identity(package)
        if identity is None or identity in seen:
            continue
        story, pr = identity
        if stories and story not in stories:
            continue
        if args.pr is not None and pr != args.pr:
            continue
        seen.add(identity)
        matches.append((story, pr, package))
    return sorted(matches, key=lambda item: (item[0], item[1]))


def extract_and_validate(bundle, story, pr):
    with zipfile.ZipFile(bundle) as archive:
        manifest = json.loads(archive.read("manifest.json"))
        if manifest["jiraStory"] != story or int(manifest["prNumber"]) != pr:
            raise RuntimeError(f"Manifest identity mismatch in {bundle}")
        archive.extractall(bundle.parent)


def tag_package(package, org, repo, environment):
    identifier = (
        package.get("identifier")
        or package.get("slug_perm")
        or package.get("slug")
    )
    if not identifier:
        raise RuntimeError(
            f"Cloudsmith package {package.get('name')}:{package.get('version')} has no identifier. "
            f"Available fields: {', '.join(sorted(package.keys()))}"
        )
    tag = f"devx_{environment}-{datetime.datetime.now(datetime.timezone.utc):%Y%m%d}"
    target = f"{org}/{repo}/{identifier}"
    result = subprocess.run(
        ["cloudsmith", "tags", "add", target, tag, "-k", os.environ["CLOUDSMITH_API_KEY"]],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        # A package re-tagged on a retried/re-run pipeline (same UTC date) commonly
        # already carries this tag - don't let that abort the whole batch download.
        print(
            f"WARNING: failed to tag {target} with '{tag}' (already tagged?): "
            f"{result.stderr.strip() or result.stdout.strip()}"
        )
    else:
        print(f"Tagged {target}: {tag}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--org", required=True, type=slug)
    parser.add_argument("--repo", required=True, type=slug)
    parser.add_argument("--output", required=True)
    parser.add_argument("--story")
    parser.add_argument(
        "--stories",
        help="Comma- or semicolon-separated Jira stories to download",
    )
    parser.add_argument("--pr", type=int)
    parser.add_argument(
        "--tag-environment",
        help="Add devx_<environment>-<UTC date> after each successful download",
    )
    args = parser.parse_args()

    if not os.environ.get("CLOUDSMITH_API_KEY"):
        parser.error("CLOUDSMITH_API_KEY is required")

    output = pathlib.Path(args.output)
    selected = matching_packages(args)

    if not selected:
        raise SystemExit("No matching Cloudsmith bundles found.")

    failures = []
    for story, pr, package in selected:
        bundle = output / story / f"PR-{pr}" / "bundle.zip"
        bundle.parent.mkdir(parents=True, exist_ok=True)
        try:
            download(package, bundle)
            extract_and_validate(bundle, story, pr)
            if args.tag_environment:
                tag_package(package, args.org, args.repo, args.tag_environment)
            print(f"Downloaded {story}/PR-{pr}: {bundle}")
        except Exception as exc:  # noqa: BLE001 - isolate one bad bundle from the rest
            print(f"ERROR: failed to download {story}/PR-{pr}: {exc}")
            failures.append(f"{story}/PR-{pr}: {exc}")

    if failures:
        raise SystemExit(
            "Failed to download {} of {} requested bundle(s):\n  {}".format(
                len(failures), len(selected), "\n  ".join(failures)
            )
        )


if __name__ == "__main__":
    main()
