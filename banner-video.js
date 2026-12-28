/* ===== Banner do perfil em vídeo (MP4 ou WebM) =====
   O banner era desenhado como imagem de fundo (background-image), que não toca vídeo.
   Este arquivo coloca um <video> mudo e em loop dentro da faixa. Carregue DEPOIS do recursos.js. */
(function(){
  const eVideo=s=>/\.(mp4|webm)([?#]|$)/i.test(String(s||''));

  const css=document.createElement('style');
  css.textContent='.pc-banner{overflow:hidden}.pc-banner video,#bnGal video{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}';
  document.head.appendChild(css);

  /* para vídeo, não usa imagem de fundo */
  const estiloOrig=bannerStyle;
  bannerStyle=function(){return eVideo(D.bannerSrc)?'':estiloOrig()};

  function criaVideo(src){
    const v=document.createElement('video');
    v.muted=v.defaultMuted=true;v.loop=true;v.autoplay=true;v.playsInline=true;
    v.setAttribute('muted','');v.setAttribute('playsinline','');
    v.src=src;
    return v;
  }

  function atualiza(){
    if(!D)return;
    const discreto=document.documentElement.dataset.discreto==='1';
    const src=!discreto&&eVideo(D.bannerSrc)?D.bannerSrc:'';
    /* faixa do perfil flutuante e prévia na aba Perfil */
    document.querySelectorAll('.pc-banner').forEach(faixa=>{
      let v=faixa.querySelector('video');
      if(v&&v.getAttribute('src')!==src){v.remove();v=null}
      if(!src)return;
      if(!v){v=criaVideo(src);faixa.appendChild(v);v.play().catch(()=>{})}
      const y=String(D.bannerY==null?50:+D.bannerY);
      if(v.dataset.y!==y){v.dataset.y=y;v.style.objectPosition='center '+y+'%'}
    });
    /* miniaturas da pasta banners */
    document.querySelectorAll('#bnGal [data-bn]').forEach(b=>{
      if(!eVideo(b.dataset.bn)||b.querySelector('video'))return;
      const v=criaVideo(b.dataset.bn);b.replaceChildren(v);v.play().catch(()=>{});
    });
  }

  new MutationObserver(lista=>{
    if(lista.some(m=>m.target.tagName!=='VIDEO'))atualiza();
  }).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['style','data-discreto']});

  /* para o vídeo quando o perfil flutuante fecha */
  const dlg=document.querySelector('#dPerfil');
  if(dlg)dlg.addEventListener('close',()=>{dlg.innerHTML=''});

  /* "Usar link" com vídeo: o original testa o link como imagem e recusaria */
  document.addEventListener('click',e=>{
    if(!e.target.closest('#bnUsar'))return;
    const u=normalizaLink(document.querySelector('#bnUrl').value);
    if(!eVideo(u))return;
    e.stopPropagation();
    toast('Verificando o vídeo…');
    const t=document.createElement('video');
    t.preload='metadata';
    t.onloadedmetadata=()=>{D.bannerSrc=u;save();render();toast('Fundo atualizado')};
    t.onerror=()=>toast('Não consegui carregar esse link.');
    t.src=u;
  },true);

  atualiza();
})();