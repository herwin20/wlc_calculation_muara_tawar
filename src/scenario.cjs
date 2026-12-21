const { run, members } = require("../ui/model");
const inspect = require("./spln.cjs");
const value = (x) =>
  x == null || String(x).trim() === ""
    ? NaN
    : Number(String(x).replace(",", "."));
function forward(s, year) {
  return (
    s.rows
      .filter((r) => r.y > year)
      .reduce((a, r) => a + r.fcf / (1 + s.disc / 100) ** (r.y - year), 0) /
    1000
  );
}
// Constant EAF and net CF. Replace the RJPU energy and related billing for projections only.
function scenario(d, u, e, h, reval, start = 2027, fast = false, factors = {}) {
  const {
    forcedOutageRate = 0,
    capexScale = 1,
    capexAddedBillion = 0,
    maintenanceScale = 1,
    gasSfcScale = 1,
    oilSfcScale = 1,
    gasPriceScale = 1,
    oilPriceScale = 1,
    operatingCostScale = 1,
    investmentScale = 1,
    tariffAScale = 1,
    tariffBScale = 1,
    tariffDScale = 1,
    taxRate,
    discountScale = 1,
    interestScale = 1,
    growthDelta = 0,
    eacScale = 1,
    loanPercent,
    tenor,
    selfUsePercent,
    maintenanceReduction,
  } = factors;
  const effectiveEaf = e * (1 - forcedOutageRate / 100);
  if (
    ![
      e,
      h,
      forcedOutageRate,
      capexScale,
      capexAddedBillion,
      maintenanceScale,
      gasSfcScale,
      oilSfcScale,
      gasPriceScale,
      oilPriceScale,
      operatingCostScale,
      investmentScale,
      tariffAScale,
      tariffBScale,
      tariffDScale,
      discountScale,
      interestScale,
      growthDelta,
      eacScale,
    ].every(Number.isFinite) ||
    [taxRate, loanPercent, tenor, selfUsePercent, maintenanceReduction].some(
      (x) => x !== undefined && !Number.isFinite(x),
    ) ||
    h < 0 ||
    e > 100 ||
    forcedOutageRate < 0 ||
    forcedOutageRate > 100 ||
    capexScale < 0 ||
    capexAddedBillion < 0 ||
    maintenanceScale < 0 ||
    gasSfcScale < 0 ||
    oilSfcScale < 0 ||
    gasPriceScale < 0 ||
    oilPriceScale < 0 ||
    operatingCostScale < 0 ||
    investmentScale < 0 ||
    tariffAScale < 0 ||
    tariffBScale < 0 ||
    tariffDScale < 0 ||
    discountScale < 0 ||
    interestScale < 0 ||
    (taxRate !== undefined && (taxRate < 0 || taxRate > 100)) ||
    (loanPercent !== undefined && (loanPercent < 0 || loanPercent > 100)) ||
    (tenor !== undefined && (!Number.isInteger(tenor) || tenor < 1 || tenor > 40)) ||
    (selfUsePercent !== undefined &&
      (selfUsePercent < 0 || selfUsePercent >= 100)) ||
    (maintenanceReduction !== undefined &&
      (maintenanceReduction < 0 || maintenanceReduction > 100)) ||
    h > effectiveEaf
  )
    throw Error("Periksa EAF, CF, failure rate dan faktor biaya simulasi.");
  const selected = members[u] || [u];
  const baselineCosts =
    maintenanceScale === 1 && operatingCostScale === 1
      ? null
      : new Map(
          selected.map((unit) => [
            unit,
            new Map(
              run(d, unit, reval, true).rows.map((r) => [
                r.y,
                {
                  staff: r.staff,
                  maint: r.maint,
                  admin: r.admin,
                  buy: r.buy,
                  other: r.other,
                  lube: r.lube,
                  chem: r.chem,
                },
              ]),
            ),
          ]),
        );
  const parameters = d.Parameter.map((r) => {
    if (!selected.includes(r[0])) return r;
    const a = r.slice();
    a[1] *= investmentScale;
    a[3] = selfUsePercent === undefined ? a[3] : selfUsePercent;
    a[8] *= tariffAScale;
    a[9] *= tariffBScale;
    a[10] *= tariffDScale;
    a[11] = loanPercent === undefined ? a[11] : loanPercent;
    a[12] *= interestScale;
    a[13] = tenor === undefined ? a[13] : tenor;
    a[14] = taxRate === undefined ? a[14] : taxRate;
    a[15] *= discountScale;
    a[17] *= eacScale;
    a[18] += growthDelta;
    a[19] =
      maintenanceReduction === undefined
        ? a[19]
        : maintenanceReduction;
    a[4] *= gasSfcScale;
    a[5] *= oilSfcScale;
    a[6] *= gasPriceScale;
    a[7] *= oilPriceScale;
    return a;
  });
  const data = {
    Parameter: parameters,
    Tahunan: d.Tahunan.filter((r) => selected.includes(r[0])).map((r) => {
      if (r[1] < start) return r;
      const p = parameters.find((x) => x[0] === r[0]),
        a = r.slice();
      a[3] = h;
      a[4] = effectiveEaf;
      a[6] = (h / 100) * p[2] * (r[1] % 4 ? 8760 : 8784);
      a[5] = a[6] / (1 - p[3] / 100);
      const ratio = r[5] > 0 ? a[5] / r[5] : 0;
      a[7] =
        r[5] > 0 && typeof r[7] === "number"
          ? r[7] * ratio * gasSfcScale
          : a[5] * 1000 * p[4];
      a[8] = (r[8] || 0) * ratio * oilSfcScale;
      if (capexScale !== 1 || capexAddedBillion !== 0) {
        const capex = r[9] === "" ? 0 : r[9];
        a[9] = Math.max(0, capex * capexScale + capexAddedBillion * 1000);
      }
      if (maintenanceScale !== 1)
        a[13] =
          (typeof r[13] === "number"
            ? r[13]
            : baselineCosts.get(r[0]).get(r[1]).maint) * maintenanceScale;
      if (operatingCostScale !== 1) {
        const base = baselineCosts.get(r[0]).get(r[1]);
        for (const [k, key] of [
          [12, "staff"],
          [14, "admin"],
          [15, "buy"],
          [16, "other"],
          [19, "lube"],
          [20, "chem"],
        ])
          a[k] = base[key] * operatingCostScale;
      }
      for (const k of [17, 18, 21, 22, 23, 24]) a[k] = "";
      return a;
    }),
  };
  return run(data, u, reval, fast);
}
function thresholds(d, u, reval, e, h, start = 2027) {
  const ref = scenario(d, u, 100, 100, reval, start, true);
  const tax =
    d.Parameter.find((r) => r[0] === (members[u]?.[0] || u))[14] / 100;
  const years = ref.rows.filter((r) => r.y >= start);
  const pv = (ea, cf) =>
    years.reduce((sum, r) => {
      const diff = (ea / 100 - 1) * (r.a + r.b) + (cf / 100 - 1) * r.dd;
      return (
        sum +
        (r.fcf + diff + r.taxes - tax * Math.max(0, r.ebt + diff)) /
          (1 + ref.disc / 100) ** (r.y - start + 1)
      );
    }, 0);
  function min(lo, hi, fn) {
    if (fn(lo) >= -1e-6) return lo;
    if (fn(hi) < -1e-6) return null;
    for (let i = 0; i < 42; i++) {
      const mid = (lo + hi) / 2;
      if (fn(mid) < 0) lo = mid;
      else hi = mid;
    }
    return Math.ceil(hi * 100 - 1e-8) / 100;
  }
  return {
    eaf: min(h, 100, (x) => pv(x, h)),
    cf: min(0, e, (x) => pv(e, x)),
    standby: min(0, 100, (x) => pv(x, 0)),
    pv: (a, b) => pv(a, b) / 1000,
  };
}
function decision(s, year, fs = {}, move = {}) {
  const peak = s.peak,
    last = s.rows.at(-1).y;
  const clear =
    peak.y < last &&
    peak.profit > 0 &&
    s.rows.filter((x) => Math.abs(x.profit - peak.profit) < 1e-6).length === 1;
  const confirmedAge = fs["age" + year];
  const age =
    confirmedAge ||
    (confirmedAge === "unvalidated"
      ? "unvalidated"
      : clear
        ? (year >= peak.y ? "after" : "before")
        : "unvalidated");
  const basis =
    confirmedAge === "before" || confirmedAge === "after"
      ? "Konfirmasi pengguna"
      : confirmedAge === "unvalidated"
        ? "Belum tervalidasi"
        : clear
          ? "Indikasi model"
          : peak.profit <= 0
            ? "EAP belum positif"
            : "Puncak belum pasti";
  const n = value(fs.npv),
    i = value(fs.irr),
    fsReady = Number.isFinite(n) && Number.isFinite(i) && s.irr != null,
    npvPass = fsReady && s.netPV / 1000 >= n,
    irrPass = fsReady && s.irr * 100 >= i,
    economicallyReady = npvPass && irrPass;
  const keep = year < last ? forward(s, year) : null;
  const destination = value(move.destination),
    cost = value(move.cost);
  const delta =
    keep !== null &&
    Number.isFinite(destination) &&
    Number.isFinite(cost) &&
    cost >= 0
      ? destination - cost - keep
      : null;
  let ageStatus;
  if (age === "before") ageStatus = "Belum tercapai";
  else if (age === "after") ageStatus = "Sudah tercapai";
  else ageStatus = "Belum tervalidasi";

  let stage, advice;
  if (!fsReady) {
    stage = "Menunggu FS / IRR";
    advice = "Lengkapi NPV dan IRR acuan dari dokumen FS.";
  } else if (age === "unvalidated") {
    stage = "Validasi Umur Ekonomis";
    advice =
      "Validasi hasil kalkulasi EAP, batas umur teknis dan kajian aset sebelum menetapkan status.";
  } else if (age === "before") {
    if (economicallyReady) {
      stage = "Business as Usual (BaU)";
      advice =
        "Pertahankan operasi normal; lanjutkan pemantauan EAF, CF, biaya pemeliharaan dan hasil EAP.";
    } else {
      stage = "Optimasi";
      advice =
        "Optimalkan bahan bakar, EAF, CF dan biaya pemeliharaan agar NPV dan IRR kembali memenuhi acuan FS.";
    }
  } else if (
    delta !== null &&
    delta > 0 &&
    move.tech === "yes"
  ) {
    stage = "Kajian Relokasi";
    advice =
      "Bandingkan manfaat lokasi baru dengan seluruh biaya relokasi dan interkoneksi sebelum mengambil keputusan.";
  } else if (economicallyReady || keep !== null && keep > 0) {
    stage = "Kajian Perpanjangan Umur";
    advice =
      "Kaji life extension, overhaul terarah dan penambahan kontrol operasi agar nilai ekonomis tetap dapat dipertahankan.";
  } else {
    stage = "Kajian Penghentian Operasi";
    advice =
      "Nilai unit tidak ekonomis; kaji retirement setelah opsi optimasi, life extension dan relokasi dinyatakan tidak layak.";
  }
  return { stage, ageStatus, basis, advice, delta, keep, economicallyReady, npvPass, irrPass };
}
module.exports = { forward, decision, scenario, thresholds, value };
