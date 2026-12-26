/* ===== Recursos extras: Descobrir, Calendário, Conquistas, Gráficos, Lembretes, Backup, Nuvem e App ===== */

/* ---------- AniList ---------- */
async function aniQuery(query,variables,ms=12000){
  const r=await fetchComTimeout('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query,variables})},ms);
  if(!r.ok)throw new Error('AniList '+r.status);
  const j=await r.json();if(j.errors)throw new Error(j.errors[0].message);return j.data;
}
const tituloAni=m=>(m.title&&(m.title.english||m.title.romaji||m.title.native))||'';
function mediaParaItem(m,status){
  const cat=D.cats.find(c=>c.api)||D.cats[0];
  return{id:uid(),cat:cat.id,titulo:tituloAni(m),status,capa:(m.coverImage&&m.coverImage.large)||'',banner:m.bannerImage||'',ano:m.startDate&&m.startDate.year?String(m.startDate.year):'',sit:trad(m.status),eps:m.episodes||'',ep:'',nota:m.meanScore!=null?(m.meanScore/10).toFixed(1):'',sin:limpaHtml(m.description),gen:m.genres||[],aid:m.id,dur:m.duration||'',prox:m.nextAiringEpisode?{ep:m.nextAiringEpisode.episode,at:m.nextAiringEpisode.airingAt}:null,links:[],link:'',obs:'',fav:false,hist:[{s:status,d:hoje()}],add:Date.now(),atual:status==='and'?Date.now():0};
}

/* ---------- Descobrir ---------- */
const DESC={aba:'trend',q:'',pag:1,lista:[],mais:false,carr:false,erro:'',tok:0};
const DESC_ABAS=[['trend','Em alta'],['season','Temporada'],['pop','Populares'],['top','Melhor nota']];
const temporadaAtual=()=>{const d=new Date();return{season:['WINTER','SPRING','SUMMER','FALL'][Math.floor(d.getMonth()/3)],year:d.getFullYear()}};
async function descCarrega(reset){
  if(reset){DESC.pag=1;DESC.lista=[]}
  const tok=++DESC.tok;DESC.carr=true;DESC.erro='';descDesenha();
  const t=temporadaAtual(),v={page:DESC.pag};
  if(DESC.q){v.search=DESC.q;v.sort=['SEARCH_MATCH']}
  else{v.sort=[{trend:'TRENDING_DESC',season:'POPULARITY_DESC',pop:'POPULARITY_DESC',top:'SCORE_DESC'}[DESC.aba]];if(DESC.aba==='season'){v.season=t.season;v.year=t.year}}
  try{
    const d=await aniQuery(`query($page:Int,$sort:[MediaSort],$search:String,$season:MediaSeason,$year:Int){Page(page:$page,perPage:24){pageInfo{hasNextPage}media(type:ANIME,isAdult:false,sort:$sort,search:$search,season:$season,seasonYear:$year){id title{romaji english native}coverImage{large}bannerImage startDate{year}status episodes duration meanScore genres description(asHtml:false)nextAiringEpisode{airingAt episode}}}}`,v);
    if(tok!==DESC.tok)return;
    DESC.lista=DESC.lista.concat(d.Page.media);DESC.mais=!!d.Page.pageInfo.hasNextPage;
  }catch(e){if(tok!==DESC.tok)return;DESC.erro='Não consegui carregar agora (precisa de internet). Tente de novo em instantes.'}
  DESC.carr=false;descDesenha();
}
function descobrir(){
  $('#main').innerHTML=`<div class="bar">${DESC_ABAS.map(([k,t])=>`<button data-da="${k}" class="${DESC.aba===k&&!DESC.q?'on':''}">${t}</button>`).join('')}</div>
  <div class="bar"><input class="grow" id="dq" placeholder="Buscar anime para descobrir…" value="${esc(DESC.q)}"><button class="main" id="dgo">Buscar</button></div><div id="dcorpo"></div>`;
  $('#dq').onkeydown=e=>{if(e.key==='Enter')$('#dgo').click()};
  if(!DESC.lista.length&&!DESC.carr)descCarrega(true);else descDesenha();
}
function descDesenha(){
  const c=$('#dcorpo');if(!c)return;
  const naLista=a=>D.itens.some(i=>i.aid===a.id);
  c.innerHTML=(DESC.erro?`<p class="msg">${esc(DESC.erro)}</p>`:'')
   +`<div class="grid">${DESC.lista.map(a=>`<div class="card" role="button" tabindex="0" data-dm="${a.id}"><div class="cv" style="${cu(a.coverImage&&a.coverImage.large)}">${a.meanScore!=null?`<span class="bd">★ ${(a.meanScore/10).toFixed(1)}</span>`:''}${naLista(a)?'<span class="epb">Na lista</span>':''}</div><div class="tt" title="${esc(tituloAni(a))}">${esc(tituloAni(a))}</div></div>`).join('')}</div>`
   +(DESC.carr?'<p class="msg">Carregando…</p>':'')
   +(DESC.mais&&!DESC.carr?'<div class="row" style="margin-top:12px"><button id="dmais">Carregar mais</button></div>':'');
}
function descDetalhe(id){
  const a=DESC.lista.find(x=>String(x.id)===String(id));if(!a)return;
  const ja=D.itens.find(i=>i.aid===a.id),bg=a.bannerImage||(a.coverImage&&a.coverImage.large)||'';
  $('#dI').innerHTML=`<div class="hero">${bg?`<img class="hero-img" src="${esc(bg)}" alt="" onerror="this.style.display='none'"><div class="hero-grad"></div>`:''}<div class="hero-body"><div class="hero-top"><div class="big" style="${cu(a.coverImage&&a.coverImage.large)}"></div><div class="hero-meta"><h2 class="hero-title">${esc(tituloAni(a))}</h2>
    <div class="hero-badges">${a.startDate&&a.startDate.year?`<span class="pill">${a.startDate.year}</span>`:''}<span class="pill">${esc(trad(a.status))}</span>${a.episodes?`<span class="pill">${a.episodes} eps</span>`:''}${a.meanScore!=null?`<span class="pill star">★ ${(a.meanScore/10).toFixed(1)}</span>`:''}${(a.genres||[]).slice(0,4).map(g=>`<span class="pill">${esc(g)}</span>`).join('')}</div>
    <p class="hero-sin">${esc(limpaHtml(a.description)||'Sem resumo.')}</p>${a.nextAiringEpisode?`<p class="msg">Próximo episódio (${a.nextAiringEpisode.episode}): ${esc(fmtProx(a.nextAiringEpisode.airingAt))}</p>`:''}</div></div></div></div>
    <div class="modal-pad" style="padding-top:0"><div class="row">${ja?`<span class="msg" style="align-self:center">Já está na sua lista (${ST[ja.status]}).</span>`:`<select id="dSt"><option value="nao">Não assistido</option><option value="and">Em andamento</option><option value="ja">Já assistido</option></select><button class="main" id="dAdd">Adicionar à lista</button>`}<button id="dX">Fechar</button></div></div>`;
  $('#dI').showModal();
  $('#dX').onclick=()=>$('#dI').close();
  if($('#dAdd'))$('#dAdd').onclick=()=>{const st=$('#dSt').value,it=mediaParaItem(a,st);if(st==='ja'&&+it.eps)it.ep=String(it.eps);D.itens.unshift(it);save();$('#dI').close();toast('Adicionado: '+it.titulo);descDesenha()};
}

/* ---------- Calendário de próximos episódios ---------- */
async function calAtualiza(forcar){
  const nao=!!V.calNao,lista=D.itens.filter(i=>i.status==='and'||(nao&&i.status==='nao'));
  for(const i of lista.filter(i=>!i.aid&&!i.aidTent).slice(0,8)){
    i.aidTent=true;
    try{const d=await aniQuery('query($s:String){Media(search:$s,type:ANIME){id}}',{s:i.titulo});if(d.Media&&d.Media.id)i.aid=d.Media.id}catch(e){}
  }
  const ids=lista.filter(i=>i.aid&&(forcar||!i.proxTs||Date.now()-i.proxTs>6*36e5)).map(i=>i.aid);
  for(let k=0;k<ids.length;k+=50){
    const d=await aniQuery('query($ids:[Int]){Page(perPage:50){media(id_in:$ids,type:ANIME){id nextAiringEpisode{airingAt episode}}}}',{ids:ids.slice(k,k+50)});
    d.Page.media.forEach(m=>D.itens.filter(i=>i.aid===m.id).forEach(i=>{i.prox=m.nextAiringEpisode?{ep:m.nextAiringEpisode.episode,at:m.nextAiringEpisode.airingAt}:null;i.proxTs=Date.now()}));
  }
  save();
}
const diaRotulo=at=>{const d=new Date(at*1000),h=new Date(),dd=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(h.getFullYear(),h.getMonth(),h.getDate()))/864e5);return dd<=0?'Hoje':dd===1?'Amanhã':d.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit'})};
async function calendario(forcar){
  const nao=!!V.calNao;
  $('#main').innerHTML=`<div class="bar"><label style="flex:none"><input type="checkbox" id="calNao" ${nao?'checked':''}> Incluir "Não assistido"</label><button id="calAtual">Atualizar horários</button></div><div id="calCorpo"><p class="msg">Buscando horários…</p></div>`;
  let erro='';
  try{await calAtualiza(forcar)}catch(e){erro='Não consegui atualizar os horários agora (precisa de internet). Mostrando o que já estava salvo.'}
  if(D.tab!=='cal'||!$('#calCorpo'))return;
  const base=D.itens.filter(i=>i.status==='and'||(nao&&i.status==='nao'));
  const com=base.filter(i=>i.prox&&i.prox.at*1000>Date.now()-36e5).sort((a,b)=>a.prox.at-b.prox.at);
  const sem=base.filter(i=>!com.includes(i));
  let h=erro?`<p class="msg">${esc(erro)}</p>`:'',ult='';
  if(!base.length)h+='<div class="empty">Nenhum anime em andamento. Quando você marcar algum como "Em andamento", os próximos episódios aparecem aqui.</div>';
  com.forEach(i=>{const r=diaRotulo(i.prox.at);if(r!==ult){h+=`<div class="sec"><h2>${esc(r)}</h2></div>`;ult=r}
    h+=`<div class="cal-it" role="button" tabindex="0" data-cj="${i.id}"><div class="cal-img" style="${cu(i.capa)}"></div><div><b>${esc(i.titulo)}</b><br><span class="msg">Episódio ${i.prox.ep} · ${esc(fmtProx(i.prox.at))}</span></div></div>`});
  if(sem.length)h+=`<div class="sec"><h2>Sem episódio agendado</h2></div><p class="msg">Séries já completas ou que a fonte não conseguiu ligar pelo título. Abra o anime e confira o nome.</p>`+sem.map(i=>`<div class="cal-it" role="button" tabindex="0" data-cj="${i.id}"><div class="cal-img" style="${cu(i.capa)}"></div><div><b>${esc(i.titulo)}</b><br><span class="msg">${i.aid?'Sem próximo episódio conhecido':'Não encontrado na fonte'}</span></div></div>`).join('');
  $('#calCorpo').innerHTML=h;
}

