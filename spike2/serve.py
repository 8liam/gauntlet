"""Serve the four public assets on a private tailnet address."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
import sys
from urllib.parse import urlsplit


class CourseHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=Path(__file__).resolve().parent, **kwargs)

    def send_head(self):
        if urlsplit(self.path).path not in {
            "/", "/index.html", "/style.css", "/telemetry.js", "/gauntlet.js"
        }:
            self.send_error(404)
            return None
        return super().send_head()


if __name__ == "__main__":
    ip = subprocess.check_output(["tailscale", "ip", "-4"], text=True).strip()
    with ThreadingHTTPServer((ip, int(sys.argv[1]) if len(sys.argv) > 1 else 48766), CourseHandler) as server:
        server.serve_forever()
