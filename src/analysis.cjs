const { run } = require("../ui/model");
function events(rows, key = "profit") {
  const peak = rows.reduce((p, r) => (r[key] > p[key] ? r : p));
  const cuts = [];
  let prev;
  for (let j = 0; j < rows.length; j++) {
    const v = rows[j][key];
    if (v === 0) continue;
    if (prev && Math.sign(prev.v) !== Math.sign(v)) {
      const i = prev.j;
      const weight = j === i + 1 ? -prev.v / (v - prev.v) : 1;
      cuts.push({
        up: v > 0,
        from: rows[i].y,
        to: rows[j].y,
        at: rows[i].y + weight,
        year: rows[i + 1].y,
        level: rows[i].revEAC + (rows[i + 1].revEAC - rows[i].revEAC) * weight,
      });
    }
    prev = { j, v };
  }
  // Record exact zeros even if the series touches zero at an endpoint.
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j];
    if (
      r[key] !== 0 ||
      rows[j - 1]?.[key] === 0 ||
      cuts.some((c) => c.at === r.y)
    )
      continue;
    const right = rows.slice(j + 1).find((x) => x[key] !== 0);
    const left = rows[j - 1];
    const up = left ? left[key] < 0 : right?.[key] > 0;
    cuts.push({
      at: r.y,
      year: r.y,
      from: r.y,
      to: r.y,
      level: r.revEAC,
      up,
      touch:
        !!(left && right && left[key] * right[key] > 0) || (!left && !right),
    });
  }
  cuts.sort((a, b) => a.at - b.at);
  const first = cuts.find((c) => c.up && !c.touch);
  const second = cuts.find((c) => !c.up && !c.touch && c.at > peak.y);
  return { first, second, peak, cuts };
}
function simulate(data, s, reval, year, step, cap) {
  const x = s.rows.find((x) => x.y === year);
  return [
    ["CAPEX", "Rp " + cap + " miliar", 9, "capex"],
    ["EAF", step + " poin %", 4, "eaf"],
    ["NCF", step + " poin %", 3, "ncf"],
    ["Pemeliharaan", step + "%", 13, "maint"],
  ].map(([name, unit, k, key]) => {
    const values = [-1, 1].map((sign) => {
      const d = structuredClone(data),
        r = d.Tahunan.find((a) => a[0] === s.unit && a[1] === year);
      const v = x[key];
      r[k] =
        k === 9
          ? Math.max(0, v + sign * cap * 1000)
          : k === 13
            ? v * (1 + (sign * step) / 100)
            : Math.min(100, Math.max(0, v + sign * step));
      if (k === 3 && r[k] !== v) {
        const p = d.Parameter.find((a) => a[0] === s.unit);
        const net =
          v > 0
            ? (x.net * r[k]) / v
            : (r[k] / 100) * p[2] * (year % 4 === 0 ? 8784 : 8760);
        r[6] = net;
        r[5] = x.net > 0 ? (net * x.gross) / x.net : net / (1 - p[3] / 100);
      }
      const result = run(d, s.unit, reval);
      return { input: r[k], delta: (result.netPV - s.netPV) / 1000 };
    });
    return { name, unit, values, base: x[key], cost: k === 9 || k === 13 };
  });
}
module.exports = { events, simulate };
