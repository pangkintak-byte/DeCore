// 素材资产中心 · 跨板块共享素材仓库
// 统一收纳：生图结果 / 反推参考图 / 字体 / 模板，全站可写入与调取。
// 数据层：localStorage（个人工作台场景下足够；后续可换 IndexedDB / 后端）。

export type AssetType = "image" | "reference" | "font" | "template";

export interface Asset {
  id: string;
  type: AssetType;
  name: string;
  dataUrl?: string; // image / reference：base64
  meta?: string; // font：font-family 字符串；template：说明/备注
  tags: string[];
  board: string; // 来源板块，如「AI 生图」「反推提示词」
  source?: string; // 来源动作，如「场景图生成」「上传参考图」
  createdAt: string; // ISO
}

const KEY = "decorcore_assets";
const MAX = 600;

export function loadAssets(): Asset[] {
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveAll(list: Asset[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    // 配额溢出：丢弃最旧的 20% 后重试一次
    if (list.length > 20) {
      try {
        localStorage.setItem(KEY, JSON.stringify(list.slice(0, Math.floor(list.length * 0.8))));
        return true;
      } catch {
        /* ignore */
      }
    }
    return false;
  }
}

function uid(): string {
  return "a_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
}

export function addAsset(partial: Partial<Asset> & { type: AssetType; name: string }): Asset {
  const a: Asset = {
    id: uid(),
    type: partial.type,
    name: partial.name,
    dataUrl: partial.dataUrl,
    meta: partial.meta,
    tags: partial.tags || [],
    board: partial.board || "未分类",
    source: partial.source,
    createdAt: new Date().toISOString(),
  };
  const list = loadAssets();
  list.unshift(a);
  saveAll(list.slice(0, MAX));
  return a;
}

export function deleteAsset(id: string): void {
  saveAll(loadAssets().filter((a) => a.id !== id));
}

export interface AssetFilter {
  type?: AssetType | "all";
  tag?: string;
  q?: string;
}

export function getAssets(filter?: AssetFilter): Asset[] {
  let list = loadAssets();
  if (filter?.type && filter.type !== "all") list = list.filter((a) => a.type === filter.type);
  if (filter?.tag) list = list.filter((a) => a.tags.includes(filter.tag!));
  if (filter?.q) {
    const q = filter.q.trim().toLowerCase();
    if (q) list = list.filter((a) => a.name.toLowerCase().includes(q) || (a.meta || "").toLowerCase().includes(q) || a.tags.join(" ").toLowerCase().includes(q));
  }
  return list;
}

export function allTags(): string[] {
  const set = new Set<string>();
  loadAssets().forEach((a) => a.tags.forEach((t) => set.add(t)));
  return [...set];
}

// 批量写入图片类素材（生图结果 / 参考图），返回成功条数
export function addImageAssets(
  items: { url: string; name: string }[],
  opts: { board?: string; source?: string; type?: "image" | "reference"; tags?: string[] } = {}
): number {
  let n = 0;
  for (const it of items) {
    if (!it.url) continue;
    addAsset({
      type: opts.type || "image",
      name: it.name || `素材 ${new Date().toLocaleDateString("zh-CN")}`,
      dataUrl: it.url,
      board: opts.board || "素材资产中心",
      source: opts.source,
      tags: opts.tags || [],
    });
    n++;
  }
  return n;
}

// 把品牌 VI 归档为模板类素材，便于全站复用
export function saveBrandViAsset(data: {
  name: string;
  colors: { primary: string; secondary: string; accent: string };
  fonts: { heading: string; body: string };
}): Asset {
  const meta = `主色 ${data.colors.primary} / 辅色 ${data.colors.secondary} / 点缀 ${data.colors.accent}\n标题字体 ${data.fonts.heading}\n正文字体 ${data.fonts.body}`;
  return addAsset({
    type: "template",
    name: `${data.name} · VI 规范`,
    meta,
    board: "品牌全案",
    source: "归档 VI",
    tags: ["VI", "品牌"],
  });
}
