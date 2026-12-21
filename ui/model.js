(function () {
  "use strict";
  const units = [
    "GT11",
    "GT12",
    "GT13",
    "GT21",
    "GT22",
    "GT51",
    "ST58",
    "ST14",
    "ST20",
  ];
  const members = {
    "Blok 1": ["GT11", "GT12", "GT13", "ST14"],
    "Blok 2": ["GT21", "GT22", "ST20"],
    "Blok 5": ["GT51", "ST58"],
  };
  const block = "Blok 5",
    scopes = [...units, ...Object.keys(members)],
    is5 = (u) => [block, "GT51", "ST58"].includes(u);
  const first = (u) => (u === "ST20" ? 2022 : is5(u) ? 2012 : 1997);
  const missing = (x) => x === "" || x == null;
  function upgrade(d, base) {
    if (!d?.Tahunan || !d.Parameter) return d;
    const n = d.Parameter.length - 1;
    if (![5, 7].includes(n) || d.Tahunan.length !== n * 40 + 1) return d;
    const absent = units.slice(n);
    if (
      ["Tahunan", "Parameter"].some((t) =>
        d[t].some((r) => absent.includes(r[0])),
      )
    )
      return d;
    return Object.fromEntries(
      ["Tahunan", "Parameter"].map((t) => [
        t,
        [
          ...d[t],
          ...base[t].filter((r) => absent.includes(r[0])).map((r) => r.slice()),
        ],
      ]),
    );
  }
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
          (annual &&
            (!Number.isInteger(r[1]) ||
              r[1] < first(r[0]) ||
              r[1] > first(r[0]) + 39))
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
  function combine(d, reval, unit) {
    const parts = members[unit].map((u) => ({
      p: d.Parameter.find((r) => r[0] === u),
      x: core(d, u, reval, true),
    }));
    const raw = new Map(d.Tahunan.map((r) => [r[0] + r[1], r]));
    const finance = {};
    const p = parts[0].p.slice();
    p[0] = unit;
    p[1] = parts.reduce(
      (n, t) => n + (first(t.x.unit) === first(unit) ? t.p[1] : 0),
      0,
    );
    p[2] = parts.reduce((n, t) => n + t.p[2], 0);
    for (const k of [3, 4, 5, 8, 9, 10])
      p[k] = parts.reduce((n, t) => n + t.p[k] * t.p[2], 0) / p[2];
    const annual = parts[0].x.rows.map(({ y }) => {
      const active = parts.filter((t) => first(t.x.unit) <= y);
      const entries = active.map((t) => t.x.rows[y - first(t.x.unit)]);
      const pair = active.map((t) => raw.get(t.x.unit + y));
      const sum = (k) => entries.reduce((n, r) => n + r[k], 0);
      const avg = (k) =>
        entries.reduce((n, r, i) => n + r[k] * active[i].p[2], 0) /
        active.reduce((n, t) => n + t.p[2], 0);
      const add = active.find(
        (t) => first(t.x.unit) === y && y !== first(unit),
      );
      const initial = add ? add.p[1] : 0;
      finance[y] = {
        int: sum("int"),
        principal: sum("principal"),
        draw: add ? (initial * add.p[11]) / 100 : 0,
      };
      return [
        unit,
        y,
        pair
          .map((r) => r[2])
          .filter(Boolean)
          .join(" / "),
        avg("ncf"),
        avg("eaf"),
        ...["gross", "net", "gas", "hsd"].map(sum),
        !initial && pair.every((r) => missing(r[9]))
          ? ""
          : sum("capex") + initial,
        sum("nbv"),
        sum("dep"),
        ...[
          "staff",
          "maint",
          "admin",
          "buy",
          "other",
          "gasCost",
          "oilCost",
          "lube",
          "chem",
          "a",
          "b",
          "c",
          "dd",
          "f",
        ].map(sum),
        [...new Set(pair.map((r) => r[26]))].join(" · ") +
          (add ? " • termasuk investasi awal ST20" : ""),
      ];
    });
    return { Parameter: [p], Tahunan: annual, finance };
  }
  function run(d, unit, reval = false, fast = false) {
    if (!members[unit]) return core(d, unit, reval, fast);
    const combined = combine(d, reval, unit);
    return { ...core(combined, unit, reval, fast), combined };
  }
  function core(d, unit, reval, fast) {
    const b5 = is5(unit) || unit.startsWith("ST");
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
        t = y - (first(unit) - 1),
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
        dep = reval || d.finance ? get(11, nbv / (41 - t)) : nbv / (41 - t);
      nbv = reval || d.finance ? get(10, nbv + capex - dep) : nbv + capex - dep;
      const esc = (k) => (prior ? prior[k] * (1 + growth / 100) : 0);
      const staff = get(12, esc("staff")),
        maint = get(
          13,
          y >= 2027
            ? avg(
                rows.filter((r) => r.y >= 2021 && r.y <= 2025),
                "maint",
              ) *
                (1 - red / 100)
            : 0,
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
      const a = get(21, (tA * 12 * eaf * (b5 ? mw / 100 : 1)) / 1000),
        b = get(
          22,
          y < 2026 ? B : (tB * 12 * eaf * (b5 ? mw / 100 : 1)) / 1000,
        ),
        c = get(23, C),
        dd = get(24, y < 2026 ? D : (tD * net) / 1000),
        f = get(25, y >= 2026 ? esc("f") : 0);
      const revenue = a + b + c + dd + f,
        expense = B + C + D,
        ebitda = revenue - expense;
      const int = d.finance?.[y].int ?? (t <= tenor ? debt * rate : 0),
        principal =
          d.finance?.[y].principal ?? (t <= tenor ? payment - int : 0);
      debt -= principal;
      const ebt = ebitda - dep - int,
        taxes = (Math.max(ebt, 0) * tax) / 100,
        eat = ebt - taxes;
      const fcf = eat + int * (1 - tax / 100) + dep - capex,
        fcfe = eat - principal + dep - capex + (d.finance?.[y].draw || 0);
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
      irr: fast ? null : irr(project),
      irrEq: fast ? null : irr(equity),
      peak: rows.reduce((a, b) => (b.profit > a.profit ? b : a)),
      disc,
    };
  }
  const api = {
    run,
    validate,
    units,
    missing,
    upgrade,
    scopes,
    block,
    is5,
    first,
    members,
  };
  if (typeof module !== "undefined") module.exports = api;
  else window.WLC = api;
})();
