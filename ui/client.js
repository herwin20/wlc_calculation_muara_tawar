"use strict";
window.sheets = (() => {
  async function request(action, body = {}) {
    try {
      const response = await fetch("/api/" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-WLC": "1" },
        body: JSON.stringify(body),
        redirect: "error",
      });
      return await response.json();
    } catch {
      return {
        error:
          "Node.js lokal tidak merespons. Jalankan npm run dev dan muat ulang.",
      };
    }
  }
  return { load: () => request("load"), save: (body) => request("save", body) };
})();
