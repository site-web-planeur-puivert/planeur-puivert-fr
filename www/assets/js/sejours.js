// Stages, chambres et repas : composants partagés (frise des jours, plan des chambres, repas).
// members-club.js fournit ses outils ; rien n'est enregistré ici sans passer par l'API.
window.ppqSejours=function(t){
const {node,select,api,run,memberLabel,roleName,roomNumbers,roomLayout,roomCapacity,shift,today}=t;
const mem=new Map(); // état d'affichage par stage, conservé quand la page se recharge après une action
const state=id=>{if(!mem.has(id))mem.set(id,{});return mem.get(id);};
const D=d=>new Date(d+'T12:00:00');
const short=d=>D(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
const long=d=>{const x=D(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});return x[0].toUpperCase()+x.slice(1);};
const plural=(n,one,many)=>n+' '+(n>1?many||one+'s':one);
const beds=()=>roomNumbers.reduce((n,r)=>n+roomCapacity[r],0);
const el=(tag,cls,text,parent)=>{const e=node(tag,text,parent);e.className=cls;return e;};
function btn(parent,text,fn,cls='sj-btn'){const b=el('button',cls,text,parent);b.type='button';b.onclick=()=>run(fn);return b;}
function segments(parent,items,value,onPick,label){const g=el('div','sj-seg',null,parent);g.setAttribute('role','group');g.setAttribute('aria-label',label);for(const [k,text] of items){const b=btn(g,text,()=>{for(const x of g.children)x.setAttribute('aria-pressed',String(x===b));onPick(k);},'');b.setAttribute('aria-pressed',String(k===value));}return g;}
// Frise : un bouton par jour, toujours la même d'un écran à l'autre.
function strip(parent,days,selected,info,onPick){
 const box=el('div','sj-strip',null,parent);box.setAttribute('role','group');box.setAttribute('aria-label','Choisir un jour');
 days.forEach(d=>{const v=info(d),b=el('button','sj-day'+(v.warn?' warn':'')+(d<today()?' past':''),null,box);b.type='button';b.dataset.date=d;b.setAttribute('aria-pressed',String(d===selected));b.setAttribute('aria-label',long(d)+', '+v.label);
  node('small',D(d).toLocaleDateString('fr-FR',{weekday:'short'}).replace('.',''),b);node('strong',String(D(d).getDate()),b);el('span','',v.text,b);
  b.onclick=()=>{for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));onPick(d);};});
 requestAnimationFrame(()=>{const b=box.querySelector('[aria-pressed=true]');if(b)box.scrollLeft=b.offsetLeft-(box.clientWidth-b.offsetWidth)/2;});return box;
}
const pickDay=(days,old)=>days.includes(old)?old:days.includes(today())?today():days[0]<today()&&days.at(-1)<today()?days.at(-1):days[0];

