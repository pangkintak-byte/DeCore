// 反推提示词 Prompt Studio（图片 → Nano Banana 中文提示词）
// 工作流：上传图片 → 点击「生成提示词」→ 多模态反推 → 编辑提示词 → 需要时「去出图」
// 提示词生成是显式操作，不会自动出图；提供历史记录可回溯/复用。
import { invoke } from "../api/ipc";
import { addImageAssets } from "../lib/assets";

// apiyi OpenAI 兼容端点（api.apiyi.com 账户级 Key，同样的 Key 可用其全部模型）
const API_BASE = "https://api.apiyi.com/v1/chat/completions";
const DEFAULT_MODEL = "gemini-2.5-flash"; // 多模态视觉模型，反推首选；可在页面切换
const MODEL_HINTS = ["gemini-2.5-flash", "gemini-2.5-pro", "gpt-4o", "gpt-4o-mini", "claude-3.7-sonnet", "qwen-vl-max"];
const MAX_IMAGES = 8;
const HIST_KEY = "decorcore_prompt_history";
const HIST_MAX = 30;

type Purpose = "recreate" | "variant";

interface PromptImage {
  id: string;
  url: string; // data URL
  name: string;
}

interface ReverseResult {
  desc: Record<string, string>;
  prompt: string; // 结构化模块提示词（主内容框）
  copy: string; // 直接复制版（合并自然语言）
}

interface HistoryItem {
  id: string;
  time: string; // ISO
  model: string;
  purpose: Purpose;
  imageCount: number;
  prompt: string;
  copy: string;
}

// 模块级状态（SPA 会话内保留）
let images: PromptImage[] = [];
let purpose: Purpose = "recreate";
let dropPasteBound = false;
let busy = false;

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
      "padding:10px 18px;border-radius:10px;font-family:var(--font-sans);font-size:13px;" +
      "border:1px solid rgba(255,255,255,0.08);box-shadow:0 8px 30px rgba(0,0,0,.4);z-index:9999;" +
      "opacity:0;transition:opacity .2s ease, transform .2s ease;pointer-events:none";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  (t as HTMLElement).style.opacity = "1";
  (t as HTMLElement).style.transform = "translateX(-50%) translateY(-6px)";
  setTimeout(() => {
    (t as HTMLElement).style.opacity = "0";
    (t as HTMLElement).style.transform = "translateX(-50%)";
  }, 1800);
}

async function copyText(text: string, label = "已复制") {
  try {
    await navigator.clipboard.writeText(text);
    toast(label);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      toast(label);
    } catch {
      toast("复制失败，请手动选择文本");
    }
    ta.remove();
  }
}

// ===== 系统提示词（编码 skill 方法论）=====
function systemPrompt(p: Purpose): string {
  const purposeRule =
    p === "recreate"
      ? "用户意图【重现原图】：提示词尽量 1:1 还原上述所有客观特征，不替换主体。"
      : "用户意图【生成变体 / 同风格新图】：保留风格、构图、光影、色彩与氛围，主体可被替换；在「直接复制版」末尾追加一句「（可替换主体为：…）」提示可替换方向。";
  return `你是专业的「图片 → Nano Banana（gemini-3.1-flash-image）中文提示词」反推引擎。
任务：接收一张或多张图片，反推出一段可直接粘贴进 Nano Banana 的中文生成/重绘提示词。

分析维度（逐张拆解，抓可复现的客观特征，避免主观形容词如"好看"）：
主体、场景与环境、风格、构图与镜头、光影、色彩与质感、材质、氛围、画质。

多图规则：
- 同一主体不同角度：选信息最全的为主，其余补细节；
- 主体 + 参考风格：主体图定内容，风格图定调性，需说明每张角色；
- 不同主体：分别说明角色。

输出要求：
- 全程中文，客观、具体、可复现；用分号或短句分隔，避免长段落堆砌。
- 关键约束用 ⚠️ 标出（如"无文字水印""保持原比例"）。
- ${purposeRule}
- 最后给一段"直接复制版"：把结构化模块合并成一段自然语言，方便直接粘贴。

你必须只输出一个 JSON 对象（不要任何 markdown 代码围栏，不要额外解释），结构如下：
{
  "描述": {
    "主体": "…",
    "场景与环境": "…",
    "风格": "…",
    "构图与镜头": "…",
    "光影": "…",
    "色彩与质感": "…",
    "材质": "…",
    "氛围": "…",
    "画质": "…"
  },
  "提示词": "【主体】…\\n【场景与环境】…\\n【风格】…\\n【构图与镜头】…\\n【光影】…\\n【色彩与质感】…\\n【氛围】…\\n【画质】超写实4K，细节丰富",
  "直接复制版": "一段合并后的自然语言提示词，可直接粘贴到 Nano Banana"
}`;
}

