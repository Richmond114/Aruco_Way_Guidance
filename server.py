from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os,sys,webbrowser,threading
os.chdir(Path(__file__).resolve().parent)
class Handler(SimpleHTTPRequestHandler):
 def end_headers(self):
  self.send_header('Cache-Control','no-store, max-age=0')
  super().end_headers()
for port in range(8785,8795):
 try:
  server=ThreadingHTTPServer(('127.0.0.1',port),Handler)
  break
 except OSError: pass
else: raise SystemExit('No free local preview port.')
url=f'http://127.0.0.1:{port}/'
print('Open '+url,flush=True)
if '--open' in sys.argv: threading.Timer(0.5,lambda:webbrowser.open(url)).start()
try: server.serve_forever()
except KeyboardInterrupt: pass
finally: server.server_close()
