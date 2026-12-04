/**
 * 以 zh-TW 格式顯示日期，例如「2026年2月12日」。
 * @param {string|Date} date 日期物件或字串
 * @returns {string} 格式化後的日期字串
 */
export function formatDate(date) {
  const d = new Date(date);
  return d.toLocaleDateString("zh-TW", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/**
 * 將日期轉換為 ISO 字串，用於 <time datetime>、meta 標籤與結構化資料。
 * @param {string|Date} date 日期物件或字串
 * @returns {string} ISO 格式日期字串
 */
export function toISODate(date) {
  return new Date(date).toISOString();
}
