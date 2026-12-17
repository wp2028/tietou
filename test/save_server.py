# 本地测试用：接收页面生成的图片（data URL）并保存到 tietou/listing/
import base64, http.server, os, re, sys
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'listing')
class H(http.server.BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', 'http://localhost:8765')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
    def do_OPTIONS(self):
        self.send_response(204); self._cors(); self.end_headers()
    def do_POST(self):
        m = re.match(r'^/save/([a-z0-9_-]+\.png)$', self.path)
        if not m:
            self.send_response(400); self._cors(); self.end_headers(); return
        n = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(n).decode()
        data = base64.b64decode(body.split(',', 1)[1])
        with open(os.path.join(OUT, m.group(1)), 'wb') as f: f.write(data)
        self.send_response(200); self._cors(); self.end_headers(); self.wfile.write(b'ok')
http.server.HTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8766), H).serve_forever()
