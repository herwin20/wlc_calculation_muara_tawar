---
name: smooth-animation
description: "Tambahkan animasi halus dan transisi ringan pada dashboard WLC Muara Tawar, termasuk navigasi, sidebar, filter, tabel, grafik, dialog dan umpan balik simpan. Gunakan tanpa merombak desain yang sudah ada."
---
# Animasi halus untuk WLC

Pertahankan layout, tipografi, palet, rumus dan state React. Terapkan hanya pada komponen yang diminta atau interaksi yang sudah ada. Hindari animasi dekoratif berulang. Prioritaskan respons langsung saat engineer mengganti unit, tahun dan skema.

## Pilih gerakan sesuai interaksi

| Interaksi | Efek | Durasi |
| --- | --- | --- |
| Tombol, tab, baris tabel | Transisi warna latar dan border, posisi tetap | 120–150 ms |
| Pindah halaman | Konten masuk dari bawah 4 px dan memudar masuk | 180–220 ms |
| Sidebar overlay seluler | Geser dari tepi dengan transform, latar meredup | 200–240 ms |
| Dialog editor | Panel naik 6 px dan tampil, keluar lebih cepat | 180 ms masuk, 120 ms keluar |
| Grafik sensitivitas | Gunakan transisi bawaan grafik bila tersedia, pertahankan sumbu nol | 180–240 ms |
| Status simpan | Perubahan opacity pada pesan setelah respons nyata | 150 ms |

## Implementasi

Periksa CSS, komponen dan pustaka animasi aktif. Utamakan CSS lokal atau utilitas Tailwind yang sudah tersedia. Hindari dependensi baru dan transisi ganda. Sesuaikan selektor berikut dengan root dan komponen aktual.

```css
.wlc { --wlc-ease: cubic-bezier(.2, .8, .2, 1); }
@keyframes wlc-enter {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: no-preference) {
  .wlc .view-enter { animation: wlc-enter 200ms var(--wlc-ease); }
  .wlc .control {
    transition: background-color 140ms ease, border-color 140ms ease;
  }
}
```

- Pasang animasi masuk pada panel yang memang baru muncul. Jangan mengganti key seluruh aplikasi saat filter berubah. Pertahankan fokus, posisi scroll, pilihan baris dan input yang belum disimpan.
- Gunakan transform dan opacity untuk perpindahan. Hindari transition-all, animasi lebar tabel, efek pantul, animasi per baris dan penundaan berantai. Jangan menggeser tombol saat hover.
- Tampilkan angka CAPEX, NPV, IRR dan Δ NPV langsung pada nilai akhir. Jangan membuat angka berjalan atau hasil sementara. Saat filter berubah cepat, batalkan animasi lama dan tampilkan hasil terbaru. Jangan menunda event bisnis demi efek visual.
- Untuk dialog, pertahankan Escape, pengelolaan fokus dan pengembalian fokus ke pemicu. Pastikan panel tertutup tidak menangkap klik atau Tab. Jangan menggantungkan penyimpanan atau penutupan hanya pada animationend.
- Hormati prefers-reduced-motion juga pada grafik dan animasi JavaScript. Nonaktifkan gerakan tambahan saat reduce aktif, termasuk ketika preferensi berubah. Bersihkan listener dan timer saat komponen dilepas.

## Verifikasi

Jalankan build yang tersedia. Uji navigasi cepat, ganti unit dan tahun berulang, buka-tutup editor dengan keyboard, lalu coba mode reduced motion. Periksa tampilan 390 dan 1440 px. Pastikan tabel tidak meloncat, fokus tetap terlihat, angka akhir cocok dengan model dan tidak ada permintaan API tambahan akibat animasi. Gunakan data lokal untuk uji simpan. Laporkan hasil pengujian dan keterbatasannya.
