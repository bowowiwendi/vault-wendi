#!/usr/bin/env python3
"""MCP server lokal Vault Wendi (stdio, JSON-RPC 2.0), zero-knowledge.

Kata sandi utama HANYA ada di mesin ini: dibaca dari env
VAULT_MASTER_PASSWORD atau file env mode 600 (VAULT_ENV_FILE, default
~/.vault-mcp.env). Kata sandi utama tidak pernah dikirim ke server.
MCP menurunkan kunci lokal persis seperti frontend vault-wendi:
PBKDF2-SHA256 (iterasi dari server, salt dari /api/prelogin) -> kunci
AES-GCM 256-bit; auth hash terpisah pola Bitwarden (PBKDF2 1 iterasi,
salt = kata sandi utama) untuk login. Item diambil terenkripsi dari API
Worker lalu didekripsi lokal. Kata sandi item tidak pernah ditulis ke log.

Env (pilih salah satu cara autentikasi):
  VAULT_API_KEY          API key vault (vw_...), dibuat di web vault atau
                         otomatis oleh installer pairing agent.
                         HANYA autentikasi; dekripsi butuh material lokal.
  VAULT_EMAIL            email akun vault (wajib tanpa API key, opsional
                         dengan API key karena diambil dari /api/whoami)
  VAULT_MASTER_PASSWORD  kata sandi utama (hanya lokal), ATAU
  VAULT_KEY_BITS         kunci vault 32 byte base64 hasil pairing agent
                         (installer 1 perintah). Setara kata sandi utama
                         untuk dekripsi item — jaga seperti kata sandi,
                         file env mode 600. Tidak bisa login web/membuat
                         API key; akses server dicabut per agent dari
                         web vault.
  VAULT_URL              opsional, default https://vault-wendi.bowowiwendi.workers.dev
  VAULT_ENV_FILE         opsional, file KEY=VALUE mode 600 pengganti env

Tools: vault_list (id + nama + tipe item saja), vault_get (satu item
lengkap dengan daftar field), vault_add, vault_delete.

Skema item FLEKSIBEL: payload terenkripsi {type, name, fields:[{label,
value, secret}]}. type hanya petunjuk template (login, api_key, env, mcp,
note, custom); field bebas ditambah/dihapus sesukanya, secret=true berarti
disembunyikan di UI dan ada tombol salin. Item lama {username, password,
notes} tanpa type/fields dipetakan ke field saat dibaca (normalize),
tidak perlu migrasi.

Pasang ke agen MCP (AX/Hermes/dll) sebagai server stdio:
  command: python3, args: ["/path/ke/vault-wendi/mcp/mcp_server.py"]
  env: VAULT_API_KEY + VAULT_MASTER_PASSWORD (disarankan), atau
       VAULT_EMAIL + VAULT_MASTER_PASSWORD (atau VAULT_ENV_FILE)

Butuh paket `cryptography` untuk AES-GCM.
"""
import base64
import hashlib
import json
import os
import subprocess
import sys
import urllib.parse

DEFAULT_URL = "https://vault-wendi.bowowiwendi.workers.dev"

_cfg = None
_session = None  # {"token": str, "key": bytes}


def config():
    global _cfg
    if _cfg is None:
        _cfg = {}
        path = os.environ.get("VAULT_ENV_FILE") or os.path.expanduser("~/.vault-mcp.env")
        if os.path.exists(path):
            mode = os.stat(path).st_mode & 0o777
            if mode & 0o077:
                raise RuntimeError(
                    f"file env {path} harus mode 600 (sekarang {oct(mode)}); "
                    "kata sandi utama tidak boleh terbaca orang lain")
            with open(path) as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        k, v = line.split("=", 1)
                        _cfg[k.strip()] = v.strip().strip('"').strip("'")
        for k in ("VAULT_EMAIL", "VAULT_MASTER_PASSWORD", "VAULT_API_KEY",
                  "VAULT_KEY_BITS", "VAULT_URL"):
            if os.environ.get(k):
                _cfg[k] = os.environ[k]
        _cfg.setdefault("VAULT_URL", DEFAULT_URL)
        missing = []
        if not _cfg.get("VAULT_MASTER_PASSWORD") and not _cfg.get("VAULT_KEY_BITS"):
            missing.append("VAULT_MASTER_PASSWORD atau VAULT_KEY_BITS (pairing)")
        if not _cfg.get("VAULT_API_KEY") and not _cfg.get("VAULT_EMAIL"):
            missing.append("VAULT_API_KEY atau VAULT_EMAIL")
        if _cfg.get("VAULT_KEY_BITS") and not _cfg.get("VAULT_API_KEY"):
            missing.append("VAULT_API_KEY (wajib bersama VAULT_KEY_BITS)")
        if missing:
            raise RuntimeError(
                "env belum lengkap: " + ", ".join(missing) +
                " (isi lewat env MCP atau file VAULT_ENV_FILE mode 600)")
    return _cfg


