# Kopi Kenangan Senja

Website kedai kopi **Kopi Kenangan Senja** yang dibangun dengan HTML, CSS, JavaScript (Alpine.js & Feather Icons), serta backend PHP untuk integrasi pembayaran Midtrans Snap Sandbox dan formulir kontak.

## Fitur Utama

- **Mode Terang & Gelap:** Palet *Oat Cream & Deep Brown* (mode terang) serta *Deep Espresso* (mode gelap) yang tersimpan otomatis di `localStorage`.
- **10 Menu Minuman & Filter Kategori:** 10 pilihan minuman bar (5 kategori *Espresso & Black* dan 5 kategori *Susu & Matcha*), lengkap dengan filter kategori, pencarian *real-time*, dan modal detail produk.
- **5 Produk Unggulan Biji Kopi:** Biji kopi sangrai kemasan 250g (*Robusta Brazil*, *Arabica Blend*, *Primo Passo*, *Aceh Gayo*, dan *Sumatra Mandheling*).
- **Keranjang Belanja & Checkout Midtrans Snap:**
  - Penyimpanan keranjang dan riwayat **Pesanan Terakhir** di `localStorage`, dilengkapi sinkronisasi harga otomatis terhadap katalog resmi.
  - Pengaturan kuantitas (`−` / `+`), hapus item, kosongkan keranjang, notifikasi *toast*, dan fallback **Mode Demo** jika gateway tidak tersedia.
  - Integrasi Midtrans Snap Sandbox beserta verifikasi status pembayaran ke server.
- **Formulir Kontak:** Pengiriman pesan pelanggan ke `php/contact.php` dengan validasi input dan penyimpanan terlindungi.

## Keamanan Backend (`php/`)

- **Katalog Harga Server-Side:** `php/placeOrder.php` menghitung ulang seluruh nominal transaksi dari katalog resmi server (maks. 50 baris item dan maks. 99 unit per item) untuk mencegah *price tampering*.
- **Verifikasi Pembayaran & Webhook:** `php/verifyOrder.php` memeriksa status transaksi langsung ke Midtrans API (`\Midtrans\Transaction::status`), dan `php/notification.php` memverifikasi signature SHA-512 webhook Midtrans (`hash_equals`).
- **Penyimpanan Terproteksi:** Data pesan, order, dan rate limit disimpan di `php/storage/*.php` dengan header guard `403`, penguncian file eksklusif (`flock`), dan aturan `.htaccess` (tidak dapat diakses lewat HTTP dan di-ignore oleh Git).
- **Validasi & Rate Limiting:** Validasi nama, e-mail, dan nomor HP (8–15 digit angka) di `php/helpers.php` serta pembatasan jumlah permintaan per IP.

## Struktur Folder

```text
.
├── css/
│   └── style.css
├── img/
│   ├── menu/                  # 1.jpg – 10.jpg + aset dekorasi SVG
│   └── products/              # 1.jpg – 5.jpg (biji kopi 250g)
├── js/
│   └── script.js              # Navigasi, tema gelap/terang, filter & form kontak
├── php/
│   ├── midtrans-php-master/   # SDK resmi Midtrans PHP
│   ├── storage/
│   │   └── .htaccess          # Proteksi direktori penyimpanan
│   ├── config.example.php     # Template konfigurasi Midtrans
│   ├── contact.php            # Endpoint penyimpanan pesan kontak
│   ├── helpers.php            # Validasi, katalog resmi, rate limit & storage helper
│   ├── notification.php       # Handler webhook notifikasi Midtrans
│   ├── placeOrder.php         # Pembuatan order & Snap token Midtrans
│   └── verifyOrder.php        # Verifikasi status pembayaran ke Midtrans API
├── src/
│   └── app.js                 # Data katalog, Alpine store keranjang & checkout
├── .gitignore
├── index.html
└── README.md
```

## Ringkasan Endpoint PHP

| Endpoint | Method | Fungsi |
| --- | --- | --- |
| `php/placeOrder.php` | `POST` | Validasi keranjang & pelanggan, catat order `pending`, buat Snap token Midtrans |
| `php/verifyOrder.php` | `POST` | Cek status & nominal transaksi ke Midtrans API berdasarkan `order_id` |
| `php/notification.php` | `POST` | Terima webhook Midtrans dengan verifikasi `signature_key` SHA-512 |
| `php/contact.php` | `POST` | Validasi dan simpan pesan pelanggan ke penyimpanan terproteksi |

## Cara Menjalankan di Lokal

1. **Siapkan konfigurasi Midtrans Sandbox:**
   - Salin `php/config.example.php` menjadi `php/config.php` *(file ini otomatis di-ignore oleh Git)*.
   - Isi `'server_key'` dengan **Sandbox Server Key** (`SB-Mid-server-...`) dari Midtrans Dashboard dan pastikan `'is_production' => false`.
   - *(Opsional)* Sesuaikan atribut `data-client-key` pada tag `<script>` Midtrans Snap di `index.html` dengan **Sandbox Client Key** (`SB-Mid-client-...`) yang sepasang.
2. **Jalankan server PHP lokal** dari root folder proyek *(jangan gunakan Live Server statis karena tidak mengeksekusi PHP)*:
   ```powershell
   php -S localhost:8000
   ```
3. **Buka di browser:** akses `http://localhost:8000` dengan koneksi internet aktif untuk memuat Google Fonts, Alpine.js, Feather Icons, dan Midtrans Snap.

## Kredit

Dibuat oleh **Dafi - Ghali - Lystanta - Ananda Fatur** (2026).
