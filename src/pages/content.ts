// 内容中台 Content Hub（P3 组装器：选产品 → 取参数 + 效果图 + 文案模板 → 完整笔记 → 写回 OTICCE）
// 用 ipc 封装的 invoke：浏览器自动走 mock，Tauri 壳内回落真实后端
import { invoke } from "../api/ipc";

interface OtProduct {
  uid: string;
  code: string;
  title: string;
  brand: string;
  series: string;
  wall: number;
  frameWidth: string;
  material: string;
  spec: Record<string, string>;
}
interface RenderItem {
  id: number;
  product_name: string;
  resolution: string;
  mode: string;
  image: string;
  created_at: string;
}
interface ContentRec {
  id: number;
  title: string;
  body: string;
  tags: string[];
  product_code?: string;
  status: string;
}

let products: OtProduct[] = [];
let renders: RenderItem[] = [];
let contents: ContentRec[] = [];

const TEMPLATES: Record<string, { name: string; seed: string }> = {
  pain: { name: "痛点实测型", seed: "换窗前：冬天漏风、窗外噪音大，开空调像白开。\n换窗后：安静了，采光也通透了。\n这次把老铝合金窗换成系统窗，说说真实体感。" },
  compare: { name: "参数对比型", seed: "买窗最怕被忽悠，直接上参数：\n· 型材壁厚\n· 玻璃配置\n· 五金系统\n一张表看懂你家该选哪款。" },
  case: { name: "真实案例型", seed: "邻居来敲门的第 3 次，问我这窗哪买的。\n记录这套的安装全过程，给正在装修的你避坑。" },
};

