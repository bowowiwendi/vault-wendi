# Vault Wendi

Prototipe password manager seperti 1Password, berjalan di Cloudflare Workers + D1.
Live: https://vault.wesh.my.id (domain kustom, dipasang 26 Des 2026)
Cadangan: https://vault-wendi.bowowiwendi.workers.dev (tetap aktif)

## Arsitektur zero-knowledge

- Enkripsi hanya di browser. Kata sandi utama **tidak pernah dikirim ke server**.
- Kunci enkripsi diturunkan di browser dengan PBKDF2-SHA256 (600.000 iterasi, salt acak per akun) lewat Web Crypto API.
- Item dienkripsi AES-GCM 256-bit di browser sebelum dikirim. Skema item
  **fleksibel**: payload `{type, name, fields:[{label, value, secret}]}` —
  field bebas ditambah/dihapus sendiri, `secret=true` disembunyikan di UI
  dan diberi tombol salin. `type` hanya petunjuk template (login, api_key,
  env, mcp, note, custom); template di web vault hanya pintasan awal dan
  semua field-nya tetap bisa diubah. Item lama `{username, password, notes}`
  tetap terbaca: dipetakan ke field saat dibaca, tanpa migrasi.
- Login memakai auth hash terpisah (pola Bitwarden): diturunkan dari kunci utama + kata sandi utama, server hanya menyimpan SHA-256-nya.
- D1 hanya menyimpan: email, salt, iterasi, hash auth, token sesi (ter-hash), IV, dan ciphertext. Server tidak bisa membaca isi vault.

> **Peringatan:** kata sandi utama hilang = vault hilang selamanya. Tidak ada reset,
> karena server memang tidak pernah memegang kuncinya.

## Cara pakai

1. Buka URL di atas, isi email + kata sandi utama (minimal 10 karakter), tekan **Daftar**.
2. Tekan **Masuk** dengan email + kata sandi utama yang sama.
3. Tambah item: pilih template (Login, API key model, Variabel Env, MCP,
   Catatan, atau Kosong/custom), isi nama, lalu atur field sesukanya
   (tambah/hapus field, tandai rahasia). Cari/filter per tipe di daftar item.
   Semua enkripsi/dekripsi terjadi di browser.

## Cara deploy

Butuh akun Cloudflare dengan Workers + satu database D1.

```bash
# 1. Buat database D1 (bila kuota masih ada)
npx wrangler d1 create vault-db
# 2. Isi database_id hasil langkah 1 ke wrangler.toml
# 3. Deploy
npx wrangler deploy
```

Catatan deployment saat ini: memakai database D1 khusus `vault-db`
(tabel `vault_users`, `vault_sessions`, `vault_items`), terpisah dari Wesh Mail.
Skema dibuat otomatis saat request pertama.
`deploy.py` adalah jalur deploy via API v4 yang dipakai di sini; kunci dibaca dari
`~/workspace/.env` dan tidak pernah dicetak.

Domain kustom `vault.wesh.my.id` terpasang sebagai Workers Custom Domain
(sertifikat gratis otomatis Cloudflare, zone wesh.my.id) sejak 26 Des 2026 atas
perintah pemilik. Alamat `workers.dev` tetap aktif sebagai cadangan. Ikon UI
memakai SVG inline, bukan emoji.

## Batas prototipe

- Belum ada: 2FA, pemulihan akun, berbagi item, lampiran, generator kata sandi,
  ekstensi browser, aplikasi HP, audit keamanan independen.
- Sesi login berlaku 7 hari; token disimpan di localStorage browser.
- PBKDF2 dipakai karena tersedia bawaan Web Crypto; Argon2id lebih kuat tapi butuh WASM.
- Jangan simpan kata sandi sungguhan yang kritis sebelum diaudit dan dibackup.

## MCP untuk agen AI

