// 场景图 Render Studio（P1 核心链路）
// 工作流：产品 → 风格图上传(角色识别) → 场景判定 → 提示词(铁律) → 出图 → 历史+计费 → 批量
import { invoke } from "../api/ipc";
import { addImageAssets } from "../lib/assets";
import { effectiveRefs, loadProducts, type Product } from "../data/products";
import {
  addStyleHistory,
  loadStyleHistory,
  removeStyleHistory,
  type StyleHistoryItem,
} from "../data/styleHistory";

interface RenderItem {
  id: number;
  product_code: string;
  product_name: string;
  resolution: string;
  aspect: string;
  mode: string; // indoor / malaysia / mideast / person
  cost: number;
  status: string; // ok / failed
  image: string; // data URL（mock 演示图）；真机为出图路径
  prompt: string;
  created_at: string;
}

type Role = "产品" | "风格" | "景观" | "家具" | "材质" | "人物";
type SceneMode = "indoor" | "malaysia" | "mideast" | "person";
type Mode = "auto" | SceneMode;

interface StyleImage {
  id: string;
  url: string;
  role: Role;
  name: string;
  locked?: boolean; // true = 产品绑定参考图，后台默认采用，不在面板展示
}

// 出图尺寸成本预估（mock，真机以 api.apiyi.com 账单为准）
const SIZE_COST: Record<string, number> = { "0.5K": 0.3, "1K": 0.8, "2K": 2.5, "4K": 6.0 };
const SIZES = ["0.5K", "1K", "2K", "4K"];
const RATIOS = ["16:9", "1:1", "4:3", "3:4", "9:16", "3:2", "2:3", "21:9", "5:4", "4:5"];

// ===== 场景判定辅助 =====
function isOutdoorScene(m: SceneMode): boolean {
  return m === "malaysia" || m === "mideast";
}

// 根据场景加载当前产品的绑定参考图（室内/室外 × 左/右窗扇），并替换上一场景的参考
function loadLockedRefs(m: SceneMode) {
  if (!selected) return;
  images = images.filter((i) => !i.locked); // 清掉上一场景的产品参考，保留用户上传图
  const set = isOutdoorScene(m) ? "outdoor" : "indoor";
  const refs = effectiveRefs(selected.code)[set];
  const toAdd: StyleImage[] = [];
  if (refs.left) toAdd.push({ id: "ref-left", url: refs.left, role: "产品", name: set + "·左窗扇", locked: true });
  if (refs.right) toAdd.push({ id: "ref-right", url: refs.right, role: "产品", name: set + "·右窗扇", locked: true });
  images.unshift(...toAdd);
  renderThumbs();
  refreshPrompt();
}

// 模块级状态（SPA 会话内保留，便于反复调试出图）
let products: Product[] = [];
let selected: Product | null = null;
let images: StyleImage[] = [];
let mode: Mode = "auto";
let resolution = "4K";
let aspect = "16:9";
let renders: RenderItem[] = [];
let batchOpen = false;
let batchSel = new Set<string>();
let pasteBound = false; // 防止 SPA 重复渲染时重复绑定 document paste 监听
let lastRenderImage = ""; // 最近一次出图结果（用于「存资产」）
let lastRenderName = "";

function resolveMode(): SceneMode {
  if (mode === "indoor" || mode === "malaysia" || mode === "mideast" || mode === "person") return mode;
  // auto：有人物参考图 → 人物+产品，否则默认马来西亚别墅风格
  const personHint = images.some((i) => i.role === "人物" || /人物|人像|生活/i.test(i.name));
  return personHint ? "person" : "malaysia";
}

