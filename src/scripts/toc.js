export function initTOC() {
  const links = document.querySelectorAll(".toc-link");
  const headings = [
    ...document.querySelectorAll("article h2[id], article h3[id]"),
  ];
  // 這段只負責標示目前段落；沒有它，<details> 與錨點連結照樣能用。
  if (!links.length || !headings.length || !("IntersectionObserver" in window))
    return;
  // 標題越過視窗上方 20% 的線時觸發，往上或往下捲都會重算。
  // 偵測範圍往上延伸到整頁，一次跳過好幾個標題時也不會漏掉。
  // 目前段落就是最後一個已越過這條線的標題。
  const observer = new IntersectionObserver(
    () => {
      const current = headings.findLast(
        (heading) =>
          heading.getBoundingClientRect().top <= window.innerHeight * 0.2,
      );
      for (const link of links) {
        if (current && link.getAttribute("data-slug") === current.id)
          link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    },
    { rootMargin: "1000000px 0px -80% 0px" },
  );
  headings.forEach((heading) => observer.observe(heading));
}
