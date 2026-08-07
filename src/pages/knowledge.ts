// 知识中枢 Knowledge Hub（P2）
// 连接 OTICCE：目录树 + 全文搜索 + 产品参数卡片（壁厚/框占墙宽/品牌）+ 产品联动 + 安全写回
// 数据契约：scan_knowledge → { tree, categories, products, total }；read_note(path) → { raw }
import { invoke } from "../api/ipc";

interface OtNode {
  type: "dir" | "file";
  name: string;
  path: string;
  raw?: string;
  children?: OtNode[];
}
interface OtProduct {
  file: string;
  uid: string;
  raw: string;
  title: string;
  category: string;
  categoryLabel: string;
  brand: string;
  model: string;
  frameWidth: string;
  wall: number;
  material: string;
  status: string;
  tags: string[];
  spec: Record<string, string>;
  highlights: string[];
  scenes: string[];
  code: string;
  name: string;
  series: string;
  text: string;
}
interface OtIndex {
  generatedAt: string;
  source: string;
  tree: OtNode[];
  categories: { id: string; label: string; count: number; products: string[] }[];
  products: OtProduct[];
  total: number;
}

let index: OtIndex | null = null;
let selectedPath: string | null = null;
let searchQ = "";
const expanded = new Set<string>(["OTICCE", "OTICCE/10_产品库"]);

function isProductPath(p: string): boolean {
  return p.includes("/10_产品库/") && !p.endsWith("MOC.md");
}
function findProduct(p: string): OtProduct | undefined {
  return index?.products.find((x) => x.file === p);
}

export async function renderKnowledge(el: HTMLElement) {
  if (!index) {
    index = (await invoke<OtIndex>("scan_knowledge").catch(() => null)) || ({} as OtIndex);
  }
  el.innerHTML = shell();
  bindSearch(el);
  bindTree(el);
  bindActions(el);
  renderTree(el);
  renderDetail(el);
}

function shell(): string {
  const total = index?.total ?? 0;
  const src = index?.source ?? "OTICCE";
  return `
  <div class="page-head">
    <div>
      <div class="page-title">知识中枢</div>
      <div class="page-sub">OTICCE 只读浏览 · 全文搜索 · 产品参数卡片 · 默认只读，写回需确认</div>
    </div>
    <div style="display:flex;gap:10px;align-items:center">
      <span class="tag tag-warning"><i data-lucide="lock"></i>只读模式</span>
      <span class="num" style="color:var(--text-tertiary);font-size:13px">${total} 款产品</span>
      <button class="btn btn-secondary" id="kh-sync"><i data-lucide="folder-sync"></i>同步 OTICCE</button>
    </div>
  </div>

  <div class="kh-top">
    <div class="search-box" style="max-width:none;flex:1">
      <i data-lucide="search"></i>
      <input id="kh-search" placeholder="全文搜索：壁厚、极窄、V25、揽境、玻璃配置…" />
      <button class="icon-btn" id="kh-clear" title="清空" style="display:none"><i data-lucide="x"></i></button>
    </div>
  </div>

  <div class="kh-grid">
    <div class="card kh-tree-card">
      <div class="kh-pane-title" id="kh-pane-title">目录树</div>
      <div class="kh-tree" id="kh-tree"></div>
    </div>
    <div class="card kh-detail-card">
      <div id="kh-detail"></div>
    </div>
  </div>

  <div style="font-size:11px;color:var(--text-disabled);margin-top:8px">数据源：${src} · 快照 ${index?.generatedAt?.slice(0, 19)?.replace("T", " ") ?? "-"}</div>`;
}

// ---------- 目录树 ----------
function renderTree(el: HTMLElement) {
  const treeEl = el.querySelector<HTMLElement>("#kh-tree")!;
  const titleEl = el.querySelector<HTMLElement>("#kh-pane-title")!;
  if (searchQ.trim()) {
    titleEl.textContent = "搜索结果";
    treeEl.innerHTML = searchResultsHTML(searchQ.trim().toLowerCase());
    return;
  }
  titleEl.textContent = "目录树";
  treeEl.innerHTML = (index?.tree ?? []).map((n) => nodeHTML(n, 0)).join("");
  bindTreeItems(el);
}

