const http = require("node:http");
const { readFile } = require("node:fs/promises");
const path = require("node:path");
const sheets = require("./sheets.cjs");
const files = new Set([
  "/index.html",
  "/bundle.js",
  "/theme.js",
  "/bundle.css",
  "/style.css",
  "/fonts/plus-jakarta-sans-cyrillic-ext-wght-normal.woff2",
  "/fonts/plus-jakarta-sans-vietnamese-wght-normal.woff2",
  "/fonts/plus-jakarta-sans-latin-ext-wght-normal.woff2",
  "/fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  "/fonts/LICENSE.txt",
]);
function createServer(service = sheets) {
  let busy = false;
  return http.createServer(async (req, res) => {
    const port = req.socket.localPort;
    const host = req.headers.host;
    const allowedHosts = new Set([
      "127.0.0.1:" + port,
      "localhost:" + port,
    ]);
    const origin = "http://" + host;
    const send = (code, body, type = "application/json") => {
      res.writeHead(code, {
        "Content-Type": type + "; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-Frame-Options": "DENY",
        "Content-Security-Policy":
          "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; style-src 'self' 'unsafe-inline'; form-action 'none'",
      });
      res.end(type === "application/json" ? JSON.stringify(body) : body);
    };
    const fail = (status, error) => send(status, { error });
    if (
      !allowedHosts.has(host) ||
      (req.headers.origin && req.headers.origin !== origin)
    )
      return fail(403, "Akses ditolak.");
    const url = req.url === "/" ? "/index.html" : req.url;
    if (req.method === "GET" && files.has(url)) {
      try {
        const type = url.endsWith(".js")
          ? "text/javascript"
          : url.endsWith(".css")
            ? "text/css"
            : url.endsWith(".woff2")
              ? "font/woff2"
              : url.endsWith(".txt")
                ? "text/plain"
                : "text/html";
        return send(
          200,
          await readFile(path.join(__dirname, "ui", url.slice(1))),
          type,
        );
      } catch {
        return fail(404, "Berkas tidak tersedia.");
      }
    }
    if (!["/api/load", "/api/save"].includes(url))
      return fail(404, "Tidak ditemukan.");
    if (
      req.method !== "POST" ||
      req.headers.origin !== origin ||
      req.headers["content-type"] !== "application/json" ||
      req.headers["x-wlc"] !== "1"
    )
      return fail(403, "Akses ditolak.");
    if (busy) return fail(409, "Tunggu proses sebelumnya selesai.");
    let body;
    try {
      const chunks = [];
      let length = 0;
      for await (const chunk of req) {
        length += chunk.length;
        if (length > 32768) return fail(413, "Input terlalu besar.");
        chunks.push(chunk);
      }
      body = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      return fail(400, "Input tidak valid.");
    }
    if (busy) return fail(409, "Tunggu proses sebelumnya selesai.");
    busy = true;
    try {
      const data =
        url === "/api/load"
          ? service.config()
            ? await service.read()
            : null
          : await service.save(body);
      send(200, { data });
    } catch (e) {
      fail(
        400,
        e instanceof SyntaxError ? "Periksa format config.json." : e.message,
      );
    } finally {
      busy = false;
    }
  });
}
if (require.main === module) {
  if (
    require("node:fs").existsSync(path.join(__dirname, "node_modules/esbuild"))
  )
    require("./build.cjs");
  else
    console.log(
      "Menggunakan hasil build yang disertakan. Jalankan npm ci untuk mengembangkan JSX.",
    );
  const port = Number(process.env.WLC_PORT || 5173);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error("WLC_PORT tidak valid.");
  createServer()
    .on("error", (err) => {
      console.error(
        err.code === "EADDRINUSE"
          ? "Port sudah dipakai. Tutup proses lain atau atur WLC_PORT."
          : err.message,
      );
      process.exitCode = 1;
    })
    .listen(port, "127.0.0.1", () =>
      console.log(
        "WLC Muara Tawar  •  Buka http://127.0.0.1:" +
          port +
          " di browser. Tekan Ctrl+C untuk berhenti.",
      ),
    );
}
module.exports = createServer;
