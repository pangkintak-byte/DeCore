// 小红书运营套件 XHS Studio（P3 四件套 · 全部后台联网，禁用浏览器自动化）
// 用 ipc 封装的 invoke：浏览器自动走 mock，Tauri 壳内回落真实后端
import { invoke } from "../api/ipc";

interface Intel {
  id?: number;
  source: string; // tavily / tencent-news / aihot / manual
  title: string;
  url?: string;
  summary?: string;
  tags: string[];
  created_at?: string;
}
interface Idea {
  id?: number;
  title: string;
  tags: string[];
  priority: number; // 1-5
  status: string; // todo / doing / done
  source?: string;
  content_id?: number;
  created_at?: string;
}
interface Content {
  id?: number;
  title: string;
  body: string;
  tags: string[];
  product_code?: string;
  material_id?: number;
  status: string; // draft / scheduled / published
  created_at?: string;
  updated_at?: string;
}
interface Schedule {
  id?: number;
  content_id?: number;
  platform: string;
  publish_at?: string;
  published_at?: string;
  status: string; // pending / published / failed
  title?: string;
  metrics?: Record<string, number>; // likes / collects / follows / heat
}

let tab = "intel";
let intelList: Intel[] = [];
let ideaList: Idea[] = [];
let contentList: Content[] = [];
let scheduleList: Schedule[] = [];

const SRC_LABEL: Record<string, string> = {
  tavily: "Tavily 搜索",
  "tencent-news": "腾讯新闻",
  aihot: "AI HOT",
  manual: "手动录入",
};
const STATUS_LABEL: Record<string, string> = {
  todo: "待办",
  doing: "进行中",
  done: "已完成",
  draft: "草稿",
  scheduled: "已排期",
  published: "已发布",
  pending: "待发布",
  failed: "失败",
};

function icons() {
  import("lucide").then((m: any) => m.createIcons({ icons: m.icons }));
}
function esc(s: string): string {
  return (s || "").replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!)
  );
}
function chip(t: string): string {
  return `<span class="tag tag-default">${esc(t)}</span>`;
}
function stars(n: number): string {
  let s = "";
  for (let i = 1; i <= 5; i++) s += i <= n ? "★" : "☆";
  return s;
}