function nodeHTML(n: OtNode, depth: number): string {
  const pad = 10 + depth * 16;
  if (n.type === "dir") {
    const open = expanded.has(n.path);
    return `<div class="kh-node kh-dir" data-path="${n.path}">
      <div class="kh-row" style="padding-left:${pad}px" data-toggle="${n.path}">
        <i data-lucide="${open ? "chevron-down" : "chevron-right"}" class="kh-caret"></i>
        <i data-lucide="folder${open ? "" : ""}" class="kh-ico"></i>
        <span>${esc(n.name)}</span>
      </div>
      ${open && n.children ? n.children.map((c) => nodeHTML(c, depth + 1)).join("") : ""}
    </div>`;
  }
  const isProd = isProductPath(n.path);
  const isMoc = n.name.includes("MOC");
  const ico = isProd ? "door-open" : isMoc ? "map" : "file-text";
  return `<div class="kh-node kh-file" data-path="${n.path}">
    <div class="kh-row ${isProd ? "kh-prod" : ""}" style="padding-left:${pad + 18}px" data-open="${n.path}">
      <i data-lucide="${ico}" class="kh-ico"></i>
      <span>${esc(n.name.replace(/\.md$/, ""))}</span>
    </div>
  </div>`;
}

function bindTree(el: HTMLElement) {
  el.querySelector("#kh-tree")!.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    const toggle = t.closest<HTMLElement>("[data-toggle]");
    if (toggle) {
      const p = toggle.dataset.toggle!;
      if (expanded.has(p)) expanded.delete(p);
      else expanded.add(p);
      renderTree(el);
      import("lucide").then(({ createIcons }) => createIcons());
      return;
    }
    const open = t.closest<HTMLElement>("[data-open]");
    if (open) {
      selectedPath = open.dataset.open!;
      renderDetail(el);
      markActive(el);
    }
  });
}

function bindTreeItems(_el: HTMLElement) {}

function markActive(el: HTMLElement) {
  el.querySelectorAll(".kh-row").forEach((r) => r.classList.remove("active"));
  if (selectedPath) {
    const row = el.querySelector<HTMLElement>(`[data-open="${cssEsc(selectedPath)}"]`);
    row?.classList.add("active");
  }
}

// ---------- 搜索 ----------
function searchResultsHTML(q: string): string {
  const prods = (index?.products ?? []).filter((p) => p.text.toLowerCase().includes(q));
  const notes: OtNode[] = [];
  const walk = (ns: OtNode[]) => {
    for (const n of ns) {
      if (n.type === "file" && !isProductPath(n.path) && (n.name.toLowerCase().includes(q) || (n.raw ?? "").toLowerCase().includes(q))) {
        notes.push(n);
      }
      if (n.children) walk(n.children);
    }
  };
  walk(index?.tree ?? []);
  let html = "";
  if (prods.length) {
    html += `<div class="kh-res-group">产品（${prods.length}）</div>`;
    html += prods
      .map(
        (p) =>
          `<div class="kh-node kh-file"><div class="kh-row kh-prod" data-open="${p.file}" style="padding-left:12px"><i data-lucide="door-open" class="kh-ico"></i><span>${esc(p.title)}</span><span class="kh-chip">${esc(p.brand)}</span></div></div>`
      )
      .join("");
  }
  if (notes.length) {
    html += `<div class="kh-res-group">笔记（${notes.length}）</div>`;
    html += notes
      .map(
        (n) =>
          `<div class="kh-node kh-file"><div class="kh-row" data-open="${n.path}" style="padding-left:12px"><i data-lucide="file-text" class="kh-ico"></i><span>${esc(n.name.replace(/\.md$/, ""))}</span></div></div>`
      )
      .join("");
  }
  if (!prods.length && !notes.length) {
    html = `<div class="kh-empty">未找到与「${esc(q)}」匹配的内容</div>`;
  }
  return html;
}

function bindSearch(el: HTMLElement) {
  const input = el.querySelector<HTMLInputElement>("#kh-search")!;
  const clear = el.querySelector<HTMLElement>("#kh-clear")!;
  input.value = searchQ;
  let timer: number | undefined;
  const run = () => {
    searchQ = input.value;
    clear.style.display = searchQ ? "" : "none";
    renderTree(el);
    import("lucide").then(({ createIcons }) => createIcons());
  };
  // 防抖：连续输入 250ms 静默后才重建目录树，避免频繁重渲染
  input.addEventListener("input", () => {
    if (timer) clearTimeout(timer);
    timer = window.setTimeout(run, 250);
  });
  clear.addEventListener("click", () => {
    if (timer) clearTimeout(timer);
    searchQ = "";
    input.value = "";
    clear.style.display = "none";
    renderTree(el);
    import("lucide").then(({ createIcons }) => createIcons());
  });
}

