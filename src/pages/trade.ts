// 外贸板块（MVP 三件套）：客户开发 / 报价中心 / 认证合规库
// v1: 沿用 SPA mock 模式，数据本地占位，真机再接邮件/海关 API。

interface Lead {
  id: number;
  company: string;
  country: string;
  contact: string;
  lang: string; // 目标语言
  product: string;
  status: string; // todo / sent / replied
  note?: string;
}
interface Quote {
  id: number;
  no: string;
  buyer: string;
  country: string;
  incoterm: string; // FOB / CIF / CFR
  product: string;
  qty: number;
  unitPrice: number; // USD
  amount: number;
  validDays: number;
  status: string; // draft / sent
}
interface Cert {
  region: string;
  markets: string[];
  certName: string;
  keyReq: string;
  hsCode: string;
  duty: string;
  prefDuty: string;
  tip: string;
}

let tab = "lead";
let leads: Lead[] = [];
let quotes: Quote[] = [];

const LANG_LABEL: Record<string, string> = {
  en: "英语",
  ar: "阿拉伯语",
  ms: "马来语",
  ru: "俄语",
};
const LEAD_STATUS: Record<string, string> = {
  todo: "待开发",
  sent: "已发开发信",
  replied: "已回复",
};
const QUOTE_STATUS: Record<string, string> = {
  draft: "草稿",
  sent: "已发送",
};

function icons() {
  import("lucide").then((m: any) => m.createIcons());
}
function esc(s: string): string {
  return (s || "").replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!)
  );
}
function chip(t: string): string {
  return `<span class="tag tag-default">${esc(t)}</span>`;
}

// 多语言开发信模板（mock，真机接 LLM 生成）
function draftMail(lead: Lead): string {
  const hi: Record<string, string> = {
    en: `Dear ${esc(lead.contact)},\n\nWe are Aodisi (Audis) Windows & Doors, a China manufacturer of aluminium system windows & doors. Our broken-bridge aluminium series meet tropical climate needs (corrosion resistance, U-value ≤ 3.0).`,
    ar: `عزيزي ${esc(lead.contact)}،\n\nنحن شركة أوديسي للنوافذ والأبواب الألومنيوم في الصين. سلسلة الألومنيوم المعزولة حرارياً تلبي احتياجات المناخ الاستوائي (مقاومة التآكل، معامل U ≤ 3.0).`,
    ms: `Terima kasih ${esc(lead.contact)},\n\nKami Aodisi Windows & Doors, pengeluar sistem tingkap & pintu aluminium di China. Siri aluminium jambatan terputus memenuhi keperluan iklim tropika (rintangan kakisan, U-nilai ≤ 3.0).`,
    ru: `Уважаемый ${esc(lead.contact)},\n\nМы Aodisi — китайский производитель алюминиевых окон и дверей. Терморазрывная серия подходит для тропического климата (коррозионная стойкость, U ≤ 3.0).`,
  };
  const tail = `\n\nCould we send you our catalogue and a tailored quotation for ${esc(lead.product)}? Looking forward to your reply.\n\nBest regards,\nAodisi Export Team`;
  return (hi[lead.lang] || hi.en) + tail;
}

const CERTS: Cert[] = [
  {
    region: "马来西亚",
    markets: ["吉隆坡", "柔佛", "槟城"],
    certName: "SIRIM 认证 (MS 1557)",
    keyReq: "抗风压 ≥ 2000Pa；U 值 ≤ 3.0；表面处理 AAMA 2605；安全玻璃 MS EN 12150",
    hsCode: "7610.10 / 7610.90",
    duty: "5%–10% + 6% SST",
    prefDuty: "FORM E 中国-东盟 → 零关税",
    tip: "须通过当地注册进口商清关；部分产品需 DOSH 注册。",
  },
  {
    region: "中东 (海湾)",
    markets: ["阿联酋", "沙特", "卡塔尔"],
    certName: "CE / Gulf 符合性",
    keyReq: "抗风压、水密性、气密性达标；断桥铝接受度高；高温高湿耐候",
    hsCode: "7610.10",
    duty: "各国 5% 左右 (沙特 5% + 15% VAT)",
    prefDuty: "GCC 关税同盟内统一",
    tip: "沙特需 SABER / SFDA 平台注册；阿联酋 Etisalat 类本地代理。",
  },
  {
    region: "印尼",
    markets: ["雅加达", "泗水", "棉兰"],
    certName: "SNI 认证",
    keyReq: "建筑型材 SNI；进口标准符合印尼法规；质量检验前置",
    hsCode: "7610.10 / 7610.90",
    duty: "5%–10% (BEA MASUK) + PPN 11%",
    prefDuty: "ACFTA FORM E 可减税",
    tip: "成交多用 CFR；付款常用 L/C；需当地代理协助清关。",
  },
  {
    region: "通用 (中国侧)",
    markets: ["出口前必备"],
    certName: "CCC + 原产地证",
    keyReq: "出口前确保产品已获 CCC；办理 FORM E / 一般原产地证",
    hsCode: "—",
    duty: "—",
    prefDuty: "享双边自贸协定关税减免",
    tip: "CCC 是海关清关基础文件；原产地证决定目的国优惠税率。",
  },
];

