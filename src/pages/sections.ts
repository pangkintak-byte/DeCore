// 框架占位页合集：设计工具 / 工作流SOP / 智能体编排 / 日程看板
// 这些子模块处于规划框架阶段，先搭好入口与功能清单，后续阶段再接真实能力。

interface PlaceholderOpts {
  title: string;
  icon: string;
  desc: string;
  features: string[];
  note?: string;
}

function esc(s: string): string {
  return String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!)
  );
}

export function renderPlaceholder(el: HTMLElement, o: PlaceholderOpts) {
  el.innerHTML = `
  <div class="page-head">
    <div class="hero-head">
      <h1 class="page-title">${esc(o.title)}</h1>
      <p class="page-sub">${esc(o.desc)}</p>
    </div>
  </div>

  <div class="card" style="max-width:780px">
    <h3 class="section-title"><i data-lucide="${o.icon}"></i>规划中的功能</h3>
    <ul style="margin:0;padding-left:20px;color:var(--text-secondary);line-height:2">
      ${o.features.map((f) => `<li>${esc(f)}</li>`).join("")}
    </ul>
    ${
      o.note
        ? `<div class="kh-writeback" style="margin-top:18px"><i data-lucide="info"></i><span>${esc(o.note)}</span></div>`
        : ""
    }
  </div>

  <span class="tag tag-warning" style="margin-top:16px;display:inline-flex;align-items:center;gap:6px">
    <i data-lucide="hammer"></i>框架占位 · 后续阶段实现
  </span>`;
  import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
}

// ========== 品牌设计 ==========
export function renderDesignKit(el: HTMLElement) {
  renderPlaceholder(el, {
    title: "设计工具",
    icon: "wand",
    desc: "一键式设计辅助工具，先搭框架入口，API 后续接入。",
    features: [
      "一键抠图（API 去背）",
      "字体识别（图 → 字体名）",
      "智能扩图 / 物体消除",
      "格式转换（svg/png/webp/pdf）",
    ],
    note: "本轮仅做入口框架，不接真实 API。",
  });
}

// ========== AI 一人公司 ==========
export function renderWorkflow(el: HTMLElement) {
  renderPlaceholder(el, {
    title: "工作流 SOP",
    icon: "git-branch",
    desc: "把重复劳动串成可视化流水线，一键执行。",
    features: [
      "可视化编排：选题 → 出图 → 文案 → 发布",
      "节点模板库（小红书日更流 / 外贸开发信流）",
      "定时触发与条件分支",
      "运行日志与失败重试",
    ],
    note: "与「智能体编排」「日程看板」共享任务底座。",
  });
}

export function renderAgent(el: HTMLElement) {
  renderPlaceholder(el, {
    title: "智能体编排",
    icon: "bot",
    desc: "多角色 Agent 可视化编排，像搭积木一样组装你的 AI 团队。",
    features: [
      "角色市场：文案 / 设计 / 翻译 / 客服等预设 Agent",
      "多 Agent 流水线（串行 / 并行 / 评审）",
      "共享记忆与上下文传递",
      "导出为可复用工作流模板",
    ],
    note: "通用化编排，不复用门窗专属团队配置。",
  });
}

export function renderTasks(el: HTMLElement) {
  renderPlaceholder(el, {
    title: "日程看板",
    icon: "calendar-check",
    desc: "今日 / 本周待办，关联各板块产出与截止节点。",
    features: [
      "看板视图：待办 / 进行中 / 已完成",
      "关联各板块任务（出图、发布、订单、投资提醒）",
      "今日聚焦与本周概览",
      "与「工作流 SOP」触发节点联动",
    ],
    note: "后续接入全局日历与提醒中心。",
  });
}
