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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const token = Deno.env.get("NOTION_TOKEN");
  const db = Deno.env.get("NOTION_DATABASE_ID");
  if (!token || !db) {
    return Response.json({ error: "Faltan secretos NOTION_TOKEN o NOTION_DATABASE_ID" }, { status: 500, headers: cors });
  }

  const rows: unknown[] = [];
  let cursor: string | undefined;
  do {
    const res = await fetch(`https://api.notion.com/v1/databases/${db}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(cursor ? { start_cursor: cursor } : {}),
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
      rows.push([name, cat, text(p["Cliente"]), text(p["Rol"]), text(p["Stack"]), text(p["Año"]),
        p["Destacado"]?.checkbox ? 1 : 0, text(p["Descripción"])]);
    }
    cursor = json.has_more ? json.next_cursor : undefined;
  } while (cursor);

  return Response.json(rows, {
    headers: { ...cors, "Cache-Control": "public, max-age=300" }, // 5 min de caché
  });
});