// 提示词引擎：复用 indoor / malaysia / mideast / person 四套场景 skill 的核心约束 + 铁律
function buildPrompt(p: Product, m: SceneMode): string {
  const sceneMap: Record<SceneMode, string> = {
    indoor: "【场景类型】室内场景：现代简约居家空间，明亮自然光，通透宜居，门窗融入室内立面形成生活化场景",
    malaysia: "【场景类型】马来西亚热带别墅风格：热带植被环绕的现代别墅，蓝天碧水，木石与自然材质，明亮通透的热带度假感，门窗融入通透景观",
    mideast: "【场景类型】中东外贸别墅风格：沙漠金辉下的奢华别墅，拱形门窗与几何纹样，暖金色调，高端落地案例，门窗呈现尊贵质感",
    person: "【场景类型】人物+产品场景：真实人物生活化使用门窗产品，自然光影，产品融入居家/展示场景，人物为配角衬托产品 C 位",
  };
  const scene = sceneMap[m];
  const refSet = isOutdoorScene(m) ? "室外" : "室内";
  const spec = `【门窗产品 specification】（严格遵循产品图，结构权威）
- 产品类型：${p.name}（${p.series}）
- 材质：铝合金，${p.brand}原厂表面处理，纹理清晰可见
- 壁厚：${p.wall > 0 ? p.wall + "mm" : "系统窗结构"}，强度达标
- 尺寸：依墙体洞口自适应，高宽比保持产品图原貌
- 产品参考图：当前场景（${refSet}）已提供左窗扇 + 右窗扇两张产品图，AI 根据场景相机角度自适应选用对应窗扇（视角在左侧 → 用左窗扇；视角在右侧 → 用右窗扇），保持产品结构、颜色（灰铝）、开启方向（外开）与原图一致
- ⚠️ 技术约束：
  · 玻璃通透与微妙反光：玻璃以高透明度为主，室外景观清晰可见；天花灯光在玻璃上形成淡雅光斑倒影，室内轮廓若隐若现，反光强度 15-25%，通透如水、反光如雾
  · 无任何五金执手、合页铰链可见（便于后期合成）`;
  const compMap: Record<SceneMode, string> = {
    indoor: `【构图与镜头控制】（室内场景）
- 门窗融入现代居家立面，作为空间通透焦点（画面 25%-40%）
- 自然光透过门窗在地面/墙面形成光带，营造宜居氛围
- 家具与软装自然铺陈，不抢门窗产品焦点
- 视觉引导：门窗(产品) → 室内空间 → 自然光`,
    malaysia: `【构图与镜头控制】（马来西亚别墅）
- 别墅建筑与热带景观为环境主体，门窗融入通透落地洞口
- 蓝天碧水与绿植作为背景，营造热带度假氛围
- 门窗占画面 25%-40%，自然融入立面，不喧宾夺主
- 视觉引导：门窗 → 室内空间 → 热带景观`,
    mideast: `【构图与镜头控制】（中东别墅）
- 沙漠金辉与拱形立面为环境主体，门窗呈现尊贵质感
- 暖金色调统一，几何纹样点缀，高端外贸落地感
- 门窗占画面 25%-40%，融入奢华别墅外立面
- 视觉引导：门窗 → 拱形立面 → 沙漠金辉`,
    person: `【构图与镜头控制】（人物+产品）
- 门窗为绝对 C 位（画面 25%-40%），人物作为生活化配角处于侧后方
- 人物自然使用/倚靠门窗，表情放松，不抢产品焦点
- 居家或展示场景自然铺陈，光影统一柔和
- 视觉引导：门窗(产品) → 人物(使用场景) → 环境`,
  };
  const comp = compMap[m];
  const synth = `【产品-场景合成约束】（始终生效）
1. 门窗与场景无缝自然合成，非生硬贴图
2. 光线质感融合：产品高光方向与场景光源统一
3. 边框拼接自然，与墙体过渡无突兀描边
4. 光感一致：产品表面光感与整体场景一致

【输出规格】超写实 ${resolution} 分辨率 / ${aspect} 横版`;
  return [scene, spec, comp, synth].join("\n\n");
}

