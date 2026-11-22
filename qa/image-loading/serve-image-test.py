from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from time import sleep
from urllib.parse import urlsplit, urlunsplit


class ImageTestHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        url = urlsplit(self.path)
        segments = url.path.split("/", 2)
        mode = segments[1]
        if mode in {"slow", "failed"} and len(segments) > 2:
            self.path = urlunsplit(url._replace(path="/" + segments[2]))
            pulse_art = "/assets/game/pulse/" in self.path or "/assets/game/light3d/pulse-" in self.path
            if pulse_art:
                if mode == "failed":
                    self.send_error(404, "Simulated missing pulse image")
                    return
                sleep(12)
        super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("directory")
    parser.add_argument("--port", type=int, default=5393)
    args = parser.parse_args()
    handler = partial(ImageTestHandler, directory=args.directory)
    ThreadingHTTPServer(("127.0.0.1", args.port), handler).serve_forever()