export function renderTrade(el: HTMLElement) {
  el.innerHTML = `
  <div class="page-head">
    <div class="hero-head">
      <h1 class="page-title">外贸板块</h1>
      <p class="muted" style="margin-top:6px">门窗出海：客户开发 · 报价 · 认证合规（MVP）</p>
    </div>
  </div>

  <div class="tabs" id="trade-tabs">
    <button class="tab" data-tab="lead">客户开发</button>
    <button class="tab" data-tab="quote">报价中心</button>
    <button class="tab" data-tab="cert">认证合规库</button>
  </div>

  <div id="trade-body"></div>`;

  el.querySelectorAll("#trade-tabs .tab").forEach((b) =>
    b.addEventListener("click", () => {
      tab = (b as HTMLElement).dataset.tab!;
      renderBody();
    })
  );
  syncTabs();

  bindDynamic();

  // mock 初始数据
  if (!leads.length)
    leads = [
      { id: 1, company: "Bina Jaya Sdn Bhd", country: "马来西亚", contact: "Mr. Tan", lang: "ms", product: "断桥平开窗 70 系列", status: "todo" },
      { id: 2, company: "Gulf Estate LLC", country: "阿联酋", contact: "Ahmed", lang: "ar", product: "推拉门 90 系列", status: "sent" },
      { id: 3, company: "PT Cahaya Rumah", country: "印尼", contact: "Budi", lang: "en", product: "外开窗 60 系列", status: "replied" },
    ];
  if (!quotes.length)
    quotes = [
      { id: 1, no: "Q2026-001", buyer: "Bina Jaya", country: "马来西亚", incoterm: "CIF", product: "断桥平开窗 70", qty: 500, unitPrice: 42, amount: 21000, validDays: 30, status: "draft" },
      { id: 2, no: "Q2026-002", buyer: "Gulf Estate", country: "阿联酋", incoterm: "FOB", product: "推拉门 90", qty: 300, unitPrice: 58, amount: 17400, validDays: 21, status: "sent" },
    ];

  renderBody();
}

function renderBody() {
  const body = document.getElementById("trade-body");
  if (!body) return;
  body.innerHTML =
    tab === "lead" ? renderLead() : tab === "quote" ? renderQuote() : renderCert();
  syncTabs();
  bindDynamic();
  icons();
}

function syncTabs() {
  document.querySelectorAll("#trade-tabs .tab").forEach((b) => {
    b.classList.toggle("active", (b as HTMLElement).dataset.tab === tab);
  });
}

