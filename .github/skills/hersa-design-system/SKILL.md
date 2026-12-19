---
name: hersa-design-system
description: Terapkan identitas visual Hersa saat membuat, merapikan, mengaudit, atau menyamakan UI/UX dashboard engineering (WLC, RJPU, EOH), toko online seperti Bensco, serta aplikasi Flutter Android. Gunakan untuk permintaan tema Hersa, konsistensi lintas aplikasi, Plus Jakarta Sans dari npm, perbaikan font 404 di Vercel, anti-slop, animasi halus, komponen responsif, atau mode gelap dalam proyek Hersa. Lewati untuk tugas backend atau perhitungan murni.
---

# Hersa Design System

Jaga agar aplikasi terasa satu keluarga melalui tipografi, warna, bentuk kontrol, ikon, dan umpan balik. Sesuaikan tata letak dengan pekerjaan pengguna. Ikuti permintaan eksplisit dan batas merek tiap proyek.

## Mulai dari proyek yang ada

1. Baca panduan proyek dan periksa entry point, tema, komponen bersama, dependensi, rute, serta layar yang diminta. Cari hersa.css, hersa_theme.dart, konfigurasi font dan contoh layar yang disetujui bila tersedia. Jangan menganggap berkas tersebut sudah terpasang.
2. Tentukan tindakan utama layar dan catat perilaku yang harus tetap bekerja. Untuk audit saja, laporkan temuan beserta lokasi dan perbaikan yang disarankan. Untuk implementasi, ubah kode dalam lingkup yang diminta.
3. Gunakan ulang komponen dan mekanisme tema proyek. Jika hanya satu halaman yang diminta, batasi CSS pada halaman itu atau gunakan varian komponen agar halaman lain tetap stabil. Untuk seluruh aplikasi, rapikan tema dan komponen bersama lebih dahulu.
4. Pertahankan nama, logo, bahasa, dan identitas organisasi. Gunakan monogram H hanya pada produk bermerek Hersa atau bila diminta. Jangan menambah nama pengembang, watermark, maupun menu demo ke produk pengguna.
5. Pertahankan API, Google Sheets, autentikasi, hak akses, penyimpanan, rumus, pembulatan, satuan, stok, harga, dan alur transaksi. Pertahankan framework. Tambahkan Fontsource untuk web sesuai langkah berikut dan hindari dependensi lain yang tidak diperlukan.

## Standar visual

Gunakan nilai berikut sebagai acuan saat tema lokal belum menentukan padanannya. Definisikan nilai sekali di lapisan tema. Gunakan nama semantik di komponen.

| Peran | CSS | Terang | Gelap |
|---|---|---|---|
| Latar halaman | --bg | #F6F8FC | #0C1321 |
| Permukaan | --surface | #FFFFFF | #141E30 |
| Teks utama | --ink | #111D35 | #EFF5FF |
| Teks pendukung | --muted | #607089 | #A4B4CC |
| Garis pemisah | --line | #E4E9F1 | #2A374C |
| Tautan, fokus, harga | --blue | #215FF2 | #72AAFF |
| Latar pilihan aktif | --soft | #EBF2FF | #20375D |

- Tombol utama memakai #215FF2 dan teks putih pada kedua tema. Gunakan #144DD2 saat hover. Bedakan fokus, ditekan, sibuk dan nonaktif. Utamakan satu aksi utama per kelompok.
- Gunakan Plus Jakarta Sans. Pakai bobot 400–500 untuk isi, 600 untuk kontrol, 700 untuk judul, 700–800 untuk angka utama. Ukuran acuan dalam px web atau sp Flutter adalah 24–28 untuk judul halaman, 16–20 untuk bagian, 14–16 untuk isi, 13–14 untuk tabel dan 12 untuk keterangan. Hormati skala teks perangkat.
- Gunakan ritme jarak 4, 8, 12, 16, 20, 24, 32. Beri ruang halaman 24–32 di desktop dan 16 di ponsel. Radius kartu 16, input dan tombol 10. Tinggi kontrol desktop minimal 40 px. Sediakan area sentuh minimal 48 px CSS atau 48 dp di Android.
- Gunakan ikon garis konsisten, misalnya Lucide di web dan Material Outlined di Flutter. Sertakan nama aksesibel pada tombol ikon. Gunakan teks dan ikon untuk membedakan normal, peringatan, dan gangguan. Pertahankan arti warna alarm yang sudah berlaku.
- Hindari kartu berlapis, gradien dekoratif berulang, bayangan berat, chip di setiap label, emoji pengganti ikon, dan grafik tanpa sumber. Gunakan ruang kosong dan garis tipis untuk memisahkan informasi. Gunakan warna kuat pada promosi toko jika produk tetap menjadi fokus.

