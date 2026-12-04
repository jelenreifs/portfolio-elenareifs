// Carrusel de imágenes de la ficha de proyecto (sin dependencias, sin autoplay)
// Para añadir galería a otro proyecto: carpeta img/proyectos/<slug>/ y una entrada en GAL.
{
const GAL={
"coowork":[
["img/proyectos/coowork/03_Inicio.png","Panel de inicio de CooWork con el menú lateral de administración y los accesos de reserva"],
["img/proyectos/coowork/02_Login.png","Pantalla de acceso a CooWork"],
["img/proyectos/coowork/01_Responsive.png","CooWork adaptada a ordenador, tableta y móvil"]]};
const slug=t=>t.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Galería desde la carpeta img/proyectos/<slug>/ (lista en data/images.js); si no hay, la de GAL
const fromFolder=(title,s)=>{const l=(window.PROJECT_IMAGES||{})[s];
return l&&l.length?l.map(f=>["img/proyectos/"+s+"/"+encodeURIComponent(f),title+", "+f.replace(/^\d+-/,"").replace(/\.[^.]+$/,"").replace(/-/g," ")]):null};
window.carrusel=(title,s)=>{s=s||slug(title);const g=fromFolder(title,s)||GAL[s];if(!g)return "";
return `<div class="car" role="group" aria-roledescription="carrusel" aria-label="Imágenes del proyecto"><div class="car-track" tabindex="0" aria-label="Imágenes, usa las flechas del teclado">${g.map((x,i)=>`<img src="${x[0]}" alt="${esc(x[1])}" ${i?'loading="lazy"':""}>`).join("")}</div><div class="car-bar"><button type="button" class="car-b" data-d="-1" aria-label="Imagen anterior">←</button><span class="car-n" aria-live="polite">1 / ${g.length}</span><button type="button" class="car-b" data-d="1" aria-label="Imagen siguiente">→</button></div></div>`};
const dart=document.getElementById("dart");
if(dart){
dart.addEventListener("click",e=>{const b=e.target.closest(".car-b");if(!b)return;const t=b.closest(".car").querySelector(".car-track");
t.scrollBy({left:+b.dataset.d*t.clientWidth,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})});
dart.addEventListener("scroll",e=>{const t=e.target;if(!t.classList||!t.classList.contains("car-track"))return;
const n=Math.round(t.scrollLeft/t.clientWidth)+1;t.parentNode.querySelector(".car-n").textContent=n+" / "+t.children.length},true)}
}
