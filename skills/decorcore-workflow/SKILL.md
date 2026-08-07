---
name: decorcore-workflow
description: DeCore AI 一键工作流编排（计划书 §3.6）。将「选题 → 出图 → 文案 → 笔记 → 发布清单」串联为一次可执行流程，调用各 decorcore 子 skill 完成日常内容生产。触发词：今日一条内容、一站式出内容、一键流程、批量生产门窗笔记、DeCore 编排。
version: 1.0.0
updated: 2026-07-31
agent_created: true
tags: [decorcore, workflow, orchestration, content, xhs]
triggers:
  - "今日一条内容"
  - "一站式出内容 / 一键流程"
  - "批量生产门窗小红书笔记"
  - "DeCore 工作流编排"
dependencies:
  - decorcore-xhs-ideabank（选题来源）
  - decorcore-render（出图：apiyi gemini-3.1-flash-image）
  - decorcore-xhs-create（文案 + 去 AI 味）
  - decorcore-content-hub（组装 + 安全写回 OTICCE）
  - decorcore-xhs-schedule（排期入内容日历）
---

# 一键工作流编排（decorcore-workflow）

## 目标
把分散在四个套件里的动作串成一条流水线，让「今天要发一条门窗笔记」从 5 次手动操作降为 1 次编排。

## 编排步骤（5 步）

1. **选题** —— 调 `decorcore-xhs-ideabank`：从选题库取一个 `status=todo` / 优先级最高的选题；若无则基于 `decorcore-xhs-intel` 情报新建一个。
2. **出图** —— 调 `decorcore-render`：用该选题关联的产品 + 1~N 张风格图，按提示词铁律出场景图（委托 apiyi `gemini-3.1-flash-image`）。出图后 `create_render` 落库计费。
3. **文案** —— 调 `decorcore-xhs-create`：基于产品参数 + 出图，写标题/正文/话题，经 humanizer 去 AI 味，过 6 项发布检查清单；`save_content` 存草稿。
4. **组装笔记** —— 调 `decorcore-content-hub`：选产品（参数预览）+ 选素材（出图）+ 套模板（痛点/对比/案例）→ 生成完整小红书笔记 MD → 一键安全写回 `00_运营/小红书/内容输出/`（写前 .bak）。
5. **排期** —— 调 `decorcore-xhs-schedule`：`save_schedule` 把该内容排入内容日历（指定 publish_at），状态 `pending`。

## 数据契约（复用各子 skill 的 IPC，与前端一致）
- `save_idea / update_idea`（选题状态推进）
- `create_render`（出图落库）
- `save_content`（文案草稿）
- `write_note`（组装笔记写回 OTICCE）
- `save_schedule`（排期）

## 编排要点
- **串行依赖**：每步产出作为下一步输入（选题→产品→出图→文案→笔记→排期）。
- **铁律不绕过**：出图必须走 `decorcore-render` 提示词铁律；写回必须走 `decorcore-content-hub` 安全写回（固定目录 + 写前备份）。
- **可中断**：任意一步失败不回滚已完成步骤，记录进度，支持从断点续跑。
- **成本可控**：出图前按分辨率档位预估费用（0.5K ¥0.30 / 1K ¥0.80 / 2K ¥2.50 / 4K ¥6.00），单次流程默认 4K 上限 ¥6.00；超预算提示确认。

## 与前端联动
- 前端各页面已支持 sessionStorage 联动键（`decorcore_render_product` / `decorcore_idea_title`），编排时可直接跳转对应页面复用 UI。

## 真机
- 在 DeCore 桌面端「今日一条内容」入口触发；dev 预览模式各步走 mock，仅验证逻辑链路。
