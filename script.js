const $=s=>document.querySelector(s);
const ST={and:'Em andamento',nao:'Não assistido',ja:'Já assistido'};
const KEY='meu-caderno-v2';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cu=u=>{
  if(!u)return '';
  const s=String(u).trim();
  if(!s)return '';
  if(s.startsWith('data:'))return `background-image:url('${s.replace(/'/g,'%27')}')`;
  return `background-image:url('${s.replace(/['"()\\\s]/g,c=>'%'+c.charCodeAt(0).toString(16))}')`;
};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const hoje=()=>new Date().toLocaleDateString('pt-BR');
/* listas de arquivos (definidas em molduras/lista.js e capas/lista.js) */
/* aceita 'x.png', './x.png' ou 'molduras/x.png'; nas molduras, sem extensão vira .png */
const nomeArq=(f,pasta)=>{let n=String(f).trim().replace(/^\.?\//,'');if(n.startsWith(pasta+'/'))n=n.slice(pasta.length+1);if(pasta==='molduras'&&n&&!/\.[a-z0-9]+$/i.test(n))n+='.png';return n};
/* MOLDURAS pode ser uma lista simples ou um objeto { 'Categoria': [arquivos] } */
const molduraItens=()=>{
  const M=window.MOLDURAS;if(!M)return [];
  const grupos=Array.isArray(M)?{'':M}:M;
  return Object.entries(grupos).flatMap(([cat,l])=>(Array.isArray(l)?l:[]).filter(f=>String(f).trim()).map(f=>({cat,src:'molduras/'+encodeURIComponent(nomeArq(f,'molduras'))})));
};
const molduraCats=()=>window.MOLDURAS&&!Array.isArray(window.MOLDURAS)?Object.keys(window.MOLDURAS):[];
const listaMoldurasSrc=()=>molduraItens().map(x=>x.src);
const capas=()=>(window.CAPAS||[]).filter(f=>String(f).trim()).map(f=>{const n=nomeArq(f,'capas');return{nome:n,src:'capas/'+encodeURIComponent(n)}});
const semImg='onerror="this.replaceWith(Object.assign(document.createElement(\'small\'),{textContent:\'arquivo não encontrado\'}))"';
const avisoMoldura=()=>typeof window.MOLDURAS==='undefined'
  ?'O arquivo molduras/lista.js não foi carregado ou tem erro. Confira se o index.html tem &lt;script src="molduras/lista.js"&gt; e veja o console (F12).'
  :'A lista está vazia. Em molduras/lista.js escreva o nome do arquivo entre aspas, sem // na frente, por exemplo: \'shenlong.png\',';

function load(salvo){
  let d=salvo;if(!d){try{d=JSON.parse(localStorage.getItem(KEY))}catch(e){}}
  if(!d){try{const o=JSON.parse(localStorage.getItem('meu-caderno-v1'));if(o)d={
    itens:(o.animes||[]).map(a=>({id:a.id,cat:'anime',titulo:a.titulo,status:a.status,capa:a.capa,ano:a.ano,sit:a.sit,sin:a.sin,hist:a.hist||[]})),
    tarefas:(o.notas||[]).map(n=>({id:n.id,t:n.t,d:n.d,p:2,ok:n.ok})),tema:o.tema,avatar:o.avatar,frames:o.frames,frame:o.frame,pass:o.pass}}catch(e){}}
  d=d||{};Object.keys(d).forEach(k=>d[k]===undefined&&delete d[k]);
  d=Object.assign({nome:'My AL',cats:[{id:'anime',nome:'Animes',api:true},{id:'geral',nome:'Geral'}],itens:[],tarefas:[],avatar:'',frames:[],frame:-1,pass:'',cat:'anime',tam:150,tab:'lib',ins:11},d);
  d.tema=Object.assign({c1:'#14131f',c2:'#2a2550',ang:150,g:true,acc:'#e5383b',txt:'auto',tc:'#ffffff'},d.tema||{});
  /* molduras: guarda só o caminho; descarta as antigas embutidas (pesadas) */
  d.tema.anim=Object.assign({on:false,tipo:'fluxo',a:'#050507',b:'#7b2ff7',c:'#00c6ff',n:2,vel:4,ang:135},d.tema.anim||{});
  d.perfil=Object.assign({nome:'',bio:''},d.perfil||{});
  if(d.nome==='Meu Caderno')d.nome='My AL';
  d.fundo=Object.assign({modo:'tema',src:'',ajuste:'cobrir',escurecer:35,desfoque:0},d.fundo||{});
  if(!d.molAutoEsc)d.molAuto='off';
  d.molAuto=d.molAuto||'off';
  d.fotos=Array.isArray(d.fotos)?d.fotos:[];
  if(d.avatar&&!d.fotos.some(f=>f.src===d.avatar))d.fotos.unshift({id:uid(),src:d.avatar,orig:d.avatar.startsWith('data:')?'':d.avatar,remota:!d.avatar.startsWith('data:'),t:Date.now()});
  if(!d.desde)d.desde=new Date().toISOString().slice(0,10);
  d=Object.assign({desb:[],feitas:0,bk:null,bkDias:14,compacto:false,fonte:'padrao',brilho:true,livre:false,notif:false,sync:{token:'',gist:'',ts:''}},d);
  d.itens.forEach(i=>{if(i.link&&!i.links)i.links=[{n:'Assistir',u:i.link}]});
  if(!['lib','tar','cap','perfil','desc','cal'].includes(d.tab))d.tab='lib';
  d.frames=[];
  if(d.moldura&&!listaMoldurasSrc().includes(d.moldura))d.moldura='';
  return d;
}
let D;

/* ---------- armazenamento ---------- */
/* IndexedDB: guarda os dados sem o limite de ~5 MB do localStorage */
let idb=null;
function abreDB(){return new Promise(res=>{try{const r=indexedDB.open('meu-caderno',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}})}
function dbGet(k){return new Promise(res=>{if(!idb)return res(undefined);try{const q=idb.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(undefined)}catch(e){res(undefined)}})}
function dbSet(v){return new Promise(res=>{if(!idb)return res(false);try{const t=idb.transaction('kv','readwrite');t.objectStore('kv').put(v,'dados');t.oncomplete=()=>res(true);t.onerror=()=>res(false);t.onabort=()=>res(false)}catch(e){res(false)}})}
function usoKB(){try{return Math.round(JSON.stringify(D).length/1024)}catch(e){return 0}}
const fmtKB=kb=>kb>=1048576?(kb/1048576).toFixed(1)+' GB':kb>=1024?(kb/1024).toFixed(1)+' MB':kb+' KB';
function limpaEmbutidas(){
  D.frames=(D.frames||[]).filter(f=>!String(f).startsWith('data:'));
  D.itens.forEach(i=>{
    if(String(i.capa||'').startsWith('data:'))i.capa='';
    if(String(i.banner||'').startsWith('data:'))i.banner='';
  });
}
let pend=null;
function save(){clearTimeout(pend);pend=setTimeout(()=>{pend=null;gravar()},120)}
async function gravar(){
  if(idb&&await dbSet(D))return;
  try{localStorage.setItem(KEY,JSON.stringify(D))}
  catch(e){
    if(confirm('O navegador ficou sem espaço. Remover as imagens embutidas antigas para liberar? As capas atingidas ficam vazias, e você pode buscar o anime de novo para recuperar.')){
      limpaEmbutidas();
      try{localStorage.setItem(KEY,JSON.stringify(D))}
      catch(e2){alert('Ainda sem espaço. Exporte o backup em Ajustes e limpe os dados do site no navegador.')}
    }
  }
}
const descarrega=()=>{if(pend){clearTimeout(pend);pend=null;gravar()}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')descarrega()});
addEventListener('pagehide',descarrega);

/* ---------- tema com contraste automático ---------- */
function rl(h){const n=parseInt(h.slice(1),16);return[n>>16,(n>>8)&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)}
const ct=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
function melhorTexto(bgs){
  const cands=['#f7f5ff','#16121f'];
  return cands.map(c=>({c,m:Math.min(...bgs.map(b=>ct(rl(c),rl(b))))})).sort((a,b)=>b.m-a.m)[0].c;
}
function aplicaTema(){
  const t=D.tema,an=t.anim,r=document.documentElement.style,fx=$('#fx');
  const cores=an.on?(an.n==3?[an.a,an.b,an.c]:[an.a,an.b]):(t.g?[t.c1,t.c2]:[t.c1]);
  r.setProperty('--bg',an.on?an.a:(t.g?`linear-gradient(${t.ang}deg,${t.c1},${t.c2})`:t.c1));
  r.setProperty('--bsolid',an.on?an.a:t.c1);
  r.setProperty('--acc',t.acc);
  r.setProperty('--onacc',melhorTexto([t.acc]));
  r.setProperty('--ink',t.txt==='claro'?'#f7f5ff':t.txt==='escuro'?'#16121f':t.txt==='custom'?t.tc:melhorTexto(cores));
  r.setProperty('--w',D.tam+'px');
  /* fundo em imagem (WebP): é alternativo ao tema de cores/animado */
  const fi=typeof fundoImgAtiva==='function'&&fundoImgAtiva();
  if(fi){
    const ink=t.txt==='claro'?'#f7f5ff':t.txt==='escuro'?'#16121f':t.txt==='custom'?t.tc:'#f7f5ff',base=rl(ink)>0.4?'#14131f':'#f6f4fb';
    r.setProperty('--ink',ink);r.setProperty('--bsolid',base);r.setProperty('--bg',base);
  }
  /* fundo animado */
  if(an.on&&!fi){
    if(fx.dataset.t!==an.tipo){fx.dataset.t=an.tipo;fx.innerHTML=an.tipo==='aurora'?'<i></i><i></i><i></i>':''}
    fx.className='fx '+an.tipo;
    fx.style.cssText=`--fa:${an.a};--fb:${an.b};--fc:${an.n==3?an.c:an.b};--dur:${(45/Math.max(1,an.vel)).toFixed(1)}s;--fang:${an.ang}deg`;
  }else{fx.className='fx off';fx.style.cssText=''}
  $('#c1').value=t.c1;$('#c2').value=t.c2;$('#acc').value=t.acc;$('#gOn').checked=t.g;$('#gAng').value=t.ang;$('#txt').value=t.txt;$('#tc').value=t.tc;$('#tam').value=D.tam;
  $('#anOn').checked=an.on;$('#anTipo').value=an.tipo;$('#anN').value=an.n;
  $('#anA').value=an.a;$('#anB').value=an.b;$('#anC').value=an.c;$('#anC').disabled=an.n!=3;
  $('#anVel').value=an.vel;$('#anVelT').textContent='('+an.vel+'/10)';$('#anAng').value=an.ang;
  $('#anNota').textContent=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches?'Seu sistema está com "reduzir animações" ligado, então o fundo fica parado.':'';
  if(typeof aplicaFundoImg==='function')aplicaFundoImg();
}
const PRESETS=[['#14131f','#14131f',0],['#0f2027','#2c5364',160],['#ff7ab6','#7b61ff',135],['#f12711','#f5af19',135],['#134e5e','#71b280',120],['#f6f1e7','#f6f1e7',0],['#232526','#414345',90],['#4568dc','#b06ab3',135],['#ffffff','#dfe9f3',160]];
$('#presets').innerHTML=PRESETS.map((p,i)=>`<button class="sw" data-i="${i}" style="background:${p[0]==p[1]?p[0]:`linear-gradient(${p[2]}deg,${p[0]},${p[1]})`}" aria-label="Tema ${i+1}"></button>`).join('');
$('#presets').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const p=PRESETS[b.dataset.i];Object.assign(D.tema,{c1:p[0],c2:p[1],ang:p[2],g:p[0]!=p[1]});save();aplicaTema()};
['c1','c2','acc','tc'].forEach(id=>$('#'+id).oninput=()=>{D.tema[id]=$('#'+id).value;save();aplicaTema()});
$('#gOn').oninput=()=>{D.tema.g=$('#gOn').checked;save();aplicaTema()};
$('#gAng').oninput=()=>{D.tema.ang=+$('#gAng').value;save();aplicaTema()};
$('#txt').onchange=()=>{D.tema.txt=$('#txt').value;save();aplicaTema()};
$('#tam').oninput=()=>{D.tam=+$('#tam').value;save();aplicaTema()};
$('#nomeOk').onclick=()=>{D.nome=$('#nomeIn').value.trim()||'My AL';save();cabeca()};
/* ---------- tema animado ---------- */
const AN_TIPOS={fluxo:'Gradiente em movimento',giro:'Gradiente girando',aurora:'Aurora',pulso:'Pulso',matiz:'Ciclo de cores'};
const AN_PRE=[['Preto + roxo','#050507','#7b2ff7','#7b2ff7',2],['Preto + azul','#03050a','#0072ff','#0072ff',2],['Preto + vermelho','#080303','#e5383b','#e5383b',2],['Preto + verde','#030806','#16c784','#16c784',2],['Neon','#0b0014','#ff2bd6','#00e5ff',3],['Pôr do sol','#1a0b2e','#ff5e62','#ffc371',3],['Oceano','#021226','#0077b6','#00f5d4',3]];
$('#anPresets').innerHTML=AN_PRE.map((p,i)=>`<button class="sw" data-an="${i}" title="${p[0]}" aria-label="${p[0]}" style="background:linear-gradient(135deg,${p[1]},${p[2]},${p[3]})"></button>`).join('');
$('#anPresets').onclick=e=>{const b=e.target.closest('[data-an]');if(!b)return;const p=AN_PRE[b.dataset.an];Object.assign(D.tema.anim,{a:p[1],b:p[2],c:p[3],n:p[4],on:true});save();aplicaTema()};
$('#anOn').onchange=()=>{D.tema.anim.on=$('#anOn').checked;save();aplicaTema()};
$('#anTipo').onchange=()=>{D.tema.anim.tipo=$('#anTipo').value;save();aplicaTema()};
$('#anN').onchange=()=>{D.tema.anim.n=+$('#anN').value;save();aplicaTema()};
[['anA','a'],['anB','b'],['anC','c']].forEach(([id,k])=>$('#'+id).oninput=()=>{D.tema.anim[k]=$('#'+id).value;save();aplicaTema()});
$('#anVel').oninput=()=>{D.tema.anim.vel=+$('#anVel').value;save();aplicaTema()};
$('#anAng').oninput=()=>{D.tema.anim.ang=+$('#anAng').value;save();aplicaTema()};


/* ---------- senha ---------- */
async function hash(t){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('cad:'+t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){let h=5381;for(const c of 'cad:'+t)h=(h*33)^c.charCodeAt(0);return'f'+(h>>>0)}}
function trava(){if(D.pass&&sessionStorage.getItem('ok')!=='1'){$('#lock').style.display='flex';$('#lp').focus()}else $('#lock').style.display='none'}
$('#lgo').onclick=async()=>{if(await hash($('#lp').value)===D.pass){sessionStorage.setItem('ok','1');$('#lp').value='';$('#lerr').textContent='';trava()}else $('#lerr').textContent='Senha incorreta.'};
$('#lp').onkeydown=e=>{if(e.key==='Enter')$('#lgo').click()};
$('#sSalva').onclick=async()=>{const v=$('#sNova').value;D.pass=v?await hash(v):'';save();sessionStorage.setItem('ok','1');$('#sNova').value='';alert(v?'Senha salva.':'Senha removida.')};

/* ---------- imagens e links ---------- */
async function salvaImg(url){
  if(!url)return '';
  const limpo=String(url).trim();
  if(!limpo)return '';
  if(limpo.startsWith('data:'))return limpo;
  return /^https?:\/\//i.test(limpo)?limpo:'https://'+limpo;
}
function normalizaLink(url){
  const u=String(url||'').trim();
  if(!u)return '';
  if(u.startsWith('data:'))return u;
  if(/^https?:\/\//i.test(u))return u;
  return 'https://'+u;
}

const imgUrl=u=>{const s=String(u||'').trim();if(!s)return '';if(/^(data:|https?:\/\/|capas\/|molduras\/)/i.test(s))return s;return 'https://'+s};

/* ---------- estado e render ---------- */
let V={mode:'home',st:'todos',q:'',ord:'recente',tf:'pend'};
function cabeca(){$('#nome').textContent=D.nome;document.title=D.nome;$('#nomeIn').value=D.nome}
function render(){
  $('#cats').innerHTML=D.tab==='lib'?D.cats.map(c=>`<button class="${c.id===D.cat?'on':''}" data-c="${c.id}">${esc(c.nome)}</button>`).join('')+'<button data-c="+">＋ Lista</button>':'';
  if(typeof checaConquistas==='function')checaConquistas();
  D.tab==='lib'?lib():D.tab==='tar'?tar():D.tab==='cap'?capasTab():D.tab==='desc'?descobrir():D.tab==='cal'?calendario():perfil();
  menu();
  if(typeof ajustaAvatares==='function')ajustaAvatares();
}
function ir(t){D.tab=t;V.mode='home';V.q='';save();render();const m=$('#main');m.classList.remove('fade');void m.offsetWidth;m.classList.add('fade');window.scrollTo(0,0)}

/* ---------- menu lateral ---------- */
function abreMenu(){$('#menu').classList.add('open');$('#menuBg').classList.add('show');$('#menuBtn').setAttribute('aria-expanded','true')}
function fechaMenu(){$('#menu').classList.remove('open');$('#menuBg').classList.remove('show');$('#menuBtn').setAttribute('aria-expanded','false')}
const ICON={perfil:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',lib:'<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="16" rx="1"/><path d="M17 5l4 1-3 15-4-1z"/>',desc:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',tar:'<path d="M4 6l2 2 3-3M4 14l2 2 3-3M12 7h9M12 15h9"/>',cap:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',cfg:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'};
const ic=k=>`<span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg></span>`;
function menu(){
  const it=[['perfil','Perfil'],['lib','Biblioteca'],['desc','Descobrir'],['cal','Calendário'],['tar','Tarefas'],['cap','Capas']];
  $('#menu').innerHTML=`<div class="menu-user" data-go="perfil" role="button" tabindex="0">${avatarHtml('sm')}<div><b>${esc(nomeUser())}</b><br><small class="msg">${esc(D.nome)}</small></div></div>`
    +it.map(([k,t])=>`<button class="menu-it ${D.tab===k?'on':''}" data-go="${k}">${ic(k)}${t}</button>`).join('')
    +`<button class="menu-it" data-go="cfg">${ic('cfg')}Ajustes</button>`;
}
$('#menu').onclick=e=>{const b=e.target.closest('[data-go]');if(!b)return;const g=b.dataset.go;fechaMenu();if(g==='cfg')abreCfg();else ir(g)};
$('#menuBtn').onclick=()=>$('#menu').classList.contains('open')?fechaMenu():abreMenu();
$('#menuBg').onclick=fechaMenu;
document.addEventListener('keydown',e=>{if(e.key==='Escape')fechaMenu()});
$('#cats').onclick=e=>{
  const b=e.target.closest('[data-c]');if(!b)return;
  if(b.dataset.c==='+'){const n=(prompt('Nome da nova lista (ex.: Filmes, Séries, Jogos, Livros)')||'').trim();if(!n)return;
    D.cats.push({id:uid(),nome:n,api:confirm('É uma lista de animes? (OK liga a busca automática de dados e capa)')});D.cat=D.cats[D.cats.length-1].id}
  else D.cat=b.dataset.c;
  V={...V,mode:'home',st:'todos',q:''};save();render();
};

const linksDe=i=>(i.links&&i.links.length?i.links:(i.link?[{n:'Assistir',u:i.link}]:[])).filter(l=>l&&l.u);
const moldBloq=s=>typeof molduraBloq==='function'?molduraBloq(s):null;
const reqT=id=>typeof reqTexto==='function'?reqTexto(id):id;
const selF=(id,ph,l,v,fmt=x=>x)=>`<select id="${id}" style="width:auto"><option value="">${ph}</option>${l.map(x=>`<option value="${esc(x)}" ${String(v||'')===String(x)?'selected':''}>${esc(fmt(x))}</option>`).join('')}</select>`;
function toast(msg){const c=$('#toast');if(!c)return;const d=document.createElement('div');d.className='t';d.textContent=msg;c.appendChild(d);setTimeout(()=>d.remove(),3400)}
function fmtProx(at){const d=new Date(at*1000),ms=d-Date.now();const dd=Math.floor(ms/864e5),hh=Math.floor(ms%864e5/36e5),mm=Math.floor(ms%36e5/6e4);const q=ms<0?'já saiu':dd>0?`em ${dd}d ${hh}h`:hh>0?`em ${hh}h ${mm}min`:`em ${mm}min`;return d.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'})+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+' ('+q+')'}
function maisUm(id){
  const i=D.itens.find(x=>x.id===id);if(!i)return;
  const eps=+i.eps||0,ant=i.status;let ep=(+i.ep||0)+1;if(eps&&ep>eps)ep=eps;
  i.ep=String(ep);i.atual=Date.now();
  if(i.status==='nao')i.status='and';
  if(eps&&ep>=eps)i.status='ja';
  if(i.status!==ant)(i.hist=i.hist||[]).push({s:i.status,d:hoje()});
  save();render();
  toast(i.titulo+': episódio '+ep+(i.status==='ja'?' (concluído!)':''));
}
function continuar(all){
  const i=all.filter(x=>x.status==='and').sort((a,b)=>(b.atual||0)-(a.atual||0))[0];if(!i)return '';
  const eps=+i.eps||0,ep=+i.ep||0,lk=linksDe(i)[0],bg=imgUrl(i.banner)||imgUrl(i.capa);
  return `<div class="cont" style="${cu(bg)}"><div class="cont-grad"></div><div class="cont-body"><small class="msg">Continuar assistindo</small><h2>${esc(i.titulo)}</h2><p class="msg" style="margin:0 0 6px">${ep?`Episódio ${ep}${eps?' de '+eps:''}`:'Ainda no começo'}${i.prox&&i.prox.at*1000>Date.now()?` · próximo: ep. ${i.prox.ep}, ${esc(fmtProx(i.prox.at))}`:''}</p>${eps?`<div class="pg"><i style="width:${Math.min(100,ep/eps*100)}%"></i></div>`:''}<div class="row" style="margin:12px 0 0"><button class="main" data-p="${i.id}">+1 episódio</button>${lk?`<a class="hero-link" href="${esc(normalizaLink(lk.u))}" target="_blank" rel="noopener noreferrer" style="flex:none">▶ ${esc(lk.n)}</a>`:''}<button data-id="${i.id}">Detalhes</button></div></div></div>`;
}
function proxData(t){
  const n=new Date((t.d||new Date().toISOString().slice(0,10))+'T12:00:00'),h0=new Date();h0.setHours(12,0,0,0);
  do{if(t.r==='dia')n.setDate(n.getDate()+1);else if(t.r==='sem')n.setDate(n.getDate()+7);else n.setMonth(n.getMonth()+1)}while(n<=h0);
  return n.toISOString().slice(0,10);
}
function tarCheck(id,marcado){
  const t=D.tarefas.find(x=>x.id===id);if(!t)return;
  if(marcado)D.feitas=(D.feitas||0)+1;
  if(marcado&&t.r){t.d=proxData(t);t.ok=false;t.nt='';toast('Feito! Próxima vez: '+t.d.split('-').reverse().join('/'))}
  else t.ok=marcado;
  save();tar();if(typeof checaConquistas==='function')checaConquistas();
}
function exportar(){
  D.bk=new Date().toISOString();save();
  const p={...D};delete p.sync;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(p)],{type:'application/json'}));a.download='my-al-backup.json';a.click();
}
function capasTab(){
  const l=capas();
  $('#main').innerHTML=l.length
    ?`<p class="msg">${l.length} capas na pasta capas. Para ter mais, coloque a imagem na pasta e escreva o nome em capas/lista.js. Ao adicionar ou editar um item, use "Escolher capa da pasta".</p><div class="grid">${l.map(c=>`<div class="card"><div class="cv" style="${cu(c.src)}"></div><div class="tt" title="${esc(c.nome)}">${esc(c.nome)}</div></div>`).join('')}</div>`
    :'<div class="empty">Nenhuma capa ainda. Coloque as imagens na pasta capas e escreva os nomes em capas/lista.js.</div>';
}
function avatarHtml(cls){
  const m=D.moldura||'';
  return `<div class="av ${cls}"><div class="foto" style="${cu(imgUrl(D.avatar))}"></div>${m?`<img class="frame" src="${esc(m)}" alt="">`:''}</div>`;
}
const nomeUser=()=>D.perfil.nome||'Seu nome';
const fmtData=iso=>iso?iso.split('-').reverse().join('/'):'–';
function perfil(){
  const it=D.itens,n=s=>it.filter(i=>i.status===s).length;
  const notas=it.map(i=>({i,n:parseFloat(i.nota)})).filter(x=>!isNaN(x.n));
  const media=notas.length?(notas.reduce((a,x)=>a+x.n,0)/notas.length).toFixed(1):'–';
  const top=notas.slice().sort((a,b)=>b.n-a.n)[0];
  const an=D.tema.anim;
  const st=(v,l,w)=>`<div class="stat${w?' wide':''}"><b>${esc(v)}</b><span>${l}</span></div>`;
  const todas=molduraItens(),lista=todas.map(x=>x.src),cats=molduraCats();
  const mc=cats.includes(V.molCat)?V.molCat:'todas';
  const vis=mc==='todas'?todas:todas.filter(x=>x.cat===mc);
  $('#main').innerHTML=`<div class="perfil-head">${avatarHtml('xl')}<div class="perfil-info"><h2>${esc(nomeUser())}</h2><p class="msg" style="margin:0 0 6px;white-space:pre-wrap">${esc(D.perfil.bio||'Sem bio ainda. Escreva uma abaixo.')}</p><p class="msg" style="margin:0">Usando desde ${fmtData(D.desde)}</p></div></div>
  <div class="box"><h3 style="margin-top:0">Editar perfil</h3>
    <div class="row"><input id="pNome" placeholder="Seu nome" value="${esc(D.perfil.nome)}" maxlength="40"></div>
    <textarea id="pBio" rows="3" placeholder="Sobre você" maxlength="300">${esc(D.perfil.bio)}</textarea>
    <div class="row" style="margin-top:8px"><button class="main" id="pSalva">Salvar perfil</button></div>
    <h3>Foto</h3>
    <div class="row"><input id="pUrl" placeholder="Cole o link de uma imagem"><button id="pFoto">Usar link</button></div>
    <div class="row"><button id="pEnviar">Enviar do aparelho</button><button id="pSemFoto">Remover foto</button><input type="file" id="pArq" accept="image/*" hidden></div>
    <p class="msg">Dica: copie uma imagem e aperte Ctrl+V nesta tela para colar. Toda foto usada fica salva no histórico abaixo, e dá para voltar a ela com um toque.</p>
    <div class="hist-fotos" id="pHist">${(D.fotos||[]).map(f=>`<div class="hf"><button type="button" class="hf-b ${f.src===D.avatar?'on':''}" data-ft="${f.id}" style="${cu(f.th||f.src)}" title="${f.remota?'Foto só por link, pode parar de funcionar. ':''}Usar esta foto" aria-label="Usar esta foto"></button><button type="button" class="hf-x" data-fx="${f.id}" aria-label="Remover do histórico">✕</button>${f.remota?'<span class="hf-w" title="Só por link">🔗</span>':''}</div>`).join('')||'<span class="msg">Nenhuma foto no histórico ainda.</span>'}</div>
    <label class="msg">Ajuste automático das molduras<br><select id="pAuto"><option value="off" ${D.molAuto==='off'?'selected':''}>Desligado (como era antes, só o ajuste manual)</option><option value="foto" ${D.molAuto==='foto'?'selected':''}>Pela abertura: a foto sempre cabe</option><option value="externo" ${D.molAuto==='externo'?'selected':''}>Pelo tamanho externo: molduras do mesmo tamanho</option></select></label>
    <label class="msg">Ajuste fino da foto na moldura<br><input type="range" id="pIns" min="0" max="26" value="${D.ins}" style="width:100%"></label>
    <h3>Moldura</h3>
    ${cats.length?`<div class="bar" id="pCats"><button data-mc="todas" class="${mc==='todas'?'on':''}">Todas (${todas.length})</button>${cats.map(c=>`<button data-mc="${esc(c)}" class="${mc===c?'on':''}">${esc(c)} (${todas.filter(x=>x.cat===c).length})</button>`).join('')}</div>`:''}
    <div class="frames" id="pFrames">${vis.map((x,i)=>`<button class="fr ${x.src===D.moldura?'on':''}${moldBloq(x.src)?' lock':''}" data-src="${esc(x.src)}" title="${esc(decodeURIComponent(x.src.split('/').pop()))}${moldBloq(x.src)?' — bloqueada: '+esc(reqT(moldBloq(x.src))):''}" aria-label="Moldura ${i+1}"><img src="${esc(x.src)}" alt="Moldura ${i+1}" ${semImg}></button>`).join('')||`<span class="msg">${todas.length?'Nenhuma moldura nesta categoria ainda.':avisoMoldura()}</span>`}</div>
    <div class="row" style="margin-top:8px"><button id="pSemMol">Sem moldura</button></div>
    <p class="msg">Mais molduras: ponha o PNG na pasta molduras e escreva o nome em molduras/lista.js.</p>
  </div>
  <div class="sec"><h2>Suas estatísticas</h2></div>
  <div class="stats">
    ${st(it.length,'Itens no total')}${st(n('and'),'Em andamento')}${st(n('nao'),'Para assistir')}${st(n('ja'),'Já assistidos')}
    ${st(it.filter(i=>i.fav).length,'Favoritos')}${st(media,'Nota média')}
    ${st(D.tarefas.filter(t=>!t.ok).length,'Tarefas pendentes')}${st(D.tarefas.filter(t=>t.ok).length,'Tarefas feitas')}
    ${D.cats.map(c=>st(it.filter(i=>i.cat===c.id).length,'em '+esc(c.nome))).join('')}
    ${st(capas().length,'Capas na pasta')}${st(lista.length,'Molduras na pasta')}${st(fmtKB(usoKB()),'Dados salvos')}
    ${st(top?`${top.i.titulo} (${top.n})`:'–','Mais bem avaliado',1)}
    ${st(it.slice(0,3).map(i=>i.titulo).join(', ')||'–','Adicionados recentemente',1)}
    ${st(typeof fundoImgAtiva==='function'&&fundoImgAtiva()?'Fundo em imagem animada':an.on?'Animado: '+AN_TIPOS[an.tipo]:'Cores fixas','Tema atual',1)}
    ${typeof tempoTile==='function'?tempoTile():''}
  </div>${typeof conquistasHtml==='function'?conquistasHtml()+graficosHtml():''}`;
  $('#pSalva').onclick=()=>{D.perfil.nome=$('#pNome').value.trim();D.perfil.bio=$('#pBio').value.trim();save();render()};
  $('#pFoto').onclick=()=>{const u=$('#pUrl').value.trim();if(u)usarFotoUrl(u)};
  $('#pEnviar').onclick=()=>$('#pArq').click();
  $('#pArq').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)usarFotoArquivo(f)};
  $('#pHist').onclick=e=>{const u=e.target.closest('[data-ft]'),x=e.target.closest('[data-fx]');if(u)usaFotoHist(u.dataset.ft);if(x)removeFotoHist(x.dataset.fx)};
  $('#pSemFoto').onclick=()=>{D.avatar='';save();avatar();render()};
  $('#pIns').oninput=()=>{D.ins=+$('#pIns').value;save();avatar()};
  $('#pAuto').onchange=e=>{D.molAuto=e.target.value;D.molAutoEsc=true;save();ajustaAvatares()};
  $('#pSemMol').onclick=()=>{D.moldura='';save();avatar();render()};
  $('#pFrames').onclick=e=>{const b=e.target.closest('[data-src]');if(b){if(moldBloq(b.dataset.src)){toast('Moldura bloqueada: '+reqT(moldBloq(b.dataset.src)));return}D.moldura=b.dataset.src;save();avatar();render()}};
  if($('#pCats'))$('#pCats').onclick=e=>{const b=e.target.closest('[data-mc]');if(b){V.molCat=b.dataset.mc;render()}};
}
function card(i){
  const eps=+i.eps||0,ep=+i.ep||0;
  const pg=i.status==='and'&&eps?`<div class="pg"><i style="width:${Math.min(100,ep/eps*100)}%"></i></div>`:'';
  const mais=i.status!=='ja'?`<button class="plus" data-p="${i.id}" aria-label="Mais um episódio" title="+1 episódio">+1</button>`:'';
  const epT=i.status==='and'&&ep?`<span class="epb">Ep ${ep}${eps?'/'+eps:''}</span>`:'';
  const nota=i.nota!==''&&i.nota!=null?`<span class="bd">★ ${esc(i.nota)}</span>`:'';
  return `<div class="card" role="button" tabindex="0" data-id="${i.id}"><div class="cv" style="${cu(i.capa)}">${i.capa?'':'Sem capa'}${nota}${i.fav?'<span class="fv">♥</span>':''}${epT}${mais}</div><div class="tt">${esc(i.titulo)}</div>${pg}</div>`;
}
function lib(){
  const cat=D.cats.find(c=>c.id===D.cat)||D.cats[0];D.cat=cat.id;
  const all=D.itens.filter(i=>i.cat===cat.id);
  const notas=all.map(i=>parseFloat(i.nota)).filter(n=>!isNaN(n));
  const media=notas.length?(notas.reduce((a,b)=>a+b,0)/notas.length).toFixed(1):'–';
  const n=s=>all.filter(i=>i.status===s).length;
  let h=`<div class="bar"><input class="grow" id="q" placeholder="Buscar em ${esc(cat.nome)}…" value="${esc(V.q)}"><button class="main" id="add">＋ Adicionar</button><button id="rnd">Sortear</button><button id="vall" class="${V.mode==='all'?'on':''}">Ver todos</button></div>
  <p class="msg">${all.length} itens · ${n('and')} em andamento · ${n('nao')} para ver · ${n('ja')} concluídos · nota média ${media}</p>`;
  if(!all.length)h+=`<div class="empty">Esta lista está vazia. Clique em Adicionar${cat.api?' e busque pelo nome do anime':''}.</div>`;
  else if(V.mode==='all'||V.q){
    const gens=[...new Set(all.flatMap(i=>i.gen||[]))].sort(),anos=[...new Set(all.map(i=>(String(i.ano||'').match(/\d{4}/)||[''])[0]).filter(Boolean))].sort().reverse();
    let l=all.filter(i=>(V.st==='todos'||V.st==='fav'&&i.fav||i.status===V.st)&&(!V.q||i.titulo.toLowerCase().includes(V.q.toLowerCase()))&&(!V.gen||(i.gen||[]).includes(V.gen))&&(!V.ano||String(i.ano||'').includes(V.ano))&&(!V.min||(parseFloat(i.nota)||0)>=+V.min));
    if(V.ord==='titulo')l=l.slice().sort((a,b)=>a.titulo.localeCompare(b.titulo));
    if(V.ord==='nota')l=l.slice().sort((a,b)=>(parseFloat(b.nota)||0)-(parseFloat(a.nota)||0));
    h+=`<div class="bar">${[['todos','Todos'],['and','Em andamento'],['nao','Não assistido'],['ja','Já assistido'],['fav','Favoritos']].map(([k,t])=>`<button data-st="${k}" class="${V.st===k?'on':''}">${t}</button>`).join('')}<select id="ord" style="width:auto"><option value="recente">Mais recentes</option><option value="titulo" ${V.ord==='titulo'?'selected':''}>A–Z</option><option value="nota" ${V.ord==='nota'?'selected':''}>Maior nota</option></select>${selF('fGen','Todos os gêneros',gens,V.gen)}${selF('fAno','Todos os anos',anos,V.ano)}${selF('fMin','Qualquer nota',['6','7','8','9'],V.min,x=>x+'+')}</div>
    <div class="grid">${l.map(card).join('')||'<div class="empty" style="grid-column:1/-1">Nenhum resultado.</div>'}</div>`;
  }else{
    h+=(typeof backupAviso==='function'?backupAviso():'')+continuar(all);
    const rail=(t,l,st)=>l.length?`<div class="sec"><h2>${t}</h2><button class="more" data-more="${st}">Ver mais</button></div><div class="rail">${l.map(card).join('')}</div>`:'';
    h+=rail('Em andamento',all.filter(i=>i.status==='and'),'and')+rail('Favoritos',all.filter(i=>i.fav),'fav')+rail('Não assistido',all.filter(i=>i.status==='nao'),'nao')+rail('Já assistido',all.filter(i=>i.status==='ja'),'ja');
  }
  $('#main').innerHTML=h;
}
$('#main').onclick=e=>{
  const pl=e.target.closest('[data-p]');if(pl)return maisUm(pl.dataset.p);
  const bk=e.target.closest('[data-bk]');if(bk)return backupAcao(bk.dataset.bk);
  if(typeof extrasClick==='function'&&extrasClick(e))return;
  const te=e.target.closest('[data-te]');if(te&&!e.target.closest('input,a,button'))return editaTar(te.dataset.te);
  const c=e.target.closest('[data-id]'),m=e.target.closest('[data-more]'),s=e.target.closest('[data-st]');
  if(c)return abre(c.dataset.id);
  if(m){V.mode='all';V.st=m.dataset.more;return lib()}
  if(s){V.st=s.dataset.st;return lib()}
  if(e.target.id==='add')return abre(null);
  if(e.target.id==='vall'){V.mode=V.mode==='all'?'home':'all';V.st='todos';V.q='';return lib()}
  if(e.target.id==='rnd'){const l=D.itens.filter(i=>i.cat===D.cat&&i.status==='nao');return l.length?abre(l[Math.floor(Math.random()*l.length)].id):alert('Nada em "Não assistido" para sortear.')}
  const x=e.target.closest('[data-x]'),k=e.target.closest('[data-k]');
  if(k)return tarCheck(k.dataset.k,k.checked);
  if(x){D.tarefas=D.tarefas.filter(t=>t.id!==x.dataset.x);save();tar()}
  const f=e.target.closest('[data-tf]');if(f){V.tf=f.dataset.tf;tar()}
  if(e.target.id==='tAdd')addTar();
};
$('#main').oninput=e=>{if(e.target.id==='q'){V.q=e.target.value;const p=e.target.selectionStart;lib();const q=$('#q');q.focus();q.setSelectionRange(p,p)}};
$('#main').onchange=e=>{const m={ord:'ord',fGen:'gen',fAno:'ano',fMin:'min'};if(m[e.target.id]){V[m[e.target.id]]=e.target.value;lib()}};
$('#main').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('card')){e.preventDefault();e.target.click()}};