def api(path, data=None, token=None, method=None):
    # Transport curl: urllib lewat proxy egress VM responsnya sering hilang
    # di tengah (request sampai, respons tidak), yang membuat POST dobel
    # bila di-retry. curl terbukti utuh di deploy.py vault ini.
    cfg = config()
    method = method or ("POST" if data is not None else "GET")
    args = ["curl", "-s", "--max-time", "60", "-X", method,
            "-H", "Content-Type: application/json",
            "-H", "User-Agent: vault-wendi-mcp/1.0",
            "-w", "\n%{http_code}"]
    if token:
        args += ["-H", "Authorization: Bearer " + token]
    if data is not None:
        args += ["--data-binary", "@-"]
    args.append(cfg["VAULT_URL"].rstrip("/") + path)
    last = None
    attempts = 1 if (method == "POST" and path == "/api/items") else 4
    for _ in range(attempts):
        r = subprocess.run(args, input=json.dumps(data) if data is not None else None,
                           capture_output=True, text=True)
        body, _, code = r.stdout.rpartition("\n")
        if r.returncode == 0 and code.isdigit():
            parsed = json.loads(body or "{}")
            if int(code) >= 400:
                raise RuntimeError(f"API {path} gagal {code}: {parsed.get('error', '')}")
            return parsed
        last = r.stderr.strip() or f"curl exit {r.returncode}"
    raise RuntimeError(f"API {path} gagal: {last}")


def derive(password, salt, iterations):
    """Persis frontend: bits = PBKDF2(pw, salt, iter); auth = PBKDF2(bits, pw, 1)."""
    bits = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, iterations, 32)
    auth = hashlib.pbkdf2_hmac("sha256", bits, password.encode(), 1, 32)
    return bits, base64.b64encode(auth).decode()


def session():
    global _session
    if _session is None:
        cfg = config()
        if cfg.get("VAULT_KEY_BITS"):
            # Hasil pairing agent: kunci vault sudah ada lokal (terenkripsi
            # saat transit oleh kode pairing, server tak pernah melihatnya).
            key = base64.b64decode(cfg["VAULT_KEY_BITS"])
            if len(key) != 32:
                raise RuntimeError("VAULT_KEY_BITS harus 32 byte base64")
            _session = {"token": cfg["VAULT_API_KEY"], "key": key}
        elif cfg.get("VAULT_API_KEY"):
            # API key = autentikasi saja. Salt diambil via /api/whoami,
            # kunci dekripsi tetap diturunkan lokal dari kata sandi utama.
            who = api("/api/whoami", token=cfg["VAULT_API_KEY"])
            key, _ = derive(cfg["VAULT_MASTER_PASSWORD"],
                            base64.b64decode(who["salt"]),
                            int(who["iterations"]))
            _session = {"token": cfg["VAULT_API_KEY"], "key": key}
        else:
            email = cfg["VAULT_EMAIL"].strip().lower()
            pre = api("/api/prelogin?email=" + urllib.parse.quote(email))
            key, auth_hash = derive(cfg["VAULT_MASTER_PASSWORD"],
                                     base64.b64decode(pre["salt"]),
                                     int(pre["iterations"]))
            res = api("/api/login", {"email": email, "authHash": auth_hash})
            _session = {"token": res["token"], "key": key}
    return _session


