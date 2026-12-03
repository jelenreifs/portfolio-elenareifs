// Lógica del portfolio: filtros, buscador, fichas y copiar email
{
const CATS={"Product Management & Tech Lead":{c:"#8c7b6b",k:"Producto y Tech Lead",dark:1},"UX/UI Lead & Design Systems":{c:"#d9cdbd",k:"UX/UI y Design Systems"},"Research & Strategy":{c:"#c4c6bf",k:"Research y estrategia"},"Branding & Papelería":{c:"#4a4742",k:"Branding y papelería",dark:1}};
const toP=rows=>rows.map(a=>({t:a[0],cat:a[1],cli:a[2],rol:a[3],st:a[4].split(",").map(s=>s.trim()).filter(Boolean),y:a[5],f:a[6],d:a[7]}));
// Copia local (data/projects.js): se muestra al instante y sirve de respaldo
const local=window.PROJECTS_RAW||[];
const localDesc=Object.fromEntries(local.map(r=>[r[0],r[7]]));
let P=toP(local);P.sort((a,b)=>b.f-a.f);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ini=t=>t.replace(/[—(].*$/,"").split(/[\s\/&]+/).filter(w=>/^[A-ZÁÉÍÓÚÑ]/.test(w)).slice(0,2).map(w=>w[0]).join("");
const art=(p)=>{const k=CATS[p.cat],c=k.c;let s=0;for(const ch of p.t)s=(s*31+ch.charCodeAt(0))%2147483647;s=s||7;const r=()=>(s=s*16807%2147483647)/2147483647;
const fg=k.dark?"#fff":"#2b2a28";let sh="";
for(let i=0;i<3;i++){const w=70+r()*130,h=60+r()*100,x=r()*(320-w),y=r()*(200-h);sh+=`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${fg}" fill-opacity="${(.05+r()*.09).toFixed(2)}"/>`}
return `<svg class="art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="200" fill="${c}"/>${sh}<line x1="24" y1="150" x2="64" y2="150" stroke="${fg}" stroke-opacity=".6"/><text x="24" y="178" font-family="Cormorant Garamond,serif" font-size="46" letter-spacing="4" fill="${fg}">${esc(ini(p.t))}</text></svg>`};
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
if(dlg.showModal)dlg.showModal();else dlg.setAttribute("open","")});
document.getElementById("dx").addEventListener("click",()=>dlg.close());
dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});
document.getElementById("copy").addEventListener("click",async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText("jelenreifs@gmail.com");b.textContent="Email copiado"}catch(_){b.textContent="jelenreifs@gmail.com"}});
try{const s=localStorage.getItem("er-cat");if(s&&(s==="all"||CATS[s]))cur=s}catch(_){}
drawChips();draw();
// Datos en vivo desde Notion a través de Supabase (si hay URL configurada)
const url=window.PORTFOLIO_CONFIG?.projectsUrl;
if(url){fetch(url).then(r=>r.ok?r.json():Promise.reject(r.status)).then(rows=>{
if(!Array.isArray(rows)||!rows.length)return;
P=toP(rows.map(r=>{r=[...r];if(!r[7])r[7]=localDesc[r[0]]||"";return r}));P.sort((a,b)=>b.f-a.f);
if(cur!=="all"&&!P.some(p=>p.cat===cur))cur="all";
drawChips();draw();
const s=document.querySelector(".sync");if(s)s.textContent="Contenido sincronizado en directo desde Notion";
}).catch(e=>console.warn("Notion no disponible, uso data/projects.js",e))}
}
