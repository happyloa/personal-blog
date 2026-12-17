import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { parse } from "node-html-parser";

const files = new Set(
  readdirSync("dist", { recursive: true, encoding: "utf8" }).map(
    (file) => "/" + file.replaceAll("\\", "/"),
  ),
);
const pages = new Map(
  [...files]
    .filter((f) => f.endsWith(".html"))
    .map((f) => [
      f.replace(/index\.html$/, ""),
      parse(readFileSync("dist" + f, "utf8")),
    ]),
);
const origin = new URL(
  pages
    .get("/")
    ?.querySelector('link[rel="canonical"]')
    ?.getAttribute("href") ?? "",
).origin;

test("站內連結與頁面錨點都有對應目標", () => {
  const ids = new Map(
    [...pages].map(([path, page]) => [
      path,
      new Set(page.querySelectorAll("[id]").map((node) => node.id)),
    ]),
  );
  for (const [path, page] of pages) {
    for (const link of page.querySelectorAll("a[href]")) {
      const url = new URL(link.getAttribute("href") ?? "", origin + path);
      if (url.origin !== origin) continue;
      const target = decodeURIComponent(url.pathname);
      const anchors = ids.get(target);
      assert.ok(anchors || files.has(target), path + " → " + url.href);
      if (anchors && url.hash)
        assert.ok(
          anchors.has(decodeURIComponent(url.hash.slice(1))),
          path + " → " + url.href,
        );
    }
  }
});

test("Sitemap 排除 noindex，文章日期與 RSS 清單符合頁面", () => {
  const sitemap = new Map();
  for (const file of files) {
    if (!/^\/sitemap-\d+\.xml$/.test(file)) continue;
    for (const item of parse(
      readFileSync("dist" + file, "utf8"),
    ).querySelectorAll("url")) {
      const url = item.querySelector("loc")?.text;
      assert.ok(url && !sitemap.has(url), "缺少或重複網址 " + url);
      sitemap.set(url, item.querySelector("lastmod")?.text);
    }
  }
  const articles = [],
    expected = [];
  for (const [path, page] of pages) {
    if (
      /\bnoindex\b/i.test(
        page.querySelector('meta[name="robots"]')?.getAttribute("content") ??
          "",
      )
    )
      continue;
    const url = origin + path;
    assert.equal(
      page.querySelector('link[rel="canonical"]')?.getAttribute("href"),
      url,
    );
    expected.push(url);
    const stamp =
      page.querySelector('meta[property="article:modified_time"]') ??
      page.querySelector('meta[property="article:published_time"]');
    if (stamp) {
      articles.push(url);
      assert.equal(
        Date.parse(sitemap.get(url)),
        Date.parse(stamp.getAttribute("content") ?? ""),
        url,
      );
    }
  }
  assert.deepEqual([...sitemap.keys()].sort(), expected.sort());
  const feed = readFileSync("dist/rss.xml", "utf8");
  const links = [...feed.matchAll(/<item>[^]*?<link>([^<]+)<\/link>/g)].map(
    (m) => m[1],
  );
  assert.deepEqual(links.sort(), articles.sort());
});

test("Mermaid diagrams use bundled renderers and the Dagre layout", () => {
  for (const [path, page] of pages) {
    for (const pre of page.querySelectorAll('pre[data-language="mermaid"]')) {
      const source = parse(pre.innerHTML).text.trim();
      assert.match(
        source,
        /^(?:flowchart|graph|sequenceDiagram|erDiagram)\b/,
        path + ": check blog-mermaid-diagrams in astro.config.mjs",
      );
      assert.doesNotMatch(
        source,
        /\blayout\s*:\s*(?:elk|cose-bilkent|grid|swimlanes)\b/i,
        path,
      );
    }
  }
});

test("Client JavaScript stays within the 500 kB chunk budget", () => {
  for (const file of files) {
    if (file.startsWith("/_astro/") && file.endsWith(".js")) {
      assert.ok(readFileSync("dist" + file).byteLength <= 500_000, file);
    }
  }
});

test("分享網址、圖片尺寸和文章結構化資料與頁面一致", () => {
  const generated = new Set();
  for (const [path, page] of pages) {
    /** @param {string} key */
    const meta = (key) =>
      page
        .querySelector('meta[property="' + key + '"],meta[name="' + key + '"]')
        ?.getAttribute("content");
    const canonical = page
      .querySelector('link[rel="canonical"]')
      ?.getAttribute("href");
    assert.equal(meta("og:url"), canonical, path);
    assert.equal(meta("twitter:url"), canonical, path);
    const image = new URL(meta("og:image") ?? "");
    assert.equal(image.origin, origin, path);
    assert.equal(meta("twitter:image"), image.href, path);
    assert.ok(meta("og:image:alt"), path);
    assert.equal(meta("twitter:image:alt"), meta("og:image:alt"), path);
    assert.ok(files.has(decodeURIComponent(image.pathname)), path);
    if (image.pathname.startsWith("/og/")) {
      const png = readFileSync("dist" + image.pathname);
      assert.equal(png.readUInt32BE(16), 1200, path);
      assert.equal(png.readUInt32BE(20), 630, path);
      assert.equal(meta("og:image:width"), "1200", path);
      assert.equal(meta("og:image:height"), "630", path);
      if (meta("og:type") === "article") {
        assert.notEqual(image.pathname, "/og/journal.png", path);
        assert.ok(!generated.has(image.href), path);
        generated.add(image.href);
      }
    }
    if (meta("og:type") === "article") {
      const post = page
        .querySelectorAll('script[type="application/ld+json"]')
        .map((el) => JSON.parse(el.innerHTML))
        .find((data) => data["@type"] === "BlogPosting");
      assert.equal(post.image, image.href, path);
      assert.equal(post.mainEntityOfPage, canonical, path);
    }
  }
});
