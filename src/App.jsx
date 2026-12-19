import "@fontsource-variable/plus-jakarta-sans/wght.css";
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
const remote =
  location.protocol !== "file:" &&
  !["127.0.0.1", "localhost", "[::1]"].includes(location.hostname);

function PasswordBox({ challenge, finish }) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const saving = challenge.action !== "verify";
  useEffect(() => {
    document.getElementById("wlc-auth").showModal();
  }, []);
  async function confirm(e) {
    e.preventDefault();
    if (pending) return;
    const input = e.currentTarget.elements.password;
    const password = input.value;
    input.value = "";
    setPending(true);
    setMessage("");
    try {
      const result = await window.sheets.save({ ...challenge, password });
      if (result?.error || !(saving ? result?.data : result?.verified)) {
        setMessage(result?.error || "Permintaan gagal. Coba lagi.");
        return;
      }
      finish(result);
    } catch {
      setMessage("Koneksi gagal. Coba lagi.");
    } finally {
      setPending(false);
      requestAnimationFrame(() => input.focus());
    }
  }
  return (
    <dialog
      id="wlc-auth"
      aria-labelledby="wlc-title"
      style={{
        position: "fixed",
        inset: 0,
        margin: "auto",
        width: "min(390px,92vw)",
        height: "fit-content",
        padding: 24,
        borderRadius: 16,
        color: "#10334f",
        boxShadow: "0 15px 55px #001a3640",
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) finish(null);
      }}
    >
      <form
        onSubmit={confirm}
        style={{ display: "grid", height: "auto", gap: 15 }}
      >
        <h2 id="wlc-title" style={{ fontSize: 20, margin: 0 }}>
          {saving ? "Simpan perubahan" : "Buka editor"}
        </h2>
        <label style={{ display: "grid", gap: 8 }}>
          Password WLC
          <input
            type="password"
            name="password"
            required
            autoFocus
            autoComplete="off"
            disabled={pending}
            style={{
              width: "100%",
              padding: 10,
              fontSize: 16,
              border: "1px solid #94aabb",
              borderRadius: 7,
            }}
          />
        </label>
        {message && (
          <div role="alert" style={{ color: "#ae283b" }}>
            {message}
          </div>
        )}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button type="button" disabled={pending} onClick={() => finish(null)}>
            Batal
          </button>
          <button type="submit" className="primary" disabled={pending}>
            {pending ? "Memproses…" : saving ? "Simpan" : "Lanjut"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function App() {
  const [challenge, setChallenge] = useState(null);
  function authorize(payload) {
    return new Promise((resolve) => setChallenge({ payload, resolve }));
  }
  async function startEdit() {
    if (busy || challenge) return;
    if (remote && !connected) {
      note("Edit terkunci. Muat ulang setelah Google Sheets tersambung.");
      return;
    }
    if (!remote || (await authorize({ action: "verify" }))?.verified)
      edit(true);
  }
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
        const payload = { tab, before, after };
        const res = remote
          ? await authorize(payload)
          : await window.sheets.save(payload);
        if (!res) return;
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
          <svg width="36" height="36" viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="19" fill="#5ee1cf" />
            <path fill="#102e39" d="M23 3 8 23h10l-2 14 16-21H21Z" />
          </svg>
          <div>
            WLC<span>Muara Tawar</span>
          </div>
        </div>
        <div className="sidebar-label">Analisis pembangkit</div>
        <nav>
          {titles.map((name, i) => (
            <button
              key={name}
              data-page={i}
              className={page === i ? "active" : ""}
              onClick={() => {
                go(i);
                window.scrollTo(0, 0);
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.8"
              >
                <path d={icons[i]} />
              </svg>
              {name}
            </button>
          ))}
        </nav>
        <div className="lower">
          <div id="status" className={connected ? "ok" : ""}>
            {busy ? "Memproses…" : connected ? "Google Sheets" : "Mode lokal"}
          </div>
          <button disabled={busy} onClick={load}>
            ↻ Muat ulang
          </button>
          <div className="version">UP Muara Tawar · v1.4</div>
        </div>
      </aside>
      <main>
        <header>
          <div>
            <div className="eyebrow">
              {page === 6
                ? "SPLN K5.015:2023   /   UMUR EKONOMIS"
                : "WHOLE LIFE COST   /   1997 – 2036"}
            </div>
            <h1>{titles[page]}</h1>
            <p className="header-context">
              {unit} <span aria-hidden="true">·</span> {year}{" "}
              <span aria-hidden="true">·</span> {mode}{" "}
              <span aria-hidden="true">·</span> Periode 1997–2036
            </p>
          </div>
          <div className="actions">
            <button onClick={csv}>Ekspor CSV</button>
            <button
              id="edit"
              className="primary"
              disabled={busy}
              onClick={startEdit}
            >
              Edit {par ? "parameter" : year}
            </button>
          </div>
        </header>
        <div id="filters">
          <label>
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
          <label>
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
          <div id="modes">
            {modes.map((name, j) => (
              <button
                key={name}
                className={m === j ? "selected" : ""}
                data-mode={j}
                onClick={() => setMode(j)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        {notice && <div id="notice">{notice}</div>}
        <div className="view-enter" key={page}>
          <Pages
            {...{ data, all, pairs, s, page, year, pick, change, mode }}
            edit={startEdit}
          />
        </div>
      </main>
      {editing && (
        <Editor
          {...{ before, par, busy }}
          values={pairs[units.indexOf(unit)][1].rows[year - 1997]}
          onSave={save}
          close={() => edit(false)}
        />
      )}
      {challenge && (
        <PasswordBox
          challenge={challenge.payload}
          finish={(result) => {
            setChallenge(null);
            challenge.resolve(result);
          }}
        />
      )}
      {toast && <div id="toast">{toast}</div>}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