// mock 演示图（SVG 占位）：真机将由 apiyi gemini-3.1-flash-image 出真实 4K 图
function demoImage(p: Product, m: SceneMode): string {
  const palettes: Record<SceneMode, { sky0: string; sky1: string; label: string }> = {
    malaysia: { sky0: "#34d399", sky1: "#a7f3d0", label: "马来西亚别墅" },
    mideast: { sky0: "#f59e0b", sky1: "#fde68a", label: "中东别墅" },
    indoor: { sky0: "#64748b", sky1: "#cbd5e1", label: "室内场景" },
    person: { sky0: "#fb923c", sky1: "#fde68a", label: "人物+产品" },
  };
  const pal = palettes[m];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${pal.sky0}"/><stop offset="1" stop-color="${pal.sky1}"/></linearGradient>
    <linearGradient id="room" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1e293b"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs>
  <rect width="1600" height="900" fill="url(#room)"/>
  <rect x="520" y="120" width="560" height="620" rx="6" fill="url(#sky)"/>
  <rect x="520" y="120" width="560" height="620" rx="6" fill="none" stroke="#cbd5e1" stroke-width="14"/>
  <line x1="800" y1="120" x2="800" y2="740" stroke="#cbd5e1" stroke-width="8"/>
  <line x1="520" y1="430" x2="1080" y2="430" stroke="#cbd5e1" stroke-width="8"/>
  <circle cx="800" cy="430" r="10" fill="#94a3b8"/>
  <text x="540" y="820" fill="#f8fafc" font-size="40" font-family="sans-serif" font-weight="700">${p.name}</text>
  <g opacity="0.5" transform="rotate(-18 800 450)">
    <text x="560" y="455" fill="#f8fafc" font-size="54" font-family="sans-serif" font-weight="700">演示图</text>
  </g>
  <text x="1180" y="868" fill="#00d2ff" font-size="24" font-family="sans-serif">P1 mock · 真机调用 apiyi 出图</text>
</svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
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

export function renderRender(el: HTMLElement) {
  el.innerHTML = `
  <div class="page-head">
    <div>
      <div class="page-title">场景图</div>
    </div>
    <div style="display:flex;gap:8px">
      <button class="btn btn-secondary" id="btn-save-asset" disabled><i data-lucide="save"></i>存资产</button>
      <button class="btn btn-secondary" id="btn-batch"><i data-lucide="layers"></i>批量出图</button>
      <button class="btn btn-primary" id="btn-generate" disabled><i data-lucide="sparkles"></i>开始出图</button>
    </div>
  </div>

  <div style="display:flex;gap:24px;align-items:flex-start">
    <div class="card" style="width:220px;flex-shrink:0">
      <h3 class="section-title">产品库 <span class="tag tag-info num" id="prod-count">0</span></h3>
      <div id="prod-list" style="display:flex;flex-direction:column;gap:6px"></div>
    </div>

    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:24px">
      <div class="card">
        <h3 class="section-title">
          <i data-lucide="upload-cloud"></i>上传参考图
          <span class="tag tag-default" id="img-count">0 张</span>
          <span class="tag tag-info" id="scene-badge" style="margin-left:auto">场景：自动</span>
        </h3>
        <div id="dropzone" class="ref-uploader">
          <div class="ref-uploader-empty">
            <i data-lucide="image-plus"></i>
            <div>拖拽 / 点击选择，或 <span>Ctrl+V 粘贴</span> 参考图</div>
          </div>
          <div class="ref-gallery" id="ref-gallery"></div>
          <input type="file" id="file-input" accept="image/*" multiple style="display:none" />
        </div>
      </div>

      <div class="card">
        <h3 class="section-title">
          <i data-lucide="wand-2"></i>提示词与出图参数
        </h3>
        <div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:12px">
          <div class="field" style="margin:0">
            <label>场景模式</label>
            <select class="select" id="sel-mode" style="width:160px">
              <option value="auto">自动判定</option>
              <option value="indoor">室内场景</option>
              <option value="malaysia">马来西亚别墅风格</option>
              <option value="mideast">中东别墅风格</option>
              <option value="person">人物+产品场景</option>
            </select>
          </div>
          <div class="field" style="margin:0">
            <label>分辨率</label>
            <select class="select" id="sel-size" style="width:120px">
              ${SIZES.map((s) => `<option value="${s}"${s === "4K" ? " selected" : ""}>${s}</option>`).join("")}
            </select>
          </div>
          <div class="field" style="margin:0">
            <label>宽高比</label>
            <select class="select" id="sel-ratio" style="width:120px">
              ${RATIOS.map((r) => `<option value="${r}"${r === "16:9" ? " selected" : ""}>${r}</option>`).join("")}
            </select>
          </div>
        </div>
        <textarea class="textarea" id="prompt-box" style="width:100%;min-height:170px;font-size:13px;line-height:1.6"></textarea>
        <div style="font-size:12px;color:var(--text-tertiary);margin-top:8px">
          铁律已自动注入：无五金件 · 玻璃反光 15-25% · 门窗 C 位 25-40%。可手动微调。
        </div>
      </div>

      <div class="card">
        <h3 class="section-title">
          <i data-lucide="monitor-play"></i>画布
        </h3>
        <div id="canvas"
          style="aspect-ratio:16/9;border:1px solid rgba(255,255,255,0.1);border-radius:8px;overflow:hidden;
                 display:flex;align-items:center;justify-content:center;color:var(--text-tertiary);
                 background:radial-gradient(ellipse at center, rgba(59,130,246,0.06), transparent 70%);
                 background-size:cover;background-position:center">
          <div id="canvas-hint" style="text-align:center">
            <i data-lucide="sparkles" style="width:32px;height:32px;margin-bottom:8px;color:var(--text-disabled)"></i>
            <div>选择产品并点击「开始出图」生成 4K 效果图</div>
          </div>
        </div>
      </div>

      <div class="card" id="batch-card" style="display:none">
        <h3 class="section-title">
          <i data-lucide="layers"></i>批量出图清单
          <span class="tag tag-warning" id="batch-cost" style="margin-left:auto">预估 ¥0.00</span>
        </h3>
        <div id="batch-list" style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px"></div>
        <button class="btn btn-primary" id="btn-batch-run"><i data-lucide="play"></i>执行批量出图</button>
      </div>

      <div class="card">
        <h3 class="section-title">
          <i data-lucide="bar-chart-3"></i>历史与计费看板
          <span class="tag tag-info num" id="hist-count" style="margin-left:auto">0</span>
        </h3>
        <div class="grid grid-4" style="margin-bottom:16px" id="cost-board"></div>
        <div style="max-height:320px;overflow-y:auto">
          <table class="table" id="hist-table">
            <thead><tr><th>缩略</th><th>产品</th><th>模式</th><th>规格</th><th>费用</th><th>状态</th><th>时间</th></tr></thead>
            <tbody id="hist-body"></tbody>
          </table>
          <div id="hist-empty" style="color:var(--text-tertiary);font-size:13px;padding:16px 0">暂无出图记录。生成后将自动入库并计费。</div>
        </div>
      </div>
    </div>

    <div class="card" style="width:220px;flex-shrink:0;align-self:flex-start">
      <h3 class="section-title">
        <i data-lucide="history"></i>参考图历史
        <span class="tag tag-default num" id="hist-style-count" style="margin-left:auto">0</span>
      </h3>
      <div id="style-history" style="max-height:72vh;overflow-y:auto"></div>
    </div>
  </div>`;

  bindProductList();
  bindUpload();
  bindControls();
  bindGenerate();
  bindBatch();
  bindSaveAsset();
  refreshPrompt();
  refreshHistory();
  renderStyleHistory();

  // 反推提示词页「去出图」预填提示词（消费后清除，避免重复触发）
  const passed = sessionStorage.getItem("decorcore_render_prompt");
  if (passed) {
    sessionStorage.removeItem("decorcore_render_prompt");
    const pb = document.getElementById("prompt-box") as HTMLTextAreaElement | null;
    if (pb) pb.value = passed;
  }
}

// ---------- 产品库（选择，数据来自 products.ts 共享层）----------
// 默认产品：L8 外开窗（奥迪斯），选中即自动载入绑定的产品参考图。
// 后续新增产品系列在「核心 · 产品库」页面维护。
function bindProductList() {
  const box = document.getElementById("prod-list")!;
  const cnt = document.getElementById("prod-count")!;
  products = loadProducts();
  cnt.textContent = String(products.length);
  const ACTIVE =
    "padding:10px 12px;border-radius:8px;cursor:pointer;border:1px solid var(--accent-primary);background:rgba(59,130,246,0.12);transition:all 150ms ease";
  const IDLE =
    "padding:10px 12px;border-radius:8px;cursor:pointer;border:1px solid rgba(255,255,255,0.06);transition:all 150ms ease;background:transparent";
  const defaultUid = selected?.uid ?? products[0]?.uid;
  box.innerHTML = products
    .map(
      (p) => `
      <div class="prod-item" data-uid="${p.uid}" style="${p.uid === defaultUid ? ACTIVE : IDLE}">
        <div style="display:flex;align-items:center;gap:8px">
          <b style="font-size:14px">${p.name}</b>
          <span class="tag tag-default num">${p.code}</span>
        </div>
      </div>`
    )
    .join("");
  // 默认选中第一款产品并载入绑定参考图
  selected = products.find((p) => p.uid === defaultUid) || products[0] || null;
  loadLockedRefs(resolveMode());
  box.querySelectorAll<HTMLElement>(".prod-item").forEach((it) =>
    it.addEventListener("click", () => {
      selected = products.find((p) => p.uid === it.dataset.uid!) || null;
      box.querySelectorAll(".prod-item").forEach((x) => (x as HTMLElement).setAttribute("style", IDLE));
      it.setAttribute("style", ACTIVE);
      loadLockedRefs(resolveMode());
      refreshPrompt();
      updateGenerateBtn();
    })
  );

  // 产品联动：知识中枢「用此产品出图」预选（消费后清除，避免重复触发）
  const pre = sessionStorage.getItem("decorcore_render_product");
  if (pre) {
    sessionStorage.removeItem("decorcore_render_product");
    const node = box.querySelector<HTMLElement>(`.prod-item[data-uid="${pre}"]`);
    node?.click();
  }
}

// ---------- 上传 + 角色识别 ----------
function bindUpload() {
  const dz = document.getElementById("dropzone")!;
  const input = document.getElementById("file-input") as HTMLInputElement;

  const openFile = () => input.click();

  dz.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (t.closest(".ref-card") || t.closest(".ref-del")) return;
    if (t.closest(".ref-add")) {
      openFile();
      return;
    }
    // 空状态点击整个区域打开文件
    if (!dz.classList.contains("has-refs")) openFile();
  });

  input.addEventListener("change", () => {
    if (input.files) addFiles(input.files);
    input.value = "";
  });

  ["dragenter", "dragover"].forEach((ev) =>
    dz.addEventListener(ev, (e) => {
      e.preventDefault();
      dz.classList.add("is-drag");
    })
  );
  ["dragleave", "drop"].forEach((ev) =>
    dz.addEventListener(ev, (e) => {
      e.preventDefault();
      dz.classList.remove("is-drag");
    })
  );
  dz.addEventListener("drop", (e) => {
    const dt = (e as DragEvent).dataTransfer;
    if (dt && dt.files) addFiles(dt.files);
  });

  // 支持 Ctrl+V 粘贴上传（复制形式）
  if (!pasteBound) {
    document.addEventListener("paste", (e) => {
      const dt = (e as ClipboardEvent).clipboardData;
      if (!dt) return;
      const pasted: File[] = [];
      for (const it of Array.from(dt.items)) {
        if (it.type.startsWith("image/")) {
          const f = it.getAsFile();
          if (f) pasted.push(f);
        }
      }
      if (pasted.length) addFiles(pasted);
    });
    pasteBound = true;
  }
}

