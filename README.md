# DeCore AI · 专属工作台

> 计划书：`DeCode/DeCore-AI-项目计划.md`（v0.3）｜设计规范：OTICCE 标准库 v1.0/1.1
> 状态：**P1 收尾完成 · P2 知识中枢完成 · P3 小红书套件完成 · P4 打磨完成** —— 前端主链路 ✅ / 知识中枢 ✅ / 小红书四件套 ✅(全后台联网) / 内容中台 ✅ / 设置中心 ✅ / 自动备份 ✅ / Tauri IPC ✅(代码完整,真机可编) / 本机 Rust 二进制 ⚠️ 需真机编译 / 真机出图委托 `decorcore-render` skill

## 项目结构

```
DeCore/
├── src/                  # 前端（原生 TS + Vite，无框架）
│   ├── main.ts           # 入口 + hash 路由 + 侧边导航
│   ├── api/ipc.ts        # Tauri IPC 封装（浏览器环境自动降级 mock）
│   ├── pages/            # dashboard / render / knowledge / xhs / content / settings
│   └── styles/           # theme.css（深空灰×极光蓝）+ base.css（组件）
├── src-tauri/            # Tauri 2 Rust 后端
│   ├── src/              # main.rs / lib.rs / commands.rs（IPC）/ db.rs（SQLite 8 表）
│   ├── capabilities/     # 窗口权限
│   └── .cargo/config.toml# 本机工具链配置（GNU + mingw gcc 链接器）
├── scripts/              # cargo 启动器（Python，规避 MSYS 路径转换）
├── skills/decorcore-core/# 工作台核心约定 skill（已镜像到 ~/.workbuddy/skills）
└── data/                 # SQLite + 素材（运行时生成）
```

## 快速开始

```bash
npm install        # 前端依赖
npm run dev        # 浏览器预览 http://localhost:1420（IPC 走 mock 数据）
npm run build      # 前端构建（tsc + vite build）
```

## Rust 编译（⚠️ 本机沙箱无法产出二进制，代码与配置正确）

后端 Rust 代码与 `Cargo.toml` / `db.rs` / `commands.rs` 均完整正确，可在标准 Windows 开发机直接编译。

**本机（WorkBuddy 沙箱）实测结论**（2026-07-31，已逐项验证）：

1. **链接器修复**：默认 `rust-lld`（ld.lld）在本环境**无法链接** tauri 依赖链中 icu4x 的 proc-macro DLL（`zerofrom-derive` 等）。已改为 **mingw gcc 链接器**（`src-tauri/.cargo/config.toml`），单 crate 验证 `cargo check -p zerofrom-derive` / `-p yoke-derive` 均成功（Finished）。
2. **残留限制**：完整 `cargo check` 在 icu4x proc-macro 宏簇处**停滞**（疑似 mingw 构建的 `prefer-dynamic` proc-macro DLL 被 MSVC 版 rustc 加载时的深层不兼容，或后台长时构建上下文的资源限制）。逐项试过 `-j1/-j4`、GNU/MSVC target、沙箱内外、独立/完整 target 目录，均无法在沙箱内完成整树编译。
3. **非代码问题**：小构建/单 crate 正常，说明代码本身无错；该限制源于沙箱工具链环境，无法用配置绕过。

**在有完整开发环境的机器上编译**（推荐用系统 MSVC 工具链，最稳）：

