// 首页驾驶舱（设计规范 §8.1）
// v2.1: 大标题两行 + 副标题；移除「知识库热词 / 待发内容 / 快捷操作 / 最近活动」
import { invoke } from "../api/ipc";

export function renderDashboard(el: HTMLElement) {
  el.innerHTML = `
  <div class="page-head">
    <div class="hero-head">
      <h1 class="hero-title">
        <span class="hero-line">Hello, <span class="hero-accent">De</span></span>
        <span class="hero-line">欢迎来到 DeCore Studio</span>
      </h1>
      <p class="hero-sub">从构思到落地，让 Agent 为您实现。</p>
    </div>
  </div>

  <div class="grid grid-2" style="margin-bottom:24px;max-width:640px">
    <div class="card metric-card">
      <span class="metric-label">今日出图</span>
      <span class="metric-value num" id="m-renders">-</span>
      <span class="metric-delta" style="color:var(--text-tertiary)">累计 <b class="num" id="m-total">-</b> 张</span>
    </div>
    <div class="card metric-card">
      <span class="metric-label">今日 API 消耗</span>
      <span class="metric-value num" id="m-cost">-</span>
      <span class="metric-delta" style="color:var(--warning)">计费看板见工坊页</span>
    </div>
  </div>`;

  // 拉取统计（mock 或真实 IPC）
  invoke<{ rendersToday: number; rendersTotal: number; apiCost: number }>("get_stats")
    .then((s) => {
      const set = (id: string, v: string) => {
        const n = document.getElementById(id);
        if (n) n.textContent = v;
      };
      set("m-renders", String(s.rendersToday ?? 0));
      set("m-total", String(s.rendersTotal ?? 0));
      set("m-cost", "¥" + (s.apiCost ?? 0).toFixed(2));
    })
    .catch(() => {});
}