const MAX_REFS = 12;

function addFiles(files: FileList | File[]) {
  const userImgs = images.filter((i) => !i.locked);
  const remaining = MAX_REFS - userImgs.length;
  if (remaining <= 0) return;

  Array.from(files).slice(0, remaining).forEach((f) => {
    if (!f.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      images.push({
        id: "img_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        url,
        role: "风格",
        name: f.name,
      });
      renderThumbs();
      refreshPrompt();
    };
    reader.readAsDataURL(f);
  });
  loadLockedRefs(resolveMode()); // 上传可能改变 auto 场景判定（如人物图）→ 同步刷新产品参考
}

function renderThumbs() {
  const dz = document.getElementById("dropzone")!;
  const empty = dz.querySelector(".ref-uploader-empty") as HTMLElement;
  const gallery = document.getElementById("ref-gallery")!;
  const cnt = document.getElementById("img-count")!;
  const userImgs = images.filter((i) => !i.locked); // 仅展示用户上传图，产品参考图后台默认采用不展示

  cnt.textContent = `${userImgs.length} 张`;

  if (!userImgs.length) {
    dz.classList.remove("has-refs");
    empty.style.display = "flex";
    gallery.style.display = "none";
    gallery.innerHTML = "";
    return;
  }

  dz.classList.add("has-refs");
  empty.style.display = "none";
  gallery.style.display = "flex";

  gallery.innerHTML =
    userImgs
      .map(
        (im, idx) => `
      <div class="ref-card">
        <img src="${im.url}" alt="参考图${idx + 1}" />
        <span class="ref-index">图${idx + 1}</span>
        <button class="ref-del" data-id="${im.id}" title="移除">×</button>
      </div>`
      )
      .join("") +
    (userImgs.length < MAX_REFS
      ? `
      <div class="ref-add" id="ref-add" title="添加更多参考图">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
        <div class="ref-add-text">添加更多参考图</div>
        <div class="ref-add-count">(${userImgs.length}/${MAX_REFS})</div>
      </div>`
      : "");

  gallery.querySelectorAll<HTMLElement>(".ref-del").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      images = images.filter((x) => x.id !== b.dataset.id);
      renderThumbs();
      refreshPrompt();
    })
  );
}