// 动态绑定（每次切换 tab 后重绑当前 body 内的交互）
function bindDynamic() {
  const leadMail = document.getElementById("lead-mail");
  // 客户开发：生成开发信
  document.querySelectorAll("[data-mail]").forEach((b) =>
    b.addEventListener("click", () => {
      const lead = leads.find((l) => l.id === Number((b as HTMLElement).dataset.mail));
      if (!lead || !leadMail) return;
      (document.getElementById("mail-text") as HTMLTextAreaElement).value = draftMail(lead);
      leadMail.style.display = "block";
      (document.getElementById("mail-mark") as HTMLElement)?.setAttribute("data-mark", String(lead.id));
    })
  );
  document.getElementById("mail-copy")?.addEventListener("click", () => {
    const t = (document.getElementById("mail-text") as HTMLTextAreaElement)?.value || "";
    navigator.clipboard?.writeText(t).catch(() => {});
    toast("开发信已复制到剪贴板");
  });
  document.getElementById("mail-mark")?.addEventListener("click", () => {
    const id = Number((document.getElementById("mail-mark") as HTMLElement).dataset.mark);
    const lead = leads.find((l) => l.id === id);
    if (lead) {
      lead.status = "sent";
      renderBody();
      toast("已标记为「已发开发信」");
    }
  });
  document.getElementById("lead-add")?.addEventListener("click", () => {
    const id = Math.max(0, ...leads.map((l) => l.id)) + 1;
    leads.unshift({ id, company: "新客户", country: "—", contact: "—", lang: "en", product: "—", status: "todo" });
    renderBody();
  });

  // 报价中心：生成报价单
  document.getElementById("q-gen")?.addEventListener("click", () => {
    const buyer = (document.getElementById("q-buyer") as HTMLInputElement).value || "Buyer Co.";
    const country = (document.getElementById("q-country") as HTMLInputElement).value || "—";
    const incoterm = (document.getElementById("q-incoterm") as HTMLSelectElement).value;
    const product = (document.getElementById("q-product") as HTMLInputElement).value || "断桥平开窗 70";
    const qty = Number((document.getElementById("q-qty") as HTMLInputElement).value) || 0;
    const price = Number((document.getElementById("q-price") as HTMLInputElement).value) || 0;
    const valid = Number((document.getElementById("q-valid") as HTMLInputElement).value) || 30;
    const amount = qty * price;
    const no = "Q" + new Date().getFullYear() + "-" + String(leads.length + quotes.length + 1).padStart(3, "0");
    const out = `PROFORMA INVOICE / 报价单
No.: ${no}      Date: ${new Date().toISOString().slice(0, 10)}
Buyer: ${buyer} (${country})
Incoterm: ${incoterm}
----------------------------------------
Product: ${product}
Quantity: ${qty} ㎡
Unit Price: USD ${price} / ㎡
Total Amount: USD ${amount.toLocaleString()}
Validity: ${valid} days from date of issue
----------------------------------------
Remark: HS Code 7610.10 / 7610.90; 交货期 TBD; 付款 T/T or L/C.`;
    const box = document.getElementById("q-out");
    if (box) {
      box.textContent = out;
      box.style.display = "block";
    }
    quotes.unshift({ id: Math.max(0, ...quotes.map((q) => q.id)) + 1, no, buyer, country, incoterm, product, qty, unitPrice: price, amount, validDays: valid, status: "draft" });
    toast("报价单已生成并归档");
  });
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
  t.style.opacity = "1";
  setTimeout(() => ((t as HTMLElement).style.opacity = "0"), 1800);
}

