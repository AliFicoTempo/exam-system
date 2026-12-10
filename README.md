# Exam System — hasil penyempurnaan

## Acuan database

`database-schema.sql` adalah skema PostgreSQL kanonis untuk database baru. File yang sama disimpan di `src/database/schema_database.sql` dan `src/database/migrations/001_initial_schema.sql` agar tidak terjadi perbedaan definisi. Skema ini mempertahankan model domain backend yang digunakan aplikasi: `attempt_id` sebagai identitas percobaan, snapshot JSONB per percobaan, hasil per percobaan, serta otorisasi remedial terpisah.

Skema sengaja tidak membuat schema `neon_auth`, role PostgreSQL bawaan, atau role provider Neon. Objek tersebut dikelola oleh Neon dan bukan bagian dari aplikasi ini.

## Instalasi

1. Gunakan Node.js 24.x (sesuai `engines` di `package.json`).
2. Buat database Neon PostgreSQL baru.
3. Jalankan seluruh isi `database-schema.sql` satu kali pada database kosong.
4. Isi file `.env` yang berada di root project dengan kredensial PostgreSQL, Cloudinary, Tigris, Gemini/OpenRouter, dan secret aplikasi. Aplikasi menggunakan `.env` secara langsung; tidak diperlukan `.env.example` atau `.env.local.
5. `npm ci`
6. `npm run seed` untuk data area, kategori/subkategori, dan template PDF bawaan.
7. `npm run create-admin` untuk membuat akun admin pertama.
8. `npm run dev`

> `npm run migrate` ditujukan untuk instalasi yang menggunakan tabel `schema_migrations`. Untuk database baru, gunakan file SQL kanonis terlebih dahulu; jangan menjalankan skema fresh berulang kali.

## Konfigurasi Tigris Object Storage

PDF laporan disimpan pada bucket Tigris yang **private**. Buat bucket dan access key di dashboard Tigris, lalu isi variabel berikut pada `.env`:

```env
TIGRIS_ENDPOINT=https://t3.storage.dev
TIGRIS_REGION=auto
TIGRIS_BUCKET_NAME=nama-bucket
TIGRIS_ACCESS_KEY_ID=tid_...
TIGRIS_SECRET_ACCESS_KEY=tsec_...
```

Jangan mengaktifkan akses publik pada bucket PDF dan jangan mengirim access key ke browser. Upload, download, dan penghapusan object dilakukan oleh backend melalui `@aws-sdk/client-s3`. Kolom `db_results.pdf_storage_key` menyimpan object key Tigris, bukan URL publik.

Jika `pdf_storage_key` lama bukan object key Tigris atau object yang dirujuk sudah tidak ada, halaman detail percobaan admin akan menampilkan tombol **Buat PDF**. Tombol tersebut disembunyikan selama file PDF masih tersedia di Tigris. Pembuatan PDF tidak menggunakan password atau enkripsi dokumen. Database tidak memerlukan migration.

## Aturan domain yang ditangani

- Satu pendaftaran awal per peserta; remedial merupakan percobaan penuh baru dan hasil disimpan per percobaan.
- Hanya satu percobaan berstatus `IN_PROGRESS` per peserta pada satu waktu.
- Remedial hanya dapat dibuat dari hasil terbaru berstatus `GAGAL`; tautan berlaku tujuh hari.
- Snapshot soal dan konfigurasi skor disimpan per percobaan agar perubahan bank soal tidak mengubah percobaan yang sudah berjalan.
- Skor kompetensi akhir dihitung terpisah dari analisis psikometri/esai.
- PDF tanpa password disimpan di private bucket Tigris Object Storage melalui S3-compatible API; gambar/media dikelola melalui Cloudinary.
- Kredensial Tigris hanya digunakan di server. Jangan membuat bucket PDF menjadi public dan jangan mengekspos access key ke browser.

## Catatan data awal

Empat tipe soal QT001–QT004 dibuat oleh skema. Data `db_area`, `db_category`, dan `db_subcat` harus diisi dengan dataset operasional yang benar. Jangan memakai data wilayah atau kategori contoh sebagai data produksi. Empat subkategori DISC harus memiliki nama `Ekstrovert`, `Introvert`, `Task Oriented`, dan `People Oriented`; pemetaan backend menggunakan nama subkategori, bukan ID yang di-hardcode.

## Pemeriksaan

Jalankan `npm run type-check`, `npm run lint`, dan `npm run build` pada Node.js 24.x setelah `npm ci`. Dependensi dan layanan eksternal membutuhkan konfigurasi environment yang valid.

## PDF report template

The five-section report template is available as editable files at the repository root:

- `report-template.html`
- `report-template.css`

The same template is installed into `db_pdf_templates` by `npm run seed` through `src/database/seeds/004_default_pdf_template.sql`. The report pipeline builds the question/answer detail fragment from the immutable attempt snapshot and maps all template placeholders in `src/modules/reports/report-pipeline.worker.ts`.
