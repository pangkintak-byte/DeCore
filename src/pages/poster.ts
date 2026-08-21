// 海报模板 · 一键生成 3:4 竖版海报（Canvas 渲染，纯前端）
// 对应 skill：xhs-3x4-poster-generator（互橙 OranAI 卡片风格，1080×1440）
// 交互：封面点击选风格（非下拉）→ 填写内容 → 一键生成 → 预览/下载/存资产/历史
import { addImageAssets } from "../lib/assets";

const HIST_KEY = "decorcore_poster_history";
const W = 1080;
const H = 1440;
const MX = 80;
const MY = 60;
const CW = W - 2 * MX;

// ---------- 风格预设（封面点击选择） ----------
interface Palette {
  background: string;
  surface: string;
  surface_alt: string;
  text_primary: string;
  text_secondary: string;
  text_muted: string;
  accent: string;
  accent_light: string;
  border: string;
  footerStyle: "accent" | "dark";
  titleColor: string;
}
interface StyleDef {
  id: string;
  name: string;
  desc: string;
  palette: Palette;
}

const STYLES: StyleDef[] = [
  {
    id: "oran",
    name: "互橙卡片",
    desc: "经典互橙 OranAI 卡片风，白底橙点缀",
    palette: {
      background: "#FAFAFA", surface: "#FFFFFF", surface_alt: "#F5F5F5",
      text_primary: "#1A1A1A", text_secondary: "#666666", text_muted: "#999999",
      accent: "#FF6B35", accent_light: "#FFF0E8", border: "#E8E8E8",
      footerStyle: "accent", titleColor: "#1A1A1A",
    },
  },
  {
    id: "tech",
    name: "科技蓝",
    desc: "清爽科技感，蓝白主调",
    palette: {
      background: "#F5F8FF", surface: "#FFFFFF", surface_alt: "#EEF3FD",
      text_primary: "#14213D", text_secondary: "#5A6B8C", text_muted: "#93A1BD",
      accent: "#2D7FF9", accent_light: "#E8F1FE", border: "#DCE6F7",
      footerStyle: "accent", titleColor: "#14213D",
    },
  },
  {
    id: "aurora",
    name: "极光深空",
    desc: "深空底 + 极光蓝，高对比吸睛",
    palette: {
      background: "#0E1526", surface: "#16213A", surface_alt: "#1B2740",
      text_primary: "#F2F6FF", text_secondary: "#A8B4CC", text_muted: "#6B7890",
      accent: "#00D2FF", accent_light: "#103044", border: "#23314F",
      footerStyle: "dark", titleColor: "#F2F6FF",
    },
  },
  {
    id: "guochao",
    name: "活力国潮",
    desc: "暖米底 + 中国红，国潮品牌感",
    palette: {
      background: "#FBF4EC", surface: "#FFFFFF", surface_alt: "#F6EAE0",
      text_primary: "#3A2A20", text_secondary: "#7A6252", text_muted: "#A89283",
      accent: "#C8421F", accent_light: "#FBE8DC", border: "#EDDCCB",
      footerStyle: "accent", titleColor: "#3A2A20",
    },
  },
  {
    id: "luxury",
    name: "高端商务",
    desc: "米灰底 + 香槟金，沉稳高级",
    palette: {
      background: "#F4F1EC", surface: "#FFFFFF", surface_alt: "#EFEAE2",
      text_primary: "#241F18", text_secondary: "#6E6353", text_muted: "#9C9180",
      accent: "#B08D3E", accent_light: "#F3EADB", border: "#E4DCCB",
      footerStyle: "dark", titleColor: "#241F18",
    },
  },
  {
    id: "warm",
    name: "温暖生活",
    desc: "奶油底 + 陶土橙，生活美学",
    palette: {
      background: "#FDF6EE", surface: "#FFFFFF", surface_alt: "#F7EBDD",
      text_primary: "#3B2B21", text_secondary: "#7B6453", text_muted: "#A8907E",
      accent: "#C96F4A", accent_light: "#FBEAE0", border: "#EFDFCE",
      footerStyle: "accent", titleColor: "#3B2B21",
    },
  },
  {
    id: "macaron",
    name: "马卡龙粉",
    desc: "柔粉少女感，甜甜圈配色",
    palette: {
      background: "#FDF2F6", surface: "#FFFFFF", surface_alt: "#F9E3EC",
      text_primary: "#47233A", text_secondary: "#8A5F79", text_muted: "#B896A8",
      accent: "#E8639C", accent_light: "#FDE7F0", border: "#F3D2E1",
      footerStyle: "accent", titleColor: "#47233A",
    },
  },
  {
    id: "fresh",
    name: "清新绿",
    desc: "浅绿自然，健康有机感",
    palette: {
      background: "#F2FAF4", surface: "#FFFFFF", surface_alt: "#E6F3EA",
      text_primary: "#1E3A2B", text_secondary: "#5C7A68", text_muted: "#8FA89A",
      accent: "#2FA45F", accent_light: "#E2F3E8", border: "#D5E8DB",
      footerStyle: "accent", titleColor: "#1E3A2B",
    },
  },
];

