// 理财投资 · 占位壳
// 后续阶段接入 DeQuant（A 股五维评分 / 交易计划）与 USDT（OKX / Yahoo 期货加密）。

function esc(s: string): string {
  return String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!)
  );
}

const MODULES = [
  {
    icon: "newspaper",
    title: "市场新闻",
    desc: "聚合财经快讯、宏观数据、行业动态，按关注标的推送。",
  },
  {
    icon: "trending-up",
    title: "股票分析",
    desc: "接入 DeQuant：五维加权评分、交易计划、自选收藏、PNG 导出。",
  },
  {
    icon: "bitcoin",
    title: "期货 / 加密",
    desc: "接入 USDT 系统：OKX 实时行情、Yahoo Finance 备选、持仓与风控。",
  },
  {
    icon: "wallet",
    title: "资产看板",
    desc: "持仓汇总、目标进度、再平衡提醒，一人公司资产全景。",
  },
];

export function renderFinance(el: HTMLElement) {
  el.innerHTML = `
  <div class="page-head">
    <div class="hero-head">
      <h1 class="page-title">理财投资</h1>
      <p class="page-sub">市场新闻 · 股票分析 · 期货加密 · 资产看板（占位壳，后续阶段接入真实数据源）。</p>
    </div>
  </div>

  <div class="grid grid-2">
    ${MODULES.map(
      (m) => `<div class="card" style="padding:20px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
        <i data-lucide="${m.icon}" style="width:22px;height:22px;color:var(--accent-primary)"></i>
        <h3 style="font-size:17px;margin:0">${esc(m.title)}</h3>
        <span class="tag tag-warning" style="margin-left:auto">敬请期待</span>
      </div>
      <p class="muted" style="font-size:13px;color:var(--text-secondary);line-height:1.7">${esc(m.desc)}</p>
    </div>`
    ).join("")}
  </div>

  <div class="kh-writeback" style="margin-top:22px;max-width:820px">
    <i data-lucide="info"></i>
    <span>本板块为占位壳。后续阶段将接入你已有的 DeQuant（A 股量化）与 USDT（期货加密分析）系统，统一在工作台内查看与管理。</span>
  </div>`;
  import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
}
