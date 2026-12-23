"""Shows the finished one-file tree to devices on the same local network, and nothing else. Run: python3 -I research/share.py   Stop: Ctrl-C"""
import ipaddress, json, os, subprocess, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
R = os.path.dirname(os.path.abspath(__file__)); S = json.load(open(os.path.join(R, "settings.json"), encoding="utf-8")); PORT = 8766
FILE = os.path.join(os.path.dirname(R), (S.get("title") or (f"Arbre de la famille {S['family']}" if S.get("family") else "Arbre de famille")).replace("/", "-") + ".html")      # the same name as in build.py
if not os.path.exists(FILE): sys.exit("Run research/build.py first.")
sh = lambda *a: subprocess.run(a, capture_output=True, text=True).stdout.strip()
card = next((l.split()[1] for l in sh("/sbin/route", "-n", "get", "default").splitlines() if "interface:" in l), "en0")
IP = sh("/usr/sbin/ipconfig", "getifaddr", card)
if not IP or not ipaddress.ip_address(IP).is_private: sys.exit("No local network address found: connect to the Wi-Fi first.")
NET = ipaddress.ip_network(IP + "/" + (sh("/usr/sbin/ipconfig", "getoption", card, "subnet_mask") or "255.255.255.0"), strict=False)
HOSTS = {f"{IP}:{PORT}", f"{sh('/usr/sbin/scutil', '--get', 'LocalHostName')}.local:{PORT}".lower()}
class Page(BaseHTTPRequestHandler):
    timeout = 30
    def do_GET(self, body=True):
        if ipaddress.ip_address(self.client_address[0]) not in NET or self.headers.get("Host", "").lower() not in HOSTS: return self.send_error(403)
        if self.path.split("?")[0] != "/": return self.send_error(404)
        data = open(FILE, "rb").read()                                     # read each time, so a rebuilt tree shows at once
        self.send_response(200)
        for k, v in (("Content-Type", "text/html; charset=utf-8"), ("Content-Length", str(len(data))), ("Cache-Control", "no-store"), ("X-Robots-Tag", "noindex")): self.send_header(k, v)
        self.end_headers()
        if body: self.wfile.write(data)
    def do_HEAD(self): self.do_GET(False)
print(f"http://{IP}:{PORT}/   ({NET} only)", flush=True)
ThreadingHTTPServer((IP, PORT), Page).serve_forever()                      # bound to the Wi-Fi address only