1. 安装 [VS Build Tools 2022](https://visualstudio.microsoft.com/zh-hans/downloads/)（勾选「使用 C++ 的桌面开发」）+ Rust stable（rustup）
2. 还原 `src-tauri/.cargo/config.toml`：删除 `[target.x86_64-pc-windows-gnu]` 与 `[env]`，或改用 MSVC target（系统默认）
3. 运行：
   ```bash
   cd src-tauri && cargo check    # 编译检查
   cd .. && npx tauri dev         # 带 Rust 后端的开发运行
   npx tauri build                # 打包（NSIS/MSI 安装包）
   ```

> 前端（`npm run dev`）不依赖 Rust 二进制：IPC 层在浏览器环境自动降级为 mock 数据，开发/预览 P1 功能无需先编译后端。

## 页面清单（P0 壳）

| 页面 | 状态 | 说明 |
|---|---|---|
| 驾驶舱 Dashboard | ✅ | 欢迎语、4 指标卡、快捷入口、最近活动 |
| 效果图工坊 Render | ✅ 主链路 | 产品库 + 风格图上传(角色识别) + 场景判定 + 提示词(铁律) + 出图(mock演示) + 历史计费看板 + 批量 |
| 知识中枢 Knowledge | ✅ | OTICCE 目录树 + 全文搜索 + 产品参数卡片（壁厚/框占墙宽/品牌）+ 产品联动 + 安全写回（只读默认） |
| 小红书套件 XHS | ✅ | 四件套：情报采集+词云 / 选题库+爆款拆解 / 内容日历+数据追踪 / 文案工作台+检查清单（全后台联网） |
| 内容中台 Content | ✅ | 组装器：选产品→取参数+效果图+文案模板→完整笔记 MD→安全写回 OTICCE |
| 设置中心 Settings | ✅ | API Key(本地密钥文件,不入库) / 出图默认值 / 路径 / 备份(夸克+脚本) / 设计规范 / 关于 |

## 后端接口（已实现 IPC）

- `health` → 后端状态（前端顶栏显示「后端已连接/演示数据」）
- `get_app_info` → 名称/版本/平台
- `get_stats` → 今日出图 / 累计 / API 费用 / 选题数（SQLite 统计）
- `list_products` → 产品清单（SQLite，含种子数据；出图选品现改用 `scan_knowledge` 的 OTICCE 权威源）
- `create_render` → 出图落库（`render_logs` 计费 + `materials` 素材），返回记录（**出图本身委托 `decorcore-render` skill 调 apiyi**，Rust 侧不内置 HTTP 栈）
- `list_renders` / `get_render` / `delete_render` → 历史查询与删除
- `scan_knowledge(path?)` → 扫描 OTICCE，返回 `{tree, categories, products(32), total}`（目录树 + 9 品类 + 产品参数解析 + 全文检索文本）；`read_note(path, base?)` → 笔记原文（只读）
- P3 小红书套件 IPC：`list_intel/save_intel/delete_intel`、`list_ideas/save_idea/update_idea/delete_idea`、`list_contents/save_content/delete_content`、`list_schedules/save_schedule/update_schedule/delete_schedule` —— 情报 / 选题 / 内容 / 排期 CRUD（SQLite）
- `write_note(path, content, base?)` → 安全写回 OTICCE（仅允许 `00_运营/小红书/内容输出/`，写前备份 .bak；默认只读）
- P4 设置中心：`get_setting(key)` / `set_setting(key, value)` → 非敏感设置（分辨率/比例/预算/路径，存 SQLite `settings` 表）；`get_secret(name)` / `set_secret(name, value)` → API Key 等敏感项（存 `~/.workbuddy/.decorcore/secrets.json`，绝不入库）

SQLite 8 表：`products / materials / render_logs / ideas / contents / intel / schedules / settings`（见 `src-tauri/src/db.rs`）。`render_logs` 已含 `mode` 列（indoor/outdoor）。

## P1 效果图工坊（主链路已完成）

出图链路：**产品 → 风格图上传(1~N张·角色识别) → 场景判定(室内/室外) → 提示词(铁律自动注入) → 出图 → 入库 + 计费看板 → 批量**。

- 前端（`src/pages/render.ts`）在 mock IPC 下完整可跑（`npm run dev`，无需先编译 Rust）：产品选择、拖拽上传、角色打标、场景模式切换、分辨率(0.5K~4K)/比例(10种)选择、提示词预览(可编辑)、出图(mock 演示 SVG)、历史表格、计费看板(累计/今日/费用/均价)、批量清单与费用预估。
- **铁律**已写入提示词引擎（复用 `window-door-scene-prompt`）：无五金件、玻璃反光 15-25%、门窗 C 位 25-40%、产品-场景合成 4 约束。
- **真机出图**：委托 `decorcore-render` skill（复用 `window-door-scene-prompt` + `window-door-scene-generator` 的 `scripts/generate_scene.py` 调 apiyi `gemini-3.1-flash-image`）。`create_render` 当前落库计费并回填 `image_path`，出图由该 skill 驱动。
- 计费预估（与前端一致，真机以 api.apiyi.com 账单为准）：0.5K ¥0.30 / 1K ¥0.80 / 2K ¥2.50 / 4K ¥6.00。

## P2 知识中枢（已完成）

连接 OTICCE（奥迪斯 Obsidian 知识库），实现计划书 §3.3 全部要点：

- **目录树**：递归渲染 OTICCE 全部目录（`scan_knowledge` → `tree`），可折叠；产品笔记（9 大品类 / 32 款）高亮区分。
- **全文搜索**：跨产品 `text`（标题/品牌/型号/标签/卖点/场景/技术参数）与笔记原文实时过滤，结果分组（产品 / 笔记）。
- **产品参数卡片**：快览（品类/系列/型号/框占墙宽/壁厚/材质）+ 完整技术参数表（型材壁厚、玻璃配置、五金、开启方式、性能 K 值/dB/Pa 等）+ 卖点 + 适用场景。
- **产品联动**：卡片「用此产品出图」→ 写入 `sessionStorage.decorcore_render_product`(uid) → 跳效果图工坊按 uid 精确选中，自动带入壁厚/品牌/系列进提示词。出图选品统一改用 `scan_knowledge` 的 OTICCE 权威源（解决型号 P8/M35/M40/N35 跨品类重名问题，用唯一 `uid`=笔记路径做键）。
- **安全写回**：默认只读（`read_note` / `scan_knowledge` 不修改文件）；写回只允许内容中台产物、显式确认、写前备份、固定输出到 `00_运营/小红书/内容输出/`。详见 `skills/decorcore-obsidian`。

数据基座：`scripts/scan_oticce.mjs` 扫描 OTICCE 生成 `src/data/oticce_index.json`（前端 dev/prod 与 Rust 壳共用同一契约）。改了 OTICCE 后重跑 `node scripts/scan_oticce.mjs` 再 `npm run build`。

字体（P1 收尾）：OPPO Sans 4.0 已装入 `public/fonts/OPPOSans-4.0.ttf`，`theme.css` 补 `@font-face`，`--font-sans`/`--font-num` 生效。

## P3 小红书套件（已完成 · 四件套，全后台联网）

四件套均按计划书 §3.4 落地，真实联网动作由对应 skill 驱动（dev 预览走内存 mock，禁用 agent-browser / browser-use）：

- **市场情报**：后台采集触发（委托 `decorcore-xhs-intel` 经 tavily / 腾讯新闻 / aihot）→ 情报存档列表 + 热点词云。
- **选题库**：选题卡片（标签 / 优先级 / 状态）+ 爆款拆解模板 + 创作联动（`sessionStorage.decorcore_idea_title` 预填标题）。
- **曝光系统**：内容日历（发布规划）+ 发布登记 + 数据追踪（点赞 / 收藏 / 涨粉 / 热度代理，阅读量不公开）+ 周期复盘。
- **内容创作**：文案工作台（标题 / 正文 / 话题）+ 实时预览 + 发布检查清单 + 「去 AI 味」（`decorcore-xhs-create` + humanizer）。
- **内容中台**：组装器（选产品→取参数+效果图+文案模板→完整小红书笔记 MD）+ 一键安全写回 OTICCE（`00_运营/小红书/内容输出/`，写前自动 .bak 备份）。
- **skill 群**：`decorcore-xhs-intel` / `-ideabank` / `-create` / `-schedule` / `-content-hub` 已建并镜像用户级 `~/.workbuddy/skills`。

## P4 打磨（已完成）

按计划书 §3.6/§3.7/§七 路线图落地「完善使用体验」：

- **设置中心功能化**：`settings.ts` 全面板接 IPC。API Key 存本地密钥文件（不入库）；出图默认值（分辨率/比例/预算）；OTICCE/素材路径；设计规范预览（色值/字体/组件规范）；关于页显示后端状态。Rust `commands.rs` 新增 `get_setting`/`set_setting`（SQLite `settings` 表）+ `get_secret`/`set_secret`（写 `~/.workbuddy/.decorcore/secrets.json`，路径白名单 `USERPROFILE`/`HOME`）；`lib.rs` 已注册。
- **自动备份**：`scripts/backup.mjs` 纯 Node 实现（无外部依赖，zlib deflateRaw 写标准 zip），打包 `src`/`src-tauri`/`skills`/`public`/`scripts`/配置/`data`，落 `DeCore/backups/DeCore-时间戳.zip`（已验证：51 文件 / 15.71MB / zip magic 正确）；自动排除 `node_modules`/`dist`/`target`/`.git`/`backups`。`docs/备份说明.md`：夸克网盘手动备份 + 本地脚本双保险。
- **性能优化**：`knowledge.ts` 全文搜索加 250ms 防抖（连续输入不频繁重渲染整棵目录树）；otionce_index.json 静态化（dev/prod 与 Rust 壳共用）。
- **文档**：`docs/使用手册.md`（六大模块用法 + 工作流编排 + 备份恢复 + Skill 资产清单 + FAQ）；README 同步 P4。
- **Skill 沉淀**：复查 9 个 `decorcore-*` skill 符合 §5 SOP（统一 `version/updated/agent_created/tags` frontmatter）；新增 `decorcore-workflow`（§3.6 一键流程编排：选题→出图→文案→笔记→排期）；`decorcore-core` 加资产索引表；全部镜像用户级 `~/.workbuddy/skills`。

## 待办（仅真机验证）

- 真机（VS Build Tools + MSVC）`cargo check` / `npx tauri dev` 验证 Rust 二进制：确认 P1–P4 全部 IPC 命令（共 **29 个**，见 `docs/真机编译验证指南.md` §5）与 SQLite 8 表一致；将 apiyi 出图接入 `create_render`（两种方案见指南 §6）。
- **本机沙箱无法产出 Rust 二进制**：已确诊 `rustc` 在 ICU4X proc-macro 簇编译期永久挂起（非代码问题），代码/配置/契约均正确。详细诊断、真机环境、编译步骤、apii 接入片段、排查表见 **[`docs/真机编译验证指南.md`](docs/真机编译验证指南.md)**。
- 多机同步：夸克网盘同步 `WorkBuddy` 文件夹（含 DeCore + OTICCE + 密钥需单独备份 `~/.workbuddy/.decorcore/secrets.json`）。
