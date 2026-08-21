// 知识中枢 · AI 一人公司通用个人资料库（去 Obsidian / 门窗依赖）
// 本轮为框架：本地 localStorage 笔记，分类管理；后续可接入个人知识库 / 第二大脑。
// 不复用门窗专属知识库配置。

interface Note {
  id: number;
  cat: string;
  title: string;
  body: string;
  at: string;
}

const KB_KEY = "decorcore_kb_notes";
const CATS = ["我的笔记", "合同模板", "话术库", "邮件草稿", "常用文档"];

let curCat = CATS[0];
let notes: Note[] = [];
let editingId: number | null = null;

function esc(s: string): string {
  return String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!)
  );
}
function load(): Note[] {
  try {
    return JSON.parse(localStorage.getItem(KB_KEY) || "[]");
  } catch {
    return [];
  }
}
function save(list: Note[]) {
  localStorage.setItem(KB_KEY, JSON.stringify(list));
}

export function renderKnowledge(el: HTMLElement) {
  notes = load();

  el.innerHTML = `
  <div class="page-head">
    <div class="hero-head">
      <h1 class="page-title">知识中枢</h1>
      <p class="page-sub">AI 一人公司的第二大脑：合同模板 / 话术 / 邮件 / 文档 / 笔记，本地沉淀。</p>
    </div>
  </div>

  <div class="kh-grid">
    <div class="card kh-tree-card">
      <div class="kh-pane-title">分类</div>
      <div id="kb-cats">
        ${CATS.map(
          (c) =>
            `<div class="kh-row ${c === curCat ? "active" : ""}" data-cat="${esc(c)}">
          <i data-lucide="folder" class="kh-ico"></i><span>${esc(c)}</span>
          <span class="kh-chip">${notes.filter((n) => n.cat === c).length}</span>
        </div>`
        ).join("")}
      </div>
      <button class="btn btn-secondary" id="kb-new" style="width:100%;margin-top:14px"><i data-lucide="plus"></i>新建笔记</button>
    </div>

    <div class="card kh-detail-card">
      <div id="kb-detail"></div>
    </div>
  </div>`;

  el.querySelectorAll<HTMLElement>("#kb-cats .kh-row").forEach((r) =>
    r.addEventListener("click", () => {
      curCat = r.dataset.cat!;
      el.querySelectorAll("#kb-cats .kh-row").forEach((x) => x.classList.remove("active"));
      r.classList.add("active");
      renderDetail(el);
    })
  );
  el.querySelector("#kb-new")!.addEventListener("click", () => {
    editingId = null;
    renderDetail(el, true);
  });

  renderDetail(el);
  import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
}

function renderDetail(el: HTMLElement, isNew = false) {
  const box = el.querySelector<HTMLElement>("#kb-detail")!;
  const list = notes.filter((n) => n.cat === curCat);

  if (isNew || editingId !== null) {
    const note = editingId ? notes.find((n) => n.id === editingId) : null;
    box.innerHTML = `
      <div class="kh-prod-head">
        <div>
          <div class="kh-prod-title">${note ? "编辑笔记" : "新建笔记"} · ${esc(curCat)}</div>
        </div>
        <button class="btn btn-primary" id="kb-save"><i data-lucide="save"></i>保存</button>
      </div>
      <div class="field"><label>标题</label><input class="input" id="kb-title" value="${note ? esc(note.title) : ""}" placeholder="笔记标题" /></div>
      <div class="field"><label>内容</label><textarea class="textarea" id="kb-body" rows="10" placeholder="写点什么…">${note ? esc(note.body) : ""}</textarea></div>
      ${note ? `<button class="btn btn-danger" id="kb-del"><i data-lucide="trash-2"></i>删除</button>` : ""}`;
    box.querySelector("#kb-save")!.addEventListener("click", () => {
      const title = (box.querySelector("#kb-title") as HTMLInputElement).value.trim() || "无标题";
      const body = (box.querySelector("#kb-body") as HTMLTextAreaElement).value;
      if (editingId) {
        const n = notes.find((x) => x.id === editingId)!;
        n.title = title;
        n.body = body;
        n.at = new Date().toLocaleString("zh-CN", { hour12: false });
      } else {
        notes.unshift({ id: Date.now(), cat: curCat, title, body, at: new Date().toLocaleString("zh-CN", { hour12: false }) });
      }
      save(notes);
      editingId = null;
      renderKnowledge(el);
    });
    box.querySelector("#kb-del")?.addEventListener("click", () => {
      notes = notes.filter((n) => n.id !== editingId);
      save(notes);
      editingId = null;
      renderKnowledge(el);
    });
    return;
  }

  if (!list.length) {
    box.innerHTML = `<div class="kh-empty kh-empty-lg">「${esc(curCat)}」还没有笔记。<br/>点击左侧「新建笔记」开始记录。</div>`;
    return;
  }
  box.innerHTML = `<div class="kh-pane-title">${esc(curCat)} · ${list.length} 条</div>` +
    list
      .map(
        (n) => `<div class="kh-row" data-edit="${n.id}" style="padding:10px 12px;margin:6px 0;border:1px solid var(--border-subtle);border-radius:var(--radius-btn)">
        <i data-lucide="file-text" class="kh-ico"></i>
        <div style="flex:1;min-width:0">
          <div style="font-weight:600;color:var(--text-primary)">${esc(n.title)}</div>
          <div class="kh-note-meta">${esc(n.at)}</div>
        </div>
      </div>`
      )
      .join("");
  box.querySelectorAll<HTMLElement>("[data-edit]").forEach((r) =>
    r.addEventListener("click", () => {
      editingId = Number(r.dataset.edit);
      renderDetail(el);
    })
  );
}
