// Portfolio de consultoría IT: filtros, buscador, fichas, gráficos y copiar email
{
document.documentElement.classList.add("js");
// c = color de la tarjeta y del gráfico; k = nombre corto
const CATS={"Product Management & Tech Lead":{c:"#8f9a86",k:"Producto y Tech Lead"},"UX/UI Lead & Design Systems":{c:"#d9d4c9",k:"UX/UI y Design Systems"},"Research & Strategy":{c:"#ece7d3",k:"Research y estrategia"},"Branding & Papelería":{c:"#bcc3b4",k:"Branding y papelería"},"UX/UI Lead & Design Systems & Full Stack Developer":{c:"#d9d4c9",k:"UX/UI, Design Systems y Full Stack"}};
// Fila de Notion: [Proyecto, Categoría, Cliente, Rol, Stack, Año, Destacado, Descripción, Resultados?]
// Resultados (opcional): [["Etiqueta", 27], ...] con porcentajes; si no hay, la ficha no muestra el bloque.
const toP=rows=>rows.map(a=>({t:a[0],cat:a[1],cli:a[2],rol:a[3],st:a[4].split(",").map(s=>s.trim()).filter(Boolean),y:a[5],f:a[6],d:a[7],res:Array.isArray(a[8])?a[8]:[]}));
const local=window.PROJECTS_RAW||[];
const localDesc=Object.fromEntries(local.map(r=>[r[0],r[7]]));
let P=toP(local);P.sort((a,b)=>b.f-a.f);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ini=t=>t.replace(/[—(].*$/,"").split(/[\s\/&]+/).filter(w=>/^[A-ZÁÉÍÓÚÑ]/.test(w)).slice(0,2).map(w=>w[0]).join("");
const art=p=>`<svg class="art" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="160" fill="${CATS[p.cat].c}"/><line x1="24" y1="104" x2="64" y2="104" stroke="#1f1f1d" stroke-opacity=".6"/><text x="24" y="140" font-family="Cormorant Garamond,serif" font-size="44" fill="#1f1f1d">${esc(ini(p.t))}</text></svg>`;
let cur="all",q="";
const chips=document.getElementById("chips"),grid=document.getElementById("grid");
const drawChips=()=>{const all=[["all","Todos",P.length],...Object.keys(CATS).map(k=>[k,CATS[k].k,P.filter(p=>p.cat===k).length])];
chips.innerHTML=all.map(([k,l,n])=>`<button class="chip" type="button" data-k="${esc(k)}" aria-pressed="${k===cur}">${esc(l)}<small>${n}</small></button>`).join("")};
const draw=()=>{const L=P.filter(p=>(cur==="all"||p.cat===cur)&&(!q||(p.t+" "+p.cli+" "+p.st.join(" ")+" "+p.rol).toLowerCase().includes(q)));
grid.innerHTML=L.length?L.map(p=>`<button class="pc" type="button" data-i="${P.indexOf(p)}">${art(p)}<div class="pb"><span class="cat">${esc(CATS[p.cat].k)}${p.y?" · "+esc(p.y):""}</span><h3>${esc(p.t)}</h3><span class="role">${esc(p.rol)}</span>${p.f?'<span class="star">Destacado</span>':""}</div></button>`).join(""):'<p class="empty">No hay proyectos con ese filtro.</p>'};
chips.addEventListener("click",e=>{const b=e.target.closest(".chip");if(!b)return;cur=b.dataset.k;drawChips();draw();try{localStorage.setItem("er-cat",cur)}catch(_){}});
document.getElementById("q").addEventListener("input",e=>{q=e.target.value.trim().toLowerCase();draw()});
const dlg=document.getElementById("dlg");
grid.addEventListener("click",e=>{const b=e.target.closest(".pc");if(!b)return;const p=P[+b.dataset.i];
document.getElementById("dart").innerHTML=art(p);document.getElementById("dc").textContent=CATS[p.cat].k;document.getElementById("dt").textContent=p.t;document.getElementById("dd").textContent=p.d;
document.getElementById("dl").innerHTML=`<dt>Cliente</dt><dd>${esc(p.cli)}</dd><dt>Rol</dt><dd>${esc(p.rol)}</dd>${p.y?`<dt>Periodo</dt><dd>${esc(p.y)}</dd>`:""}<dt>Stack</dt><dd class="tags">${p.st.map(s=>`<span>${esc(s)}</span>`).join("")}</dd>`;
document.getElementById("dres").innerHTML=p.res.length?`<div class="res"><h4>Resultados</h4>${p.res.map(([l,v])=>`<div><span>${esc(l)}</span><b>${esc(v)}%</b><i style="--v:${Math.max(0,Math.min(100,+v||0))}%"></i></div>`).join("")}</div>`:"";
if(dlg.showModal)dlg.showModal();else dlg.setAttribute("open","")});
document.getElementById("dx").addEventListener("click",()=>dlg.close());
dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});
document.getElementById("copy").addEventListener("click",async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText("jelenreifs@gmail.com");b.textContent="Email copiado"}catch(_){b.textContent="jelenreifs@gmail.com"}});

