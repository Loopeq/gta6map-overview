import json
import os
import stat
import tempfile
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[2]


def load_json(path, default=None):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        if default is not None:
            return default
        raise


def write_bytes(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    mode = stat.S_IMODE(path.stat().st_mode) if path.exists() else 0o644
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        temporary = Path(handle.name)
        try:
            handle.write(data)
            os.fchmod(handle.fileno(), mode)
            handle.close()
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)


def write_json(path, value):
    write_bytes(path, (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))


class RestrictedRedirects(HTTPRedirectHandler):
    def __init__(self, check_url):
        self.check_url = check_url

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        self.check_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def request_bytes(url, *, payload=None, check_url=None, timeout=30, max_bytes=16_000_000, attempts=3):
    if check_url:
        check_url(url)
    headers = {"User-Agent": os.environ.get("MAPGTA6_USER_AGENT", "MapGTA6-Tools/1.0 (manual media lookup)")}
    if payload is not None:
        headers["Content-Type"] = "application/json"
    data = None if payload is None else json.dumps(payload, ensure_ascii=False).encode("utf-8")
    opener = build_opener(RestrictedRedirects(check_url)) if check_url else build_opener()
    for attempt in range(attempts):
        delay = 2 ** attempt
        try:
            with opener.open(Request(url, data=data, headers=headers), timeout=timeout) as response:
                result = response.read(max_bytes + 1)
                if len(result) > max_bytes:
                    raise ValueError(f"Response exceeded {max_bytes} bytes: {url}")
                return result
        except HTTPError as error:
            if error.code not in {429, 500, 502, 503, 504} or attempt == attempts - 1:
                raise
            retry_after = error.headers.get("Retry-After", "")
            if retry_after.isdigit():
                if int(retry_after) > 60:
                    raise
                delay = int(retry_after)
        except (URLError, TimeoutError):
            if attempt == attempts - 1:
                raise
        time.sleep(delay)


def request_json(url, **kwargs):
    return json.loads(request_bytes(url, **kwargs))


def positive_int(value):
    result = int(value)
    if result < 1:
        raise ValueError("expected a positive integer")
    return result