## Pilih pola layar

### Dashboard engineering

- Susun judul, waktu pembaruan, filter, KPI yang relevan, tren dan tabel detail sesuai prioritas. Untuk desktop, gunakan sidebar sekitar 230 px yang bisa diciutkan bila navigasinya banyak. Ubah menjadi drawer di layar sempit.
- Ratakan angka ke kanan, gunakan tabular figures dan tampilkan satuan, misalnya MW, MWh, EOH atau Rp. Bedakan nol, data kosong dan data kedaluwarsa. Tampilkan periode pembanding secara eksplisit.
- Pertahankan cakupan filter. Contoh pada EOH, tanggal setiap blok tetap independen dan dibatasi oleh data terbaru blok terkait. Pada WLC, bandingkan hasil perhitungan untuk input yang sama sebelum dan sesudah perubahan.
- Sediakan alternatif sentuh dan keyboard untuk tooltip. Biarkan tabel lebar bergulir di kontainernya sendiri. Jaga identitas unit dan aksi penting tetap mudah ditemukan.

### Toko online

- Prioritaskan pencarian, kategori, foto produk, nama, harga, ketersediaan dan keranjang. Gunakan rasio foto konsisten. Mulai dengan 2 kolom di ponsel dan 4 di desktop. Kurangi kolom jika judul atau harga terpotong.
- Tampilkan detail varian, jumlah, subtotal dan biaya sebelum konfirmasi jika alurnya tersedia. Pertahankan isi keranjang saat berpindah halaman. Cegah submit ganda dan tampilkan kesalahan yang bisa ditindaklanjuti.
- Tampilkan hanya fitur yang didukung. Jika katalog hanya untuk melihat barang, pertahankan pemesanan lewat saluran yang berlaku. Jangan menambahkan checkout atau penukaran voucher fiktif.

### Flutter Android

- Terapkan pola dashboard atau toko sesuai fungsi layar. Gunakan SafeArea, LayoutBuilder dan ruang untuk keyboard. Pilih NavigationBar untuk 3–5 tujuan utama yang setara. Pertahankan perilaku tombol kembali, posisi gulir dan state tab.
- Gunakan Material 3 dan Theme.of(context). Petakan warna melalui ColorScheme, teks melalui TextTheme, serta bentuk melalui tema komponen. Gunakan HersaTheme.light dan HersaTheme.dark jika tersedia. Hormati pilihan pengguna dan ThemeMode.system.
- Periksa deklarasi PlusJakartaSans di pubspec.yaml dan kecocokan file bobot 400–800. Gabungkan konfigurasi tanpa menduplikasi bagian flutter atau fonts. Jangan mereferensikan aset yang hilang.

## Implementasi web

### Plus Jakarta Sans otomatis melalui npm

Saat mengimplementasikan UI web Hersa pada proyek baru atau lama, langsung pasang dan integrasikan font berikut tanpa menunggu permintaan terpisah. Untuk audit saja, periksa dan laporkan. Untuk Flutter Android, tetap ikuti bagian Flutter di atas.

1. Temukan package.json aplikasi yang dibangun dan lockfile aktif. Pasang sebagai dependensi langsung di workspace aplikasi dengan `npm install @fontsource-variable/plus-jakarta-sans` atau perintah setara pnpm, Yarn atau Bun. Gunakan versi kompatibel yang sudah terpasang bila tersedia. Sertakan perubahan manifest dan lockfile. Jangan membuat lockfile kedua.
2. Impor sekali di entry global yang diproses bundler, misalnya src/main.jsx atau src/main.tsx pada Vite, sebelum CSS tema. Untuk framework lain, gunakan lokasi impor CSS global yang didukung. Jangan impor ulang di setiap halaman.

```js
import '@fontsource-variable/plus-jakarta-sans';
```

3. Gunakan nama keluarga persis seperti deklarasi paket. Gabungkan aturan berikut ke tema aktif setelah reset CSS. Bila sudah ada token font sans, gunakan token itu sebagai sumber tunggal.

