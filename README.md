# Portfolio Elena Reifs

Web de una sola página: HTML, CSS y JavaScript sin frameworks ni dependencias.

## Estructura

```
portfolio-elena-reifs/
├── index.html            Estructura y textos de todas las secciones
├── css/styles.css        Estilos (colores en :root, modo claro y oscuro)
├── js/main.js            Filtros, buscador, fichas de proyecto y copiar email
├── js/config.js          URL de tu función de Supabase
├── data/projects.js      Lista de proyectos (se genera desde Notion)
├── scripts/sync-notion.mjs   Script que descarga los proyectos de Notion (opción local)
├── supabase/functions/notion-projects/index.ts   Función que lee Notion con el token guardado en Supabase
├── img/                  elena.jpg y proyecto.jpg (portada); img/proyectos/<slug>.jpg (fichas)
├── CLAUDE.md             Guía de estilo e instrucciones para Claude en VS Code
├── .env.example          Plantilla para tu clave de Notion
└── .gitignore
```

## Verla en local con Servez

1. Abre Servez y elige esta carpeta.
2. Pulsa Start y abre la dirección que te muestra (por ejemplo http://localhost:8080).
3. Edita en VS Code, guarda y recarga el navegador.

## Conectar con Notion a través de Supabase (recomendado)

La web nunca ve tu token de Notion: lo guarda Supabase como secreto y una función
(Edge Function) consulta Notion y devuelve los proyectos en JSON.

1. Crea un proyecto en https://supabase.com y anota su "Project ref".
2. Crea la integración de Notion y conéctala a la página "Portfolio Elena Reifs" (pasos 1 y 2 de la sección siguiente).
3. Instala la CLI y vincula el proyecto, desde esta carpeta:
   `npx supabase login` y luego `npx supabase link --project-ref TU_REF`
4. Guarda los secretos (o hazlo en el Dashboard → Edge Functions → Secrets):
   `npx supabase secrets set NOTION_TOKEN=ntn_xxx NOTION_DATABASE_ID=3c8a0e442e5281e7a01ad135b440a921`
5. Despliega la función como pública (solo lee datos que ya son públicos en tu portfolio):
   `npx supabase functions deploy notion-projects --no-verify-jwt`
6. Copia la URL que te da (https://TU_REF.supabase.co/functions/v1/notion-projects)
   y pégala en `js/config.js`.

La web enseña primero la copia de `data/projects.js` y la sustituye en cuanto llegan los datos de Notion.
Si Supabase falla, se queda con la copia local.

## Sincronizar con Notion (opción local, sin Supabase)

1. En https://www.notion.so/profile/integrations crea una integración interna y copia su token.
2. En Notion, abre la página "Portfolio Elena Reifs" → menú ··· → Conexiones → añade tu integración.
   Sin este paso la API no ve la base de datos.
3. Copia `.env.example` como `.env` y pega el token.
4. En la terminal de VS Code, dentro de esta carpeta: `node scripts/sync-notion.mjs` (necesita Node 18 o superior).
5. Recarga la web: los proyectos ya salen de Notion.

Notas:
- Las fichas sin "Categoría" en Notion no se publican (sirve para borradores, como ComfyUI).
- Si añades en Notion una propiedad de texto llamada **Descripción**, el script la usará.
  Mientras no exista, conserva las descripciones que ya hay en `data/projects.js`.
- Colores de categoría y nombres de filtro: objeto `CATS` al principio de `js/main.js`.

## Pendiente

- Descripciones reales para Bar Geltoki, Heredad de Bacaicoa, Oñabike, Global Vertical, Restaurante Armiñe y DFB Identidad.
- Centro y año del curso "Especialista en Inteligencia Artificial".
- Fotos de proyectos en `img/` y CV como `cv.pdf` con su botón de descarga.

## Publicar

Servez solo funciona en tu ordenador. Para compartir la web, sube la carpeta a Netlify Drop
(https://app.netlify.com/drop) o a GitHub Pages. No subas el archivo `.env`.
