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
// Fotos sueltas img/proyectos/<slug>.jpg (proyectos sin carpeta)
const sueltas = existsSync(imgRoot)
  ? readdirSync(imgRoot).filter((f) => f.endsWith(".jpg")).map((f) => f.slice(0, -4)).sort() : [];
mkdirSync(join(root, "data"), { recursive: true });
writeFileSync(join(root, "data", "images.js"),
  "// Fotos de cada proyecto. Lo genera scripts/sync-notion.mjs recorriendo img/proyectos/<slug>/\n" +
  "// El primer archivo es la portada; todos forman la galería de la ficha.\n" +
  "window.PROJECT_IMAGES=" + JSON.stringify(images, null, 1) + ";\n" +
  "window.PROJECT_SINGLE=" + JSON.stringify(sueltas) + ";\n");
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
        p["Destacado"]?.checkbox ? 1 : 0, desc, text(p["Slug"]) || slugify(name), p["Imágenes"]?.number ?? 0,
        p["Tipo"]?.select?.name || "", (p["También en"]?.multi_select || []).map((s) => s.name)],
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
  "// Formato de cada fila: [Proyecto, Categoría, Cliente, Rol, Stack, Año, Destacado(1/0), Descripción, Slug, Imágenes, Tipo, También en[]]\n" +
  '// Tipo: "Proyecto de empresa" | "Caso formativo" | "Propuesta a empresa real" | ""\n' +
  "// Fotos en img/proyectos/<slug>/ (01-… es la portada; Imágenes = total de la galería)\n" +
  "// Última sincronización: " + new Date().toLocaleString("es-ES") + "\n" +
  "window.PROJECTS_SYNCED=" + JSON.stringify(new Date().toISOString()) + ";\n" +
  "window.PROJECTS_RAW=[\n" + rows.map((r) => JSON.stringify(r.row)).join(",\n") + "\n];\n";
writeFileSync(dataPath, out);
console.log(`✔ ${rows.length} proyectos guardados en data/projects.js`);

// 3) Contenido fijo (textos, experiencia, formación) desde las bases inline de la página NOTION_CONTENT_PAGE_ID
// Si falta el ID o Notion falla, se avisa y NO se toca data/content.js
await (async () => {
  const pageId = process.env.NOTION_CONTENT_PAGE_ID;
  if (!pageId) {
    console.warn("⚠ Falta NOTION_CONTENT_PAGE_ID en .env: no se actualiza data/content.js");
    return;
  }
  const api = async (path, opts = {}) => {
    const res = await fetch(`https://api.notion.com/v1/${path}`, {
      ...opts,
      headers: { Authorization: `Bearer ${NOTION_TOKEN}`, "Notion-Version": "2022-06-28", "Content-Type": "application/json" },
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    return res.json();
  };
  // Valor de cualquier tipo de propiedad como texto
  const val = (p) => {
    if (!p) return "";
    switch (p.type) {
      case "title": case "rich_text": return (p[p.type] || []).map((t) => t.plain_text).join("").trim();
      case "select": return p.select?.name || "";
      case "status": return p.status?.name || "";
      case "multi_select": return p.multi_select.map((s) => s.name).join(", ");
      case "number": return p.number ?? "";
      case "formula": return p.formula?.string ?? p.formula?.number ?? "";
      default: return "";
    }
  };
  const num = (p) => (typeof p?.number === "number" ? p.number : Infinity);
  try {
    // Bases inline de la página, localizadas por título
    const dbs = {};
    let cur;
    do {
      const r = await api(`blocks/${pageId}/children?page_size=100${cur ? "&start_cursor=" + cur : ""}`);
      for (const b of r.results) if (b.type === "child_database") dbs[b.child_database.title.trim()] = b.id;
      cur = r.has_more ? r.next_cursor : undefined;
    } while (cur);
    const rowsOf = async (title) => {
      if (!dbs[title]) throw new Error(`No encuentro la base "${title}" en la página`);
      const out = [];
      let c;
      do {
        const r = await api(`databases/${dbs[title]}/query`, {
          method: "POST",
          body: JSON.stringify({ filter: { property: "Publicado", checkbox: { equals: true } }, ...(c ? { start_cursor: c } : {}) }),
        });
        out.push(...r.results.map((pg) => pg.properties));
        c = r.has_more ? r.next_cursor : undefined;
      } while (c);
      return out.sort((a, b) => num(a["Orden"]) - num(b["Orden"])); // sort estable: empates conservan el orden de Notion
    };

    const [webRows, expRows, formRows] = await Promise.all([rowsOf("Textos web"), rowsOf("Experiencia"), rowsOf("Formación")]);

    const textos = {}, titulos = {}, cifras = [];
    for (const p of webRows) {
      const key = val(p["Clave"]), texto = val(p["Texto"]), titulo = val(p["Título"]);
      if (!key) continue;
      if (key.startsWith("cifra.")) { cifras.push({ valor: titulo, texto }); continue; }
      if (key in textos) continue; // clave repetida: gana la primera publicada
      textos[key] = texto;
      if (/^(aporto|trabajo)\.\d+$/.test(key)) titulos[key] = titulo;
    }
    const experiencia = expRows.map((p) => ({
      puesto: val(p["Puesto"]), empresa: val(p["Empresa"]), lugar: val(p["Lugar"]), periodo: val(p["Periodo"]),
      logros: String(val(p["Logros"])).split(/\r?\n/).map((l) => l.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean),
    })).filter((e) => e.puesto);
    const GRUPOS = ["IA y automatización", "Marketing digital y analítica", "Producto y metodologías", "Diseño · UX y desarrollo", "Estudios base", "Certificación"];
    const formacion = Object.fromEntries(GRUPOS.map((g) => [g, []]));
    for (const p of formRows) {
      const tipo = val(p["Tipo"]), titulo = val(p["Título"]);
      if (!titulo) continue;
      if (!GRUPOS.includes(tipo)) console.warn(`⚠ Formación "${titulo}": Tipo no reconocido ("${tipo}")`);
      (formacion[tipo] ||= []).push({ titulo, centro: val(p["Centro"]), anio: String(val(p["Año"])), horas: String(val(p["Horas"])), estado: val(p["Estado"]), detalle: val(p["Detalle"]) });
    }

    const content = { sincronizado: new Date().toISOString(), textos, titulos, cifras, experiencia, formacion };
    writeFileSync(join(root, "data", "content.js"),
      "// Contenido fijo de la web. Lo genera scripts/sync-notion.mjs desde las bases \"Textos web\", \"Experiencia\" y \"Formación\" de Notion.\n" +
      "// Última sincronización: " + new Date().toLocaleString("es-ES") + "\n" +
      "window.CONTENT=" + JSON.stringify(content, null, 1) + ";\n");
    const nForm = Object.values(formacion).reduce((n, l) => n + l.length, 0);
    console.log(`✔ Contenido guardado en data/content.js (${Object.keys(textos).length} textos, ${cifras.length} cifras, ${experiencia.length} puestos, ${nForm} formaciones)`);
  } catch (e) {
    console.warn("⚠ No se pudo actualizar data/content.js (se conserva el anterior):", e.message);
  }
})();
