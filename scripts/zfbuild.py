import os, subprocess, sys
MINGW = "C:/Users/Administrator/.workbuddy/mingw64/mingw64"
CARGO_BIN = r"C:/Users/Administrator/.cargo/bin"
LLD = "C:/Users/Administrator/.rustup/toolchains/stable-x86_64-pc-windows-gnu/lib/rustlib/x86_64-pc-windows-gnu/bin/rust-lld.exe"
env = os.environ.copy()
env["PATH"] = ";".join([MINGW + "/bin", CARGO_BIN, r"C:/Windows/system32", r"C:/Windows"])
env["CARGO_INCREMENTAL"] = "0"
env["RUSTFLAGS"] = f"-C linker={LLD}"
cmd = [os.path.join(CARGO_BIN, "cargo.exe"), "check", "--offline", "-j1"] + sys.argv[1:]
print(">>", " ".join(cmd), flush=True)
rc = subprocess.call(cmd, cwd=r"C:/Users/ADMINI~1/AppData/Local/Temp/zfbuild", env=env)
sys.exit(rc)
