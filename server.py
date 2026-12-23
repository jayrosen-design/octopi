"""Local-only static preview plus the provider bridge in api/index.py. No stored keys."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import unquote, urlsplit
import os
from api.index import handler as Bridge

ROOT = Path(__file__).resolve().parent
class Handler(Bridge,SimpleHTTPRequestHandler):
    refusal='Local preview only.'
    speech_limit=12_000_000
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT),**kw)
    def end_headers(self):
        if not self.path.startswith('/api/'):
            self.send_header('Cache-Control','no-cache')
        super().end_headers()
    def allowed(self):
        host=self.headers.get('Host','')
        return host in ('127.0.0.1:8765','localhost:8765') and self.headers.get('Origin','http://'+host)=='http://'+host
    def server_keys(self):
        return os.getenv('UF_NAVIGATOR_API_KEY') or os.getenv('NAVIGATOR_TOOLKIT_API_KEY'),os.getenv('TAVILY_API_KEY')
    def hidden(self):
        # The file handler decodes the path, so the check has to decode it too.
        path=unquote(urlsplit(self.path).path).lower()
        return path.endswith(('.py','.env')) or '/.' in path
    def do_HEAD(self):
        if not self.allowed() or self.hidden():return self.send_error(404)
        return super().do_HEAD()
    def do_GET(self):
        if not self.allowed() or self.path=='/api/status':return super().do_GET()
        if self.hidden():return self.json_response(404,{'error':'Not found.'})
        if self.path=='/':self.path='/index.html'
        return SimpleHTTPRequestHandler.do_GET(self)
if __name__=='__main__':
    print('Deep Sea preview: http://127.0.0.1:8765',flush=True)
    ThreadingHTTPServer(('127.0.0.1',8765),Handler).serve_forever()