// 容错解析：剥离可能的 ```json 围栏后解析
function parseResult(raw: string): ReverseResult | null {
  let s = raw.trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1].trim();
  try {
    const obj = JSON.parse(s);
    const desc: Record<string, string> =
      obj["描述"] && typeof obj["描述"] === "object" ? obj["描述"] : {};
    const prompt = typeof obj["提示词"] === "string" ? obj["提示词"] : "";
    const copy = typeof obj["直接复制版"] === "string" ? obj["直接复制版"] : prompt;
    if (typeof copy === "string" && copy) return { desc, prompt: prompt || copy, copy };
  } catch {
    /* ignore */
  }
  if (raw.trim()) return { desc: {}, prompt: raw.trim(), copy: raw.trim() };
  return null;
}

// ===== 历史记录（localStorage）=====
function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HIST_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
function saveHistory(list: HistoryItem[]) {
  try {
    localStorage.setItem(HIST_KEY, JSON.stringify(list.slice(0, HIST_MAX)));
  } catch {
    /* 配额或隐私模式下忽略 */
  }
}
function addHistory(item: HistoryItem) {
  const list = loadHistory();
  list.unshift(item);
  saveHistory(list);
  renderHistory();
}
function deleteHistory(id: string) {
  saveHistory(loadHistory().filter((x) => x.id !== id));
}

