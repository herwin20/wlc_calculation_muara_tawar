import { useState } from "react";
import { decision as recommend } from "./scenario.cjs";
import inspect from "./spln.cjs";
import { Cards, Panel, money, pct, fmt } from "./Shared";

export default function Spln({ data, s, year, mode }) {
  const key = "WLC_FS_" + s.unit;
  const [fs, set] = useState(() =>
    JSON.parse(localStorage.getItem(key) || "{}"),
  );
  const [filter, choose] = useState("Semua");

  const update = (name, value) => {
    const next = { ...fs, [name]: value };
    localStorage.setItem(key, JSON.stringify(next));
    set(next);
  };

  const ageKey = "age" + year;
  const age = fs[ageKey];
  const auto = recommend(
    s,
    year,
    fs,
    JSON.parse(
      localStorage.getItem("WLC_move_" + s.unit + "_" + mode + "_" + year) ||
        "{}",
    ),
  );
  const { rows, decision, predicted, result, n, i } = inspect(
    s,
    data,
    {
      ...fs,
      age:
        age ||
        (auto.basis === "Indikasi model"
          ? year >= s.peak.y
            ? "after"
            : "before"
          : undefined),
    },
    year,
  );
  const states = ["Semua", "Teruji", "Belum lengkap", "Perlu verifikasi"];
  const matching = (t) => rows.filter((r) => t === "Semua" || r.status === t);
  const delta = (a, b) =>
    Number.isFinite(a) && Number.isFinite(b) ? fmt(a - b) : "—";

  function download() {
    const list = [
      [
        "GT",
        "Tahun",
        "Skenario",
        "SPLN K5.015:2023",
        "Aspek",
        "Status",
        "Keterangan",
      ],
      ...rows.map((r) => [
        s.unit,
        year,
        mode,
        r.ref,
        r.title,
        r.status,
        r.detail,
      ]),
    ];
    const content = list
      .map((row) =>
        row.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(";"),
      )
      .join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8" }),
    );
    link.download = "SPLN_" + s.unit + "_" + year + "_" + mode + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <div className="audit">
      <div className="info">
        SPLN K5.015:2023 · Level pembangkit, diterapkan per unit. Pemeriksaan
        internal atas sebagian butir. Konfirmasikan batas aset dan bukti teknis
        sebelum menyatakan kesesuaian.
      </div>
      <Cards
        items={[
          [s.unit + " · " + mode, decision, "Indikasi intervensi • §6.2.2"],
          ["Puncak laba model", s.peak.y, predicted + " · " + year],
          [
            "NPV proyek",
            money(s.netPV),
            "Selisih FS " + delta(s.netPV / 1000, n) + " miliar",
          ],
          [
            "IRR proyek",
            pct(s.irr),
            "Selisih FS " +
              delta(s.irr == null ? null : 100 * s.irr, i) +
              " poin %",
          ],
        ]}
      />
      <section className="panel pad">
        <h2>Acuan studi kelayakan · {s.unit}</h2>
        <p className="sub">
          Gunakan FS dengan tahun dasar dan cakupan investasi yang sama. Acuan
          disimpan di browser per unit untuk kedua skenario. Status umur berlaku
          untuk tahun {year}.
        </p>
        <div className="refs">
          {[
            ["npv", "NPV FS (Rp miliar)"],
            ["irr", "IRR FS (%)"],
            ["ref", "Referensi dokumen FS"],
          ].map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                value={fs[k] || ""}
                onChange={(e) => update(k, e.target.value)}
                placeholder={k === "ref" ? "Nomor / revisi" : "Belum diisi"}
                aria-invalid={
                  k !== "ref" &&
                  !!fs[k] &&
                  !Number.isFinite(k === "npv" ? n : i)
                }
              />
            </label>
          ))}
          <label>
            Umur ekonomis · {year}
            <select
              value={age || ""}
              onChange={(e) => update(ageKey, e.target.value)}
            >
              <option value="">Otomatis dari EAP</option>
              <option value="before">Belum tercapai</option>
              <option value="after">Sudah tercapai</option>
              <option value="unvalidated">Belum tervalidasi</option>
            </select>
          </label>
        </div>
        <p className="note">
          {auto.basis} • {auto.advice}.{" "}
          {decision === "Kajian pelepasan" ? (
            "Tinjau opsi relokasi atau pelepasan bersama tim teknis. Konfirmasi ini tidak langsung memerintahkan penghentian unit."
          ) : (
            <>
              Jika umur ekonomis belum tercapai, hasil perbandingan adalah{" "}
              <b>{result}</b>. BaU memerlukan NPV dan IRR minimal sama dengan
              FS. Jika salah satunya lebih rendah, kaji optimasi bahan bakar,
              operasi, dan pemeliharaan.
            </>
          )}
        </p>
        {age &&
          ((age === "after" && year < s.peak.y) ||
            (age === "before" && year >= s.peak.y)) && (
            <p className="neg">
              Konfirmasi umur berbeda dari posisi puncak model. Periksa dasar
              kajian.
            </p>
          )}
      </section>
      <Panel
        title={"Matriks kesesuaian · " + s.unit}
        sub="Teruji hanya berarti pemeriksaan matematis pada baris tersebut berhasil. Jumlah butir tidak menunjukkan persentase kepatuhan."
        action={
          <button className="mini" onClick={download}>
            Unduh matriks CSV
          </button>
        }
      >
        <div className="pad" style={{ paddingTop: "4px" }}>
          <div className="chips" role="tablist" aria-label="Filter status">
            {states.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={filter === t}
                className={filter === t ? "primary" : ""}
                onClick={() => choose(t)}
              >
                {t} · {matching(t).length}
              </button>
            ))}
          </div>
          {matching(filter).map((r) => (
            <div className="criterion" key={r.title}>
              <div>
                <div className="eyebrow">§ {r.ref}</div>
                <b>{r.title}</b>
              </div>
              <span
                className={
                  "tag " +
                  (r.status === "Teruji"
                    ? ""
                    : r.status === "Belum lengkap"
                      ? "review"
                      : "pending")
                }
              >
                {r.status}
              </span>
              <div>{r.detail}</div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
