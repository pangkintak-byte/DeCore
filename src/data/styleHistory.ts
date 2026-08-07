// 风格图历史：生图后归档本次使用的风格/参考图，便于后续复用（点击重新采用）。
// 前端 mock：localStorage 持久化（"后台文件夹"的占位）。真机应改为写入 Tauri app data / OTICCE 目录。

export interface StyleHistoryItem {
  id: string;
  url: string; // dataURL 或静态路径
  name: string;
  createdAt: string; // ISO
}

const LS = "decorcore_style_history";
const MAX = 60;

function read(): StyleHistoryItem[] {
  try {
    const v = localStorage.getItem(LS);
    return v ? (JSON.parse(v) as StyleHistoryItem[]) : [];
  } catch {
    return [];
  }
}
function write(list: StyleHistoryItem[]) {
  localStorage.setItem(LS, JSON.stringify(list.slice(0, MAX)));
}

export function loadStyleHistory(): StyleHistoryItem[] {
  return read();
}

// 合并去重（按 url），新图在前
export function addStyleHistory(items: StyleHistoryItem[]) {
  const existing = read();
  const seen = new Set(existing.map((e) => e.url));
  const fresh = items.filter((i) => !seen.has(i.url));
  if (fresh.length) write([...fresh, ...existing]);
}

export function removeStyleHistory(id: string) {
  write(read().filter((e) => e.id !== id));
}
