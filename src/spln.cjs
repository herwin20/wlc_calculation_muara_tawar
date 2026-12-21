const num = (x) =>
  x == null || String(x).trim() === ""
    ? NaN
    : Number(String(x).replace(",", "."));
function inspect(s, data, fs, year) {
  const raw = data.Tahunan.filter((r) => r[0] === s.unit),
    hist = raw.filter((r) => r[1] <= 2026),
    future = raw.filter((r) => r[1] > 2026);
  const count = (rows, k) => rows.filter((r) => Number.isFinite(r[k])).length;
  const n = num(fs.npv),
    i = num(fs.irr),
    ready = Number.isFinite(n) && Number.isFinite(i) && s.irr != null;
  const result = ready
    ? s.netPV / 1000 >= n && s.irr * 100 >= i
      ? "BaU"
      : "Optimasi"
    : "Menunggu FS / IRR";
  const predicted =
    s.peak.y === s.rows.at(-1).y
      ? "Batas studi"
      : year >= s.peak.y
        ? "Puncak tercapai"
        : "Sebelum puncak";
  const decision =
    !ready
      ? "Menunggu FS / IRR"
      : fs.age === "unvalidated"
        ? "Validasi Umur Ekonomis"
        : fs.age === "after"
          ? s.netPV / 1000 >= n && s.irr * 100 >= i
            ? "Kajian Perpanjangan Umur"
            : "Kajian Penghentian Operasi"
          : fs.age === "before"
            ? result
            : "Validasi Umur Ekonomis";
  const ok = "Teruji",
    gap = "Belum lengkap",
    check = "Perlu verifikasi";
  const rows = [];
  const add = (ref, title, status, detail) =>
    rows.push({ ref, title, status, detail });
  const profits = s.rows.map((r) => r.revEAC - r.costEAC);
  const valid = s.rows.every(
    (r, j) =>
      Number.isFinite(r.profit) && Math.abs(profits[j] - r.profit) < 1e-5,
  );
  add(
    "5.3 · 1–3",
    "Laba ekuivalen",
    valid ? ok : gap,
    "Pendapatan tahunan ekuivalen dikurangi EAC untuk seluruh " +
      s.rows.length +
      " tahun. Uji ini hanya memeriksa identitas rumus.",
  );
  add(
    "5.3 · 2",
    "Puncak laba",
    valid &&
      s.peak.profit === Math.max(...profits) &&
      s.peak.y !== s.rows.at(-1).y &&
      s.peak.profit > 0
      ? ok
      : check,
    "Maksimum model pada " +
      s.peak.y +
      ". " +
      (s.peak.y === s.rows.at(-1).y
        ? "Perpanjang horizon untuk menemukan titik balik. "
        : "Validasi proyeksi dan batas umur teknis. ") +
      (s.peak.profit <= 0 ? "Belum ada laba ekuivalen positif." : ""),
  );
  add(
    "5.3.1 · 1–5",
    "Realisasi teknis",
    gap,
    "Belum ada kolom terpisah untuk NPHR dan distribusinya, laju kegagalan, EFDH serta FOH. Lampirkan laporan sejak COD.",
  );
  add(
    "5.3.1 · 6–7",
    "EAF dan CF aktual",
    count(hist, 4) === hist.length && count(hist, 3) === hist.length
      ? check
      : gap,
    s.rows[0].y +
      "–2026 mencakup " +
      count(hist, 4) +
      " nilai EAF dan " +
      count(hist, 3) +
      " nilai NCF. Cocokkan dengan laporan kinerja dan pastikan cakupan 2026.",
  );
  add(
    "5.3.2.1 · 1–4",
    "Prediksi teknis",
    gap,
    "Belum tersedia proyeksi NPHR, distribusi, laju kegagalan serta EFDH + FOH. Lengkapi analisis keandalan.",
  );
  for (const [k, ref, title, note] of [
    [
      4,
      5,
      "EAF proyeksi",
      "Periksa keluaran analisis keandalan seperti RBD atau FTA.",
    ],
    [3, 6, "NCF proyeksi", "Cocokkan dengan proyeksi pengelola sistem PLN."],
  ]) {
    const c = count(future, k);
    add(
      "5.3.2.1 · " + ref,
      title,
      c === future.length ? check : gap,
      c +
        " dari " +
        future.length +
        " tahun diisi langsung. " +
        (future.length - c) +
        " memakai estimasi model. " +
        note,
    );
  }
  const c = count(future, 9);
  add(
    "5.3.2.2 · 1",
    "Investasi",
    c === future.length ? check : gap,
    c +
      " dari " +
      future.length +
      " tahun CAPEX proyeksi diisi. Kolom kosong dihitung nol. Validasi rencana investasi dan biaya tahunan ekuivalen.",
  );
  add(
    "5.3.2.2 · 2, 3, 5",
    "Operasi, pemeliharaan dan BB",
    check,
    "Model menggabungkan biaya sebelum disetarakan per tahun. Rekonsiliasi biaya operator, pemeliharaan dan konsumsi bahan bakar dengan persamaan 14–18 dan 2.",
  );
  add(
    "5.3.2.2 · 4, 6",
    "Kerusakan dan pelepasan",
    gap,
    "Belum ada rincian khusus dampak kerusakan dan biaya pelepasan. Rekonsiliasi dengan biaya lain dan nilai sisa agar tidak dihitung ganda.",
  );
  add(
    "5.3.2.2 · 7",
    "Pendapatan",
    check,
    "Periksa pemetaan komponen A, B, C, D dan F ke tarif transfer dan produksi netto pada persamaan 19–20.",
  );
  add(
    "6.2.1–6.2.2",
    "Keputusan intervensi",
    !fs.age || (fs.age === "before" && !ready) ? gap : check,
    decision +
      ". Validasi umur, basis nilai uang, periode dan FS yang disahkan sebelum keputusan.",
  );
  add(
    "7.1–7.3",
    "Bukti pendukung",
    check,
    "Dokumentasikan kompetensi tim, sumber data realisasi dan perangkat analisis yang digunakan.",
  );
  return { rows, decision, predicted, result, ready, n, i };
}
module.exports = inspect;
