#!/usr/bin/env python3
"""Installer pairing agent Vault Wendi — 1 perintah, tanpa kata sandi utama.

Pakai (kode dari web vault -> Tambah Agent, berlaku 10 menit, sekali pakai):
  curl -fsSL https://vault-wendi.bowowiwendi.workers.dev/install.py | python3 - KODE

Kode pairing = "<id>.<rahasia>". Rahasia TIDAK dikirim ke server: yang
dikirim hanya SHA-256(rahasia) sebagai bukti klaim. Kunci vault di dalam
blob pairing terenkripsi AES-GCM dengan kunci turunan rahasia itu, jadi
server hanya pernah menyimpan ciphertext. Installer mendekripsinya lokal,
menulis env mode 600 (VAULT_API_KEY khusus agent ini + VAULT_KEY_BITS),
mengunduh mcp_server.py, mendaftarkan ke config Hermes bila ada, lalu
mengetes vault_list.

VAULT_KEY_BITS setara kata sandi utama untuk dekripsi item. Cabut akses
agent dari web vault (daftar Agent terhubung) bila VM tidak dipakai lagi.
"""
import base64
import hashlib
import json
import os
import shutil
import subprocess
import sys
import urllib.request

BASE = os.environ.get("VAULT_URL", "https://vault-wendi.bowowiwendi.workers.dev").rstrip("/")


def b64url_decode(s):
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def http_json(path, data=None):
    req = urllib.request.Request(
        BASE + path,
        data=json.dumps(data).encode() if data is not None else None,
        headers={"Content-Type": "application/json",
                 "User-Agent": "vault-wendi-installer/1.0"},
        method="POST" if data is not None else "GET")
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")
        try:
            msg = json.loads(body).get("error", body)
        except Exception:
            msg = body
        raise SystemExit(f"Gagal {path} ({e.code}): {msg}")


def ensure_cryptography():
    try:
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM  # noqa
        return AESGCM
    except ImportError:
        print("Memasang paket cryptography…")
        subprocess.run([sys.executable, "-m", "pip", "install", "--user",
                        "--quiet", "cryptography"], check=False)
        try:
            from cryptography.hazmat.primitives.ciphers.aead import AESGCM
            return AESGCM
        except ImportError:
            raise SystemExit("Paket cryptography tidak tersedia. Pasang dulu: "
                             "pip install cryptography")


def register_hermes(mcp_path, env_path):
    cfg_path = os.environ.get(
        "VAULT_HERMES_CONFIG",
        os.path.expanduser("~/.hermes/config.yaml"))
    snippet = (f"  vault-wendi:\n"
               f"    command: {sys.executable}\n"
               f"    args: [\"{mcp_path}\"]\n"
               f"    env:\n"
               f"      VAULT_ENV_FILE: \"{env_path}\"\n"
               f"    enabled: true\n")
    if not os.path.exists(cfg_path):
        return None, snippet
    with open(cfg_path) as f:
        text = f.read()
    if "vault-wendi:" in text:
        return f"config Hermes sudah punya vault-wendi ({cfg_path}), tidak diubah", snippet
    shutil.copy2(cfg_path, cfg_path + ".bak-vault-pairing")
    lines = text.splitlines(keepends=True)
    for i, line in enumerate(lines):
        if line.rstrip() == "mcp_servers:":
            lines[i + 1:i + 1] = [snippet]
            break
    else:
        if not text.endswith("\n"):
            text += "\n"
        lines = [text, "mcp_servers:\n", snippet]
    with open(cfg_path, "w") as f:
        f.writelines(lines)
    return f"terdaftar di config Hermes {cfg_path} (backup .bak-vault-pairing)", snippet


def main():
    if len(sys.argv) < 2 or "." not in sys.argv[1]:
        raise SystemExit(__doc__)
    pair_id, secret_b64 = sys.argv[1].strip().split(".", 1)
    secret = b64url_decode(secret_b64)
    if len(secret) < 16:
        raise SystemExit("Kode pairing tidak valid")
    AESGCM = ensure_cryptography()

    claim = http_json("/api/pair/claim", {
        "id": pair_id,
        "proof": hashlib.sha256(secret).hexdigest()})
    pair_key = hashlib.sha256(b"vault-pair-v1:" + secret).digest()
    blob = json.loads(AESGCM(pair_key).decrypt(
        base64.b64decode(claim["iv"]),
        base64.b64decode(claim["ciphertext"]), None).decode())
    key_bits = blob["keyBits"]
    if len(base64.b64decode(key_bits)) != 32:
        raise SystemExit("Blob pairing rusak")

    install_dir = os.environ.get(
        "VAULT_INSTALL_DIR", os.path.expanduser("~/.vault-wendi"))
    os.makedirs(install_dir, mode=0o700, exist_ok=True)
    mcp_path = os.path.join(install_dir, "mcp_server.py")
    req = urllib.request.Request(
        BASE + "/mcp_server.py",
        headers={"User-Agent": "vault-wendi-installer/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        src = r.read()
    if b"vault_list" not in src:
        raise SystemExit("Unduhan mcp_server.py tidak valid")
    with open(mcp_path, "wb") as f:
        f.write(src)
    os.chmod(mcp_path, 0o750)

    env_path = os.environ.get(
        "VAULT_ENV_FILE", os.path.expanduser("~/.vault-mcp.env"))
    if os.path.exists(env_path):
        shutil.copy2(env_path, env_path + ".bak-vault-pairing")
    fd = os.open(env_path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(f"VAULT_URL={BASE}\n")
        f.write(f"VAULT_API_KEY={claim['apiKey']}\n")
        f.write(f"VAULT_KEY_BITS={key_bits}\n")
    os.chmod(env_path, 0o600)

    note, snippet = register_hermes(mcp_path, env_path)

    # Tes ujung-ke-ujung: vault_list lewat MCP yang baru terpasang.
    req = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                      "params": {"name": "vault_list", "arguments": {}}})
    env = dict(os.environ, VAULT_ENV_FILE=env_path)
    r = subprocess.run([sys.executable, mcp_path], input=req + "\n",
                       capture_output=True, text=True, env=env, timeout=120)
    result = json.loads(r.stdout.strip().splitlines()[-1])
    text = result["result"]["content"][0]["text"]
    if result["result"].get("isError"):
        raise SystemExit("Terpasang, tapi tes vault_list gagal: " + text)
    listing = json.loads(text)

    print(f"Agent '{claim.get('name', '')}' terhubung ke Vault Wendi.")
    print(f"  MCP    : {mcp_path}")
    print(f"  Env    : {env_path} (mode 600)")
    print(f"  Tes    : vault_list OK, {listing['count']} item terbaca")
    if note:
        print(f"  Hermes : {note}")
        print("  Restart gateway Hermes agar alat vault-wendi muncul.")
    else:
        print("  Config Hermes tidak ditemukan; potongan config MCP:")
        print("mcp_servers:\n" + snippet)


if __name__ == "__main__":
    main()
