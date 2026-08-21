// 品牌PPT · 框架页
// 定位：把大纲/图片/文字一键生成可编辑 PPT，套用不同生成引擎与风格。
// 本轮为框架：UI 完整可用，真实生成后续接入对应 ppt-skill。

const HIST_KEY = "decorcore_ppt_history";

interface PptTask {
  id: number;
  title: string;
  engine: string;
  style: string;
  pages: string[];
  inputs: string[];
  at: string;
}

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

const ENGINES = [
  { id: "dashi", label: "dashi-ppt（轻拟态 / 多主题，离线 HTML）" },
  { id: "guizang", label: "guizang-ppt（横向翻页 WebGL）" },
  { id: "tencent", label: "tencent-pptx（标准可编辑 .pptx）" },
  { id: "baoyu", label: "baoyu-slide-deck（图片式幻灯片）" },
  { id: "paperjsx", label: "paperjsx / pptx-generator（JSON 驱动）" },
];
const STYLES = [
  "科技蓝",
  "极光蓝深空",
  "电光蓝活力",
  "轻拟态",
  "杂志风",
  "国潮",
  "极简白",
  "继承品牌VI",
];
const PAGE_BLOCKS = [
  "封面",
  "目录",
  "章节幕封",
  "内容页",
  "数据大字报",
  "图片网格",
  "结尾",
];
const INPUT_MODES = [
  "上传内容大纲（md/docx/txt）",
  "上传图片素材（自动按页归类）",
  "表单填写逐页文字",
  "导入历史文案 / 笔记",
];

export function renderBrandPpt(el: HTMLElement) {
  // 继承「品牌全案」传递的 VI（一次性消费）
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

  const viBanner = vi
    ? `<div class="card" style="margin-bottom:20px;border-color:var(--accent-primary)">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <i data-lucide="link" style="color:var(--accent-primary)"></i>
          <span style="color:var(--text-secondary);font-size:13px">已继承品牌全案 <b style="color:var(--text-primary)">${esc(vi.name || "")}</b> 的 VI：</span>
          <span class="vi-swatch" style="background:${vi.colors?.primary || "#999"}"></span>
          <span class="vi-swatch" style="background:${vi.colors?.secondary || "#999"}"></span>
          <span class="vi-swatch" style="background:${vi.colors?.accent || "#999"}"></span>
          <span class="tag tag-default" style="font-size:11px">标题字体：${esc(vi.fonts?.heading || "—")}</span>
          <span class="tag tag-default" style="font-size:11px">正文字体：${esc(vi.fonts?.body || "—")}</span>
          <button class="btn btn-ghost btn-sm" id="vi-clear" style="margin-left:auto">清除 VI</button>
        </div>
      </div>`
    : "";

  el.innerHTML = `
  <div class="page-head">
    <div class="hero-head">
      <h1 class="page-title">品牌PPT</h1>
      <p class="page-sub">把大纲 / 图片 / 文字，套用不同引擎与风格，一键生成可编辑 PPT。</p>
    </div>
  </div>

  ${viBanner}

  <div class="grid grid-2" style="align-items:start">
    <div class="card">
      <h3 class="section-title"><i data-lucide="upload"></i>1 · 输入内容</h3>
      <div id="ppt-inputs" class="kh-chips" style="margin-bottom:6px">
        ${INPUT_MODES.map(
          (m, i) =>
            `<button class="tag tag-default ppt-input" data-i="${i}" style="cursor:pointer">${esc(m)}</button>`
        ).join("")}
      </div>
      <div class="field" style="margin-top:14px">
        <label>标题 / 主题</label>
        <input class="input" id="ppt-title" placeholder="例如：壹只马传媒品牌介绍" />
      </div>
      <div class="field">
        <label>内容大纲（每行一个要点，可选）</label>
        <textarea class="textarea" id="ppt-outline" rows="5" placeholder="01 公司简介&#10;02 服务范围&#10;03 案例展示&#10;04 联系我们"></textarea>
      </div>
      <div class="ref-uploader" id="ppt-uploader" style="padding:18px">
        <div class="ref-uploader-empty">
          <i data-lucide="image-plus"></i>
          <span>点击 / 拖拽上传图片素材（可选）</span>
        </div>
      </div>
    </div>

    <div class="card">
      <h3 class="section-title"><i data-lucide="palette"></i>2 · 生成设置</h3>
      <div class="field">
        <label>生成引擎</label>
        <select class="select" id="ppt-engine">
          ${ENGINES.map((e) => `<option value="${e.id}">${esc(e.label)}</option>`).join("")}
        </select>
      </div>
      <div class="field">
        <label>视觉风格</label>
        <select class="select" id="ppt-style">
          ${STYLES.map((s) => `<option value="${s}">${esc(s)}</option>`).join("")}
        </select>
      </div>
      <div class="field">
        <label>页面结构</label>
        <div id="ppt-pages" class="kh-chips">
          ${PAGE_BLOCKS.map(
            (p, i) =>
              `<button class="tag tag-info ppt-page" data-p="${i}" style="cursor:pointer">${esc(p)}</button>`
          ).join("")}
        </div>
      </div>
      <button class="btn btn-primary" id="ppt-gen" style="width:100%"><i data-lucide="sparkles"></i>生成 PPT</button>
      <p class="muted" style="font-size:12px;margin-top:10px;color:var(--text-tertiary)">
        框架占位：点击「生成 PPT」会记录本次任务到历史；真实生成后续接入对应 ppt-skill。
      </p>
    </div>
  </div>

  <div class="card" style="margin-top:24px">
    <h3 class="section-title"><i data-lucide="history"></i>生成历史</h3>
    <div id="ppt-history"></div>
  </div>`;

  // 选择态默认
  const inputs = new Set<number>([0]);
  const pages = new Set<number>([0, 1, 3, 6]);
  const syncChips = () => {
    el.querySelectorAll<HTMLElement>(".ppt-input").forEach((b) =>
      b.classList.toggle("tag-info", inputs.has(Number(b.dataset.i)))
    );
    el.querySelectorAll<HTMLElement>(".ppt-page").forEach((b) =>
      b.classList.toggle("tag-default", !pages.has(Number(b.dataset.p)))
    );
  };
  el.querySelectorAll<HTMLElement>(".ppt-input").forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.dataset.i);
      inputs.has(i) ? inputs.delete(i) : inputs.add(i);
      syncChips();
    })
  );
  el.querySelectorAll<HTMLElement>(".ppt-page").forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.dataset.p);
      pages.has(i) ? pages.delete(i) : pages.add(i);
      syncChips();
    })
  );
  syncChips();

  el.querySelector("#ppt-gen")!.addEventListener("click", () => {
    const title = (el.querySelector("#ppt-title") as HTMLInputElement).value.trim() || "未命名演示";
    const engine = (el.querySelector("#ppt-engine") as HTMLSelectElement).value;
    const style = (el.querySelector("#ppt-style") as HTMLSelectElement).value;
    const task: PptTask = {
      id: Date.now(),
      title,
      engine,
      style,
      pages: PAGE_BLOCKS.filter((_, i) => pages.has(i)),
      inputs: INPUT_MODES.filter((_, i) => inputs.has(i)),
      at: new Date().toLocaleString("zh-CN", { hour12: false }),
    };
    const list = load();
    list.unshift(task);
    localStorage.setItem(HIST_KEY, JSON.stringify(list.slice(0, 30)));
    renderHistory(el);
    toast(`已记录生成任务：${title}（框架占位）`);
  });

  // 继承品牌全案 VI：预填标题 + 锁定「继承品牌VI」风格
  if (vi) {
    const titleEl = el.querySelector("#ppt-title") as HTMLInputElement | null;
    if (titleEl) titleEl.value = `${vi.name || ""} 品牌介绍`;
    const styleEl = el.querySelector("#ppt-style") as HTMLSelectElement | null;
    if (styleEl) styleEl.value = "继承品牌VI";
    el.querySelector("#vi-clear")?.addEventListener("click", () => {
      const banner = el.querySelector(".card[style*='margin-bottom:20px']");
      banner?.remove();
      if (styleEl) styleEl.value = STYLES[0];
      toast("已清除继承的 VI");
    });
  }

  renderHistory(el);
  import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
}

