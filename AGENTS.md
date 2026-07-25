<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Tailwind Color Shades Rule
Dalam proyek ini, hanya akhiran numerik warna Tailwind CSS berikut yang boleh digunakan pada seluruh berkas:
- **Diperbolehkan**: `50`, `100`, `200`, `300`, `400`, `500`, `600`, `700`, `800`, `900`, `950`.
- **Dilarang**: Semua akhiran selain di atas (seperti `555`, `250`, `150`, dll.).
- **Petunjuk**: Nilai `900` dengan `950` (untuk warna gelap) atau `700` (untuk warna sedang).

# CRUD Forms Layout Rule
- **Dilarang keras** menggunakan dialog/modal popup untuk form **Create** dan **Edit** pada seluruh modul CRUD kecuali jika diperintahkan secara eksplisit oleh USER.
- **Rekomendasi**: Defaultnya harus beda page (halaman tersendiri dengan rute khusus / dedicated route). Opsi lainnya adalah menggunakan panel inline / split-screen di halaman utama tanpa memicu popup modal.