// ---------- 详情 ----------
function renderDetail(el: HTMLElement) {
  const box = el.querySelector<HTMLElement>("#kh-detail")!;
  if (!selectedPath) {
    box.innerHTML = `<div class="kh-empty kh-empty-lg">从左侧目录树或搜索结果中选择一个笔记 / 产品查看详情</div>`;
    return;
  }
  if (isProductPath(selectedPath)) {
    const p = findProduct(selectedPath);
    if (p) {
      box.innerHTML = productCard(p);
      bindProductCard(el, p);
      return;
    }
  }
  // 通用笔记：原文只读预览
  const raw = readRaw(selectedPath);
  box.innerHTML = `<div class="kh-note-head">${esc(selectedPath.split("/").pop()?.replace(/\.md$/, "") ?? "")}</div>
    <div class="kh-note-meta">${esc(selectedPath)}</div>
    <pre class="kh-raw">${esc(stripFrontmatter(raw))}</pre>`;
}

function productCard(p: OtProduct): string {
  const statusTag =
    p.status === "停产"
      ? `<span class="tag tag-default">停产</span>`
      : `<span class="tag tag-success">在售</span>`;
  const quick = [
    ["品类", p.categoryLabel],
    ["系列", p.brand],
    ["型号", p.model],
    ["框占墙宽", p.frameWidth || "-"],
    ["型材壁厚", p.wall > 0 ? p.wall + "mm" : "-"],
    ["材质", p.material || "-"],
  ];
  const specRows = Object.entries(p.spec)
    .map(
      ([k, v]) =>
        `<tr><td style="color:var(--text-tertiary);white-space:nowrap">${esc(k)}</td><td>${esc(v) || '<span style="color:var(--text-disabled)">—</span>'}</td></tr>`
    )
    .join("");
  const chips = (arr: string[], cls: string) =>
    arr.length
      ? arr.map((x) => `<span class="tag ${cls}">${esc(x)}</span>`).join(" ")
      : `<span style="color:var(--text-disabled)">—</span>`;
  return `
  <div class="kh-prod-head">
    <div>
      <div class="kh-prod-title">${esc(p.title)}</div>
      <div class="kh-prod-tags">${statusTag}<span class="tag tag-info">${esc(p.brand)}</span>${p.tags
        .filter((t) => !["产品"].includes(t))
        .map((t) => `<span class="tag tag-default">${esc(t)}</span>`)
        .join("")}</div>
    </div>
    <button class="btn btn-primary" id="kh-render"><i data-lucide="wand-sparkles"></i>用此产品出图</button>
  </div>

  <div class="kh-quick">
    ${quick.map(([k, v]) => `<div class="kh-quick-item"><div class="kh-quick-k">${k}</div><div class="kh-quick-v num">${esc(String(v))}</div></div>`).join("")}
  </div>

  <div class="kh-sec-title">技术参数</div>
  <table class="table kh-spec">${specRows}</table>

  <div class="kh-sec-title">卖点</div>
  <div class="kh-chips">${chips(p.highlights, "tag-success")}</div>

  <div class="kh-sec-title">适用场景</div>
  <div class="kh-chips">${chips(p.scenes, "tag-info")}</div>

  <div class="kh-writeback">
    <i data-lucide="shield-check"></i>
    <span>当前为只读视图。修改产品参数请到 OTICCE（Obsidian）编辑；内容中台产物经确认后可写回。</span>
  </div>`;
}

function bindProductCard(el: HTMLElement, _p: OtProduct) {
  el.querySelector("#kh-render")?.addEventListener("click", () => {
    // 产品联动：把产品 uid（唯一）写入 sessionStorage，render 页挂载时精确选中
    sessionStorage.setItem("decorcore_render_product", _p.uid);
    location.hash = "#/render";
  });
}

// ---------- 写回（安全，默认只读） ----------
function bindActions(el: HTMLElement) {
  el.querySelector("#kh-sync")?.addEventListener("click", async () => {
    const btn = el.querySelector<HTMLButtonElement>("#kh-sync")!;
    btn.disabled = true;
    index = (await invoke<OtIndex>("scan_knowledge").catch(() => null)) || index;
    btn.disabled = false;
    renderTree(el);
    renderDetail(el);
    import("lucide").then(({ createIcons }) => createIcons());
  });
}

// ---------- 工具 ----------
function readRaw(path: string): string {
  let found = "";
  const walk = (ns: OtNode[]) => {
    for (const n of ns) {
      if (n.type === "file" && n.path === path) {
        found = n.raw ?? "";
        return;
      }
      if (n.children) walk(n.children);
    }
  };
  walk(index?.tree ?? []);
  return found;
}
function stripFrontmatter(md: string): string {
  return md.replace(/^---\n[\s\S]*?\n---\n?/, "");
}
function esc(s: string): string {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
}
function cssEsc(s: string): string {
  return s.replace(/"/g, '\\"');
}
