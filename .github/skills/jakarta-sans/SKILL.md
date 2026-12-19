---
name: jakarta-sans
description: "Terapkan Plus Jakarta Sans dan rapikan tipografi dashboard WLC Muara Tawar di React, CSS atau Tailwind. Gunakan untuk font, keterbacaan tabel keuangan, label grafik dan angka KPI tanpa mengulang desain."
---
# Plus Jakarta Sans untuk WLC

Pertahankan hasil desain saat ini. Batasi perubahan pada font, keterbacaan dan penyesuaian kecil agar teks muat. Jangan menjalankan ulang redesign, mengubah palet, rumus, format nilai atau perilaku filter.

## Muat font satu kali

1. Telusuri entry React, CSS aktif, package.json, dev.cjs dan build.cjs. Cari deklarasi font, aset lokal dan mekanisme penyalinan aset produksi. Gunakan ulang Plus Jakarta Sans jika sudah dimuat.
2. Utamakan WOFF2 lokal berlisensi agar dashboard tetap terbaca di intranet. Jika belum tersedia dan bundler memproses CSS serta URL aset dari npm, gunakan paket @fontsource-variable/plus-jakarta-sans dan impor CSS paket sekali di entry. Periksa nama keluarga pada @font-face paket, biasanya "Plus Jakarta Sans Variable". Jika build hanya menyalin CSS, gunakan aset WOFF2 lokal yang ikut disalin ke output dan definisikan @font-face dengan font-display: swap serta bobot sesuai berkas. Pertahankan lisensi saat mendistribusikan aset.
3. Hindari CDN tanpa persetujuan, impor ganda dan path fiktif. Bila aset tidak dapat dipasang, gunakan fallback dan laporkan keterbatasan tersebut.

## Terapkan pada root aplikasi yang sudah ada

Sesuaikan selektor contoh berikut dengan DOM aktual. Jika Tailwind aktif, selaraskan token font-sans yang dipakai proyek dengan variabel yang sama. Jangan memasang ulang Tailwind.

```css
.wlc {
  --wlc-font: "Plus Jakarta Sans Variable", "Plus Jakarta Sans", "Segoe UI", sans-serif;
  font-family: var(--wlc-font);
}
.wlc :where(input, button, select, textarea) { font-family: inherit; }
.wlc :where(.kpi-value, .numeric) { font-variant-numeric: tabular-nums; }
.wlc td.numeric { text-align: right; white-space: nowrap; }
```

- Gunakan judul halaman 22–26 px/700, KPI 24–30 px/700, subjudul 16–18 px/600, isi 14 px/400–500 dan tabel 13–14 px. Pertahankan ukuran yang sudah nyaman. Gunakan tinggi baris 1,4–1,55 untuk isi.
- Pertahankan font ikon dan kode. Sesuaikan label SVG melalui CSS. Untuk grafik canvas, perbarui opsi font melalui API grafik yang ada setelah font siap, tanpa menghitung ulang model.
- Periksa lebar digit aktual. Jika angka tabel masih bergeser, gunakan fallback dengan digit tetap hanya di kolom numerik. Pertahankan tanda minus, desimal, Rp miliar, MWh dan persen.

## Verifikasi

Jalankan build yang tersedia. Pastikan font benar-benar dirender lewat Rendered Fonts dan aset berhasil dimuat di hasil build. Periksa tabel CAPEX, KPI NPV/IRR, filter unit dan label grafik pada 390 dan 1440 px. Uji angka panjang serta fallback saat font gagal dimuat. Laporkan perubahan dan pemeriksaan yang belum bisa dijalankan.