export async function renderPrompt(el: HTMLElement) {
  el.innerHTML = `
  <div class="page-head">
    <div>
      <div class="page-title">反推提示词</div>
      <div class="page-sub">上传图片 → 点击「生成提示词」反推 Nano Banana 中文提示词 → 需要时再去出图</div>
    </div>
    <div style="display:flex;gap:10px;align-items:center">
      <div class="field" style="margin:0">
        <label style="font-size:12px">视觉模型</label>
        <input id="p-model" class="input num" list="p-model-list" value="${DEFAULT_MODEL}" style="width:200px" />
        <datalist id="p-model-list">${MODEL_HINTS.map((m) => `<option value="${m}">`).join("")}</datalist>
      </div>
      <button class="btn btn-primary" id="btn-generate" disabled style="align-self:flex-end"><i data-lucide="wand-sparkles"></i>生成提示词</button>
    </div>
  </div>

  <div id="p-key-banner" style="display:none;margin-bottom:16px;padding:12px 16px;border-radius:var(--radius-card);
       background:rgba(251,191,36,0.08);border:1px solid rgba(251,191,36,0.2);color:var(--warning);font-size:13px">
    <i data-lucide="key-round" style="width:15px;height:15px;vertical-align:-2px"></i>
    未检测到 apiyi Key，请到「设置中心 → API Key」填写后重试。
  </div>

  <div style="display:flex;gap:24px;align-items:flex-start">
    <div class="card" style="flex:1;min-width:0">
      <h3 class="section-title">
        <i data-lucide="upload-cloud"></i>上传图片
        <span class="tag tag-default num" id="p-img-count">0 张</span>
        <button class="btn btn-secondary btn-sm" id="p-save-asset" style="margin-left:auto"><i data-lucide="save"></i>存参考图</button>
      </h3>
      <div id="p-dropzone" class="ref-uploader">
        <div class="ref-uploader-empty">
          <i data-lucide="image-plus"></i>
          <div>拖拽 / 点击选择，或 <span>Ctrl+V 粘贴</span> 图片（支持多张，最多 ${MAX_IMAGES}）</div>
        </div>
        <div class="ref-gallery" id="p-gallery"></div>
        <input type="file" id="p-file" accept="image/*" multiple style="display:none" />
      </div>

      <div style="margin-top:18px">
        <h3 class="section-title"><i data-lucide="target"></i>反推用途</h3>
        <div class="tabs" id="p-purpose">
          <button class="tab active" data-purpose="recreate">重现原图</button>
          <button class="tab" data-purpose="variant">生成变体 / 同风格新图</button>
        </div>
        <div style="font-size:12px;color:var(--text-tertiary)">
          重现原图：1:1 还原图片特征；生成变体：保留风格构图，主体可替换。
        </div>
      </div>
    </div>

    <div class="card" style="width:440px;flex-shrink:0">
      <h3 class="section-title"><i data-lucide="file-text"></i>提示词内容框</h3>
      <div id="p-output">
        <div style="color:var(--text-tertiary);font-size:13px;padding:24px 0;text-align:center">
          <i data-lucide="sparkles" style="width:28px;height:28px;margin-bottom:8px;color:var(--text-disabled)"></i>
          <div>上传图片并点击「生成提示词」开始</div>
        </div>
      </div>
    </div>
  </div>

  <div class="card" style="margin-top:24px">
    <h3 class="section-title">
      <i data-lucide="history"></i>生成提示词历史
      <span class="tag tag-default num" id="p-hist-count" style="margin-left:auto">0</span>
    </h3>
    <div id="p-history"></div>
  </div>`;

  icons();

  // 预设用途（保留上次会话选择）
  purpose = (sessionStorage.getItem("decorcore_purpose") as Purpose) || "recreate";
  el.querySelectorAll<HTMLElement>("#p-purpose .tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.purpose === purpose);
    t.addEventListener("click", () => {
      purpose = t.dataset.purpose as Purpose;
      sessionStorage.setItem("decorcore_purpose", purpose);
      el.querySelectorAll("#p-purpose .tab").forEach((x) =>
        x.classList.toggle("active", x === t)
      );
    });
  });

  await checkKey();
  bindUpload();
  renderThumbs();
  renderHistory();

  document.getElementById("p-save-asset")?.addEventListener("click", () => {
    if (!images.length) {
      toast("请先上传图片");
      return;
    }
    const n = addImageAssets(
      images.map((i) => ({ url: i.url, name: i.name })),
      { board: "反推提示词", source: "上传参考图", type: "reference", tags: ["参考图"] }
    );
    toast(`已保存 ${n} 张参考图到素材资产中心`);
  });
}

async function checkKey() {
  const banner = document.getElementById("p-key-banner");
  const btn = document.getElementById("btn-generate") as HTMLButtonElement;
  let hasKey = false;
  try {
    const k = await invoke<string | undefined>("get_secret", { name: "apiyi" });
    hasKey = !!k && k.trim().length > 0;
  } catch {
    hasKey = false;
  }
  if (banner) banner.style.display = hasKey ? "none" : "block";
  if (btn) btn.disabled = !hasKey || images.length === 0;
}

function bindUpload() {
  const dz = document.getElementById("p-dropzone")!;
  const input = document.getElementById("p-file") as HTMLInputElement;

  const openFile = () => input.click();
  dz.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (t.closest(".ref-card") || t.closest(".ref-del") || t.closest(".ref-add")) return;
    openFile();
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

  if (!dropPasteBound) {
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
    dropPasteBound = true;
  }

  document.getElementById("btn-generate")?.addEventListener("click", () => doGenerate());
}

function addFiles(files: FileList | File[]) {
  const remaining = MAX_IMAGES - images.length;
  if (remaining <= 0) {
    toast(`最多 ${MAX_IMAGES} 张`);
    return;
  }
  Array.from(files).slice(0, remaining).forEach((f) => {
    if (!f.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      images.push({
        id: "p_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        url: reader.result as string,
        name: f.name,
      });
      renderThumbs();
    };
    reader.readAsDataURL(f);
  });
}

