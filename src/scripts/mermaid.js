// 站上支援的圖表類型 → 中文名稱。要支援新的類型，安裝對應的 @mermaid-js/diagram-* 套件，
// 在 createMermaid() 註冊，再補上這裡的名稱。名稱用來給容器一個有意義的 aria-label，
// 而不是不管畫什麼都朗讀成「流程圖」。
/** @type {Record<string, string>} */
const DIAGRAM_LABELS = {
  flowchart: "流程圖",
  graph: "流程圖",
  sequenceDiagram: "循序圖",
  erDiagram: "實體關聯圖",
};

/** @param {string} source */
function labelFor(source) {
  const keyword = /^\s*([A-Za-z][\w-]*)/.exec(source)?.[1] ?? "";
  return DIAGRAM_LABELS[keyword] ?? "圖表";
}

// 將 ```mermaid 圍欄產生的 <pre data-language="mermaid"> 轉成 mermaid 容器。
// 直接用 Shiki 標好的屬性選取，不必比對內容開頭關鍵字，因此不會誤判一般程式碼範例。
/** @param {HTMLPreElement} pre */
function prepareMermaidBlock(pre) {
  const source = pre.textContent.trim();

  const shell = document.createElement("div");
  shell.className = "mermaid-shell";
  // 圖表可能比容器寬，容器會水平捲動；沒有 tabindex 的話純鍵盤使用者看不到右側被截掉的部分。
  shell.tabIndex = 0;
  shell.setAttribute("role", "group");
  shell.setAttribute("aria-label", labelFor(source));

  // 先用原始碼區塊的高度撐住版面，等 SVG 算完再放開，避免圖以下的內容連續位移兩次。
  const height = pre.getBoundingClientRect().height;
  if (height) shell.style.minHeight = `${height}px`;

  const diagram = document.createElement("div");
  diagram.className = "mermaid";
  diagram.textContent = source;

  // 保留原始碼：mermaid 產生的 SVG 對螢幕閱讀器幾乎沒有意義，留一份可展開的純文字版本。
  const details = document.createElement("details");
  details.className = "mermaid-source";
  const summary = document.createElement("summary");
  summary.textContent = "圖表原始碼";
  details.append(summary, pre.cloneNode(true));

  shell.append(diagram, details);
  pre.replaceWith(shell);
  return { shell, diagram };
}

// 只在頁面確實有圖時才動態載入 mermaid，並只初始化一次。
// 各圖表類型也是動態 import，只下載頁面用到的類型。
// 套件由 Vite 切成帶 hash 的獨立 chunk、從本站載入，CSP 才能維持 script-src 'self'。
/** @type {Promise<import("@mermaid-js/mermaid-base").Mermaid> | undefined} */
let mermaidReady;

// 沿用內文解析後的字型堆疊。Astro Fonts 產生的字型名稱帶雜湊（例如 Inter-df3e…），
// 寫死 "Inter" 對不到任何 @font-face，圖表文字會退回系統字型。
const bodyFontFamily = () => getComputedStyle(document.body).fontFamily;

async function createMermaid() {
  const { default: mermaid } = await import("@mermaid-js/mermaid-base");
  await mermaid.registerPlugins([
    {
      id: "flowchart",
      loader: () => import("@mermaid-js/diagram-flowchart"),
    },
    { id: "sequence", loader: () => import("@mermaid-js/diagram-sequence") },
    { id: "er", loader: () => import("@mermaid-js/diagram-er") },
  ]);
  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    fontFamily: bodyFontFamily(),
    // 保留文字大小；寬圖表由外層容器水平捲動。
    flowchart: { useMaxWidth: false },
    themeVariables: {
      darkMode: true,
      background: "#252620",
      primaryColor: "#2d2e29",
      primaryTextColor: "#eeeee5",
      primaryBorderColor: "#ff8068",
      lineColor: "#b0b1a5",
      secondaryColor: "#252620",
      tertiaryColor: "#181917",
      secondaryTextColor: "#eeeee5",
      tertiaryTextColor: "#eeeee5",
      edgeLabelBackground: "#181917",
    },
  });
  return mermaid;
}

function loadMermaid() {
  mermaidReady ??= createMermaid();
  return mermaidReady;
}

let renderQueue = Promise.resolve();

/** @param {HTMLPreElement} pre */
async function renderBlock(pre) {
  /** @type {HTMLDivElement | undefined} */
  let shell;

  try {
    const mermaid = await loadMermaid();
    // Mermaid 依當下的字型量測節點大小；字型晚到會讓文字超出節點框，因此先載入這張圖用到的字。
    await document.fonts
      .load(`1em ${bodyFontFamily()}`, pre.textContent)
      .catch(() => {});
    const block = prepareMermaidBlock(pre);
    shell = block.shell;
    // suppressErrors 讓單一張圖的語法錯誤不會中斷同頁其他圖表的渲染。
    await mermaid.run({
      nodes: [block.diagram],
      suppressErrors: true,
    });
  } catch (error) {
    // chunk 載入失敗或初始化拋錯時清掉快取，下一張圖還有機會重試。
    mermaidReady = undefined;
    console.error("[mermaid] 圖表初始化失敗", error);
  } finally {
    if (shell) shell.style.minHeight = "";
  }
}

export function initMermaid() {
  const blocks = document.querySelectorAll(
    'pre[data-language="mermaid"]:not(.mermaid-source pre)',
  );

  /** @param {HTMLPreElement} pre */
  const scheduleRender = (pre) => {
    if (!pre.textContent.trim()) return;
    // Mermaid 共用渲染狀態，逐張處理，避免同時產生 SVG 時互相干擾。
    renderQueue = renderQueue.then(() => renderBlock(pre));
  };

  if (!("IntersectionObserver" in window)) {
    blocks.forEach((pre) => {
      if (pre instanceof HTMLPreElement) scheduleRender(pre);
    });
    return;
  }
  if (blocks.length === 0) return;

  // 接近畫面才下載圖表程式；載入期間保留原始程式碼，讓內容仍可閱讀。
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting || !(target instanceof HTMLPreElement)) return;
        observer.unobserve(target);
        scheduleRender(target);
      });
    },
    { rootMargin: "600px" },
  );
  blocks.forEach((pre) => observer.observe(pre));
}
