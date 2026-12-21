const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const seed = require("./data/seed.json"),
  { validate, upgrade, is5 } = require("./ui/model");
const file = (name) => path.join(__dirname, name);
const names = ["Tahunan", "Parameter"],
  cols = ["AA", "T"];
let cached;
function config() {
  let id = process.env.GOOGLE_SPREADSHEET_ID?.trim();
  if (!id && process.env.VERCEL)
    throw Error("Isi GOOGLE_SPREADSHEET_ID di Vercel.");
  if (!id && fs.existsSync(file("config.json"))) {
    id = JSON.parse(
      fs.readFileSync(file("config.json"), "utf8"),
    ).spreadsheetId?.trim();
  }
  if (!id) return null;
  if (!/^[\w-]{15,160}$/.test(id))
    throw Error("Gunakan ID spreadsheet saja, tanpa URL.");
  return id;
}
async function token() {
  if (cached && Date.now() < cached.end) return cached.access;
  let key;
  const rawKey = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (!rawKey && process.env.VERCEL)
    throw Error("Isi GOOGLE_SERVICE_ACCOUNT_JSON di Vercel.");
  try {
    key = JSON.parse(
      rawKey ||
        fs.readFileSync(file("credentials/service-account.json"), "utf8"),
    );
  } catch {
    throw Error(
      rawKey
        ? "Periksa format GOOGLE_SERVICE_ACCOUNT_JSON."
        : "Periksa credentials/service-account.json.",
    );
  }
  if (typeof key?.private_key === "string")
    key.private_key = key.private_key.replace(/\\n/g, "\n");
  if (key?.type !== "service_account" || !key.client_email || !key.private_key)
    throw Error("Berkas kunci service account tidak valid.");
  const now = Math.floor(Date.now() / 1000),
    url = "https://oauth2.googleapis.com/token";
  const pack = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
  const raw =
    pack({ alg: "RS256", typ: "JWT" }) +
    "." +
    pack({
      iss: key.client_email,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: url,
      iat: now,
      exp: now + 3600,
    });
  const assertion =
    raw +
    "." +
    crypto
      .sign("RSA-SHA256", Buffer.from(raw), key.private_key)
      .toString("base64url");
  const res = await fetch(url, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok)
    throw Error("Autentikasi Google gagal. Periksa kunci dan waktu komputer.");
  const { access_token } = await res.json();
  cached = { access: access_token, end: Date.now() + 3300000 };
  return access_token;
}
async function api(suffix = "", body) {
  const id = config();
  if (!id) throw Error("Isi spreadsheetId di config.json.");
  const res = await fetch(
    "https://sheets.googleapis.com/v4/spreadsheets/" + id + suffix,
    {
      method: body ? "POST" : "GET",
      body: body ? JSON.stringify(body) : undefined,
      headers: {
        Authorization: "Bearer " + (await token()),
        "Content-Type": "application/json",
      },
      redirect: "error",
      signal: AbortSignal.timeout(25000),
    },
  );
  if (!res.ok) {
    if (res.status === 401) cached = null;
    throw Error(
      {
        403: "Bagikan spreadsheet sebagai Editor ke client_email dan aktifkan Google Sheets API.",
        404: "Spreadsheet tidak ditemukan.",
        429: "Kuota Google habis. Coba beberapa saat lagi.",
        400: "Rentang Google Sheets tidak tersedia. Cek nama tab atau jalankan npm run setup.",
      }[res.status] || "Google Sheets gagal (" + res.status + ").",
    );
  }
  return res.json();
}
async function read() {
  const res = await api(
    "/values:batchGet?ranges=Tahunan!A:AA&ranges=Parameter!A:T&valueRenderOption=UNFORMATTED_VALUE",
  );
  const d = {};
  res.valueRanges.forEach((v, i) => {
    d[names[i]] = (v.values || []).map((r) =>
      Array.from({ length: seed[names[i]][0].length }, (_, j) => r[j] ?? ""),
    );
  });
  const merged = upgrade(d, seed);
  if (merged !== d) {
    merged.legacy = true;
    merged.pending = merged.Parameter.slice(d.Parameter.length).map(
      (r) => r[0],
    );
  }
  return validate(merged, seed);
}
function ranges(tab, idx, before, after) {
  if (
    !names.includes(tab) ||
    !Array.isArray(after) ||
    after.length !== seed[tab][0].length
  )
    throw Error("Input tidak valid.");
  const fixed = tab === "Tahunan" ? 2 : 1;
  if (before.slice(0, fixed).some((v, i) => v !== after[i]))
    throw Error("Unit dan tahun tidak boleh berubah.");
  return after.flatMap((v, i) =>
    v === before[i]
      ? []
      : [
          {
            range:
              tab + "!" + (i === 26 ? "AA" : String.fromCharCode(65 + i)) + idx,
            values: [[v]],
          },
        ],
  );
}
async function save({ tab, before, after }) {
  const d = await read();
  if (!names.includes(tab) || !Array.isArray(before))
    throw Error("Tujuan tidak valid.");
  if (d.pending?.includes(before[0]))
    throw Error("Jalankan npm run upgrade:blok12 sebelum edit unit baru.");
  const i = d[tab].findIndex(
    (r, j) =>
      j > 0 &&
      r[0] === before[0] &&
      (tab === "Parameter" || r[1] === before[1]),
  );
  if (i < 1 || JSON.stringify(d[tab][i]) !== JSON.stringify(before))
    throw Error(
      "Baris ini berubah di Google Sheets. Muat ulang sebelum mengedit.",
    );
  const data = ranges(tab, i + 1, before, after);
  d[tab][i] = after;
  validate(d, seed);
  if (data.length)
    await api("/values:batchUpdate", { valueInputOption: "RAW", data });
  return d;
}
async function setup() {
  const info = await api("?fields=sheets(properties(title))");
  const titles = info.sheets.map((s) => s.properties.title);
  if (names.some((n) => titles.includes(n)))
    throw Error(
      "Tab Tahunan atau Parameter sudah ada. Tidak ada data yang ditimpa. Jika sudah impor XLSX, langsung jalankan npm run dev.",
    );
  const requests = names.map((title, i) => ({
    addSheet: {
      properties: {
        title,
        gridProperties: {
          rowCount: 1000,
          columnCount: seed[title][0].length,
          frozenRowCount: 1,
          frozenColumnCount: i ? 1 : 2,
        },
      },
    },
  }));
  const m = await api(":batchUpdate", { requests });
  await api("/values:batchUpdate", {
    valueInputOption: "RAW",
    data: names.map((title, i) => ({
      range: title + "!A1:" + cols[i] + seed[title].length,
      values: seed[title],
    })),
  });
  await api(":batchUpdate", {
    requests: m.replies.map((r) => ({
      repeatCell: {
        range: {
          sheetId: r.addSheet.properties.sheetId,
          startRowIndex: 0,
          endRowIndex: 1,
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: { red: 0.06, green: 0.2, blue: 0.31 },
            textFormat: {
              bold: true,
              foregroundColor: { red: 1, green: 1, blue: 1 },
            },
          },
        },
        fields: "userEnteredFormat",
      },
    })),
  });
  await read();
}
async function addBlock(only5 = false) {
  const d = await read();
  const targets = (d.pending || []).filter((u) => !only5 || is5(u));
  if (!targets.length) return console.log("Data sudah lengkap.");
  const meta = await api("?fields=sheets(properties(sheetId,title))");
  const requests = names.map((title) => ({
    appendCells: {
      sheetId: meta.sheets.find((s) => s.properties.title === title).properties
        .sheetId,
      rows: seed[title]
        .filter((r) => targets.includes(r[0]))
        .map((r) => ({
          values: r.map((x) =>
            x === ""
              ? {}
              : {
                  userEnteredValue:
                    typeof x === "number"
                      ? { numberValue: x }
                      : { stringValue: x },
                },
          ),
        })),
      fields: "userEnteredValue",
    },
  }));
  await api(":batchUpdate", { requests });
  if ((await read()).pending?.some((u) => targets.includes(u)))
    throw Error("Verifikasi data gagal.");
  console.log(targets.join(", ") + " ditambahkan. Muat ulang aplikasi.");
}
module.exports = { addBlock, config, read, save, setup, ranges };