function renderThumbs() {
  const dz = document.getElementById("p-dropzone")!;
  const empty = dz.querySelector(".ref-uploader-empty") as HTMLElement;
  const gallery = document.getElementById("p-gallery")!;
  const cnt = document.getElementById("p-img-count")!;
  const btn = document.getElementById("btn-generate") as HTMLButtonElement;

  cnt.textContent = `${images.length} 张`;
  if (btn) {
    invoke<string | undefined>("get_secret", { name: "apiyi" })
      .then((k) => {
        btn.disabled = !k || images.length === 0;
      })
      .catch(() => {
        btn.disabled = images.length === 0;
      });
  }

  if (!images.length) {
    dz.classList.remove("has-refs");
    empty.style.display = "flex";
    gallery.style.display = "none";
    gallery.innerHTML = "";
    return;
  }
  dz.classList.add("has-refs");
  empty.style.display = "none";
  gallery.style.display = "grid";

  gallery.innerHTML =
    images
      .map(
        (im, idx) => `
      <div class="ref-card">
        <img src="${im.url}" alt="图${idx + 1}" />
        <span class="ref-index">图${idx + 1}</span>
        <button class="ref-del" data-id="${im.id}" title="移除">×</button>
      </div>`
      )
      .join("") +
    (images.length < MAX_IMAGES
      ? `<div class="ref-add" id="p-add" title="添加更多图片">
           <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
           <div class="ref-add-text">添加更多图片</div>
           <div class="ref-add-count">(${images.length}/${MAX_IMAGES})</div>
         </div>`
      : "");

  gallery.querySelectorAll<HTMLElement>(".ref-del").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      images = images.filter((x) => x.id !== b.dataset.id);
      renderThumbs();
    })
  );
  gallery.querySelector("#p-add")?.addEventListener("click", (e) => {
    e.stopPropagation();
    (document.getElementById("p-file") as HTMLInputElement).click();
  });
}

async function doGenerate() {
  if (busy || !images.length) return;
  const model = (document.getElementById("p-model") as HTMLInputElement).value.trim() || DEFAULT_MODEL;

  let key = "";
  try {
    key = (await invoke<string | undefined>("get_secret", { name: "apiyi" })) || "";
  } catch {
    key = "";
  }
  if (!key) {
    const banner = document.getElementById("p-key-banner");
    if (banner) banner.style.display = "block";
    toast("未配置 apiyi Key");
    return;
  }

  busy = true;
  const btn = document.getElementById("btn-generate") as HTMLButtonElement;
  const oldLabel = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i data-lucide="loader"></i>生成中…';
  icons();

  const out = document.getElementById("p-output")!;
  out.innerHTML = `<div style="color:var(--text-tertiary);font-size:13px;padding:24px 0;text-align:center">
      <i data-lucide="loader" style="width:28px;height:28px;margin-bottom:8px"></i>
      <div>多模态分析中（${model}）…</div></div>`;
  icons();

  const sys = systemPrompt(purpose);
  const instruction =
    (images.length > 1
      ? `请分析这 ${images.length} 张图片，按角色（主图 / 参考风格）反推 Nano Banana 中文提示词。`
      : `请分析这张图片，反推 Nano Banana 中文提示词。`);

  try {
    const resp = await fetch(API_BASE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.6,
        messages: [
          { role: "system", content: sys },
          {
            role: "user",
            content: [
              { type: "text", text: instruction },
              ...images.map((im) => ({
                type: "image_url",
                image_url: { url: im.url },
              })),
            ],
          },
        ],
      }),
    });

    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => "");
      throw new Error(`HTTP ${resp.status} ${errTxt.slice(0, 200)}`);
    }
    const data = await resp.json();
    const content: string =
      data?.choices?.[0]?.message?.content || data?.output?.text || "";
    if (!content) throw new Error("接口返回为空");

    const result = parseResult(content);
    if (!result) throw new Error("无法解析反推结果");
    renderOutput(result, model);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    out.innerHTML = `<div style="padding:18px;border-radius:var(--radius-card);
        background:rgba(248,113,113,0.08);border:1px solid rgba(248,113,113,0.25);color:var(--danger);font-size:13px;line-height:1.6">
        <b>生成失败</b><br/>${msg}<br/><br/>
        <span style="color:var(--text-tertiary)">排查：① 设置中心已填 apiyi Key；② 模型名正确（默认 ${DEFAULT_MODEL}）；③ Tauri 壳内若报 CORS，可将本调用改为 Rust 后端 reverse_prompt 命令代理。如为纯预览模式请在 Tauri 桌面端运行。</span>
      </div>`;
  } finally {
    busy = false;
    btn.disabled = images.length === 0;
    btn.innerHTML = oldLabel;
    icons();
  }
}