def decrypt_item(item, key):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    pt = AESGCM(key).decrypt(base64.b64decode(item["iv"]),
                             base64.b64decode(item["ciphertext"]), None)
    return json.loads(pt.decode())


def encrypt_item(obj, key):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    iv = os.urandom(12)
    ct = AESGCM(key).encrypt(iv, json.dumps(obj, ensure_ascii=False).encode(), None)
    return {"iv": base64.b64encode(iv).decode(),
            "ciphertext": base64.b64encode(ct).decode()}


def fetch_items():
    s = session()
    return s, api("/api/items", token=s["token"])["items"]


TYPES = ("login", "api_key", "env", "mcp", "note", "custom")

# Petakan kunci lama/terstruktur ke field (label, kunci, rahasia).
_LEGACY = [("Username", "username", False), ("Kata sandi", "password", True),
           ("Provider", "provider", False), ("Base URL", "base_url", False),
           ("Model", "model", False), ("API Key", "api_key", True),
           ("Nama Variabel", "env_name", False), ("Nilai", "value", True),
           ("URL", "url", False), ("Transport", "transport", False),
           ("Header Auth", "auth_header", False),
           ("Perintah Stdio", "command", False), ("Catatan", "notes", False)]


def normalize(obj):
    """Item apa pun -> {name, type, fields:[{label,value,secret}]}."""
    if isinstance(obj.get("fields"), list):
        fields = [{"label": str(f.get("label", "")),
                   "value": str(f.get("value", "")),
                   "secret": bool(f.get("secret"))}
                  for f in obj["fields"] if isinstance(f, dict)]
    else:
        fields = [{"label": label, "value": str(obj[key]), "secret": secret}
                  for label, key, secret in _LEGACY if obj.get(key)]
    typ = obj.get("type") if obj.get("type") in TYPES else "login"
    return {"name": obj.get("name", ""), "type": typ, "fields": fields}


def tool_list():
    s, items = fetch_items()
    out = []
    for it in items:
        try:
            o = normalize(decrypt_item(it, s["key"]))
            out.append({"id": it["id"], "name": o["name"], "type": o["type"]})
        except Exception:
            out.append({"id": it["id"], "name": "(tidak bisa didekripsi)",
                        "type": "login"})
    return {"count": len(out), "items": out}


def tool_get(item_id=None, name=None):
    s, items = fetch_items()
    for it in items:
        if item_id is not None and it["id"] != item_id:
            continue
        obj = normalize(decrypt_item(it, s["key"]))
        if name is not None and obj["name"].lower() != name.lower():
            continue
        return {"id": it["id"], **obj}
    raise RuntimeError("item tidak ditemukan")


def tool_add(name, type="custom", fields=None, username="", password="",
             notes="", provider="", base_url="", model="", api_key="",
             env_name="", value="", url="", transport="", auth_header="",
             command=""):
    """Tambah item fleksibel. Utamakan fields=[{label,value,secret}];
    argumen terstruktur lama tetap diterima dan dipetakan ke field."""
    s = session()
    if fields:
        fl = [{"label": str(f.get("label", "")), "value": str(f.get("value", "")),
               "secret": bool(f.get("secret"))}
              for f in fields if isinstance(f, dict) and f.get("label")]
    else:
        raw = {"username": username, "password": password, "notes": notes,
               "provider": provider, "base_url": base_url, "model": model,
               "api_key": api_key, "env_name": env_name, "value": value,
               "url": url, "transport": transport,
               "auth_header": auth_header, "command": command}
        fl = [{"label": label, "value": str(raw[key]), "secret": secret}
              for label, key, secret in _LEGACY if raw.get(key)]
    obj = {"type": type if type in TYPES else "custom",
           "name": name, "fields": fl}
    res = api("/api/items", encrypt_item(obj, s["key"]), token=s["token"])
    return {"id": res["id"], "name": name, "type": obj["type"], "added": True}


def tool_delete(item_id):
    s = session()
    api(f"/api/items/{int(item_id)}", token=s["token"], method="DELETE")
    return {"id": int(item_id), "deleted": True}


