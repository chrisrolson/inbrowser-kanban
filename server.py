#!/usr/bin/env python3
"""
Cairn - local server for Cairn Stack (boards) and Cairn Log (docs).

Uses only the Python 3 standard library. Serves the board in your browser at
http://127.0.0.1:8765 and saves everything to cairn_data.json next to this file.

Run:  python server.py            (or double-click Start Cairn.bat on Windows)
Options:  --port 9000   --no-browser   --data C:\\path\\to\\my_board.json
"""

import argparse
import datetime
import json
import os
import re
import shutil
import sys
import threading
import time
import webbrowser
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

APP_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(APP_DIR, "static")
DEFAULT_DATA = os.path.join(APP_DIR, "cairn_data.json")
LEGACY_DATA = os.path.join(APP_DIR, "kanban_data.json")  # name used before the Cairn rename
MAX_BACKUPS = 20
MAX_RESTORE_POINTS = 5
MAX_FOLDER_COPIES = 14   # daily copies kept in the "other folder" (OneDrive, network drive...)
COPY_EVERY = 300         # seconds: at most one copy to the other folder every 5 minutes
BACKUP_NAME = re.compile(r"^cairn_(data|before_restore)_[0-9_\-]+\.json$")
MAX_BODY = 50 * 1024 * 1024  # 50 MB is far more than any board needs

_lock = threading.Lock()
DATA_FILE = DEFAULT_DATA
BACKUP_DIR = os.path.join(APP_DIR, "backups")
SETTINGS_FILE = os.path.join(APP_DIR, "cairn_settings.json")
# State of the copy to another folder, shown on the Backup page.
_copy = {"last": 0, "pending": False, "error": "", "file": ""}


def load_data():
    if not os.path.exists(DATA_FILE):
        return None
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def make_backup():
    """Keep one backup per hour of the data file, up to MAX_BACKUPS files."""
    if not os.path.exists(DATA_FILE):
        return
    os.makedirs(BACKUP_DIR, exist_ok=True)
    stamp = datetime.datetime.now().strftime("%Y-%m-%d_%H00")
    target = os.path.join(BACKUP_DIR, "cairn_data_%s.json" % stamp)
    if not os.path.exists(target):
        shutil.copy2(DATA_FILE, target)
        backups = sorted(
            n for n in os.listdir(BACKUP_DIR)
            if n.startswith("cairn_data_") and n.endswith(".json")
        )
        for old in backups[:-MAX_BACKUPS]:
            try:
                os.remove(os.path.join(BACKUP_DIR, old))
            except OSError:
                pass


def prune(prefix, keep, folder):
    names = sorted(n for n in os.listdir(folder) if n.startswith(prefix) and n.endswith(".json"))
    for old in names[:-keep] if keep else []:
        try:
            os.remove(os.path.join(folder, old))
        except OSError:
            pass


def make_restore_point():
    """Copy the current data aside before a restore replaces it."""
    if not os.path.exists(DATA_FILE):
        return ""
    os.makedirs(BACKUP_DIR, exist_ok=True)
    name = "cairn_before_restore_%s.json" % datetime.datetime.now().strftime("%Y-%m-%d_%H%M%S")
    shutil.copy2(DATA_FILE, os.path.join(BACKUP_DIR, name))
    prune("cairn_before_restore_", MAX_RESTORE_POINTS, BACKUP_DIR)
    return name


def list_backups():
    if not os.path.isdir(BACKUP_DIR):
        return []
    out = []
    for n in os.listdir(BACKUP_DIR):
        if BACKUP_NAME.match(n):
            st = os.stat(os.path.join(BACKUP_DIR, n))
            out.append({"name": n, "size": st.st_size, "mtime": int(st.st_mtime * 1000),
                        "kind": "before-restore" if "before_restore" in n else "hourly"})
    out.sort(key=lambda b: b["mtime"], reverse=True)
    return out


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


def copy_to_folder():
    """Copy the data file into the chosen other folder (one file per day, newest wins)."""
    with _lock:
        _copy["pending"] = False
        folder = load_settings().get("copy_dir", "")
        if not folder or not os.path.exists(DATA_FILE):
            return
        try:
            target = os.path.join(folder, "cairn_data_%s.json" % datetime.date.today().isoformat())
            tmp = target + ".tmp"
            shutil.copyfile(DATA_FILE, tmp)
            os.replace(tmp, target)
            prune("cairn_data_", MAX_FOLDER_COPIES, folder)
            _copy.update(last=int(time.time() * 1000), error="", file=target)
        except OSError as e:
            _copy["error"] = "Could not copy to %s: %s" % (folder, e.strerror or e)


def schedule_copy():
    """Called after each save: copies soon, but not more than once every few minutes."""
    if _copy["pending"] or not load_settings().get("copy_dir"):
        return
    _copy["pending"] = True
    wait = max(0.0, _copy["last"] / 1000.0 + COPY_EVERY - time.time())
    t = threading.Timer(wait, copy_to_folder)
    t.daemon = True
    t.start()


def check_folder(path):
    """Return an error message, or "" if Cairn can write copies into this folder."""
    if not os.path.isabs(path):
        return "Use the full path of the folder, for example C:\\Users\\you\\OneDrive\\Cairn backups"
    if not os.path.isdir(path):
        return "That folder does not exist. Create it first, then try again."
    test = os.path.join(path, ".cairn_write_test")
    try:
        with open(test, "w") as f:
            f.write("ok")
        os.remove(test)
    except OSError:
        return "Cairn cannot write to that folder."
    if os.path.abspath(path) == os.path.abspath(os.path.dirname(DATA_FILE)):
        return "Pick a different folder from the one Cairn runs in, so a lost laptop does not take both."
    return ""


