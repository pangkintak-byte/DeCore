// 外贸交易 · 自营外贸公司工作流（通用化，去门窗）
// 覆盖：选品中心 / 供应商 / 产品上架 / 客户询盘 / 报价合同 / 订单履约 / 视觉出图
// 本轮为框架：核心模块可交互（选品 CRUD、报价生成），其余为结构化占位。

type Tab = "select" | "supplier" | "listing" | "lead" | "quote" | "order" | "visual";

let tab: Tab = "select";
let selections: Sel[] = [];
let quotes: Quote[] = [];

interface Sel {
  id: number;
  name: string;
  category: string;
  source: string;
  status: string; // 候选 / 测试中 / 主推
  note?: string;
}
interface Quote {
  id: number;
  no: string;
  buyer: string;
  country: string;
  incoterm: string;
  product: string;
  qty: number;
  unitPrice: number;
  amount: number;
  validDays: number;
  status: string;
}

const TABS: { id: Tab; label: string }[] = [
  { id: "select", label: "选品中心" },
  { id: "supplier", label: "供应商" },
  { id: "listing", label: "产品上架" },
  { id: "lead", label: "客户询盘" },
  { id: "quote", label: "报价合同" },
  { id: "order", label: "订单履约" },
  { id: "visual", label: "视觉出图" },
];

