
(function(){const products=[["vigilance", "Vigilance Météo-France", "obs", "Situation générale", "vigilance.png"], ["general", "Prévision générale", "today", "Situation générale", "carte_meteo.png"], ["front_jour", "Carte des fronts · 12 h TU", "today", "Situation générale", "front_jour.png"], ["geopot", "Géopotentiel 500 hPa", "today", "Situation générale", "carte_geopotentielle_arpege.jpg"], ["iso0", "Isotherme 0 °C · 12 h TU", "today", "Situation générale", "iso0.png"], ["convection1", "Début de convection", "today", "Vol à voile", "conv_deb_zoom_journee.jpg"], ["convection2", "Meilleure Vz", "today", "Vol à voile", "conv_max_zoom_journee.jpg"], ["convection3", "Meilleur plafond", "today", "Vol à voile", "conv_plaf_zoom_journee.jpg"], ["nuage1", "Nébulosité · début convection", "today", "Vol à voile", "cloud_deb_zoom_journee.jpg"], ["nuage2", "Nébulosité · Vz maximale", "today", "Vol à voile", "cloud_max_zoom_journee.jpg"], ["nuage3", "Nébulosité · meilleur plafond", "today", "Vol à voile", "cloud_plaf_zoom_journee.jpg"], ["cape", "CAPE maximale", "today", "Vol à voile", "cape_max_zoom_journee.jpg"], ["emagramme_h", "Émagramme · carte 1", "today", "Vol à voile", "plaf_vzmax_puivert_H_journee.jpg"], ["emagramme_z", "Émagramme · carte 2", "today", "Vol à voile", "plaf_vzmax_puivert_Z_journee.jpg"], ["front_demain", "Carte des fronts · 12 h TU", "tomorrow", "Situation générale", "front_demain.png"], ["geopot_demain", "Géopotentiel 500 hPa", "tomorrow", "Situation générale", "carte_geopotentielle_arpege_demain.jpg"], ["convection_demain", "Meilleure Vz", "tomorrow", "Vol à voile", "conv_max_zoom_demain.jpg"], ["nuage_demain", "Nébulosité", "tomorrow", "Vol à voile", "cloud_max_zoom_demain.jpg"],["temsi", "Dernière carte TEMSI (6h, 12h ou 18h TU)", "today", "", "temsi.png"], ["visible", "Animation image satellite visible (animation · pas de 15 min)", "today", "", "visible.gif"], ["satellite", "Animation image satellite colorée (animation · pas de 15 min)", "today", "", "satellite.gif"], ["radar", "Animation radar colorée (animation · pas de 15 min)", "today", "", "radar.gif"], ["vent_fl50", "Prévision Vent à 850hPa (=FL050 =1500m)", "today", "", "vent_fl050.png"], ["vent_10m", "Prévision Vent à 10m", "today", "", "vent_10m.png"], ["vent_fl50_demain", "Prévision Vent pour demain à 850hPa (=FL050 =1500m)", "today", "", "vent_fl050_demain.png"], ["vent_10m_demain", "Prévision Vent pour demain à 10m", "today", "", "vent_10m_demain.png"]];let day='today',generation=0,started=false,stamp=0;const q=id=>document.getElementById(id), root=q('v-meteo');const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};const url=(key)=>'meteo.php?source='+encodeURIComponent(key)+'&v='+stamp;
async function data(key){const r=await fetch(url(key),{cache:'no-store'});if(!r.ok){let detail='HTTP '+r.status;try{const e=await r.json();if(e.error)detail+=' · '+e.error}catch(_){}throw Error(detail)}return r.json()}
let leafletPromise;
function windMap(b,markers){
 if(!markers.length)return;
 if(window.PPQConsent&&!window.PPQConsent.allowed('maps')){window.PPQConsent.mapPlaceholder(b,()=>windMap(b,markers));return;}
 const map=el('div','wxwindmap');b.append(map);
 if(!leafletPromise){leafletPromise=new Promise((resolve,reject)=>{if(window.L){resolve();return}const css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.append(css);const js=document.createElement('script');js.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';js.onload=resolve;js.onerror=reject;document.head.append(js)}).catch(e=>{leafletPromise=null;throw e})}
 leafletPromise.then(()=>{
  if(!map.isConnected)return;
  const l=window.L,m=l.map(map).setView([42.865,2.063],11);
  l.tileLayer('https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(m);
  const points=[[42.9078,2.05983]];l.marker(points[0]).addTo(m).bindTooltip('Puivert');
  for(const x of markers){if(!Number.isFinite(x.lat)||!Number.isFinite(x.lon))continue;points.push([x.lat,x.lon]);const content=el('span','',x.label+' · '+x.heading+'° · '+x.speed+' km/h');l.marker([x.lat,x.lon]).addTo(m).bindTooltip(content).bindPopup(content.cloneNode(true))}
  m.fitBounds(points,{padding:[22,22],maxZoom:12});requestAnimationFrame(()=>m.invalidateSize());
  if(window.ResizeObserver){const o=new ResizeObserver(()=>{if(map.isConnected)m.invalidateSize();else{o.disconnect();m.remove()}});o.observe(map);}
 }).catch(()=>{map.textContent='Carte des balises indisponible ; consulter les relevés ci-dessus.'})
}
function heading(t){q('wxbody').append(el('h2','wxsection',t))}
function wxSourceLink(key){const a=el('a','wx-source-link','Ouvrir la page source ↗');a.href='http://92.167.97.58:8091/briefing_puivert/'+(key==='vigilance_info'?'vigilance':key)+'.html';a.target='_blank';a.rel='noopener noreferrer';return a}
function wxNotamOfficial(){const a=el('a','wx-source-link','Consulter le SIA ↗');a.href='https://www.sia.aviation-civile.gouv.fr/';a.target='_blank';a.rel='noopener noreferrer';return a}
function wxTable(rows,key){
 const t=el('table',key==='pioupiou'?'ppq-pioupiou-table':key==='canicule'?'wxthermal-table':'');
 if(key==='pioupiou')t.setAttribute('aria-label','Relevés des balises Pioupiou');
 for(const [i,row] of rows.entries()){
  const tr=el('tr');for(const cell of row){const td=el(i===0&&key==='pioupiou'?'th':'td','',cell.text);
   if(cell.bg)td.style.backgroundColor=cell.bg;if(cell.fg)td.style.color=cell.fg;
   if(cell.bg&&!cell.text&&key==='pioupiou')td.textContent=['green','limegreen'].includes(cell.bg)?'Actif':cell.bg==='red'?'Ancien / indisponible':'';
   tr.append(td);
  }t.append(tr);
 }return t;
}
function wxNotamBlocks(b,d,key){
 const tools=el('div','wx-source-actions');tools.append(wxSourceLink(key),wxNotamOfficial());b.append(tools);
 const raw=String(d.text||'').trim();
 if(!raw){for(const rows of d.tables||[]){const t=wxTable(rows,'notam');t.classList.add('ppq-notam-table');b.append(t)}if(!(d.tables||[]).length)throw Error('Aucun contenu NOTAM reconnu dans la réponse');return}
 // Keep the entire source, including headings, qualifiers, times and original line breaks.
 // Segment only at explicit NOTAM identifiers; never infer or omit a notice.
 const pattern=/(?:^|\n)([ \t]*\(?[A-Z]\s?\d{4}\/\d{2}\b[^\n]*)/gim;
 const starts=Array.from(raw.matchAll(pattern)).map(m=>m.index+(m[0][0]==='\n'?1:0));
 if(!starts.length){b.append(el('div','wx-notam-block wxsourceText',raw));return}
 if(starts[0]>0){const pref=raw.slice(0,starts[0]).trim();if(pref)b.append(el('div','wx-notam-context wxsourceText',pref))}
 for(let i=0;i<starts.length;i++){const text=raw.slice(starts[i],starts[i+1]??raw.length).trim();const newline=text.indexOf('\n');const block=el('article','wx-notam-block');block.append(el('h4','wx-notam-title',newline<0?text:text.slice(0,newline)));if(newline>=0)block.append(el('div','wxsourceText',text.slice(newline+1)));b.append(block)}
}
function wxThermal(b,d){
 const text=String(d.text||'').trim();
 const illustrations=d.images||[];
 for(const image of illustrations){
  const figure=el('figure','wx-thermal-image');const img=el('img');img.alt=image.alt||'Illustration du risque d’agression thermique';img.src=url('canicule')+'&image='+encodeURIComponent(image.index);img.onerror=()=>{img.replaceWith(el('p','wxerr','Illustration thermique indisponible.'))};figure.append(img);b.append(figure);
 }
 if(text)b.append(el('div','wxsourceText wxthermal-text',text));
 for(const rows of d.tables||[])b.append(wxTable(rows,'canicule'));
 if(!text&&!illustrations.length&&!(d.tables||[]).length)throw Error('Le document thermique ne contient aucun élément lisible');
 b.append(wxSourceLink('canicule'));
}
function table(key,title){
 const c=el('article','wxcard');c.append(el('h3','',title));
 const b=el('div','wxscroll'+(['meteotable','meteotable_demain'].includes(key)?' wxsummary':'')+(key==='pioupiou'?' wx-pioupiou':'')+(['notam','notam_fir'].includes(key)?' wx-notam-list':''),'Chargement…');c.append(b);q('wxbody').append(c);
 data(key).then(d=>{
  if(!b.isConnected)return;b.textContent='';
  if(key==='notam'||key==='notam_fir'){wxNotamBlocks(b,d,key);return}
  if(key==='canicule'){wxThermal(b,d);return}
  if(!d.tables?.length&&key!=='pioupiou'){if(d.text){b.append(el('div','wxsourceText',d.text));return}throw Error('Aucun tableau reconnu')}
  for(const [i,rows] of (d.tables||[]).entries()){if(key==='vigilance_info')b.append(el('p','wxmeta',i===0?'Vigilance J':'Vigilance J+1'));b.append(wxTable(rows,key))}
  if(d.extra)b.append(el('div','wxsourceText',d.extra));
  if(key==='pioupiou'){
   const markers=d.markers||[];
   if(!d.tables?.length&&markers.length){const rows=[[{text:'Balise'},{text:'Direction'},{text:'Vitesse'}],...markers.map(x=>[{text:x.label},{text:x.heading+'°'},{text:x.speed+' km/h'}])];b.append(wxTable(rows,key));b.append(el('p','wxmeta','Date des relevés non fournie par la source.'))}
   if(!d.tables?.length&&!markers.length)throw Error('Aucun relevé ni balise reconnu');
   if(markers.length)windMap(b,markers);else b.append(el('p','wxmeta','Positions des balises non fournies par la source.'));
  }
 }).catch(err=>{
  if(!b.isConnected)return;b.replaceChildren(el('p','wxerr',key==='notam_fir'?'NOTAM FIR non récupérés : '+(err.message||'erreur de lecture'):'Données indisponibles : '+(err.message||'erreur de lecture')));
  if(key==='notam_fir'||key==='notam')b.append(el('p','wxmeta','Cette absence de données ne signifie pas qu’aucun NOTAM n’est en vigueur.'),wxNotamOfficial());
  b.append(wxSourceLink(key));
 });return c
}
function card(x){const c=el('article','wxcard');c.append(el('h3','',x[1]));const button=el('button','wximage');button.type='button';button.setAttribute('aria-label','Agrandir '+x[1]);const img=el('img');img.alt=x[1];img.loading='lazy';img.src=url(x[0]);button.append(img);c.append(button);img.onerror=()=>{button.replaceWith(el('div','wxerr','Carte indisponible — source non joignable.'))};button.onclick=()=>{if(!img.complete||!img.naturalWidth)return;q('wxzoomtitle').textContent=x[1];q('wxzoom').src=img.src;q('wxdialog').showModal()};return c}
const byKey=k=>products.find(x=>x[0]===k);let step=0;
const sequence={today:[["Vigilance météo", "vigilance", "vigilance_info"], ["Risque d’agression thermique", "canicule"], ["Carte des fronts", "front_jour"], ["Géopotentiel", "geopot"], ["TEMSI", "temsi"], ["Satellite visible", "visible"], ["Satellite colorée", "satellite"], ["Radar", "radar"], ["Vent FL050", "vent_fl50"], ["Vent à 10 m", "vent_10m"], ["Balises Pioupiou", "pioupiou"], ["Isotherme 0 °C", "iso0"], ["METAR/TAF", "opmet"], ["Prévision générale", "general"], ["Émagrammes", "emagramme_h", "emagramme_z"], ["Début de convection", "convection1"], ["Meilleure Vz", "convection2"], ["Meilleur plafond", "convection3"], ["Nébulosité · début convection", "nuage1"], ["Nébulosité · Vz maximale", "nuage2"], ["Nébulosité · meilleur plafond", "nuage3"], ["CAPE maximale", "cape"], ["Tableau Récap", "meteotable"], ["Activité AZBA", "azba"], ["NOTAM", "notam"], ["NOTAM FIR", "notam_fir"], ["Rappel · fronts du jour", "front_jour"], ["Demain · fronts", "front_demain"], ["Demain · géopotentiel", "geopot_demain"], ["Demain · vent FL050", "vent_fl50_demain"], ["Demain · vent à 10 m", "vent_10m_demain"], ["Demain · meilleure Vz", "convection_demain"], ["Demain · nébulosité", "nuage_demain"], ["Demain · prévisions horaires", "meteotable_demain"], ["Sécurité · REX", "rex_brief"], ["Mécanique · Petits Bobos et tâches", "mechanics_brief"]]};
function move(n){if(day==='j0'||day==='j1'||day==='j2'||day==='j45')return;const next=step+n;if(next<0||next>=sequence[day].length)return;step=next;showStep()}
function navButton(text,n){const b=el('button','',text);b.type='button';b.disabled=n<0?step===0:step===sequence[day].length-1;b.onclick=()=>move(n);return b}
function showJ0(){const forecast=day, label=forecast==='j45'?'5 jours':'J+'+forecast.slice(1), model=forecast==='j45'?'ARPEGE':'AROME';const body=q('wxbody');body.replaceChildren();body.classList.remove('wxnotam');body.classList.add('wxj0');q('wxnav').replaceChildren();q('wxbottom').replaceChildren();const g=generation;const panel=el('div','j0panel');body.append(panel);panel.append(el('p','','Chargement des prévisions '+model+'…'));q('wxstatus').textContent='Vérification des prévisions '+label+'…';data(forecast+'_page').then(d=>{if(g!==generation||day!==forecast)return;panel.replaceChildren();q('wxstatus').textContent=d.today?'Prévisions '+model+' du '+d.date+' · vérifier les échéances individuelles.':'Attention : date des prévisions ancienne ou non vérifiée ('+(d.date||'inconnue')+'). Date attendue : '+(d.expected||'non disponible')+'.';q('wxstatus').classList.toggle('wxwarn',!d.today);if(!d.today){panel.append(el('p','wxerr','Prévisions non affichées : la date du modèle ne correspond pas à '+(forecast==='j2'?'après-demain.':forecast==='j1'?'demain.':'aujourd’hui.')));return;}let section=panel, gallery=null;const titles={"j0_img_0": "Émagramme · carte 1", "j0_img_1": "Émagramme · carte 2", "j0_img_2": "Convection à 12 h", "j0_img_3": "Émagramme au pic · carte 1", "j0_img_4": "Émagramme au pic · carte 2", "j0_img_5": "Humidité relative", "j0_img_6": "Vent", "j0_img_7": "Couverture nuageuse", "j0_img_8": "Convection", "j0_img_9": "Vz maximale", "j0_img_10": "Émagramme meilleur plafond", "j0_img_11": "CAPE maximale", "j0_img_12": "Onde · 800 hPa", "j0_img_13": "Onde · 750 hPa", "j0_img_14": "Onde · 700 hPa"};for(const b of d.blocks){if(b.kind==='heading'){gallery=null;section=el('section','j0section');section.append(el(b.level===1?'h2':'h3','',b.text));panel.append(section)}else if(b.kind==='text'){gallery=null;const text=el('p','j0text',b.text);if(forecast==='j45')text.style.whiteSpace='pre-line';section.append(text)}else if(b.kind==='link'){gallery=null;const a=el('a','j0download',b.text);a.href=url(b.key);a.target='_blank';a.rel='noopener';section.append(a)}else if(b.kind==='table'){gallery=null;const wrap=el('div','j0table');const t=el('table');b.rows.forEach((r,i)=>{const tr=el('tr');r.forEach((c,j)=>{const td=el(i===0||j===0?'th':'td','',c.text);if(c.bg)td.style.backgroundColor=c.bg;if(c.fg)td.style.color=c.fg;tr.append(td)});t.append(tr)});wrap.append(t);section.append(wrap)}else if(b.kind==='image'){if(!gallery){gallery=el('div','j0gallery');section.append(gallery)}gallery.append(card([b.key,(forecast==='j45'?(['Situation générale','Nébulosité','Convection'][Math.floor(Number(b.key.split('_').pop())/5)]||'Carte ARPEGE'):titles[b.key.replace(/^j[12]_/, 'j0_')]||'Carte AROME')]))}}}).catch(err=>{if(g!==generation||day!==forecast)return;panel.replaceChildren(el('p','wxerr','Prévisions '+label+' indisponibles : '+(err.message||'erreur de lecture')));q('wxstatus').textContent='Source '+model+' indisponible';q('wxstatus').classList.add('wxwarn')})}
function showStep(){q('wxbody').classList.remove('wxj0');const list=sequence[day], item=list[step];q('wxbody').replaceChildren();q('wxbody').classList.toggle('wxnotam',item[1]==='notam'||item[1]==='notam_fir');const nav=el('div','wxbriefnav'),middle=el('div');middle.append(el('div','wxstepcount','Étape '+(step+1)+' / '+list.length));const sel=el('select');sel.setAttribute('aria-label','Choisir une étape du briefing');list.forEach((x,i)=>{const o=el('option','',(i+1)+'. '+x[0]);o.value=String(i);sel.append(o)});sel.value=String(step);sel.onchange=()=>{step=Number(sel.value);showStep()};middle.append(sel);const progress=el('div','wxprogress'),bar=el('span');bar.style.width=((step+1)/list.length*100)+'%';progress.append(bar);middle.append(progress);nav.append(navButton('← Précédent',-1),middle,navButton('Suivant →',1));q('wxnav').replaceChildren(nav);const bottom=el('div','wxbriefnav bottom');bottom.append(navButton('← Précédent',-1),el('span','wxstepcount',(step+1)+' / '+list.length),navButton('Suivant →',1));q('wxbottom').replaceChildren(bottom);
const keys=item.slice(1);q('wxbody').style.setProperty('--wxcols',keys.length);for(const key of keys){if(key==='rex_brief'){const root=el('div','wxcard');q('wxbody').append(root);if(window.ppqRexBrief)window.ppqRexBrief(root);else root.textContent="REX indisponible.";continue;}if(key==='mechanics_brief'){const root=el('div','wxcard');q('wxbody').append(root);window.ppqMechanicsBrief(root);continue;}const x=byKey(key);if(x){q('wxbody').append(card(x));continue}if(key==='azba'){const c=el('article','wxcard');const h=el('div','wxpdfhead');h.append(el('h3','','Activité AZBA'));const a=el('a','','Ouvrir la carte officielle ↗');a.href='https://www.sia.aviation-civile.gouv.fr/azbaEx/';a.target='_blank';a.rel='noopener noreferrer';h.append(a);c.append(h);const f=el('iframe','wxpdf');f.title='Activité AZBA officielle';f.src=a.href;c.append(f);q('wxbody').append(c);continue}if(key==='opmet'){const c=el('article','wxcard'),head=el('div','wxpdfhead');head.append(el('h3','','METAR/TAF'));const a=el('a','','Ouvrir le PDF ↗');a.href=url(key);a.target='_blank';a.rel='noopener noreferrer';head.append(a);c.append(head);const frame=el('iframe','wxpdf');frame.title='Messages OPMET METAR et TAF';frame.src=url(key)+'#view=Fit';c.append(frame);q('wxbody').append(c)}else table(key,key==='pioupiou'?'Balises Pioupiou · dates des derniers relevés':key==='vigilance_info'?'Vigilance par département':key==='notam'?'NOTAM':key==='notam_fir'?'NOTAM FIR':key==='canicule'?'Risque d’agression thermique':key==='meteotable'?'Tableau Récap':'Modèle AROME · heures locales')}
}
function render(){generation++;stamp=Date.now();const g=generation;for(const b of q('wxtabs').querySelectorAll('[data-wx]'))b.setAttribute('aria-pressed',String(b.dataset.wx===day));q('wxstatus').className='wxnotice';if(day==='j0'||day==='j1'||day==='j2'||day==='j45'){showJ0();return;}q('wxstatus').textContent='Vérification du briefing…';data('vigilance_info').then(d=>{if(g!==generation)return;q('wxstatus').textContent=d.briefing?'Briefing source : '+d.briefing+' · vérifier les dates de chaque produit.':'Serveur accessible — date de génération non identifiée.';if(!d.today)q('wxstatus').classList.add('wxwarn');if(!d.today)q('wxstatus').textContent+=' Attention : briefing ancien ou date non vérifiée.'}).catch(()=>{if(g!==generation)return;q('wxstatus').className='wxnotice wxwarn';q('wxstatus').textContent='Serveur météo non joignable ou briefing indisponible. Aucune archive ancienne n’est utilisée en remplacement.'});showStep()}
document.addEventListener('keydown',e=>{if(root.hidden||q('wxdialog').open||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.closest('input,select,textarea,button,[contenteditable]'))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}});
function fullStyle(on){root.classList.toggle('wxfull',on);document.body.classList.toggle('wxlock',on);q('wxfull').setAttribute('aria-pressed',String(on));q('wxfull').textContent=on?'× Quitter le plein écran':'⛶ Plein écran'}
async function toggleFull(){if(root.classList.contains('wxfull')){if(document.fullscreenElement===root&&document.exitFullscreen){try{await document.exitFullscreen()}catch(e){}}else if(document.webkitFullscreenElement===root&&document.webkitExitFullscreen){document.webkitExitFullscreen()}fullStyle(false);return}fullStyle(true);try{if(root.requestFullscreen)await root.requestFullscreen();else if(root.webkitRequestFullscreen)root.webkitRequestFullscreen()}catch(e){/* mode plein écran dans la fenêtre */}}
q('wxfull').onclick=toggleFull;for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,()=>{if(!document.fullscreenElement&&!document.webkitFullscreenElement)fullStyle(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('wxfull')&&!q('wxdialog').open&&!document.fullscreenElement&&!document.webkitFullscreenElement)fullStyle(false)});
q('wxtabs').addEventListener('click',e=>{const b=e.target.closest('[data-wx]');if(b){day=b.dataset.wx;step=0;render()}});q('wxrefresh').onclick=render;
// Mobile briefing: horizontal gestures use the same navigation as the buttons.
const wxPhone=window.matchMedia('(max-width:767px) and (pointer:coarse)');
const wxGestureBody=q('wxbody');let wxTouch=null,wxSuppressClick=0;
function wxCanSwipe(){return wxPhone.matches&&day==='today'&&!root.closest('[hidden]')&&!q('wxdialog').open;}
wxGestureBody.addEventListener('touchstart',e=>{
 wxTouch=null;if(!wxCanSwipe()||e.touches.length!==1||e.target.closest('input,select,textarea,a,iframe,.wxscroll,.wxwindmap,.leaflet-container'))return;
 const t=e.touches[0];wxTouch={id:t.identifier,x:t.clientX,y:t.clientY,axis:null,time:Date.now()};
},{passive:true});
wxGestureBody.addEventListener('touchmove',e=>{
 if(!wxTouch)return;if(e.touches.length!==1){wxTouch=null;return;}
 const t=e.touches[0],dx=t.clientX-wxTouch.x,dy=t.clientY-wxTouch.y;
 if(!wxTouch.axis&&Math.max(Math.abs(dx),Math.abs(dy))>12)wxTouch.axis=Math.abs(dx)>Math.abs(dy)*1.5?'x':'y';
 if(wxTouch.axis==='x'&&e.cancelable)e.preventDefault();
},{passive:false});
wxGestureBody.addEventListener('touchend',e=>{
 const start=wxTouch;wxTouch=null;if(!start||!wxCanSwipe()||start.axis==='y')return;
 const t=Array.from(e.changedTouches).find(t=>t.identifier===start.id);if(!t)return;
 const dx=t.clientX-start.x,dy=t.clientY-start.y;
 if(Math.abs(dx)<55||Math.abs(dx)<Math.abs(dy)*1.6||Date.now()-start.time>1800)return;
 if(e.cancelable)e.preventDefault();wxSuppressClick=Date.now()+450;move(dx<0?1:-1);
},{passive:false});
wxGestureBody.addEventListener('touchcancel',()=>{wxTouch=null;},{passive:true});
wxGestureBody.addEventListener('click',e=>{if(wxPhone.matches&&Date.now()<wxSuppressClick){e.preventDefault();e.stopImmediatePropagation();}},true);
q('wxclose').onclick=()=>q('wxdialog').close();function visible(){return !root.closest('[hidden]')}function check(){if(!visible()){if(root.classList.contains('wxfull'))toggleFull();started=false;return;}if(!started){started=true;render()}}const observer=new MutationObserver(check);for(const x of [root,q('libSection'),q('v-membres')])observer.observe(x,{attributes:true,attributeFilter:['hidden']});check();setInterval(()=>{if(visible()&&document.visibilityState==='visible'&&started)render()},300000);
})();