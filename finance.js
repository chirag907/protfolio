(()=>{
const W=window.WS;if(!W)return;
const {h,btn,empty,$,L}=W,today=()=>new Date().toISOString().slice(0,10);
let FG=[],FM=[],FE=[],FS=[],cur=null;
const c100=x=>Math.round(Number(x)*100),money=(c,cu)=>{try{return new Intl.NumberFormat(undefined,{style:'currency',currency:cu||'INR'}).format(c/100)}catch(e){return(c/100).toFixed(2)+' '+cu}};
const cls=c=>c>0?'pos':c<0?'neg':'zero',nm=id=>(FM.find(m=>m.id===id)||{}).name||'?',me=gid=>FM.find(m=>m.group_id===gid&&m.user_id===W.uid);
function bal(gid){const b={},ids=new Set();FM.filter(m=>m.group_id===gid).forEach(m=>b[m.id]=0);FE.filter(e=>e.group_id===gid).forEach(e=>{ids.add(e.id);b[e.paid_by]=(b[e.paid_by]||0)+c100(e.amount)});FS.filter(s=>ids.has(s.expense_id)).forEach(s=>{b[s.member_id]=(b[s.member_id]||0)-c100(s.share)});return b}
function plan(b){const cr=[],db=[];Object.entries(b).forEach(([id,v])=>{if(v>0)cr.push([+id,v]);else if(v<0)db.push([+id,-v])});cr.sort((x,y)=>y[1]-x[1]);db.sort((x,y)=>y[1]-x[1]);const out=[];let i=0,j=0;while(i<cr.length&&j<db.length){const a=Math.min(cr[i][1],db[j][1]);out.push({from:db[j][0],to:cr[i][0],amt:a});cr[i][1]-=a;db[j][1]-=a;if(!cr[i][1])i++;if(!db[j][1])j++}return out}
async function load(){
  const sb=W.sb,{data:gs}=await sb.from('fin_groups').select('*').is('deleted_at',null).order('created_at');FG=gs||[];FM=[];FE=[];FS=[];
  if(!FG.length)return;const ids=FG.map(g=>g.id);
  const [m,e]=await Promise.all([sb.from('fin_members').select('*').in('group_id',ids),sb.from('fin_expenses').select('*').in('group_id',ids).order('spent_on',{ascending:false}).order('id',{ascending:false})]);
  FM=m.data||[];FE=e.data||[];if(FE.length){const s=await sb.from('fin_splits').select('*').in('expense_id',FE.map(x=>x.id));FS=s.data||[]}
}
const reload=async()=>{await load();view()};
function home(){
  const tot={};FG.forEach(g=>{const m=me(g.id);if(m)tot[g.currency]=(tot[g.currency]||0)+(bal(g.id)[m.id]||0)});
  const P=Object.entries(tot).filter(([,v])=>v>0),N=Object.entries(tot).filter(([,v])=>v<0);
  $('#fn-sum').replaceChildren(h('div',{},h('small',{},'You are owed'),h('b',{className:'pos'},P.length?P.map(([c,v])=>money(v,c)).join(' + '):'Nothing')),h('div',{},h('small',{},'You owe'),h('b',{className:'neg'},N.length?N.map(([c,v])=>money(-v,c)).join(' + '):'Nothing')));
  $('#fn-groups').replaceChildren(...(FG.length?FG.map(g=>{const m=me(g.id),v=m?bal(g.id)[m.id]||0:0;
    return h('div',{className:'card fn-card '+cls(v),role:'button',tabIndex:0,onclick:()=>{cur=g.id;view()},onkeydown:e=>{if(e.key==='Enter'){cur=g.id;view()}}},h('h4',{},g.name),h('p',{},FM.filter(x=>x.group_id===g.id).length+' people'),h('b',{className:'fn-amt '+cls(v)},v>0?'You are owed '+money(v,g.currency):v<0?'You owe '+money(-v,g.currency):'All settled'))}):[empty('No groups yet. Create one, or join a friend\'s group with their invite code.')]));
}
function view(){const g=FG.find(x=>x.id===cur);$('#fn-home').hidden=!!g;$('#fn-group').hidden=!g;if(!g){cur=null;home();return}$('#fn-sum').replaceChildren();group(g)}
async function pay(g,t){const sb=W.sb,{data,error}=await sb.from('fin_expenses').insert({group_id:g.id,kind:'payment',title:'Payment',amount:(t.amt/100).toFixed(2),paid_by:t.from,spent_on:today()}).select('id').single();if(error)return alert(error.message);
  const {error:e2}=await sb.from('fin_splits').insert({expense_id:data.id,member_id:t.to,share:(t.amt/100).toFixed(2)});if(e2){alert(e2.message);await sb.from('fin_expenses').delete().eq('id',data.id);return}reload()}
function expForm(g,ms,e,spl){
  const mm=me(g.id),sb=W.sb,cats=[...new Set(FE.map(x=>x.category).filter(Boolean))];$('#fn-cats').replaceChildren(...cats.map(c=>h('option',{value:c})));
  const title=h('input',{placeholder:'What was it for?',required:true,value:e?e.title:''}),amount=h('input',{type:'number',step:'0.01',min:'0.01',placeholder:'Total amount',required:true,value:e?e.amount:''}),
    date=h('input',{type:'date',required:true,value:e?e.spent_on:today()}),cat=h('input',{placeholder:'Category (food, rent…)',value:(e&&e.category)||''}),
    paid=h('select',{},...ms.map(m=>h('option',{value:m.id,textContent:m.name+(m.user_id===W.uid?' (you)':''),selected:e?m.id===e.paid_by:!!mm&&m.id===mm.id}))),
    mode=h('select',{},...[['equal','Split equally'],['exact','Exact amounts'],['percent','Percentages'],['shares','Shares']].map(([v,t])=>h('option',{value:v,textContent:t,selected:e?v==='exact':v==='equal'}))),
    rows=ms.map(m=>{const sp=spl&&spl.find(s=>s.member_id===m.id);return{m,on:h('input',{type:'checkbox',checked:e?!!sp:true,'aria-label':m.name}),val:h('input',{type:'number',step:'0.01',min:'0',value:sp?sp.share:''})}});
  cat.setAttribute('list','fn-cats');
  const sync=()=>rows.forEach(r=>{r.val.hidden=mode.value==='equal';r.val.placeholder=mode.value==='exact'?'Amount':mode.value==='percent'?'%':'Shares'});mode.onchange=sync;sync();
  function compute(){const T=c100(amount.value),inc=rows.filter(r=>r.on.checked);if(!T||!inc.length)throw new Error('Pick at least one person and enter an amount.');let sh;
    if(mode.value==='equal'){const b=Math.floor(T/inc.length);sh=inc.map(()=>b);let rem=T-b*inc.length;for(let i=0;rem>0;i=(i+1)%inc.length,rem--)sh[i]++}
    else if(mode.value==='exact'){sh=inc.map(r=>c100(r.val.value||0));const s=sh.reduce((a,b)=>a+b,0);if(s!==T)throw new Error('The amounts add up to '+money(s,g.currency)+' but the total is '+money(T,g.currency)+'.')}
    else{const w=inc.map(r=>Number(r.val.value||(mode.value==='shares'?1:0))),tw=w.reduce((a,b)=>a+b,0);if(!tw)throw new Error('Enter the '+(mode.value==='percent'?'percentages':'shares')+'.');if(mode.value==='percent'&&Math.abs(tw-100)>.06)throw new Error('The percentages add up to '+tw+', not 100.');
      sh=w.map(x=>Math.floor(T*x/tw));let rem=T-sh.reduce((a,b)=>a+b,0);for(let i=0;rem>0;i=(i+1)%sh.length,rem--)sh[i]++}
    return inc.map((r,i)=>({member_id:r.m.id,share:(sh[i]/100).toFixed(2)}))}
  const f=h('form',{className:'form fn-form'},h('h3',{},e?'Edit expense':'Add an expense'),title,amount,date,cat,h('label',{className:'fl'},'Paid by ',paid),h('label',{className:'fl'},'Split ',mode),
    ...rows.map(r=>h('div',{className:'fn-split'},r.on,h('span',{},r.m.name),r.val)),h('button',{className:'pri',type:'submit'},e?'Save changes':'Add expense'),h('button',{className:'lnk',type:'button',onclick:()=>reload()},'Cancel'));
  f.onsubmit=async ev=>{ev.preventDefault();let sp;try{sp=compute()}catch(err){alert(err.message);return}
    const o={group_id:g.id,kind:'expense',title:title.value.trim(),category:cat.value.trim().toLowerCase()||null,amount:(c100(amount.value)/100).toFixed(2),paid_by:+paid.value,spent_on:date.value};let id=e&&e.id;
    if(id){const {error}=await sb.from('fin_expenses').update(o).eq('id',id);if(error)return alert(error.message);await sb.from('fin_splits').delete().eq('expense_id',id)}
    else{const {data,error}=await sb.from('fin_expenses').insert(o).select('id').single();if(error)return alert(error.message);id=data.id}
    const {error:e3}=await sb.from('fin_splits').insert(sp.map(s=>({...s,expense_id:id})));if(e3){alert(e3.message);if(!e)await sb.from('fin_expenses').delete().eq('id',id);return}reload()};
  return f;
}
function iouForm(g,ms){
  const mm=me(g.id);if(!mm)return h('span');const sb=W.sb,others=ms.filter(m=>m.id!==mm.id);if(!others.length)return h('p',{className:'empty'},'Add another person to the group to record who owes whom.');
  const who=h('select',{},...others.map(m=>h('option',{value:m.id,textContent:m.name}))),amt=h('input',{type:'number',step:'0.01',min:'0.01',placeholder:'Amount'}),note=h('input',{placeholder:'What for? (optional)'});
  const go=async dir=>{const a=c100(amt.value);if(!a)return alert('Enter an amount.');
    const {data,error}=await sb.from('fin_expenses').insert({group_id:g.id,kind:'expense',title:note.value.trim()||(dir==='owed'?'Money lent':'Money borrowed'),category:'iou',amount:(a/100).toFixed(2),paid_by:dir==='owed'?mm.id:+who.value,spent_on:today()}).select('id').single();if(error)return alert(error.message);
    const {error:e2}=await sb.from('fin_splits').insert({expense_id:data.id,member_id:dir==='owed'?+who.value:mm.id,share:(a/100).toFixed(2)});if(e2){alert(e2.message);await sb.from('fin_expenses').delete().eq('id',data.id);return}reload()};
  return h('div',{className:'form fn-form'},h('h3',{},'Quick debt with one person'),who,amt,note,h('button',{className:'pri fn-green',type:'button',onclick:()=>go('owed')},'They owe me'),h('button',{className:'pri fn-red',type:'button',onclick:()=>go('owe')},'I owe them'));
}
function group(g){
  const sb=W.sb,box=$('#fn-group'),ms=FM.filter(m=>m.group_id===g.id),b=bal(g.id),mm=me(g.id),ex=FE.filter(e=>e.group_id===g.id),mx=Math.max(1,...Object.values(b).map(Math.abs)),mid=mm&&mm.id;
  const members=ms.map(m=>{const v=b[m.id]||0;return h('div',{className:'fn-row'},h('span',{className:'av'},m.name[0].toUpperCase()),h('div',{className:'who'},h('b',{},m.name+(m.user_id===W.uid?' (you)':'')+(m.user_id?'':' · not on the site')),h('div',{className:'fn-bar'},h('i',{style:'width:'+Math.round(Math.abs(v)/mx*100)+'%;background:'+(v>0?'#4ade80':v<0?'#ff6b6b':'transparent')}))),h('span',{className:'fn-amt '+cls(v)},v>0?'gets back '+money(v,g.currency):v<0?'owes '+money(-v,g.currency):'settled'))});
  const pl=plan(b),plans=pl.length?pl.map(t=>h('div',{className:'fn-row'},h('div',{className:'who'},h('b',{},nm(t.from)),' pays ',h('b',{},nm(t.to))),h('span',{className:'fn-amt '+(t.from===mid?'neg':t.to===mid?'pos':'zero')},money(t.amt,g.currency)),btn('Record payment',()=>pay(g,t)))):[empty('Everyone is settled up.')];
  const cat={};ex.filter(e=>e.kind==='expense'&&e.category).forEach(e=>cat[e.category]=(cat[e.category]||0)+c100(e.amount));const cats=Object.entries(cat).sort((x,y)=>y[1]-x[1]).slice(0,6),cm=Math.max(1,...cats.map(x=>x[1]));
  const list=ex.map(e=>{const spl=FS.filter(s=>s.expense_id===e.id),my=spl.filter(s=>mm&&s.member_id===mm.id).reduce((a,s)=>a+c100(s.share),0),net=(mm&&e.paid_by===mm.id?c100(e.amount):0)-my,by=(FM.find(m=>m.user_id===e.created_by)||{}).name;
    return h('div',{className:'fn-row'},h('div',{className:'who'},h('b',{},e.kind==='payment'?'Payment: '+nm(e.paid_by)+' paid '+nm((spl[0]||{}).member_id):e.title),h('small',{style:'display:block;color:var(--mute)'},[e.spent_on,e.kind==='expense'?nm(e.paid_by)+' paid '+money(c100(e.amount),g.currency):'',e.category,by?'added by '+by:''].filter(Boolean).join(' · '))),
      h('span',{className:'fn-amt '+cls(net)},mm?(net>0?'you lent '+money(net,g.currency):net<0?'you owe '+money(-net,g.currency):'not involved'):money(c100(e.amount),g.currency)),
      ...(e.kind==='expense'?[btn('Edit',()=>{box.replaceChildren(h('div',{},btn('← Back',()=>reload())),expForm(g,ms,e,spl))})]:[]),btn('Delete',async()=>{if(confirm('Delete this entry? Balances will update.')){await sb.from('fin_expenses').delete().eq('id',e.id);reload()}}))});
  const csv=()=>{const q=s=>'"'+String(s==null?'':s).replace(/"/g,'""')+'"',lines=[['Date','Type','Title','Category','Amount','Paid by',...ms.map(m=>m.name)].map(q).join(',')];
    ex.slice().reverse().forEach(e=>{const sp=FS.filter(s=>s.expense_id===e.id);lines.push([e.spent_on,e.kind,e.title,e.category,e.amount,nm(e.paid_by),...ms.map(m=>(sp.find(s=>s.member_id===m.id)||{}).share||'')].map(q).join(','))});
    const a=h('a',{href:URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/csv'})),download:g.name.replace(/[^\w\-]+/g,'_')+'.csv'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
  box.replaceChildren(h('div',{className:'tk-bar'},btn('← All groups',()=>{cur=null;view()}),btn('Add person',async()=>{const n=(prompt('Name of the person (they do not need an account)')||'').trim();if(!n)return;const {error}=await sb.from('fin_members').insert({group_id:g.id,name:n.slice(0,60)});if(error)return alert(error.message);reload()}),btn('Export CSV',csv),...(g.created_by===W.uid?[btn('Delete group',async()=>{if(confirm('Delete the group "'+g.name+'" for everyone?')){await sb.from('fin_groups').update({deleted_at:new Date().toISOString()}).eq('id',g.id);cur=null;reload()}})]:[])),
    h('h3',{},g.name+' ('+g.currency+')'),h('div',{className:'fn-code'},'Invite code ',h('b',{},g.code),btn('Copy',()=>navigator.clipboard&&navigator.clipboard.writeText(g.code)),h('small',{},'Other people open Money, then Join with a code.')),
    h('h3',{},'Balances'),...members,h('h3',{},'Suggested payments'),...plans,
    h('div',{className:'tk-bar'},btn('Add expense',()=>{box.replaceChildren(h('div',{},btn('← Back',()=>reload())),expForm(g,ms))})),iouForm(g,ms),
    ...(cats.length?[h('h3',{},'Spending by category'),...cats.map(([c,v])=>h('div',{className:'fn-cat'},h('span',{},c),h('div',{className:'fn-bar'},h('i',{style:'width:'+Math.round(v/cm*100)+'%;background:'+Board.tagColor(c)})),h('b',{},money(v,g.currency))))]:[]),
    h('h3',{},'History'),...(list.length?list:[empty('No expenses yet.')]));
}
$('#fn-new').onclick=async()=>{const n=(prompt('Name of the group (for example Flatmates, Goa trip, or a friend\'s name)')||'').trim();if(!n)return;const c=(prompt('Currency code','INR')||'INR').trim().toUpperCase();if(!/^[A-Z]{3}$/.test(c))return alert('Use a 3-letter currency code, like INR, USD or EUR.');
  const {data,error}=await W.sb.rpc('fin_create_group',{gname:n,cur:c,myname:W.myName()});if(error)return alert(error.message);cur=data;reload()};
$('#fn-join').onclick=async()=>{const code=(prompt('Enter the invite code you were given')||'').trim();if(!code)return;const sb=W.sb,{data:pk}=await sb.rpc('fin_peek',{gcode:code});if(!pk)return alert('That invite code was not found.');
  let claim=null;if(pk.guests&&pk.guests.length){const a=prompt('Joining "'+pk.name+'". Are you one of these people?\n'+pk.guests.map((x,i)=>(i+1)+'. '+x.name).join('\n')+'\nType the number, or leave empty to join as a new person.'),k=parseInt(a);if(k>=1&&k<=pk.guests.length)claim=pk.guests[k-1].id}
  const {error}=await sb.rpc('fin_join',{gcode:code,myname:W.myName(),claim});if(error)return alert(error.message);reload()};
L.money=async()=>{await load();view()};
})();
