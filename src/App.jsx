import "@fontsource-variable/plus-jakarta-sans/wght.css";
import { useState, useMemo, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  run,
  validate,
  scopes,
  upgrade,
  members,
  first,
  is5,
} from "../ui/model";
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
  "Simulasi Semua Status",
  "Status Unit",
  "Simulasi BEP",
  "Kamus WLC",
];
const icons = [
  ...paths.slice(0, 6),
  "M12 2l9 4v6q-1 7-9 10-8-3-9-10V6zM8 12l3 3 5-6",
  paths[6],
  "M3 19h18M5 15l5-6 4 3 6-8M15 4h5v5",
  "M3 7h17l-4-4M21 17H4l4 4",
  "M3 3v18h18M5 17l6-7 4 3 6-10M4 12h17",
  "M12 6C9 4 5 4 2 5v14q5-2 10 0 5-2 10 0V5q-5-2-10 1v13",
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
      className="auth-dialog"
      aria-labelledby="wlc-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) finish(null);
      }}
    >
      <form onSubmit={confirm} className="auth-form">
        <h2 id="wlc-title">{saving ? "Simpan perubahan" : "Buka editor"}</h2>
        <label className="auth-field">
          Password WLC
          <input
            type="password"
            name="password"
            required
            autoFocus
            autoComplete="off"
            disabled={pending}
          />
        </label>
        {message && (
          <div className="auth-error" role="alert">
            {message}
          </div>
        )}
        <div className="auth-actions">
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
  const [compact, setCompact] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobile, setMobile] = useState(
    () => window.matchMedia("(max-width: 960px)").matches,
  );
  const [theme, setTheme] = useState(() =>
    document.documentElement.classList.contains("dark") ? "dark" : "light",
  );
  const menuButton = useRef(null);
  const sidebar = useRef(null);
  const restoreFocus = useRef(false);
  function authorize(payload) {
    return new Promise((resolve) => setChallenge({ payload, resolve }));
  }
  async function startEdit() {
    if (data.pending?.includes(unit) || members[unit] || busy || challenge)
      return;
    if (remote && !connected) {
      note("Edit terkunci. Muat ulang setelah Google Sheets tersambung.");
      return;
    }
    if (!remote || (await authorize({ action: "verify" }))?.verified)
      edit(true);
  }
  const [data, setData] = useState(seed),
    [page, go] = useState(0),
    [unit, setUnit] = useState("GT11"),
    [year, pick] = useState(2026),
    [m, setMode] = useState(0);
  const [connected, connect] = useState(false),
    [busy, lock] = useState(true),
    [editing, edit] = useState(false),
    [notice, note] = useState(""),
    [toast, tell] = useState("");
  useEffect(() => {
    const query = window.matchMedia("(max-width: 960px)");
    const update = (event) => {
      setMobile(event.matches);
      if (!event.matches) setDrawerOpen(false);
    };
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!drawerOpen) {
      if (restoreFocus.current) {
        restoreFocus.current = false;
        menuButton.current?.focus();
      }
      return;
    }
    restoreFocus.current = true;
    const panel = sidebar.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = () =>
      [...panel.querySelectorAll("button:not(:disabled)")].filter(
        (button) => button.getClientRects().length,
      );
    (
      panel.querySelector(".drawer-close") || panel.querySelector("nav button")
    )?.focus();
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        setDrawerOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const buttons = focusable();
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen]);
  function closeDrawer() {
    setDrawerOpen(false);
  }
  function toggleNavigation() {
    if (mobile) setDrawerOpen((open) => !open);
    else setCompact((collapsed) => !collapsed);
  }
  function selectPage(index) {
    if(index===10 && page!==10) pick(s.rows.at(-1).y);
    go(index);
    window.scrollTo(0, 0);
    if (mobile) closeDrawer();
  }
  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("hersa.theme", next);
    } catch {}
    setTheme(next);
  }
  function change(u) {
    setUnit(u);
    if(page===10) return pick(first(u)+39);
    pick((y) => Math.max(first(u), Math.min(first(u) + 39, y)));
  }
  const pairs = useMemo(
    () => scopes.map((u) => [run(data, u), run(data, u, true)]),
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
      note(
        res.data?.legacy
          ? "Unit bawaan sementara • " +
              res.data.pending.join(", ") +
              ". Jalankan npm run upgrade:blok12 untuk melengkapi Sheets."
          : res.error
            ? "Mode lokal terpisah. " + res.error
            : "",
      );
      setData(
        validate(
          upgrade(
            res.data || JSON.parse(localStorage.getItem(key)) || seed,
            seed,
          ),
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
    <div
      className={`app-shell${compact ? " is-compact" : ""}${drawerOpen ? " drawer-open" : ""}`}
    >
      <aside
        ref={sidebar}
        id="primary-navigation"
        className="sidebar"
        aria-label="Navigasi utama"
        role={drawerOpen ? "dialog" : undefined}
        aria-modal={drawerOpen ? "true" : undefined}
      >
        <div className="brand">
          <svg width="36" height="36" viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="19" fill="#5ee1cf" />
            <path fill="#102e39" d="M23 3 8 23h10l-2 14 16-21H21Z" />
          </svg>
          <div className="brand-copy">
            WLC<span>Muara Tawar</span>
          </div>
          <button
            type="button"
            className="drawer-close"
            aria-label="Tutup navigasi"
            onClick={closeDrawer}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              stroke="currentColor"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="sidebar-label">Analisis pembangkit</div>
        <nav aria-label="Halaman">
          {titles.map((name, i) => (
            <button
              key={name}
              data-page={i}
              className={page === i ? "active" : ""}
              aria-current={page === i ? "page" : undefined}
              title={compact ? name : undefined}
              onClick={() => selectPage(i)}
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
          <button
            className="reload-button"
            aria-label="Muat ulang data"
            title={compact ? "Muat ulang data" : undefined}
            disabled={busy}
            onClick={load}
          >
            ↻ Muat ulang
          </button>
          <div className="version">UP Muara Tawar · v1.6</div>
        </div>
      </aside>
      {drawerOpen && (
        <button
          type="button"
          className="drawer-backdrop"
          aria-label="Tutup navigasi"
          tabIndex={-1}
          onClick={closeDrawer}
        />
      )}
      <div className="shell-main" inert={drawerOpen}>
        <div className="topbar">
          <button
            ref={menuButton}
            className="menu-toggle"
            type="button"
            aria-label={
              mobile
                ? "Buka navigasi"
                : compact
                  ? "Perluas sidebar"
                  : "Ciutkan sidebar"
            }
            aria-controls="primary-navigation"
            aria-expanded={mobile ? drawerOpen : !compact}
            title={
              mobile
                ? "Navigasi"
                : compact
                  ? "Perluas sidebar"
                  : "Ciutkan sidebar"
            }
            onClick={toggleNavigation}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              stroke="currentColor"
              fill="none"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="breadcrumb">
            <span>WLC · Muara Tawar</span>
            <span aria-hidden="true">/</span>
            <b>{titles[page]}</b>
          </div>
          <button
            type="button"
            className="theme-toggle"
            aria-label={theme === "dark" ? "Mode terang" : "Mode gelap"}
            title={theme === "dark" ? "Mode terang" : "Mode gelap"}
            onClick={toggleTheme}
          >
            {theme === "dark" ? (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
              </svg>
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5Z" />
              </svg>
            )}
            <span>{theme === "dark" ? "Mode terang" : "Mode gelap"}</span>
          </button>
        </div>
        <main className="content">
          <header className="page-header">
            <div>
              <div className="eyebrow">
                {page === 6
                  ? "SPLN K5.015:2023   /   UMUR EKONOMIS"
                  : "WHOLE LIFE COST   /   " +
                    s.rows[0].y +
                    " – " +
                    s.rows.at(-1).y}
              </div>
              <h1>{titles[page]}</h1>
              <p className="header-context">
                {unit} <span aria-hidden="true">·</span> {year}{" "}
                <span aria-hidden="true">·</span> {mode}{" "}
                <span aria-hidden="true">·</span> Periode {s.rows[0].y}–
                {s.rows.at(-1).y}
              </p>
            </div>
            <div className="actions">
              {page===0 && <button className="primary" onClick={()=>selectPage(10)}>Simulasi BEP</button>}
              <button onClick={csv}>CSV data dasar</button>
              <button
                id="edit"
                className="primary"
                disabled={busy || members[unit] || data.pending?.includes(unit)}
                onClick={startEdit}
              >
                {members[unit]
                  ? members[unit].join(" + ")
                  : "Edit " + (par ? "parameter" : year)}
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
                {scopes.map((u) => (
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
                {s.rows.filter(x=>page!==10 || x.y>=2027).map((x) => (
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
                  {name === "Skema 2" ? "Reval · Skema 2" : name}
                </button>
              ))}
            </div>
          </div>
          {notice && <div id="notice">{notice}</div>}
          {members[unit] && !is5(unit) && (
            <p className="b5-note">
              {members[unit].join(" + ")} • Edit pada unit masing-masing. Pajak
              dihitung pada tingkat blok.{" "}
              {unit === "Blok 2"
                ? "ST20 masuk sejak 2022. Studi gabungan berakhir 2036 mengikuti GT, tanpa nilai jual akhir."
                : "Angka ST14 sebelum 2023 merupakan alokasi."}
            </p>
          )}
          {unit === "ST20" && (
            <p className="b5-note">
              ST2.0 • Investasi awal MT20. EAF 2022 tercatat 0% meski ada
              produksi. Periksa data COD. Proyeksi setelah 2036 mengandaikan
              pasokan uap tetap tersedia.
            </p>
          )}
          {unit === "ST14" && (
            <p className="b5-note">
              ST1.4 • Alokasi hingga 2022 menurut produksi netto. Verifikasi NBV
              yang berlabel GT 14 di sumber.
            </p>
          )}
          {is5(unit) && (
            <p className="b5-note">
              {members[unit]
                ? "GT51 + ST58 • Edit masing-masing unit. Pajak dihitung ulang pada tingkat blok dengan asumsi pendanaan GT51."
                : "2012–2022 • Gas dialokasikan ke GT51, komponen C dibagi menurut produksi. Gunakan Blok 5 untuk evaluasi gabungan."}
            </p>
          )}
          <div className="view-enter" key={page + unit}>
            <Pages
              {...{ data, all, pairs, s, page, year, pick, change, mode, go }}
              edit={startEdit}
            />
          </div>
        </main>
      </div>
      {editing && (
        <Editor
          {...{ before, par, busy }}
          values={pairs[scopes.indexOf(unit)][1].rows[year - s.rows[0].y]}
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
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
