"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
const ui = path.join(root, "ui");
const out = path.join(root, ".wlc-output");
const result = require("esbuild").buildSync({
  absWorkingDir: root,
  // CSS Fontsource tetap ikut build meski App.jsx belum mengimpornya.
  stdin: {
    contents:
      'import "@fontsource-variable/plus-jakarta-sans"; import "./src/App.jsx";',
    resolveDir: root,
    sourcefile: "wlc-entry.js",
    loader: "js",
  },
  bundle: true,
  jsx: "automatic",
  outfile: "ui/bundle.js",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "inline",
  loader: { ".woff2": "file", ".woff": "file" },
  assetNames: "fonts/[name]",
  metafile: true,
});

fs.mkdirSync(path.join(out, "fonts"), { recursive: true });
fs.mkdirSync(path.join(ui, "fonts"), { recursive: true });
const outputs = Object.keys(result.metafile.outputs).map((f) =>
  path.resolve(root, f),
);
const css = path.join(ui, "bundle.css");
if (!outputs.includes(css) || !fs.statSync(css).size)
  throw new Error("esbuild tidak menghasilkan ui/bundle.css");
fs.copyFileSync(css, path.join(out, "bundle.css"));
for (const file of outputs) {
  if (path.dirname(file) === path.join(ui, "fonts") && /\.woff2?$/i.test(file))
    fs.copyFileSync(file, path.join(out, "fonts", path.basename(file)));
}
const license = path.join(
  path.dirname(require.resolve("@fontsource-variable/plus-jakarta-sans")),
  "LICENSE",
);
for (const dir of [ui, out])
  fs.copyFileSync(license, path.join(dir, "fonts", "LICENSE.txt"));

// Gunakan berkas tema asli bila tersedia. Cadangan ini hanya mengatur tema awal.
const theme = path.join(ui, "theme.js");
const target = path.join(out, "theme.js");
if (fs.existsSync(theme) && fs.statSync(theme).size) {
  fs.copyFileSync(theme, target);
} else {
  console.warn(
    "ui/theme.js tidak tersedia. Memakai inisialisasi tema Hersa untuk Vercel.",
  );
  fs.writeFileSync(
    target,
    `(() => {
    let mode;
    try { mode = localStorage.getItem("hersa.theme"); } catch {}
    const dark = mode === "dark" || (mode !== "light" &&
      !!window.matchMedia?.("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  })();\n`,
  );
}
fs.writeFileSync(path.join(out, "status.txt"), "WLC\n");
