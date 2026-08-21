// 页面注册表 + hash 路由
import { renderDashboard } from "./pages/dashboard";
import { renderRender } from "./pages/render";
import { renderPrompt } from "./pages/prompt";
import { renderBrandPpt } from "./pages/brandppt";
import { renderBrandPlan } from "./pages/brandplan";
import { renderAssets } from "./pages/assets";
import { renderPoster } from "./pages/poster";
import { renderDesignKit, renderWorkflow, renderAgent, renderTasks } from "./pages/sections";
import { renderXhs } from "./pages/xhs";
import { renderContent } from "./pages/content";
import { renderTrade } from "./pages/trade";
import { renderProduct } from "./pages/product";
import { renderKnowledge } from "./pages/knowledge";
import { renderFinance } from "./pages/finance";
import { renderSettings } from "./pages/settings";

export interface Page {
  id: string;
  label: string;
  group: string;
  icon: string; // lucide 图标名
  render: (el: HTMLElement) => void;
}

export const PAGES: Page[] = [
  // 总览
  { id: "dashboard", label: "首页", group: "总览", icon: "layout-dashboard", render: renderDashboard },

  // 品牌设计
  { id: "render", label: "AI 生图", group: "品牌设计", icon: "images", render: renderRender },
  { id: "prompt", label: "反推提示词", group: "品牌设计", icon: "wand-sparkles", render: renderPrompt },
  { id: "brandppt", label: "品牌PPT", group: "品牌设计", icon: "presentation", render: renderBrandPpt },
  { id: "brandplan", label: "品牌全案", group: "品牌设计", icon: "palette", render: renderBrandPlan },
  { id: "assets", label: "素材资产中心", group: "品牌设计", icon: "image", render: renderAssets },
  { id: "designkit", label: "设计工具", group: "品牌设计", icon: "wand", render: renderDesignKit },
  { id: "poster", label: "海报模板", group: "品牌设计", icon: "layout-template", render: renderPoster },

  // 内容运营
  { id: "xhs", label: "小红书套件", group: "内容运营", icon: "sparkles", render: renderXhs },
  { id: "content", label: "内容中台", group: "内容运营", icon: "folder-pen", render: renderContent },

  // 外贸交易（自营外贸公司）
  { id: "trade", label: "外贸工作流", group: "外贸交易", icon: "globe", render: renderTrade },
  { id: "product", label: "选品库", group: "外贸交易", icon: "package", render: renderProduct },

  // AI 一人公司
  { id: "knowledge", label: "知识中枢", group: "AI 一人公司", icon: "library", render: renderKnowledge },
  { id: "workflow", label: "工作流 SOP", group: "AI 一人公司", icon: "git-branch", render: renderWorkflow },
  { id: "agent", label: "智能体编排", group: "AI 一人公司", icon: "bot", render: renderAgent },
  { id: "tasks", label: "日程看板", group: "AI 一人公司", icon: "calendar-check", render: renderTasks },

  // 理财投资（占位）
  { id: "finance", label: "理财投资", group: "理财投资", icon: "line-chart", render: renderFinance },

  // 系统（左下角独立入口，不进分组）
  { id: "settings", label: "设置中心", group: "系统", icon: "settings", render: renderSettings },
];

export function currentPage(): string {
  const h = location.hash.replace("#/", "");
  return PAGES.some((p) => p.id === h) ? h : "dashboard";
}

export function mountApp() {
  const app = document.getElementById("app")!;
  app.innerHTML = shellHTML();
  bindNav();
  bindThemeControls();
  applyStoredTheme();

  navigate(currentPage());
}

function shellHTML(): string {
  const groups = [...new Set(PAGES.map((p) => p.group))].filter((g) => g !== "系统");
  const nav = groups
    .map(
      (g) =>
        `<div class="nav-group">${g}</div>` +
        PAGES.filter((p) => p.group === g)
          .map(
            (p) =>
              `<button class="nav-item" data-page="${p.id}">
                <i data-lucide="${p.icon}"></i><span>${p.label}</span>
              </button>`
          )
          .join("")
    )
    .join("");

  return `
  <div class="app">
    <aside class="sidebar">
      <div class="sidebar-logo">
        <span class="logo-text">DeCore AI</span>
      </div>
      <nav class="nav">${nav}</nav>
      <div class="sidebar-footer">
        <button class="icon-btn" data-page="settings" title="设置中心" aria-label="设置中心">
          <i data-lucide="settings"></i>
        </button>
        <button class="theme-switch" id="theme-switch" data-theme="dark" title="切换深色 / 浅色模式" aria-label="切换深浅模式">
          <div class="thumb">
            <svg class="icon-moon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            <svg class="icon-sun" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
          </div>
        </button>
      </div>
    </aside>
    <div class="main">
      <header class="topbar">
        <div class="search-box">
          <i data-lucide="search"></i>
          <input placeholder="全局搜索：素材 / 选题 / 内容 / 产品 / 客户…" />
        </div>
      </header>
      <main class="content" id="page-root"></main>
    </div>
  </div>`;
}

function bindNav() {
  document.querySelectorAll(".nav-item, .icon-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = (btn as HTMLElement).dataset.page!;
      location.hash = `#/${id}`;
    });
  });
  window.addEventListener("hashchange", () => navigate(currentPage()));
}

function bindThemeControls() {
  const themeSwitch = document.getElementById("theme-switch");

  themeSwitch?.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    setTheme(current === "dark" ? "light" : "dark");
  });
}

function setTheme(theme: string) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("decorce-theme", theme);
  updateActiveControls();
}

function updateActiveControls() {
  const theme = document.documentElement.getAttribute("data-theme") || "dark";

  const themeSwitch = document.getElementById("theme-switch");
  if (themeSwitch) themeSwitch.dataset.theme = theme;
}

function applyStoredTheme() {
  const storedTheme = localStorage.getItem("decorce-theme") || "dark";
  document.documentElement.setAttribute("data-theme", storedTheme);
  updateActiveControls();
}

function navigate(id: string) {
  document.querySelectorAll(".nav-item").forEach((b) => {
    b.classList.toggle("active", (b as HTMLElement).dataset.page === id);
  });
  const page = PAGES.find((p) => p.id === id)!;
  const root = document.getElementById("page-root")!;
  root.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "page";
  root.appendChild(wrap);
  page.render(wrap);
  // 渲染 lucide 图标（每次页面变化后重扫）
  import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
}

// 启动应用（type=module 脚本默认 defer，DOM 已就绪，#app 存在）
mountApp();
