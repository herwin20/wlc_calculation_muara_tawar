import {inspect as inspect8} from "./audit8.cjs";
import {Markers8,Summary8,Report8} from "./Audit8";
import { useState, useMemo } from "react";
import { fmt, money } from "./Shared";
import { events, simulate } from "./analysis.cjs";
const teal = "var(--chart-revenue)",
  red = "var(--chart-cost)",
  blue = "var(--chart-profit)",
  purple = "var(--chart-reference)",
  gold = "var(--chart-after)";
const labels = [
  "Gabungan",
  "Pendapatan vs biaya",
  "Umur ekonomis",
  "Arus kas terdiskonto",
  "Sensitivitas",
];
const series = [
  ["revEAC", "Pendapatan", teal],
  ["costEAC", "Biaya", red],
  ["profit", "Laba", blue],
];
const cashLines = [
  ["netPV", "Proyek", teal],
  ["equityPV", "Ekuitas", blue],
];
function Sensitivity({ data, s, year, reval }) {
  const [step, stepTo] = useState(10),
    [cap, capTo] = useState(50);
  const bars = useMemo(
    () => simulate(data, s, reval, year, step, cap),
    [data, s, reval, year, step, cap],
  );
  const max = Math.max(
    0.001,
    ...bars.flatMap((b) => b.values.map((v) => Math.abs(v.delta))),
  );
  return (
    <div className="sensitivity">
      <div className="between">
        <div>
          <h2>Sensitivitas NPV proyek · {year}</h2>
          <small>
            NPV dasar Rp {money(s.netPV)} miliar · dampak dalam Rp miliar
          </small>
        </div>
        <div className="actions">
          {[
            ["CAPEX (Rp miliar)", cap, [10, 25, 50, 100, 250], capTo],
            ["Variasi", step, [1, 5, 10, 15, 20], stepTo],
          ].map(([t, val, opts, fn]) => (
            <label key={t}>
              {t}
              <select value={val} onChange={(e) => fn(+e.target.value)}>
                {opts.map((n) => (
                  <option key={n} value={n}>
                    ±{n}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>
      <p className="simulation-note">Simulasi saja • Data asli tetap</p>
      <div className="senrow small">
        <b>Input {year}</b>
        <span>Nilai uji</span>
        <div className="ends">
          <span>−{fmt(max, 3)}</span>
          <span>0</span>
          <span>+{fmt(max, 3)}</span>
        </div>
        <span>Δ NPV</span>
      </div>
      {bars.map((b) => (
        <div className="senrow" key={b.name}>
          <div>
            <b>{b.name}</b>
            <small>±{b.unit}</small>
          </div>
          <div>
            {b.values.map(({ input }, i) => (
              <div key={i}>
                {i ? "↑" : "↓"} {b.cost ? money(input) : fmt(input) + "%"}
              </div>
            ))}
          </div>
          <div>
            {b.values.map(({ delta }, i) => (
              <div key={i} className="track">
                <span
                  style={{
                    width: (Math.abs(delta) / max) * 50 + "%",
                    background: delta < 0 ? red : teal,
                    [delta < 0 ? "right" : "left"]: "50%",
                  }}
                />
              </div>
            ))}
          </div>
          <div>
            {b.values.map(({ delta }, i) => (
              <div key={i} style={{ color: delta < 0 ? red : teal }}>
                {delta > 0 ? "+" : ""}
                {fmt(delta, 3)}
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="help">
        Setiap uji mengubah satu input pada {year} dan menghitung ulang NPV
        {s.rows[0].y - 1}–{s.rows.at(-1).y} tanpa menyimpan. CAPEX dan
        pemeliharaan dalam Rp miliar. EAF dan NCF berubah dalam poin persentase
        (0–100), pemeliharaan secara relatif. CAPEX minimum nol.
      </p>
      <p className="help">
        NCF menyesuaikan produksi netto dan bruto untuk simulasi. Input biaya,
        volume BB dan pendapatan yang sudah terisi tetap dipakai. Rumus otomatis
        mengikuti perubahan. Dampak nol bisa terjadi karena input tetap atau
        batas nilai.
      </p>
    </div>
  );
}
export function Shift({title,before,after,end,startLabel="Awal → Simulasi"}){
  const diff=before&&after?after.at-before.at:null
  const desc=diff===null?(after?'Muncul dalam simulasi':before?'Tidak muncul dalam simulasi':'Belum teramati sampai '+end):
    Math.abs(diff)<1e-7?'Tidak bergeser':
    (Math.abs(diff)<.005?'<0,01':fmt(Math.abs(diff)))+' tahun lebih '+(diff<0?'awal':'lambat')
  return <div className="shift5">
    <small>{title} · {startLabel}</small>
    <b>{before?.year??'—'} → {after?.year??'—'}</b>
    <span>{desc}</span>
  </div>
}

export function Timeline({ s, year, pick: changeYear, tab, simulation, audit, change }) {
  const [inspect,inspectYear]=useState(null)
  const target=s.rows.find(a=>a.y===year)
  function pick(y){
    if(simulation) inspectYear(y<2027?y:null)
    if(!simulation||y>=2027) changeYear(y)
  }
  const [over, hover] = useState(null),
    [zoom, setZoom] = useState(false);
  const cash = tab === 3,
    life = tab === 2,
    pair = tab === 1;
  const now = Number(
    new Intl.DateTimeFormat("en", {
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).format(new Date()),
  );
  const { first, second, peak, cuts } = events(
    s.rows,
    cash ? "netPV" : "profit",
  );
  const lines = cash
    ? cashLines
    : life
      ? series.slice(2)
      : pair
        ? series.slice(0, 2)
        : series;
  const original=simulation?.original||[]
  const initial=simulation?events(original):null
  const visibleCuts=simulation?[...initial.cuts,...cuts].map(c=>Math.floor(c.at)-2):[]
  const focusStart=simulation?(simulation.axis?.focusStart??Math.max(s.rows[0].y,Math.min(year-1,2026,...visibleCuts))):s.rows[0].y+13
  const rows = zoom ? s.rows.filter((r) => r.y >= focusStart) : s.rows;
  const start = rows[0].y,
    end = rows.at(-1).y;
  const active = rows.find((r) => r.y === (over ?? (simulation && inspect >= start ? inspect : year))) || rows.at(-1);
  const originalRows=original.filter(a=>a.y>=start)
  const prior=originalRows.find(a=>a.y===active.y)
  const equal=(a,b)=>Math.abs(a.at-b.at)<1e-7&&Math.abs(a.level-b.level)<.001
  const vals = [...rows,...originalRows].flatMap((r) => lines.map(([k]) => r[k] / 1000));
  const bottom = Math.min(0, ...vals),
    top = Math.max(0, ...vals);
  const range = top - bottom || 1;
  const step = Math.pow(10, Math.floor(Math.log10(range / 5)));
  const tick = simulation?.axis?.tick ?? ([1, 2, 2.5, 5, 10].find((a) => a * step >= range / 5) || 10) * step;
  const low = simulation?.axis?.low ?? Math.floor(bottom / tick) * tick,
    high = simulation?.axis?.high ?? Math.max(low + tick, Math.ceil(top / tick) * tick);
  const ticks = Array.from(
    { length: Math.round((high - low) / tick) + 1 },
    (_, i) => low + i * tick,
  );
  const x = (v) => 85 + (900 * (v - start)) / (end - start),
    y = (v) => 54 + (206 * (high - v / 1000)) / (high - low);
  const base = pair ? "revEAC" : cash ? "netPV" : "profit";
  const marks = cuts
    .filter((c) => c.at >= start)
    .map((c) => ({
      at: c.at,
      caption: cash
        ? c === first
          ? "Balik modal"
          : c.touch
            ? "Nol"
            : c.up
              ? "Naik"
              : "Turun"
        : c === first
          ? "BEP 1"
          : c === second
            ? "BEP 2"
            : c.touch
              ? "Nol"
              : c.up
                ? "Naik"
                : "Turun",
      color: c.up ? teal : red,
      value: pair ? c.level : 0,
      year: c.year,
      level: c.level, cut: true,
    }));
  if (!cash && peak.y >= start)
    marks.push({
      at: peak.y,
      year: peak.y,
      caption: "Maks.",
      color: blue,
      value: peak[base],
    });
  if (now >= start && now <= end)
    marks.push({
      at: now,
      year: now,
      caption: "Kini",
      color: purple,
      value: s.rows.find((r) => r.y === now)[base],
    });
  if(initial){
    for(const [c,name] of [[first,'BEP 1'],[second,'BEP 2']]){
      if(!c||c.at<start)continue
      const m=marks.find(a=>a.cut&&a.at===c.at)
      if(m)m.caption=initial.cuts.some(a=>equal(a,c))?name:name+' S'
    }
    for(const c of initial.cuts){
      if(c.at<start||cuts.some(a=>equal(a,c)))continue
      marks.push({at:c.at,year:c.year,value:0,level:c.level,cut:true,original:true,
        caption:c===initial.first?'BEP 1 A':c===initial.second?'BEP 2 A':c.up?'Naik A':'Turun A',color:'var(--chart-reference)'})
    }
  }
  if(simulation?.investment){
    const d=simulation.investment
    const invest=rows.find(r=>r.y===d.year)
    if(invest)marks.push({at:d.year,year:d.year,caption:"CAPEX",color:"#995312",value:invest.costEAC})
    const benefit=rows.find(r=>r.y===d.start)
    if(benefit&&(+d.gain||+d.saving))marks.push({at:d.start,year:d.start,caption:"Manfaat",color:"#146481",value:benefit.profit})
  }
  const lanes = [];
  marks
    .sort((a, b) => a.at - b.at)
    .forEach((m) => {
      m.cx = Math.max(89, Math.min(951, x(m.at)));
      let lane = 0;
      while (lanes[lane] > m.cx - 98) lane++;
      lanes[lane] = m.cx;
      m.lane = lane;
    });
  const extra = simulation?.axis?.extra ?? Math.max(0, lanes.length - 2) * 22;
  const segments = rows.slice(1).flatMap((r, i) => {
    const prev = rows[i],
      a = prev[base],
      b = r[base],
      v = pair ? prev.costEAC : 0,
      w = pair ? r.costEAC : 0;
    const pts = [
      [prev.y, a, v],
      [r.y, b, w],
    ];
    if ((a - v) * (b - w) < 0) {
      const t = (a - v) / (a - v - (b - w)),
        z = a + t * (b - a);
      pts.splice(1, 0, [prev.y + t, z, z]);
    }
    return pts.slice(1).map(([j, h, k], idx) => {
      const [l, m, n] = pts[idx];
      return (
        <polygon
          key={l}
          points={[
            [x(l), y(m)],
            [x(j), y(h)],
            [x(j), y(k)],
            [x(l), y(n)],
          ]
            .map((p) => p.join(","))
            .join(" ")}
          fill={m + h >= n + k ? teal : red}
          opacity=".11"
        />
      );
    });
  });
  const cards = cash
    ? [
        [teal, "Balik modal proyek", first?.year ?? "Belum teramati"],
        [blue, "NPV proyek akhir", money(s.netPV) + " miliar"],
        [purple, "Tahun berjalan", now],
      ]
    : [
        [teal, "BEP 1", first?.year ?? "Belum teramati"],
        [red, "BEP 2", second?.year ?? "Belum teramati"],
        [
          blue,
          "Maximum profit",
          peak.y + " · " + money(peak.profit) + " miliar",
        ],
        [purple, "Tahun berjalan", now],
      ];
  return (
    <>
      <div className="between">
        <div>
          <h2>
            {
              [
                "Biaya dan pendapatan tahunan ekuivalen",
                "Pendapatan dan biaya ekuivalen",
                "Umur ekonomis · laba ekuivalen",
                "Arus kas kumulatif terdiskonto",
              ][tab]
            }
          </h2>
          <small>
            {s.unit} · Rp miliar
            {cash
              ? " · termasuk investasi " + (s.rows[0].y - 1)
              : " per tahun · sebelum pajak"}{" "}
            · Klik grafik untuk memilih tahun
          </small>
        </div>
        <button className="mini" onClick={() => setZoom(!zoom)}>
          {zoom ? "Tampilkan semua" : "Fokus " + focusStart + "–" + end}
        </button>
      </div>
      <div className="markbar">
        {cards.map(([color, k, v]) => (
          <button
            key={k}
            style={{ borderLeftColor: color }}
            disabled={
              !Number.isInteger(parseInt(v)) ||
              parseInt(v) < s.rows[0].y ||
              parseInt(v) > end ||
              k === "NPV proyek akhir"
            }
            onClick={() => {
              setZoom(false);
              pick(parseInt(v));
            }}
          >
            <small>{k}</small>
            <b>{v}</b>
          </button>
        ))}
      </div>
      {initial&&<>
        <div className="shiftGrid5">
          <Shift title="BEP 1" before={initial.first} after={first} end={end}/>
          <Shift title="BEP 2" before={initial.second} after={second} end={end}/>
        </div>
        <div className="legend5"><span><i/>Awal (A) · ◇</span><span><i/>Simulasi (S) · ●</span>
         <small>Kurva yang sama berimpit. Histori sampai 2026 tetap.</small></div>
      </>}
      <div className="readout">
        <b>{active.y}</b>
        {lines.map(([k, l, c]) => (
          <span key={k} style={{ color: c }}>
            {l} {prior&&<span>{money(prior[k])} → </span>}<b>{money(active[k])}</b>
          </span>
        ))}
        {pair && (
          <span>
            Selisih <b>{money(active.profit)}</b>
          </span>
        )}
      </div>
      <div className="plot">
        <svg
          role="img"
          aria-label={labels[tab] + " " + s.unit}
          viewBox={"0 " + -extra + " 1020 " + (297 + extra)}
          fontSize="12"
          fill="var(--muted)"
          onMouseLeave={() => hover(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <path
                d={"M85 " + y(t * 1000) + "H985"}
                stroke={
                  Math.abs(t) < 1e-8 ? "var(--plot-axis)" : "var(--plot-grid)"
                }
              />
              <text x="72" textAnchor="end" y={y(t * 1000) + 4}>
                {fmt(t, tick < 1 ? 3 : tick % 1 ? 1 : 0)}
              </text>
            </g>
          ))}
          {!cash && peak.y < end && (
            <rect
              x={x(Math.max(start, peak.y))}
              y="54"
              width={985 - x(Math.max(start, peak.y))}
              height="206"
              fill={gold}
              opacity=".09"
            />
          )}
          {segments}
          {initial&&lines.map(([k,l,color])=><polyline key={k} data-original={k}
            points={originalRows.filter(a=>a.y>=2026).map(a=>x(a.y)+','+y(a[k])).join(' ')}
            fill="none" stroke={color} opacity=".62" strokeWidth="3" strokeDasharray="1 5" strokeLinecap="round"/>)}
          {initial&&originalRows.some(a=>a.y===year)&&lines.map(([k,l,color])=>
            <rect key={k} width="8" height="8" x="-4" y="-4" fill="var(--surface)" stroke={color} strokeWidth="1.8"
             transform={'translate('+x(year)+' '+y(original.find(a=>a.y===year)[k])+') rotate(45)'}/>)}
          {lines.map(([k, l, color]) => (
            <g key={k}>
              {[0, 1].map((proj) => (
                <polyline
                  key={proj}
                  points={rows
                    .filter((r) => (proj ? r.y >= 2025 : r.y <= 2025))
                    .map((r) => x(r.y) + "," + y(r[k]))
                    .join(" ")}
                  fill="none"
                  stroke={color}
                  strokeWidth="2.5"
                  strokeDasharray={proj ? (simulation?"12 4":"6 4") : undefined}
                  strokeLinejoin="round"
                />
              ))}
              <circle
                cx={x(active.y)}
                cy={y(active[k])}
                r="4"
                fill={color}
                stroke="var(--surface)"
              />
            </g>
          ))}
          <path
            d={"M" + x(active.y) + " 54V260"}
            stroke="var(--plot-axis)"
            strokeDasharray="2 4"
          />
          {marks.map((m, i) => (
            <g key={i}>
              <path
                d={
                  "M" +
                  m.cx +
                  " " +
                  (21 + m.lane * 22 - extra) +
                  " L" +
                  x(m.at) +
                  " 51V" +
                  (m.cut ? y(m.value) : 260)
                }
                fill="none"
                stroke={m.color}
                strokeDasharray={m.cut ? "3 3" : "5 3"}
                opacity=".8"
              />
              <rect
                x={m.cx - 46}
                y={2 + m.lane * 22 - extra}
                width="92"
                height="19"
                rx="5"
                fill={m.color}
              />
              <text
                x={m.cx}
                y={15.5 + m.lane * 22 - extra}
                textAnchor="middle"
                fontSize="11"
                fill="white"
              >
                {m.caption} {m.year}
              </text>
              <circle
                cx={x(m.at)}
                cy={y(m.value)}
                r="4.5"
                fill={m.color}
                stroke="var(--surface)"
              />
            </g>
          ))}
          {simulation && marks.filter(m=>m.cut&&!m.original).map(m=>
            <g key={m.at} data-crossing={m.year}>
              <line x1={x(m.at)} x2={x(m.at)} y1={y(m.level)} y2={y(0)} stroke={m.color} strokeDasharray="3 4"/>
              <circle cx={x(m.at)} cy={y(m.level)} r="7" fill="var(--surface)" stroke={m.color} strokeWidth="2.5"/>
              <circle cx={x(m.at)} cy={y(m.level)} r="3" fill={m.color}/>
            </g>)}
          {initial&&initial.cuts.filter(c=>c.at>=start).map(c=>
            <g key={c.at} data-original-cross={c.year}>
             <path d={'M'+x(c.at)+' '+y(c.level)+'V'+y(0)} stroke="var(--chart-reference)" strokeDasharray="2 5"/>
             {[c.level,0].map((v,n)=><rect key={n} x="-7" y="-7" width="14" height="14"
               transform={'translate('+x(c.at)+' '+y(v)+') rotate(45)'} fill="none" stroke="var(--chart-reference)" strokeWidth="2"/>)}
            </g>)}
          {rows.map((r, i) => (
            <g key={r.y}>
              {(i === 0 || r.y === end || (r.y % 5 === 0 && end - r.y > 1)) && (
                <text x={x(r.y)} y="282" textAnchor="middle">
                  {r.y}
                </text>
              )}
              <rect
                x={x(r.y) - 450 / (end - start)}
                width={900 / (end - start)}
                y="46"
                height="237"
                fill="transparent"
                role="button"
                tabIndex={0}
                aria-label={`Pilih tahun ${r.y}`}
                onMouseEnter={() => hover(r.y)}
                onFocus={() => hover(r.y)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    pick(r.y);
                  }
                }}
                onClick={() => pick(r.y)}
              />
            </g>
          ))}
          {audit&&tab<3&&<Markers8 items={audit[s.unit].items} {...{rows,x,y,lines,pick,hover}}/>}
          {simulation && year>=start && <g>
            <circle cx={x(year)} cy={y(target.profit)} r="9" fill="none" stroke={blue} strokeWidth="2.5" pointerEvents="none"/>
            <circle data-drag={year} cx={x(year)} cy={y(target.profit)} r="14" fill="transparent"
              style={{touchAction:'none',cursor:'ns-resize'}}
              onPointerDown={e=>{hover(null);inspectYear(null);simulation.begin(e,{low,high,tick,extra,focusStart})}}
              onPointerMove={simulation.move} onPointerUp={simulation.finish} onPointerCancel={simulation.finish} onLostPointerCapture={simulation.finish}>
              <title>Tarik laba {year} ke garis nol</title>
            </circle></g>}
        </svg>
      </div>
      {audit&&tab<3&&<Report8 audit={audit} unit={s.unit} {...{year,pick,change}} show={v=>{setZoom(false);hover(null);pick(v)}}/>}
      {initial && <div className="cross4">
         {[[initial,'◇ Awal'],[{first,second,cuts},'● Simulasi']].map(([ev,name])=>
         <div key={name}><b>{name}</b>{ev.cuts.length?ev.cuts.map(c=>
           <button key={c.at} onClick={()=>{setZoom(false);pick(c.year)}}>
            {c===ev.first?'BEP 1':c===ev.second?'BEP 2':c.touch?'Sentuh nol':c.up?'Naik':'Turun'} · {c.year} · Rp{money(c.level)} miliar/tahun
           </button>):<span>Belum ada perpotongan hingga {end}</span>}</div>)}
      </div>}
      <div className="chartnote">
        <div>
          ━━ Historis s.d. 2025　┄┄ 2026 parsial dan proyeksi 2027–{end}　
          <span className="pos">■ Positif</span>　
          <span className="neg">■ Negatif</span>
          {!cash && peak.y < end && (
            <span style={{ color: gold }}>　■ Setelah puncak</span>
          )}
        </div>
        {simulation ? <p>Belah ketupat ungu menandai BEP awal dan lingkaran menandai BEP simulasi. Nilai pada titik ini adalah pendapatan yang sama dengan biaya. Pada titik yang sama, laba biru bernilai nol. Selisih waktu memakai interpolasi linear, sedangkan label menunjukkan tahun pengamatan. BEP 2 menandai peralihan ke rugi setelah puncak laba.</p> : cash ? (
          <p>
            Balik modal memakai akumulasi kas proyek setelah diskonto. BEP laba
            ekuivalen ditampilkan pada grafik umur ekonomis.
          </p>
        ) : (
          <>
            <p>
              BEP 1 menandai peralihan awal menuju laba. BEP 2 menandai
              peralihan pertama menuju rugi setelah puncak global. Perpotongan
              lain diberi label naik atau turun. Laba ekuivalen sebelum pajak
              sama untuk kedua skenario. Titik diestimasi secara linear dan
              label memakai tahun pengamatan berikutnya.
            </p>
            <b>
              {peak.profit < 0
                ? "Laba ekuivalen selalu negatif. Puncak adalah kerugian terkecil. "
                : ""}
              {peak.y === end
                ? "Puncak di batas studi. Umur optimal masih perlu diuji."
                : "Puncak model pada usia " +
                  (peak.y - s.rows[0].y + 1) +
                  " tahun sejak " +
                  (s.rows[0].y - 1) +
                  "."}
            </b>
          </>
        )}
        {!simulation && cuts.length > 0 && (
          <div className="cuts">
            Titik nol{" "}
            {cuts.map((c) => (
              <button
                className="mini"
                key={c.at}
                onClick={() => {
                  setZoom(false);
                  pick(c.year);
                }}
              >
                {c.touch ? "•" : c.up ? "↑" : "↓"}{" "}
                {Number.isInteger(c.at) ? c.at : c.from + "–" + c.to}
              </button>
            ))}
          </div>
        )}
        {zoom && year < start && (
          <p>
            Tahun pilihan {year} di luar tampilan. Grafik menampilkan nilai
            akhir.
          </p>
        )}
      </div>
    </>
  );
}
export default function Insights({ s, data, year, pick, mode, change }) {
  const [tab, select] = useState(0);
  const audit=useMemo(()=>inspect8(data,mode==="Skema 2"),[data,mode])
  const props = { s, data, year, pick, change, audit, reval: mode === "Skema 2", tab };
  return (
    <section className="panel insights">
      <div className="chartTabs">
        {labels.slice(0, s.combined ? 4 : 5).map((l, j) => (
          <button key={j} aria-pressed={tab === j} onClick={() => select(j)}>
            {l}
          </button>
        ))}
      </div>
      {tab<3&&<Summary8 entry={audit[s.unit]}/>}
      {tab === 4 ? <Sensitivity {...props} /> : <Timeline {...props} />}
    </section>
  );
}
