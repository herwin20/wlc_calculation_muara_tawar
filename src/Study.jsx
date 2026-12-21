import { useEffect, useState } from "react";
import { Cards, Panel, Table, fmt, money, pct } from "./Shared";
import { scenario, thresholds, decision, value, forward } from "./scenario.cjs";
const read = (k) => JSON.parse(localStorage.getItem(k) || "{}");
const fsKey = (u) => "WLC_FS_" + u;
const moveKey = (u, m, y) => "WLC_move_" + u + "_" + m + "_" + y;
const rate = (n) => (n == null ? "Tidak tercapai" : fmt(n) + "%");
const schemes = ["Non Reval", "Reval"];
function useSaved(key) {
  const [saved, setSaved] = useState(() => ({ key, value: read(key) }));
  useEffect(() => {
    setSaved({ key, value: read(key) });
  }, [key]);
  const obj = saved.key === key ? saved.value : read(key);
  return [
    obj,
    (k, v) => {
      const next = k === null ? {} : { ...obj, [k]: v };
      if (k === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(next));
      setSaved({ key, value: next });
    },
  ];
}
function Dial({ label, val, update }) {
  return (
    <label>
      {label} (%)
      <div className="dial">
        <input
          type="range"
          min="0"
          max="100"
          step=".01"
          aria-label={label + " slider"}
          value={Number(val) || 0}
          onChange={(e) => update(e.target.value)}
        />
        <input
          type="number"
          min="0"
          max="100"
          step=".01"
          aria-label={label}
          value={val}
          onChange={(e) => update(e.target.value)}
        />
      </div>
    </label>
  );
}
export function Study({ data, s, year, mode, go }) {
  const [params, update] = useSaved("WLC_scenario_" + s.unit);
  const [selectedStatus, pickStatus] = useState("Business as Usual (BaU)");
  const [fs, setFS] = useSaved(fsKey(s.unit));
  const [move, setMove] = useSaved(moveKey(s.unit, mode, year));
  const { eaf = "95", cf = "0", failureRate = "0" } = params,
    e = value(eaf),
    h = value(cf),
    fr = value(failureRate),
    effectiveEaf = e * (1 - fr / 100);
  const ok =
    [e, h, fr].every(Number.isFinite) &&
    h >= 0 &&
    e <= 100 &&
    fr >= 0 &&
    fr <= 100 &&
    h <= effectiveEaf;
  const end = s.rows.at(-1).y,
    start = 2027,
    rev = mode === "Skema 2";
  const sims = ok
    ? schemes.map((name, i) => {
        const x = scenario(data, s.unit, e, h, !!i, start, false, {
          forcedOutageRate: fr,
        });
        const limit = thresholds(
          data,
          s.unit,
          !!i,
          effectiveEaf,
          h,
          start,
        );
        return {
          name,
          x,
          limit,
          pv: forward(x, start - 1),
          stage: decision(x, year, read(fsKey(s.unit))).stage,
        };
      })
    : [];
  const active = sims[+rev];
  const fsNpv = value(fs.npv),
    fsIrr = value(fs.irr),
    fsReferencesReady = Number.isFinite(fsNpv) && Number.isFinite(fsIrr),
    baseParameter =
      s.combined?.Parameter?.[0] ||
      data.Parameter.find((row) => row[0] === s.unit);
  const statusNames = [
      "Business as Usual (BaU)",
      "Optimasi",
      "Validasi Umur Ekonomis",
      "Menunggu FS / IRR",
      "Kajian Perpanjangan Umur",
      "Kajian Relokasi",
      "Kajian Penghentian Operasi",
    ];
  const definitions = [];
  const addDefinition = (
    factor,
    setting,
    eafValue = e,
    cfValue = h,
    extras = {},
    criteria = {},
  ) =>
    definitions.push({
      factor,
      setting,
      eaf: eafValue,
      cf: cfValue,
      extras,
      criteria,
    });
  if (ok) {
    if (!fsReferencesReady) {
      if (selectedStatus === "Menunggu FS / IRR")
        addDefinition(
          "Acuan FS / IRR",
          "NPV dan/atau IRR FS belum lengkap",
          e,
          h,
          { forcedOutageRate: fr },
        );
    } else {
      addDefinition(
        "Kondisi dasar",
        "EAF " + fmt(e) + "% • CF " + fmt(h) + "% • FOR " + fmt(fr) + "%",
        e,
        h,
        { forcedOutageRate: fr },
      );
    for (const ea of [50, 60, 70, 75, 80, 85, 90, 95, 100])
      for (const cfValue of [0, 25, 50, 75, 100])
        if (cfValue <= ea * (1 - fr / 100))
          addDefinition(
            "EAF + CF",
            "EAF " + ea + "% • CF " + cfValue + "%",
            ea,
            cfValue,
            { forcedOutageRate: fr },
          );
    for (const rateValue of [0, 5, 10, 15, 20, 30, 40])
      if (h <= e * (1 - rateValue / 100))
        addDefinition(
          "Forced outage rate",
          fmt(rateValue) + "%",
          e,
          h,
          { forcedOutageRate: rateValue },
        );
    for (const scale of [0, 0.5, 1, 1.5, 2])
      addDefinition(
        "CAPEX proyeksi",
        fmt(scale * 100) + "% dari dasar",
        e,
        h,
        { capexScale: scale },
      );
    for (const addition of [0, 1, 5, 10, 25])
      addDefinition(
        "Tambahan CAPEX per tahun",
        "Rp " + fmt(addition) + " miliar/tahun",
        e,
        h,
        { capexScale: 1, capexAddedBillion: addition },
      );
    for (const scale of [0, 0.5, 0.75, 1, 1.25, 1.5, 2])
      addDefinition(
        "Biaya pemeliharaan",
        fmt(scale * 100) + "% dari dasar",
        e,
        h,
        { maintenanceScale: scale },
      );
    const fuelCfs = [
      ...new Set([h, Math.min(50, effectiveEaf), effectiveEaf]),
    ];
    for (const [factor, key] of [
      ["SFC gas", "gasSfcScale"],
      ["Harga gas", "gasPriceScale"],
      ["SFC HSD", "oilSfcScale"],
      ["Harga HSD", "oilPriceScale"],
    ])
      for (const scale of [0.8, 0.9, 1, 1.1, 1.2])
        for (const cfValue of fuelCfs)
          addDefinition(
            factor,
            fmt(scale * 100) + "% dari dasar",
            e,
            cfValue,
            { [key]: scale, forcedOutageRate: fr },
          );
    for (const [factor, key] of [
      ["Tarif A", "tariffAScale"],
      ["Tarif B", "tariffBScale"],
      ["Tarif D", "tariffDScale"],
      ["Biaya operasi non-bahan bakar", "operatingCostScale"],
      ["Investasi awal", "investmentScale"],
      ["WACC", "discountScale"],
      ["Bunga pinjaman", "interestScale"],
      ["Diskonto EAC", "eacScale"],
    ])
      for (const scale of [0.8, 0.9, 1, 1.1, 1.2])
        addDefinition(factor, fmt(scale * 100) + "% dari dasar", e, h, {
          [key]: scale,
        });
    const taxBase = baseParameter[14],
      taxRates = [...new Set([0, 10, 20, 25, 30, 35, 40, taxBase])].filter(
        (rateValue) => rateValue >= 0 && rateValue <= 100,
      );
    for (const tax of taxRates)
      addDefinition(
        "Pajak",
        fmt(tax) + "%",
        e,
        h,
        { taxRate: tax },
      );
    for (const percent of [0, 25, 50, 75, 100])
      addDefinition("Porsi pinjaman", fmt(percent) + "%", e, h, {
        loanPercent: percent,
      });
    for (const term of [5, 10, 15, 20, 25, 30, 40])
      addDefinition("Tenor pinjaman", term + " tahun", e, h, {
        tenor: term,
      });
    for (const delta of [-5, -2, 0, 2, 5])
      addDefinition(
        "Pertumbuhan biaya",
        fmt(baseParameter[18] + delta) + "% (" + fmt(delta) + " poin dari dasar)",
        e,
        h,
        { growthDelta: delta },
      );
    for (const percent of [0, 10, 20, 30, 40, 50])
      addDefinition("Reduksi pemeliharaan", fmt(percent) + "%", e, h, {
        maintenanceReduction: percent,
      });
    for (const percent of [
      ...new Set([
        Math.max(0, baseParameter[3] - 10),
        Math.max(0, baseParameter[3] - 5),
        baseParameter[3],
        Math.min(99, baseParameter[3] + 5),
        Math.min(99, baseParameter[3] + 10),
      ]),
    ])
      addDefinition("Pemakaian sendiri", fmt(percent) + "%", e, h, {
        selfUsePercent: percent,
      });
    const npvBase = active.x.netPV / 1000,
      irrBase = active.x.irr == null ? fsIrr : active.x.irr * 100;
    for (const threshold of [
      npvBase - 500,
      npvBase - 100,
      npvBase,
      npvBase + 100,
      npvBase + 500,
    ])
      addDefinition(
        "Acuan NPV FS",
        "Rp " + fmt(threshold) + " miliar",
        e,
        h,
        { forcedOutageRate: fr },
        { npv: threshold },
      );
    for (const threshold of [
      irrBase - 10,
      irrBase - 5,
      irrBase,
      irrBase + 5,
      irrBase + 10,
    ])
      addDefinition(
        "Acuan IRR FS",
        fmt(threshold) + "%",
        e,
        h,
        { forcedOutageRate: fr },
        { irr: threshold },
      );
    for (const [ageValue, label] of [
      ["", "Otomatis dari EAP"],
      ["before", "Belum tercapai"],
      ["after", "Sudah tercapai"],
      ["unvalidated", "Belum tervalidasi"],
    ])
      addDefinition(
        "Status umur ekonomis",
        label,
        e,
        h,
        { forcedOutageRate: fr },
        { ageValue },
      );
    }
  }
  const matches = definitions.flatMap((candidate) => {
    const simulated = scenario(
      data,
      s.unit,
      candidate.eaf,
      candidate.cf,
      rev,
      start,
      false,
      candidate.extras,
    );
    const changed =
      Math.abs(simulated.netPV - active.x.netPV) > 1e-6 ||
      simulated.irr !== active.x.irr ||
      simulated.peak.y !== active.x.peak.y ||
      simulated.rows.some(
        (row, index) =>
          Math.abs(row.profit - active.x.rows[index].profit) > 1e-6,
      );
    const criteriaFs = { ...fs };
    if (Object.prototype.hasOwnProperty.call(candidate.criteria, "npv"))
      criteriaFs.npv = candidate.criteria.npv;
    if (Object.prototype.hasOwnProperty.call(candidate.criteria, "irr"))
      criteriaFs.irr = candidate.criteria.irr;
    if (
      !["Kondisi dasar", "Acuan FS / IRR", "Acuan NPV FS", "Acuan IRR FS", "Status umur ekonomis"].includes(candidate.factor) &&
      !changed
    )
      return [];
    const matchingYears = s.rows
      .filter((row) =>
        selectedStatus === "Kajian Relokasi"
          ? row.y === year
          : row.y >= start,
      )
      .map((row) => row.y)
      .filter((evaluationYear) => {
        const evaluationFs = { ...criteriaFs },
          ageKey = "age" + evaluationYear;
        if (Object.prototype.hasOwnProperty.call(candidate.criteria, "ageValue")) {
          if (candidate.criteria.ageValue) evaluationFs[ageKey] = candidate.criteria.ageValue;
          else delete evaluationFs[ageKey];
        }
        return (
          decision(simulated, evaluationYear, evaluationFs, move).stage ===
          selectedStatus
        );
      });
    if (!matchingYears.length) return [];
    const firstYear = matchingYears[0];
    const projection = simulated.rows.filter((row) => row.y >= start);
    const range = (key) => {
      const values = projection.map((row) => row[key] / 1000);
      return fmt(Math.min(...values)) + "–" + fmt(Math.max(...values));
    };
    let factorValue = candidate.setting;
    if (candidate.factor === "SFC gas")
      factorValue =
        fmt(baseParameter[4] * candidate.extras.gasSfcScale) + " MMBTU/kWh";
    else if (candidate.factor === "Harga gas")
      factorValue =
        fmt(baseParameter[6] * candidate.extras.gasPriceScale) + " Rp/MMBTU";
    else if (candidate.factor === "SFC HSD")
      factorValue =
        fmt(baseParameter[5] * candidate.extras.oilSfcScale) + " liter/kWh";
    else if (candidate.factor === "Harga HSD")
      factorValue =
        fmt(baseParameter[7] * candidate.extras.oilPriceScale) + " Rp/liter";
    else if (candidate.factor === "CAPEX proyeksi")
      factorValue = range("capex") + " Rp miliar/tahun";
    else if (candidate.factor === "Biaya pemeliharaan")
      factorValue = range("maint") + " Rp miliar/tahun";
    else if (candidate.factor === "Investasi awal")
      factorValue =
        fmt((baseParameter[1] * candidate.extras.investmentScale) / 1000) +
        " Rp miliar";
    else if (candidate.factor === "Tarif A")
      factorValue =
        fmt(baseParameter[8] * candidate.extras.tariffAScale) +
        " Rp/kW/bulan";
    else if (candidate.factor === "Tarif B")
      factorValue =
        fmt(baseParameter[9] * candidate.extras.tariffBScale) +
        " Rp/kW/bulan";
    else if (candidate.factor === "Tarif D")
      factorValue =
        fmt(baseParameter[10] * candidate.extras.tariffDScale) + " Rp/kWh";
    else if (candidate.factor === "WACC")
      factorValue =
        fmt(baseParameter[15] * candidate.extras.discountScale) + "%";
    else if (candidate.factor === "Bunga pinjaman")
      factorValue =
        fmt(baseParameter[12] * candidate.extras.interestScale) + "%";
    else if (candidate.factor === "Diskonto EAC")
      factorValue =
        fmt(baseParameter[17] * candidate.extras.eacScale) + "%";
    else if (candidate.factor === "Pajak")
      factorValue = fmt(candidate.extras.taxRate) + "%";
    else if (candidate.factor === "Porsi pinjaman")
      factorValue = fmt(candidate.extras.loanPercent) + "%";
    else if (candidate.factor === "Tenor pinjaman")
      factorValue = candidate.extras.tenor + " tahun";
    else if (candidate.factor === "Pemakaian sendiri")
      factorValue = fmt(candidate.extras.selfUsePercent) + "%";
    else if (candidate.factor === "Pertumbuhan biaya")
      factorValue =
        fmt(baseParameter[18] + candidate.extras.growthDelta) + "%";
    else if (candidate.factor === "Reduksi pemeliharaan")
      factorValue = fmt(candidate.extras.maintenanceReduction) + "%";
    return [{
      factor: candidate.factor,
      setting: factorValue,
      failureRate: candidate.extras.forcedOutageRate ?? fr,
      eaf: candidate.eaf * (1 - (candidate.extras.forcedOutageRate || 0) / 100),
      cf: candidate.cf,
      ageStatus: (() => {
        const evaluationFs = { ...criteriaFs },
          ageKey = "age" + firstYear;
        if (Object.prototype.hasOwnProperty.call(candidate.criteria, "ageValue")) {
          if (candidate.criteria.ageValue) evaluationFs[ageKey] = candidate.criteria.ageValue;
          else delete evaluationFs[ageKey];
        }
        return decision(simulated, firstYear, evaluationFs, move).ageStatus;
      })(),
      fsNpv: value(criteriaFs.npv),
      fsIrr: value(criteriaFs.irr),
      firstYear,
      years: matchingYears.length === 1
        ? String(firstYear)
        : firstYear + "–" + matchingYears.at(-1),
      npv: simulated.netPV / 1000,
      irr: simulated.irr == null ? null : simulated.irr * 100,
    }];
  });
  const points = ok
    ? [...new Set([0, 5, 10, 25, 50, 75, 90, 95, 100, e])]
        .sort((a, b) => a - b)
        .filter((a) => a >= h)
        .map((a) => [a, active.limit.pv(a, h)])
    : [];
  const min = Math.min(0, ...points.map((x) => x[1])),
    max = Math.max(0, ...points.map((x) => x[1])),
    span = max - min || 1;
  return (
    <div className="study">
      <Panel
        title={"Simulasi seluruh status • Operasi " + start + "–" + end}
        sub="Pilih status rekomendasi untuk melihat kombinasi EAF, CF, forced outage rate, CAPEX, pemeliharaan dan bahan bakar yang menghasilkannya. Data dasar tetap tersimpan."
        action={
          <button
            onClick={() => {
              update(null);
            }}
          >
            Atur ulang
          </button>
        }
      >
        <div className="study-grid">
          <Dial
            label="EAF sebelum forced outage"
            val={eaf}
            update={(v) => update("eaf", v)}
          />
          <Dial label="CF netto" val={cf} update={(v) => update("cf", v)} />
          <Dial
            label="Forced outage rate"
            val={failureRate}
            update={(v) => update("failureRate", v)}
          />
        </div>
        <p className="help">
          Asumsi simulasi: EAF efektif = EAF × (1 − forced outage rate).
          CF tidak boleh melebihi EAF efektif. Validasi asumsi ini dengan data
          gangguan unit; failure rate bukan variabel tersimpan langsung di WLC.
        </p>
        <div className="presets">
          {[0, 1, 5, 10, 25, 50, 75, 100].map((n) => (
            <button
              key={n}
              aria-pressed={h === n}
              disabled={n > effectiveEaf}
              onClick={() => update("cf", String(n))}
            >
              CF {n}%
            </button>
          ))}
        </div>
      </Panel>
      {!ok ? (
        <p role="alert" className="b5-note">
          Isi EAF, CF, dan forced outage rate pada rentang 0–100%. CF tidak
          boleh melebihi EAF efektif ({fmt(effectiveEaf)}%).
        </p>
      ) : (
        <>
          <Cards
            items={[
              ["NPV lanjutan", fmt(active.pv), "Rp miliar • akhir 2026"],
              ["EAF minimum", rate(active.limit.eaf), "Pada CF " + rate(h)],
              ["CF minimum", rate(active.limit.cf), "Pada EAF " + rate(effectiveEaf)],
              [
                "EAF saat standby",
                rate(active.limit.standby),
                "Minimum saat CF 0%",
              ],
            ]}
          />
          <Table
            title="Dampak pada dua skema"
            sub={
              "Rp miliar • NPV penuh sejak " +
              (s.rows[0].y - 1) +
              " • indikasi SPLN pada " +
              year
            }
            heads="Skema|NPV penuh|NPV lanjutan|IRR proyek|Puncak EAP|Indikasi SPLN"
            selected={active.name}
            rows={sims.map(({ name, x, pv, stage }) => [
              name,
              money(x.netPV),
              fmt(pv),
              pct(x.irr),
              x.peak.y === end ? "Batas " + end : x.peak.y,
              stage,
            ])}
          />
          <Panel
            title="Cari parameter berdasarkan status"
            sub="Set acuan yang dipakai dalam keputusan, lalu pilih status. Hasil uji mengubah satu faktor pada satu waktu; faktor lain tetap pada nilai dasar."
          >
            <div className="study-grid">
              <label>
                Status rekomendasi WLC
                <select
                  value={selectedStatus}
                  onChange={(event) => pickStatus(event.target.value)}
                >
                  {statusNames.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </label>
              <label>
                NPV acuan FS (Rp miliar)
                <input
                  type="number"
                  step="any"
                  value={fs.npv ?? ""}
                  placeholder="Lengkapi dari FS"
                  onChange={(event) => setFS("npv", event.target.value)}
                />
              </label>
              <label>
                IRR acuan FS (%)
                <input
                  type="number"
                  step="any"
                  value={fs.irr ?? ""}
                  placeholder="Lengkapi dari FS"
                  onChange={(event) => setFS("irr", event.target.value)}
                />
              </label>
              <label>
                Umur ekonomis pada {year}
                <select
                  value={fs["age" + year] || ""}
                  onChange={(event) =>
                    setFS("age" + year, event.target.value)
                  }
                >
                  <option value="">Otomatis dari EAP</option>
                  <option value="before">Belum tercapai</option>
                  <option value="after">Sudah tercapai</option>
                  <option value="unvalidated">Belum tervalidasi</option>
                </select>
              </label>
              {selectedStatus === "Kajian Relokasi" && (
                <>
                  <label>
                    NPV lokasi tujuan sebelum biaya pindah (Rp miliar)
                    <input
                      type="number"
                      step="any"
                      value={move.destination ?? ""}
                      placeholder="Belum diisi"
                      onChange={(event) =>
                        setMove("destination", event.target.value)
                      }
                    />
                  </label>
                  <label>
                    Nilai kini biaya relokasi (Rp miliar)
                    <input
                      type="number"
                      step="any"
                      value={move.cost ?? ""}
                      placeholder="Belum diisi"
                      onChange={(event) => setMove("cost", event.target.value)}
                    />
                  </label>
                  <label>
                    Kelayakan teknis
                    <select
                      value={move.tech || ""}
                      onChange={(event) => setMove("tech", event.target.value)}
                    >
                      <option value="">Belum diverifikasi</option>
                      <option value="yes">Layak</option>
                      <option value="no">Tidak layak</option>
                    </select>
                  </label>
                </>
              )}
            </div>
          </Panel>
          {matches.length === 0 && (
            <p className="help" role="status">
              {!fsReferencesReady
                ? "Lengkapi NPV dan IRR acuan FS agar status selain Menunggu FS / IRR dapat diuji."
                : selectedStatus === "Kajian Relokasi" &&
                    (!Number.isFinite(value(move.destination)) ||
                      !Number.isFinite(value(move.cost)) ||
                      move.tech !== "yes")
                  ? "Isi NPV lokasi tujuan, biaya relokasi, dan nyatakan kelayakan teknis agar skenario relokasi dapat diuji."
                  : "Tidak ada parameter pada rentang uji yang menghasilkan status ini untuk tahun evaluasi dan acuan yang dipilih. Coba ubah parameter dasar, status umur, atau tahun evaluasi."}
            </p>
          )}
          <Table
            title={"Parameter yang menghasilkan " + selectedStatus}
            sub={
              matches.length +
              " skenario ditemukan • rentang uji diskret • tiap baris mengubah satu faktor, faktor lain tetap dasar"
            }
            heads="Faktor|Nilai parameter|Tahun pertama|Tahun status berlaku|Status umur|EAF efektif %|CF %|Forced outage rate %|NPV proyek Rp miliar|IRR proyek|NPV FS Rp miliar|IRR FS %"
            colTypes={{ 0: "left", 1: "left", 2: "right", 3: "right", 4: "left", 5: "right", 6: "right", 7: "right", 8: "right", 9: "right", 10: "right", 11: "right" }}
            rows={matches.map((x) => [
              x.factor,
              x.setting,
              x.firstYear,
              x.years,
              x.ageStatus,
              fmt(x.eaf),
              fmt(x.cf),
              fmt(x.failureRate),
              fmt(x.npv),
              x.irr == null ? "—" : fmt(x.irr) + "%",
              !Number.isFinite(x.fsNpv)
                ? "Belum diisi"
                : fmt(x.fsNpv),
              !Number.isFinite(x.fsIrr)
                ? "Belum diisi"
                : fmt(x.fsIrr) + "%",
            ])}
          />
          <p className="help">
            <b>BaU</b> berarti NPV dan IRR memenuhi acuan FS dan umur ekonomis
            belum tercapai. <b>Optimasi</b> berarti salah satu indikator lebih
            rendah dari FS tetapi aset masih berpotensi ekonomis.{" "}
            <b>Validasi Umur Ekonomis</b> dipakai jika status umur belum dapat
            dipastikan. <b>Perpanjangan umur</b> dikaji setelah umur tercapai
            dengan nilai ekonomis tetap tersedia. <b>Relokasi</b> hanya muncul
            jika nilai lokasi tujuan, biaya pindah dan kelayakan teknis sudah
            diisi pada halaman Status Unit. <b>Penghentian operasi</b> berarti
            optimasi, life extension dan relokasi tidak layak berdasarkan simulasi.
            Status <b>Menunggu FS / IRR</b> muncul selama acuan studi kelayakan belum lengkap.
          </p>
          <p className="help">
            Faktor yang diuji satu per satu: EAF, CF, forced outage rate, CAPEX
            proyeksi, biaya operasi/pemeliharaan, SFC dan harga gas/HSD, tarif
            A/B/D, investasi awal, pemakaian sendiri, pajak, WACC, bunga dan
            tenor pinjaman, diskonto EAC, pertumbuhan biaya, reduksi
            pemeliharaan, serta acuan FS dan umur ekonomis. Nilai yang tidak
            mengubah hasil untuk unit ini tidak ditampilkan. Hasil merupakan
            rentang uji, bukan kombinasi seluruh faktor sekaligus.
          </p>
          <Panel
            title={"NPV lanjutan menurut EAF • " + active.name}
            sub={
              "CF " + rate(h) + " • Rp miliar • pilih baris untuk menguji EAF"
            }
          >
            <div className="pvplot">
              {points.map(([a, n]) => (
                <button
                  key={a}
                  className="pvrow"
                  aria-pressed={a === e}
                  onClick={() => update("eaf", String(a))}
                >
                  <span>{fmt(a, a % 1 ? 2 : 0)}%</span>
                  <span className="track">
                    <i style={{ left: (-min / span) * 100 + "%" }} />
                    <b
                      style={{
                        left: ((Math.min(n, 0) - min) / span) * 100 + "%",
                        width: (Math.abs(n) / span) * 100 + "%",
                        background: n < 0 ? "var(--red)" : "var(--teal)",
                      }}
                    />
                  </span>
                  <strong>{fmt(n)}</strong>
                </button>
              ))}
            </div>
          </Panel>
          <p>
            Batas impas memakai NPV arus kas proyek mulai 2027 ≥ 0 pada WACC{" "}
            {fmt(s.disc)}%, dibulatkan ke atas per 0,01 poin. Batas ini tidak
            menetapkan target kesiapan kontrak. Puncak pada akhir studi belum
            memastikan umur ekonomis.
          </p>
          <p>
            Simulasi menghitung ulang produksi, bahan bakar dan pendapatan A–D.
            Komponen C menutup biaya bahan bakar. Biaya pemeliharaan, CAPEX dan
            F mengikuti data dasar. CAPEX kosong dianggap nol. Pembayaran A dan
            B mengikuti EAF meski CF nol. Validasi PJBTL dan biaya standby.
            Untuk simulasi gabungan, seluruh mesin memakai persentase yang sama.
          </p>
          <button onClick={() => go(9)}>Buka Status Unit dan lengkapi acuan</button>
        </>
      )}
    </div>
  );
}
export function StatusUnit({ data, s, all, year, mode, go, change, compact }) {
  const [useSim, toggle] = useState(false);
  const { eaf = "95", cf = "0" } = read("WLC_scenario_" + s.unit);
  const valid = value(eaf) <= 100 && value(cf) >= 0 && value(cf) <= value(eaf);
  const simOn = useSim && valid;

  if (simOn)
    s = scenario(data, s.unit, value(eaf), value(cf), mode === "Skema 2");
  const [fs, setFS] = useSaved(fsKey(s.unit)),
    [move, setMove] = useSaved(moveKey(s.unit, mode, year));
  const {
    stage,
    ageStatus,
    advice,
    basis,
    delta,
    keep,
    economicallyReady,
    npvPass,
    irrPass,
  } = decision(s, year, fs, move);
  const end = s.rows.at(-1).y;
  const field = (label, obj, set, k) => (
    <label>
      {label}
      <input
        type="number"
        step="any"
        value={obj[k] ?? ""}
        placeholder="Belum diisi"
        onChange={(e) => set(k, e.target.value)}
      />
    </label>
  );
  const overview = (
    <Panel
      title={"Status Unit · " + s.unit}
      sub={basis + " • " + year + " • " + mode}
      action={
        <button onClick={() => go(compact ? 9 : 6)}>
          {compact ? "Lihat detail" : "Cek SPLN"}
        </button>
      }
    >
      <div className="decision5">
        <strong>{stage}</strong>
        <p>
          <b>Status umur ekonomis:</b> {ageStatus}.<br />
          <b>Rekomendasi:</b> {advice}
        </p>
        <p>
          Puncak EAP {s.peak.y} sebesar Rp {money(s.peak.profit)} miliar/tahun.{" "}
          {s.peak.y === end
            ? "Tahun terakhir studi belum membuktikan titik balik. "
            : ""}
          Status umur dan keekonomian dinilai terpisah.
        </p>
      </div>
    </Panel>
  );
  if (compact) return overview;
  return (
    <div className="study">
      <div className="presets">
        <button aria-pressed={!simOn} onClick={() => toggle(false)}>
          Data dasar
        </button>
        <button
          disabled={!valid}
          aria-pressed={simOn}
          onClick={() => toggle(true)}
        >
          Simulasi • EAF {eaf}% / CF {cf}%
        </button>
        <button onClick={() => go(8)}>Ubah simulasi</button>
      </div>
      {overview}
      <Panel
        title="Status umur ekonomis dan acuan FS"
        sub={
          "SPLN K5.015:2023 §4.29 dan §6.2.2 • " +
          (simOn ? "simulasi mulai 2027" : "data dasar") +
          " • input tersimpan di browser"
        }
      >
        <div className="study-grid">
          {field("NPV FS (Rp miliar)", fs, setFS, "npv")}
          {field("IRR FS (%)", fs, setFS, "irr")}
          <label>
            Status umur ekonomis pada {year}
            <select
              value={fs["age" + year] || ""}
              onChange={(e) => setFS("age" + year, e.target.value)}
            >
              <option value="">Otomatis dari EAP</option>
              <option value="before">Belum tercapai</option>
              <option value="after">Sudah tercapai</option>
              <option value="unvalidated">Belum tervalidasi</option>
            </select>
          </label>
        </div>
        <p>
          NPV proyek Rp {money(s.netPV)} miliar • IRR {pct(s.irr)}.{" "}
          Status ekonomi dinilai {economicallyReady ? "memenuhi" : "belum memenuhi"}{" "}
          acuan FS: NPV {npvPass ? "memenuhi" : "belum memenuhi"}, IRR{" "}
          {irrPass ? "memenuhi" : "belum memenuhi"}.
        </p>
      </Panel>
      <Table
        title="Ketentuan status rekomendasi WLC"
        sub="Status berdasarkan hasil WLC, acuan FS dan posisi umur ekonomis"
        heads="Status|Makna|Tindak lanjut"
        colTypes={{ 0: "left", 1: "wrap", 2: "wrap" }}
        rows={[
          [
            "Business as Usual (BaU)",
            "NPV dan IRR memenuhi acuan FS serta umur ekonomis belum tercapai.",
            "Pertahankan operasi normal dan pemantauan kinerja.",
          ],
          [
            "Optimasi",
            "NPV atau IRR di bawah FS, tetapi aset masih berpotensi ekonomis.",
            "Optimalkan bahan bakar, EAF, CF dan biaya pemeliharaan.",
          ],
          [
            "Validasi Umur Ekonomis",
            "Status umur ekonomis belum dapat dipastikan dari EAP dan kajian aset.",
            "Validasi perhitungan EAP serta batas umur teknis.",
          ],
          [
            "Menunggu FS / IRR",
            "NPV atau IRR acuan studi kelayakan belum tersedia.",
            "Lengkapi dan konfirmasi dokumen studi kelayakan.",
          ],
          [
            "Kajian Perpanjangan Umur",
            "Umur telah tercapai dan tetap ada potensi manfaat life extension.",
            "Kaji overhaul, repowering terbatas dan pengendalian gangguan.",
          ],
          [
            "Kajian Relokasi",
            "Lokasi saat ini kurang ekonomis tetapi lokasi lain berpotensi layak.",
            "Simulasikan interkoneksi, pindah, commissioning dan kehilangan operasi.",
          ],
          [
            "Kajian Penghentian Operasi",
            "Aset tidak ekonomis dan opsi optimasi, life extension serta relokasi tidak layak.",
            "Kaji retirement, pelepasan aset dan pemulihan nilai sisa.",
          ],
        ]}
      />
      <Panel
        title="Perbandingan lokasi"
        sub={
          "Nilai kini pada akhir " +
          year +
          " dalam Rp miliar • " +
          mode +
          " • hingga " +
          end
        }
      >
        {year === end ? (
          <p>
            Tidak ada tahun proyeksi tersisa. Pilih tahun evaluasi lebih awal.
          </p>
        ) : (
          <>
            <div className="study-grid">
              {field(
                "NPV tujuan sebelum biaya pindah",
                move,
                setMove,
                "destination",
              )}
              {field("Nilai kini seluruh biaya pindah", move, setMove, "cost")}
              <label>
                Teknis dan kebutuhan sistem
                <select
                  value={move.tech || ""}
                  onChange={(e) => setMove("tech", e.target.value)}
                >
                  <option value="">Belum diverifikasi</option>
                  <option value="yes">Layak</option>
                  <option value="no">Tidak layak</option>
                </select>
              </label>
            </div>
            {value(move.cost) < 0 && (
              <p role="alert">Biaya pindah tidak boleh negatif.</p>
            )}
            <div className="study-grid stats5">
              <div>
                NPV lokasi saat ini<b>{fmt(keep)}</b>
              </div>
              <div>
                NPV tujuan bersih
                <b>{delta === null ? "—" : fmt(delta + keep)}</b>
              </div>
              <div>
                Selisih NPV<b>{fmt(delta)}</b>
              </div>
            </div>
            <p>
              Samakan tahun dasar, horizon dan WACC {fmt(s.disc)}%. Sertakan
              pembongkaran, angkut, pembangunan, interkoneksi, commissioning dan
              kehilangan operasi satu kali. Selisih positif mendukung studi
              relokasi jika umur sudah tercapai dan kelayakan teknis serta
              sistem terverifikasi. Perbandingan ini analisis tambahan, bukan
              persetujuan relokasi.
            </p>
          </>
        )}
      </Panel>
      <Table
        title="Rekomendasi per unit"
        sub={"Unit lain memakai data dasar • " + year + " • " + mode}
        heads="Unit|Tahun puncak|Intervensi|Rekomendasi"
        selected={s.unit}
        onPick={change}
        colTypes={{ 2: "left", 3: "wrap" }}
        rows={all.map((x) => {
          if (year < x.rows[0].y || year > x.rows.at(-1).y)
            return [
              x.unit,
              "—",
              "Di luar periode",
              "Pilih tahun dalam periode unit",
            ];
          if (simOn && x.unit === s.unit) x = s;
          const a = decision(
            x,
            year,
            read(fsKey(x.unit)),
            read(moveKey(x.unit, mode, year)),
          );
          return [x.unit, x.peak.y, a.stage, a.advice];
        })}
      />
      <p>
        Relokasi GT atau ST perlu kajian dampak pada siklus gabungan. Periksa
        juga hasil gabungan blok. Acuan FS dan konfirmasi umur mengikuti unit
        pada tab Kesesuaian SPLN. Nilai lokasi tujuan tersimpan terpisah menurut
        unit, skema dan tahun.
      </p>
    </div>
  );
}
