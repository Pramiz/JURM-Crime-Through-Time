from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import threading
import webbrowser

root = Path(__file__).resolve().parent / "dist"
if not (root / "index.html").exists():
    raise SystemExit("The dist folder is missing. Extract the complete ZIP first.")

handler = partial(SimpleHTTPRequestHandler, directory=str(root))
for port in range(4173, 4184):
    try:
        server = ThreadingHTTPServer(("127.0.0.1", port), handler)
        break
    except OSError:
        continue
else:
    raise SystemExit("All local ports 4173–4183 are busy.")

url = f"http://127.0.0.1:{port}/"
print(f"JURM is running at {url}", flush=True)
print("Keep this window open. Press Ctrl+C to stop.", flush=True)
threading.Timer(0.75, lambda: webbrowser.open(url)).start()
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
