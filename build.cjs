const fs = require("node:fs");
const path = require("node:path");

require("esbuild").buildSync({
  entryPoints: ["src/App.jsx"],
  bundle: true,
  jsx: "automatic",
  outfile: "ui/bundle.js",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "inline",
});

const fontDir = path.join(__dirname, "ui", "fonts");
fs.mkdirSync(fontDir, { recursive: true });
fs.copyFileSync(
  path.join(
    __dirname,
    "node_modules",
    "@fontsource-variable",
    "plus-jakarta-sans",
    "files",
    "plus-jakarta-sans-latin-wght-normal.woff2",
  ),
  path.join(fontDir, "plus-jakarta-sans-latin-wght-normal.woff2"),
);
fs.copyFileSync(
  path.join(
    __dirname,
    "node_modules",
    "@fontsource-variable",
    "plus-jakarta-sans",
    "LICENSE",
  ),
  path.join(fontDir, "LICENSE.txt"),
);
