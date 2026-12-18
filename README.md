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

Catatan deployment saat ini: kuota D1 gratis akun penuh (10/10), jadi prototipe ini
memakai ulang database `wmail-db` dengan tabel terpisah berawalan `vault_`
(`vault_users`, `vault_sessions`, `vault_items`). Skema dibuat otomatis saat request pertama.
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
