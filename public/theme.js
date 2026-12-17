// 在首次繪製前還原配色，停用儲存空間時仍可切換。
(() => {
  const root = document.documentElement;
  function applyTheme(light = false) {
    root.classList.toggle("light", light);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", light ? "#f8f7f2" : "#181917");
  }
  try {
    applyTheme(localStorage.getItem("journal-theme") === "light");
  } catch {}
  document.addEventListener("DOMContentLoaded", () => {
    const button = document.querySelector(".theme-switch");
    if (!button) return;
    button.removeAttribute("hidden");
    button.setAttribute(
      "aria-pressed",
      String(root.classList.contains("light")),
    );
    button.addEventListener("click", () => {
      const light = !root.classList.contains("light");
      applyTheme(light);
      button.setAttribute("aria-pressed", String(light));
      try {
        localStorage.setItem("journal-theme", light ? "light" : "dark");
      } catch {}
    });
  });
})();
