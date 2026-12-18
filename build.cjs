require("esbuild").buildSync({
  entryPoints: ["src/App.jsx"],
  bundle: true,
  jsx: "automatic",
  outfile: "ui/bundle.js",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "inline",
});