/* ---------- cliques das abas novas ---------- */
function extrasClick(e){
  const t=e.target;let b;
  if((b=t.closest('[data-da]'))){DESC.aba=b.dataset.da;DESC.q='';DESC.lista=[];descobrir();return true}
  if(t.id==='dgo'){DESC.q=$('#dq').value.trim();DESC.lista=[];descobrir();return true}
  if(t.id==='dmais'){DESC.pag++;descCarrega(false);return true}
  if((b=t.closest('[data-dm]'))){descDetalhe(b.dataset.dm);return true}
  if(t.id==='calAtual'){calendario(true);return true}
  if(t.id==='calNao'){V.calNao=t.checked;calendario();return true}
  if((b=t.closest('[data-cj]'))){abre(b.dataset.cj);return true}
  if((b=t.closest('[data-chadd]'))){charAdd(+b.dataset.chadd);return true}
  if((b=t.closest('[data-chup]'))){charMove(+b.dataset.chup,-1);return true}
  if((b=t.closest('[data-chdn]'))){charMove(+b.dataset.chdn,1);return true}
  if((b=t.closest('[data-chrm]'))){charRemove(+b.dataset.chrm);return true}
  if(t.id==='chGo'){charsBusca();return true}
  if((b=t.closest('[data-rkplay]'))){rankAnimTocar(ranksLista()[+b.dataset.rkplay]);return true}
  if((b=t.closest('[data-rkgo]'))){rankMove(+b.dataset.rkgo);return true}
  if((b=t.closest('[data-rksel]'))){RK.sel=+b.dataset.rksel;ranksTab();return true}
  if(t.closest('[data-rkopen]')){RK.sel=null;ir('ranks');return true}
  return false;
}

/* ---------- Conquistas e molduras desbloqueáveis ---------- */
const CQ_TXT={itens:'itens na lista',concluidos:'animes concluídos',eps:'episódios assistidos',fav:'favoritos',notas:'itens avaliados',tarefas:'tarefas concluídas',dias:'dias de uso'};
const CONQ=[['itens',10],['itens',50],['itens',150],['concluidos',5],['concluidos',25],['concluidos',50],['concluidos',100],['eps',100],['eps',500],['eps',1000],['fav',10],['notas',10],['notas',30],['tarefas',10],['tarefas',25],['tarefas',100],['dias',7],['dias',30],['dias',100]].map(([k,n])=>({id:k+'-'+n,k,n,t:n+' '+CQ_TXT[k]}));
function reqTexto(id){const mm=/^nivel-(\d+)$/.exec(id);if(mm)return 'nível '+mm[1];const c=CONQ.find(x=>x.id===id);return c?c.t:id}
const epsVistos=i=>i.status==='ja'&&+i.eps?+i.eps:(+i.ep||0);
function metricas(){
  const it=D.itens;
  return{itens:it.length,concluidos:it.filter(i=>i.status==='ja').length,eps:it.reduce((a,i)=>a+epsVistos(i),0),fav:it.filter(i=>i.fav).length,notas:it.filter(i=>i.nota!==''&&i.nota!=null).length,tarefas:D.feitas||0,dias:Math.max(0,Math.floor((Date.now()-new Date(D.desde+'T00:00:00'))/864e5))};
}
const molduraSrc=arq=>'molduras/'+encodeURIComponent(nomeArq(arq,'molduras'));
function molduraBloq(src){
  if(D.livre||D.desb.includes(src))return null;
  const map=window.DESBLOQUEIO||{},k=Object.keys(map).find(a=>molduraSrc(a)===src);
  return k&&(CONQ.some(c=>c.id===map[k])||/^nivel-\d+$/.test(map[k]))?map[k]:null;
}
function checaConquistas(){
  const m=metricas(),ok=CONQ.filter(c=>m[c.k]>=c.n).map(c=>c.id),primeira=!Array.isArray(D.conq);
  const novas=primeira?[]:ok.filter(id=>!D.conq.includes(id));let mudou=false;
  if(primeira||novas.length){D.conq=ok;mudou=true}
  Object.entries(window.DESBLOQUEIO||{}).forEach(([arq,cond])=>{const src=molduraSrc(arq);if(condOk(cond,ok)&&!D.desb.includes(src)){D.desb.push(src);mudou=true;if(!primeira)toast('Moldura desbloqueada: '+arq.replace(/\.[^.]+$/,''))}});
  if(D.moldura&&!D.desb.includes(D.moldura)){D.desb.push(D.moldura);mudou=true}
  novas.forEach(id=>toast('Conquista: '+reqTexto(id)));
  if(mudou)save();
  checaNivel();
}
function conquistasHtml(){
  const m=metricas(),map=window.DESBLOQUEIO||{};
  const frDe=id=>Object.entries(map).filter(([a,c])=>c===id).map(([a])=>molduraSrc(a));
  const feitas=CONQ.filter(c=>m[c.k]>=c.n).length;
  return `<div class="sec"><h2>Conquistas (${feitas}/${CONQ.length})</h2></div><div class="conqs">${CONQ.map(c=>{const v=Math.min(m[c.k],c.n),ok=m[c.k]>=c.n,fr=frDe(c.id);
    return `<div class="conq ${ok?'ok':''}"><b>${ok?'✓ ':''}${esc(c.t)}</b><div class="pg"><i style="width:${v/c.n*100}%"></i></div><small class="msg">${v}/${c.n}${fr.length?' · libera:':''}</small>${fr.length?`<div class="cfr">${fr.map(f=>`<img src="${esc(f)}" alt="" ${semImg}>`).join('')}</div>`:''}</div>`}).join('')}</div>`;
}

/* ---------- Estatísticas e gráficos ---------- */
function tempoTile(){
  let min=0,eps=0;D.itens.forEach(i=>{const e=epsVistos(i);eps+=e;min+=e*(+i.dur||24)});
  const h=min/60;
  return `<div class="stat"><b>${eps}</b><span>Episódios assistidos</span></div><div class="stat"><b>${h>=48?(h/24).toFixed(1)+' dias':Math.round(h)+' h'}</b><span>Tempo assistido (estimado)</span></div>`;
}
const mesChave=d=>{const m=String(d||'').match(/(\d{2})\/(\d{2})\/(\d{4})/);return m?m[3]+'-'+m[2]:''};
function graficosHtml(){
  const barras=(obj,n)=>{const l=Object.entries(obj).sort((a,b)=>b[1]-a[1]).slice(0,n),mx=l[0]?l[0][1]:1;return l.map(([k,v])=>`<div class="gbar"><span>${esc(k)}</span><div class="pg"><i style="width:${v/mx*100}%"></i></div><b>${v}</b></div>`).join('')};
  const g={},ge={};
  D.itens.forEach(i=>(i.gen||[]).forEach(x=>{g[x]=(g[x]||0)+1;const e=epsVistos(i);if(e)ge[x]=(ge[x]||0)+e}));
  const vazio='<p class="msg">Aparece aqui quando você adiciona animes pela busca ou pelo Descobrir.</p>';
  const meses=[],h=new Date();
  for(let k=5;k>=0;k--){const d=new Date(h.getFullYear(),h.getMonth()-k,1);meses.push({k:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),n:d.toLocaleDateString('pt-BR',{month:'short'}),a:0,c:0})}
  D.itens.forEach(i=>{const hs=i.hist||[],ad=i.add?new Date(i.add):null,ka=ad?ad.getFullYear()+'-'+String(ad.getMonth()+1).padStart(2,'0'):mesChave(hs[0]&&hs[0].d);
    const m1=meses.find(x=>x.k===ka);if(m1)m1.a++;
    hs.filter(x=>x.s==='ja').forEach(x=>{const m2=meses.find(y=>y.k===mesChave(x.d));if(m2)m2.c++})});
  const mx=Math.max(1,...meses.flatMap(m=>[m.a,m.c]));
  return `<div class="sec"><h2>Gráficos</h2></div><div class="box"><h3 style="margin-top:0">Animes por gênero</h3>${barras(g,8)||vazio}<h3>Mais assistidos (episódios por gênero)</h3>${barras(ge,5)||vazio}
  <h3>Últimos 6 meses</h3><div class="mcols">${meses.map(m=>`<div class="mcol"><div class="mbars"><i class="a" style="height:${m.a/mx*100}%" title="Adicionados: ${m.a}"></i><i class="c" style="height:${m.c/mx*100}%" title="Concluídos: ${m.c}"></i></div><small>${esc(m.n)}</small></div>`).join('')}</div>
  <p class="msg"><span class="dot a"></span> adicionados <span class="dot c"></span> concluídos</p></div>`;
}

