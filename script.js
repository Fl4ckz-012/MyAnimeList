const $=s=>document.querySelector(s);
const ST={and:'Em andamento',nao:'Não assistido',ja:'Já assistido'};
const KEY='meu-caderno-v2';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cu=u=>{
  if(!u)return '';
  const s=String(u).trim();
  if(!s)return '';
  if(s.startsWith('data:'))return `background-image:url("${s}")`;
  return `background-image:url('${s.replace(/['"()\\\s]/g,c=>'%'+c.charCodeAt(0).toString(16))}')`;
};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const hoje=()=>new Date().toLocaleDateString('pt-BR');
/* listas de arquivos (definidas em molduras/lista.js e capas/lista.js) */
const listaMoldurasSrc=()=>(window.MOLDURAS||[]).map(f=>'molduras/'+encodeURIComponent(f));
const capas=()=>(window.CAPAS||[]).map(f=>({nome:f,src:'capas/'+encodeURIComponent(f)}));

function load(){
  let d;try{d=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  if(!d){try{const o=JSON.parse(localStorage.getItem('meu-caderno-v1'));if(o)d={
    itens:(o.animes||[]).map(a=>({id:a.id,cat:'anime',titulo:a.titulo,status:a.status,capa:a.capa,ano:a.ano,sit:a.sit,sin:a.sin,hist:a.hist||[]})),
    tarefas:(o.notas||[]).map(n=>({id:n.id,t:n.t,d:n.d,p:2,ok:n.ok})),tema:o.tema,avatar:o.avatar,frames:o.frames,frame:o.frame,pass:o.pass}}catch(e){}}
  d=d||{};Object.keys(d).forEach(k=>d[k]===undefined&&delete d[k]);
  d=Object.assign({nome:'Meu Caderno',cats:[{id:'anime',nome:'Animes',api:true},{id:'geral',nome:'Geral'}],itens:[],tarefas:[],avatar:'',frames:[],frame:-1,pass:'',cat:'anime',tam:150,tab:'lib'},d);
  d.tema=Object.assign({c1:'#14131f',c2:'#2a2550',ang:150,g:true,acc:'#e5383b',txt:'auto',tc:'#ffffff'},d.tema||{});
  /* molduras: guarda só o caminho; descarta as antigas embutidas (pesadas) */
  d.frames=[];
  if(d.moldura&&!listaMoldurasSrc().includes(d.moldura))d.moldura='';
  return d;
}
let D=load();

/* ---------- armazenamento ---------- */
function usoKB(){return Math.round((localStorage.getItem(KEY)||'').length*2/1024)}
function limpaEmbutidas(){
  D.frames=(D.frames||[]).filter(f=>!String(f).startsWith('data:'));
  if(String(D.avatar||'').startsWith('data:'))D.avatar='';
  D.itens.forEach(i=>{
    if(String(i.capa||'').startsWith('data:'))i.capa='';
    if(String(i.banner||'').startsWith('data:'))i.banner='';
  });
}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(D))}
  catch(e){
    if(confirm('O navegador ficou sem espaço. Remover as imagens embutidas antigas para liberar? As capas atingidas ficam vazias, e você pode buscar o anime de novo para recuperar.')){
      limpaEmbutidas();
      try{localStorage.setItem(KEY,JSON.stringify(D))}
      catch(e2){alert('Ainda sem espaço. Exporte o backup em Ajustes e limpe os dados do site no navegador.')}
    }
  }
}

