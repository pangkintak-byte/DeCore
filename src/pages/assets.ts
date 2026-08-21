// 素材资产中心 · 跨板块统一素材仓库（真实可用）
// 收纳：图片 / 参考图 / 字体 / 模板；支持上传、检索、预览、复制 / 下载 / 删除。
// 其它页面（AI 生图、反推提示词等）可调 addImageAssets 自动归档，全站调取。

import {
  addAsset,
  addImageAssets,
  allTags,
  deleteAsset,
  getAssets,
  loadAssets,
  type Asset,
  type AssetType,
} from "../lib/assets";

type FType = AssetType | "all";

let curType: FType = "all";
let curTag = "";
let curQ = "";

function esc(s: string): string {
  return String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!)
  );
}
function icons() {
  import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
}
function toast(msg: string) {
  let t = document.getElementById("dc-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "dc-toast";
    t.style.cssText =
      "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:#1E293B;color:#E2E8F0;" +
      "padding:10px 18px;border-radius:10px;font-size:13px;border:1px solid rgba(255,255,255,0.08);" +
      "box-shadow:0 8px 30px rgba(0,0,0,.4);z-index:9999;opacity:0;transition:opacity .2s ease;pointer-events:none";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  (t as HTMLElement).style.opacity = "1";
  setTimeout(() => ((t as HTMLElement).style.opacity = "0"), 1800);
}

const TYPE_LABEL: Record<FType, string> = {
  all: "全部",
  image: "图片",
  reference: "参考图",
  font: "字体",
  template: "模板",
};

export function renderAssets(el: HTMLElement) {
  const stats = (() => {
    const all = loadAssets();
    const c = (t: AssetType) => all.filter((a) => a.type === t).length;
    return `<div class="asset-stats">
      <div class="asset-stat"><span class="num">${all.length}</span><span>全部</span></div>
      <div class="asset-stat"><span class="num">${c("image")}</span><span>图片</span></div>
      <div class="asset-stat"><span class="num">${c("reference")}</span><span>参考图</span></div>
      <div class="asset-stat"><span class="num">${c("font")}</span><span>字体</span></div>
      <div class="asset-stat"><span class="num">${c("template")}</span><span>模板</span></div>
    </div>`;
  })();

  el.innerHTML = `
  <div class="page-head">
    <div class="hero-head">
      <h1 class="page-title">素材资产中心</h1>
      <p class="page-sub">跨板块统一素材仓库：生图结果、反推参考图、字体、模板，全站写入与调取。</p>
    </div>
    <div style="display:flex;gap:8px">
      <button class="btn btn-secondary" id="a-add-img"><i data-lucide="image-plus"></i>上传图片</button>
      <button class="btn btn-secondary" id="a-add-font"><i data-lucide="type"></i>添加字体</button>
      <button class="btn btn-secondary" id="a-add-tpl"><i data-lucide="file-stack"></i>添加模板</button>
    </div>
  </div>

  ${stats}

  <div class="card" style="margin-top:20px">
    <div class="asset-toolbar">
      <div class="search-box" style="flex:1;max-width:none">
        <i data-lucide="search"></i>
        <input id="a-search" placeholder="搜索素材名称 / 备注 / 标签" />
      </div>
      <div class="kh-chips" id="a-types">
        ${(["all", "image", "reference", "font", "template"] as FType[])
          .map(
            (t) =>
              `<button class="tag ${t === curType ? "tag-info" : "tag-default"} a-type" data-t="${t}" style="cursor:pointer">${TYPE_LABEL[t]}</button>`
          )
          .join("")}
      </div>
      <select class="select" id="a-tag" style="width:150px">
        <option value="">全部标签</option>
        ${allTags().map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("")}
      </select>
    </div>
    <div id="a-grid" class="asset-grid"></div>
  </div>

  <input type="file" id="a-file" accept="image/*" multiple style="display:none" />
  <div id="a-modal"></div>`;

  icons();

  const fileInput = el.querySelector("#a-file") as HTMLInputElement;
  const search = el.querySelector("#a-search") as HTMLInputElement;
  const tagSel = el.querySelector("#a-tag") as HTMLSelectElement;

  el.querySelectorAll<HTMLElement>(".a-type").forEach((b) =>
    b.addEventListener("click", () => {
      curType = b.dataset.t as FType;
      el.querySelectorAll(".a-type").forEach((x) =>
        x.classList.toggle("tag-info", x === b)
      );
      el.querySelectorAll(".a-type").forEach((x) =>
        x.classList.toggle("tag-default", x !== b)
      );
      renderGrid(el);
    })
  );
  search.addEventListener("input", () => {
    curQ = search.value;
    renderGrid(el);
  });
  tagSel.addEventListener("change", () => {
    curTag = tagSel.value;
    renderGrid(el);
  });

  el.querySelector("#a-add-img")!.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    if (fileInput.files) addFiles(fileInput.files);
    fileInput.value = "";
  });

  el.querySelector("#a-add-font")!.addEventListener("click", () => openFontModal(el));
  el.querySelector("#a-add-tpl")!.addEventListener("click", () => openTplModal(el));

  renderGrid(el);
}

