---
name: decorcore-xhs-schedule
description: DeCore 小红书套件·曝光系统。内容日历（发布规划）、发布登记、数据追踪（点赞/收藏/涨粉/热度代理）、周期复盘报表。
version: 1.0.0
updated: 2026-07-31
agent_created: true
tags: [decorcore, xhs, schedule]
triggers:
  - 排期发布小红书笔记
  - 登记发布记录、回填数据
  - 生成周期复盘（点赞/收藏/涨粉汇总）
dependencies:
  - decorcore-xhs-create（内容来源）
  - 第三方榜单 API（可选，数据回流）
---

# 曝光系统（decorcore-xhs-schedule）

## 原则
- 阅读量不公开 → 数据追踪用 **点赞 + 收藏 + 涨粉 + 热度** 作代理指标。
- 发布时间规划进内容日历；发布后登记 + 回填 metrics。

## 工作流
1. 排期：`save_schedule({ content_id, platform:'xhs', publish_at, status:'pending', title })`。
2. 发布登记：状态置 published，写 published_at。
3. 数据追踪：回填 metrics JSON `{ likes, collects, follows, heat }`（`update_schedule`）。
4. 复盘：按周/月聚合总点赞/收藏/涨粉，输出报表（前端周期复盘卡）。

## 数据契约
- `list_schedules / save_schedule / update_schedule / delete_schedule`
- Schedule: `{ id?, content_id?, platform, publish_at?, published_at?, status, title?, metrics?:Record<string,number> }`
- SQLite `schedules` 表含 `metrics TEXT`（JSON）。

## 安全
- 数据来源：手动登记或第三方榜单 API 回流；不直接爬小红书后台。
