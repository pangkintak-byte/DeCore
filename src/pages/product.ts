// 产品库：管理产品及其默认参考图（室内 / 室外 × 左 / 右窗扇）
// 支持上传 / 更换 / 移除，并支持新增产品，便于日后产品迭代。场景图出图时自动调用此处绑定的参考图。
import {
  effectiveRefs,
  loadAddedProducts,
  loadProducts,
  saveAddedProducts,
  saveRefs,
  type Product,
  type ProductRefs,
  type RefSlot,
} from "../data/products";

let activeCode = "";

function icons() {
  import("lucide").then(({ createIcons }) => createIcons());
}

export function renderProduct(el: HTMLElement) {
  const products = loadProducts();
  if (!activeCode || !products.some((p) => p.code === activeCode)) {
    activeCode = products[0]?.code ?? "";
  }

  el.innerHTML = `
  <div class="page-head">
    <div>
      <div class="page-title">产品库</div>
    </div>
  </div>

  <div style="display:flex;gap:24px;align-items:flex-start">
    <div class="card" style="width:280px;flex-shrink:0">
      <h3 class="section-title">
        <i data-lucide="package"></i>产品列表
        <button class="btn btn-secondary" id="btn-add-prod" style="margin-left:auto;padding:3px 12px;font-size:12px"><i data-lucide="plus"></i>新增</button>
      </h3>
      <div id="prod-list" style="display:flex;flex-direction:column;gap:6px"></div>
      <div id="add-form" style="display:none;margin-top:10px;padding:10px;border:1px solid rgba(255,255,255,0.1);border-radius:8px;background:rgba(255,255,255,0.02)">
        <div style="font-size:13px;font-weight:600;margin-bottom:8px">新增产品</div>
        <input id="nf-code" placeholder="型号（如 V25）" style="width:100%;margin-bottom:6px;padding:6px;background:var(--bg-elevated);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:var(--text-primary)"/>
        <input id="nf-name" placeholder="名称（如 V25推拉窗）" style="width:100%;margin-bottom:6px;padding:6px;background:var(--bg-elevated);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:var(--text-primary)"/>
        <input id="nf-brand" placeholder="品牌（可选）" style="width:100%;margin-bottom:6px;padding:6px;background:var(--bg-elevated);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:var(--text-primary)"/>
        <input id="nf-series" placeholder="系列（可选）" style="width:100%;margin-bottom:8px;padding:6px;background:var(--bg-elevated);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:var(--text-primary)"/>
        <button class="btn btn-primary" id="add-submit" style="width:100%;padding:6px;font-size:13px">保存产品</button>
      </div>
    </div>

    <div style="flex:1;min-width:0">
      <div class="card" id="detail"></div>
    </div>
  </div>`;

  bindProductList();
  bindAddForm();
  renderDetail();
}

// ---------- 左侧产品列表 ----------
function bindProductList() {
  const box = document.getElementById("prod-list")!;
  const products = loadProducts();
  const ACTIVE =
    "padding:10px 12px;border-radius:8px;cursor:pointer;border:1px solid var(--accent-primary);background:rgba(59,130,246,0.12);transition:all 150ms ease";
  const IDLE =
    "padding:10px 12px;border-radius:8px;cursor:pointer;border:1px solid rgba(255,255,255,0.06);transition:all 150ms ease;background:transparent";
  box.innerHTML = products
    .map(
      (p) => `
      <div class="prod-item" data-code="${p.code}" style="${p.code === activeCode ? ACTIVE : IDLE}">
        <div style="display:flex;align-items:center;gap:8px">
          <b style="font-size:14px">${p.name}</b>
          <span class="tag tag-default num">${p.code}</span>
        </div>
      </div>`
    )
    .join("");
  box.querySelectorAll<HTMLElement>(".prod-item").forEach((it) =>
    it.addEventListener("click", () => {
      activeCode = it.dataset.code!;
      box.querySelectorAll(".prod-item").forEach((x) => (x as HTMLElement).setAttribute("style", IDLE));
      it.setAttribute("style", ACTIVE);
      renderDetail();
    })
  );
}

