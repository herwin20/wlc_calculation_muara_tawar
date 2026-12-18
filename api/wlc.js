"use strict";
const { createHash, timingSafeEqual } = require("node:crypto");
const { readFile } = require("node:fs/promises");
const path = require("node:path");
const sheets = require("../sheets.cjs");
const assets = new Map([
  ["index.html", "text/html"],
  ["style.css", "text/css"],
  ["bundle.js", "text/javascript"],
]);
const digest = (value) => createHash("sha256").update(value).digest();
let writing = false;

// Public dashboard. Authenticate both editor access and every write.
module.exports = async function handler(req, res) {
  const h = req.headers;
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Content-Security-Policy", "frame-ancestors 'none'");
  const send = (status, payload, type = "application/json") => {
    res.statusCode = status;
    res.setHeader("Content-Type", type + "; charset=utf-8");
    res.end(type === "application/json" ? JSON.stringify(payload) : payload);
  };
  const fail = (status, error) => send(status, { error });
  const route =
    req.query?.route ??
    new URL(req.url, "https://localhost").searchParams.get("route");
  if (assets.has(route)) {
    if (!["GET", "HEAD"].includes(req.method))
      return fail(405, "Metode tidak sesuai.");
    try {
      const asset = await readFile(path.join(process.cwd(), "ui", route));
      return send(200, asset, assets.get(route));
    } catch {
      return fail(500, "Periksa hasil build WLC.");
    }
  }
  if (!["load", "save"].includes(route)) return fail(404, "Tidak ditemukan.");
  if (
    req.method !== "POST" ||
    h.origin !== "https://" + h.host ||
    h["x-wlc"] !== "1" ||
    h["content-type"]?.split(";")[0] !== "application/json"
  )
    return fail(403, "Akses ditolak.");
  if (
    !process.env.GOOGLE_SPREADSHEET_ID?.trim() ||
    !process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim()
  )
    return fail(
      503,
      "Lengkapi GOOGLE_SPREADSHEET_ID dan GOOGLE_SERVICE_ACCOUNT_JSON.",
    );
  let body;
  try {
    if (Number(h["content-length"]) > 32768)
      return fail(413, "Input terlalu besar.");
    body = req.body;
    if (Buffer.isBuffer(body) || typeof body === "string")
      body = JSON.parse(body.toString());
    if (!body || typeof body !== "object" || Array.isArray(body))
      return fail(400, "Input tidak valid.");
    if (Buffer.byteLength(JSON.stringify(body)) > 32768)
      return fail(413, "Input terlalu besar.");
  } catch {
    return fail(400, "JSON tidak valid.");
  }
  if (route === "save") {
    const password = process.env.WLC_PASSWORD;
    if (!password || password.trim().length < 16)
      return fail(
        503,
        "Edit terkunci. Periksa WLC_PASSWORD di Vercel (minimal 16 karakter).",
      );
    if (
      typeof body.password !== "string" ||
      !timingSafeEqual(digest(body.password), digest(password))
    )
      return fail(401, "Password salah. Silakan coba lagi.");
    if (body.action === "verify") return send(200, { verified: true });
    body = { tab: body.tab, before: body.before, after: body.after };
  }
  if (writing) return fail(409, "Tunggu proses simpan selesai.");
  const save = route === "save";
  if (save) writing = true;
  try {
    const data = save ? await sheets.save(body) : await sheets.read();
    return send(200, { data });
  } catch (err) {
    const msg =
      err.constructor === Error && !err.code
        ? err.message
        : "Periksa konfigurasi dan koneksi Google Sheets.";
    return fail(400, msg);
  } finally {
    if (save) writing = false;
  }
};