// ---------- 内容配置 ----------
interface PosterItem {
  icon: string;
  title: string;
  desc: string;
}
interface PosterCfg {
  brand: string;
  title: string;
  subtitle: string;
  highlight: string; // 支持 {关键词} 标记 → accent 色
  sectionTitle: string;
  items: PosterItem[];
  footer: string;
  accent: string; // 主题色覆盖（留空用风格默认）
}

const SAMPLE: PosterCfg = {
  brand: "互橙OranAI · AI创新伙伴",
  title: "为什么选择\nAll in AI?",
  subtitle: "因为我们看到了三个不可逆的变化",
  highlight: "我们不是{会AI的服务商}，而是{AI创新伙伴}。",
  sectionTitle: "这一定位包含三层含义：",
  items: [
    { icon: "🔍", title: "用户找信息的方式变了", desc: "从搜索关键词点链接，变成向AI提问直接获取答案。" },
    { icon: "🧠", title: "AI 开始代替人工", desc: "内容生产、客服、流程自动化进入普惠阶段。" },
  ],
  footer: "AI友好型网站建设 | AI数智产品开发 | AI应用培训",
  accent: "",
};

const DEFAULT_CFG: PosterCfg = { ...SAMPLE, items: SAMPLE.items.map((i) => ({ ...i })) };

// ---------- 工具 ----------
function esc(s: string): string {
  return String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!)
  );
}
function toast(msg: string) {
  let t = document.getElementById("wb-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "wb-toast";
    t.style.cssText =
      "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border-primary);padding:10px 18px;border-radius:999px;font-size:13px;z-index:9999;box-shadow:0 6px 24px rgba(0,0,0,.18)";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  (t as HTMLElement).style.opacity = "1";
  setTimeout(() => ((t as HTMLElement).style.opacity = "0"), 1800);
}
function isLatin(ch: string): boolean {
  const o = ch.charCodeAt(0);
  return (
    (o >= 0x41 && o <= 0x5a) || (o >= 0x61 && o <= 0x7a) || (o >= 0x30 && o <= 0x39) || ".,!?;:'\"-–—_/()[]{}@#$%&*+=|<>~`".includes(ch)
  );
}
function tokenize(text: string): { kind: "cn" | "latin" | "space"; txt: string }[] {
  const out: { kind: "cn" | "latin" | "space"; txt: string }[] = [];
  let buf = "";
  const flush = (kind: "cn" | "latin" | "space") => {
    if (buf) {
      out.push({ kind, txt: buf });
      buf = "";
    }
  };
  for (const ch of text) {
    if (isLatin(ch)) {
      flush("cn");
      buf += ch;
    } else if (ch.trim()) {
      flush("latin");
      buf += ch;
    } else {
      flush("latin");
      flush("space");
      out.push({ kind: "space", txt: ch });
    }
  }
  flush("cn");
  flush("latin");
  return out;
}

function cnFont(px: number, weight = ""): string {
  return `${weight} ${px}px "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif`;
}

/** 圆角矩形 path（兼容无 roundRect 的环境） */
function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

/** 文本按 token 换行，返回 { text, width, height } 行集 */
function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: string,
  maxW: number,
  lineH: number
): { segs: { kind: "cn" | "latin"; txt: string }[][]; height: number } {
  const old = ctx.font;
  ctx.font = font;
  const lines: { kind: "cn" | "latin"; txt: string }[][] = [];
  let cur: { kind: "cn" | "latin"; txt: string }[] = [];
  let curW = 0;
  for (const para of text.split("\n")) {
    for (const tok of tokenize(para)) {
      if (tok.kind === "space") {
        cur.push({ kind: "latin", txt: " " });
        curW += ctx.measureText(" ").width;
        continue;
      }
      const w = ctx.measureText(tok.txt).width;
      if (curW + w > maxW && cur.length) {
        lines.push(cur);
        cur = [];
        curW = 0;
      }
      cur.push({ kind: tok.kind, txt: tok.txt });
      curW += w;
    }
    lines.push(cur);
    cur = [];
    curW = 0;
  }
  // 去掉空的最后一行
  while (lines.length && lines[lines.length - 1].length === 0) lines.pop();
  ctx.font = old;
  return { segs: lines, height: lines.length * lineH };
}

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - s);
  ctx.lineTo(cx + s * 0.25, cy - s * 0.25);
  ctx.lineTo(cx + s, cy);
  ctx.lineTo(cx + s * 0.25, cy + s * 0.25);
  ctx.lineTo(cx, cy + s);
  ctx.lineTo(cx - s * 0.25, cy + s * 0.25);
  ctx.lineTo(cx - s, cy);
  ctx.lineTo(cx - s * 0.25, cy - s * 0.25);
  ctx.closePath();
  ctx.fill();
}

function drawShadowCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string
) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.08)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

// ---------- 主渲染引擎（与 skill 排版一致） ----------
function renderPosterToCanvas(
  canvas: HTMLCanvasElement,
  cfg: PosterCfg,
  palette: Palette
) {
  const ctx = canvas.getContext("2d")!;
  canvas.width = W;
  canvas.height = H;
  ctx.clearRect(0, 0, W, H);

  const colors = {
    ...palette,
    accent: cfg.accent && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(cfg.accent) ? cfg.accent : palette.accent,
  };

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, W, H);

  let y = MY;
  const x = MX;

  // ---- 品牌栏 ----
  if (cfg.brand.trim()) {
    const { segs } = wrapLines(ctx, cfg.brand.trim(), cnFont(22), CW, 31);
    ctx.font = cnFont(22);
    ctx.fillStyle = colors.text_secondary;
    for (const line of segs) {
      let cx = x;
      for (const s of line) {
        ctx.fillText(s.txt, cx, y + 22);
        cx += ctx.measureText(s.txt).width;
      }
      y += 31;
    }
    y += 50; // 品牌栏下间距
  }

  // ---- 主标题 + 星形装饰 ----
  if (cfg.title.trim()) {
    const titleH = 56;
    const { segs, height } = wrapLines(ctx, cfg.title.trim(), cnFont(titleH, "bold"), CW, Math.round(titleH * 1.2));
    ctx.font = cnFont(titleH, "bold");
    ctx.fillStyle = colors.titleColor;
    for (const line of segs) {
      let cx = x;
      for (const s of line) {
        ctx.fillText(s.txt, cx, y + titleH);
        cx += ctx.measureText(s.txt).width;
      }
      y += Math.round(titleH * 1.2);
    }
    // 星形装饰（第一行右上）
    drawSparkle(ctx, W - MX - 30, y - height + 26, 14, colors.accent);
    y += 32;
  }

  // ---- 副标题 ----
  if (cfg.subtitle.trim()) {
    const { segs } = wrapLines(ctx, cfg.subtitle.trim(), cnFont(28), CW, 44);
    ctx.font = cnFont(28);
    ctx.fillStyle = colors.text_secondary;
    for (const line of segs) {
      let cx = x;
      for (const s of line) {
        ctx.fillText(s.txt, cx, y + 28);
        cx += ctx.measureText(s.txt).width;
      }
      y += 44;
    }
    y += 44; // 副标题下间距
  }

  // ---- 高亮条（支持 {关键词} accent 高亮） ----
  if (cfg.highlight.trim()) {
    const padX = 36;
    const padY = 30;
    const innerW = CW - 2 * padX;
    const parts = parseAccents(cfg.highlight.trim());
    // 测高
    let maxH = 0;
    for (const p of parts) {
      const { height } = wrapLines(ctx, p.text, cnFont(32, "bold"), innerW, Math.round(32 * 1.45));
      maxH = Math.max(maxH, height);
    }
    const barH = maxH + 2 * padY;
    rr(ctx, x, y, CW, barH, 16);
    ctx.fillStyle = colors.surface_alt;
    ctx.fill();

    // 渲染段落（accent 高亮）
    let cy = y + padY;
    ctx.font = cnFont(32, "bold");
    for (const p of parts) {
      const { segs } = wrapLines(ctx, p.text, cnFont(32, "bold"), innerW, Math.round(32 * 1.45));
      for (const line of segs) {
        let cx = x + padX;
        ctx.fillStyle = p.accent ? colors.accent : colors.text_primary;
        for (const s of line) {
          ctx.fillText(s.txt, cx, cy + 32);
          cx += ctx.measureText(s.txt).width;
        }
        cy += Math.round(32 * 1.45);
      }
      // 段间不换行：accent 与正文同段时按连续渲染（height 已按最长计算）
    }
    y += barH + 44;
  }

  // ---- 列表卡片 ----
  const sectionTitle = cfg.sectionTitle.trim();
  const items = cfg.items.filter((i) => i.title.trim() || i.desc.trim());
  if (sectionTitle || items.length) {
    if (sectionTitle) {
      const { segs } = wrapLines(ctx, sectionTitle, cnFont(32, "bold"), CW, 45);
      ctx.font = cnFont(32, "bold");
      ctx.fillStyle = colors.text_primary;
      for (const line of segs) {
        let cx = x;
        for (const s of line) {
          ctx.fillText(s.txt, cx, y + 32);
          cx += ctx.measureText(s.txt).width;
        }
        y += 45;
      }
      y += 28;
    }

    for (const item of items) {
      const pad = 32;
      const textW = CW - 152;
      const tbox = wrapLines(ctx, item.title.trim(), cnFont(32, "bold"), textW, 45);
      const dbox = wrapLines(ctx, item.desc.trim(), cnFont(24), textW, 36);
      const cardH = Math.max(120, tbox.height + dbox.height + pad * 2 + 8);

      drawShadowCard(ctx, x, y, CW, cardH, 24, colors.surface);

      // 左侧 accent 竖条
      ctx.fillStyle = colors.accent;
      ctx.fillRect(x + 24, y + 28, 4, cardH - 56);

      // icon 圆角块
      if (item.icon.trim()) {
        rr(ctx, x + 48, y + (cardH - 80) / 2, 80, 80, 20);
        ctx.fillStyle = colors.accent;
        ctx.fill();
        ctx.font = cnFont(40);
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.icon.trim(), x + 88, y + cardH / 2 + 2);
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
      }

      const textX = x + 152;
      // 卡片标题
      ctx.font = cnFont(32, "bold");
      ctx.fillStyle = colors.text_primary;
      let ty = y + pad;
      for (const line of tbox.segs) {
        let cx = textX;
        for (const s of line) {
          ctx.fillText(s.txt, cx, ty + 32);
          cx += ctx.measureText(s.txt).width;
        }
        ty += 45;
      }
      // 卡片描述
      ctx.font = cnFont(24);
      ctx.fillStyle = colors.text_secondary;
      let dy = y + pad + tbox.height + 8;
      for (const line of dbox.segs) {
        let cx = textX;
        for (const s of line) {
          ctx.fillText(s.txt, cx, dy + 24);
          cx += ctx.measureText(s.txt).width;
        }
        dy += 36;
      }

      y += cardH + 24;
    }
  }

  // ---- 底部全宽条 ----
  if (cfg.footer.trim()) {
    const fbarH = 150;
    const fbarTop = H - fbarH;
    ctx.fillStyle = colors.footerStyle === "dark" ? "#1A1A1A" : colors.accent;
    ctx.fillRect(0, fbarTop, W, fbarH);

    const padX = 56;
    const innerW = W - 2 * padX;
    const { segs, height } = wrapLines(ctx, cfg.footer.trim(), cnFont(20), innerW - 40, 29);
    ctx.font = cnFont(20);
    ctx.fillStyle = colors.surface;
    // 箭头
    ctx.fillText("→", padX, fbarTop + (fbarH - height) / 2 + 20);
    let fy = fbarTop + (fbarH - height) / 2 + 20;
    for (const line of segs) {
      let cx = padX + 36;
      for (const s of line) {
        ctx.fillText(s.txt, cx, fy);
        cx += ctx.measureText(s.txt).width;
      }
      fy += 29;
    }
  }
}

