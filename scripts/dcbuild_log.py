import os, subprocess, sys
MINGW = "C:/Users/Administrator/.workbuddy/mingw64/mingw64"
CARBOOT = r"C:/Users/Administrator/.cargo/bin"
LLD = "C:/Users/Administrator/.rustup/toolchains/stable-x86_64-pc-windows-gnu/lib/rustlib/x86_64-pc-windows-gnu/bin/rust-lld.exe"
env = os.environ.copy()
env["PATH"] = ";".join([MINGW + "/bin", CARBOOT, r"C:/Windows/system32", r"C:/Windows"])
env["CARGO_INCREMENTAL"] = "0"
env["RUSTFLAGS"] = f"-C linker={LLD}"
env["RUSTC_LOG"] = "info"
logf = open(r"C:/Users/ADMINI~1/AppData/Local/Temp/dcbuild_rustc.log", "w", encoding="utf-8", errors="replace")
cmd = [os.path.join(CARBOOT, "cargo.exe"), "check", "--offline", "-j1"]
rc = subprocess.call(cmd, cwd=r"C:/Users/ADMINI~1/AppData/Local/Temp/dc-build/src-tauri", env=env, stdout=logf, stderr=subprocess.STDOUT)
logf.close()
sys.exit(rc)
