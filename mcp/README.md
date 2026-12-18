# MCP Vault Wendi

MCP server lokal (stdio, JSON-RPC 2.0) supaya agen AI seperti AX dan Hermes
bisa memakai Vault Wendi. Satu vault, semua agen yang mendukung MCP bisa pasang.

## Zero-knowledge

- MCP butuh **email akun vault + kata sandi utama**, keduanya hanya lokal di
  mesin agen (env atau file mode 600). Email saja tidak cukup: tanpa kata
  sandi utama item tidak bisa didekripsi, karena kunci enkripsi diturunkan
  dari kata sandi utama.
- Kata sandi utama **tidak pernah dikirim ke server**. Yang dikirim hanya
  auth hash (pola Bitwarden) untuk login; item diambil terenkripsi lalu
  didekripsi lokal (PBKDF2-SHA256, iterasi dan salt dari server, AES-GCM
  256-bit) persis seperti frontend web.
- Kata sandi item tidak pernah ditulis ke log.

## Alat

| Alat | Fungsi |
|---|---|
| `vault_list` | Daftar item: id + nama saja, tanpa username/kata sandi |
| `vault_get` | Satu item lengkap berdasarkan `id` atau `name` persis |
| `vault_add` | Tambah item (`name`, `username`, `password`, `notes`); dienkripsi lokal sebelum dikirim |
| `vault_delete` | Hapus item berdasarkan `id` |

## Pasang

Butuh Python 3 + paket `cryptography` (`pip install cryptography`) dan `curl`.

Siapkan kredensial lokal, pilih salah satu:

```bash
# Opsi A: file env mode 600 (disarankan)
cat > ~/.vault-mcp.env <<'EOF'
VAULT_EMAIL=email@contoh.com
VAULT_MASTER_PASSWORD=kata-sandi-utama-anda
EOF
chmod 600 ~/.vault-mcp.env
```

Opsi B: env langsung di konfigurasi MCP agen: `VAULT_EMAIL` dan
`VAULT_MASTER_PASSWORD`. `VAULT_URL` opsional (default
`https://vault-wendi.bowowiwendi.workers.dev`), `VAULT_ENV_FILE` opsional
untuk lokasi file env lain. File env yang modenya bukan 600 ditolak.

Konfigurasi MCP generik (sesuaikan format agen masing-masing):

```json
{
  "mcpServers": {
    "vault-wendi": {
      "command": "python3",
      "args": ["/path/ke/vault-wendi/mcp/mcp_server.py"],
      "env": { "VAULT_ENV_FILE": "/home/anda/.vault-mcp.env" }
    }
  }
}
```

Akun vault-nya sendiri didaftarkan dulu lewat web vault (email + kata sandi
utama minimal 10 karakter), lalu email dan kata sandi utama yang sama dipakai
di sini.

> **Peringatan:** kata sandi utama hilang = vault hilang selamanya, termasuk
> lewat MCP. Tidak ada reset, karena server tidak pernah memegang kuncinya.
> Siapa pun yang memegang file env ini bisa membaca seluruh vault, jadi
> perlakukan seperti kata sandi utama itu sendiri.