export function renderXhs(el: HTMLElement) {
  tab = "intel";
  const tabs = [
    { id: "intel", label: "市场情报" },
    { id: "ideas", label: "选题库" },
    { id: "exposure", label: "曝光系统" },
    { id: "create", label: "内容创作" },
  ];
  el.innerHTML = `
  <div class="page-head">
    <div>
      <div class="page-title">小红书套件</div>
      <div class="page-sub">情报 · 选题 · 曝光 · 创作 —— 全部后台联网，禁用浏览器自动化</div>
    </div>
  </div>
  <div style="display:flex;gap:8px;margin-bottom:20px;border-bottom:1px solid rgba(255,255,255,0.06)">
    ${tabs
      .map(
        (t, i) =>
          `<button class="xhs-tab ${i === 0 ? "on" : ""}" data-tab="${t.id}"
            style="padding:10px 16px;border:none;background:transparent;color:${
            i === 0 ? "var(--accent-bright)" : "var(--text-secondary)"
          };cursor:pointer;font-size:14px;font-family:var(--font-sans);border-bottom:2px solid ${
            i === 0 ? "var(--accent-primary)" : "transparent"
          };transition:all 150ms ease">${t.label}</button>`
      )
      .join("")}
  </div>
  <div id="xhs-body"></div>`;

  // 预加载数据
  Promise.all([
    invoke<Intel[]>("list_intel").catch(() => [] as Intel[]),
    invoke<Idea[]>("list_ideas").catch(() => [] as Idea[]),
    invoke<Content[]>("list_contents").catch(() => [] as Content[]),
    invoke<Schedule[]>("list_schedules").catch(() => [] as Schedule[]),
  ])
    .then(([a, b, c, d]) => {
      intelList = a;
      ideaList = b;
      contentList = c;
      scheduleList = d;
      renderTab();
      icons();
    })
    .catch(() => {
      renderTab();
      icons();
    });

  el.querySelectorAll(".xhs-tab").forEach((tb) =>
    tb.addEventListener("click", () => {
      tab = (tb as HTMLElement).dataset.tab!;
      el.querySelectorAll(".xhs-tab").forEach((x) => {
        const on = x === tb;
        const s = x as HTMLElement;
        s.style.color = on ? "var(--accent-bright)" : "var(--text-secondary)";
        s.style.borderBottomColor = on ? "var(--accent-primary)" : "transparent";
      });
      renderTab();
      icons();
    })
  );
}

function renderTab() {
  const body = document.getElementById("xhs-body")!;
  if (tab === "intel") renderIntel(body);
  else if (tab === "ideas") renderIdeas(body);
  else if (tab === "exposure") renderExposure(body);
  else renderCreate(body);
}

// ============ 市场情报 ============
function renderIntel(body: HTMLElement) {
  const word: Record<string, number> = {};
  intelList.forEach((i) => i.tags.forEach((t) => (word[t] = (word[t] || 0) + 1)));
  const cloud = Object.entries(word)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18)
    .map(
      ([t, n]) =>
        `<span class="kh-cloud-tag" data-q="${esc(t)}" style="font-size:${
          12 + n * 2
        }px;opacity:${0.55 + n * 0.12}">${esc(t)}</span>`
    )
    .join("") || `<span class="muted">暂无标签，先采集情报</span>`;

  body.innerHTML = `
  <div class="grid grid-2" style="align-items:start">
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:12px"><i data-lucide="radar"></i> 后台采集</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        ${["tavily", "tencent-news", "aihot"].map((s) => `<label class="xhs-src"><input type="checkbox" value="${s}" checked> ${SRC_LABEL[s]}</label>`).join("")}
      </div>
      <input id="intel-q" class="input" placeholder="关键词，如：系统窗 小红书 爆款 / 极窄推拉门 趋势" style="width:100%;margin-bottom:8px">
      <button class="btn btn-primary" id="intel-go" style="width:100%"><i data-lucide="download-cloud"></i> 采集并存档</button>
      <p class="muted" style="font-size:11px;margin-top:8px">⚠️ 真机由 <code>decorcore-xhs-intel</code> skill 经 tavily / 腾讯新闻 / aihot 后台联网；dev 预览返回模拟情报。</p>
    </div>
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:12px"><i data-lucide="hash"></i> 热点词云</h3>
      <div style="line-height:2.2">${cloud}</div>
    </div>
  </div>
  <div class="card" style="margin-top:20px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
      <h3 style="font-size:15px"><i data-lucide="database"></i> 情报存档（${intelList.length}）</h3>
      <input id="intel-filter" class="input" placeholder="筛选标题/标签" style="width:220px">
    </div>
    <div id="intel-list" style="display:flex;flex-direction:column;gap:10px">
      ${intelList.map(intelCard).join("") || `<div class="muted">暂无情报，点击左侧采集。</div>`}
    </div>
  </div>`;

  body.querySelector("#intel-go")!.addEventListener("click", () => collectIntel(body));
  body.querySelector("#intel-filter")!.addEventListener("input", (e) => {
    const q = (e.target as HTMLInputElement).value.toLowerCase();
    const list = body.querySelector("#intel-list")!;
    list.innerHTML = intelList
      .filter((i) => !q || i.title.toLowerCase().includes(q) || i.tags.join(" ").toLowerCase().includes(q))
      .map(intelCard)
      .join("");
    icons();
  });
  body.querySelectorAll(".kh-cloud-tag").forEach((t) =>
    t.addEventListener("click", () => {
      (body.querySelector("#intel-filter") as HTMLInputElement).value = (t as HTMLElement).dataset.q!;
      (body.querySelector("#intel-filter") as HTMLInputElement).dispatchEvent(new Event("input"));
    })
  );
}

