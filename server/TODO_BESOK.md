# Todo List - Implementasi Real-time Dashboard & Payment Flow

## 1. Testing Flow End-to-End
- [ ] **Test Create Order**: Gunakan data real dari API Kodebayar (provider, phoneNumber, productCode yang valid).
- [ ] **Verifikasi Database**: Pastikan order tersimpan di tabel `purchases` dengan status pending.
- [ ] **Verifikasi WebSocket**: Pastikan dashboard admin update secara real-time saat order dibuat.
- [ ] **Test Payment Flow Lengkap**: Order -> QRIS Dompetx -> Webhook Dompetx -> Proses Digiflazz -> Status Completed.

## 2. Konfigurasi Integrasi (Admin Panel)
- [ ] **Dompetx**: Masukkan API key di halaman `/admin/integration-settings`.
- [ ] **Digiflazz**: Masukkan Username & API key di halaman `/admin/integration-settings`.
- [ ] **Product Mapping**: Tambahkan mapping (kode produk Kodebayar ➔ SKU Digiflazz) di halaman `/admin/products`.

## 3. Pengecekan Bug yang Sudah Diperbaiki
- [ ] Pastikan dashboard **tidak blank** setelah login (file `dashboard.ejs` telah direstore).
- [ ] Pastikan WebSocket **tidak mengalami loop** (sudah ditambahkan delay 3 detik dengan `scheduleReload()`).
- [ ] Pastikan login admin berfungsi menggunakan username `admin` dan password `admin1234`.

## 4. Persiapan Data Produk
- [ ] Lakukan mapping untuk semua produk Kodebayar ke SKU Digiflazz yang sesuai melalui halaman admin `/admin/products`.
- [ ] *Catatan:* Produk yang belum di-mapping akan otomatis ditolak (error) saat user melakukan order.

## 5. Opsional (Next Improvement)
- [ ] Ganti `location.reload()` di dashboard dengan update DOM elemen secara langsung (agar tidak perlu full page reload).
- [ ] Implementasi Socket.IO authentication untuk mengamankan koneksi WebSocket.
- [ ] Tambahkan export data (Excel/CSV) di halaman Sales Analytics.
