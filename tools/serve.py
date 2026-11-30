# Servidor local de desenvolvimento sem cache (python tools/serve.py [porta])
# Usa threads: navegadores abrem conexões ociosas (preconnect) que travariam um servidor de thread única.
import http.server
import sys
import os

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5391
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


with Server(('127.0.0.1', PORT), NoCache) as httpd:
    print(f'Foguetório em http://localhost:{PORT}', flush=True)
    httpd.serve_forever()