/* ---------- Lembretes e notificações ---------- */
function notifica(titulo,corpo){
  toast(titulo+(corpo?': '+corpo:''));
  if(!D.notif||!('Notification' in window)||Notification.permission!=='granted')return;
  const op={body:corpo||'',icon:'icons/icon-192.png',tag:'caderno'};
  const fallback=()=>{try{new Notification(titulo,op)}catch(e){}};
  if(navigator.serviceWorker&&navigator.serviceWorker.ready)navigator.serviceWorker.ready.then(r=>r.showNotification(titulo,op)).catch(fallback);else fallback();
}
function checaLembretes(){
  const agora=new Date();let mudou=false;
  D.tarefas.forEach(t=>{
    if(t.ok||!t.d||!t.h)return;
    const quando=new Date(t.d+'T'+t.h),chave=t.d+'T'+t.h;
    if(agora>=quando&&t.nt!==chave&&agora-quando<864e5*2){t.nt=chave;mudou=true;notifica('Lembrete: '+t.t,t.desc?t.desc.slice(0,120):'')}
  });
  if(mudou){save();if(D.tab==='tar')tar()}
}

/* ---------- Backup: lembrete ---------- */
function backupAviso(){
  if(!(+D.bkDias)||!D.itens.length||(D.bkAdia&&Date.now()<D.bkAdia))return '';
  const ult=D.bk?new Date(D.bk):new Date(D.desde+'T00:00:00'),dias=Math.floor((Date.now()-ult)/864e5);
  if(dias<D.bkDias)return '';
  return `<div class="aviso"><span>${D.bk?`Faz ${dias} dias desde o último backup.`:'Você ainda não fez backup dos seus dados.'}</span><span class="row" style="margin:0;flex:none"><button class="main" data-bk="ja">Fazer backup</button><button data-bk="depois">Lembrar depois</button></span></div>`;
}
function backupAcao(a){if(a==='ja')exportar();else{D.bkAdia=Date.now()+3*864e5;save()}render()}

/* ---------- Nuvem (GitHub Gist) ---------- */
const GH='https://api.github.com/gists';
const ghH=()=>({Authorization:'Bearer '+D.sync.token,Accept:'application/vnd.github+json','Content-Type':'application/json'});
const syncMsg=t=>{const e=$('#xSyncT');if(e)e.textContent=t};
async function nuvemEnvia(){
  if(!D.sync.token)return syncMsg('Cole seu token do GitHub primeiro.');
  syncMsg('Enviando…');
  try{
    const p={...D};delete p.sync;
    const body={description:'My AL (backup)',files:{'meu-caderno.json':{content:JSON.stringify(p)}}};
    let r;
    if(D.sync.gist){
      const chk=await fetch(GH+'/'+D.sync.gist,{headers:ghH()});
      if(chk.ok){const j=await chk.json();if(D.sync.ts&&j.updated_at>D.sync.ts&&!confirm('A nuvem tem alterações mais novas que as deste aparelho. Sobrescrever mesmo assim?'))return syncMsg('Envio cancelado.')}
      r=await fetch(GH+'/'+D.sync.gist,{method:'PATCH',headers:ghH(),body:JSON.stringify(body)});
    }else r=await fetch(GH,{method:'POST',headers:ghH(),body:JSON.stringify({...body,public:false})});
    if(!r.ok)throw new Error(r.status===401?'token inválido':'erro '+r.status);
    const j=await r.json();D.sync.gist=j.id;D.sync.ts=j.updated_at;save();syncMsg('Enviado em '+new Date().toLocaleString('pt-BR')+'.');
  }catch(e){syncMsg('Não consegui enviar: '+e.message)}
}
async function nuvemBaixa(){
  if(!D.sync.token)return syncMsg('Cole seu token do GitHub primeiro.');
  syncMsg('Procurando…');
  try{
    let id=D.sync.gist;
    if(!id){
      const l=await fetch(GH+'?per_page=100',{headers:ghH()});if(!l.ok)throw new Error(l.status===401?'token inválido':'erro '+l.status);
      const g=(await l.json()).find(x=>x.files&&x.files['meu-caderno.json']);
      if(!g)return syncMsg('Ainda não há backup na nuvem. Use "Enviar para a nuvem" no aparelho que tem os dados.');
      id=g.id;
    }
    const r=await fetch(GH+'/'+id,{headers:ghH()});if(!r.ok)throw new Error('erro '+r.status);
    const j=await r.json(),f=j.files['meu-caderno.json'];if(!f)throw new Error('arquivo não encontrado');
    const txt=f.truncated?await(await fetch(f.raw_url)).text():f.content;
    if(!confirm('Substituir os dados deste aparelho pelos da nuvem (salvos em '+new Date(j.updated_at).toLocaleString('pt-BR')+')?'))return syncMsg('Cancelado.');
    const sync={...D.sync,gist:id,ts:j.updated_at};
    D=load(JSON.parse(txt));D.sync=sync;save();aplicaTema();aplicaExtras();avatar();cabeca();render();syncMsg('Dados baixados da nuvem.');
  }catch(e){syncMsg('Não consegui baixar: '+e.message)}
}

/* ---------- Foto de perfil: enviar do aparelho, link e histórico ---------- */
/* Reduz a imagem (até 512 px) e devolve um texto (data URL) que fica guardado no próprio site. */
async function reduzImagem(fonte,max=512,q=0.86){
  let bmp;
  try{bmp=await createImageBitmap(fonte)}
  catch(e){bmp=await new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error('formato'));im.src=URL.createObjectURL(fonte)})}
  const w0=bmp.width||bmp.naturalWidth,h0=bmp.height||bmp.naturalHeight,sc=Math.min(1,max/Math.max(w0,h0));
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w0*sc));c.height=Math.max(1,Math.round(h0*sc));
  const g=c.getContext('2d');g.drawImage(bmp,0,0,c.width,c.height);
  if(bmp.close)bmp.close();
  let url=c.toDataURL('image/webp',q);
  if(!url.startsWith('data:image/webp')){g.globalCompositeOperation='destination-over';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);url=c.toDataURL('image/jpeg',q)}
  return url;
}
/* Baixa a imagem do link. Se o site de origem bloquear, tenta por um serviço de imagens (wsrv.nl). */
async function baixaImagem(url){
  const tenta=async u=>{try{const r=await fetchComTimeout(u,{},10000);if(!r.ok)return null;const b=await r.blob();return b.type&&b.type.startsWith('image/')?b:null}catch(e){return null}};
  return (await tenta(url))||(await tenta('https://wsrv.nl/?url='+encodeURIComponent(url)+'&w=640&h=640&fit=inside&we&output=webp'));
}
const imagemCarrega=u=>new Promise(ok=>{const im=new Image(),t=setTimeout(()=>ok(false),8000);im.referrerPolicy='no-referrer';im.onload=()=>{clearTimeout(t);ok(true)};im.onerror=()=>{clearTimeout(t);ok(false)};im.src=u});
function guardaFoto(o){
  D.fotos=D.fotos||[];
  let f=D.fotos.find(x=>x.src===o.src||(o.orig&&x.orig===o.orig&&!x.remota===!o.remota));
  if(f){f.src=o.src;f.th=o.th||f.th;f.remota=!!o.remota;f.t=Date.now()}
  else f={id:uid(),src:o.src,th:o.th||'',orig:o.orig||'',remota:!!o.remota,t:Date.now()};
  D.fotos=[f,...D.fotos.filter(x=>x!==f)].slice(0,100);
  D.avatar=f.src;save();avatar();render();toast('Foto atualizada');
}
async function usarFotoUrl(u){
  u=normalizaLink(u);if(!u)return;
  toast('Baixando a imagem…');
  const b=await baixaImagem(u);let src=null,th='',remota=false;
  if(b){try{src=await reduzImagem(b,512);th=await reduzImagem(b,128,0.8)}catch(e){src=null}}
  if(!src){
    if(await imagemCarrega(u)){src=u;th=u;remota=true}
    else return toast('Não consegui carregar essa imagem. Baixe a foto no aparelho e use "Enviar do aparelho".');
  }
  guardaFoto({src,th,orig:u,remota});
}
async function usarFotoArquivo(f){
  if(!f.type||!f.type.startsWith('image/'))return toast('Esse arquivo não é uma imagem.');
  try{guardaFoto({src:await reduzImagem(f,512),th:await reduzImagem(f,128,0.8),orig:'',remota:false})}
  catch(e){toast('Não consegui ler essa imagem. Tente JPG, PNG ou WebP.')}
}
function usaFotoHist(id){const f=(D.fotos||[]).find(x=>x.id===id);if(!f)return;D.avatar=f.src;save();avatar();render()}
function removeFotoHist(id){
  const f=(D.fotos||[]).find(x=>x.id===id);if(!f)return;
  D.fotos=D.fotos.filter(x=>x.id!==id);if(D.avatar===f.src)D.avatar='';
  save();avatar();render();
}

