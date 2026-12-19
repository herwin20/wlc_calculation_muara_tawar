let preference;
try {
  preference = localStorage.getItem("hersa.theme");
} catch {}
const dark =
  preference === "dark" ||
  (preference !== "light" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches);
document.documentElement.classList.toggle("dark", dark);
