#!/bin/bash
# DeCore 前端开发服务守护脚本：持续运行，崩溃后自动重启
cd "$(dirname "$0")" || exit 1
echo "[serve] DeCore 前端守护启动 $(date '+%Y-%m-%d %H:%M:%S')"
while true; do
  echo "[serve] 启动 vite dev @ $(date '+%H:%M:%S')"
  npm run dev
  code=$?
  echo "[serve] vite 退出 (code=$code) @ $(date '+%H:%M:%S')，3 秒后自动重启…"
  sleep 3
done
