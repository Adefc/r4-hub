# Sales Review R4 (terkunci)

Semua file data (`*/data/*` dan `focus.json`) disimpan terenkripsi. Halaman membukanya di browser setelah login
(dash/lock.js). Password hanya diketahui pemilik; repo ini hanya berisi kunci publik di `lock.json`.

## Update harian (wajib sebelum push)
1. Tulis file data baru seperti biasa ke `<folder>/data/` (format sama seperti sebelumnya, dalam bentuk terbuka).
2. `python3 -I tools/lock_data.py` (mengunci file yang masih terbuka; perlu `cryptography`).
3. `python3 -I tools/lock_data.py --check` harus `OK`. Jangan push kalau GAGAL.
4. Commit dan push ke main.

File data di repo tidak bisa dibaca balik tanpa password, jadi simpan salinan terbuka di folder kerja masing-masing
untuk diolah (jangan menambah data dengan membaca file dari repo ini).
`datasets.json`, `news.json` dan `manifest.json` tetap terbuka (tanpa data penjualan).

Ganti password: buka `setup.html` (password lama + baru), lalu ganti `lock.json` dengan teks baru. Data tidak perlu dikunci ulang.
Uji: `node tools/test_lock.js`.
