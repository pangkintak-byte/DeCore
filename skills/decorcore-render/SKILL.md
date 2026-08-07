---
name: decorcore-render
description: DeCore AI 效果图工坊出图编排（P1 核心链路）。将「产品图 + 风格图 → 场景判定 → 提示词 → apiyi 出 4K 图 → 入库 + 计费」串成一步。复用 window-door-scene-prompt（提示词引擎）与 window-door-scene-generator（apiyi gemini-3.1-flash-image 出图）。触发词：出效果图、跑通出图、门窗出图、生成效果图、批量出图、DeCore 出图。
version: 1.0.0
updated: 2026-07-31
agent_created: true
tags: [decorcore, render, apiyi, window-door, workflow]
triggers:
  - "DeCore 出图"
  - "出效果图"
  - "门窗出图"
  - "批量出图"
  - "效果图工坊"
dependencies:
  - window-door-scene-prompt
  - window-door-scene-generator
  - decorcore-core
---

# decorcore-render

## 概述
DeCore AI 效果图工坊的**出图编排 skill**：把「选产品 → 传风格图 → 判定场景 → 生成提示词 → apiyi 出 4K 图 → 入库 + 计费」串成可一键执行的工作流。

前台（Tauri 应用 `src/pages/render.ts`）负责 UI、历史、计费看板与批量清单；**真实出图在本 skill 中驱动** —— 复用 `window-door-scene-prompt` 生成提示词、`window-door-scene-generator` 的 Python 脚本调用 apiyi。这样 Rust 侧无需再引入一套 HTTP 栈，且复用已验证的出图链路。

## 触发条件
- De 说「帮我出一张 L8 的效果图」「批量出 V25/V65 几张图」
- DeCore 工作台「开始出图 / 批量出图」按钮需真实出图（非 mock 演示）
- 需要把产品图 + 风格参考图合成超写实场景效果图

## 前置依赖
- `window-door-scene-prompt`（提示词引擎，室内/室外双模式 + 铁律）
- `window-door-scene-generator`（apiyi 出图脚本 `scripts/generate_scene.py`）
- APIYI API Key：已存 `~/.workbuddy/.apiyi_config.json`，脚本自动读取
- Python 3 + `requests`（`pip install requests`）
- 产品资料：奥迪斯产品图 + OTICCE 参数（壁厚/品牌/系列），可经 `decorcore-core` 定位

## 工作流程
1. **定位产品**：从 DeCore 产品库（首批 L8/V25/V65/70/P8）或用对话中指定的产品图。确认产品图（结构权威，必须）。
2. **收集参考图**：风格/景观/家具/材质图（可选，1~N 张）；不足时 `window-door-scene-generator` 的 Step 2 用 tavily 自动补。
3. **判定场景**：室内场景展示 / 室外别墅建筑效果（见 `window-door-scene-prompt` 的「场景类型识别」；用户说室外/别墅/外立面→室外，否则默认室内）。
4. **生成提示词**：加载 `window-door-scene-prompt`，按产品参数 + 场景类型 + **铁律**（无五金件、玻璃反光 15-25%、门窗 C 位 25-40%）输出中文提示词。
5. **出图**：调用 `window-door-scene-generator` 的 `scripts/generate_scene.py`：
   ```bash
   python ~/.workbuddy/skills/window-door-scene-generator/scripts/generate_scene.py \
     --prompt-file prompt.txt \
     --images 产品图.png 风格参考.jpg 室外景观.jpg \
     --size 4K --ratio 16:9 --output-dir ./output
   ```
   端点：`POST https://api.apiyi.com/v1beta/models/gemini-3.1-flash-image:generateContent`；模型 `gemini-3.1-flash-image`（Nano Banana 2）。
6. **入库 + 计费**：出图成功后，把结果路径与参数回填 DeCore（`create_render` IPC 写入 `render_logs` + `materials`，自动计费）。在 Tauri 应用内也可直接「开始出图」经此 skill 流程落库。

## 成本与重试须知（重要）
- **1 张图 = 1 次 API 费用**，脚本只发 1 次请求、无重试循环。
- 计费看板价格（mock/预估）：0.5K ¥0.30 / 1K ¥0.80 / 2K ¥2.50 / 4K ¥6.00；**真实费用以 api.apiyi.com 控制台为准**。
- 4K + 超长中文提示词（>~560 字）可能触发 APIYI `Response ended prematurely`；脚本已内置本地压缩兜底。
- 失败**不要反复手动重试**（每次重试都计费）：先精简提示词（≤560 字）或降至 2K，再出一次。

## 与 Tauri 应用的关系
- 应用内 `create_render`（`src-tauri/src/commands.rs`）当前落库计费 + 记录 image_path，出图本身委托本 skill / Python 脚本。
- 应用「批量出图」生成清单与费用预估；真实批量出图由本 skill 顺序执行（每产品 1 次调用）。

## 错误处理
| 现象 | 处理 |
|---|---|
| 缺产品图 | 暂停，要求 De 提供门窗产品图（结构权威） |
| API Key 无效/余额不足 | 提示前往 https://api.apiyi.com 充值 |
| 4K 中断 | 按须知降 2K 或精简提示词重试一次 |
| 门窗外观与产品图不符 | 复核提示词「产品结构权威」约束是否覆盖 |

## 相关资源
- 提示词引擎：`window-door-scene-prompt`
- 出图脚本：`window-door-scene-generator`（`scripts/generate_scene.py` / `scripts/find_references.py`）
- 工作台约定：`decorcore-core`
- 计划书：`DeCode/DeCore-AI-项目计划.md` §3.2 效果图工坊

## 版本与变更记录
| 版本 | 日期 | 变更 |
|---|---|---|
| 1.0.0 | 2026-07-31 | 初版：出图编排 + apiyi 委托 + 成本/重试须知 + 与 Tauri 关系说明 |
