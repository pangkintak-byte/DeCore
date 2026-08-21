// 选品库 · 自营外贸公司通用 SKU 库（去门窗专属数据）
// 字段：名称 / 类目 / 采购价 / 售价 / 毛利 / 状态 / 供应商。本轮为框架，数据本地 mock。

interface Sku {
  id: number;
  name: string;
  category: string;
  cost: number; // 采购价 USD
  price: number; // 售价 USD
  status: string; // 在售 / 待测 / 停售
  supplier: string;
}

let skus: Sku[] = [];
let seq = 1;

function esc(s: string): string {
  return String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!)
  );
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
function margin(cost: number, price: number): string {
  if (!price) return "-";
  const pct = ((price - cost) / price) * 100;
  return pct.toFixed(0) + "%";
}

export function renderProduct(el: HTMLElement) {
  if (!skus.length)
    skus = [
      { id: seq++, name: "家居收纳套装", category: "家居", cost: 3.2, price: 9.9, status: "在售", supplier: "东莞工厂 A" },
      { id: seq++, name: "户外露营灯", category: "户外", cost: 4.5, price: 15.0, status: "在售", supplier: "宁波工厂 B" },
      { id: seq++, name: "宠物自动喂食器", category: "宠物", cost: 8.0, price: 22.0, status: "待测", supplier: "待定" },
    ];

  el.innerHTML = `
  <div class="page-head">
    <div class="hero-head">
      <h1 class="page-title">选品库</h1>
      <p class="page-sub">自营外贸公司的产品 / SKU 总库，关联选品中心、报价与履约。</p>
    </div>
  </div>

  <div class="card" style="margin-bottom:18px">
    <h3 class="section-title"><i data-lucide="plus-circle"></i>新增 SKU</h3>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
      <div class="field"><label>名称</label><input class="input" id="p-name" placeholder="产品名称" /></div>
      <div class="field"><label>类目</label><input class="input" id="p-cat" placeholder="家居 / 户外" /></div>
      <div class="field"><label>采购价(USD)</label><input class="input" id="p-cost" type="number" value="0" /></div>
      <div class="field"><label>售价(USD)</label><input class="input" id="p-price" type="number" value="0" /></div>
      <div class="field"><label>供应商</label><input class="input" id="p-sup" placeholder="工厂 / 地区" /></div>
      <div class="field"><label>状态</label>
        <select class="input" id="p-status"><option>在售</option><option>待测</option><option>停售</option></select>
      </div>
      <div class="field" style="display:flex;align-items:flex-end"><button class="btn btn-primary" id="p-add" style="width:100%"><i data-lucide="plus"></i>加入选品库</button></div>
    </div>
  </div>

  <div class="card">
    <table class="table">
      <thead><tr><th>名称</th><th>类目</th><th>采购价</th><th>售价</th><th>毛利</th><th>供应商</th><th>状态</th><th></th></tr></thead>
      <tbody>
        ${skus
          .map(
            (s) => `<tr>
          <td>${esc(s.name)}</td>
          <td><span class="tag tag-default">${esc(s.category)}</span></td>
          <td class="num">$${s.cost.toFixed(2)}</td>
          <td class="num">$${s.price.toFixed(2)}</td>
          <td class="num" style="color:var(--accent-primary);font-weight:700">${margin(s.cost, s.price)}</td>
          <td style="color:var(--text-tertiary)">${esc(s.supplier)}</td>
          <td><span class="tag ${s.status === "在售" ? "tag-green" : s.status === "停售" ? "tag-danger" : "tag-warning"}">${esc(s.status)}</span></td>
          <td class="row-actions"><button class="btn btn-sm" data-del="${s.id}"><i data-lucide="trash-2"></i></button></td>
        </tr>`
          )
          .join("")}
      </tbody>
    </table>
  </div>`;

  el.querySelector("#p-add")!.addEventListener("click", () => {
    const name = (el.querySelector("#p-name") as HTMLInputElement).value.trim();
    if (!name) return toast("请填写产品名称");
    skus.unshift({
      id: seq++,
      name,
      category: (el.querySelector("#p-cat") as HTMLInputElement).value.trim() || "未分类",
      cost: Number((el.querySelector("#p-cost") as HTMLInputElement).value) || 0,
      price: Number((el.querySelector("#p-price") as HTMLInputElement).value) || 0,
      status: (el.querySelector("#p-status") as HTMLSelectElement).value,
      supplier: (el.querySelector("#p-sup") as HTMLInputElement).value.trim() || "待定",
    });
    renderProduct(el);
    toast(`已加入选品库：${name}`);
  });

  el.querySelectorAll("[data-del]").forEach((b) =>
    b.addEventListener("click", () => {
      const id = Number((b as HTMLElement).dataset.del);
      skus = skus.filter((s) => s.id !== id);
      renderProduct(el);
    })
  );

  import("lucide").then(({ createIcons, icons }) => createIcons({ icons }));
}
