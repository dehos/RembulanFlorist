# Penjualan Florist

Aplikasi pencatatan penjualan florist untuk dipakai di HP.

**Teknologi**: React + Vite + Tailwind CSS v4 + shadcn/ui, backend Supabase, hosting GitHub Pages.

## Fitur
Sengaja dibuat sederhana, hanya untuk mencatat penjualan:
- **Jual**: ketuk bunga di katalog, (opsional) nama customer, tanggal, catatan, sakelar sudah dibayar, lalu Simpan
- **Riwayat**: ringkasan bulan (omzet, belum dibayar, rekap terjual) dan daftar penjualan dengan tombol Lunas, Nota (cetak/WhatsApp), Hapus
- **Katalog**: daftar Bunga, Warna cello, dan Harga
- Login admin (Supabase Auth, tanpa pendaftaran mandiri)

## Database (Supabase)
Tabel berawalan `fl_`: `fl_produk` (nama, warna_cello, harga), `fl_bahan`, `fl_resep`, `fl_customers`, `fl_sales`, `fl_sale_items`,
`fl_payments`, `fl_stock_moves`, `fl_admins`, view `fl_sales_ringkas`, dan fungsi `fl_buat_penjualan` / `fl_hapus_penjualan`.
Akses dijaga RLS: hanya email yang ada di `fl_admins`.

Menambah admin: `insert into public.fl_admins(email) values ('email@contoh.com');`
(akun login dibuat di Supabase → Authentication → Users).

## Menjalankan
```bash
npm install
npm run dev      # pengembangan
npm run build    # hasil di dist/
```

## Deploy
Push ke branch `main`; GitHub Actions membangun dan menerbitkan ke GitHub Pages.
Pastikan **Settings → Pages → Source = GitHub Actions**.
