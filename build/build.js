// 페이지 조립: node build/build.js
// {src}.src.html + common.css + 캐릭터 그림 + common.js + plane.js → 단일 HTML
// 그다음 지식 색인(#kg)·온톨로지·서지 꾸러미(#export)와 데이터 블록 네 개를 붙인다
// (hilbert_space_lab/build/build.js와 같은 방식).
const fs=require('fs'),path=require('path'),vm=require('vm');
const B=__dirname,R=path.join(B,'..');
const rd=f=>fs.readFileSync(path.join(B,f),'utf8');
const css=rd('common.css'),sprites=rd('sprites96.js'),common=rd('common.js'),plane=rd('plane.js');
const kgx=rd('kgx.js');
const BB=JSON.parse(rd('backbone.json'));
const ctx={document:{readyState:'loading',addEventListener(){},getElementById(){return null;}},window:{},navigator:{},console};
vm.createContext(ctx);vm.runInContext(kgx+';this.KGX=KGX;',ctx);
const MK={head:['<!-- lab-kg:head -->','<!-- /lab-kg:head -->'],body:['<!-- lab-kg:body -->','<!-- /lab-kg:body -->'],script:['<!-- lab-kg:script -->','<!-- /lab-kg:script -->']};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const js=o=>JSON.stringify(o).replace(/<\//g,'<\\/');
const sec=(i,t,sub,m)=>'<section class="kgx kgx-sec" id="'+i+'"><div class="kgx-wrap">\n<h2>'+t+'</h2>\n<p class="kgx-sub">'+sub+'</p>\n<div id="'+m+'"></div>\n</div></section>\n';
function attach(H,kg,refs,meta){
  kg=JSON.parse(JSON.stringify(kg));kg.topicLabels={};BB.nodes.forEach(n=>{kg.topicLabels[n.id]=n.label.ko;});
  const ld=ctx.KGX.toJsonLd(kg,meta),t=meta.title||'';
  const head=['<meta name="citation_title" content="'+esc(t)+'">','<meta name="dc.title" content="'+esc(t)+'">','<meta name="dc.date" content="'+esc(meta.date||'')+'">','<meta name="dc.language" content="ko">','<meta name="dc.type" content="InteractiveResource">'];
  (meta.creator||[]).forEach(c=>{if(c.name)head.push('<meta name="citation_author" content="'+esc(c.name)+'">');});
  if(meta.series)head.push('<meta name="dcterms.isPartOf" content="'+esc(meta.series)+'">');
  refs.forEach(r=>{if(r.DOI)head.push('<meta name="dc.source" content="doi:'+esc(r.DOI)+'">');});
  const bh=MK.head[0]+'\n'+head.join('\n')+'\n'+MK.head[1]+'\n';
  const body=MK.body[0]+'\n'+sec('kg','지식 색인 — 이 페이지에서 찾아보기','이 페이지에 나온 개념, 방법, 주장, 비유, 열린 질문을 한곳에 모았다. 검색하고, 항목을 눌러 이웃 관계를 보고, "설명 보러 가기"로 본문에 돌아간다.','kg-mount')+
    sec('export','온톨로지·서지 꾸러미 — 이 페이지의 지식을 가져가기','지식 색인을 출처와 함께 파일로 내려받는다. Zotero(BibTeX·RIS), Protégé(Turtle), Neo4j·Gephi(CSV), 여러 페이지 합치기(kg.json)에 쓴다.','export-mount')+
    '<script type="application/json" id="kg-raw">'+js(kg)+'</'+'script>\n<script type="application/ld+json" id="kg-ld">'+js(ld)+'</'+'script>\n'+
    '<script type="application/json" id="refs-csl">'+js(refs)+'</'+'script>\n<script type="application/json" id="page-meta">'+js(meta)+'</'+'script>\n'+MK.body[1]+'\n';
  const sc=MK.script[0]+'\n<script>\n'+kgx+'\n</'+'script>\n'+MK.script[1]+'\n';
  H=H.replace('</head>',bh+'</head>');
  let i=H.lastIndexOf('<footer'),j=H.lastIndexOf('</body>'),p=(i>=0&&i<j)?i:j;H=H.slice(0,p)+body+H.slice(p);
  j=H.lastIndexOf('</body>');H=H.slice(0,j)+sc+H.slice(j);return H;}
const IMGD=path.join(B,'img');
const b64=n=>{const f=path.join(IMGD,n+'.webp');return fs.existsSync(f)?'data:image/webp;base64,'+fs.readFileSync(f).toString('base64'):null;};
const ALT={cover_index:'벽시계가 걸린 흰 연구실 복도와 바닥의 빛원뿔 앞에 선 연구실 식구들 (픽셀 그림)',cover_m0:'가방에서 자·끝없는 두루마리·쌍곡선 부메랑을 꺼내는 시아와 연구실 식구들 (픽셀 그림)',cover_m1:'빛원뿔을 사이에 두고 선 시아·모아와 심판 깃발을 든 하루 (픽셀 그림)'};
function images(H){
  // 표지: 그림이 있으면 그림판·캐릭터·준비 중 표시를 내리고 그림을 넣는다
  H=H.replace(/<div class="cover" id="cover" data-img="([a-z0-9_]+)"><div class="frame">([\s\S]*?)<\/div><\/div>/,(m,n,inner)=>{const u=b64(n);if(!u)return m;
    inner=inner.replace(/<canvas id="coverCv"([^>]*)><\/canvas>/,'<canvas id="coverCv"$1 hidden></canvas>').replace(/<div class="cast4">[\s\S]*?<\/div>/,'').replace(/<span class="badge">[^<]*<\/span>/,'').replace(/<span class="cap">[^<]*<\/span>/,'');
    return '<div class="cover" id="cover" data-img="'+n+'"><div class="frame"><img class="art pix" src="'+u+'" alt="'+(ALT[n]||'')+'" width="1600" height="900">'+inner+'</div></div>';});
  // 장면: <!--@@SCENE:이름|설명@@-->
  H=H.replace(/<!--@@SCENE:([a-z0-9_]+)\|([^@]*)@@-->/g,(m,n,alt)=>{const u=b64(n);return u?'<figure class="scene"><img class="pix" src="'+u+'" alt="'+alt+'" width="1200" height="800" loading="lazy"></figure>':'';});
  return H;}
const pages=[['idx','index.html'],['m0','m0_orientation.html'],['m1','m1_clock_corridor.html']];
for(const [n,out] of pages){
  const src=n+'.src.html';if(!fs.existsSync(path.join(B,src)))continue;
  let H=images(rd(src)).replace('<!--@@CSS@@-->','<style>\n'+css+'\n</style>')
    .replace('/*@@SPRITES@@*/',()=>sprites).replace('/*@@COMMON@@*/',()=>common).replace('/*@@PLANE@@*/',()=>plane);
  const kf=path.join(B,'kg_'+n+'.json');
  if(fs.existsSync(kf))H=attach(H,JSON.parse(fs.readFileSync(kf,'utf8')),JSON.parse(rd('refs_'+n+'.json')),JSON.parse(rd('meta_'+n+'.json')));
  fs.writeFileSync(path.join(R,out),H);console.log(out,(Buffer.byteLength(H)/1024).toFixed(0)+' KB');}


// ── 분야 뼈대 다시 걸기 (kg/rehang.json, ai-lab-retrofit 15장) ──
// 빌드가 페이지를 다시 쓴 뒤, 덧씌우기를 kg-raw·kg-ld에 다시 적용한다. 파일이 없으면 아무것도 하지 않는다.
{const _p=require('path'),_f=require('fs');let _r=__dirname;
 for(let i=0;i<3&&!_f.existsSync(_p.join(_r,'kg','rehang.json'));i++)_r=_p.dirname(_r);
 if(_f.existsSync(_p.join(_r,'kg','rehang.json'))){try{require('child_process').execFileSync('python3',[_p.join(_r,'kg','rehang.py'),'apply',_r],{stdio:'inherit'});}
 catch(e){console.log('다시 걸기 적용 실패 — python3 kg/rehang.py apply . 를 따로 실행하세요');}}}