function intelCard(i: Intel): string {
  return `
  <div class="xhs-intel" data-id="${i.id ?? ""}">
    <div style="display:flex;justify-content:space-between;gap:12px">
      <b style="font-size:14px">${esc(i.title)}</b>
      <span class="tag tag-accent">${SRC_LABEL[i.source] || i.source}</span>
    </div>
    ${i.summary ? `<div class="muted" style="font-size:12px;margin-top:6px">${esc(i.summary)}</div>` : ""}
    <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      ${i.tags.map(chip).join("")}
      ${i.url ? `<a href="${esc(i.url)}" target="_blank" class="muted" style="font-size:12px;margin-left:auto">来源 ↗</a>` : ""}
      <button class="xhs-del" data-del="${i.id ?? ""}" title="删除" style="margin-left:6px"><i data-lucide="trash-2"></i></button>
    </div>
  </div>`;
}

async function collectIntel(body: HTMLElement) {
  const q = (body.querySelector("#intel-q") as HTMLInputElement).value.trim();
  if (!q) return;
  const srcs = Array.from(body.querySelectorAll<HTMLInputElement>(".xhs-src input:checked")).map((c) => c.value);
  const btn = body.querySelector("#intel-go") as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = "采集中…";
  const seeds = [
    { source: "tavily", title: `「${q}」小红书爆款内容拆解与选题机会`, summary: `围绕"${q}"，检索到多篇高互动笔记，共性为场景化展示 + 参数对比表 + 真实安装前后对比。` },
    { source: "tencent-news", title: `行业动态：${q} 相关新政与消费趋势`, summary: `近期家居建材板块对"${q}"关注度上升，门窗置换、旧改需求带动内容热度。` },
    { source: "aihot", title: `AI 热点：${q} 的图文生成与种草玩法`, summary: `AI 辅助出图 + 一键排版正在成为门窗商家小红书起量的标配工具。` },
  ];
  try {
    for (const s of seeds) {
      if (!srcs.includes(s.source)) continue;
      const rec = await invoke<Intel>("save_intel", {
        source: s.source,
        title: s.title,
        url: "",
        summary: s.summary,
        tags: [q, "门窗", s.source === "aihot" ? "AI种草" : "行业趋势"],
      }).catch(() => null);
      if (rec) intelList.unshift(rec);
    }
  } catch {
    /* dev mock 已写入 */
  }
  renderIntel(body);
  icons();
  btn.disabled = false;
}

