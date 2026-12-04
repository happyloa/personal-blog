const LOADED_KEY = "cjk-fonts-loaded";

// 隱私模式或停用儲存空間時 sessionStorage 會拋錯，這時當成第一次進站處理。
function loadedBefore() {
  try {
    return sessionStorage.getItem(LOADED_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberLoaded() {
  try {
    sessionStorage.setItem(LOADED_KEY, "1");
  } catch {
    // 無法寫入時，下一頁仍照第一次進站的方式處理。
  }
}

// 不讓外部中文字型的樣式表阻塞內容繪製；載入失敗時繼續使用系統字型。
export function initFonts() {
  const stylesheet = document.querySelector("link#cjk-fonts");
  if (!(stylesheet instanceof HTMLLinkElement)) return;

  const apply = () => {
    stylesheet.media = "all";
    rememberLoaded();
  };

  // 這個分頁第一次進站時，先讓內容以系統字型完成首次繪製，再套用中文字型，
  // 避免下載字型拖慢首次繪製。之後換頁時字型多半已在快取，立即套用，
  // 才不會每一頁都先閃一次系統字型。
  // 站上刻意不用 @view-transition：轉場進行中切換這個樣式表的 media，
  // Chromium 會中止轉場並丟出 InvalidStateError。
  const applyFonts = loadedBefore()
    ? apply
    : () => requestAnimationFrame(() => requestAnimationFrame(apply));

  // 快取可能讓 load 事件早於模組執行，這時直接套用已載入的樣式表。
  if (stylesheet.sheet) applyFonts();
  else stylesheet.addEventListener("load", applyFonts, { once: true });
}
