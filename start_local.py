import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 4174


def main():
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    try:
        server = ThreadingHTTPServer((HOST, PORT), handler)
    except OSError as error:
        if (
            error.errno not in (98, 48, 10048)
            and getattr(error, "winerror", None) != 10048
        ):
            raise
        print("Port 4174 busy. Using another port with separate browser storage.")
        server = ThreadingHTTPServer((HOST, 0), handler)

    with server:
        url = f"http://{HOST}:{server.server_port}/"
        print(
            f"Before & After: {url}\nPreview: {url}?screen=S001&state=default\nCtrl+C to stop.",
            flush=True,
        )
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
