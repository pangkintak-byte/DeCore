// Tauri IPC 封装 —— 浏览器环境自动降级为 mock（dev 预览可用）
// 调用约定：invoke<T>(cmd, args) → Rust command `cmd` 的返回值

// OTICCE 知识库快照（由 scripts/scan_oticce.mjs 生成，dev 预览与 Rust 壳共用一份数据契约）
import oticceIndex from "../data/oticce_index.json";

let isTauri = false;

try {
  // @ts-ignore
  isTauri = !!(window.__TAURI_INTERNALS__ || window.__TAURI__);
} catch {
  isTauri = false;
}

export function inTauri(): boolean {
  return isTauri;
}

export async function invoke<T = unknown>(
  cmd: string,
  args?: Record<string, unknown>
): Promise<T> {
  if (isTauri) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<T>(cmd, args);
  }
  // 浏览器降级：走 mock 层（无 Rust 时返回演示数据）
  return mockInvoke(cmd, args) as Promise<T>;
}

// 出图尺寸成本预估（mock，与 render.ts 一致；真机以 api.apiyi.com 账单为准）
const SIZE_COST: Record<string, number> = { "0.5K": 0.3, "1K": 0.8, "2K": 2.5, "4K": 6.0 };

// ---- 浏览器 mock（开发预览用，Tauri 壳内不会走到这里） ----
const mockDb: Record<string, unknown> = {
  appInfo: {
    name: "DeCore AI",
    version: "0.1.0",
    platform: "browser-mock",
  },
  // 产品清单由 OTICCE 快照驱动（真机由 Rust scan_knowledge 实时读取）
  products: (oticceIndex.products as Array<Record<string, unknown>>).map((p) => ({
    uid: String(p.uid || p.file || ""),
    code: String(p.code || ""),
    name: String(p.name || p.title || ""),
    wall: Number(p.wall || 0),
    brand: String(p.brand || ""),
    series: String(p.series || p.categoryLabel || ""),
    features: Array.isArray(p.features) ? (p.features as string[]) : [],
  })),
  renders: [] as Array<Record<string, unknown>>,
  renderSeq: 0,
  // P3 小红书套件（浏览器 mock 演示数据）
  intelList: [
    { id: 1, source: "tencent-news", title: "系统门窗成旧改热门品类，门窗置换需求抬头", summary: "近期家居建材板块对系统门窗关注度上升，旧窗改造带动内容热度。", tags: ["系统门窗", "旧改", "行业趋势"], created_at: "2026-07-30 09:12" },
    { id: 2, source: "aihot", title: "AI 出图助力家居种草，门窗商家起量标配", summary: "AI 辅助出图 + 一键排版正在成为门窗商家小红书起量的标配工具。", tags: ["AI种草", "门窗", "工具"], created_at: "2026-07-30 14:40" },
    { id: 3, source: "tavily", title: "极窄推拉门小红书爆款内容拆解", summary: "高互动笔记共性：大玻璃通透感 + 极窄边框特写 + 采光前后对比。", tags: ["极窄推拉门", "爆款", "推拉门"], created_at: "2026-07-31 08:05" },
  ] as Array<Record<string, unknown>>,
  ideaList: [
    { id: 1, title: "旧窗漏风实测：换系统窗后邻居来问了3次", tags: ["装修避坑", "系统门窗"], priority: 5, status: "todo", created_at: "2026-07-30 10:00" },
    { id: 2, title: "极窄推拉门 10 平大玻璃怎么选不踩坑", tags: ["推拉门", "大玻璃"], priority: 3, status: "doing", created_at: "2026-07-31 11:20" },
  ] as Array<Record<string, unknown>>,
  contentList: [
    { id: 1, title: "系统窗安装前后对比｜邻居以为我换了套房子", body: "换窗前：冬天漏风、窗外噪音大。\n换窗后：安静了，采光也通透。\n参数：断桥铝 88mm 壁厚、三玻两腔。", tags: ["系统门窗", "装修避坑"], product_code: "L8", material_id: undefined, status: "draft", created_at: "2026-07-31 12:00", updated_at: "2026-07-31 12:00" },
  ] as Array<Record<string, unknown>>,
  scheduleList: [
    { id: 1, content_id: 1, platform: "xhs", publish_at: "2026-08-01T09:00:00", status: "pending", title: "系统窗安装前后对比｜邻居以为我换了套房子", metrics: { likes: 120, collects: 45, follows: 8, heat: 88 } },
  ] as Array<Record<string, unknown>>,
  xhsSeq: 100,
  // P4 设置中心（非敏感默认项；API Key 走 localStorage 模拟密钥文件）
  settings: {
    resolution: "4K",
    aspect: "16:9",
    budget: "10",
    oticce_path: "C:\\Users\\Administrator\\WorkBuddy\\OTICCE",
    materials_path: "C:\\Users\\Administrator\\WorkBuddy\\DeCore\\data\\materials",
  } as Record<string, string>,
  stats: {
    rendersToday: 0,
    rendersTotal: 0,
    apiCost: 0,
    ideas: 0,
  },
};

