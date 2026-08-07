---
name: decorcore-xhs-create
description: DeCore 小红书套件·内容创作流水线。文案生成（humanizer 去 AI 味）、排版建议、配图复用效果图、发布检查清单。全程无浏览器操作。
version: 1.0.0
updated: 2026-07-31
agent_created: true
tags: [decorcore, xhs, create]
triggers:
  - 写小红书笔记文案、标题、话题标签
  - 去 AI 味润色
  - 复用效果图作为配图、生成发布检查清单
dependencies:
  - humanizer（去 AI 味）
  - koc-seeding（可选：生成营销拼图）
  - decorcore-render（配图来源：效果图工坊出图）
---

# 内容创作流水线（decorcore-xhs-create）

## 铁律
- **无浏览器操作**。文案/配图均在本地与 WorkBuddy skill 内完成。
- 配图复用效果图工坊出图（C 位为门窗，符合产品-场景合成规范）；不内嵌五金件特写。

## 工作流
1. 取素材：从选题/产品参数（OTICCE）拉取；配图从 `list_renders` 选最近出图。
2. 写文案：标题（钩子）+ 正文（场景→参数→前后对比→福利）+ 话题标签（≥3，含门窗类目词）。
3. 去 AI 味：调 humanizer 润色（口语化、去套话）。
4. 排版：短句分段、emoji 点缀、参数用表。
5. 检查清单：标题含钩子 / 正文有场景+参数 / ≥3 标签 / 配图≥1 且 C 位门窗 / 无五金特写 / 结尾有互动引导。
6. 写回：经 IPC `save_content`（SQLite `contents` 表，status=draft）。

## 数据契约
- `list_contents / save_content / delete_content`
- Content: `{ id?, title, body, tags:string[], product_code?, material_id?, status, created_at?, updated_at? }`