function parseAccents(text: string): { text: string; accent: boolean }[] {
  const out: { text: string; accent: boolean }[] = [];
  let i = 0;
  let buf = "";
  let accent = false;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "{") {
      if (buf) {
        out.push({ text: buf, accent });
        buf = "";
      }
      accent = true;
      i++;
      continue;
    }
    if (ch === "}") {
      if (buf) {
        out.push({ text: buf, accent });
        buf = "";
      }
      accent = false;
      i++;
      continue;
    }
    buf += ch;
    i++;
  }
  if (buf) out.push({ text: buf, accent });
  return out;
}

// ---------- 页面 ----------
export function renderPoster(el: HTMLElement) {
  // 继承品牌 VI（一次性消费）
  const viRaw = sessionStorage.getItem("decorcore_brand_vi");
  let vi: any = null;
  if (viRaw) {
    try {
      vi = JSON.parse(viRaw);
    } catch {
      vi = null;
    }
    sessionStorage.removeItem("decorcore_brand_vi");
  }

  let selected = STYLES[0].id;
  let cfg: PosterCfg = {
    ...DEFAULT_CFG,
    items: DEFAULT_CFG.items.map((i) => ({ ...i })),
    accent: vi?.colors?.primary || "",
  };

  el.innerHTML = `
  <div class="page-head">
    <div class="hero-head">
      <h1 class="page-title">海报模板</h1>
      <p class="page-sub">选择风格封面 → 填写内容 → 一键生成 3:4 竖版海报（1080×1440）。</p>
    </div>
  </div>

  <div class="grid grid-2" style="align-items:start">
    <div class="card">
      <h3 class="section-title"><i data-lucide="layout-template"></i>1 · 选择风格（点击封面）</h3>
      <div id="poster-styles" class="poster-grid">
        ${STYLES.map(
          (s) => `
        <div class="poster-cover" data-style="${s.id}" title="${esc(s.desc)}">
          <canvas width="270" height="360" class="poster-cover-canvas"></canvas>
          <span class="poster-cover-name">${esc(s.name)}</span>
        </div>`
        ).join("")}
      </div>
      <div class="field" style="margin-top:14px">
        <label>主题色覆盖（可选，留空用风格默认）</label>
        <div style="display:flex;gap:8px;align-items:center">
          <input type="color" class="input" id="p-accent" style="width:52px;padding:4px;height:38px" value="${cfg.accent || "#FF6B35"}" />
          <input class="input" id="p-accent-hex" placeholder="#FF6B35" value="${cfg.accent}" style="font-family:var(--font-mono)" />
        </div>
      </div>
    </div>

    <div class="card">
      <h3 class="section-title"><i data-lucide="edit-3"></i>2 · 填写内容</h3>
      <div class="field">
        <label>品牌栏（顶部小字）</label>
        <input class="input" id="p-brand" value="${esc(cfg.brand)}" />
      </div>
      <div class="field">
        <label>主标题（可用 \\n 换行）</label>
        <textarea class="textarea" id="p-title" rows="2">${esc(cfg.title)}</textarea>
      </div>
      <div class="field">
        <label>副标题</label>
        <input class="input" id="p-subtitle" value="${esc(cfg.subtitle)}" />
      </div>
      <div class="field">
        <label>高亮条（{关键词} 内文字用主题色突出，可选）</label>
        <input class="input" id="p-highlight" value="${esc(cfg.highlight)}" />
      </div>
      <div class="field">
        <label>列表标题（可选）</label>
        <input class="input" id="p-section-title" value="${esc(cfg.sectionTitle)}" />
      </div>
      <div class="field">
        <label>列表卡片</label>
        <div id="p-items"></div>
        <button class="btn btn-secondary btn-sm" id="p-add-item" style="margin-top:8px"><i data-lucide="plus"></i>添加卡片</button>
      </div>
      <div class="field">
        <label>底部标签栏</label>
        <input class="input" id="p-footer" value="${esc(cfg.footer)}" />
      </div>
      <button class="btn btn-primary" id="p-generate" style="width:100%;margin-top:6px"><i data-lucide="sparkles"></i>一键生成海报</button>
    </div>
  </div>

  <div class="card" style="margin-top:24px">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <h3 class="section-title" style="margin:0"><i data-lucide="image"></i>3 · 预览</h3>
      <span id="p-style-name" class="tag tag-info"></span>
      <span class="tag tag-default">1080 × 1440 · 3:4</span>
      <div style="margin-left:auto;display:flex;gap:8px">
        <button class="btn btn-secondary btn-sm" id="p-download"><i data-lucide="download"></i>下载 PNG</button>
        <button class="btn btn-secondary btn-sm" id="p-save"><i data-lucide="archive"></i>存到素材资产中心</button>
      </div>
    </div>
    <div class="poster-preview-wrap">
      <canvas id="p-preview" class="poster-preview"></canvas>
    </div>
  </div>

  <div class="card" style="margin-top:24px">
    <h3 class="section-title"><i data-lucide="history"></i>生成历史</h3>
    <div id="p-history"></div>
  </div>`;

  // ---- 渲染风格封面（真实渲染引擎的小尺寸版） ----
  el.querySelectorAll<HTMLElement>(".poster-cover").forEach((card) => {
    const sid = card.dataset.style!;
    const style = STYLES.find((s) => s.id === sid)!;
    const canvas = card.querySelector("canvas")!;
    // 用风格默认色渲染样例（accent 覆盖用风格默认，保证封面即所见风格）
    renderPosterToCanvas(canvas, { ...DEFAULT_CFG, accent: "" }, style.palette);
    card.addEventListener("click", () => {
      selected = sid;
      syncSelect();
      renderPreview();
      toast(`已选择风格：${style.name}`);
    });
  });

  const syncSelect = () => {
    el.querySelectorAll<HTMLElement>(".poster-cover").forEach((c) =>
      c.classList.toggle("selected", c.dataset.style === selected)
    );
    const style = STYLES.find((s) => s.id === selected)!;
    const tag = el.querySelector("#p-style-name");
    if (tag) tag.textContent = `风格：${style.name}`;
    // 主题色覆盖默认跟随风格
    const accentHex = el.querySelector("#p-accent-hex") as HTMLInputElement;
    if (accentHex && !accentHex.value) {
      const accentColor = el.querySelector("#p-accent") as HTMLInputElement;
      accentColor.value = style.palette.accent;
    }
  };

  const readCfg = (): PosterCfg => {
    const g = (id: string) => (el.querySelector(id) as HTMLInputElement).value;
    return {
      brand: g("#p-brand"),
      title: g("#p-title"),
      subtitle: g("#p-subtitle"),
      highlight: g("#p-highlight"),
      sectionTitle: g("#p-section-title"),
      items: readItems(),
      footer: g("#p-footer"),
      accent: g("#p-accent-hex"),
    };
  };

  const readItems = (): PosterItem[] => {
    const rows = el.querySelectorAll<HTMLElement>(".p-item-row");
    const out: PosterItem[] = [];
    rows.forEach((r) => {
      out.push({
        icon: (r.querySelector(".p-it-icon") as HTMLInputElement).value,
        title: (r.querySelector(".p-it-title") as HTMLInputElement).value,
        desc: (r.querySelector(".p-it-desc") as HTMLInputElement).value,
      });
    });
    return out;
  };

  const renderItems = () => {
    const box = el.querySelector("#p-items")!;
    const items = readItems().length ? readItems() : cfg.items.length ? cfg.items : [{ icon: "", title: "", desc: "" }];
    box.innerHTML = items
      .map(
        (it) => `
      <div class="p-item-row" style="display:grid;grid-template-columns:70px 1fr 1fr 30px;gap:6px;margin-bottom:6px">
        <input class="input p-it-icon" placeholder="图标" value="${esc(it.icon)}" />
        <input class="input p-it-title" placeholder="标题" value="${esc(it.title)}" />
        <input class="input p-it-desc" placeholder="描述" value="${esc(it.desc)}" />
        <button class="btn btn-ghost btn-sm p-it-del" title="删除"><i data-lucide="x"></i></button>
      </div>`
      )
      .join("");
    box.querySelectorAll<HTMLElement>(".p-it-del").forEach((b) =>
      b.addEventListener("click", () => {
        const row = b.closest(".p-item-row");
        row?.remove();
        // 保留至少一行
        if (!el.querySelectorAll(".p-item-row").length) {
          renderItems();
        }
      })
    );
    import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
  };
  renderItems();

  // ---- 预览渲染（按当前配置，小尺寸 540×720） ----
  const renderPreview = () => {
    const style = STYLES.find((s) => s.id === selected)!;
    cfg = readCfg();
    const canvas = el.querySelector<HTMLCanvasElement>("#p-preview")!;
    const big = document.createElement("canvas");
    renderPosterToCanvas(big, cfg, style.palette);
    // 等比缩放到预览宽
    canvas.width = 540;
    canvas.height = 720;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(big, 0, 0, 540, 720);
  };

  // ---- 绑定输入 ----
  el.querySelector("#p-accent")!.addEventListener("input", (e) => {
    (el.querySelector("#p-accent-hex") as HTMLInputElement).value = (e.target as HTMLInputElement).value;
    renderPreview();
  });
  el.querySelector("#p-accent-hex")!.addEventListener("input", (e) => {
    const v = (e.target as HTMLInputElement).value;
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v)) {
      (el.querySelector("#p-accent") as HTMLInputElement).value = v;
    }
    renderPreview();
  });
  ["#p-brand", "#p-title", "#p-subtitle", "#p-highlight", "#p-section-title", "#p-footer"].forEach((id) => {
    el.querySelector(id)!.addEventListener("input", renderPreview);
  });
  el.querySelector("#p-items")!.addEventListener("input", renderPreview);
  el.querySelector("#p-add-item")!.addEventListener("click", () => {
    const box = el.querySelector("#p-items")!;
    const row = document.createElement("div");
    row.className = "p-item-row";
    row.style.cssText = "display:grid;grid-template-columns:70px 1fr 1fr 30px;gap:6px;margin-bottom:6px";
    row.innerHTML = `<input class="input p-it-icon" placeholder="图标" /><input class="input p-it-title" placeholder="标题" /><input class="input p-it-desc" placeholder="描述" /><button class="btn btn-ghost btn-sm p-it-del" title="删除"><i data-lucide="x"></i></button>`;
    box.appendChild(row);
    row.querySelector(".p-it-del")!.addEventListener("click", () => {
      row.remove();
      if (!el.querySelectorAll(".p-item-row").length) renderItems();
    });
    import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
    renderPreview();
  });

  const restoreCfg = (rec: HistRec) => {
    selected = rec.styleId;
    cfg = { ...rec.cfg, items: (rec.cfg.items || []).map((i) => ({ ...i })) };
    (el.querySelector("#p-brand") as HTMLInputElement).value = rec.cfg.brand;
    (el.querySelector("#p-title") as HTMLTextAreaElement).value = rec.cfg.title;
    (el.querySelector("#p-subtitle") as HTMLInputElement).value = rec.cfg.subtitle;
    (el.querySelector("#p-highlight") as HTMLInputElement).value = rec.cfg.highlight;
    (el.querySelector("#p-section-title") as HTMLInputElement).value = rec.cfg.sectionTitle;
    (el.querySelector("#p-footer") as HTMLInputElement).value = rec.cfg.footer;
    (el.querySelector("#p-accent-hex") as HTMLInputElement).value = rec.cfg.accent || "";
    renderItems();
    syncSelect();
    renderPreview();
    el.scrollIntoView({ behavior: "smooth" });
    toast(`已恢复：${rec.styleName}`);
  };

  // ---- 生成 / 下载 / 存资产 ----
  const renderFull = (): HTMLCanvasElement => {
    const style = STYLES.find((s) => s.id === selected)!;
    const c = document.createElement("canvas");
    renderPosterToCanvas(c, readCfg(), style.palette);
    return c;
  };

  el.querySelector("#p-generate")!.addEventListener("click", () => {
    renderPreview();
    const style = STYLES.find((s) => s.id === selected)!;
    const full = renderFull();
    // 历史存小缩略图 + 配置（可恢复/重新生成）
    const thumbCanvas = document.createElement("canvas");
    thumbCanvas.width = 270;
    thumbCanvas.height = 360;
    thumbCanvas.getContext("2d")!.drawImage(full, 0, 0, 270, 360);
    const thumb = thumbCanvas.toDataURL("image/jpeg", 0.7);
    const rec = {
      id: Date.now(),
      at: new Date().toLocaleString("zh-CN", { hour12: false }),
      styleId: selected,
      styleName: style.name,
      cfg: readCfg(),
      thumb,
    };
    const list = loadHist();
    list.unshift(rec);
    try {
      localStorage.setItem(HIST_KEY, JSON.stringify(list.slice(0, 20)));
    } catch {
      // 缩略图太多溢出：删旧重试
      try {
        localStorage.setItem(HIST_KEY, JSON.stringify(list.slice(0, 10)));
      } catch {
        /* ignore */
      }
    }
    renderHistory(el, restoreCfg);
    toast("海报已生成");
  });

  el.querySelector("#p-download")!.addEventListener("click", () => {
    const full = renderFull();
    const a = document.createElement("a");
    a.href = full.toDataURL("image/png");
    a.download = `poster-${Date.now()}.png`;
    a.click();
    toast("已下载 PNG");
  });

  el.querySelector("#p-save")!.addEventListener("click", () => {
    const full = renderFull();
    const dataUrl = full.toDataURL("image/png");
    const style = STYLES.find((s) => s.id === selected)!;
    const cfg2 = readCfg();
    const name = cfg2.brand.trim() || cfg2.title.split("\n")[0].trim() || "海报";
    const n = addImageAssets(
      [{ url: dataUrl, name: `${name}（${style.name}）` }],
      { board: "海报模板", source: "一键生成", type: "image", tags: ["海报", style.name] }
    );
    if (n > 0) toast("已保存到素材资产中心");
    else toast("保存失败（存储可能已满）");
  });

  // ---- VI 继承横幅 ----
  if (vi) {
    const banner = document.createElement("div");
    banner.className = "card";
    banner.style.cssText = "margin-bottom:20px;border-color:var(--accent-primary)";
    banner.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <i data-lucide="link" style="color:var(--accent-primary)"></i>
        <span style="color:var(--text-secondary);font-size:13px">已继承品牌全案 <b style="color:var(--text-primary)">${esc(vi.name || "")}</b> 的 VI 主色：</span>
        <span class="vi-swatch" style="background:${vi.colors?.primary || "#999"}"></span>
        <span class="vi-swatch" style="background:${vi.colors?.secondary || "#999"}"></span>
        <span class="vi-swatch" style="background:${vi.colors?.accent || "#999"}"></span>
        <button class="btn btn-ghost btn-sm" id="p-vi-clear" style="margin-left:auto">清除 VI</button>
      </div>`;
    el.insertBefore(banner, el.querySelector(".grid"));
    banner.querySelector("#p-vi-clear")!.addEventListener("click", () => {
      banner.remove();
      (el.querySelector("#p-accent-hex") as HTMLInputElement).value = "";
      renderPreview();
      toast("已清除继承的 VI");
    });
  }

  syncSelect();
  renderPreview();
  renderHistory(el, restoreCfg);
  import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
}

interface HistRec {
  id: number;
  at: string;
  styleId: string;
  styleName: string;
  cfg: PosterCfg;
  thumb: string;
}

function loadHist(): HistRec[] {
  try {
    return JSON.parse(localStorage.getItem(HIST_KEY) || "[]");
  } catch {
    return [];
  }
}

function renderHistory(el: HTMLElement, restore: (rec: HistRec) => void) {
  const box = el.querySelector("#p-history")!;
  const list = loadHist();
  if (!list.length) {
    box.innerHTML = `<div class="kh-empty">暂无生成记录。选择风格填写内容后，点击「一键生成海报」。</div>`;
    return;
  }
  box.innerHTML = `<div class="poster-grid hist">${list
    .map(
      (r) => `
    <div class="poster-cover hist" data-hist="${r.id}">
      <img class="poster-cover-canvas" src="${r.thumb}" alt="" />
      <span class="poster-cover-name">${esc(r.styleName)} · ${esc(r.at)}</span>
      <div class="poster-cover-actions">
        <button class="btn btn-sm btn-ghost p-h-restore" data-id="${r.id}" title="恢复配置"><i data-lucide="rotate-ccw"></i></button>
        <button class="btn btn-sm btn-ghost p-h-download" data-id="${r.id}" title="重新生成并下载"><i data-lucide="download"></i></button>
        <button class="btn btn-sm btn-ghost p-h-del" data-id="${r.id}" title="删除"><i data-lucide="trash-2"></i></button>
      </div>
    </div>`
    )
    .join("")}</div>`;

  box.querySelectorAll<HTMLElement>(".p-h-restore").forEach((b) =>
    b.addEventListener("click", () => {
      const rec = list.find((r) => r.id === Number(b.dataset.id))!;
      restore(rec);
    })
  );
  box.querySelectorAll<HTMLElement>(".p-h-download").forEach((b) =>
    b.addEventListener("click", () => {
      const rec = list.find((r) => r.id === Number(b.dataset.id))!;
      const style = STYLES.find((s) => s.id === rec.styleId) || STYLES[0];
      const c = document.createElement("canvas");
      renderPosterToCanvas(c, rec.cfg, style.palette);
      const a = document.createElement("a");
      a.href = c.toDataURL("image/png");
      a.download = `poster-${rec.id}.png`;
      a.click();
      toast("已下载 PNG");
    })
  );
  box.querySelectorAll<HTMLElement>(".p-h-del").forEach((b) =>
    b.addEventListener("click", () => {
      const id = Number(b.dataset.id);
      localStorage.setItem(HIST_KEY, JSON.stringify(loadHist().filter((r) => r.id !== id)));
      // 删除后刷新历史（restore 回调在当前页上下文内不可用，直接重建）
      const box = el.querySelector("#p-history")!;
      const list2 = loadHist();
      if (!list2.length) {
        box.innerHTML = `<div class="kh-empty">暂无生成记录。选择风格填写内容后，点击「一键生成海报」。</div>`;
      } else {
        box.querySelector(`.poster-cover.hist[data-hist="${id}"]`)?.remove();
      }
    })
  );
  import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
}
