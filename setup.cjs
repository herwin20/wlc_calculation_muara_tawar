require("./sheets.cjs")
  .setup()
  .then(() =>
    console.log(
      "200 baris tahunan dan 5 parameter unit siap. Jalankan npm run dev.",
    ),
  )
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
