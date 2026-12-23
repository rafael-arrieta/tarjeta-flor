// Sube la versión ?v=N en todos los HTML para forzar que el navegador baje CSS/JS/imágenes/JSON nuevos.
// Uso: node scripts/bump-version.js      -> v actual + 1
//      node scripts/bump-version.js 7    -> fija v=7
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const skip = new Set(["node_modules", ".git"]);

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (skip.has(e.name)) return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? htmlFiles(p) : e.name.endsWith(".html") ? [p] : [];
  });
}

const files = htmlFiles(root);
const current = Math.max(0, ...files.flatMap((f) => [...fs.readFileSync(f, "utf8").matchAll(/\?v=(\d+)/g)].map((m) => +m[1])));
const next = process.argv[2] ? parseInt(process.argv[2], 10) : current + 1;

let total = 0;
for (const f of files) {
  const src = fs.readFileSync(f, "utf8");
  let n = 0;
  const out = src.replace(/\?v=\d+/g, () => (n++, "?v=" + next));
  if (n) { fs.writeFileSync(f, out); total += n; console.log(`  ${path.relative(root, f)}  (${n})`); }
}
console.log(`Versión ${current} -> ${next} (${total} referencias)`);
