# -*- coding: utf-8 -*-
"""cargo 启动器：MSVC target + rust-lld 链接器。
本环境编译要点（踩坑总结，勿改动）：
  1. 未装 VS Build Tools → 用 rust-lld（lld-link flavor）当链接器 + Windows SDK .lib
  2. Git Bash MSYS 会破坏 PATH → 必须由 Python 启动，传 Windows 格式 PATH
  3. 沙箱拦截 incremental 写 → CARGO_INCREMENTAL=0
  4. C 依赖（rusqlite bundled 的 sqlite3.c）用 gcc 编译（CC 环境变量），COFF 对象 lld-link 可链接
用法: python run_cargo.py [cargo args...]"""
import os
import subprocess
import sys

MINGW = "C:/Users/Administrator/.workbuddy/mingw64/mingw64"
CARGO_BIN = r"C:\Users\Administrator\.cargo\bin"
SDK = r"C:\Program Files (x86)\Windows Kits\10\Lib\10.0.26100.0"
PROJECT = r"C:\Users\Administrator\WorkBuddy\DeCore\src-tauri"

env = os.environ.copy()
env["PATH"] = ";".join([MINGW + "/bin", CARGO_BIN, r"C:\Windows\system32", r"C:\Windows"])
env["LIB"] = ";".join([SDK + r"\um\x64", SDK + r"\ucrt\x64"])
env["CARGO_INCREMENTAL"] = "0"
# C 依赖用 gcc 编译（MSVC 无 cl.exe）
env["CC_x86_64_pc_windows_msvc"] = MINGW + r"\bin\gcc.exe"
env["CC"] = MINGW + r"\bin\gcc.exe"

cmd = [os.path.join(CARGO_BIN, "cargo.exe")] + sys.argv[1:]
if "--jobs" not in " ".join(sys.argv[1:]) and "-j" not in " ".join(sys.argv[1:]):
    cmd.append("-j4")
print(">>", " ".join(cmd), flush=True)
rc = subprocess.call(cmd, cwd=PROJECT, env=env)
sys.exit(rc)