export async function renderContent(el: HTMLElement) {
  try {
    const idx = await invoke<any>("scan_knowledge");
    products = (idx.products || []) as OtProduct[];
  } catch {}
  try {
    renders = (await invoke<any[]>("list_renders", { limit: 50, offset: 0 }).catch(() => [])) as RenderItem[];
  } catch {}
  try {
    contents = (await invoke<ContentRec[]>("list_contents").catch(() => [])) as ContentRec[];
  } catch {}

  el.innerHTML = `
  <div class="page-head">
    <div>
      <div class="page-title">内容中台</div>
      <div class="page-sub">选产品 → 取参数 + 效果图 + 文案模板 → 完整小红书笔记 · 一键写回 OTICCE</div>
    </div>
    <button class="btn btn-primary" id="ct-build"><i data-lucide="package-plus"></i>组装笔记</button>
  </div>

  <div class="grid grid-3" style="align-items:start">
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:10px"><i data-lucide="box"></i> ① 选产品</h3>
      <select id="ct-prod" class="input" style="width:100%">
        <option value="">— 从知识中枢拉取 —</option>
        ${products.map((p) => `<option value="${p.uid}">${p.title}（${p.brand}）</option>`).join("")}
      </select>
      <div id="ct-prod-preview" class="muted" style="font-size:12px;margin-top:10px;line-height:1.8"></div>
    </div>
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:10px"><i data-lucide="image"></i> ② 选素材</h3>
      <select id="ct-mat" class="input" style="width:100%">
        <option value="">— 效果图库最近出图 —</option>
        ${renders.map((r) => `<option value="${r.id}">${r.product_name} · ${r.resolution} · ${r.mode}</option>`).join("")}
      </select>
      <div id="ct-mat-preview" style="margin-top:10px"></div>
      <p class="muted" style="font-size:11px;margin-top:8px">配图复用场景图出图（C 位为门窗，符合铁律）。</p>
    </div>
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:10px"><i data-lucide="file-text"></i> ③ 套模板</h3>
      <select id="ct-tpl" class="input" style="width:100%;margin-bottom:8px">
        ${Object.entries(TEMPLATES).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join("")}
      </select>
      <input id="ct-tags" class="input" placeholder="话题标签，逗号分隔" style="width:100%" value="系统门窗,装修避坑,门窗推荐">
      <p class="muted" style="font-size:11px;margin-top:8px">话题默认带门窗类目词，提升搜索命中。</p>
    </div>
  </div>

  <div class="grid grid-2" style="align-items:start;margin-top:20px">
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:10px"><i data-lucide="pencil"></i> 编辑笔记</h3>
      <input id="ct-title" class="input" placeholder="笔记标题" style="width:100%;margin-bottom:8px">
      <textarea id="ct-body" class="input" placeholder="正文（可套模板后改写）" style="width:100%;height:200px;resize:vertical;font-family:var(--font-sans)"></textarea>
    </div>
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:10px"><i data-lucide="eye"></i> 预览（小红书笔记）</h3>
      <div id="ct-preview" class="xhs-preview" style="max-height:300px;overflow:auto"></div>
    </div>
  </div>

  <div class="card" style="margin-top:20px">
    <h3 style="font-size:15px;margin-bottom:10px"><i data-lucide="upload"></i> 写回 OTICCE（安全写回）</h3>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <input id="ct-fname" class="input" placeholder="文件名，如：系统窗安装前后对比" style="flex:1;min-width:220px" value="系统窗笔记">
      <button class="btn" id="ct-save"><i data-lucide="save"></i>存草稿</button>
      <button class="btn btn-primary" id="ct-write"><i data-lucide="upload-cloud"></i>写回 OTICCE</button>
    </div>
    <p class="muted" style="font-size:11px;margin-top:8px">⚠️ 仅允许写入 <code>00_运营/小红书/内容输出/</code>；写前自动备份为 .bak。默认只读，写回需显式确认。</p>
    <div id="ct-msg" style="margin-top:8px"></div>
  </div>

  <div class="card" style="margin-top:20px">
    <h3 style="font-size:15px;margin-bottom:10px"><i data-lucide="history"></i> 历史内容（${contents.length}）</h3>
    <div style="display:flex;flex-direction:column;gap:8px">
      ${contents.map((c) => `<div class="xhs-intel"><b style="font-size:14px">${c.title}</b><span class="tag tag-${c.status === "published" ? "ok" : "default"}">${c.status}</span></div>`).join("") || `<div class="muted">暂无草稿，组装一条试试。</div>`}
    </div>
  </div>`;

  const icons = () => import("lucide").then((m: any) => m.createIcons({ icons: m.icons }));

  const refreshPreview = () => {
    const prod = products.find((p) => p.uid === (el.querySelector("#ct-prod") as HTMLSelectElement).value);
    const title = (el.querySelector("#ct-title") as HTMLInputElement).value;
    const body = (el.querySelector("#ct-body") as HTMLTextAreaElement).value;
    const tags = (el.querySelector("#ct-tags") as HTMLInputElement).value;
    const pv = el.querySelector("#ct-preview") as HTMLElement;
    pv.innerHTML = buildNoteHTML(prod, title, body, tags);
  };

  // 产品参数预览
  (el.querySelector("#ct-prod") as HTMLSelectElement).addEventListener("change", () => {
    const prod = products.find((p) => p.uid === (el.querySelector("#ct-prod") as HTMLSelectElement).value);
    const pv = el.querySelector("#ct-prod-preview") as HTMLElement;
    pv.innerHTML = prod
      ? `品牌 <b>${prod.brand}</b> · 系列 ${prod.series}<br>型材壁厚 <b>${prod.wall > 0 ? prod.wall + "mm" : "系统"}</b> · 框占墙宽 ${prod.frameWidth || "—"}<br>材质 ${prod.material || "—"}`
      : `<span class="muted">未选产品</span>`;
    refreshPreview();
  });

  // 素材预览
  (el.querySelector("#ct-mat") as HTMLSelectElement).addEventListener("change", () => {
    const id = Number((el.querySelector("#ct-mat") as HTMLSelectElement).value);
    const r = renders.find((x) => x.id === id);
    const mp = el.querySelector("#ct-mat-preview") as HTMLElement;
    if (r && r.image) {
      mp.innerHTML = `<img src="${r.image}" style="width:100%;border-radius:8px;border:1px solid rgba(255,255,255,0.08)" alt="配图">`;
    } else if (r) {
      mp.innerHTML = `<div class="muted" style="font-size:12px">配图：${r.product_name}（dev 演示图）</div>`;
    } else mp.innerHTML = "";
  });

  (el.querySelector("#ct-tpl") as HTMLSelectElement).addEventListener("change", () => {
    const k = (el.querySelector("#ct-tpl") as HTMLSelectElement).value;
    (el.querySelector("#ct-body") as HTMLTextAreaElement).value = TEMPLATES[k].seed;
    if (!(el.querySelector("#ct-title") as HTMLInputElement).value)
      (el.querySelector("#ct-title") as HTMLInputElement).value = "系统窗实测｜换了之后邻居以为我换了套房子";
    refreshPreview();
  });

  el.querySelectorAll("#ct-title,#ct-body,#ct-tags").forEach((e) =>
    e.addEventListener("input", refreshPreview)
  );

  // 组装：合并产品参数 + 模板 + 用户输入
  el.querySelector("#ct-build")!.addEventListener("click", () => {
    const prod = products.find((p) => p.uid === (el.querySelector("#ct-prod") as HTMLSelectElement).value);
    if (!prod) {
      (el.querySelector("#ct-msg") as HTMLElement).innerHTML = `<span class="tag tag-default" style="color:var(--text-warning)">请先选产品</span>`;
      return;
    }
    const k = (el.querySelector("#ct-tpl") as HTMLSelectElement).value;
    (el.querySelector("#ct-title") as HTMLInputElement).value ||= "系统窗实测｜换了之后邻居以为我换了套房子";
    (el.querySelector("#ct-body") as HTMLTextAreaElement).value ||= TEMPLATES[k].seed;
    refreshPreview();
    (el.querySelector("#ct-msg") as HTMLElement).innerHTML = `<span class="tag tag-ok">已组装：含产品参数 + 模板 + 话题</span>`;
  });

  el.querySelector("#ct-save")!.addEventListener("click", async () => {
    const title = (el.querySelector("#ct-title") as HTMLInputElement).value.trim() || "未命名草稿";
    const body = (el.querySelector("#ct-body") as HTMLTextAreaElement).value;
    const tags = (el.querySelector("#ct-tags") as HTMLInputElement).value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    const prod = products.find((p) => p.uid === (el.querySelector("#ct-prod") as HTMLSelectElement).value);
    const matId = Number((el.querySelector("#ct-mat") as HTMLSelectElement).value) || null;
    const rec = await invoke<ContentRec>("save_content", {
      title, body, tags, productCode: prod?.code || null, materialId: matId, status: "draft",
    }).catch(() => null);
    if (rec) contents.unshift(rec);
    (el.querySelector("#ct-msg") as HTMLElement).innerHTML = `<span class="tag tag-ok">草稿已存（${title}）</span>`;
  });

  el.querySelector("#ct-write")!.addEventListener("click", async () => {
    const prod = products.find((p) => p.uid === (el.querySelector("#ct-prod") as HTMLSelectElement).value);
    const matId = Number((el.querySelector("#ct-mat") as HTMLSelectElement).value) || null;
    const title = (el.querySelector("#ct-title") as HTMLInputElement).value.trim() || "未命名笔记";
    const body = (el.querySelector("#ct-body") as HTMLTextAreaElement).value;
    const tags = (el.querySelector("#ct-tags") as HTMLInputElement).value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    const fname = (el.querySelector("#ct-fname") as HTMLInputElement).value.trim() || "小红书笔记";
    const md = buildNoteMD(prod, matId, title, body, tags);
    const path = `00_运营/小红书/内容输出/${fname}.md`;
    const res = await invoke<any>("write_note", { path, content: md, base: null }).catch((e) => ({ ok: false, error: String(e) }));
    if (res && res.ok) {
      (el.querySelector("#ct-msg") as HTMLElement).innerHTML = `<span class="tag tag-ok">已写回 OTICCE：${path}</span>`;
    } else {
      (el.querySelector("#ct-msg") as HTMLElement).innerHTML = `<span class="tag tag-default" style="color:var(--text-warning)">写回失败：${res?.error || "未知错误"}</span>`;
    }
  });

  // 初始化预览
  (el.querySelector("#ct-tpl") as HTMLSelectElement).dispatchEvent(new Event("change"));
  icons();
}