/* ---------- tema com contraste automático ---------- */
function rl(h){const n=parseInt(h.slice(1),16);return[n>>16,(n>>8)&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)}
const ct=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
function melhorTexto(bgs){
  const cands=['#f7f5ff','#16121f'];
  return cands.map(c=>({c,m:Math.min(...bgs.map(b=>ct(rl(c),rl(b))))})).sort((a,b)=>b.m-a.m)[0].c;
}
function aplicaTema(){
  const t=D.tema,r=document.documentElement.style;
  const bgs=t.g?[t.c1,t.c2]:[t.c1];
  r.setProperty('--bg',t.g?`linear-gradient(${t.ang}deg,${t.c1},${t.c2})`:t.c1);
  r.setProperty('--bsolid',t.c1);
  r.setProperty('--acc',t.acc);
  r.setProperty('--onacc',melhorTexto([t.acc]));
  r.setProperty('--ink',t.txt==='claro'?'#f7f5ff':t.txt==='escuro'?'#16121f':t.txt==='custom'?t.tc:melhorTexto(bgs));
  r.setProperty('--w',D.tam+'px');
  $('#c1').value=t.c1;$('#c2').value=t.c2;$('#acc').value=t.acc;$('#gOn').checked=t.g;$('#gAng').value=t.ang;$('#txt').value=t.txt;$('#tc').value=t.tc;$('#tam').value=D.tam;
}
const PRESETS=[['#14131f','#14131f',0],['#0f2027','#2c5364',160],['#ff7ab6','#7b61ff',135],['#f12711','#f5af19',135],['#134e5e','#71b280',120],['#f6f1e7','#f6f1e7',0],['#232526','#414345',90],['#4568dc','#b06ab3',135],['#ffffff','#dfe9f3',160]];
$('#presets').innerHTML=PRESETS.map((p,i)=>`<button class="sw" data-i="${i}" style="background:${p[0]==p[1]?p[0]:`linear-gradient(${p[2]}deg,${p[0]},${p[1]})`}" aria-label="Tema ${i+1}"></button>`).join('');
$('#presets').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const p=PRESETS[b.dataset.i];Object.assign(D.tema,{c1:p[0],c2:p[1],ang:p[2],g:p[0]!=p[1]});save();aplicaTema()};
['c1','c2','acc','tc'].forEach(id=>$('#'+id).oninput=()=>{D.tema[id]=$('#'+id).value;save();aplicaTema()});
$('#gOn').oninput=()=>{D.tema.g=$('#gOn').checked;save();aplicaTema()};
$('#gAng').oninput=()=>{D.tema.ang=+$('#gAng').value;save();aplicaTema()};
$('#txt').onchange=()=>{D.tema.txt=$('#txt').value;save();aplicaTema()};
$('#tam').oninput=()=>{D.tam=+$('#tam').value;save();aplicaTema()};
$('#nomeOk').onclick=()=>{D.nome=$('#nomeIn').value.trim()||'Meu Caderno';save();cabeca()};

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
  $('#tabs').innerHTML=`<button class="${D.tab==='lib'?'on':''}" data-t="lib">Biblioteca</button><button class="${D.tab==='tar'?'on':''}" data-t="tar">Tarefas</button><button class="${D.tab==='cap'?'on':''}" data-t="cap">Capas</button>`;
  $('#cats').innerHTML=D.tab==='lib'?D.cats.map(c=>`<button class="${c.id===D.cat?'on':''}" data-c="${c.id}">${esc(c.nome)}</button>`).join('')+'<button data-c="+">＋ Lista</button>':'';
  D.tab==='lib'?lib():D.tab==='tar'?tar():capasTab();
}
$('#tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b){D.tab=b.dataset.t;V.mode='home';save();render()}};
$('#cats').onclick=e=>{
  const b=e.target.closest('[data-c]');if(!b)return;
  if(b.dataset.c==='+'){const n=(prompt('Nome da nova lista (ex.: Filmes, Séries, Jogos, Livros)')||'').trim();if(!n)return;
    D.cats.push({id:uid(),nome:n,api:confirm('É uma lista de animes? (OK liga a busca automática de dados e capa)')});D.cat=D.cats[D.cats.length-1].id}
  else D.cat=b.dataset.c;
  V={...V,mode:'home',st:'todos',q:''};save();render();
};

function capasTab(){
  const l=capas();
  $('#main').innerHTML=l.length
    ?`<p class="msg">${l.length} capas na pasta capas. Para ter mais, coloque a imagem na pasta e escreva o nome em capas/lista.js. Ao adicionar ou editar um item, use "Escolher capa da pasta".</p><div class="grid">${l.map(c=>`<div class="card"><div class="cv" style="${cu(c.src)}"></div><div class="tt" title="${esc(c.nome)}">${esc(c.nome)}</div></div>`).join('')}</div>`
    :'<div class="empty">Nenhuma capa ainda. Coloque as imagens na pasta capas e escreva os nomes em capas/lista.js.</div>';
}
function card(i){
  const pg=i.status==='and'&&+i.eps?`<div class="pg"><i style="width:${Math.min(100,(+i.ep||0)/i.eps*100)}%"></i></div>`:'';
  return `<button class="card" data-id="${i.id}"><div class="cv" style="${cu(i.capa)}">${i.capa?'':'Sem capa'}${i.nota!==''&&i.nota!=null?`<span class="bd">★ ${esc(i.nota)}</span>`:''}${i.fav?'<span class="fv">♥</span>':''}</div><div class="tt">${esc(i.titulo)}</div>${pg}</button>`;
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
    let l=all.filter(i=>(V.st==='todos'||V.st==='fav'&&i.fav||i.status===V.st)&&(!V.q||i.titulo.toLowerCase().includes(V.q.toLowerCase())));
    if(V.ord==='titulo')l=l.slice().sort((a,b)=>a.titulo.localeCompare(b.titulo));
    if(V.ord==='nota')l=l.slice().sort((a,b)=>(parseFloat(b.nota)||0)-(parseFloat(a.nota)||0));
    h+=`<div class="bar">${[['todos','Todos'],['and','Em andamento'],['nao','Não assistido'],['ja','Já assistido'],['fav','Favoritos']].map(([k,t])=>`<button data-st="${k}" class="${V.st===k?'on':''}">${t}</button>`).join('')}<select id="ord" style="width:auto"><option value="recente">Mais recentes</option><option value="titulo" ${V.ord==='titulo'?'selected':''}>A–Z</option><option value="nota" ${V.ord==='nota'?'selected':''}>Maior nota</option></select></div>
    <div class="grid">${l.map(card).join('')||'<div class="empty" style="grid-column:1/-1">Nenhum resultado.</div>'}</div>`;
  }else{
    const rail=(t,l,st)=>l.length?`<div class="sec"><h2>${t}</h2><button class="more" data-more="${st}">Ver mais</button></div><div class="rail">${l.map(card).join('')}</div>`:'';
    h+=rail('Em andamento',all.filter(i=>i.status==='and'),'and')+rail('Favoritos',all.filter(i=>i.fav),'fav')+rail('Não assistido',all.filter(i=>i.status==='nao'),'nao')+rail('Já assistido',all.filter(i=>i.status==='ja'),'ja');
  }
  $('#main').innerHTML=h;
}
$('#main').onclick=e=>{
  const c=e.target.closest('[data-id]'),m=e.target.closest('[data-more]'),s=e.target.closest('[data-st]');
  if(c)return abre(c.dataset.id);
  if(m){V.mode='all';V.st=m.dataset.more;return lib()}
  if(s){V.st=s.dataset.st;return lib()}
  if(e.target.id==='add')return abre(null);
  if(e.target.id==='vall'){V.mode=V.mode==='all'?'home':'all';V.st='todos';V.q='';return lib()}
  if(e.target.id==='rnd'){const l=D.itens.filter(i=>i.cat===D.cat&&i.status==='nao');return l.length?abre(l[Math.floor(Math.random()*l.length)].id):alert('Nada em "Não assistido" para sortear.')}
  const x=e.target.closest('[data-x]'),k=e.target.closest('[data-k]');
  if(k){const t=D.tarefas.find(t=>t.id===k.dataset.k);t.ok=k.checked;save();tar()}
  if(x){D.tarefas=D.tarefas.filter(t=>t.id!==x.dataset.x);save();tar()}
  const f=e.target.closest('[data-tf]');if(f){V.tf=f.dataset.tf;tar()}
  if(e.target.id==='tAdd')addTar();
};
$('#main').oninput=e=>{if(e.target.id==='q'){V.q=e.target.value;const p=e.target.selectionStart;lib();const q=$('#q');q.focus();q.setSelectionRange(p,p)}};
$('#main').onchange=e=>{if(e.target.id==='ord'){V.ord=e.target.value;lib()}};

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
    sin:limpaHtml(a.description)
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
    sin:a.synopsis||''
  }));
}

