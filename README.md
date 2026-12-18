<div align="center">

<<<<<<< HEAD
# WLC · Muara Tawar

**Whole Life Cost untuk lima unit turbin gas**

Bandingkan dampak investasi, biaya operasi, dan revaluasi aset terhadap arus kas dan umur ekonomis pembangkit.

![Versi](https://img.shields.io/badge/versi-1.3.0-007B72?style=flat-square)
![React](https://img.shields.io/badge/React-19-102D3A?style=flat-square&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-356D36?style=flat-square&logo=nodedotjs&logoColor=white)
![Google Sheets](https://img.shields.io/badge/Google_Sheets-opsional-176B49?style=flat-square&logo=googlesheets&logoColor=white)

[Mulai cepat](#mulai-cepat) · [Simulasi CAPEX](#simulasi-capex) · [Kesesuaian SPLN](#kesesuaian-spln) · [Google Sheets](#google-sheets) · [Pengembangan](#pengembangan)

</div>

![Ringkasan WLC dengan grafik tahunan dan perbandingan lima GT menggunakan data simulasi](docs/images/ringkasan.png)

*Seluruh angka pada tangkapan layar adalah data simulasi.*

## Apa yang bisa dianalisis?

Model mencakup **GT11, GT12, GT13, GT21, dan GT22** dengan investasi awal pada 1996 dan arus kas tahunan selama 1997–2036. Pilih unit dan tahun untuk mengubah input. Aplikasi menghitung ulang hasil sepanjang periode kajian.

| Pertanyaan | Menu | Hasil |
| --- | --- | --- |
| Unit mana yang memberi nilai ekonomi tertinggi? | Ringkasan | NPV dan IRR proyek serta ekuitas untuk lima GT |
| Bagaimana pengaruh tambahan investasi pada satu tahun? | Data tahunan · Arus kas | CAPEX, EBITDA, pajak, arus kas bebas dan nilai kini kumulatif |
| Seberapa besar pengaruh revaluasi? | Perbandingan | Nilai buku, selisih NPV dan IRR untuk dua skenario |
| Asumsi apa yang berlaku selama masa studi? | Parameter | DMN, tarif, pendanaan, pajak, WACC dan eskalasi |
| Apa yang perlu ditinjau sebelum mengambil keputusan? | Kesimpulan & Rekomendasi | Peringkat, margin IRR terhadap WACC, puncak laba dan tiga CAPEX terbesar |
| Bukti apa yang masih perlu dilengkapi? | Kesesuaian SPLN | Matriks 13 butir, pembanding studi kelayakan dan ekspor CSV |

## Mulai cepat

Gunakan **Node.js 22.12 atau lebih baru** dan npm. Buka terminal di folder yang berisi `package.json`.

```bash
npm ci
npm run dev
```

Buka **[http://127.0.0.1:5173](http://127.0.0.1:5173)**. Biarkan terminal terbuka selama bekerja. Tekan `Ctrl+C` untuk berhenti.

Jika menggunakan paket rilis v1.3 yang sudah berisi `ui/bundle.js`, cukup jalankan `npm run dev` untuk mencoba aplikasi. Tanpa konfigurasi Google Sheets, aplikasi memakai **Mode lokal**.

> [!IMPORTANT]
> Data lokal tersimpan di profil browser pada alamat dan port yang digunakan. Perubahan lokal tidak otomatis pindah ke Google Sheets. Periksa indikator penyimpanan di bilah samping sebelum mengedit.

## Simulasi CAPEX

Misalnya, tim ingin menilai dampak overhaul senilai **Rp50 miliar** pada GT21 tahun 2027.

1. Gunakan mode lokal dengan data uji. Pilih **GT21 → 2027 → Non Reval**.
2. Catat NPV dan IRR awal di **Ringkasan**.
3. Klik **Edit 2027**, isi CAPEX dengan `50000`, lalu klik **Simpan**. Nilai ini menggantikan total CAPEX tahun tersebut.
4. Tinjau perubahan arus kas dan puncak laba tahunan ekuivalen. Buka **Perbandingan** untuk melihat pengaruh revaluasi.
5. Pilih **Ekspor CSV** untuk menyimpan hasil 40 tahun bagi unit dan skenario aktif. Kembalikan input awal setelah simulasi.

| Input | Cara mengisi |
| --- | --- |
| Biaya, investasi dan pendapatan tahunan | Rp juta tanpa pemisah ribuan. Ringkasan menampilkan Rp miliar. |
| NCF dan EAF | Isi `25,5` untuk 25,5%. |
| Nilai kosong | Mengikuti aturan model. CAPEX kosong dihitung nol. |
| Angka nol | Menetapkan nilai nol secara eksplisit. |
| Netto dan bruto | Nilai terisi diprioritaskan. Kosongkan keduanya jika produksi harus mengikuti NCF. |

Kedua skenario memakai data operasi yang sama. **Non Reval** memakai penyusutan garis lurus. **Skema 2** menggunakan nilai buku dan depresiasi revaluasi saat tersedia. Perubahan parameter unit memengaruhi seluruh periode kedua skenario.
=======
WLC · Muara Tawar

Whole Life Cost untuk lima unit turbin gas

Bandingkan dampak investasi, biaya operasi, dan revaluasi aset terhadap arus kas dan umur ekonomis pembangkit.






Mulai cepat · Simulasi CAPEX · Kesesuaian SPLN · Google Sheets · Pengembangan

</div>

Apa yang bisa dianalisis?

Model mencakup GT11, GT12, GT13, GT21, dan GT22 dengan investasi awal pada 1996 dan arus kas tahunan selama 1997–2036. Pilih unit dan tahun untuk mengubah input. Aplikasi menghitung ulang hasil sepanjang periode kajian.

Pertanyaan

Menu

Hasil

Unit mana yang memberi nilai ekonomi tertinggi?

Ringkasan

NPV dan IRR proyek serta ekuitas untuk lima GT

Bagaimana pengaruh tambahan investasi pada satu tahun?
>>>>>>> 177fd8d45b52b7772b4849e58522c605488c32f6

Data tahunan · Arus kas

<<<<<<< HEAD
![Tab Kesesuaian SPLN dengan input studi kelayakan dan matriks pemeriksaan menggunakan data simulasi](docs/images/spln.png)

Acuan yang digunakan adalah **SPLN K5.015:2023 — Pedoman Kajian Umur Ekonomis Aset Pembangkit**. Tab ini memeriksa butir terpilih pada level pembangkit. Pastikan cakupan aset pada studi kelayakan (*feasibility study*, FS) sama dengan GT yang dianalisis, terutama jika FS dibuat untuk satu blok.

| Acuan | Pemeriksaan |
| --- | --- |
| §5.3 | Laba tahunan ekuivalen, yaitu pendapatan tahunan ekuivalen dikurangi biaya tahunan ekuivalen (EAC), serta tahun dengan laba maksimum |
| §5.3.1–5.3.2 | Kelengkapan realisasi dan proyeksi teknis, komponen biaya dan pendapatan |
| §6.2 | Posisi umur ekonomis dan perbandingan NPV serta IRR dengan FS |
| §7 | Sumber data, kompetensi tim dan perangkat analisis |

### Membaca hasil keputusan

Menu **Kesimpulan & Rekomendasi** memakai kriteria internal NPV positif dan IRR di atas WACC. Untuk **Kesesuaian SPLN**, masukkan NPV FS dalam Rp miliar, IRR FS dalam persen, serta referensi dokumen. Konfirmasikan posisi umur ekonomis untuk tahun yang dipilih.

| Kondisi | Indikasi tindakan |
| --- | --- |
| Umur ekonomis belum tercapai dan kedua indikator minimal sama dengan FS | BaU (*Business as Usual*) |
| Umur ekonomis belum tercapai dan salah satu indikator di bawah FS | Optimasi bahan bakar, operasi atau pemeliharaan |
| Umur ekonomis sudah tercapai | Kaji opsi relokasi atau pelepasan bersama tim teknis |
| Posisi umur belum dikonfirmasi atau pembanding belum cukup | Lengkapi verifikasi sebelum mengambil keputusan |

Acuan FS disimpan di browser per GT. Konfirmasi umur disimpan per GT dan tahun. Keduanya digunakan pada kedua skenario. **Unduh matriks CSV** mengekspor seluruh butir pemeriksaan.

> [!NOTE]
> **Teruji** hanya menunjukkan bahwa pemeriksaan matematis pada baris tersebut berhasil. Status **Belum lengkap** dan **Perlu verifikasi** menunjukkan data atau bukti yang perlu ditinjau. Puncak laba pada 2036 berada di batas simulasi sehingga umur optimal belum dapat dipastikan. Matriks ini tidak mengesahkan kepatuhan penuh terhadap SPLN.

## Google Sheets
=======
CAPEX, EBITDA, pajak, arus kas bebas dan nilai kini kumulatif

Seberapa besar pengaruh revaluasi?

Perbandingan

Nilai buku, selisih NPV dan IRR untuk dua skenario

Asumsi apa yang berlaku selama masa studi?

Parameter

DMN, tarif, pendanaan, pajak, WACC dan eskalasi

Apa yang perlu ditinjau sebelum mengambil keputusan?

Kesimpulan & Rekomendasi

Peringkat, margin IRR terhadap WACC, puncak laba dan tiga CAPEX terbesar

Bukti apa yang masih perlu dilengkapi?

Kesesuaian SPLN

Matriks 13 butir, pembanding studi kelayakan dan ekspor CSV

Mulai cepat

Gunakan Node.js 22.12 atau lebih baru dan npm. Buka terminal di folder yang berisi package.json.

npm ci
npm run dev

Buka http://127.0.0.1:5173. Biarkan terminal terbuka selama bekerja. Tekan Ctrl+C untuk berhenti.

Jika menggunakan paket rilis v1.3 yang sudah berisi ui/bundle.js, cukup jalankan npm run dev untuk mencoba aplikasi. Tanpa konfigurasi Google Sheets, aplikasi memakai Mode lokal.

[!IMPORTANT]
Data lokal tersimpan di profil browser pada alamat dan port yang digunakan. Perubahan lokal tidak otomatis pindah ke Google Sheets. Periksa indikator penyimpanan di bilah samping sebelum mengedit.

Simulasi CAPEX

Misalnya, tim ingin menilai dampak overhaul senilai Rp50 miliar pada GT21 tahun 2027.

Gunakan mode lokal dengan data uji. Pilih GT21 → 2027 → Non Reval.

Catat NPV dan IRR awal di Ringkasan.

Klik Edit 2027, isi CAPEX dengan 50000, lalu klik Simpan. Nilai ini menggantikan total CAPEX tahun tersebut.

Tinjau perubahan arus kas dan puncak laba tahunan ekuivalen. Buka Perbandingan untuk melihat pengaruh revaluasi.

Pilih Ekspor CSV untuk menyimpan hasil 40 tahun bagi unit dan skenario aktif. Kembalikan input awal setelah simulasi.

Input

Cara mengisi

Biaya, investasi dan pendapatan tahunan

Rp juta tanpa pemisah ribuan. Ringkasan menampilkan Rp miliar.

NCF dan EAF

Isi 25,5 untuk 25,5%.

Nilai kosong

Mengikuti aturan model. CAPEX kosong dihitung nol.

Angka nol

Menetapkan nilai nol secara eksplisit.

Netto dan bruto

Nilai terisi diprioritaskan. Kosongkan keduanya jika produksi harus mengikuti NCF.

Kedua skenario memakai data operasi yang sama. Non Reval memakai penyusutan garis lurus. Skema 2 menggunakan nilai buku dan depresiasi revaluasi saat tersedia. Perubahan parameter unit memengaruhi seluruh periode kedua skenario.

Kesesuaian SPLN

Acuan yang digunakan adalah SPLN K5.015:2023 — Pedoman Kajian Umur Ekonomis Aset Pembangkit. Tab ini memeriksa butir terpilih pada level pembangkit. Pastikan cakupan aset pada studi kelayakan (feasibility study, FS) sama dengan GT yang dianalisis, terutama jika FS dibuat untuk satu blok.

Acuan

Pemeriksaan

§5.3

Laba tahunan ekuivalen, yaitu pendapatan tahunan ekuivalen dikurangi biaya tahunan ekuivalen (EAC), serta tahun dengan laba maksimum

§5.3.1–5.3.2

Kelengkapan realisasi dan proyeksi teknis, komponen biaya dan pendapatan

§6.2

Posisi umur ekonomis dan perbandingan NPV serta IRR dengan FS

§7

Sumber data, kompetensi tim dan perangkat analisis

Membaca hasil keputusan

Menu Kesimpulan & Rekomendasi memakai kriteria internal NPV positif dan IRR di atas WACC. Untuk Kesesuaian SPLN, masukkan NPV FS dalam Rp miliar, IRR FS dalam persen, serta referensi dokumen. Konfirmasikan posisi umur ekonomis untuk tahun yang dipilih.

Kondisi

Indikasi tindakan

Umur ekonomis belum tercapai dan kedua indikator minimal sama dengan FS

BaU (Business as Usual)

Umur ekonomis belum tercapai dan salah satu indikator di bawah FS

Optimasi bahan bakar, operasi atau pemeliharaan

Umur ekonomis sudah tercapai

Kaji opsi relokasi atau pelepasan bersama tim teknis

Posisi umur belum dikonfirmasi atau pembanding belum cukup

Lengkapi verifikasi sebelum mengambil keputusan

Acuan FS disimpan di browser per GT. Konfirmasi umur disimpan per GT dan tahun. Keduanya digunakan pada kedua skenario. Unduh matriks CSV mengekspor seluruh butir pemeriksaan.

[!NOTE]
Teruji hanya menunjukkan bahwa pemeriksaan matematis pada baris tersebut berhasil. Status Belum lengkap dan Perlu verifikasi menunjukkan data atau bukti yang perlu ditinjau. Puncak laba pada 2036 berada di batas simulasi sehingga umur optimal belum dapat dipastikan. Matriks ini tidak mengesahkan kepatuhan penuh terhadap SPLN.

Google Sheets
>>>>>>> 177fd8d45b52b7772b4849e58522c605488c32f6

<details>
<summary><strong>Konfigurasi penyimpanan bersama</strong></summary>

<<<<<<< HEAD
1. Aktifkan Google Sheets API pada proyek Google Cloud. Buat service account dan simpan kunci JSON di `credentials/service-account.json`.
2. Impor `data/WLC_Data_5GT.xlsx` ke Google Sheets. Pertahankan nama tab, judul kolom dan urutan kolom.
3. Bagikan spreadsheet kepada alamat `client_email` milik service account dengan akses **Editor**.
4. Buat atau ubah `config.json` di dekat `package.json`. Gunakan ID di antara `/d/` dan `/edit` pada URL spreadsheet.

```json
{
  "spreadsheetId": "GANTI_DENGAN_ID_SPREADSHEET"
}
```

5. Jalankan kembali `npm run dev`. Pastikan indikator menampilkan **Google Sheets**.

| Tab | Struktur |
| --- | --- |
| `Tahunan` | 200 baris data, masing-masing satu kombinasi unit dan tahun |
| `Parameter` | 5 baris data, masing-masing satu unit |

Jika memakai spreadsheet kosong, jalankan `npm run setup` sekali setelah mengatur akses. Lewati perintah ini jika sudah mengimpor Excel.

Gunakan **Muat ulang** setelah perubahan di luar aplikasi. Aplikasi memeriksa kembali baris sebelum menyimpan dan hanya mengirim sel yang berubah. Hindari penyuntingan bersamaan pada baris yang sama.

</details>

## Pengembangan

React JSX dirakit dengan esbuild. Node.js melayani halaman dan menjalankan akses Google Sheets pada komputer lokal. Kunci service account tetap dibaca oleh proses Node.js.

| Perintah | Fungsi |
| --- | --- |
| `npm ci` | Memasang dependensi sesuai lockfile |
| `npm run dev` | Menjalankan aplikasi lokal |
| `npm run build` | Membuat ulang bundle setelah mengubah JSX. Segarkan browser sesudahnya. |
| `npm test` | Menguji perhitungan terhadap acuan Excel, rekomendasi, aturan SPLN, dan simulasi akses Sheets |
| `npm run setup` | Mengisi spreadsheet kosong yang sudah dikonfigurasi |
=======
Aktifkan Google Sheets API pada proyek Google Cloud. Buat service account dan simpan kunci JSON di credentials/service-account.json.

Impor data/WLC_Data_5GT.xlsx ke Google Sheets. Pertahankan nama tab, judul kolom dan urutan kolom.

Bagikan spreadsheet kepada alamat client_email milik service account dengan akses Editor.

Buat atau ubah config.json di dekat package.json. Gunakan ID di antara /d/ dan /edit pada URL spreadsheet.

{
  "spreadsheetId": "GANTI_DENGAN_ID_SPREADSHEET"
}

Jalankan kembali npm run dev. Pastikan indikator menampilkan Google Sheets.

Tab

Struktur

Tahunan

200 baris data, masing-masing satu kombinasi unit dan tahun

Parameter

5 baris data, masing-masing satu unit

Jika memakai spreadsheet kosong, jalankan npm run setup sekali setelah mengatur akses. Lewati perintah ini jika sudah mengimpor Excel.

Gunakan Muat ulang setelah perubahan di luar aplikasi. Aplikasi memeriksa kembali baris sebelum menyimpan dan hanya mengirim sel yang berubah. Hindari penyuntingan bersamaan pada baris yang sama.

</details>

Pengembangan

React JSX dirakit dengan esbuild. Node.js melayani halaman dan menjalankan akses Google Sheets pada komputer lokal. Kunci service account tetap dibaca oleh proses Node.js.

Perintah

Fungsi

npm ci

Memasang dependensi sesuai lockfile

npm run dev

Menjalankan aplikasi lokal

npm run build

Membuat ulang bundle setelah mengubah JSX. Segarkan browser sesudahnya.

npm test

Menguji perhitungan terhadap acuan Excel, rekomendasi, aturan SPLN, dan simulasi akses Sheets

npm run setup

Mengisi spreadsheet kosong yang sudah dikonfigurasi
>>>>>>> 177fd8d45b52b7772b4849e58522c605488c32f6

<details>
<summary><strong>Peta kode sumber</strong></summary>

<<<<<<< HEAD
| Berkas | Tanggung jawab |
| --- | --- |
| `src/App.jsx` | Navigasi, pemilihan unit, skenario dan penyimpanan |
| `src/Pages.jsx` · `src/Shared.jsx` | Halaman analisis, grafik, kartu indikator dan tabel |
| `src/Editor.jsx` | Formulir tahunan dan parameter |
| `src/Spln.jsx` · `src/spln.cjs` | Antarmuka dan aturan pemeriksaan SPLN |
| `ui/model.js` · `ui/review.js` | Perhitungan WLC dan rekomendasi |
| `dev.cjs` · `sheets.cjs` | Server lokal dan integrasi Google Sheets |
| `test/` | Pengujian otomatis |

</details>

## Sebelum publikasi

> [!WARNING]
> Gunakan repositori privat jika proyek masih berisi data internal. Periksa `data/seed.json`, workbook Excel, `test/expected.json` dan `ui/bundle.js`. Build React menyertakan data awal. Jika akan menerbitkan demo publik, gunakan data simulasi yang disetujui, perbarui data uji dan buat ulang bundle.

Jangan unggah `credentials/service-account.json`, `config.json`, atau kunci pribadi. Periksa berkas yang sudah dilacak Git dan riwayat commit sebelum membagikan akses. Jangan sertakan salinan dokumen standar internal tanpa izin distribusi.
=======
Berkas

Tanggung jawab

src/App.jsx

Navigasi, pemilihan unit, skenario dan penyimpanan

src/Pages.jsx · src/Shared.jsx

Halaman analisis, grafik, kartu indikator dan tabel

src/Editor.jsx

Formulir tahunan dan parameter

src/Spln.jsx · src/spln.cjs

Antarmuka dan aturan pemeriksaan SPLN

ui/model.js · ui/review.js

Perhitungan WLC dan rekomendasi

dev.cjs · sheets.cjs

Server lokal dan integrasi Google Sheets

test/

Pengujian otomatis

</details>

Sebelum publikasi

[!WARNING]
Gunakan repositori privat jika proyek masih berisi data internal. Periksa data/seed.json, workbook Excel, test/expected.json dan ui/bundle.js. Build React menyertakan data awal. Jika akan menerbitkan demo publik, gunakan data simulasi yang disetujui, perbarui data uji dan buat ulang bundle.

Jangan unggah credentials/service-account.json, config.json, atau kunci pribadi. Periksa berkas yang sudah dilacak Git dan riwayat commit sebelum membagikan akses. Jangan sertakan salinan dokumen standar internal tanpa izin distribusi.
>>>>>>> 177fd8d45b52b7772b4849e58522c605488c32f6