TOOLS = {
    "vault_list": {
        "description": "Daftar item Vault Wendi: id, nama, dan tipe saja, tanpa nilai field. Dekripsi lokal, kata sandi utama tidak pernah dikirim ke server.",
        "inputSchema": {"type": "object", "properties": {}},
        "fn": lambda a: tool_list(),
    },
    "vault_get": {
        "description": "Ambil satu item Vault Wendi lengkap (nama, tipe, daftar field label/value/secret) berdasarkan id atau nama persis. Item lama dipetakan ke field. Didekripsi lokal.",
        "inputSchema": {"type": "object", "properties": {
            "id": {"type": "integer"}, "name": {"type": "string"}}},
        "fn": lambda a: tool_get(a.get("id"), a.get("name")),
    },
    "vault_add": {
        "description": "Tambah item fleksibel ke Vault Wendi: name + type (login/api_key/env/mcp/note/custom, hanya petunjuk template) + fields bebas [{label, value, secret}]. Argumen terstruktur (username/password/provider/base_url/model/api_key/env_name/value/url/transport/auth_header/command/notes) juga diterima dan dipetakan ke field. Item dienkripsi AES-GCM lokal sebelum dikirim; server hanya menerima ciphertext.",
        "inputSchema": {"type": "object", "properties": {
            "name": {"type": "string"},
            "type": {"type": "string", "enum": list(TYPES)},
            "fields": {"type": "array", "items": {"type": "object",
                "properties": {"label": {"type": "string"},
                               "value": {"type": "string"},
                               "secret": {"type": "boolean"}},
                "required": ["label"]}},
            "username": {"type": "string"}, "password": {"type": "string"},
            "notes": {"type": "string"}, "provider": {"type": "string"},
            "base_url": {"type": "string"}, "model": {"type": "string"},
            "api_key": {"type": "string"}, "env_name": {"type": "string"},
            "value": {"type": "string"}, "url": {"type": "string"},
            "transport": {"type": "string"},
            "auth_header": {"type": "string"}, "command": {"type": "string"}},
            "required": ["name"]},
        "fn": lambda a: tool_add(
            a["name"], a.get("type", "custom"), a.get("fields"),
            a.get("username", ""), a.get("password", ""), a.get("notes", ""),
            a.get("provider", ""), a.get("base_url", ""), a.get("model", ""),
            a.get("api_key", ""), a.get("env_name", ""), a.get("value", ""),
            a.get("url", ""), a.get("transport", ""),
            a.get("auth_header", ""), a.get("command", "")),
    },
    "vault_delete": {
        "description": "Hapus satu item Vault Wendi berdasarkan id dari vault_list.",
        "inputSchema": {"type": "object", "properties": {
            "id": {"type": "integer"}}, "required": ["id"]},
        "fn": lambda a: tool_delete(a["id"]),
    },
}


def handle(req):
    method = req.get("method")
    rid = req.get("id")
    if method == "initialize":
        return {"jsonrpc": "2.0", "id": rid, "result": {
            "protocolVersion": "2024-11-05",
            "capabilities": {"tools": {}},
            "serverInfo": {"name": "vault-wendi", "version": "1.0.0"}}}
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": rid, "result": {"tools": [
            {"name": n, "description": t["description"],
             "inputSchema": t["inputSchema"]} for n, t in TOOLS.items()]}}
    if method == "tools/call":
        params = req.get("params") or {}
        tool = TOOLS.get(params.get("name"))
        if not tool:
            return {"jsonrpc": "2.0", "id": rid, "error": {
                "code": -32602, "message": f"tool tidak dikenal: {params.get('name')}"}}
        try:
            result = tool["fn"](params.get("arguments") or {})
            return {"jsonrpc": "2.0", "id": rid, "result": {"content": [
                {"type": "text", "text": json.dumps(result, ensure_ascii=False)}]}}
        except Exception as exc:
            return {"jsonrpc": "2.0", "id": rid, "result": {
                "isError": True, "content": [
                    {"type": "text", "text": f"error: {exc}"}]}}
    if rid is None:
        return None
    return {"jsonrpc": "2.0", "id": rid, "error": {
        "code": -32601, "message": f"method tidak dikenal: {method}"}}


def main():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        resp = handle(json.loads(line))
        if resp is not None:
            print(json.dumps(resp), flush=True)


if __name__ == "__main__":
    main()
