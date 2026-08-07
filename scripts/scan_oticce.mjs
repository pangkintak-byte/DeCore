// 扫描 OTICCE 知识库，生成前端可用索引 src/data/oticce_index.json
// 用法：node scripts/scan_oticce.mjs
// 产出：目录树 + 9 大品类 + 32 款产品（frontmatter + 技术参数表 + 卖点/场景）+ 全文搜索文本
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OTICCE = "C:/Users/Administrator/WorkBuddy/OTICCE";
const OUT = path.resolve(__dirname, "../src/data/oticce_index.json");
const SKIP = new Set([".obsidian", ".workbuddy", ".git"]);

function walk(dir, rel) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const nodes = [];
  for (const e of entries) {
    if (SKIP.has(e.name)) continue;
    const full = path.join(dir, e.name);
    const r = path.join(rel, e.name).split(path.sep).join("/");
    if (e.isDirectory()) {
      nodes.push({ type: "dir", name: e.name, path: r, children: walk(full, r) });
    } else if (e.name.toLowerCase().endsWith(".md")) {
      const raw = fs.readFileSync(full, "utf8").replace(/\r\n/g, "\n");
      nodes.push({ type: "file", name: e.name, path: r, raw });
    }
  }
  nodes.sort((a, b) =>
    a.type === b.type ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1
  );
  return nodes;
}

// 解析 frontmatter（简单 key: value，tags 为 [a, b] 列表）
function parseFrontmatter(md) {
  const m = md.match(/^---\n([\s\S]*?)\n---/);
  const fm = {};
  if (!m) return fm;
  for (const line of m[1].split("\n")) {
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if (val.startsWith("[") && val.endsWith("]")) {
      fm[key] = val
        .slice(1, -1)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else {
      fm[key] = val;
    }
  }
  return fm;
}

// 解析「## 技术参数」下的 Markdown 表格 → { 项目: 参数 }
function parseSpecTable(md) {
  const spec = {};
  const lines = md.split("\n");
  let inTable = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("## 技术参数")) {
      // 下一行开始找表头
      let j = i + 1;
      while (j < lines.length && !lines[j].trim().startsWith("|")) j++;
      if (j < lines.length && lines[j].includes("|")) {
        inTable = true;
        i = j; // 跳过表头
        continue;
      }
    }
    if (inTable) {
      if (!line.trim().startsWith("|")) break;
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (cells.length === 2 && cells[0] && !/^[-: ]+$/.test(cells[0])) {
        spec[cells[0]] = cells[1];
      }
    }
  }
  return spec;
}

function parseList(md, heading) {
  const items = [];
  const lines = md.split("\n");
  let active = false;
  for (const line of lines) {
    if (line.startsWith(heading)) {
      active = true;
      continue;
    }
    if (active) {
      if (line.startsWith("## ")) break;
      const m = line.match(/^\s*-\s+(.*)$/);
      if (m && m[1].trim()) items.push(m[1].trim());
    }
  }
  return items;
}

function firstHeading(md) {
  const m = md.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : "";
}

function numOr0(v) {
  if (!v) return 0;
  const m = String(v).match(/([\d.]+)/);
  return m ? parseFloat(m[1]) : 0;
}

function scanProducts() {
  const root = path.join(OTICCE, "10_产品库");
  const categories = [];
  const products = [];
  const catDirs = fs
    .readdirSync(root, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const cat of catDirs) {
    const catPath = path.join(root, cat.name);
    const label = cat.name.replace(/^\d+_/, "");
    const names = [];
    const files = fs
      .readdirSync(catPath)
      .filter((f) => f.toLowerCase().endsWith(".md") && !f.includes("MOC"));
    for (const f of files) {
      const full = path.join(catPath, f);
      const md = fs.readFileSync(full, "utf8").replace(/\r\n/g, "\n");
      const fm = parseFrontmatter(md);
      const spec = parseSpecTable(md);
      const highlights = parseList(md, "## 卖点");
      const scenes = parseList(md, "## 适用场景");
      const title = firstHeading(md) || f.replace(/\.md$/, "");
      const brand = String(fm["系列"] || "");
      const model = String(fm["型号"] || "");
      const frameWidth = String(fm["框占墙宽"] || spec["框占墙宽"] || "");
      const wall = numOr0(spec["型材壁厚"] || fm["型材壁厚"]);
      const tags = Array.isArray(fm["tags"]) ? fm["tags"] : [];
      const features = highlights.length ? highlights : tags;
      const rel = `10_产品库/${cat.name}/${f}`;
      const raw = md;
      const product = {
        file: rel,
        uid: rel,
        raw,
        title,
        category: cat.name,
        categoryLabel: label,
        brand,
        model,
        frameWidth,
        wall,
        material: String(fm["材质"] || spec["材质"] || ""),
        status: String(fm["状态"] || "在售"),
        tags,
        spec,
        highlights,
        scenes,
        // 出图联动用的精简形状
        code: model,
        name: title,
        series: String(fm["品类"] || label),
        // 全文搜索文本
        text: [
          title,
          brand,
          model,
          label,
          String(fm["材质"] || ""),
          ...tags,
          ...highlights,
          ...scenes,
          ...Object.entries(spec).map(([k, v]) => `${k} ${v}`),
        ].join(" "),
      };
      products.push(product);
      names.push(title);
    }
    categories.push({ id: cat.name, label, count: names.length, products: names });
  }
  return { categories, products };
}

function main() {
  const tree = walk(OTICCE, "OTICCE");
  const { categories, products } = scanProducts();
  const index = {
    generatedAt: new Date().toISOString(),
    root: "OTICCE",
    source: OTICCE,
    tree,
    categories,
    products,
    total: products.length,
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(index, null, 2), "utf8");
  console.log(
    `[scan_oticce] 完成：树节点 ${countNodes(tree)}，品类 ${categories.length}，产品 ${
      products.length
    } → ${path.relative(process.cwd(), OUT)}`
  );
}

function countNodes(nodes) {
  let n = 0;
  for (const node of nodes) {
    n++;
    if (node.children) n += countNodes(node.children);
  }
  return n;
}

main();
