---
name: decorcore-content-hub
description: DeCore 内容中台组装器。选产品→取参数+效果图+文案模板→生成完整小红书笔记 Markdown→一键写回 OTICCE（固定目录，安全写回）。
version: 1.0.0
updated: 2026-07-31
agent_created: true
tags: [decorcore, content, hub]
triggers:
  - 组装完整小红书笔记
  - 一键写回 OTICCE 内容输出目录
  - 内容版本管理
dependencies:
  - decorcore-obsidian（安全写回）
  - decorcore-xhs-create（文案来源）
  - decorcore-render（配图来源）
---

# 内容中台组装器（decorcore-content-hub）

## 工作流
1. 选产品：`scan_knowledge` 取 OTICCE 产品参数（品牌/系列/壁厚/框占墙宽/材质）。
2. 选素材：`list_renders` 选效果图作配图（C 位门窗）。
3. 套模板：痛点实测 / 参数对比 / 真实案例（TEMPLATES 三型）。
4. 组装 MD：带 frontmatter（title/product/brand/series/wall/material/tags/render_id/created）+ 正文 + 参数块 + 话题。

## 安全写回（默认只读，显式确认）
- 仅允许写入 `00_运营/小红书/内容输出/`，禁止任意路径。
- 写前自动备份为 `.bak`。
- 调 IPC `write_note({ path, content, base? })`；base 默认 `C:\Users\Administrator\WorkBuddy\OTICCE`。

## 数据契约
- `write_note(path:string, content:string, base?:string) → { ok, path, written }`
- `save_content` 落 SQLite `contents`（历史版本/draft）。

## 与前端一致
- 前端 content.ts：「组装笔记」→ 预览 →「写回 OTICCE」。
