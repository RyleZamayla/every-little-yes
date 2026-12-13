#!/usr/bin/env python3
"""Local preview server for the story.

Why not plain `python3 -m http.server`? iPhone Safari won't play audio or video
unless the server supports byte-range requests, and that server doesn't.

Usage:  python3 serve.py          (then open http://localhost:8000)
        python3 serve.py 8080     (another port)
"""
import http.server
import os
import re
import socket
import sys

MIME = {
    '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.aac': 'audio/aac', '.wav': 'audio/wav',
    '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm',
    '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, **MIME}

    def end_headers(self):
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Cache-Control', 'no-store')  # always see your latest edits
        super().end_headers()

    def send_head(self):
        rng = self.headers.get('Range')
        path = self.translate_path(self.path)
        if not rng or not os.path.isfile(path):
            return super().send_head()
        m = re.match(r'bytes=(\d*)-(\d*)', rng)
        size = os.path.getsize(path)
        if not m:
            return super().send_head()
        start, end = m.group(1), m.group(2)
        if start == '':                      # "bytes=-500" = last 500 bytes
            start, end = max(0, size - int(end or 0)), size - 1
        else:
            start, end = int(start), min(int(end) if end else size - 1, size - 1)
        if start >= size or start > end:
            self.send_error(416, 'Requested Range Not Satisfiable')
            return None
        f = open(path, 'rb')
        f.seek(start)
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length', str(end - start + 1))
        self.end_headers()
        self._remaining = end - start + 1
        return f

    def copyfile(self, source, outputfile):
        remaining = getattr(self, '_remaining', None)
        if remaining is None:
            return super().copyfile(source, outputfile)
        while remaining > 0:
            chunk = source.read(min(64 * 1024, remaining))
            if not chunk:
                break
            try:
                outputfile.write(chunk)
            except (BrokenPipeError, ConnectionResetError):
                break  # Safari often closes media requests early; that's fine
            remaining -= len(chunk)
        self._remaining = None

    def log_message(self, fmt, *args):
        pass  # keep the terminal quiet


def lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('10.255.255.255', 1))
        return s.getsockname()[0]
    except OSError:
        return None


if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    ip = lan_ip()
    print(f'On this Mac:  http://localhost:{port}')
    if ip:
        print(f'On iPhone:    http://{ip}:{port}   (same Wi-Fi)')
    print('Ctrl+C to stop.')
    http.server.ThreadingHTTPServer(('', port), Handler).serve_forever()
