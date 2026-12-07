#!/usr/bin/env python3
"""
InBrowser Kanban Board - local server.

Uses only the Python 3 standard library. Serves the board in your browser at
http://127.0.0.1:8765 and saves everything to kanban_data.json next to this file.

Run:  python server.py            (or double-click Start Kanban.bat on Windows)
Options:  --port 9000   --no-browser   --data C:\\path\\to\\my_board.json
"""

import argparse
import datetime
import json
import os
import shutil
import sys
import threading
import webbrowser
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

APP_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(APP_DIR, "static")
DEFAULT_DATA = os.path.join(APP_DIR, "kanban_data.json")
MAX_BACKUPS = 20
MAX_BODY = 50 * 1024 * 1024  # 50 MB is far more than any board needs

_lock = threading.Lock()
DATA_FILE = DEFAULT_DATA
BACKUP_DIR = os.path.join(APP_DIR, "backups")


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
    target = os.path.join(BACKUP_DIR, "kanban_data_%s.json" % stamp)
    if not os.path.exists(target):
        shutil.copy2(DATA_FILE, target)
        backups = sorted(
            n for n in os.listdir(BACKUP_DIR)
            if n.startswith("kanban_data_") and n.endswith(".json")
        )
        for old in backups[:-MAX_BACKUPS]:
            try:
                os.remove(os.path.join(BACKUP_DIR, old))
            except OSError:
                pass


def save_data(obj):
    make_backup()
    tmp = DATA_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, DATA_FILE)  # atomic: never leaves a half-written file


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

    def do_GET(self):
        if self.path.split("?")[0] == "/api/data":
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
        if self.path.split("?")[0] != "/api/data":
            return self._json(404, {"error": "not found"})
        if not self._same_origin():
            return self._json(403, {"error": "forbidden"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BODY:
            return self._json(400, {"error": "bad size"})
        try:
            obj = json.loads(self.rfile.read(length).decode("utf-8"))
        except ValueError:
            return self._json(400, {"error": "invalid JSON"})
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
    global DATA_FILE, BACKUP_DIR
    ap = argparse.ArgumentParser(description="InBrowser Kanban Board")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--no-browser", action="store_true")
    ap.add_argument("--data", default=DEFAULT_DATA, help="path to the JSON data file")
    args = ap.parse_args()

    DATA_FILE = os.path.abspath(args.data)
    BACKUP_DIR = os.path.join(os.path.dirname(DATA_FILE), "backups")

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
    print(" InBrowser Kanban is running at  %s" % url)
    print(" Data file: %s" % DATA_FILE)
    print(" Keep this window open while you use the board.")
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