function buildNoteHTML(prod: OtProduct | undefined, title: string, body: string, tags: string): string {
  const tagHtml = tags
    .split(/[,，]/).map((t) => t.trim()).filter(Boolean)
    .map((t) => `<span style="color:var(--accent-bright)">#${t}</span>`).join(" ");
  return `
    <div style="font-size:16px;font-weight:600;margin-bottom:8px">${esc(title) || "（标题）"}</div>
    <div style="font-size:13px;white-space:pre-wrap;line-height:1.7">${esc(body) || "（正文）"}</div>
    ${prod ? `<div style="margin-top:10px;font-size:12px;color:var(--text-tertiary)">📐 ${prod.brand} ${prod.series} · 壁厚 ${prod.wall > 0 ? prod.wall + "mm" : "系统"}${prod.frameWidth ? " · 框占墙宽 " + prod.frameWidth : ""}</div>` : ""}
    <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;font-size:13px">${tagHtml}</div>`;
}

function buildNoteMD(prod: OtProduct | undefined, matId: number | null, title: string, body: string, tags: string[]): string {
  const date = new Date().toISOString().slice(0, 10);
  const fm = [
    "---",
    `title: ${title}`,
    `product: ${prod?.title || ""}`,
    `brand: ${prod?.brand || ""}`,
    `series: ${prod?.series || ""}`,
    `wall: ${prod?.wall || ""}`,
    `material: ${prod?.material || ""}`,
    `tags: [${tags.join(", ")}]`,
    `render_id: ${matId ?? ""}`,
    `created: ${date}`,
    "---",
    "",
  ].join("\n");
  const specBlock = prod
    ? `\n\n📐 产品参数\n- 品牌：${prod.brand}\n- 系列：${prod.series}\n- 型材壁厚：${prod.wall > 0 ? prod.wall + "mm" : "系统窗"}\n- 框占墙宽：${prod.frameWidth || "—"}\n- 材质：${prod.material || "—"}\n`
    : "";
  const matBlock = matId ? `\n\n配图：场景图出图 #${matId}（C 位为门窗，符合产品-场景合成规范）\n` : "";
  const tagLine = tags.length ? `\n\n${tags.map((t) => "#" + t).join(" ")}\n` : "";
  return `${fm}# ${title}\n\n${body}${specBlock}${matBlock}${tagLine}`;
}

function esc(s: string): string {
  return (s || "").replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!)
  );
}