/* ---------- item: detalhes, edição e busca (AniList + Jikan) ---------- */
const trad=s=>({'Finished Airing':'Completo','Currently Airing':'Em exibição','Not yet aired':'Ainda não lançado','FINISHED':'Completo','RELEASING':'Em exibição','NOT_YET_RELEASED':'Ainda não lançado'}[s]||s||'');
const limpaHtml=h=>String(h||'').replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]+>/g,'').replace(/&quot;/g,'"').replace(/&#039;/g,"'").replace(/&amp;/g,'&').trim();

async function fetchComTimeout(url, opts={}, ms=6000){
  const ctrl=new AbortController();
  const timer=setTimeout(()=>ctrl.abort(),ms);
  try{return await fetch(url,{...opts,signal:ctrl.signal})}
  finally{clearTimeout(timer)}
}

async function buscarAniList(q){
  const query=`query ($search: String) {
    Page(perPage: 5) {
      media(search: $search, type: ANIME) {
        id
        genres
        duration
        nextAiringEpisode { airingAt episode }
        title { romaji english native }
        coverImage { large medium }
        bannerImage
        startDate { year }
        status
        episodes
        meanScore
        description(asHtml: false)
      }
    }
  }`;
  const r=await fetchComTimeout('https://graphql.anilist.co',{
    method:'POST',
    headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify({query,variables:{search:q}})
  });
  if(!r.ok)throw new Error('AniList HTTP '+r.status);
  const j=await r.json();
  const list=j?.data?.Page?.media||[];
  return list.map(a=>({
    titulo:a.title?.english||a.title?.romaji||a.title?.native||'',
    capa:a.coverImage?.large||a.coverImage?.medium||'',
    banner:a.bannerImage||'',
    ano:a.startDate?.year?String(a.startDate.year):'',
    sit:trad(a.status),
    eps:a.episodes||'',
    nota:a.meanScore!=null?(a.meanScore/10).toFixed(1):'',
    sin:limpaHtml(a.description),
    aid:a.id,gen:a.genres||[],dur:a.duration||'',prox:a.nextAiringEpisode?{ep:a.nextAiringEpisode.episode,at:a.nextAiringEpisode.airingAt}:null
  }));
}

async function buscarJikan(q){
  const r=await fetchComTimeout('https://api.jikan.moe/v4/anime?limit=5&q='+encodeURIComponent(q));
  if(!r.ok)throw new Error('Jikan HTTP '+r.status);
  const j=await r.json();
  return (j.data||[]).map(a=>({
    titulo:a.title_english||a.title||'',
    capa:a.images?.jpg?.large_image_url||a.images?.jpg?.image_url||'',
    banner:a.trailer?.images?.maximum_image_url||'',
    ano:a.aired?.string||a.year||'',
    sit:trad(a.status),
    eps:a.episodes||'',
    nota:a.score||'',
    sin:a.synopsis||'',
    aid:'',gen:(a.genres||[]).map(g=>g.name),dur:parseInt(a.duration)||'',prox:null
  }));
}

function abre(id){
  const it=id?D.itens.find(x=>x.id===id):{status:'nao'};
  const cat=D.cats.find(c=>c.id===D.cat);
  let capaSel=it.capa||'',bannerSel=it.banner||'',aidSel=it.aid||'',durSel=it.dur||'',proxSel=it.prox||null,linksSel=linksDe(it).map(l=>({...l}));
  const bgUrl=imgUrl(it.banner)||imgUrl(it.capa)||'';
  const capaUrl=imgUrl(it.capa)||'';
  const lks=linksDe(it);
  const buscaAssistir='https://www.google.com/search?q='+encodeURIComponent((it.titulo||'')+' assistir online');
  const hero=id?`<div class="hero ${bgUrl?'has-bg':''}">
    ${bgUrl?`<img class="hero-img" src="${esc(bgUrl)}" alt="" onerror="this.style.display='none'"><div class="hero-grad"></div>`:''}
    <div class="hero-body">
      <div class="hero-top">
        ${capaUrl?`<div class="big" style="${cu(capaUrl)}"></div>`:''}
        <div class="hero-meta">
          <h2 class="hero-title">${esc(it.titulo)}${it.fav?' <span class="fav-heart">♥</span>':''}</h2>
          <div class="hero-badges">
            <span class="pill main-pill">${ST[it.status]}</span>
            ${it.ano?`<span class="pill">${esc(it.ano)}</span>`:''}
            ${it.sit?`<span class="pill">${esc(it.sit)}</span>`:''}
            ${it.nota!==''&&it.nota!=null?`<span class="pill star">★ ${esc(it.nota)}</span>`:''}
            ${+it.eps?`<span class="pill">${esc(it.ep||0)}/${esc(it.eps)} eps</span>`:''}
            ${(it.gen||[]).slice(0,4).map(g=>`<span class="pill">${esc(g)}</span>`).join('')}
            ${it.prox&&it.prox.at*1000>Date.now()?`<span class="pill">Ep ${it.prox.ep}: ${esc(fmtProx(it.prox.at))}</span>`:''}
          </div>
          <p class="hero-sin">${esc(it.sin||'Sem resumo.')}</p>
          <p style="margin:12px 0 0;display:flex;gap:8px;flex-wrap:wrap">${it.status!=='ja'?'<button type="button" id="hPlus" class="main">+1 episódio</button>':''}${lks.length?lks.map(l=>`<a href="${esc(normalizaLink(l.u))}" target="_blank" rel="noopener noreferrer" class="hero-link">▶ ${esc(l.n)}</a>`).join(''):`<a href="${esc(buscaAssistir)}" target="_blank" rel="noopener noreferrer" class="hero-link">🔍 Onde assistir</a>`}</p>
        </div>
      </div>
      ${it.obs?`<div class="hero-box"><b>Minhas anotações</b><p>${esc(it.obs)}</p></div>`:''}
    </div>
  </div>`:'<div class="modal-pad"><h3 style="margin-top:0">Adicionar</h3></div>';
  const busca=!id&&cat.api?`<div class="modal-pad" style="padding-top:0"><div class="row"><input id="fq" placeholder="Buscar anime pelo nome"><button class="main" id="fbusca">Buscar</button></div><div id="fres"></div></div>`:'';
  $('#dI').innerHTML=hero+busca+`<div class="modal-pad" style="padding-top:0"><details ${id?'':'open'}><summary>${id?'Editar informações':'Dados'}</summary>
    <div class="row"><input id="fT" placeholder="Título" value="${esc(it.titulo)}"><select id="fS">${Object.entries(ST).map(([k,v])=>`<option value="${k}" ${k===it.status?'selected':''}>${v}</option>`).join('')}</select></div>
    <div class="row"><input id="fN" type="number" min="0" max="10" step="0.1" placeholder="Nota (0–10)" value="${esc(it.nota)}"><input id="fE" type="number" min="0" placeholder="Ep. atual" value="${esc(it.ep)}"><input id="fEs" type="number" min="0" placeholder="Total de eps" value="${esc(it.eps)}"></div>
    <div class="row"><input id="fA" placeholder="Lançamento / ano" value="${esc(it.ano)}"><input id="fSit" placeholder="Situação" value="${esc(it.sit)}"></div>
    <div class="row" style="align-items:center"><div id="capaPrev" class="big" style="flex:none;min-width:0;width:64px"></div><button type="button" id="capaBtn">Escolher capa da pasta</button><button type="button" id="capaNo">Remover capa</button></div>
    <div class="capas-sel" id="capaGal" hidden></div>
    <div class="row"><input id="fG" placeholder="Gêneros (separe por vírgula)" value="${esc((it.gen||[]).join(', '))}"><input id="fDur" type="number" min="1" placeholder="Min. por episódio" value="${esc(it.dur)}"></div>
    <p class="msg" style="margin:6px 0 4px">Links de onde assistir (quantos quiser)</p><div id="lkList"></div><button type="button" id="lkAdd">＋ Adicionar link</button>
    <textarea id="fSin" rows="3" placeholder="Resumo">${esc(it.sin)}</textarea>
    <textarea id="fO" rows="2" placeholder="Minhas anotações" style="margin-top:8px">${esc(it.obs)}</textarea></details>
  ${id&&it.hist?`<ul class="hist">${it.hist.slice().reverse().map(h=>`<li>${h.d}: ${ST[h.s]}</li>`).join('')}</ul>`:''}
  <div class="row" style="margin-top:12px">${id?'<button id="fFav">'+(it.fav?'♥ Favoritado':'♡ Favoritar')+'</button><button id="fDel">Excluir</button>':''}<button id="fOk" class="main">Salvar</button><button id="fX">Fechar</button></div></div>`;
  $('#dI').showModal();
  $('#fX').onclick=()=>$('#dI').close();
  const prev=()=>{$('#capaPrev').setAttribute('style','flex:none;min-width:0;width:64px;'+cu(imgUrl(capaSel)))};
  prev();
  $('#capaBtn').onclick=()=>{
    const g=$('#capaGal');
    if(!g.hidden){g.hidden=true;return}
    const l=capas();
    g.innerHTML=l.length?l.map(c=>`<button type="button" data-cap="${esc(c.src)}" class="${c.src===capaSel?'on':''}" title="${esc(c.nome)}"><img src="${esc(c.src)}" alt="${esc(c.nome)}"></button>`).join(''):'<span class="msg">Nenhuma capa na pasta ainda. Adicione em capas/lista.js.</span>';
    g.hidden=false;
  };
  $('#capaGal').onclick=e=>{const b=e.target.closest('[data-cap]');if(!b)return;capaSel=b.dataset.cap;prev();$('#capaGal').hidden=true};
  $('#capaNo').onclick=()=>{capaSel='';prev()};
  const lkDraw=()=>{$('#lkList').innerHTML=linksSel.map((l,i)=>`<div class="row lk"><input class="lkn" placeholder="Nome (ex.: Crunchyroll)" value="${esc(l.n)}"><input class="lku" placeholder="Endereço do link" value="${esc(l.u)}"><button type="button" data-lr="${i}" aria-label="Remover link">✕</button></div>`).join('')};
  const lkSync=()=>{document.querySelectorAll('#lkList .lk').forEach((r,i)=>{linksSel[i]={n:r.querySelector('.lkn').value,u:r.querySelector('.lku').value}})};
  lkDraw();
  $('#lkAdd').onclick=()=>{lkSync();linksSel.push({n:'',u:''});lkDraw()};
  $('#lkList').onclick=e=>{const b=e.target.closest('[data-lr]');if(b){lkSync();linksSel.splice(+b.dataset.lr,1);lkDraw()}};
  if($('#hPlus'))$('#hPlus').onclick=()=>{maisUm(id);abre(id)};
  if($('#fbusca')){
    $('#fq').onkeydown=e=>{if(e.key==='Enter')$('#fbusca').click()};
    $('#fbusca').onclick=async()=>{
      const q=$('#fq').value.trim();if(!q)return;$('#fres').innerHTML='<p class="msg">Buscando…</p>';
      try{
        let res=[];let fonte='AniList';
        try{res=await buscarAniList(q)}
        catch(errAni){
          console.warn('AniList falhou, tentando Jikan:',errAni);
          fonte='Jikan';
          res=await buscarJikan(q);
        }
        window._res=res;
        $('#fres').innerHTML=res.length?res.map((a,i)=>`<div class="res" data-r="${i}"><img src="${esc(a.capa)}" alt=""><div><b>${esc(a.titulo)}</b><br><span class="msg">${esc(a.ano||'?')} · ${esc(a.sit||'?')}${a.eps?' · '+esc(a.eps)+' eps':''}${a.nota?' · ★ '+esc(a.nota):''}${a.banner?' · 🖼️ Banner':''} <small>(${fonte})</small></span></div></div>`).join(''):'<p class="msg">Nada encontrado. Preencha manualmente.</p>';
      }catch(e){
        console.error('Erro na busca:',e);
        $('#fres').innerHTML='<p class="msg">Busca indisponível no momento (verifique sua conexão ou rede). Preencha manualmente.</p>';
      }
    };
    $('#fres').onclick=e=>{const r=e.target.closest('[data-r]');if(!r)return;const a=window._res[r.dataset.r];
      $('#fT').value=a.titulo||'';if(!String(capaSel).startsWith('capas/'))capaSel=a.capa||'';bannerSel=a.banner||'';aidSel=a.aid||'';durSel=a.dur||'';proxSel=a.prox||null;$('#fG').value=(a.gen||[]).join(', ');$('#fDur').value=a.dur||'';prev();
      $('#fA').value=a.ano||'';$('#fSit').value=a.sit||'';$('#fSin').value=a.sin||'';
      $('#fN').value=a.nota||'';$('#fEs').value=a.eps||'';$('#fres').innerHTML='<p class="msg">Dados e fundo preenchidos. Confira e salve.</p>'};
  }
  $('#fOk').onclick=async()=>{
    const t=$('#fT').value.trim();if(!t)return alert('Digite um título.');
    const st=$('#fS').value;
    const capa=capaSel,banner=bannerSel;
    lkSync();const links=linksSel.map(l=>({n:l.n.trim()||'Assistir',u:normalizaLink(l.u)})).filter(l=>l.u);
    const gen=$('#fG').value.split(',').map(x=>x.trim()).filter(Boolean);
    const dados={titulo:t,status:st,nota:$('#fN').value,ep:$('#fE').value,eps:$('#fEs').value,ano:$('#fA').value.trim(),sit:$('#fSit').value.trim(),capa,banner,links,link:'',gen,aid:aidSel,dur:$('#fDur').value,prox:proxSel,atual:(it.atual&&it.ep===$('#fE').value&&it.status===st)?it.atual:Date.now(),sin:$('#fSin').value.trim(),obs:$('#fO').value.trim()};
    if(id){if(it.status!==st)(it.hist=it.hist||[]).push({s:st,d:hoje()});Object.assign(it,dados)}
    else D.itens.unshift({id:uid(),cat:D.cat,fav:false,add:Date.now(),hist:[{s:st,d:hoje()}],...dados});
    save();$('#dI').close();render();
  };
  if(id){
    $('#fFav').onclick=()=>{it.fav=!it.fav;save();render();abre(id)};
    $('#fDel').onclick=()=>{if(confirm('Excluir este item e o histórico dele?')){D.itens=D.itens.filter(x=>x.id!==id);save();$('#dI').close();render()}};
  }
}

/* ---------- tarefas ---------- */
function nomeLink(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return 'Abrir link'}}
const chipsTar=t=>{const l=(t.links||[]).filter(x=>x&&x.u);return l.length?`<div class="chips">${l.map(x=>`<a class="chip" href="${esc(normalizaLink(x.u))}" target="_blank" rel="noopener noreferrer">🔗 ${esc(x.n||nomeLink(normalizaLink(x.u)))}</a>`).join('')}</div>`:''};
function addTar(){
  const t=$('#tTxt').value.trim();if(!t)return;
  const r=$('#tRep').value,h=$('#tHora').value,u=normalizaLink($('#tLink').value);let d=$('#tData').value;
  if((r||h)&&!d)d=new Date().toISOString().slice(0,10);
  D.tarefas.unshift({id:uid(),t,desc:$('#tDesc').value.trim(),links:u?[{n:'',u}]:[],d,h,r,p:+$('#tPri').value,ok:false,add:Date.now()});
  save();tar();
}
function tar(){
  const h0=new Date().toISOString().slice(0,10);
  let l=D.tarefas.filter(t=>V.tf==='todas'||(V.tf==='pend'?!t.ok:t.ok));
  l=l.slice().sort((a,b)=>(a.ok-b.ok)||(b.p-a.p)||((a.d||'9')>(b.d||'9')?1:-1));
  const meta=t=>{const p=[];if(t.d)p.push(t.d.split('-').reverse().join('/')+(t.h?' '+t.h:''));if(t.r)p.push('↻ '+({dia:'diária',sem:'semanal',mes:'mensal'}[t.r]));if(!t.ok&&t.d&&t.d<h0)p.push('atrasada');return p.length?`<div class="tk-meta"><small class="${!t.ok&&t.d&&t.d<h0?'late':'msg'}">${p.join(' · ')}</small></div>`:''};
  $('#main').innerHTML=`<div class="box">
    <div class="row"><input id="tTxt" placeholder="Título da tarefa ou lembrete"></div>
    <textarea id="tDesc" rows="2" placeholder="Descrição (opcional)"></textarea>
    <div class="row" style="margin-top:8px"><input id="tLink" placeholder="Link vinculado (opcional)"></div>
    <div class="row"><input id="tData" type="date"><input id="tHora" type="time" title="Horário do lembrete"><select id="tRep"><option value="">Não repete</option><option value="dia">Todo dia</option><option value="sem">Toda semana</option><option value="mes">Todo mês</option></select><select id="tPri"><option value="2">Prioridade média</option><option value="3">Alta</option><option value="1">Baixa</option></select><button class="main" id="tAdd">Adicionar</button></div>
  </div>
  <div class="bar">${[['pend','Pendentes'],['ok','Feitas'],['todas','Todas']].map(([k,t])=>`<button data-tf="${k}" class="${V.tf===k?'on':''}">${t}</button>`).join('')}</div>
  <div class="box">${l.length?l.map(t=>`<div class="tk ${t.ok?'ok':''}"><input type="checkbox" data-k="${t.id}" ${t.ok?'checked':''} aria-label="Concluir"><div class="tk-body" data-te="${t.id}" title="Clique para editar"><b>${esc(t.t)}</b>${t.desc?`<p class="tk-desc">${esc(t.desc)}</p>`:''}${meta(t)}${chipsTar(t)}</div><span class="pr p${t.p}" style="flex:none">${['','baixa','média','alta'][t.p]}</span><button data-x="${t.id}" aria-label="Excluir">✕</button></div>`).join(''):'<div class="empty">Nada por aqui.</div>'}</div>`;
  $('#tTxt').onkeydown=e=>{if(e.key==='Enter')addTar()};
}
function editaTar(id){
  const t=D.tarefas.find(x=>x.id===id);if(!t)return;
  let lk=(t.links||[]).filter(x=>x).map(x=>({n:x.n||'',u:x.u||''}));
  const op=(v,l,a)=>`<option value="${v}" ${String(a)===String(v)?'selected':''}>${l}</option>`;
  $('#dI').innerHTML=`<div class="modal-pad"><h3 style="margin-top:0">Editar tarefa</h3>
    <div class="row"><input id="eT" placeholder="Título" value="${esc(t.t)}"></div>
    <textarea id="eD" rows="4" placeholder="Descrição">${esc(t.desc||'')}</textarea>
    <p class="msg" style="margin:8px 0 4px">Links vinculados</p><div id="eLk"></div><button type="button" id="eLkAdd">＋ Adicionar link</button>
    <div class="row" style="margin-top:10px"><input id="eDt" type="date" value="${esc(t.d||'')}"><input id="eH" type="time" value="${esc(t.h||'')}"><select id="eR">${op('','Não repete',t.r||'')}${op('dia','Todo dia',t.r)}${op('sem','Toda semana',t.r)}${op('mes','Todo mês',t.r)}</select><select id="eP">${op('3','Prioridade alta',t.p)}${op('2','Prioridade média',t.p)}${op('1','Prioridade baixa',t.p)}</select></div>
    <div class="row"><button id="eDel">Excluir</button><button class="main" id="eOk">Salvar</button><button id="eX">Fechar</button></div></div>`;
  const desenha=()=>{$('#eLk').innerHTML=lk.map((l,i)=>`<div class="row lk"><input class="lkn" placeholder="Nome (opcional)" value="${esc(l.n)}"><input class="lku" placeholder="Endereço do link" value="${esc(l.u)}"><button type="button" data-lr="${i}" aria-label="Remover link">✕</button></div>`).join('')};
  const le=()=>document.querySelectorAll('#eLk .lk').forEach((r,i)=>{lk[i]={n:r.querySelector('.lkn').value,u:r.querySelector('.lku').value}});
  desenha();
  $('#eLkAdd').onclick=()=>{le();lk.push({n:'',u:''});desenha()};
  $('#eLk').onclick=e=>{const b=e.target.closest('[data-lr]');if(b){le();lk.splice(+b.dataset.lr,1);desenha()}};
  $('#dI').showModal();
  $('#eX').onclick=()=>$('#dI').close();
  $('#eDel').onclick=()=>{if(confirm('Excluir esta tarefa?')){D.tarefas=D.tarefas.filter(x=>x.id!==id);save();$('#dI').close();tar()}};
  $('#eOk').onclick=()=>{
    const nt=$('#eT').value.trim();if(!nt)return alert('Digite um título.');
    le();const r=$('#eR').value,h=$('#eH').value;let d=$('#eDt').value;
    if((r||h)&&!d)d=new Date().toISOString().slice(0,10);
    if(d!==t.d||h!==t.h)t.nt='';
    Object.assign(t,{t:nt,desc:$('#eD').value.trim(),links:lk.map(x=>({n:x.n.trim(),u:normalizaLink(x.u)})).filter(x=>x.u),d,h,r,p:+$('#eP').value});
    save();$('#dI').close();tar();
  };
}