/* ---------- Molduras: ajuste automático de tamanho ---------- */
/* Lê a moldura e acha (1) o tamanho externo e (2) a abertura onde fica a foto. */
function analisaMoldura(a,cw,ch){
  const T=40,op=(x,y)=>x>=0&&y>=0&&x<cw&&y<ch&&a[(y*cw+x)*4+3]>T;
  let x0=cw,y0=ch,x1=-1,y1=-1;
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(op(x,y)){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return{ok:false};
  let cx=(x0+x1+1)/2,cy=(y0+y1+1)/2,rs=[];
  const q=(arr,p)=>arr[Math.floor((arr.length-1)*p)],lim=Math.max(cw,ch);
  for(let it=0;it<4;it++){
    const px=[],py=[];rs=[];
    for(let k=0;k<72;k++){
      const dx=Math.cos(k*Math.PI/36),dy=Math.sin(k*Math.PI/36);let r=0,hit=false;
      for(;r<lim;r+=0.5){const x=Math.floor(cx+dx*r),y=Math.floor(cy+dy*r);if(x<0||y<0||x>=cw||y>=ch)break;if(op(x,y)){hit=true;break}}
      if(hit){px.push(cx+dx*r);py.push(cy+dy*r);rs.push(r)}
    }
    if(px.length<40)return{ok:false};
    px.sort((u,v)=>u-v);py.sort((u,v)=>u-v);
    cx=(q(px,.1)+q(px,.9))/2;cy=(q(py,.1)+q(py,.9))/2;
  }
  rs.sort((u,v)=>u-v);
  const hd=2*q(rs,.5);
  if(hd<0.08*lim)return{ok:false};
  return{ok:true,cw,ch,ox:x0,oy:y0,ow:x1-x0+1,oh:y1-y0+1,hcx:cx,hcy:cy,hd};
}
const MOLD_M=new Map();
function molduraMetricas(src){
  if(MOLD_M.has(src))return MOLD_M.get(src);
  const p=new Promise(res=>{
    const im=new Image();
    im.onload=()=>{
      try{
        const sc=256/Math.max(im.naturalWidth,im.naturalHeight),cw=Math.max(1,Math.round(im.naturalWidth*sc)),ch=Math.max(1,Math.round(im.naturalHeight*sc));
        const c=document.createElement('canvas');c.width=cw;c.height=ch;
        const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,cw,ch);
        res(analisaMoldura(g.getImageData(0,0,cw,ch).data,cw,ch));
      }catch(e){res({ok:false})}
    };
    im.onerror=()=>res({ok:false});
    im.src=src;
  });
  MOLD_M.set(src,p);return p;
}
/* Calcula onde ficam a moldura e a foto (em frações do quadrado do avatar). */
function layoutMoldura(M,modo,ins){
  const k=0.72,max=1.12,fino=Math.min(1.25,Math.max(0.7,1+(11-(ins==null?11:ins))/60)),outer=Math.max(M.ow,M.oh);
  const f=modo==='externo'?1/outer:Math.min(k/M.hd,max/outer);
  const fl=modo==='externo'?0.5-(M.ox+M.ow/2)*f:0.5-M.hcx*f,ft=modo==='externo'?0.5-(M.oy+M.oh/2)*f:0.5-M.hcy*f;
  const d=M.hd*f*1.02*fino;
  return{fl,ft,fw:M.cw*f,fh:M.ch*f,d,pl:fl+M.hcx*f-d/2,pt:ft+M.hcy*f-d/2};
}
async function ajustaAvatares(){
  const modo=D.molAuto||'off',m=D.moldura||'',els=[...document.querySelectorAll('.av')];
  const limpa=()=>els.forEach(a=>{const fo=a.querySelector('.foto'),fr=a.querySelector('.frame');
    if(fo)['inset','left','top','width','height'].forEach(p=>fo.style.removeProperty(p));
    if(fr)['inset','left','top','width','height','object-fit'].forEach(p=>fr.style.removeProperty(p))});
  if(!m||modo==='off'){limpa();return}
  const M=await molduraMetricas(m);
  if(m!==(D.moldura||'')||modo!==(D.molAuto||'off'))return;
  if(!M.ok){limpa();return}
  const L=layoutMoldura(M,modo,D.ins),pc=v=>(v*100).toFixed(2)+'%';
  document.querySelectorAll('.av').forEach(a=>{
    const fo=a.querySelector('.foto'),fr=a.querySelector('.frame');
    if(fo){fo.style.setProperty('inset','auto');fo.style.left=pc(L.pl);fo.style.top=pc(L.pt);fo.style.width=pc(L.d);fo.style.height=pc(L.d)}
    if(fr){fr.style.setProperty('inset','auto');fr.style.left=pc(L.fl);fr.style.top=pc(L.ft);fr.style.width=pc(L.fw);fr.style.height=pc(L.fh);fr.style.setProperty('object-fit','fill')}
  });
}

/* ---------- Fundo em imagem animada (com fundos exclusivos protegidos por código) ---------- */
/* Os fundos comuns vêm de window.FUNDOS e os exclusivos de window.FUNDOS_BLOQ (fundos/lista.js).
   O código fica em window.FUNDOS_CODIGO. A liberação vale enquanto a aba/app estiver aberta. */
const fundoDesbloq=()=>sessionStorage.getItem('fundoOk')==='1';
function fundoLista(){
  const mk=(f,bloq)=>{const n=nomeArq(f,'fundos');return{nome:n,src:'fundos/'+encodeURIComponent(n),bloq}};
  const F=window.FUNDOS,B=window.FUNDOS_BLOQ;
  const a=F?(Array.isArray(F)?F:Object.values(F).flat()):[];
  const b=Array.isArray(B)?B:[];
  return [...a.filter(f=>String(f).trim()).map(f=>mk(f,false)),...b.filter(f=>String(f).trim()).map(f=>mk(f,true))];
}
const fundoImgAtiva=()=>{
  if(discretoLer())return false;
  const f=D.fundo;if(!f||f.modo!=='imagem'||!f.src)return false;
  const x=fundoLista().find(y=>y.src===f.src);
  return !!x&&(!x.bloq||fundoDesbloq());
};
function aplicaFundoImg(){
  const f=D.fundo,on=fundoImgAtiva(),el=$('#bgimg'),ov=$('#bgov'),lista=fundoLista(),ok=fundoDesbloq(),temB=lista.some(x=>x.bloq);
  if(on){
    const aj={cobrir:'cover',conter:'contain',esticar:'100% 100%',repetir:'auto'}[f.ajuste]||'cover';
    el.style.cssText=`display:block;inset:${f.desfoque?'-40px':'0'};background-image:url('${f.src}');background-size:${aj};background-repeat:${f.ajuste==='repetir'?'repeat':'no-repeat'};background-position:center;filter:blur(${f.desfoque}px)`;
    ov.style.cssText=`display:block;background:rgba(0,0,0,${f.escurecer/100})`;
  }else{el.style.cssText='display:none';ov.style.cssText='display:none'}
  const dlg=$('#dCfg');dlg.dataset.img=on?'1':'0';
  $('#grpImg').hidden=f.modo!=='imagem';
  $('#fmTema').classList.toggle('on',f.modo!=='imagem');$('#fmImg').classList.toggle('on',f.modo==='imagem');
  $('#fjAjuste').value=f.ajuste;$('#fjEsc').value=f.escurecer;$('#fjBlur').value=f.desfoque;
  $('#fundoGal').innerHTML=lista.map(x=>x.bloq&&!ok
    ?`<button type="button" class="fu lock" data-fu-lock="1" title="Exclusivo: precisa do código" aria-label="Fundo bloqueado">🔒</button>`
    :`<button type="button" class="fu ${x.src===f.src?'on':''}" data-fu="${esc(x.src)}" title="${esc(decodeURIComponent(x.nome))}"><img src="${esc(x.src)}" alt="" loading="lazy" ${semImg}></button>`).join('');
  $('#fundoCodRow').hidden=!temB||ok;
  $('#fundoBloqRow').hidden=!temB||!ok;
  const sel=lista.find(x=>x.src===f.src);
  $('#fundoNota').textContent=typeof window.FUNDOS==='undefined'?'O arquivo fundos/lista.js não foi carregado ou tem erro. Confira se o index.html carrega essa lista.':!lista.length?'Nenhum fundo na lista. Coloque o arquivo na pasta fundos e escreva o nome em fundos/lista.js.':discretoLer()&&f.modo==='imagem'?'Modo discreto ligado: o fundo em imagem fica escondido.':f.modo==='imagem'&&!f.src?'Escolha um fundo acima.':f.modo==='imagem'&&sel&&sel.bloq&&!on?'Este fundo é exclusivo. Digite o código para usar.':f.modo==='imagem'&&!on?'O fundo escolhido não está mais na lista. Escolha outro.':'';
}
function iniciaFundoImg(){
  $('#fmTema').onclick=()=>{D.fundo.modo='tema';save();aplicaTema()};
  $('#fmImg').onclick=()=>{D.fundo.modo='imagem';save();aplicaTema()};
  $('#fundoGal').onclick=e=>{
    if(e.target.closest('[data-fu-lock]')){toast('Digite o código abaixo para liberar');const c=$('#fundoCod');if(c)c.focus();return}
    const b=e.target.closest('[data-fu]');
    if(b){D.fundo.src=b.dataset.fu;D.fundo.modo='imagem';save();aplicaTema()}
  };
  $('#fundoCodOk').onclick=()=>{
    const cod=String(window.FUNDOS_CODIGO==null?'':window.FUNDOS_CODIGO).trim();
    if(!cod)return toast('Defina o código em fundos/lista.js (FUNDOS_CODIGO)');
    if($('#fundoCod').value.trim()===cod){sessionStorage.setItem('fundoOk','1');$('#fundoCod').value='';toast('Fundos exclusivos liberados');aplicaTema()}
    else toast('Código incorreto');
  };
  $('#fundoCod').onkeydown=e=>{if(e.key==='Enter')$('#fundoCodOk').click()};
  $('#fundoBloq').onclick=()=>{sessionStorage.removeItem('fundoOk');aplicaTema()};
  $('#fjAjuste').onchange=e=>{D.fundo.ajuste=e.target.value;save();aplicaFundoImg()};
  $('#fjEsc').oninput=e=>{D.fundo.escurecer=+e.target.value;save();aplicaFundoImg()};
  $('#fjBlur').oninput=e=>{D.fundo.desfoque=+e.target.value;save();aplicaFundoImg()};
}

