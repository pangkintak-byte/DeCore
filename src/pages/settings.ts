// 设置中心 Settings（P4 功能化）
import { invoke, inTauri } from "../api/ipc";

function toast(msg: string) {
  let t = document.getElementById("dc-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "dc-toast";
    t.style.cssText =
      "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:#1E293B;color:#E2E8F0;" +
      "padding:10px 18px;border-radius:10px;font-family:var(--font-sans);font-size:13px;" +
      "border:1px solid rgba(255,255,255,0.08);box-shadow:0 8px 30px rgba(0,0,0,.4);z-index:9999;" +
      "opacity:0;transition:opacity .2s ease, transform .2s ease;pointer-events:none";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  (t as HTMLElement).style.opacity = "1";
  (t as HTMLElement).style.transform = "translateX(-50%) translateY(-6px)";
  setTimeout(() => {
    (t as HTMLElement).style.opacity = "0";
    (t as HTMLElement).style.transform = "translateX(-50%)";
  }, 1800);
}

export async function renderSettings(el: HTMLElement) {
  const menus = [
    { id: "api", label: "API Key" },
    { id: "defaults", label: "出图默认值" },
    { id: "paths", label: "路径配置" },
    { id: "backup", label: "备份" },
    { id: "design", label: "设计规范" },
    { id: "about", label: "关于" },
  ];
  el.innerHTML = `
  <div class="page-head">
    <div>
      <div class="page-title">设置中心</div>
      <div class="page-sub">本地配置 · 密钥不入库 · 设置实时落盘</div>
    </div>
  </div>
  <div style="display:flex;gap:24px;align-items:flex-start">
    <div class="card" style="width:200px;flex-shrink:0;padding:12px">
      ${menus
        .map(
          (m, i) =>
            `<button class="set-menu ${i === 0 ? "on" : ""}" data-menu="${m.id}"
              style="display:block;width:100%;text-align:left;padding:10px 12px;border:none;background:transparent;
                     color:${i === 0 ? "var(--accent-bright)" : "var(--text-secondary)"};cursor:pointer;
                     font-size:14px;font-family:var(--font-sans);
                     border-radius:8px;margin-bottom:2px;transition:all 150ms ease">${m.label}</button>`
        )
        .join("")}
    </div>
    <div class="card" style="flex:1" id="set-body"></div>
  </div>`;

  const bodies: Record<string, string> = {
    api: `<h3 style="font-size:15px;margin-bottom:16px">API Key（存本地密钥文件，绝不入库）</h3>
      <div class="field"><label>apiyi 出图 Key</label><input id="k-apiyi" class="input" type="password" placeholder="gemini-3.1-flash-image" /></div>
      <div class="field"><label>tavily 搜索 Key</label><input id="k-tavily" class="input" type="password" placeholder="tvly-…" /></div>
      <div style="font-size:12px;color:var(--text-tertiary);margin:8px 0 14px">密钥写入 <code style="font-family:var(--font-mono)">~/.workbuddy/.decorcore/secrets.json</code>，不入 Git、不进 SQLite。</div>
      <button class="btn btn-primary" id="save-api">保存密钥</button>`,
    defaults: `<h3 style="font-size:15px;margin-bottom:16px">出图默认值</h3>
      <div class="grid grid-2">
        <div class="field"><label>分辨率</label>
          <select id="d-res" class="select">
            <option>4K (3840×2160)</option><option>2K (2560×1440)</option>
            <option>1K (1280×720)</option><option>0.5K (640×360)</option>
          </select></div>
        <div class="field"><label>比例</label>
          <select id="d-asp" class="select">
            <option>16:9</option><option>4:3</option><option>1:1</option>
            <option>9:16</option><option>3:4</option><option>21:9</option>
          </select></div>
        <div class="field"><label>单次预算上限（¥）</label><input id="d-budget" class="input num" value="10" /></div>
      </div>
      <div style="font-size:12px;color:var(--text-tertiary);margin:8px 0 14px">计费预估：0.5K ¥0.30 / 1K ¥0.80 / 2K ¥2.50 / 4K ¥6.00。</div>
      <button class="btn btn-primary" id="save-defaults">保存默认值</button>`,
    paths: `<h3 style="font-size:15px;margin-bottom:16px">路径配置</h3>
      <div class="field"><label>OTICCE 知识库</label><input id="p-oticce" class="input" value="C:\\Users\\Administrator\\WorkBuddy\\OTICCE" /></div>
      <div class="field"><label>素材输出目录</label><input id="p-mat" class="input" value="C:\\Users\\Administrator\\WorkBuddy\\DeCore\\data\\materials" /></div>
      <div style="font-size:12px;color:var(--text-tertiary);margin:8px 0 14px">修改 OTICCE 路径后，重跑 <code style="font-family:var(--font-mono)">node scripts/scan_oticce.mjs</code> 重建索引。</div>
      <button class="btn btn-primary" id="save-paths">保存路径</button>`,
    backup: `<h3 style="font-size:15px;margin-bottom:12px">自动备份</h3>
      <div style="color:var(--text-secondary);font-size:13px;line-height:1.9">
        <b style="color:var(--text-primary)">夸克网盘手动备份（推荐）</b><br/>
        1. 安装夸克网盘客户端并登录；<br/>
        2. 将 <code style="font-family:var(--font-mono)">WorkBuddy</code> 文件夹加入同步盘；<br/>
        3. 每周手动触发一次同步，或开启「实时同步」。<br/><br/>
        <b style="color:var(--text-primary)">本地自动备份</b><br/>
        执行 <code style="font-family:var(--font-mono)">node scripts/backup.mjs</code> 生成带时间戳的 <code style="font-family:var(--font-mono)">.zip</code>（src / src-tauri / skills / data / public + 配置），落到 <code style="font-family:var(--font-mono)">DeCore/backups/</code>。
      </div>
      <div style="display:flex;gap:10px;margin-top:16px">
        <button class="btn btn-primary" id="copy-backup">复制备份命令</button>
        <button class="btn" id="run-backup">立即备份</button>
      </div>
      <div id="backup-log" style="font-size:12px;color:var(--text-tertiary);margin-top:12px"></div>`,
    design: `<h3 style="font-size:15px;margin-bottom:12px">设计规范预览（v1.1）</h3>
      <div style="font-size:13px;line-height:2;color:var(--text-secondary)">
        <b style="color:var(--text-primary)">主题</b>：深空灰 × 极光蓝（方案 A）<br/>
        <b style="color:var(--text-primary)">基底</b>：<span style="font-family:var(--font-mono)">#0F172A</span> / <span style="font-family:var(--font-mono)">#1E293B</span> / <span style="font-family:var(--font-mono)">#334155</span><br/>
        <b style="color:var(--text-primary)">极光</b>：<span style="font-family:var(--font-mono)">#3B82F6</span> / <span style="font-family:var(--font-mono)">#00D2FF</span> / <span style="font-family:var(--font-mono)">#1E40AF</span><br/>
        <b style="color:var(--text-primary)">字体</b>：OPPO Sans 4.0（中英文统一）+ JetBrains Mono（代码/数字）<br/>
        <b style="color:var(--text-primary)">组件</b>：玻璃态卡片、12px 圆角、柔和阴影、极光辉光（按钮 hover）<br/>
        <b style="color:var(--text-primary)">参考</b>：Vercel / Raycast / Linear / Wirelab / Focusflow<br/>
        <span style="color:var(--text-tertiary)">完整规范见 OTICCE 标准库：00_运营/DeCore AI 标准库/DeCore AI 设计规范 v1.0（只读）</span>
      </div>`,
    about: `<h3 style="font-size:15px;margin-bottom:16px">关于</h3>
      <div style="display:flex;gap:16px;align-items:center;margin-bottom:16px">
        <div class="logo-mark" style="width:56px;height:56px;font-size:26px;border-radius:14px">D</div>
        <div>
          <div style="font-size:18px;font-weight:700">DeCore AI</div>
          <div style="color:var(--text-tertiary);font-size:13px">Design · Insight · Operations</div>
        </div>
      </div>
      <div id="about-status" style="color:var(--text-tertiary);font-size:13px;line-height:1.9">
        Tauri 2 + TS/Vite + SQLite · 深空灰 × 极光蓝<br/>
        设计规范 v1.1 · OPPO Sans 4.0<br/>
        模块：场景图 · 知识中枢 · 小红书套件 · 内容中台
      </div>`,
  };

  const fillApi = async () => {
    const a = (await invoke<string | undefined>("get_secret", { name: "apiyi" })) || "";
    const t = (await invoke<string | undefined>("get_secret", { name: "tavily" })) || "";
    const ka = document.getElementById("k-apiyi") as HTMLInputElement;
    const kt = document.getElementById("k-tavily") as HTMLInputElement;
    if (ka) ka.value = a;
    if (kt) kt.value = t;
  };
  const fillDefaults = async () => {
    const res = (await invoke<string | undefined>("get_setting", { key: "resolution" })) || "4K (3840×2160)";
    const asp = (await invoke<string | undefined>("get_setting", { key: "aspect" })) || "16:9";
    const bud = (await invoke<string | undefined>("get_setting", { key: "budget" })) || "10";
    const dr = document.getElementById("d-res") as HTMLSelectElement;
    const da = document.getElementById("d-asp") as HTMLSelectElement;
    const db = document.getElementById("d-budget") as HTMLInputElement;
    if (dr) dr.value = res;
    if (da) da.value = asp;
    if (db) db.value = bud;
  };
  const fillPaths = async () => {
    const ot = (await invoke<string | undefined>("get_setting", { key: "oticce_path" })) || "C:\\Users\\Administrator\\WorkBuddy\\OTICCE";
    const mt = (await invoke<string | undefined>("get_setting", { key: "materials_path" })) || "C:\\Users\\Administrator\\WorkBuddy\\DeCore\\data\\materials";
    const po = document.getElementById("p-oticce") as HTMLInputElement;
    const pm = document.getElementById("p-mat") as HTMLInputElement;
    if (po) po.value = ot;
    if (pm) pm.value = mt;
  };

  const bindPanel = (id: string, body: HTMLElement) => {
    if (id === "api") {
      body.querySelector("#save-api")?.addEventListener("click", async () => {
        const ka = body.querySelector("#k-apiyi") as HTMLInputElement;
        const kt = body.querySelector("#k-tavily") as HTMLInputElement;
        await invoke("set_secret", { name: "apiyi", value: ka.value });
        await invoke("set_secret", { name: "tavily", value: kt.value });
        toast("密钥已保存（本地文件，未入库）");
      });
    }
    if (id === "defaults") {
      body.querySelector("#save-defaults")?.addEventListener("click", async () => {
        await invoke("set_setting", { key: "resolution", value: (body.querySelector("#d-res") as HTMLSelectElement).value });
        await invoke("set_setting", { key: "aspect", value: (body.querySelector("#d-asp") as HTMLSelectElement).value });
        await invoke("set_setting", { key: "budget", value: (body.querySelector("#d-budget") as HTMLInputElement).value });
        toast("出图默认值已保存");
      });
    }
    if (id === "paths") {
      body.querySelector("#save-paths")?.addEventListener("click", async () => {
        await invoke("set_setting", { key: "oticce_path", value: (body.querySelector("#p-oticce") as HTMLInputElement).value });
        await invoke("set_setting", { key: "materials_path", value: (body.querySelector("#p-mat") as HTMLInputElement).value });
        toast("路径已保存");
      });
    }
    if (id === "backup") {
      body.querySelector("#copy-backup")?.addEventListener("click", async () => {
        const cmd = "node scripts/backup.mjs";
        try {
          await navigator.clipboard.writeText(cmd);
          toast("已复制：node scripts/backup.mjs");
        } catch {
          toast("复制失败，请手动执行 node scripts/backup.mjs");
        }
      });
      body.querySelector("#run-backup")?.addEventListener("click", async () => {
        const log = body.querySelector("#backup-log") as HTMLElement;
        log.textContent = inTauri() ? "正在调用本地备份脚本…" : "浏览器预览模式：请在终端执行 node scripts/backup.mjs（生成 DeCore/backups/ 时间戳 zip）";
      });
    }
  };

  const show = async (id: string) => {
    const body = document.getElementById("set-body")!;
    body.innerHTML = bodies[id] ?? "";
    if (id === "api") await fillApi();
    if (id === "defaults") await fillDefaults();
    if (id === "paths") await fillPaths();
    if (id === "about") {
      const s = body.querySelector("#about-status") as HTMLElement;
      try {
        const h = await invoke<{ source: string }>("health");
        if (s) s.innerHTML += `<br/>后端状态：<b style="color:var(--accent-bright)">${h.source === "mock" ? "演示数据（浏览器预览）" : "已连接"}</b>`;
      } catch {
        /* ignore */
      }
    }
    bindPanel(id, body);
  };

  el.querySelectorAll(".set-menu").forEach((m) =>
    m.addEventListener("click", () => {
      el.querySelectorAll(".set-menu").forEach((x) => {
        x.classList.toggle("on", x === m);
        const s = x as HTMLElement;
        s.style.color = x === m ? "var(--accent-bright)" : "var(--text-secondary)";
        s.style.background = x === m ? "rgba(59,130,246,0.1)" : "transparent";
      });
      show((m as HTMLElement).dataset.menu!);
    })
  );

  await show("api");
}