function addFiles(files: FileList) {
  const items: { url: string; name: string }[] = [];
  let pending = 0;
  Array.from(files).forEach((f) => {
    if (!f.type.startsWith("image/")) return;
    pending++;
    const r = new FileReader();
    r.onload = () => {
      items.push({ url: r.result as string, name: f.name });
      if (--pending === 0) finalize();
    };
    r.readAsDataURL(f);
  });
  if (!pending) return;
  function finalize() {
    const n = addImageAssets(items, { board: "素材资产中心", source: "手动上传", type: "image", tags: ["参考"] });
    toast(`已入库 ${n} 张图片`);
    refreshStatsAndGrid();
  }
}

function refreshStatsAndGrid() {
  // 重新渲染整个页面以保持统计与筛选同步
  const root = document.getElementById("page-root");
  if (root && root.firstElementChild) renderAssets(root.firstElementChild as HTMLElement);
}

function renderGrid(el: HTMLElement) {
  const box = el.querySelector("#a-grid")!;
  const list = getAssets({ type: curType, tag: curTag || undefined, q: curQ });
  if (!list.length) {
    box.innerHTML = `<div class="asset-empty">暂无素材。上传图片、添加字体或模板，或从其它页面「存资产」自动归档。</div>`;
    return;
  }
  box.innerHTML = list.map(assetCard).join("");
  box.querySelectorAll<HTMLElement>(".asset-card").forEach((card) => {
    const id = card.dataset.id!;
    card.querySelector(".asset-del")?.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteAsset(id);
      renderGrid(el);
      refreshStats(el);
    });
    const copyBtn = card.querySelector(".asset-copy");
    copyBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      copyAsset(list.find((a) => a.id === id)!);
    });
    const downloadBtn = card.querySelector(".asset-download");
    downloadBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      downloadAsset(list.find((a) => a.id === id)!);
    });
    if ((list.find((a) => a.id === id)?.type === "image" || list.find((a) => a.id === id)?.type === "reference")) {
      card.addEventListener("click", () => previewAsset(list.find((a) => a.id === id)!, el));
    }
  });
  icons();
}

function refreshStats(el: HTMLElement) {
  const all = loadAssets();
  const c = (t: AssetType) => all.filter((a) => a.type === t).length;
  const stats = el.parentElement?.querySelector(".asset-stats");
  if (!stats) return;
  stats.innerHTML = `
    <div class="asset-stat"><span class="num">${all.length}</span><span>全部</span></div>
    <div class="asset-stat"><span class="num">${c("image")}</span><span>图片</span></div>
    <div class="asset-stat"><span class="num">${c("reference")}</span><span>参考图</span></div>
    <div class="asset-stat"><span class="num">${c("font")}</span><span>字体</span></div>
    <div class="asset-stat"><span class="num">${c("template")}</span><span>模板</span></div>`;
}

function assetCard(a: Asset): string {
  const typeTag = `<span class="tag tag-info">${TYPE_LABEL[a.type]}</span>`;
  const meta = a.tags.length
    ? `<div class="kh-chips">${a.tags.map((t) => `<span class="tag tag-default">${esc(t)}</span>`).join("")}</div>`
    : "";
  const time = new Date(a.createdAt).toLocaleDateString("zh-CN");
  const thumb =
    a.type === "image" || a.type === "reference"
      ? `<div class="asset-thumb"><img src="${a.dataUrl}" alt="${esc(a.name)}" /></div>`
      : a.type === "font"
      ? `<div class="asset-thumb asset-thumb-font" style="font-family:${esc(a.meta || "inherit")}">Aa 字</div>`
      : `<div class="asset-thumb asset-thumb-tpl"><i data-lucide="file-stack"></i></div>`;
  const sourceLine = a.source ? `${esc(a.board)} · ${esc(a.source)}` : esc(a.board);
  const previewLine =
    a.type === "font" || a.type === "template"
      ? `<div class="asset-meta-text">${esc(a.meta || a.name)}</div>`
      : "";
  const isImg = a.type === "image" || a.type === "reference";
  return `
  <div class="asset-card" data-id="${a.id}">
    ${thumb}
    <div class="asset-info">
      <div class="asset-name" title="${esc(a.name)}">${esc(a.name)}</div>
      <div class="asset-sub">${sourceLine} · ${time}</div>
      ${previewLine}
      ${meta}
      <div class="asset-actions">
        ${isImg ? `<button class="btn-sm asset-download"><i data-lucide="download"></i>下载</button>` : ""}
        <button class="btn-sm asset-copy"><i data-lucide="copy"></i>复制信息</button>
        <button class="btn-sm asset-del"><i data-lucide="trash-2"></i></button>
      </div>
    </div>
    ${typeTag}
  </div>`;
}