function esc(s: string): string {
  return String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!)
  );
}
function chip(t: string): string {
  return `<span class="tag tag-default">${esc(t)}</span>`;
}
function toast(msg: string) {
  let t = document.getElementById("wb-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "wb-toast";
    t.style.cssText =
      "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border-primary);padding:10px 18px;border-radius:999px;font-size:13px;z-index:9999;box-shadow:0 6px 24px rgba(0,0,0,.18)";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  (t as HTMLElement).style.opacity = "1";
  setTimeout(() => ((t as HTMLElement).style.opacity = "0"), 1800);
}

export function renderTrade(el: HTMLElement) {
  // 初始 mock（通用，不绑定任何具体品类）
  if (!selections.length)
    selections = [
      { id: 1, name: "家居收纳套装", category: "家居", source: "1688", status: "主推", note: "轻小件，适合跨境直发" },
      { id: 2, name: "户外露营灯", category: "户外", source: "选品工具", status: "测试中", note: "旺季前测款" },
      { id: 3, name: "宠物自动喂食器", category: "宠物", source: "竞品分析", status: "候选", note: "待评估供应链" },
    ];
  if (!quotes.length)
    quotes = [
      { id: 1, no: "Q2026-001", buyer: "Buyer Co.", country: "USA", incoterm: "FOB", product: "家居收纳套装", qty: 1000, unitPrice: 6.5, amount: 6500, validDays: 30, status: "draft" },
    ];

  el.innerHTML = `
  <div class="page-head">
    <div class="hero-head">
      <h1 class="page-title">外贸工作流</h1>
      <p class="page-sub">自营外贸公司全链路：选品 → 供应链 → 上架 → 询盘 → 报价 → 履约 → 出图。</p>
    </div>
  </div>

  <div class="tabs" id="trade-tabs">
    ${TABS.map((t) => `<button class="tab" data-tab="${t.id}">${esc(t.label)}</button>`).join("")}
  </div>
  <div id="trade-body"></div>`;

  el.querySelectorAll("#trade-tabs .tab").forEach((b) =>
    b.addEventListener("click", () => {
      tab = (b as HTMLElement).dataset.tab as Tab;
      renderBody(el);
    })
  );
  renderBody(el);
}

function renderBody(el: HTMLElement) {
  const body = el.querySelector<HTMLElement>("#trade-body")!;
  body.innerHTML =
    tab === "select" ? renderSelect() :
    tab === "quote" ? renderQuote() :
    renderPlaceholder(tab);
  syncTabs(el);
  bindDynamic(el);
  import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
}

function syncTabs(el: HTMLElement) {
  el.querySelectorAll("#trade-tabs .tab").forEach((b) =>
    b.classList.toggle("active", (b as HTMLElement).dataset.tab === tab)
  );
}

function renderSelect(): string {
  const rows = selections
    .map(
      (s) => `<tr>
      <td>${esc(s.name)}</td>
      <td>${chip(s.category)}</td>
      <td>${esc(s.source)}</td>
      <td><span class="tag ${s.status === "主推" ? "tag-green" : s.status === "测试中" ? "tag-blue" : "tag-default"}">${esc(s.status)}</span></td>
      <td style="color:var(--text-tertiary)">${esc(s.note || "-")}</td>
      <td class="row-actions"><button class="btn btn-sm" data-del-sel="${s.id}"><i data-lucide="trash-2"></i></button></td>
    </tr>`
    )
    .join("");
  return `
  <div class="card" style="margin-bottom:18px">
    <h3 class="section-title"><i data-lucide="target"></i>新增选品</h3>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
      <div class="field"><label>名称</label><input class="input" id="s-name" placeholder="产品名称" /></div>
      <div class="field"><label>类目</label><input class="input" id="s-cat" placeholder="如 家居 / 户外" /></div>
      <div class="field"><label>来源</label><input class="input" id="s-src" placeholder="1688 / 选品工具" /></div>
      <div class="field"><label>状态</label>
        <select class="input" id="s-status"><option>候选</option><option>测试中</option><option>主推</option></select>
      </div>
    </div>
    <button class="btn btn-primary" id="s-add"><i data-lucide="plus"></i>加入选品库</button>
  </div>
  <div class="card">
    <table class="table">
      <thead><tr><th>名称</th><th>类目</th><th>来源</th><th>状态</th><th>备注</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}

function renderQuote(): string {
  const cards = quotes
    .map(
      (q) => `<div class="card" style="padding:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <b>${esc(q.no)}</b>
        <span class="tag ${q.status === "sent" ? "tag-green" : "tag-default"}">${q.status === "sent" ? "已发送" : "草稿"}</span>
      </div>
      <div class="muted" style="font-size:12px;margin-bottom:10px">${esc(q.buyer)} · ${esc(q.country)} · ${chip(q.incoterm)}</div>
      <div style="font-size:13px;line-height:1.8">
        ${esc(q.product)}<br/>
        数量 <b>${q.qty}</b> · 单价 <b>$${q.unitPrice}</b><br/>
        总价 <b class="num" style="color:var(--accent-primary)">$${q.amount.toLocaleString()}</b><br/>
        有效期 <b>${q.validDays}</b> 天
      </div>
    </div>`
    )
    .join("");
  return `
  <div class="card" style="margin-bottom:18px">
    <h3 class="section-title"><i data-lucide="calculator"></i>报价单 / PI 生成</h3>
    <p class="muted" style="font-size:13px;margin-bottom:14px">填入规格、数量与贸易术语（FOB / CIF / CFR），自动计算总价并生成可发送 PI。</p>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:12px">
      <div class="field"><label>买家</label><input class="input" id="q-buyer" placeholder="Buyer Co." /></div>
      <div class="field"><label>国家</label><input class="input" id="q-country" placeholder="USA" /></div>
      <div class="field"><label>贸易术语</label><select class="input" id="q-incoterm"><option>FOB</option><option>CIF</option><option>CFR</option></select></div>
      <div class="field"><label>产品</label><input class="input" id="q-product" placeholder="产品名称" /></div>
      <div class="field"><label>数量</label><input class="input" id="q-qty" type="number" value="100" /></div>
      <div class="field"><label>单价 (USD)</label><input class="input" id="q-price" type="number" value="8" /></div>
      <div class="field"><label>有效期(天)</label><input class="input" id="q-valid" type="number" value="30" /></div>
      <div class="field" style="display:flex;align-items:flex-end"><button class="btn btn-primary" id="q-gen" style="width:100%"><i data-lucide="sparkles"></i>生成报价单</button></div>
    </div>
    <pre class="code-block" id="q-out" style="white-space:pre-wrap;display:none"></pre>
  </div>
  <div class="grid grid-2">${cards}</div>`;
}

function renderPlaceholder(t: Tab): string {
  const map: Record<string, { icon: string; title: string; desc: string; items: string[] }> = {
    supplier: {
      icon: "factory",
      title: "供应商管理",
      desc: "找厂 / 比价 / 样品记录，沉淀可信供应链。",
      items: ["供应商档案：工厂名、地区、主营品类、MOQ、交期", "比价记录与验厂笔记", "样品跟进状态流"],
    },
    listing: {
      icon: "store",
      title: "产品上架",
      desc: "多平台、多语言产品信息与上架清单。",
      items: ["多语言标题 / 五点描述 / 关键词", "图片与卖点自动生成", "上架平台：Amazon / 独立站 / 社媒小店"],
    },
    lead: {
      icon: "inbox",
      title: "客户询盘",
      desc: "询盘收集、客户档案与跟进状态。",
      items: ["询盘收件箱（邮件 / 平台站内信）", "客户档案与偏好", "跟进状态：新询盘 / 报价中 / 成交"],
    },
    order: {
      icon: "truck",
      title: "订单履约",
      desc: "订单状态全程可视，节点不漏。",
      items: ["状态流：打样 → 量产 → 质检 → 出货 → 物流", "交货期与节点提醒", "物流单号跟踪"],
    },
    visual: {
      icon: "images",
      title: "视觉出图",
      desc: "复用「AI 生图」能力，专供外贸场景。",
      items: ["产品白底图 / 场景图", "详情页主图套版", "多语言卖点图"],
    },
  };
  const m = map[t];
  if (!m) return "";
  return `
  <div class="card" style="max-width:760px">
    <h3 class="section-title"><i data-lucide="${m.icon}"></i>${esc(m.title)}</h3>
    <p class="muted" style="font-size:13px;margin-bottom:14px">${esc(m.desc)}</p>
    <ul style="margin:0;padding-left:20px;color:var(--text-secondary);line-height:2">
      ${m.items.map((i) => `<li>${esc(i)}</li>`).join("")}
    </ul>
  </div>
  <span class="tag tag-warning" style="margin-top:16px;display:inline-flex;align-items:center;gap:6px">
    <i data-lucide="hammer"></i>框架占位 · 后续阶段实现
  </span>`;
}

function bindDynamic(el: HTMLElement) {
  // 选品：新增 / 删除
  el.querySelector("#s-add")?.addEventListener("click", () => {
    const name = (el.querySelector("#s-name") as HTMLInputElement).value.trim();
    if (!name) return toast("请填写产品名称");
    const cat = (el.querySelector("#s-cat") as HTMLInputElement).value.trim() || "未分类";
    const src = (el.querySelector("#s-src") as HTMLInputElement).value.trim() || "-";
    const status = (el.querySelector("#s-status") as HTMLSelectElement).value;
    selections.unshift({ id: Date.now(), name, category: cat, source: src, status, note: "" });
    renderBody(el);
    toast(`已加入选品库：${name}`);
  });
  el.querySelectorAll("[data-del-sel]").forEach((b) =>
    b.addEventListener("click", () => {
      const id = Number((b as HTMLElement).dataset.delSel);
      selections = selections.filter((s) => s.id !== id);
      renderBody(el);
    })
  );

  // 报价：生成 PI
  el.querySelector("#q-gen")?.addEventListener("click", () => {
    const buyer = (el.querySelector("#q-buyer") as HTMLInputElement).value || "Buyer Co.";
    const country = (el.querySelector("#q-country") as HTMLInputElement).value || "-";
    const incoterm = (el.querySelector("#q-incoterm") as HTMLSelectElement).value;
    const product = (el.querySelector("#q-product") as HTMLInputElement).value || "产品";
    const qty = Number((el.querySelector("#q-qty") as HTMLInputElement).value) || 0;
    const price = Number((el.querySelector("#q-price") as HTMLInputElement).value) || 0;
    const valid = Number((el.querySelector("#q-valid") as HTMLInputElement).value) || 30;
    const amount = qty * price;
    const no = "Q" + new Date().getFullYear() + "-" + String(quotes.length + 1).padStart(3, "0");
    const out = `PROFORMA INVOICE / 报价单
No.: ${no}      Date: ${new Date().toISOString().slice(0, 10)}
Buyer: ${buyer} (${country})
Incoterm: ${incoterm}
----------------------------------------
Product: ${product}
Quantity: ${qty}
Unit Price: USD ${price}
Total Amount: USD ${amount.toLocaleString()}
Validity: ${valid} days
----------------------------------------
Remark: 交货期 TBD; 付款 T/T or L/C.`;
    const box = el.querySelector("#q-out");
    if (box) {
      box.textContent = out;
      (box as HTMLElement).style.display = "block";
    }
    quotes.unshift({ id: Date.now(), no, buyer, country, incoterm, product, qty, unitPrice: price, amount, validDays: valid, status: "draft" });
    toast("报价单已生成并归档");
  });
}