def save_data(obj):
    make_backup()
    tmp = DATA_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, DATA_FILE)  # atomic: never leaves a half-written file
    schedule_copy()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STATIC_DIR, **kwargs)

    # Quieter console: only log errors and saves.
    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def _json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _same_origin(self):
        # Block other web pages from writing to the board through the browser.
        origin = self.headers.get("Origin")
        if not origin:
            return True
        host = self.headers.get("Host", "")
        return origin in ("http://%s" % host,)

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

    def _backup_info(self):
        settings = load_settings()
        return {"backups": list_backups(), "folder": BACKUP_DIR, "dataFile": DATA_FILE,
                "copyDir": settings.get("copy_dir", ""), "lastCopy": _copy["last"],
                "copyError": _copy["error"], "copyFile": _copy["file"]}

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/backups":
            with _lock:
                return self._json(200, self._backup_info())
        if path.startswith("/api/backups/"):
            name = path[len("/api/backups/"):]
            if not BACKUP_NAME.match(name):
                return self._json(404, {"error": "not found"})
            try:
                with open(os.path.join(BACKUP_DIR, name), "r", encoding="utf-8") as f:
                    return self._json(200, {"data": json.load(f)})
            except (OSError, ValueError) as e:
                return self._json(404, {"error": "Could not read that backup: %s" % e})
        if path == "/api/data":
            with _lock:
                try:
                    data = load_data()
                except (OSError, ValueError) as e:
                    return self._json(500, {"error": "Could not read data file: %s" % e})
            return self._json(200, {"data": data})
        if self.path.startswith("/api/"):
            return self._json(404, {"error": "not found"})
        return super().do_GET()

    def do_PUT(self):
        path = self.path.split("?")[0]
        if path not in ("/api/data", "/api/restore-point", "/api/settings", "/api/copy-now"):
            return self._json(404, {"error": "not found"})
        if not self._same_origin():
            return self._json(403, {"error": "forbidden"})
        if path == "/api/restore-point":
            with _lock:
                try:
                    name = make_restore_point()
                except OSError as e:
                    return self._json(500, {"error": "Could not keep a copy of the current data: %s" % e})
            return self._json(200, {"ok": True, "name": name})
        if path == "/api/copy-now":
            if not load_settings().get("copy_dir"):
                return self._json(400, {"error": "No folder is set."})
            copy_to_folder()
            with _lock:
                return self._json(200, self._backup_info())
        obj = self._read_json()
        if obj is None:
            return self._json(400, {"error": "invalid JSON or size"})
        if path == "/api/settings":
            if not isinstance(obj, dict) or not isinstance(obj.get("copyDir", ""), str):
                return self._json(400, {"error": "unexpected data shape"})
            folder = obj.get("copyDir", "").strip().strip('"')
            with _lock:
                if folder:
                    folder = os.path.abspath(os.path.expanduser(folder))
                    err = check_folder(folder)
                    if err:
                        return self._json(400, {"error": err})
                settings = load_settings()
                settings["copy_dir"] = folder
                try:
                    save_settings(settings)
                except OSError as e:
                    return self._json(500, {"error": "Could not save the setting: %s" % e})
                _copy.update(error="", file="", last=0)
            if folder:
                copy_to_folder()
            with _lock:
                return self._json(200, self._backup_info())
        if not isinstance(obj, dict) or not isinstance(obj.get("boards"), list):
            return self._json(400, {"error": "unexpected data shape"})
        with _lock:
            try:
                save_data(obj)
            except OSError as e:
                return self._json(500, {"error": "Could not save: %s" % e})
        return self._json(200, {"ok": True, "savedAt": datetime.datetime.now().isoformat()})

    do_POST = do_PUT


def main():
    global DATA_FILE, BACKUP_DIR, SETTINGS_FILE
    ap = argparse.ArgumentParser(description="Cairn: Cairn Stack boards and Cairn Log docs")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--no-browser", action="store_true")
    ap.add_argument("--data", default=DEFAULT_DATA, help="path to the JSON data file")
    args = ap.parse_args()

    # Data saved before the Cairn rename lives in kanban_data.json: rename it once so nothing is lost.
    if args.data == DEFAULT_DATA and not os.path.exists(DEFAULT_DATA) and os.path.exists(LEGACY_DATA):
        os.replace(LEGACY_DATA, DEFAULT_DATA)
        print(" Renamed kanban_data.json to cairn_data.json (your boards and docs are unchanged).")
    DATA_FILE = os.path.abspath(args.data)
    BACKUP_DIR = os.path.join(os.path.dirname(DATA_FILE), "backups")
    SETTINGS_FILE = os.path.join(os.path.dirname(DATA_FILE), "cairn_settings.json")

    server = None
    port = args.port
    for p in range(args.port, args.port + 20):
        try:
            # 127.0.0.1 only: the board is never reachable from other computers.
            server = ThreadingHTTPServer(("127.0.0.1", p), Handler)
            port = p
            break
        except OSError:
            continue
    if server is None:
        print("Could not find a free port near %d." % args.port)
        sys.exit(1)

    url = "http://127.0.0.1:%d/" % port
    print("=" * 60)
    print(" Cairn is running at  %s" % url)
    print(" Data file: %s" % DATA_FILE)
    print(" Keep this window open while you use Cairn.")
    print(" Press Ctrl+C (or close this window) to stop.")
    print("=" * 60)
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
