<div align="center">
 
# WLC · Muara Tawar
 
**Whole Life Cost untuk enam turbin gas, ST58 dan gabungan Blok 5**
 
Bandingkan dampak investasi, biaya operasi, dan revaluasi aset terhadap arus kas dan umur ekonomis pembangkit.
 
![Versi](https://img.shields.io/badge/versi-1.5.0-007B72?style=flat-square)
![React](https://img.shields.io/badge/React-19-102D3A?style=flat-square&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-356D36?style=flat-square&logo=nodedotjs&logoColor=white)
![Google Sheets](https://img.shields.io/badge/Google_Sheets-opsional-176B49?style=flat-square&logo=googlesheets&logoColor=white)
 
[Mulai cepat](#mulai-cepat) · [Simulasi CAPEX](#simulasi-capex) · [Kesesuaian SPLN](#kesesuaian-spln) · [Google Sheets](#google-sheets) · [Pengembangan](#pengembangan)
 
</div>
 
![Ringkasan WLC dengan grafik tahunan dan perbandingan lima GT menggunakan data simulasi](docs/images/ringkasan.png)
 
*Seluruh angka pada tangkapan layar adalah data simulasi.*
 
## Blok 5 dan kajian relokasi

**Pembaruan dari lima GT.** Ekstrak ke folder baru agar konfigurasi lama tetap aman. Pakai Node.js 22.12+ dan jalankan `npm ci` lalu `npm run dev`. Mode lokal dapat berjalan tanpa kredensial. Untuk koneksi lama, salin .env dari perangkat sendiri atau gunakan config.json dan credentials/service-account.json. Jangan unggah kunci ke GitHub. Di Vercel pertahankan variabel lingkungan dan pengamanan edit lama.

Untuk Google Sheets yang sudah memuat lima GT, cadangkan data dan hentikan edit bersamaan. Jalankan **`npm run upgrade:blok5` satu kali** dari terminal lokal dengan akses editor. Perintah memvalidasi struktur sebelum menambahkan 80 baris Tahunan dan dua baris Parameter dalam satu batch. Data lama dipertahankan. Data parsial ditolak. Sebelum migrasi, GT51 dan ST58 memakai data bawaan dalam mode baca. Tanpa koneksi, data lama di browser digabung otomatis saat dimuat. Jangan jalankan setup untuk lembar yang sudah ada.

- **GT51 dan ST58** memakai DMN 143 dan 71 MW. Investasi awal dan nilai revaluasi blok 2023–2026 dibagi dengan rasio DMN. Alokasi historis 2012–2022 membebankan gas ke GT51 dan komponen C menurut produksi. ST58 memakai sisa data blok, lalu angka per unit tahun 2023–2025. Tahun 2026 parsial, biaya tertentu diprorata menurut produksi. Pemeliharaan 2022 kosong dihitung nol. Konfirmasi dasar biaya dan NBV sebelum keputusan.
- **Blok 5** menggabungkan komponen biaya dan pendapatan, memakai bobot DMN untuk EAF dan NCF, serta menghitung ulang pajak pada tingkat blok. Pendanaan, WACC, tarif pajak dan tingkat EAC gabungan mengacu GT51. Edit unit penyusun. Hindari menghitung blok dan kedua mesin dua kali. Gunakan tahun dasar sama untuk perbandingan. Tarif A/B Blok 5 memakai DMN × EAF/100. Lima unit awal mempertahankan rumus rev2.6 agar hasil tetap cocok dengan acuan pengguna.
- **Simulasi EAF & CF** mengganti EAF, CF netto, produksi dan pendapatan A–D mulai 2027 untuk semua tahun proyeksi. Campuran bahan bakar mengikuti rasio terhadap produksi bruto atau SFC gas jika riwayat tidak ada. C diasumsikan menutup bahan bakar. Biaya B dan D, pendapatan F dan CAPEX mengikuti data dasar. Ambang dicari dari NPV proyek lanjutan per akhir 2026 dengan CF ≤ EAF. Angka simulasi hanya untuk pengujian asumsi. Periksa pembayaran standby PJBTL, kebutuhan overhaul dan biaya yang belum masuk.
- **Kajian Relokasi** memakai tahun evaluasi pilihan. Pilih data dasar atau simulasi unit. Indikasi SPLN K5.015:2023 §4.29 dan §6.2.2 memakai puncak EAP positif tunggal sebelum akhir horizon. Jika tidak pasti, konfirmasi umur di tab SPLN berdasarkan bukti. Sebelum puncak bandingkan NPV dan IRR dengan FS. Setelah umur tercapai, kaji pelepasan. Selisih NPV merupakan analisis tambahan. Nilai tujuan sebelum biaya pindah dikurangi seluruh biaya pindah dan NPV operasi saat ini, dengan ketiganya dalam Rp miliar pada akhir tahun evaluasi. Gunakan horizon dan WACC yang sama. Rekomendasi relokasi untuk studi lanjut memerlukan konfirmasi umur, selisih positif dan verifikasi teknis serta sistem. Tidak ada persetujuan otomatis.
- **Penyimpanan**. Asumsi simulasi, FS dan kajian tujuan disimpan di browser. Input unit mengikuti mode lokal atau Sheets. CSV data dasar tidak memuat perubahan simulasi.

## Apa yang bisa dianalisis?
 
Blok 5 mencakup GT51 dan ST58 (2012–2051). Model awal mencakup **GT11, GT12, GT13, GT21, dan GT22** dengan investasi awal pada 1996 dan arus kas tahunan selama 1997–2036. Pilih unit dan tahun untuk mengubah input. Aplikasi menghitung ulang hasil sepanjang periode kajian.
 
| Pertanyaan | Menu | Hasil |
| --- | --- | --- |
| Unit mana yang memberi nilai ekonomi tertinggi? | Ringkasan | NPV dan IRR proyek serta ekuitas untuk setiap unit |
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
 
Jika menggunakan paket rilis v1.5 yang sudah berisi `ui/bundle.js`, cukup jalankan `npm run dev` untuk mencoba aplikasi. Tanpa konfigurasi Google Sheets, aplikasi memakai **Mode lokal**.
 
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
 
## Kesesuaian SPLN
 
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
> **Teruji** hanya menunjukkan bahwa pemeriksaan matematis pada baris tersebut berhasil. Status **Belum lengkap** dan **Perlu verifikasi** menunjukkan data atau bukti yang perlu ditinjau. Puncak laba pada 2036 atau 2051 berada di batas simulasi sehingga umur optimal belum dapat dipastikan. Matriks ini tidak mengesahkan kepatuhan penuh terhadap SPLN.
 
## Google Sheets
 
<details>
<summary><strong>Konfigurasi penyimpanan bersama</strong></summary>
 
1. Aktifkan Google Sheets API pada proyek Google Cloud. Buat service account dan simpan kunci JSON di `credentials/service-account.json`.
2. Impor `data/WLC_Data_7Unit.xlsx` ke Google Sheets. Pertahankan nama tab, judul kolom dan urutan kolom.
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
| `Tahunan` | 280 baris data, masing-masing satu kombinasi unit dan tahun |
| `Parameter` | 7 baris data, masing-masing satu unit |
 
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
 
<details>
<summary><strong>Peta kode sumber</strong></summary>
 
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
