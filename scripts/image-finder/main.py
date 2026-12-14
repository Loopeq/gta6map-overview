#!/usr/bin/env python3
"""Index game screenshot links from the pinned Open GTA 6 Map dataset."""

import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common.io import ROOT, load_json, request_json, write_json

REVISION = "e91031995f3057fe850b88e31cf71dabf270fcef"
LOCATIONS_URL = f"https://raw.githubusercontent.com/fbritoferreira/gta6/{REVISION}/public/data/locations.json"
SCREENSHOT_PATH = re.compile(r"screenshots/([\w-]+\.(?:webp|jpe?g|png))", re.ASCII)


def match_screenshots(locations, english, upstream):
    originals = {location["id"]: location for location in upstream}
    screenshots = {}
    for location in locations:
        key = location["id"]
        original = originals.get(key)
        if not original or not original.get("screenshot"):
            continue
        name = english.get(key, {}).get("name", "")
        if not name or name.casefold() != original["name"].casefold():
            continue
        if (location["x"], location["y"]) != (original["x"], original["y"]):
            continue
        path = SCREENSHOT_PATH.fullmatch(original["screenshot"])
        if path:
            screenshots[key] = path[1]
    return screenshots


def embed_permissions(path, filenames):
    permissions = load_json(path, {"revision": REVISION, "files": {}})
    if permissions["revision"] != REVISION:
        raise ValueError(f"{path.name}: permissions must match revision {REVISION}")
    approved = {}
    for filename, entry in permissions["files"].items():
        if filename not in filenames:
            raise ValueError(f"{path.name}: no matching screenshot for {filename}")
        credit = entry["credit"].strip()
        permission_url = entry["permissionUrl"].strip()
        url = urlsplit(permission_url)
        if not credit or url.scheme != "https" or not url.hostname or url.username is not None:
            raise ValueError(f"{path.name}: {filename} needs a credit and an HTTPS permission link")
        approved[filename] = {"credit": credit, "permissionUrl": permission_url}
    return approved


def generate(root):
    public = root / "public/data"
    work = root / ".scripts/image-finder"
    locations = load_json(public / "open-gta6-map.json")["locations"]
    english = load_json(root / "src/i18n/locales/en/map.json")["locations"]
    cache = work / "upstream" / REVISION / "locations.json"
    if not cache.exists():
        write_json(cache, request_json(LOCATIONS_URL))
    screenshots = match_screenshots(locations, english, load_json(cache))
    embeds = embed_permissions(work / "screenshot-permissions.json", set(screenshots.values()))
    output = public / "location-screenshots.json"
    write_json(output, {"revision": REVISION, "screenshots": screenshots, "embeds": embeds})
    print(f"{len(screenshots)} screenshots; {len(embeds)} with usage rights metadata: {output.relative_to(root)}")


if __name__ == "__main__":
    try:
        generate(ROOT)
    except (OSError, ValueError, KeyError) as error:
        sys.exit(f"Image finder stopped: {error}")
