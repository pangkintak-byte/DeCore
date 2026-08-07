import os, subprocess, sys
MINGW = "C:/Users/Administrator/.workbuddy/mingw64/mingw64"
CARGO_BIN = r"C:/Users/Administrator/.cargo/bin"
LLD = "C:/Users/Administrator/.rustup/toolchains/stable-x86_64-pc-windows-gnu/lib/rustlib/x86_64-pc-windows-gnu/bin/rust-lld.exe"
PROJECT = r"C:/Users/Administrator/WorkBuddy/DeCore/src-tauri"
env = os.environ.copy()
env["PATH"] = ";".join([MINGW + "/bin", CARGO_BIN, r"C:/Windows/system32", r"C:/Windows"])
env["CARGO_INCREMENTAL"] = "0"
env["RUSTFLAGS"] = (
    f"-C linker={LLD} "
    f"-C link-arg=-L{MINGW}/x86_64-w64-mingw32/lib "
    f"-C link-arg=-L{MINGW}/lib/gcc/x86_64-w64-mingw32/16.1.0"
)
cmd = [os.path.join(CARGO_BIN, "cargo.exe")] + sys.argv[1:]
cmd.append("-j1")
print(">>", " ".join(cmd), flush=True)
rc = subprocess.call(cmd, cwd=PROJECT, env=env)
sys.exit(rc)
