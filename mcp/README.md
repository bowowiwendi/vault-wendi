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

## Pakai API key (disarankan)

API key menggantikan login email + auth-hash untuk **autentikasi** ke API.
Dekripsi tetap butuh kata sandi utama lokal — API key saja tidak bisa membuka
isi vault. Dengan API key, `VAULT_EMAIL` tidak wajib (email + salt diambil
dari `/api/whoami`), tapi `VAULT_MASTER_PASSWORD` tetap selalu wajib dan
hanya ada lokal.

1. Masuk web vault https://vault-wendi.bowowiwendi.workers.dev
2. Bagian **API key untuk MCP / agen**: isi nama (mis. `MCP AX`), tekan
   **Buat API key**, salin key `vw_...` yang tampil sekali itu.
3. Simpan di file env mode 600:

```bash
cat > ~/.vault-mcp.env <<'EOF2'
VAULT_API_KEY=vw_key-anda-di-sini
VAULT_MASTER_PASSWORD=kata-sandi-utama-anda
EOF2
chmod 600 ~/.vault-mcp.env
```

Atau env langsung di konfigurasi MCP agen:

```json
{
  "mcpServers": {
    "vault-wendi": {
      "command": "python3",
      "args": ["/path/ke/vault-wendi/mcp/mcp_server.py"],
      "env": {
        "VAULT_API_KEY": "vw_key-anda-di-sini",
        "VAULT_MASTER_PASSWORD": "kata-sandi-utama-anda"
      }
    }
  }
}
```

Tanpa API key, cara lama tetap jalan: `VAULT_EMAIL` + `VAULT_MASTER_PASSWORD`.
Bila keduanya diisi, API key yang dipakai.

**Cabut key:** web vault → daftar API key → **Cabut key**. MCP yang memakai
key itu langsung ditolak; buat key baru lalu perbarui env-nya. Buat key
terpisah per agen supaya pencabutan satu agen tidak mengganggu agen lain.

> **Peringatan keamanan:** siapa pun yang memegang API key bisa mengambil,
> menambah, dan menghapus item **terenkripsi** vault anda, tapi tidak bisa
> membacanya tanpa kata sandi utama. Siapa pun yang memegang API key **dan**
> kata sandi utama bisa membaca seluruh vault. Simpan keduanya hanya di file
> mode 600 / env agen, jangan commit, jangan kirim lewat chat biasa.

## Skema item fleksibel

Payload terenkripsi: `{type, name, fields:[{label, value, secret}]}`.
`type` hanya petunjuk template: `login`, `api_key`, `env`, `mcp`, `note`,
`custom`. Field bebas — tambah/hapus sesukanya; `secret=true` disembunyikan
di UI web dan diberi tombol salin. Item lama `{username, password, notes}`
dipetakan ke field saat dibaca (`normalize`), tanpa migrasi.

- `vault_list` mengembalikan id, nama, dan tipe saja.
- `vault_get` mengembalikan nama, tipe, dan daftar field apa adanya.
- `vault_add` menerima `fields=[{label, value, secret}]`, atau argumen
  terstruktur lama (`username`, `password`, `provider`, `base_url`,
  `model`, `api_key`, `env_name`, `value`, `url`, `transport`,
  `auth_header`, `command`, `notes`) yang dipetakan ke field.
- Salinan Hermes (`/home/agentuser/vault-wendi-mcp/`) tetap **baca saja**:
  hanya `vault_list` + `vault_get`, filter ditempel sebelum `handle()`.