function abre(id){
  const it=id?D.itens.find(x=>x.id===id):{status:'nao'};
  const cat=D.cats.find(c=>c.id===D.cat);
  let capaSel=it.capa||'',bannerSel=it.banner||'';
  const bgUrl=imgUrl(it.banner)||imgUrl(it.capa)||'';
  const capaUrl=imgUrl(it.capa)||'';
  const linkUrl=normalizaLink(it.link);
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
          </div>
          <p class="hero-sin">${esc(it.sin||'Sem resumo.')}</p>
          <p style="margin:12px 0 0;display:flex;gap:8px;flex-wrap:wrap">
            ${linkUrl
              ? `<a href="${esc(linkUrl)}" target="_blank" rel="noopener noreferrer" class="hero-link">▶ Onde assistir / Abrir link</a>`
              : `<a href="${esc(buscaAssistir)}" target="_blank" rel="noopener noreferrer" class="hero-link">🔍 Onde assistir</a>`
            }
          </p>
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
    <div class="row"><input id="fL" placeholder="Link (onde assistir)" value="${esc(it.link)}"></div>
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
      $('#fT').value=a.titulo||'';if(!String(capaSel).startsWith('capas/'))capaSel=a.capa||'';bannerSel=a.banner||'';prev();
      $('#fA').value=a.ano||'';$('#fSit').value=a.sit||'';$('#fSin').value=a.sin||'';
      $('#fN').value=a.nota||'';$('#fEs').value=a.eps||'';$('#fres').innerHTML='<p class="msg">Dados e fundo preenchidos. Confira e salve.</p>'};
  }
  $('#fOk').onclick=async()=>{
    const t=$('#fT').value.trim();if(!t)return alert('Digite um título.');
    const st=$('#fS').value;
    const capa=capaSel,banner=bannerSel;
    const link=normalizaLink($('#fL').value);
    const dados={titulo:t,status:st,nota:$('#fN').value,ep:$('#fE').value,eps:$('#fEs').value,ano:$('#fA').value.trim(),sit:$('#fSit').value.trim(),capa,banner,link,sin:$('#fSin').value.trim(),obs:$('#fO').value.trim()};
    if(id){if(it.status!==st)(it.hist=it.hist||[]).push({s:st,d:hoje()});Object.assign(it,dados)}
    else D.itens.unshift({id:uid(),cat:D.cat,fav:false,hist:[{s:st,d:hoje()}],...dados});
    save();$('#dI').close();render();
  };
  if(id){
    $('#fFav').onclick=()=>{it.fav=!it.fav;save();render();abre(id)};
    $('#fDel').onclick=()=>{if(confirm('Excluir este item e o histórico dele?')){D.itens=D.itens.filter(x=>x.id!==id);save();$('#dI').close();render()}};
  }
}