/* ---------- Barra de atalhos no celular ---------- */
function barraAtualiza(){
  const b=$('#tabbar');if(!b)return;
  const it=[['lib','Biblioteca'],['desc','Descobrir'],['cal','Agenda'],['tar','Tarefas'],['perfil','Perfil']];
  b.innerHTML=it.map(([k,t])=>`<button type="button" data-tb="${k}" class="${D.tab===k?'on':''}" aria-label="${t}">${ic(k)}<span>${t}</span></button>`).join('');
}

/* ---------- Modo discreto ---------- */
/* Esconde na hora o fundo em imagem, o tema animado e as cores (fica tudo neutro) e volta a trancar
   os fundos exclusivos. Fica guardado só neste aparelho (não vai para o backup nem para a nuvem). */
const discretoLer=()=>{try{return localStorage.getItem('discreto')==='1'}catch(e){return false}};
document.documentElement.dataset.discreto=discretoLer()?'1':'0';
function discretoAplica(){
  const on=discretoLer();
  document.documentElement.dataset.discreto=on?'1':'0';
  const b=$('#discBtn');
  if(b){b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));b.title=on?'Sair do modo discreto':'Modo discreto'}
}
function discretoAltera(){
  const on=!discretoLer();
  try{if(on)localStorage.setItem('discreto','1');else localStorage.removeItem('discreto')}catch(e){}
  if(on)sessionStorage.removeItem('fundoOk');
  discretoAplica();aplicaTema();
  toast(on?'Modo discreto ligado':'Modo discreto desligado');
}

/* ---------- Importar a lista do AniList pelo nome de usuário ---------- */
async function importaAniList(){
  const msg=t=>{const e=$('#aiMsg');if(e)e.textContent=t};
  const u=$('#aiUser').value.trim().replace(/^@/,'');
  if(!u)return msg('Digite seu usuário do AniList.');
  const extra=$('#aiExtra').checked,btn=$('#aiGo');
  btn.disabled=true;msg('Buscando a lista… (listas grandes podem demorar um pouco)');
  try{
    const d=await aniQuery(`query($u:String){MediaListCollection(userName:$u,type:ANIME){lists{isCustomList entries{status progress score(format:POINT_10_DECIMAL) updatedAt completedAt{year month day} media{id title{romaji english native} coverImage{large} bannerImage startDate{year} status episodes duration meanScore genres description(asHtml:false) nextAiringEpisode{airingAt episode}}}}}}`,{u},40000);
    const mapa={CURRENT:'and',REPEATING:'and',PLANNING:'nao',COMPLETED:'ja',PAUSED:'and',DROPPED:'nao'};
    const tem=new Set(D.itens.map(i=>i.aid).filter(Boolean)),vistos=new Set(),novos=[];
    let ja=0,fora=0;
    const listas=(d.MediaListCollection&&d.MediaListCollection.lists)||[];
    listas.filter(l=>!l.isCustomList).forEach(l=>(l.entries||[]).forEach(e=>{
      const m=e.media;if(!m||vistos.has(m.id))return;vistos.add(m.id);
      if(tem.has(m.id)){ja++;return}
      const st=mapa[e.status];
      if(!st||((e.status==='PAUSED'||e.status==='DROPPED')&&!extra)){fora++;return}
      const it=mediaParaItem(m,st),eps=+it.eps||0,pr=+e.progress||0;
      it.ep=st==='ja'&&eps?String(eps):(pr?String(eps?Math.min(pr,eps):pr):'');
      if(e.score>0)it.nota=Number(e.score).toFixed(1);
      const quando=e.updatedAt?e.updatedAt*1000:Date.now(),c=e.completedAt;
      const dc=c&&c.year?`${String(c.day||1).padStart(2,'0')}/${String(c.month||1).padStart(2,'0')}/${c.year}`:'';
      it.add=quando;
      it.hist=[{s:st,d:(st==='ja'&&dc)?dc:new Date(quando).toLocaleDateString('pt-BR')}];
      it.atual=st==='and'?quando:0;
      if(e.status==='DROPPED')it.obs='Abandonado no AniList';
      if(e.status==='PAUSED')it.obs='Pausado no AniList';
      novos.push(it);
    }));
    D.itens=novos.concat(D.itens);D.aiUser=u;save();render();
    msg(`Importados: ${novos.length}. Já estavam na lista: ${ja}.`+(fora?` Ignorados (pausados/abandonados): ${fora}.`:''));
    toast('AniList: '+novos.length+' animes importados');
  }catch(e){
    msg(/404/.test(e.message)?'Não encontrei esse usuário, ou a lista é privada.':'Não consegui importar agora: '+e.message);
  }finally{btn.disabled=false}
}

/* ---------- Nível, XP e ranks ---------- */
/* Tudo é calculado a partir da sua lista (episódios, concluídos e tarefas), então importar ou editar
   itens já atualiza o nível. Os ranks e os valores de XP ficam em ranks/lista.js. */
const RANKS_PADRAO=[
  {nome:'Novato',nivel:1,img:'novato.png'},{nome:'Amador',nivel:5,img:'amador.png'},{nome:'Fã',nivel:10,img:'fa.png'},
  {nome:'Intermediário',nivel:20,img:'intermediario.png'},{nome:'Viciado',nivel:30,img:'viciado.png'},
  {nome:'Profissional',nivel:40,img:'profissional.png'},{nome:'Mega',nivel:55,img:'mega.png'},
  {nome:'Supremo',nivel:70,img:'supremo.png'},{nome:'Celeste',nivel:85,img:'celeste.png'},
  {nome:'Divino',nivel:95,img:'divino.png'},{nome:'Mestre Absoluto',nivel:100,img:'mestre-absoluto.png'}
];
const nivelCfg=()=>{
  const c=Object.assign({ep:10,concluido:100,tarefa:25,nivelMax:100,base:40,expo:1.7},window.XP_CFG||{});
  c.nivelMax=Math.max(2,Math.floor(+c.nivelMax)||100);
  c.expo=+c.expo>0?+c.expo:1.7;
  /* xpMax = XP total para chegar ao nível máximo; a curva se ajusta sozinha a esse número */
  if(+c.xpMax>0)c.base=+c.xpMax/Math.pow(c.nivelMax-1,c.expo);
  return c;
};
const ranksLista=()=>(Array.isArray(window.RANKS)&&window.RANKS.length?window.RANKS:RANKS_PADRAO).slice().sort((a,b)=>a.nivel-b.nivel);
const rankImg=r=>r&&r.img?'ranks/'+encodeURIComponent(nomeArq(r.img,'ranks')):'';
const fmtNum=n=>Number(n).toLocaleString('pt-BR');
function rankDe(n){const l=ranksLista();let r=l[0];l.forEach(x=>{if(x.nivel<=n)r=x});return r}
function rankBadge(r){
  if(!r)return '';
  const src=rankImg(r);
  if(!src)return `<span class="rk-ph">${esc((r.nome||'?').charAt(0))}</span>`;
  return `<img class="rk-img" src="${esc(src)}" alt="${esc(r.nome)}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'rk-ph',textContent:this.alt.charAt(0)}))">`;
}
function xpBase(){const m=metricas(),c=nivelCfg();return m.eps*c.ep+m.concluidos*c.concluido+m.tarefas*c.tarefa}
const xpTotal=()=>xpBase()+(+D.xpBonus||0);
const xpParaNivel=n=>{const c=nivelCfg();return n<=1?0:Math.round(c.base*Math.pow(n-1,c.expo))};
function nivelInfo(){
  const c=nivelCfg(),xp=xpTotal();let n=1;
  while(n<c.nivelMax&&xpParaNivel(n+1)<=xp)n++;
  const ini=xpParaNivel(n),max=n>=c.nivelMax,fim=max?ini:xpParaNivel(n+1);
  return{xp,n,ini,fim,max,pct:max||fim<=ini?100:Math.max(0,Math.min(100,(xp-ini)/(fim-ini)*100))};
}
const nivelAtual=()=>nivelInfo().n;
function condOk(cond,ok){const mm=/^nivel-(\d+)$/.exec(cond);return mm?nivelAtual()>=+mm[1]:ok.includes(cond)}
function checaNivel(){
  const n=nivelAtual();
  if(D.nivelVisto==null){D.nivelVisto=n;save();return}
  if(n>D.nivelVisto){
    const r0=rankDe(D.nivelVisto),r1=rankDe(n);
    toast('Nível '+n+'!'+(r1.nome!==r0.nome?' Novo rank: '+r1.nome:''));
    if(r1.nome!==r0.nome&&!D.rankAnimOff)setTimeout(()=>rankAnimTocar(r1),350);
    D.nivelVisto=n;save();
  }else if(n<D.nivelVisto){D.nivelVisto=n;save()}
}
function ranksStripHtml(ni){
  const cur=rankDe(ni.n);
  return `<div class="rk-strip">${ranksLista().map(x=>`<span class="rk-mini ${x.nivel<=ni.n?'':'off'} ${x===cur?'cur':''}" title="${esc(x.nome)} (nível ${x.nivel})">${rankBadge(x)}</span>`).join('')}</div>`;
}
function xpBoxHtml(){
  const ni=nivelInfo(),r=rankDe(ni.n),prox=ranksLista().find(x=>x.nivel>ni.n),c=nivelCfg(),map=window.DESBLOQUEIO||{};
  const frN=Object.entries(map).filter(([a,cond])=>/^nivel-\d+$/.test(cond)).map(([a,cond])=>({src:molduraSrc(a),n:+cond.split('-')[1]})).sort((a,b)=>a.n-b.n);
  return `<div class="box" id="xpBox"><div class="xp-head"><div class="xp-rank">${rankBadge(r)}</div><div><b class="xp-lv">Nível ${ni.n}${ni.max?' (máximo)':''}</b><br><span class="msg">Rank: ${esc(r.nome)}</span></div></div>
  <div class="xp-bar"><i style="width:${ni.pct}%"></i></div>
  <div class="xp-row"><span>${fmtNum(ni.xp)} XP</span><span>${ni.max?'Nível máximo':fmtNum(ni.fim)+' XP para o nível '+(ni.n+1)}</span></div>
  <p class="msg">Ganhe XP: ${c.ep} por episódio, ${c.concluido} por anime concluído e ${c.tarefa} por tarefa feita.${prox?' Próximo rank: '+esc(prox.nome)+' no nível '+prox.nivel+'.':''}</p>
  ${ranksStripHtml(ni)}
  <div class="row" style="margin-top:8px"><button type="button" data-rkopen="1">Ver todos os ranks</button></div>
  ${frN.length?`<p class="msg" style="margin:10px 0 4px">Molduras liberadas por nível:</p><div class="cfr">${frN.map(f=>`<span class="xp-fr ${ni.n>=f.n?'':'off'}"><img src="${esc(f.src)}" alt="" ${semImg}><small>Nv ${f.n}</small></span>`).join('')}</div>`:''}</div>`;
}