// Plan du bâtiment. Choisir une personne, puis une chambre (ou glisser-déposer).
function plan(parent,o){
 const status=el('div','sj-move',null,parent);status.setAttribute('role','status');status.hidden=true;
 const map=el('div','sj-plan',null,parent),cells=new Map();let selected=null,seq=0,fits=null;
 function paint(){for(const [r,c] of cells){c.classList.toggle('ok',!!selected&&!!fits&&fits[r]===null&&r!==selected.room);c.classList.toggle('no',!!selected&&!!fits&&!!fits[r]&&r!==selected.room);c.title=selected&&fits&&fits[r]||'';}
  for(const b of parent.querySelectorAll('.sj-person'))b.setAttribute('aria-pressed',String(!!selected&&b.dataset.key===selected.key));}
 function clear(){selected=null;fits=null;seq++;status.hidden=true;status.replaceChildren();paint();}
 async function choose(p){
  if(selected?.key===p.key){clear();return;}const mine=++seq;selected=p;fits=null;status.hidden=false;status.replaceChildren();const txt=el('span','',null,status);node('strong',p.name,txt);node('span',' · '+p.dates+' : ',txt);const hint=node('span',p.movable===false?p.why||'':'Recherche des chambres possibles…',txt);
  if(p.open)btn(status,'Ouvrir la fiche',p.open);btn(status,'Annuler',clear);paint();if(p.movable===false)return;
  try{const r=await o.options(p);if(mine!==seq)return;fits=r;const free=roomNumbers.filter(n=>fits[n]===null&&n!==p.room);hint.textContent=free.length?(p.room?'Cliquez sur sa nouvelle chambre (en vert).':'Cliquez sur une chambre en vert.'):'Aucune autre chambre compatible sur tout le séjour.';paint();}catch(e){if(mine===seq)hint.textContent=e.message;}
 }
 async function drop(r){if(!selected||r===selected.room)return;const p=selected;if(fits&&fits[r]){status.firstChild.lastChild.textContent='Chambre '+r+' : '+fits[r];return;}
  try{await o.move(p,r,!!fits&&fits[p.room]===null);}catch(e){if(selected===p)status.firstChild.lastChild.textContent=e.message;}}
 function person(box,p){const b=el('button','sj-person',null,box);b.type='button';b.dataset.key=p.key;b.setAttribute('aria-pressed','false');node('span',p.name,b);if(p.tag)el('small','',p.tag,b);b.title=p.name+' · '+p.dates;b.onclick=e=>{e.stopPropagation();run(()=>choose(p));};
  if(p.movable!==false){b.draggable=true;b.ondragstart=e=>{e.dataTransfer.setData('text/plain',p.key);e.dataTransfer.effectAllowed='move';if(selected?.key!==p.key)run(()=>choose(p));};}return b;}
 roomLayout.forEach((row,i)=>{if(i)el('div','sj-hall','Couloir',map);const line=el('div','sj-wing',null,map);for(const r of row){
  if(typeof r==='string'){el('div','sj-room service',r.replace(/^\d+ · /,''),line);continue;}
  const list=o.occupants(r),cap=roomCapacity[r],c=el('div','sj-room',null,line);cells.set(r,c);c.dataset.fill=list.length===0?'empty':list.length>=cap?'full':'part';const h=el('div','sj-room-head',null,c);if(o.onRoom)btn(h,'Ch. '+r,()=>o.onRoom(r),'sj-room-name').setAttribute('aria-label','Détails de la chambre '+r);else el('strong','sj-room-name','Ch. '+r,h);node('small',list.length+'/'+cap,h);
  for(const p of list)person(c,p);const w=o.warn?.(r);if(w)el('small','sj-warn',w,c);
  if(o.onFree&&list.length<cap)btn(c,'+ Ajouter',()=>o.onFree(r),'sj-add').setAttribute('aria-label','Ajouter quelqu’un en chambre '+r);
  c.onclick=e=>{if(selected&&!e.target.closest('.sj-room-name,.sj-add'))run(()=>drop(r));};c.ondragover=e=>{if(selected)e.preventDefault();};c.ondrop=e=>{e.preventDefault();run(()=>drop(r));};
 }});
 return {person,choose,clear};
}
const optionsFor=async data=>Object.fromEntries(Object.entries((await api('room_options',data)).rooms).map(([k,v])=>[k,v||null]));

// Un repas : effectif, consignes anonymes, personnes.
function mealCard(parent,title,kind,day,opt={}){
 const all=day?.[kind]||[],ok=all.filter(x=>x.confirmed),name=x=>x.external?x.member.prenom:memberLabel(x.member);const c=el('section','sj-card',null,parent),h=el('div','sj-card-head',null,c);node('h4',title,h);node('b',String(ok.length),h);
 if(opt.state)el('p','sj-note '+(opt.state[1]||''),opt.state[0],c);
 const diets=Object.entries(day?.diets?.[kind]||{});if(diets.length)el('p','sj-diet',diets.map(([k,n])=>n+' × '+k).join(' · '),c);
 const list=el('div','sj-names',null,c);for(const x of [...ok].sort((a,b)=>name(a).localeCompare(name(b),'fr'))){const p=el('span','sj-name',name(x)+(x.external?' (invité)':''),list);if(opt.remove){const b=btn(p,'×',()=>opt.remove(x,name(x)),'');b.setAttribute('aria-label','Retirer '+name(x));}}
 if(!ok.length)el('p','sj-note','Personne pour le moment.',list);const wait=all.length-ok.length;if(wait)el('p','sj-note',plural(wait,'demande')+' en attente, pas encore comptée'+(wait>1?'s':'')+'.',c);
 return c;
}

