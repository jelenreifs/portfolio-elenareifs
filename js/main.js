// Lógica del portfolio: filtros, buscador, fichas y copiar email
{
const CATS={"Technical Lead y producto":{c:"#d9d3cb",k:"Technical Lead y producto"},"IA y automatización":{c:"#d6d6de",k:"IA y automatización"},"Marketing digital":{c:"#d3cdc4",k:"Marketing digital"},"UX/UI y accesibilidad":{c:"#e4e4e4",k:"UX/UI y accesibilidad"},"Agile · Research y CX":{c:"#cfd3d6",k:"Agile, research y CX"},"Branding y diseño gráfico":{c:"#e8e2d8",k:"Branding y diseño gráfico"},"Casos formativos y propuestas":{c:"#dedede",k:"Casos formativos y propuestas"}};
// Categoría desconocida: gris por defecto y su nombre tal cual (no rompe la página)
const cat=n=>CATS[n]||{c:"#dcdcdc",k:n||"Otros"};
const slug=t=>t.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const toP=rows=>rows.map(a=>({t:a[0],cat:a[1],cli:a[2],rol:a[3],st:a[4].split(",").map(s=>s.trim()).filter(Boolean),y:a[5],f:a[6],d:a[7],s:a[8]||slug(a[0]),tipo:a[10]||"",extra:a[11]||[]}));
// Un proyecto sale en su categoría y en las marcadas en "También en"
const inCat=(p,k)=>p.cat===k||p.extra.includes(k);
const TIPO_CLS={"Caso formativo":" formativo","Propuesta a empresa real":" propuesta"};
// Copia local (data/projects.js): se muestra al instante y sirve de respaldo
const local=window.PROJECTS_RAW||[];
const localDesc=Object.fromEntries(local.map(r=>[r[0],r[7]]));
let P=toP(local);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ini=t=>t.replace(/[—(].*$/,"").split(/[\s\/&]+/).filter(w=>/^[A-ZÁÉÍÓÚÑ]/.test(w)).slice(0,2).map(w=>w[0]).join("");
// Fotos por proyecto: data/images.js (carpeta img/proyectos/<slug>/, 01-… es la portada)
const IMG=window.PROJECT_IMAGES||{};
// Imagen de la ficha: si existe img/proyectos/<slug>.jpg se usa; si no, composición gris editorial
const art=(p)=>{const c=cat(p.cat).c;let s=0;for(const ch of p.t)s=(s*31+ch.charCodeAt(0))%2147483647;s=s||7;const r=()=>(s=s*16807%2147483647)/2147483647;
const x=20+r()*120,w=120+r()*60;
const svg=`<svg class="art" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="240" fill="#f3f3f3"/><rect x="${x.toFixed(0)}" y="24" width="${w.toFixed(0)}" height="192" fill="${c}"/><text x="24" y="214" font-family="Montserrat,sans-serif" font-weight="800" font-size="64" fill="#111">${esc(ini(p.t))}</text></svg>`;
// Solo se pide una foto que exista (evita errores 404 en la consola)
const src=IMG[p.s]?.length?`img/proyectos/${p.s}/${encodeURIComponent(IMG[p.s][0])}`:window.PROJECT_SINGLE?.includes(p.s)?`img/proyectos/${p.s}.jpg`:"";
return `<div class="artw">${svg}${src?`<img src="${src}" alt="${esc(p.t)}" loading="lazy" onerror="this.remove()">`:""}</div>`};
const fmt=iso=>{const d=new Date(iso);return isNaN(d)?"":d.toLocaleDateString("es-ES",{day:"numeric",month:"long",year:"numeric"})};
const syncD=fmt(window.PROJECTS_SYNCED);
{const e=document.querySelector(".sync");if(e)e.textContent="Contenido sincronizado desde la base de datos Projects de Notion"+(syncD?" · "+syncD:"")}
// Sin opción "Todos": se abre la primera categoría con proyectos, en el orden de CATS
const cats=()=>[...new Set([...Object.keys(CATS),...P.flatMap(p=>[p.cat,...p.extra])])].filter(k=>P.some(p=>inCat(p,k)));
let cur="",q="";
const chips=document.getElementById("chips"),grid=document.getElementById("grid");
const drawChips=()=>{const all=cats().map(k=>[k,cat(k).k,P.filter(p=>inCat(p,k)).length]);
chips.innerHTML=all.map(([k,l,n])=>`<button class="chip" type="button" data-k="${esc(k)}" aria-pressed="${k===cur}">${esc(l)}<small>${n}</small></button>`).join("")};
const draw=()=>{const L=P.filter(p=>inCat(p,cur)&&(!q||(p.t+" "+p.cli+" "+p.st.join(" ")+" "+p.rol).toLowerCase().includes(q)));
grid.innerHTML=L.length?L.map(p=>`<button class="pc" type="button" data-i="${P.indexOf(p)}">${art(p)}<div class="pb">${p.tipo?`<span class="tipo${TIPO_CLS[p.tipo]||""}">${esc(p.tipo)}</span>`:""}<span class="cat">${esc(cat(p.cat).k)}${p.y?" · "+esc(p.y):""}</span><h3>${esc(p.t)}</h3><span class="role">${esc(p.rol)}</span>${p.f?'<span class="star">Destacado</span>':""}</div></button>`).join(""):'<p class="empty">No hay proyectos con ese filtro.</p>'};
chips.addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;cur=b.dataset.k;
// Sin repintar los chips, para no perder el foco del teclado
chips.querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed",c===b));draw()});
const dlg=document.getElementById("dlg");
grid.addEventListener("click",e=>{const b=e.target.closest(".pc");if(!b)return;const p=P[+b.dataset.i];
document.getElementById("dart").innerHTML=(window.carrusel&&window.carrusel(p.t,p.s))||art(p);document.getElementById("dc").textContent=cat(p.cat).k;document.getElementById("dt").textContent=p.t;
const tg=document.getElementById("dtipo");tg.textContent=p.tipo;tg.className="tipo"+(TIPO_CLS[p.tipo]||"");tg.hidden=!p.tipo;
document.getElementById("dd").textContent=p.d;
document.getElementById("dl").innerHTML=`<dt>Cliente</dt><dd>${esc(p.cli)}</dd><dt>Rol</dt><dd>${esc(p.rol)}</dd>${p.y?`<dt>Periodo</dt><dd>${esc(p.y)}</dd>`:""}<dt>Stack</dt><dd class="tags">${p.st.map(s=>`<span>${esc(s)}</span>`).join("")}</dd>`;
if(dlg.showModal)dlg.showModal();else dlg.setAttribute("open","")});
document.getElementById("dx").addEventListener("click",()=>dlg.close());
dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});
document.getElementById("copy").addEventListener("click",async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(mail);b.textContent="Email copiado"}catch(_){b.textContent=mail}});
cur=cats()[0]||"";
drawChips();draw();
// Contenido fijo desde Notion (data/content.js). Sin window.CONTENT se queda el HTML tal cual (respaldo)
const C=window.CONTENT;
let mail="jelenreifs@gmail.com";
if(C){
const md=s=>esc(s).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>");
const T=C.textos||{};
document.querySelectorAll("[data-content]").forEach(e=>{const k=e.dataset.content,v=T[k];if(!v)return;e.innerHTML=md(v);
if(k==="contacto.email"){mail=v;e.href="mailto:"+v}
if(k==="contacto.linkedin")e.href=/^https?:/.test(v)?v:"https://"+v});
// Sustituye la lista de un contenedor solo si Notion trae datos
const fill=(id,html,keep)=>{const el=document.getElementById(id);if(!el||!html)return;el.querySelectorAll(keep||":scope > *").forEach(n=>n.remove());el.insertAdjacentHTML("beforeend",html)};
const num=(g)=>{const o=[];for(let i=1;T[g+"."+i];i++)o.push(i);return o};
const steps=g=>num(g).map(i=>`<li><div><h3>${md(C.titulos?.[g+"."+i]||"")}</h3><p>${md(T[g+"."+i])}</p></div></li>`).join("");
fill("cifras",(C.cifras||[]).map(c=>`<div class="kpi"><b>${esc(c.valor)}</b><span>${md(c.texto)}</span></div>`).join(""));
fill("aporto",steps("aporto"));
fill("trabajo",steps("trabajo"));
fill("experiencia-lista",(C.experiencia||[]).map(j=>{const co=[j.empresa,j.lugar].filter(Boolean).join(" · ");
return `<article class="job"><time>${esc(j.periodo)}</time><div><h3>${esc(j.puesto)}</h3>${co?`<span class="co">${esc(co)}</span>`:""}${j.logros?.length?`<ul>${j.logros.map(l=>`<li>${md(l)}</li>`).join("")}</ul>`:""}</div></article>`}).join(""),":scope > .job");
// Formación: un bloque por grupo, en el orden de data/content.js. Certificación va aparte
// En cada fila: Estado ("En curso") o Año; Horas y Detalle si existen
const F=C.formacion||{};
const hrs=h=>/^\d+([.,]\d+)?$/.test(h)?h+" h":h;
const fj=x=>{const co=[x.centro,x.horas&&hrs(x.horas),x.detalle].filter(Boolean).join(" · ");
return `<article class="job"><time>${esc(/en curso/i.test(x.estado)?x.estado:x.anio||x.estado||"")}</time><div><h3>${esc(x.titulo)}</h3>${co?`<span class="co">${esc(co)}</span>`:""}</div></article>`};
fill("formacion-lista",Object.entries(F).filter(([n,l])=>n&&n!=="Certificación"&&l.length).map(([n,l])=>`<h3 class="grp">${esc(n.replace(" · ",", "))}</h3>`+l.map(fj).join("")).join(""),":scope > .job,:scope > .grp");
fill("certificaciones",(F["Certificación"]||[]).map(x=>{const s=[x.centro,x.anio,x.horas&&hrs(x.horas),x.detalle].filter(Boolean).join(" · ");return `<li>${esc(x.titulo)}${s?`<small>${esc(s)}</small>`:""}</li>`}).join(""));
fill("clientes",(T.clientes||"").split(",").map(s=>s.trim()).filter(Boolean).map(s=>`<li>${esc(s)}</li>`).join(""));
const tags=v=>(v||"").split(",").map(s=>s.trim()).filter(Boolean).map(s=>`<span>${esc(s)}</span>`).join("");
fill("stack",tags(T.stack));
fill("stack-formacion",tags(T["stack.formacion"]));
}
// Datos en vivo desde Notion a través de Supabase (si hay URL configurada)
const url=window.PORTFOLIO_CONFIG?.projectsUrl;
if(url){fetch(url).then(r=>r.ok?r.json():Promise.reject(r.status)).then(rows=>{
if(!Array.isArray(rows)||!rows.length)return;
P=toP(rows.map(r=>{r=[...r];if(!r[7])r[7]=localDesc[r[0]]||"";return r}));
if(!P.some(p=>inCat(p,cur)))cur=cats()[0]||"";
drawChips();draw();
const s=document.querySelector(".sync");if(s)s.textContent="Contenido sincronizado en directo desde Notion";
}).catch(e=>console.warn("Notion no disponible, uso data/projects.js",e))}
}
