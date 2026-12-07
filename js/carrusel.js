// Galería de la ficha de proyecto: imagen grande, miniaturas, flechas y teclado (sin dependencias)
// Las fotos salen de data/images.js (carpeta img/proyectos/<slug>/). Si un proyecto no tiene carpeta,
// main.js muestra su imagen suelta o la composición gris. Respaldo manual: GAL.
{
const GAL={};
const slug=t=>t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fromFolder=(title,s)=>{const l=(window.PROJECT_IMAGES||{})[s];
return l&&l.length?l.map(f=>["img/proyectos/"+s+"/"+encodeURIComponent(f),title+", "+f.replace(/^\d+[-_]\s*/,"").replace(/\.[^.]+$/,"").replace(/[-_]+/g," ")]):null};
window.carrusel=(title,s)=>{s=s||slug(title);const g=fromFolder(title,s)||GAL[s];if(!g)return "";
const many=g.length>1;
return `<div class="gal" role="group" aria-roledescription="galería" aria-label="Imágenes del proyecto" data-n="${g.length}" data-i="0">
<div class="gal-stage"><img class="gal-main" src="${g[0][0]}" alt="${esc(g[0][1])}">${many?`<button type="button" class="gal-b prev" data-d="-1" aria-label="Imagen anterior">←</button><button type="button" class="gal-b next" data-d="1" aria-label="Imagen siguiente">→</button>`:""}</div>
${many?`<div class="gal-bar"><span class="gal-n" aria-live="polite">1 / ${g.length}</span></div><div class="gal-th">${g.map((x,i)=>`<button type="button" class="gal-t" data-i="${i}" aria-label="Ver imagen ${i+1}: ${esc(x[1])}" aria-current="${i===0}"><img src="${x[0]}" alt="${esc(x[1])}" loading="lazy"></button>`).join("")}</div>`:""}
<script type="application/json" class="gal-data">${JSON.stringify(g).replace(/</g,"\\u003c")}<\/script></div>`};
const dart=document.getElementById("dart"),dlg=document.getElementById("dlg");
if(dart){
const go=(gal,i)=>{const g=JSON.parse(gal.querySelector(".gal-data").textContent),n=g.length;i=(i+n)%n;gal.dataset.i=i;
const m=gal.querySelector(".gal-main");m.src=g[i][0];m.alt=g[i][1];
gal.querySelector(".gal-n").textContent=(i+1)+" / "+n;
gal.querySelectorAll(".gal-t").forEach((t,k)=>{t.setAttribute("aria-current",k===i);if(k===i)t.scrollIntoView({block:"nearest",inline:"nearest"})})};
dart.addEventListener("click",e=>{const gal=e.target.closest(".gal");if(!gal)return;
const b=e.target.closest(".gal-b"),t=e.target.closest(".gal-t");
if(b)go(gal,+gal.dataset.i+ +b.dataset.d);else if(t)go(gal,+t.dataset.i)});
// Teclado: ← → cambian de imagen mientras la ficha está abierta (Esc la cierra de forma nativa)
dlg.addEventListener("keydown",e=>{if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;
const gal=dart.querySelector(".gal");if(!gal||+gal.dataset.n<2)return;
e.preventDefault();go(gal,+gal.dataset.i+(e.key==="ArrowRight"?1:-1))})}
}