async function mockInvoke(cmd: string, args?: Record<string, unknown>) {
  await new Promise((r) => setTimeout(r, 60));
  switch (cmd) {
    case "get_app_info":
      return mockDb.appInfo;
    case "list_products":
      return mockDb.products;
    case "scan_knowledge":
      // 返回 OTICCE 快照（目录树 + 品类 + 产品 + 全文检索文本）
      return oticceIndex;
    case "read_note": {
      // 按相对路径返回笔记原文（含 frontmatter 的完整 md）
      const target = String(args?.path ?? "");
      const find = (nodes: Array<Record<string, unknown>>): string => {
        for (const n of nodes) {
          if (n.type === "file" && n.path === target) return String(n.raw ?? "");
          if (n.children) {
            const r = find(n.children as Array<Record<string, unknown>>);
            if (r) return r;
          }
        }
        return "";
      };
      return { ok: true, path: target, raw: find(oticceIndex.tree as Array<Record<string, unknown>>) };
    }
    case "get_stats": {
      const renders = mockDb.renders as Array<Record<string, unknown>>;
      const today = new Date().toISOString().slice(0, 10);
      const cost = renders
        .filter((r) => r.status === "ok")
        .reduce((s, r) => s + (Number(r.cost) || 0), 0);
      const todayN = renders.filter((r) =>
        String(r.created_at).startsWith(today)
      ).length;
      return {
        rendersToday: todayN,
        rendersTotal: renders.length,
        apiCost: Number(cost.toFixed(2)),
        ideas: 0,
      };
    }
    case "create_render": {
      const renders = mockDb.renders as Array<Record<string, unknown>>;
      const products = mockDb.products as Array<Record<string, unknown>>;
      const code = String(args?.productCode ?? "");
      const prod = products.find((p) => p.code === code) || {};
      const size = String(args?.resolution ?? "4K");
      const rec = {
        id: ++(mockDb.renderSeq as number),
        product_code: code,
        product_name: (prod.name as string) || code,
        resolution: size,
        aspect: String(args?.aspect ?? "16:9"),
        mode: String(args?.mode ?? "malaysia"),
        cost: SIZE_COST[size] ?? 6.0,
        status: "ok",
        image: "", // 浏览器 mock 不产图，前端用 demoImage 占位
        prompt: String(args?.prompt ?? ""),
        created_at: new Date().toISOString().slice(0, 16).replace("T", " "),
      };
      renders.unshift(rec);
      return rec;
    }
    case "list_renders":
      return mockDb.renders;
    case "get_render": {
      const renders = mockDb.renders as Array<Record<string, unknown>>;
      const id = Number(args?.id);
      return renders.find((r) => r.id === id) ?? { ok: false, error: "not found" };
    }
    case "delete_render": {
      const renders = mockDb.renders as Array<Record<string, unknown>>;
      const id = Number(args?.id);
      mockDb.renders = renders.filter((r) => r.id !== id);
      return { ok: true };
    }
    // ===== P3 小红书套件 =====
    case "list_intel":
      return mockDb.intelList;
    case "save_intel": {
      const rec = {
        id: ++(mockDb.xhsSeq as number),
        source: String(args?.source || "manual"),
        title: String(args?.title || ""),
        url: args?.url ? String(args.url) : undefined,
        summary: args?.summary ? String(args.summary) : undefined,
        tags: Array.isArray(args?.tags) ? (args.tags as string[]) : [],
        created_at: new Date().toISOString().slice(0, 16).replace("T", " "),
      };
      (mockDb.intelList as Array<Record<string, unknown>>).unshift(rec);
      return rec;
    }
    case "delete_intel": {
      mockDb.intelList = (mockDb.intelList as Array<Record<string, unknown>>).filter(
        (x) => x.id !== Number(args?.id)
      );
      return { ok: true };
    }
    case "list_ideas":
      return mockDb.ideaList;
    case "save_idea": {
      const rec = {
        id: ++(mockDb.xhsSeq as number),
        title: String(args?.title || ""),
        tags: Array.isArray(args?.tags) ? (args.tags as string[]) : [],
        priority: Number(args?.priority || 3),
        status: String(args?.status || "todo"),
        source: args?.source ? String(args.source) : undefined,
        created_at: new Date().toISOString().slice(0, 16).replace("T", " "),
      };
      (mockDb.ideaList as Array<Record<string, unknown>>).unshift(rec);
      return rec;
    }
    case "update_idea": {
      const it = (mockDb.ideaList as Array<Record<string, unknown>>).find(
        (x) => x.id === Number(args?.id)
      );
      if (it && args?.status) it.status = String(args.status);
      return { ok: true };
    }
    case "delete_idea": {
      mockDb.ideaList = (mockDb.ideaList as Array<Record<string, unknown>>).filter(
        (x) => x.id !== Number(args?.id)
      );
      return { ok: true };
    }
    case "list_contents":
      return mockDb.contentList;
    case "save_content": {
      const now = new Date().toISOString().slice(0, 16).replace("T", " ");
      const rec = {
        id: ++(mockDb.xhsSeq as number),
        title: String(args?.title || ""),
        body: String(args?.body || ""),
        tags: Array.isArray(args?.tags) ? (args.tags as string[]) : [],
        product_code: args?.productCode ? String(args.productCode) : undefined,
        material_id: args?.materialId ? Number(args.materialId) : undefined,
        status: String(args?.status || "draft"),
        created_at: now,
        updated_at: now,
      };
      (mockDb.contentList as Array<Record<string, unknown>>).unshift(rec);
      return rec;
    }
    case "delete_content": {
      mockDb.contentList = (mockDb.contentList as Array<Record<string, unknown>>).filter(
        (x) => x.id !== Number(args?.id)
      );
      return { ok: true };
    }
    case "list_schedules":
      return mockDb.scheduleList;
    case "save_schedule": {
      const rec = {
        id: ++(mockDb.xhsSeq as number),
        content_id: args?.contentId ? Number(args.contentId) : undefined,
        platform: String(args?.platform || "xhs"),
        publish_at: args?.publishAt ? String(args.publishAt) : undefined,
        status: String(args?.status || "pending"),
        title: args?.title ? String(args.title) : undefined,
        metrics: {},
      };
      (mockDb.scheduleList as Array<Record<string, unknown>>).unshift(rec);
      return rec;
    }
    case "update_schedule": {
      const s = (mockDb.scheduleList as Array<Record<string, unknown>>).find(
        (x) => x.id === Number(args?.id)
      );
      if (s) {
        if (args?.status) s.status = String(args.status);
        if (args?.metrics) s.metrics = JSON.parse(String(args.metrics));
      }
      return { ok: true };
    }
    case "delete_schedule": {
      mockDb.scheduleList = (mockDb.scheduleList as Array<Record<string, unknown>>).filter(
        (x) => x.id !== Number(args?.id)
      );
      return { ok: true };
    }
    case "write_note": {
      // dev 预览：不真写文件系统，仅返回成功（真机由 Rust write_note 写入 OTICCE 固定目录）
      const p = String(args?.path || "");
      if (!p.startsWith("00_运营/小红书/内容输出/")) {
        return { ok: false, error: `安全写回被拒绝：path 必须以 00_运营/小红书/内容输出/ 开头（当前：${p}）` };
      }
      return { ok: true, path: p, written: `<mock:${p}>` };
    }
    // ===== P4 设置中心 =====
    case "get_setting": {
      const k = String(args?.key || "");
      const s = (mockDb.settings as Record<string, string>)[k];
      return s === undefined ? undefined : s;
    }
    case "set_setting": {
      const k = String(args?.key || "");
      (mockDb.settings as Record<string, string>)[k] = String(args?.value ?? "");
      return { ok: true };
    }
    case "get_secret": {
      // dev 预览：用 localStorage 模拟 ~/.workbuddy/.decorcore/secrets.json
      const k = String(args?.name || "");
      const raw = localStorage.getItem("decorcore_secret_" + k);
      return raw === null ? undefined : raw;
    }
    case "set_secret": {
      const k = String(args?.name || "");
      const v = String(args?.value ?? "");
      if (v) localStorage.setItem("decorcore_secret_" + k, v);
      else localStorage.removeItem("decorcore_secret_" + k);
      return { ok: true };
    }
    case "health":
      return { ok: true, source: "mock" };
    default:
      return { ok: false, error: `mock: unknown command ${cmd}` };
  }
}