// ---------- 风格图历史（右侧）----------
function reuseStyleImage(item: StyleHistoryItem) {
  images.push({
    id: "img_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    url: item.url,
    role: "风格",
    name: item.name,
  });
  renderThumbs();
  refreshPrompt();
}

function renderStyleHistory() {
  const box = document.getElementById("style-history");
  if (!box) return;
  const list = loadStyleHistory();
  const cnt = document.getElementById("hist-style-count");
  if (cnt) cnt.textContent = String(list.length);
  if (!list.length) {
    box.innerHTML = `<div style="color:var(--text-tertiary);font-size:13px;padding:8px 0">暂无历史，生图后自动归档上传的参考图。</div>`;
    return;
  }
  box.innerHTML =
    `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px">` +
    list
      .map(
        (it) => `
        <div class="hist-item" data-id="${it.id}" style="position:relative;border:1px solid rgba(255,255,255,0.08);border-radius:8px;overflow:hidden;background:var(--bg-elevated);cursor:pointer;transition:border-color 150ms ease">
          <img src="${it.url}" style="width:100%;height:92px;object-fit:cover;display:block" />
          <button class="hist-del" data-id="${it.id}" title="移除" style="position:absolute;top:4px;right:4px;width:20px;height:20px;border-radius:50%;border:none;background:rgba(0,0,0,0.55);color:#fff;font-size:13px;line-height:20px;cursor:pointer;padding:0">×</button>
        </div>`
      )
      .join("") +
    `</div>`;
  box.querySelectorAll<HTMLElement>(".hist-item").forEach((el) =>
    el.addEventListener("click", (e) => {
      if ((e.target as HTMLElement).closest(".hist-del")) return;
      const it = loadStyleHistory().find((x) => x.id === el.dataset.id);
      if (it) reuseStyleImage(it);
    })
  );
  box.querySelectorAll<HTMLElement>(".hist-del").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      removeStyleHistory(b.dataset.id!);
      renderStyleHistory();
    })
  );
}

