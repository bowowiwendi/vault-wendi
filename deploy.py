#!/usr/bin/env python3
"""Deploy Vault Wendi ke Cloudflare Workers via API v4.
Kunci dibaca internal dari ~/workspace/.env — jangan pernah echo nilainya.
D1: vault-db khusus."""
import json, os, subprocess, sys

env = {}
for line in open(os.path.expanduser("~/workspace/.env")):
    if "=" in line and not line.startswith("#"):
        k, v = line.strip().split("=", 1); env[k] = v
KEY, EMAIL = env.get("CLOUDFLARE_API_KEY", ""), env.get("CLOUDFLARE_EMAIL", "")
ACCT = "4afa8e739075e9c94d831f5ab1206053"
D1_ID = "ee9c9f35-a81a-477b-bee0-66f1461f34c6"  # vault-db
SCRIPT = "vault-wendi"
BASE = f"https://api.cloudflare.com/client/v4/accounts/{ACCT}"

def curl(args):
    r = subprocess.run(["curl", "-s", "--max-time", "60", "-H", f"X-Auth-Key: {KEY}",
                        "-H", f"X-Auth-Email: {EMAIL}"] + args, capture_output=True, text=True)
    return json.loads(r.stdout)

meta = json.dumps({"main_module": "index.js", "compatibility_date": "2026-11-21",
                   "bindings": [{"type": "d1", "name": "DB", "id": D1_ID}]})
root = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(root, "src/index.js")
# Suntik installer + MCP agent ke bundle Worker (route /install.py dan
# /mcp_server.py) agar 1 perintah installer selalu seversi dengan vault.
import base64, tempfile
code = open(src).read()
for placeholder, rel in (("__INSTALL_PY_B64__", "mcp/install.py"),
                         ("__MCP_SERVER_PY_B64__", "mcp/mcp_server.py")):
    data = open(os.path.join(root, rel), "rb").read()
    assert placeholder in code, placeholder
    code = code.replace(placeholder, base64.b64encode(data).decode())
tmpdir = tempfile.mkdtemp()
tmp_path = os.path.join(tmpdir, "index.js")
with open(tmp_path, "w") as tmp:
    tmp.write(code)
resp = curl(["-X", "PUT", f"{BASE}/workers/scripts/{SCRIPT}",
             "-F", f"metadata={meta};type=application/json",
             "-F", f"index.js=@{tmp_path};type=application/javascript+module"])
os.unlink(tmp_path); os.rmdir(tmpdir)
print("deploy success:", resp.get("success"), resp.get("errors") or "")
if not resp.get("success"): sys.exit(1)
resp = curl(["-X", "POST", f"{BASE}/workers/scripts/{SCRIPT}/subdomain",
             "-H", "Content-Type: application/json", "-d", '{"enabled":true}'])
print("subdomain success:", resp.get("success"), resp.get("result"))
