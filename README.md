# DuitKu REST API + Swagger

Project Node.js, Express.js, dan Sequelize ORM dengan PostgreSQL (Supabase) untuk pengelolaan keuangan pribadi (**DuitKu**), lengkap dengan autentikasi JWT (access & refresh token), RBAC (`user`/`admin`), 6 entitas berelasi, dokumentasi Swagger / OpenAPI 3.0, serta halaman Hybrid AI Chatbot (`/chatbot`).

- **Nama:** Zaky Ibnu Sofyan (20240140206)
- **Repository:** `https://github.com/zakibn18/0206_DuitKu_PWS`
- **Deployment Vercel:** `https://0206-duit-ku-pws.vercel.app/`
- **ERD & Use Case (G-Docs):** `https://docs.google.com/document/d/1UzdPauWA9FhWkbRCy2vDOBSSyf9-GBt83GaR7t581R8/edit?usp=sharing`

## Menjalankan di lokal

1. Clone repository `https://github.com/zakibn18/0206_DuitKu_PWS.git` dan buka folder project di VS Code.
2. Jalankan `npm install` (atau `npm ci`).
3. Jalankan script `database/schema.sql` pada PostgreSQL lokal atau **SQL Editor Supabase** untuk membuat 6 tabel, trigger, index, dan seed kategori default.
4. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi PostgreSQL (`DATABASE_URL` atau `DB_*`), JWT secret, dan opsional `GEMINI_API_KEY` / `GEMINI_MODEL` (`gemini-3.5-flash-lite`).
5. Jalankan `npm run dev` (atau `npm start`).
6. Buka http://localhost:5000/api-docs. JSON OpenAPI tersedia di http://localhost:5000/api-docs.json. Halaman chatbot tersedia di http://localhost:5000/chatbot.

## Pengujian melalui Swagger UI

1. Buka `POST /api/auth/register`, klik **Try it out**, isi `name`, `email`, dan `password`, lalu **Execute**.
2. Buka `POST /api/auth/login`, isi email dan password yang sama, lalu salin nilai `access_token` dari response.
3. Klik **Authorize**, masukkan `access_token` saja (tanpa awalan `Bearer `), klik **Authorize**, lalu **Close**.
4. Tambahkan dompet melalui `POST /api/wallets` dan catat `id` hasilnya.
5. Ambil ID kategori dari `GET /api/categories`, lalu catat transaksi melalui `POST /api/transactions`. Contoh:

```json
{
  "wallet_id": "UUID_DOMPET_ANDA",
  "category_id": "UUID_KATEGORI_ANDA",
  "type": "expense",
  "amount": 50000,
  "transaction_date": "2026-12-29",
  "note": "Makan siang"
}
```

Ganti UUID sesuai data database. Saldo dompet akan bertambah/berkurang secara otomatis di dalam transaksi atomik. Uji `GET`, `PUT`, `PATCH`, `DELETE`, serta pencarian `?search=` pada fitur `wallets`, `categories`, `transactions`, `budgets`, `savings-goals`, dan `admin` sesuai kebutuhan. Untuk menguji chatbot via Swagger, kirim `{ "message": "Berapa total saldo saya?" }` ke `POST /api/chat` atau langsung buka `/chatbot` di browser.

## Deployment Vercel

Commit dan push perubahan ke GitHub (`main`), lalu deploy/redeploy pada project Vercel. Pastikan environment variable production sudah diatur: `DATABASE_URL` (gunakan **Pooler Connection String** Supabase IPv4), `DB_SSL=true`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN=15m`, `JWT_REFRESH_EXPIRES_IN=7d`, serta opsional `GEMINI_API_KEY` dan `GEMINI_MODEL=gemini-3.5-flash-lite`. Express app diekspor melalui `module.exports = app` dan dirutekan oleh `vercel.json`.

Akses `https://DOMAIN-VERCEL-ANDA/api-docs`, `/api-docs.json`, `/api/health`, dan `/chatbot`. Server relatif `/` pada OpenAPI membuat Swagger otomatis mengikuti domain yang sedang dibuka. Aset Swagger UI dimuat dari CDN unpkg (`swagger-ui-dist@5.17.14`), sehingga browser membutuhkan akses internet. Hashing password menggunakan `bcryptjs` (pure JS) dan `dialectModule: pg` diset eksplisit pada Sequelize agar aman di lingkungan serverless Vercel.

## Requirement

- `config/db.js`: konfigurasi Sequelize ORM dengan PostgreSQL/Supabase (`DATABASE_URL` + SSL) dan `dialectModule: pg`.
- `config/swagger.js`: spesifikasi OpenAPI 3.0.3 mencakup **21 path endpoint**, schema request/response, parameter query/ID, status code, dan JWT Bearer security.
- `models/`: 6 model Sequelize (`User`, `Wallet`, `Category`, `Transaction`, `Budget`, `SavingsGoal`) beserta asosiasi relasinya di `models/index.js`.
- `controllers/` & `routes/`: logika bisnis dan endpoint untuk `auth`, `wallets`, `categories`, `transactions` (atomik), `budgets`, `savings-goals`, `admin`, serta `chat` (Hybrid Gemini AI + fallback *rule-based*).
- `middleware/authMiddleware.js`: verifikasi JWT (`verifyToken`) dan pembatasan akses role admin (`isAdmin`).
- `public/chatbot.html`: antarmuka web DuitKu Assistant (`/chatbot`) dengan form login/register, *auto-refresh* token, dan suggestion chips.
- `database/schema.sql`: skema DDL PostgreSQL, index, trigger `updated_at`, dan seed kategori default.
- `utils/validators.js`: helper validasi UUID dan format tanggal `YYYY-MM-DD`.
- `server.js`: memasang seluruh route API, Swagger UI (`/api-docs`), halaman chatbot (`/chatbot`), validasi startup env, error handler global, dan ekspor `app` untuk Vercel.
- `vercel.json` & `.env.example`: konfigurasi serverless Vercel dan contoh environment variable tanpa credential asli.

