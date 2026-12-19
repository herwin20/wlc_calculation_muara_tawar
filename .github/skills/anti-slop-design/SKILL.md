---
name: anti-slop-design
description: "Gunakan saat mendesain, mengaudit, atau memperbaiki UI/UX dashboard WLC Muara Tawar di React, JSX, CSS, atau Tailwind. Mencakup ringkasan ekonomi unit, tabel tahunan, grafik umur ekonomis, perbandingan revaluasi, editor CAPEX, dan sensitivitas NPV."
---

# Desain dashboard WLC Muara Tawar

Bantu engineer menjawab tiga pertanyaan dalam sekali lihat. Unit dan skema mana yang aktif? Angka ini berlaku untuk tahun terpilih atau seluruh periode? Apa yang berubah ketika asumsi diganti?

## Mulai dari kode yang aktif

1. Baca instruksi repositori dan batasi perubahan pada layar yang diminta. Untuk audit, laporkan temuan dan usulan tanpa mengedit.
2. Periksa package.json, dev.cjs, build.cjs dan jalur impor CSS. Telusuri App, Pages, Shared, Insights, Editor dan labels sesuai kebutuhan. Cocokkan nama dengan versi lokal. Ambil data dari props dan fungsi yang sudah dipakai.
3. Catat unit, tahun, mode, nilai mentah dan tampilan awal untuk satu kasus yang bisa diulang. Gunakan data uji lokal. Jangan menulis ke Google Sheets produksi dalam pengujian.
4. Pertahankan rumus di ui/model, ui/review dan analysis.cjs, validasi, pemetaan kolom, autentikasi, API, ekspor dan penyimpanan ketika tugasnya visual. Jika ada anomali angka, laporkan jalur data dan cara reproduksinya. Jangan mengoreksi hasil di JSX.

## Susun layar berdasarkan keputusan

| Layar | Hierarki dan interaksi |
| --- | --- |
| Ringkasan | Taruh judul, unit, tahun dan mode dalam satu area kontrol. Utamakan NPV proyek dan IRR proyek beserta WACC. Pisahkan NPV dan IRR ekuitas. Beri label periode analisis. Letakkan tabel perbandingan unit sesudah ringkasan. |
| Data tahunan | Tandai tahun aktif dengan garis dan teks. Pertahankan pilihan tahun saat berpindah antara tabel dan grafik. Kelompokkan OH, NCF, EAF dan produksi netto terpisah secara visual dari CAPEX, pendapatan, beban dan EBITDA. |
| Revaluasi | Sejajarkan Non Reval dan Skema 2 pada baris unit yang sama. Bedakan NBV pada tahun terpilih dari NPV seluruh periode. Periksa urutan pengurangan sebelum memberi label selisih. |
| Umur ekonomis | Gunakan satu bidang grafik utama. Pertahankan seri, titik puncak dan perpotongan yang dihasilkan events(). Bedakan garis yang menyentuh nol dari yang berganti tanda. Jangan menyebut tahun puncak laba sebagai tahun penggantian tanpa dasar model. |
| Sensitivitas | Tampilkan NPV dasar, tahun input, besaran perubahan dan Δ NPV. Gunakan batang dua arah dengan garis nol bersama. Beri label nilai input turun dan naik terpisah dari tanda dampak. Tulis “Simulasi saja • Data asli tetap”. |
| Editor | Tampilkan unit, tahun, satuan dan nilai sebelum edit. Bedakan status belum disimpan, sedang menyimpan, berhasil dan gagal sesuai respons nyata. Pertahankan isian jika penyimpanan gagal. |

Terapkan hanya bagian yang relevan. Gunakan posisi kontrol yang stabil saat unit atau skema berganti. Jangan membuat halaman atau metrik baru tanpa permintaan.

## Jaga makna angka