/* Testes de XP (Ajustes). Para esconder, ponha window.XP_TESTE = false em ranks/lista.js */
function xpTesteAtualiza(){
  const box=$('#xpTeste');if(!box)return;
  box.hidden=window.XP_TESTE===false;
  const ni=nivelInfo(),r=rankDe(ni.n);
  $('#xpTesteInfo').textContent=`XP real: ${fmtNum(xpBase())} · bônus de teste: ${fmtNum(+D.xpBonus||0)} · total: ${fmtNum(ni.xp)} · nível ${ni.n} (${r.nome})`;
}
function xpTesteClick(e){
  const b=e.target.closest('[data-xpt]');if(!b)return;
  const k=b.dataset.xpt,c=nivelCfg();
  if(k==='anim'){rankAnimTocar(rankDe(nivelAtual()));return}
  if(k==='zero')D.xpBonus=0;
  else if(k==='max')D.xpBonus=Math.max(0,xpParaNivel(c.nivelMax)-xpBase());
  else if(k==='reframes'){D.desb=[];D.conq=null}
  else D.xpBonus=(+D.xpBonus||0)+(+k);
  save();render();xpTesteAtualiza();
}

/* ---------- Personagens favoritos (busca no AniList) ---------- */
const CHAR_MAX=10;
const CH={res:[],carr:false,msg:'',q:''};
const charsLista=()=>Array.isArray(D.chars)?D.chars:(D.chars=[]);
function charsInner(){
  const l=charsLista();
  return `<h3 style="margin-top:0">Personagens favoritos (${l.length}/${CHAR_MAX})</h3>
  ${l.length?`<div class="chr-grid">${l.map((c,i)=>`<div class="chr"><div class="chr-img" style="${cu(c.img)}"></div><span class="chr-n">${i+1}</span><div class="tt" title="${esc(c.nome)}">${esc(c.nome)}</div><div class="chr-act"><button type="button" data-chup="${i}" aria-label="Subir" ${i?'':'disabled'}>↑</button><button type="button" data-chdn="${i}" aria-label="Descer" ${i<l.length-1?'':'disabled'}>↓</button><button type="button" data-chrm="${i}" aria-label="Remover">✕</button></div></div>`).join('')}</div>`:'<p class="msg">Nenhum personagem ainda. Busque abaixo e toque em um resultado para adicionar. O primeiro é o seu favorito número 1.</p>'}
  <div class="row"><input id="chQ" placeholder="Buscar personagem (ex.: Zoro, Mikasa)" value="${esc(CH.q)}" autocomplete="off"><button type="button" id="chGo" class="main">Buscar</button></div>
  <div id="chRes">${CH.carr?'<p class="msg">Buscando…</p>':CH.msg?`<p class="msg">${esc(CH.msg)}</p>`:''}${CH.res.map((c,i)=>`<div class="res" role="button" tabindex="0" data-chadd="${i}"><img src="${esc(c.img)}" alt=""><div><b>${esc(c.nome)}</b><br><span class="msg">${esc(c.serie||'')}</span></div></div>`).join('')}</div>`;
}
const charsBoxHtml=()=>`<div class="box" id="chBox">${charsInner()}</div>`;
function charsLiga(){const q=$('#chQ');if(q)q.onkeydown=e=>{if(e.key==='Enter')charsBusca()}}
function charsDesenha(){const b=$('#chBox');if(b){b.innerHTML=charsInner();charsLiga()}}
async function charsBusca(){
  const q=($('#chQ')?$('#chQ').value:'').trim();CH.q=q;
  if(!q){CH.msg='Digite o nome de um personagem.';CH.res=[];return charsDesenha()}
  CH.carr=true;CH.msg='';CH.res=[];charsDesenha();
  try{
    const d=await aniQuery('query($s:String){Page(perPage:8){characters(search:$s,sort:SEARCH_MATCH){id name{full native} image{large} media(perPage:1,sort:POPULARITY_DESC){nodes{title{romaji english}}}}}}',{s:q});
    CH.res=d.Page.characters.map(c=>{
      const n=c.media&&c.media.nodes&&c.media.nodes[0];
      return{id:c.id,nome:(c.name&&(c.name.full||c.name.native))||'',img:(c.image&&c.image.large)||'',serie:n&&n.title?(n.title.english||n.title.romaji||''):''};
    });
    CH.msg=CH.res.length?'':'Nada encontrado.';
  }catch(e){CH.msg='Não consegui buscar agora (precisa de internet).'}
  CH.carr=false;charsDesenha();
}
function charAdd(i){
  const c=CH.res[i];if(!c)return;const l=charsLista();
  if(l.some(x=>x.id===c.id))return toast('Esse personagem já está no seu top');
  if(l.length>=CHAR_MAX)return toast('Seu top já tem '+CHAR_MAX+' personagens. Remova um primeiro.');
  l.push(c);save();charsDesenha();toast('Adicionado: '+c.nome);
}
function charMove(i,d){const l=charsLista(),j=i+d;if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];save();charsDesenha()}
function charRemove(i){charsLista().splice(i,1);save();charsDesenha()}

/* caixas extras na aba Perfil (nível e personagens) */
function perfilExtras(){
  const h=$('#main .perfil-head');if(!h)return;
  h.insertAdjacentHTML('afterend',xpBoxHtml()+charsBoxHtml()+bannerBoxHtml());
  charsLiga();bannerLiga();
}

/* ---------- Perfil flutuante (toque na foto do topo) ---------- */
function perfilCardHtml(){
  const it=D.itens,ni=nivelInfo(),r=rankDe(ni.n),m=metricas(),ch=charsLista(),prox=ranksLista().find(x=>x.nivel>ni.n);
  const feitas=CONQ.filter(c=>m[c.k]>=c.n).length;
  const notas=it.map(i=>parseFloat(i.nota)).filter(n=>!isNaN(n));
  const media=notas.length?(notas.reduce((a,b)=>a+b,0)/notas.length).toFixed(1):'–';
  let min=0;it.forEach(i=>{min+=epsVistos(i)*(+i.dur||24)});
  const h=min/60,tempo=h>=48?(h/24).toFixed(1)+' dias':Math.round(h)+' h';
  const st=(v,l)=>`<div><b>${esc(v)}</b><span>${l}</span></div>`;
  return `<div class="pc-banner" style="${esc(bannerStyle())}"></div>
  <div class="pc-body">
    <div class="pc-top"><div class="pc-av">${avatarHtml('pcav')}<span class="pc-rank" title="${esc(r.nome)}">${rankBadge(r)}</span></div><div class="pc-bubble">Nível ${ni.n} · ${esc(r.nome)}</div></div>
    <h2 class="pc-name">${esc(nomeUser())}</h2>
    <div class="pc-sub">${esc(D.nome)} · desde ${fmtData(D.desde)}</div>
    <div class="pc-chips"><span class="pc-chip pc-chip-rk"><span class="pc-chip-ic">${rankBadge(r)}</span>${esc(r.nome)}</span><span class="pc-chip">Nv ${ni.n}</span><span class="pc-chip">🏆 ${feitas}/${CONQ.length}</span></div>
    ${D.perfil.bio?`<p class="pc-bio">“${esc(D.perfil.bio)}”</p>`:''}
    <div class="pc-sec"><h4>Nível e XP</h4><div class="xp-bar"><i style="width:${ni.pct}%"></i></div><div class="xp-row"><span>${fmtNum(ni.xp)} XP</span><span>${ni.max?'Nível máximo':fmtNum(ni.fim)+' para o nível '+(ni.n+1)}</span></div>${prox?`<div class="msg" style="margin-top:4px">Próximo rank: ${esc(prox.nome)} (nível ${prox.nivel})</div>`:''}</div>
    <div class="pc-sec"><h4>Personagens favoritos</h4>${ch.length?`<div class="pc-chars">${ch.slice(0,5).map(c=>`<span class="pc-ch" title="${esc(c.nome)}" style="${cu(c.img)}"></span>`).join('')}${ch.length>5?`<span class="pc-more">+${ch.length-5}</span>`:''}</div>`:'<span class="msg">Escolha seus personagens favoritos na aba Perfil.</span>'}</div>
    <div class="pc-sec"><h4>Estatísticas</h4><div class="pc-stats">${st(it.length,'Itens')}${st(m.concluidos,'Concluídos')}${st(m.eps,'Episódios')}${st(tempo,'Tempo')}${st(m.fav,'Favoritos')}${st(media,'Nota média')}</div></div>
    <div class="pc-sec"><h4>Ranks</h4>${ranksStripHtml(ni)}</div>
    <div class="pc-list"><button type="button" class="pc-row" data-pcgo="perfil"><span>Editar perfil</span><span>›</span></button><button type="button" class="pc-row" data-pcgo="ranks"><span>Todos os ranks</span><span>›</span></button><button type="button" class="pc-row" data-pcgo="perfil"><span>Conquistas (${feitas}/${CONQ.length})</span><span>›</span></button></div>
  </div>`;
}
function abrePerfilCard(){
  const d=$('#dPerfil');if(!d)return;
  d.innerHTML=perfilCardHtml();
  d.onclick=e=>{
    if(e.target===d){d.close();return}
    const g=e.target.closest('[data-pcgo]');
    if(g){d.close();if(g.dataset.pcgo==='ranks')RK.sel=null;ir(g.dataset.pcgo)}
  };
  d.showModal();
  ajustaAvatares();
}