// ---------- 新增产品 ----------
function bindAddForm() {
  const btn = document.getElementById("btn-add-prod")!;
  const form = document.getElementById("add-form")!;
  btn.addEventListener("click", () => {
    form.style.display = form.style.display === "none" ? "block" : "none";
  });
  document.getElementById("add-submit")!.addEventListener("click", () => {
    const code = (document.getElementById("nf-code") as HTMLInputElement).value.trim();
    const name = (document.getElementById("nf-name") as HTMLInputElement).value.trim();
    if (!code || !name) {
      alert("请填写型号与名称");
      return;
    }
    const existing = loadProducts();
    if (existing.some((p) => p.code === code)) {
      alert("该型号已存在");
      return;
    }
    const added = loadAddedProducts();
    added.push({
      uid: "u-" + code,
      code,
      name,
      wall: 0,
      brand: (document.getElementById("nf-brand") as HTMLInputElement).value.trim() || "—",
      series: (document.getElementById("nf-series") as HTMLInputElement).value.trim() || "—",
    });
    saveAddedProducts(added);
    activeCode = code;
    form.style.display = "none";
    (["nf-code", "nf-name", "nf-brand", "nf-series"] as const).forEach(
      (id) => ((document.getElementById(id) as HTMLInputElement).value = "")
    );
    bindProductList();
    renderDetail();
  });
}

// ---------- 右侧参考图管理 ----------
function renderDetail() {
  const box = document.getElementById("detail")!;
  const products = loadProducts();
  const p = products.find((x) => x.code === activeCode) as Product | undefined;
  if (!p) {
    box.innerHTML = `<div style="color:var(--text-tertiary);padding:20px">暂无产品，请先在左侧新增。</div>`;
    return;
  }
  const refs = effectiveRefs(p.code);
  const slots: { key: keyof ProductRefs; sk: keyof RefSlot; label: string }[] = [
    { key: "indoor", sk: "left", label: "室内 · 左窗扇" },
    { key: "indoor", sk: "right", label: "室内 · 右窗扇" },
    { key: "outdoor", sk: "left", label: "室外 · 左窗扇" },
    { key: "outdoor", sk: "right", label: "室外 · 右窗扇" },
  ];
  box.innerHTML = `
    <h3 class="section-title" style="margin-bottom:10px">${p.name} <span class="tag tag-default num">${p.code}</span></h3>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:16px">
      ${slots
        .map((s) => {
          const url = refs[s.key][s.sk];
          return `
          <div style="border:1px solid rgba(255,255,255,0.08);border-radius:10px;overflow:hidden;background:var(--bg-elevated)">
            <div style="padding:8px 10px;font-size:13px;font-weight:600;border-bottom:1px solid rgba(255,255,255,0.06)">${s.label}</div>
            <div>
              ${
                url
                  ? `<img src="${url}" style="width:100%;height:160px;object-fit:cover;display:block"/>`
                  : `<div style="width:100%;height:160px;display:flex;align-items:center;justify-content:center;color:var(--text-disabled);font-size:13px">未设置（使用默认）</div>`
              }
            </div>
            <div style="display:flex;gap:6px;padding:10px">
              <label class="btn btn-secondary" style="padding:4px 10px;font-size:12px;flex:1;text-align:center;cursor:pointer">
                <i data-lucide="upload" style="width:14px;height:14px"></i> ${url ? "更换" : "上传"}
                <input type="file" accept="image/*" data-key="${s.key}" data-sk="${s.sk}" class="ref-file" style="display:none"/>
              </label>
              ${
                url
                  ? `<button class="btn btn-ghost ref-del" data-key="${s.key}" data-sk="${s.sk}" style="padding:4px 10px;font-size:12px;color:var(--danger)"><i data-lucide="trash" style="width:14px;height:14px"></i></button>`
                  : ""
              }
            </div>
          </div>`;
        })
        .join("")}
    </div>
    <div style="font-size:12px;color:var(--text-tertiary);margin-top:12px">左 / 右窗扇按出图场景相机角度自适应选用；未设置的槽位沿用系统默认图（L8 为静态默认图），新增产品需先上传参考图后再用于场景图。</div>
  `;

  box.querySelectorAll<HTMLInputElement>(".ref-file").forEach((inp) => {
    inp.addEventListener("change", () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const key = inp.dataset.key as keyof ProductRefs;
      const sk = inp.dataset.sk as keyof RefSlot;
      const reader = new FileReader();
      reader.onload = () => {
        const cur = effectiveRefs(activeCode);
        (cur[key] as RefSlot)[sk] = reader.result as string;
        saveRefs(activeCode, cur);
        renderDetail();
        icons();
      };
      reader.readAsDataURL(f);
      inp.value = "";
    });
  });
  box.querySelectorAll<HTMLElement>(".ref-del").forEach((b) => {
    b.addEventListener("click", () => {
      const key = b.dataset.key as keyof ProductRefs;
      const sk = b.dataset.sk as keyof RefSlot;
      const cur = effectiveRefs(activeCode);
      (cur[key] as RefSlot)[sk] = null;
      saveRefs(activeCode, cur);
      renderDetail();
      icons();
    });
  });
}
