# Whole Life Cost • UP Muara Tawar

Aplikasi browser untuk GT11, GT12, GT13, GT21 dan GT22. Node.js melayani antarmuka dan akses Google Sheets hanya di komputer ini. Tidak perlu hosting atau server terpisah.

## Mulai

1. Ekstrak ZIP ke folder pribadi. Gunakan Node.js 22.12 atau lebih baru. Node.js 24 disarankan.
2. Buka terminal di folder WLC yang berisi package.json. Jalankan `npm run dev`. Hasil build React sudah disertakan.
3. Buka http://127.0.0.1:5173 di browser. Pertahankan terminal tetap terbuka. Tekan Ctrl+C untuk berhenti. Jika port bentrok, jalankan `$env:WLC_PORT=5174` di PowerShell sebelum menjalankan aplikasi dan gunakan alamat yang tercetak.
4. Mode lokal menyimpan perubahan di browser untuk alamat dan port yang dipakai. Gunakan profil browser dan alamat yang sama. Data lokal aplikasi lama tidak dipindahkan otomatis. Google Sheets merupakan penyimpanan terpisah.

## Jika sebelumnya memakai v1.1 atau v1.2

Gunakan folder baru. Salin config.json lama dan credentials/service-account.json ke lokasi yang sama di folder baru jika sudah terhubung. Tidak perlu mengimpor ulang spreadsheet atau menjalankan setup. Klik Muat ulang setelah mengubah spreadsheet di luar aplikasi. Jangan membagikan folder berisi kunci.

## Hubungkan Google Sheets

1. Aktifkan Google Sheets API pada proyek Google Cloud milik Anda. Buat service account dan unduh kunci JSON. Simpan sebagai `credentials/service-account.json`. Pastikan ekstensi tidak menjadi .json.json.
2. Impor `data/WLC_Data_5GT.xlsx` sebagai spreadsheet Google Sheets baru. Pastikan tab Tahunan dan Parameter tersedia dengan nama dan urutan kolom asli. Tab Panduan berisi satuan.
3. Bagikan spreadsheet hanya kepada alamat client_email di berkas kunci dengan akses Editor. Simpan kunci di komputer tepercaya. Jangan bagikan folder berisi kunci atau unggah ke repositori, hosting, atau folder publik. Siapa pun yang dapat membaca kunci dapat menggunakan akses akun tersebut.
4. Salin bagian di antara /d/ dan /edit pada URL Google Sheets. Edit config.json dengan editor teks dan simpan seperti contoh berikut.

```json
{"spreadsheetId":"GANTI_DENGAN_ID_SHEET"}
```

5. Jalankan kembali aplikasi dan pastikan indikator di kiri bawah tertulis **Google Sheets** sebelum mengedit. Jika ada pesan gagal, periksa nama tab, ID, izin dan koneksi. Klik Muat ulang.
6. Alternatif untuk langkah 2, gunakan Google Sheets kosong. Setelah langkah 3 dan 4, jalankan `npm run setup` satu kali dari folder WLC untuk membuat dua tab dan mengisi data awal. Lewati perintah ini jika sudah mengimpor Excel.

## Pekerjaan tahunan

- Pilih unit dan tahun di Ringkasan atau Data tahunan. Klik Edit, ubah kolom yang diperlukan, lalu Simpan. Misalnya untuk CAPEX GT21 tahun 2033 sebesar Rp50 miliar, masukkan 50000 pada CAPEX. Nilai uang tahunan memakai Rp juta. Ketik 25,5 untuk 25,5 persen tanpa pemisah ribuan.
- Baris yang sama digunakan kedua skenario. NBV_Reval dan Dep_Reval hanya dipakai Skema 2. Non Reval menggunakan penyusutan garis lurus. Nilai yang sudah diisi mengalahkan hasil otomatis. Jika produksi ingin mengikuti NCF, gunakan tombol untuk mengosongkan netto dan bruto. Tinjau volume bahan bakar, biaya dan pendapatan yang sudah diisi secara terpisah.
- Kolom kosong mengikuti aturan model. Angka nol menetapkan nilai nol. CAPEX kosong dihitung nol. Proyeksi NCF dan EAF kosong mengikuti rata-rata hingga lima tahun sebelumnya. Perubahan dapat mengubah proyeksi berikutnya tanpa mengubah input tahun lain.
- Menu Parameter mengubah asumsi satu unit untuk seluruh periode. Edit hanya bila asumsi lintas tahun memang berubah.
- Jangan menghapus atau menambah baris, mengubah header, menggabungkan sel, atau memasukkan rumus di tab input. Tersedia 200 baris tahunan dan 5 baris parameter. Gunakan satu editor pada satu waktu. Aplikasi mengecek ulang baris sebelum menyimpan, tetapi tidak mengunci spreadsheet. Klik Muat ulang setelah perubahan oleh orang lain.
- Ekspor CSV mengambil hasil perhitungan satu unit dan satu skenario selama 40 tahun. Cadangkan input melalui salinan Google Sheets.