```css
:root { --hersa-font: "Plus Jakarta Sans Variable", system-ui, sans-serif; }
body { font-family: var(--hersa-font); }
button, input, select, textarea { font-family: inherit; }
```

4. Migrasikan referensi lama. Periksa properti font shorthand di hersa.css, terutama body, .h-button dan .h-input. Ganti alias Jakarta dengan var(--hersa-font) sambil menjaga ukuran dan bobot. Selaraskan font-sans Tailwind, tema komponen serta label grafik bila relevan. Pertahankan font ikon dan monospace. Untuk perubahan satu halaman, batasi selector pada pembungkus halaman jika tema global belum boleh berubah.
5. Hapus deklarasi @font-face manual, preload HTML, tautan Google Fonts dan impor ganda khusus Plus Jakarta Sans yang telah digantikan. Cari juga nama berkas lama di template HTML dan daftar cache service worker. Jangan hardcode /fonts/plus-jakarta-sans-latin-wght-normal.woff2, URL deployment, jalur node_modules publik, atau nama aset hasil build. Biarkan bundler mengelola URL dan base path. Jangan menghapus aset yang masih dipakai platform lain.
6. Untuk HTML statis tanpa bundler, gunakan langkah build yang menyalin CSS dan file WOFF2 dari paket npm beserta jalur relatif yang benar. Untuk HTML tunggal offline, sematkan data font dari paket dan sertakan lisensinya. Jika instalasi tidak tersedia, laporkan hambatan dan gunakan fallback sistem sementara tanpa membuat URL fiktif.

### Verifikasi font sebelum menyatakan selesai

- Jalankan build produksi dari workspace yang benar. Periksa CSS keluaran dan pastikan setiap sumber Plus Jakarta Sans mengarah ke aset yang ada atau data URI valid. Pastikan tidak ada preload lama yang masih mengarah ke /fonts/.
- Sajikan hasil build melalui HTTP dengan base path yang sesuai. Muat ulang tanpa cache, uji rute utama dan rute dalam jika ada. Periksa Network untuk memastikan berkas yang diminta berisi WOFF2 valid, tanpa 404, redirect login, atau HTML pengganti berstatus 200. Aset inline tidak memerlukan permintaan jaringan.
- Verifikasi Rendered Fonts atau panggil `await document.fonts.load('700 16px "Plus Jakarta Sans Variable"', 'Muara Tawar 123')` dan pastikan hasilnya berisi FontFace berstatus loaded. Periksa juga teks isi dan tombol. Jika deployment tersedia, ulangi di sana. Bedakan hasil lokal dari hasil deployment dalam laporan.

- Pada Tailwind, hubungkan utilitas dengan variabel tema menurut versi proyek. Gunakan mekanisme gelap yang sudah ada. Kit Hersa menggunakan body.dark. Hindari dua pengendali tema yang saling bertentangan.
- Gunakan elemen semantik, label input yang terlihat, urutan Tab yang logis, fokus jelas, Escape untuk dialog dan pengembalian fokus ke pemicu. Periksa kontras teks biasa minimal 4,5 banding 1 dan kontrol penting 3 banding 1.

## Interaksi dan verifikasi

- Gunakan transisi 160–240 ms untuk perubahan kecil dan 200–300 ms untuk drawer. Utamakan opacity dan transform. Hormati prefers-reduced-motion serta MediaQuery.disableAnimationsOf(context) jika tersedia. Hindari animasi berulang dan penundaan akses data.
- Tangani pemuatan, kosong, hasil pencarian nihil, gagal, coba lagi, berhasil, serta status nonaktif sesuai konteks. Pertahankan input ketika proses gagal. Gunakan bahasa aplikasi, misalnya “Simpan perubahan” atau “Coba lagi”.
- Uji tema terang dan gelap. Periksa lebar sekitar 360, 390, 768 dan 1366 px sesuai platform, teks panjang, angka besar, pembesaran teks serta keyboard terbuka. Pastikan tidak ada overflow halaman, kontrol tertutup, atau aksi yang hanya tersedia saat hover.
- Jalankan perintah build, lint dan tes yang tersedia pada proyek. Untuk Flutter, jalankan flutter analyze dan flutter test bila tersedia. Coba alur utama dengan data uji tanpa transaksi nyata. Tandai data simulasi pada prototipe.
- Laporkan berkas yang berubah, perilaku yang telah diperiksa dan hal yang belum diuji. Bedakan pratinjau HTML dari pengujian Flutter di emulator atau perangkat.
