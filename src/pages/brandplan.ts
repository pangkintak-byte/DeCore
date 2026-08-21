// 品牌全案规划 · 真实可用
// 定位 / 命名 / Slogan + VI 规范（色板 / 字体 / Logo 安全区）+ 模板预设 + 品牌手册预览 + 历史
// 「一键生成品牌PPT」把 VI 传递到品牌PPT页继承；「保存 VI 到资产中心」归档为模板素材。

import { saveBrandViAsset } from "../lib/assets";

interface BrandProfile {
  id: string;
  name: string;
  position: string;
  slogan: string;
  audience: string;
  values: string;
  story: string;
  colors: { primary: string; secondary: string; accent: string };
  fonts: { heading: string; body: string };
  logoSafe: string;
  at: string;
}

const KEY = "decorcore_brand_profiles";
const MAX = 30;

const PRESETS: { label: string; colors: BrandProfile["colors"]; fonts: BrandProfile["fonts"] }[] = [
  { label: "科技极简", colors: { primary: "#2E6BFF", secondary: "#0EA5E9", accent: "#7C3AED" }, fonts: { heading: "'OPPO Sans', sans-serif", body: "'OPPO Sans', sans-serif" } },
  { label: "活力国潮", colors: { primary: "#E60012", secondary: "#FF7A00", accent: "#FFD400" }, fonts: { heading: "'站酷快乐体', sans-serif", body: "'OPPO Sans', sans-serif" } },
  { label: "高端商务", colors: { primary: "#1F2937", secondary: "#9CA3AF", accent: "#C8A24B" }, fonts: { heading: "'思源宋体', serif", body: "'OPPO Sans', sans-serif" } },
  { label: "温暖生活", colors: { primary: "#F59E0B", secondary: "#FBBF24", accent: "#34D399" }, fonts: { heading: "'OPPO Sans', sans-serif", body: "'OPPO Sans', sans-serif" } },
];