// 把反推结果填入「提示词内容框」，并写入历史
function renderOutput(r: ReverseResult, model: string) {
  const out = document.getElementById("p-output")!;
  const descRows = Object.entries(r.desc)
    .map(
      ([k, v]) => `<div style="display:flex;gap:12px;padding:7px 0;border-bottom:1px solid var(--border-subtle)">
        <div style="flex-shrink:0;width:84px;color:var(--text-tertiary);font-size:13px">${k}</div>
        <div style="flex:1;color:var(--text-secondary);font-size:13px;line-height:1.6">${escapeHtml(v)}</div>
      </div>`
    )
    .join("");

  out.innerHTML = `
    <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
      <button class="btn btn-primary btn-sm" id="p-copy"><i data-lucide="copy"></i>复制提示词</button>
      <button class="btn btn-secondary btn-sm" id="p-render"><i data-lucide="image-play"></i>去出图</button>
      <button class="btn btn-ghost btn-sm" id="p-retry"><i data-lucide="refresh-cw"></i>再生成</button>
    </div>

    <textarea id="p-prompt-box" class="textarea" style="width:100%;min-height:260px;font-size:13px;line-height:1.7" placeholder="反推得到的提示词将出现在这里，可直接编辑后再出图">${escapeHtml(r.prompt)}</textarea>
    <div style="font-size:12px;color:var(--text-tertiary);margin-top:6px">内容框可直接编辑；复制 / 去出图 取当前框内文本。</div>

    <details style="margin-top:12px">
      <summary style="cursor:pointer;color:var(--text-tertiary);font-size:12px">图片描述（9 维度拆解，可折叠）</summary>
      <div style="margin-top:8px;max-height:240px;overflow-y:auto;padding:0 4px">
        ${descRows || '<div style="color:var(--text-tertiary);font-size:13px">（模型未返回结构化描述）</div>'}
      </div>
    </details>

    <details style="margin-top:8px">
      <summary style="cursor:pointer;color:var(--text-tertiary);font-size:12px">直接复制版（合并自然语言）</summary>
      <div style="margin-top:8px;background:var(--accent-soft);border:1px solid var(--border-default);border-radius:var(--radius-card);
                  padding:14px;font-size:13px;line-height:1.7;color:var(--text-primary);white-space:pre-wrap;word-break:break-word">${escapeHtml(r.copy)}</div>
    </details>`;

  icons();

  const box = document.getElementById("p-prompt-box") as HTMLTextAreaElement;

  document.getElementById("p-copy")?.addEventListener("click", () =>
    copyText(box.value, "已复制提示词")
  );
  document.getElementById("p-retry")?.addEventListener("click", () => doGenerate());
  document.getElementById("p-render")?.addEventListener("click", () => gotoRender(box.value));

  // 写入历史
  addHistory({
    id: "h_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    time: new Date().toISOString(),
    model,
    purpose,
    imageCount: images.length,
    prompt: r.prompt,
    copy: r.copy,
  });
}

// 跳转到场景图页面并预填提示词（显式「去出图」动作，绝不自动出图）
function gotoRender(prompt: string) {
  const text = (prompt || "").trim();
  if (!text) {
    toast("提示词为空，无法出图");
    return;
  }
  sessionStorage.setItem("decorcore_render_prompt", text);
  location.hash = "#/render";
}