async function copyAsset(a: Asset) {
  const text =
    a.type === "font" || a.type === "template"
      ? `${a.name}\n${a.meta || ""}`
      : a.dataUrl || "";
  try {
    await navigator.clipboard.writeText(text);
    toast("已复制");
  } catch {
    toast("复制失败");
  }
}

function downloadAsset(a: Asset) {
  if (!a.dataUrl) return;
  const link = document.createElement("a");
  link.href = a.dataUrl;
  const ext = a.dataUrl.startsWith("data:image/png") ? "png" : a.dataUrl.startsWith("data:image/") ? "img" : "png";
  link.download = `${a.name.replace(/[^\w一-龥-]/g, "_")}.${ext}`;
  link.click();
}

function previewAsset(a: Asset, el: HTMLElement) {
  const modal = el.querySelector("#a-modal")!;
  modal.innerHTML = `
    <div class="asset-lightbox" id="a-lightbox">
      <button class="asset-lightbox-close" id="a-lb-close">×</button>
      <img src="${a.dataUrl}" alt="${esc(a.name)}" />
      <div class="asset-lightbox-cap">${esc(a.name)} · ${esc(a.board)}</div>
    </div>`;
  modal.querySelector("#a-lb-close")!.addEventListener("click", () => (modal.innerHTML = ""));
  modal.querySelector("#a-lightbox")!.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).id === "a-lightbox") modal.innerHTML = "";
  });
}

// ===== 添加字体 / 模板 内联弹窗 =====
function openFontModal(el: HTMLElement) {
  const modal = el.querySelector("#a-modal")!;
  modal.innerHTML = `
  <div class="asset-modal" id="a-modal-bg">
    <div class="card asset-modal-card">
      <h3 class="section-title"><i data-lucide="type"></i>添加字体</h3>
      <div class="field"><label>字体名称</label><input class="input" id="f-name" placeholder="例如：OPPO Sans" /></div>
      <div class="field"><label>font-family（CSS 值，可选）</label><input class="input" id="f-family" placeholder="例如：'OPPO Sans', sans-serif" /></div>
      <div class="field"><label>标签（逗号分隔，可选）</label><input class="input" id="f-tags" placeholder="例如：中文,无衬线" /></div>
      <div style="display:flex;gap:10px;justify-content:flex-end">
        <button class="btn btn-ghost" id="f-cancel">取消</button>
        <button class="btn btn-primary" id="f-save">保存</button>
      </div>
    </div>
  </div>`;
  icons();
  const close = () => (modal.innerHTML = "");
  modal.querySelector("#a-modal-bg")!.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).id === "a-modal-bg") close();
  });
  modal.querySelector("#f-cancel")!.addEventListener("click", close);
  modal.querySelector("#f-save")!.addEventListener("click", () => {
    const name = (modal.querySelector("#f-name") as HTMLInputElement).value.trim();
    if (!name) return toast("请填写字体名称");
    const family = (modal.querySelector("#f-family") as HTMLInputElement).value.trim();
    const tags = (modal.querySelector("#f-tags") as HTMLInputElement).value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    addAsset({ type: "font", name, meta: family || name, tags, board: "素材资产中心", source: "手动添加" });
    close();
    renderGrid(el);
    refreshStats(el);
    toast("已添加字体");
  });
}

function openTplModal(el: HTMLElement) {
  const modal = el.querySelector("#a-modal")!;
  modal.innerHTML = `
  <div class="asset-modal" id="a-modal-bg">
    <div class="card asset-modal-card">
      <h3 class="section-title"><i data-lucide="file-stack"></i>添加模板</h3>
      <div class="field"><label>模板名称</label><input class="input" id="t-name" placeholder="例如：小红书封面·科技风" /></div>
      <div class="field"><label>说明 / 备注</label><textarea class="textarea" id="t-meta" rows="4" placeholder="尺寸、适用场景、结构要点…"></textarea></div>
      <div class="field"><label>标签（逗号分隔，可选）</label><input class="input" id="t-tags" placeholder="例如：小红书,封面" /></div>
      <div style="display:flex;gap:10px;justify-content:flex-end">
        <button class="btn btn-ghost" id="t-cancel">取消</button>
        <button class="btn btn-primary" id="t-save">保存</button>
      </div>
    </div>
  </div>`;
  icons();
  const close = () => (modal.innerHTML = "");
  modal.querySelector("#a-modal-bg")!.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).id === "a-modal-bg") close();
  });
  modal.querySelector("#t-cancel")!.addEventListener("click", close);
  modal.querySelector("#t-save")!.addEventListener("click", () => {
    const name = (modal.querySelector("#t-name") as HTMLInputElement).value.trim();
    if (!name) return toast("请填写模板名称");
    const meta = (modal.querySelector("#t-meta") as HTMLTextAreaElement).value.trim();
    const tags = (modal.querySelector("#t-tags") as HTMLInputElement).value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    addAsset({ type: "template", name, meta, tags, board: "素材资产中心", source: "手动添加" });
    close();
    renderGrid(el);
    refreshStats(el);
    toast("已添加模板");
  });
}