function load(): PptTask[] {
  try {
    return JSON.parse(localStorage.getItem(HIST_KEY) || "[]");
  } catch {
    return [];
  }
}

function renderHistory(el: HTMLElement) {
  const box = el.querySelector("#ppt-history")!;
  const list = load();
  if (!list.length) {
    box.innerHTML = `<div class="kh-empty">暂无生成记录。配置好后点击「生成 PPT」试一下。</div>`;
    return;
  }
  box.innerHTML = `<div class="grid grid-2">${list
    .map(
      (t) => `<div class="card" style="padding:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <b style="font-size:14px">${esc(t.title)}</b>
        <button class="btn btn-sm ppt-del" data-id="${t.id}"><i data-lucide="trash-2"></i></button>
      </div>
      <div class="muted" style="font-size:12px;margin:6px 0">${esc(t.at)}</div>
      <div class="kh-chips" style="margin-bottom:8px">
        <span class="tag tag-info">${esc(ENGINES.find((e) => e.id === t.engine)?.label || t.engine)}</span>
        <span class="tag tag-default">${esc(t.style)}</span>
      </div>
      <div class="kh-chips">${t.pages.map((p) => `<span class="tag tag-default">${esc(p)}</span>`).join("")}</div>
    </div>`
    )
    .join("")}</div>`;

  box.querySelectorAll<HTMLElement>(".ppt-del").forEach((b) =>
    b.addEventListener("click", () => {
      const id = Number(b.dataset.id);
      localStorage.setItem(HIST_KEY, JSON.stringify(load().filter((t) => t.id !== id)));
      renderHistory(el);
    })
  );
  import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
}