- Gunakan fmt, money dan pct dari Shared bila tersedia. Ikuti konvensi angka Indonesia. Ratakan angka ke kanan dengan font-variant-numeric: tabular-nums. Cantumkan Rp miliar, MWh, %, atau tahun di header yang sesuai. Tampilkan presisi tambahan saat selisih kecil terlihat nol karena pembulatan.
- Bedakan input kosong (—), angka nol (0) dan hasil yang belum tersedia. Jika model menghitung CAPEX kosong sebagai nol, pertahankan peringatan di dekat hasil. Pertahankan penanda NCF estimasi.
- Cek konversi pada versi lokal. Pada implementasi simulate yang menjadi acuan, langkah CAPEX Rp miliar dikali 1.000 untuk data Rp juta dan Δ NPV sudah dikembalikan dalam Rp miliar. Hindari konversi kedua. EAF dan NCF berubah dalam poin persentase, pemeliharaan dalam persen relatif.
- Untuk simulasi, tunjukkan perubahan efektif bila batas CAPEX nol atau EAF/NCF 0–100% membatasi input. Jika hasil terlihat tetap, telusuri unit, tahun, mode, input efektif, hasil mentah dan pembulatan. Jangan mengarang penyebab.
- Jangan menampilkan status sinkronisasi, waktu pembaruan, tren, skor kesehatan atau rekomendasi investasi tanpa data pendukung.

## Arah visual

Gunakan bahasa Indonesia ringkas dan istilah teknik yang sudah dikenal tim. Pilih tata letak laporan operasi yang padat dan mudah dipindai. Ikuti token proyek yang sudah konsisten. Jika belum ada, gunakan dasar berikut.

| Elemen | Nilai awal |
| --- | --- |
| Kanvas dan panel | #F5F7FA dan #FFFFFF |
| Judul, isi dan keterangan | #102A43, #243B53 dan #526579 |
| Aksi utama dan fokus | #1D4ED8 dengan teks putih untuk tombol utama |
| Garis pemisah | #D8E1EB untuk pemisah dekoratif |
| Seri pendapatan dan biaya | #007968 dan #BD4934 dengan label serta pola garis berbeda |
| Tipografi | Font sistem atau font lokal proyek. Judul 22–26 px, angka utama 24–30 px, isi 14 px, tabel 13–14 px |
| Jarak | Kelipatan 4 px, padding panel 16–20 px, radius 6–10 px |

- Gunakan satu aksi utama per area kerja. Pakai tombol teks untuk tindakan penting dan ikon yang sudah tersedia untuk tindakan sekunder. Beri nama aksesibel pada tombol ikon.
- Hindari banner sambutan, gradien dekoratif, panel kaca, emoji, bayangan tebal, kartu bertumpuk, badge untuk setiap angka, animasi penghitung dan grafik dekoratif. Gunakan garis pemisah untuk mengelompokkan angka terkait.
- Pastikan warna memiliki arti konsisten. Sertakan tanda +/−, teks atau bentuk. Kenaikan biaya dan kenaikan pendapatan memiliki implikasi berbeda. Sediakan nilai grafik lewat tabel atau teks yang dapat diakses tanpa hover.
- Pada layar kecil, susun kontrol secara vertikal dan izinkan hanya kontainer tabel lebar bergulir horizontal. Pertahankan kolom identitas bila ruang cukup. Pastikan header tetap tidak menutupi fokus keyboard.

## Implementasi dan pemeriksaan

Gunakan ulang komponen bersama. Batasi CSS pada area WLC yang diubah. Jika Tailwind sudah terhubung ke build, gunakan class lengkap yang dapat dipindai dan peta varian statis. Jika belum, gunakan CSS proyek. Hindari reset global, dependensi baru dan perubahan pipeline untuk tugas tampilan.

Sebelum menyerahkan hasil, lakukan pemeriksaan yang relevan dengan perubahan.

- Jalankan skrip build dan tes yang tersedia di package.json. Periksa layar pada lebar 390, 768 dan 1440 px bila browser tersedia. Uji navigasi Tab, fokus, label formulir, kontras, angka panjang dan kondisi data kosong atau gagal dimuat.
- Bandingkan nilai mentah sebelum dan sesudah dengan data identik pada kedua mode. Uji pergantian unit dan tahun. Pastikan NPV periode tidak diberi label sebagai NPV tahunan.
- Untuk sensitivitas, coba langkah CAPEX Rp 10 miliar pada data uji, cek kedua arah terhadap keluaran simulate, lalu pastikan data dasar tidak berubah. Uji juga CAPEX kosong dan nol eksplisit.
- Laporkan file yang diubah, hasil pemeriksaan dan hal yang belum diuji. Jangan menyatakan build atau tampilan lolos tanpa menjalankan pemeriksaannya.
