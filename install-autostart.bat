@echo off
REM ============================================================
REM 注册 DeCore 开发服务为「开机自启」计划任务
REM 以管理员身份运行本文件一次即可（之后每次开机自动拉起服务）
REM 触发：系统启动(onstart) + SYSTEM 账户 + 最高权限
REM 如需取消，运行 uninstall-autostart.bat
REM ============================================================
set "BAT=C:\Users\Administrator\WorkBuddy\DeCore\start-dev.bat"

schtasks /create /tn "DeCoreDevServer" /tr "%BAT%" /sc onstart /ru SYSTEM /rl highest /f
if %errorlevel%==0 (
  echo [OK] 已注册计划任务 DeCoreDevServer：开机自动启动 DeCore 开发服务(1420)
) else (
  echo [FAIL] 注册失败。请右键本文件 -> 以管理员身份运行。
)
pause
