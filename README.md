# Kopi Kenangan Senja

Website kedai kopi **Kopi Kenangan Senja** yang dibangun menggunakan HTML, CSS, JavaScript (Alpine.js & Feather Icons), serta PHP untuk pembuatan transaksi Midtrans Snap.

## Fitur Utama
- **Mode Terang & Gelap:** Palet *Oat Cream & Deep Brown* (terang) serta *Deep Espresso* (gelap) yang tersimpan otomatis di `localStorage`.
- **Menu & Produk Unggulan:** Daftar minuman bar dan biji kopi kemasan 250g dengan tombol **+ Pesan**, modal detail produk, serta filter pencarian real-time.
- **Keranjang Belanja & Checkout:** Penyimpanan keranjang otomatis di `localStorage`, pengaturan jumlah item (`+` / `-`), notifikasi *toast*, dan integrasi Midtrans Snap Sandbox melalui `php/placeOrder.php`.
- **Validasi Server-Side:** Perhitungan harga dan total transaksi diverifikasi ulang di `php/placeOrder.php` berdasarkan katalog resmi server.

## Struktur Folder
```text
.
├── css/style.css
├── img/
│   ├── menu/
│   └── products/
├── js/script.js
├── php/
│   ├── config.example.php
│   ├── contact.php
│   ├── helpers.php
│   ├── midtrans-php-master/
│   └── placeOrder.php
├── src/app.js
└── index.html
```

## Cara Menjalankan di Lokal
1. Salin `php/config.example.php` menjadi `php/config.php`, lalu isi `server_key` Midtrans Sandbox Anda *(file `php/config.php` di-ignore oleh Git)*.
2. Jalankan server PHP bawaan dari folder project:
   ```powershell
   php -S localhost:8000
   ```
3. Buka `http://localhost:8000` di browser (pastikan koneksi internet aktif untuk memuat Google Fonts, Alpine.js, Feather Icons, dan Midtrans Snap).
