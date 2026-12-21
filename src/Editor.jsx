import { useEffect, useRef, useState } from "react";
import { annualLabels, paramLabels } from "./labels";
import { fmt } from "./Shared";

export default function Editor({ before, par, values, onSave, close, busy }) {
  const ref = useRef(),
    [error, warn] = useState("");
  const labels = par ? paramLabels : annualLabels;
  const groups = par
    ? [
        ["Investasi dan operasi", 1, 7],
        ["Tarif dan pembiayaan", 8, 13],
        ["Diskonto dan proyeksi", 14, 19],
      ]
    : [
        ["Operasi", 2, 8],
        ["Investasi dan nilai buku • Rp juta", 9, 11],
        ["Biaya operasi • Rp juta", 12, 20],
        ["Pendapatan • Rp juta", 21, 26],
      ];
  const keys =
    "- - - ncf eaf gross net gas hsd capex nbv dep staff maint admin buy other gasCost oilCost lube chem a b c dd f".split(
      " ",
    );

  useEffect(() => {
    const previousFocus = document.activeElement;
    ref.current.showModal();
    return () => {
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus();
    };
  }, []);

  async function submit(e) {
    e.preventDefault();
    try {
      const entries = new FormData(e.currentTarget);
      const after = before.map((x, k) => {
        if (!entries.has(String(k))) return x;
        const v = entries.get(String(k)).trim();
        if (!v || (!par && [2, 26].includes(k))) return v;
        if (!Number.isFinite(Number(v.replace(",", "."))))
          throw Error("Periksa " + labels[k]);
        return Number(v.replace(",", "."));
      });
      await onSave(after);
    } catch (e) {
      warn(e.message);
    }
  }

  return (
    <dialog
      id="drawer"
      ref={ref}
      onClick={(e) => {
        if (e.target === ref.current && !busy) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          if (!busy) close();
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <header>
          <div>
            <div className="eyebrow">
              {par
                ? before[0] === "ST20"
                  ? "Asumsi periode 2022–2061"
                  : ["GT51", "ST58"].includes(before[0])
                    ? "Asumsi periode 2012–2051"
                    : "Asumsi periode 1997–2036"
                : "Input data tahunan"}
            </div>
            <h2>
              {before[0]} · {par ? "Parameter seluruh periode" : before[1]}
            </h2>
          </div>
          <button
            disabled={busy}
            id="close"
            type="button"
            onClick={close}
            aria-label="Tutup formulir"
            title="Tutup"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              stroke="currentColor"
              fill="none"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>
        <section id="fields">
          <p className="info">
            Gunakan angka tanpa pemisah ribuan. Isi 25 untuk 25%.{" "}
            {par
              ? "Berlaku untuk semua tahun."
              : "Angka abu-abu mengikuti model saat formulir dibuka. Nilai terisi mengalahkan perhitungan otomatis."}
          </p>
          {!par && (
            <button
              className="mini"
              type="button"
              onClick={() =>
                [5, 6].forEach(
                  (k) =>
                    (ref.current.querySelector('[name="' + k + '"]').value =
                      ""),
                )
              }
            >
              Kosongkan netto & bruto agar mengikuti NCF
            </button>
          )}
          {groups.map(([title, a, b]) => (
            <fieldset key={a}>
              <legend>{title}</legend>
              {labels.map(
                (label, k) =>
                  k >= a &&
                  k <= b && (
                    <label
                      key={k}
                      className={!par && k === 26 ? "wide" : undefined}
                    >
                      <span>{label}</span>
                      <input
                        name={k}
                        data-field={k}
                        defaultValue={before[k]}
                        placeholder={
                          par || !keys[k] ? "" : fmt(values[keys[k]], 3)
                        }
                      />
                    </label>
                  ),
              )}
            </fieldset>
          ))}
        </section>
        <footer>
          <div id="message" role="alert">
            {busy ? "Menyimpan…" : error}
          </div>
          <div className="actions">
            <button type="button" disabled={busy} onClick={close}>
              Batal
            </button>
            <button id="save" className="primary" disabled={busy}>
              Simpan
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
