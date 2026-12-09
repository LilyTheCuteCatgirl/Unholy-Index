"""Build and serve the generated site, locally by default; --lan enables Wi-Fi access."""
import argparse
import socket
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from build import ROOT, build


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)
        return None


def local_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("192.0.2.1", 80))
            return sock.getsockname()[0]
    except OSError:
        return "YOUR-PC-IP"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8888)
    parser.add_argument("--lan", action="store_true", help="Allow other devices on your trusted local network")
    args = parser.parse_args()
    try:
        build()
        handler = partial(Handler, directory=str(ROOT / "dist"))
        with ThreadingHTTPServer(("0.0.0.0" if args.lan else "127.0.0.1", args.port), handler) as server:
            print(f"Computer: http://localhost:{args.port}", flush=True)
            if args.lan:
                print(f"Phone: http://{local_ip()}:{args.port} (same trusted Wi-Fi)", flush=True)
            print("Press Ctrl+C to stop.", flush=True)
            server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
    except (ValueError, OSError) as exc:
        raise SystemExit(str(exc)) from exc


if __name__ == "__main__":
    main()
