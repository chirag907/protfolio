(()=>{
const $=s=>document.querySelector(s),cfg=window.CONFIG||{},B=document.body,V=$('#view');
const h=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const web=u=>/^https?:\/\//i.test(u||'')?u:'';
const sb=cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY&&window.supabase?supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
const S=window.Sfx||{isOn:()=>false,setMusic(){},duck(){}};

/* ---- image / project viewer ---- */
function openPv(p){
  const img=web(p.image),link=web(p.url),i=$('#pv-img');i.hidden=!img;if(img){i.src=img;i.alt=p.title||''}
  $('#pv-t').textContent=p.title||'';$('#pv-s').textContent=p.summary||'';
  $('#pv-tags').replaceChildren(...(p.tags||'').split(',').map(t=>t.trim()).filter(Boolean).map(t=>h('span',{},t)));
  const a=$('#pv-a');a.hidden=!link;if(link)a.href=link;$('#pv').hidden=false;$('#pv-x').focus();B.style.overflow='hidden';
}
const closePv=()=>{$('#pv').hidden=true;B.style.overflow=''};
$('#pv-x').onclick=closePv;$('#pv').addEventListener('click',e=>{if(e.target.id==='pv')closePv()});addEventListener('keydown',e=>{if(e.key==='Escape')closePv()});

/* ---- simple page format: # heading, ![alt](image), [text](link), button: Text | link, youtube: link ---- */
function inline(t){const parts=[],re=/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;let i=0,m;while((m=re.exec(t))){if(m.index>i)parts.push(t.slice(i,m.index));parts.push(h('a',{href:m[2],target:'_blank',rel:'noopener noreferrer',textContent:m[1]}));i=re.lastIndex}if(i<t.length)parts.push(t.slice(i));return parts}
function render(src){const out=[];(src||'').split(/\n{2,}/).forEach(blk=>{blk=blk.trim();if(!blk)return;let m;
  if((m=/^(#{1,3})\s+(.+)$/.exec(blk)))out.push(h('h'+(m[1].length+1),{},m[2]));
  else if((m=/^youtube:\s*(\S+)$/i.exec(blk))){const e=window.Board&&Board.embed(m[1]);if(e)out.push(h('div',{className:'pg-v'},h('iframe',{src:e,title:'Video',allowFullscreen:true,loading:'lazy'})))}
  else if((m=/^!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)$/.exec(blk)))out.push(h('img',{src:m[2],alt:m[1],loading:'lazy'}));
  else if((m=/^button:\s*(.+?)\s*\|\s*(https?:\/\/\S+)$/i.exec(blk)))out.push(h('a',{className:'bt',href:m[2],target:'_blank',rel:'noopener noreferrer',textContent:m[1]}));
  else out.push(h('p',{},...inline(blk)))});return out}

/* ---- views ---- */
async function portfolioV(){
  const say=t=>V.append(h('p',{className:'pf-empty'},t)),head=h('h1',{},'Portfolio'),bio=h('p',{className:'pf-bio'}),grid=h('section',{className:'pf-grid'});
  V.append(h('section',{className:'pf-hero'},head,bio),grid);
  if(!sb)return say('Portfolio coming soon.');
  const {data,error}=await sb.from('portfolio').select('*').eq('published',true).order('sort_order');
  if(error||!data||!data.length)return say('Portfolio coming soon.');
  const prof=data.find(r=>r.kind==='profile');if(prof){head.textContent=prof.title;bio.textContent=prof.summary||''}
  const ps=data.filter(r=>r.kind==='project');if(!ps.length)say('Projects coming soon.');
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.08});
  ps.forEach(p=>{const img=web(p.image),t=h('button',{className:'pt'+(img?'':' noimg'),type:'button',onclick:()=>openPv(p)},...(img?[h('img',{src:img,alt:'',loading:'lazy'})]:[]),h('span',{className:'pt-t'},p.title));grid.append(t);io.observe(t)});
}
function pinboardV(){
  B.classList.add('v-board');const box=h('div',{className:'pbfull'}),hint=h('p',{className:'bhint'},'Drag to move around. Ctrl + scroll to zoom.');V.append(box,hint);
  const b=Board.mount(box,{onOpen:it=>openPv({title:it.title||'',image:it.media})});
  if(!sb){hint.textContent='Pinboard coming soon.';return}
  sb.from('pinboard').select('*').order('z').then(({data})=>{if(data&&data.length)b.set(data);else hint.textContent='Pinboard coming soon.'});
}
async function pageV(slug){
  const {data}=sb?await sb.from('pages').select('*').eq('slug',slug).eq('published',true).maybeSingle():{};
  if(!data){V.append(h('article',{className:'pg'},h('h1',{},'Page not found'),h('p',{},'This page does not exist, or it is not published yet.')));return}
  document.title=data.title+' – Chirag Lakhera';V.append(h('article',{className:'pg'},h('h1',{},data.title),...render(data.body)));
}
async function route(){
  const hs=location.hash||'#/',m=/^#\/(portfolio|pinboard)$/.exec(hs),pm=/^#\/p\/([\w-]+)$/.exec(hs);
  B.classList.remove('v-board');V.replaceChildren();
  if(!m&&!pm){
    if(B.classList.contains('v-other')){B.classList.remove('v-other');V.hidden=true;document.title='Chirag Lakhera';scrollTo(0,0)}
    const id=hs.replace(/^#\/?/,'');if(id&&/^[\w-]+$/.test(id)&&$('#'+id))setTimeout(()=>$('#'+id).scrollIntoView(),60);return;
  }
  B.classList.add('v-other');V.hidden=false;scrollTo(0,0);document.title=(m?m[1][0].toUpperCase()+m[1].slice(1):'Page')+' – Chirag Lakhera';
  if(m&&m[1]==='portfolio')await portfolioV();else if(m)pinboardV();else await pageV(pm[1]);
}
addEventListener('hashchange',route);route();

/* ---- extra pages in the menu ---- */
(async()=>{if(!sb)return;try{const {data}=await sb.from('pages').select('slug,title').eq('published',true).eq('show_in_nav',true).order('sort_order');
  const nav=$('.top nav'),ref=nav&&nav.querySelector('a[href*="workspace"]');(data||[]).forEach(p=>nav.insertBefore(h('a',{href:'#/p/'+p.slug,textContent:p.title}),ref))}catch(e){}})();

/* ---- vinyl music indicator (Spotify if set, otherwise the site music) ---- */
(()=>{
  const disk=h('button',{className:'disk',type:'button','aria-label':'Play or pause music','aria-pressed':'false'}),tog=h('button',{className:'vtog',type:'button',hidden:true,'aria-label':'Show music player',textContent:'▾'}),
    panel=h('div',{className:'vpanel'},h('div',{id:'sp-embed'})),vin=h('div',{className:'vinyl'},disk,tog,panel);
  B.append(vin);B.classList.add('has-vinyl');let sp=null,spOn=false,playing=false;
  const sync=()=>{const on=spOn?playing:S.isOn();vin.classList.toggle('spin',on);disk.setAttribute('aria-pressed',on)};
  addEventListener('musicchange',sync);
  tog.onclick=()=>vin.classList.toggle('open');
  disk.onclick=()=>{if(spOn){if(sp)sp.togglePlay();else vin.classList.add('open')}else S.setMusic(!S.isOn())};
  sync();
  (async()=>{if(!sb)return;const {data}=await sb.from('site_text').select('value').eq('key','spotify_url').maybeSingle();
    const m=/open\.spotify\.com\/(?:intl-[a-z]+\/)?(playlist|album|track|artist|episode|show)\/([A-Za-z0-9]+)/.exec((data&&data.value)||'');if(!m)return;
    spOn=true;tog.hidden=false;S.duck(true);sync();
    const tall=['playlist','album','artist','show'].includes(m[1]);
    window.onSpotifyIframeApiReady=api=>api.createController($('#sp-embed'),{uri:'spotify:'+m[1]+':'+m[2],width:'100%',height:tall?352:152},c=>{sp=c;c.addListener('playback_update',e=>{playing=!e.data.isPaused;sync()})});
    B.append(h('script',{src:'https://open.spotify.com/embed/iframe-api/v1',async:true,onerror:()=>$('#sp-embed').append(h('iframe',{src:'https://open.spotify.com/embed/'+m[1]+'/'+m[2],width:'100%',height:tall?352:152,allow:'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture',loading:'lazy',style:'border:0'}))}));
  })();
})();
})();