/* ---------- Aba Ranks (rank grande, com setas) ---------- */
ICON.ranks='<circle cx="12" cy="9" r="5"/><path d="M8.6 13.4 7 21l5-3 5 3-1.6-7.6"/>';
const RK={sel:null};
function rankMove(d){
  if(D.tab!=='ranks')return;
  const n=ranksLista().length;
  RK.sel=Math.max(0,Math.min(n-1,(RK.sel==null?0:RK.sel)+d));
  ranksTab();
}
function ranksTab(){
  const l=ranksLista(),ni=nivelInfo(),cur=rankDe(ni.n),curI=Math.max(0,l.indexOf(cur));
  if(RK.sel==null||RK.sel<0||RK.sel>=l.length)RK.sel=curI;
  const i=RK.sel,r=l[i],desb=r.nivel<=ni.n,eIni=xpParaNivel(r.nivel);
  const falta=Math.max(0,eIni-ni.xp),pct=eIni>0?Math.min(100,ni.xp/eIni*100):100;
  const lado=(x,idx)=>x?`<button type="button" class="rkt-side ${x.nivel<=ni.n?'':'bloq'}" data-rksel="${idx}" aria-label="${esc(x.nome)}"><span class="rkt-sideimg">${rankBadge(x)}</span><small>${esc(x.nome)}</small></button>`:'<span class="rkt-side vazio"></span>';
  const estado=desb?(i===curI?'Rank atual':'Conquistado'):'Bloqueado';
  $('#main').innerHTML=`<div class="rkt">
    <div class="rkt-stage">
      <button type="button" class="rkt-nav" data-rkgo="-1" aria-label="Rank anterior" ${i?'':'disabled'}>‹</button>
      ${lado(l[i-1],i-1)}
      <div class="rkt-main ${desb?'':'bloq'}"><div class="rkt-img ${desb?'play':''}" ${desb?`data-rkplay="${i}" role="button" aria-label="Ver a animação de ${esc(r.nome)}"`:''}>${rankBadge(r)}</div>${desb?'':'<span class="rkt-lock" aria-hidden="true">🔒</span>'}<div class="rkt-name">${esc(r.nome)}</div><div class="rkt-tag">${estado}</div>${desb?`<button type="button" class="rkt-play" data-rkplay="${i}">▶ Ver animação</button>`:''}</div>
      ${lado(l[i+1],i+1)}
      <button type="button" class="rkt-nav" data-rkgo="1" aria-label="Próximo rank" ${i<l.length-1?'':'disabled'}>›</button>
    </div>
    <div class="rkt-list">
      <div class="rkt-li"><span>Nível necessário</span><b>${r.nivel}</b></div>
      <div class="rkt-li"><span>XP necessário</span><b>${fmtNum(eIni)}</b></div>
      <div class="rkt-li"><span>Seu nível</span><b>${ni.n}</b></div>
      <div class="rkt-li"><span>Seu XP</span><b>${fmtNum(ni.xp)}</b></div>
      ${desb?'':`<div class="xp-bar" style="margin-top:10px"><i style="width:${pct}%"></i></div><div class="xp-row"><span>${pct.toFixed(0)}%</span><span>Faltam ${fmtNum(falta)} XP</span></div>`}
    </div>
    <div class="rkt-ths">${l.map((x,idx)=>`<button type="button" class="rkt-th ${x.nivel<=ni.n?'':'bloq'} ${idx===curI?'cur':''} ${idx===i?'sel':''}" data-rksel="${idx}" title="${esc(x.nome)} (nível ${x.nivel})" aria-label="${esc(x.nome)}">${rankBadge(x)}</button>`).join('')}</div>
  </div>`;
}
function menuRanks(){
  const m=$('#menu');if(!m||m.querySelector('[data-go="ranks"]'))return;
  const cfg=m.querySelector('[data-go="cfg"]');
  const html=`<button class="menu-it ${D.tab==='ranks'?'on':''}" data-go="ranks">${ic('ranks')}Ranks</button>`;
  if(cfg)cfg.insertAdjacentHTML('beforebegin',html);else m.insertAdjacentHTML('beforeend',html);
}

/* ---------- Fundo (banner) do perfil flutuante ---------- */
const bannersLista=()=>(window.BANNERS||[]).filter(f=>String(f).trim()).map(f=>{const n=nomeArq(f,'banners');return{nome:n,src:'banners/'+encodeURIComponent(n)}});
function bannerStyle(){
  const s=D.bannerSrc;if(!s)return '';
  return cu(s)+';background-size:cover;background-position:center '+(D.bannerY==null?50:+D.bannerY)+'%';
}
function bannerBoxHtml(){
  const l=bannersLista();
  return `<div class="box" id="bnBox"><h3 style="margin-top:0">Fundo do perfil flutuante</h3>
  <div class="pc-banner bn-prev" id="bnPrev" style="${esc(bannerStyle())}"></div>
  <div class="row" style="margin-top:8px"><button type="button" id="bnEnviar">Enviar do aparelho</button><button type="button" id="bnSem">Voltar ao roxo</button><input type="file" id="bnArq" accept="image/*" hidden></div>
  <div class="row"><input id="bnUrl" placeholder="Cole o link de uma imagem"><button type="button" id="bnUsar">Usar link</button></div>
  <label class="msg">Posição da imagem na faixa (cima ↔ baixo)<br><input type="range" id="bnY" min="0" max="100" value="${D.bannerY==null?50:+D.bannerY}" style="width:100%"></label>
  ${l.length?`<p class="msg" style="margin:8px 0 4px">Da pasta banners (aceita animados):</p><div class="fundos" id="bnGal">${l.map(x=>`<button type="button" class="fu ${x.src===D.bannerSrc?'on':''}" data-bn="${esc(x.src)}" title="${esc(decodeURIComponent(x.nome))}"><img src="${esc(x.src)}" alt="" loading="lazy" ${semImg}></button>`).join('')}</div>`:'<p class="msg">Para fundo animado (WebP ou GIF), ponha o arquivo na pasta banners e escreva o nome em banners/lista.js. Enviar do aparelho converte a imagem em estática.</p>'}
  </div>`;
}
function bannerLiga(){
  if(!$('#bnBox'))return;
  const prev=()=>$('#bnPrev').setAttribute('style',bannerStyle());
  const set=src=>{D.bannerSrc=src;save();prev();if(!src){D.bannerY=50;$('#bnY').value=50}};
  $('#bnEnviar').onclick=()=>$('#bnArq').click();
  $('#bnArq').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    if(!f.type||!f.type.startsWith('image/'))return toast('Esse arquivo não é uma imagem.');
    try{set(await reduzImagem(f,900,0.85));toast('Fundo atualizado')}catch(x){toast('Não consegui ler essa imagem. Tente JPG, PNG ou WebP.')}
  };
  $('#bnUsar').onclick=async()=>{
    const u=normalizaLink($('#bnUrl').value);if(!u)return;
    toast('Verificando a imagem…');
    if(await imagemCarrega(u)){set(u);toast('Fundo atualizado')}else toast('Não consegui carregar esse link.');
  };
  $('#bnSem').onclick=()=>{set('');toast('Voltou ao roxo')};
  $('#bnY').oninput=e=>{D.bannerY=+e.target.value;save();prev()};
  const g=$('#bnGal');if(g)g.onclick=e=>{const x=e.target.closest('[data-bn]');if(x){set(x.dataset.bn);toast('Fundo atualizado')}};
}

/* ---------- Animação ao subir de rank (um vídeo MP4 por rank) ---------- */
/* O vídeo de cada rank fica em ranks/animacoes (veja ranks/lista.js). Se o arquivo não existir,
   toca uma animação simples feita no código, com a imagem do rank. */
