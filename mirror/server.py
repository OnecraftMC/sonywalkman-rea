#!/usr/bin/env python3
"""Static mirror server for sonywalkman.aiziza.com.

Serves ./public with Next.js-style clean URLs, Range support for media,
replayed RSC flight payloads, and a local stand-in for POST /api/newsletter.
No third-party dependencies.
"""
import http.server
import json
import os
import re
import socketserver
import sys
import time
from urllib.parse import unquote, urlparse

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")
PORT = int(os.environ.get("PORT", "3000"))
HOST = os.environ.get("HOST", "127.0.0.1")

MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".ttf": "font/ttf",
    ".otf": "font/otf",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".glb": "model/gltf-binary",
    ".wasm": "application/wasm",
}

# Route -> captured Next.js RSC flight payload (served when ?_rsc=... is present).
RSC_BY_PATH = {
    "/": "index.yIp22O3xgPPxC28X.txt",
    "/gallery": "gallery.kS_aVEtzTkdoTNAM.txt",
    "/legal/privacy-policy": "legal_privacy-policy.25_mg2PdWCPGdmIP.txt",
    "/legal/cookie-policy": "legal_cookie-policy.fuZLVMgyfVJolook.txt",
}


class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "nginx"

    def log_message(self, fmt, *args):
        if os.environ.get("QUIET") != "1":
            sys.stderr.write("%s %s\n" % (self.address_string(), fmt % args))

    # ---- helpers -------------------------------------------------------
    def _resolve(self, path):
        """Map a URL path to a file under ROOT, or None."""
        path = unquote(path)
        if "\x00" in path or ".." in path.split("/"):
            return None
        rel = path.lstrip("/")
        full = os.path.normpath(os.path.join(ROOT, rel))
        if not (full == ROOT or full.startswith(ROOT + os.sep)):
            return None
        if os.path.isdir(full):
            for cand in ("index.html",):
                idx = os.path.join(full, cand)
                if os.path.isfile(idx):
                    return idx
            return None
        if os.path.isfile(full):
            return full
        # clean URL: /gallery -> /gallery/index.html, /legal/x -> /legal/x/index.html
        idx = os.path.join(full, "index.html")
        if os.path.isfile(idx):
            return idx
        # /gallery/ -> handled by isdir above; /foo.html direct
        return None

    def _common_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")

    def _send_json(self, status, payload):
        body = json.dumps(payload, separators=(",", ":")).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self._common_headers()
        self.end_headers()
        self.wfile.write(body)

    def _send_bytes(self, status, body, ctype, cache="public, max-age=3600"):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        if cache:
            self.send_header("Cache-Control", cache)
        self._common_headers()
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    # ---- HTTP methods --------------------------------------------------
    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        # RSC flight payload for client-side navigation
        if "_rsc" in parsed.query:
            name = RSC_BY_PATH.get(path.rstrip("/") or "/")
            if name:
                fp = os.path.join(ROOT, "_rsc", name)
                if os.path.isfile(fp):
                    with open(fp, "rb") as f:
                        body = f.read()
                    self._send_bytes(
                        200,
                        body,
                        "text/x-component; charset=utf-8",
                        cache="no-store",
                    )
                    self.send_header  # noqa
                    return
            # Unknown route/state: let the client fall back to a full load.
            self._send_bytes(404, b"", "text/plain; charset=utf-8", cache="no-store")
            return

        fp = self._resolve(path)
        if not fp:
            self._send_bytes(
                404,
                b"<!doctype html><meta charset=utf-8><title>404</title><h1>404</h1>",
                "text/html; charset=utf-8",
                cache="no-store",
            )
            return

        ext = os.path.splitext(fp)[1].lower()
        ctype = MIME.get(ext, "application/octet-stream")
        size = os.path.getsize(fp)
        cache = "public, max-age=3600"
        if "/_next/static/" in fp or "/_optimized/" in fp:
            cache = "public, max-age=31536000, immutable"

        range_header = self.headers.get("Range")
        if range_header and ext in (".mp4", ".webm", ".glb"):
            m = re.match(r"bytes=(\d*)-(\d*)$", range_header.strip())
            if m:
                start = int(m.group(1)) if m.group(1) else 0
                end = int(m.group(2)) if m.group(2) else size - 1
                end = min(end, size - 1)
                if start > end or start >= size:
                    self.send_response(416)
                    self.send_header("Content-Range", "bytes */%d" % size)
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                length = end - start + 1
                self.send_response(206)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Range", "bytes %d-%d/%d" % (start, end, size))
                self.send_header("Content-Length", str(length))
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Cache-Control", cache)
                self._common_headers()
                self.end_headers()
                if self.command == "HEAD":
                    return
                with open(fp, "rb") as f:
                    f.seek(start)
                    remaining = length
                    while remaining > 0:
                        chunk = f.read(min(64 * 1024, remaining))
                        if not chunk:
                            break
                        self.wfile.write(chunk)
                        remaining -= len(chunk)
                return

        with open(fp, "rb") as f:
            body = f.read()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", cache)
        self._common_headers()
        if ext == ".html":
            self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path.rstrip("/") == "/api/newsletter":
            length = int(self.headers.get("Content-Length") or 0)
            raw = self.rfile.read(length) if length else b""
            accept = (self.headers.get("Accept") or "").lower()
            if "application/json" not in accept:
                self._send_json(415, {"ok": False, "error": "failed"})
                return
            text = raw.decode("utf-8", "replace")
            ctype = (self.headers.get("Content-Type") or "").lower()
            ctype_raw = self.headers.get("Content-Type") or ""
            fields = {}
            if "multipart/form-data" in ctype:
                boundary = ctype_raw.split("boundary=")[-1].strip('"')
                for part in text.split("--" + boundary):
                    if "name=" not in part:
                        continue
                    head, _, value = part.partition("\r\n\r\n")
                    name = re.search(r'name="([^"]+)"', head)
                    if name:
                        fields[name.group(1)] = value.strip()
            else:
                for k, v in re.findall(r"([^=&]+)=([^&]*)", text):
                    fields[unquote(k)] = unquote(v.replace("+", " "))
            full_name = (fields.get("full_name") or "").strip()
            email = (fields.get("email") or "").strip()
            if not full_name:
                self._send_json(400, {"ok": False, "error": "invalid-name"})
                return
            if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email):
                self._send_json(400, {"ok": False, "error": "invalid-email"})
                return
            if not fields.get("consent"):
                self._send_json(400, {"ok": False, "error": "consent"})
                return
            time.sleep(0.4)
            self._send_json(200, {"ok": True})
            return
        self._send_json(404, {"ok": False, "error": "not-found"})

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Allow", "GET, HEAD, POST, OPTIONS")
        self.send_header("Content-Length", "0")
        self.end_headers()


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    port = int(os.environ.get("PORT", PORT))
    host = os.environ.get("HOST", HOST)
    with Server((host, port), Handler) as httpd:
        print("Serving %s on http://%s:%d" % (ROOT, host, port), flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
