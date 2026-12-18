(function () {
  "use strict";
  function assess(s, all) {
    const margin = s.irr == null ? null : s.irr * 100 - s.disc;
    const pass = s.netPV > 0 && margin !== null && margin > 0;
    const npvRank = 1 + all.filter((v) => v.netPV > s.netPV).length;
    const irrRank =
      margin === null
        ? null
        : 1 + all.filter((v) => v.irr != null && v.irr > s.irr).length;
    const status =
      margin === null
        ? "IRR belum tersedia"
        : pass
          ? "Layak"
          : "Perlu evaluasi";
    const last = s.rows.at(-1),
      peak = s.peak;
    const biggest = s.rows
      .filter((x) => x.capex > 0)
      .sort((a, b) => b.capex - a.capex)
      .slice(0, 3);
    const actions = [];
    if (margin === null)
      actions.push(
        "Periksa perubahan tanda arus kas dan hitung ulang IRR. Gunakan NPV sebagai acuan sementara.",
      );
    if (!pass) {
      actions.push(
        "Bandingkan arus kas masa depan untuk operasi lanjutan, rehabilitasi, repowering dan penghentian. Kaji sisa umur teknis sebelum mengambil keputusan.",
      );
      if (biggest.length)
        actions.push(
          "Cek manfaat dan kemungkinan biaya ganda pada CAPEX " +
            biggest.map((v) => v.y).join(", ") +
            ". Cocokkan dengan catatan pekerjaan dan biaya pemeliharaan.",
        );
    } else {
      if (npvRank === 1)
        actions.push(
          "Pertahankan keandalan dan ketersediaan unit. Uji kelayakan perpanjangan umur dengan memasukkan biaya overhaul dan waktu henti.",
        );
      if (irrRank === 1)
        actions.push(
          "Jaga tingkat pengembalian dengan menguji tambahan produksi dan penghematan biaya dari setiap investasi baru.",
        );
      if (npvRank > 1 && irrRank !== 1) {
        const weakest = all.every(
          (v) =>
            v.netPV <= 0 ||
            v.irr == null ||
            v.irr * 100 <= v.disc ||
            v.irr * 100 - v.disc >= margin,
        );
        actions.push(
          weakest
            ? "Selisih IRR terhadap WACC paling kecil di antara unit yang layak. Uji kenaikan CAPEX dan penurunan EAF sebelum menyetujui investasi besar."
            : "Bandingkan produksi netto, EAF dan biaya pemeliharaan dengan " +
                all.find(
                  (v) => v.netPV === Math.max(...all.map((x) => x.netPV)),
                ).unit +
                ". Prioritaskan perbaikan yang mengurangi gangguan dan kehilangan produksi.",
        );
      }
    }
    if (peak.y < last.y && peak.profit > last.profit)
      actions.push(
        "Telusuri perubahan biaya pemeliharaan, produksi dan pendapatan setelah " +
          peak.y +
          " sebelum menentukan waktu overhaul berikutnya.",
      );
    else if (peak.y === last.y)
      actions.push(
        "Perpanjang simulasi melewati " +
          last.y +
          " untuk menguji kapan keuntungan tahunan mulai turun.",
      );
    return { pass, status, margin, npvRank, irrRank, biggest, actions };
  }
  if (typeof module !== "undefined") module.exports = assess;
  else window.assess = assess;
})();