/* ---------- avatar do cabeçalho ---------- */
function avatar(){
  document.documentElement.style.setProperty('--ins',(D.ins??11)+'%');
  $('#avFoto').setAttribute('style',cu(imgUrl(D.avatar)));
  const m=D.moldura||'';
  if(m)$('#avFrame').src=m;else $('#avFrame').removeAttribute('src');
  $('#avFrame').style.display=m?'block':'none';
  if(typeof ajustaAvatares==='function')ajustaAvatares();
}
$('#avBtn').onclick=()=>ir('perfil');

/* ---------- ajustes, listas, backup ---------- */
function catList(){
  $('#catList').innerHTML=D.cats.map(c=>`<div class="row" style="align-items:center"><span style="flex:1">${esc(c.nome)}${c.api?' <small class="msg">(busca de anime)</small>':''}</span><button data-ren="${c.id}">Renomear</button><button data-del="${c.id}">Excluir</button></div>`).join('');
}
$('#catList').onclick=e=>{
  const r=e.target.closest('[data-ren]'),d=e.target.closest('[data-del]');
  if(r){const c=D.cats.find(c=>c.id===r.dataset.ren);const n=(prompt('Novo nome',c.nome)||'').trim();if(n){c.nome=n;save();catList();render()}}
  if(d){if(D.cats.length<2)return alert('Mantenha pelo menos uma lista.');
    if(confirm('Excluir esta lista e todos os itens dela?')){D.cats=D.cats.filter(c=>c.id!==d.dataset.del);D.itens=D.itens.filter(i=>i.cat!==d.dataset.del);D.cat=D.cats[0].id;save();catList();render()}}
};
function usoAtual(){
  $('#uso').textContent='Dados do site: '+fmtKB(usoKB());
  if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(e=>{if(e.quota)$('#uso').textContent+=' · espaço livre no navegador: cerca de '+fmtKB(Math.round((e.quota-(e.usage||0))/1024))}).catch(()=>{});
}
function abreCfg(){catList();usoAtual();$('#dCfg').showModal()}
$('#cfgBtn').onclick=abreCfg;
$('#limpa').onclick=()=>{limpaEmbutidas();save();usoAtual();render();alert('Pronto.')};
$('#fechaCfg').onclick=()=>$('#dCfg').close();
$('#exp').onclick=exportar;
$('#impB').onclick=()=>$('#impF').click();
$('#impF').onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());Object.assign(D,j);await gravar();location.reload()}catch(x){alert('Arquivo inválido.')}};

/* ---------- início ---------- */
async function boot(){
  idb=await abreDB();
  const salvo=await dbGet('dados');
  D=load(salvo);
  if(idb&&!salvo){
    /* primeira vez com IndexedDB: leva os dados antigos do localStorage e libera aquele espaço */
    if(await dbSet(D)){try{localStorage.removeItem(KEY)}catch(e){}}
  }
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  aplicaTema();cabeca();avatar();trava();
  if(typeof iniciaExtras==='function')iniciaExtras();
  render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();