function stage(root,s,members,x){
 const st=state(s.id),days=(s.daily||[]).map(d=>d.date),byDay=new Map((s.daily||[]).map(d=>[d.date,d]));
 const who=id=>members.has(id)?memberLabel(members.get(id)):'Membre #'+id,live=s.requests.filter(r=>r.status!=='rejected'),approved=live.filter(r=>r.status==='approved'),pending=live.filter(r=>r.status==='pending'),ext=live.filter(r=>r.extension);
 const files=new Map((s.acm_dossiers||[]).map(d=>[d.member_id,d])),minor=id=>files.get(id)?.age==='minor',referent=id=>(s.referents||[]).includes(id),span=r=>r.start===r.end?short(r.start):short(r.start)+' – '+short(r.end);
 let mealsPromise=null;const meals=()=>mealsPromise??=api('stage_meals',{stage_id:s.id}).then(r=>new Map(r.days.map(d=>[d.date,d])));
 const openPerson=id=>x.openPerson(id,live.concat(s.requests.filter(r=>r.status==='rejected')).filter(r=>r.member_id===id));
 const mixed=l=>l.some(q=>minor(q.member_id))&&l.some(q=>!minor(q.member_id));
 const chip=(parent,id,extra='')=>{const b=btn(parent,who(id),()=>openPerson(id),'sj-name');if(minor(id))el('small','','mineur',b);if(referent(id))el('small','','référent',b);if(extra)el('small','',extra,b);return b;};
 const views={
  todo:['À faire',body=>x.todo(body)],
  days:['Jour par jour',drawDays],people:['Participants',drawPeople],rooms:['Chambres',drawRooms],meals:['Repas',drawMeals],acm:['Mineurs',body=>x.acm(body)]
 };if(!x.todo)delete views.todo;if(!x.acm)delete views.acm;
 const alias={overview:'days',alerts:'days',presence:'days',pending:x.todo?'todo':'people',members:'people',planning:'people',rejected:'people'};
 st.tab=alias[st.tab]||st.tab;if(!views[st.tab])st.tab=x.todo?'todo':'days';
 const nav=el('nav','sj-tabs',null,root);nav.setAttribute('aria-label','Rubriques du stage');const body=el('div','sj-body',null,root);
 for(const [k,[label]] of Object.entries(views)){const b=btn(nav,label,()=>show(k),'');b.dataset.view=k;const n=k==='todo'?pending.length+ext.length:k==='people'?new Set(approved.map(r=>r.member_id)).size:0;if(n)el('span',k==='todo'?'hot':'',String(n),b);}
 function show(k){st.tab=k;for(const b of nav.children){b.setAttribute('aria-pressed',String(b.dataset.view===k));if(b.dataset.view===k)nav.scrollLeft=b.offsetLeft-20;}body.replaceChildren();return views[k][1](el('div','sj-view sj-view-'+k,null,body));}

 function drawDays(box){
  if(!days.length)return;st.day=pickDay(days,st.day);const lack=d=>{const c=d.confirmed,o=[];if(c.students>c.capacity)o.push(c.instructors?'Encadrement insuffisant : '+plural(c.students,'élève')+' pour '+plural(c.capacity,'place')+'.':'Aucun instructeur pour '+plural(c.students,'élève')+'.');if(c.total&&c.launch<1)o.push('Personne au treuil ni au remorqueur.');return o;};
  strip(box,days,st.day,d=>{const v=byDay.get(d),l=lack(v);return {text:v.confirmed.total+' pers.',warn:l.length>0,label:plural(v.confirmed.total,'présent')+(l.length?', à renforcer':'')};},d=>{st.day=d;draw();});
  const out=el('div','sj-daybox',null,box);out.setAttribute('aria-live','polite');draw();
  function draw(){
   out.replaceChildren();const d=st.day,v=byDay.get(d),c=v.confirmed;const h=el('div','sj-title',null,out);node('h3',long(d),h);const wait=pending.filter(r=>r.start<=d&&d<=r.end);node('span',plural(c.total,'présent')+(wait.length?' · '+wait.length+' en attente':''),h);
   for(const m of lack(v))el('p','sj-alert',m,out);
   const grid=el('div','sj-grid',null,out);const card=(title,count)=>{const k=el('section','sj-card',null,grid),q=el('div','sj-card-head',null,k);node('h4',title,q);if(count!=null)node('b',String(count),q);return k;};const names=(k,ids,none)=>{const l=el('div','sj-names',null,k);for(const id of ids)chip(l,id);if(!ids.length)el('p','sj-note',none,l);};
   const p=v.confirmed_people||[],has=(...r)=>p.filter(m=>m.roles.some(q=>r.includes(q))).map(m=>m.id).sort((a,b)=>who(a).localeCompare(who(b),'fr')),ins=has('instructeur'),launch=has('treuilleur','remorqueur'),stu=has('eleve','eleve_solo').filter(i=>!ins.includes(i)),rest=p.map(m=>m.id).filter(i=>![...ins,...launch,...stu].includes(i));
   const crew=card('Équipe');node('h5','Instructeurs'+(c.capacity?' · jusqu’à '+plural(c.capacity,'élève'):''),crew);names(crew,ins,'Personne');node('h5','Treuil et remorqueur',crew);names(crew,launch,'Personne');
   names(card('Élèves',stu.length),stu,'Aucun élève');if(rest.length)names(card('Autres présents',rest.length),rest,'');
   const inn=approved.filter(r=>r.start===d),outt=approved.filter(r=>r.end===d);if(inn.length||outt.length){const k=card('Arrivées et départs');for(const [label,l] of [['Arrivent',inn],['Repartent',outt]]){if(!l.length)continue;node('h5',label,k);const q=el('div','sj-names',null,k);for(const r of l)chip(q,r.member_id,minor(r.member_id)?files.get(r.member_id).contact?.travel||'':'');}}
   const night=(s.room_stays||[]).filter(q=>q.start<=d&&d<q.end),n=card('Cette nuit',night.length+' / '+beds());if(night.length){const kids=night.filter(q=>minor(q.member_id)).length,ref=night.filter(q=>referent(q.member_id));if(kids)el('p',ref.length?'sj-note':'sj-note bad',plural(kids,'mineur')+' · '+(ref.length?'référent : '+ref.map(q=>who(q.member_id)).join(', '):'aucun référent désigné ne dort sur place'),n);const l=el('dl','sj-rooms-mini',null,n);for(const r of [...roomNumbers].reverse()){const q=night.filter(w=>Number(w.room)===r);if(q.length){node('dt','Ch. '+r,l);const dd=node('dd',q.map(w=>who(w.member_id)).join(', '),l);if(mixed(q))el('small','sj-warn','Mineur et majeur ensemble',dd);}}}else el('p','sj-note','Personne ne dort sur place.',n);btn(n,'Voir le plan',()=>{st.night=d;return show('rooms');},'sj-link');
   const m=card('Repas');const ml=el('p','sj-note','…',m);meals().then(map=>{const e=map.get(d);ml.className='sj-big';ml.textContent='';for(const [k,q] of [['lunch','midi'],['dinner','soir']]){node('b',String((e?.[k]||[]).filter(w=>w.confirmed).length),ml);node('span',' '+q,ml);}},e=>{ml.textContent=e.message;});btn(m,'Voir le détail',()=>{st.meal=d;return show('meals');},'sj-link');
   if(wait.length){const w=card('En attente de validation',wait.length);names(w,[...new Set(wait.map(r=>r.member_id))],'');}
  }
 }

 function drawPeople(box){
  const bar=el('div','sj-bar',null,box);segments(bar,[['list','Liste'],['grid','Planning']],st.people||'list',k=>{st.people=k;draw();},'Affichage');const out=el('div','sj-out',null,box);draw();
  function draw(){out.replaceChildren();if(st.people==='grid'){x.matrix(out);return;}
   const tools=el('div','sj-bar',null,out),q=node('input',null,tools);q.type='search';q.placeholder='Nom, fonction, chambre…';q.setAttribute('aria-label','Rechercher');q.value=st.query||'';const opts=[['all','Tous'],['approved','Validés'],['pending','En attente'],['minor','Mineurs'],['nolodging','Sans hébergement'],['rejected','Refusés']],f=select(tools,opts,st.filter||'all');f.setAttribute('aria-label','Filtrer');const count=el('span','sj-note','',tools);
   const list=el('div','sj-list',null,out),norm=v=>String(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const by=new Map();for(const r of s.requests){if(!by.has(r.member_id))by.set(r.member_id,[]);by.get(r.member_id).push(r);}
   const free=new Map();for(const r of s.daily_presences||[])if(!by.has(r.member_id)){if(!free.has(r.member_id))free.set(r.member_id,[]);free.get(r.member_id).push(r);}
   const label={approved:'Validé',pending:'En attente',rejected:'Refusé'};
   function fill(){list.replaceChildren();let n=0;const words=norm(q.value).trim().split(/\s+/).filter(Boolean);
    for(const [id,rows] of [...by,...free].sort((a,b)=>who(a[0]).localeCompare(who(b[0]),'fr'))){const guest=free.has(id),r=rows.find(w=>w.status==='pending')||rows.find(w=>w.status==='approved')||rows[0],status=guest?'free':r.status,roles=(r.stage_roles??r.roles??members.get(id)?.roles??[]).map(roleName).join(', '),room=rows.filter(w=>w.stay).map(w=>'Ch. '+w.stay.room).join(', ');
     const k=st.filter||'all';if(k==='all'?status==='rejected':k==='minor'?!minor(id)||status==='rejected':k==='nolodging'?r.lodging||status==='rejected':k!==status)continue;const hay=norm([who(id),roles,room].join(' '));if(!words.every(w=>hay.includes(w)))continue;n++;
     const line=el('button','sj-line',null,list);line.type='button';line.onclick=()=>run(()=>guest?x.freeDay():openPerson(id));const a=el('span','sj-line-main',null,line);const nm=node('strong',who(id),a);if(minor(id))el('small','sj-tag','mineur',nm);if(referent(id))el('small','sj-tag','référent',nm);node('small',roles||'Sans fonction',a);
     const e=el('span','sj-line-side',null,line);node('span',guest?plural(rows.length,'journée'):rows.filter(w=>w.status!=='rejected'||status==='rejected').map(span).join(', '),e);node('small',guest?'Clic Clac':room||(r.lodging?'À loger':'Sans hébergement'),e);const tag=el('span','sj-status',guest?'À la journée':r.extension?'À modifier':r.waitlisted&&status==='pending'?'Liste d’attente':label[status],line);tag.dataset.status=r.extension?'pending':status;}
    count.textContent=plural(n,'personne');if(!n)el('p','sj-note','Personne ne correspond.',list);}
   q.oninput=()=>{st.query=q.value;fill();};f.onchange=()=>{st.filter=f.value;fill();};fill();}
 }

 function drawRooms(box){
  const bar=el('div','sj-bar',null,box);segments(bar,[['plan','Plan'],['time','Calendrier']],st.rooms||'plan',k=>{st.rooms=k;draw();},'Affichage');const out=el('div','sj-out',null,box);draw();
  function draw(){out.replaceChildren();if(st.rooms==='time'){x.timeline(out);return;}
   const nights=days.length>1?days.slice(0,-1):days;if(!nights.length)return;st.night=pickDay(nights,st.night);const stays=s.room_stays||[],at=d=>stays.filter(q=>q.start<=d&&d<q.end);
   strip(out,nights,st.night,d=>({text:at(d).length+' / '+beds(),label:plural(at(d).length,'lit occupé','lits occupés')+' sur '+beds()}),d=>{st.night=d;night();});
   if(st.undo){const u=st.undo;st.undo=null;const p=el('p','sj-done',u.text,out);p.setAttribute('role','status');if(u.back)btn(p,'Annuler',async()=>{await api('stage_assign',u.back);await x.reload();},'sj-link');}
   const zone=el('div','sj-out',null,out);const linked=new Map(approved.filter(r=>r.stay).map(r=>[r.stay.id,r]));night();
   function night(){zone.replaceChildren();const h=el('div','sj-title',null,zone);node('h3','Nuit du '+long(st.night).toLowerCase(),h);node('span',plural(beds()-at(st.night).length,'lit libre','lits libres'),h);const tray=el('div','sj-tray',null,zone);
    const as=(r,room)=>({key:'r'+r.id,id:r.id,name:who(r.member_id),dates:span(r),room,tag:minor(r.member_id)?'mineur':referent(r.member_id)?'référent':'',pending:r.status==='pending',caution:[minor(r.member_id)&&!files.get(r.member_id).contact?'responsable légal non renseigné.':'',r.note?'remarque « '+r.note+' ».':''].filter(Boolean).join(' '),revision:r.revision,open:()=>openPerson(r.member_id),movable:!r.extension,why:'Une modification de séjour attend votre réponse, traitez-la d’abord.'});
    const p=plan(zone,{occupants:r=>at(st.night).filter(q=>Number(q.room)===r).map(q=>linked.has(q.id)?as(linked.get(q.id),r):{key:'s'+q.id,name:who(q.member_id),dates:span(q),room:r,movable:false,why:'Séjour hors stage : à modifier dans « Planning des chambres ».'}),
     warn:r=>mixed(at(st.night).filter(q=>Number(q.room)===r))?'Mineur et majeur ensemble':'',options:q=>optionsFor({request_id:q.id}),
     move:async(q,r,canUndo)=>{if(q.pending&&!confirm('Valider l’inscription de '+q.name+' en chambre '+r+' ? Un mail de confirmation part.'+(q.caution?'\n\nÀ vérifier avant : '+q.caution:'')))return;await api('stage_assign',{id:q.id,room:r,revision:q.revision});st.undo={text:q.name+(q.pending?' : inscription validée, chambre ':' est maintenant en chambre ')+r+'. ',back:q.pending||!canUndo?null:{id:q.id,room:q.room}};await x.reload();}});
    const homeless=pending.filter(r=>r.lodging);tray.hidden=!homeless.length;if(homeless.length){node('strong','À loger',tray);for(const r of homeless)p.person(tray,as(r,null));}
    if(!at(st.night).length&&!homeless.length)el('p','sj-note','Personne n’est encore logé cette nuit-là.',zone);else el('p','sj-note','Cliquez sur une personne pour voir où elle peut aller, ou faites-la glisser. Le site vérifie les âges, les groupes et les places sur tout le séjour.',zone);}
  }
 }

 function drawMeals(box){
  const bar=el('div','sj-bar',null,box);segments(bar,[['day','Par jour'],['grid','Par personne']],st.meals||'day',k=>{st.meals=k;draw();},'Affichage');const out=el('div','sj-out',null,box);draw();
  async function draw(){out.replaceChildren();const wait=el('p','sj-note','Chargement…',out);let map;try{map=await meals();}catch(e){wait.textContent=e.message;return;}if(!wait.isConnected)return;wait.remove();const n=(d,k)=>(map.get(d)?.[k]||[]).filter(w=>w.confirmed).length;
   if(st.meals==='grid'){grid(map);return;}
   st.meal=pickDay(days,st.meal);strip(out,days,st.meal,d=>({text:n(d,'lunch')+' · '+n(d,'dinner'),label:n(d,'lunch')+' midi, '+n(d,'dinner')+' soir'}),d=>{st.meal=d;day();});const zone=el('div','sj-out',null,out);day();
   function day(){zone.replaceChildren();const h=el('div','sj-title',null,zone);node('h3',long(st.meal),h);node('span','Sur tout le stage : '+plural(days.reduce((a,d)=>a+n(d,'lunch')+n(d,'dinner'),0),'repas','repas'),h);const g=el('div','sj-grid two',null,zone);mealCard(g,'Midi','lunch',map.get(st.meal));mealCard(g,'Soir','dinner',map.get(st.meal));}
  }
  function grid(map){
   const ids=[...new Set(approved.map(r=>r.member_id))].sort((a,b)=>who(a).localeCompare(who(b),'fr'));if(!ids.length){el('p','sj-note','Aucune inscription validée.',out);return;}
   el('p','sj-note',x.admin?'Cliquez sur M (midi) ou S (soir) pour inscrire ou retirer quelqu’un. Ajout possible jusqu’à 24 h avant le repas.':'M : midi, S : soir.',out);const msg=el('p','sj-alert','',out);msg.hidden=true;msg.setAttribute('role','alert');
   const wrap=el('div','sj-scroll',null,out),table=el('table','sj-table',null,wrap),hr=node('tr',null,node('thead',null,table));node('th','Participant',hr);for(const d of days){const th=node('th',null,hr);node('small',D(d).toLocaleDateString('fr-FR',{weekday:'short'}).replace('.',''),th);node('b',String(D(d).getDate()),th);}
   const tb=node('tbody',null,table),foot=node('tr',null,node('tfoot',null,table)),on=(d,k,id)=>(map.get(d)?.[k]||[]).some(w=>w.confirmed&&w.member.id===id);
   function totals(){foot.replaceChildren();node('th','Total midi · soir',foot);for(const d of days)node('td',['lunch','dinner'].map(k=>(map.get(d)?.[k]||[]).filter(w=>w.confirmed).length).join(' · '),foot);}
   for(const id of ids){const tr=node('tr',null,tb);const th=node('th',null,tr);btn(th,who(id),()=>openPerson(id),'sj-link');const mine=approved.filter(r=>r.member_id===id);
    for(const d of days){const td=node('td',null,tr);if(!mine.some(r=>r.start<=d&&d<=r.end)){td.className='off';continue;}for(const [k,l,w] of [['lunch','M','midi'],['dinner','S','soir']]){const b=btn(td,l,async()=>{const next=!on(d,k,id);b.disabled=true;msg.hidden=true;try{await api('cc_option',{date:d,member_id:id,kind:k,on:next?'1':'0'});mealsPromise=null;map=await meals();}catch(e){msg.textContent=who(id)+' : '+e.message;msg.hidden=false;}b.disabled=false;b.setAttribute('aria-pressed',String(on(d,k,id)));totals();},'sj-meal');b.setAttribute('aria-pressed',String(on(d,k,id)));b.setAttribute('aria-label',who(id)+', '+w+' du '+short(d));b.disabled=!x.admin||d<today();}}}
   totals();}
 }
 show(st.tab);
}

// Page « Planning des chambres » : même plan, tous séjours confondus.
const roomsUi={night:null,from:null,undo:null};
function rooms(root,data,x){
 root.replaceChildren();const ui=roomsUi;ui.from||=today();if(!ui.night||ui.night<ui.from||ui.night>shift(ui.from,13))ui.night=ui.from;const name=id=>{const m=data.members.find(q=>q.id===id);return m?memberLabel(m):'Membre #'+id;},at=d=>data.stays.filter(q=>q.start<=d&&d<q.end);
 const bar=el('div','sj-bar',null,root);const go=n=>{ui.from=n===0?today():shift(ui.from,n);if(ui.from<today())ui.from=today();ui.night=ui.from;rooms(root,data,x);};const prev=btn(bar,'‹',()=>go(-14));prev.setAttribute('aria-label','Deux semaines avant');prev.disabled=ui.from<=today();btn(bar,'Aujourd’hui',()=>go(0));btn(bar,'›',()=>go(14)).setAttribute('aria-label','Deux semaines après');const jump=node('input',null,bar);jump.type='date';jump.min=today();jump.value=ui.night;jump.setAttribute('aria-label','Aller à une date');jump.onchange=()=>{if(jump.value&&jump.value>=today()){ui.from=ui.night=jump.value;rooms(root,data,x);}};
 const days=Array.from({length:14},(_,i)=>shift(ui.from,i));strip(root,days,ui.night,d=>({text:at(d).length+' / '+beds(),label:plural(at(d).length,'lit occupé','lits occupés')+' sur '+beds()}),d=>{ui.night=d;jump.value=d;x.onNight?.(d);draw();});
 if(ui.undo){const u=ui.undo;ui.undo=null;const p=el('p','sj-done',u.text,root);p.setAttribute('role','status');if(u.back)btn(p,'Annuler',async()=>{await api('room_save',u.back);await x.reload();},'sj-link');}
 const zone=el('div','sj-out',null,root);draw();
 function draw(){zone.replaceChildren();const h=el('div','sj-title',null,zone);node('h3','Nuit du '+long(ui.night).toLowerCase(),h);node('span',plural(beds()-at(ui.night).length,'lit libre','lits libres'),h);
  plan(zone,{occupants:r=>at(ui.night).filter(q=>Number(q.room)===r).map(q=>({key:'s'+q.id,stay:q,room:r,name:name(q.member_id),dates:short(q.start)+' – '+short(q.end),tag:q.stage_linked?'stage':'',open:()=>x.edit(q)})),options:q=>optionsFor({stay_id:q.stay.id}),
   move:async(q,r,canUndo)=>{const v={id:q.stay.id,member_id:q.stay.member_id,start:q.stay.start,end:q.stay.end,note:q.stay.note||''};await api('room_save',{...v,room:r});ui.undo={text:q.name+' est maintenant en chambre '+r+'. ',back:canUndo?{...v,room:q.room}:null};await x.reload();},onRoom:r=>x.room(r),onFree:r=>x.add(r,ui.night)});
  el('p','sj-note','Cliquez sur une personne pour la changer de chambre ou ouvrir son séjour. Le numéro de chambre ouvre ses réglages.',zone);}
}

// Page « Repas » : une semaine à la fois, comme le traiteur la prépare.
const mealsUi={day:null,from:null};
function mealsPage(root,list,x){
 const ui=mealsUi;ui.day||=today();ui.from||=ui.day;const map=new Map(list.map(d=>[d.date,d])),n=(d,k)=>(map.get(d)?.[k]||[]).filter(w=>w.confirmed).length;
 function draw(){
  root.replaceChildren();const days=Array.from({length:7},(_,i)=>shift(ui.from,i));if(!days.includes(ui.day))ui.day=ui.from;const bar=el('div','sj-bar',null,root),go=v=>{ui.from=v;ui.day=v;draw();};btn(bar,'‹',()=>go(shift(ui.from,-7))).setAttribute('aria-label','Semaine précédente');btn(bar,'Aujourd’hui',()=>go(today()));btn(bar,'›',()=>go(shift(ui.from,7))).setAttribute('aria-label','Semaine suivante');const jump=node('input',null,bar);jump.type='date';jump.value=ui.day;jump.setAttribute('aria-label','Aller à une date');jump.onchange=()=>{if(jump.value)go(jump.value);};
  const total=days.reduce((a,d)=>a+n(d,'lunch')+n(d,'dinner'),0);const ex=btn(bar,'Exporter la semaine (CSV)',()=>{const cell=v=>{v=String(v);if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';},diet=(d,k)=>Object.entries(map.get(d)?.diets?.[k]||{}).map(([t,c])=>c+' × '+t).join(', ');const csv='\ufeffDate;Midi;Soir;Total;Consignes midi;Consignes soir\r\n'+days.map(d=>[d,n(d,'lunch'),n(d,'dinner'),n(d,'lunch')+n(d,'dinner'),cell(diet(d,'lunch')),cell(diet(d,'dinner'))].join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=node('a',null,document.body);a.href=url;a.download='Puivert-repas-'+ui.from+'.csv';a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});ex.classList.add('end');
  strip(root,days,ui.day,d=>({text:n(d,'lunch')+' · '+n(d,'dinner'),label:n(d,'lunch')+' midi, '+n(d,'dinner')+' soir'}),d=>{ui.day=d;jump.value=d;day();}).classList.add('week');
  const zone=el('div','sj-out',null,root);day();const rules=node('details',null,root);rules.className='sj-rules';node('summary','Règles avec le traiteur',rules);node('p','Déjeuner à 12 h, dîner à 19 h. Inscription jusqu’à 24 h avant le repas, annulation jusqu’à 48 h avant. Les demandes de stage en attente ne sont pas comptées. Les consignes alimentaires sont affichées sans nom.',rules);
  function day(){zone.replaceChildren();const h=el('div','sj-title',null,zone);node('h3',long(ui.day),h);node('span','Semaine affichée : '+plural(total,'repas','repas'),h);const msg=el('p','sj-alert','',zone);msg.hidden=true;msg.setAttribute('role','alert');const act=async fn=>{try{await fn();const r=await api('stage_meals');map.clear();for(const d of r.days)map.set(d.date,d);draw();}catch(e){msg.textContent=e.message;msg.hidden=false;}};
   const g=el('div','sj-grid two',null,zone),edit=x.admin&&ui.day>=today();for(const [k,title] of [['lunch','Déjeuner · 12 h'],['dinner','Dîner · 19 h']]){const left=x.mealTime(ui.day,k)-x.now(),h24=86400000;const s=left<=0?['Repas passé']:left<=h24?['Effectif définitif, le traiteur a la commande']:left<=2*h24?['Ajouts encore possibles, plus d’annulation','bad']:['Inscriptions ouvertes'];
    const c=mealCard(g,title,k,map.get(ui.day),{state:s,remove:edit?(p,name)=>{if(confirm('Retirer '+name+' de ce repas ?'))return act(()=>p.external?api('cc_external_delete',{id:String(p.member.id).replace(/^external-/,'')}):api('cc_option',{date:ui.day,member_id:p.member.id,kind:k,on:'0'}));}:null});
    if(edit&&left>h24){const here=new Set((map.get(ui.day)?.[k]||[]).map(p=>p.member.id)),pick=select(el('label','sj-pick','Ajouter',c),[['','Choisir un membre'],...x.members().filter(m=>!here.has(m.id)).map(m=>[String(m.id),memberLabel(m)])],'');pick.onchange=()=>{if(pick.value)run(()=>act(()=>api('cc_option',{date:ui.day,member_id:pick.value,kind:k,on:'1'})));};}}}
 }draw();
}
return {stage,rooms,mealsPage,open(id,view){state(id).tab=view;},openNight(d){roomsUi.night=d;if(!roomsUi.from||d<roomsUi.from||d>shift(roomsUi.from,13))roomsUi.from=d;},reset(){mem.clear();roomsUi.night=roomsUi.from=mealsUi.day=mealsUi.from=null;}};
};
