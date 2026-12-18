import { useState, useMemo, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { run, validate, units } from "../ui/model";
import seed from "../data/seed.json";
import "../ui/client";
import { paths } from "./labels";
import Editor from "./Editor";
import Pages from "./Pages";

const titles = [
  "Ringkasan",
  "Data tahunan",
  "Arus kas",
  "Perbandingan",
  "Parameter",
  "Kesimpulan & Rekomendasi",
  "Kesesuaian SPLN",
  "Panduan",
];

const icons = [
  ...paths.slice(0, 6),
  "M12 2l9 4v6q-1 7-9 10-8-3-9-10V6zM8 12l3 3 5-6",
  paths[6],
];

const key = "WLC_MT_26_local",
  modes = ["Non Reval", "Skema 2"];

function App() {
  const [data, setData] = useState(seed),
    [page, go] = useState(0),
    [unit, change] = useState("GT11"),
    [year, pick] = useState(2027),
    [m, setMode] = useState(0);
  const [connected, connect] = useState(false),
    [busy, lock] = useState(true),
    [editing, edit] = useState(false),
    [notice, note] = useState(""),
    [toast, tell] = useState("");

  const pairs = useMemo(
    () => units.map((u) => [run(data, u), run(data, u, true)]),
    [data],
  );
  const all = pairs.map((pair) => pair[m]),
    s = all.find((x) => x.unit === unit),
    mode = modes[m];
  const par = page === 4,
    tab = par ? "Parameter" : "Tahunan",
    index = data[tab].findIndex((r) => r[0] === unit && (par || r[1] === year)),
    before = data[tab][index];

  async function load() {
    lock(true);
    try {
      const res = await window.sheets.load();
      connect(!!res.data);
      note(res.error ? "Mode lokal terpisah. " + res.error : "");
      setData(
        validate(
          res.data || JSON.parse(localStorage.getItem(key)) || seed,
          seed,
        ),
      );
    } catch (e) {
      note(e.message);
    } finally {
      lock(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function save(after) {
    const next = structuredClone(data);
    next[tab][index] = after;
    validate(next, seed);
    lock(true);
    try {
      if (connected) {
        const res = await window.sheets.save({ tab, before, after });
        if (res.error) throw Error(res.error);
        setData(validate(res.data, seed));
      } else {
        localStorage.setItem(key, JSON.stringify(next));
        setData(next);
      }
      edit(false);
      tell(
        unit +
          " tersimpan " +
          (connected ? "di Google Sheets" : "secara lokal"),
      );
      setTimeout(() => tell(""), 2800);
    } finally {
      lock(false);
    }
  }

  function csv() {
    const lines = [
      Object.keys(s.rows[0]).join(";"),
      ...s.rows.map((x) =>
        Object.values(x)
          .map((v) => String(v ?? "").replace(".", ","))
          .join(";"),
      ),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF" + lines.join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
    );
    a.download = unit + "_" + mode + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }

  return (
    <>
      <aside>
        <div className="brand">
          <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="19" fill="#5ee1cf" />
            <path fill="#0e2834" d="M23 3 8 23h10l-2 14 16-21H21Z" />
          </svg>
          <div>
            <div className="brand-title">WLC</div>
            <span>Muara Tawar</span>
          </div>
        </div>
        <nav aria-label="Menu utama">
          {titles.map((name, i) => (
            <button
              key={name}
              data-page={i}
              className={page === i ? "active" : ""}
              aria-current={page === i ? "page" : undefined}
              onClick={() => {
                go(i);
                window.scrollTo(0, 0);
              }}
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={icons[i]} />
              </svg>
              <span>{name}</span>
            </button>
          ))}
        </nav>
        <div className="lower">
          <div id="status" className={connected ? "ok" : ""}>
            {busy ? "Memproses…" : connected ? "Google Sheets" : "Mode lokal"}
          </div>
          <button
            disabled={busy}
            onClick={load}
            title="Muat ulang data"
            aria-label="Muat ulang data"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              stroke="currentColor"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <path d="M21 3v6h-6" />
            </svg>
            <span className="btn-label">Muat ulang</span>
          </button>
          <div className="version">UP Muara Tawar · v1.3</div>
        </div>
      </aside>
      <main>
        <header className="page-header">
          <div>
            <div className="eyebrow">
              {page === 6
                ? "SPLN K5.015:2023 · Umur Ekonomis"
                : "Whole Life Cost · 1997 – 2036"}
            </div>
            <h1>{titles[page]}</h1>
          </div>
          <div className="actions">
            <button onClick={csv}>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
              Ekspor CSV
            </button>
            <button
              id="edit"
              className="primary"
              disabled={busy}
              onClick={() => edit(true)}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
              Edit {par ? "parameter" : year}
            </button>
          </div>
        </header>
        <div id="filters">
          <div className="filter-group">
            <label htmlFor="unit">
              Unit
              <select
                id="unit"
                value={unit}
                onChange={(e) => change(e.target.value)}
              >
                {units.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </label>
            <label htmlFor="year">
              Tahun
              <select
                id="year"
                value={year}
                onChange={(e) => pick(+e.target.value)}
              >
                {s.rows.map((x) => (
                  <option key={x.y}>{x.y}</option>
                ))}
              </select>
            </label>
          </div>
          <div id="modes" role="group" aria-label="Skenario perhitungan">
            {modes.map((name, j) => (
              <button
                key={name}
                className={m === j ? "selected" : ""}
                data-mode={j}
                aria-pressed={m === j}
                onClick={() => setMode(j)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        {notice && (
          <div id="notice" role="status">
            {notice}
          </div>
        )}
        <Pages
          {...{ data, all, pairs, s, page, year, pick, change, mode }}
          edit={() => !busy && edit(true)}
        />
      </main>
      {editing && (
        <Editor
          {...{ before, par, busy }}
          values={pairs[units.indexOf(unit)][1].rows[year - 1997]}
          onSave={save}
          close={() => edit(false)}
        />
      )}
      {toast && (
        <div id="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
