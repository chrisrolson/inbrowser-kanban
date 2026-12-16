#!/usr/bin/env python3
"""
Cairn Log Lite - a small team wiki for notes and running documentation.

Uses only the Python 3 standard library. Serves the app in your browser at
http://127.0.0.1:8766 and saves everything to one JSON data file.

Working as a team: put the data file in a shared folder (a network drive or a
Teams/SharePoint folder everyone can reach) and have each person run their own
copy of Cairn Log Lite pointed at it. Each save is merged with what teammates
saved, page by page, so two people can work at the same time without losing
each other's changes. Set the folder from the Team page in the app.

Run:  python server.py            (or double-click "Start Cairn Log.bat" on Windows)
Options:  --port 9000   --no-browser   --data "S:\\Team\\Docs\\cairn_log_data.json"
"""

import argparse
import datetime
import json
import os
import re
import shutil
import socket
import sys
import threading
import time
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

APP_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(APP_DIR, "static")
DATA_NAME = "cairn_log_data.json"
DEFAULT_DATA = os.path.join(APP_DIR, DATA_NAME)
SETTINGS_FILE = os.path.join(APP_DIR, "cairn_log_settings.json")
MAX_BACKUPS = 30
MAX_BODY = 80 * 1024 * 1024
LOCK_STALE = 30  # seconds: a lock left behind by a crashed copy is ignored after this

_lock = threading.Lock()
DATA_FILE = DEFAULT_DATA
DATA_FROM_ARG = False
TMP_TAG = "%s-%d" % (re.sub(r"[^A-Za-z0-9]+", "", socket.gethostname())[:20] or "pc", os.getpid())


# ------------------------------------------------------------------ settings
def load_settings():
    try:
        with open(SETTINGS_FILE, "r", encoding="utf-8") as f:
            obj = json.load(f)
        return obj if isinstance(obj, dict) else {}
    except (OSError, ValueError):
        return {}


def save_settings(obj):
    tmp = SETTINGS_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=1)
    os.replace(tmp, SETTINGS_FILE)


# ------------------------------------------------------------------ data file
def rev_of(path):
    """A short id of the file's current version; changes whenever anyone saves it."""
    try:
        st = os.stat(path)
    except OSError:
        return ""
    return "%d-%d" % (st.st_mtime_ns, st.st_size)


def read_json(path, tries=5):
    # On a network drive another person's save can briefly lock the file: try again.
    for i in range(tries):
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except PermissionError:
            if i == tries - 1:
                raise
            time.sleep(0.2)
        except ValueError:
            if i == tries - 1:
                raise
            time.sleep(0.2)  # caught it half-replaced on a slow share


