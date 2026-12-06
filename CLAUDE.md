# Portfolio Elena Reifs: instrucciones para Claude

Web estática de una página (HTML + CSS + JS, sin frameworks). Idioma del contenido: español.
Se prueba en local con Servez y se publica en GitHub Pages. No añadas dependencias ni build.

## Estructura
- `index.html`: secciones en este orden: hero, sobre mí, lo que aporto, cifras, cómo trabajo, proyectos, experiencia/formación, contacto, pie.
- `css/styles.css`: todos los estilos. Organizado en bloques numerados (1. Variables … 12. Contacto).
- `js/main.js`: filtros, buscador, fichas de proyecto. `js/config.js`: URL de la función de Supabase.
- `data/projects.js`: proyectos (generado desde Notion; no editar a mano salvo para pruebas).
- `img/elena.jpg`, `img/proyecto.jpg`: fotos de la portada. `img/proyectos/<slug>.jpg`: foto de cada proyecto
  (slug = nombre en minúsculas, sin tildes, con guiones; p. ej. `restaurante-aitxiar.jpg`).

## Sistema visual (estilo editorial "port / FOLIO.")
Respeta siempre estas reglas al crear o cambiar cualquier sección:

**Tipografía**: solo Montserrat (Google Fonts), pesos 300, 400, 600, 700 y 800.
- Títulos de sección en dos niveles: palabra fina en minúscula (300) encima y palabra en MAYÚSCULA (800) debajo.
  Marcado: `<h2 class="dt"><span>sobre</span>MÍ</h2>`. Debajo, una frase corta en negrita con `<p class="kicker">`.
- Portada: mismo patrón a gran tamaño (`<h1><span>elena</span>REIFS.</h1>`).
- Texto corrido: 15px, gris (`var(--soft)`), líneas de máximo ~60 caracteres.
- Etiquetas, botones y menú: 11–12px, MAYÚSCULAS, peso 600, `letter-spacing:.06–.1em`.

**Color**: blanco y negro con grises. Nada de colores de acento salvo el punto verde de "Disponible".
- `--bg` blanco, `--ink` #111, `--soft` #6b6b6b, `--block` #efefef (bloques detrás de fotos), `--block2` gris cálido.
- Modo oscuro ya definido con `light-dark()`: usa siempre las variables, nunca colores fijos.

**Composición**
- Mucho espacio en blanco: secciones con `.band` (padding 56–120px).
- Maquetación asimétrica a dos columnas; un bloque gris claro (`var(--block)`) detrás o al lado de las fotos.
- Fotos rectas, sin bordes redondeados ni sombras difusas. Una foto pequeña puede solaparse sobre otra con un marco blanco.
- Listas numeradas con `01, 02, 03` en negrita (clases `.nlist` y `.steps`).
- Botones rectangulares: negro relleno (`.btn.p`) o contorno negro (`.btn.g`).
- Separadores: líneas finas de 1px (`var(--line)`).

**Accesibilidad (obligatorio)**: contraste AA, foco visible, objetivos táctiles de 40px o más, `alt` en las imágenes
con contenido, respeta `prefers-reduced-motion`. Debe verse bien a 390px de ancho sin scroll horizontal.

## Al trabajar
- Cambios pequeños y en el archivo que toca; no reescribas archivos enteros sin necesidad.
- No inventes resultados, cifras ni clientes: el contenido sale del CV y de Notion.
- Nunca escribas tokens ni claves en el código. El token de Notion vive en Supabase (o en `.env`, que no se sube).
