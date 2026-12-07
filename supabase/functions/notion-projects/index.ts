// Supabase Edge Function: lee la base "Projects" de Notion y devuelve los proyectos en JSON.
// El token de Notion vive como secreto en Supabase: nunca llega al navegador.
// Secretos necesarios: NOTION_TOKEN y NOTION_DATABASE_ID  (supabase secrets set ...)

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

const text = (p: any) =>
  ((p?.rich_text ?? p?.title ?? []) as any[]).map((t) => t.plain_text).join("").trim();

const slugify = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const token = Deno.env.get("NOTION_TOKEN");
  const db = Deno.env.get("NOTION_DATABASE_ID");
  if (!token || !db) {
    return Response.json({ error: "Faltan secretos NOTION_TOKEN o NOTION_DATABASE_ID" }, { status: 500, headers: cors });
  }

  const rows: { order: number | null; n: number; row: unknown[] }[] = [];
  let cursor: string | undefined;
  do {
    const res = await fetch(`https://api.notion.com/v1/databases/${db}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ filter: { property: "Publicado", checkbox: { equals: true } },
        ...(cursor ? { start_cursor: cursor } : {}) }),
    });
    if (!res.ok) {
      return Response.json({ error: "Notion respondió " + res.status }, { status: 502, headers: cors });
    }
    const json = await res.json();
    for (const page of json.results) {
      const p = page.properties;
      const name = text(p["Proyecto"]);
      const cat = p["Categoría"]?.select?.name;
      if (!name || !cat) continue; // fichas sin categoría = borradores
      const order = p["Orden"]?.number;
      rows.push({
        order: typeof order === "number" ? order : null,
        n: rows.length,
        // Descripción vacía: el navegador conserva la de data/projects.js
        row: [name, cat, text(p["Cliente"]), text(p["Rol"]), text(p["Stack"]), text(p["Año"]),
          p["Destacado"]?.checkbox ? 1 : 0, text(p["Descripción"]),
          text(p["Slug"]) || slugify(name), p["Imágenes"]?.number ?? 0,
          p["Tipo"]?.select?.name || "", (p["También en"]?.multi_select ?? []).map((s: any) => s.name)],
      });
    }
    cursor = json.has_more ? json.next_cursor : undefined;
  } while (cursor);

  // Primero con número en Orden (menor a mayor), luego Destacados y luego el resto
  rows.sort((a, b) => {
    if ((a.order !== null) !== (b.order !== null)) return a.order !== null ? -1 : 1;
    if (a.order !== null && a.order !== b.order) return a.order! - b.order!;
    return ((b.row[6] as number) - (a.row[6] as number)) || (a.n - b.n);
  });

  return Response.json(rows.map((r) => r.row), {
    headers: { ...cors, "Cache-Control": "public, max-age=300" }, // 5 min de caché
  });
});
