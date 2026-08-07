import os, subprocess, sys
MINGW = r"C:/Users/Administrator/.workbuddy/mingw64/mingw64/bin"
CARGO_BIN = r"C:/Users/Administrator/.cargo/bin"
PROJECT = r"C:/Users/Administrator/WorkBuddy/DeCore/src-tauri"
env = os.environ.copy()
env["PATH"] = ";".join([MINGW, CARGO_BIN, r"C:/Windows/system32", r"C:/Windows"])
env["RUSTC_BOOTSTRAP"] = "1"
cmd = [os.path.join(CARGO_BIN, "cargo.exe"), "-Zjobserver-none"] + sys.argv[1:]
print(">>", " ".join(cmd), flush=True)
rc = subprocess.call(cmd, cwd=PROJECT, env=env)
sys.exit(rc)
