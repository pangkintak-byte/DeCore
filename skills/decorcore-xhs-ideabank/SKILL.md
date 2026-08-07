---
name: decorcore-xhs-ideabank
description: DeCore 小红书套件·选题库管理。灵感收集、选题卡片（标签/优先级/状态）、爆款拆解模板，关联内容草稿。
version: 1.0.0
updated: 2026-07-31
agent_created: true
tags: [decorcore, xhs, idea]
triggers:
  - 新增/整理小红书选题
  - 选题卡片打标签、排优先级、改状态
  - 拆解爆款笔记结构
dependencies:
  - decorcore-obsidian（选题落 OTICCE 笔记，可选）
---

# 选题库管理（decorcore-xhs-ideabank）

## 原则
- 选题是内容中台的上游：一个选题可关联一条内容草稿。
- 优先级 1-5（5 最高），状态 todo / doing / done。

## 工作流
1. 收集灵感：用户给标题/链接/关键词，或来自 intel 情报。
2. 建选题卡片：`{ title, tags:string[], priority, status, source? }`。
3. 爆款拆解模板（写入卡片备注或 OTICCE）：
   - 标题公式：痛点/数字 + 产品 + 结果钩子
   - 正文结构：场景代入 → 参数对比 → 安装前后 → 价格福利
   - 钩子：自装踩坑 / 邻居来问 / 旧窗漏风实测
   - 话题：#系统门窗 #断桥铝 #装修避坑 #门窗推荐
4. 写回：经 IPC `save_idea / update_idea / delete_idea`（SQLite `ideas` 表）。

## 数据契约
- `list_ideas / save_idea / update_idea / delete_idea`
- Idea: `{ id?, title, tags:string[], priority:number, status, source?, content_id?, created_at? }`

## 与前端联动
- 选题卡片「创作」按钮 → `sessionStorage.decorcore_idea_title` → 跳内容创作页预填标题。
