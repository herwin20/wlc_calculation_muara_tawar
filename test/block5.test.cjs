const test = require("node:test"),
  assert = require("node:assert/strict");
const d = require("../data/seed.json");
const { run, upgrade, validate, scopes, block, is5 } = require("../ui/model");
const {
  decision,
  forward,
  thresholds,
  scenario,
} = require("../src/scenario.cjs");
function near(x, y) {
  assert.ok(Math.abs(x - y) < 0.00001, x + " vs " + y);
}
for (const r of [0, 1]) {
  test("GT51 sesuai Excel dan kombinasi unit " + r, () => {
    const g = run(d, "GT51", r),
      b = run(d, block, r),
      s = run(d, "ST58", r);
    near(g.netPV / 1000, [-2902.410062, -2877.259275][r]);
    assert.deepEqual([b.rows[0].y, b.rows.at(-1).y], [2012, 2051]);
    b.rows.forEach((x, i) => {
      for (const k of [
        "net",
        "capex",
        "dep",
        "nbv",
        "ebitda",
        "revenue",
        "expense",
      ])
        near(x[k], g.rows[i][k] + s.rows[i][k]);
    });
  });
  test("Standby dan batas NPV " + r, () => {
    const x = scenario(d, block, 95, 0, r);
    near(forward(x, 2026), [2797.726003, 2940.407232][r]);
    near(x.netPV / 1000, [-408.880644, -379.599665][r]);
    assert.ok(
      x.rows
        .filter((x) => x.y >= 2027)
        .every((x) => !x.net && !x.C && !x.dd && x.a + x.b > 0),
    );
    const t = thresholds(d, block, r, 95, 0);
    assert.equal(t.eaf, 8.35);
    assert.equal(t.cf, 0);
    assert.ok(t.pv(8.34, 0) < 0 && t.pv(8.35, 0) > 0);
  });
  test("Seluruh unit • kurva sensitivitas dan hitung ulang " + r, () => {
    for (const u of scopes) {
      const t = thresholds(d, u, r, 90, 50);
      near(t.pv(90, 50), forward(scenario(d, u, 90, 50, r), 2026));
      assert.ok(t.eaf === null || t.eaf >= 50);
      assert.throws(() => scenario(d, u, 1, 2, r));
    }
  });
}
test("Migrasi hanya menambah unit baru, menolak data parsial", () => {
  const old = Object.fromEntries(
    Object.entries(d).map(([k, v]) => [
      k,
      v.filter((r) => !is5(r[0]) && !["ST14","ST20"].includes(r[0])).map((r) => [...r]),
    ]),
  );
  old.Tahunan[1][9] = 12345;
  const merged = validate(upgrade(old, d), d);
  assert.equal(merged.Tahunan[1][9], 12345);
  assert.equal(merged.Tahunan.length, 361);
  assert.equal(upgrade(merged, d), merged);
  old.Parameter.push(d.Parameter.at(-1));
  assert.throws(() => validate(upgrade(old, d), d));
});
test("Keputusan SPLN dan penilaian tambahan tidak otomatis melepas aset", () => {
  const s = run(d, "GT12"),
    fs = { age2026: "after", npv: 0, irr: 0 },
    m = { cost: 50, destination: 5000, tech: "yes" };
  assert.equal(decision(run(d, block), 2026).stage, "Menunggu FS / IRR");
  assert.equal(decision(s, 2026).stage, "Menunggu FS / IRR");
  assert.equal(decision(s, 2026, fs).delta, null);
  assert.equal(decision(s, 2026, fs, m).stage, "Kajian Relokasi");
  assert.match(
    decision(s, 2026, fs, { ...m, tech: "no" }).advice,
    /lokasi|relokasi|life extension/i,
  );
  assert.match(
    decision(s, 2026, fs, { ...m, cost: 10000 }).advice,
    /life extension|retirement|ekonomis/i,
  );
  assert.equal(
    decision(s, 2026, { age2026: "before", npv: 10000, irr: 0 }, m).stage,
    "Optimasi",
  );
});
test("Simulasi faktor mengubah EAF, biaya dan bahan bakar tanpa mengubah data dasar", () => {
  const baseline = scenario(d, "GT12", 95, 25, false);
  const adjusted = scenario(d, "GT12", 95, 25, false, 2027, false, {
    forcedOutageRate: 10,
    capexAddedBillion: 1,
    maintenanceScale: 1.5,
    gasSfcScale: 1.1,
    gasPriceScale: 1.2,
  });
  const baseYear = baseline.rows.find((row) => row.y === 2027);
  const adjustedYear = adjusted.rows.find((row) => row.y === 2027);
  near(adjustedYear.eaf, 85.5);
  near(adjustedYear.capex - baseYear.capex, 1000);
  assert.ok(adjustedYear.maint >= baseYear.maint);
  assert.ok(adjustedYear.gasCost > baseYear.gasCost);
  assert.equal(d.Tahunan.find((row) => row[0] === "GT12" && row[1] === 2027)[9], "");
  const tariff = scenario(d, "GT12", 95, 25, false, 2027, false, {
    tariffAScale: 1.1,
  });
  assert.ok(tariff.rows.find((row) => row.y === 2027).a > baseYear.a);
  assert.notEqual(
    scenario(d, "GT12", 95, 25, false, 2027, false, { discountScale: 1.2 })
      .netPV,
    baseline.netPV,
  );
  assert.notEqual(
    scenario(d, "GT12", 95, 25, false, 2027, false, {
      investmentScale: 0.8,
    }).netPV,
    baseline.netPV,
  );
  assert.notEqual(
    scenario(d, "GT12", 95, 25, false, 2027, false, {
      loanPercent: 50,
    }).netPV,
    baseline.netPV,
  );
  assert.ok(
    scenario(d, "GT12", 95, 25, false, 2027, false, {
      operatingCostScale: 1.2,
    }).rows.find((row) => row.y === 2027).expense > baseYear.expense,
  );
  assert.notEqual(
    scenario(d, "GT12", 95, 25, false, 2027, false, {
      eacScale: 1.2,
    }).peak.profit,
    baseline.peak.profit,
  );
  assert.throws(() =>
    scenario(d, "GT12", 95, 90, false, 2027, false, {
      forcedOutageRate: 10,
    }),
  );
});
test("Perubahan CAPEX ST58 memperbarui blok dan EAF minimum", () => {
  const x = structuredClone(d);
  x.Tahunan.find((a) => a[0] === "ST58" && a[1] === 2027)[9] = 50000;
  assert.ok(thresholds(x, block, false, 95, 0).standby > 8.35);
  assert.ok(run(x, block).netPV < run(d, block).netPV);
});
