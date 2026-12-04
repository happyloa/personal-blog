export function initTOC() {
  const links = document.querySelectorAll(".toc-link");
  const headings = document.querySelectorAll("article h2[id], article h3[id]");
  // 這段只負責標示目前段落；沒有它，<details> 與錨點連結照樣能用。
  if (!links.length || !headings.length || !("IntersectionObserver" in window))
    return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const link of links) {
          if (link.getAttribute("data-slug") === entry.target.id)
            link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        }
      }
    },
    { rootMargin: "-15% 0px -65% 0px", threshold: 0 },
  );
  headings.forEach((heading) => observer.observe(heading));
}
