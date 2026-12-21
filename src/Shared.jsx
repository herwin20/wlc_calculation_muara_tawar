import { useState, useEffect, useRef } from "react";

export const fmt = (x, n = 2) =>
    Number.isFinite(x)
      ? x.toLocaleString("id-ID", {
          minimumFractionDigits: n,
          maximumFractionDigits: n,
        })
      : "—",
  money = (x) => fmt(x / 1000),
  pct = (x) => (x == null ? "—" : fmt(100 * x) + "%");

export function InfoIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-4M12 8h.01" />
    </svg>
  );
}

export function Cards({ items }) {
  return (
    <div className="cards">
      {items.map(([k, v, w]) => (
        <div className="card" key={k}>
          <span>{k}</span>
          <strong className={String(v).startsWith("-") ? "neg" : ""}>
            {v}
          </strong>
          <small>{w}</small>
        </div>
      ))}
    </div>
  );
}

export function Panel({ title, sub, action, children }) {
  return (
    <section className="panel">
      <div className="between">
        <div>
          <h2>{title}</h2>
          {sub && <p className="sub">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Table({
  title,
  sub,
  heads,
  rows,
  selected,
  onPick,
  colTypes = {},
}) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current,
      row = el.querySelector(".chosen");
    if (row && typeof selected === "number")
      el.scrollTop +=
        row.getBoundingClientRect().top - el.getBoundingClientRect().top - 75;
  }, [selected]);

  const headers = heads.split("|");

  function cellClass(val, i) {
    const classes = [];
    const type = colTypes[i];
    if (type === "left") classes.push("col-left");
    else if (type === "center") classes.push("col-center");
    else if (type === "wrap") classes.push("col-left", "col-wrap");
    if (typeof val === "string" && /^-[0-9]/.test(val)) classes.push("neg");
    return classes.join(" ") || undefined;
  }

  function renderCell(val, i) {
    if (colTypes[i] === "status" && typeof val === "string") {
      const cls =
        val === "Layak"
          ? "tag"
          : val === "IRR belum tersedia"
            ? "tag pending"
            : "tag review";
      return <span className={cls}>{val}</span>;
    }
    return val;
  }

  return (
    <Panel title={title} sub={sub}>
      <div ref={ref} className="scroll">
        <table>
          <thead>
            <tr>
              {headers.map((h, i) => {
                const t = colTypes[i];
                const cls =
                  t === "left" || t === "wrap" || t === "status"
                    ? "col-left"
                    : t === "center"
                      ? "col-center"
                      : undefined;
                return (
                  <th key={h} className={cls}>
                    {h}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row[0]}
                className={row[0] === selected ? "chosen" : ""}
                data-y={row[0]}
                onClick={() => onPick?.(row[0])}
              >
                {row.map((x, i) => (
                  <td
                    key={i}
                    className={
                      colTypes[i] === "status" ? "col-left" : cellClass(x, i)
                    }
                  >
                    {renderCell(x, i)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

export function Graph({ rows, series, title, year, pick }) {
  const [hover, set] = useState(null),
    idx = hover ?? year - rows[0].y;
  const vals = rows.flatMap((r) => series.map(([k]) => r[k] / 1000)),
    hi = Math.max(0, ...vals),
    lo = Math.min(0, ...vals),
    span = hi - lo || 1;
  const x = (i) => 80 + i * 22.8,
    y = (v) => 18 + (185 * (hi - v)) / span,
    colors = ["var(--chart-revenue)", "var(--chart-cost)", "var(--chart-profit)"];
  const hasZero = lo < 0 && hi > 0;

  return (
    <Panel title={title} sub="Rp miliar · Arahkan atau klik grafik untuk memilih tahun">
      <div className="legend pad">
        <span className="legend-year">{rows[idx].y}</span>
        {series.map(([k, label], j) => (
          <span key={k} className="legend-item">
            <i style={{ background: colors[j] }} />
            <span>{label}</span>
            <b>{money(rows[idx][k])}</b>
          </span>
        ))}
      </div>
      <div className="plot">
        <svg
          viewBox="0 0 990 240"
          fill="var(--muted)"
          fontSize="11.5"
          onMouseLeave={() => set(null)}
        >
          {[0, 1, 2, 3, 4].map((i) => {
            let v = hi - (i * span) / 4;
            return (
              <g key={i}>
                <path d={"M80 " + y(v) + "H970"} stroke="var(--plot-grid)" />
                <text x="70" y={y(v) + 4} textAnchor="end">
                  {fmt(v, 1)}
                </text>
              </g>
            );
          })}
          {hasZero && (
            <path
              d={"M80 " + y(0) + "H970"}
              stroke="var(--plot-axis)"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
          )}
          <path
            d={"M" + x(idx) + " 12V209"}
            stroke="var(--plot-axis)"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          {series.map(([k], j) => (
            <g key={k}>
              <polyline
                points={rows
                  .map((r, i) => x(i) + "," + y(r[k] / 1000))
                  .join(" ")}
                stroke={colors[j]}
                fill="none"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {hover !== null && (
                <circle
                  cx={x(idx)}
                  cy={y(rows[idx][k] / 1000)}
                  r="7.5"
                  fill={colors[j]}
                  fillOpacity="0.18"
                />
              )}
              <circle
                cx={x(idx)}
                cy={y(rows[idx][k] / 1000)}
                r="4.2"
                fill={colors[j]}
                stroke="var(--surface)"
                strokeWidth="1.6"
              />
            </g>
          ))}
          {rows.map((r, i) => (
            <g key={r.y}>
              {(i % 5 === 0 || i === 39) && (
                <text x={x(i)} y="230" textAnchor="middle">
                  {r.y}
                </text>
              )}
              <rect
                x={x(i) - 11.4}
                width="22.8"
                height="218"
                fill="transparent"
                role="button"
                tabIndex={0}
                aria-label={`Pilih tahun ${r.y}`}
                onMouseEnter={() => set(i)}
                onFocus={() => set(i)}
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
        </svg>
      </div>
    </Panel>
  );
}