function esc(s: string): string {
  return String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!)
  );
}
function icons() {
  import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
}
function toast(msg: string) {
  let t = document.getElementById("bp-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "bp-toast";
    t.style.cssText =
      "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:#1E293B;color:#E2E8F0;padding:10px 18px;border-radius:10px;font-size:13px;border:1px solid rgba(255,255,255,0.08);box-shadow:0 8px 30px rgba(0,0,0,.4);z-index:9999;opacity:0;transition:opacity .2s ease;pointer-events:none";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  (t as HTMLElement).style.opacity = "1";
  setTimeout(() => ((t as HTMLElement).style.opacity = "0"), 1800);
}
function load(): BrandProfile[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}
function save(list: BrandProfile[]) {
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
}

function readForm(el: HTMLElement): BrandProfile {
  const v = (id: string) => (el.querySelector("#" + id) as HTMLInputElement | HTMLTextAreaElement).value.trim();
  const c = (id: string) => (el.querySelector("#" + id) as HTMLInputElement).value;
  return {
    id: "b_" + Date.now().toString(36),
    name: v("bp-name") || "未命名品牌",
    position: v("bp-position"),
    slogan: v("bp-slogan"),
    audience: v("bp-audience"),
    values: v("bp-values"),
    story: v("bp-story"),
    colors: { primary: c("bp-c1"), secondary: c("bp-c2"), accent: c("bp-c3") },
    fonts: { heading: v("bp-fh"), body: v("bp-fb") },
    logoSafe: v("bp-logo"),
    at: new Date().toLocaleString("zh-CN", { hour12: false }),
  };
}

export function renderBrandPlan(el: HTMLElement) {
  const list = load();
  el.innerHTML = `
  <div class="page-head">
    <div class="hero-head">
      <h1 class="page-title">品牌全案</h1>
      <p class="page-sub">从定位到 VI 规范搭建品牌蓝图，一键生成品牌手册，并联动「品牌PPT」输出可编辑文件。</p>
    </div>
  </div>

  <div class="grid grid-2" style="align-items:start">
    <div class="card">
      <h3 class="section-title"><i data-lucide="target"></i>品牌基础信息</h3>
      <div class="field"><label>品牌名称</label><input class="input" id="bp-name" placeholder="例如：壹只马传媒" /></div>
      <div class="field"><label>品牌定位</label><input class="input" id="bp-position" placeholder="例如：全域增长服务商" /></div>
      <div class="field"><label>Slogan / 品牌口号</label><input class="input" id="bp-slogan" placeholder="例如：让品牌自己会说话" /></div>
      <div class="field"><label>目标人群</label><input class="input" id="bp-audience" placeholder="例如：新消费品牌主理人" /></div>
      <div class="field"><label>核心价值</label><input class="input" id="bp-values" placeholder="例如：策略驱动 · 数据增长" /></div>
      <div class="field"><label>品牌故事</label><textarea class="textarea" id="bp-story" rows="4" placeholder="简述品牌由来与主张…"></textarea></div>
    </div>

    <div class="card">
      <h3 class="section-title"><i data-lucide="palette"></i>VI 视觉规范</h3>
      <div class="field"><label>快速模板</label>
        <div class="kh-chips" id="bp-presets">
          ${PRESETS.map((p) => `<button class="tag tag-default bp-pre" data-l="${p.label}" style="cursor:pointer">${esc(p.label)}</button>`).join("")}
        </div>
      </div>
      <div class="vi-row"><span class="vi-label">主色</span>${colorRow("bp-c1", "#2E6BFF")}</div>
      <div class="vi-row"><span class="vi-label">辅色</span>${colorRow("bp-c2", "#0EA5E9")}</div>
      <div class="vi-row"><span class="vi-label">点缀色</span>${colorRow("bp-c3", "#7C3AED")}</div>
      <div class="field" style="margin-top:16px"><label>标题字体</label><input class="input" id="bp-fh" placeholder="'OPPO Sans', sans-serif" /></div>
      <div class="field"><label>正文字体</label><input class="input" id="bp-fb" placeholder="'OPPO Sans', sans-serif" /></div>
      <div class="field"><label>Logo 安全区 / 使用规范</label><textarea class="textarea" id="bp-logo" rows="3" placeholder="例如：最小留白 = 字母高度的 1/2；仅用单色版本于深色背景…"></textarea></div>
      <div class="vi-preview" id="bp-viprev"></div>
    </div>
  </div>

  <div class="row-actions" style="margin-top:20px">
    <button class="btn btn-primary" id="bp-manual"><i data-lucide="book-open"></i>生成品牌手册</button>
    <button class="btn btn-secondary" id="bp-save"><i data-lucide="save"></i>保存全案</button>
    <button class="btn btn-secondary" id="bp-vi"><i data-lucide="archive"></i>保存 VI 到资产中心</button>
    <button class="btn btn-secondary" id="bp-ppt"><i data-lucide="presentation"></i>一键生成品牌PPT</button>
  </div>

  <div class="card" id="bp-manual-box" style="margin-top:20px;display:none">
    <h3 class="section-title"><i data-lucide="book-open"></i>品牌手册预览</h3>
    <div id="bp-manual-out"></div>
  </div>

  <div class="card" style="margin-top:20px">
    <h3 class="section-title"><i data-lucide="history"></i>全案历史 <span class="tag tag-default num" id="bp-cnt" style="margin-left:8px">${list.length}</span></h3>
    <div id="bp-history"></div>
  </div>`;

  icons();
  bindColorSync(el);
  renderViPreview(el);

  el.querySelectorAll<HTMLElement>("#bp-presets .bp-pre").forEach((b) =>
    b.addEventListener("click", () => {
      const p = PRESETS.find((x) => x.label === b.dataset.l)!;
      (el.querySelector("#bp-c1") as HTMLInputElement).value = p.colors.primary;
      (el.querySelector("#bp-c2") as HTMLInputElement).value = p.colors.secondary;
      (el.querySelector("#bp-c3") as HTMLInputElement).value = p.colors.accent;
      (el.querySelector("#bp-fh") as HTMLInputElement).value = p.fonts.heading;
      (el.querySelector("#bp-fb") as HTMLInputElement).value = p.fonts.body;
      renderViPreview(el);
      toast(`已套用「${p.label}」模板`);
    })
  );

  el.querySelector("#bp-manual")!.addEventListener("click", () => {
    const p = readForm(el);
    renderManual(el, p);
    (el.querySelector("#bp-manual-box") as HTMLElement).style.display = "block";
  });
  el.querySelector("#bp-save")!.addEventListener("click", () => {
    const p = readForm(el);
    const all = load();
    all.unshift(p);
    save(all);
    renderHistory(el);
    toast(`已保存全案：${p.name}`);
  });
  el.querySelector("#bp-vi")!.addEventListener("click", () => {
    const p = readForm(el);
    saveBrandViAsset({ name: p.name, colors: p.colors, fonts: p.fonts });
    toast("VI 已归档到素材资产中心");
  });
  el.querySelector("#bp-ppt")!.addEventListener("click", () => {
    const p = readForm(el);
    sessionStorage.setItem(
      "decorcore_brand_vi",
      JSON.stringify({ name: p.name, position: p.position, slogan: p.slogan, colors: p.colors, fonts: p.fonts, story: p.story })
    );
    location.hash = "#/brandppt";
  });

  renderHistory(el);
}

function colorRow(id: string, def: string): string {
  return `<div class="vi-color">
    <input type="color" id="${id}" value="${def}" />
    <input class="input vi-hex" data-for="${id}" value="${def}" maxlength="7" />
  </div>`;
}

function bindColorSync(el: HTMLElement) {
  el.querySelectorAll<HTMLInputElement>('input[type="color"]').forEach((ci) => {
    const hex = el.querySelector<HTMLInputElement>(`.vi-hex[data-for="${ci.id}"]`)!;
    ci.addEventListener("input", () => {
      hex.value = ci.value;
      renderViPreview(el);
    });
    hex.addEventListener("input", () => {
      if (/^#[0-9a-fA-F]{6}$/.test(hex.value)) {
        ci.value = hex.value;
        renderViPreview(el);
      }
    });
  });
}

function renderViPreview(el: HTMLElement) {
  const box = el.querySelector("#bp-viprev");
  if (!box) return;
  const c1 = (el.querySelector("#bp-c1") as HTMLInputElement).value;
  const c2 = (el.querySelector("#bp-c2") as HTMLInputElement).value;
  const c3 = (el.querySelector("#bp-c3") as HTMLInputElement).value;
  const fh = (el.querySelector("#bp-fh") as HTMLInputElement).value || "默认字体";
  const fb = (el.querySelector("#bp-fb") as HTMLInputElement).value || "默认字体";
  box.innerHTML = `
    <div style="display:flex;gap:10px;margin-bottom:10px">
      <div class="vi-swatch" style="background:${c1}"></div>
      <div class="vi-swatch" style="background:${c2}"></div>
      <div class="vi-swatch" style="background:${c3}"></div>
    </div>
    <div style="font-family:${esc(fh)};font-size:22px;font-weight:700;color:var(--text-primary)">品牌标题 Aa 字</div>
    <div style="font-family:${esc(fb)};font-size:14px;color:var(--text-secondary);margin-top:4px">正文示例：让品牌自己会说话，用设计驱动增长。</div>`;
}

function renderManual(el: HTMLElement, p: BrandProfile) {
  const sw = (c: string) => `<span class="vi-swatch" style="background:${c}"></span>`;
  el.querySelector("#bp-manual-out")!.innerHTML = `
    <div class="bp-manual">
      <div class="bp-m-hero" style="border-left:4px solid ${p.colors.primary}">
        <div class="bp-m-name" style="font-family:${esc(p.fonts.heading)}">${esc(p.name)}</div>
        <div class="bp-m-slogan">${esc(p.slogan) || "（未填写 Slogan）"}</div>
        <div class="bp-m-pos">${esc(p.position) || "（未填写定位）"}</div>
      </div>
      <div class="bp-m-grid">
        <div><div class="bp-m-k">目标人群</div><div class="bp-m-v">${esc(p.audience) || "—"}</div></div>
        <div><div class="bp-m-k">核心价值</div><div class="bp-m-v">${esc(p.values) || "—"}</div></div>
        <div><div class="bp-m-k">Logo 使用规范</div><div class="bp-m-v">${esc(p.logoSafe) || "—"}</div></div>
      </div>
      <div class="bp-m-k" style="margin-top:14px">VI 色板</div>
      <div style="display:flex;gap:10px;margin:8px 0 14px">${sw(p.colors.primary)}${sw(p.colors.secondary)}${sw(p.colors.accent)}</div>
      <div class="bp-m-k">字体</div>
      <div class="bp-m-v" style="margin:6px 0 14px">标题：${esc(p.fonts.heading)} ／ 正文：${esc(p.fonts.body)}</div>
      <div class="bp-m-k">品牌故事</div>
      <div class="bp-m-v" style="white-space:pre-wrap;line-height:1.7">${esc(p.story) || "（未填写）"}</div>
    </div>`;
}

function renderHistory(el: HTMLElement) {
  const box = el.querySelector("#bp-history")!;
  const cnt = el.querySelector("#bp-cnt")!;
  const list = load();
  cnt.textContent = String(list.length);
  if (!list.length) {
    box.innerHTML = `<div class="kh-empty">暂无保存的全案。填写后点击「保存全案」归档，可随时恢复。</div>`;
    return;
  }
  box.innerHTML = list
    .map(
      (p) => `<div class="bp-hist-row" data-id="${p.id}" style="display:flex;align-items:center;gap:12px;padding:12px 14px;margin-bottom:10px;border:1px solid var(--border-default);border-radius:var(--radius-card);background:var(--bg-elevated)">
      <div class="vi-swatch" style="background:${p.colors.primary};width:28px;height:28px;flex-shrink:0"></div>
      <div style="flex:1;min-width:0">
        <div style="font-weight:600;color:var(--text-primary)">${esc(p.name)}</div>
        <div class="kh-note-meta">${esc(p.at)}${p.position ? " · " + esc(p.position) : ""}</div>
      </div>
      <button class="btn-sm bp-load"><i data-lucide="rotate-ccw"></i>恢复</button>
      <button class="btn-sm bp-del"><i data-lucide="trash-2"></i></button>
    </div>`
    )
    .join("");
  icons();
  box.querySelectorAll<HTMLElement>(".bp-hist-row").forEach((row) => {
    const id = row.dataset.id!;
    const p = list.find((x) => x.id === id)!;
    row.querySelector(".bp-load")!.addEventListener("click", () => {
      (el.querySelector("#bp-name") as HTMLInputElement).value = p.name;
      (el.querySelector("#bp-position") as HTMLInputElement).value = p.position;
      (el.querySelector("#bp-slogan") as HTMLInputElement).value = p.slogan;
      (el.querySelector("#bp-audience") as HTMLInputElement).value = p.audience;
      (el.querySelector("#bp-values") as HTMLInputElement).value = p.values;
      (el.querySelector("#bp-story") as HTMLTextAreaElement).value = p.story;
      (el.querySelector("#bp-c1") as HTMLInputElement).value = p.colors.primary;
      (el.querySelector("#bp-c2") as HTMLInputElement).value = p.colors.secondary;
      (el.querySelector("#bp-c3") as HTMLInputElement).value = p.colors.accent;
      (el.querySelector("#bp-fh") as HTMLInputElement).value = p.fonts.heading;
      (el.querySelector("#bp-fb") as HTMLInputElement).value = p.fonts.body;
      (el.querySelector("#bp-logo") as HTMLTextAreaElement).value = p.logoSafe;
      el.querySelectorAll<HTMLInputElement>(".vi-hex").forEach((h) => {
        const ci = el.querySelector<HTMLInputElement>("#" + h.dataset.for)!;
        h.value = ci.value;
      });
      renderViPreview(el);
      toast(`已恢复：${p.name}`);
    });
    row.querySelector(".bp-del")!.addEventListener("click", () => {
      save(load().filter((x) => x.id !== id));
      renderHistory(el);
    });
  });
}
