require("./sheets.cjs")
  .setup()
  .then(() =>
    console.log(
      "360 baris tahunan dan 9 parameter unit siap. Jalankan npm run dev.",
    ),
  )
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
