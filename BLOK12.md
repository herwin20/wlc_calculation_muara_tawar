# WLC Muara Tawar 1.6

Patch lanjutan v1.5. Pilih ST14, ST20, Blok 1 atau Blok 2. Data gabungan dihitung ulang dari masing-masing mesin. Jangan menambahkan baris tersendiri untuk blok ke Google Sheets.

## Urutan pembaruan

1. Terapkan patch pada versi 1.5, kemudian jalankan `npm ci`, `npm test`, dan `npm run build`.
2. Push ke branch produksi Vercel dan tunggu deployment sukses sebelum menambah baris. Versi 1.5 hanya menerima struktur lama. Di versi baru, unit yang belum dimigrasi muncul sebagai data bawaan hanya baca.
3. Cadangkan Sheets, hentikan edit bersamaan dan cek GOOGLE_SPREADSHEET_ID lokal serta Production. Jalankan `npm run upgrade:blok12` sekali dari komputer yang tersambung sebagai editor. Dari tujuh unit, perintah menambah ST14 dan ST20. Dari lima unit, empat unit ditambahkan sekaligus. Struktur parsial ditolak. Perintah lama `npm run upgrade:blok5` tetap khusus Blok 5.
4. Muat ulang dan cek indikator Google Sheets. Target 360 baris Tahunan dan 9 baris Parameter, di luar header. Data lokal browser tidak ikut tersinkronisasi. Gunakan `npm run setup` hanya untuk spreadsheet kosong. Jangan memasukkan .env atau credentials ke Git.

## Dasar data dan keterbatasan

- ST14 1997–2036, DMN 204 MW. Investasi dari Project Cost B12 F11, CAPEX per mesin MT14, nilai buku 2014–2026 dari Data Revaluasi baris 11 berlabel GT 14. Konfirmasi label tersebut.
- ST20 2022–2061, DMN 144 MW. Investasi menggunakan Investment Cost Y18 (MT20) sebagai biaya pada awal 2022. Angka total add-on tidak ditambahkan lagi. Dalam gabungan, pengeluaran masuk tahun 2022. EAF sumber 2022 nol walau tercatat produksi. Verifikasi COD. Nilai buku revaluasi tersedia 2025–2026. Horizon mandiri setelah 2036 mengasumsikan pasokan uap berlanjut.
- Sampai 2022, pendapatan dan biaya ST menggunakan bagian produksi netto dalam blok selain BB dan komponen C yang dialokasikan ke GT. Rekonsiliasi khusus periode 1997–2005 terhadap alokasi lama GT sebelum memakai NPV untuk keputusan. Data unit 2023–2025 memakai kolom F dan I. Koreksi negatif gas dipertahankan. Tahun 2026 parsial dan alokasi UP berdasar produksi bruto. Setelah RJPU 2032 gunakan rata-rata bergerak untuk NCF dan EAF. CAPEX kosong dianggap nol.
- Blok 1 terdiri dari GT11, GT12, GT13, ST14. Blok 2 terdiri dari GT21, GT22 dan ST20 mulai 2022. Kedua kajian gabungan mengikuti GT sampai 2036, tanpa nilai jual di akhir. Utang, bunga, penyusutan dan NBV mengikuti unit. Tarif pajak dan diskonto mengikuti GT pertama. EAF dan NCF berbobot DMN aktif. Pendapatan A/B ST memakai DMN dan EAF. Perhitungan lima GT lama tetap mengikuti acuan v1.5. Konfirmasi kontrak dan faktor kapasitas sebelum keputusan.
- NPV unit berbeda tahun dasar tidak dapat langsung dijumlahkan. Simulasi CF dan EAF gabungan memakai persentase yang sama untuk semua mesin. Uji ketersediaan uap dan kelayakan teknis tetap diperlukan.
