import type { APIRoute } from "astro";
import { createRequire } from "node:module";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { getPublishedPostsSorted } from "../../utils/posts";
import { cardData, cardId } from "../../utils/card";
import { site } from "../../utils/site";

export async function getStaticPaths() {
  const posts = await getPublishedPostsSorted();
  return [
    { params: { id: "journal" }, props: { title: site.title } },
    ...posts
      .filter((post) => !post.data.cover)
      .map((post) => ({ params: { id: cardId(post) }, props: cardData(post) })),
  ];
}

const require = createRequire(import.meta.url);
for (const subset of ["latin", "chinese-traditional"]) {
  const path = require.resolve(
    `@fontsource/noto-sans-tc/files/noto-sans-tc-${subset}-700-normal.woff2`,
  );
  if (!GlobalFonts.registerFromPath(path, subset)) throw new Error(path);
}
const ink = "#181917",
  paper = "#eeeee5",
  coral = "#ff8068";
const words = new Intl.Segmenter("zh-TW", { granularity: "word" });

export const GET: APIRoute = ({ props: { title, category, date }, site }) => {
  const canvas = createCanvas(1200, 630);
  const ctx = canvas.getContext("2d");
  function font(size: number) {
    ctx.font = `bold ${size}px latin, chinese-traditional`;
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    r = 0,
  ) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }
  function label(
    text: string,
    x: number,
    y: number,
    size: number,
    color = paper,
  ) {
    font(size);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  box(0, 0, 1200, 630, ink);
  for (let x = 824; x < 1200; x += 24)
    for (let y = 12; y < 630; y += 24) box(x, y, 2, 2, "#44453f");
  label("a", 68, 103, 74);
  box(116, 90, 14, 14, coral, 7);
  label("AARON'S JOURNAL", 154, 95, 25);
  box(72, 504, 690, 2, "#45463e");
  label(site!.hostname, 72, 566, 26);
  if (date) label(date.replaceAll("-", " / "), 570, 566, 23, coral);
  if (category) label(category, 72, 181, 29, coral);

  // 保留英文單字，標點跟著前一個詞換行。
  const tokens = Array.from(words.segment(title), (s) => s.segment);
  const chunks: string[] = [];
  for (const token of tokens) {
    if (chunks.length && /^[，。！？：、） 」—]/u.test(token))
      chunks[chunks.length - 1] += token;
    else chunks.push(token);
  }
  for (let size = category ? 76 : 96; size >= 24; size -= 2) {
    font(size);
    const width = (s: string) => ctx.measureText(s).width;
    const wrap = (limit: number) => {
      const lines = [""];
      for (const chunk of chunks) {
        const last = lines.length - 1;
        if (width((lines[last] + chunk).trimEnd()) > limit)
          lines.push(chunk.trimStart());
        else lines[last] += chunk;
      }
      return lines;
    };
    let lines = wrap(748);
    const step = size * 1.29;
    if (
      lines.length * step > (category ? 280 : 340) ||
      lines.some((line) => width(line.trim()) > 748)
    ) {
      if (size === 24) throw new Error("分享圖標題過長 " + title);
      continue;
    }
    // 在行數不變的範圍內縮短行寬，避免最後一行只剩一兩個字。
    if (lines.length > 1) {
      let low = 0,
        high = 748;
      while (high - low > 4) {
        const mid = (low + high) / 2;
        const candidate = wrap(mid);
        if (candidate.length === lines.length) {
          high = mid;
          lines = candidate;
        } else low = mid;
      }
    }
    const center = category ? 342 : 311;
    lines.forEach((line, i) =>
      label(
        line.trim(),
        70,
        center + (i - (lines.length - 1) / 2) * step + size * 0.34,
        size,
      ),
    );
    break;
  }
  if (!category) label("設計的眼光，工程的思維。", 74, 426, 34, coral);

  // 封底、紙頁、書籤和封面沿用 favicon 的配色。
  ctx.translate(989, 315);
  ctx.rotate(0.19);
  box(-118, -145, 245, 320, "#ad4936", 19);
  box(-116, -158, 238, 315, paper, 16);
  for (let i = 0; i < 4; i++) box(-96, 137 + i * 5, 210, 1, "#bcbcb1");
  box(-118, -180, 245, 315, coral, 17);
  box(-90, -180, 4, 315, "#c95642");
  box(59, -180, 32, 82, ink);
  ctx.beginPath();
  ctx.moveTo(59, -98);
  ctx.lineTo(75, -113);
  ctx.lineTo(91, -98);
  ctx.fillStyle = coral;
  ctx.fill();
  label("</>", -60, 34, 81, ink);
  box(-55, 82, 94, 6, ink, 3);
  box(-55, 98, 60, 6, ink, 3);
  return new Response(new Uint8Array(canvas.toBuffer("image/png")), {
    headers: { "Content-Type": "image/png" },
  });
};