/* ---------- tarefas ---------- */
function addTar(){
  const t=$('#tTxt').value.trim();if(!t)return;
  D.tarefas.unshift({id:uid(),t,d:$('#tData').value,p:+$('#tPri').value,ok:false});save();tar();
}
function tar(){
  const h0=new Date().toISOString().slice(0,10);
  let l=D.tarefas.filter(t=>V.tf==='todas'||(V.tf==='pend'?!t.ok:t.ok));
  l=l.slice().sort((a,b)=>(a.ok-b.ok)||(b.p-a.p)||((a.d||'9')>(b.d||'9')?1:-1));
  $('#main').innerHTML=`<div class="box"><div class="row"><input id="tTxt" placeholder="Nova tarefa ou lembrete"><input id="tData" type="date"><select id="tPri"><option value="2">Prioridade média</option><option value="3">Alta</option><option value="1">Baixa</option></select><button class="main" id="tAdd">Adicionar</button></div></div>
  <div class="bar">${[['pend','Pendentes'],['ok','Feitas'],['todas','Todas']].map(([k,t])=>`<button data-tf="${k}" class="${V.tf===k?'on':''}">${t}</button>`).join('')}</div>
  <div class="box">${l.length?l.map(t=>`<div class="tk ${t.ok?'ok':''}"><input type="checkbox" data-k="${t.id}" ${t.ok?'checked':''} aria-label="Concluir"><span>${esc(t.t)}${t.d?` <small class="${!t.ok&&t.d<h0?'late':'msg'}">${t.d.split('-').reverse().join('/')}${!t.ok&&t.d<h0?' (atrasada)':''}</small>`:''}</span><span class="pr p${t.p}" style="flex:none">${['','baixa','média','alta'][t.p]}</span><button data-x="${t.id}" aria-label="Excluir">✕</button></div>`).join(''):'<div class="empty">Nada por aqui.</div>'}</div>`;
  $('#tTxt').onkeydown=e=>{if(e.key==='Enter')addTar()};
}

