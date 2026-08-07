import os, subprocess, sys
MINGW = "C:/Users/Administrator/.workbuddy/mingw64/mingw64"
CARGO_BIN = r"C:/Users/Administrator/.cargo/bin"
SDK = r"C:/Program Files (x86)/Windows Kits/10/Lib/10.0.26100.0"
PROJECT = r"C:/Users/Administrator/WorkBuddy/DeCore/src-tauri"
env = os.environ.copy()
env["PATH"] = ";".join([MINGW + "/bin", CARGO_BIN, r"C:/Windows/system32", r"C:/Windows"])
env["LIB"] = ";".join([SDK + r"\um\x64", SDK + r"\ucrt\x64"])
env["CARGO_INCREMENTAL"] = "0"
env["CC_x86_64_pc_windows_msvc"] = MINGW + r"\bin\gcc.exe"
env["CC"] = MINGW + r"\bin\gcc.exe"
env["RUSTC_LOG"] = "rustc_codegen_ssa::back::link=info"
logf = open(r"C:/Users/ADMINI~1/AppData/Local/Temp/msvc_link.log", "w", encoding="utf-8", errors="replace")
cmd = [os.path.join(CARGO_BIN, "cargo.exe"), "check", "--offline", "-j1"]
rc = subprocess.call(cmd, cwd=PROJECT, env=env, stdout=logf, stderr=subprocess.STDOUT)
logf.close()
sys.exit(rc)