const RKA={t:null};
function rankAnimSrc(r){
  if(!r||r.anim===false)return '';
  const pasta=String(window.RANK_ANIM_PASTA||'ranks/animacoes').replace(/\/+$/,'');
  let n=typeof r.anim==='string'&&r.anim.trim()?r.anim.trim():(r.img?String(r.img).replace(/\.[a-z0-9]+$/i,'')+'.mp4':'');
  if(!n)return '';
  n=n.replace(/^\.?\//,'');
  if(n.startsWith(pasta+'/'))n=n.slice(pasta.length+1);
  return pasta+'/'+encodeURIComponent(n);
}
function rankAnimFecha(){const d=$('#dRankAnim');if(d&&d.open)d.close()}
function rankAnimSom(){const v=$('#rkVideo'),b=$('#rkSom');if(v&&b)b.textContent=v.muted?'🔇 Ativar som':'🔊 Som'}
function rankAnimFallback(r){
  const fb=$('#rkFallback'),v=$('#rkVideo');
  v.pause();v.hidden=true;$('#rkSom').hidden=true;
  fb.innerHTML=`<div class="rka-glow"></div><div class="rka-img">${rankBadge(r)}</div><div class="rka-t">NOVO RANK</div><div class="rka-n">${esc(r.nome)}</div>`;
  fb.hidden=false;
  clearTimeout(RKA.t);RKA.t=setTimeout(rankAnimFecha,4500);
}
async function rankAnimTocar(r){
  const d=$('#dRankAnim');if(!d||!r||d.open)return;
  const v=$('#rkVideo'),fb=$('#rkFallback'),src=rankAnimSrc(r);
  clearTimeout(RKA.t);
  fb.hidden=true;fb.innerHTML='';v.hidden=false;$('#rkSom').hidden=false;
  d.showModal();
  if(!src)return rankAnimFallback(r);
  v.onerror=()=>{if(d.open&&!v.hidden)rankAnimFallback(r)};
  v.onended=rankAnimFecha;
  v.muted=false;v.src=src;
  try{await v.play()}
  catch(e){
    if(e&&e.name==='NotAllowedError'){
      /* o navegador não deixou tocar com som: toca mudo e o botão ativa o som */
      v.muted=true;
      try{await v.play()}catch(e2){return rankAnimFallback(r)}
    }else return;
  }
  rankAnimSom();
}

/* ---------- Aparência extra, app instalável e inicialização ---------- */
function aplicaExtras(){
  document.body.classList.toggle('compact',!!D.compacto);
  document.documentElement.dataset.brilho=D.brilho===false?'off':'on';
  const f={padrao:"'Bricolage Grotesque',system-ui,sans-serif",nunito:"'Nunito',system-ui,sans-serif",grotesk:"'Space Grotesk',system-ui,sans-serif",sistema:"system-ui,-apple-system,'Segoe UI',sans-serif",serifa:"Georgia,'Times New Roman',serif",mono:"ui-monospace,Menlo,Consolas,monospace"};
  document.documentElement.style.setProperty('--fonte',f[D.fonte]||f.padrao);
}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();window._inst=e;const b=document.querySelector('#xInst');if(b)b.disabled=false});
function registraSW(){
  if('serviceWorker' in navigator&&(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname)))navigator.serviceWorker.register('sw.js').catch(()=>{});
}
async function diagInstala(){
  const t=$('#xInstT');t.style.whiteSpace='pre-line';t.textContent='Verificando…';
  if(matchMedia&&matchMedia('(display-mode: standalone)').matches){t.textContent='O app já está instalado e aberto como app.';return}
  const existe=async u=>{try{return (await fetch(u,{cache:'no-store'})).ok}catch(e){return false}};
  const [m,s,i1,i2]=await Promise.all([existe('manifest.webmanifest'),existe('sw.js'),existe('icons/icon-192.png'),existe('icons/icon-512.png')]);
  let reg=null;try{reg=('serviceWorker' in navigator)?await navigator.serviceWorker.getRegistration():null}catch(e){}
  const seguro=location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname),v=x=>x?'✔':'✘';
  t.textContent=[
    v(seguro)+' Endereço seguro (https)',
    v(m)+' manifest.webmanifest encontrado',
    v(s)+' sw.js encontrado'+(s?'':' (no GitHub o nome precisa estar todo em minúsculas)'),
    v(reg)+' service worker ativo',
    v(i1&&i2)+' ícones 192 e 512 encontrados (pasta icons)',
    v(window._inst)+' o Chrome liberou a instalação',
    '',
    (m&&s&&i1&&i2&&seguro)?'Os arquivos estão certos. Abra o menu ⋮ do Chrome e procure "Instalar app". Se você acabou de remover o app, feche o Chrome por completo (tire dos apps recentes) e tente de novo depois de alguns minutos.':'Corrija o item marcado com ✘, envie para o GitHub e recarregue a página.'
  ].join('\n');
}
function extraAjustes(){
  const notifT=()=>{$('#xNotifT').textContent=!('Notification' in window)?'Este navegador não suporta notificações.':Notification.permission==='granted'&&D.notif?'Notificações ativadas.':Notification.permission==='denied'?'Bloqueadas no navegador.':'Desativadas.'};
  $('#xCompacto').checked=!!D.compacto;$('#xCompacto').onchange=e=>{D.compacto=e.target.checked;save();aplicaExtras()};
  $('#xBrilho').checked=D.brilho!==false;$('#xBrilho').onchange=e=>{D.brilho=e.target.checked;save();aplicaExtras()};
  $('#xFonte').value=D.fonte;$('#xFonte').onchange=e=>{D.fonte=e.target.value;save();aplicaExtras()};
  $('#xLivre').checked=!!D.livre;$('#xLivre').onchange=e=>{D.livre=e.target.checked;save();if(D.tab==='perfil')render()};
  $('#xBk').value=String(D.bkDias);$('#xBk').onchange=e=>{D.bkDias=+e.target.value;save()};
  notifT();
  $('#xNotif').onclick=async()=>{
    if(!('Notification' in window))return notifT();
    if(D.notif){D.notif=false;save();return notifT()}
    const p=await Notification.requestPermission();D.notif=p==='granted';save();notifT();
  };
  $('#xInst').onclick=async()=>{
    if(window._inst){window._inst.prompt();try{await window._inst.userChoice}catch(e){}window._inst=null;return}
    diagInstala();
  };
  $('#xInstT').textContent=matchMedia&&matchMedia('(display-mode: standalone)').matches?'O app já está instalado e aberto.':'No Chrome do computador ou do Android o botão acima libera quando o site pode ser instalado. No iPhone: Compartilhar > Adicionar à Tela de Início. Precisa estar em https (GitHub Pages) ou no localhost.';
  $('#xTok').value=D.sync.token||'';$('#xTok').onchange=e=>{D.sync.token=e.target.value.trim();save()};
  $('#xEnv').onclick=nuvemEnvia;$('#xBai').onclick=nuvemBaixa;
  $('#aiUser').value=D.aiUser||'';$('#aiGo').onclick=importaAniList;
  $('#aiUser').onkeydown=e=>{if(e.key==='Enter')importaAniList()};
  $('#xpTeste').onclick=xpTesteClick;
  $('#xRankAnim').checked=!D.rankAnimOff;$('#xRankAnim').onchange=e=>{D.rankAnimOff=!e.target.checked;save()};
}
function iniciaExtras(){
  aplicaExtras();extraAjustes();iniciaFundoImg();registraSW();
  /* modo discreto: botão do topo e 3 toques no nome do site */
  discretoAplica();
  $('#discBtn').onclick=discretoAltera;
  let toques=[];
  $('#nome').addEventListener('click',()=>{const t=Date.now();toques=toques.filter(x=>t-x<700);toques.push(t);if(toques.length>=3){toques=[];discretoAltera()}});
  /* barra de atalhos do celular: acompanha o menu lateral */
  $('#tabbar').onclick=e=>{const b=e.target.closest('[data-tb]');if(b){fechaMenu();ir(b.dataset.tb)}};
  const menuOrig=menu;menu=function(){menuOrig();menuRanks();barraAtualiza()};
  /* aba Ranks: o render original não conhece essa aba, então ela passa por aqui */
  const renderOrig=render;
  render=function(){
    if(D.tab!=='ranks')return renderOrig();
    $('#cats').innerHTML='';
    if(typeof checaConquistas==='function')checaConquistas();
    ranksTab();menu();
    if(typeof ajustaAvatares==='function')ajustaAvatares();
  };
  document.addEventListener('keydown',e=>{
    if(D.tab!=='ranks'||document.querySelector('dialog[open]'))return;
    const t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
    if(e.key==='ArrowLeft')rankMove(-1);else if(e.key==='ArrowRight')rankMove(1);
  });
  let tx=null;
  $('#main').addEventListener('touchstart',e=>{tx=D.tab==='ranks'?e.touches[0].clientX:null},{passive:true});
  $('#main').addEventListener('touchend',e=>{if(tx==null)return;const dx=e.changedTouches[0].clientX-tx;tx=null;if(Math.abs(dx)>60)rankMove(dx<0?1:-1)},{passive:true});
  /* perfil flutuante, caixas extras do Perfil e testes de XP */
  $('#avBtn').onclick=abrePerfilCard;
  /* animação de rank: pular, som e limpeza ao fechar */
  $('#rkPular').onclick=rankAnimFecha;
  $('#rkSom').onclick=()=>{const v=$('#rkVideo');v.muted=!v.muted;rankAnimSom()};
  $('#dRankAnim').addEventListener('close',()=>{clearTimeout(RKA.t);const v=$('#rkVideo');v.pause();v.removeAttribute('src');v.load()});
  const perfilOrig=perfil;perfil=function(){perfilOrig();perfilExtras()};
  const abreCfgOrig=abreCfg;abreCfg=function(){abreCfgOrig();xpTesteAtualiza()};
  $('#cfgBtn').onclick=abreCfg;
  xpTesteAtualiza();
  document.addEventListener('paste',e=>{
    if(D.tab!=='perfil')return;
    const f=[...((e.clipboardData&&e.clipboardData.files)||[])].find(x=>x.type&&x.type.startsWith('image/'));
    if(f){e.preventDefault();usarFotoArquivo(f)}
  });
  setInterval(checaLembretes,30000);checaLembretes();
}