// ---------- 参数控制 ----------
function bindControls() {
  const m = document.getElementById("sel-mode") as HTMLSelectElement;
  const sz = document.getElementById("sel-size") as HTMLSelectElement;
  const rt = document.getElementById("sel-ratio") as HTMLSelectElement;
  m.addEventListener("change", () => {
    mode = m.value as Mode;
    document.getElementById("scene-badge")!.textContent = "场景：" + ({ auto: "自动", indoor: "室内", malaysia: "马来西亚", mideast: "中东", person: "人物+产品" } as Record<Mode, string>)[mode];
    loadLockedRefs(resolveMode()); // 切换场景时自动换装室内/室外绑定参考图
  });
  sz.addEventListener("change", () => {
    resolution = sz.value;
    refreshPrompt();
  });
  rt.addEventListener("change", () => {
    aspect = rt.value;
    refreshPrompt();
  });
}

function refreshPrompt() {
  const box = document.getElementById("prompt-box") as HTMLTextAreaElement;
  if (!selected) {
    box.value = "（请先在左侧选择产品，提示词将自动注入产品参数与铁律）";
    return;
  }
  box.value = buildPrompt(selected, resolveMode());
}

function updateGenerateBtn() {
  const btn = document.getElementById("btn-generate") as HTMLButtonElement;
  btn.disabled = !selected;
}

