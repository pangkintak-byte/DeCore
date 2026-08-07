---
name: decorcore-core
description: DeCore AI 工作台核心约定 —— 项目启动、目录导航、Tauri IPC 封装、前端页面路由与主题规范、构建命令。当需要开发/维护 DeCore AI 桌面应用（效果图工坊、知识中枢、小红书套件、内容中台、设置中心）时使用本 skill 作为工作台约定入口。
version: 1.0.0
updated: 2026-07-31
agent_created: true
tags: [decorcore, tauri, desktop, workflow, core]
triggers:
  - "DeCore AI 工作台"
  - "decorcore"
  - "效果图工坊开发"
  - "Tauri IPC"
  - "工作台页面路由"
dependencies:
  - superpowers
---

# decorcore-core

## 概述
DeCore AI 专属工作台的「启动与约定」skill：规定项目结构、IPC 契约、前端路由与主题实现方式，是所有 decorcore-* 模块的公共底座。

## 触发条件
- 新增/修改工作台页面、组件、IPC command
- 需要跑构建 / 打包 / 前端预览
- 排查"前端连不上后端""构建失败"类问题

## 前置依赖
- 项目目录：`C:\Users\Administrator\WorkBuddy\DeCore`
- Node 22 + npm；Rust stable + **GNU 工具链**（本机未装 VS Build Tools，见 §错误处理）
- 浏览器预览（无 Tauri 壳）：`http://localhost:1420`（IPC 自动降级为 mock 数据）

## 工作流程
1. **定位**：前端 `src/pages/`（页面模块，导出 `render(el)`）；IPC 封装 `src/api/ipc.ts`；后端 `src-tauri/src/commands.rs`（Rust command）与 `db.rs`（SQLite）。
2. **新增页面**：在 `src/pages/` 建 `<id>.ts` → 在 `src/main.ts` 的 `PAGES` 注册（id/label/group/icon/render）。
3. **新增 IPC command**：Rust 侧 `commands.rs` 写 `#[tauri::command]` + 在 `lib.rs` 的 `generate_handler!` 注册 → 前端 `ipc.ts` 的 `mockInvoke` 加对应 mock（保持浏览器预览可用）。
4. **前端运行**：`npm run dev`（或 `npx tauri dev` 带 Rust 后端）。
5. **构建验证**：`npx tsc --noEmit && npx vite build`（前端）；`cargo check`（后端）。
6. **桌面打包**：`npx tauri build`（产物在 `src-tauri/target/release/bundle/`）。

## 输入输出契约
- 页面模块：`(el: HTMLElement) => void`，渲染后**必须重扫图标**（`import("lucide").then(({createIcons}) => createIcons())`，main.ts 已统一处理）。
- IPC：`invoke<T>(cmd, args?)` → Promise<T>；浏览器环境返回 mock，字段与 Rust 返回结构保持一致。
- 数据表：`products / materials / render_logs / ideas / contents / intel / schedules / settings`（见 `src-tauri/src/db.rs`）。

## 错误处理
| 错误 | 根因 | 兜底动作 |
|---|---|---|
| `linking with link.exe failed` | 未装 VS Build Tools，PATH 里 link 是 GNU coreutils | 已配 GNU 工具链：`src-tauri/.cargo/config.toml` 指向 `~/.workbuddy/mingw64`，勿删 |
| 前端页面空白 | 图标未重扫 / 页面未注册 | 确认 `PAGES` 注册 + main.ts 路由；`location.hash = #/<id>` |
| IPC 报 unknown command | command 未在 `generate_handler!` 注册 | 补注册；前端 mock 与后端返回结构必须一致 |
| 构建慢 | 首次全量编译 Tauri 依赖 | 正常；后续增量快 |

## 使用清单
- [ ] 改页面后 `tsc --noEmit` 无错
- [ ] 改 Rust 后 `cargo check` 通过
- [ ] 新增 IPC 两端已注册
- [ ] 浏览器预览可跑（mock 兜底）

## 相关资源
- 计划书：`DeCode/DeCore-AI-项目计划.md`（v0.3）
- 设计规范：`OTICCE/00_运营/DeCore AI 标准库/DeCore AI 设计规范 v1.0.md`（深空灰 #0F172A + 极光蓝 #3B82F6）
- Skill SOP：`OTICCE/00_运营/DeCore AI 标准库/Skill 资产清单与封装规范.md`

## 版本与变更记录
| 版本 | 日期 | 变更 |
|---|---|---|
| 1.0.0 | 2026-07-31 | 初版：项目结构 / IPC 契约 / 路由 / 构建命令 / GNU 工具链说明 |

## decorcore-* 资产索引（P4 沉淀）
| Skill | 阶段 | 职责 |
|---|---|---|
| `decorcore-core` | P0 | 工作台启动 / 导航 / 约定 / IPC（本 skill） |
| `decorcore-render` | P1 | 效果图工坊出图编排（apiyi gemini-3.1-flash-image） |
| `decorcore-obsidian` | P2 | 知识库桥接 / 全文搜索契约 / 安全写回 |
| `decorcore-xhs-intel` | P3 | 市场情报采集（后台联网，禁用浏览器） |
| `decorcore-xhs-ideabank` | P3 | 选题库管理 + 爆款拆解 |
| `decorcore-xhs-create` | P3 | 内容创作流水线（humanizer 去 AI 味） |
| `decorcore-xhs-schedule` | P3 | 曝光系统（日历 / 数据追踪代理指标） |
| `decorcore-content-hub` | P3 | 内容中台组装器 + 写回 OTICCE |
| `decorcore-workflow` | P4 | 一键流程编排（选题→出图→文案→笔记→排期） |

> 所有 skill 位于 `DeCore/skills/`，并镜像到 `~/.workbuddy/skills/`。新建子 skill 时务必在此表登记，保持索引与磁盘一致。