/* ---------- avatar e molduras (somente as da pasta molduras) ---------- */
function avatar(){
  $('#avFoto').style.backgroundImage=D.avatar?`url('${D.avatar}')`:'none';
  const m=D.moldura||'';
  if(m)$('#avFrame').src=m;else $('#avFrame').removeAttribute('src');
  $('#avFrame').style.display=m?'block':'none';
  $('#frames').innerHTML=listaMoldurasSrc().map((f,i)=>`<button class="fr ${f===m?'on':''}" data-fr="${i}" aria-label="Moldura ${i+1}"><img src="${esc(f)}" alt="Moldura ${i+1}"></button>`).join('')||'<span class="msg">Nenhuma moldura ainda. Coloque PNGs na pasta molduras e liste em molduras/lista.js.</span>';
}
$('#avBtn').onclick=()=>{avatar();$('#dAv').showModal()};
$('#avSet').onclick=async()=>{const u=$('#avUrl').value.trim();if(!u)return;D.avatar=await salvaImg(u);save();avatar()};
$('#frNone').onclick=()=>{D.moldura='';save();avatar()};
$('#frames').onclick=e=>{const b=e.target.closest('[data-fr]');if(b){D.moldura=listaMoldurasSrc()[+b.dataset.fr];save();avatar()}};
$('#fechaAv').onclick=()=>$('#dAv').close();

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
function usoAtual(){$('#uso').textContent='Espaço usado: '+usoKB()+' KB de cerca de 5000 KB'}
$('#cfgBtn').onclick=()=>{catList();usoAtual();$('#dCfg').showModal()};
$('#limpa').onclick=()=>{limpaEmbutidas();save();usoAtual();render();alert('Pronto.')};
$('#fechaCfg').onclick=()=>$('#dCfg').close();
$('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(D)],{type:'application/json'}));a.download='meu-caderno-backup.json';a.click()};
$('#impB').onclick=()=>$('#impF').click();
$('#impF').onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());localStorage.setItem(KEY,JSON.stringify(Object.assign(D,j)));location.reload()}catch(x){alert('Arquivo inválido.')}};

aplicaTema();cabeca();avatar();trava();render();