// ---------- 出图 ----------
function bindGenerate() {
  const btn = document.getElementById("btn-generate") as HTMLButtonElement;
  btn.addEventListener("click", async () => {
    if (!selected) return;
    btn.disabled = true;
    const old = btn.innerHTML;
    btn.innerHTML = '<i data-lucide="loader"></i>出图中…';
    import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
    const m = resolveMode();
    try {
      const r = await invoke<RenderItem>("create_render", {
        productCode: selected!.code,
        mode: m,
        resolution,
        aspect,
        prompt: (document.getElementById("prompt-box") as HTMLTextAreaElement).value,
        imageCount: images.length,
      });
      if (!r.image) r.image = demoImage(selected!, m); // mock 占位；真机由 apiyi 出图
      renders.unshift(r);
      showResult(r);
      refreshHistory();
      // 生图后归档本次使用的风格图到历史（后台文件夹的 mock：localStorage）
      const used = images
        .filter((i) => !i.locked)
        .map((i) => ({
          id: "h_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
          url: i.url,
          name: i.name,
          createdAt: new Date().toISOString(),
        }));
      addStyleHistory(used);
      renderStyleHistory();
    } catch {
      btn.innerHTML = old;
      updateGenerateBtn();
    }
    btn.innerHTML = old;
    updateGenerateBtn();
  });
}

function showResult(r: RenderItem) {
  const canvas = document.getElementById("canvas")!;
  const hint = document.getElementById("canvas-hint");
  if (hint) hint.remove();
  canvas.style.backgroundImage = `url("${r.image}")`;
  canvas.innerHTML = `<div style="position:absolute;bottom:10px;right:12px" class="tag tag-success">${r.resolution} · ${r.aspect} · ¥${r.cost.toFixed(2)}</div>`;
  lastRenderImage = r.image;
  lastRenderName = r.product_name;
  const sb = document.getElementById("btn-save-asset") as HTMLButtonElement | null;
  if (sb) sb.disabled = false;
}

// 把最近一次出图结果保存到「素材资产中心」
function bindSaveAsset() {
  document.getElementById("btn-save-asset")?.addEventListener("click", () => {
    if (!lastRenderImage) return;
    const n = addImageAssets(
      [{ url: lastRenderImage, name: lastRenderName || "场景图" }],
      { board: "AI 生图", source: "场景图生成", type: "image", tags: ["生图"] }
    );
    toast(`已保存到素材资产中心（${n} 张）`);
  });
}

// ---------- 批量 ----------
function bindBatch() {
  const toggle = document.getElementById("btn-batch")!;
  const card = document.getElementById("batch-card")!;
  toggle.addEventListener("click", () => {
    batchOpen = !batchOpen;
    card.style.display = batchOpen ? "block" : "none";
    if (batchOpen) renderBatch();
  });
  document.getElementById("btn-batch-run")!.addEventListener("click", async () => {
    const sel = products.filter((p) => batchSel.has(p.code));
    if (!sel.length) return;
    const btn = document.getElementById("btn-batch-run") as HTMLButtonElement;
    btn.disabled = true;
    for (const p of sel) {
      const m = resolveMode();
      try {
        const r = await invoke<RenderItem>("create_render", {
          productCode: p.code,
          mode: m,
          resolution,
          aspect,
          prompt: buildPrompt(p, m),
          imageCount: images.length,
        });
        if (!r.image) r.image = demoImage(p, m);
        renders.unshift(r);
      } catch {}
    }
    btn.disabled = false;
    refreshHistory();
  });
}

