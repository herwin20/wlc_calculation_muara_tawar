import BreakEven, {Dictionary} from "./BreakEven";
import { Study, StatusUnit } from "./Study";
import Insights from "./Insight";
import { Cards, Table, Graph, fmt, money, pct } from "./Shared";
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
  go,
  mode,
}) {
  const unit = s.unit,
    idx = year - s.rows[0].y,
    r = s.rows[idx],
    p = s.peak;
  const view = s.combined || data;
  if (page === 11) return <Dictionary />;
  if (page === 10) return <BreakEven key={unit+mode} {...{data,s,year,pick,mode}} />;
  if (page === 8) return <Study {...{ data, s, year, mode, go }} />;
  if (page === 9)
    return <StatusUnit {...{ data, s, all, year, change, mode, go }} />;
  const raw = view.Tahunan.filter((a) => a[0] === unit),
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
        <Insights {...{ data, s, year, pick, mode, change }} />
        <Table
          title="Kinerja per unit dan blok"
          sub="Rp miliar • Basis 1996 untuk Blok 1–2, 2011 untuk Blok 5, 2021 untuk ST20. Jangan jumlahkan unit dengan bloknya."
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
        <p className="help">{warnings}</p>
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
        <p className="help">{row(year)[26]}</p>
        <Table
          title="Data operasi dan biaya"
          sub={
            s.combined
              ? "Gabungan • Rp miliar"
              : "Klik baris untuk mengedit · Rp miliar"
          }
          heads="Tahun|OH|NCF %|EAF %|Netto MWh|CAPEX|Pendapatan|Beban|EBITDA"
          selected={year}
          onPick={(y) => {
            pick(y);
            edit();
          }}
          rows={s.rows.map((x) => [
            x.y,
            row(x.y)[2],
            fmt(x.ncf),
            fmt(x.eaf),
            fmt(x.net, 0),
            row(x.y)[9] === "" ? "—" : money(x.capex),
            money(x.revenue),
            money(x.expense),
            money(x.ebitda),
          ])}
        />
        <p className="help">{warnings}</p>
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
            money(x.rows.find((r) => r.y === year)?.nbv),
            money(y.rows.find((r) => r.y === year)?.nbv),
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
            {view.Parameter.find((x) => x[0] === unit).map((v, k) =>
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
    const peers = all.filter(
        (x) => x.rows[0].y === s.rows[0].y && !!x.combined === !!s.combined,
      ),
      v = assess(s, peers),
      other = assess(s === a ? b : a, [a, b]),
      impact = b.netPV - a.netPV;
    return (
      <>
        <StatusUnit compact {...{ data, s, all, year, change, mode, go }} />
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
              <span className={"tag " + (v.pass ? "" : "review")}>
                {v.status}
              </span>
            </div>
            <p>
              {s.combined
                ? "Blok gabungan • tidak diperingkat bersama unit."
                : "Peringkat NPV " +
                  v.npvRank +
                  " dari " +
                  peers.length +
                  " unit dengan tahun dasar sama. Peringkat IRR " +
                  (v.irrRank ?? "—")}
            </p>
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
              {p.y === s.rows.at(-1).y
                ? "Puncak berada di batas studi. Umur optimal belum pasti."
                : "Laba ekuivalen " +
                  s.rows.at(-1).y +
                  " sebesar Rp " +
                  money(s.rows.at(-1).profit) +
                  " miliar."}
            </p>
          </article>
          <article className="panel pad">
            <h2>Rekomendasi untuk {unit}</h2>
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
          title="Kelayakan per unit dan blok"
          sub="Kriteria internal menggunakan NPV positif dan IRR di atas WACC. Lihat tab SPLN untuk pembanding FS."
          heads="Unit|NPV (Rp miliar)|IRR|WACC|Puncak laba|Kesimpulan"
          selected={unit}
          onPick={change}
          rows={all
            .slice()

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
          sub="Rp miliar"
          heads="Tahun|CAPEX|FCF proyek|EAF %|Catatan"
          selected={year}
          onPick={pick}
          rows={v.biggest.map((x) => [
            x.y,
            money(x.capex),
            money(x.fcf),
            fmt(x.eaf),
            row(x.y)[26],
          ])}
        />
      </>
    );
  }
  if (page === 6) return <Spln key={unit} {...{ data: view, s, year, mode }} />;
  return (
    <article className="panel pad">
      <h2>Data dan perhitungan</h2>
      <p>
        Pilih unit dan tahun lalu klik Edit. Nominal tahunan dalam Rp juta,
        persentase diisi 25 untuk 25%. Nol berbeda dari kosong. Parameter
        berlaku sepanjang periode. Kedua skenario berbagi data tahunan. Skema 2
        memakai nilai buku dan penyusutan aktual jika tersedia. Non Reval
        memakai garis lurus.
      </p>
      <p>
        Data dasar WLC rev2.6 memakai investasi awal 1996 dan alokasi historis
        per GT. Operasi 2026 sampai November, biaya common memakai prognosa.
        Proyeksi RJPU sampai 2032 dilanjutkan dengan rata-rata lima tahun bila
        NCF dan EAF kosong.
      </p>
      <h2>Blok 5 dan simulasi</h2>
      <p>
        Blok 1 mencakup GT11–13 dan ST14. Blok 2 mencakup GT21–22 dan ST20 mulai
        2022. Horizon kedua blok mengikuti GT hingga 2036. GT51 dan ST58
        beroperasi dalam model 2012–2051 dengan investasi awal 2011. Blok 5
        menggabungkan keduanya tanpa menambah unit fisik. Jangan jumlahkan
        kembali ketiga baris. NPV antarperiode memakai tahun dasar berbeda.
        Angka sebelum 2023 memakai alokasi dari blok. Kolom kosong pemeliharaan
        2022 dihitung nol. Validasi biaya dan pembayaran kapasitas sebelum
        memakai hasil.
      </p>
      <h2>Penyimpanan</h2>
      <p>
        Data lokal dan Google Sheets terpisah. Muat ulang setelah perubahan di
        luar aplikasi. CSV berisi hasil unit dan skenario aktif. Acuan FS hanya
        disimpan di browser. Konfirmasi umur per tahun perlu ditinjau kembali
        jika asumsi berubah.
      </p>
    </article>
  );
}
