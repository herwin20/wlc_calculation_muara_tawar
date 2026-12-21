import { useState } from "react";
import { Cards, Panel, Table, fmt, money, pct } from "./Shared";
import { scenario, thresholds, decision, value, forward } from "./scenario.cjs";
const read = (k) => JSON.parse(localStorage.getItem(k) || "{}");
const fsKey = (u) => "WLC_FS_" + u;
const moveKey = (u, m, y) => "WLC_move_" + u + "_" + m + "_" + y;
const rate = (n) => (n == null ? "Tidak tercapai" : fmt(n) + "%");
const schemes = ["Non Reval", "Reval"];
function useSaved(key) {
  const obj = read(key);
  const [, refresh] = useState(0);
  return [
    obj,
    (k, v) => {
      if (k === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify({ ...obj, [k]: v }));
      refresh((n) => n + 1);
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
  const { eaf = "95", cf = "0" } = params,
    e = value(eaf),
    h = value(cf);
  const ok =
    Number.isFinite(e) && Number.isFinite(h) && h >= 0 && e <= 100 && h <= e;
  const end = s.rows.at(-1).y,
    start = 2027,
    rev = mode === "Skema 2";
  const sims = ok
    ? schemes.map((name, i) => {
        const x = scenario(data, s.unit, e, h, !!i, start);
        const limit = thresholds(data, s.unit, !!i, e, h, start);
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
        title={"Operasi " + start + "–" + end}
        sub="Asumsi konstan untuk semua tahun proyeksi. Data dasar tetap tersimpan."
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
          <Dial label="EAF" val={eaf} update={(v) => update("eaf", v)} />
          <Dial label="CF netto" val={cf} update={(v) => update("cf", v)} />
        </div>
        <div className="presets">
          {[0, 1, 5, 10, 25, 50, 75, 100].map((n) => (
            <button
              key={n}
              aria-pressed={h === n}
              onClick={() => update("cf", String(n))}
            >
              CF {n}%
            </button>
          ))}
        </div>
      </Panel>
      {!ok ? (
        <p role="alert" className="b5-note">
          Isi kedua nilai dalam rentang 0–100%. CF tidak boleh melebihi EAF.
        </p>
      ) : (
        <>
          <Cards
            items={[
              ["NPV lanjutan", fmt(active.pv), "Rp miliar • akhir 2026"],
              ["EAF minimum", rate(active.limit.eaf), "Pada CF " + rate(h)],
              ["CF minimum", rate(active.limit.cf), "Pada EAF " + rate(e)],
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
          <button onClick={() => go(9)}>Buka kajian dan pilih simulasi</button>
        </>
      )}
    </div>
  );
}
export function Relocation({ data, s, all, year, mode, go, change, compact }) {
  const [useSim, toggle] = useState(false);
  const { eaf = "95", cf = "0" } = read("WLC_scenario_" + s.unit);
  const valid = value(eaf) <= 100 && value(cf) >= 0 && value(cf) <= value(eaf);
  const simOn = useSim && valid;

  if (simOn)
    s = scenario(data, s.unit, value(eaf), value(cf), mode === "Skema 2");
  const [fs, setFS] = useSaved(fsKey(s.unit)),
    [move, setMove] = useSaved(moveKey(s.unit, mode, year));
  const { stage, advice, basis, delta, keep } = decision(s, year, fs, move);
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
      title={stage + " · " + s.unit}
      sub={basis + " • " + year + " • " + mode}
      action={
        <button onClick={() => go(compact ? 9 : 6)}>
          {compact ? "Kajian relokasi" : "Cek SPLN"}
        </button>
      }
    >
      <div className="decision5">
        <strong>{advice}</strong>
        <p>
          Puncak EAP {s.peak.y} sebesar Rp {money(s.peak.profit)} miliar/tahun.{" "}
          {s.peak.y === end
            ? "Tahun terakhir studi belum membuktikan titik balik. "
            : ""}
          NPV negatif atau CF rendah saja tidak menetapkan relokasi.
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
        title="Umur ekonomis dan studi kelayakan"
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
            Umur ekonomis pada {year}
            <select
              value={fs["age" + year] || ""}
              onChange={(e) => setFS("age" + year, e.target.value)}
            >
              <option value="">Otomatis dari EAP</option>
              <option value="before">Belum tercapai</option>
              <option value="after">Sudah tercapai</option>
            </select>
          </label>
        </div>
        <p>
          NPV proyek Rp {money(s.netPV)} miliar • IRR {pct(s.irr)}. Sebelum
          puncak, BaU memerlukan NPV dan IRR minimal sama dengan FS. Jika
          kurang, pilih optimasi. Saat umur tercapai, kaji pelepasan termasuk
          opsi relokasi.
        </p>
      </Panel>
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
