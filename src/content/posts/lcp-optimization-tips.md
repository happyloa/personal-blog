---
title: 網站 LCP 優化實戰 — 從量測瓶頸到改善圖片與載入流程
description: 整理 LCP 的量測方式與優化經驗，說明如何找出瓶頸、改善圖片、CSS、JavaScript 與伺服器回應，並核對優化前後的結果。
date: 2025-02-10
updated: 2026-12-15
category: tech-deep-dive
---

最近工作上常要查 LCP（Largest Contentful Paint）。遇到數字偏高，我會先打開效能報告，看瀏覽器這次算到的是主圖，還是那行大標題。兩種情況要查的地方差蠻多的。

## 什麼是 LCP

LCP 是 Google Core Web Vitals 的三大指標之一，記錄可視範圍內最大的合格圖片、影片或文字區塊何時顯示。常見的 LCP 元素是 Hero 圖片或主標題，但它不代表整個頁面所有資源都已載入完成。

Google 的良好門檻是 2.5 秒以內，超過 4 秒屬於差。網站整體是否達標，要看實際使用者資料的第 75 百分位，通常也會分開看手機和桌機。Core Web Vitals 是搜尋排名使用的訊號之一，但改善 LCP 並不保證排名提升。指標定義可對照 [web.dev 的 LCP 說明](https://web.dev/articles/lcp)。

## 常見影響 LCP 的因素

在開始優化之前，要先知道 LCP 慢的原因是什麼。常見的因素包括：

**伺服器回應時間過長**

- 主機效能不足
- 後端處理太慢
- CDN 沒設定好

**資源載入太慢**

- 圖片檔案太大
- CSS/JS 檔案太肥
- 第三方腳本阻塞渲染

**渲染阻塞**

- CSS 沒有優化
- JavaScript 阻塞頁面渲染
- 字體載入太慢

## 實際優化手法

### 圖片優化

先在效能報告裡確認 LCP 元素。如果是圖片，就檢查檔案大小、載入發現時間與下載優先順序；如果是文字，瓶頸也可能在字體或渲染阻塞，不能一律先壓圖片。

**使用 WebP 格式**

在 Google 的格式比較中，有損 WebP 在相近畫質下比 JPEG 小約 25–34%，無損 WebP 比 PNG 小約 26%。這是比較結果，不是每張圖都會縮小這麼多。我會實際比較檔案大小和畫質再選格式；向量圖示通常仍適合用 SVG。

轉換工具很多，我常用 [TinyPNG](https://tinypng.com/) 或 [Squoosh](https://squoosh.app/) 線上工具，也可以在 build 流程中自動轉換。

**設定正確的圖片尺寸**

CSS 可以控制圖片的顯示大小，但不會讓已下載的原圖變小。準備檔案時，要一起考慮顯示寬度和螢幕像素密度，避免下載遠超過需求的大圖。

對於響應式設計，可以用 `srcset` 提供不同尺寸的圖片，讓瀏覽器自動選擇適合的版本：

```html
<img
  src="/images/hero-800w.webp"
  srcset="
    /images/hero-400w.webp   400w,
    /images/hero-800w.webp   800w,
    /images/hero-1200w.webp 1200w
  "
  sizes="(max-width: 768px) 100vw, 50vw"
  alt="Hero image"
/>
```

瀏覽器會參考 `sizes` 提供的顯示寬度、裝置的 DPR 和 `srcset` 候選檔案，再決定下載哪張。以 390 px 寬、DPR 3 的手機為例，需求可能接近 1170 px，因此也可能選到 1200w。手機不一定下載最小的圖，瀏覽器還可能考慮快取和網路狀況，不能把某個檔案當成必選結果。

如果你要的是「不同螢幕給不同構圖」而不是同一張圖的不同尺寸，就要用 `<picture>` 搭配 `<source media>` 的 art direction 寫法，我之前做的[個人品牌網站專案](https://github.com/happyloa/Hex2025-mission2/blob/main/components/Common/Hero/Hero.vue#L31)用的就是後者。

**替 LCP 圖片提高優先順序**

對首屏主圖加上 `fetchpriority="high"`，可以提示瀏覽器提高這張圖的下載優先順序。這是提示，並不保證一定排在所有資源前面：

```html
<img src="/images/hero-1200w.webp" fetchpriority="high" alt="Hero image" />
```

如果那張圖是被 CSS 背景或 JS 才載入的，瀏覽器在解析 HTML 時看不到它，這時要在 `<head>` 主動預載：

```html
<link rel="preload" as="image" href="/images/hero-1200w.webp" />
```

這兩種提示適合用在已確認重要的圖片。加完後要看資源請求是否更早開始，也要避免預載太多檔案，和真正的首屏資源搶頻寬。

**圖片懶載入**

首屏以外的圖片可以使用 `loading="lazy"` 延後載入。瀏覽器通常會在圖片接近可視範圍時開始下載，不一定等到圖片真的出現在畫面上。

如果首屏主圖很可能就是 LCP 元素，我會拿掉它的 `loading="lazy"`，免得瀏覽器太晚開始下載。

### CSS 優化

**Critical CSS**

把首屏需要的 CSS 抽出來，直接內嵌在 HTML 的 `<head>` 裡面。如果其他會阻擋首屏渲染的樣式表也處理好了，瀏覽器就不用為了這些樣式再等一次下載。

其他 CSS 可以視需要用 `<link rel="preload">` 提前下載，但 preload 本身不會套用樣式，仍要安排樣式表的載入與套用方式。

**刪除沒用到的 CSS**

很多專案用了 CSS 框架，但實際只用到一小部分樣式。可以用 PurgeCSS 之類的工具，找出可能沒用到的樣式。動態拼出的 class 不一定掃得到，刪除之前要檢查保留清單和實際畫面。

### JavaScript 優化

**延遲載入非必要的 JS**

分析工具、聊天外掛、廣告腳本這類非核心功能，可以依需求延後載入。`defer` 讓外部傳統 script 等 HTML 解析後才執行；`async` 下載完成就可能執行，仍會佔用主執行緒。兩者都不等於「等整頁載入後才執行」，需要更晚啟動時，再安排動態載入。

**程式碼分割**

如果專案用了打包工具，記得設定 code splitting。把不同頁面的程式碼分開，只載入當前頁面需要的部分。

### 字體優化

自訂字體如果處理不好，也會拖慢 LCP。

**使用 font-display: swap**

`swap` 只留很短的文字阻擋期，字型還沒到就先用備用字型。之後換上自訂字型，字寬和行高可能跟著變，我也會順便看版面有沒有跳動。

**預先載入字體**

例如用 `<link rel="preload" href="/fonts/main.woff2" as="font" type="font/woff2" crossorigin>`。網址和跨來源設定要跟實際載入的字型一致，同源字型也要留意 `crossorigin`，免得下載兩次。

**考慮用系統字體**

如果對字體沒有特別要求，用系統字體就能省下網頁字型的下載時間。現在的系統字體其實也蠻好看的。

### 伺服器端優化

**使用 CDN**

把適合快取的靜態資源放到 CDN，使用者就有機會從鄰近節點取得內容。實際改善幅度要看路由、快取命中和源站延遲；不是開了 CDN，就保證每份資源都從地理上最近的節點載入。

**開啟 Gzip/Brotli 壓縮**

HTML、CSS 和 JavaScript 這類文字檔通常很適合壓縮。伺服器會看瀏覽器送來的 `Accept-Encoding` 選擇格式。Brotli 常能比 gzip 壓得更小，實際差多少還得看內容和壓縮等級。已經壓過的 JPEG、WebP 再壓一次，通常省不了多少。

**設定快取策略**

合理的快取設定可以讓回訪使用者直接用本地快取，不用重新下載資源。

## 如何測量 LCP

優化之前要先測量，才知道問題在哪。

**Lighthouse**

Chrome DevTools 內建的 Lighthouse 可以跑一份效能報告，會列出 LCP 時間和改善建議。

**PageSpeed Insights**

Google 的線上工具，可以同時看到實驗室數據和實際使用者數據（如果網站有足夠流量）。

**Chrome DevTools 的 Performance 面板**

Web Vitals 擴充套件已在 2025 年停止支援，功能整合進 Chrome DevTools 的 Performance 面板，可參考 [Chrome 官方公告](https://developer.chrome.com/blog/web-vitals-extension-merged)。現在可以直接用面板查看本地量測，再和實際使用者數據比較。

## 優化的順序

如果不知道從哪裡開始，建議這個順序：

1. 先跑 Lighthouse，確認 LCP 元素與時間花在哪裡
2. 若 LCP 是圖片，檢查尺寸、格式和載入時機；若是文字，檢查字體與渲染阻塞
3. 檢查是否有 render-blocking 的資源
4. 優化第三方腳本的載入方式
5. 在相同條件下重複量測，再核對實際使用者資料，確認改善是否維持

比較前後結果時，要使用同一個頁面、相同的裝置與網路限制，並區分冷快取和暖快取。單次 Lighthouse 適合找線索，但容易受當次執行影響；實際使用者資料則反映另一段觀察期間，不能拿兩種數據直接當成同一場測試。

## 結語

首頁換了主圖，我會再測一次。前一版跑得快，不代表這張圖也載得快。

改善幅度也要和門檻一起看。假設 LCP 從 4 秒降到 3 秒，時間減少了 25%，但 3 秒仍屬於「待改善」。這個百分比描述的是 LCP 時間，不是整個網站的載入速度。要確認是否達到良好門檻，還得看實際使用者資料的第 75 百分位是否在 2.5 秒以內，不能只靠單次測試判斷。

---

站內相關文章：

- [SEO 優化攻略](/posts/seo-optimization-guide/)
- [瀏覽器是怎麼顯示網頁的？](/posts/how-browser-renders-webpage/)
