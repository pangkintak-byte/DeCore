@echo off
REM ============================================================
REM DeCore 前端开发服务守护（Windows 常驻版）
REM 用途：开机自启 / 登录后运行，崩溃自动重启
REM 由计划任务 DeCoreDevServer 调用；也可双击手动运行
REM ============================================================
setlocal
set "NODE_HOME=C:\Users\Administrator\.workbuddy\binaries\node\versions\22.22.2"
set "PATH=%NODE_HOME%;%PATH%"
set "PROJECT=C:\Users\Administrator\WorkBuddy\DeCore"

:loop
cd /d "%PROJECT%"
echo [%date% %time%] [serve] starting vite dev...
npm run dev
echo [%date% %time%] [serve] vite exited %errorlevel%, restart in 3s
timeout /t 3 /nobreak >nul
goto loop
