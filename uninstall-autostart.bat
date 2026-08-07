@echo off
REM 取消 DeCore 开发服务的开机自启（删除计划任务）
schtasks /delete /tn "DeCoreDevServer" /f
echo [OK] 已移除自启任务 DeCoreDevServer
pause
