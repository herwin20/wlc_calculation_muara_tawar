const test = require("node:test"),
  assert = require("node:assert/strict");
const { run, members, validate, upgrade } = require("../ui/model");
const d = require("../data/seed.json");
function near(x, y) {
  assert.ok(Math.abs(x - y) < 1e-5, x + " vs " + y);
}
for (const r of [0, 1]) {
  test("ST14 dan ST20 cocok dengan workbook skema " + r, () => {
    near(run(d, "ST14", r).netPV / 1000, [131.75469228, 186.31647455][r]);
    near(run(d, "ST20", r).netPV / 1000, [562.94711129, 565.34893133][r]);
  });
  for (const block of ["Blok 1", "Blok 2"])
    test(block + " per tahun • skema " + r, () => {
      const s = run(d, block, r),
        units = members[block].map((u) => run(d, u, r));
      assert.equal(s.rows.at(-1).y, 2036);
      near(s.combined.Parameter[0][2], block === "Blok 1" ? 615 : 418);
      for (const row of s.rows) {
        const parts = units
          .map((t) => t.rows.find((x) => x.y === row.y))
          .filter(Boolean);
        for (const k of [
          "net",
          "revenue",
          "expense",
          "dep",
          "nbv",
          "int",
          "principal",
          "capex",
        ]) {
          const add =
            block === "Blok 2" && k === "capex" && row.y === 2022
              ? 1186800.844415
              : 0;
          near(
            row[k],
            parts.reduce((n, x) => n + x[k], add),
          );
        }
        near(row.taxes, Math.max(0, row.ebt) * 0.22);
      }
    });
}
test("Data 7 unit lama, tanpa mengubah GT51 dan ST58", () => {
  const old = structuredClone({
    Parameter: d.Parameter.slice(0, 8),
    Tahunan: d.Tahunan.slice(0, 281),
  });
  old.Tahunan[279][9] = 123;
  const next = validate(upgrade(old, d), d);
  assert.equal(next.Tahunan[279][9], 123);
  assert.equal(next.Tahunan.length, 361);
  assert.equal(next.Parameter.length, 10);
  assert.equal(upgrade(next, d), next);
});