function renderHistory() {
  const box = document.getElementById("p-history");
  const cnt = document.getElementById("p-hist-count");
  if (!box) return;
  const list = loadHistory();
  if (cnt) cnt.textContent = String(list.length);
  if (!list.length) {
    box.innerHTML = `<div style="color:var(--text-tertiary);font-size:13px;padding:12px 0">暂无记录。生成提示词后会自动归档到这里，可一键恢复 / 复制 / 去出图。</div>`;
    return;
  }
  const fmt = (iso: string) => {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  box.innerHTML = list
    .map((it) => {
      const purposeLabel = it.purpose === "recreate" ? "重现原图" : "生成变体";
      const preview = (it.prompt || "").replace(/\s+/g, " ").slice(0, 140);
      return `
      <div class="p-hist-row" data-id="${it.id}" style="border:1px solid var(--border-default);border-radius:var(--radius-card);
           padding:12px 14px;margin-bottom:10px;background:var(--bg-elevated)">
        <div style="display:flex;gap:10px;align-items:center;margin-bottom:8px;flex-wrap:wrap">
          <span class="tag tag-info num" style="font-size:11px">${fmt(it.time)}</span>
          <span class="tag tag-default" style="font-size:11px">${escapeHtml(it.model)}</span>
          <span class="tag tag-default" style="font-size:11px">${purposeLabel}</span>
          <span class="tag tag-default num" style="font-size:11px">${it.imageCount} 图</span>
          <div style="margin-left:auto;display:flex;gap:6px">
            <button class="btn btn-ghost btn-sm" data-act="restore"><i data-lucide="rotate-ccw"></i>恢复</button>
            <button class="btn btn-ghost btn-sm" data-act="copy"><i data-lucide="copy"></i>复制</button>
            <button class="btn btn-secondary btn-sm" data-act="render"><i data-lucide="image-play"></i>去出图</button>
            <button class="btn btn-ghost btn-sm" data-act="del"><i data-lucide="trash-2"></i></button>
          </div>
        </div>
        <div style="font-size:12.5px;line-height:1.6;color:var(--text-secondary);white-space:pre-wrap;word-break:break-word">${escapeHtml(preview)}${(it.prompt || "").length > 140 ? "…" : ""}</div>
      </div>`;
    })
    .join("");
  icons();

  box.querySelectorAll<HTMLElement>(".p-hist-row").forEach((row) => {
    const id = row.dataset.id!;
    const it = loadHistory().find((x) => x.id === id);
    row.querySelector('[data-act="restore"]')?.addEventListener("click", () => {
      if (!it) return;
      fillPromptBox(it.prompt, it.copy);
      toast("已恢复到提示词内容框");
    });
    row.querySelector('[data-act="copy"]')?.addEventListener("click", () => {
      copyText(it?.prompt || "", "已复制提示词");
    });
    row.querySelector('[data-act="render"]')?.addEventListener("click", () => {
      gotoRender(it?.prompt || "");
    });
    row.querySelector('[data-act="del"]')?.addEventListener("click", () => {
      deleteHistory(id);
      renderHistory();
    });
  });
}

// 把历史项恢复到内容框（若不传 copy 仅恢复 prompt）
function fillPromptBox(prompt: string, copy: string) {
  const box = document.getElementById("p-prompt-box") as HTMLTextAreaElement | null;
  if (box) {
    box.value = prompt;
    box.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  // 内容框尚未生成时，先渲染一个占位结果
  const out = document.getElementById("p-output");
  if (out) {
    out.innerHTML = `
      <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
        <button class="btn btn-primary btn-sm" id="p-copy"><i data-lucide="copy"></i>复制提示词</button>
        <button class="btn btn-secondary btn-sm" id="p-render"><i data-lucide="image-play"></i>去出图</button>
        <button class="btn btn-ghost btn-sm" id="p-retry"><i data-lucide="refresh-cw"></i>再生成</button>
      </div>
      <textarea id="p-prompt-box" class="textarea" style="width:100%;min-height:260px;font-size:13px;line-height:1.7">${escapeHtml(prompt)}</textarea>
      <details style="margin-top:8px"><summary style="cursor:pointer;color:var(--text-tertiary);font-size:12px">直接复制版</summary>
        <div style="margin-top:8px;background:var(--accent-soft);border:1px solid var(--border-default);border-radius:var(--radius-card);padding:14px;font-size:13px;line-height:1.7;white-space:pre-wrap;word-break:break-word">${escapeHtml(copy)}</div></details>`;
    icons();
    const ta = document.getElementById("p-prompt-box") as HTMLTextAreaElement;
    document.getElementById("p-copy")?.addEventListener("click", () => copyText(ta.value, "已复制提示词"));
    document.getElementById("p-retry")?.addEventListener("click", () => doGenerate());
    document.getElementById("p-render")?.addEventListener("click", () => gotoRender(ta.value));
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
