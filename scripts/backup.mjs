// DeCore 自动备份脚本（P4）
// 跨平台纯 Node 实现（无外部依赖）：打包 src / src-tauri / skills / public / scripts /
// 配置 / data 为带时间戳的 .zip，落到 DeCore/backups/。
// 用法：node scripts/backup.mjs   （可选参数：自定义根目录路径）
import fs from "fs";
import path from "path";
import zlib from "zlib";

const root = path.resolve(process.argv[2] || path.join(import.meta.dirname, ".."));
const outDir = path.join(root, "backups");
fs.mkdirSync(outDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
const zipPath = path.join(outDir, `DeCore-${stamp}.zip`);

// 白名单：仅这些顶层项纳入备份；运行时产物排除
const INCLUDES = new Set([
  "src", "src-tauri", "skills", "public", "scripts",
  "README.md", "package.json", "tsconfig.json", "vite.config.ts",
  "index.html", ".gitignore", "data",
]);
const EXCLUDE_DIRS = new Set(["node_modules", "dist", "target", ".git", "backups"]);

function walk(dir, base, acc) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    const rel = path.join(base, e.name).split(path.sep).join("/");
    if (e.isDirectory()) {
      if (EXCLUDE_DIRS.has(e.name)) continue;
      walk(full, rel, acc);
    } else {
      acc.push({ full, rel });
    }
  }
  return acc;
}

function collect(root) {
  const files = [];
  for (const e of fs.readdirSync(root, { withFileTypes: true })) {
    if (EXCLUDE_DIRS.has(e.name) || !INCLUDES.has(e.name)) continue;
    const full = path.join(root, e.name);
    if (e.isDirectory()) walk(full, e.name, files);
    else files.push({ full, rel: e.name });
  }
  return files;
}

// CRC32（标准多项式 0xEDB88320）
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const files = collect(root);
if (files.length === 0) {
  console.error("⚠️ 未找到可备份文件，请确认在 DeCore 根目录运行。");
  process.exit(1);
}

const chunks = [];
const central = [];
let offset = 0;
for (const f of files) {
  const data = fs.readFileSync(f.full);
  const comp = zlib.deflateRawSync(data);
  const crc = crc32(data);
  const nameBuf = Buffer.from(f.rel, "utf8");

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); // local file header sig
  local.writeUInt16LE(20, 4); // version needed
  local.writeUInt16LE(0, 6); // flags
  local.writeUInt16LE(8, 8); // method = deflate
  local.writeUInt16LE(0, 10); // mod time
  local.writeUInt16LE(0, 12); // mod date
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(comp.length, 18); // compressed size
  local.writeUInt32LE(data.length, 22); // uncompressed size
  local.writeUInt16LE(nameBuf.length, 26);
  local.writeUInt16LE(0, 28); // extra len
  chunks.push(local, nameBuf, comp);
  const localOffset = offset;
  offset += local.length + nameBuf.length + comp.length;

  const cen = Buffer.alloc(46);
  cen.writeUInt32LE(0x02014b50, 0); // central dir sig
  cen.writeUInt16LE(20, 4); // version made by
  cen.writeUInt16LE(20, 6); // version needed
  cen.writeUInt16LE(0, 8);
  cen.writeUInt16LE(8, 10); // method
  cen.writeUInt16LE(0, 12);
  cen.writeUInt16LE(0, 14);
  cen.writeUInt32LE(crc, 16);
  cen.writeUInt32LE(comp.length, 20);
  cen.writeUInt32LE(data.length, 24);
  cen.writeUInt16LE(nameBuf.length, 28);
  cen.writeUInt16LE(0, 30); // extra
  cen.writeUInt16LE(0, 32); // comment
  cen.writeUInt16LE(0, 34); // disk #
  cen.writeUInt16LE(0, 36); // internal attr
  cen.writeUInt32LE(0, 38); // external attr
  cen.writeUInt32LE(localOffset, 42);
  central.push(Buffer.concat([cen, nameBuf]));
}

const centralBuf = Buffer.concat(central);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); // end of central dir sig
end.writeUInt16LE(0, 4);
end.writeUInt16LE(0, 6);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(centralBuf.length, 12);
end.writeUInt32LE(offset, 16);
end.writeUInt16LE(0, 20);

fs.writeFileSync(zipPath, Buffer.concat([...chunks, centralBuf, end]));
const sizeMB = (fs.statSync(zipPath).size / 1024 / 1024).toFixed(2);
console.log(`✅ 备份完成：${zipPath}（${files.length} 个文件，${sizeMB} MB）`);
console.log("   夸克网盘手动备份：将 DeCore/backups/ 同步到夸克网盘即可。");
