---
name: decorcore-xhs-intel
description: DeCore 小红书套件·市场情报采集（后台联网，禁用浏览器自动化）。采集门窗/小红书行业热点、竞品内容、关键词趋势，解析为结构化情报并写入 DeCore 情报库。
version: 1.0.0
updated: 2026-07-31
agent_created: true
tags: [decorcore, xhs, intel]
triggers:
  - 采集小红书/门窗行业情报、热点、竞品
  - 生成情报存档、热点词云数据
  - 需要公开榜单/搜索结果而非登录态数据
dependencies:
  - tavily-search / tencent-news / aihot（后台 HTTP，无浏览器）
  - decorcore-obsidian（可选：情报落 OTICCE 笔记）
---

# 市场情报采集（decorcore-xhs-intel）

## 铁律
- **禁用 agent-browser / browser-use / 任何浏览器自动化**。全部走后台 HTTP（WebSearch / WebFetch / tavily）。
- 不抓取小红书内部 API（需登录、带 x-s 反爬签名）；以公开搜索结果 + 第三方榜单（新榜/蝉妈妈，按需）为主。
- 阅读量不公开，情报指标用点赞/收藏/热度作代理。

## 工作流
1. 明确采集目标：关键词（如「系统门窗 小红书 爆款」「极窄推拉门 趋势」）+ 来源（tavily / tencent-news / aihot）。
2. 后台检索：调 WebSearch / WebFetch 聚合公开结果；每条提炼 `title / url / summary / tags`。
3. 结构化：归并重复、标注来源，输出 Intel 列表：
   `{ source, title, url, summary, tags:string[] }`
4. 写回：经 DeCore IPC `save_intel`（Rust → SQLite `intel` 表），或写 OTICCE 情报笔记（路径 `00_运营/小红书/情报/`）。
5. 汇总：返回情报条数 + 热点标签 Top N（供前端词云）。

## 数据契约（与前端一致）
- `list_intel / save_intel / delete_intel`
- Intel: `{ id?, source, title, url?, summary?, tags:string[], created_at? }`

## 注意
- 登录态强需求（评论区等）→ 走「手动导出 + 导入」半自动，不部署长驻浏览器。
- 真机由 DeCore 前端「市场情报」标签页触发；dev 预览返回模拟情报。