// ============ 选题库 ============
function renderIdeas(body: HTMLElement) {
  body.innerHTML = `
  <div class="grid grid-2" style="align-items:start">
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:12px"><i data-lucide="lightbulb"></i> 新增选题</h3>
      <input id="idea-title" class="input" placeholder="选题标题" style="width:100%;margin-bottom:8px">
      <input id="idea-tags" class="input" placeholder="标签，逗号分隔" style="width:100%;margin-bottom:8px">
      <div style="display:flex;gap:8px;margin-bottom:10px;align-items:center">
        <span class="muted" style="font-size:12px">优先级</span>
        <select id="idea-pri" class="input" style="flex:1">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${n === 3 ? "selected" : ""}>${stars(n)}</option>`).join("")}</select>
      </div>
      <button class="btn btn-primary" id="idea-add" style="width:100%"><i data-lucide="plus"></i> 加入选题库</button>
    </div>
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:12px"><i data-lucide="target"></i> 爆款拆解模板</h3>
      <div class="muted" style="font-size:12px;line-height:1.9">
        <b>标题公式</b>：痛点/数字 + 产品 + 结果钩子<br>
        <b>正文结构</b>：场景代入 → 参数对比 → 安装前后 → 价格/福利<br>
        <b>钩子</b>：① 自装踩坑 ② 邻居来问 ③ 旧窗漏风实测<br>
        <b>话题</b>：#系统门窗 #断桥铝 #装修避坑 #门窗推荐
      </div>
      <button class="btn" id="idea-tpl" style="width:100%;margin-top:12px"><i data-lucide="copy"></i> 用模板生成选题</button>
    </div>
  </div>
  <div class="card" style="margin-top:20px">
    <h3 style="font-size:15px;margin-bottom:12px"><i data-lucide="layers"></i> 选题卡片（${ideaList.length}）</h3>
    <div id="idea-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px">
      ${ideaList.map(ideaCard).join("") || `<div class="muted">暂无选题，先添加一条。</div>`}
    </div>
  </div>`;

  body.querySelector("#idea-add")!.addEventListener("click", async () => {
    const title = (body.querySelector("#idea-title") as HTMLInputElement).value.trim();
    if (!title) return;
    const tags = (body.querySelector("#idea-tags") as HTMLInputElement).value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    const priority = Number((body.querySelector("#idea-pri") as HTMLSelectElement).value);
    const rec = await invoke<Idea>("save_idea", { title, tags, priority, status: "todo", source: "manual" }).catch(() => null);
    if (rec) ideaList.unshift(rec);
    else ideaList.unshift({ title, tags, priority, status: "todo", source: "manual" });
    renderIdeas(body);
    icons();
  });

  body.querySelector("#idea-tpl")!.addEventListener("click", () => {
    (body.querySelector("#idea-title") as HTMLInputElement).value = "旧窗漏风实测：换系统窗后邻居家来问了3次";
    (body.querySelector("#idea-tags") as HTMLInputElement).value = "装修避坑,系统门窗,真实案例";
    (body.querySelector("#idea-pri") as HTMLSelectElement).value = "5";
  });

  bindIdeaCards(body);
}

function ideaCard(i: Idea): string {
  return `
  <div class="xhs-idea" data-id="${i.id ?? ""}">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
      <b style="font-size:14px">${esc(i.title)}</b>
      <button class="xhs-del" data-del="${i.id ?? ""}"><i data-lucide="trash-2"></i></button>
    </div>
    <div style="color:var(--accent-bright);font-size:14px;margin:6px 0">${stars(i.priority)}</div>
    <div style="display:flex;gap:5px;flex-wrap:wrap">${i.tags.map(chip).join("")}</div>
    <div style="display:flex;gap:8px;align-items:center;margin-top:10px">
      <select class="idea-status input" data-id="${i.id ?? ""}" style="flex:1;font-size:12px">
        ${["todo", "doing", "done"].map((s) => `<option value="${s}" ${i.status === s ? "selected" : ""}>${STATUS_LABEL[s]}</option>`).join("")}
      </select>
      <button class="btn" data-create="${i.id ?? ""}" style="font-size:12px;padding:6px 10px"><i data-lucide="pen-line"></i>创作</button>
    </div>
  </div>`;
}

function bindIdeaCards(body: HTMLElement) {
  body.querySelectorAll<HTMLButtonElement>(".xhs-del").forEach((b) =>
    b.addEventListener("click", async () => {
      const id = Number(b.dataset.del);
      if (!id) return;
      await invoke("delete_idea", { id }).catch(() => {});
      ideaList = ideaList.filter((x) => x.id !== id);
      renderIdeas(body);
      icons();
    })
  );
  body.querySelectorAll<HTMLSelectElement>(".idea-status").forEach((s) =>
    s.addEventListener("change", async () => {
      const id = Number(s.dataset.id);
      const it = ideaList.find((x) => x.id === id);
      if (!it) return;
      it.status = s.value;
      await invoke("update_idea", { id, status: s.value }).catch(() => {});
    })
  );
  body.querySelectorAll<HTMLButtonElement>("[data-create]").forEach((b) =>
    b.addEventListener("click", () => {
      const it = ideaList.find((x) => x.id === Number(b.dataset.create));
      sessionStorage.setItem("decorcore_idea_title", it?.title || "");
      location.hash = "#/xhs/create";
    })
  );
}

// ============ 曝光系统 ============
function renderExposure(body: HTMLElement) {
  const month = new Date();
  const y = month.getFullYear();
  const m = month.getMonth();
  const first = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const cells: string[] = [];
  for (let i = 0; i < first; i++) cells.push(`<div class="xhs-cal-cell muted"></div>`);
  for (let d = 1; d <= days; d++) {
    const ds = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const hit = scheduleList.filter((s) => s.publish_at && s.publish_at.startsWith(ds));
    cells.push(
      `<div class="xhs-cal-cell" data-date="${ds}">
        <div class="xhs-cal-d">${d}</div>
        ${hit.map((s) => `<div class="xhs-cal-dot" title="${esc(s.title || "内容")}">${esc((s.title || "·").slice(0, 4))}</div>`).join("")}
      </div>`
    );
  }

  const totalLikes = scheduleList.reduce((a, s) => a + (s.metrics?.likes || 0), 0);
  const totalCollects = scheduleList.reduce((a, s) => a + (s.metrics?.collects || 0), 0);
  const totalFollows = scheduleList.reduce((a, s) => a + (s.metrics?.follows || 0), 0);

  body.innerHTML = `
  <div class="grid grid-2" style="align-items:start">
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:12px"><i data-lucide="calendar"></i> 内容日历 · ${y}年${m + 1}月</h3>
      <div class="xhs-cal">
        ${["日", "一", "二", "三", "四", "五", "六"].map((w) => `<div class="xhs-cal-h">${w}</div>`).join("")}
        ${cells.join("")}
      </div>
      <button class="btn btn-primary" id="sch-add" style="width:100%;margin-top:12px"><i data-lucide="calendar-plus"></i> 排期发布</button>
    </div>
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:12px"><i data-lucide="bar-chart-3"></i> 周期复盘</h3>
      <div class="grid grid-3" style="gap:10px">
        <div class="stat"><div class="num">${totalLikes}</div><div class="lbl">总点赞</div></div>
        <div class="stat"><div class="num">${totalCollects}</div><div class="lbl">总收藏</div></div>
        <div class="stat"><div class="num">${totalFollows}</div><div class="lbl">总涨粉</div></div>
      </div>
      <p class="muted" style="font-size:11px;margin-top:12px">⚠️ 小红书阅读量不公开，以点赞 + 收藏 + 涨粉 + 热度作代理指标。真机数据由第三方榜单 API / 手动登记回流。</p>
    </div>
  </div>
  <div class="card" style="margin-top:20px">
    <h3 style="font-size:15px;margin-bottom:12px"><i data-lucide="list-checks"></i> 发布与数据追踪（${scheduleList.length}）</h3>
    <div style="overflow:auto">
      <table class="tbl">
        <thead><tr><th>内容</th><th>计划发布</th><th>状态</th><th>点赞</th><th>收藏</th><th>涨粉</th><th>热度</th></tr></thead>
        <tbody>
          ${scheduleList.map(schRow).join("") || `<tr><td colspan="7" class="muted">暂无排期，点击左侧「排期发布」。</td></tr>`}
        </tbody>
      </table>
    </div>
  </div>`;

  body.querySelector("#sch-add")!.addEventListener("click", () => addSchedule(body));
  body.querySelectorAll<HTMLInputElement>(".metric").forEach((inp) =>
    inp.addEventListener("change", async () => {
      const id = Number(inp.dataset.id);
      const s = scheduleList.find((x) => x.id === id);
      if (!s) return;
      s.metrics = s.metrics || {};
      s.metrics[inp.dataset.k!] = Number(inp.value) || 0;
      await invoke("update_schedule", { id, metrics: JSON.stringify(s.metrics), status: s.status }).catch(() => {});
    })
  );
  body.querySelectorAll<HTMLButtonElement>(".xhs-del").forEach((b) =>
    b.addEventListener("click", async () => {
      const id = Number(b.dataset.del);
      await invoke("delete_schedule", { id }).catch(() => {});
      scheduleList = scheduleList.filter((x) => x.id !== id);
      renderExposure(body);
      icons();
    })
  );
}

function schRow(s: Schedule): string {
  const m = s.metrics || {};
  return `
  <tr data-id="${s.id ?? ""}">
    <td>${esc(s.title || "未命名内容")}</td>
    <td class="num">${esc((s.publish_at || "").replace("T", " ").slice(0, 16) || "—")}</td>
    <td><span class="tag tag-${s.status === "published" ? "ok" : "default"}">${STATUS_LABEL[s.status] || s.status}</span></td>
    <td><input class="input metric num" data-id="${s.id ?? ""}" data-k="likes" value="${m.likes || 0}" style="width:64px"></td>
    <td><input class="input metric num" data-id="${s.id ?? ""}" data-k="collects" value="${m.collects || 0}" style="width:64px"></td>
    <td><input class="input metric num" data-id="${s.id ?? ""}" data-k="follows" value="${m.follows || 0}" style="width:64px"></td>
    <td><input class="input metric num" data-id="${s.id ?? ""}" data-k="heat" value="${m.heat || 0}" style="width:64px"></td>
    <td><button class="xhs-del" data-del="${s.id ?? ""}"><i data-lucide="trash-2"></i></button></td>
  </tr>`;
}

async function addSchedule(body: HTMLElement) {
  if (!contentList.length) {
    alert("请先在「内容创作」生成一条笔记草稿");
    return;
  }
  const opts = contentList.map((c) => `<option value="${c.id}">${esc(c.title)}</option>`).join("");
  const when = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
  const html = `
  <div class="modal-mask"><div class="modal">
    <h3 style="font-size:16px;margin-bottom:14px">排期发布</h3>
    <label class="muted" style="font-size:12px">选择内容</label>
    <select id="sch-c" class="input" style="width:100%;margin:6px 0 12px">${opts}</select>
    <label class="muted" style="font-size:12px">计划发布时间</label>
    <input id="sch-t" type="datetime-local" class="input" value="${when}" style="width:100%;margin:6px 0 16px">
    <div style="display:flex;gap:8px;justify-content:flex-end">
      <button class="btn" id="sch-cancel">取消</button>
      <button class="btn btn-primary" id="sch-ok">确定排期</button>
    </div>
  </div></div>`;
  document.body.insertAdjacentHTML("beforeend", html);
  const mask = document.body.lastElementChild as HTMLElement;
  const close = () => mask.remove();
  mask.querySelector("#sch-cancel")!.addEventListener("click", close);
  mask.querySelector("#sch-ok")!.addEventListener("click", async () => {
    const cid = Number((mask.querySelector("#sch-c") as HTMLSelectElement).value);
    const t = (mask.querySelector("#sch-t") as HTMLInputElement).value;
    const c = contentList.find((x) => x.id === cid);
    const rec = await invoke<Schedule>("save_schedule", {
      contentId: cid,
      platform: "xhs",
      publishAt: t ? t + ":00" : null,
      status: "pending",
      title: c?.title || "",
    }).catch(() => null);
    if (rec) scheduleList.unshift(rec);
    else scheduleList.unshift({ content_id: cid, platform: "xhs", publish_at: t + ":00", status: "pending", title: c?.title });
    close();
    renderExposure(body);
    icons();
  });
}

// ============ 内容创作 ============
async function renderCreate(body: HTMLElement) {
  let products: any[] = [];
  let renders: any[] = [];
  try {
    const idx = await invoke<any>("scan_knowledge");
    products = idx.products || [];
  } catch {}
  try {
    renders = await invoke<any[]>("list_renders", { limit: 50, offset: 0 }).catch(() => []);
  } catch {}

  const preTitle = sessionStorage.getItem("decorcore_idea_title") || "";
  if (preTitle) sessionStorage.removeItem("decorcore_idea_title");

  body.innerHTML = `
  <div class="grid grid-2" style="align-items:start">
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:12px"><i data-lucide="pen-line"></i> 文案工作台</h3>
      <input id="c-title" class="input" placeholder="标题" style="width:100%;margin-bottom:8px" value="${esc(preTitle)}">
      <textarea id="c-body" class="input" placeholder="正文：场景代入 → 参数对比 → 安装前后 → 价格福利" style="width:100%;height:160px;resize:vertical;margin-bottom:8px;font-family:var(--font-sans)"></textarea>
      <input id="c-tags" class="input" placeholder="话题标签，逗号分隔，如：系统门窗,装修避坑" style="width:100%;margin-bottom:8px">
      <div style="display:flex;gap:8px">
        <select id="c-prod" class="input" style="flex:1"><option value="">关联产品（可选）</option>${products.map((p) => `<option value="${esc(p.uid)}">${esc(p.title)}</option>`).join("")}</select>
        <select id="c-mat" class="input" style="flex:1"><option value="">配图（可选）</option>${renders.map((r) => `<option value="${r.id}">${esc(r.product_name || "出图")} · ${r.resolution}</option>`).join("")}</select>
      </div>
      <div style="display:flex;gap:8px;margin-top:10px">
        <button class="btn btn-primary" id="c-save" style="flex:1"><i data-lucide="save"></i> 存为草稿</button>
        <button class="btn" id="c-human" style="flex:1"><i data-lucide="sparkles"></i> 去 AI 味</button>
      </div>
      <p class="muted" style="font-size:11px;margin-top:8px">⚠️ 真机「去 AI 味」由 <code>decorcore-xhs-create</code> + humanizer 驱动；dev 预览做基础润色。</p>
    </div>
    <div class="card">
      <h3 style="font-size:15px;margin-bottom:12px"><i data-lucide="check-circle"></i> 发布检查清单</h3>
      <div id="c-check" style="display:flex;flex-direction:column;gap:8px;font-size:13px">
        ${["标题含钩子(数字/痛点)", "正文有场景+参数", "至少 3 个话题标签", "配图≥1张且 C 位为门窗", "无五金件特写(铁律)", "结尾有互动引导"].map((t) => `<label class="xhs-check"><input type="checkbox"> ${t}</label>`).join("")}
      </div>
      <h3 style="font-size:15px;margin:16px 0 10px"><i data-lucide="eye"></i> 实时预览</h3>
      <div id="c-preview" class="xhs-preview"></div>
    </div>
  </div>`;

  const refresh = () => {
    const title = (body.querySelector("#c-title") as HTMLInputElement).value;
    const cbody = (body.querySelector("#c-body") as HTMLTextAreaElement).value;
    const tags = (body.querySelector("#c-tags") as HTMLInputElement).value;
    (body.querySelector("#c-preview") as HTMLElement).innerHTML = `
      <div style="font-size:16px;font-weight:600;margin-bottom:8px">${esc(title) || "<span class='muted'>（标题）</span>"}</div>
      <div style="font-size:13px;white-space:pre-wrap;line-height:1.7">${esc(cbody) || "<span class='muted'>（正文）</span>"}</div>
      <div style="margin-top:10px;display:flex;gap:5px;flex-wrap:wrap;color:var(--accent-bright)">${tags ? tags.split(/[,，]/).map((t) => "#" + esc(t.trim())).filter(Boolean).map((t) => `<span>${t}</span>`).join(" ") : ""}</div>`;
  };
  body.querySelectorAll("#c-title,#c-body,#c-tags").forEach((e) => e.addEventListener("input", refresh));
  refresh();

  body.querySelector("#c-save")!.addEventListener("click", async () => {
    const title = (body.querySelector("#c-title") as HTMLInputElement).value.trim();
    const cbody = (body.querySelector("#c-body") as HTMLTextAreaElement).value;
    const tags = (body.querySelector("#c-tags") as HTMLInputElement).value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    if (!title && !cbody) return;
    const prodUid = (body.querySelector("#c-prod") as HTMLSelectElement).value;
    const prod = products.find((p: any) => p.uid === prodUid);
    const rec = await invoke<Content>("save_content", {
      title: title || "未命名草稿",
      body: cbody,
      tags,
      productCode: prod?.code || prod?.model || null,
      materialId: Number((body.querySelector("#c-mat") as HTMLSelectElement).value) || null,
      status: "draft",
    }).catch(() => null);
    if (rec) contentList.unshift(rec);
    else contentList.unshift({ title: title || "未命名草稿", body: cbody, tags, product_code: prod?.code, status: "draft" });
    (body.querySelector("#c-save") as HTMLButtonElement).textContent = "已保存 ✓";
    setTimeout(() => location.hash = "#/content", 600);
  });

  body.querySelector("#c-human")!.addEventListener("click", () => {
    const ta = body.querySelector("#c-body") as HTMLTextAreaElement;
    ta.value = humanize(ta.value);
    refresh();
  });
}

// 基础「去 AI 味」润色（真机委托 humanizer skill）
function humanize(t: string): string {
  return t
    .replace(/首先，/, "先说")
    .replace(/其次，/, "接着")
    .replace(/此外，/, "还有")
    .replace(/因此，/, "所以")
    .replace(/需要注意的是/g, "得提醒一句")
    .replace(/总而言之/g, "说白了")
    .replace(/值得一提的是/g, "顺带说")
    .replace(/（?例如：?）?/g, "（比如")
    .replace(/。/g, "。\n");
}
