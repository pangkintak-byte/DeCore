// 产品 + 产品默认参考图数据层
// 前端 mock：localStorage 持久化（便于产品迭代/演示）。真机应改为 Tauri app data 目录 / OTICCE 知识库。

export interface Product {
  uid: string;
  code: string; // 型号（如 L8 / V25），展示与联动用
  name: string;
  wall: number;
  brand: string;
  series: string;
  features?: string[];
}

export interface RefSlot {
  left: string | null; // 左窗扇图 URL（dataURL 或静态路径），null=未设置（回退默认）
  right: string | null; // 右窗扇图 URL
}
export interface ProductRefs {
  indoor: RefSlot;
  outdoor: RefSlot;
}

// ===== 默认（出厂）产品，可被用户新增覆盖 =====
const L8_PRODUCT: Product = {
  uid: "L8-fixed",
  code: "L8",
  name: "L8外开窗",
  wall: 0, // 系统窗
  brand: "奥迪斯",
  series: "外开窗系列",
  features: ["灰铝外开", "左/右窗扇自适应"],
};

const DEFAULT_PRODUCTS: Product[] = [L8_PRODUCT];

// L8 默认静态参考图（public/ 托管），用户上传后覆盖
const DEFAULT_REFS: Record<string, ProductRefs> = {
  L8: {
    indoor: {
      left: "/products/L8/L8-灰室内用-左窗扇.png",
      right: "/products/L8/L8-灰室内用-右窗扇.png",
    },
    outdoor: {
      left: "/products/L8/L8-灰室外用-左窗扇.png",
      right: "/products/L8/L8-灰室外用-右窗扇.png",
    },
  },
};

const LS_ADDED = "decorcore_products_added";
const LS_REFS = "decorcore_product_refs";

function readJSON<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeJSON(key: string, val: unknown) {
  localStorage.setItem(key, JSON.stringify(val));
}

function emptyRefs(): ProductRefs {
  return { indoor: { left: null, right: null }, outdoor: { left: null, right: null } };
}

// 合并默认产品与用户新增（按 code 去重，新增优先）
export function loadProducts(): Product[] {
  const added = loadAddedProducts();
  const map = new Map<string, Product>();
  [...DEFAULT_PRODUCTS, ...added].forEach((p) => map.set(p.code, p));
  return Array.from(map.values());
}

export function loadAddedProducts(): Product[] {
  return readJSON<Product[]>(LS_ADDED, []);
}
export function saveAddedProducts(list: Product[]) {
  writeJSON(LS_ADDED, list);
}

// 取某产品的有效参考图：用户覆盖优先，未覆盖槽位回退默认静态图
export function effectiveRefs(code: string): ProductRefs {
  const def = DEFAULT_REFS[code] ?? emptyRefs();
  const all = readJSON<Record<string, ProductRefs>>(LS_REFS, {});
  const ov = all[code];
  if (!ov) return def;
  return {
    indoor: { left: ov.indoor.left ?? def.indoor.left, right: ov.indoor.right ?? def.indoor.right },
    outdoor: { left: ov.outdoor.left ?? def.outdoor.left, right: ov.outdoor.right ?? def.outdoor.right },
  };
}

export function saveRefs(code: string, refs: ProductRefs) {
  const all = readJSON<Record<string, ProductRefs>>(LS_REFS, {});
  all[code] = refs;
  writeJSON(LS_REFS, all);
}