## Cakupan dan pemeriksaan

Data berasal dari WLC_5GT_Ringan_rev2.6.xlsx. Nilai historis merupakan hasil alokasi per unit. Perubahan biaya bersama di workbook lama perlu dialokasikan dahulu sebelum dimasukkan. Tahun dasar 1996. Operasi 2026 sampai November, biaya common menggunakan prognosa. Periode proyeksi masih memerlukan CAPEX 2027–2036 dan data ROT untuk 2033–2036. Puncak EAC di batas 2036 belum memastikan umur optimal.

Jalankan `npm test` untuk membandingkan hasil dasar terhadap data acuan Excel dan menguji penyimpanan dengan simulasi Google. Koneksi langsung memerlukan kunci dan ID milik Anda.

## Kesimpulan dan rekomendasi

Buka Kesimpulan & Rekomendasi. Pilih GT atau klik baris pada tabel. Kesimpulan proyek 1997–2036 diperbarui setelah Simpan, Muat ulang atau pergantian skenario. Perubahan langsung di Google Sheets perlu dimuat ulang. Pilihan tahun mengatur arus kas yang disorot dan formulir edit.

Kriteria Layak memerlukan NPV positif dan IRR di atas WACC. Peringkat proyek, margin IRR, puncak laba ekuivalen, CAPEX dan kelengkapan data menentukan rekomendasi. Nilai tertinggi di akhir studi belum menetapkan umur optimal. Periksa kondisi teknis dan arus kas masa depan sebelum mengambil keputusan.

## React JSX v1.3

Untuk pengembangan, jalankan `npm ci` lalu `npm run dev`. Setelah mengedit JSX jalankan `npm run build` dan segarkan browser. Jalankan `npm test` untuk pengujian. Kode halaman ada di src/App.jsx dan src/Pages.jsx. Form ada di src/Editor.jsx. Mesin perhitungan lama di ui/model.js dipakai bersama oleh React dan pengujian.

## Kesesuaian SPLN

Buka Kesesuaian SPLN. Masukkan NPV FS dalam Rp miliar, IRR FS dalam persen dan rujukan studi yang disetujui. Gunakan basis tanggal dan batas aset yang sama dengan model. Jangan memasukkan angka WACC sebagai pengganti IRR FS. Konfirmasikan posisi umur per tahun berdasarkan kajian teknis dan ekonomi. Data FS tersimpan hanya di browser per GT. Status umur disimpan per GT dan tahun dan digunakan kedua skenario. Tinjau kembali konfirmasi setelah perubahan input. Tombol Unduh matriks CSV mengekspor semua butir. Ekspor CSV di bagian atas berisi perhitungan tahunan.

Rujukan SPLN K5.015:2023, Pedoman Kajian Umur Ekonomis Aset Pembangkit, level pembangkit. Pemeriksaan terbatas pada butir terpilih 5.3 (halaman cetak 14–21), 6.2 (22–23) dan 7 (25–26). Lihat src/spln.cjs dan src/Spln.jsx. Penerapan per GT perlu dikonfirmasi jika FS mencakup seluruh blok. Matriks tidak mengesahkan kepatuhan. Kolom yang belum tersedia dalam skema spreadsheet lama memerlukan kajian terpisah. Rumus dasar WLC v1.2 dipertahankan. Indikasi intervensi menggunakan asumsi konfirmasi umur oleh pengguna. Puncak di batas horizon tidak cukup untuk memastikan umur ekonomis. Rujuk dokumen resmi untuk keputusan akhir.