function renderBatch() {
  const list = document.getElementById("batch-list")!;
  const costEl = document.getElementById("batch-cost")!;
  if (!products.length) return;
  list.innerHTML = products
    .map(
      (p) => `
      <label style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;
             border:1px solid rgba(255,255,255,0.06);cursor:pointer;font-size:13px">
        <input type="checkbox" class="batch-chk" data-code="${p.code}" ${batchSel.has(p.code) ? "checked" : ""} style="accent-color:var(--accent-primary)"/>
        <b>${p.name}</b><span class="tag tag-default num">${p.code}</span>
        <span style="margin-left:auto;color:var(--text-tertiary)">1 次调用</span>
      </label>`
    )
    .join("");
  list.querySelectorAll<HTMLInputElement>(".batch-chk").forEach((c) =>
    c.addEventListener("change", () => {
      if (c.checked) batchSel.add(c.dataset.code!);
      else batchSel.delete(c.dataset.code!);
      const n = batchSel.size;
      costEl.textContent = `预估 ¥${(n * (SIZE_COST[resolution] || 0)).toFixed(2)}（${n} 次调用）`;
    })
  );
  const n = batchSel.size;
  costEl.textContent = `预估 ¥${(n * (SIZE_COST[resolution] || 0)).toFixed(2)}（${n} 次调用）`;
}

// ---------- 历史 + 计费 ----------
function refreshHistory() {
  const body = document.getElementById("hist-body")!;
  const empty = document.getElementById("hist-empty")!;
  const cnt = document.getElementById("hist-count")!;
  const board = document.getElementById("cost-board")!;
  cnt.textContent = String(renders.length);
  if (!renders.length) {
    empty.style.display = "block";
    body.innerHTML = "";
  } else {
    empty.style.display = "none";
    body.innerHTML = renders
      .map(
        (r) => `
        <tr>
          <td><img src="${r.image}" style="width:56px;height:32px;object-fit:cover;border-radius:4px"/></td>
          <td>${r.product_name}<br><span class="tag tag-default num" style="font-size:11px">${r.product_code}</span></td>
          <td>${r.mode === "indoor" ? "室内" : r.mode === "malaysia" ? "马来西亚" : r.mode === "mideast" ? "中东" : "人物+产品"}</td>
          <td class="num">${r.resolution} · ${r.aspect}</td>
          <td class="num" style="color:var(--warning)">¥${r.cost.toFixed(2)}</td>
          <td><span class="tag ${r.status === "ok" ? "tag-success" : "tag-danger"}">${r.status === "ok" ? "成功" : "失败"}</span></td>
          <td class="num" style="font-size:12px;color:var(--text-tertiary)">${r.created_at}</td>
        </tr>`
      )
      .join("");
  }
  const total = renders.reduce((s, r) => s + (r.status === "ok" ? r.cost : 0), 0);
  const today = new Date().toISOString().slice(0, 10);
  const todayN = renders.filter((r) => r.created_at.startsWith(today)).length;
  board.innerHTML = `
    <div class="card metric-card" style="padding:14px">
      <span class="metric-label">累计出图</span><span class="metric-value num" style="font-size:24px">${renders.length}</span>
    </div>
    <div class="card metric-card" style="padding:14px">
      <span class="metric-label">今日出图</span><span class="metric-value num" style="font-size:24px">${todayN}</span>
    </div>
    <div class="card metric-card" style="padding:14px">
      <span class="metric-label">累计 API 费用</span><span class="metric-value num" style="font-size:24px;color:var(--warning)">¥${total.toFixed(2)}</span>
    </div>
    <div class="card metric-card" style="padding:14px">
      <span class="metric-label">单次均价</span><span class="metric-value num" style="font-size:24px">¥${renders.length ? (total / renders.length).toFixed(2) : "0.00"}</span>
    </div>`;
  const top = document.getElementById("topbar-cost");
  if (top) top.textContent = total.toFixed(2);
}
