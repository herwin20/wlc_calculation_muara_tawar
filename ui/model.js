(function () {
  "use strict";
  const units = ["GT11", "GT12", "GT13", "GT21", "GT22"];
  const missing = (x) => x === "" || x == null;
  function validate(d, base) {
    for (const [name, template] of Object.entries(base)) {
      const tab = d[name],
        annual = name === "Tahunan",
        seen = new Set();
      if (
        !tab ||
        tab.length !== template.length ||
        JSON.stringify(tab[0]) !== JSON.stringify(template[0])
      )
        throw Error(
          "Struktur atau jumlah baris " +
            name +
            " berubah. Periksa header dan data.",
        );
      tab.slice(1).forEach((r, j) => {
        const fail = (msg) => {
          throw Error(name + " baris " + (j + 2) + " • " + msg);
        };
        if (
          !Array.isArray(r) ||
          r.length !== tab[0].length ||
          !units.includes(r[0]) ||
          (annual && (!Number.isInteger(r[1]) || r[1] < 1997 || r[1] > 2036))
        )
          fail("Unit atau tahun tidak valid.");
        const key = r[0] + (annual ? r[1] : "");
        if (seen.has(key)) fail("Unit dan tahun duplikat.");
        seen.add(key);
        for (let i = 1; i < r.length; i++) {
          const x = r[i],
            field = tab[0][i];
          if (annual && (i === 2 || i === 26)) {
            if (typeof x !== "string" || x.length > (i === 2 ? 32 : 600))
              fail("Teks " + field + " tidak valid.");
            continue;
          }
          if (annual && x === "") continue;
          if (!Number.isFinite(x) || Math.abs(x) > 1e14)
            fail(field + " harus berupa angka.");
          if (
            ((!annual || i <= 11) && x < 0) ||
            (field.endsWith("_pct") && x > 100) ||
            (!annual &&
              ((i === 3 && x >= 100) ||
                ([1, 2].includes(i) && !x) ||
                (i === 13 && (!Number.isInteger(x) || x < 1 || x > 40))))
          )
            fail(field + " di luar batas.");
        }
      });
    }
    return d;
  }
  function irr(series) {
    const value = (r) => series.reduceRight((a, x) => a / (1 + r) + x, 0);
    let prev = -0.95,
      roots = [];
    for (let i = -94; i <= 500; i++) {
      let r = i / 100,
        a = prev,
        b = r,
        fa = value(a),
        fb = value(b);
      if (fa * fb < 0 || fb === 0) {
        for (let n = 0; n < 60; n++) {
          const m = (a + b) / 2;
          if (value(m) * fa > 0) a = m;
          else b = m;
        }
        roots.push((a + b) / 2);
      }
      prev = r;
    }
    return (
      roots.sort((a, b) => Math.abs(a - 0.1) - Math.abs(b - 0.1))[0] ?? null
    );
  }
  function run(d, unit, reval = false) {
    const p = d.Parameter.find((r) => r[0] === unit);
    const [
      ,
      investment,
      mw,
      ps,
      sfcGas,
      sfcOil,
      gasPrice,
      oilPrice,
      tA,
      tB,
      tD,
      loan,
      interest,
      tenor,
      tax,
      disc,
      coe,
      eac,
      growth,
      red,
    ] = p;
    const rate = interest / 100,
      project = [-investment],
      equity = [-investment * (1 - loan / 100)],
      rows = [];
    let debt = (investment * loan) / 100,
      nbv = investment,
      netPV = -investment,
      equityPV = equity[0],
      pvRevenue = 0,
      pvCost = investment;
    const annuity = (i, t) => (i ? i / (1 - (1 + i) ** -t) : 1 / t);
    const payment = debt * annuity(rate, tenor),
      avg = (xs, k) => xs.reduce((n, r) => n + r[k], 0) / xs.length;
    for (const r of d.Tahunan.filter((r) => r[0] === unit).sort(
      (a, b) => a[1] - b[1],
    )) {
      const y = r[1],
        t = y - 1996,
        prior = rows.at(-1),
        five = rows.slice(-5),
        get = (i, fallback = 0) => (missing(r[i]) ? fallback : r[i]);
      const ncf = get(3, prior ? avg(five, "ncf") : 80),
        eaf = get(4, prior ? avg(five, "eaf") : 100),
        hours = y % 4 === 0 ? 8784 : 8760;
      const net = get(6, (ncf * hours * mw) / 100),
        gross = get(5, net / (1 - ps / 100));
      const gas = get(7, y >= 2033 ? gross * 1000 * sfcGas : 0),
        hsd = get(8, 0);
      const capex = get(9),
        dep = reval ? get(11, nbv / (41 - t)) : nbv / (41 - t);
      nbv = reval ? get(10, nbv + capex - dep) : nbv + capex - dep;
      const esc = (k) => (prior ? prior[k] * (1 + growth / 100) : 0);
      const staff = get(12, esc("staff")),
        maint = get(
          13,
          y >= 2027 ? avg(rows.slice(24, 29), "maint") * (1 - red / 100) : 0,
        ),
        admin = get(14, esc("admin")),
        buy = get(15, prior?.buy || 0),
        other = get(16);
      const gasCost = get(17, (gas * gasPrice) / 1e6),
        oilCost = get(18, (hsd * oilPrice) / 1e6),
        lube = get(19, esc("lube")),
        chem = get(20, esc("chem"));
      const B = staff + maint + admin + buy + other,
        C = gasCost + oilCost,
        D = lube + chem;
      const a = get(21, (tA * 12 * eaf) / 1000),
        b = get(22, y < 2026 ? B : (tB * 12 * eaf) / 1000),
        c = get(23, C),
        dd = get(24, y < 2026 ? D : (tD * net) / 1000),
        f = get(25, y >= 2026 ? esc("f") : 0);
      const revenue = a + b + c + dd + f,
        expense = B + C + D,
        ebitda = revenue - expense;
      const int = t <= tenor ? debt * rate : 0,
        principal = t <= tenor ? payment - int : 0;
      debt -= principal;
      const ebt = ebitda - dep - int,
        taxes = (Math.max(ebt, 0) * tax) / 100,
        eat = ebt - taxes;
      const fcf = eat + int * (1 - tax / 100) + dep - capex,
        fcfe = eat - principal + dep - capex;
      project.push(fcf);
      equity.push(fcfe);
      netPV += fcf / (1 + disc / 100) ** t;
      equityPV += fcfe / (1 + coe / 100) ** t;
      pvRevenue += revenue / (1 + eac / 100) ** t;
      pvCost += (expense + capex) / (1 + eac / 100) ** t;
      const revEAC = pvRevenue * annuity(eac / 100, t),
        costEAC = pvCost * annuity(eac / 100, t),
        profit = revEAC - costEAC;
      rows.push({
        y,
        ncf,
        eaf,
        net,
        gross,
        gas,
        hsd,
        capex,
        nbv,
        dep,
        staff,
        maint,
        admin,
        buy,
        other,
        gasCost,
        oilCost,
        lube,
        chem,
        a,
        b,
        c,
        dd,
        f,
        B,
        C,
        D,
        revenue,
        expense,
        ebitda,
        int,
        principal,
        ebt,
        taxes,
        eat,
        fcf,
        fcfe,
        revEAC,
        costEAC,
        profit,
        netPV,
        equityPV,
      });
    }
    return {
      unit,
      rows,
      netPV,
      equityPV,
      irr: irr(project),
      irrEq: irr(equity),
      peak: rows.reduce((a, b) => (b.profit > a.profit ? b : a)),
      disc,
    };
  }
  const api = { run, validate, units, missing };
  if (typeof module !== "undefined") module.exports = api;
  else window.WLC = api;
})();