// ---------- 客户开发 ----------
function renderLead(): string {
  const rows = leads
    .map(
      (l) => `<tr>
      <td>${esc(l.company)}</td>
      <td>${esc(l.country)}</td>
      <td>${chip(LANG_LABEL[l.lang] || l.lang)}</td>
      <td>${esc(l.product)}</td>
      <td><span class="tag ${l.status === "replied" ? "tag-green" : l.status === "sent" ? "tag-blue" : "tag-default"}">${LEAD_STATUS[l.status]}</span></td>
      <td class="row-actions">
        <button class="btn btn-sm" data-mail="${l.id}"><i data-lucide="mail"></i>生成开发信</button>
      </td>
    </tr>`
    )
    .join("");

  return `
  <div class="card" style="margin-bottom:20px">
    <h3 class="section-title"><i data-lucide="user-plus"></i>目标客户与开发信</h3>
    <p class="muted" style="font-size:13px;margin-bottom:14px">Agent 依据目标市场语言（英/阿/马来/俄）生成本地化开发信，附产品目录与报价意向，提升首封回复率。</p>
    <button class="btn btn-primary" id="lead-add"><i data-lucide="plus"></i>新增客户线索</button>
    <div id="lead-mail" style="margin-top:14px;display:none">
      <div class="field"><label>开发信预览（${esc(LANG_LABEL["en"])}）</label>
        <textarea class="input" id="mail-text" rows="8" style="font-family:var(--font-mono);font-size:12px"></textarea>
      </div>
      <div class="row-actions">
        <button class="btn btn-sm" id="mail-copy"><i data-lucide="copy"></i>复制</button>
        <button class="btn btn-sm" id="mail-mark"><i data-lucide="check"></i>标记已发</button>
      </div>
    </div>
  </div>

  <div class="card">
    <table class="table">
      <thead><tr><th>客户</th><th>国家</th><th>语言</th><th>意向产品</th><th>状态</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}

// ---------- 报价中心 ----------
function renderQuote(): string {
  const cards = quotes
    .map(
      (q) => `<div class="card" style="padding:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <b>${esc(q.no)}</b>
        <span class="tag ${q.status === "sent" ? "tag-green" : "tag-default"}">${QUOTE_STATUS[q.status]}</span>
      </div>
      <div class="muted" style="font-size:12px;margin-bottom:10px">${esc(q.buyer)} · ${esc(q.country)} · ${chip(q.incoterm)}</div>
      <div style="font-size:13px;line-height:1.8">
        ${esc(q.product)}<br/>
        数量 <b>${q.qty}</b> ㎡ · 单价 <b>$${q.unitPrice}</b><br/>
        总价 <b class="num" style="color:var(--accent-primary)">$${q.amount.toLocaleString()}</b><br/>
        有效期 <b>${q.validDays}</b> 天
      </div>
      <button class="btn btn-sm" style="margin-top:12px" data-quote="${q.id}"><i data-lucide="file-text"></i>生成报价单</button>
    </div>`
    )
    .join("");

  return `
  <div class="card" style="margin-bottom:20px">
    <h3 class="section-title"><i data-lucide="calculator"></i>报价单生成</h3>
    <p class="muted" style="font-size:13px;margin-bottom:14px">填入规格、数量与贸易术语（FOB / CIF / CFR），Agent 自动计算总价、生成可发送的 PI / 报价单（含 HS 编码、交货期模板）。</p>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:12px">
      <div class="field"><label>买家</label><input class="input" id="q-buyer" placeholder="Buyer Co." /></div>
      <div class="field"><label>国家</label><input class="input" id="q-country" placeholder="Malaysia" /></div>
      <div class="field"><label>贸易术语</label><select class="input" id="q-incoterm"><option>FOB</option><option>CIF</option><option>CFR</option></select></div>
      <div class="field"><label>产品</label><input class="input" id="q-product" placeholder="断桥平开窗 70" /></div>
      <div class="field"><label>数量 (㎡)</label><input class="input" id="q-qty" type="number" value="100" /></div>
      <div class="field"><label>单价 (USD)</label><input class="input" id="q-price" type="number" value="45" /></div>
      <div class="field"><label>有效期(天)</label><input class="input" id="q-valid" type="number" value="30" /></div>
      <div class="field" style="display:flex;align-items:flex-end"><button class="btn btn-primary" id="q-gen" style="width:100%"><i data-lucide="sparkles"></i>生成报价单</button></div>
    </div>
    <pre class="code-block" id="q-out" style="white-space:pre-wrap;display:none"></pre>
  </div>
  <div class="grid grid-2">${cards}</div>`;
}

// ---------- 认证合规库 ----------
function renderCert(): string {
  const cards = CERTS.map(
    (c) => `<div class="card" style="padding:18px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <h3 style="font-size:16px;margin:0">${esc(c.region)}</h3>
      ${chip(c.certName)}
    </div>
    <div class="muted" style="font-size:12px;margin-bottom:10px">${c.markets.map(esc).join(" · ")}</div>
    <div style="font-size:13px;line-height:1.9">
      <b>核心要求</b><br/>${esc(c.keyReq)}<br/><br/>
      <b>HS 编码</b> <span class="num">${esc(c.hsCode)}</span><br/>
      <b>常规关税</b> ${esc(c.duty)}<br/>
      <b>优惠关税</b> <span style="color:var(--accent-primary)">${esc(c.prefDuty)}</span><br/><br/>
      <b>提示</b> ${esc(c.tip)}
    </div>
  </div>`
  ).join("");

  return `
  <div class="card" style="margin-bottom:20px">
    <h3 class="section-title"><i data-lucide="shield-check"></i>目标市场认证 / 关税速查</h3>
    <p class="muted" style="font-size:13px;margin-bottom:14px">Agent 可针对具体产品+目的国，回答“需要什么认证、HS 编码、到岸成本怎么算”，避免踩合规坑。</p>
    <div class="field"><label>合规问答（示例）</label>
      <input class="input" id="cert-q" placeholder="例如：断桥铝窗出口马来西亚需要哪些认证和关税？" />
    </div>
    <p class="muted" style="font-size:12px;margin-top:8px">提示：真机接入后，此处调用联网检索 + LLM 给出带出处的最新政策。</p>
  </div>
  <div class="grid grid-2">${cards}</div>`;
}
