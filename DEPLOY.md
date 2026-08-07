# DeCore AI · 前端网页部署（Cloudflare Pages + GitHub）

本项目前端是纯静态 SPA（原生 TS + Vite，hash 路由），已内置浏览器降级：
在普通浏览器中 `ipc.ts` 会自动走 mock 数据层，无需 Rust / Tauri 后端即可完整体验 UI。

## 一、推送到 GitHub

```bash
git init            # 若尚未初始化
git remote add origin https://github.com/pangkintak-byte/DeCore.git
git add .
git commit -m "feat: DeCore AI 前端 SPA 初始版本"
git push -u origin main
```

> 如需首次推送，GitHub 会要求 Personal Access Token（repo 权限）。
> 也可在 Cloudflare 连接步骤里用浏览器授权，无需手动 token。

## 二、Cloudflare Pages 连接 GitHub（仪表盘操作）

1. 登录 Cloudflare 控制台 → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
2. 授权 GitHub，选择仓库 **`pangkintak-byte/DeCore`**。
3. 构建设置：
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Output directory**: `dist`
   - **Node.js version**: 18+（默认即可，Vite 6 兼容）
4. 点击 **Save and Deploy**。每次 `git push` 到 main 会自动重新部署。

## 三、本地预览构建产物

```bash
npm run build      # 注意：本机 vite 清空 dist 会触发沙箱 safe-delete 失败，先 rm -rf dist 再 build
npm run preview
```

## 四、可选：用 Wrangler 直接部署（不用 Git 连接时）

```bash
npm install -g wrangler
wrangler pages deploy dist --project-name decorce-ai
```

## 备注

- `src-tauri/`（Rust 桌面端）已加入 `.gitignore`，不随前端仓库发布。
- 路由使用 `#/xxx` hash 模式，静态托管无需 SPA rewrite 规则。