`mcp/mcp_server.py` adalah MCP server lokal (stdio) supaya agen seperti AX dan
Hermes bisa memakai vault ini: `vault_list`, `vault_get`, `vault_add`,
`vault_delete`. Tetap zero-knowledge: MCP butuh email akun vault + kata sandi
utama, keduanya hanya lokal di env/file mode 600; kata sandi utama tidak
pernah dikirim ke server, yang dikirim hanya auth hash, dan item didekripsi
lokal. Tanpa kata sandi utama item tidak bisa didekripsi. Cara pasang lengkap
di `mcp/README.md`.

## API key untuk MCP / agen

Pengguna bisa membuat API key dari web vault setelah Masuk: isi nama key
(mis. `MCP AX`), tekan **Buat API key**. Key berawalan `vw_` hanya tampil
**sekali** — salin dan simpan saat itu juga. Server hanya menyimpan
SHA-256 hash-nya di tabel `vault_api_keys` (D1 `vault-db`), jadi key tidak
bisa ditampilkan lagi; kalau hilang, cabut dan buat baru.

**Batas keamanan, terus terang:** API key hanya untuk **autentikasi** ke API
(mengambil/menambah/menghapus item terenkripsi). Dekripsi item tetap butuh
kata sandi utama lokal di MCP/klien — API key saja **tidak bisa** membuka isi
vault, karena kunci enkripsi diturunkan dari kata sandi utama dan server tidak
pernah memegangnya. Tidak ada "key turunan enkripsi" terpisah di prototipe ini:
memberi key kemampuan dekripsi berarti key itu setara kata sandi utama, jadi
sengaja tidak dibuat. Konsekuensinya MCP tetap butuh `VAULT_MASTER_PASSWORD`
lokal, tapi tidak perlu login email/auth-hash lagi dan key bisa dicabut
per agen tanpa mengganti kata sandi utama.

- Buat key: web vault → bagian **API key untuk MCP / agen** → Buat API key.
- Cabut key: tombol **Cabut key** di daftar key web vault. Agen yang memakai
  key itu langsung ditolak (401) pada request berikutnya.
- API key tidak bisa membuat/mencabut API key lain (403) — pengelolaan key
  hanya dari sesi login web, supaya key yang bocor tidak bisa memperpanjang
  dirinya sendiri.
- Buat key terpisah per agen (AX, Hermes, dst.) supaya pencabutan tidak
  mengganggu agen lain. Perlakukan key seperti kata sandi: file env mode 600,
  jangan commit ke git, jangan kirim lewat chat biasa.

Cara pasang di MCP: lihat `mcp/README.md` (env `VAULT_API_KEY`).

## Item referensi MCP Composio

`mcp/composio-item.json` adalah isian siap pakai untuk item referensi MCP
Composio (hosted, https://connect.composio.dev/mcp, remote streamable HTTP,
header `x-consumer-api-key`). Key aslinya ada di Secure Vault konektor Muse
sebagai surrogate dan tidak bisa diekspor, jadi field Key sengaja kosong —
item ini mencatat cara sambung ulang saja. Menambahkannya ke akun pemilik
butuh kata sandi utama di web vault (template MCP, salin field dari JSON itu)
atau MCP akses penuh yang env-nya lengkap.

## Tambah agent 1 perintah (pairing)

Web vault → **Agent terhubung** → **Tambah Agent** → jalankan perintah
installer yang tampil di VM agent (kode pairing 10 menit, sekali pakai):

```bash
curl -fsSL https://vault-wendi.bowowiwendi.workers.dev/install.py | python3 - KODE-PAIRING
```

Kata sandi utama tidak diketik/disalin ke VM: browser mengenkripsi kunci
vault dengan rahasia kode pairing, server hanya menyimpan ciphertext +
hash verifier, installer mendekripsi lokal dan menulis env mode 600
(API key khusus agent + `VAULT_KEY_BITS`). Daftar agent terhubung dan
cabut akses per agent ada di web vault. Model keamanan lengkap +
batas pencabutan: `mcp/README.md` bagian pairing. Deploy memakai
`deploy.py` (menyuntik `mcp/install.py` + `mcp/mcp_server.py` ke bundle
Worker untuk route `/install.py` dan `/mcp_server.py`).
