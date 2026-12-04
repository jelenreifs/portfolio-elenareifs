// Sincroniza la base de datos "Projects" de Notion con data/projects.js
// Uso:  node scripts/sync-notion.mjs   (Node 18 o superior; sin dependencias)
// Necesita un archivo .env con NOTION_TOKEN y NOTION_DATABASE_ID (ver .env.example)
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = join(root, ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
// 1) Galerías: recorre img/proyectos/<slug>/ y genera data/images.js (se hace siempre, aunque falle Notion)
const imgRoot = join(root, "img", "proyectos");
const images = {};
if (existsSync(imgRoot)) {
  for (const d of readdirSync(imgRoot, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const files = readdirSync(join(imgRoot, d.name))
      .filter((f) => /^\d{2}-.+\.(webp|jpe?g|png)$/i.test(f))
      .sort((a, b) => a.localeCompare(b, "en"));
    if (files.length) images[d.name] = files;
  }
}
mkdirSync(join(root, "data"), { recursive: true });
writeFileSync(join(root, "data", "images.js"),
  "// Fotos de cada proyecto. Lo genera scripts/sync-notion.mjs recorriendo img/proyectos/<slug>/\n" +
  "// El primer archivo es la portada; todos forman la galería de la ficha.\n" +
  "window.PROJECT_IMAGES=" + JSON.stringify(images, null, 1) + ";\n");
const nImgs = Object.values(images).reduce((n, l) => n + l.length, 0);
console.log(`✔ ${Object.keys(images).length} carpetas con ${nImgs} imágenes en data/images.js`);

// 2) Proyectos desde Notion
const { NOTION_TOKEN, NOTION_DATABASE_ID } = process.env;
if (!NOTION_TOKEN || !NOTION_DATABASE_ID) {
  console.error("Falta NOTION_TOKEN o NOTION_DATABASE_ID en .env");
  process.exit(1);
}

// Descripciones actuales: se conservan si la fila de Notion no tiene "Descripción"
const dataPath = join(root, "data", "projects.js");
const previous = {};
if (existsSync(dataPath)) {
  const sandbox = { window: {} };
  new Function("window", readFileSync(dataPath, "utf8"))(sandbox.window);
  for (const row of sandbox.window.PROJECTS_RAW || []) previous[row[0]] = row[7];
}

const text = (p) => (p?.rich_text || p?.title || []).map((t) => t.plain_text).join("").trim();
const slugify = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const rows = [];
let cursor;
do {
  const res = await fetch(`https://api.notion.com/v1/databases/${NOTION_DATABASE_ID}/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${NOTION_TOKEN}`,
      "Notion-Version": "2022-06-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ filter: { property: "Publicado", checkbox: { equals: true } },
      ...(cursor ? { start_cursor: cursor } : {}) }),
  });
  if (!res.ok) {
    console.error("Error de Notion:", res.status, await res.text());
    process.exit(1);
  }
  const json = await res.json();
  for (const page of json.results) {
    const p = page.properties;
    const name = text(p["Proyecto"]);
    const cat = p["Categoría"]?.select?.name;
    if (!name || !cat) continue; // fichas sin categoría (borradores) no se publican
    const desc = text(p["Descripción"]) || previous[name] || "";
    const order = p["Orden"]?.number;
    rows.push({
      order: typeof order === "number" ? order : null,
      n: rows.length,
      row: [name, cat, text(p["Cliente"]), text(p["Rol"]), text(p["Stack"]), text(p["Año"]),
        p["Destacado"]?.checkbox ? 1 : 0, desc, text(p["Slug"]) || slugify(name), p["Imágenes"]?.number ?? 0],
    });
  }
  cursor = json.has_more ? json.next_cursor : undefined;
} while (cursor);

// Primero los que tienen número en Orden (menor a mayor), luego Destacados y luego el resto
rows.sort((a, b) => {
  if ((a.order !== null) !== (b.order !== null)) return a.order !== null ? -1 : 1;
  if (a.order !== null && a.order !== b.order) return a.order - b.order;
  return (b.row[6] - a.row[6]) || (a.n - b.n);
});

const out =
  '// Proyectos del portfolio. Lo genera scripts/sync-notion.mjs desde la base "Projects" de Notion.\n' +
  "// Formato de cada fila: [Proyecto, Categoría, Cliente, Rol, Stack, Año, Destacado(1/0), Descripción, Slug, Imágenes]\n" +
  "// Fotos en img/proyectos/<slug>/ (01-… es la portada; Imágenes = total de la galería)\n" +
  "// Última sincronización: " + new Date().toLocaleString("es-ES") + "\n" +
  "window.PROJECTS_SYNCED=" + JSON.stringify(new Date().toISOString()) + ";\n" +
  "window.PROJECTS_RAW=[\n" + rows.map((r) => JSON.stringify(r.row)).join(",\n") + "\n];\n";
writeFileSync(dataPath, out);
console.log(`✔ ${rows.length} proyectos guardados en data/projects.js`);
