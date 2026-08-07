import os, subprocess, sys
MINGW = "C:/Users/Administrator/.workbuddy/mingw64/mingw64"
CARGO_BIN = r"C:/Users/Administrator/.cargo/bin"
SDK = r"C:/Program Files (x86)/Windows Kits/10/Lib/10.0.26100.0"
LLD = "C:/Users/Administrator/.rustup/toolchains/stable-x86_64-pc-windows-msvc/lib/rustlib/x86_64-pc-windows-msvc/bin/rust-lld.exe"
env = os.environ.copy()
env["PATH"] = ";".join([MINGW + "/bin", CARGO_BIN, r"C:/Windows/system32", r"C:/Windows"])
env["LIB"] = ";".join([SDK + r"\um\x64", SDK + r"\ucrt\x64"])
env["CARGO_INCREMENTAL"] = "0"
env["RUSTFLAGS"] = f"-C linker={LLD} -C debuginfo=0"
env["CC_x86_64_pc_windows_msvc"] = MINGW + r"\bin\gcc.exe"
env["CC"] = MINGW + r"\bin\gcc.exe"
cmd = [os.path.join(CARGO_BIN, "cargo.exe"), "build", "--offline", "-j1", "-p", "zerofrom-derive"]
print(">>", " ".join(cmd), flush=True)
rc = subprocess.call(cmd, cwd=r"C:/Users/Administrator/WorkBuddy/DeCore/src-tauri", env=env)
sys.exit(rc)
