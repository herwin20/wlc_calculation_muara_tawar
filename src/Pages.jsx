import { Cards, Table, Graph, InfoIcon, fmt, money, pct } from "./Shared";
import { paramLabels } from "./labels";
import assess from "../ui/review";
import Spln from "./Spln";

export default function Pages({
  data,
  all,
  pairs,
  s,
  page,
  year,
  pick,
  change,
  edit,
  mode,
}) {
  const unit = s.unit,
    idx = year - 1997,
    r = s.rows[idx],
    p = s.peak;
  const raw = data.Tahunan.filter((a) => a[0] === unit),
    row = (y) => raw.find((a) => a[1] === y);
  const [cap, rot, eaf] = [9, 3, 4].map(
    (k) =>
      raw.filter((a) => a[1] >= (k === 9 ? 2027 : 2033) && a[k] === "").length,
  );
  const warnings =
    cap +
    " tahun CAPEX proyeksi kosong dihitung nol. NCF memakai estimasi untuk " +
    rot +
    " tahun dan EAF untuk " +
    eaf +
    " tahun sejak 2033.";
  const [a, b] = pairs.find(([x]) => x.unit === unit);
  const chart = { rows: s.rows, year, pick };
  const summary = [
    ["NPV proyek", money(s.netPV), "Rp miliar · " + mode],
    ["IRR proyek", pct(s.irr), "WACC " + fmt(s.disc) + "%"],
    ["NPV ekuitas", money(s.equityPV), "Rp miliar · IRR " + pct(s.irrEq)],
    ["Puncak laba ekuivalen", p.y, "Rp " + money(p.profit) + " miliar / tahun"],
  ];

  if (page === 0)
    return (
      <>
        <Cards items={summary} />
        <Graph
          {...chart}
          series={[
            ["revEAC", "Pendapatan"],
            ["costEAC", "Biaya"],
            ["profit", "Laba"],
          ]}
          title="Biaya dan pendapatan tahunan ekuivalen"
        />
        <Table
          title="Kinerja lima unit"
          sub="Klik baris untuk memilih unit · Rp miliar"
          heads="Unit|NPV proyek|IRR proyek|NPV ekuitas|IRR ekuitas|Tahun puncak|Laba puncak"
          rows={all.map((x) => [
            x.unit,
            money(x.netPV),
            pct(x.irr),
            money(x.equityPV),
            pct(x.irrEq),
            x.peak.y,
            money(x.peak.profit),
          ])}
          selected={unit}
          onPick={change}
        />
        <p className="help">
          <InfoIcon />
          <span>{warnings}</span>
        </p>
      </>
    );

  if (page === 1)
    return (
      <>
        <Cards
          items={[
            [year + " · Netto", fmt(r.net, 0), "MWh"],
            ["NCF", fmt(r.ncf) + "%", "EAF " + fmt(r.eaf) + "%"],
            [
              "CAPEX",
              money(r.capex),
              row(year)[9] === "" ? "Belum diisi" : "Rp miliar",
            ],
            ["Laba bersih", money(r.eat), "Rp miliar"],
          ]}
        />
        {row(year)[26] && (
          <p className="help">
            <InfoIcon />
            <span>
              <b>Catatan {year}:</b> {row(year)[26]}
            </span>
          </p>
        )}
        <Table
          title="Data operasi dan biaya"
          sub="Klik baris untuk mengedit · Rp miliar"
          heads="Tahun|OH|NCF %|EAF %|Netto MWh|CAPEX|Pendapatan|Beban|EBITDA"
          colTypes={{ 1: "center" }}
          selected={year}
          onPick={(y) => {
            pick(y);
            edit();
          }}
          rows={s.rows.map((x) => [
            x.y,
            row(x.y)[2] || "—",
            fmt(x.ncf),
            fmt(x.eaf),
            fmt(x.net, 0),
            row(x.y)[9] === "" ? "—" : money(x.capex),
            money(x.revenue),
            money(x.expense),
            money(x.ebitda),
          ])}
        />
        <p className="help">
          <InfoIcon />
          <span>{warnings}</span>
        </p>
      </>
    );

  if (page === 2)
    return (
      <>
        <Cards
          items={["ebitda", "nbv", "fcf", "fcfe"].map((k, i) => [
            ["EBITDA", "Nilai buku", "FCF proyek", "FCF ekuitas"][i],
            money(r[k]),
            "Rp miliar · " + year,
          ])}
        />
        <Graph
          {...chart}
          series={[
            ["netPV", "Kas proyek"],
            ["equityPV", "Kas ekuitas"],
          ]}
          title="Akumulasi arus kas terdiskonto"
        />
        <Table
          title={"Arus kas " + unit}
          sub="Rp miliar"
          heads="Tahun|EBITDA|Depresiasi|Bunga|Pajak|EAT|FCF proyek|FCF ekuitas"
          selected={year}
          onPick={pick}
          rows={s.rows.map((x) => [
            x.y,
            ...["ebitda", "dep", "int", "taxes", "eat", "fcf", "fcfe"].map(
              (k) => money(x[k]),
            ),
          ])}
        />
      </>
    );

  if (page === 3)
    return (
      <>
        <Table
          title="Pengaruh revaluasi"
          sub={"NBV " + year + " dan NPV seluruh periode · Rp miliar"}
          heads="Unit|NBV dasar|NBV skema 2|NPV dasar|NPV skema 2|Selisih NPV|IRR dasar|IRR skema 2"
          selected={unit}
          onPick={change}
          rows={pairs.map(([x, y]) => [
            x.unit,
            money(x.rows[idx].nbv),
            money(y.rows[idx].nbv),
            money(x.netPV),
            money(y.netPV),
            money(y.netPV - x.netPV),
            pct(x.irr),
            pct(y.irr),
          ])}
        />
        <Graph
          {...chart}
          rows={a.rows.map((x, j) => ({ y: x.y, v: x.nbv, w: b.rows[j].nbv }))}
          series={[
            ["v", "Non Reval"],
            ["w", "Skema 2"],
          ]}
          title={"Nilai buku " + unit}
        />
      </>
    );

  if (page === 4)
    return (
      <div className="twocol">
        {["Operasi & tarif", "Pendanaan & asumsi"].map((name, j) => (
          <section key={name} className="panel pad">
            <h2>{name}</h2>
            {data.Parameter.find((x) => x[0] === unit).map((v, k) =>
              k > 0 && Number(k === 1 || k >= 11) === j ? (
                <div key={k} className="line">
                  <span>{paramLabels[k]}</span>
                  <b>{fmt(v, k === 4 || k === 5 ? 9 : 2)}</b>
                </div>
              ) : null,
            )}
          </section>
        ))}
      </div>
    );

  if (page === 5) {
    const v = assess(s, all),
      other = assess(s === a ? b : a, [a, b]),
      impact = b.netPV - a.netPV;
    return (
      <>
        <Cards
          items={[
            summary[0],
            summary[1],
            summary[3],
            [
              "Arus kas " + year,
              money(r.fcf),
              "Rp miliar · CAPEX " + money(r.capex),
            ],
          ]}
        />
        <div className="twocol report">
          <article className="panel pad">
            <div className="between">
              <h2>
                {unit} · {mode}
              </h2>
              <span
                className={
                  "tag " +
                  (v.pass
                    ? ""
                    : v.status === "IRR belum tersedia"
                      ? "pending"
                      : "review")
                }
              >
                {v.status}
              </span>
            </div>
            <div className="report-metrics">
              <span className="report-pill">
                Peringkat NPV: <b>{v.npvRank} / 5</b>
              </span>
              <span className="report-pill">
                Peringkat IRR: <b>{v.irrRank ?? "—"}</b>
              </span>
            </div>
            <p>
              {v.margin == null
                ? "IRR belum ditemukan."
                : "Selisih IRR terhadap WACC sebesar " +
                  fmt(v.margin) +
                  " poin persentase."}{" "}
              Selisih NPV Skema 2 terhadap Non Reval sebesar Rp {money(impact)}{" "}
              miliar. Status {other.status === v.status ? "sama" : "berbeda"}{" "}
              antar skenario.
            </p>
            <p>
              Puncak laba ekuivalen pada {p.y}.{" "}
              {p.profit < 0 ? "Laba ekuivalen tetap negatif. " : ""}
              {p.y === 2036
                ? "Puncak berada di batas studi. Umur optimal belum pasti."
                : "Laba ekuivalen 2036 sebesar Rp " +
                  money(s.rows.at(-1).profit) +
                  " miliar."}
            </p>
          </article>
          <article className="panel pad">
            <div className="between">
              <h2>Rekomendasi untuk {unit}</h2>
            </div>
            <ol>
              {v.actions.map((t) => (
                <li key={t}>{t}</li>
              ))}
              {r.fcf < 0 && (
                <li>
                  Periksa defisit arus kas tahun {year} dan kebutuhan investasi.
                </li>
              )}
              {cap + rot + eaf > 0 && <li>{warnings}</li>}
            </ol>
          </article>
        </div>
        <Table
          title="Kelayakan lima GT"
          sub="Kriteria internal menggunakan NPV positif dan IRR di atas WACC. Lihat tab SPLN untuk pembanding FS."
          heads="Unit|NPV (Rp miliar)|IRR|WACC|Puncak laba|Kesimpulan"
          colTypes={{ 5: "status" }}
          selected={unit}
          onPick={change}
          rows={all
            .slice()
            .sort((x, y) => y.netPV - x.netPV)
            .map((x) => [
              x.unit,
              money(x.netPV),
              pct(x.irr),
              fmt(x.disc) + "%",
              x.peak.y,
              assess(x, all).status,
            ])}
        />
        <Table
          title="CAPEX terbesar"
          sub="Rp miliar · Klik baris untuk menyorot tahun"
          heads="Tahun|CAPEX|FCF proyek|EAF %|Catatan"
          colTypes={{ 4: "wrap" }}
          selected={year}
          onPick={pick}
          rows={v.biggest.map((x) => [
            x.y,
            money(x.capex),
            money(x.fcf),
            fmt(x.eaf),
            row(x.y)[26] || "—",
          ])}
        />
      </>
    );
  }

  if (page === 6) return <Spln key={unit} {...{ data, s, year, mode }} />;

  return (
    <div className="guide-grid">
      <article className="panel pad">
        <h2>Data dan perhitungan</h2>
        <p>
          Pilih unit dan tahun lalu klik Edit. Nominal tahunan dalam Rp juta,
          persentase diisi 25 untuk 25%. Nol berbeda dari kosong. Parameter
          berlaku sepanjang periode. Kedua skenario berbagi data tahunan. Skema
          2 memakai nilai buku dan penyusutan aktual jika tersedia. Non Reval
          memakai garis lurus.
        </p>
        <p>
          Data dasar WLC rev2.6 memakai investasi awal 1996 dan alokasi historis
          per GT. Operasi 2026 sampai November, biaya common memakai prognosa.
          Proyeksi RJPU sampai 2032 dilanjutkan dengan rata-rata lima tahun bila
          NCF dan EAF kosong.
        </p>
      </article>
      <article className="panel pad">
        <h2>Penyimpanan</h2>
        <p>
          Data lokal dan Google Sheets terpisah. Muat ulang setelah perubahan di
          luar aplikasi. CSV berisi hasil unit dan skenario aktif. Acuan FS
          hanya disimpan di browser. Konfirmasi umur per tahun perlu ditinjau
          kembali jika asumsi berubah.
        </p>
      </article>
    </div>
  );
}
