---
name: decorcore-obsidian
description: DeCore AI 知识库桥接 skill（P2 知识中枢）。连接 OTICCE Obsidian 仓库，提供只读浏览、全文搜索、产品参数卡片数据、安全写回。供前端 knowledge.ts 与 Rust commands 复用同一数据契约。
version: 1.0.0
updated: 2026-07-31
agent_created: true
tags: [decorcore, knowledge, obsidian]
triggers:
  - 读 OTICCE 产品参数 / 技术参数表
  - 知识中枢目录树、全文搜索
  - 内容中台产物写回 OTICCE（安全、需确认）
  - DeCore 与 Obsidian 数据同步
dependencies:
  - decorcore-core
---

# decorcore-obsidian · 知识库桥接

奥迪斯门窗 OTICCE 知识库（Obsidian）与 DeCore AI 之间的只读桥接 + 安全写回层。

## 1. 数据契约（前端 / Rust 共用）

### `scan_knowledge(path?: string) -> Value`
扫描 OTICCE 根目录，返回：
```jsonc
{
  "generatedAt": "ISO 时间",
  "source": "OTICCE 绝对路径",
  "tree": [ { type:"dir"|"file", name, path, raw?, children? } ],  // 递归目录树，.md 节点带 raw 原文
  "categories": [ { id:"01_外开窗", label:"外开窗", count, products:[标题...] } ], // 9 大品类
  "products": [ {                                            // 32 款产品（解析自 10_产品库）
    "file","raw","title","category","categoryLabel",
    "brand","model","frameWidth","wall","material","status","tags",
    "spec": { "型材壁厚":"1.8~2.0mm", "框占墙宽":"110mm", ... }, // 技术参数表
    "highlights":[...], "scenes":[...],
    "code": model, "name": title, "series": 品类, "text":"全文检索文本"
  } ],
  "total": 32
}
```

### `read_note(path: string, base?: string) -> { ok, path, raw }`
按相对路径返回笔记原文（含 frontmatter 的完整 md）。`base` 缺省为 OTICCE 根。

## 2. 前端用法（dev 预览走 mock，壳内走 Rust）
- `src/api/ipc.ts` 的 mock 直接返回 `src/data/oticce_index.json`（由 `scripts/scan_oticce.mjs` 生成）。
- 真机：Tauri 壳内 `invoke("scan_knowledge")` 走 Rust `commands::scan_knowledge` 实时读取文件系统。
- 索引刷新：`node scripts/scan_oticce.mjs`（改了 OTICCE 后重跑，再 `npm run build`）。

## 3. 目录约定（OTICCE）
```
OTICCE/
  00_首页(MOC).md        知识库总索引（MOC）
  00_运营/DeCore AI 标准库/   设计规范 / Skill 清单（统一制作规范）
  10_产品库/01_外开窗…09_极简室内门/   产品笔记（frontmatter + 技术参数表）
  90_模板/               产品规格模板 / 参数表模板
  99_附件/               图片等附件
```
产品笔记 frontmatter 字段：`tags / 品类 / 系列 / 型号 / 框占墙宽 / 产品全称 / 材质 / 状态`。
技术参数表在 `## 技术参数` 下，列为「项目 | 参数」。

## 4. 安全写回（默认只读）
- 知识中枢默认**只读**：`read_note` / `scan_knowledge` 不修改任何文件。
- 写回只允许来自「内容中台」的产物，且必须：
  1. 显式确认（UI 二次弹窗 + 用户点确认，非静默）。
  2. 写前备份目标文件（复制为 `<file>.bak.<时间戳>`）。
  3. 写入位置固定为 `00_运营/小红书/内容输出/`（或在交互中指定），不覆盖产品笔记本体。
- **绝不在未确认时**写 OTICCE；绝不删除/重命名仓库内既有文件。

## 5. 与出图联动
- `knowledge.ts` 产品卡片「用此产品出图」→ 写 `sessionStorage.decorcore_render_product = code` → 跳 `#/render` → `render.ts` 挂载时按 code 自动选中并带入壁厚/品牌/系列参数。
- 出图提示词铁律见 `decorcore-render` / `window-door-scene-prompt`。
