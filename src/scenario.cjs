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
function scenario(d, u, e, h, reval, start = 2027, fast = false) {
  if (![e, h].every(Number.isFinite) || h < 0 || e > 100 || h > e)
    throw Error("Gunakan 0 ≤ CF ≤ EAF ≤ 100%.");
  const selected = members[u] || [u];
  const data = {
    Parameter: d.Parameter,
    Tahunan: d.Tahunan.filter((r) => selected.includes(r[0])).map((r) => {
      if (r[1] < start) return r;
      const p = d.Parameter.find((x) => x[0] === r[0]),
        a = r.slice();
      a[3] = h;
      a[4] = e;
      a[6] = (h / 100) * p[2] * (r[1] % 4 ? 8760 : 8784);
      a[5] = a[6] / (1 - p[3] / 100);
      const ratio = r[5] > 0 ? a[5] / r[5] : 0;
      a[7] =
        r[5] > 0 && typeof r[7] === "number"
          ? r[7] * ratio
          : a[5] * 1000 * p[4];
      a[8] = (r[8] || 0) * ratio;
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
  const age =
    fs["age" + year] || (clear ? (year >= peak.y ? "after" : "before") : "");
  const basis = fs["age" + year]
    ? "Konfirmasi pengguna"
    : clear
      ? "Indikasi model"
      : peak.profit <= 0
        ? "EAP belum positif"
        : "Puncak belum pasti";
  const { decision: stage } = inspect(s, { Tahunan: [] }, { ...fs, age }, year);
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
  let advice =
    stage === "BaU"
      ? "Lanjutkan operasi rutin"
      : stage === "Optimasi"
        ? "Optimalkan operasi, BB dan pemeliharaan"
        : stage === "Verifikasi umur"
          ? "Validasi umur ekonomis"
          : "Lengkapi FS dan IRR";
  if (age === "after") {
    advice =
      keep === null
        ? "Perpanjang horizon kajian"
        : delta === null
          ? "Lengkapi nilai relokasi"
          : delta <= 0
            ? "Relokasi tidak lebih unggul"
            : move.tech === "no"
              ? "Relokasi tidak layak teknis"
              : move.tech !== "yes"
                ? "Verifikasi teknis dan sistem"
                : !fs["age" + year]
                  ? "Kandidat relokasi • konfirmasi umur"
                  : "Rekomendasi relokasi untuk studi lanjut";
  }
  return { stage, basis, advice, delta, keep };
}
module.exports = { forward, decision, scenario, thresholds, value };