## Batas pengujian

Pengujian lokal memverifikasi loading modul Express + 6 model Sequelize, HTTP 200 untuk `/`, `/api/health`, `/api-docs`, `/api-docs.json`, dan `/chatbot`, proteksi JWT tanpa token (`401`) pada `/api/chat`, `bcryptjs` hash/compare, panggilan Gemini API (`gemini-3.5-flash-lite`), serta fallback *rule-based* saat API key tidak tersedia. Folder `node_modules/` dan file `.env` asli diabaikan melalui `.gitignore`. Jangan mengunggah credential database, JWT secret, atau API key ke GitHub.

## Progress Mingguan (Weekly Progress)

Berikut adalah linimasa pengembangan proyek **DuitKu** yang direkonstruksi secara riil berdasarkan riwayat *git commit*:

### 📅 Minggu 1 (10 Desember 2026)

- **Inisialisasi Backend & Skema Database** ( `3c46af6`, `adc12f3` ): Pengaturan awal project Node.js/Express.js, konfigurasi koneksi PostgreSQL, serta pembuatan skema 6 tabel relasional lengkap dengan index, trigger `updated_at`, dan seed kategori default (`database/schema.sql`).
- **Sistem Autentikasi JWT & RBAC** ( `ae44fcf`, `a693e50`, `25b171e` ): Implementasi registrasi, login, refresh token (`access_token` 15m & `refresh_token` 7d), middleware verifikasi JWT (`verifyToken`), dan pembatasan akses role admin (`isAdmin`).
- **Utilitas Validator Data** ( `0d4961b`, `fb3806c` ): Pembuatan helper validasi format UUID (`isValidUuid`) dan tanggal `YYYY-MM-DD` (`isValidDateString`).
- **Fitur Dompet & Kategori** ( `d4b59e2`, `54758ad`, `1cba03e`, `9b1f01b`, `48435ed` ): Implementasi CRUDS `wallets` dan `categories` (kategori default global + kategori kustom pribadi) beserta registrasi route dengan proteksi token.
- **Fitur Transaksi Atomik** ( `3c23594`, `eeb530a`, `c980bf9` ): Implementasi CRUDS `transactions` dengan pembaruan saldo dompet otomatis secara atomik, filter periode/tipe/dompet/kategori, dan pencarian kata kunci.
- **Fitur Anggaran, Target Tabungan & Panel Admin** ( `0bbea30`, `7705b87`, `ab6ccc3`, `2beff27`, `bf56be5`, `89f4eb2`, `2f5b8a6` ): Implementasi CRUDS `budgets` (beserta perhitungan realisasi & status ambang batas), `savings-goals` (termasuk `PATCH /:id/deposit`), serta endpoint admin untuk statistik sistem, kategori default global, dan aktivasi/nonaktivasi akun pengguna.

### 📅 Minggu 2 (27 Desember 2026 – 28 Desember 2026)

- **Middleware Request Logging** ( `2bc04ff` ): Penambahan middleware pencatatan method, path, status HTTP, dan durasi proses setiap request di `server.js`.
- **Migrasi Sequelize ORM & Model Relasional** ( `63bfe24`, `2b296d3`, `df0b893`, `ac0299d` ): Pembuatan folder `models/` berisi 6 model Sequelize (`User`, `Wallet`, `Category`, `Transaction`, `Budget`, `SavingsGoal`) beserta asosiasi relasinya, refaktorisasi seluruh controller dan `authMiddleware` ke Sequelize ORM, serta pelengkapan endpoint `GET /:id` untuk `budgets`, `savings-goals`, dan `admin/categories`.
- **Dokumentasi Swagger / OpenAPI 3.0** ( `8703387`, `f3db8a3` ): Penambahan `swagger-ui-express`, penyusunan spesifikasi OpenAPI lengkap di `config/swagger.js`, serta pendaftaran route `/api-docs`, `/api-docs.json`, dan endpoint root `/`.
- **Konfigurasi Deployment Vercel & Supabase** ( `5f2ffb8`, `3346f5e`, `1f71edb` ): Penambahan `vercel.json` dan contoh konfigurasi pooler Supabase di `.env.example`, migrasi `bcrypt` → `bcryptjs` (pure JS), serta penambahan `dialectModule: pg` eksplisit agar kompatibel di lingkungan serverless Vercel.

### 📅 Minggu 3 (29 Desember 2026)

- **Hybrid AI Chatbot & Dokumentasi Final** *(`b1dbeec`)*: Penambahan halaman web `/chatbot` (`public/chatbot.html`), endpoint `POST /api/chat` (`chatController.js` & `chatRoutes.js`) berbasis **Google Gemini API (`gemini-3.5-flash-lite`)** dengan fallback otomatis ke *rule-based*, pembaruan schema Swagger untuk `/api/chat`, dan penyusunan `README.md`.
