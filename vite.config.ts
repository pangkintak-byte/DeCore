import { defineConfig } from "vite";

// Tauri 2 官方建议：固定端口 + 不自动打开浏览器
export default defineConfig({
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    // 监听所有网卡：同时覆盖 IPv4(127.0.0.1) 与 IPv6(::1)，
    // 避免浏览器解析 localhost 走 IPv4 时连不上（此前反复空白的根因）
    host: true,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
  build: {
    target: "es2021",
    outDir: "dist",
    assetsDir: "assets",
  },
});