class FileLock(object):
    """A lock file next to the data file, so two computers never save at the same moment."""

    def __init__(self, path):
        self.path = path + ".lock"
        self.held = False

    def __enter__(self):
        deadline = time.time() + 10
        while True:
            try:
                fd = os.open(self.path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
                os.write(fd, TMP_TAG.encode("ascii"))
                os.close(fd)
                self.held = True
                return self
            except FileExistsError:
                try:
                    if time.time() - os.stat(self.path).st_mtime > LOCK_STALE:
                        os.remove(self.path)
                        continue
                except OSError:
                    pass
                if time.time() > deadline:
                    raise OSError("the data file is busy (locked by %s)" % self.path)
                time.sleep(0.1)

    def __exit__(self, *exc):
        if self.held:
            try:
                os.remove(self.path)
            except OSError:
                pass


def backup_dir():
    return os.path.join(os.path.dirname(DATA_FILE), "backups")


def make_backup():
    """Keep one copy per hour of the data file, up to MAX_BACKUPS files."""
    if not os.path.exists(DATA_FILE):
        return
    folder = backup_dir()
    os.makedirs(folder, exist_ok=True)
    stamp = datetime.datetime.now().strftime("%Y-%m-%d_%H00")
    target = os.path.join(folder, "cairn_log_%s.json" % stamp)
    if os.path.exists(target):
        return
    shutil.copy2(DATA_FILE, target)
    names = sorted(n for n in os.listdir(folder) if n.startswith("cairn_log_") and n.endswith(".json"))
    for old in names[:-MAX_BACKUPS]:
        try:
            os.remove(os.path.join(folder, old))
        except OSError:
            pass


def write_data(obj):
    tmp = "%s.%s.tmp" % (DATA_FILE, TMP_TAG)
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.flush()
        os.fsync(f.fileno())
    for i in range(5):
        try:
            os.replace(tmp, DATA_FILE)  # atomic: never leaves a half-written file
            return
        except PermissionError:
            if i == 4:
                raise
            time.sleep(0.2)


def check_folder(path):
    """Return an error message, or "" if the app can keep its data in this folder."""
    if not os.path.isabs(path):
        return "Use the full path of the folder, for example S:\\Team\\Docs or \\\\server\\share\\Docs"
    if not os.path.isdir(path):
        return "That folder does not exist, or this computer cannot reach it. Create it first, then try again."
    test = os.path.join(path, ".cairn_log_write_test_%s" % TMP_TAG)
    try:
        with open(test, "w") as f:
            f.write("ok")
        os.remove(test)
    except OSError:
        return "Cairn Log cannot save files in that folder. Check that you can create files there."
    return ""


def info():
    target = DATA_FILE
    return {"dataFile": target, "folder": os.path.dirname(target), "backups": backup_dir(),
            "defaultFile": DEFAULT_DATA, "isDefault": os.path.abspath(target) == os.path.abspath(DEFAULT_DATA),
            "fromCommandLine": DATA_FROM_ARG, "rev": rev_of(target)}


# ------------------------------------------------------------------ web server
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STATIC_DIR, **kwargs)

    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def _json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _same_origin(self):
        # Block other web pages from writing through the browser.
        origin = self.headers.get("Origin")
        return not origin or origin == "http://%s" % self.headers.get("Host", "")

    def _read_json(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BODY:
            return None
        try:
            return json.loads(self.rfile.read(length).decode("utf-8"))
        except ValueError:
            return None

    def _current(self):
        if not os.path.exists(DATA_FILE):
            return {"data": None, "rev": ""}
        rev = rev_of(DATA_FILE)
        return {"data": read_json(DATA_FILE), "rev": rev}

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/rev":
            return self._json(200, {"rev": rev_of(DATA_FILE)})
        if path == "/api/data":
            with _lock:
                try:
                    return self._json(200, self._current())
                except (OSError, ValueError) as e:
                    return self._json(500, {"error": "Could not read the data file: %s" % e})
        if path == "/api/settings":
            return self._json(200, info())
        if path.startswith("/api/"):
            return self._json(404, {"error": "not found"})
        return super().do_GET()

    def do_PUT(self):
        path = self.path.split("?")[0]
        if path not in ("/api/data", "/api/settings"):
            return self._json(404, {"error": "not found"})
        if not self._same_origin():
            return self._json(403, {"error": "forbidden"})
        obj = self._read_json()
        if not isinstance(obj, dict):
            return self._json(400, {"error": "invalid JSON or size"})

        if path == "/api/settings":
            return self._settings(obj)

        data = obj.get("data")
        if not isinstance(data, dict) or not isinstance(data.get("pages"), list) or not isinstance(data.get("spaces"), list):
            return self._json(400, {"error": "unexpected data shape"})
        with _lock:
            try:
                with FileLock(DATA_FILE):
                    current = rev_of(DATA_FILE)
                    if current and obj.get("rev") != current:
                        # Someone else saved since this browser last loaded: send their version back to merge.
                        return self._json(409, self._current())
                    make_backup()
                    write_data(data)
                    return self._json(200, {"ok": True, "rev": rev_of(DATA_FILE)})
            except (OSError, ValueError) as e:
                return self._json(500, {"error": "Could not save: %s" % e})

    def _settings(self, obj):
        global DATA_FILE
        if DATA_FROM_ARG:
            return self._json(400, {"error": "The data file was set when Cairn Log was started (--data), so it cannot be changed here."})
        folder = obj.get("folder", "")
        if not isinstance(folder, str):
            return self._json(400, {"error": "unexpected data shape"})
        folder = folder.strip().strip('"')
        with _lock:
            if not folder:
                target = DEFAULT_DATA
                joined = os.path.exists(target)
            else:
                folder = os.path.abspath(os.path.expanduser(folder))
                err = check_folder(folder)
                if err:
                    return self._json(400, {"error": err})
                target = os.path.join(folder, DATA_NAME)
                joined = os.path.exists(target)
                if not joined and os.path.exists(DATA_FILE):
                    # The first person to use this folder starts it with their own pages.
                    try:
                        with FileLock(target):
                            shutil.copyfile(DATA_FILE, target)
                    except OSError as e:
                        return self._json(500, {"error": "Could not copy your pages into that folder: %s" % e})
            settings = load_settings()
            settings["data_file"] = "" if target == DEFAULT_DATA else target
            try:
                save_settings(settings)
            except OSError as e:
                return self._json(500, {"error": "Could not save the setting: %s" % e})
            DATA_FILE = target
            out = info()
            out["joined"] = joined
            return self._json(200, out)

    do_POST = do_PUT


def main():
    global DATA_FILE, DATA_FROM_ARG
    ap = argparse.ArgumentParser(description="Cairn Log Lite: team notes and documentation")
    ap.add_argument("--port", type=int, default=8766)
    ap.add_argument("--no-browser", action="store_true")
    ap.add_argument("--data", default="", help="path to the JSON data file (for example in a shared team folder)")
    args = ap.parse_args()

    if args.data:
        DATA_FILE = os.path.abspath(args.data)
        DATA_FROM_ARG = True
    else:
        chosen = load_settings().get("data_file", "")
        DATA_FILE = chosen if chosen else DEFAULT_DATA
        if chosen and not os.path.isdir(os.path.dirname(chosen)):
            print(" WARNING: the team folder %s cannot be reached right now." % os.path.dirname(chosen))
            print(" Check the network drive or VPN, then restart Cairn Log.")

    server = None
    port = args.port
    for p in range(args.port, args.port + 20):
        try:
            # 127.0.0.1 only: the app is never reachable from other computers.
            server = ThreadingHTTPServer(("127.0.0.1", p), Handler)
            port = p
            break
        except OSError:
            continue
    if server is None:
        print("Could not find a free port near %d." % args.port)
        sys.exit(1)

    url = "http://127.0.0.1:%d/" % port
    print("=" * 64)
    print(" Cairn Log Lite is running at  %s" % url)
    print(" Data file: %s" % DATA_FILE)
    print(" Keep this window open while you use Cairn Log.")
    print(" Press Ctrl+C (or close this window) to stop.")
    print("=" * 64)
    if not args.no_browser:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