// Gráfico de anillo: proyectos por categoría (se recalcula con los datos)
const donut=document.getElementById("donut"),dl=document.getElementById("donut-l");
const drawDonut=()=>{const R=70,C=2*Math.PI*R,tot=P.length||1;let off=0;
const rows=Object.keys(CATS).map(k=>({k:CATS[k].k,c:CATS[k].c,n:P.filter(p=>p.cat===k).length}));
const segs=rows.map(r=>{const len=C*r.n/tot,gap=r.n?Math.min(3,len/4):0,s=`<circle class="seg" cx="100" cy="100" r="${R}" fill="none" stroke="${r.c}" stroke-width="30" stroke-dasharray="${Math.max(0,len-gap).toFixed(2)} ${(C-len+gap).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 100 100)"/>`;off+=len;return s}).join("");
donut.innerHTML=`<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="${R}" fill="none" stroke="#ece9e1" stroke-width="30"/>${segs}<text x="100" y="106" text-anchor="middle" font-family="Cormorant Garamond,serif" font-size="40" fill="#1f1f1d">${P.length}</text><text x="100" y="126" text-anchor="middle" font-family="Lato,sans-serif" font-size="9" letter-spacing="2" fill="#62625e">PROYECTOS</text></svg>`;
dl.innerHTML=rows.map(r=>`<li><i style="background:${r.c}"></i><span>${esc(r.k)}</span><b>${r.n}</b></li>`).join("")};

// Gráfico de barras: horas de formación en IA (datos del currículum)
const IA=[["Vibe coding y ComfyUI",36],["Python",30],["IA generativa y estrategia",16],["Automatización y analítica",12],["Creación visual con IA",10]];
const mx=Math.max(...IA.map(d=>d[1])),bars=document.getElementById("bars");
bars.innerHTML=IA.map(([l,v])=>`<div class="bar-c${v===mx?" max":""}"><b>${v}</b><div class="col" style="--h:${(v/mx*100).toFixed(0)}%"></div></div>`).join("");
bars.insertAdjacentHTML("afterend",`<div class="bar-lbl" aria-hidden="true">${IA.map(d=>`<span>${esc(d[0])}</span>`).join("")}</div>`);

// Animación al entrar en pantalla
const targets=[bars,...document.querySelectorAll(".stackbar")];
if("IntersectionObserver"in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.3});targets.forEach(t=>io.observe(t))}else targets.forEach(t=>t.classList.add("in"));

try{const s=localStorage.getItem("er-cat");if(s&&(s==="all"||CATS[s]))cur=s}catch(_){}
drawChips();draw();drawDonut();
// Datos en vivo desde Notion a través de Supabase (si hay URL configurada)
const url=window.PORTFOLIO_CONFIG?.projectsUrl;
if(url){fetch(url).then(r=>r.ok?r.json():Promise.reject(r.status)).then(rows=>{
if(!Array.isArray(rows)||!rows.length)return;
P=toP(rows.map(r=>{r=[...r];if(!r[7])r[7]=localDesc[r[0]]||"";return r}));P.sort((a,b)=>b.f-a.f);
if(cur!=="all"&&!P.some(p=>p.cat===cur))cur="all";
drawChips();draw();drawDonut();
const s=document.querySelector(".sync");if(s)s.textContent="Contenido sincronizado en directo desde Notion";
}).catch(e=>console.warn("Notion no disponible, uso data/projects.js",e))}
}
