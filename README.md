# Vault Wendi

Prototipe password manager seperti 1Password, berjalan di Cloudflare Workers + D1.
Live: https://vault-wendi.bowowiwendi.workers.dev

## Arsitektur zero-knowledge

- Enkripsi hanya di browser. Kata sandi utama **tidak pernah dikirim ke server**.
- Kunci enkripsi diturunkan di browser dengan PBKDF2-SHA256 (600.000 iterasi, salt acak per akun) lewat Web Crypto API.
- Item (nama, username, kata sandi, catatan) dienkripsi AES-GCM 256-bit di browser sebelum dikirim.
- Login memakai auth hash terpisah (pola Bitwarden): diturunkan dari kunci utama + kata sandi utama, server hanya menyimpan SHA-256-nya.
- D1 hanya menyimpan: email, salt, iterasi, hash auth, token sesi (ter-hash), IV, dan ciphertext. Server tidak bisa membaca isi vault.

> **Peringatan:** kata sandi utama hilang = vault hilang selamanya. Tidak ada reset,
> karena server memang tidak pernah memegang kuncinya.

## Cara pakai

1. Buka URL di atas, isi email + kata sandi utama (minimal 10 karakter), tekan **Daftar**.
2. Tekan **Masuk** dengan email + kata sandi utama yang sama.
3. Tambah item, salin kata sandi, ubah, atau hapus. Semua enkripsi/dekripsi terjadi di browser.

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

Domain kustom (mis. `vault.wesh.my.id`) belum dipasang — menunggu persetujuan pemilik
sebelum DNS diubah. Sementara memakai `workers.dev`.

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
