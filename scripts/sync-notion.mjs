// Sincroniza la base de datos "Projects" de Notion con data/projects.js
// Uso:  node scripts/sync-notion.mjs   (Node 18 o superior; sin dependencias)
// Necesita un archivo .env con NOTION_TOKEN y NOTION_DATABASE_ID (ver .env.example)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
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
    body: JSON.stringify(cursor ? { start_cursor: cursor } : {}),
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
    rows.push([name, cat, text(p["Cliente"]), text(p["Rol"]), text(p["Stack"]), text(p["Año"]),
      p["Destacado"]?.checkbox ? 1 : 0, desc]);
  }
  cursor = json.has_more ? json.next_cursor : undefined;
} while (cursor);

const out =
  '// Proyectos del portfolio. Lo genera scripts/sync-notion.mjs desde la base "Projects" de Notion.\n' +
  "// Formato de cada fila: [Proyecto, Categoría, Cliente, Rol, Stack, Año, Destacado(1/0), Descripción]\n" +
  "// Última sincronización: " + new Date().toLocaleString("es-ES") + "\n" +
  "window.PROJECTS_RAW=[\n" + rows.map((r) => JSON.stringify(r)).join(",\n") + "\n];\n";
writeFileSync(dataPath, out);
console.log(`✔ ${rows.length} proyectos guardados en data/projects.js`);
