(function(){
const $=s=>document.querySelector(s); let csrf='',user=null,lib={categories:[],documents:[]};
async function api(a,data={}){const f=data instanceof FormData?data:new FormData();if(!(data instanceof FormData))Object.entries(data).forEach(([k,v])=>f.append(k,v));const chosen=f.getAll('roles');if(chosen.length){f.delete('roles');chosen.forEach(v=>f.append('roles[]',v));}f.set('csrf',csrf);const r=await fetch('api.php?a='+encodeURIComponent(a),{method:'POST',body:f});const j=await r.json();if(!r.ok)throw Error(j.error||'Erreur serveur');return j;}
$('#bugReportForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,btn=f.querySelector('button[type=submit]'),status=$('#bugReportStatus');if(!user||btn.disabled)return;btn.disabled=true;status.textContent='Envoi en cours…';try{await api('bug_report',new FormData(f));f.reset();status.textContent='Signalement transmis aux responsables. Merci pour votre retour.';status.dataset.state='ok';}catch(err){status.textContent=err.message;status.dataset.state='error';}finally{btn.disabled=false;}});
function showMemberRoom(x){const dialog=document.createElement('dialog');dialog.className='member-room-dialog';dialog.setAttribute('aria-label','Mon hébergement');const close=button(dialog,'Fermer',()=>dialog.close());close.classList.add('room-dialog-close');node('p','MON HÉBERGEMENT',dialog).className='eyebrow';node('h2','Chambre '+x.room,dialog);node('p','Du '+roomFmt(x.start)+' au '+roomFmt(x.end),dialog);node('p','Les personnes qui partagent votre chambre pendant votre séjour. La date de fin correspond au départ (nuit non comprise).',dialog).className='hint';if(!Array.isArray(x.roommates)){node('p','Les informations de partage ne sont pas encore disponibles.',dialog); }else for(const period of x.roommates){const card=node('section',null,dialog);card.className='room-period';node('strong',roomFmt(period.start)+' → '+roomFmt(period.end),card);if(!period.names.length)node('p','Aucun autre occupant enregistré',card).className='hint';else{const list=node('ul',null,card);for(const name of period.names)node('li',name,list);}}dialog.addEventListener('close',()=>dialog.remove());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});document.body.append(dialog);dialog.showModal();close.focus();}
function node(tag,text,parent){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(parent)parent.append(e);return e;}
function button(parent,text,fn){const b=node('button',text,parent);b.type='button';b.className='btn small';b.onclick=()=>run(fn);return b;}
let sessionRepaint55=null;
function refreshSession55(){if(!sessionRepaint55)sessionRepaint55=Promise.resolve().then(paint).finally(()=>{sessionRepaint55=null;});return sessionRepaint55;}
window.ppqRefreshSession55=refreshSession55;
function run(fn){return Promise.resolve().then(fn).catch(e=>{if(e.message==='Veuillez vous reconnecter avant de poursuivre.'&&user){refreshSession55().catch(()=>{});return;}alert(e.message);});}
function select(parent,values,current){const s=node('select',null,parent);for(const [v,t] of values){const o=node('option',t,s);o.value=v;}s.value=current;return s;}
const memberPickers=new WeakMap();let activePicker=null;
// Native OS select controls on phones, including landscape; desktop retains the searchable picker.
const phonePickerMedia=matchMedia('(pointer: coarse) and (max-width: 767px), (pointer: coarse) and (max-height: 500px)');
function useNativePhonePicker(){return /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(navigator.userAgent)||phonePickerMedia.matches;}

function searchableMemberSelect(s,generic=false){
 if(memberPickers.has(s)){memberPickers.get(s).sync();return s;}
 if(useNativePhonePicker()||s.multiple||s.size>1||typeof HTMLElement.prototype.showPopover!=='function')return s;
 const parent=s.parentElement;if(!parent)return s;
 const wrap=node('div',null,null);wrap.className='member-picker'+(generic?' ppq-universal-picker':'');parent.insertBefore(wrap,s);wrap.append(s);s.classList.add('member-picker-native');const oldTab=s.getAttribute('tabindex');s.tabIndex=-1;
 const trigger=node('button',null,wrap);trigger.type='button';trigger.className='member-picker-trigger';trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-haspopup','dialog');if(oldTab!==null)trigger.setAttribute('tabindex',oldTab);const label=s.getAttribute('aria-label')||s.labels?.[0]?.firstChild?.textContent?.trim()||'Choisir une option';trigger.setAttribute('aria-label',label);
 const popup=node('div',null,wrap);popup.className='member-picker-popup ppq-universal-popup';popup.hidden=true;popup.setAttribute('popover','manual');popup.setAttribute('role','dialog');popup.setAttribute('aria-label',label);
 const search=node('input',null,popup);search.type='search';search.placeholder=generic?'Rechercher…':s.closest('.cc-pack')?'Rechercher un pack…':'Rechercher un membre…';search.setAttribute('aria-label',search.placeholder);
 const items=node('div',null,popup);items.className='member-picker-options';const normalize=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function sync(){const native=useNativePhonePicker();if(wrap.classList.contains('ppq-native-phone-picker')!==native){wrap.classList.toggle('ppq-native-phone-picker',native);s.classList.toggle('member-picker-native',!native);if(native){close();if(oldTab===null)s.removeAttribute('tabindex');else s.setAttribute('tabindex',oldTab);}else s.tabIndex=-1;}const text=(s.selectedOptions[0]?.textContent||'Choisir une option')+' ▾';if(trigger.textContent!==text)trigger.textContent=text;trigger.disabled=s.matches(':disabled');trigger.classList.toggle('is-placeholder',!s.value);trigger.classList.toggle('board-qual-warning',s.selectedOptions[0]?.dataset.boardQualWarning==='1');wrap.hidden=s.hidden;if((trigger.disabled||wrap.hidden)&&!popup.hidden)close();}
 function draw(){items.replaceChildren();const q=normalize(search.value.trim());for(const o of s.options){if(o.hidden||o.closest('optgroup')?.hidden)continue;if(q&&!q.split(/\s+/).every(t=>normalize(o.textContent).includes(t)))continue;const b=node('button',o.textContent,items);b.type='button';b.disabled=o.disabled||!!o.closest('optgroup')?.disabled;b.className='member-picker-option'+(o.dataset.boardQualWarning==='1'?' board-qual-warning':'');b.setAttribute('aria-pressed',String(o.selected));b.addEventListener('pointerdown',e=>e.preventDefault());b.onclick=e=>{e.preventDefault();e.stopPropagation();if(b.disabled)return;const changed=s.selectedIndex!==o.index;s.selectedIndex=o.index;close();sync();if(changed){s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));}if(trigger.isConnected)trigger.focus({preventScroll:true});};}if(!items.children.length)node('p','Aucun résultat.',items).className='hint';}
 function place(){if(popup.hidden)return;const r=trigger.getBoundingClientRect(),v=window.visualViewport,top=v?.offsetTop||0,left=v?.offsetLeft||0,bottom=top+(v?.height||innerHeight),right=left+(v?.width||innerWidth);if(!r.width||r.bottom<top||r.top>bottom||!trigger.isConnected){close();return;}const below=bottom-r.bottom-12,above=r.top-top-12,up=below<190&&above>below,space=Math.max(0,up?above:below);const width=Math.min(Math.max(r.width,220),right-left-16);popup.style.setProperty('--ppq-picker-width',width+'px');popup.style.setProperty('--ppq-picker-left',Math.max(left+8,Math.min(r.left,right-width-8))+'px');popup.style.setProperty('--ppq-picker-list-height',Math.max(32,Math.min(260,space-search.offsetHeight-24))+'px');popup.style.setProperty('--ppq-picker-top',(up?Math.max(top+8,r.top-popup.offsetHeight-4):r.bottom+4)+'px');}
 function close(){trigger.setAttribute('aria-expanded','false');if(activePicker===state)activePicker=null;popup.hidden=true;if(popup.matches(':popover-open'))popup.hidePopover();}
 function show(){if(useNativePhonePicker())return;if(activePicker&&activePicker!==state)activePicker.close();if(trigger.disabled||!trigger.getClientRects().length)return;popup.hidden=false;search.value='';draw();try{popup.showPopover();}catch(e){popup.hidden=true;return;}activePicker=state;trigger.setAttribute('aria-expanded','true');place();search.focus({preventScroll:true});}
 const state={sync,close,place,wrap,draw,popup};memberPickers.set(s,state);
 // Keep focus in the popup until the toggle click has been handled.
 trigger.addEventListener('pointerdown',e=>{if(activePicker===state||trigger.getAttribute('aria-expanded')==='true')e.preventDefault();});
 trigger.onclick=e=>{e.preventDefault();e.stopPropagation();if(activePicker===state||trigger.getAttribute('aria-expanded')==='true'||popup.matches(':popover-open')){close();trigger.focus({preventScroll:true});}else show();};search.oninput=()=>{draw();place();};
 wrap.addEventListener('keydown',e=>{if(popup.hidden)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();trigger.focus({preventScroll:true});}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const list=[...items.querySelectorAll('button:not(:disabled)')];const i=list.indexOf(document.activeElement);list[Math.max(0,Math.min(list.length-1,i+(e.key==='ArrowDown'?1:-1)))]?.focus();}else if(e.key==='Enter'&&e.target===search){e.preventDefault();const hits=[...items.querySelectorAll('button:not(:disabled)')];if(hits.length===1)hits[0].click();}});
 wrap.addEventListener('focusout',e=>{if(e.relatedTarget&&!wrap.contains(e.relatedTarget))close();});s.addEventListener('change',sync);s.addEventListener('invalid',e=>{if(useNativePhonePicker())return;e.preventDefault();show();});
 new MutationObserver(()=>{sync();if(!popup.hidden){draw();place();}}).observe(s,{childList:true,subtree:true,attributes:true,characterData:true});sync();return s;
}
document.addEventListener('pointerdown',e=>{if(activePicker&&!activePicker.wrap.contains(e.target))activePicker.close();},true);
document.addEventListener('scroll',()=>activePicker?.place(),true);window.addEventListener('resize',()=>activePicker?.place());window.visualViewport?.addEventListener('resize',()=>activePicker?.place());window.visualViewport?.addEventListener('scroll',()=>activePicker?.place());document.addEventListener('close',e=>{if(activePicker&&e.target.contains(activePicker.wrap))activePicker.close();},true);
// Apply to all current and dynamically generated single-choice selects.
function enhanceAllSelects(){for(const s of document.querySelectorAll('select')){if(!memberPickers.has(s)){if(s.hidden||s.multiple||s.size>1||!s.getClientRects().length)continue;searchableMemberSelect(s,true);}else memberPickers.get(s).sync();}if(activePicker&&!activePicker.wrap.isConnected)activePicker.close();}
let pickerScanPending=false;function schedulePickerScan(){if(pickerScanPending)return;pickerScanPending=true;requestAnimationFrame(()=>{pickerScanPending=false;enhanceAllSelects();});}
new MutationObserver(schedulePickerScan).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','disabled','class','style']});
phonePickerMedia.addEventListener?.('change',schedulePickerScan);window.addEventListener('resize',schedulePickerScan);window.addEventListener('DOMContentLoaded',schedulePickerScan);window.addEventListener('hashchange',schedulePickerScan);document.addEventListener('reset',schedulePickerScan,true);setInterval(enhanceAllSelects,500);schedulePickerScan();
const roles=[["instructeur", "Instructeur"], ["pilote_brevete", "Pilote breveté"], ["eleve_solo", "Élève solo"], ["eleve", "Élève"], ["remorqueur", "Remorqueur"], ["treuilleur", "Treuilleur"], ["pilote_vi", "Pilote VI"], ["responsable_plateforme", "Responsable plateforme"], ["moniteur_simulateur", "Moniteur simulateur"], ["responsable_securite", "Responsable sécurité"], ["emport_passager", "Emport de passager"], ["tmg", "TMG"]];const isAdminUser=u=>!!u&&u.is_admin===true;const moduleRights=[['access_manage_stages', 'Stages'], ['access_meals', 'Repas'], ['access_rooms', 'Planning chambres'], ['access_blackbook', 'Carnet noir'], ['access_mechanics','Mécanique'], ['access_board_manage','Administration planche'], ['access_documents', 'Modification documents']];const hasRight=(u,k)=>!!u&&(isAdminUser(u)||(u[k]!==undefined?!!u[k]:k==='access_planning'?u.roles.includes('pilote_vi'):k==='access_documents'?u.roles.includes('instructeur'):false));const canPlanRead=u=>isAdminUser(u);const canManage=u=>hasRight(u,'access_documents');const tabAllowed=(u,t)=>(t==='board'||t==='flightlog')?!!u&&!!u.active&&!u.demo_stage_member:t==='rex'?!!u?.roles?.includes('responsable_securite'):!!u&&(isAdminUser(u)||(['memberhome','clicclac','meteo','documents','carpool','account','flightlog','messages'].includes(t))||(t==='annuaire'&&u.access_directory!==false)||hasRight(u,({rooms:'access_rooms',stages:'access_manage_stages',meals:'access_meals',blackbook:'access_blackbook',mechanics:'access_mechanics'})[t]||'__none'));
async function session(){const r=await fetch('api.php?a=session');if(!r.ok)throw Error('Connexion au serveur du club indisponible. Réessayez dans quelques instants.');const j=await r.json();csrf=j.csrf;user=j.user;$('#bugReportLink').hidden=!user;$('#bugReportForm').hidden=!user;$('#bugReportGuest').hidden=!!user;if(!user){$('#bugReportForm').reset();$('#bugReportStatus').textContent='';}return j;}
let tab='dashboard', previousUser=null;

const NEWS_KEY='puivert-demo-news-v1';let newsEdit=null;
const newsSeed=[{id:'ex1',title:'Une nouvelle saison dans les airs',category:'Vie du club',date:'',text:'Exemple d’actualité : retour sur les premières journées de vol de la saison.',photo:'takeoff',demo:true},{id:'ex2',title:'De beaux vols au-dessus de l’Aude',category:'Vol à voile',date:'',text:'Exemple d’actualité : les aventures des pilotes au-dessus des reliefs du Quercorb.',photo:'forest',demo:true}];
const newsPhotos={takeoff:document.querySelector('.home-route img').src,forest:document.querySelectorAll('.home-route img')[2].src};
let newsCache=newsSeed.slice();function newsRead(){return newsCache.slice()}async function loadNews(){const r=await fetch('api.php?a=news');if(!r.ok)throw Error('Actualités indisponibles');newsCache=(await r.json()).news;renderNewsHome();renderNewsAdmin()}
async function newsWrite(action,data){await api(action,data);await loadNews()}
function newsEl(tag,txt,cls){const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e}
function newsDateText(n){return n.demo?'Exemple de démonstration':n.date?new Date(n.date+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}):''}
function renderNewsHome(){const root=$('#homeNews');root.replaceChildren();const rows=newsRead().slice().sort((a,b)=>b.date.localeCompare(a.date));if(!rows.length){root.append(newsEl('p','Les prochaines actualités seront publiées ici.','hint'));return}for(const n of rows.slice(0,4)){const a=newsEl('article','','home-news-card');const src=newsPhotos[n.photo]||(/^data:image\/jpeg;base64,/.test(n.photo||'')?n.photo:'');if(src){const im=newsEl('img');im.src=src;im.alt='';im.loading='lazy';a.append(im)}const d=newsEl('div');d.append(newsEl('p',[n.category,newsDateText(n)].filter(Boolean).join(' · '),'eyebrow'),newsEl('h3',n.title),newsEl('p',n.text));a.append(d);root.append(a)}}
function newsReset(){newsEdit=null;const preview=$('#ppqNewsPreview');if(preview){preview.hidden=true;preview.removeAttribute('src');}$('#newsForm').reset();$('#newsDate').value=new Date().toISOString().slice(0,10);$('#newsCancel').hidden=true;$('#newsFormTitle').textContent='Nouvelle actualité';$('#newsForm').querySelector('[type=submit]').textContent='Publier'}

  function renderNewsAdmin() {
    /* 0.5.6 · liste des actualités en cartes avec photo */
    if (!isAdminUser(user)) return;
    const root = $("#newsAdminList");
    root.replaceChildren();
    const rows = newsRead().slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const count = document.getElementById("ppqNewsCount");
    if (count) count.textContent = rows.length ? rows.length + " publiée" + (rows.length > 1 ? "s" : "") + " · les 4 plus récentes sont affichées sur l’accueil" : "";
    if (!rows.length) root.append(newsEl("p", "Aucune actualité publiée.", "hint ppq-news-empty"));
    rows.forEach((n, i) => {
      const a = newsEl("article", "", "news-admin-entry ppq-news-card"),
        b = newsEl("div", "", "record-actions");
      const src = newsPhotos[n.photo] || (/^data:image\/jpeg;base64,/.test(n.photo || "") ? n.photo : "");
      const thumb = newsEl("div", "", "ppq-news-thumb");
      if (src) { const im = newsEl("img"); im.src = src; im.alt = ""; im.loading = "lazy"; thumb.append(im); }
      else thumb.classList.add("is-empty");
      const d = newsEl("div", "", "ppq-news-body");
      const meta = newsEl("p", [n.category, newsDateText(n)].filter(Boolean).join(" · "), "hint");
      d.append(meta, newsEl("h4", n.title), newsEl("p", n.text, "ppq-news-excerpt"));
      if (i < 4) d.prepend(newsEl("span", "Sur l’accueil", "status-pill good ppq-news-live"));
      const edit = newsEl("button", "Modifier", "btn small");
      edit.type = "button";
      edit.onclick = () => {
        if (!isAdminUser(user)) return;
        newsEdit = n.id;
        $("#newsTitle").value = n.title;
        $("#newsCategory").value = n.category;
        $("#newsDate").value = n.date || new Date().toISOString().slice(0, 10);
        $("#newsText").value = n.text;
        $("#newsPhoto").value = "";
        const preview = $("#ppqNewsPreview");
        if (preview) {
          preview.hidden = !src;
          if (src) preview.src = src;
          else preview.removeAttribute("src");
        }
        $("#newsCancel").hidden = false;
        $("#newsFormTitle").textContent = "Modifier l’actualité";
        $("#newsForm").querySelector("[type=submit]").textContent = "Enregistrer";
        window.ppqNewsOpenForm?.("news");
      };
      const del = newsEl("button", "Supprimer", "btn small ppq-news-danger");
      del.type = "button";
      del.onclick = async () => {
        if (!isAdminUser(user) || !confirm("Supprimer cette actualité ?")) return;
        try {
          await newsWrite("news_delete", { id: n.id });
          if (newsEdit === n.id) newsReset();
        } catch (e) {
          $("#newsStatus").textContent = "Impossible d’enregistrer les modifications.";
        }
      };
      b.append(edit, del);
      d.append(b);
      a.append(thumb, d);
      root.append(a);
    });
  }


async function newsImage(file){if(!file)return null;if(file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choisissez une image JPEG, PNG ou WebP de 5 Mo maximum.');const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();const scale=Math.min(1,900/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.76)}finally{URL.revokeObjectURL(url)}}
const newsPreview=node('img',null,null);newsPreview.id='ppqNewsPreview';newsPreview.alt='Aperçu de la photo de l’actualité';newsPreview.hidden=true;$('#newsPhoto').after(newsPreview);let previewSeq=0;$('#newsPhoto').addEventListener('change',async()=>{const seq=++previewSeq,file=$('#newsPhoto').files[0];if(!file){newsPreview.hidden=true;newsPreview.removeAttribute('src');return;}try{const src=await newsImage(file);if(seq!==previewSeq||$('#newsPhoto').files[0]!==file)return;newsPreview.src=src;newsPreview.hidden=false;}catch(e){if(seq===previewSeq){newsPreview.hidden=true;$('#newsStatus').textContent=e.message;}}});$('#newsCancel').onclick=newsReset;$('#newsForm').addEventListener('submit',async e=>{e.preventDefault();if(!isAdminUser(user))return;const status=$('#newsStatus');const btn=e.target.querySelector('[type=submit]');btn.disabled=true;try{const editing=newsEdit;const title=$('#newsTitle').value.trim(),category=$('#newsCategory').value.trim(),date=$('#newsDate').value,text=$('#newsText').value.trim();if(!title||!category||!date||!text)throw Error('Complétez les champs.');const photo=await newsImage($('#newsPhoto').files[0]);if(!isAdminUser(user))return;const rows=newsRead();const old=rows.find(x=>x.id===editing);const n={id:editing||'news-'+Date.now(),title,category,date,text,photo:photo||(old&&old.photo)||'',demo:false};await newsWrite('news_save',{entry:JSON.stringify(n)});newsReset();status.textContent='Actualité enregistrée.'}catch(e){status.textContent=e.message||'Enregistrement impossible (stockage local plein).'}finally{btn.disabled=false}});newsReset();renderNewsHome();loadNews().catch(console.warn);

let memberRestoring=false,memberRouteReady=false,lastMemberRoute='';
function memberRoute(){const h=ppqLoc.hash;if(h!=='#membres'&&!h.startsWith('#membres&tab='))return null;const q=new URLSearchParams(h.slice(8));return {tab:q.get('tab')||'memberhome',category:q.get('category'),doc:q.get('doc'),origin:q.get('origin'),stage:q.get('stage'),ccView:q.get('ccView'),ccYear:q.get('ccYear'),ccDay:q.get('ccDay'),view:q.get('view'),id:q.get('id')};}
function memberRouteHash(name,extra={}){const q=new URLSearchParams(),values=Object.entries(extra).filter(([,v])=>v!=null);if(name!=='memberhome'||values.length)q.set('tab',name);for(const [k,v] of values)q.set(k,String(v));return '#membres'+(q.size?'&'+q.toString():'');}
function memberRouteWrite(name,extra={},replace=false){if(memberRestoring||!memberRouteReady||!user||!memberRoute())return;const hash=memberRouteHash(name,extra);if(hash===ppqLoc.hash)return;if(replace)history.replaceState(history.state,'',hash);else history.pushState({ppqPrev:ppqLoc.hash},'',hash);lastMemberRoute=hash;}
/* Boutons « ← Retour » : même chemin que le retour du navigateur quand l’écran parent est juste avant dans l’historique. */
function memberBack(name,extra,fallback){if(memberRouteReady&&(history.state?.ppqFromMenu===true&&matchMedia('(max-width:767px)').matches||history.state?.ppqPrev===memberRouteHash(name,extra)))history.back();else fallback();}
window.ppqMemberNav={route:memberRoute,back:memberBack,write:(name,extra,replace)=>{if(tab===name)memberRouteWrite(name,extra,replace);}};
let flightStatsClose=null,flightMachineClose=null;
function restoreMemberRoute(){if(!memberRouteReady||!user)return;const r=memberRoute();if(!r){lastMemberRoute='';return;}if(lastMemberRoute===ppqLoc.hash)return;lastMemberRoute=ppqLoc.hash;if(r.tab==='flightlog'&&tab==='flightlog'&&r.view==='stats'&&flightMachineClose){flightMachineClose();return;}if(r.tab==='flightlog'&&tab==='flightlog'&&!r.view&&flightStatsClose){flightStatsClose();return;}memberRestoring=true;try{const allowed=r.tab==='board'?tabAllowed(user,'board'):[...document.querySelectorAll('[data-admin-tab]')].some(b=>b.dataset.adminTab===(r.tab==='carpool'?'clicclac':r.tab)&&!b.hidden);activateTab(allowed?r.tab:'memberhome');if(allowed&&r.tab==='documents'){if(r.doc!=null)openLibraryDocument(r.doc,false,r.origin);else if(r.category!=null)openLibraryCategory(r.category,false);}if(allowed&&r.tab==='users'&&r.view==='member'){const u=adminData.users.find(x=>String(x.id)===r.id);if(u)run(()=>openMemberProfile(u));}if(r.tab==='memberhome'&&r.view==='flights')window.ppqOpenMyFlights?.();if(r.tab==='memberhome'&&r.view==='tow')window.ppqOpenTowDay?.();}finally{memberRestoring=false;}}
window.addEventListener('popstate',restoreMemberRoute);window.addEventListener('hashchange',restoreMemberRoute);
async function loadActivity(){if(!user?.is_superadmin)return;const uid=user.id,root=$('#activityRoot');root.replaceChildren();node('h2','Journal d’activité',root);node('p','Historique des actions sur 90 jours, limité aux 5 000 dernières entrées. Une ouverture de vidéo ne prouve pas son visionnage.',root).className='hint';const {entries}=await api('activity_list');if(!user?.is_superadmin||user.id!==uid||tab!=='activity')return;const controls=node('div',null,root);controls.className='record-fields';const label=(name,type)=>{const l=node('label',name,controls),i=node('input',null,l);i.type=type;return i;};const member=label('Membre ou document','search'),from=label('Du','date'),to=label('Au','date');const aLabel=node('label','Action',controls),action=node('select',null,aLabel);node('option','Toutes les actions',action).value='';for(const a of [...new Set(entries.map(e=>e.action))].sort((a,b)=>a.localeCompare(b,'fr')))node('option',a,action).value=a;const count=node('p','',root);count.className='hint';const tools=node('div',null,root);tools.className='record-actions';const list=node('div',null,root);let page=0;const filtered=()=>entries.filter(e=>{const d=dayKey(new Date(e.time*1000));return (!action.value||e.action===action.value)&&(!from.value||d>=from.value)&&(!to.value||d<=to.value)&&[e.member,e.target].join(' ').toLocaleLowerCase('fr').includes(member.value.trim().toLocaleLowerCase('fr'));});const csvCell=v=>'"'+String(v??'').replace(/^[\s\uFEFF]*[=+@\-]/,"'$&").replace(/"/g,'""')+'"';button(tools,'Exporter CSV',()=>{const rows=[['Date et heure','Membre','Action','Élément'],...filtered().map(e=>[new Date(e.time*1000).toLocaleString('fr-FR'),e.member,e.action,e.target])];const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const l=node('a',null,document.body);l.href=url;l.download='journal-activite.csv';l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});button(tools,'Actualiser',loadActivity);function drawLog(){const rows=filtered();list.replaceChildren();count.textContent=rows.length+' action(s)';for(const e of rows.slice(page*50,page*50+50)){const row=node('div',null,list);row.className='activity-row';node('span',new Date(e.time*1000).toLocaleString('fr-FR'),row);node('strong',e.member,row);node('span',e.action,row);node('span',e.target||'—',row);}if(!rows.length)node('p','Aucune activité pour ces filtres.',list);const nav=node('div',null,list);nav.className='record-actions';const prev=button(nav,'Précédent',()=>{page--;drawLog();});prev.disabled=page===0;node('span',(page+1)+' / '+Math.max(1,Math.ceil(rows.length/50)),nav);const next=button(nav,'Suivant',()=>{page++;drawLog();});next.disabled=(page+1)*50>=rows.length;}for(const f of [member,from,to,action])f.oninput=()=>{page=0;drawLog();};drawLog();}

function socialField(parent,title,type,value='',required=true){const l=node('label',title,parent),i=node('input',null,l);i.type=type;i.value=value??'';i.required=required;return i;}
function socialDate(d){return new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});}
function socialPrimary(parent,title,fn){const b=button(parent,title,fn);b.classList.add('primary');return b;}
function socialForm(parent,title){const d=node('details',null,parent);d.className='manage-disclosure';node('summary',title,d);const f=node('form',null,d);f.className='book';return {d,f};}
function socialFull(el){el.parentElement.classList.add('full');return el;}
let socialRideEdit=null,socialBlackEdit=null;
async function loadCarpool(){const uid=user?.id,root=$('#carpoolRoot');if(!uid||!root||tab!=='clicclac'||ccMode!=='carpool')return;const seq=++carpoolSeq;root.replaceChildren();node('p','Chargement…',root).className='hint';const data=await api('carpool_list');if(user?.id!==uid||tab!=='clicclac'||ccMode!=='carpool'||seq!==carpoolSeq||!root.isConnected)return;root.replaceChildren();
 const editing=data.rides.find(r=>r.id===socialRideEdit&&(r.mine||isAdminUser(user)));const {d,f}=socialForm(root,editing?'Modifier le trajet':'+ Proposer un trajet');d.open=!!editing;
 const origin=socialField(f,'Départ','text',editing?.origin??data.last_trip?.origin??'');origin.maxLength=150;origin.placeholder='Ville ou lieu de rendez-vous';const destination=socialField(f,'Destination','text',editing?.destination||'Aérodrome de Puivert');destination.maxLength=150;
 const date=socialField(f,'Date','date',editing?.date||dayKey(new Date()));date.min=dayKey(new Date());const seats=socialFull(socialField(f,'Places disponibles','number',editing?.seats??data.last_trip?.seats??3));seats.min=1;seats.max=8;seats.step=1;
 const nl=node('label','Informations complémentaires (facultatif)',f);nl.className='full';const note=node('textarea',null,nl);note.maxLength=500;note.rows=2;note.value=editing?.note||'';note.placeholder='Point de rendez-vous, trajet retour, participation aux frais…';
 node('p','En proposant un trajet, votre nom, prénom et téléphone sont visibles par les membres connectés.',f).className='full hint';const submit=stageSubmit(f,editing?'Enregistrer les modifications':'Publier le trajet');submit.classList.add('full');if(!data.phone&&!editing){submit.disabled=true;node('p','Contactez un administrateur pour renseigner votre téléphone dans votre fiche membre.',f).className='full hint';}if(editing)button(f,'Annuler la modification',()=>{socialRideEdit=null;return loadCarpool();});
 stageFormSubmit(f,async()=>{await api('carpool_save',{id:editing?.id||'',origin:origin.value,destination:destination.value,date:date.value,seats:seats.value,note:note.value});socialRideEdit=null;await loadCarpool();});
 const top=node('div',null,root);top.className='social-list-head';node('h3','Trajets à venir',top);const filter=node('input',null,top);filter.type='search';filter.placeholder='Rechercher une ville ou un conducteur…';filter.setAttribute('aria-label','Rechercher un trajet');const list=node('div',null,root);list.className='social-grid';
 function render(){list.replaceChildren();const q=filter.value.toLocaleLowerCase('fr').trim();const rides=data.rides.filter(r=>[r.origin,r.destination,r.driver,r.date].join(' ').toLocaleLowerCase('fr').includes(q));if(!rides.length)node('p','Aucun trajet à venir.',list).className='hint';for(const r of rides){const c=node('article',null,list);c.className='admin-surface social-card';const header=node('div',null,c);header.className='social-card-head';node('span',socialDate(r.date),header).className='hint';const badge=node('span',r.free?r.free+' place'+(r.free>1?'s':'')+' disponible'+(r.free>1?'s':''):'Complet',header);badge.className='social-status '+(r.free?'':'fullride');node('h3',r.origin+' → '+r.destination,c);const who=node('p','Conducteur : '+r.driver,c);who.className='social-driver';const tel=node('a',r.phone||'Téléphone non renseigné',c);if(r.phone&&/^\+[1-9]\d{6,14}$/.test(r.phone))tel.href='tel:'+r.phone;tel.className='social-phone';if(r.note)node('p',r.note,c).className='hint';if(r.passengers.length)node('p',r.passengers.map(p=>p.name).join(' · '),c).className='hint';const a=node('div',null,c);a.className='record-actions'+(r.mine?' ppq-own-ride-actions':'');if(!r.mine){if(r.joined)button(a,'Me désinscrire',async()=>{await api('carpool_leave',{id:r.id});await loadCarpool();});else if(r.free>0&&r.date>=dayKey(new Date()))socialPrimary(a,'Réserver une place',async()=>{await api('carpool_join',{id:r.id});await loadCarpool();});}else node('span','Votre trajet',a).className='social-status';if(r.mine||isAdminUser(user)){button(a,'Modifier',()=>{socialRideEdit=r.id;return loadCarpool();});const b=button(a,'Annuler le trajet',async()=>{if(!confirm('Annuler ce trajet ? Les inscriptions seront supprimées. Pensez à prévenir les passagers.'))return;await api('carpool_delete',{id:r.id});socialRideEdit=null;await loadCarpool();});b.classList.add('social-danger');}}}filter.oninput=render;render();}
async function loadBlackbook(){const uid=user?.id;if(!uid||!hasRight(user,'access_blackbook'))return;const root=$('#blackbookRoot');root.replaceChildren();node('p','Chargement…',root).className='hint';const data=await api('blackbook_list');if(user?.id!==uid||tab!=='blackbook')return;root.replaceChildren();const admin=hasRight(user,'access_blackbook');const pending=data.entries.filter(e=>!e.done_at);const stats=node('div',null,root);stats.className='social-stats';for(const [n,t] of [[pending.length,'Événements à traiter'],[new Set(pending.map(e=>e.member_id)).size,'Membres concernés'],[data.entries.length-pending.length,'Événements traités']]){const x=node('div',null,stats);x.className='admin-surface';node('strong',String(n),x);node('span',t,x).className='hint';}
 if(isAdminUser(user)&&data.release_automation){const settings=node('details',null,root);settings.className='admin-surface ppq-automation-settings';node('summary','Automatisation des lâchers',settings);const inner=node('div',null,settings);node('p','Les vols antérieurs à cette date complètent les fiches membres sans créer de nouvelle entrée au carnet noir.',inner).className='hint';const cutoff=socialField(inner,'Début des événements automatiques','date',data.release_cutoff||'2026-12-16',true);cutoff.max=dayKey(new Date());button(inner,'Enregistrer la date',async()=>{if(!cutoff.value||!confirm('Modifier la date de démarrage du carnet noir automatique ?'))return;await api('fleet_release_cutoff',{date:cutoff.value});await loadBlackbook();});}
 if(admin){const editing=data.entries.find(e=>e.id===socialBlackEdit);const {d,f}=socialForm(root,editing?'Modifier un événement':'+ Ajouter un événement au carnet');d.open=!!editing;const ml=node('label','Membre',f);const members=[...data.members].sort((a,b)=>a.name.localeCompare(b.name,'fr'));const member=select(ml,[['','Choisir un membre'],...members.map(m=>[String(m.id),m.name])],String(editing?.member_id||''));member.required=true;searchableMemberSelect(member);const rl=node('label','Motif',f);const reason=select(rl,data.reasons.map(r=>[r,r]),editing?.reason||data.reasons[0]);const date=socialField(f,'Date de l’événement','date',editing?.date||dayKey(new Date()));date.max=dayKey(new Date());const detail=socialField(f,'Précision (machine, lancement, autre…)','text',editing?.detail||'',false);detail.maxLength=250;reason.onchange=()=>detail.required=reason.value==='Autre';reason.onchange();const submit=stageSubmit(f,editing?'Enregistrer':'Ajouter un événement');submit.classList.add('full');if(editing)button(f,'Annuler',()=>{socialBlackEdit=null;return loadBlackbook();});stageFormSubmit(f,async()=>{await api(editing?'blackbook_edit':'blackbook_add',{id:editing?.id||'',member_id:member.value,reason:reason.value,date:date.value,detail:detail.value});socialBlackEdit=null;await loadBlackbook();});}
 const bar=node('div',null,root);bar.className='social-list-head';node('h3','Événements à traiter',bar);const search=node('input',null,bar);search.type='search';search.placeholder='Rechercher un membre ou un motif…';search.setAttribute('aria-label','Rechercher dans le carnet noir');const list=node('div',null,root);list.className='social-grid';const history=node('details',null,root);history.className='manage-disclosure';node('summary','Archives · '+(data.entries.length-pending.length)+' événement(s) traité(s)',history);const done=node('div',null,history);done.className='social-grid';
 function renderGroup(target,entries,finished){target.replaceChildren();const groups=new Map();const q=search.value.toLocaleLowerCase('fr').trim();for(const e of entries){if(![e.name,e.reason,e.detail].join(' ').toLocaleLowerCase('fr').includes(q))continue;if(!groups.has(e.member_id))groups.set(e.member_id,[]);groups.get(e.member_id).push(e);}if(!groups.size)node('p',finished?'Aucun événement archivé.':'Aucun événement à traiter.',target).className='hint';for(const es of groups.values()){const card=node('article',null,target);card.className='admin-surface social-card';const head=node('div',null,card);head.className='social-card-head';node('h3',es[0].name,head);node('span',es.length+(finished?' traité(s)':' à traiter'),head).className='social-status '+(finished?'':'fullride');for(const e of es){const line=node('div',null,card);line.className='social-entry';node('strong',e.reason+(e.detail?' · '+e.detail:''),line);if(e.automatic)pill(line,'Automatique');node('p',socialDate(e.date)+(finished?' · Traité le '+socialDate(e.done_at):''),line).className='hint';if(admin){const a=node('div',null,line);a.className='record-actions';button(a,finished?'Remettre à traiter':'Traité',async()=>{if(!confirm(finished?'Remettre cet événement à traiter ?':'Marquer cet événement comme traité et l’archiver ?'))return;await api(finished?'blackbook_reopen':'blackbook_done',{id:e.id});await loadBlackbook();});button(a,'Modifier',()=>{socialBlackEdit=e.id;return loadBlackbook();});const b=button(a,'Supprimer',async()=>{if(!confirm('Supprimer cette entrée du carnet ?'))return;await api('blackbook_delete',{id:e.id});await loadBlackbook();});b.classList.add('social-danger');}}}}
 function render(){renderGroup(list,pending,false);renderGroup(done,data.entries.filter(e=>e.done_at),true);}search.oninput=render;render();}


let ccDate='',ccMonth='',ccUser=null,ccSeq=0,ccBusy=false,ccMode='flights',carpoolSeq=0;
const ccLabels={eleve:'Élèves en double',eleve_solo:'Élèves lâchés',pilote_brevete:'Pilotes brevetés',instructeur:'Instructeurs',responsable_plateforme:'Responsable plateforme',moniteur_simulateur:'Moniteurs simulateur',treuilleur:'Treuilleurs',pilote_vi:'Pilotes VI',remorqueur:'Pilotes remorqueurs',lunch:'Repas du midi',dinner:'Repas du soir',night:'Nuitées'};
const ccFmt=(d,opts={weekday:'long',day:'numeric',month:'long',year:'numeric'})=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',opts);
function ccOpenViPopup(v){
 let dialog=document.getElementById('ccViPopup');if(dialog)dialog.remove();
 dialog=document.createElement('dialog');dialog.id='ccViPopup';dialog.setAttribute('aria-labelledby','ccViPopupTitle');document.body.append(dialog);
 const close=ccEl(dialog,'button','×','cc-vi-close');close.type='button';close.setAttribute('aria-label','Fermer');close.onclick=()=>dialog.close();
 const title=ccEl(dialog,'h3',v.name||'Passager');title.id='ccViPopupTitle';
 ccEl(dialog,'p','Poids déclaré : '+(v.poids||'Non renseigné'));
 const line=ccEl(dialog,'p','Téléphone : ');if(v.tel){const a=ccEl(line,'a',v.tel);a.href='tel:'+String(v.tel).replace(/[^0-9+]/g,'');}else line.append('Non renseigné');
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});dialog.addEventListener('close',()=>dialog.remove());dialog.showModal();
}
function ccEl(parent,tag,text,cls){const e=node(tag,text,parent);if(cls)e.className=cls;return e;}
function ccBtn(parent,text,fn,cls='cc-button'){const b=ccEl(parent,'button',text,cls);b.type='button';b.onclick=fn;return b;}
function ccDayShift(d,n){const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return dayKey(x);}
function ccSelect(d){if(ccBusy)return;ccDate=d;ccMonth=d.slice(0,7);memberRouteWrite('clicclac',{ccDay:d});void loadClicClac();}
async function loadClicClac(){if(!user||tab!=='clicclac')return;const root=$('#clicClacRoot'),uid=user.id;if(ccUser!==uid){ccUser=uid;ccDate=dayKey(new Date());ccMonth=ccDate.slice(0,7);root.replaceChildren();}const seq=++ccSeq,requestedDay=ccDate,requestedMonth=ccMonth;root.setAttribute('aria-busy','true');root.inert=true;if(!root.children.length)ccEl(root,'p','Chargement du planning…','hint');try{const d=await api('cc_get',{date:requestedDay,month:requestedMonth});if(seq!==ccSeq||user?.id!==uid||tab!=='clicclac')return;if(requestedDay!==ccDate||requestedMonth!==ccMonth)return;if(d.date&&d.date!==requestedDay)throw new Error('Date du planning incohérente.');ccRender(root,d);}catch(e){if(seq===ccSeq&&user?.id===uid&&tab==='clicclac'){root.replaceChildren();ccEl(root,'p',e.message,'cc-error');ccBtn(root,'Réessayer',loadClicClac);}}finally{if(seq===ccSeq){root.setAttribute('aria-busy','false');root.inert=false;}}}
async function ccAnnual(root,year){
 if(!user||tab!=='clicclac')return;
 memberRouteWrite('clicclac',{ccView:'annual',ccYear:year,ccDay:ccDate||dayKey(new Date())},memberRoute()?.ccView==='annual');
 const uid=user.id,seq=++ccSeq;root.replaceChildren();root.inert=false;root.setAttribute('aria-busy','false');
 const page=ccEl(root,'section',null,'cc-annual-page');
 const head=ccEl(page,'div',null,'cc-annual-head');ccBtn(head,'‹ Retour à Clic Clac',()=>memberBack('clicclac',{ccDay:ccDate||dayKey(new Date())},()=>ccSelect(ccDate||dayKey(new Date()))),'cc-annual-link');ccEl(head,'h2','Mes inscriptions');
 const tools=ccEl(page,'div',null,'cc-annual-tools');const prev=ccBtn(tools,'‹',()=>ccAnnual(root,year-1),'cc-arrow');prev.setAttribute('aria-label','Année précédente');const yr=ccEl(tools,'strong',String(year));const next=ccBtn(tools,'›',()=>ccAnnual(root,year+1),'cc-arrow');next.setAttribute('aria-label','Année suivante');ccBtn(tools,'Cette année',()=>ccAnnual(root,new Date().getFullYear()),'cc-annual-link');
 const count=ccEl(page,'p','Chargement des inscriptions…','cc-annual-count');const legend=ccEl(page,'div',null,'cc-legend');for(const [label,cls] of [['Mes inscriptions validées','mine'],['Mes demandes de stage','pending']]){const l=ccEl(legend,'span',null);ccEl(l,'i','',cls);l.append(label);}
 const grid=ccEl(page,'div',null,'cc-annual-grid');const current=()=>seq===ccSeq&&user?.id===uid&&tab==='clicclac'&&page.isConnected;let total=0,pending=0,errors=0;
 const months=Array.from({length:12},(_,i)=>{const month=String(year)+'-'+String(i+1).padStart(2,'0');const col=ccEl(grid,'section',null,'cc-annual-month');ccEl(col,'h3',ccFmt(month+'-01',{month:'long'}));const body=ccEl(col,'div',null,'cc-annual-days');ccEl(body,'p','Chargement…','hint');return {month,body};});
 for(const {month,body} of months){if(!current())return;try{const data=await api('cc_get',{date:month+'-01',month});if(!current())return;body.replaceChildren();for(const cell of data.days||[]){const dt=new Date(cell.date+'T12:00:00'),weekend=dt.getDay()===0||dt.getDay()===6;const state=cell.mine?'mine':cell.pending?'pending':'';if(cell.mine)total++;else if(cell.pending)pending++;const b=ccBtn(body,String(dt.getDate()).padStart(2,'0')+' '+['D','L','M','M','J','V','S'][dt.getDay()],()=>ccSelect(cell.date),'cc-annual-day '+(weekend?'weekend ':'')+state+(cell.date===data.today?' today':''));b.title=ccFmt(cell.date)+(state==='mine'?' · Inscription validée':state==='pending'?' · Demande en attente':'');b.setAttribute('aria-label',b.title);if(cell.night_mine&&cell.mine)ccEl(b,'span','•','cc-annual-night').title='Hébergement réservé';} }catch(e){if(!current())return;errors++;body.replaceChildren();ccEl(body,'p','Mois indisponible','hint');}count.textContent=total+' journée(s) inscrite(s) · '+pending+' en attente'+(errors?' · '+errors+' mois non chargé(s)':'');}
}
function ccRender(root,d){const phonePrevious=root.querySelector('.cc-columns');const phoneScroll=phonePrevious&&root.dataset.ccPhoneDay===ccDate&&matchMedia('(max-width:767px) and (pointer:coarse)').matches?phonePrevious.scrollLeft:0;root.replaceChildren();root.dataset.ccPhoneDay=ccDate;const admin=d.admin,me=d.self.id,day=ccDate,editable=day>=d.today&&day<=ccDayShift(d.today,731),mine=id=>Number(id)===Number(me),same=(a,b)=>Number(a)===Number(b),status=ccEl(root,'div','','cc-status');status.setAttribute('role','status');
 async function act(action,params){if(ccBusy)return;ccBusy=true;status.textContent='';const controls=[...root.querySelectorAll('button,input,select,textarea')].filter(e=>!e.disabled);controls.forEach(e=>e.disabled=true);try{await api(action,{date:day,...params});if(user?.id===ccUser&&tab==='clicclac')await loadClicClac();}catch(e){status.textContent=e.message;status.classList.add('cc-error');}finally{ccBusy=false;controls.forEach(e=>e.disabled=false);}}
 const layout=ccEl(root,'div',null,'cc-layout'),side=ccEl(layout,'aside',null,'cc-side'),main=ccEl(layout,'div',null,'cc-main');
 const ident=ccEl(side,'div',null,'cc-panel cc-ident');ccEl(ident,'strong',d.self.name);ccEl(ident,'small',admin?'Administrateur':'Membre du club');
 const cal=ccEl(side,'div',null,'cc-panel cc-calendar');const week=ccEl(cal,'div',null,'cc-phone-week');const weekStart=ccDayShift(day,-((new Date(day+'T12:00:00').getDay()+6)%7));const prevWeek=ccBtn(week,'‹',()=>ccSelect(ccDayShift(day,-7)),'cc-phone-week-arrow');prevWeek.setAttribute('aria-label','Semaine précédente');const weekCells=new Map();const paintWeek=(b,cell)=>{for(const k of ['mine','pending','occupied'])b.classList.remove(k);if(cell?.mine)b.classList.add('mine');else if(cell?.pending)b.classList.add('pending');else if(cell?.occupied||Number(cell?.vi)>0)b.classList.add('occupied');};for(let i=0;i<7;i++){const date=ccDayShift(weekStart,i),cell=d.days.find(x=>x.date===date);const b=ccBtn(week,'',()=>ccSelect(date),'cc-phone-week-day'+(date===day?' selected':''));paintWeek(b,cell);ccEl(b,'small',['L','M','M','J','V','S','D'][i]);ccEl(b,'span',String(Number(date.slice(-2))));b.setAttribute('aria-label',ccFmt(date));b.setAttribute('aria-pressed',String(date===day));weekCells.set(date,b);}const nextWeek=ccBtn(week,'›',()=>ccSelect(ccDayShift(day,7)),'cc-phone-week-arrow');nextWeek.setAttribute('aria-label','Semaine suivante');if(matchMedia('(max-width:767px) and (pointer:coarse)').matches){const extraMonths=new Set([...weekCells.keys()].map(x=>x.slice(0,7)).filter(x=>x!==ccMonth));for(const month of extraMonths){const date=[...weekCells.keys()].find(x=>x.startsWith(month));api('cc_get',{date,month}).then(result=>{if(!week.isConnected)return;for(const cell of result.days||[]){const button=weekCells.get(cell.date);if(button)paintWeek(button,cell);}}).catch(()=>{});}}const nav=ccEl(cal,'div',null,'cc-cal-nav');function monthMove(n){const x=new Date(ccMonth+'-01T12:00:00');x.setMonth(x.getMonth()+n);ccSelect(dayKey(x));}ccBtn(nav,'‹',()=>monthMove(-1),'cc-arrow').setAttribute('aria-label','Mois précédent');ccEl(nav,'strong',ccFmt(ccMonth+'-01',{month:'long',year:'numeric'}));ccBtn(nav,'›',()=>monthMove(1),'cc-arrow').setAttribute('aria-label','Mois suivant');const grid=ccEl(cal,'div',null,'cc-cal-grid');['L','M','M','J','V','S','D'].forEach(x=>ccEl(grid,'small',x));const first=new Date(ccMonth+'-01T12:00:00');for(let i=0;i<(first.getDay()+6)%7;i++)ccEl(grid,'span','');for(const cell of d.days){const b=ccBtn(grid,String(Number(cell.date.slice(-2))),()=>ccSelect(cell.date),'cc-day'+(cell.pending&&!cell.mine?' pending':cell.mine?' mine':(cell.occupied||Number(cell.vi)>0)?' occupied':'')+(cell.date===day?' selected':''));b.setAttribute('aria-label',ccFmt(cell.date));b.setAttribute('aria-pressed',String(cell.date===day));b.dataset.date=cell.date;b.classList.add('club-calendar-day');b.classList.toggle('today',cell.date===d.today);paintClubNight(b,cell);if(cell.event){b.classList.add('event-day');b.setAttribute('aria-label',ccFmt(cell.date)+' · Événement');}}ccBtn(cal,'Aujourd’hui',()=>ccSelect(d.today),'cc-today');const legend=ccEl(cal,'div',null,'cc-legend');for(const [label,cls] of [['Membres inscrits','occupied'],['Mon inscription validée','mine'],['Ma demande de stage','pending'],['Stage ouvert aux inscriptions','stage-open'],['Événement','event']]){const l=ccEl(legend,'span',null);ccEl(l,'i','',cls);l.append(label);}
 const sync=ccBtn(cal,'Synchroniser mon calendrier',()=>{if(cal.querySelector('.cc-sync-panel')){cal.querySelector('.cc-sync-panel').remove();return;}const panel=ccEl(cal,'div',null,'cc-sync-panel');const info=ccEl(panel,'p','Création du lien privé…');const uid=user.id;async function show(rotate=false){try{const data=await api(rotate?'cc_calendar_rotate':'cc_calendar_token');if(!panel.isConnected||user?.id!==uid)return;panel.replaceChildren();const url=new URL('api.php',location.href);url.searchParams.set('a','cc_calendar_feed');url.searchParams.set('token',data.token);ccEl(panel,'p','Abonnez-vous à vos inscriptions personnelles. Les mises à jour dépendent de votre application.');const apple=ccEl(panel,'a','Apple Calendrier','cc-annual-link');apple.href=url.href.replace(/^https?:/,'webcal:');const google=ccEl(panel,'a','Google Agenda','cc-annual-link');google.href='https://calendar.google.com/calendar/r/settings/addbyurl';google.target='_blank';google.rel='noopener noreferrer';const outlook=ccEl(panel,'a','Outlook','cc-annual-link');outlook.href='https://outlook.live.com/calendar/0/addcalendar';outlook.target='_blank';outlook.rel='noopener noreferrer';const field=ccEl(panel,'input',null);field.type='text';field.readOnly=true;field.value=url.href;field.setAttribute('aria-label','Lien privé du calendrier');const copy=ccBtn(panel,'Copier le lien',async()=>{try{await navigator.clipboard.writeText(url.href);copy.textContent='Lien copié';}catch{field.focus();field.select();copy.textContent='Copiez le lien sélectionné';}},'cc-annual-link');ccEl(panel,'p','Google et Outlook : ajoutez un calendrier à partir de cette URL. Ne partagez pas ce lien.');ccBtn(panel,'Révoquer et renouveler le lien',()=>{if(confirm('Les anciens abonnements ne fonctionneront plus. Continuer ?'))show(true);},'cc-annual-link');}catch(e){if(panel.isConnected){panel.replaceChildren();ccEl(panel,'p',e.message);}}}show();},'cc-annual-link'); sync.classList.add('cc-sync-toggle');
 const upcoming=ccEl(side,'div',null,'cc-panel cc-phone-upcoming');ccEl(upcoming,'h3','Prochains événements');if(!d.upcoming.length)ccEl(upcoming,'p','Aucun événement à venir.','cc-empty');for(const e of d.upcoming){const b=ccBtn(upcoming,e.title,()=>ccSelect(e.start),'cc-event-link');ccEl(b,'small',ccFmt(e.start,{day:'numeric',month:'short'})+(e.end!==e.start?' – '+ccFmt(e.end,{day:'numeric',month:'short'}):''));}
 const stats=ccEl(side,'div',null,'cc-panel cc-phone-stats');ccEl(stats,'h3','Synthèse & statistiques');ccEl(stats,'p',d.days.filter(x=>x.mine).length+' journée(s) inscrite(s) ce mois-ci.','cc-empty');ccBtn(stats,'Télécharger les inscrits du jour',()=>{const rows=[['Date','Catégorie','Nom'],...d.people.flatMap(p=>[...p.roles,...['lunch','dinner','night'].filter(k=>p[k])].map(k=>[day,ccLabels[k]||k,p.name])),...d.guests.map(g=>[day,'Externe : '+(ccLabels[g.kind]||'Membre'),g.name]),...d.events.flatMap(e=>e.people.map(p=>[day,e.title,p.name]))];const quote=x=>'"'+String(x).replace(/^[\s\uFEFF]*[=+@\-]/,"'$&").replace(/"/g,'""')+'"';const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=ccEl(document.body,'a',null);a.href=url;a.download='clic-clac-'+day+'.csv';a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);},'cc-annual-link');
 ccBtn(stats,'Mes inscriptions',()=>ccAnnual(root,Number(ccDate.slice(0,4))),'cc-annual-link');
 const head=ccEl(main,'div',null,'cc-date-head');ccBtn(head,'‹',()=>ccSelect(ccDayShift(day,-1)),'cc-arrow').setAttribute('aria-label','Jour précédent');ccEl(head,'h2',ccFmt(day));ccBtn(head,'›',()=>ccSelect(ccDayShift(day,1)),'cc-arrow').setAttribute('aria-label','Jour suivant');const tabs=ccEl(main,'div',null,'cc-tabs');for(const [mode,label] of [['flights','Organisation des vols'],['carpool','Covoiturage']]){const b=ccBtn(tabs,label,()=>{if(ccMode===mode)return;ccMode=mode;socialRideEdit=null;ccRender(root,d);},'cc-button cc-tab');b.setAttribute('aria-pressed',String(ccMode===mode));}if(ccMode==='carpool'){const rides=ccEl(main,'div',null,'social-root cc-carpool');rides.id='carpoolRoot';run(loadCarpool);return;}
 const overview=ccEl(main,'div',null,'cc-overview');ccEl(overview,'span',d.people.filter(p=>p.present).length+' membres présents');ccEl(overview,'span',Math.min(d.students,d.capacity)+' / '+d.capacity+' élèves double');if(d.waiting.length)ccEl(overview,'span',d.waiting.length+' en attente','cc-wait-text');if(d.vi.length)ccEl(overview,'span',d.vi.reduce((n,v)=>n+v.count,0)+' VI programmés');
 const columns=ccEl(main,'div',null,'cc-columns');const cols=['Pilotes & activité','Encadrement & mise en l’air','Repas & hébergement'].map(label=>{const c=ccEl(columns,'div',null,'cc-col');ccEl(c,'h3',label,'cc-column-label');return c;});
 const phoneDots=ccEl(main,'div',null,'cc-phone-dots');phoneDots.setAttribute('role','group');phoneDots.setAttribute('aria-label','Rubriques du planning');const phoneMedia=matchMedia('(max-width:767px) and (pointer:coarse)');const dotButtons=cols.map((col,i)=>{const b=ccBtn(phoneDots,'',()=>{if(phoneMedia.matches)columns.scrollTo({left:col.offsetLeft-cols[0].offsetLeft,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});b.setAttribute('aria-label',col.querySelector('h3').textContent);b.setAttribute('aria-current',String(i===0));return b;});columns.addEventListener('scroll',()=>{if(!phoneMedia.matches)return;const x=columns.getBoundingClientRect().left;let active=0,dist=Infinity;cols.forEach((c,i)=>{const dx=Math.abs(c.getBoundingClientRect().left-x);if(dx<dist){dist=dx;active=i;}});dotButtons.forEach((b,i)=>b.setAttribute('aria-current',String(i===active)));},{passive:true});
 function card(parent,title,count,style=''){const c=ccEl(parent,'section',null,'cc-card '+style),h=ccEl(c,'header',null,'cc-card-head');ccEl(h,'h3',title);if(count!==null)ccEl(h,'span',String(count),'cc-count');return ccEl(c,'div',null,'cc-card-body');}
 function person(body,p,remove,vi=false){const row=ccEl(body,'div',null,'cc-person'+(mine(p.id)?' mine':''));const canOpen=isAdminUser(user)||!mine(p.id);
 const name=ccEl(row,canOpen?'button':'span',p.name);name.classList.add('cc-person-name');
 if(canOpen){name.type='button';name.title=isAdminUser(user)?'Voir la fiche membre':'Envoyer un message';name.setAttribute('aria-label',name.title+' · '+p.name);
 name.onclick=()=>run(async()=>{
 if(isAdminUser(user)){const uid=user.id;const result=await api('users');if(user?.id!==uid)return;const m=result.users.find(m=>Number(m.id)===Number(p.id));if(!m)throw Error('Membre introuvable.');activateTab('users');await openMemberProfile(m);}
 else{const uid=user.id;const result=await api('msg_contacts');if(user?.id!==uid)return;const contact=result.contacts.find(m=>Number(m.id)===Number(p.id));if(!contact)throw Error('Ce membre ne peut pas recevoir de messages.');if(!window.ppqMessages?.prepareTo)throw Error('Rechargez la page pour ouvrir la messagerie.');window.ppqMessages.prepareTo(contact);activateTab('messages');}
 });
 }
 if(vi&&p.vi_warning){name.classList.add('cc-vi-expired');name.title=[name.title,'Emport passager non valide'].filter(Boolean).join(' · ');name.setAttribute('aria-label',[name.getAttribute('aria-label')||p.name,'emport passager non valide'].join(' · '));}if(editable&&(admin||mine(p.id))&&remove){const b=ccBtn(row,'×',()=>remove(p.id),'cc-remove');b.setAttribute('aria-label','Retirer '+p.name);}}
 function addMember(body,eligible,fn){if(!admin||!editable||!eligible.length)return;const form=ccEl(body,'form',null,'cc-add');const sel=ccEl(form,'select',null);sel.setAttribute('aria-label','Choisir un membre');ccEl(sel,'option','Ajouter un membre…').value='';for(const m of eligible.slice().sort((a,b)=>a.name.localeCompare(b.name,'fr')))ccEl(sel,'option',m.name).value=m.id;searchableMemberSelect(sel);const b=ccEl(form,'button','+','cc-plus');b.type='submit';b.setAttribute('aria-label','Ajouter le membre sélectionné');form.onsubmit=e=>{e.preventDefault();if(sel.value)fn(sel.value);};}
 function mealOpen(kind,on){return !['lunch','dinner'].includes(kind)||(admin&&!on)||(d.meal_deadlines?.[kind]?.[on?'add':'remove']===true);}
 function mealNotice(body,kind){if(!['lunch','dinner'].includes(kind)||!editable)return;if(!mealOpen(kind,true))ccEl(body,'p',admin?'Inscriptions closes.':'Inscriptions et annulations closes.','cc-meal-lock');else if(!mealOpen(kind,false))ccEl(body,'p','Annulations closes · inscription encore possible.','cc-meal-lock');}
 function slot(parent,key,title,filter=null,readOnly=false){const role=Object.hasOwn(ccLabels,key)&&!['lunch','dinner','night'].includes(key),all=d.people.filter(p=>role?p.roles.includes(key):p[key]),list=filter?all.filter(filter):all,guests=['lunch','dinner','night'].includes(key)?d.guests.filter(g=>g.kind===key):[];const body=card(parent,title,key==='eleve'&&!readOnly?(list.length+(d.pack_load||0))+'/'+d.capacity:list.length+guests.length,['lunch','dinner','night'].includes(key)?'cc-service':'');const action=role?'cc_role':'cc_option';const change=(id,on)=>{return act(action,{member_id:id,on:on?'1':'0',[role?'role':'kind']:key});};if(!list.length&&!guests.length)ccEl(body,'p','—','cc-empty');list.forEach(p=>person(body,p,mealOpen(key,false)?id=>change(id,false):null,key==='pilote_vi'));if(key==='night'&&d.my_room&&all.some(p=>mine(p.id))){const link=ccBtn(body,'Ma chambre',()=>{panel.hidden=!panel.hidden;link.setAttribute('aria-expanded',String(!panel.hidden));},'cc-annual-link cc-my-room-link');const panel=ccEl(body,'div',null,'cc-my-room-panel');panel.id='cc-my-room-panel';panel.hidden=true;link.setAttribute('aria-controls',panel.id);link.setAttribute('aria-expanded','false');const top=ccEl(panel,'div',null,'cc-my-room-head');ccEl(top,'h3','Chambre '+d.my_room.room);ccBtn(top,'Fermer',()=>{panel.hidden=true;link.setAttribute('aria-expanded','false');link.focus();},'cc-my-room-close');ccEl(panel,'p',ccFmt(day),'cc-my-room-date');const occupants=ccEl(panel,'ul',null,'cc-my-room-list');for(const occupant of d.my_room.occupants||[]){ccEl(occupants,'li',occupant.name+(mine(occupant.id)?' (moi)':''));}if((d.my_room.occupants||[]).length===1)ccEl(panel,'p','Vous êtes seul dans cette chambre pour le moment.','cc-my-room-date');}const allowed=role?d.self.allowed.includes(key):true;if(editable&&!readOnly&&allowed&&mealOpen(key,true)&&!all.some(p=>mine(p.id)))ccBtn(body,'+ M’inscrire',e=>{if(key!=='night'||d.stage_on_day!==false){change(me,true);return;}const trigger=body.querySelector('.cc-join');if(body.querySelector('.cc-night-choice'))return;const f=ccEl(body,'form',null,'cc-night-choice');trigger.after(f);trigger.hidden=true;const label=ccEl(f,'label','Choisir ma chambre');const sel=ccEl(label,'select',null);sel.required=true;ccEl(sel,'option','Sélectionner une chambre…').value='';for(const r of d.night_rooms||[]){const o=ccEl(sel,'option','Chambre '+r.room+' · '+r.free+' place'+(r.free>1?'s':'')+' libre'+(r.free>1?'s':''));o.value=String(r.room);}const actions=ccEl(f,'div',null,'cc-night-actions');ccBtn(actions,'Annuler',()=>{f.remove();trigger.hidden=false;},'cc-button');const save=ccEl(actions,'button','Confirmer','btn primary small');save.type='submit';save.disabled=!(d.night_rooms||[]).length;if(save.disabled)ccEl(f,'p','Aucune chambre disponible pour cette nuit.','cc-empty');f.onsubmit=ev=>{ev.preventDefault();if(sel.value)act('cc_option',{member_id:me,on:'1',kind:'night',room:sel.value});};sel.focus();},'cc-join');if(!readOnly&&mealOpen(key,true))addMember(body,d.members.filter(m=>(!role||m.allowed.includes(key))&&!all.some(p=>same(p.id,m.id))),id=>change(id,true));if(['lunch','dinner','night'].includes(key))external(parent,key,title,body);mealNotice(body,key);return body;}
 function external(parent,kind,title,existing=null){const items=d.guests.filter(g=>g.kind===kind),body=existing||card(parent,title,items.length,'cc-external');if(!existing&&!items.length)ccEl(body,'p','—','cc-empty');for(const g of items){const row=ccEl(body,'div',null,'cc-person');ccEl(row,'span',g.name);if(editable&&mealOpen(kind,false)&&(g.mine||admin)){const b=ccBtn(row,'×',()=>act('cc_external_delete',{id:g.id}),'cc-remove');b.setAttribute('aria-label','Retirer '+g.name);}}if(editable&&mealOpen(kind,true)&&['lunch','dinner','night'].includes(kind)){const f=ccEl(body,'form',null,'cc-add');const i=ccEl(f,'input',null);i.placeholder='Ajouter un invité…';i.maxLength=120;i.required=true;i.setAttribute('aria-label',title+' : nom et prénom');const b=ccEl(f,'button','+','cc-plus');b.type='submit';b.setAttribute('aria-label','Ajouter');f.onsubmit=e=>{e.preventDefault();if(i.value.trim())act('cc_external_add',{kind,name:i.value.trim()});};}if(!existing)mealNotice(body,kind);}
 const waiting=p=>d.waiting.some(id=>same(id,p.id)),isPack=p=>(d.packs||[]).some(x=>x.member_id!=null&&same(x.member_id,p.id));slot(cols[0],'eleve','Élèves double inscrits',p=>!waiting(p)&&!isPack(p));const packCard=card(cols[0],'Packs découverte',(d.packs||[]).length,'cc-pack');if(!(d.packs||[]).length)ccEl(packCard,'p','—','cc-empty');for(const p of d.packs||[]){const row=ccEl(packCard,'div',null,'cc-person');ccEl(row,'span',p.name+' · '+p.days+' jours');if(admin&&editable)ccBtn(row,'×',()=>act('cc_pack_schedule',{reference:p.reference,on:'0'}),'cc-remove');}if(d.pack_load>d.capacity)ccEl(packCard,'p','Capacité dépassée : '+(d.pack_load-d.capacity)+' place(s) manquante(s).','cc-error');if(admin&&editable&&(d.available_packs||[]).length){const f=ccEl(packCard,'form',null,'cc-add'),sel=ccEl(f,'select',null);ccEl(sel,'option','Ajouter un pack découverte…').value='';for(const p of d.available_packs)ccEl(sel,'option',p.name+' · '+p.remaining+' j restant(s)').value=p.reference;searchableMemberSelect(sel);const b=ccEl(f,'button','+','cc-plus');b.type='submit';f.onsubmit=e=>{e.preventDefault();if(sel.value)act('cc_pack_schedule',{reference:sel.value,on:'1'});};}slot(cols[0],'eleve','Liste d’attente élèves double',p=>waiting(p)&&!isPack(p),true);slot(cols[0],'eleve_solo','Élèves lâchés');slot(cols[0],'pilote_brevete','Pilotes brevetés');if(d.guests.some(g=>g.kind==='members'))external(cols[0],'members','Anciennes inscriptions externes');
 const vi=card(cols[0],'Vols découverte',d.vi.reduce((n,v)=>n+v.count,0),'cc-vi');if(!d.vi.length)ccEl(vi,'p','Aucun vol programmé.','cc-empty');for(const v of d.vi){const row=ccEl(vi,'div',null,'cc-vi-row');const title=ccEl(row,'strong',v.time+' · '+v.count+' vol'+(v.count>1?'s':''));if(Object.hasOwn(v,'name')){title.append(' · ');const name=ccEl(title,'button',v.name||'Passager','cc-vi-name');name.type='button';name.addEventListener('click',()=>ccOpenViPopup(v));}const pilotLine=ccEl(row,'div',null,'cc-person cc-vi-pilot-line');ccEl(pilotLine,'small',v.pilot+' · '+v.status);if(editable&&v.releasable){const x=ccBtn(pilotLine,'×',()=>act('cc_vi_release',{id:v.id}),'cc-remove cc-vi-release');x.setAttribute('aria-label',admin?'Retirer le pilote de ce vol':'Me retirer de ce vol');}if(editable&&admin&&v.assignable){const f=ccEl(row,'form',null,'cc-add'),sel=ccEl(f,'select',null);ccEl(sel,'option',v.pilot_id?'Remplacer le pilote…':'Attribuer un pilote…').value='';for(const m of d.members.filter(m=>m.allowed.includes('pilote_vi')&&!same(m.id,v.pilot_id)).sort((a,b)=>a.name.localeCompare(b.name,'fr')))ccEl(sel,'option',m.name).value=m.id;searchableMemberSelect(sel);const b=ccEl(f,'button','+','cc-plus');b.type='submit';f.onsubmit=e=>{e.preventDefault();if(sel.value)act('cc_vi_claim',{id:v.id,member_id:sel.value});};}else if(editable&&v.claimable)ccBtn(row,'+ Me positionner',()=>act('cc_vi_claim',{id:v.id}),'cc-join');}
 for(const k of ['instructeur','responsable_plateforme','moniteur_simulateur','treuilleur','remorqueur','pilote_vi']){const body=slot(cols[1],k,ccLabels[k]);if(k!=='instructeur')continue;const list=d.people.filter(p=>p.roles.includes('instructeur'));if(!admin&&!d.self.allowed.includes('instructeur'))continue;const header=body.previousElementSibling,title=header.querySelector('h3');title.replaceChildren();const trigger=ccBtn(title,ccLabels[k]+' ↗',openCapacity,'cc-capacity-trigger');trigger.setAttribute('aria-haspopup','dialog');
 function openCapacity(){const dialog=ccEl(document.body,'dialog',null,'cc-capacity-dialog');dialog.setAttribute('aria-label','Capacité des instructeurs');const form=ccEl(dialog,'form',null,'cc-capacity-form');const top=ccEl(form,'div',null,'cc-capacity-head');ccEl(top,'h3','Capacité des instructeurs');ccBtn(top,'×',()=>dialog.close(),'btn small cc-capacity-close').setAttribute('aria-label','Fermer');ccEl(form,'p',ccFmt(day),'hint');const controls=[];const total=ccEl(form,'strong','','cc-capacity-total');function update(){total.textContent='Capacité totale : '+controls.reduce((n,x)=>n+Number(x.input.value||0),0)+' élèves';}for(const p of list){const row=ccEl(form,'label',null,'cc-capacity-row');ccEl(row,'span',p.name);const input=ccEl(row,'select',null);input.setAttribute('aria-label','Capacité de '+p.name);for(let n=1;n<=10;n++){const opt=ccEl(input,'option',String(n));opt.value=String(n);}input.required=true;input.value=String(d.date===day?(p.instructor_capacity??4):4);input.disabled=!editable;input.onchange=update;controls.push({id:p.id,input});}if(!list.length)ccEl(form,'p','Aucun instructeur inscrit.','hint');update();const feedback=ccEl(form,'p','','cc-status');feedback.setAttribute('role','status');const save=ccEl(form,'button','Enregistrer','btn primary cc-capacity-save');save.type='submit';save.disabled=!!list.length&&!editable;form.onsubmit=async e=>{e.preventDefault();if(!controls.length){dialog.close();return;}if(!editable||ccBusy||!form.reportValidity())return;ccBusy=true;save.disabled=true;try{await api('cc_instructor_capacity',{date:day,capacities:JSON.stringify(Object.fromEntries(controls.map(x=>[x.id,Number(x.input.value)])))});dialog.close();await loadClicClac();}catch(e){feedback.textContent=e.message;}finally{ccBusy=false;save.disabled=false;}};dialog.addEventListener('close',()=>{dialog.remove();if(trigger.isConnected)trigger.focus();});dialog.showModal();}
 }


 slot(cols[2],'lunch',ccLabels.lunch);slot(cols[2],'dinner',ccLabels.dinner);slot(cols[2],'night','Nuitées');
 for(const e of d.events){const body=card(cols[2],e.title,e.people.length,'cc-event');if(e.description)ccEl(body,'p',e.description,'cc-empty');const change=(id,on)=>act('cc_event_signup',{id:e.id,member_id:id,on:on?'1':'0'});for(const p of e.people)person(body,p,id=>change(id,false));if(editable&&!e.people.some(p=>mine(p.id)))ccBtn(body,'+ M’inscrire',()=>change(me,true),'cc-join');addMember(body,d.members.filter(m=>!e.people.some(p=>same(p.id,m.id))),id=>change(id,true));if(admin){ccBtn(body,'Modifier',()=>eventForm(e),'cc-join cc-edit-event');ccBtn(body,'Supprimer',()=>{if(confirm('Supprimer cet événement et ses inscriptions ?'))act('cc_event_delete',{id:e.id});},'cc-remove-event');}}
 const eventArea=ccEl(main,'div',null,'cc-event-area');function eventForm(e={}){eventArea.replaceChildren();const form=ccEl(eventArea,'form',null,'cc-panel cc-event-form');ccEl(form,'h3',e.id?'Modifier l’événement':'Nouvel événement');function field(label,type,value,max){const l=ccEl(form,'label',label),i=ccEl(l,type==='textarea'?'textarea':'input',null);if(type!=='textarea')i.type=type;i.value=value||'';if(max)i.maxLength=max;i.required=type!=='textarea';return i;}const title=field('Nom','text',e.title,160),from=field('Du','date',e.start||day),to=field('Au','date',e.end||day),desc=field('Description (facultative)','textarea',e.description,1000);from.min=d.today;to.min=d.today;const actions=ccEl(form,'div',null,'cc-event-actions');const b=ccEl(actions,'button','Valider','btn primary');b.type='submit';ccBtn(actions,'Annuler',()=>eventArea.replaceChildren(),'btn');form.onsubmit=x=>{x.preventDefault();act('cc_event_save',{id:e.id||'',title:title.value,start:from.value,end:to.value,description:desc.value});};title.focus();}
 if(admin){ccBtn(main,'+ Ajouter un événement',()=>eventForm(),'cc-button cc-primary');}
 const comments=ccEl(main,'section',null,'cc-panel cc-comments');ccEl(comments,'h3','Commentaires du jour');for(const c of d.comments){const row=ccEl(comments,'div',null,'cc-comment');ccEl(row,'strong',c.name);ccEl(row,'p',c.text);if(editable&&(admin||c.mine))ccBtn(row,'Retirer',()=>act('cc_comment_delete',{id:c.id}),'cc-remove-event');}if(!d.comments.length)ccEl(comments,'p','Aucun commentaire.','cc-empty');if(editable){const f=ccEl(comments,'form',null,'cc-add');const t=ccEl(f,'input',null);t.placeholder='Laisser un commentaire…';t.required=true;t.maxLength=1000;const b=ccEl(f,'button','Publier','cc-button cc-primary');b.type='submit';f.onsubmit=e=>{e.preventDefault();act('cc_comment_add',{text:t.value});};}if(phoneScroll&&phoneMedia.matches)requestAnimationFrame(()=>{if(columns.isConnected)columns.scrollLeft=phoneScroll;});ccEl(main,'p','Les inscriptions de stage validées sont synchronisées automatiquement. Les inscriptions externes sont nominatives : elles ne créent ni compte, ni facture, ni attribution automatique de chambre.','cc-footnote');
}

let directorySeq=0;
async function loadDirectory(){const root=$('#directoryRoot'),seq=++directorySeq,uid=user.id;root.replaceChildren();node('p','Chargement de l’annuaire…',root);try{const d=await api('directory_list');if(seq!==directorySeq||user?.id!==uid||tab!=='annuaire')return;renderDirectory(root,d);}catch(e){if(seq===directorySeq&&user?.id===uid&&tab==='annuaire')root.textContent=e.message;}}
function renderDirectory(root,d){root.replaceChildren();const cleanDir=v=>/^(?:n\s*\/\s*a|n\.a\.|non renseigné|non disponible|—|-)?$/i.test(String(v??'').trim())?'':String(v).trim();d={...d,members:d.members.map(m=>({...m,job:cleanDir(m.job),phone:cleanDir(m.phone),email:cleanDir(m.email),photo:cleanDir(m.photo)}))};const el=(tag,text,parent,cls)=>{const n=node(tag,text,parent);if(cls)n.className=cls;return n;};const name=m=>[m.prenom,m.nom].filter(Boolean).join(' ')||'Membre du club';const avatar=(m,parent)=>{const a=el('div',null,parent,'dir-avatar');if(m.photo){const img=el('img',null,a);img.src=m.photo;img.alt='';}else a.textContent=[m.prenom,m.nom].filter(Boolean).map(x=>x[0].toUpperCase()).join('')||'•';return a;};
 const toolbar=el('div',null,root,'dir-toolbar'),intro=el('div',null,toolbar);el('h3','Les membres du club',intro);const count=el('p','',intro,'hint');const search=el('input',null,root,'dir-search');search.type='search';search.placeholder='Rechercher un nom, un prénom, un métier…';search.setAttribute('aria-label','Rechercher dans l’annuaire');const grid=el('div',null,root,'dir-grid');const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();function list(){grid.replaceChildren();const q=norm(search.value);const rows=d.members.filter(m=>norm(name(m)+' '+m.job+' '+m.phone+' '+m.email).includes(q));count.textContent=rows.length+' profil'+(rows.length===1?'':'s');if(!rows.length)el('p',q?'Aucun membre trouvé.':'Aucun membre actif pour le moment.',grid,'dir-empty');for(const m of rows){const card=el('article',null,grid,'dir-card');avatar(m,card);el('h3',name(m),card);el('p',m.job||' ',card,'dir-job');if(m.phone){const a=el('a','☎ '+m.phone,card,'dir-phone');a.href='tel:'+String(m.phone).replace(/[^+0-9]/g,'');}else el('span','Téléphone non partagé',card,'dir-muted');if(m.email){const a=el('a','✉ '+m.email,card,'dir-phone dir-email');a.href='mailto:'+m.email;}else el('span','E-mail non partagé',card,'dir-muted');}}search.addEventListener('input',list);list();

}


async function openMyAccount(){
 const root=$('#memberAccountRoot');root.replaceChildren();const loading=node('p','Chargement…',root);loading.className='hint';
 const uid=user.id,d=await api('member_account_get');if(user?.id!==uid||tab!=='account'||!root.contains(loading))return;root.replaceChildren();
 const dialog=node('section',null,root);dialog.className='admin-surface account-page-card';
 const p=d.profile,me=d.self;let photo=p.photo||'',action='keep',processing=false;
 const photoRow=node('div',null,dialog);photoRow.className='account-photo';const preview=node('div',null,photoRow);preview.className='dir-avatar';
 const photoControls=node('div',null,photoRow);node('strong','Photo de profil',photoControls);const file=node('input',null,photoControls);file.type='file';file.accept='image/jpeg,image/png,image/webp';file.setAttribute('aria-label','Choisir une photo de profil');
 const feedback=node('p','',dialog);feedback.className='hint';feedback.setAttribute('role','status');
 function updatePhoto(){preview.replaceChildren();if(photo){const img=node('img',null,preview);img.src=photo;img.alt='';}else preview.textContent=(me.prenom?.[0]||'')+(me.nom?.[0]||'')||'•';}updatePhoto();
 file.onchange=async()=>{const f=file.files[0];if(!f)return;processing=true;try{if(f.size>15000000)throw Error('Photo limitée à 15 Mo.');const url=URL.createObjectURL(f);try{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=c.height=360;const n=Math.min(img.width,img.height);c.getContext('2d').drawImage(img,(img.width-n)/2,(img.height-n)/2,n,n,0,0,360,360);photo=c.toDataURL('image/jpeg',.78);action='replace';updatePhoto();feedback.textContent='';}finally{URL.revokeObjectURL(url);}}catch(e){feedback.textContent=e.message;}finally{processing=false;}};
 const form=node('form',null,dialog);form.className='account-form';node('h3','Informations personnelles',form);const grid=node('div',null,form);grid.className='account-fields';
 function field(parent,label,type,value,max){const l=node('label',label,parent);l.className='dir-field';const x=node('input',null,l);x.type=type;x.value=value||'';if(max)x.maxLength=max;return x;}
 const first=field(grid,'Prénom','text',me.prenom,100),last=field(grid,'Nom','text',me.nom,100),birth=field(grid,'Date de naissance','date',me.birth_date),tel=field(grid,'Téléphone','tel',me.phone,40),email=field(grid,'Adresse e-mail','email',me.email,190),job=field(grid,'Profession / activité','text',p.job,180);const dietary=field(grid,'Besoins alimentaires particuliers (facultatif)','text',me.dietary,240);
 dietary.placeholder='Sans porc, végétarien, intolérances…';
 node('small','Transmis au traiteur pour les repas confirmés, sans votre nom. Indiquez uniquement les consignes utiles en cuisine.',dietary.parentElement);
 first.required=last.required=birth.required=email.required=!me.technical;email.readOnly=!!me.technical;birth.min='1900-01-01';birth.max=new Date().toISOString().slice(0,10);
 const emailBox=node('div',null,form);emailBox.className='account-email';emailBox.hidden=true;const password=field(emailBox,'Mot de passe actuel','password','',72),code=field(emailBox,'Code de vérification reçu','text','',6);code.inputMode='numeric';node('p','Votre adresse actuelle reste active jusqu’à la vérification.',emailBox).className='hint';
 const mailStatus=node('p','',emailBox);mailStatus.className='hint';mailStatus.setAttribute('role','status');const mailActions=node('div',null,emailBox);mailActions.className='account-actions';const request=button(mailActions,'Envoyer le code',async()=>{if(!email.reportValidity()||!password.value){mailStatus.textContent='Renseignez votre mot de passe actuel.';return;}request.disabled=true;try{await api('member_email_request',{email:email.value,password:password.value});mailStatus.textContent='Code envoyé à la nouvelle adresse.';}catch(e){mailStatus.textContent=e.message;}finally{request.disabled=false;}});const verify=button(mailActions,'Valider la nouvelle adresse',async()=>{verify.disabled=true;try{const r=await api('member_email_confirm',{email:email.value,password:password.value,code:code.value});email.value=me.email=r.email;password.value=code.value='';emailBox.hidden=true;feedback.textContent='Nouvelle adresse vérifiée. Enregistrez vos autres modifications.';await session();}catch(e){mailStatus.textContent=e.message;}finally{verify.disabled=false;}});email.addEventListener('input',()=>{emailBox.hidden=email.value.trim().toLowerCase()===me.email.trim().toLowerCase();code.value='';mailStatus.textContent='';});
 function accountSwitch(parent,label,checked,description=''){
  const row=node('label',null,parent);row.className='account-switch-row';
  const input=node('input',null,row);input.type='checkbox';input.setAttribute('role','switch');input.checked=checked;
  const copy=node('span',null,row);copy.className='account-switch-copy';node('span',label,copy);
  if(description)node('small',description,copy);
  const track=node('span',null,row);track.className='account-switch-track';track.setAttribute('aria-hidden','true');
  return input;
 }
 const privacy=node('div',null,form);privacy.className='dir-privacy account-switch-group';node('h3','Visibilité dans l’annuaire',privacy);const checks={};for(const [key,label] of Object.entries({visible:'Apparaître dans l’annuaire du club',show_photo:'Partager ma photo',show_job:'Partager ma profession',show_phone:'Partager mon numéro de téléphone',show_email:'Partager mon adresse e-mail'})){checks[key]=accountSwitch(privacy,label,!!p[key]);}
 function visibility(){for(const k of ['show_photo','show_job','show_phone','show_email'])checks[k].disabled=!checks.visible.checked||me.technical;}checks.visible.disabled=!!me.technical;checks.visible.onchange=visibility;visibility();
 const actions=node('div',null,form);actions.className='account-actions';const save=node('button','Enregistrer',actions);save.type='submit';save.className='btn primary';button(actions,'Annuler',()=>activateTab('memberhome'));
 form.onsubmit=async e=>{e.preventDefault();if(processing||save.disabled)return;if(email.value.trim().toLowerCase()!==me.email.trim().toLowerCase()){emailBox.hidden=false;mailStatus.textContent="Vérifiez votre nouvelle adresse avant d’enregistrer.";password.focus();return;}save.disabled=true;try{await api('member_account_save',{prenom:first.value,nom:last.value,birth_date:birth.value,tel:tel.value,job:job.value,dietary:dietary.value,...Object.fromEntries(Object.entries(checks).map(([k,v])=>[k,v.checked?'1':'0'])),photo_action:action,photo:action==='replace'?photo:''});await session();$('#hello').textContent=isAdminUser(user)?'Administration du club':(memberFirst(user)?'Bonjour, '+memberFirst(user):'Bonjour');if(tab==='account'&&root.contains(dialog)){await openMyAccount();const status=$('#memberAccountRoot [role=status]');if(status)status.textContent='Informations enregistrées.';}}catch(e){feedback.textContent=e.message;feedback.scrollIntoView({block:'nearest'});}finally{save.disabled=false;}};
 if(user.is_superadmin&&user.is_admin){
 const box=node('section',null,root);box.className='admin-surface account-security';
 node('h3','Accès traiteur',box);node('small','Identifiant : traiteur · Connexion depuis le site ou la page dédiée.',box).className='hint';const link=node('a','Ouvrir le planning des repas',box);link.href='traiteur.html';link.target='_blank';link.rel='noopener';
 const accessState=node('p',d.catering_active?'Compte actif · Repas confirmés sur 14 jours':'Compte inactif · Créez son mot de passe pour ouvrir l’accès.',box);
 const actions=node('div',null,box);actions.className='account-actions';
 const out=node('p','',box);
 button(actions,'Créer ou renouveler le mot de passe',async()=>{
 if(!confirm('Générer un mot de passe et révoquer les anciens accès traiteur ?'))return;
 const result=await api('catering_issue');accessState.textContent='Compte actif · Repas confirmés sur 14 jours';out.textContent='Copiez ce mot de passe maintenant. Il ne sera plus affiché après avoir quitté la page.';
 const pass=node('input',null,out);pass.readOnly=true;pass.value=result.password;pass.onclick=()=>pass.select();pass.setAttribute('aria-label','Mot de passe traiteur généré');
 button(out,'Copier',async()=>{pass.select();try{await navigator.clipboard.writeText(pass.value);}catch{if(!document.execCommand('copy'))throw Error('Sélectionnez et copiez le mot de passe.');}ppqToast('Mot de passe copié');});
 
 });
 button(actions,'Désactiver',async()=>{if(confirm('Désactiver le compte traiteur ?')){await api('catering_disable');accessState.textContent='Compte inactif';out.textContent='Accès désactivé.';}});
 }
 if(memberHub){const display=node('section',null,root);display.className='admin-surface account-security';node('h3','Affichage',display);node('p','Réglage enregistré sur cet appareil.',display).className='hint';const group=node('div',null,display);group.className='dir-privacy account-switch-group';const night=accountSwitch(group,'Mode sombre',memberHub.isNight());night.onchange=()=>memberHub.setNight(night.checked);}
 const mailCard=node('section',null,root);mailCard.className='admin-surface account-security ppq-mail-prefs';
 node('h3','Notifications par e-mail',mailCard);node('p','Choisissez les notifications que vous souhaitez recevoir. Les messages indispensables à la sécurité de votre compte et à vos réservations restent actifs.',mailCard).className='hint';
 const mailForm=node('form',null,mailCard),mailChecks={};const prefs=d.mail_preferences||{};
 const clubMail=node('div',null,mailForm);clubMail.className='dir-privacy account-switch-group';node('h3','Vie du club',clubMail);
 function mailChoice(parent,key,title,description){mailChecks[key]=accountSwitch(parent,title,prefs[key]!==false);mailChecks[key].parentElement.title=description;}
 mailChoice(clubMail,'stage_open','Ouverture et réouverture des stages','Notifications liées à la publication et à l’ouverture des inscriptions.');
 mailChoice(clubMail,'stage_request','Demandes d’inscription aux stages','Notifications déclenchées par une demande de participation.');
 mailChoice(clubMail,'stage_assignment','Affectations aux stages','Notifications liées aux affectations et aux inscriptions gérées par le club.');
 if(Object.prototype.hasOwnProperty.call(prefs,'admin_new_account')){const adminMail=node('div',null,mailForm);adminMail.className='dir-privacy account-switch-group';node('h3','Administration',adminMail);mailChoice(adminMail,'admin_new_account','Nouvelles demandes de compte','Être averti lorsqu’un nouveau membre demande sa première connexion.');}
 const prefMailStatus=node('p','',mailForm);prefMailStatus.className='hint';prefMailStatus.setAttribute('role','status');const prefMailActions=node('div',null,mailForm);prefMailActions.className='account-actions';const prefMailSave=node('button','Enregistrer mes préférences',prefMailActions);prefMailSave.type='submit';prefMailSave.className='btn primary';
 mailForm.onsubmit=async e=>{e.preventDefault();prefMailSave.disabled=true;prefMailStatus.textContent='Enregistrement…';try{await api('mail_preferences_save',{preferences:JSON.stringify(Object.fromEntries(Object.entries(mailChecks).map(([k,v])=>[k,v.checked])))});prefMailStatus.textContent='Préférences enregistrées.';}catch(err){prefMailStatus.textContent=err.message;}finally{prefMailSave.disabled=false;}};
 const security=node('section',null,root);security.className='admin-surface account-security';node('h3','Modifier mon mot de passe',security);const pwForm=node('form',null,security);const pwGrid=node('div',null,pwForm);pwGrid.className='account-fields';const old=field(pwGrid,'Mot de passe actuel','password','',72),next=field(pwGrid,'Nouveau mot de passe','password','',72),again=field(pwGrid,'Confirmer le nouveau mot de passe','password','',72);old.autocomplete='current-password';next.autocomplete=again.autocomplete='new-password';old.required=next.required=again.required=true;next.minLength=again.minLength=12;const status=node('p','12 caractères minimum.',pwForm);status.className='hint';status.setAttribute('role','status');const submit=node('button','Modifier mon mot de passe',pwForm);submit.type='submit';submit.className='btn small primary';pwForm.onsubmit=async e=>{e.preventDefault();if(next.value!==again.value){status.textContent='Les mots de passe ne correspondent pas.';return;}submit.disabled=true;try{await api('password',{old:old.value,password:next.value});pwForm.reset();status.textContent='Mot de passe modifié.';await session();}catch(e){status.textContent=e.message;}finally{submit.disabled=false;}};
}

function pollEl(tag,txt,parent){const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(parent)parent.append(e);return e;}
function pollButton(parent,txt,fn,primary=false){const b=pollEl('button',txt,parent);b.type='button';b.className='btn '+(primary?'primary':'small');b.onclick=fn;return b;}
function pollDialog(title){const d=pollEl('dialog',null,document.body);d.className='poll-dialog';const top=pollEl('div',null,d);top.className='poll-top';pollEl('h3',title,top);pollButton(top,'Fermer',()=>d.close());d.addEventListener('close',()=>d.remove(),{once:true});const outside=e=>{const r=d.getBoundingClientRect();return e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);};let outsideDown=false;d.addEventListener('pointerdown',e=>{outsideDown=outside(e);});d.addEventListener('click',e=>{if(outsideDown&&outside(e))d.close();outsideDown=false;});d.showModal();return d;}
function pollField(form,label,tag='input'){const l=pollEl('label',label,form);return pollEl(tag,null,l);}
function pollDate(p){return new Date(p.end*1000).toLocaleString('fr-FR',{timeZone:'Europe/Paris',dateStyle:'medium',timeStyle:'short'});}
async function loadPolls(){const root=$('#memberPolls'),adminRoot=$('#pollAdminList');root.replaceChildren();adminRoot.replaceChildren();if(!user)return;const uid=user.id;try{const data=await api('poll_list');if(user?.id!==uid)return;root.replaceChildren();adminRoot.replaceChildren();for(const p of data.polls){const card=pollButton(root,'',()=>openPollVote(p));card.className='poll-card';pollEl('strong',p.title,card);pollEl('span',(p.closed?(p.my_vote?'Terminé · Voir ma réponse':'Terminé · Voir le sondage'):p.my_vote?'Réponse enregistrée · Modifier':'Sondage ouvert · Répondre')+' · '+pollDate(p),card);if(isAdminUser(user)){const a=pollEl('article',null,adminRoot);a.className='poll-admin-card';pollEl('h4',p.title,a);pollEl('p',(p.closed?'Terminé':'Ouvert')+' · '+p.count+' participant(s) · '+pollDate(p),a);const actions=pollEl('div',null,a);actions.className='poll-admin-actions';pollButton(actions,'Voir les réponses',()=>openPollResults(p));const editActions=pollEl('div',null,a);editActions.className='ppq-news-actions';pollButton(editActions,'Modifier',()=>openPollEditor(p));if(!p.closed)pollButton(actions,'Clôturer',async()=>{if(!confirm('Clôturer ce sondage ?'))return;try{await api('poll_close',{id:p.id});await loadPolls();}catch(e){alert(e.message);}});else pollButton(actions,'Réouvrir',()=>openPollReopen(p));pollButton(editActions,'Supprimer',async()=>{if(!confirm('Supprimer définitivement ce sondage et toutes ses réponses ?'))return;try{await api('poll_delete',{id:p.id});await loadPolls();}catch(e){alert(e.message);}}).classList.add('ppq-news-danger');}}if(!data.polls.length&&isAdminUser(user))pollEl('p','Aucun sondage publié.',adminRoot);}catch(e){pollEl('p',e.message,root);if(isAdminUser(user))pollEl('p',e.message,adminRoot);}}
function openPollReopen(p){const d=pollDialog('Réouvrir le sondage');pollEl('p',p.title,d);pollEl('p','Les réponses déjà enregistrées seront conservées.',d);const f=pollEl('form',null,d);f.className='poll-form';const end=pollField(f,'Nouvelle date et heure de clôture (heure de Paris)');end.type='datetime-local';end.required=true;const fmt=x=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(x).replace(' ','T');end.min=fmt(new Date(Date.now()+60000));end.value=fmt(new Date(Math.max(Date.now()+7*86400000,p.end*1000)));const b=pollEl('button','Réouvrir le sondage',f);b.type='submit';b.className='btn primary';const status=pollEl('p','',f);status.setAttribute('role','status');f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{await api('poll_reopen',{id:p.id,end:end.value});d.close();await loadPolls();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}};}
function openPollVote(p){const d=pollDialog(p.title);if(p.description)pollEl('p',p.description,d);pollEl('p',p.closed?'Sondage terminé':'Clôture : '+pollDate(p),d);const f=pollEl('form',null,d);f.className='poll-form';const multiple=p.multiple!==false;if(p.closed){pollEl('h4','Ma réponse',f);if(!p.my_vote){pollEl('p','Vous n’avez pas participé à ce sondage.',f);return;}const selected=p.options.filter((o,i)=>(p.my_vote.choices||[]).includes(i));if(selected.length){for(const o of selected){const l=pollEl('div',null,f);l.className='poll-choice';l.style.cssText='display:flex;align-items:center;gap:.65rem;background:var(--soft,#f2f6f8);';pollEl('span','✓',l);pollEl('span',o,l);}}else pollEl('p','Aucun choix coché.',f);if(p.my_vote.text){pollEl('h4','Réponse libre',f);const txt=pollEl('p',p.my_vote.text,f);txt.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;';}pollEl('p','Votre réponse est enregistrée. Ce sondage est clôturé et ne peut plus être modifié.',f);return;}pollEl('p',multiple?'Vous pouvez sélectionner plusieurs réponses.':'Vous pouvez sélectionner une seule réponse.',f);const checks=p.options.map((o,i)=>{const l=pollEl('label',null,f);l.className='poll-choice';const c=pollEl('input',null,l);c.type=multiple?'checkbox':'radio';c.name='poll-choice';c.checked=!!p.my_vote?.choices.includes(i);c.disabled=p.closed;pollEl('span',o,l);return c;});const t=pollField(f,'Réponse libre (facultative)','textarea');t.rows=4;t.maxLength=2000;t.value=p.my_vote?.text||'';t.disabled=p.closed;if(p.closed)return;const b=pollEl('button',p.my_vote?'Modifier ma réponse':'Enregistrer ma réponse',f);b.className='btn primary';b.type='submit';const status=pollEl('p','',f);status.setAttribute('role','status');f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{await api('poll_vote',{id:p.id,choices:JSON.stringify(checks.flatMap((c,i)=>c.checked?[i]:[])),text:t.value});d.close();await loadPolls();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}};}
function openPollResults(p){const d=pollDialog(p.title);pollEl('p',p.count+' participant(s) · '+(p.multiple!==false?'Plusieurs choix possibles':'Un seul choix possible'),d);p.options.forEach((o,i)=>{const l=pollEl('div',null,d);l.className='poll-result';pollEl('strong',o+' — '+p.totals[i]+' / '+p.count,l);const bar=pollEl('progress',null,l);bar.max=Math.max(1,p.count);bar.value=p.totals[i];});pollEl('h4','Réponses individuelles',d);for(const r of p.responses){const a=pollEl('article',null,d);a.className='poll-admin-card';pollEl('strong',r.name,a);pollEl('p',r.choices.map(i=>p.options[i]).join(' · ')||'Aucun choix coché',a);if(r.text)pollEl('p',r.text,a);}}
function openPollEditor(p=null){const locked=!!p&&(p.closed||p.count>0);const d=pollDialog(p?'Modifier le sondage':'Créer un sondage');const f=pollEl('form',null,d);f.className='poll-form';const title=pollField(f,'Question / titre');title.required=true;title.maxLength=120;const desc=pollField(f,'Informations complémentaires (facultatif)','textarea');desc.rows=3;desc.maxLength=1000;const end=pollField(f,'Date et heure de clôture (heure de Paris)');end.type='datetime-local';end.required=true;const mode=pollField(f,'Type de réponse','select');for(const [v,label] of [['single','Réponse unique'],['multiple','Réponses multiples']]){const opt=pollEl('option',label,mode);opt.value=v;}mode.value=p?.multiple===false?'single':'multiple';mode.disabled=locked;title.value=p?.title||'';desc.value=p?.description||'';if(p){const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(p.end*1000));end.value=parts.replace(' ','T');end.disabled=p.closed;}pollEl('strong','Réponses proposées',f);const rows=pollEl('div',null,f);function add(value=""){if(rows.children.length>=20)return;const row=pollEl('div',null,rows);row.className='poll-option-row';const inp=pollEl('input',null,row);inp.required=true;inp.maxLength=150;inp.placeholder='Réponse proposée';inp.value=value;inp.disabled=locked;if(!locked)pollButton(row,'×',()=>{if(rows.children.length>2)row.remove();});}(p?.options||['','']).forEach(add);if(!locked)pollButton(f,'+ Ajouter une réponse',()=>add());else pollEl('p','Les choix et le type de réponse sont verrouillés pour préserver les votes existants ou clôturés.',f);pollEl('p','Les membres pourront également ajouter une réponse libre.',f);const b=pollEl('button',p?'Enregistrer les modifications':'Publier le sondage',f);b.type='submit';b.className='btn primary';const status=pollEl('p','',f);status.setAttribute('role','status');f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{await api(p?'poll_update':'poll_create',{...(p?{id:p.id}:{}),title:title.value,description:desc.value,end:end.value,multiple:mode.value==='multiple'?'1':'0',options:JSON.stringify([...rows.querySelectorAll('input')].map(x=>x.value))});d.close();await loadPolls();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}};}



  /* 0.5.5 · Mécanique : parc par catégorie, filtres, fiches claires */
  async function mechanicsEditor(task = false, preset = "") {
    if (!user || (task && !hasRight(user, "access_mechanics"))) return;
    let machines;
    try { machines = (await api("fleet_list")).fleet.filter((m) => m.active); }
    catch (e) {
      if (!window.ppqActiveAircraft || !/Action inconnue/i.test(e.message)) { alert(e.message); return; }
      machines = [...window.ppqActiveAircraft({}), ...["Golfette","Tracteur","Treuil"].map(reg=>({reg,category:"MATERIEL",active:true}))];
    }
    const d = pollDialog(task ? "Nouvelle tâche" : "Signaler un Petit Bobo"),
      f = pollEl("form", null, d);
    if (!task) d.classList.add("petit-bobo-dialog");
    f.className = "poll-form";
    const aircraft = pollField(f, "Machine ou matériel", "select");
    aircraft.required = !task;
    pollEl("option", task ? "Sans machine particulière" : "Choisir une machine", aircraft).value = "";
    const cats = { PLANEUR: "Planeurs", TMG: "Motoplaneurs", REMORQUEUR: "Remorqueurs", MATERIEL: "Matériel au sol" };
    for (const [c, label] of Object.entries(cats)) {
      const list = machines.filter((m) => (m.category || "PLANEUR") === c);
      if (!list.length) continue;
      const g = pollEl("optgroup", null, aircraft);
      g.label = label;
      for (const m of list) pollEl("option", m.reg + (m.model && m.model !== m.reg ? " · " + m.model : ""), g).value = m.reg;
    }
    aircraft.value = preset;
    const name = pollField(f, task ? "Intitulé de la tâche" : "Intitulé du problème");
    name.required = true;
    name.maxLength = 240;
    name.placeholder = task ? "Ex. Nettoyer le hangar" : "Ex. Verrière difficile à fermer";
    const desc = pollField(f, task ? "Description de la tâche" : "Description du problème", "textarea");
    desc.required = true;
    desc.rows = 4;
    desc.maxLength = 3000;
    if (!task) pollEl("p", "Un signalement ne remplace pas les procédures de sécurité du club. En cas de doute sur la navigabilité, prévenez le responsable avant tout vol.", f).className = "hint";
    const status = pollEl("p", "", f);
    status.setAttribute("role", "status");
    const b = pollEl("button", task ? "Créer la tâche" : "Envoyer le signalement", f);
    b.className = "btn primary";
    b.type = "submit";
    f.onsubmit = async (e) => {
      e.preventDefault();
      b.disabled = true;
      try {
        await api(task ? "mechanics_task" : "mechanics_report", { title: name.value, aircraft: aircraft.value, description: desc.value });
        d.close();
        if (tab === "mechanics") await loadMechanics();
      } catch (e) { status.textContent = e.message; } finally { b.disabled = false; }
    };
    (preset ? name : aircraft).focus();
  }
  $("#mechanicsReport").onclick = () => mechanicsEditor();
  const mechAgo = (ts) => {
    const days = Math.floor((Date.now() / 1000 - ts) / 86400);
    return days <= 0 ? "aujourd’hui" : days === 1 ? "hier" : days < 31 ? "il y a " + days + " j" : new Date(ts * 1000).toLocaleDateString("fr-FR");
  };
  function mechAvailabilityDialog(reg, blocked) {
    const d = pollDialog(blocked ? "Remettre " + reg + " en service" : "Arrêter " + reg),
      f = pollEl("form", null, d);
    f.className = "poll-form";
    let reason = null;
    if (blocked) pollEl("p", blocked.reason ? "Motif de l’arrêt : " + blocked.reason : "Machine arrêtée sans motif.", f).className = "hint";
    else {
      reason = pollField(f, "Motif (facultatif)");
      reason.maxLength = 240;
      reason.placeholder = "Ex. Visite annuelle, pneu à changer…";
    }
    const status = pollEl("p", "", f);
    status.setAttribute("role", "status");
    const b = pollEl("button", blocked ? "Remettre en service" : "Arrêter la machine", f);
    b.className = "btn primary";
    b.type = "submit";
    f.onsubmit = async (e) => {
      e.preventDefault();
      b.disabled = true;
      try {
        await api("mechanics_availability", { aircraft: reg, unavailable: blocked ? "0" : "1", reason: reason?.value || "" });
        d.close();
        await loadMechanics();
      } catch (err) { status.textContent = err.message; } finally { b.disabled = false; }
    };
    reason?.focus();
  }
  function mechRenderItem(root, x, manage = false, ctx = null) {
    const a = pollEl("article", null, root);
    a.className = manage ? "mech-item" : "poll-admin-card";
    if (x.done_at) a.classList.add("is-done");
    const heading = pollEl("div", null, a);
    heading.className = "mech-item-heading";
    if (x.aircraft) {
      const chip = pollEl(ctx ? "button" : "span", x.aircraft, heading);
      chip.className = "mech-machine";
      if (ctx) { chip.type = "button"; chip.title = "Voir les éléments de " + x.aircraft; chip.onclick = () => ctx.filterMachine(x.aircraft); }
    }
    pollEl("h4", x.title || "Petit Bobo", heading);
    if (x.description) {
      const desc = pollEl("p", x.description, a);
      desc.className = "mech-desc";
    }
    if (!manage) return;
    pollEl("p", (x.reporter || "Membre") + " · " + mechAgo(x.created_at) + (x.done_at ? " · traité le " + new Date(x.done_at * 1000).toLocaleDateString("fr-FR") : ""), a).className = "hint mech-meta";
    const actions = pollEl("div", null, a);
    actions.className = "mech-item-actions";
    if (!x.done_at) {
      pollButton(actions, "Marquer comme traité", async () => {
        try { await api("mechanics_done", { id: x.id }); await loadMechanics(); } catch (e) { alert(e.message); }
      });
      if (ctx && x.kind === "report" && x.aircraft && ctx.fleet.includes(x.aircraft) && !ctx.unavailable[x.aircraft])
        pollButton(actions, "Arrêter " + x.aircraft, () => mechAvailabilityDialog(x.aircraft, null));
    }
    const del = pollButton(actions, "Supprimer", async () => {
      if (!confirm("Supprimer définitivement cet élément ? Cette action est irréversible.")) return;
      del.disabled = true;
      try { await api("mechanics_delete", { id: x.id }); await loadMechanics(); } catch (e) { del.disabled = false; alert(e.message); }
    });
    del.classList.add("mech-delete");
  }
  let mechFilter = { state: "all", q: "", machine: "" };
  async function loadMechanics() {
    const root = $("#mechanicsRoot"), uid = user?.id;
    if (!hasRight(user, "access_mechanics")) { root.replaceChildren(); return; }
    if (!root.children.length) pollEl("p", "Chargement…", root);
    try {
      const data = await api("mechanics_list");
      if (user?.id !== uid || tab !== "mechanics") return;
      root.replaceChildren();
      root.classList.add("mech-v2");
      const unavailable = data.unavailable || {};
      const machines = (window.ppqActiveAircraft?.(data)||data.fleet||[]).filter((m) => m.active && m.category !== "MATERIEL");
      const fleet = machines.map((m) => m.reg);
      const open = data.items.filter((x) => !x.done_at);
      const openBy = (reg) => open.filter((x) => x.aircraft === reg && x.kind === "report").length;
      const ctx = { fleet, unavailable, filterMachine: (reg) => { mechFilter.machine = mechFilter.machine === reg ? "" : reg; paintLists(); lists.scrollIntoView({ block: "start", behavior: "smooth" }); } };
      /* Parc */
      const park = pollEl("section", null, root);
      park.className = "admin-surface mech-section mech-fleet";
      const head = pollEl("div", null, park);
      head.className = "mech-section-head";
      const title = pollEl("div", null, head);
      pollEl("h3", "Disponibilité des machines", title);
      const nb = fleet.filter((r) => unavailable[r]).length;
      pollEl("p", fleet.length - nb + " en service · " + nb + " arrêtée" + (nb > 1 ? "s" : ""), title).className = "hint";
      const tools = pollEl("div", null, head);
      tools.className = "mech-tools";
      const search = pollEl("input", null, tools);
      search.type = "search";
      search.placeholder = "Rechercher une machine";
      search.setAttribute("aria-label", "Rechercher une machine");
      search.className = "mech-search";
      search.value = mechFilter.q;
      if (isAdminUser(user) && Array.isArray(data.fleet)) pollButton(tools, "Gérer le parc", () => openFleetManager(root, data.fleet));
      const kpis = pollEl("div", null, park);
      kpis.className = "member-dashboard mech-kpis";
      const states = [["all", "Machines", fleet.length], ["ok", "En service", fleet.length - nb], ["off", "Arrêtées", nb], ["bobo", "Avec un bobo ouvert", fleet.filter((r) => openBy(r)).length]];
      for (const [key, label, n] of states) {
        const k = pollEl("button", null, kpis);
        k.type = "button";
        k.className = "admin-kpi member-filter-kpi";
        k.dataset.state = key;
        k.setAttribute("aria-pressed", String(mechFilter.state === key));
        pollEl("b", String(n), k);
        pollEl("span", label, k);
        k.onclick = () => { mechFilter.state = mechFilter.state === key ? "all" : key; paintFleet(); };
      }
      const groups = pollEl("div", null, park);
      groups.className = "mech-groups";
      const cats = [["PLANEUR", "Planeurs"], ["TMG", "Motoplaneurs"], ["REMORQUEUR", "Remorqueurs"]];
      const paintFleet = () => {
        for (const k of kpis.children) k.setAttribute("aria-pressed", String(mechFilter.state === k.dataset.state));
        groups.replaceChildren();
        const q = mechFilter.q.trim().toUpperCase();
        let shown = 0;
        for (const [c, label] of [...cats, ["", "Autres"]]) {
          const list = machines.filter((m) => (c ? m.category === c : !cats.some(([k]) => k === m.category))).filter((m) => {
            const off = !!unavailable[m.reg];
            if (mechFilter.state === "ok" && off) return false;
            if (mechFilter.state === "off" && !off) return false;
            if (mechFilter.state === "bobo" && !openBy(m.reg)) return false;
            return !q || (m.reg + " " + (m.model || "")).toUpperCase().includes(q);
          });
          if (!list.length) continue;
          shown += list.length;
          const g = pollEl("div", null, groups);
          g.dataset.category=c||"OTHER";
          pollEl("h4", label, g).className = "mech-group-title";
          const grid = pollEl("div", null, g);
          grid.className = "mech-fleet-grid";
          for (const m of list) {
            const blocked = unavailable[m.reg], row = pollEl("article", null, grid);
            row.className = "mech-availability-row";
            row.dataset.reg = m.reg;
            row.dataset.blocked = String(!!blocked);
            const top = pollEl("div", null, row);
            top.className = "mech-row-top";
            pollEl("strong", m.reg, top);
            const st = pollEl("span", blocked ? "Arrêtée" : "En service", top);
            st.className = "status-pill " + (blocked ? "wait mech-off" : "good");
            const line = pollEl("div", null, row);
            line.className = "mech-row-line";
            const info = pollEl("small", null, line);
            info.className = "hint";
            info.textContent = (m.model || "Type à renseigner") + (blocked?.reason ? " · " + blocked.reason : "");
            if (blocked?.reason) info.title = blocked.reason;
            const n = openBy(m.reg);
            if (n) {
              const link = pollEl("button", n + " bobo" + (n > 1 ? "s" : ""), line);
              link.type = "button";
              link.className = "mech-bobo-link";
              link.title = "Voir les bobos ouverts de " + m.reg;
              link.onclick = () => ctx.filterMachine(m.reg);
            }
            const acts = line;
            pollButton(acts, blocked ? "Remettre en service" : "Arrêter", () => mechAvailabilityDialog(m.reg, blocked)).classList.add("mech-row-btn");
          }
        }
        if (!shown) pollEl("p", "Aucune machine ne correspond.", groups).className = "hint";
      };
      search.oninput = () => { mechFilter.q = search.value; paintFleet(); };
      paintFleet();
      /* Bobos et tâches */
      const lists = pollEl("div", null, root);
      lists.className = "mech-lists";
      const paintLists = () => {
        lists.replaceChildren();
        for (const [kind, title] of [["report", "Petits Bobos"], ["task", "Tâches à faire"]]) {
          const section = pollEl("section", null, lists);
          section.className = "admin-surface mech-section";
          const mine = data.items.filter((x) => x.kind === kind && (!mechFilter.machine || x.aircraft === mechFilter.machine));
          const active = mine.filter((x) => !x.done_at).sort((a, b) => b.created_at - a.created_at);
          const done = mine.filter((x) => x.done_at).sort((a, b) => b.done_at - a.done_at);
          const h = pollEl("div", null, section);
          h.className = "mech-section-head";
          const label = pollEl("div", null, h);
          pollEl("h3", title, label);
          pollEl("p", active.length ? active.length + " à traiter" : "Rien à traiter", label).className = "hint";
          pollButton(h, kind === "task" ? "+ Créer une tâche" : "+ Signaler un bobo", () => mechanicsEditor(kind === "task", mechFilter.machine), true);
          if (mechFilter.machine) {
            const chip = pollEl("button", "Machine : " + mechFilter.machine + " ×", section);
            chip.type = "button";
            chip.className = "mech-filter-chip";
            chip.title = "Retirer le filtre";
            chip.onclick = () => ctx.filterMachine(mechFilter.machine);
          }
          const list = pollEl("div", null, section);
          list.className = "mech-scroll";
          if (!active.length) pollEl("p", kind === "task" ? "Aucune tâche en attente." : "Aucun problème signalé.", list).className = "hint mech-empty";
          active.forEach((x) => mechRenderItem(list, x, true, ctx));
          const archives = pollEl("details", null, section);
          archives.className = "mech-archives";
          pollEl("summary", "Traités (" + done.length + ")", archives);
          const archiveList = pollEl("div", null, archives);
          archiveList.className = "mech-scroll mech-scroll-archive";
          if (!done.length) pollEl("p", "Aucun élément traité.", archiveList).className = "hint";
          done.forEach((x) => mechRenderItem(archiveList, x, true, ctx));
        }
      };
      paintLists();
      if (memberRoute()?.view === "fleet" && isAdminUser(user) && Array.isArray(data.fleet)) openFleetManager(root, data.fleet);
    } catch (e) {
      root.replaceChildren();
      pollEl("p", e.message, root);
    }
  }


window.ppqMechanicsBrief=async root=>{root.replaceChildren();pollEl('p','Chargement…',root);try{const data=await api('mechanics_brief');if(!root.isConnected)return;root.replaceChildren();for(const [kind,title] of [['report','Petits Bobos non traités'],['task','Tâches à faire']]){const section=pollEl('article',null,root);section.className='wxcard';pollEl('h3',title,section);const rows=data.items.filter(x=>x.kind===kind);if(!rows.length)pollEl('p','Aucun élément en cours.',section);rows.forEach(x=>mechRenderItem(section,x));}}catch(e){root.replaceChildren();pollEl('p','Impossible de charger les informations mécaniques : '+e.message,root);}};

$('#pollCreate').onclick=()=>openPollEditor();

// Club totals count tow-aircraft time, not an additional glider flight.
function flightLogTowSummary(gliderRows){
 const entries=[];let missing=0,centiemes=0;
 for(const r of gliderRows){
  if(r.aircraft==='F-GPPQ'||r.launch!=='Remorqué')continue;
  const n=r.hundredths;
  if(n==null||n===''||!/^\d+$/.test(String(n))){missing++;continue}
  const c=Number(n);centiemes+=c;entries.push({date:r.date,minutes:c*0.6});
 }
 return {entries,centiemes,minutes:centiemes*0.6,missing};
}
// Types whose pilot_id is the pilot in command, the instructor included (same list as ppqPicTypes in api.php).
const FLIGHT_PIC_TYPES=['Solo','Instruction','VI','VI perso','À deux','Vol cadeau','Vol d’essai'];
// Second pilot of a shared flight: listed as « Co-pilote », never added to flight hours.
function flightLogIsCopilot(r,id){
 return !!Number(id)&&r.type==='À deux'&&String(r.second_id)===String(id)&&String(r.pilot_id)!==String(id);
}
// Paris local time to UTC, as expected in an aeroplane logbook (AMC1 FCL.050).
function flightLogUtc(date,time){
 const t=Date.parse(date+'T'+String(time||'').slice(0,5)+':00Z');if(!Number.isFinite(t))return '';
 const paris=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',dateStyle:'short',timeStyle:'medium'}).format(t);
 return new Date(2*t-Date.parse(paris.replace(' ','T')+'Z')).toISOString().slice(11,16);
}
async function loadFlightLog(){
 const root=$('#flightLogRoot'),uid=user?.id;flightStatsClose=null;flightMachineClose=null;root.replaceChildren();if(!tabAllowed(user,'flightlog'))return;pollEl('p','Chargement…',root);const data=await api('flight_log');if(user?.id!==uid||tab!=='flightlog')return;root.replaceChildren();
 const towRegs=new Set(['F-GPPQ',...data.rows.filter(r=>r.launch==='Remorqué'&&r.tow_aircraft).map(r=>r.tow_aircraft)]);const tmgRegs=new Set(data.tmg||['F-CHCB']);const el=pollEl,tabs=el('div',null,root),filters=el('div',null,root);tabs.className='log-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Carnet');filters.className='log-filters';const field=(label)=>{const l=el('label',label,filters);return el('select',null,l)};const person=field('Membre'),mode=field('Carnet'),machine=field('Machine'),year=field('Année');const opt=(s,v,t)=>{el('option',t,s).value=String(v)};if(data.all)opt(person,'','Tous les membres');const names=new Map((data.members||[]).map(m=>[String(m.id),m.name]));if(data.all)for(const r of data.rows)for(const k of ['pilot','second','operator'])if(r[k+'_id']&&r[k+'_name'])names.set(String(r[k+'_id']),r[k+'_name']);if(data.all&&!names.has(String(uid)))names.set(String(uid),memberLabel(user)||'Mon carnet');[...names].sort((a,b)=>a[1].localeCompare(b[1],'fr')).forEach(([id,n])=>opt(person,id,n));if(!data.all){if(!names.has(String(uid)))opt(person,uid,'Mon carnet');person.value=String(uid);person.disabled=true;person.parentElement.hidden=true;}opt(mode,'glider','Planeur');function updateMode(){const id=data.all?person.value:String(uid);const allowed=!!id&&((id===String(uid)?data.can_air:data.members.some(m=>String(m.id)===id&&m.roles.includes('remorqueur')))||data.rows.some(r=>towRegs.has(r.aircraft)&&['pilot_id','second_id'].some(k=>String(r[k])===id)));const old=mode.value;mode.replaceChildren();opt(mode,'glider','Planeur');opt(mode,'tmg','TMG');if(allowed)opt(mode,'airplane','Avion');mode.value=old==='tmg'||allowed&&old==='airplane'?old:'glider';mode.parentElement.hidden=true;drawTabs();}function drawTabs(){tabs.replaceChildren();for(const o of mode.options){const b=pollButton(tabs,o.text,()=>{mode.value=o.value;mode.onchange();});b.classList.toggle('primary',o.selected);b.setAttribute('aria-pressed',String(o.selected));}}updateMode();opt(year,'','Toutes les années');[...new Set(data.rows.map(r=>r.date.slice(0,4)))].sort().reverse().forEach(x=>opt(year,x,x));if([...year.options].some(o=>o.value===data.today.slice(0,4)))year.value=data.today.slice(0,4);
 const stats=el('div',null,root);stats.className='log-stats'+(data.all?' log-admin-stats':'');const rec=el('details',null,root);rec.className='log-recency';rec.open=true;el('summary','Expérience récente',rec);const recbody=el('div',null,rec);const listTitle=el('h3','Historique des vols',root);listTitle.className='log-section-title';const wrap=el('div',null,root);wrap.className='log-table';const pager=el('div',null,root);pager.className='log-pager';const fmt=m=>{m=Math.round(m);return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};const hm=s=>String(s||'').slice(0,5);const minutes=r=>{const t=s=>{const p=s.split(':').map(Number);return p[0]*60+p[1]};return Math.max(0,t(r.arrival)-t(r.departure))};const fr=d=>d.split('-').reverse().join('/');const crew=r=>[r.pilot_name,r.second_name||r.passenger].filter(Boolean).join(' / ');const tow=r=>!towRegs.has(r.aircraft)&&r.launch==='Remorqué'&&Number(r.operator_id)>0;const cents=r=>r.hundredths!==''&&r.hundredths!=null&&/^\d+$/.test(String(r.hundredths))?Number(r.hundredths):null;const centsTime=n=>fmt(n*0.6);const holder=()=>data.all?person.value:String(uid);const direct=r=>towRegs.has(r.aircraft);const duration=r=>air()&&!direct(r)?towMinutes.get(r)??(cents(r)??0)*0.6:minutes(r);
 // A « Remorquage » flight of the aeroplane is already counted when the gliders towed that day by the same pilot have their centièmes.
 const towCounted=r=>r.type==='Remorquage'&&data.rows.some(x=>tow(x)&&cents(x)!==null&&x.date===r.date&&(x.tow_aircraft||'F-GPPQ')===r.aircraft&&String(x.operator_id)===String(r.pilot_id));
 // Rows of one logbook (planeur, TMG or avion), for one member or for the whole club.
 const inMode=(r,id)=>{const aboard=!id||['pilot_id','second_id'].some(k=>String(r[k])===id);if(air())return tow(r)&&(!id||String(r.operator_id)===id)||!!id&&direct(r)&&aboard&&!towCounted(r);return !direct(r)&&tmgRegs.has(r.aircraft)===(mode.value==='tmg')&&aboard;};
 const copilot=r=>!(air()&&!direct(r))&&flightLogIsCopilot(r,holder());const counted=rs=>rs.filter(r=>!copilot(r));const air=()=>mode.value==='airplane';const clubView=()=>data.all&&!person.value&&!machine.value&&mode.value==='glider';const clubTow=()=>clubView()?flightLogTowSummary(current):{entries:[],minutes:0,missing:0};let current=[],lines=[],page=0,ownButton=null;const size=20;let heads=[];let cumul=new Map(),towMinutes=new Map();
 // Winch and aerotow flights start and end at Puivert unless another airfield is recorded.
 const airfields=r=>{const home=['Treuil','Remorqué'].includes(r.launch),from=r.departure_airfield||(home?'LFNW':'');return [from,r.arrival_airfield||(home?from:'')];};
 // Aerotows of one day with the same aircraft and airfield make a single logbook line.
 const towKey=r=>[r.date,r.tow_aircraft||'F-GPPQ',airfields(r)[0]].join('|');
 const towGroups=rows=>{const map=new Map();for(const r of rows)if(!direct(r)){const k=towKey(r);if(!map.has(k))map.set(k,[]);map.get(k).unshift(r);}return map;};
 const centsSum=rs=>rs.reduce((n,r)=>n+(cents(r)??0),0);
 function logLines(rows){if(!air())return rows.map(r=>({r,rows:[r]}));const groups=towGroups(rows),lines=[];for(const r of rows){if(direct(r)){lines.push({r,rows:[r]});continue;}const k=towKey(r),g=groups.get(k);if(g){groups.delete(k);lines.push({r:g[0],rows:g});}}return lines;}
 function towEnd(rs){if(rs.some(r=>cents(r)===null))return '';const end=Math.max(...rs.map(r=>{const p=r.departure.split(':').map(Number);return Math.round(p[0]*60+p[1]+cents(r)*0.6);}));return end<1440?String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0'):'';}
 function legalHeads(){return air()?['Date','Immat.','Type','Commandant de bord','Départ (UTC)','Arrivée (UTC)','Centièmes','Temps de vol','Atterr.','Fonction','Observations']:['Date','Immat.','Type','Commandant de bord','Départ','Arrivée','Lancement','Temps de vol','Fonction','Observations'];}
 // Items listed by AMC1 SFCL.050 (planeur, TMG) and AMC1 FCL.050 (avion). Unknown data stays « — », never guessed.
 function legalCells({r,rows}){
  const id=holder(),towing=air()&&!direct(r),reg=towing?r.tow_aircraft||'F-GPPQ':r.aircraft,pilot=towing||String(r.pilot_id)===id,none='—';
  const role=pilot?'CDB':['Instruction','DC'].includes(r.type)?'DC':copilot(r)?'Co-pilote':none;
  const [fromField,toField]=airfields(r),place=(field,time)=>(field||none)+' · '+((air()?flightLogUtc(r.date,time):hm(time))||none);
  const model=data.models?.[reg]||none,pic=(towing?r.operator_name:r.pilot_name)||none,known=rows.filter(r=>cents(r)!==null),time=towing&&!known.length?'Non renseigné':fmt(towing?centsSum(rows)*0.6:duration(r)),missing=rows.length-known.length;
  const other=pilot?r.second_name||r.passenger:'';
  const notes=[towing?'Remorquage'+(missing?' · '+missing+' sans centièmes':''):r.type==='VI'?'Vol découverte':r.type===role?'':r.type,!towing&&other?'avec '+other:'',towing?'':r.remarks].filter(Boolean).join(' · ');
  const from=place(fromField,r.departure),to=place(toField,towing?towEnd(rows):r.arrival);
  return air()?[fr(r.date),reg,model,pic,from,to,towing&&known.length?String(centsSum(rows)):none,time,towing?String(rows.length):none,role,notes]:[fr(r.date),reg,model,pic,from,to,r.launch,time,role,notes];
 }
 function cumulate(){cumul=new Map();towMinutes=new Map();const id=holder();if(!id)return;
  // Each day is rounded to the nearest minute, so totals always equal the sum of the lines.
  if(air())for(const g of towGroups(data.rows.filter(r=>inMode(r,id))).values()){const c=centsSum(g),day=Math.round(c*0.6);for(const r of g)towMinutes.set(r,c?(cents(r)??0)*day/c:0);}
  let total=0;for(const r of data.rows.filter(r=>inMode(r,id)).sort((a,b)=>(a.date+a.departure).localeCompare(b.date+b.departure))){if(!copilot(r))total+=duration(r);cumul.set(r,total);}}
 // Aerotows of the day, opened and closed by clicking the logbook line.
 function towDetail(line,entry,edit){
  const row=document.createElement('tr'),cell=el('td',null,row);row.className='log-tow-detail';row.hidden=true;cell.colSpan=heads.length;line.after(row);
  for(const r of entry.rows){const item=el(edit?'button':'div',flightLogUtc(r.date,r.departure)+' · '+r.aircraft+' · '+(cents(r)===null?'centièmes non renseignés':cents(r)+' centièmes'),cell);if(edit){item.type='button';item.className='btn small';item.title='Modifier ce vol';item.onclick=()=>edit(r);}}
  line.classList.add('log-tow');line.tabIndex=0;line.title='Voir les remorquages du jour';line.setAttribute('aria-expanded','false');
  const toggle=()=>{row.hidden=!row.hidden;line.setAttribute('aria-expanded',String(!row.hidden));};line.onclick=toggle;line.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}};
 }
 // Running total at the foot of each page, counting every earlier flight recorded on the site.
 const totalText=shown=>{const rows=shown.flatMap(x=>x.rows);return 'Total cumulé au '+fr(rows.reduce((d,r)=>r.date>d?r.date:d,''))+' (vols du site) : '+fmt(Math.max(0,...rows.map(r=>cumul.get(r)||0)));};
 const rowCells=line=>holder()?legalCells(line):cells(line.r,'');
 function cells(r,who){return [fr(r.date),r.aircraft,flightLogIsCopilot(r,who)?'Co-pilote':r.type==='VI'?'Vol découverte':r.type,crew(r),r.launch,hm(r.departure),hm(r.arrival),fmt(minutes(r))]}
 function stat(label,value,note){const c=el('div',null,stats);el('small',label,c);el('strong',value,c);if(note)el('span',note,c);if((!data.all||user?.is_superadmin&&!air())&&label==='Temps sur la période'){c.dataset.flightlogStatsTrigger='1';c.tabIndex=0;c.setAttribute('role','button');c.onclick=openDashboard;c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDashboard()}};}}
 function openDashboard(){if((data.all&&(!user?.is_superadmin||air()))||tab!=='flightlog')return;const personal=!data.all,personalAir=personal&&air(),ownRows=()=>data.rows.filter(r=>inMode(r,String(uid)));const machineOf=r=>personalAir&&!direct(r)?(r.tow_aircraft||'F-GPPQ'):r.aircraft,towed=r=>direct(r)?'Hors remorquage':r.aircraft;const ownRowsSet=new Set(personal?ownRows():[]);const surface=root.closest('.admin-surface');if(!surface)return;const old=root.querySelector('#flightLogStatsPage');if(old)old.remove();const requested=memberRoute()?.view==='machine'?memberRoute().id:null;if(!requested)memberRouteWrite('flightlog',{view:'stats'});const children=[...root.children];const states=children.map(n=>n.hidden);children.forEach(n=>n.hidden=true);const panel=el('section',null,root);panel.id='flightLogStatsPage';const top=el('div',null,panel);top.className='stats-topbar';flightStatsClose=()=>{flightMachineClose?.();flightStatsClose=null;panel.remove();children.forEach((n,i)=>n.hidden=states[i]);};pollButton(top,'← Retour au carnet de vol',()=>memberBack('flightlog',{},()=>{memberRouteWrite('flightlog');flightStatsClose?.();}));el('small',[year.value||'Toutes les années',person.value?person.options[person.selectedIndex].text:'Tous les membres',machine.value||'Toutes les machines'].join(' · '),top);const hero=el('div',null,panel);hero.className='stats-hero';el('small','ACTIVITÉ AÉRIENNE · LFNW',hero);el('h2',personal?'Mes statistiques de vol':'Statistiques de vol',hero);el('p',personal?('Vos vols correspondant aux filtres du carnet.'): 'Analyse de tous les vols correspondant aux filtres du carnet.',hero);if(current.some(copilot))el('p','Les vols en co-pilote ne sont pas comptés.',hero);const rows=counted(personal?current.filter(r=>ownRowsSet.has(r)):current),towHours=clubTow();const gliderTotal=rows.reduce((n,r)=>n+duration(r),0),total=gliderTotal+towHours.minutes;const days=new Set(rows.map(r=>r.date)).size;const longest=rows.reduce((a,r)=>!a||duration(r)>duration(a)?r:a,null);const kpis=el('div',null,panel);kpis.className='stats-kpis';for(const [label,value,detail] of [['Heures de vol',fmt(total),rows.length+' vols'+(clubView()?' · dont '+fmt(towHours.minutes)+' remorqueur':'')],['Durée moyenne',fmt(rows.length?Math.round(gliderTotal/rows.length):0),'Par vol'],['Jours de vol',String(days),'Journées actives'],['Vol le plus long',longest?fmt(duration(longest)):'—',longest?machineOf(longest)+' · '+fr(longest.date):'Aucun vol']]){const card=el('article',null,kpis);el('small',label,card);el('strong',value,card);el('small',detail,card)}const grid=el('div',null,panel);grid.className='stats-grid';function section(title,wide=false){const a=el('article',null,grid);a.className='stats-panel'+(wide?' stats-wide':'');el('h3',title,a);return a}function groups(key){const map=new Map();for(const r of rows){const k=key(r)||'Non renseigné';const x=map.get(k)||{label:k,count:0,value:0};x.count++;x.value+=duration(r);map.set(k,x)}return [...map.values()]}
 function machineLink(node,reg){node.href=memberRouteHash('flightlog',{view:'machine',id:reg});node.setAttribute('aria-label','Voir tous les vols de '+reg);node.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();e.stopPropagation();openMachine(reg);});return node;}function bars(parent,items,machineLinks=false){if(!items.length){el('p','Aucun vol',parent);return}const list=el('div',null,parent);list.className='stats-bars';const max=Math.max(1,...items.map(x=>x.value));for(const x of items.sort((a,b)=>b.value-a.value)){const line=el(machineLinks?'a':'div',null,list);line.className='stats-bar-row'+(machineLinks?' stats-machine-link':'');if(machineLinks)machineLink(line,x.reg||x.label);el('strong',x.label,line);const track=el('span',null,line);track.className='stats-bar-track';const fill=el('span',null,track);fill.className='stats-bar-fill';fill.style.width=(100*x.value/max)+'%';el('span',fmt(x.value)+(x.hoursOnly?'':' · '+x.count),line).className='stats-bar-value'}}
 const monthPanel=section('Activité mensuelle · heures de vol',true);const monthMap=new Map(groups(r=>r.date.slice(0,7)).map(x=>[x.label,x]));for(const r of towHours.entries){const k=r.date.slice(0,7),x=monthMap.get(k)||{label:k,count:0,value:0};x.value+=r.minutes;monthMap.set(k,x)}const monthData=[...monthMap.values()];let months=monthData.map(x=>x.label).sort();if(year.value)months=Array.from({length:12},(_,i)=>year.value+'-'+String(i+1).padStart(2,'0'));const maxMonth=Math.max(1,...monthData.map(x=>x.value));const chart=el('div',null,monthPanel);chart.className='stats-months';for(const key of months){const x=monthMap.get(key)||{value:0,count:0};const bar=el('div',null,chart);bar.className='stats-month';el('b',fmt(x.value),bar);const track=el('div',null,bar);track.className='stats-month-track';const fill=el('div',null,track);fill.className='stats-month-fill';fill.style.height=(100*x.value/maxMonth)+'%';track.title=x.count+' vols';el('span',key.slice(5)+'/'+key.slice(2,4),bar)}if(!months.length)el('p','Aucune activité',monthPanel);
 const machineHours=groups(machineOf),typeHours=groups(r=>personalAir?towed(r):r.type==='VI'?'Vol découverte':r.type);if(clubView()){const byTow=new Map();for(const r of rows.filter(r=>r.launch==='Remorqué'&&r.aircraft!=='F-GPPQ')){const reg=r.tow_aircraft||'F-GPPQ';if(!byTow.has(reg))byTow.set(reg,[]);byTow.get(reg).push(r);}for(const reg of towRegs)if(data.rows.some(r=>r.aircraft===reg)&&!byTow.has(reg))byTow.set(reg,[]);for(const [reg,records] of byTow){const t=flightLogTowSummary(records);const found=machineHours.find(m=>m.label===reg);if(found){found.reg=reg;found.value+=t.minutes;}else machineHours.push({label:reg+' · Remorqueur',reg,value:t.minutes,hoursOnly:true});}if(towHours.entries.length||towHours.missing)typeHours.push({label:'Remorquage (avion)',value:towHours.minutes,hoursOnly:true});}bars(section('Heures de vol par machine'),machineHours,true);bars(section(personalAir?'Heures par planeur remorqué':'Heures par type de vol'),typeHours);const launchPanel=section(personalAir?'Planeurs remorqués':'Modes de lancement');const launches=groups(r=>personalAir?towed(r):r.launch).sort((a,b)=>b.count-a.count);const colors=['#176a9c','#18a58e','#e6b34b','#8b79c5','#a5b6c2'];const layout=el('div',null,launchPanel);layout.className='stats-donut-layout';const donut=el('div',null,layout);donut.className='stats-donut';let at=0;const segments=launches.map((x,i)=>{const start=at;at+=100*x.count/(rows.length||1);return colors[i%colors.length]+' '+start+'% '+at+'%'});donut.style.background=segments.length?'conic-gradient('+segments.join(',')+')':'#e8f0f6';const center=el('div',String(rows.length)+' vols',donut);center.className='stats-donut-center';const legend=el('div',null,layout);legend.className='stats-legend';launches.forEach((x,i)=>{const line=el('div',null,legend);el('i',null,line).style.background=colors[i%colors.length];el('span',x.label,line);el('b',x.count+' · '+Math.round(100*x.count/rows.length)+' %',line)});const topDays=section('Journées les plus actives');bars(topDays,groups(r=>r.date).sort((a,b)=>b.value-a.value).slice(0,5).map(x=>({...x,label:fr(x.label)})));const topFlights=section('Les 5 vols les plus longs',true);const list=el('div',null,topFlights);list.className='stats-list';for(const r of rows.slice().sort((a,b)=>duration(b)-duration(a)).slice(0,5)){const line=el('div',null,list);const info=el('span',fr(r.date)+' · ',line);machineLink(el('a',machineOf(r),info),machineOf(r)).className='stats-machine-text-link';info.append(document.createTextNode(' · '+(personal?(personalAir?towed(r):r.type):crew(r)||'Équipage non renseigné')));el('strong',fmt(duration(r)),line)}if(!personal){const peopleHead=section('Activité des membres',true);el('p','Classements sur la période et les filtres sélectionnés. Les fonctions sont déterminées par les affectations enregistrées sur chaque vol.',peopleHead).className='hint';}
 function memberRanks(kind){const map=new Map();for(const r of rows){let ids=[];if(kind==='pilot')ids=[r.pilot_id,r.second_id&&r.type==='Instruction'?r.second_id:0];if(kind==='instructor'&&r.type==='Instruction')ids=[r.pilot_id];if(kind==='tow'&&r.launch==='Remorqué')ids=[r.operator_id];if(kind==='winch'&&r.launch==='Treuil')ids=[r.operator_id];for(const id of new Set(ids.map(Number).filter(x=>x>0))){const label=names.get(String(id))||'Membre '+id;const x=map.get(id)||{label,count:0,value:0,missing:0};x.count++;if(kind==='tow'){const c=cents(r);if(c===null)x.missing++;else x.value+=c;}else if(kind==='winch')x.value++;else x.value+=minutes(r);map.set(id,x);}}return [...map.values()].sort((a,b)=>b.value-a.value||b.count-a.count||a.label.localeCompare(b.label,'fr'));}
 function ranking(title,kind){const a=section(title),items=memberRanks(kind);if(!items.length){el('p','Aucune activité attribuée.',a).className='hint';return;}const list=el('div',null,a);list.className='stats-member-ranking';const max=Math.max(1,...items.map(x=>x.value));items.forEach((x,i)=>{const line=el('div',null,list);line.className='stats-rank-row';el('span',String(i+1),line).className='stats-rank-number';const info=el('div',null,line);el('strong',x.label,info);const track=el('div',null,info);track.className='stats-bar-track';const fill=el('div',null,track);fill.className='stats-bar-fill';fill.style.width=(100*x.value/max)+'%';const val=el('div',null,line);val.className='stats-rank-value';el('strong',kind==='tow'?centsTime(x.value):kind==='winch'?x.count+' lancements':fmt(x.value),val);if(kind!=='winch')el('small',x.count+(kind==='tow'?' remorqués':' vols')+(x.missing?' · '+x.missing+' sans durée':''),val);});}
 function openMachine(reg,write=true){
  if((data.all&&!user?.is_superadmin)||tab!=='flightlog')return;
  const scope=personal?ownRows():data.rows;const towing=scope.filter(r=>!towRegs.has(r.aircraft)&&r.launch==='Remorqué'&&(r.tow_aircraft||'F-GPPQ')===reg);const isTow=personal?personalAir:towRegs.has(reg)||towing.length>0;
  // The detailed history contains all years, regardless of the overview filters.
  const source=isTow?towing:scope.filter(r=>r.aircraft===reg);const directFlights=isTow?scope.filter(r=>r.aircraft===reg):[];
  if((personal||!isTow)&&!source.length&&!directFlights.length)return;
  flightMachineClose?.();if(write)memberRouteWrite('flightlog',{view:'machine',id:reg});
  panel.hidden=true;
  const detail=el('section',null,root);detail.id='flightLogMachinePage';detail.className='stats-machine-page';
  flightMachineClose=()=>{flightMachineClose=null;detail.remove();panel.hidden=false;};
  const back=pollButton(detail,'← Retour aux statistiques',()=>memberBack('flightlog',{view:'stats'},()=>{memberRouteWrite('flightlog',{view:'stats'});flightMachineClose?.()}));back.classList.add('stats-machine-back');
  const head=el('div',null,detail);head.className='admin-heading';el('p',isTow?'Activité aérienne · Remorqueur':'Activité aérienne · Machine',head).className='eyebrow';el('h2',reg,head);el('p',isTow?'Historique des remorquages.':personal?'Vos vols sur cette machine, toutes années confondues.':'Historique complet des vols de cette machine.',head).className='hint';
  const filters=el('div',null,detail);filters.className='log-filters stats-machine-filters';const label=el('label','Année',filters),byYear=el('select',null,label);opt(byYear,'','Toutes les années');[...new Set([...source,...directFlights].map(r=>r.date.slice(0,4)))].sort().reverse().forEach(x=>opt(byYear,x,x));
  const summary=el('div',null,detail);summary.className='log-stats log-admin-stats';const title=el('h3',isTow?'Remorquages':'Vols de la machine',detail);title.className='log-section-title';
  const tableHost=el('div',null,detail);tableHost.className='log-table';const pages=el('div',null,detail);pages.className='log-pager';const directHost=el('div',null,detail);directHost.className='log-table';
  let p=0;const limit=25;
  function show(){
   const items=source.filter(r=>!byYear.value||r.date.startsWith(byYear.value));
   const totals=isTow?(personal?{...flightLogTowSummary(items),minutes:items.reduce((n,r)=>n+duration(r),0)}:flightLogTowSummary(items)):{minutes:(personal?counted(items):items).reduce((n,r)=>n+minutes(r),0),missing:0};
   summary.replaceChildren();for(const [label,value,note] of [[isTow?'Remorquages':'Vols',String(items.length),''],['Heures de vol',fmt(totals.minutes),isTow&&totals.missing?totals.missing+' durée(s) non renseignée(s)':'']]){const card=el('div',null,summary);el('small',label,card);el('strong',value,card);if(note)el('span',note,card);}
   tableHost.replaceChildren();pages.replaceChildren();directHost.replaceChildren();
   const directRows=directFlights.filter(r=>!byYear.value||r.date.startsWith(byYear.value));if(directRows.length){el('h3','Vols directs enregistrés',directHost);el('p','Historique de l’avion, distinct du total de remorquage.',directHost).className='hint';const table=el('table',null,directHost),thead=el('tr',null,el('thead',null,table)),cols=['Date','Machine','Type de vol','Équipage','Lancement','Départ','Arrivée','Durée'];cols.forEach(c=>el('th',c,thead));const tbody=el('tbody',null,table);for(const r of directRows){const row=el('tr',null,tbody);cells(r,'').forEach((v,i)=>{const td=el('td',v==null||v===''?'—':String(v),row);td.dataset.label=cols[i];});}}
   if(!items.length){el('p','Aucun vol sur cette période.',tableHost);return;}
   const cols=isTow?['Date','Remorqueur','Planeur remorqué','Départ','Centièmes']:['Date','Machine','Type de vol','Équipage','Lancement','Départ','Arrivée','Durée'];
   const table=el('table',null,tableHost),header=el('tr',null,el('thead',null,table));cols.forEach(c=>el('th',c,header));const body=el('tbody',null,table);
   for(const r of items.slice(p*limit,(p+1)*limit)){const line=el('tr',null,body);const values=isTow?[fr(r.date),r.operator_name||'Non attribué',r.aircraft,hm(r.departure),cents(r)===null?'Non renseigné':String(cents(r))]:cells(r,personal?uid:'');values.forEach((v,i)=>{const td=el('td',v==null||v===''?'—':String(v),line);td.dataset.label=cols[i]});}
   const count=Math.ceil(items.length/limit);const prev=pollButton(pages,'‹ Précédent',()=>{p--;show()});prev.disabled=p===0;el('span','Page '+(p+1)+' / '+count,pages);const next=pollButton(pages,'Suivant ›',()=>{p++;show()});next.disabled=p+1>=count;
  }
  byYear.onchange=()=>{p=0;show()};show();detail.scrollIntoView({block:'start'});back.focus({preventScroll:true});
 }
 if(!personal){ranking('Instructeurs · heures en instruction','instructor');ranking('Pilotes · heures en équipage','pilot');ranking('Remorqueurs · heures de remorquage','tow');ranking('Treuilleurs · nombre de treuillées','winch');}if(requested)openMachine(requested,false);else panel.scrollIntoView({block:'start'});
 }
 function recent(){recbody.replaceChildren();const people=(data.members||[]).filter(m=>(m.roles.includes('emport_passager')||m.roles.includes('pilote_brevete')||m.roles.includes('instructeur')||m.roles.includes('eleve')||m.roles.includes('eleve_solo')||m.roles.includes('remorqueur')||m.roles.includes('pilote_vi'))&&(!person.value||String(m.id)===person.value));rec.hidden=mode.value!=='glider';if(rec.hidden)return;if(!people.length){el('p','Aucun suivi disponible',recbody);return;}const list=el('div',null,recbody);list.className='log-rec-list';const daynum=d=>Date.parse(d+'T00:00:00Z')/86400000;function shift(d,n){const [y,m,k]=d.split('-').map(Number),x=new Date(Date.UTC(y,m-1+n,1));x.setUTCDate(Math.min(k,new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()+1,0)).getUTCDate()));return x.toISOString().slice(0,10)}const cutoff=shift(data.today,-24);const icons={medical:'<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 3v6a5 5 0 0 0 10 0V3M5 3h2m6 0h2M10 14v2a4 4 0 0 0 8 0v-3"/><circle cx="18" cy="11" r="2"/></g>',passenger:'<circle cx="9" cy="7" r="3"/><circle cx="17" cy="8" r="2.5"/><path d="M2 19v-3a7 7 0 0 1 14 0v3H2zm16 0v-3c0-1.6-.4-3.1-1.3-4.4A5.2 5.2 0 0 1 23 17v2h-5z"/>',winch:'<path d="M2 11 22 2 17 22 11 15 7 19 8 13 19 5 6 12z"/>',tow:'<path d="M2 11 22 2 17 22 11 15 7 19 8 13 19 5 6 12z"/>' };for(const m of people){const line=el('div',null,list);line.className='log-rec-row log-qual-row'+(!data.all?' log-personal':'');if(data.all)el('strong',m.name,line);const group=el('div',null,line);group.className='log-qual-group';function symbol(key,label,count,min,expiry){const left=expiry?daynum(expiry)-daynum(data.today):NaN;const valid=count>=min&&Number.isFinite(left)&&left>=0;const state=key==='medical'&&!expiry?'unknown':!valid?'expired':left<30?'soon':'valid';const button=el('button',null,group);button.type='button';button.className='log-rec-icon';button.dataset.state=state;button.dataset.kind=key;button.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+icons[key]+'</svg>';if(!data.all){const t=el('span',null,button);t.className='log-rec-text';el('b',label,t);el('small',key==='medical'?(expiry?(valid?'Jusqu’au ':'Expiré le ')+fr(expiry):'Non renseigné'):count+' / '+min+(valid?' · jusqu’au '+fr(expiry):' · insuffisant'),t)}const message=key==='medical'?(label+' · '+(expiry?(valid?'Date déclarée : ':'Expiré le ')+fr(expiry):'Non renseigné')+' · document déclaré'):label+' · '+count+' / '+min+' · '+(valid?'Jusqu’au '+fr(expiry):'Expérience récente insuffisante');button.title=message;button.setAttribute('aria-label',message);button.onclick=()=>{const old=line.querySelector('.log-qual-detail');if(old&&old.dataset.key===key){old.remove();return;}if(old)old.remove();const detail=el('div',message,line);detail.className='log-qual-detail';detail.dataset.key=key;detail.setAttribute('role','status');};}symbol('medical','Certificat médical',1,1,m.medical_expiry);if(m.roles.includes('emport_passager'))symbol('passenger','Emport de passagers',Number(m.passenger_count)||0,3,m.passenger_expiry);for(const [key,label,launch] of [['winch','Lancement au treuil','Treuil'],['tow','Lancement remorqué','Remorqué']]){if(!m.roles.includes('pilote_brevete')&&!m.roles.includes('instructeur'))continue;const dates=data.rows.filter(r=>String(r.pilot_id)===String(m.id)&&r.launch===launch&&FLIGHT_PIC_TYPES.includes(r.type)&&!['F-CHCB','F-GPPQ'].includes(r.aircraft)&&r.date>=cutoff&&r.date<=data.today&&r.departure&&r.arrival).map(r=>r.date).sort().reverse();symbol(key,label,dates.length,5,dates[4]?shift(dates[4],24):null);}}}

 function machines(){const old=machine.value;machine.replaceChildren();opt(machine,'','Toutes les machines');const regs=air()?['F-GPPQ']:[...new Set(data.rows.filter(r=>inMode(r,'')).map(r=>r.aircraft))].sort();regs.forEach(x=>opt(machine,x,x));if(regs.includes(old))machine.value=old}
 function draw(reset=true){if(reset)page=0;if(ownButton){const own=person.value===String(uid);ownButton.textContent=own?'Tous les carnets':'Mon carnet';ownButton.classList.toggle('primary',own);ownButton.setAttribute('aria-pressed',String(own));}drawTabs();cumulate();current=data.rows.filter(r=>inMode(r,holder())&&(!machine.value||(air()?machine.value==='F-GPPQ':r.aircraft===machine.value))&&(!year.value||r.date.startsWith(year.value)));lines=logLines(current);heads=holder()?legalHeads():['Date','Machine','Type de vol','Équipage','Lancement','Départ','Arrivée','Durée'];stats.replaceChildren();stats.classList.toggle('log-glider-stats',!air());rec.hidden=mode.value!=='glider';const co=current.filter(copilot),sumMinutes=rs=>rs.reduce((n,r)=>n+duration(r),0),towCount=rs=>rs.length+' vol'+(rs.length>1?'s':'')+' · '+rs.filter(r=>!direct(r)).length+' remorqué(s)';stat('Vols',String(current.length),[air()?current.filter(r=>!direct(r)).length+' remorqué(s)':'',co.length?'Dont '+co.length+' en co-pilote':''].filter(Boolean).join(' · ')||null);if(air()){const sum=rs=>sumMinutes(counted(rs));const day=current.filter(r=>r.date===data.today);stat('Temps sur la période',fmt(sum(current)));stat('Aujourd’hui',fmt(sum(day)),towCount(day));}else{const towHours=clubTow();stat('Temps sur la période',fmt(sumMinutes(counted(current))+towHours.minutes),clubView()?'Dont remorqueur : '+fmt(towHours.minutes)+(towHours.missing?' · '+towHours.missing+' durée'+(towHours.missing>1?'s':'')+' non renseignée'+(towHours.missing>1?'s':''):''):co.length?'+ '+fmt(sumMinutes(co))+' en co-pilote, non compté':null);if(!data.all){const own=data.rows.filter(r=>inMode(r,String(uid)));const last=own[0];const ago=last?Math.round((Date.parse(data.today+'T00:00:00Z')-Date.parse(last.date+'T00:00:00Z'))/86400000):0;stat('Dernier vol',last?fr(last.date):'—',last?(ago===0?'Aujourd’hui':ago===1?'Hier':'Il y a '+ago+' jours')+' · '+last.aircraft:'Aucun vol enregistré');const y1=new Date(Date.parse(data.today+'T00:00:00Z')-365*86400000).toISOString().slice(0,10);const ownCounted=counted(own),year12=ownCounted.filter(r=>r.date>y1);stat('12 derniers mois',fmt(sumMinutes(year12)),year12.length+' vol'+(year12.length>1?'s':'')+' · total carnet '+fmt(sumMinutes(ownCounted)))}stats.append(rec)}recent();wrap.replaceChildren();pager.replaceChildren();if(!current.length){el('p','Aucun vol correspondant.',wrap);return}if(holder())el('p',(air()?'Heures UTC':'Heures locales')+(air()?' · une ligne par jour de remorquage, centièmes additionnés puis arrondis à la minute la plus proche':'')+' · « — » : donnée absente du site, à compléter dans votre carnet officiel.',wrap).className='hint log-legal-note';const table=el('table',null,wrap);if(holder())table.className='log-legal';const tr=el('tr',null,el('thead',null,table));heads.forEach(t=>el('th',t,tr));const body=el('tbody',null,table);const shown=lines.slice(page*size,(page+1)*size);for(const entry of shown){const r=entry.r;const line=el('tr',null,body);rowCells(entry).forEach((v,i)=>{const cell=el('td',v==null||v===''?'—':String(v),line);cell.dataset.label=heads[i]});const edit=data.all&&user?.is_admin&&window.ppqBoardEditFlight?f=>window.ppqBoardEditFlight(f.date,f.id,async()=>{try{const d=await api('flight_log');if(tab!=='flightlog')return;data.rows=d.rows;machines();draw(false)}catch(e){}}):null;if(air()&&!direct(r))towDetail(line,entry,edit);else if(edit){line.classList.add('log-edit');line.tabIndex=0;line.title='Modifier ce vol';line.onclick=()=>edit(r);line.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();edit(r)}}}}if(holder())el('p',totalText(shown),wrap).className='log-legal-total';const pages=Math.ceil(lines.length/size);pager.setAttribute('aria-label','Pagination du carnet de vol');const nums=new Set([0,pages-1]);for(let k=Math.max(0,page-2);k<=Math.min(pages-1,page+2);k++)nums.add(k);let lastNum=-1;for(const k of [...nums].sort((a,b)=>a-b)){if(lastNum>=0&&k>lastNum+1)el('span','…',pager);const b=pollButton(pager,String(k+1),()=>{page=k;draw(false)});b.setAttribute('aria-label','Page '+(k+1));if(k===page){b.setAttribute('aria-current','page');b.classList.add('primary');}lastNum=k;} }
 if(data.all){ownButton=pollButton(filters,'Mon carnet',()=>{person.value=person.value===String(uid)?'':String(uid);mode.value='glider';machine.value='';updateMode();machines();draw()});ownButton.classList.add('log-own-carnet');ownButton.setAttribute('aria-pressed','false');}
 pollButton(filters,'Exporter CSV',()=>{const quote=v=>'"'+String(v??'').replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';const csv='\ufeff'+[heads,...lines.map(rowCells),...(holder()&&lines.length?[[totalText(lines)]]:[])].map(x=>x.map(quote).join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='carnet-'+mode.value+'-puivert.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});mode.onchange=()=>{machines();draw()};person.onchange=()=>{updateMode();machines();draw()};for(const x of [machine,year])x.onchange=()=>draw();if(!data.all&&memberRoute()?.view==='machine'){const reg=memberRoute().id;if(tmgRegs.has(reg))mode.value='tmg';else if(towRegs.has(reg)&&[...mode.options].some(o=>o.value==='airplane'))mode.value='airplane';}machines();draw();
 if(['stats','machine'].includes(memberRoute()?.view))openDashboard();
}

window.ppqBoardRoute421=()=>{if(!tabAllowed(user,'board'))return;ppqResetMemberProfile();tab='board';memberRouteWrite('board');document.querySelectorAll('[data-admin-page]').forEach(p=>p.hidden=true);};
function activateTab(name,messageThread=null){ppqResetMemberProfile();if(name==='board'){if(tabAllowed(user,'board')){memberRouteWrite('board');window.ppqOpenBoard421?.();}return;}window.ppqCloseBoard421?.();window.ppqDismiss412?.();if(name==='annuaire'&&!isAdminUser(user)&&user?.access_directory===false)name='memberhome';if(name==='blackbook'&&!hasRight(user,'access_blackbook'))name='memberhome';if(name==='carpool'){name='clicclac';ccMode='carpool';}else if(name==='clicclac'&&tab!=='clicclac'){ccMode='flights';}if(['activity','siteeditor','smtpdiagnostic'].includes(name)&&!user?.is_superadmin)return;if(name!=='activity')$('#activityRoot').replaceChildren();if(name==='webmastersetup'&&(!isAdminUser(user)||user.is_superadmin||adminData.users.some(x=>x.is_superadmin)))return;if(isAdminUser(user)&&name==='dashboard')name='memberhome';if(isAdminUser(user)&&name==='planning')name='bookings';if(!tabAllowed(user,name))return;if(tab==='documents'||name==='documents')libraryHomePage();tab=name;memberRouteWrite(name,name==='clicclac'?{ccDay:ccUser===user?.id&&ccDate?ccDate:dayKey(new Date())}:{});document.querySelectorAll('[data-admin-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.adminTab===name)));document.querySelectorAll('[data-admin-page]').forEach(p=>p.hidden=p.dataset.adminPage!==name&&!(isAdminUser(user)&&name==='bookings'&&p.id==='planningPage'));if(isAdminUser(user)&&name==='bookings')run(loadPlanning);if(name==='memberhome'){run(loadPolls);mountClubCalendar(false);run(loadMemberHome);run(loadMemberStages);}if(name==='stages'){stageSelected=memberRestoring?memberRoute()?.stage||null:null;stageExpanded.clear();run(loadStages);}if(name==='clicclac'){const r=memberRestoring?memberRoute():null;if(r?.ccDay&&/^\d{4}-\d{2}-\d{2}$/.test(r.ccDay)&&!Number.isNaN(Date.parse(r.ccDay))){ccUser=user.id;ccDate=r.ccDay;ccMonth=ccDate.slice(0,7);}const year=Number(r?.ccYear);if(r?.ccView==='annual'&&Number.isInteger(year)&&year>=1900&&year<=9999){ccUser=user.id;if(!ccDate){ccDate=dayKey(new Date());ccMonth=ccDate.slice(0,7);}void ccAnnual($('#clicClacRoot'),year);}else void loadClicClac();}if(name==='messages')window.ppqMessages?.open(messageThread!=null?{view:'thread',id:String(messageThread)}:memberRestoring?memberRoute():null);else window.ppqMessages?.close();if(name==='annuaire')void loadDirectory();else{$('#directoryRoot').replaceChildren();directorySeq++;}if(name==='account')run(openMyAccount);else $('#memberAccountRoot').replaceChildren();if(name==='rex')window.ppqRexManage?.();else window.ppqRexClear?.();if(name==='mechanics')run(loadMechanics);if(name==='flightlog')run(loadFlightLog);else $('#flightLogRoot').replaceChildren();if(name==='meals')run(loadMeals);if(name==='blackbook'){socialBlackEdit=null;run(loadBlackbook);}if(name==='billing')run(loadBilling);if(name==='activity')run(loadActivity);if(name==='smtpdiagnostic')mountSmtpDiagnostic();if(name==='siteeditor')window.SiteEditor.mount($('#siteEditorRoot'),api);if(name==='webmastersetup')window.SiteEditor.setup($('#webmasterSetupRoot'),api,paint);if(name==='planning')run(loadPlanning);if(name==='rooms'){roomStart=roomMin();roomNight=dayKey(new Date());roomTimelineBase=null;run(loadRooms);}if(name==='news'){run(loadPolls);run(loadNews);run(loadMemberHome);}}
document.querySelectorAll('[data-admin-tab],[data-admin-go]').forEach(b=>b.onclick=()=>activateTab(b.dataset.adminTab||b.dataset.adminGo));
const planningHome=document.createComment('Planning VI');$('#planningPage').before(planningHome);
let memberHub;
function setupHub(){
 if(!user||!window.createMemberHub||!$('#puActions'))return;
 if(!memberHub){
  memberHub=window.createMemberHub({api,account:()=>user,
    go:(k,value)=>{
      if(!user)return;
      if(k==='message')return activateTab('messages',value);
      if(k==='room')return run(()=>showMemberRoom(value));
      if(k==='mine')return window.ppqOpenMyFlights?.();
      if(k==='presence'){ccUser=user.id;ccDate=value;ccMonth=value.slice(0,7);ccMode='flights';return activateTab('clicclac')}
      if(k==='memberhome'){window.ppqDayAvailability411?.();return run(loadMemberHome)}
    }});
  $('#libSection').classList.add('hub-ready');
 }
 memberHub.identify(user,memberFirst(user));
}
window.addEventListener('pu-home-ready',()=>{if(user&&!$('#libSection').hidden){setupHub();if(!$('#memberHome').hidden)run(loadMemberHome)}},{once:true});
async function paint(){await session();newsReset();$('#gateSection').hidden=!!user;$('#libSection').hidden=!user;const isAdmin=isAdminUser(user);const canRead=canPlanRead(user);if(isAdmin)$('#viPlanningSlot').append($('#planningPage'));else planningHome.after($('#planningPage'));$('#workspace').classList.toggle('is-admin',!!user);$('#adminNav').hidden=!user;$('#workspaceLabel').textContent=isAdmin?'Gestion du club':'Espace personnel';$('#adminPanel').hidden=!isAdmin;$('#instructorPanel').hidden=!canManage(user);$('#planAdmin').hidden=!isAdmin;document.querySelectorAll('[data-admin-tab]').forEach(b=>b.hidden=(isAdmin&&b.dataset.adminTab==='planning')||!tabAllowed(user,b.dataset.adminTab));$('#planningPage').hidden=true;$('#roomsPage').hidden=true;clearRoomData();$('#planDays').replaceChildren();$('#planBooking').replaceChildren();$('#planPilot').replaceChildren();$('#planQueue').replaceChildren();$('#planBookingInfo').textContent='';$('#planMessage').textContent='';$('#planFeedback').textContent='';planEvents=[];adminData={users:[],reservations:[]};if(user){$('#hello').textContent=isAdmin?'Administration du club':(memberFirst(user)?'Bonjour, '+memberFirst(user):'Bonjour');if(previousUser!==user.id){tab='memberhome';planWeek=weekStart(new Date());$('#planFilter').value='all';}previousUser=user.id;await refresh();if(isAdmin)await admin();$('#adminNav [data-admin-tab=activity]').hidden=!user.is_superadmin;$('#adminNav [data-admin-tab=siteeditor]').hidden=!user.is_superadmin;$('#adminNav [data-admin-tab=webmastersetup]').hidden=!isAdmin||!!user.is_superadmin||adminData.users.some(x=>x.is_superadmin);if(user.is_superadmin)$('#hello').textContent='Super administrateur · Webmaster';if(tab==='webmastersetup'&&adminData.users.some(x=>x.is_superadmin))tab='memberhome';setupHub();window.ppqMessages?.init({api,account:()=>user,docs:()=>lib,openDoc:id=>{activateTab('documents');openLibraryDocument(id);},openClicClac:d=>{ccUser=user.id;ccDate=d;ccMonth=d.slice(0,7);ccMode='flights';if(tab==='clicclac')tab='memberhome';activateTab('clicclac');}});memberRouteReady=true;if(memberRoute()){lastMemberRoute='';restoreMemberRoute();}else activateTab(tab);if(user.welcome_tour_pending&&memberRoute())openWelcomeTour();}else{memberHub?.reset();window.ppqMessages?.reset();memberRouteReady=false;lastMemberRoute='';libraryHomePage();$('#latestDocs').replaceChildren();$('#smtpDiagnosticRoot').replaceChildren();$('#siteEditorRoot').replaceChildren();delete $('#siteEditorRoot').dataset.mounted;previousUser=null;$('#memberAccountRoot').replaceChildren();$('#directoryRoot').replaceChildren();directorySeq++;document.querySelectorAll('.dir-dialog').forEach(x=>x.close());tab='dashboard';$('#docs').replaceChildren();$('#adminUsers').replaceChildren();$('#adminBookings').replaceChildren();}}


function openWelcomeTour(){
 if(document.querySelector('#welcomeTour')||!user||['admin','webmaster'].includes(String(user.username||'').trim().toLowerCase()))return;
 const uid=user.id,steps=[
 {tab:'memberhome',title:'Bienvenue dans votre espace membre',text:'Utilisez les raccourcis pour préparer votre vol. Choisissez une date pour ouvrir Clic Clac. Le calendrier, les actualités et les documents sont visibles sur votre accueil.'},
 {tab:'clicclac',title:'Clic Clac : organiser vos journées',text:'Clic Clac regroupe les inscriptions aux vols, les repas, les hébergements et le covoiturage. Choisissez une journée pour consulter son organisation.'},
 {tab:'clicclac',title:'Choisir une journée',text:'Cliquez sur une date du calendrier pour consulter les inscriptions et les activités prévues ce jour-là.',target:'#clicClacRoot .cc-calendar'},
 {tab:'clicclac',title:'S’inscrire ou se désinscrire',text:'Dans la rubrique correspondant à votre qualification, cliquez sur « + M’inscrire ». La petite croix à côté de votre nom permet de vous retirer lorsque les inscriptions le permettent.',target:'#clicClacRoot .cc-join',closest:'.cc-card'},
 {tab:'memberhome',title:'Les prochains stages',text:'Depuis l’accueil, cliquez sur un stage dans cet encart pour ouvrir sa fiche. Choisissez vos dates, vos besoins de repas ou d’hébergement, puis envoyez votre demande. Si aucun stage n’est ouvert, revenez consulter cet encart ultérieurement.',target:'#memberStages',closest:'section',allowed:()=>isAdminUser(user)||user.access_stages!==false},
 {tab:'memberhome',title:'Déclarer un Petit Bobo',text:'Dans « Communications sécurité », cliquez sur Petit Bobo. Renseignez l’intitulé du problème, choisissez la machine, décrivez le problème et envoyez le signalement.',target:'#mechanicsReport'},
 {tab:'memberhome',title:'Les actualités du club',text:'Dans « Actualités du club », retrouvez les actualités, les newsletters et les événements du club. Des sondages peuvent aussi y être publiés : cliquez dessus pour répondre ou modifier votre réponse avant leur clôture.',target:'#memberHome section:has(#memberInfo)'},
 {tab:'meteo',title:'Consulter la météo et le briefing',text:'Retrouvez les prévisions et les étapes du briefing du jour, jusqu’aux signalements mécaniques et tâches en cours.'},
 {tab:'documents',title:'Les documents du club',text:'Ouvrez une catégorie puis un document accessible à votre profil.'},
 {tab:'annuaire',title:'Retrouver les membres',text:'Recherchez un membre et consultez les coordonnées qu’il a choisi de partager.'},
 {tab:'account',title:'Personnaliser mon compte',text:'Retrouvez vos informations, votre photo, les réglages de l’annuaire et votre mot de passe.'},
 {tab:'account',title:'Gardons le contact !',text:'L’annuaire facilite les échanges entre membres : organiser un vol, trouver un covoiturage ou contacter un autre pilote. En partageant vos coordonnées, votre photo et votre profession, vous contribuez à faire vivre le club. Ces informations sont réservées aux membres autorisés du club, ne sont pas publiques et vous pouvez modifier ou retirer votre accord à tout moment dans Mon compte.',directoryConsent:true}
 ].filter(x=>tabAllowed(user,x.tab)&&(!x.allowed||x.allowed()));
 if(!steps.length)return;
 let i=0,highlight=null,observer=null,finished=false;const d=node('aside',null,document.body);d.id='welcomeTour';d.setAttribute('aria-label','Visite guidée interactive');
 function clear(){observer?.disconnect();observer=null;highlight?.classList.remove('tour-highlight');highlight=null;}
 function locate(st){if(!st.target)return;let el=document.querySelector(st.target);if(el&&st.closest)el=el.closest(st.closest);if((!el||!el.getClientRects().length||(st.target==='#memberPolls'&&!el.children.length))&&st.fallback){el=document.querySelector(st.fallback);if(el&&st.fallbackClosest)el=el.closest(st.fallbackClosest);}if(!el||!el.getClientRects().length||el===highlight)return;highlight?.classList.remove('tour-highlight');highlight=el;el.classList.add('tour-highlight');el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
 function render(){clear();const st=steps[i];if(tab!==st.tab)activateTab(st.tab);d.replaceChildren();node('p','VISITE GUIDÉE · '+(i+1)+' / '+steps.length,d).className='eyebrow';const bar=node('progress',null,d);bar.max=steps.length;bar.value=i+1;node('h3',st.title,d);node('p',st.text,d);let consent=null;if(st.directoryConsent){const label=node('label',null,d);label.className='tour-directory-consent';consent=node('input',null,label);consent.type='checkbox';consent.checked=false;node('span','J’accepte de partager mon profil, ma photo, ma profession, mon téléphone et mon adresse e-mail dans l’annuaire du club.',label);node('p','Facultatif : vous pouvez terminer sans cocher cette case.',d).className='hint';}const actions=node('div',null,d);actions.className='tour-actions';if(i===0)button(actions,'Passer la présentation',()=>finish(false));if(i>0)button(actions,'Précédent',()=>{i--;render();});const next=button(actions,i===steps.length-1?'Terminer':'Suivant',()=>{if(i===steps.length-1)finish(!!consent?.checked);else{i++;render();}});next.classList.add('primary');if(st.target){locate(st);observer=new MutationObserver(()=>{if(!finished&&tab===st.tab)locate(st);});observer.observe(document.querySelector('[data-admin-page="'+st.tab+'"]')||document.body,{childList:true,subtree:true});}else document.querySelector('[data-admin-page="'+st.tab+'"]')?.scrollIntoView({block:'start'});}
 async function finish(share=false){if(finished||user?.id!==uid)return;finished=true;try{await api('member_tour_done',{directory_share:share?'1':'0'});if(user?.id===uid)user.welcome_tour_pending=false;clear();d.remove();if(user?.id===uid)activateTab('memberhome');}catch(e){finished=false;node('p',e.message,d).className='hint';}}
 render();}
function nameCase(v){return String(v||'').trim().toLocaleLowerCase('fr').replace(/(^|[\s'’–-])\p{L}/gu,m=>m.toLocaleUpperCase('fr'));}
function memberFirst(u){return nameCase(u.prenom||u.first_name||'');}
function memberLabel(u){return [memberFirst(u),nameCase(u.nom||u.last_name)].filter(Boolean).join(' ')||(!String(u.username||'').includes('@')?nameCase(String(u.username||'').replace(/[._]/g,' ')):'')||'Membre #'+u.id;}
function renderNoticeDocument(n,root){if(!n.document_id)return;const d=lib.documents.find(x=>String(x.id)===String(n.document_id));if(!d)return;const a=node('a','Consulter le document : '+d.title+' ›',root);a.className='notice-document-link';a.href='#membres&tab=documents&doc='+encodeURIComponent(d.id);a.onclick=e=>{e.preventDefault();run(async()=>{const fresh=await api('library');const found=fresh.documents.find(x=>String(x.id)===String(d.id));if(!found)throw Error('Ce document est indisponible ou son accès a été retiré.');lib=fresh;const origin=tab==='memberhome'?'memberhome':tab;const wasRestoring=memberRestoring;memberRestoring=true;try{activateTab('documents');}finally{memberRestoring=wasRestoring;}await openLibraryDocument(d.id,true,origin);});};}
function renderMemberNotices(root,rows,type){
 root.replaceChildren();if(!rows.length){node('p',type==='safety'?'Aucune communication sécurité publiée.':'Aucune information interne publiée.',root).className='hint';return;}
 const uid=user.id;
 const article=(n,parent)=>{if(n.type==='newsletter'){renderNewsletterPreview(n,parent);return;}const a=node('article',null,parent);a.className='member-notice';node('small',n.date,a);node('h4',n.title,a);node('p',n.text,a);renderNoticeDocument(n,a);};
 rows.forEach(n=>article(n,root));
 const pending=rows.filter(n=>n.type!=='safety'&&!n.read);
 if(pending.length&&user&&user.id===uid)api('notice_read',{ids:JSON.stringify(pending.map(n=>n.id))}).then(()=>pending.forEach(n=>n.read=true)).catch(e=>console.warn('Lecture des messages non enregistrée',e));
}
function renderMemberUpcomingEvents(events){const list=$('#memberEventList');list.replaceChildren();$('#memberEventCount').textContent=String(events.length);if(!events.length){node('p','Aucun événement à venir.',list).className='hint';return;}for(const event of events){const b=node('button',null,list);b.type='button';b.className='member-event-row';node('strong',event.title,b);node('small',event.start===event.end?stageDate(event.start):'Du '+stageDate(event.start)+' au '+stageDate(event.end),b);b.onclick=()=>{const date=event.start<dayKey(new Date())?dayKey(new Date()):event.start;ccUser=user.id;ccDate=date;ccMonth=date.slice(0,7);ccMode='flights';activateTab('clicclac');};}}
function renderHomePersonalSummary(result){
 const periods=$('#memberPresencePeriods');periods.replaceChildren();
 const stays=[...(result.stays||[])].sort((a,b)=>a.start.localeCompare(b.start));
 for(const p of [...(result.presences||[])].sort((a,b)=>a.start.localeCompare(b.start))){
  const a=node('article',null,periods);a.className='home-personal-row';
  const openPresence=()=>{if(!user)return;ccUser=user.id;ccDate=p.start;ccMonth=p.start.slice(0,7);ccMode='flights';activateTab('clicclac');};
  a.classList.add('home-presence-clickable');a.tabIndex=0;a.setAttribute('role','group');a.setAttribute('aria-label','Présence du '+stageDate(p.start)+' : ouvrir Clic Clac');
  a.addEventListener('click',e=>{if(!e.target.closest('a,button,input,select,textarea'))openPresence();});
  a.addEventListener('keydown',e=>{if(e.target===a&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openPresence();}});
  node('strong',p.start===p.end?stageDate(p.start):'Du '+stageDate(p.start)+' au '+stageDate(p.end),a);
  const n=Math.round((Date.parse(p.end)-Date.parse(p.start))/86400000)+1;
  node('small',n+' journée'+(n>1?'s':'')+' · Validée',a);
  const matching=stays.filter(x=>x.start<=p.end&&x.end>p.start);
  for(const x of matching){const b=node('a','Voir ma chambre',a);b.href='#';b.className='home-presence-room';b.onclick=e=>{e.preventDefault();e.stopPropagation();run(()=>showMemberRoom(x));};if(matching.length>1){b.textContent+=' · '+x.room;b.title='Du '+roomFmt(x.start)+' au '+roomFmt(x.end);}}
 }
 if(!periods.children.length)node('p','Aucune présence prévue.',periods).className='hint';
}
function renderHomeDocument(){const root=$('#memberLatestDocument'),all=$('#memberAllDocuments');if(!root||!all)return;root.replaceChildren();all.onclick=()=>activateTab('documents');if(!tabAllowed(user,'documents')){all.hidden=true;node('p','Documents non accessibles.',root).className='hint';return;}all.hidden=false;const docs=[...(lib.documents||[])].filter(x=>!x.youtube_id).sort((a,b)=>Number(b.id)-Number(a.id)).slice(0,3);if(!docs.length){node('p','Aucun document publié.',root).className='hint';return;}for(const d of docs){const card=node('button',null,root);card.type='button';card.className='home-document-card';const cat=lib.categories.find(c=>String(c.id)===String(d.category_id));node('small',cat?.name||'Document du club',card).className='home-document-category';node('span',d.title,card).className='home-document-title';card.title=d.title;card.onclick=()=>run(()=>{activateTab('documents');openLibraryDocument(d.id);});}}
async function loadMemberHome(){if(!user)return;const uid=user.id;const status=$('#memberLoadStatus');status.textContent='Chargement…';try{const result=await api('member_notices');if(!user||user.id!==uid)return;const items=result.notices||[];if(tab==='memberhome')memberHub?.load(result).catch(e=>console.warn('Synthèse indisponible',e));renderMemberUpcomingEvents(result.upcoming_events||[]);renderHomePersonalSummary(result);renderHomeDocument();for(const [id,type] of [['#memberSafety','safety'],['#memberInfo','info']])renderMemberNotices($(id),items.filter(n=>n.type===type||(type==='info'&&n.type==='newsletter')),type);const ar=$('#noticeAdminList');ar.replaceChildren();if(isAdminUser(user))for(const n of result.admin_notices||[]){const a=node('article',null,ar);a.className='member-notice';node('strong',n.title,a);node('small',n.roles?.length?'Destinataires : '+n.roles.map(roleName).join(' · '):'Tous les membres',a);if(n.type==='newsletter'){node('small','Newsletter',a);const preview=button(a,n.title,()=>openNewsletter(n));preview.className='ppq-notice-title';a.querySelector('strong').remove();a.prepend(preview);}else node('p',n.text,a);renderNoticeDocument(n,a);const actions=node('div',null,a);actions.className='ppq-news-actions';button(actions,'Modifier',()=>editNotice(n));button(actions,'Supprimer',async()=>{if(confirm('Supprimer ce message interne ?')){await api('notice_delete',{id:n.id});await loadMemberHome();}}).classList.add('ppq-news-danger');}status.textContent='';}catch(e){status.textContent=e.message||'Informations indisponibles.';throw e;}}

for(const [v,t] of roles){const l=node('label',null,$('#noticeRoles'));l.className='qual-choice';const c=node('input',null,l);c.type='checkbox';c.value=v;c.name='roles';node('span',t,l);}
const noticeAll=$('#noticeAll');const noticeRoleChecks=[...$('#noticeRoles').querySelectorAll('input[name=roles]')];noticeAll.onchange=()=>{noticeRoleChecks.forEach(c=>c.checked=false);noticeAll.checked=true;};noticeRoleChecks.forEach(c=>c.onchange=()=>{noticeAll.checked=!noticeRoleChecks.some(x=>x.checked);});
$('#noticeDocumentSearch').addEventListener('input',fillNoticeDocuments);
let newsletterFiles=[];let newsletterImageJob=Promise.resolve();
function fillNoticeDocuments(){const sel=$('#noticeDocument');const previous=sel.value;sel.replaceChildren();const blank=node('option','Aucun document',sel);blank.value='';for(const d of [...(lib.documents||[])].sort((a,b)=>a.title.localeCompare(b.title,'fr'))){const cat=lib.categories.find(c=>String(c.id)===String(d.category_id));const label=(cat?cat.name+' — ':'')+d.title;const norm=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();if(String(d.id)!==previous&&!norm(label).includes(norm($('#noticeDocumentSearch').value.trim())))continue;const o=node('option',label,sel);o.value=String(d.id);}sel.value=previous;if(sel.selectedIndex<0)sel.value='';}
function newsletterMode(){const linked=['info','safety'].includes($('#noticeType').value);$('#noticeDocumentLabel').hidden=!linked;$('#noticeDocument').disabled=!linked;$('#noticeDocumentSearch').disabled=!linked;if(linked)fillNoticeDocuments();const on=$('#noticeType').value==='newsletter';$('#newsletterImagesLabel').hidden=!on;$('#newsletterImages').disabled=!on;$('#noticeText').maxLength=on?20000:3000;}
$('#noticeType').addEventListener('change',newsletterMode);
$('#newsletterImages').addEventListener('change',()=>{const files=Array.from($('#newsletterImages').files);newsletterImageJob=(async()=>{if(files.length>6)throw Error('Six images maximum.');const images=await Promise.all(files.map(newsImage));newsletterFiles=images;const root=$('#newsletterImagePreview');root.replaceChildren();for(const src of images){const im=node('img',null,root);im.src=src;im.alt='Aperçu de l’image';}})();newsletterImageJob.catch(e=>{newsletterFiles=[];$('#newsletterImagePreview').replaceChildren();alert(e.message);});});
$('#noticeForm').onsubmit=e=>{e.preventDefault();run(async()=>{const b=e.target.querySelector('[type=submit]');b.disabled=true;try{const f=new FormData(e.target);f.set('title',$('#noticeTitle').value);f.set('text',$('#noticeText').value);f.set('type',$('#noticeType').value);if($('#noticeType').value==='newsletter'){await newsletterImageJob;f.set('images',JSON.stringify(newsletterFiles));}await api('notice_add',f);e.target.reset();newsletterFiles=[];newsletterImageJob=Promise.resolve();$('#newsletterImagePreview').replaceChildren();newsletterMode();await loadMemberHome();}finally{b.disabled=false;}});};
function editNotice(n){const d=document.createElement('dialog');d.className='ppq-notice-edit';d.setAttribute('aria-label','Modifier le message');document.body.append(d);d.addEventListener('close',()=>d.remove());node('h3','Modifier le message',d);const f=node('form',null,d);function field(title,tag,value){const l=node('label',title,f);const x=node(tag,null,l);x.value=value;return x;}const title=field('Titre','input',n.title);title.required=true;const text=field('Message','textarea',n.text||'');text.required=true;text.rows=8;const status=node('p','',f);status.setAttribute('role','status');const a=node('div',null,f);a.className='ppq-news-actions';const save=node('button','Enregistrer',a);save.type='submit';save.className='btn primary small';button(a,'Annuler',()=>d.close());f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{await api('notice_edit',{id:n.id,title:title.value,text:text.value});d.close();await loadMemberHome();}catch(e){status.textContent=e.message;}finally{save.disabled=false;}};d.showModal();} 
function renderNewsletterPreview(n,parent){const b=node('button',null,parent);b.type='button';b.className='newsletter-preview';if(n.images?.length){const im=node('img',null,b);im.src=n.images[0];im.alt='';}const d=node('span',null,b);d.className='newsletter-preview-copy';node('small','Newsletter · '+newsDateText(n),d);node('strong',n.title,d);node('span',n.text.length>140?n.text.slice(0,140).trim()+'…':n.text,d).className='newsletter-excerpt';node('span','Lire la newsletter ›',d).className='newsletter-link';b.onclick=()=>openNewsletter(n);}
function openNewsletter(n){const dlg=$('#newsletterDialog');const root=$('#newsletterContent');root.replaceChildren();node('p','Newsletter · '+newsDateText(n),root).className='eyebrow';node('h2',n.title,root);if(n.images?.length){const im=node('img',null,root);im.src=n.images[0];im.alt='Illustration de la newsletter';im.className='newsletter-cover';}node('p',n.text,root).className='newsletter-body';if(n.images?.length>1){const g=node('div',null,root);g.className='newsletter-gallery';for(const src of n.images.slice(1)){const im=node('img',null,g);im.src=src;im.alt='Photo de la newsletter';}}if(!dlg.open)dlg.showModal();dlg.scrollTop=0;}
$('#newsletterClose').onclick=()=>$('#newsletterDialog').close();$('#newsletterDialog').addEventListener('click',e=>{const d=e.currentTarget;if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();});newsletterMode();

function categoryAccessEditor(root,selected=[]){root.replaceChildren();const rolesList=[['instructeur','Instructeur'],['pilote_brevete','Pilote breveté'],['eleve_solo','Élève solo'],['eleve','Élève'],['remorqueur','Remorqueur'],['treuilleur','Treuilleur'],['pilote_vi','Pilote VI'],['responsable_plateforme','Responsable plateforme'],['moniteur_simulateur','Moniteur simulateur'],['pack_decouverte','Pack découverte']];const heading=node('strong','Accès à la catégorie',root);const group=node('div',null,root);group.className='category-role-options';const allLabel=node('label',null,group);allLabel.className='category-all-choice';const all=node('input',null,allLabel);all.type='checkbox';all.checked=!selected.length;node('span','Tous les membres',allLabel);const checks=rolesList.map(([v,n])=>{const l=node('label',null,group);const c=node('input',null,l);c.type='checkbox';c.value=v;c.checked=all.checked||selected.includes(v);node('span',n,l);return c;});all.onchange=()=>{checks.forEach(c=>c.checked=all.checked);all.indeterminate=false;};checks.forEach(c=>c.onchange=()=>{all.checked=false;all.indeterminate=checks.some(x=>x.checked)&&!checks.every(x=>x.checked);});all.indeterminate=!all.checked&&checks.some(x=>x.checked)&&!checks.every(x=>x.checked);node('small','Cochez tous les membres ou les rôles autorisés. Un seul rôle correspondant suffit.',root).className='hint';return ()=>{const values=checks.filter(c=>c.checked).map(c=>c.value);if(!all.checked&&!values.length)throw Error('Sélectionnez au moins un rôle.');return all.checked?[]:values;};}
let newCategoryAccess=()=>[];
async function refresh(){lib=await api('library');fillNoticeDocuments();renderHomeDocument();const cat=$('#docCat');cat.replaceChildren();for(const c of lib.categories){const o=node('option',c.name,cat);o.value=c.id;}const m=$('#manageCats');m.replaceChildren();const access=$('#newCatAccess');access.hidden=!canManage(user);newCategoryAccess=canManage(user)?categoryAccessEditor(access):()=>[];if(canManage(user))for(const c of lib.manage_categories||lib.categories){const row=node('details',null,m);row.className='category-access-card';node('summary',c.name+' · '+(c.roles?.length?c.roles.map(roleName).join(', '):'Tous les membres'),row);const l=node('label','Nom de la catégorie',row);const name=node('input',null,l);name.value=c.name;const get=categoryAccessEditor(node('div',null,row),c.roles||[]);const actions=node('div',null,row);actions.className='record-actions';button(actions,'Enregistrer',async()=>{await api('cat_edit',{id:c.id,name:name.value.trim(),access_roles:JSON.stringify(get())});await refresh();}).classList.add('primary');button(actions,'Supprimer',async()=>{if(confirm('Supprimer cette catégorie vide ?')){await api('cat_delete',{id:c.id});await refresh();}});}draw();if($('#adminNav')&&!$('#adminNav').hidden&&typeof updateOverview==='function')updateOverview();}
function renderLibraryDocument(list,d){const row=node('li',null,list);row.className='doc';const heading=node('div',null,row);heading.className='library-doc-heading';const link=node('a',d.title,heading);link.className='library-doc-open';link.href='#membres';link.title='Consulter le document';link.onclick=e=>{e.preventDefault();openLibraryDocument(d.id);};if(d.youtube_id&&list.classList.contains('spirale-video-grid')){const thumb=node('img',null,null);thumb.className='video-thumb';thumb.loading='lazy';thumb.alt='';thumb.referrerPolicy='no-referrer';thumb.dataset.consent='video';thumb.dataset.consentSrc='https://i.ytimg.com/vi/'+encodeURIComponent(d.youtube_id)+'/mqdefault.jpg';link.prepend(thumb);}if(list.id==='latestDocs'){node('span',lib.categories.find(c=>String(c.id)===String(d.category_id))?.name||'Sans catégorie',heading).className='tag';row.dataset.kind=d.youtube_id?'video':'file';}if(d.description)node('small',d.description,heading).className='library-doc-description';if(!d.youtube_id){const a=node('a','↓',row);a.className='library-doc-download';a.href='api.php?a=download&id='+encodeURIComponent(d.id);a.title='Télécharger le document';a.setAttribute('aria-label','Télécharger '+d.title);}else if(!list.classList.contains('spirale-video-grid')){node('span','▶',row).className='video-kind';}if(canManage(user)){const controls=node('div',null,row);controls.className='doc-controls';const edit=node('details',null,controls);edit.className='doc-edit';node('summary','Modifier le document',edit);const fields=node('div',null,edit);fields.className='record-fields';const l=node('label','Titre',fields),title=node('input',null,l);title.value=d.title;const cat=field(fields,'Catégorie',lib.categories.map(c=>[String(c.id),c.name]),String(d.category_id));const ld=node('label','Description',edit),desc=node('textarea',null,ld);desc.value=d.description;const actions=node('div',null,edit);actions.className='record-actions';const save=button(actions,'Enregistrer',async()=>{if(!title.value.trim())throw Error('Le titre est obligatoire');await api('doc_edit',{id:d.id,title:title.value.trim(),description:desc.value,category_id:cat.value});await refresh();});save.classList.add('primary');button(actions,'Supprimer le document',async()=>{if(confirm('Supprimer ce document ?')){await api('doc_delete',{id:d.id});await refresh();}});}}
let libraryCategory=null,libraryDocument=null,libraryPreviewUrl=null,libraryPreviewVersion=0;
window.addEventListener('hashchange',()=>{if(!ppqLoc.hash.startsWith('#membres'))libraryHomePage();});
function clearLibraryPreview(){libraryPreviewVersion++;if(libraryPreviewUrl){URL.revokeObjectURL(libraryPreviewUrl);libraryPreviewUrl=null;}$('#librarySubpage').replaceChildren();}
function libraryScroll(){if(tab==='documents')$('#documentsPage').scrollIntoView({block:'start'});}
function pdSwitch(mine){const panel=$('#pdPanel'),lib=$('#pdLibrary');if(!panel||!lib)return;panel.hidden=!mine;lib.hidden=mine;for(const [id,on] of [['#pdMine',mine],['#pdClub',!mine]]){const b=$(id);b.classList.toggle('primary',on);b.setAttribute('aria-pressed',String(on))}if(!mine){$('#pdList').replaceChildren();if($('#pdDialog').open)$('#pdDialog').close();$('#pdForm').reset();}}
async function pdLoad(){const uid=user?.id,root=$('#pdList');root.replaceChildren();pollEl('p','Chargement…',root);try{const d=await api('personal_doc_list');if(user?.id!==uid||$('#pdPanel').hidden)return;root.replaceChildren();if(!d.documents.length)pollEl('p','Ajoutez votre premier document.',root);for(const x of d.documents){const c=pollEl('article',null,root);c.className='pd-card';pollEl('h4',x.title,c);pollEl('small',({medical:'Certificat médical',licence:'Licence',spl:'SPL',ppl:'PPL',other:'Autre document'})[x.type],c);const left=x.valid_until?Math.round((Date.parse(x.valid_until+'T00:00:00Z')-Date.parse(dayKey(new Date())+'T00:00:00Z'))/86400000):null;const st=pollEl('span',x.type==='spl'?'Valide à vie':left===null?'Sans échéance renseignée':(left<0?'Expiré le ':'Valide jusqu’au ')+x.valid_until.split('-').reverse().join('/'),c);st.className='pd-status';st.dataset.state=x.type==='spl'?'valid':left===null?'unknown':left<0?'expired':left<30?'soon':'valid';const actions=pollEl('div',null,c);actions.className='pd-actions';const open=pollEl('a','Consulter',actions);open.className='btn small';open.href='api.php?a=personal_doc_download&id='+encodeURIComponent(x.id)+'&preview=1';open.target='_blank';open.rel='noopener';pollButton(actions,'Supprimer',async()=>{if(!confirm('Supprimer ce document ?'))return;try{await api('personal_doc_delete',{id:x.id});await pdLoad()}catch(e){$('#pdStatus').textContent=e.message}})}}catch(e){root.replaceChildren();pollEl('p',e.message,root)}}
$('#pdClub').onclick=()=>pdSwitch(false);$('#pdMine').onclick=()=>{pdSwitch(true);pdLoad()};$('#pdAdd').onclick=()=>{$('#pdForm').reset();$('#pdError').textContent='';$('#pdForm').elements.valid_until.required=true;$('#pdForm').elements.valid_until.closest('label').hidden=false;$('#pdDialog').showModal()};$('#pdClose').onclick=()=>$('#pdDialog').close();$('#pdForm').elements.type.onchange=e=>{const vu=$('#pdForm').elements.valid_until,spl=e.target.value==='spl';vu.required=e.target.value==='medical';vu.closest('label').hidden=spl;if(spl)vu.value='';};$('#pdForm').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]');b.disabled=true;try{await api('personal_doc_save',new FormData(f));$('#pdDialog').close();f.reset();await pdLoad()}catch(err){$('#pdError').textContent=err.message}finally{b.disabled=false}};
function libraryHomePage(scroll=false){pdSwitch(false);if(scroll)memberRouteWrite('documents');libraryCategory=null;libraryDocument=null;clearLibraryPreview();$('#libraryHome').hidden=false;$('#librarySubpage').hidden=true;if(scroll)libraryScroll();}
function librarySubpage(){clearLibraryPreview();$('#libraryHome').hidden=true;const root=$('#librarySubpage');root.hidden=false;return root;}
function libraryBack(root,text,action){const b=button(root,text,action);b.className='library-back';return b;}
function openLibraryCategory(id,scroll=true){const c=lib.categories.find(x=>String(x.id)===String(id));if(!c){libraryHomePage();return;}libraryCategory=String(c.id);libraryDocument=null;if(scroll)memberRouteWrite('documents',{category:c.id});const root=librarySubpage();libraryBack(root,'← Tous les documents',()=>memberBack('documents',{},()=>{libraryHomePage(true);draw();}));const head=node('div',null,root);head.className='library-page-heading';node('p','BIBLIOTHÈQUE',head).className='eyebrow';node('h2',c.name,head);const items=[...lib.documents].filter(d=>String(d.category_id)===libraryCategory).sort((a,b)=>c.name==='Vidéo Spirale'?(a.video_order??999)-(b.video_order??999)||String(a.title).localeCompare(String(b.title),'fr'):String(a.title).localeCompare(String(b.title),'fr',{sensitivity:'base'}));node('p',items.length+(c.name==='Vidéo Spirale'?' vidéo':' document')+(items.length!==1?'s':''),head).className='hint';const search=node('input',null,root);search.type='search';search.placeholder='Rechercher dans cette catégorie…';search.setAttribute('aria-label','Rechercher dans cette catégorie');search.style.width='100%';const list=node('ul',null,root);list.className='docs library-category-list'+(c.name==='Vidéo Spirale'?' spirale-video-grid':'');const filter=()=>{list.replaceChildren();const q=search.value.trim().toLocaleLowerCase('fr');const visible=items.filter(d=>[d.title,d.description].join(' ').toLocaleLowerCase('fr').includes(q));for(const d of visible)renderLibraryDocument(list,d);if(!visible.length)node('li',q?'Aucun document correspondant.':'Aucun document dans cette catégorie.',list).className='hint';};search.oninput=filter;filter();if(scroll)libraryScroll();}
async function openLibraryDocument(id,scroll=true,origin=null){const d=lib.documents.find(x=>String(x.id)===String(id));if(!d){libraryHomePage();return;}libraryCategory=String(d.category_id);libraryDocument=String(d.id);if(scroll)memberRouteWrite('documents',{category:d.category_id,doc:d.id,origin});const c=lib.categories.find(x=>String(x.id)===libraryCategory);const root=librarySubpage();const version=libraryPreviewVersion;if(origin==='memberhome')libraryBack(root,'← Mon espace',()=>history.back());else if(origin==='news')libraryBack(root,'← Actualités',()=>history.back());else if(history.state?.ppqPrev===memberRouteHash('documents'))libraryBack(root,'← Tous les documents',()=>history.back());else libraryBack(root,'← '+(c?.name||'Tous les documents'),()=>memberBack('documents',{category:d.category_id},()=>openLibraryCategory(d.category_id)));const head=node('div',null,root);head.className='library-page-heading';node('h2',d.title,head);if(d.description)node('p',d.description,head).className='hint';const bar=node('div',null,root);bar.className='library-reader-bar';node('span',c?.name||'Document du club',bar).className='hint';if(d.youtube_id){try{await api('activity_video',{id:d.id});}catch(e){if(version===libraryPreviewVersion)node('p',e.message,root);return;}if(version!==libraryPreviewVersion)return;const external=node('a','Voir sur YouTube',bar);external.href='https://www.youtube.com/watch?v='+encodeURIComponent(d.youtube_id);external.target='_blank';external.rel='noopener noreferrer';const player=node('div',null,root);player.className='spirale-player';const frame=node('iframe',null,player);frame.title=d.title;frame.dataset.consent='video';frame.dataset.consentSrc='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(d.youtube_id);frame.allow='accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';if(scroll)libraryScroll();return;}const url='api.php?a=download&id='+encodeURIComponent(d.id);const download=node('a','↓ Télécharger',bar);download.href=url;download.className='btn primary small';const viewer=node('div',null,root);viewer.className='library-reader';const status=node('p','Chargement du document…',viewer);status.className='hint';status.setAttribute('role','status');const help=node('p',null,root);help.className='library-reader-help';const external=node('a','Ouvrir dans un nouvel onglet',help);external.href=url+'&preview=1';external.target='_blank';external.rel='noopener noreferrer';if(scroll)libraryScroll();try{const res=await fetch(url+'&preview=1',{credentials:'same-origin',cache:'no-store'});if(version!==libraryPreviewVersion)return;if(!res.ok)throw Error('Ce document est indisponible ou son accès a été retiré.');const mime=(res.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();if(!['application/pdf','text/plain','image/png','image/jpeg','image/webp'].includes(mime))throw Error('Aperçu indisponible pour ce format.');if(mime==='text/plain'){const content=await res.text();if(version!==libraryPreviewVersion)return;viewer.replaceChildren();node('pre',content,viewer);return;}const blob=await res.blob();if(version!==libraryPreviewVersion)return;libraryPreviewUrl=URL.createObjectURL(new Blob([blob],{type:mime}));viewer.replaceChildren();if(mime==='application/pdf'){const frame=document.createElement('iframe');frame.title=d.title;frame.src=libraryPreviewUrl;viewer.append(frame);}else{const image=node('img',null,viewer);image.alt=d.title;image.src=libraryPreviewUrl;}}catch(e){if(version===libraryPreviewVersion){viewer.replaceChildren();node('p',e.message||'Aperçu indisponible.',viewer).className='hint';}}}
let libraryFilter409='',libraryLimit409=30,libraryAll408=false;$('#libraryAll408').onclick=()=>{libraryAll408=!libraryAll408;draw();};function draw(categoryId){const latest=$('#latestDocs'),grid=$('#docs'),term=$('#q').value.trim().toLocaleLowerCase('fr');latest.replaceChildren();grid.replaceChildren();const matches=d=>[d.title,d.description,lib.categories.find(c=>c.id==d.category_id)?.name].join(' ').toLocaleLowerCase('fr').includes(term);const docs=[...lib.documents].sort((a,b)=>Number(b.id)-Number(a.id)).filter(matches);const metrics=$('#libraryExpandedMetrics');if(metrics){metrics.replaceChildren();for(const [v,t] of [[lib.documents.filter(d=>!d.youtube_id).length,'Documents'],[lib.categories.length,'Catégories'],[lib.documents.filter(d=>d.youtube_id).length,'Vidéos']]){const card=node('div',null,metrics);node('strong',String(v),card);node('span',t,card);}}const expanded=$('#libSection').classList.contains('ppq-workspace-expanded');if(!expanded&&grid.nextElementSibling!==$('#empty'))$('#empty').before(grid);const displayed=docs;const recentSection=latest.closest('.library-latest');const categoryTitle=grid.parentElement.querySelector('.library-section-title');if(expanded&&categoryTitle){categoryTitle.before(recentSection);categoryTitle.after(grid);}for(const d of (term?docs:docs.slice(0,30)))renderLibraryDocument(latest,d);latest.classList.toggle('ppq-latest-scroll',!term);latest.previousElementSibling.querySelector('h3').textContent=term?'Résultats de recherche ('+docs.length+')':'Derniers ajouts';$('#libraryAll408').hidden=true;if(!displayed.length)node('li','Aucun document disponible.',latest).className='hint';for(const c of lib.categories){const items=docs.filter(d=>String(d.category_id)===String(c.id));if(term&&!items.length)continue;const tile=button(grid,'',()=>{openLibraryCategory(c.id);});tile.className='library-category library-category-tile';const heading=node('span',null,tile);const art=node('span',null,heading);art.className='library-folder408';art.innerHTML=c.name==='Vidéo Spirale'?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 7V5h7l2 3h9v12H3z"/></svg>';node('strong',c.name,heading);tile.dataset.libraryKind=c.name==='Vidéo Spirale'?'video':'folder';node('small',items.length+(c.name==='Vidéo Spirale'?' vidéo':' document')+(items.length!==1?'s':''),heading);node('span','›',tile).className='library-tile-arrow';}$('#empty').hidden=!!docs.length||!term;if(categoryId!=null)openLibraryCategory(categoryId);else if(libraryDocument!=null)openLibraryDocument(libraryDocument,false);else if(libraryCategory!=null)openLibraryCategory(libraryCategory,false);else libraryHomePage();}

$('#q').oninput=()=>{libraryFilter409='';libraryLimit409=30;draw();};function showLoginPassword(show){const input=$('#l-code'),b=$('#loginPasswordToggle');input.type=show?'text':'password';b.setAttribute('aria-pressed',String(show));b.title=show?'Masquer le mot de passe':'Afficher le mot de passe';b.setAttribute('aria-label',b.title);b.querySelector('.eye-slash').style.display=show?'':'none';}$('#loginPasswordToggle').onclick=()=>showLoginPassword($('#l-code').type==='password');let signingIn=false;
$('#loginForm').onsubmit=e=>{
 e.preventDefault();if(signingIn)return;
 const credentials={username:$('#l-id').value.trim(),password:$('#l-code').value,remember:$('#l-remember').checked?'1':'0'};
 const submit=e.currentTarget.querySelector('[type=submit]');
 $('#l-err').textContent='';
 if(!credentials.username||!credentials.password){$('#l-err').textContent='Renseignez votre identifiant et votre mot de passe.';return;}
 signingIn=true;submit.disabled=true;
 run(async()=>{try{
 await session();
 try{const result=await api('login',credentials);if(result.catering){$('#l-code').value='';location.assign('traiteur.html');return;}}catch(err){
 if(err.message!=='Identifiants incorrects')throw err;
 const state=await session();
 if(!state.user||![state.user.username,state.user.email].some(v=>v&&v.toLowerCase()===credentials.username.toLowerCase())){$('#l-err').textContent=err.message;return;}
 }
 const notice=$('#ppqLoginNotice');if(notice)notice.hidden=true;
 $('#l-code').value='';showLoginPassword(false);if(!document.documentElement.classList.contains('ppq-ios-app')){tab='memberhome';lastMemberRoute='';if(ppqLoc.hash.startsWith('#membres'))history.replaceState(null,'','#membres');}await paint();}finally{signingIn=false;submit.disabled=false;}});};$('#logout').onclick=()=>run(async()=>{await api('logout');await paint();});
$('#addCat').onsubmit=e=>{e.preventDefault();run(async()=>{await api('cat_add',{name:$('#catName').value,access_roles:JSON.stringify(newCategoryAccess())});e.target.reset();await refresh();});};$('#addDoc').onsubmit=e=>{e.preventDefault();run(async()=>{const f=new FormData();if($('#docKind').value==='video'){const u=new URL($('#docVideo').value);let id='';if(u.hostname==='youtu.be')id=u.pathname.split('/')[1];else if(['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname))id=u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1];if(!id||!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error('Lien YouTube invalide.');f.append('youtube_id',id);}else{const file=$('#docFile').files[0];if(!file||file.size>25*1024*1024)throw Error('Choisissez un document de 25 Mo maximum.');f.append('file',file);}f.append('title',$('#docTitle').value);f.append('description',$('#docDesc').value);f.append('category_id',$('#docCat').value);await api('doc_add',f);e.target.closest('details').open=false;e.target.reset();syncDocKind();await refresh();});};
function syncDocKind(){const video=$('#docKind').value==='video';$('#docFileLabel').hidden=video;$('#docFileLabel').style.display=video?'none':'';$('#docFile').required=!video;$('#docVideoLabel').hidden=!video;$('#docVideoLabel').style.display=video?'':'none';$('#docVideo').required=video;}$('#docKind').onchange=syncDocKind;syncDocKind();
let adminData={users:[],reservations:[]};
const money=n=>Number(n).toLocaleString('fr-FR')+' €';
const roleName=r=>r==='pack_decouverte'?'Pack découverte':roles.find(([v])=>v===r)?.[1]||r;
const viAlphabetical=(a,b)=>String(a.nom||'').localeCompare(String(b.nom||''),'fr',{sensitivity:'base'})||String(a.prenom||'').localeCompare(String(b.prenom||''),'fr',{sensitivity:'base'})||String(a.reference||'').localeCompare(String(b.reference||''),'fr');
const sortedBookings=()=>[...adminData.reservations].sort(viAlphabetical);
function pill(parent,text){const e=node('span',text,parent);e.className='status-pill'+(text==='Effectué'?' completed':['Payé','Actif','Confirmé'].includes(text)?' good':['En attente','À confirmer','Désactivé','Inactif'].includes(text)?' wait':text==='Remboursé'?' refunded':'');return e;}
function record(parent,title,subtitle){const r=node('details',null,parent);r.className='admin-record';const sum=node('summary',null,r);const main=node('span',null,sum);main.className='record-main';node('strong',title,main);node('small',subtitle,main);const meta=node('span',null,sum);meta.className='record-meta';const body=node('div',null,r);body.className='record-detail';return {r,meta,body};}
function field(parent,label,values,value){const l=node('label',label,parent);return select(l,values,value);}
function unpaidPackTotal(data){const assigned=new Set();for(const u of data.users||[])for(const p of Object.values(u.discovery_packs||{}))if(p.reference)assigned.add(p.reference);const packs=new Map();for(const [i,p] of (data.pending_packs||[]).entries())if(!p.reference||!assigned.has(p.reference))packs.set(p.reference||'pending:'+i,p);return [...packs.values()].filter(p=>p.payment==='En attente'&&p.statut!=='Annulé'&&p.status!=='Annulé').reduce((sum,p)=>{const price=Number(p.price);return sum+(Number.isFinite(price)&&price>=0?price:0);},0);}
function updateOverview(){const {users,reservations}=adminData;const overview=$('#adminOverview');overview.replaceChildren();const pending=reservations.filter(x=>x.statut==='En attente'||x.statut==='À confirmer').length;for(const [v,l,target] of [[pending,'En attente de règlement',overview],[money(reservations.filter(x=>x.paiement==='Payé').reduce((n,x)=>n+100*Number(x.nombre),0)),'Encaissé (démo)',overview],[money(reservations.filter(x=>x.paiement==='En attente'&&x.statut!=='Annulé').reduce((n,x)=>n+100*Number(x.nombre),0)+unpaidPackTotal(adminData)),'À encaisser (démo)',overview]]){let t=node('div',null,target);t.className='admin-kpi';node('b',v,t);node('span',l,t);}}

let memberKpiFilter='all';
function matchesMemberKpi(u,filter){return filter==='all'||(filter==='active'&&!!Number(u.active))||(filter==='pending'&&!Number(u.active)&&!!u.pending_approval)||(filter==='admin'&&!!Number(u.is_admin));}
document.addEventListener('click',e=>{
 const list=document.getElementById('adminUsers');if(!list)return;
 for(const row of list.querySelectorAll('details[open][data-user-id]'))if(!row.contains(e.target))row.open=false;
},true);

const ppqFleetCategory={PLANEUR:'Planeur',TMG:'Motoplaneur TMG',REMORQUEUR:'Avion remorqueur',MATERIEL:'Matériel au sol'};
function ppqPage(parent,title,subtitle,back){
 const panel=node('section',null,parent);panel.className='admin-surface ppq-detail-page';const head=node('header',null,panel);head.className='ppq-detail-head';const desc=node('div',null,head);node('h2',title,desc);node('p',subtitle,desc).className='hint';button(head,'← Retour',back).classList.add('small');return panel;
}
function ppqHideSiblings(parent,panel){for(const x of parent.children)if(x!==panel&&!x.hidden){x.hidden=true;x.dataset.ppqDetailHidden='1';}}
function ppqClosePage(parent,panel){panel.remove();for(const x of parent.children)if(x.dataset.ppqDetailHidden){x.hidden=false;delete x.dataset.ppqDetailHidden;}}
function ppqResetMemberProfile(){const panel=document.querySelector('[data-admin-page="users"] .ppq-member-profile');if(panel){const parent=panel.parentElement;ppqClosePage(parent,panel);for(const r of parent.querySelectorAll('#adminUsers details[open]'))r.open=false;}}
function openFleetManager(root,initial){
 memberRouteWrite('mechanics',{view:'fleet'});
 const panel=ppqPage(root,'Parc machines','Les types sont partagés avec la planche, la distribution et les fiches membres.',()=>{ppqClosePage(root,panel);memberBack('mechanics',{},()=>{memberRouteWrite('mechanics');loadMechanics();});});
 panel.classList.add('ppq-fleet-manager');ppqHideSiblings(root,panel);let fleet=initial,term='',category='',statusFilter='';const area=node('div',null,panel),error=node('p','',panel);error.setAttribute('role','status');
 const draw=()=>{area.replaceChildren();const toolbar=node('div',null,area);toolbar.className='ppq-fleet-toolbar';const totals=node('div',null,toolbar);totals.className='ppq-fleet-counts';for(const [n,label] of [[fleet.length,'Au parc'],[fleet.filter(x=>x.active).length,'Actives'],[fleet.filter(x=>!x.active).length,'Retirées']]){const c=node('div',null,totals);node('strong',String(n),c);node('small',label,c);}button(toolbar,'+ Ajouter une machine',()=>edit()).classList.add('primary');
 const filters=node('div',null,area);filters.className='ppq-fleet-filters';const search=node('input',null,filters);search.type='search';search.placeholder='Immatriculation ou modèle';search.setAttribute('aria-label','Rechercher une machine');search.value=term;const cats=field(filters,'Catégorie',[['','Toutes'],...Object.entries(ppqFleetCategory)],category);const state=field(filters,'Statut',[['','Tous'],['active','Actives'],['inactive','Retirées']],statusFilter);const groups=node('div',null,area);groups.className='ppq-fleet-groups';
 function render(){groups.replaceChildren();const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const found=fleet.filter(m=>(!category||m.category===category)&&(!statusFilter||m.active===(statusFilter==='active'))&&norm(m.reg+' '+m.model).includes(norm(term.trim())));if(!found.length)node('p','Aucune machine correspondante.',groups).className='hint';for(const [kind,title] of Object.entries(ppqFleetCategory)){const items=found.filter(m=>m.category===kind).sort((a,b)=>Number(b.active)-Number(a.active)||a.reg.localeCompare(b.reg));if(!items.length)continue;const section=node('section',null,groups);const head=node('h3',title+' · '+items.length,section);head.className='ppq-fleet-heading';const list=node('div',null,section);list.className='ppq-fleet-list';for(const m of items){const row=node('article',null,list);row.className='ppq-fleet-row';const info=node('div',null,row);node('strong',m.reg,info);node('p',m.model||'Type à renseigner',info).className='hint';pill(row,m.active?'Actif':'Retiré').classList.add(m.active?'good':'wait');const actions=node('div',null,row);actions.className='ppq-fleet-actions';button(actions,'Modifier',()=>edit(m));button(actions,m.active?'Retirer':'Réactiver',async()=>{if(m.active&&!confirm('Retirer '+m.reg+' du parc actif ? Les anciens vols seront conservés.'))return;await change('fleet_active',{reg:m.reg,active:m.active?'0':'1'});});}}}
 search.oninput=()=>{term=search.value;render();};cats.onchange=()=>{category=cats.value;render();};state.onchange=()=>{statusFilter=state.value;render();};render();
 };

 async function change(action,values){error.textContent='';try{await api(action,values);fleet=(await api('fleet_list')).fleet;draw();}catch(e){error.textContent=e.message;throw e;}}
 function edit(m=null){const d=pollDialog(m?'Modifier la machine':'Ajouter une machine'),f=node('form',null,d);f.className='poll-form';const reg=socialField(f,'Immatriculation ou nom','text',m?.reg||'',true);reg.maxLength=20;reg.readOnly=!!m;const model=socialField(f,'Modèle (type de machine)','text',m?.model||'',true);model.maxLength=80;model.placeholder='Ex. Pégase';const cat=field(f,'Catégorie',Object.entries(ppqFleetCategory),m?.category||'PLANEUR');const note=node('p','Pour les lâchers, utilisez exactement le même modèle pour les machines de même type.',f);note.className='hint';const status=node('p','',f);const save=node('button','Enregistrer',f);save.className='btn primary';save.type='submit';f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{await change('fleet_save',{original:m?.reg||'',reg:reg.value,model:model.value,category:cat.value});d.close();}catch(e){status.textContent=e.message;}finally{save.disabled=false;}};}
 draw();panel.scrollIntoView({block:'start'});
}

  /* 0.5.4 · Fiche membre : aperçu rapide + page complète modifiable */
  const ppqExpCache = new Map();
  async function ppqMemberExp(id, fresh = false) {
    if (!fresh && ppqExpCache.has(id)) return ppqExpCache.get(id);
    const p = api("member_release_list", { id });
    ppqExpCache.set(id, p);
    try { return await p; } catch (e) { ppqExpCache.delete(id); throw e; }
  }
  const ppqHm = (m) => Math.floor((Number(m) || 0) / 60) + " h " + String((Number(m) || 0) % 60).padStart(2, "0");
  const ppqFr = (d) => (d ? d.split("-").reverse().join("/") : "—");
  function ppqToast(text) {
    document.querySelector(".ppq-toast")?.remove();
    const t = node("div", text, document.body);
    t.className = "ppq-toast";
    t.setAttribute("role", "status");
    setTimeout(() => t.classList.add("out"), 2400);
    setTimeout(() => t.remove(), 2800);
  }
  /* Indicateurs d'expérience récente, communs à l'aperçu et à la fiche */
  function ppqRecency(u, d) {
    const e = d.experience, tot = e.periods.total, out = [];
    const st = (label, count, min, expiry) => {
      const valid = count >= min && expiry && expiry >= e.today;
      const soon = valid && (Date.parse(expiry) - Date.parse(e.today)) / 86400000 < 30;
      out.push({ label, value: count + " / " + min, caption: valid ? "Échéance " + ppqFr(expiry) : "Expérience insuffisante", state: valid ? (soon ? "soon" : "valid") : "warn" });
    };
    if ((u.roles || []).includes("emport_passager")) st("Emport de passagers · 90 j", e.passenger_count, 3, e.passenger_expiry);
    if ((u.roles || []).some((x) => ["pilote_brevete", "instructeur", "eleve_solo"].includes(x)) || tot.flights) {
      st("Treuil · 24 mois", e.launches["Treuil"].count, 5, e.launches["Treuil"].expiry);
      st("Remorquage · 24 mois", e.launches["Remorqué"].count, 5, e.launches["Remorqué"].expiry);
    }
    const md = (e.docs || []).find((x) => x.type === "medical");
    const ok = md?.valid_until && md.valid_until >= e.today;
    const soon = ok && (Date.parse(md.valid_until) - Date.parse(e.today)) / 86400000 < 30;
    out.push({ label: "Certificat médical", value: md?.valid_until ? ppqFr(md.valid_until) : "Non renseigné", caption: md?.valid_until ? (ok ? (soon ? "Expire bientôt" : "Valide") : "Date dépassée") : "Aucun document déclaré", state: md?.valid_until ? (ok ? (soon ? "soon" : "valid") : "warn") : "unknown" });
    return out;
  }
  function ppqQualTags(parent, u) {
    const box = node("div", null, parent);
    box.className = "ppq-quick-releases";
    node("small", "Qualifications", box);
    const row = node("div", null, box);
    const list = (u.roles || []).filter((x) => x !== "pack_decouverte");
    for (const r of list) node("span", roleName(r), row).className = "ppq-tag";
    if (u.is_admin) node("span", u.is_superadmin ? "Super administrateur" : "Administrateur", row).className = "ppq-tag";
    if (!list.length && !u.is_admin) node("span", "Aucune qualification", row).className = "ppq-tag";
    return box;
  }
  const duesOptions=[['unknown','Non renseignée'],['yes','À jour'],['no','Non à jour']];
  function duesBadges(parent,m,alerts=true){
   const fields=[['dues_club','Club'],['dues_fed','Fédération']].filter(([key])=>!alerts||m?.[key]!=='yes');
   if(!fields.length)return;
   const box=node('span',null,parent);box.className='dues-badges';
   node('span','Cotisations',box).className='dues-label';
   for(const [key,label] of fields){
    const value=m?.[key]||'unknown';const b=node('span',label,box);
    b.className='dues-badge';b.dataset.paid=String(value==='yes');
    b.title=label+' · '+(duesOptions.find(([v])=>v===value)?.[1]||'Non renseignée');b.setAttribute('aria-label',b.title);
   }
  }
  function duesAlert(parent,m){duesBadges(parent,m,true);}
  function renderMemberQuick(body, u, r) {
    const q = node("div", null, body);
    q.className = "ppq-quick";duesBadges(q,u,false);
    if (u.history_profile&&!u.history_claim_pending)node("p","Sans compte : il sera créé lors de la première connexion.",q).className="hint ppq-quick-note";
    if (u.pending_approval)
      node("p", u.email_verified ? "Compte à valider : vérifiez les qualifications dans la fiche complète." : "En attente de validation de l’adresse e-mail.", q).className = "hint ppq-quick-note";
    if (u.pack_invite_pending)
      node("p", u.pack_invitation_sent_at ? "Invitation envoyée" : "Invitation à envoyer", q).className = "hint ppq-quick-note";
    const live = node("div", null, q);
    live.className = "ppq-quick-live";
    if (!u.demo_stage_member) {
      const states = node("div", null, live);
      states.className = "ppq-quick-states";
      const kp = node("div", null, live);
      kp.className = "ppq-quick-kpis";
      for (let i = 0; i < 4; i++) node("div", null, kp).className = "ppq-skel";
      let busy = false;
      const load = async () => {
        if (!r.open || busy || live.dataset.loaded) return;
        busy = true;
        try {
          const d = await ppqMemberExp(u.id);
          if (!r.isConnected) return;
          const e = d.experience, rec = e.periods.recent, yr = e.periods.year, last = e.last?.[0];
          kp.replaceChildren();
          for (const [label, value, detail] of [
            ["90 derniers jours", ppqHm(rec.minutes), rec.flights + " vol" + (rec.flights > 1 ? "s" : "")],
            ["Cette année", ppqHm(yr.minutes), yr.flights + " vol" + (yr.flights > 1 ? "s" : "")],
            ["Dernier vol", last ? ppqFr(last.date) : "—", last ? last.model + " · " + ppqHm(last.minutes) : "Aucun vol enregistré"],
            ["Total", ppqHm(e.periods.total.minutes), e.periods.total.flights + " vols"],
          ]) {
            const c = node("div", null, kp);
            node("small", label, c);
            node("strong", value, c);
            node("span", detail, c);
          }
          for (const s of ppqRecency(u, d)) {
            const c = node("div", null, states);
            c.className = "ppq-quick-state";
            c.dataset.state = s.state;
            node("i", null, c);
            const t = node("span", null, c);
            node("small", s.label, t);
            node("strong", s.value, t);
            node("em", s.caption, t);
          }
          if (d.releases.length) {
            const rl = node("div", null, live);
            rl.className = "ppq-quick-releases";
            node("small", "Types lâchés", rl);
            const row = node("div", null, rl);
            for (const x of d.releases) node("span", x.model + (x.source === "manual" ? "" : " · à confirmer"), row).className = "ppq-tag";
          }
          live.dataset.loaded = "1";
        } catch (err) {
          if (r.isConnected) { kp.replaceChildren(); node("p", "Expérience à consulter dans la fiche complète.", live).className = "hint"; live.dataset.loaded = "1"; }
        } finally { busy = false; }
      };
      r.addEventListener("toggle", load);
      if (r.open) void load();
    }
    const actions = node("div", null, q);
    actions.className = "ppq-quick-actions";
    button(actions, "Ouvrir la fiche complète ›", () => openMemberProfile(u)).classList.add("primary", "ppq-profile-link");
    button(actions, "Modifier", () => openMemberProfile(u, "manage"));
  }
  function renderMemberEditor(body, u, reloadMember) {
    const protectedContact = !!u.is_superadmin && u.id !== user.id;const historyOnly=!!u.history_profile&&!u.history_claim_pending;
    const grid = node("div", null, body);
    grid.className = "ppq-manage-grid";
    const card = (title, sub, cls = "") => {
      const c = node("section", null, grid);
      c.className = "ppq-profile-card ppq-manage-card " + cls;
      const h = node("div", null, c);
      h.className = "ppq-profile-card-head";
      node("h3", title, h);
      if (sub) node("p", sub, h);
      return c;
    };
    const fees=card("Cotisations","Suivi manuel du club et de la fédération.","wide");
    const feeGrid=node('div',null,fees);feeGrid.className='record-fields';
    const feeFields=['dues_club','dues_fed'].map((key,i)=>[key,select(node('label',i?'Fédération':'Club',feeGrid),duesOptions,u[key]||'unknown')]);
    /* Identité */
    const idCard = card("Informations personnelles", protectedContact ? "Coordonnées du webmaster : modifiables par lui seul." : "Coordonnées utilisées pour la connexion et les messages du club.", "wide");
    const idf = node("div", null, idCard);
    idf.className = "record-fields";
    const firstEdit = socialField(idf, "Prénom", "text", u.prenom || "", false),
      lastEdit = socialField(idf, "Nom", "text", u.nom || "", false),
      emailEdit = socialField(idf, "Adresse e-mail", "email", u.email || "", false),
      phoneEdit = socialField(idf, "Téléphone", "tel", u.tel || "", false),
      birthEdit = socialField(idf, "Date de naissance", "date", u.birth_date || "", false);
    firstEdit.maxLength = lastEdit.maxLength = 100;
    phoneEdit.placeholder = "06 12 34 56 78 ou +33…";
    birthEdit.parentElement.classList.add("member-birth-field");
    birthEdit.min = "1900-01-01";
    birthEdit.max = new Date().toISOString().slice(0, 10);
    const login = node("label", "Identifiant", idf);
    const li = node("input", null, login);
    li.value = u.username || "";
    li.disabled = true;
    const contactInputs = [firstEdit, lastEdit, emailEdit, phoneEdit, birthEdit];
    contactInputs.forEach((i) => (i.disabled = protectedContact));
    /* Qualifications */
    const qCard = card("Qualifications", "Fonctions exercées au club.");
    const qg = node("div", null, qCard);
    qg.className = "qual-grid";
    const baseRoles = u.pending_approval && !u.pack_invite_pending ? u.requested_roles || [] : u.roles;
    const checks = roles.map(([v, t]) => {
      const l = node("label", null, qg);
      l.className = "qual-choice";
      const c = node("input", null, l);
      c.type = "checkbox";
      c.value = v;
      c.checked = baseRoles.includes(v);
      node("span", t, l);
      return c;
    });
    if (u.pending_approval && !u.pack_invite_pending && u.requested_roles?.length)
      node("p", "Fonctions déclarées à l’inscription, à vérifier avant validation.", qCard).className = "hint";
    /* Droits */
    const rCard = card("Droits et accès", u.id === user.id ? "Vous ne pouvez pas retirer votre propre accès administrateur." : "Indépendants des qualifications. Admin donne accès à tout.");
    const rg = node("div", null, rCard);
    rg.className = "qual-grid";
    const al = node("label", null, rg);
    al.className = "qual-choice ppq-admin-choice";
    const ac = node("input", null, al);
    ac.type = "checkbox";
    ac.checked = !!u.is_admin;
    node("span", "Administrateur", al);
    const permissions = {};
    for (const [key, label] of moduleRights) {
      const l = node("label", null, rg);
      l.className = "qual-choice";
      const c = node("input", null, l);
      c.type = "checkbox";
      c.checked = hasRight({ ...u, is_admin: false }, key);
      permissions[key] = c;
      node("span", label, l);
    }
    const syncRights = () => {
      for (const c of Object.values(permissions)) {
        if (ac.checked) c.checked = true;
        c.disabled = ac.checked || protectedContact;
      }
    };
    ac.addEventListener("change", () => {
      for (const c of Object.values(permissions)) c.checked = ac.checked;
      syncRights();
    });
    /* Compte */
    const aCard = card("Compte", null);
    const af = node("div", null, aCard);
    af.className = "record-fields ppq-one-col";
    const stl = node("label", "État du compte", af);
    const active = select(stl, [["1", "Actif"], ["0", "Désactivé"]], Number(u.active) ? "1" : "0");
    const ver = node("p", null, aCard);
    ver.className = "hint";
    ver.textContent = (u.email_verified ? "Adresse e-mail vérifiée" : "Adresse e-mail non vérifiée") + (u.pending_approval ? " · compte en attente de validation" : "");
    if (u.is_superadmin || u.pack_invite_pending || u.id === user.id) { ac.disabled = true; active.disabled = true; }
    if (u.demo_stage_member||u.history_profile) ac.disabled = true;if(historyOnly){active.disabled=true;emailEdit.disabled=true;ver.textContent="Sans compte de connexion. Les qualifications sont modifiables.";}else if(u.history_claim_pending){ver.textContent+=" · vérifiez l’identité avant de valider la fusion.";}
    syncRights();
    const acts = node("div", null, aCard);
    acts.className = "record-actions";
    if (!u.pending_approval && !u.demo_stage_member && !u.is_superadmin && !u.history_profile)
      button(acts, "Réinitialiser le mot de passe", async () => {
        const password = prompt("Nouveau mot de passe (12 caractères minimum)");
        if (password) { await api("user_reset", { id: u.id, password }); ppqToast("Mot de passe modifié"); }
      });
    if (u.pack_invite_pending)
      button(acts, u.pack_invitation_sent_at ? "Renvoyer le mail de création de compte" : "Envoyer le mail de création de compte", async () => {
        const r = await api("pack_invite", { id: u.id });
        await reloadMember();
        if (r.mail_status !== "accepted") alert("Le serveur n’a pas accepté le mail.");
      });
    /* Documents déclarés (par le membre) */
    const dCard = card("Documents déclarés", "Renseignés par le membre dans « Mes documents ».");
    const dBody = node("div", null, dCard);
    ppqMemberExp(u.id).then((d) => {
      const names = { medical: "Certificat médical", licence: "Licence", spl: "SPL", ppl: "PPL" };
      const docs = d.experience.docs || [];
      if (!docs.length) { node("p", "Aucun document de validité renseigné.", dBody).className = "hint"; return; }
      const g = node("div", null, dBody);
      g.className = "ppq-profile-values";
      for (const x of docs) {
        const c = node("div", null, g);
        node("span", names[x.type] || x.type, c);
        node("strong", x.valid_until ? ppqFr(x.valid_until) : "Sans échéance", c);
      }
    }).catch(() => { node("p", "Documents indisponibles.", dBody).className = "hint"; });
    /* Packs découverte */
    const packs = Object.values(u.discovery_packs || {});
    if (packs.length) {
      const pCard = card("Packs découverte", null, "wide");
      for (const p of packs) {
        const d = node("div", null, pCard);
        d.className = "pack-member-detail";
        node("strong", "Pack " + p.days + " jours · " + money(p.price), d);
        const g = node("div", null, d);
        g.className = "ppq-profile-values";
        const rows = [
          ["Jours restants", Math.max(0, p.days - (p.scheduled_days || []).length) + " / " + p.days],
          ["Paiement", p.payment === "Payé" ? "Payé" + (p.payment_simulated ? " · TEST" : "") : "En attente"],
          ["Demande", p.requested_at ? new Date(p.requested_at).toLocaleDateString("fr-FR") : "—"],
          ["Téléphone", p.tel || "—"],
        ];
        if (p.prenom || p.nom) rows.push(["Participant", [p.prenom, p.nom].filter(Boolean).join(" ")]);
        if (p.birth_date) rows.push(["Date de naissance", ppqFr(p.birth_date)]);
        if (p.weight != null) rows.push(["Poids", p.weight + " kg"]);
        if (p.email) rows.push(["E-mail", p.email]);
        if (p.message) rows.push(["Message", p.message]);
        for (const [k, v] of rows) { const c = node("div", null, g); node("span", k, c); node("strong", v, c); }
        if (p.payment !== "Payé" && ["Espèces", "Billetweb"].includes(p.checkout_mode))
          button(d, "Marquer comme payé", async () => {
            if (!confirm("Confirmer la réception du règlement ?")) return;
            await api("pack_cash_paid", { id: u.id, days: p.days });
            await reloadMember();
          }).classList.add("primary");
      }
    }
    /* Barre d'enregistrement */
    const bar = node("div", null, body);
    bar.className = "ppq-savebar";
    const msg = node("span", "", bar);
    const ba = node("div", null, bar);
    ba.className = "record-actions";
    const snapshot = () => JSON.stringify([contactInputs.map((i) => i.value), checks.map((c) => c.checked), ac.checked, Object.values(permissions).map((c) => c.checked), active.value, feeFields.map(([,input])=>input.value)]);
    let initial = snapshot();
    const rosterKey = (first,last) => [first,last].map(x => String(x||"").normalize("NFD").replace(/\p{M}/gu,"").replace(/œ/gi,"oe").replace(/æ/gi,"ae").replace(/’/g,"'").replace(/[‑–]/g,"-").trim().replace(/\s+/g," ").toUpperCase()).join("|");
    const historicalDuplicate = () => {
      if (protectedContact || historyOnly || u.history_profile || !u.email || u.demo_stage_member || u.is_superadmin) return false;
      const key = rosterKey(firstEdit.value,lastEdit.value);
      const matches = adminData.users.filter(x => Number(x.id)!==Number(u.id) && !x.demo_stage_member && !["admin","webmaster","traiteur"].includes(String(x.username||"").toLowerCase()) && rosterKey(x.prenom,x.nom)===key);
      return matches.length===1 && !!matches[0].history_profile && !matches[0].history_claim_pending && !matches[0].email && !matches[0].active;
    };
    const cancel = button(ba, "Annuler", () => reloadMember(false, true));
    const save = button(ba, u.pending_approval && !u.pack_invite_pending ? "Valider le membre" : "Enregistrer", async () => {
      if (save.disabled) return;
      if (active.value === "1" && u.pending_approval && !u.email_verified) throw Error("Le membre doit d’abord valider son adresse e-mail.");
      if (!protectedContact && emailEdit.value.trim() !== (u.email || "") && !confirm("Modifier l’adresse de connexion / récupération de ce membre ? Vérifiez la nouvelle adresse.")) return;
      const f = new FormData();
      f.set("id", u.id);
      checks.filter((c) => c.checked).forEach((c) => f.append("roles", c.value));
      if (baseRoles.includes("pack_decouverte")) f.append("roles", "pack_decouverte");
      for(const [key,input] of feeFields)f.set(key,input.value);
      f.set("is_admin", ac.checked ? "1" : "0");
      f.set("active", active.value);
      for (const [key, c] of Object.entries(permissions)) if(key!=='access_board_manage'||!ac.checked)f.set(key, c.checked ? "1" : "0");
      if (!protectedContact) {
        f.set("prenom", firstEdit.value);
        f.set("nom", lastEdit.value);
        f.set("email", emailEdit.value);
        f.set("tel", phoneEdit.value);
        f.set("birth_date", birthEdit.value);
      }
      save.disabled = true;
      let result;
      try {
        if (!protectedContact && !historyOnly && !u.history_profile && u.email && emailEdit.value.trim().toLowerCase()===String(u.email).toLowerCase()) {
          const preview=await api("history_merge_preview",{id:u.id,prenom:firstEdit.value,nom:lastEdit.value});
          if(preview.candidate){
            const c=preview.candidate;
            const qualification=(c.roles||[]).map(roleName).join(", ");
            if(confirm("Fusionner la fiche historique « "+c.name+" » avec ce compte ?\n"+c.flights+" vol(s) rattaché(s). Les vols et qualifications seront conservés."+(qualification?"\nQualifications historiques : "+qualification:"")+"\nLe compte de connexion actuel sera conservé.")){
              f.set("history_merge_id",c.id);
            }else if(snapshot()===initial)return;
          }else if(snapshot()===initial && !u.pending_approval){ppqToast("Aucune fiche historique unique à fusionner.");return;}
        }
        result=await api("user_edit", f);
      } finally { save.disabled = false; }
      ppqToast(result?.history_merged ? "Fiches fusionnées · vols et qualifications conservés" : "Fiche enregistrée");
      await reloadMember();
    });
    save.classList.add("primary");
    const paint = () => {
      const dirty = snapshot() !== initial;
      bar.dataset.dirty = dirty ? "1" : "0";
      msg.textContent = dirty ? "Modifications non enregistrées" : u.pending_approval && !u.pack_invite_pending ? "Vérifiez la fiche, choisissez Actif puis validez." : "Aucune modification";
      const duplicate = historicalDuplicate();
      if(duplicate)msg.textContent = dirty ? "Fiche historique correspondante · fusion proposée à l’enregistrement" : "Fiche historique correspondante";
      save.textContent = duplicate && !dirty ? "Fusionner les fiches" : u.pending_approval && !u.pack_invite_pending ? "Valider le membre" : "Enregistrer";
      save.disabled = protectedContact || (!dirty && !duplicate && !(u.pending_approval && !u.pack_invite_pending));
      cancel.hidden = !dirty;
    };
    body.addEventListener("input", paint);
    body.addEventListener("change", paint);
    if (protectedContact) for (const c of [...checks, ...Object.values(permissions),...feeFields.map(([,input])=>input)]) c.disabled = true;
    paint();
  }
  async function openMemberProfile(u, startTab = "exp") {
    const parent = $("#adminUsers").closest('[data-admin-page="users"]');
    const previous = parent.querySelector(".ppq-member-profile");
    if (previous) ppqClosePage(parent, previous);
    memberRouteWrite("users", { view: "member", id: u.id });
    const panel = node("section", null, parent);
    panel.className = "ppq-member-profile ppq-profile-page";
    ppqHideSiblings(parent, panel);
    const top = node("div", null, panel);
    top.className = "ppq-profile-top";
    const leave = () => memberBack("users", {}, () => { memberRouteWrite("users"); if (panel.isConnected) ppqClosePage(parent, panel); });
    button(top, "← Membres", leave);
    /* En-tête */
    const hero = node("header", null, panel);
    hero.className = "ppq-profile-hero";
    node("div", memberLabel(u).split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase(), hero).className = "ppq-profile-avatar";
    const identity = node("div", null, hero);
    identity.className = "ppq-profile-identity";
    node("h2", memberLabel(u), identity);
    node("p", u.is_superadmin ? "Webmaster · Super administrateur" : u.is_admin ? "Administrateur du club" : "Membre du club", identity);
    const badges = node("div", null, identity);
    badges.className = "ppq-profile-badges";
    pill(badges, u.active ? "Actif" : u.pending_approval ? "En attente" : u.history_profile?"Sans compte":"Inactif");
    if (!u.is_superadmin && u.id !== user.id) {
      const del = button(hero, "Supprimer le compte", async () => {
        if (!confirm("Supprimer définitivement " + memberLabel(u) + " ?\n\nSes séjours, demandes de stage et repas seront retirés ; ses vols VI à venir seront à réattribuer. Ses vols restent dans la planche et lui reviendront s’il se réinscrit sous le même nom.")) return;
        await api("user_delete", { id: u.id });
        await reloadMember(true);
      });
      del.classList.add("ppq-danger", "ppq-profile-edit");
    }
    const links = node("div", null, hero);
    links.className = "ppq-profile-contact ppq-contact-links";
    for (const [k, v, href] of [["Tél", u.tel, "tel:" + String(u.tel || "").replace(/[^\d+]/g, "")], ["E-mail", u.email, "mailto:" + u.email]]) {
      if (!v) continue;
      const a = node("a", null, links);
      a.className = "ppq-chip-link";
      a.href = href;
      node("small", k, a);
      node("span", v, a);
    }
    const qualifications = node("div", null, hero);
    qualifications.className = "ppq-profile-qualifications";
    for (const role of (u.roles || []).filter((x) => x !== "pack_decouverte")) pill(qualifications, roleName(role));
    if (!u.roles?.length) node("span", "Aucune qualification renseignée", qualifications).className = "hint";
    const alerts = node("div", null, panel);
    alerts.className = "ppq-profile-alerts";
    alerts.hidden = true;
    /* Onglets */
    const tabs = node("div", null, panel);
    tabs.className = "ppq-profile-tabs";
    tabs.setAttribute("role", "tablist");
    const expPane = node("div", null, panel);
    expPane.className = "ppq-profile-content";
    const managePane = node("div", null, panel);
    managePane.className = "ppq-profile-manage";
    const tabBtns = {};
    const show = (k) => {
      expPane.hidden = k !== "exp";
      managePane.hidden = k !== "manage";
      for (const [n, b] of Object.entries(tabBtns)) { b.setAttribute("aria-selected", String(n === k)); b.classList.toggle("primary", n === k); }
    };
    for (const [k, label] of [["exp", "Expérience"], ["manage", "Fiche et droits"]]) {
      const b = button(tabs, label, () => show(k));
      b.setAttribute("role", "tab");
      tabBtns[k] = b;
    }
    const reloadMember = async (deleted = false, cancelOnly = false) => {
      if (cancelOnly) { managePane.replaceChildren(); renderMemberEditor(managePane, u, reloadMember); return; }
      ppqExpCache.delete(u.id);
      await admin();
      if (!panel.isConnected || tab !== "users") return;
      const fresh = adminData.users.find((x) => Number(x.id) === Number(u.id));
      ppqClosePage(parent, panel);
      if (deleted || !fresh) { leave(); ppqToast("Membre supprimé"); return; }
      await openMemberProfile(fresh, "manage");
    };
    renderMemberEditor(managePane, u, reloadMember);
    show(startTab);
    const note = node("p", "Chargement du carnet de vol…", expPane);
    note.className = "hint";
    note.setAttribute("role", "status");
    const content = node("div", null, expPane);
    content.className = "ppq-profile-content";
    panel.scrollIntoView({ block: "start" });
    let data, period = "total";
    const editAllowed = !u.is_admin || u.id === user.id || user.is_superadmin;
    const fmt = ppqHm, fr = ppqFr;
    const plural = (n, unit) => String(n) + " " + unit + (n === 1 ? "" : "s");
    function block(parent, title, sub) {
      const x = node("section", null, parent);
      x.className = "ppq-profile-card";
      const h = node("div", null, x);
      h.className = "ppq-profile-card-head";
      node("h3", title, h);
      if (sub) node("p", sub, h);
      return x;
    }
    function values(parent, items) {
      const grid = node("div", null, parent);
      grid.className = "ppq-profile-values";
      for (const [label, value] of items) { const x = node("div", null, grid); node("span", label, x); node("strong", value, x); }
      return grid;
    }
    function releaseRow(parent, r, kind) {
      const row = node("article", null, parent);
      row.className = "ppq-profile-release-row";
      const info = node("div", null, row);
      node("strong", r.model, info);
      if (r.date) node("small", fr(r.date), info);
      const manual = r.source === "manual";
      pill(row, manual ? "Confirmé" : r.date && r.date < data.cutoff ? "Historique" : "Solo observé").classList.add(manual ? "good" : "wait");
      if (editAllowed) {
        button(row, manual ? "Modifier" : "Confirmer", () => edit(r, kind));
        button(row, "Retirer", async () => {
          if (!confirm("Retirer ce lâcher de la fiche du membre ?")) return;
          await api("member_release_delete", { id: u.id, kind, model: r.model });
          await load();
        }).classList.add("ppq-profile-remove");
      }
    }
    function draw() {
      content.replaceChildren();
      const e = data.experience, tot = e.periods.total;
      const rec = ppqRecency(u, data);
      alerts.replaceChildren();
      for (const s of rec.filter((x) => x.state === "warn" || x.state === "soon")) {
        const a = node("div", null, alerts);
        a.className = "ppq-profile-alert";
        a.dataset.state = s.state;
        node("strong", s.label, a);
        node("span", s.caption, a);
      }
      alerts.hidden = !alerts.children.length;
      /* 1. Expérience récente + lâchers */
      const columns = node("div", null, content);
      columns.className = "ppq-profile-columns";
      const recent = block(columns, "Expérience récente", "Situation au " + fr(e.today) + " · d’après le carnet de vol");
      const recGrid = node("div", null, recent);
      recGrid.className = "ppq-profile-states";
      for (const s of rec) {
        const c = node("div", null, recGrid);
        c.className = "ppq-profile-state";
        c.dataset.state = s.state;
        node("small", s.label, c);
        node("strong", s.value, c);
        node("span", s.caption, c);
      }
      node("p", "Indicateurs informatifs : la fiche ne valide pas à elle seule une autorisation de vol.", recent).className = "hint ppq-profile-footnote";
      const releases = block(columns, "Lâchers et modes de lancement", "Une observation de solo est à confirmer par le club.");
      const solo = data.solo && !data.solo.deleted ? data.solo : null;
      const soloRow = node("div", null, releases);
      soloRow.className = "ppq-profile-solo";
      const soloInfo = node("div", null, soloRow);
      node("small", "Premier solo", soloInfo);
      node("strong", solo ? fr(solo.date) : "Non renseigné", soloInfo);
      if (solo) pill(soloRow, solo.manual ? "Confirmé" : solo.date < data.cutoff ? "Historique" : "Solo observé");
      if (editAllowed) button(soloRow, solo ? (solo.manual ? "Modifier" : "Confirmer") : "Renseigner", () => edit(solo ? { model: "Solo", date: solo.date } : null, "solo"));
      for (const name of ["Treuil", "Remorquage"]) {
        const r = data.launch_releases.find((x) => x.model === name);
        if (r) releaseRow(releases, r, "launch");
        else {
          const row = node("div", null, releases);
          row.className = "ppq-profile-release-row is-empty";
          const info = node("div", null, row);
          node("strong", name, info);
          node("small", "Non renseigné", info);
          if (editAllowed) button(row, "Renseigner", () => edit({ model: name, date: "" }, "launch"));
        }
      }
      /* 2. Lâchers par type */
      const types = block(content, "Lâchers par type de planeur", "Indépendants de l’immatriculation de la machine");
      const typeList = node("div", null, types);
      typeList.className = "ppq-profile-type-grid";
      for (const r of data.releases) releaseRow(typeList, r, "type");
      if (!data.releases.length) node("p", "Aucun type renseigné.", typeList).className = "hint";
      if (editAllowed) button(types, "+ Ajouter un type", () => edit(null, "type")).style.justifySelf = "start";
      /* 3. Expérience totale */
      const activity = block(content, "Expérience totale", "Vols terminés et attribués dans la planche");
      const switching = node("div", null, activity);
      switching.className = "ppq-profile-segments";
      for (const [key, label] of [["total", "Tout l’historique"], ["year", "Cette année"], ["recent", "90 derniers jours"]]) {
        const b = button(switching, label, () => { period = key; draw(); });
        b.setAttribute("aria-pressed", String(period === key));
        b.classList.toggle("primary", period === key);
      }
      const stats = e.periods[period];
      const kpis = node("div", null, activity);
      kpis.className = "ppq-profile-kpis";
      for (const [label, value, detail] of [
        ["Heures de vol", fmt(stats.minutes), fmt(stats.glider_minutes) + " en planeur · " + fmt(stats.tmg_minutes) + " en TMG"],
        ["Vols", String(stats.flights), plural(stats.solo, "solo")],
        ["Pilote enregistré", fmt(stats.cdb_minutes), fmt(stats.dual_minutes) + " en double reçu"],
        ["Instruction donnée", fmt(stats.instruction_minutes), "Temps enregistré en place pilote"],
      ]) {
        const c = node("article", null, kpis);
        node("small", label, c);
        node("strong", value, c);
        node("span", detail, c);
      }
      const extra = [];
      if (u.roles.includes("remorqueur") || tot.tow)
        extra.push(["Remorquages", String(stats.tow)], ["Temps remorqué", fmt(stats.tow_minutes) + (stats.tow_missing ? " · " + stats.tow_missing + " sans durée" : "")]);
      if (u.roles.includes("treuilleur") || tot.winch) extra.push(["Lancements effectués au treuil", String(stats.winch)]);
      extra.push(["Lancements en place pilote · treuil", String(stats.launch_winch)], ["Lancements en place pilote · remorqué", String(stats.launch_tow)]);
      if (stats.copilot) extra.push(["Vols en co-pilote (hors total)", stats.copilot + " · " + fmt(stats.copilot_minutes)]);
      values(activity, extra);
      /* 4. Modèles + derniers vols */
      const lower = node("div", null, content);
      lower.className = "ppq-profile-columns";
      const machines = block(lower, "Activité par machine", "Par modèle lorsqu’il est renseigné, sinon par immatriculation");
      if (!e.models.length) node("p", "Aucun vol attribué.", machines).className = "hint";
      const max = Math.max(1, ...e.models.map((x) => x.minutes));
      for (const m of e.models) {
        const row = node("div", null, machines);
        row.className = "ppq-profile-bar-row";
        const head = node("div", null, row);
        node("strong", m.label, head);
        node("span", fmt(m.minutes) + " · " + plural(m.flights, "vol"), head);
        const track = node("div", null, row);
        track.className = "ppq-profile-track";
        node("div", null, track).style.width = (100 * m.minutes) / max + "%";
      }
      const last = block(lower, "Derniers vols", "Les " + (e.last.length || 8) + " derniers vols attribués");
      if (!e.last.length) node("p", "Aucun vol enregistré.", last).className = "hint";
      for (const r of e.last) {
        const row = node("div", null, last);
        row.className = "ppq-profile-last";
        const a = node("div", null, row);
        node("strong", r.model, a);
        node("small", fr(r.date) + " · " + r.aircraft, a);
        const b = node("div", null, row);
        node("strong", r.type || "Non renseigné", b);
        node("small", [r.position, r.launch].filter(Boolean).join(" · "), b);
        node("strong", fmt(r.minutes), row);
      }
    }
    function edit(r, kind) {
      const d = pollDialog(kind === "type" ? "Lâcher par type de planeur" : kind === "launch" ? "Lâcher mode de lancement" : "Premier solo"),
        f = node("form", null, d);
      f.className = "poll-form";
      let model = null;
      if (kind === "type") {
        model = socialField(f, "Modèle du planeur", "text", r?.model || "", true);
        model.maxLength = 80;
        model.readOnly = !!r;
        const dl = node("datalist", null, f);
        dl.id = "ppq-release-models";
        model.setAttribute("list", dl.id);
        for (const n of [...new Set(data.fleet.filter((m) => m.category === "PLANEUR" && m.model).map((m) => m.model))]) node("option", n, dl).value = n;
      } else if (kind === "launch") node("strong", r.model, f);
      const date = kind === "solo" ? socialField(f, "Date du premier solo (facultative)", "date", r?.date || "", false) : null;
      if (date) date.max = data.experience.today;
      const status = node("p", "", f);
      const save = node("button", "Enregistrer", f);
      save.type = "submit";
      save.className = "btn primary";
      f.onsubmit = async (ev) => {
        ev.preventDefault();
        save.disabled = true;
        try {
          await api("member_release_save", { id: u.id, kind, model: model?.value || r?.model || "", date: date?.value ?? r?.date ?? "" });
          d.close();
          await load();
        } catch (err) { status.textContent = err.message; } finally { save.disabled = false; }
      };
    }
    async function load(fresh = true) {
      try {
        data = await ppqMemberExp(u.id, fresh);
        if (!panel.isConnected) return;
        note.textContent = "";
        note.hidden = true;
        draw();
      } catch (e) { note.hidden = false; note.textContent = e.message; }
    }
    await load(true);
  }



function renderUsers(){
 const list=$('#adminUsers'),expanded=new Set([...list.querySelectorAll('details[open][data-user-id]')].map(e=>e.dataset.userId));list.replaceChildren();
 const normSearch=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const q=normSearch($('#userSearch').value).trim(), filter=$('#roleFilter').value;
 const items=adminData.users.filter(u=>matchesMemberKpi(u,memberKpiFilter)&&(!filter||(filter==='admin'?isAdminUser(u):filter.startsWith('access_')?hasRight(u,filter):filter==='none'?!u.roles.length:filter.startsWith('pack-')?u.roles.includes('pack_decouverte')&&Object.values(u.discovery_packs||{}).some(p=>String(p.days)===filter.slice(5)):u.roles.includes(filter)))&&normSearch([u.username,u.prenom||'',u.nom||'',u.email||'',...u.roles.map(roleName),...Object.values(u.discovery_packs||{}).map(p=>'Pack '+p.days+' jours'),u.is_admin?'Administrateur':''].join(' ')).includes(q));
 items.sort((a,b)=>{const cmp=(x,y)=>String(x||'').localeCompare(String(y||''),'fr',{sensitivity:'base'});return cmp(a.nom||a.username,b.nom||b.username)||cmp(a.prenom,b.prenom)||cmp(a.username,b.username);});
 $('#userCount').textContent=items.length+' compte(s) · '+adminData.users.length+' au total';const page=list.closest('[data-admin-page="users"]');let dash=page.querySelector('.member-dashboard');if(!dash){dash=node('div',null,null);dash.className='desktop-extra member-dashboard';page.insertBefore(dash,page.querySelector('#newUserDetails'));}dash.replaceChildren();const all=adminData.users;
 for(const [key,label] of [['all','Comptes'],['active','Actifs'],['pending','En attente de validation'],['admin','Administrateurs']]){
  const k=node('button',null,dash);k.className='admin-kpi member-filter-kpi';k.type='button';k.dataset.memberFilter=key;k.setAttribute('aria-pressed',String(memberKpiFilter===key));k.title=key==='all'?'Afficher tous les comptes':'Filtrer : '+label;
  k.onclick=()=>{memberKpiFilter=memberKpiFilter===key?'all':key;$('#userSearch').value='';$('#roleFilter').value='';renderUsers();dash.querySelector('[data-member-filter="'+key+'"]')?.focus();};
  node('b',String(all.filter(u=>matchesMemberKpi(u,key)).length),k);node('span',label,k);
 }

 for(const u of items){
  const {r,meta,body}=record(list,memberLabel(u),u.id===user.id?'Votre compte':(u.email||(u.history_profile?'Sans compte':'Compte du club')));r.dataset.userId=String(u.id);r.classList.toggle('inactive-member',!Number(u.active));r.open=expanded.has(String(u.id));meta.classList.add('member-tags');

  if(u.roles.includes('pack_decouverte'))for(const p of Object.values(u.discovery_packs||{})){const t=pill(meta,'Pack '+p.days+' jours · '+(p.payment==='Payé'?'Payé':'Non payé')+(p.payment_simulated?' · TEST':''));t.classList.add('discovery-pack-tag');if(p.payment!=='Payé')t.classList.add('wait');} if(u.pack_invitation_sent_at)pill(meta,'E-mail envoyé','good');if(u.demo_stage_member)pill(meta,'Compte de démonstration');if(u.is_admin)pill(meta,u.is_superadmin?'Super administrateur':'Administrateur');for(const v of u.roles){if(v==='pack_decouverte')continue;const t=pill(meta,roleName(v));t.classList.add('stage-qualification');t.dataset.qualification=v;}if(!u.roles.length&&!u.is_admin&&!Object.keys(u.discovery_packs||{}).length)pill(meta,'Sans qualification');if(!u.pack_invite_pending){if(u.pending_approval)pill(meta,u.email_verified?'À valider par le club':'E-mail non validé');else if(!u.active&&!u.history_profile)pill(meta,'Inactif');}
  renderMemberQuick(body,u,r);

 }if(!items.length)node('p','Aucun compte ne correspond.',list);
}
function wireBulkRow(r,check,active){const summary=r.querySelector('summary');r.classList.toggle('bulk-row-active',active);if(!active)return;r.open=false;const paint=()=>summary.classList.toggle('bulk-selected',check.checked);paint();check.addEventListener('change',paint);summary.addEventListener('click',e=>{if(e.target===check)return;e.preventDefault();if(!check.disabled){check.checked=!check.checked;check.dispatchEvent(new Event('change',{bubbles:true}));}});}
function openedBookings(list){return new Set([...list.querySelectorAll('details[open][data-booking-id]')].map(e=>e.dataset.bookingId));}
function renderBookingRecord(list,x,expanded){const {r,meta,body}=record(list,x.prenom+' '+x.nom,x.reference+' · '+x.nombre+' vol(s) · '+money(100*x.nombre)+' · '+x.mode);r.dataset.bookingId=String(x.id);r.open=expanded.has(String(x.id));pill(meta,x.paiement);if(x.payment_simulated)pill(meta,'Aucun règlement réel');if(x.statut!==x.paiement)pill(meta,x.statut);const infos=node('div',null,body);infos.className='record-fields';for(const [k,v] of [['E-mail',x.email],['Téléphone',x.tel],['Disponibilités',x.dispo],['Dates proposées',(x.availability_dates||[]).map(stageDate).join(' · ')],['Poids',x.poids+' kg'],['Date de demande',new Date(x.created_at).toLocaleDateString('fr-FR')],['Message',x.message]]){const info=node('div',null,infos);node('small',k,info).className='hint';node('p',v||'—',info);}const controls=node('div',null,body);controls.className='record-fields';const p=field(controls,'Paiement',['En attente','Payé','Remboursé'].map(v=>[v,v==='En attente'?'Non payé':v]),x.paiement);const st=field(controls,'Statut du vol',['En attente','Confirmé','Effectué','Annulé','Vol reporté'].map(v=>[v,v]),x.statut);const planningNote=node('p',x.planning?'Créneau : '+x.planning.date+' à '+x.planning.time+' · '+(adminData.users.find(u=>u.id===x.planning.pilot_id)?.username||'Pilote à vérifier'):'Aucun créneau planifié.',body);planningNote.className='hint';const actions=node('div',null,body);actions.className='vi-booking-actions';if(!['Annulé','Effectué'].includes(x.statut)&&(x.paiement==='Payé'||x.mode==='Espèces')){button(actions,x.planning?'Modifier le créneau':'Planifier le vol',async()=>{activateTab('planning');await loadPlanning();editPlanning(x.id);openPlanEditor();});}const mailLabels={accepted:'E-mail transmis au serveur mail',failed:'Échec d’envoi — enregistrer de nouveau pour réessayer',pending:'Envoi indéterminé — vérifier avant de renvoyer',skipped:'Non envoyé (adresse invalide)'};for(const [key,label] of [['request_mail','Demande reçue'],['confirmation_mail','Confirmation'],['planning_mail','Rendez-vous'],['reminder_mail','Relance règlement']]){const mailNote=node('p',label+' : '+(x[key]?mailLabels[x[key].status]||'Statut inconnu':'Pas encore envoyé'),body);mailNote.className='hint';}if(x.paiement==='En attente'&&!['Confirmé','Annulé','Effectué','Vol reporté'].includes(x.statut))button(actions,'Envoyer un e-mail de panier abandonné',async()=>{if(!confirm('Relancer '+x.prenom+' '+x.nom+' au sujet de son règlement ?'))return;const r=await api('reservation_reminder',{id:x.id});await admin();alert(mailLabels[r.mail_status]||'Relance enregistrée.');});if(['Confirmé','Vol reporté'].includes(x.statut)&&x.paiement!=='Remboursé')button(actions,'Renvoyer les bons et le lien de disponibilités',async()=>{if(!confirm('Envoyer un nouvel e-mail de confirmation avec le lien ?'))return;const r=await api('reservation_availability_mail',{id:x.id});await admin();alert(mailLabels[r.mail_status]||'Envoi enregistré.');});if(x.paiement==='En attente'&&!['Annulé','Effectué'].includes(x.statut)){const paid=button(actions,x.mode==='Billetweb'?'Vérifier le paiement':'Marquer payé',async()=>{if(x.mode!=='Billetweb'&&!confirm('Confirmer la réception du paiement de '+x.prenom+' '+x.nom+' ?'))return;paid.disabled=true;try{const result=await api('reservation_mark_paid',{id:x.id});await admin();if(result.confirmed===false){alert(result.reason==='ambiguous'?'Plusieurs demandes ou commandes correspondent : rapprochement manuel nécessaire.':result.reason==='rate_limit'?'Vérification récente : réessayez dans quelques secondes.':result.unavailable?'API Billetweb indisponible.':'Aucun paiement Billetweb correspondant trouvé.');return;}alert('Paiement enregistré, vol confirmé. '+(mailLabels[result.mail_status]||'Confirmation déjà enregistrée.'));}finally{paid.disabled=false;}});paid.classList.add('primary');}p.onchange=()=>{if(p.value==='Remboursé')st.value='Annulé';else if(p.value==='Payé'&&st.value!=='Effectué')st.value='Confirmé';else if(p.value==='En attente')st.value='En attente';};const save=button(actions,'Enregistrer',async()=>{await api('reservation_edit',{id:x.id,paiement:p.value,statut:st.value});r.open=false;await admin();});save.classList.add('primary');const del=button(actions,'Supprimer définitivement le VI',async()=>{if(!confirm('Retirer cette réservation et son créneau ? Une trace privée sera conservée. Aucun remboursement ni e-mail automatique.'))return;await api('reservation_delete',{id:x.id});await admin();});del.style.color='var(--md-error)';const deleteRow=node('div',null,actions);deleteRow.className='vi-booking-delete-row';deleteRow.append(del);body.append(actions);}
let bulkBookingMode=false;const bulkBookingIds=new Set();
$('#bulkBookingToggle').onclick=()=>{bulkBookingMode=!bulkBookingMode;bulkBookingIds.clear();renderBookings();};
function bulkActions(items){const root=$('#bulkBookingActions');root.replaceChildren();root.hidden=!bulkBookingMode;$('#bulkBookingToggle').textContent=bulkBookingMode?'Quitter la sélection':'Sélectionner';if(!bulkBookingMode)return;const ids=items.map(x=>String(x.id));for(const id of bulkBookingIds)if(!ids.includes(id))bulkBookingIds.delete(id);node('strong',bulkBookingIds.size+' sélectionnée(s)',root);button(root,'Tout sélectionner (archives incluses)',()=>{ids.forEach(id=>bulkBookingIds.add(id));renderBookings();});button(root,'Tout désélectionner',()=>{bulkBookingIds.clear();renderBookings();});for(const [action,label] of [['paid','Marquer payé'],['complete','Marquer effectué'],['refund','Marquer remboursé'],['pending','Remettre en attente'],['cancel','Annuler'],['delete','Supprimer']]){const b=button(root,label,async()=>{if(!bulkBookingIds.size||!confirm(label+' : '+bulkBookingIds.size+' réservation(s) ?'+(action==='delete'?' Une trace privée sera conservée. Aucun remboursement automatique.':'')))return;try{const result=await api('reservation_bulk',{ids:JSON.stringify([...bulkBookingIds]),operation:action});bulkBookingIds.clear();await admin();const mails=result.mail_results||[];if(mails.length)alert('Confirmations : '+mails.filter(m=>m.status==='accepted').length+' acceptée(s) par le serveur mail, '+mails.filter(m=>m.status!=='accepted').length+' non envoyée(s).');}catch(e){alert(e.message);}});b.disabled=!bulkBookingIds.size;if(action==='delete')b.classList.add('bulk-danger');}}
document.addEventListener('click',e=>{const list=document.getElementById('adminBookings');if(!list||e.target.closest('dialog[open]'))return;for(const row of list.querySelectorAll('details.admin-record[open]'))if(!row.contains(e.target))row.open=false;},true);
function renderBookings(){const list=$('#adminBookings');const expanded=openedBookings(list),archiveOpen=!!list.querySelector('.booking-archive[open]');list.replaceChildren();const q=$('#bookingSearch').value.toLowerCase().trim(),pf=$('#paymentFilter').value,sf=$('#flightFilter').value;const items=sortedBookings().filter(x=>(!pf||x.paiement===pf)&&(!sf||x.statut===sf)&&[x.prenom,x.nom,x.reference,x.email,x.tel].join(' ').toLowerCase().includes(q));$('#bookingCount').textContent=items.length+' réservation(s) · '+adminData.reservations.length+' au total';bulkActions(items);const isArchived=x=>x.statut==='Annulé'||(x.paiement==='Payé'&&x.statut==='Effectué');const archived=items.filter(isArchived);const active=items.filter(x=>!isArchived(x));const archive=document.createElement('details');archive.className='booking-archive';archive.open=archiveOpen||!!q||!!pf||!!sf;node('summary','Archives · '+archived.length+' vol(s) effectué(s) ou annulé(s)',archive);const archiveList=node('div',null,archive);if(active.length||archived.length)node('h3','Vol découverte',list).className='ppq-booking-section';for(const x of [...active,...archived]){const target=isArchived(x)?archiveList:list;renderBookingRecord(target,x,expanded);{const r=target.lastElementChild;const check=node('input',null,null);check.type='checkbox';check.className='bulk-booking-check';check.hidden=!bulkBookingMode;check.checked=bulkBookingIds.has(String(x.id));check.setAttribute('aria-label','Sélectionner '+x.prenom+' '+x.nom);check.onclick=e=>e.stopPropagation();check.onkeydown=e=>{if(e.key===' '||e.key==='Enter')e.stopPropagation();};check.onchange=()=>{if(check.checked)bulkBookingIds.add(String(x.id));else bulkBookingIds.delete(String(x.id));bulkActions(items);};r.querySelector('summary').prepend(check);wireBulkRow(r,check,bulkBookingMode);}}const packs=(adminData.pending_packs||[]).filter(p=>(!pf||(p.payment||'En attente')===pf)&&(!sf||sf==='Confirmé')&&[p.prenom,p.nom,p.reference,p.email,p.tel].join(' ').toLowerCase().includes(q)).sort(viAlphabetical);if(packs.length)node('h3','Pack découverte',list).className='ppq-booking-section';for(const p of packs){const {r,meta,body}=record(list,p.prenom+' '+p.nom,p.email+' · '+p.reference);r.dataset.packReference=String(p.reference);pill(meta,'Pack '+p.days+' jours');pill(meta,p.payment==='Payé'?'Payé':'Non payé',p.payment==='Payé'?'good':'wait');if(p.payment_simulated)pill(meta,'TEST');const dates=p.scheduled_days||[];node('h4','Jours restants : '+Math.max(0,p.days-dates.length)+' / '+p.days,body);node('p','Journées réservées : '+(dates.map(stageDate).join(', ')||'Aucune'),body);node('p',money(p.price)+' · '+p.checkout_mode+' · '+p.tel,body);if(p.message)node('p',p.message,body);const actions=node('div',null,body);actions.className='vi-booking-actions';button(actions,'Inscrire en tant que membre',()=>run(async()=>{if(!confirm('Transférer ce participant dans Membres et lui envoyer un e-mail de création de compte ?'))return;const r=await api('pack_pool_convert',{reference:p.reference});await admin();node('p',r.mail_status==='accepted'?'Membre créé · E-mail envoyé (accepté par le serveur de messagerie).':'Membre créé · Échec de l’envoi du mail.',list).setAttribute('role','status');}));if(p.payment!=='Payé'&&['Espèces','Billetweb'].includes(p.checkout_mode)){const paid=button(actions,'Marquer payé',async()=>{if(!confirm('Confirmer la réception du paiement de '+p.prenom+' '+p.nom+' ?'))return;paid.disabled=true;try{await api('pack_pool_paid',{reference:p.reference});await admin();}finally{paid.disabled=false;}});paid.classList.add('primary');}const del=button(actions,'Supprimer définitivement le pack',async()=>{if(!confirm('Retirer ce pack et ses journées réservées ? Une trace privée sera conservée. Aucun remboursement ni e-mail automatique.'))return;del.disabled=true;try{await api('pack_pool_delete',{reference:p.reference});await admin();}finally{del.disabled=false;}});del.style.color='var(--md-error)';const deleteRow=node('div',null,actions);deleteRow.className='vi-booking-delete-row';deleteRow.append(del);}if(archived.length)list.appendChild(archive);$('#bookingCount').textContent=(items.length+packs.length)+' réservation(s) · '+(adminData.reservations.length+(adminData.pending_packs||[]).length)+' au total';if(!items.length&&!packs.length)node('p','Aucune réservation ne correspond.',list);}
for(const id of ['bookingSearch','paymentFilter','flightFilter'])$('#'+id).addEventListener(id==='bookingSearch'?'input':'change',renderBookings);for(const id of ['userSearch','roleFilter'])$('#'+id).addEventListener(id==='userSearch'?'input':'change',renderUsers);
window.ppqRefreshBWBookings=()=>admin();
async function admin(){if(tab==='bookings'){try{await api('bw_direct_verify_admin');}catch(e){}}const [{users,pending_packs},{reservations}]=await Promise.all([api('users'),api('reservations')]);adminData={users,reservations,pending_packs:pending_packs||[]};updateOverview();renderUsers();renderBookings();if(tab==='planning'||tab==='bookings')await loadPlanning();$('#exportBookings').onclick=()=>{const keys=['reference','created_at','prenom','nom','email','tel','nombre','dispo','poids','message','mode','paiement','statut'];const cell=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"';const csv='\ufeff'+[keys.join(';'),...reservations.map(x=>keys.map(k=>cell(x[k])).join(';'))].join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='reservations.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};}

const addAdmin=$('#addUser [name=is_admin]');function syncNewRights(){for(const [k] of moduleRights){const c=$('#addUser [name='+k+']');if(addAdmin.checked)c.checked=true;c.disabled=addAdmin.checked;}}addAdmin.addEventListener('change',syncNewRights);syncNewRights();
$('#addUser').onsubmit=e=>{e.preventDefault();run(async()=>{const f=new FormData(e.target);for(const [k] of moduleRights)if(k!=='access_board_manage'||!addAdmin.checked)f.set(k,addAdmin.checked||$('#addUser [name='+k+']').checked?'1':'0');f.set('username',f.get('email'));const result=await api('user_add',f);e.target.reset();syncNewRights();$('#newUserDetails').open=false;await admin();let msg=$('#ppqUserCreatedStatus');if(!msg){msg=node('p','',null);msg.id='ppqUserCreatedStatus';msg.className='hint';msg.setAttribute('role','status');$('#newUserDetails').after(msg);}msg.textContent=result.mail_status==='accepted'?'Compte actif créé. E-mail de création du mot de passe envoyé.':'Compte actif créé, mais l’envoi de l’e-mail a échoué. Le membre peut utiliser « Mot de passe oublié ».';});};

function weekStart(d){const x=new Date(d);x.setHours(12,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x;}
function dayKey(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function plusDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x;}
let planWeek=weekStart(new Date()),planEvents=[],viMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1),viDay=null;
function endTime(e){const n=Number(e.time.slice(0,2))*60+Number(e.time.slice(3))+Number(e.duration);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
async function loadPlanning(){if(!canPlanRead(user))return;const who=user.id;const result=await api('planning');if(!user||user.id!==who||!canPlanRead(user))return;planEvents=result.events;$('#planningHint').textContent=isAdminUser(user)?'Planifiez les demandes, avec ou sans pilote VI. Les pilotes VI peuvent se positionner sur les créneaux libres.':(user.roles.includes('pilote_vi')?'Positionnez-vous sur les vols libres. Cliquez sur vos vols pour consulter les coordonnées des passagers ou vous retirer du créneau.':'Consultez les vols programmés. La planification est réservée aux administrateurs.');$('#planAdmin').hidden=!isAdminUser(user);renderPlanning();if(isAdminUser(user))renderPlanAdmin();}
function openViNote(e,trigger){if(!user||e.pilot_id!==user.id||!canPlanRead(user))return;const modal=document.createElement('dialog');modal.className='vi-note-dialog';modal.setAttribute('aria-labelledby','vi-note-title');const note=node('div',null,modal);note.className='vi-note';const close=button(note,'×',()=>modal.close());close.classList.add('vi-note-close');close.setAttribute('aria-label','Fermer les informations du vol');close.title='Fermer';node('p','VOL DÉCOUVERTE · VOTRE VOL',note).className='eyebrow';const title=node('h2',e.nom,note);title.id='vi-note-title';node('p',e.date.split('-').reverse().join('/')+' · '+e.time+' – '+endTime(e),note);node('p',e.nombre+' vol(s) · '+e.statut,note).className='hint';const detail=node('div',null,note);detail.className='vi-passenger';node('b','Informations passager(s)',detail);for(const [label,value] of [['Téléphone',e.tel],['E-mail',e.email],['Poids',e.poids?e.poids+' kg':''],['Disponibilités',e.dispo],['Message',e.message]]){const field=node('div',null,detail);node('small',label,field);if(label==='Téléphone'&&value&&/^\+?[0-9\s().-]+$/.test(value)){const a=node('a',value,field);a.href='tel:'+value.replace(/[^+0-9]/g,'');}else if(label==='E-mail'&&value&&/^[^\s@]+@[^\s@]+$/.test(value)){const a=node('a',value,field);a.href='mailto:'+encodeURIComponent(value).replace('%40','@');}else{node('span',value||'Non renseigné',field);}}if(!['Annulé','Effectué'].includes(e.statut)){const release=button(detail,'Me retirer du vol',async()=>{if(!confirm('Vous retirer de ce vol ? La réservation restera planifiée et un autre pilote VI pourra se positionner.'))return;try{await api('planning_release',{id:e.id});modal.close();await loadPlanning();$('#planFeedback').textContent='Vous êtes désinscrit. Le créneau est de nouveau libre.';}catch(err){await loadPlanning();throw err;}});release.classList.add('claim-vi','release-vi');} modal.addEventListener('close',()=>{modal.remove();if(trigger.isConnected)trigger.focus();});modal.addEventListener('click',ev=>{if(ev.target===modal)modal.close();});document.body.append(modal);modal.showModal();close.focus();}

function renderViLong(){const root=$('#viLongCalendar');root.replaceChildren();root.className='vi-long-calendar';root.hidden=!canPlanRead(user);if(root.hidden)return;const nav=node('div',null,root);nav.className='long-cal-nav';button(nav,'←',()=>{viMonth=new Date(viMonth.getFullYear(),viMonth.getMonth()-1,1);renderViLong();});node('strong','Vue sur deux mois',nav);button(nav,'→',()=>{viMonth=new Date(viMonth.getFullYear(),viMonth.getMonth()+1,1);renderViLong();});const grid=node('div',null,root);grid.className='long-cal-pair';const bookings=(isAdminUser(user)?adminData.reservations:[]).filter(r=>r.paiement!=='Remboursé'&&['Confirmé','Vol reporté'].includes(r.statut)&&!r.planning);const valid=e=>e.pilot_id!=null&&e.pilot_valid!==false;for(let i=0;i<2;i++){const m=new Date(viMonth.getFullYear(),viMonth.getMonth()+i,1);makeLongMonth(grid,m,key=>{const events=planEvents.filter(e=>e.date===key&&!['Annulé'].includes(e.statut)),offers=bookings.filter(r=>(r.availability_dates||[]).includes(key)),free=events.filter(e=>!valid(e)).length,assigned=events.filter(valid).length;const labels=[];if(free)labels.push(free+' sans pilote');if(assigned)labels.push(assigned+' avec pilote');if(offers.length)labels.push(offers.length+' disponibilité'+(offers.length>1?'s':''));let kind='';if(assigned)kind='vi-assigned';else if(free)kind='vi-free';else if(offers.length)kind='vi-offer';return {lines:[],markers:[],kind,title:labels.join(' · ')||key};},key=>{viDay=key;planWeek=weekStart(new Date(key+'T12:00:00'));renderPlanning();},viDay);}const legend=node('div',null,root);legend.className='vi-color-legend';for(const [kind,label] of [['vi-free','Programmé sans pilote'],['vi-offer','Disponibilités clients'],['vi-assigned','Programmé avec pilote']]){if(kind==='vi-offer'&&!isAdminUser(user))continue;node('span',label,legend).className=kind;}const panel=node('section',null,root);panel.id='viInlineDetails';panel.className='vi-inline-details';panel.setAttribute('aria-label','Fiche du passager');clearViInlineDetails();}
function makeLongMonth(root,m,info,choose,selected){const panel=node('section',null,root);panel.className='long-cal-month';node('h4',m.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}),panel);const grid=node('div',null,panel);grid.className='long-cal-grid';for(const day of ['L','M','M','J','V','S','D'])node('span',day,grid).className='long-cal-weekday';for(let i=0;i<(m.getDay()+6)%7;i++)node('span',null,grid);const count=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();for(let d=1;d<=count;d++){const key=dayKey(new Date(m.getFullYear(),m.getMonth(),d)),x=info(key),b=node('button',null,grid);b.type='button';b.className='long-cal-cell '+(x.kind||'')+(key===selected?' chosen':'');if(root.closest('#viLongCalendar,.catering-calendar,.meal-calendar')&&key===dayKey(new Date())){b.classList.add('vi-today');b.setAttribute('aria-current','date');}b.title=x.title||key;node('strong',d,b);for(const l of x.lines||[])if(l)node('small',l,b);for(const m of x.markers||[])node('small',m.text,b).className=m.kind;b.onclick=()=>choose(key);}}
let upcomingViQuery='';
const viNormalize=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function viMatches(x,q){return viNormalize(q).trim().split(/\s+/).filter(Boolean).every(t=>viNormalize([x.prenom,x.nom,x.reference,x.date,x.date?stageDate(x.date):''].join(' ')).includes(t));}
function viEligible(r){return !['Annulé','Effectué'].includes(r.statut)&&(r.paiement==='Payé'||r.mode==='Espèces');}
function clearViInlineDetails(){const panel=$('#viInlineDetails');if(!panel)return;if(panel._trigger)panel._trigger.setAttribute('aria-expanded','false');panel._trigger=null;delete panel.dataset.bookingId;panel.replaceChildren();panel.hidden=true;}
function openPlanningDetails(e,trigger,{scroll=true}={}){
 const admin=isAdminUser(user),own=e.pilot_id===user.id,booking=admin?adminData.reservations.find(r=>String(r.id)===String(e.id)):null,p=booking?.planning||(e.date?e:null),r=booking||e;
 const panel=$('#viInlineDetails');if(!panel)return;
 if(panel.dataset.bookingId===String(e.id)&&trigger&&panel._trigger===trigger){clearViInlineDetails();return;}
 clearViInlineDetails();panel.hidden=false;panel.dataset.bookingId=String(e.id);panel._trigger=trigger||null;if(trigger)trigger.setAttribute('aria-expanded','true');
 const box=node('div',null,panel);box.className='vi-inline-content';const close=button(box,'×',()=>{clearViInlineDetails();if(trigger?.isConnected)trigger.focus({preventScroll:true});});close.classList.add('vi-inline-close');close.setAttribute('aria-label','Fermer la fiche');node('p','VOL DÉCOUVERTE',box).className='eyebrow';node('h2',booking?[r.prenom,r.nom].join(' '):e.nom,box);node('p',p?stageDate(p.date)+' · '+p.time+' – '+endTime(p):'Réservation à planifier',box);node('p',r.nombre+' vol(s) · '+r.reference+' · '+r.statut,box).className='hint';
 const detail=node('div',null,box);detail.className='vi-passenger vi-info-grid';
 const fields=[['Téléphone',r.tel],['Pilote',p?(e.pilot||(admin?(adminData.users.find(u=>String(u.id)===String(p.pilot_id)) ? memberLabel(adminData.users.find(u=>String(u.id)===String(p.pilot_id))) : ''):'')||'À attribuer'):'Non attribué']];if(admin||own)fields.push(['Poids',r.poids? r.poids+' kg':''],['E-mail',r.email],['Disponibilités',(r.availability_dates||[]).length?r.availability_dates.map(stageDate).join(', '):r.dispo],['Message',r.message]);
 for(const [k,v] of fields){const f=node('div',null,detail);node('small',k,f);if(k==='Téléphone'&&v&&/^\+?[0-9\s().-]+$/.test(v)){const link=node('a',v,f);link.href='tel:'+v.replace(/[^+0-9]/g,'');}else node('span',v||'Non renseigné',f);}
 if(admin&&booking&&p&&viEligible(booking)){const actions=node('div',null,box);actions.className='record-actions';button(actions,'Modifier',()=>{clearViInlineDetails();editPlanning(booking.id,true);openPlanEditor();});}if(scroll){const rect=panel.getBoundingClientRect();if(rect.top<100||rect.top>window.innerHeight-100)panel.scrollIntoView({block:'center',behavior:'smooth'});}
}
function renderUpcomingVi(){const root=$('#planUpcoming');root.replaceChildren();node('h3','Prochains VI programmés',root);const rows=planEvents.filter(e=>e.date>=dayKey(new Date())&&!['Annulé','Effectué'].includes(e.statut)).sort((a,b)=>(a.date+' '+a.time).localeCompare(b.date+' '+b.time));const label=node('label','Rechercher un passager',root),search=node('input',null,label);search.type='search';search.placeholder='Nom, prénom, référence…';search.value=upcomingViQuery;const count=node('small',null,root);count.className='hint';count.setAttribute('aria-live','polite');const list=node('div',null,root);list.className='vi-upcoming-scroll';list.setAttribute('aria-label','Liste des prochains passagers');function draw(){list.replaceChildren();const filtered=rows.filter(e=>viMatches(e,upcomingViQuery));count.textContent=filtered.length+' / '+rows.length+' réservation(s)';if(!filtered.length)node('p',rows.length?'Aucun résultat.':'Aucun VI à venir.',list).className='hint';for(const e of filtered){const btn=node('button',null,list);btn.type='button';btn.className='vi-upcoming-row';btn.setAttribute('aria-controls','viInlineDetails');node('strong',e.nom||'Passager',btn);node('small',stageDate(e.date)+' · '+e.time+' · '+e.nombre+' VI'+(e.pilot_id==null?' · Sans pilote':''),btn);btn.onclick=()=>openPlanningDetails(e,btn);}}search.oninput=()=>{upcomingViQuery=search.value;draw();};draw();}
function renderPlanning(){if(!viDay&&matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)').matches){const today=dayKey(new Date());const monthKey=dayKey(viMonth).slice(0,7);viDay=today.startsWith(monthKey)?today:dayKey(viMonth);planWeek=weekStart(new Date(viDay+'T12:00:00'));}renderViLong();renderUpcomingVi();const days=$('#planDays');days.replaceChildren();days.hidden=!viDay;$('#planJump').value=viDay||'';if(!viDay)return;const fmt=d=>d.toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'});$('#planWeek').textContent=fmt(planWeek)+' – '+fmt(plusDays(planWeek,6));$('#planJump').value=viDay;const filter=$('#planFilter').value;for(let i=0;i<1;i++){const date=new Date(viDay+'T12:00:00'),key=dayKey(date),col=node('div',null,days);col.className='planning-day';const heading=node('div',null,col);heading.className='planning-date';node('span',date.toLocaleDateString('fr-FR',{weekday:'long'}),heading);node('b',date.getDate(),heading);const scheduled=node('div',null,col);scheduled.className='vi-day-column'+(isAdminUser(user)?'':' vi-day-full');node('strong','VI programmés',scheduled);const events=planEvents.filter(x=>x.date===key&&(filter==='all'||(filter==='mine'&&x.pilot_id===user?.id)||(filter==='free'&&x.pilot_id==null))).sort((a,b)=>a.time.localeCompare(b.time));if(!events.length)node('span','Aucun vol',scheduled).className='planning-empty';for(const e of events){const admin=isAdminUser(user),own=!admin&&e.pilot_id===user.id,card=node(admin||own?'button':'article',null,scheduled);card.className='planning-event'+(e.pilot_id==null?' unassigned':'')+(own?' own-flight':'')+(admin?(e.pilot_id==null||e.pilot_valid===false?' vi-free':' vi-assigned'):'');const head=card;if(own){card.type='button';card.setAttribute('aria-controls','viInlineDetails');}if(admin||own){card.type='button';card.setAttribute('aria-controls','viInlineDetails');card.onclick=()=>openPlanningDetails(e,card);}node('time',e.time+' – '+endTime(e),head);if(admin||own)node('b',e.nom,head);else{const name=button(head,e.nom,()=>openPlanningDetails(e,name));name.className='vi-name-link';name.setAttribute('aria-controls','viInlineDetails');}node('small',e.nombre+' vol(s) · '+e.reference,head);if(e.pilot_id==null){node('small','Pilote VI recherché',head).className='open-slot';}else{node('small','Pilote : '+e.pilot+(e.pilot_valid?'':' (à réattribuer)'),head);}node('small',e.statut,head);if(!admin&&user.roles.includes('pilote_vi')&&e.pilot_id==null&&!['Annulé','Effectué'].includes(e.statut)){const claim=button(card,'Me positionner',async()=>{if(!confirm('Vous positionner sur ce créneau du '+e.date+' à '+e.time+' ?'))return;try{await api('planning_claim',{id:e.id});await loadPlanning();$('#planFeedback').textContent='Vous êtes désormais le pilote VI de ce vol.';}catch(err){await loadPlanning();throw err;}});claim.classList.add('primary','claim-vi');}else if(own){const toggle=node('small','Votre vol · Voir la fiche',head);toggle.className='open-slot own-toggle';card.onclick=()=>openPlanningDetails(e,card);if(!['Annulé','Effectué'].includes(e.statut)){const release=button(scheduled,'Me retirer de ce vol',async()=>{if(!confirm('Vous retirer de ce créneau ?'))return;await api('planning_release',{id:e.id});await loadPlanning();$('#planFeedback').textContent='Vous êtes désinscrit.';});release.classList.add('release-vi');}}}if(isAdminUser(user)){const offers=node('div',null,col);offers.className='vi-day-column';node('strong','Disponibilités clients',offers);const matches=adminData.reservations.filter(r=>r.paiement!=='Remboursé'&&['Confirmé','Vol reporté'].includes(r.statut)&&!r.planning&&(r.availability_dates||[]).includes(key));if(!matches.length)node('p','Aucune disponibilité proposée.',offers).className='hint';for(const r of matches){const item=node('div',null,offers);item.className='planning-event vi-offer';const nm=button(item,r.prenom+' '+r.nom,()=>openPlanningDetails(r,nm));nm.className='vi-name-link';nm.setAttribute('aria-controls','viInlineDetails');node('small',r.nombre+' vol(s)',item);button(item,'Planifier',()=>{editPlanning(r.id,true,key);openPlanEditor();});}}}}
function renderPlanBookingOptions(selected=$('#planBooking').value){const b=$('#planBooking'),search=$('#planBookingSearch');b.replaceChildren();node('option','Choisir une réservation',b).value='';for(const r of sortedBookings().filter(x=>viEligible(x)&&(viMatches(x,search.value)||String(x.id)===String(selected))))node('option',r.prenom+' '+r.nom+' · '+r.reference+(r.planning?' (planifié)':''),b).value=r.id;b.value=selected;if(!b.value)b.value='';}
function renderPlanQueue(){const q=$('#planQueue');q.replaceChildren();const rows=sortedBookings().filter(x=>!x.planning&&viEligible(x)),filtered=rows.filter(r=>viMatches(r,$('#planQueueSearch').value));for(const r of filtered){const line=node('div',null,q);line.className='planning-queue-row';const txt=node('span',null,line);const name=button(txt,r.prenom+' '+r.nom,()=>openPlanningDetails(r,name));name.className='vi-name-link';name.setAttribute('aria-controls','viInlineDetails');node('small',r.reference+' · '+r.nombre+' vol(s) · '+r.statut,txt);const contact=node('div',null,line);contact.className='vi-queue-contact';node('small',r.tel||'Téléphone non renseigné',contact);node('small',r.email||'E-mail non renseigné',contact);const availability=node('div',null,line);availability.className='vi-queue-contact';const dates=(r.availability_dates||[]).length?r.availability_dates.map(stageDate).join(', '):(r.dispo||'Disponibilités non renseignées');node('small',dates,availability).title=dates;node('small',[r.poids?r.poids+' kg':'',r.paiement||'',r.mode||''].filter(Boolean).join(' · '),availability);button(line,'Planifier',()=>{editPlanning(r.id);openPlanEditor();});}if(!filtered.length)node('p',rows.length?'Aucun résultat.':'Toutes les réservations actives ont un créneau.',q).className='hint';}
function openPlanEditor(){const d=$('#planEditor');if(isAdminUser(user)&&!d.open)d.showModal();}
document.addEventListener('click',e=>{const panel=$('#viInlineDetails');if(panel&&!panel.hidden&&!panel.contains(e.target)&&!e.target.closest('[aria-controls="viInlineDetails"],#planEditor,dialog'))clearViInlineDetails();});
$('#viOpenDaysButton').onclick=()=>run(async()=>{const data=await api('vi_open_days_get');const dates=new Set(data.dates);const d=node('dialog',null,document.body);d.className='vi-open-days-dialog';const head=node('div',null,d);head.className='vi-queue-heading';node('h3','Dates proposées aux passagers',head);button(head,'×',()=>d.close()).setAttribute('aria-label','Fermer');node('p','Sélectionnez les jours où le club accepte les disponibilités des passagers. Les créneaux restent à confirmer.',d).className='hint';if(!data.configured)node('p','Actuellement, aucune restriction de dates. Après enregistrement, seules les dates choisies seront proposées.',d).className='hint';const today=dayKey(new Date()),maxDate=new Date();maxDate.setFullYear(maxDate.getFullYear()+1);const max=dayKey(maxDate);let month=new Date();month.setDate(1);const cal=node('div',null,d),count=node('p',null,d);count.className='hint';function draw(){cal.replaceChildren();const nav=node('div',null,cal);nav.className='vi-queue-heading';button(nav,'←',()=>{month.setMonth(month.getMonth()-1);draw();}).disabled=dayKey(month).slice(0,7)<=today.slice(0,7);node('strong',month.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}),nav);button(nav,'→',()=>{month.setMonth(month.getMonth()+1);draw();}).disabled=dayKey(month).slice(0,7)>=max.slice(0,7);const grid=node('div',null,cal);grid.className='long-cal-grid';for(const x of ['L','M','M','J','V','S','D'])node('span',x,grid).className='long-cal-weekday';for(let i=0;i<(month.getDay()+6)%7;i++)node('span',null,grid);for(let n=1;n<=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();n++){const key=dayKey(new Date(month.getFullYear(),month.getMonth(),n));const b=button(grid,String(n),()=>{dates.has(key)?dates.delete(key):dates.add(key);draw();});b.className='long-cal-cell'+(dates.has(key)?' chosen':'');b.disabled=key<today||key>max;b.setAttribute('aria-pressed',String(dates.has(key)));}count.textContent=dates.size+' jour(s) proposé(s)';}draw();const actions=node('div',null,d);actions.className='record-actions';button(actions,'Tout retirer',()=>{dates.clear();draw();});const save=button(actions,'Enregistrer',()=>run(async()=>{save.disabled=true;try{await api('vi_open_days_save',{dates:JSON.stringify([...dates].sort())});d.close();$('#planFeedback').textContent='Dates proposées aux passagers enregistrées.';}finally{save.disabled=false;}}));save.classList.add('primary');d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});d.showModal();});
$('#planClose').onclick=()=>$('#planEditor').close();
$('#planEditor').addEventListener('click',e=>{const d=e.currentTarget,r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();});
function renderPlanAdmin(){if(!isAdminUser(user)||$('#planEditor').open)return;const old=$('#planBooking').value;renderPlanBookingOptions(old);const p=$('#planPilot');p.replaceChildren();node('option','Sans pilote – à pourvoir',p).value='';for(const u of adminData.users.filter(x=>x.active&&x.roles.includes('pilote_vi')))node('option',memberLabel(u),p).value=u.id;editPlanning($('#planBooking').value,false);searchableMemberSelect(p);$('#planBookingSearch').oninput=()=>renderPlanBookingOptions();$('#planQueueSearch').oninput=renderPlanQueue;renderPlanQueue();}
function editPlanning(id,clear=true,preferredDay=null){if(!isAdminUser(user))return;const r=adminData.reservations.find(x=>String(x.id)===String(id));if(r&&!Array.from($('#planBooking').options).some(o=>o.value===String(r.id))){$('#planBookingSearch').value='';renderPlanBookingOptions(String(r.id));}$('#planBooking').value=r?String(r.id):'';const p=r?.planning;const first=(r?.availability_dates||[]).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)).sort()[0];const chosen=preferredDay||p?.date||first||dayKey(new Date());if(r&&clear){viDay=chosen;viMonth=new Date(chosen+'T12:00:00');viMonth.setDate(1);planWeek=weekStart(new Date(chosen+'T12:00:00'));renderPlanning();}$('#planBookingInfo').textContent=r?('Disponibilités : '+((r.availability_dates||[]).length?r.availability_dates.map(stageDate).join(', '):(r.dispo||'—'))+' · '+r.nombre+' vol(s) · '+r.statut):'Sélectionnez une réservation existante.';$('#planDate').value=r?chosen:'';$('#planTime').value=r?(p?.time||'14:00'):'';$('#planDuration').value=r?(p?.duration||Math.max(45,45*Number(r.nombre||1))):'';$('#planPilot').value=p?.pilot_id!=null?String(p.pilot_id):'';memberPickers.get($('#planPilot'))?.sync();$('#planRemove').hidden=!p;$('#planForm button[type="submit"]').disabled=!r||['Annulé','Effectué'].includes(r.statut)||(r.paiement!=='Payé'&&r.mode!=='Espèces');if(clear)$('#planMessage').textContent='';}
$('#planPrev').onclick=()=>{planWeek=plusDays(planWeek,-7);renderPlanning();};$('#planNext').onclick=()=>{planWeek=plusDays(planWeek,7);renderPlanning();};$('#planToday').onclick=()=>{planWeek=weekStart(new Date());viMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);viDay=dayKey(new Date());renderPlanning();};$('#planJumpGo').onclick=()=>{const v=$('#planJump').value;if(!v)return;const d=new Date(v+'T12:00:00');if(Number.isFinite(+d)){planWeek=weekStart(d);viMonth=new Date(d.getFullYear(),d.getMonth(),1);viDay=dayKey(d);renderPlanning();}};$('#planJump').onkeydown=e=>{if(e.key==='Enter'){$('#planJumpGo').click();}};$('#planFilter').onchange=renderPlanning;$('#planBooking').onchange=()=>{const id=$('#planBooking').value;editPlanning(id);const r=adminData.reservations.find(x=>String(x.id)===String(id));if(r)openPlanningDetails(r,null,{scroll:false});else clearViInlineDetails();};
$('#planForm').onsubmit=e=>{e.preventDefault();if(!isAdminUser(user))return;run(async()=>{const id=$('#planBooking').value,date=$('#planDate').value;const result=await api('planning_edit',{id,date,time:$('#planTime').value,pilot_id:$('#planPilot').value,duration:$('#planDuration').value});planWeek=weekStart(new Date(date+'T12:00:00'));await admin();$('#planBookingSearch').value='';renderPlanBookingOptions('');editPlanning('');$('#planEditor').close();$('#planFeedback').textContent='Créneau enregistré.'+(result.mail_status==='accepted'?' E-mail transmis au serveur mail.':result.mail_status==='failed'?' Échec de l’envoi : enregistrez à nouveau pour réessayer.':result.mail_status==='skipped'?' E-mail non envoyé (adresse invalide).':'');});};$('#planRemove').onclick=()=>{if(!isAdminUser(user)||!confirm('Retirer ce créneau ? La réservation sera conservée.'))return;run(async()=>{const id=$('#planBooking').value;await api('planning_edit',{id,remove:'1'});await admin();$('#planBookingSearch').value='';renderPlanBookingOptions('');editPlanning('');$('#planEditor').close();$('#planFeedback').textContent='Créneau retiré. La réservation est conservée.';});};

const roomCapacity={2:2,3:2,4:2,5:2,6:2,7:4,8:4,9:4,10:4,11:4};const totalRoomCapacity=()=>Object.values(roomCapacity).reduce((a,b)=>a+b,0);
const roomNumbers=[11,10,9,8,7,6,5,4,3,2];
const roomLayout=[[11,9,7,'SDB garçons',5,3,'1 · Simulateur'],[ '12 · Mécanique',10,8,'SDB filles',6,4,2]];
let roomData={stays:[],members:[]},roomStart=dayKey(new Date()),roomNight=roomStart,roomModal=null;
const roomShift=(d,n)=>dayKey(plusDays(new Date(d+'T12:00:00'),n));
const roomMin=()=>roomShift(dayKey(new Date()),-1);
const roomFmt=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'});
const roomName=id=>{const u=roomData.members.find(x=>x.id===id);return u?memberLabel(u):'Membre #'+id;};
const roomSize=()=>14;
let roomTimelineBase=null,roomTimelineDays=42;
const roomPeriodEnd=()=>roomShift(roomStart,roomSize());
const roomIntersects=(x,start,end)=>x.start<end&&start<x.end;
function clearRoomData(){$('#roomWeekExport').disabled=true;if(roomModal?.open)roomModal.close();roomData={stays:[],members:[]};for(const sel of ['#roomBuilding','#roomTimeline','#roomList','#roomKpis'])$(sel).replaceChildren();$('#roomStatus').textContent='';}
async function loadRooms(){if(!hasRight(user,'access_rooms'))return;$('#roomWeekExport').disabled=true;const who=user.id;const data=await api('rooms');if(!hasRight(user,'access_rooms')||user.id!==who)return;roomData=data;Object.assign(roomCapacity,data.capacities||{});const filter=$('#roomFilter'),old=filter.value;filter.replaceChildren();node('option','Toutes les chambres',filter).value='';for(const r of roomNumbers)node('option','Chambre '+r,filter).value=r;filter.value=old;renderRooms();$('#roomWeekExport').disabled=false;}
function roomOccupants(r,d){return roomData.stays.filter(x=>Number(x.room)===r&&x.start<=d&&d<x.end);}
function renderRooms(){if(!hasRight(user,'access_rooms'))return;const min=roomMin();if(roomStart<min)roomStart=min;if(roomNight<min)roomNight=min;$('#roomPlanLabel').textContent='Nuit du '+roomFmt(roomNight);const occ=roomNumbers.reduce((n,r)=>n+roomOccupants(r,roomNight).length,0),full=roomNumbers.filter(r=>roomOccupants(r,roomNight).length>=roomCapacity[r]).length,kpis=$('#roomKpis');kpis.replaceChildren();for(const [val,label] of [[occ+' / '+totalRoomCapacity(),'Places occupées'],[totalRoomCapacity()-occ,'Places disponibles'],[full+' / 10','Chambres complètes']]){const k=node('div',null,kpis);k.className='room-kpi';node('b',val,k);node('span',label,k);}const building=$('#roomBuilding');building.replaceChildren();const filtered=Number($('#roomFilter').value);roomLayout.forEach((row,i)=>{if(i){const c=node('div','Couloir central',building);c.className='room-corridor';}for(const r of row){if(typeof r==='string'){const a=node('div',null,building);a.className='room-unit service';node('b',r,a);node('small','Local commun',a);continue;}const users=roomOccupants(r,roomNight),cap=roomCapacity[r],b=node('button',null,building);b.type='button';b.className='room-unit'+(filtered===r?' selected':'');b.dataset.state=users.length===0?'free':users.length>=cap?'full':'partial';b.setAttribute('aria-label','Chambre '+r+', '+users.length+' sur '+cap+' places occupées');node('b','Chambre '+r,b);node('small',users.length+' / '+cap+' occupées',b);const beds=node('span',null,b);beds.className='room-beds';for(let j=0;j<cap;j++)node('i',null,beds).className=j<users.length?'used':'';if(users.length){const text=node('small',users.map(x=>roomName(x.member_id)).join(', '),b);text.style.cssText='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%';text.title=users.map(x=>roomName(x.member_id)).join(', ');}b.onclick=()=>openRoomSummary(r);}});renderRoomTimeline();renderRoomList();}
function openRoomSummary(r){if(!hasRight(user,'access_rooms'))return;$('#roomFilter').value=String(r);renderRooms();const m=makeRoomModal('Chambre '+r,'HÉBERGEMENT · '+roomCapacity[r]+' PLACES');const body=m.querySelector('.room-modal-body');node('p','Nuit du '+roomFmt(roomNight)+' · '+roomOccupants(r,roomNight).length+' / '+roomCapacity[r]+' places occupées',body).className='room-availability';if(isAdminUser(user)){const f=node('form',null,body);f.className='room-capacity-edit';const l=node('label','Capacité de la chambre',f);const sel=node('select',null,l);for(let n=1;n<=10;n++)node('option',n+' place'+(n>1?'s':''),sel).value=n;sel.value=String(roomCapacity[r]);const save=node('button','Enregistrer',f);save.type='submit';save.className='btn primary small';const feedback=node('p',null,f);feedback.setAttribute('role','status');f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{await api('room_capacity_save',{room:r,capacity:sel.value});m.close();await loadRooms();}catch(err){feedback.textContent=err.message;save.disabled=false;}};}const list=node('div',null,body);list.className='room-list';const rows=roomData.stays.filter(x=>x.room===r&&roomIntersects(x,roomStart,roomPeriodEnd())).sort((a,b)=>a.start.localeCompare(b.start));for(const x of rows){const line=node('div',null,list);line.className='room-list-row';const t=node('div',null,line);node('b',roomName(x.member_id),t);node('small',roomFmt(x.start)+' → '+roomFmt(x.end),t);button(line,'Modifier',()=>{m.close();openRoomEditor(x);});}if(!rows.length)node('p','Aucun séjour sur la période affichée.',list).className='hint';button(body,'+ Ajouter un occupant',()=>{m.close();openRoomEditor(null,r);}).classList.add('primary');m.showModal();}
function mergedRoomStays(stays){const groups=new Map();for(const x of stays){const key=String(x.room)+'|'+String(x.member_id);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x);}const out=[];for(const rows of groups.values()){rows.sort((a,b)=>a.start.localeCompare(b.start)||a.end.localeCompare(b.end));let current=null;for(const x of rows){if(current&&x.start<=current.end){current.end=current.end>x.end?current.end:x.end;current.parts.push(x);}else{current={...x,parts:[x]};out.push(current);}}}return out;}
function openMergedRoomStay(x){if(x.parts.length===1){openRoomEditor(x.parts[0]);return;}const d=makeRoomModal('Séjour · '+roomName(x.member_id),'CHAMBRE '+x.room);const body=d.querySelector('.room-modal-body');node('p',roomFmt(x.start)+' → '+roomFmt(x.end),body);for(const part of x.parts){const row=node('div',null,body);row.className='room-list-row';node('span',roomFmt(part.start)+' → '+roomFmt(part.end),row);button(row,'Modifier',()=>{d.close();openRoomEditor(part);});}}
function drawRoomTimeline(g,base,n,source,nameOf,selected,onDay,onStay){const end=roomShift(base,n);g.replaceChildren();g.style.setProperty('--days',n);function put(el,row,col,rs=1,cs=1){el.style.gridRow=row+' / span '+rs;el.style.gridColumn=col+' / span '+cs;return el;}const lbl=put(node('div','Chambres',g),1,1);lbl.className='rt-label';for(let i=0;i<n;i++){const d=roomShift(base,i),dt=new Date(d+'T12:00:00'),b=put(node('button',null,g),1,i+2);b.type='button';b.className='rt-day'+(d===selected?' chosen':'');node('span',dt.toLocaleDateString('fr-FR',{weekday:'short'}),b);node('b',dt.toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'}),b);b.setAttribute('aria-label','Voir la nuit du '+roomFmt(d));b.onclick=()=>{onDay(d);};}let row=2;for(const r of roomNumbers){const cap=roomCapacity[r],label=put(node('div',null,g),row,1,cap);label.className='rt-label';node('b','Ch. '+r,label);node('small',cap+' places',label);for(let k=0;k<cap;k++)for(let i=0;i<n;i++){const d=roomShift(base,i),dt=new Date(d+'T12:00:00');const c=put(node('div',null,g),row+k,i+2);c.className='rt-cell'+([0,6].includes(dt.getDay())?' weekend':'')+(d===selected?' chosen':'')+(k===cap-1?' end':'');}const last=Array(cap).fill('');const stays=mergedRoomStays(source).filter(x=>Number(x.room)===r).sort((a,b)=>a.start.localeCompare(b.start)||a.end.localeCompare(b.end)||a.id-b.id);for(const x of stays){const k=last.findIndex(t=>t<=x.start);if(k<0)continue;last[k]=x.end;if(!roomIntersects(x,base,end))continue;const offset=Math.max(0,Math.round((Date.parse(x.start)-Date.parse(base))/86400000)),until=Math.min(n,Math.round((Date.parse(x.end)-Date.parse(base))/86400000));const b=put(node('button',nameOf(x.member_id),g),row+k,offset+2,1,until-offset);b.type='button';b.className='rt-stay'+(k%2?' alt':'');b.title='Chambre '+r+' · '+nameOf(x.member_id)+' · '+roomFmt(x.start)+' → '+roomFmt(x.end);b.setAttribute('aria-label',b.title);b.onclick=()=>onStay(x);}row+=cap;}}
function renderRoomTimeline(){const g=$('#roomTimeline'),sc=$('#roomTimelineScroll');let reset=!roomTimelineBase||roomStart<roomTimelineBase||roomStart>=roomShift(roomTimelineBase,roomTimelineDays-14);if(reset){roomTimelineBase=roomStart;roomTimelineDays=42;}const saved=reset?0:sc.scrollLeft,n=roomTimelineDays,base=roomTimelineBase,end=roomShift(base,n);drawRoomTimeline(g,base,n,roomData.stays,roomName,roomNight,d=>{roomNight=d;renderRooms();},openMergedRoomStay);sc.scrollLeft=saved;}
function renderRoomList(){if(!hasRight(user,'access_rooms'))return;const filter=Number($('#roomFilter').value),query=$('#roomSearch').value.trim().toLowerCase(),list=$('#roomList');$('#roomListTitle').textContent=filter?'Séjours · Chambre '+filter:'Séjours de la période';$('#roomClear').hidden=!filter;list.replaceChildren();const items=mergedRoomStays(roomData.stays).filter(x=>(!filter||Number(x.room)===filter)&&roomIntersects(x,roomStart,roomPeriodEnd())&&roomName(x.member_id).toLowerCase().includes(query)).sort((a,b)=>a.start.localeCompare(b.start)||b.room-a.room);for(const x of items){const line=node('div',null,list);line.className='room-list-row';const t=node('div',null,line);node('b',roomName(x.member_id),t);node('small','Ch. '+x.room+' · '+roomFmt(x.start)+' → '+roomFmt(x.end)+' · '+Math.round((Date.parse(x.end)-Date.parse(x.start))/86400000)+' nuit(s)',t);button(line,'Modifier',()=>openMergedRoomStay(x));}if(!items.length)node('p','Aucun séjour correspondant sur cette période.',list).className='hint';}
function makeRoomModal(title,eyebrow){if(roomModal?.open)roomModal.close();const m=node('dialog',null,document.body);m.className='room-dialog';m.setAttribute('aria-labelledby','room-modal-title');roomModal=m;const body=node('div',null,m);body.className='room-modal-body';const head=node('div',null,body);head.className='room-modal-head';const txt=node('div',null,head);node('p',eyebrow,txt).className='eyebrow';node('h2',title,txt).id='room-modal-title';const close=button(head,'×',()=>m.close());close.setAttribute('aria-label','Fermer');m.addEventListener('close',()=>{if(roomModal===m)roomModal=null;m.remove();});m.addEventListener('click',e=>{if(e.target===m)m.close();});return m;}
function openRoomEditor(x=null,r=null){if(!hasRight(user,'access_rooms'))return;const m=makeRoomModal(x?'Modifier le séjour':'Nouveau séjour','HÉBERGEMENT · RÉSERVATION');const body=m.querySelector('.room-modal-body'),f=node('form',null,body);const ml=node('label','Membre du club',f),ms=node('select',null,ml);ms.required=true;node('option','Sélectionner un membre',ms).value='';for(const u of [...roomData.members].filter(u=>u.active||u.id===x?.member_id).sort((a,b)=>roomName(a.id).localeCompare(roomName(b.id),'fr'))){node('option',roomName(u.id)+(u.active?'':' (désactivé)'),ms).value=u.id;}ms.value=x?String(x.member_id):'';if(x?.stage_linked){ms.hidden=true;node('div',roomName(x.member_id),ml).className='room-fixed-field';}else searchableMemberSelect(ms);const rl=node('label','Chambre',f),rs=node('select',null,rl);rs.required=true;node('option','Choisir une chambre',rs).value='';for(const r of roomNumbers)node('option','Chambre '+r+' · '+roomCapacity[r]+' places',rs).value=r;rs.value=String(x?.room||r||'');const dates=node('div',null,f);dates.className='room-date-fields';const a=node('label','Arrivée',dates),start=node('input',null,a);start.type='date';start.required=true;start.value=x?.start||roomNight;const b=node('label','Départ',dates),finish=node('input',null,b);finish.type='date';finish.required=true;finish.value=x?.end||roomShift(roomNight,1);if(x?.stage_linked){start.type='hidden';finish.type='hidden';start.disabled=true;finish.disabled=true;node('div',roomFmt(x.start),a).className='room-fixed-field';node('div',roomFmt(x.end),b).className='room-fixed-field';}const noteLabel=node('label','Note (facultative)',f),note=node('textarea',null,noteLabel);note.rows=2;note.maxLength=400;note.value=x?.note||'';if(x?.stage_linked){noteLabel.hidden=true;}const avail=node('div',null,f);avail.className='room-availability';const message=node('div',null,f);message.className='room-message';message.setAttribute('role','alert');const actions=node('div',null,f);actions.className='room-modal-actions';if(x&&!x.stage_linked){const del=button(actions,'Supprimer le séjour',async()=>{if(!confirm('Supprimer ce séjour ?'))return;try{await api('room_delete',{id:x.id});m.close();await loadRooms();$('#roomStatus').textContent='Séjour supprimé.';}catch(e){message.textContent=e.message;}});del.classList.add('room-delete');}const save=node('button','Enregistrer',actions);save.type='submit';save.className='btn primary';function check(){const room=Number(rs.value),from=start.value,to=finish.value,member=Number(ms.value);finish.min=from?roomShift(from,1):'';const roomAvailability=from&&to&&from<to&&Math.round((Date.parse(to)-Date.parse(from))/86400000)<=366?stageLocalAvailability(roomData.stays,from,to,x?.id,member):null;for(const o of rs.options){if(!o.value)continue;const n=Number(o.value),v=roomAvailability?.rooms[n];o.textContent='Chambre '+n+' · '+(v?v.actual_free+' / '+roomCapacity[n]+' places libres':roomCapacity[n]+' places');}let msg='',bad=false;if(!room||!from||!to||from>=to){msg='Choisissez une chambre et des dates valides.';bad=true;}else{const others=roomData.stays.filter(y=>(!x||Number(y.id)!==Number(x.id))&&roomIntersects(y,from,to)),events=[[from,0],[to,0]];for(const y of others.filter(y=>Number(y.room)===room))events.push([y.start>from?y.start:from,1],[y.end<to?y.end:to,-1]);events.sort((a,b)=>a[0].localeCompare(b[0])||a[1]-b[1]);let count=0,max=0,fullDate='';for(const [d,delta] of events){count+=delta;max=Math.max(max,count);if(count>=roomCapacity[room]&&!fullDate)fullDate=d;}const free=roomCapacity[room]-max;const nights=Math.round((Date.parse(to)-Date.parse(from))/86400000);if(others.some(y=>Number(y.member_id)===member)){msg='Ce membre a déjà un séjour qui chevauche ces dates.';bad=true;}else if(free<=0){msg='Chambre complète au moins une nuit, à partir du '+roomFmt(fullDate)+'.';bad=true;}else {const actual=roomAvailability.rooms[room].actual_free;msg=nights+' nuit(s) · '+actual+' place(s) libre(s) sur toute la période.'+(actual===0&&x?' Séjour actuel modifiable.':'');}}avail.textContent=msg;avail.classList.toggle('invalid',bad);save.disabled=bad||!member;return !bad&&!!member;}for(const el of [ms,rs,start,finish])el.addEventListener('change',check);start.addEventListener('change',()=>{if(start.value&&finish.value<=start.value){finish.value=roomShift(start.value,1);check();}});f.onsubmit=async e=>{e.preventDefault();if(!hasRight(user,'access_rooms')||!check())return;save.disabled=true;message.textContent='';try{await api('room_save',{id:x?.id||'',room:rs.value,member_id:ms.value,start:start.value,end:finish.value,note:note.value});if(start.value<roomStart||start.value>=roomPeriodEnd())roomStart=start.value;roomNight=start.value;m.close();await loadRooms();$('#roomStatus').textContent='Séjour enregistré.';}catch(e){message.textContent=e.message;check();}};check();m.showModal();}
function openRoomWeekExport(){
 if(!hasRight(user,'access_rooms')||$('#roomWeekExport').disabled||!window.ppqRoomWeek)return;
 showRoomWeekExport({start:roomStart,stays:roomData.stays,nameOf:roomName,allowed:()=>hasRight(user,'access_rooms'),title:'Planning hebdomadaire'});
}
function showRoomWeekExport(ctx){
 if(!window.ppqRoomWeek||!ctx.allowed())return;const wk=window.ppqRoomWeek,uid=user.id,dialog=makeRoomModal(ctx.title,'Hébergement · Export PDF'),body=dialog.querySelector('.room-modal-body');
 const picker=node('div',null,body);picker.className='room-week-picker';
 const prev=button(picker,'‹',()=>move(-7));prev.setAttribute('aria-label','Semaine précédente');
 const field=node('label','Choisir une date de la semaine',picker),input=node('input',null,field);input.type='date';input.value=wk.monday(ctx.start);if(ctx.min)input.min=wk.monday(ctx.min);if(ctx.max)input.max=wk.shift(wk.monday(ctx.max),6);
 const next=button(picker,'›',()=>move(7));next.setAttribute('aria-label','Semaine suivante');
 const range=node('p','',body);range.className='room-week-range';range.setAttribute('aria-live','polite');
 const hint=node('p','Toutes les chambres, occupants et places réservées par nuit, du lundi au dimanche. Format A4 paysage.',body);hint.className='hint';
 const message=node('p','',body);message.setAttribute('role','alert');message.className='room-message';
 const actions=node('div',null,body);actions.className='room-modal-actions';
 const download=button(actions,'Télécharger le PDF',()=>exportWeek('download'));download.classList.add('primary');
 button(actions,'Imprimer',()=>exportWeek('print'));
 function update(){try{const start=wk.monday(input.value);if((input.min&&start<input.min)||(input.max&&start>input.max))throw Error('Choisissez une semaine du stage.');prev.disabled=!!input.min&&start<=input.min;next.disabled=!!input.max&&wk.shift(start,7)>input.max;range.textContent='Du lundi '+wk.long(start)+' au dimanche '+wk.long(wk.shift(start,6));message.textContent='';}catch{range.textContent='Choisissez une date valide.';}}
 function move(n){try{input.value=wk.shift(wk.monday(input.value),n);update();}catch(e){message.textContent=e.message;}}
 function exportWeek(mode){try{if(user?.id!==uid||!ctx.allowed())throw Error('Accès non autorisé.');const start=wk.monday(input.value);if((input.min&&start<input.min)||(input.max&&start>input.max))throw Error('Choisissez une semaine du stage.');wk[mode](wk.build(input.value,roomNumbers,roomCapacity,ctx.stays,ctx.nameOf));message.textContent='';}catch(e){message.textContent=e.message;}}
 input.onchange=update;update();dialog.showModal();
}
$('#roomWeekExport').onclick=openRoomWeekExport;
const roomScroller=$('#roomTimelineScroll');
let roomDrag=null,roomSuppressClick=0,roomScrollTimer=0;
function roomNavigate(delta){roomScroller.scrollBy({left:57*delta,behavior:'smooth'});}
$('#roomToday').onclick=()=>{roomStart=roomNight=dayKey(new Date());roomTimelineBase=null;renderRooms();roomScroller.scrollLeft=0;};
// Native touch/trackpad scrolling; mouse dragging is the only custom gesture.
roomScroller.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||!e.isPrimary)return;roomDrag={id:e.pointerId,x:e.clientX,left:roomScroller.scrollLeft,moved:false};});
roomScroller.addEventListener('pointermove',e=>{const d=roomDrag;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x;if(!d.moved&&Math.abs(dx)>6){d.moved=true;roomScroller.setPointerCapture(e.pointerId);roomScroller.classList.add('room-dragging');}if(d.moved){e.preventDefault();roomScroller.scrollLeft=d.left-dx;}});
function roomFinishDrag(e){const d=roomDrag;if(!d||d.id!==e.pointerId)return;roomDrag=null;roomScroller.classList.remove('room-dragging');if(d.moved)roomSuppressClick=Date.now()+350;}
for(const type of ['pointerup','pointercancel','lostpointercapture','pointerleave'])roomScroller.addEventListener(type,e=>{if(type!=='pointerleave'||!roomDrag?.moved)roomFinishDrag(e);});
roomScroller.addEventListener('click',e=>{if(Date.now()<roomSuppressClick){e.preventDefault();e.stopImmediatePropagation();}},true);
roomScroller.addEventListener('scroll',()=>{clearTimeout(roomScrollTimer);roomScrollTimer=setTimeout(()=>{if(!roomTimelineBase||!roomScroller.clientWidth)return;const offset=Math.max(0,Math.floor(roomScroller.scrollLeft/57));const next=roomShift(roomTimelineBase,offset);if(next!==roomStart){roomStart=next;renderRoomList();}if(roomScroller.scrollWidth-roomScroller.clientWidth-roomScroller.scrollLeft<228){roomTimelineDays+=28;renderRoomTimeline();}},220);},{passive:true});
roomScroller.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();roomNavigate((e.key==='ArrowRight'?1:-1)*(e.shiftKey?7:1));}});
document.addEventListener('click',e=>{const page=$('#roomsPage'),filter=$('#roomFilter');if(!page||page.hidden||!filter?.value||!page.contains(e.target)||e.target.closest('button,a,input,select,textarea,label,summary,dialog,.room-unit:not(.service),.ppq-select-wrap,.member-picker-trigger,.room-stay'))return;filter.value='';filter.dispatchEvent(new Event('input',{bubbles:true}));renderRooms();});$('#roomFilter').onchange=renderRooms;$('#roomSearch').oninput=renderRoomList;$('#roomClear').onclick=()=>{$('#roomFilter').value='';renderRooms();};$('#roomAdd').onclick=()=>openRoomEditor();$('#roomAddSelected').onclick=()=>openRoomEditor(null,Number($('#roomFilter').value)||null);


let accountMode='register',accountSecret='';const accountDialog=$('#accountDialog');
function openAccount(mode,token='') {accountMode=mode;accountSecret=token;const f=$('#accountFields');f.replaceChildren();$('#accountMessage').textContent='';$('#accountSubmit').hidden=false;$('#resendAccount').hidden=mode!=='register';const titles={register:'Créer mon compte',forgot:'Mot de passe oublié ?',resend_verify:'Renvoyer le lien de validation',verify_email:'Valider mon adresse e-mail',reset_password:'Choisir un nouveau mot de passe',activate_pack_account:'Créer mon espace membre'};$('#accountTitle').textContent=titles[mode];$('#accountIntro').textContent=({register:'Renseignez vos informations. Votre e-mail et votre compte devront être validés avant toute connexion.',forgot:'Indiquez votre adresse e-mail pour recevoir un lien de réinitialisation.',resend_verify:'Indiquez votre adresse e-mail pour recevoir un nouveau lien.',verify_email:'Cliquez ci-dessous pour confirmer votre adresse e-mail.',reset_password:'Choisissez un mot de passe de 12 caractères minimum.',activate_pack_account:'Choisissez votre mot de passe (12 caractères minimum) pour activer votre accès au club.'})[mode];$('#accountSubmit').textContent=({register:'Envoyer ma demande',forgot:'Envoyer le lien',resend_verify:'Renvoyer le lien',verify_email:'Confirmer mon e-mail',reset_password:'Enregistrer mon mot de passe',activate_pack_account:'Créer mon accès'})[mode];
 function input(name,title,type='text',ac=''){const l=node('label',title,f),i=node('input',null,l);i.name=name;i.type=type;i.required=true;i.autocomplete=ac;i.maxLength=type==='password'?72:190;if(type==='password')i.minLength=12;return i;}
 if(mode==='register'){input('prenom','Prénom','text','given-name');input('nom','Nom','text','family-name');const birth=input('birth_date','Date de naissance','date','bday');birth.min='1900-01-01';birth.max=new Date().toISOString().slice(0,10);const tel=input('tel','Téléphone','tel','tel');tel.placeholder='06 12 34 56 78 ou +33…';tel.maxLength=40;}if(mode==='activate_pack_account'){const birth=input('birth_date','Date de naissance','date','bday');birth.min='1900-01-01';birth.max=new Date().toISOString().slice(0,10);}if(['register','activate_pack_account'].includes(mode)){
 const photo=input('registration_file','Photo de profil (facultative)','file');photo.required=false;photo.accept='image/jpeg,image/png,image/webp';
 const job=input('registration_job','Profession / activité (facultative)');job.required=false;job.maxLength=180;
 const l=node('label',null,f);l.style.cssText='display:flex;align-items:flex-start;gap:8px;font-size:var(--fs-14)';const share=node('input',null,l);share.type='checkbox';share.name='directory_share';share.value='1';share.style.cssText='width:auto;flex:none;margin-top:3px';node('span','Ajouter mes coordonnées, ma photo et ma profession à l’annuaire du club',l);node('small','Facultatif. Modifiable à tout moment dans Mon compte.',f).className='hint';
 }if(['register','forgot','resend_verify'].includes(mode))input('email','Adresse e-mail','email','email');if(['register','reset_password','activate_pack_account'].includes(mode)){input('password','Mot de passe (12 caractères minimum)','password','new-password');input('password_confirm','Confirmer le mot de passe','password','new-password');}if(mode==='register'){const g=node('fieldset',null,f);node('legend','Vos fonctions (plusieurs choix possibles)',g);const grid=node('div',null,g);grid.className='qual-grid';for(const [v,t] of roles.filter(([v])=>v!=='tmg')){const l=node('label',null,grid);l.className='qual-choice';const c=node('input',null,l);c.name='roles';c.type='checkbox';c.value=v;node('span',t,l);}}const page=['register','activate_pack_account'].includes(mode);if(accountDialog.open)accountDialog.close();accountDialog.classList.toggle('registration-page',page);if(page){accountDialog.setAttribute('open','');$('#closeAccount').textContent='Retour à la connexion';accountDialog.scrollIntoView({block:'start'});}else{$('#closeAccount').textContent='✕';accountDialog.showModal();}}
$('#firstAccount').onclick=()=>openAccount('register');$('#forgotAccount').onclick=()=>openAccount('forgot');$('#resendAccount').onclick=()=>openAccount('resend_verify');$('#closeAccount').onclick=()=>{accountDialog.close();accountDialog.classList.remove('registration-page');};
$('#accountForm').onsubmit=async e=>{e.preventDefault();const b=$('#accountSubmit'),m=$('#accountMessage'),data=new FormData(e.target);if(data.has('password')&&data.get('password')!==data.get('password_confirm')){m.textContent='Les mots de passe ne correspondent pas.';return;}data.delete('password_confirm');if(accountSecret)data.set('token',accountSecret);b.disabled=true;m.textContent='Envoi en cours…';try{const file=data.get('registration_file');data.delete('registration_file');if(file&&file.size){if(file.size>15000000)throw Error('Photo limitée à 15 Mo.');const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=c.height=360;const n=Math.min(img.width,img.height);c.getContext('2d').drawImage(img,(img.width-n)/2,(img.height-n)/2,n,n,0,0,360,360);data.set('registration_photo',c.toDataURL('image/jpeg',.78));}finally{URL.revokeObjectURL(url);}}await session();const r=await api(accountMode,data);const messages={register:'Si cette adresse est disponible, un lien de validation vous sera envoyé. Après validation de l’e-mail, le club devra approuver votre compte.',forgot:'Si un compte actif correspond à cette adresse, un lien vous sera envoyé.',resend_verify:'Si une validation est en attente, un nouveau lien vous sera envoyé.',verify_email:'Adresse e-mail validée ! Votre compte attend maintenant la validation du club.',reset_password:'Mot de passe modifié. Vous pouvez vous connecter.',activate_pack_account:'Votre espace membre est créé. Vous pouvez maintenant vous connecter avec votre adresse e-mail et votre mot de passe.'};m.textContent=r.mail_status==='failed'?'Demande enregistrée, mais l’envoi a échoué. Utilisez « Renvoyer le lien de validation ».':messages[accountMode];$('#accountFields').replaceChildren();b.hidden=true;if(accountSecret){history.replaceState(null,'',location.pathname+location.search+'#membres');accountSecret='';}if(accountMode==='register')$('#resendAccount').hidden=false;}catch(err){m.textContent=err.message;}finally{b.disabled=false;}};
const tokenMatch=ppqLoc.hash.match(/^#membres&(verify|reset|invite)=([a-f0-9]{64})$/);if(tokenMatch){history.replaceState(null,'',location.pathname+location.search+'#membres');window.dispatchEvent(new HashChangeEvent('hashchange'));openAccount(tokenMatch[1]==='verify'?'verify_email':tokenMatch[1]==='invite'?'activate_pack_account':'reset_password',tokenMatch[2]);}

let stageSelected=null;
let stageExpanded=new Set();
let stageView23='';let stageFilter23='active';
function stageInput(parent,label,type,value=''){const l=node('label',label,parent);const i=node('input',null,l);i.type=type;i.value=value;return i;}
function stageFormSubmit(f,fn){f.onsubmit=e=>{e.preventDefault();const b=f.querySelector('[type=submit]');b.disabled=true;run(async()=>{try{await fn();}finally{b.disabled=false;}});};}
function stageSubmit(f,text){const b=node('button',text,f);b.type='submit';b.className='btn primary';return b;}
const stageDate=d=>roomFmt(d);
const stageStatusLabel={pending:'En attente',approved:'Validée',rejected:'Refusée'};
function stageFields(parent,s,r,min=s.start){const row=node('div',null,parent);row.className='stage-fields';const start=stageInput(row,'Premier jour / arrivée','date',r?.start||min),end=stageInput(row,'Dernier jour / départ','date',r?.end||s.end);for(const i of [start,end]){i.min=min;i.max=s.end;i.required=true;}return {start,end};}
function stageMealCheck(parent,checked,text){const row=node('label',null,parent);row.className='stage-check stage-choice';const input=node('input',null,row);input.type='checkbox';input.checked=checked;node('span',text,row);return input;}
let clubCalendarMonth=null,clubCalendarUser=null,clubCalendarVersion=0;
let memberCalendarDate=null;
function mountClubCalendar(adminDashboard){const surface=$('#sharedClubCalendar'),dialog=$('#clubCalendarDialog');const dest=$('#memberHome .member-top-grid');if(dialog.parentElement!==dest){if(dialog.open)dialog.close();dest.append(dialog);}if(surface.parentElement!==dest)dest.insertBefore(surface,dialog);}
const calendarVersions=new WeakMap();
function calendarMonthShift(month,delta){return dayKey(new Date(Number(month.slice(0,4)),Number(month.slice(5))-1+delta,1)).slice(0,7);}
async function refreshClubCalendars(adminMode){const root=$('#memberClubCalendar');if(root.refreshClubDay)await root.refreshClubDay();else await loadClubCalendar();if(tab==='memberhome')await loadMemberStages(true);}
function calendarPersonList(root,people,adminMode,date,refresh){
 const definitions=[['all','Tous'],['instructeur','Instructeurs'],['responsable_plateforme','Responsable plateforme'],['moniteur_simulateur','Moniteurs simulateur'],['eleve','Élèves'],['eleve_solo','Élèves solo'],['treuilleur','Treuilleurs'],['remorqueur','Remorqueurs'],['pilote_brevete','Pilotes brevetés'],['pilote_vi','Pilotes VI'],['other','Autres']];
 const matches=(m,r)=>r==='all'||(r==='other'?!(m.roles||[]).length:(m.roles||[]).includes(r));
 const filters=node('div',null,root);filters.className='stage-presence-filters';const list=node('div',null,root);list.className='stage-present-list';let role='all';const tabs=[];
 function draw(){list.replaceChildren();tabs.forEach(([r,b])=>b.setAttribute('aria-pressed',String(r===role)));const visible=people.filter(m=>matches(m,role)).sort((a,b)=>memberLabel(a).localeCompare(memberLabel(b),'fr'));if(!visible.length)node('p','Aucun membre présent.',list).className='stage-present-empty';for(const m of visible){const row=node('div',null,list);row.className='stage-present-row calendar-person-row';const identity=node('div',null,row);identity.className='calendar-person-identity';node('span',memberLabel(m),identity).className='stage-present-name';const mealTags=node('span',null,identity);mealTags.className='calendar-meal-tags';const tags=node('span',null,row);tags.className='record-meta member-tags';for(const r of m.roles||[]){const t=pill(tags,roleName(r));t.classList.add('stage-qualification');t.dataset.qualification=r;}if(!(m.roles||[]).length)pill(tags,'Sans qualification');if(m.flight_waiting){const t=pill(mealTags,'Attente vol '+m.flight_wait_rank);t.classList.add('flight-wait-tag');}if(m.lunch){const t=pill(mealTags,'Repas midi');t.classList.add('calendar-meal-lunch');}if(m.dinner){const t=pill(mealTags,'Repas soir');t.classList.add('calendar-meal-dinner');}if(adminMode&&date>=dayKey(new Date())){const actions=node('div',null,row);actions.className='calendar-person-actions';const editable=(m.entries||[]).filter(e=>e.editable);for(const e of editable){const edit=node('details',null,actions);node('summary','Repas',edit);calendarMealEditor(edit,date,e,refresh,m.id);const b=button(actions,'Retirer',async()=>{if(!confirm('Retirer '+memberLabel(m)+' uniquement le '+stageDate(date)+' ?'))return;await api('stage_day_leave',{date,id:e.id,member_id:m.id});await refresh();});b.classList.add('calendar-remove');}if((m.entries||[]).some(e=>e.lodging)){const e=m.entries.find(x=>x.lodging);button(actions,'Gérer le séjour',()=>{if($('#clubCalendarDialog').open)$('#clubCalendarDialog').close();stageSelected=e.stage_id;stageExpanded.clear();stageExpanded.add('members');activateTab('stages');});}}}}
 for(const [r,label] of definitions){const b=node('button',label+' · '+people.filter(m=>matches(m,r)).length,filters);b.type='button';b.className='stage-presence-filter';b.dataset.qualification=r;tabs.push([r,b]);b.onclick=()=>{role=r;draw();};}draw();
}
function renderFlightCapacity(root,c){if(!c)return;const wrap=node('section',null,root);wrap.className='flight-capacity';const heading=node('div',null,wrap);heading.className='stage-flex';node('strong','Capacité élèves · '+Math.min(c.students,c.capacity)+' / '+c.capacity,heading);node('small',c.instructors+' instructeur(s) · '+c.students+' élève(s)',heading);const bar=node('div',null,wrap);bar.className='flight-capacity-bar';bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Places élèves utilisées');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',String(Math.max(1,c.capacity)));bar.setAttribute('aria-valuenow',String(Math.min(c.students,c.capacity)));const fill=node('div',null,bar);fill.style.width=(c.capacity?Math.min(100,100*c.students/c.capacity):0)+'%';if(c.capacity&&c.students>=c.capacity)fill.classList.add('full');if(!c.instructors)node('small','Aucun instructeur inscrit pour le moment.',wrap);if(c.waiting)node('p',c.waiting+' élève(s) en liste d’attente · vol non garanti',wrap).className='flight-wait-message';}
async function calendarViDetail(panel,date,refresh){if(!user?.roles?.includes('pilote_vi'))return;const block=node('section',null,panel);block.className='calendar-vi-block';node('h4','Vols découverte',block);try{const {events}=await api('calendar_vi',{date});if(!events.length){block.remove();return;}for(const e of events){const line=node('div',null,block);line.className='calendar-vi-line';const text=node('details',null,line);text.className='calendar-vi-info';const summary=node('summary',null,text);node('strong',e.time+' – '+endTime(e)+' · '+e.nombre+' vol(s)',summary);node('small',e.pilot_id===user.id?'Votre vol':e.pilot_id===null?'Pilote recherché':'Pilote : '+e.pilot,summary);const info=node('div',null,text);info.className='calendar-vi-info-body';for(const [k,v] of [['Passager',e.nom],['Référence',e.reference],['Statut',e.statut],['Pilote VI',e.pilot],['Téléphone',e.tel],['E-mail',e.email],['Poids',e.poids?e.poids+' kg':null],['Disponibilités',e.dispo],['Message',e.message]])if(v)node('p',k+' : '+v,info);}}catch(e){node('p',e.message,block).className='hint';}}
function calendarMealChoices(root,lunch=false,dinner=false){const group=node('fieldset',null,root);group.className='calendar-meal-choices';node('legend','Repas',group);function check(label,checked){const l=node('label',null,group);const c=node('input',null,l);c.type='checkbox';c.checked=checked;node('span',label,l);return c;}const m=check('Midi',lunch),s=check('Soir',dinner);const hint=node('small','',group);const update=()=>hint.textContent=m.checked||s.checked?'':'Sans repas';m.onchange=s.onchange=update;update();return {get value(){return m.checked?(s.checked?'both':'lunch'):(s.checked?'dinner':'none');}};}
function calendarMealEditor(root,date,e,refresh,memberId=null){const area=node('div',null,root);area.className='calendar-meal-editor';const meals=calendarMealChoices(area,e.lunch,e.dinner);const feedback=node('p','',area);feedback.className='hint';const b=button(area,'Enregistrer mes repas',async()=>{b.disabled=true;try{await api('stage_day_meals',{date,id:e.id,meals:meals.value,...(memberId!==null?{member_id:memberId}:{})});await refresh();}catch(err){feedback.textContent=err.message;}finally{b.disabled=false;}});if(memberId!==null)b.textContent='Enregistrer les repas';}
async function clubDayDetail(panel,date,adminMode,large,refresh){
 panel.replaceChildren();node('h4',roomFmt(date),panel);const loading=node('p','Chargement…',panel);loading.className='hint';
 let data;try{data=await api('stage_day_detail',{date});}catch(e){loading.textContent=e.message;return;}loading.remove();const today=dayKey(new Date());
 const details=node('div',null,panel);details.className='calendar-day-people';node('h4',data.people.length+' membre(s) inscrit(s)',details);renderFlightCapacity(details,data.capacity);calendarPersonList(details,data.people,false,date,refresh);await calendarViDetail(details,date,refresh);const nights=data.nights||[];if(adminMode&&nights.length){const box=node('details',null,details);box.className='club-night-box';node('summary','Hébergement · '+nights.length+' personne(s)',box);for(const n of nights)node('p',(n.name||'Membre')+' · Chambre '+n.room,box);}if(data.mine_waiting)node('p','Vous êtes en liste d’attente pour voler.',panel).className='flight-wait-message';
 node('p','Les inscriptions aux journées se font dans Clic Clac.',panel).className='hint';
}

function paintClubNight(cell,d){let badge=cell.querySelector('.club-night-marker');cell.classList.toggle('stage-open',!!d.stage_open);cell.classList.toggle('event-day',!!d.event);cell.title=roomFmt(d.date)+(d.stage_open?' · Stage ouvert aux inscriptions':'')+(d.event?' · Événement':'');cell.setAttribute('aria-label',cell.title);const active=!!d.night_mine;if(!active){badge?.remove();return;}if(!badge){badge=node('small',null,cell);badge.className='club-night-marker';}const next=roomShift(d.date,1);badge.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18V7m18 11v-7a2 2 0 0 0-2-2H9v6M3 15h18M3 18v2m18-2v2"/><path d="M3 9h4a2 2 0 0 1 2 2v4H3"/></svg>';badge.title='Nuit du '+roomFmt(d.date)+' au '+roomFmt(next);cell.title+=' · '+badge.title;cell.setAttribute('aria-label',cell.title);}
async function renderClubCalendar(root,adminMode=false,large=false){
 const uid=user?.id;if(!uid||!root||adminMode&&!isAdminUser(user))return;const month=clubCalendarMonth;const version=(calendarVersions.get(root)||0)+1;calendarVersions.set(root,version);root.collapseClubDay=null;root.refreshClubDay=null;root.replaceChildren();
 const nav=node('div',null,root);nav.className='club-calendar-nav';function move(delta){clubCalendarMonth=calendarMonthShift(month,delta);memberCalendarDate=null;return large?loadLargeClubCalendar():loadClubCalendar();}
 button(nav,'‹',()=>move(-1)).setAttribute('aria-label','Mois précédent');node('strong',new Date(month+'-01T12:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'}),nav);button(nav,'›',()=>move(1)).setAttribute('aria-label','Mois suivant');
const grid=node('div',null,root);grid.className='club-calendar-grid';for(const d of ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'])node('span',d,grid).className='weekday';const legend=node('div',null,root);legend.className='club-calendar-legend';for(const [cls,t] of [['occupied','Membres inscrits'],['mine','Mon inscription validée'],['pending','Ma demande de stage'],['stage-open','Stage ouvert aux inscriptions'],['event','Événement']]){if(cls==='vi'&&!user?.roles?.includes('pilote_vi'))continue;const item=node('span',null,legend);node('i',null,item).className=cls;node('span',t,item);}const msg=node('p','Chargement…',root);msg.className='hint';
 try{const data=await api('stage_calendar',{month});if(calendarVersions.get(root)!==version||user?.id!==uid)return;msg.remove();const first=new Date(month+'-01T12:00:00');for(let i=0;i<(first.getDay()+6)%7;i++)node('span',null,grid);const today=dayKey(new Date());
 let detailSeq=0;function show(date){const seq=++detailSeq;grid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.date===date)));const old=root.querySelector('.club-calendar-detail');if(!date){old?.remove();return;}const panel=node('div',null,null);panel.className='club-calendar-detail';if(old){old.setAttribute('aria-busy','true');old.inert=true;}else{const wait=node('div','Chargement des présences…',root);wait.className='club-calendar-detail hint';wait.setAttribute('aria-busy','true');}return clubDayDetail(panel,date,adminMode,large,()=>refreshClubCalendars(adminMode)).then(()=>{if(seq!==detailSeq||calendarVersions.get(root)!==version||user?.id!==uid)return;const previous=root.querySelector('.club-calendar-detail');if(previous)previous.replaceWith(panel);else root.append(panel);}).catch(e=>{if(seq!==detailSeq||calendarVersions.get(root)!==version)return;const previous=root.querySelector('.club-calendar-detail');if(previous)previous.replaceWith(panel);else root.append(panel);panel.replaceChildren();node('p',e.message,panel);});}
 for(const d of data.days){const cell=node('button',null,grid);cell.type='button';cell.dataset.date=d.date;node('strong',String(Number(d.date.slice(8))),cell);if(large&&d.occupied&&d.count!==undefined)node('small',d.count+' pers.',cell);cell.className='club-calendar-day'+(d.occupied?' occupied':'')+(d.mine?' mine':'')+(d.pending?' pending':'')+(d.date===today?' today':'');cell.title=roomFmt(d.date);paintClubNight(cell,d);cell.setAttribute('aria-label',cell.title);cell.setAttribute('aria-pressed','false');if(d.date===today)cell.setAttribute('aria-current','date');cell.onclick=()=>{memberCalendarDate=null;ccUser=user.id;ccDate=d.date;ccMonth=d.date.slice(0,7);ccMode='flights';if($('#clubCalendarDialog').open)$('#clubCalendarDialog').close();activateTab('clicclac');};}
 root.refreshClubDay=async()=>{const refreshSeq=++root.clubRefreshSeq;const fresh=await api('stage_calendar',{month});if(calendarVersions.get(root)!==version||user?.id!==uid||root.clubRefreshSeq!==refreshSeq)return;const byDate=new Map(fresh.days.map(d=>[d.date,d]));for(const cell of grid.querySelectorAll('button[data-date]')){const d=byDate.get(cell.dataset.date);if(!d)continue;for(const key of ['occupied','mine','pending'])cell.classList.toggle(key,!!d[key]);paintClubNight(cell,d);}const selected=memberCalendarDate;if(selected&&selected.slice(0,7)===month)await show(selected);};root.clubRefreshSeq=0;root.collapseClubDay=()=>show(null);const selected=memberCalendarDate;show(selected&&selected.slice(0,7)===month?selected:null);
 }catch(e){if(calendarVersions.get(root)===version)msg.textContent='Calendrier indisponible : '+e.message;}
}
async function loadClubCalendar(){if(!user)return;if(clubCalendarUser!==user.id||!clubCalendarMonth){clubCalendarUser=user.id;clubCalendarMonth=dayKey(new Date()).slice(0,7);memberCalendarDate=null;}return renderClubCalendar($('#memberClubCalendar'),isAdminUser(user));}
function loadLargeClubCalendar(){return renderClubCalendar($('#memberClubCalendarLarge'),isAdminUser(user),true);}
function openLargeClubCalendar(){return loadClubCalendar();}
document.addEventListener('click',e=>{if(!memberCalendarDate)return;const dialog=$('#clubCalendarDialog'),surface=$('#sharedClubCalendar');if(e.composedPath().includes(surface))return;if(dialog.open){if(dialog.contains(e.target)&&e.target!==dialog)return;memberCalendarDate=null;$('#memberClubCalendarLarge').collapseClubDay?.();$('#memberClubCalendar').collapseClubDay?.();}else if(!surface.contains(e.target)&&!dialog.contains(e.target)){memberCalendarDate=null;$('#memberClubCalendar').collapseClubDay?.();}});$('#clubCalendarClose').onclick=()=>$('#clubCalendarDialog').close();$('#clubCalendarDialog').addEventListener('close',()=>{void loadClubCalendar();});
async function loadMemberStages(skipCalendar=false){const uid=user?.id;if(!uid)return;const data=await api('stage_list');if(user?.id!==uid)return;if(!skipCalendar)await loadClubCalendar();const root=$('#memberStages');root.closest('section').hidden=!isAdminUser(user)&&user.access_stages===false;root.replaceChildren();if(root.closest('section').hidden)return;const today=dayKey(new Date());const stages=data.stages.filter(s=>(s.open&&s.end>=today)||s.mine.some(r=>r.end>=today));if(!stages.length)node('p','Aucun stage ouvert actuellement.',root).className='hint';for(const s of stages){const card=node('button',null,root);card.type='button';card.className='stage-card member-stage-card member-stage-open';const head=node('div',null,card);node('h3',s.title,head);stageStateTag(head,s);node('p',stageDate(s.start)+' – '+stageDate(s.end),head).className='stage-period';const registered=s.mine.filter(r=>r.status!=='rejected'&&r.end>=today);node('small',registered.length?registered.length+' créneau(x) inscrit(s)':'Voir le stage et s’inscrire',card).className='hint';card.setAttribute('aria-haspopup','dialog');card.onclick=()=>openMemberStage(s,today,card);}}
function openMemberStage(s,today,trigger){const old=$('#memberStageDialog');if(old)old.remove();const dialog=node('dialog',null,document.body);dialog.id='memberStageDialog';dialog.className='member-stage-dialog';const header=node('div',null,dialog);header.className='stage-flex member-stage-dialog-head';const heading=node('h2',s.title,header);heading.id='memberStageTitle';dialog.setAttribute('aria-labelledby',heading.id);button(header,'Fermer',()=>dialog.close()).classList.add('stage-dialog-close');const meta=node('div',null,dialog);meta.className='stage-dialog-meta';stageStateTag(meta,s);node('p',stageDate(s.start)+' – '+stageDate(s.end),meta).className='stage-period';const a=node('div',null,dialog);a.className='member-stage-body';dialog.addEventListener('close',()=>{dialog.remove();if(trigger.isConnected)trigger.focus({preventScroll:true});});let outsideStage=false;const isOutsideStage=e=>{const r=dialog.getBoundingClientRect();return e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);};dialog.addEventListener('pointerdown',e=>{outsideStage=isOutsideStage(e);});dialog.addEventListener('click',e=>{if(outsideStage&&isOutsideStage(e))dialog.close();outsideStage=false;});dialog.showModal();if(s.description)node('p',s.description,a);duesAlert(a,s.dues);stageSteps(a,s,today);const pending=s.mine.filter(r=>r.status==='pending');const groups=[];for(const r of [...s.mine].sort((a,b)=>a.start.localeCompare(b.start))){const g=groups.at(-1);const next=g?new Date(Date.parse(g.end)+86400000).toISOString().slice(0,10):'';if(g&&g.status===r.status&&r.start<=next){g.end=g.end>r.end?g.end:r.end;g.rows.push(r);}else groups.push({start:r.start,end:r.end,status:r.status,rows:[r]});}for(const g of groups){let target=a;if(g.rows.length>1){const detail=node('details',null,a);detail.className='stage-slot';node('summary',stageStatusLabel[g.status]+' · '+stageDate(g.start)+' – '+stageDate(g.end),detail);target=detail;}for(const r of g.rows){const line=node('div',null,target);line.className='stage-registration-row';const copy=node('div',null,line);copy.className='stage-registration-copy';const top=node('div',null,copy);top.className='stage-registration-top';const state=node('span',r.waitlisted?'Liste d’attente':stageStatusLabel[r.status]||r.status,top);state.className='stage-registration-state';state.dataset.status=r.status;node('strong',stageDate(r.start)+' – '+stageDate(r.end),top);node('p',(r.stay?'Chambre '+r.stay.room:r.lodging?'Hébergement demandé':'Sans hébergement')+(' · '+(r.lodging?'Repas au club':stageMealOptions.find(x=>x[0]===stageMealChoice(r))?.[1]||'Sans repas'))+(Array.isArray(r.stage_roles)?' · '+(r.stage_roles.map(roleName).join(', ')||'Sans rôle'):'')+(r.note?' · '+r.note:''),copy).className='stage-registration-detail';if(r.second)node('p','Second souhait : '+stageDate(r.second.start)+' – '+stageDate(r.second.end),copy).className='hint';const canWithdraw=r.status!=='rejected'&&r.end>=today&&!(r.status==='approved'&&r.start<today&&r.end===today);if(r.status==='approved'&&canWithdraw&&s.open){
 if(r.extension)node('p','Modification en attente · '+stageDate(r.extension.start)+' → '+stageDate(r.extension.end)+(r.extension.lodging===undefined?'':r.extension.lodging?' · Avec hébergement':' · Sans hébergement'),copy);
 const edit=node('details',null,copy);edit.className='stage-member-edit';node('summary','Modifier',edit);
 const resize=node('form',null,edit);resize.className='stage-form';
 const dates=stageFields(resize,s,r.extension||r,r.start<today?r.start:today>s.start?today:s.start);
 if(r.start<today)dates.start.disabled=true;
 dates.end.min=today>s.start?today:s.start;
 const lodging=stageMealCheck(resize,r.extension?.lodging??r.lodging,'Je souhaite dormir au club');lodging.disabled=r.start<today;const gr=select(node('label','Groupe de chambre',resize),[['','Choisir'],['garcons','Garçons / hommes'],['filles','Filles / femmes'],['individuel','Individuelle']],r.extension?.room_group??r.room_group??'');function syncGroup(){gr.closest('label').hidden=!lodging.checked;gr.disabled=!lodging.checked||r.start<today;gr.required=lodging.checked&&!gr.disabled;}lodging.addEventListener('change',syncGroup);syncGroup();
 node('small','Un séjour raccourci reste validé. Une prolongation ou un changement de logement doit être validé par le club ; votre inscription actuelle reste confirmée.',resize);
 stageSubmit(resize,'Enregistrer la modification');
 stageFormSubmit(resize,async()=>{await api('stage_resize',{id:r.id,revision:r.revision,start:dates.start.value,end:dates.end.value,lodging:lodging.checked?'1':'0',room_group:gr.value});dialog.close();await loadMemberHome();await loadMemberStages();});
 }
 if(r.status==='pending'&&canWithdraw&&s.open)button(line,'Modifier',()=>{const item=a.querySelector('[data-pending-slot="'+r.id+'"]');item?.scrollIntoView({block:'start',behavior:'smooth'});item?.querySelector('input')?.focus({preventScroll:true});}).classList.add('stage-edit-link');
 if(canWithdraw){const b=button(line,'Me désinscrire',()=>withdraw(r));b.classList.add('stage-withdraw');}}}const removable=s.mine.filter(r=>r.status!=='rejected'&&r.end>=today&&!(r.status==='approved'&&r.start<today&&r.end===today));async function withdraw(r=null){const label=r?'ce créneau':'tous vos créneaux encore modifiables du stage';if(!confirm('Vous désinscrire de '+label+' ? Les nuits et repas à venir seront libérés. Pour un séjour déjà commencé, le départ sera ramené à aujourd’hui.'))return;await api('stage_withdraw',{stage_id:s.id,...(r?{id:r.id}:{})});dialog.close();await loadMemberHome();await loadMemberStages();}if(removable.length>1)button(a,'Me désinscrire du stage',()=>withdraw()).classList.add('stage-withdraw');if(s.minor&&s.end>=today&&s.mine.some(r=>r.status==='approved'))stageMinorBox(a,s,async()=>{dialog.close();await loadMemberStages();});if(!s.open||s.end<today)return;
 if(s.age_status==='unknown'&&!s.mine.some(r=>r.status==='approved')){const need=node('section',null,a);need.className='sp-notice';node('h3','Il nous manque votre date de naissance',need);node('p','Elle sert à prévoir l’accueil des mineurs et les chambres. Renseignez-la, puis revenez ici.',need);button(need,'Ouvrir mon compte',()=>{dialog.close();activateTab('account');}).classList.add('primary');return;}
 const f=node('form',null,a);f.className='stage-form';
 node('p','Une personne du club relit chaque demande avant de la valider. Vous pouvez la modifier tant qu’elle est en attente.',f).className='hint';
 const daysInfo=api('stage_days',{stage_id:s.id}).then(r=>r.days,()=>null);
 const list=node('div',null,f);list.className='stage-slot-list';const entries=[];
 function datesFor(parent,initial,min,optional=false){
  if(!s.restricted_slots)return stageFields(parent,s,initial,min);
  const variants=[];for(let day=min;day<=s.end;day=roomShift(day,1))for(const length of [4,8]){
   const end=roomShift(day,length-1);if(end>s.end)continue;
   if(new Date(day+'T12:00:00').getDay()===6||new Date(end+'T12:00:00').getDay()===6)variants.push([day+'|'+end,stageDate(day)+' – '+stageDate(end)+' · '+length+' jours']);
  }
  const picked=initial?.start&&initial?.end?initial.start+'|'+initial.end:'';
  const label=node('label','Période souhaitée',parent);const choice=select(label,[['','Choisir une période'],...variants],picked);
  choice.required=!optional;return {start:{get value(){return choice.value.split('|')[0]||'';}},end:{get value(){return choice.value.split('|')[1]||'';}},choice};
 }
 function add(r=null){
  const item=node('section',null,list);item.className='stage-slot sp-choice';if(r?.id)item.dataset.pendingSlot=r.id;
  const min=r?.start&&r.start<today?r.start:[s.start,today].sort().pop();
  node('h3','1. Quand venez-vous ?',item);if(s.restricted_slots)node('p','4 ou 8 jours, avec arrivée ou départ le samedi.',item).className='hint';
  const dates=datesFor(item,r,min);
  const live=node('p',null,item);live.className='sa-live';live.setAttribute('role','status');
  const secondToggle=stageMealCheck(item,!!r?.second,'Ajouter un second souhait');
  const secondBox=node('div',null,item);secondBox.className='sp-alternative';node('h3','Second souhait',secondBox);node('p','Le club le retient seulement si le premier n’est pas possible.',secondBox).className='hint';
  const second=datesFor(secondBox,r?.second,min,true);
  function secondMode(){secondBox.hidden=!secondToggle.checked;secondBox.querySelectorAll('input,select').forEach(el=>{el.disabled=!secondToggle.checked;el.required=secondToggle.checked;});}
  secondToggle.addEventListener('change',secondMode);secondMode();
  node('h3','2. Sur place',item);const bed=stageMealCheck(item,!!r?.lodging,'Je souhaite dormir au club');
  const groupWrap=node('label','Groupe de chambre',item);const group=select(groupWrap,[['','Choisir'],['garcons','Garçons / hommes'],['filles','Filles / femmes'],['individuel','Individuelle / à voir avec le club']],r?.room_group||'');
  const lunchWrap=node('label','Repas',item),lunch=select(lunchWrap,stageMealOptions,stageMealChoice(r));const mealInfo=node('p','Avec hébergement : repas au club (sauf le soir du départ). Les plus de 30 ans sont logés seuls.',item);mealInfo.className='hint';
  function mealMode(){lunchWrap.hidden=bed.checked;lunchWrap.style.display=bed.checked?'none':'';lunch.required=!bed.checked;mealInfo.hidden=!bed.checked;groupWrap.hidden=!bed.checked;groupWrap.style.display=bed.checked?'grid':'none';group.disabled=!bed.checked;group.required=bed.checked;}bed.addEventListener('change',mealMode);mealMode();
  stageLiveDates(live,daysInfo,s,dates,bed,item);
  node('h3','3. En vol',item);
  const roleDetail=node('fieldset',null,item);roleDetail.className='qualifications';node('legend','Ce que je viens faire',roleDetail);const grid=node('div',null,roleDetail);grid.className='qual-grid';
  const permitted=(user.roles||[]).filter(v=>['eleve','eleve_solo','pilote_brevete','instructeur','treuilleur','remorqueur','pilote_vi','responsable_plateforme','moniteur_simulateur'].includes(v));const selected=r?.stage_roles??permitted;const roleChecks=[];
  for(const role of permitted){const label=node('label',null,grid);label.className='qual-choice';const check=node('input',null,label);check.type='checkbox';check.value=role;check.checked=selected.includes(role);node('span',roleName(role),label);roleChecks.push(check);}
  let module=null,goal=null;if(s.training_student){const training=node('fieldset',null,item);training.className='sp-training';node('legend','Ma progression',training);module=select(node('label','Où en êtes-vous ?',training),[['','Choisir'],['1','Module 1 : Objectif lâcher'],['2','Module 2 : Se perfectionner'],['3','Module 3 : Objectif SPL']],r?.training_module||'');module.required=true;
   goal=node('textarea',null,node('label','Votre objectif principal pour ce stage',training));goal.required=true;goal.maxLength=500;goal.rows=2;goal.value=r?.training_goal||'';
  }
  const note=node('textarea',null,node('label','Remarques (facultatif)',item));note.rows=2;note.maxLength=400;note.value=r?.note||'';
  const entry={id:r?.id??null,...dates,second,secondToggle,bed,group,lunch,roleChecks,note,module,goal,item};entries.push(entry);
  if(pending.length>1)button(item,'Retirer cette demande',()=>{entries.splice(entries.indexOf(entry),1);item.remove();});
 }
 pending.forEach(add);if(!pending.length&&!s.mine.some(r=>r.status==='approved'))add();
 if(!entries.length){f.remove();return;}
 let guardian=null;if(s.minor){const box=node('section',null,f);box.className='stage-slot sp-choice';node('h3','4. Votre responsable légal',box);node('p','À remplir avec un parent. Nous lui écrirons pour confirmer le séjour et lister les documents à remettre. Seuls les responsables du stage voient ces coordonnées ; elles sont effacées un mois après le stage.',box).className='hint';guardian=stageGuardianFields(box,s.guardian_self);}

if(s.registration_warnings?.length){const warn=node('section',null,f);warn.className='sp-notice';node('h3','Points à vérifier avant le stage',warn);for(const w of s.registration_warnings)node('p',w,warn);node('small','Ces alertes n’empêchent pas la demande. Le club vérifie l’aptitude avant le vol.',warn);}const actions=node('div',null,f);actions.className='stage-registration-actions';stageSubmit(actions,pending.length?'Enregistrer mes souhaits':'Envoyer ma demande');stageFormSubmit(f,async()=>{if(!entries.length&&!pending.length)throw Error('Ajoutez au moins un créneau.');if(!entries.length&&!confirm('Retirer toutes vos demandes en attente ?'))return;
 await api('stage_request',{stage_id:s.id,pending_ids:JSON.stringify(pending.map(r=>r.id)),slots:JSON.stringify(entries.map(x=>({id:x.id,start:x.start.value,end:x.end.value,lodging:x.bed.checked,meals:x.bed.checked||x.lunch.value!=='none',meal_choice:x.bed.checked?'both':x.lunch.value,choice_mode:true,second:x.secondToggle.checked?{start:x.second.start.value,end:x.second.end.value}:null,room_group:x.bed.checked?x.group.value:'',training_module:x.module?.value||'',training_goal:x.goal?.value||'',stage_roles:x.roleChecks.filter(c=>c.checked).map(c=>c.value),note:x.note.value}))),...(guardian?{guardian:JSON.stringify(guardian())}:{})});dialog.close();await loadMemberHome();await loadMemberStages();});}
document.addEventListener('click',e=>{for(const card of document.querySelectorAll('#memberStages .member-stage-card[open]')){if(!card.contains(e.target)||e.target===card||e.target.classList?.contains('member-stage-body')||e.target.classList?.contains('stage-form'))card.open=false;}});
function renderMeals(root,days,initialDate){
 root.replaceChildren();root.classList.add('stage-meals-v52');const ordered=[...days].sort((a,b)=>a.date.localeCompare(b.date));const today=dayKey(new Date());let selected=ordered.find(d=>d.date===today)?.date||ordered.find(d=>d.lunch.length||d.dinner.length)?.date||ordered[0]?.date||initialDate;
 const controls=node('div',null,root);controls.className='stage-meals-toolbar';const mode=select(node('label','Afficher',controls),[['confirmed','Participations validées'],['all','Validées + demandes en attente']],'confirmed');
 const totals=node('div',null,root);totals.className='stage-meals-kpis';const layout=node('div',null,root);layout.className='stage-meals-layout';const dates=node('div',null,layout);dates.className='stage-meals-date-list';const detail=node('section',null,layout);detail.className='stage-meals-detail';detail.setAttribute('aria-live','polite');
 const filter=xs=>(xs||[]).filter(x=>mode.value==='all'||x.confirmed);const name=x=>x.external?x.member.prenom:memberLabel(x.member);
 function drawDetail(){detail.replaceChildren();const d=ordered.find(x=>x.date===selected);if(!d){node('p','Aucun repas prévu pour ce stage.',detail).className='hint';return;}
  node('h3',new Date(d.date+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}),detail);const columns=node('div',null,detail);columns.className='stage-meals-columns';
  for(const [key,title] of [['lunch','Midi'],['dinner','Soir']]){const entries=filter(d[key]).sort((a,b)=>name(a).localeCompare(name(b),'fr'));const col=node('section',null,columns);col.className='stage-meals-column';const h=node('div',null,col);h.className='stage-meals-column-head';node('h4',title,h);node('strong',String(entries.length),h);const pending=entries.filter(x=>!x.confirmed).length;if(pending)node('small',pending+' en attente',col).className='hint';if(!entries.length)node('p','Aucun inscrit.',col).className='hint';for(const entry of entries){const line=node('div',null,col);line.className='stage-meals-person';const n=node('div',null,line);node('strong',name(entry),n);if(entry.member?.dietary)node('small',entry.member.dietary,n).className='stage-meals-diet';if(!entry.confirmed)node('span','En attente',line).className='stage-meals-pending';}}
 }
 function draw(){totals.replaceChildren();dates.replaceChildren();let midi=0,soir=0;for(const d of ordered){midi+=filter(d.lunch).length;soir+=filter(d.dinner).length;}for(const [label,value] of [['Déjeuners',midi],['Dîners',soir],['Total repas',midi+soir]]){const k=node('div',null,totals);node('small',label,k);node('strong',String(value),k);}
  const head=node('div',null,dates);head.className='stage-meals-date-head';for(const label of ['Journée','Midi','Soir','Total'])node('span',label,head);
  const rows=node('div',null,dates);rows.className='stage-meals-date-rows';for(const d of ordered){const l=filter(d.lunch).length,r=filter(d.dinner).length;const b=node('button',null,rows);b.type='button';b.className='stage-meals-day';b.dataset.date=d.date;b.setAttribute('aria-pressed',String(selected===d.date));node('span',new Date(d.date+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}),b);for(const n of [l,r,l+r])node('span',String(n),b);b.onclick=()=>{selected=d.date;for(const x of rows.children)x.setAttribute('aria-pressed',String(x.dataset.date===selected));drawDetail();};}
  if(!ordered.length)node('p','Aucune journée.',rows).className='hint';drawDetail();
 }mode.onchange=draw;draw();
}
function renderCatering(root,days,serverNow){
 root.replaceChildren();let selected=dayKey(new Date()),month=selected.slice(0,7);const now=(serverNow||Math.floor(Date.now()/1000))*1000,loaded=Date.now();
 const timeNow=()=>now+Date.now()-loaded;const fmt=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
 // Convert Paris wall time to a timestamp independently of the browser timezone.
 function mealTime(day,k){const target=Date.parse(day+'T'+(k==='lunch'?'12':'19')+':00:00Z');let guess=target;const f=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});for(let n=0;n<2;n++){const q=Object.fromEntries(f.formatToParts(new Date(guess)).map(x=>[x.type,x.value]));guess+=target-Date.UTC(+q.year,+q.month-1,+q.day,+q.hour,+q.minute,+q.second);}return guess;}
 const data=new Map(days.map(d=>[d.date,d]));const get=day=>data.get(day)||{date:day,lunch:[],dinner:[]};const confirmed=(d,k)=>d[k].filter(x=>x.confirmed);const name=x=>x.external?x.member.prenom:memberLabel(x.member);
 const intro=node('div',null,root);intro.className='catering-rules';node('strong','Organisation avec le traiteur',intro);node('p','Déjeuner à 12 h · Dîner à 19 h. Annulation possible jusqu’à 48 h avant le repas ; inscription jusqu’à 24 h avant. Les inscriptions ordinaires sont clôturées à J−1, à l’heure du repas. Les demandes de stage en attente sont exclues des totaux.',intro);const nav=node('div',null,root);nav.className='stage-actions catering-nav';const date=node('input',null,nav);date.type='date';date.value=selected;button(nav,'Aujourd’hui',()=>{selected=dayKey(new Date());month=selected.slice(0,7);draw();});date.onchange=()=>{if(date.value){selected=date.value;month=selected.slice(0,7);draw();}};const layout=node('div',null,root);layout.className='catering-layout';const left=node('div',null,layout),right=node('div',null,layout);const cal=node('div',null,left),week=node('div',null,left),detail=node('div',null,right);cal.className='catering-calendar';week.className='catering-week';detail.className='catering-detail';
 function draw(){date.value=selected;cal.replaceChildren();week.replaceChildren();detail.replaceChildren();const m=new Date(month+'-01T12:00:00');const bar=node('div',null,cal);bar.className='long-cal-nav';button(bar,'←',()=>move(-1));node('strong',m.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}),bar);button(bar,'→',()=>move(1));function move(n){m.setMonth(m.getMonth()+n);month=dayKey(m).slice(0,7);selected=month+'-01';draw();}makeLongMonth(cal,m,key=>{const d=get(key),l=confirmed(d,'lunch').length,r=confirmed(d,'dinner').length;return {lines:l||r?['Midi '+l,'Soir '+r]:[],kind:l||r?'booked':'',title:l+' déjeuner(s), '+r+' dîner(s)'};},key=>{selected=key;month=key.slice(0,7);draw();},selected);
 const d=get(selected);node('h3',stageDate(selected),detail);const totals=node('div',null,detail);totals.className='catering-kpis';for(const [v,t] of [[confirmed(d,'lunch').length,'Déjeuners'],[confirmed(d,'dinner').length,'Dîners'],[confirmed(d,'lunch').length+confirmed(d,'dinner').length,'Total repas']]){const k=node('div',null,totals);k.className='admin-kpi';node('b',String(v),k);node('span',t,k);}const columns=node('div',null,detail);columns.className='meal-columns catering-columns';for(const [kind,title] of [['lunch','Déjeuner · 12 h'],['dinner','Dîner · 19 h']]){const col=node('section',null,columns);col.className='meal-list catering-meal';const confirmedList=confirmed(d,kind),pending=d[kind].filter(x=>!x.confirmed),cut=mealTime(selected,kind),t=timeNow();node('h4',title,col);const state=node('p',t>=cut?'Repas passé':t>=cut-86400000?'Effectif clôturé':t>=cut-172800000?'Annulations closes':'Inscriptions ouvertes',col);state.className='catering-state '+(t>=cut-86400000?'closed':t>=cut-172800000?'warning':'open');node('p','Annulation : '+fmt.format(new Date(cut-172800000))+' · Inscription : '+fmt.format(new Date(cut-86400000)),col).className='hint';node('p',confirmedList.length+' confirmé(s) · '+confirmedList.filter(x=>x.external).length+' externe(s)',col).className='hint';const list=node('div',null,col);list.className='catering-names';if(!confirmedList.length)node('p','Aucun inscrit.',list).className='hint';for(const x of [...confirmedList].sort((a,b)=>name(a).localeCompare(name(b),'fr'))){const line=node('div',null,list);line.className='meal-person';node('strong',name(x),line);if(x.external)node('span','Externe',line).className='hint';if(isAdminUser(user)&&selected>=dayKey(new Date())){const remove=button(line,'×',async()=>{if(!confirm('Retirer '+name(x)+' de ce repas ?'))return;await api(x.external?'cc_external_delete':'cc_option',x.external?{id:String(x.member.id).replace(/^external-/,'')}:{date:selected,member_id:x.member.id,kind,on:'0'});const updated=await api('stage_meals');data.clear();for(const d of updated.days)data.set(d.date,d);draw();});remove.className='btn small catering-remove';remove.setAttribute('aria-label','Retirer '+name(x));}}if(pending.length)node('p',pending.length+' demande(s) de stage en attente, non comptée(s) pour le traiteur.',col).className='hint';}
 node('h3','Prévision à 7 jours',week);const table=node('table',null,week);table.className='catering-table';const head=node('tr',null,node('thead',null,table));for(const t of ['Date','Midi','Soir','Total'])node('th',t,head);const tbody=node('tbody',null,table),rows=[];for(let i=0;i<7;i++){const day=ccDayShift(selected,i),d=get(day),l=confirmed(d,'lunch').length,r=confirmed(d,'dinner').length;rows.push([day,l,r,l+r]);const tr=node('tr',null,tbody);const td=node('td',null,tr);const b=button(td,stageDate(day),()=>{selected=day;month=day.slice(0,7);draw();});b.className='catering-date';for(const v of [l,r,l+r])node('td',String(v),tr);}const total=rows.reduce((v,r)=>v+r[3],0);node('p','Total sur 7 jours : '+total+' repas confirmés.',week).className='hint';const b=button(week,'Exporter pour le traiteur (CSV)',()=>{const csv='\uFEFFDate;Midi;Soir;Total\r\n'+rows.map(r=>r.join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=node('a',null,document.body);a.href=url;a.download='Puivert-repas-'+selected+'.csv';a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});b.className='btn small';}
 draw();}
let billingFilter={mode:'unpaid',from:'',to:''},billingOpen=null,billingYear=null,billingRequest=0;
async function loadBilling(){
 if(!isAdminUser(user))return;const root=$('#billingContent'),uid=user.id,request=++billingRequest,today=dayKey(new Date());
 billingFilter.from||=today.slice(0,4)+'-01-01';billingFilter.to||=today;
 const filter={...billingFilter},d=await api('billing_usage_list',filter);if(user?.id!==uid||tab!=='billing'||request!==billingRequest)return;
 const scroll=root.querySelector('.usage-member-list')?.scrollTop||0;root.replaceChildren();
 const panel=node('section',null,root);panel.className='admin-surface';node('h3','Suivi des repas et nuitées',panel);
 const controls=node('div',null,panel);controls.className='usage-filter';const modeLabel=node('label','Afficher',controls);const mode=select(modeLabel,[['unpaid','Impayés à ce jour'],['period','Période personnalisée']],filter.mode);const dates=node('div',null,controls);dates.className='usage-filter-dates';dates.hidden=filter.mode!=='period';
 const makeDate=(name,value)=>{const label=node('label',name,dates),input=node('input',null,label);input.type='date';input.value=value;input.max=d.today;return input;};const from=makeDate('Du',filter.from),to=makeDate('Au',filter.to);const feedback=node('p','',panel);feedback.className='hint';
 function apply(){if(mode.value==='period'&&(!from.value||!to.value||from.value>to.value||to.value>d.today)){feedback.textContent='Sélectionnez une période valide, jusqu’à aujourd’hui.';return;}billingFilter={mode:mode.value,from:from.value,to:to.value};run(loadBilling);}
 mode.onchange=()=>{dates.hidden=mode.value!=='period';apply();};from.onchange=to.onchange=()=>{if(mode.value==='period')apply();};
 const totals=d.rows.reduce((a,r)=>[a[0]+r.unpaid.night,a[1]+r.unpaid.lunch+r.unpaid.dinner],[0,0]);node('p',totals[0]+' nuitée(s) · '+totals[1]+' repas restant à régler'+(filter.mode==='period'?' sur la période':''),panel).className='hint';if(d.legacy_count)node('p','Les anciennes factures sont conservées. Vérifiez les règlements antérieurs au suivi avant de marquer les prestations payées.',panel).className='hint';
 const list=node('div',null,panel);list.className='usage-member-list';const head=node('div',null,list);head.className='usage-member-grid usage-member-head';for(const t of ['Membre','Nuitées','Repas',''])node('span',t,head);
 const labels={night:'Nuitée',lunch:'Déjeuner',dinner:'Dîner'};
 function detail(body,r){body.replaceChildren();const years=[...new Set([d.today.slice(0,4),...r.annual.map(x=>x.key.slice(0,4))])].sort().reverse();const year=years.includes(billingYear)?billingYear:years[0];const bar=node('div',null,body);bar.className='usage-detail-bar';node('strong','Historique annuel',bar);const picker=select(bar,years.map(y=>[y,y]),year);picker.setAttribute('aria-label','Année');picker.onchange=()=>{billingYear=picker.value;detail(body,r);};const items=r.annual.filter(x=>x.key.startsWith(year+'-'));const n=items.filter(x=>x.key.split('|')[1]==='night').length;node('p',n+' nuitée(s) · '+(items.length-n)+' repas',body).className='hint';const entries=node('div',null,body);entries.className='usage-dates';if(!items.length)node('p','Aucune prestation cette année.',entries).className='hint';for(const x of items){const [day,kind,guest,guestName]=x.key.split('|'),line=node('div',null,entries);line.className='usage-history-line';node('span',stageDate(day)+' · '+(labels[kind]||kind)+(guest?' · Invité : '+decodeURIComponent(guestName||''):''),line);node('span',x.paid?'Payé':'À régler',line).className=x.paid?'usage-paid':'usage-due';}const payments=d.history.filter(h=>String(h.member_id)===String(r.id)&&h.items.some(k=>k.startsWith(year+'-')));if(payments.length){node('h4','Historique des règlements',body);const hist=node('div',null,body);hist.className='usage-dates';for(const h of payments){const keys=h.items.filter(k=>k.startsWith(year+'-')),n=keys.filter(k=>k.split('|')[1]==='night').length;node('p',new Date(h.treated_at).toLocaleString('fr-FR')+' · '+n+' nuitée(s) · '+(keys.length-n)+' repas · '+h.treated_by,hist);}}}
 for(const r of d.rows){const card=node('article',null,list);card.className='usage-member';const line=node('div',null,card);line.className='usage-member-grid';const name=node('button',r.name,line);name.type='button';name.className='usage-member-name';const cell=(total,due)=>{const c=node('div',null,line);node('strong',String(total),c);if(filter.mode==='period')node('small',due+' impayé(s)',c);};cell(r.counts.night,r.unpaid.night);cell(r.counts.lunch+r.counts.dinner,r.unpaid.lunch+r.unpaid.dinner);const pay=button(line,'Marquer payé',async()=>{if(!confirm('Marquer comme payés '+r.unpaid.night+' nuitée(s) et '+(r.unpaid.lunch+r.unpaid.dinner)+' repas pour '+r.name+(filter.mode==='period'?' sur la période sélectionnée':' à ce jour')+' ?'))return;pay.disabled=true;try{await api('billing_usage_treat',{...filter,member_id:r.id,snapshot:r.snapshot});await loadBilling();}catch(e){pay.disabled=false;throw e;}});pay.disabled=!r.items.length;const body=node('div',null,card);body.className='usage-member-detail';body.hidden=billingOpen!==r.id;name.setAttribute('aria-expanded',String(!body.hidden));if(!body.hidden)detail(body,r);name.onclick=()=>{const wasOpen=!body.hidden;for(const x of list.querySelectorAll('.usage-member-detail'))x.hidden=true;for(const x of list.querySelectorAll('.usage-member-name'))x.setAttribute('aria-expanded','false');billingOpen=wasOpen?null:r.id;body.hidden=wasOpen;name.setAttribute('aria-expanded',String(!wasOpen));if(!wasOpen)detail(body,r);};}
 if(!d.rows.length)node('p','Aucun membre.',list);list.scrollTop=scroll;
 const guestPanel=node('section',null,root);guestPanel.className='admin-surface';node('h3','Repas et nuitées à attribuer',guestPanel);
 const guests=d.guests||[],pending=guests.filter(g=>!g.club&&!g.member_id);node('p',pending.length+' prestation(s) à attribuer · prestations échues uniquement',guestPanel).className='hint';
 const guestList=node('div',null,guestPanel);guestList.className='usage-member-list';guestList.style.maxHeight='420px';
 function guestLine(parent,g,assign){const line=node('div',null,parent);line.className='usage-history-line';line.style.cssText='display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 0';const desc=node('div',null,line);desc.style.flex='1';node('strong',g.name,desc);node('div',stageDate(g.date)+' · '+(labels[g.kind]||g.kind),desc).className='hint';if(assign){const picker=select(line,[['','Attribuer à…'],['club','Club — offert'],...(d.guest_targets||[]).map(m=>[String(m.id),m.name])],'');picker.style.cssText='width:230px;max-width:100%';const save=button(line,'Attribuer',async()=>{if(!picker.value)return;save.disabled=true;try{await api('billing_usage_guest_assign',{id:g.id,target:picker.value,...filter});await loadBilling();}catch(e){save.disabled=false;throw e;}});save.disabled=true;picker.onchange=()=>save.disabled=!picker.value;}else node('span',g.club?'Offert par le club':(g.member_name||'Ancien membre')+' · '+(g.paid?'Payé':'À régler'),line).className='hint';}
 if(!pending.length)node('p','Aucune prestation à attribuer.',guestList).className='hint';for(const g of pending)guestLine(guestList,g,true);
 const archive=node('details',null,guestPanel);node('summary','Historique des prestations attribuées',archive);const archived=node('div',null,archive);archived.style.cssText='max-height:300px;overflow:auto';for(const g of guests.filter(g=>g.club||g.member_id))guestLine(archived,g,false);

}
function arrayCount(o){return Object.values(o).reduce((a,b)=>a+b,0);}

async function loadMeals(){if(!hasRight(user,'access_meals'))return;const uid=user.id;const data=await api('stage_meals');if(user?.id===uid&&hasRight(user,'access_meals'))renderCatering($('#mealsAdminList'),data.days,data.server_now);}
function stageWarningItems(d,mode='forecast'){const v=d[mode],w=[];const beds=d.beds+(mode==='forecast'?d.extra:0);if(beds>totalRoomCapacity())w.push({type:'rooms',text:'Hébergement : '+(beds-totalRoomCapacity())+' place(s) manquante(s)'});if(v.launch===0)w.push({type:'launch',text:'Aucun treuilleur / remorqueur'});if(v.students>(v.capacity??4*v.instructors))w.push({type:'instructors',text:'Encadrement : '+(v.students-(v.capacity??4*v.instructors))+' élève(s) au-delà de la capacité'});return w;}
function stageWarnings(d,mode='forecast'){return stageWarningItems(d,mode).map(w=>w.text);}
function stageState(s){const today=dayKey(new Date());return s.end<today?['finished','Stage terminé']:s.start<=today?['current','Stage en cours']:s.open?['open','Inscriptions ouvertes']:['closed','Inscriptions fermées'];}
function stageStateTag(parent,s){const [state,label]=stageState(s);const t=node('span',label,parent);t.className='stage-state stage-state-'+state;if(state==='current')t.title=s.open?'Inscriptions ouvertes':'Inscriptions fermées';return t;}
function stageStats(s){return {pending:s.requests.filter(r=>r.status==='pending'||r.extension).length,approved:new Set([...s.requests.filter(r=>r.status==='approved').map(r=>r.member_id),...(s.daily_presences||[]).map(r=>r.member_id)]).size,alert:s.daily.filter(d=>stageWarnings(d).length).length,peak:Math.max(0,...s.daily.map(d=>d.beds+d.extra))};}
function openStageMetric(key){if(document.querySelector('#stageAdminList .stage-work-tabs')){stageSelectView23(key);return;}const panel=$('#stageAdminList').querySelector('details[data-stage-panel="'+key+'"]');if(!panel)return;panel.open=true;stageExpanded.add(key);requestAnimationFrame(()=>{const summary=panel.querySelector('summary');summary?.focus({preventScroll:true});panel.scrollIntoView({block:'start',behavior:'smooth'});});}
function stageMetrics(parent,s){const v=stageStats(s),g=node('div',null,parent);g.className='stage-metrics';for(const [key,label,value,warning] of [['pending','Demandes à traiter',v.pending,v.pending>0],['members','Membres validés',v.approved,false],['rooms','Pic lits potentiel',v.peak+' / '+totalRoomCapacity(),v.peak>totalRoomCapacity()],['alerts','Jours avec alertes',v.alert,v.alert>0]]){const b=node('button',null,g);b.type='button';b.className='stage-metric'+(warning?' warn':'');b.dataset.metric=key;b.setAttribute('aria-label',label+' : '+value+' — afficher le détail');node('strong',String(value),b);node('span',label,b);b.onclick=()=>run(async()=>{if(stageSelected!==s.id){stageSelected=s.id;memberRouteWrite('stages',{stage:s.id});stageExpanded.clear();stageView23=key;stageExpanded.add(key);await loadStages();}openStageMetric(key);});}return g;}
function stagePanel(root,key,title,sub,build,open=false){const d=node('details',null,root);d.className='stage-panel';d.dataset.stagePanel=key;if(key==='pending'&&sub!=='Aucune demande en attente')d.classList.add('stage-pending-active');d.open=stageExpanded.has(key)||open;const h=node('summary',null,d);node('strong',title,h);if(sub)node('span',sub,h);const heading=node('div',null,d);heading.className='stage-panel-heading';node('h3',title,heading);if(sub)node('p',sub,heading);const body=node('div',null,d);body.className='stage-panel-body';let built=false;function draw(){if(d.open){stageExpanded.add(key);if(!built){built=true;build(body);}}else stageExpanded.delete(key);}d.ontoggle=draw;draw();return d;}
function stageLocalAvailability(stays,start,end,exclude,member){const rooms={},duplicate=new Set();for(const n of roomNumbers){let free=roomCapacity[n],actualFree=free;const full=[];for(let d=start;d<end;d=roomShift(d,1)){const occupied=stays.filter(x=>x.start<=d&&d<x.end);const active=occupied.filter(x=>exclude==null||Number(x.id)!==Number(exclude));if(active.some(x=>Number(x.member_id)===Number(member)))duplicate.add(d);const left=roomCapacity[n]-active.filter(x=>Number(x.room)===n).length;actualFree=Math.min(actualFree,roomCapacity[n]-occupied.filter(x=>Number(x.room)===n).length);free=Math.min(free,left);if(left<=0)full.push(d);}rooms[n]={free:Math.max(0,free),actual_free:Math.max(0,actualFree),full};}return {rooms,duplicate:[...duplicate]};}
const stageMealOptions=[['none','Sans repas'],['lunch','Repas du midi'],['dinner','Repas du soir'],['both','Repas du midi et du soir']];
function stageMealChoice(r){return r?.lodging?'both':r?.stage_meal_choice||r?.day_meal||(r?.meals?'lunch':'none');}
const stageMailFeedback=new Map();
function stageRequestCard(root,s,r,m){const a=node('article',null,root);a.className='stage-card';node('h4',m?memberLabel(m):'Membre #'+r.member_id,a);
 duesAlert(a,m);
 if(r.second)node('p','Second souhait : '+stageDate(r.second.start)+' – '+stageDate(r.second.end),a);if(r.waitlisted)node('strong','Liste d’attente',a);if(r.training_module)node('p','Module '+r.training_module+' · '+r.training_goal,a);if(r.room_group)node('small','Groupe chambre : '+({garcons:'Garçons / hommes',filles:'Filles / femmes',individuel:'Individuelle'}[r.room_group]||r.room_group),a);if(r.flexible)node('p','Dates flexibles'+(r.preferred_days?' · '+r.preferred_days+' jour(s) souhaité(s)':''),a).className='hint';
 node('p',(r.stage_roles??m?.roles??[]).map(v=>roles.find(x=>x[0]===v)?.[1]||v).join(' · '),a).className='hint';node('p',stageDate(r.start)+' – '+stageDate(r.end)+' · '+(r.lodging?'Hébergement demandé':'Sans hébergement'),a);node('p',stageStatusLabel[r.status]+(r.stay?' · Chambre '+r.stay.room:''),a).className='stage-period';if(r.note)node('p',r.note,a);const feedback=node('p',null,a);feedback.className='stage-feedback';feedback.setAttribute('role','status');feedback.textContent=stageMailFeedback.get(r.id)||'';const actions=node('div',null,a);actions.className='stage-actions';async function act(action,data={}){feedback.textContent='';try{const result=await api(action,{id:r.id,...data});if(action==='stage_assign'){const msg=result.stage_mail?.accepted?'Mail de confirmation transmis au serveur de messagerie.':result.stage_mail?.failed?'Validation enregistrée, mais échec de l’envoi du mail.':'Validation enregistrée ; aucun nouveau mail envoyé.';stageMailFeedback.set(r.id,msg);}a.closest('.stage-matrix-dialog')?.close();await loadStages();}catch(e){feedback.textContent=e.message;}}if(r.extension){
 node('strong','Modification à valider · '+stageDate(r.extension.start)+' → '+stageDate(r.extension.end)+(r.extension.lodging===undefined?'':r.extension.lodging?' · Avec hébergement':' · Sans hébergement'),a);
 let room=null;if(r.extension.lodging===true&&!r.lodging){room=select(node('label','Chambre à attribuer',a),[['','Choisir…'],...roomNumbers.map(n=>[String(n),'Chambre '+n])]);}
 for(const [decision,label] of [['accept','Valider la modification'],['reject','Refuser la modification']])button(actions,label,()=>{if(decision==='accept'&&room&&!room.value){feedback.textContent='Choisissez une chambre.';return;}return act('stage_extension',{decision,revision:r.revision,...(room?.value?{room:room.value}:{})});});
 return;
 }
 if(r.status==='rejected'){button(actions,'Rouvrir la demande',()=>act('stage_reopen'));return;}const edit=node('dialog',null,a);edit.className='stage-edit-dialog';const top=node('div',null,edit);top.className='stage-flex';node('h3','Modifier l’inscription',top);button(top,'Fermer',()=>edit.close());const fields=node('div',null,edit);fields.className='stage-form';const {start,end}=stageFields(fields,s,r);if(r.second)button(fields,'Utiliser le second souhait',()=>{start.value=r.second.start;end.value=r.second.end;start.dispatchEvent(new Event('change'));end.dispatchEvent(new Event('change'));});const lodging=stageMealCheck(fields,!!r.lodging,'Hébergement au club');lodging.disabled=!!s.club_day;const meal=select(node('label','Repas',fields),stageMealOptions,stageMealChoice(r));const group=select(node('label','Groupe de chambre',fields),[['','Non renseigné'],['garcons','Garçons / hommes'],['filles','Filles / femmes'],['individuel','Individuelle']],r.room_group||'');let rs=null;{rs=select(fields,[['','Choisir la chambre'],...roomNumbers.map(n=>[String(n),'Chambre '+n+' · '+roomCapacity[n]+' places'])],r.stay?String(r.stay.room):'');rs.setAttribute('aria-label','Chambre à attribuer');}const dateData=()=>({revision:r.revision,start:start.value,end:end.value,room_group:group.value,lodging:lodging.checked?'1':'0',meals:lodging.checked||meal.value!=='none'?'1':'0',meal_choice:lodging.checked?'both':meal.value});const decision=node('div',null,fields);decision.className='stage-decision';const primary=button(decision,r.status==='approved'?'Enregistrer':'Valider',async()=>{if(lodging.checked&&!rs.value){feedback.textContent='Sélectionnez une chambre.';return;}await act('stage_assign',{...dateData(),...(lodging.checked?{room:rs.value}:{})});});primary.classList.add('primary');fields.insertBefore(feedback,decision.nextSibling);if(rs){const avail=node('p',null,fields);avail.className='stage-room-free';avail.setAttribute('role','status');fields.insertBefore(avail,decision);let sequence=0,result=null;function valid(){return start.value&&end.value&&(start.value<end.value||((!lodging.checked||r.night_end_inclusive)&&start.value===end.value))&&start.value>=s.start&&end.value<=s.end;}function drawAvailability(){rs.hidden=!lodging.checked;avail.hidden=!lodging.checked;meal.disabled=lodging.checked;if(!lodging.checked){primary.disabled=!valid();return;}for(const o of rs.options){if(!o.value)continue;const n=Number(o.value),v=result?.rooms?.[n];o.textContent='Chambre '+n+' · '+(v?v.actual_free+' / '+roomCapacity[n]+' places libres':'—');}const current=result?.rooms?.[rs.value];primary.disabled=!valid()||!current||current.free<1||!!result?.duplicate?.length;if(!valid())avail.textContent='Sélectionnez des dates valides.';else if(result?.duplicate?.length)avail.textContent='Ce membre a déjà un séjour les nuits du '+result.duplicate.map(stageDate).join(', ')+'.';else if(current)avail.textContent=current.free?current.actual_free+' place(s) libre(s) sur toute la période.'+(current.actual_free===0?' Attribution actuelle modifiable.':''):'Chambre complète les nuits du '+current.full.map(stageDate).join(', ')+'.';else avail.textContent='Choisissez une chambre. Les disponibilités indiquent le minimum de places libres sur toutes les nuits.';avail.classList.toggle('invalid',!!(result?.duplicate?.length||current?.free===0));}function preview(){result=valid()?stageLocalAvailability(s.room_stays||[],start.value,r.night_end_inclusive?roomShift(end.value,1):end.value,r.stay?.id,r.member_id):null;drawAvailability();}async function refreshAvailability(){const seq=++sequence;if(!lodging.checked||!valid()){preview();return;}try{const fresh=await api('stage_availability',{id:r.id,start:start.value,end:end.value});if(seq===sequence&&fields.isConnected){result=fresh;drawAvailability();}}catch(e){if(seq===sequence&&fields.isConnected){avail.textContent='Actualisation impossible : '+e.message;primary.disabled=true;}}}for(const field of [start,end])field.addEventListener('change',()=>{preview();refreshAvailability();});rs.addEventListener('change',drawAvailability);rs.addEventListener('focus',()=>refreshAvailability());let previousMeal=r.lodging?'none':meal.value;lodging.onchange=()=>{if(lodging.checked){previousMeal=meal.value;meal.value='both';}else meal.value=previousMeal;preview();};preview();}
 if(r.status==='pending')button(decision,'Enregistrer sans valider',()=>act('stage_edit',dateData()));
 const reject=button(decision,'Refuser',async()=>{if(confirm('Refuser cette demande et libérer la chambre éventuelle ?'))await act('stage_reject');});reject.classList.add('stage-refuse');const trigger=button(actions,r.status==='approved'?'Modifier':'Vérifier et modifier',()=>edit.showModal());trigger.classList.add('primary');if(r.status==='approved'){const reopen=button(fields,'Remettre en attente',async()=>{if(confirm('Retirer la validation et libérer la chambre éventuelle ?'))await act('stage_reopen');});reopen.classList.add('stage-reopen-link');}}
const stagePresenceSelections=new Map();let stagePresenceDismiss=null;
document.addEventListener('pointerdown',e=>stagePresenceDismiss?.(e),true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')stagePresenceDismiss?.(e);});
function stagePresenceCalendar(root,s,members){
 const panel=node('section',null,root);panel.className='stage-presence';node('h3','Calendrier des présences',panel);
 const controls=node('div',null,panel);controls.className='stage-actions';const prior=stagePresenceSelections.get(s.id)||{};const mode=select(controls,[['confirmed','Présences validées'],['forecast','Prévisions avec demandes en attente']],prior.mode||'confirmed');mode.setAttribute('aria-label','Type de présences');
 node('p','Orange : manque de treuilleur / remorqueur ou capacité d’encadrement insuffisante. Les qualifications sont cumulables ; les effectifs ne valent pas autorisation de vol.',panel).className='hint';
 const calendar=node('div',null,panel);calendar.className='stage-presence-months';const detail=node('div',null,panel);detail.className='stage-presence-detail';detail.setAttribute('aria-live','polite');
 const today=dayKey(new Date());let selected=s.daily.some(d=>d.date===prior.date)?prior.date:null;
 function draw(){stagePresenceSelections.set(s.id,{date:selected,mode:mode.value});calendar.replaceChildren();detail.replaceChildren();detail.hidden=!selected;const months=new Map();for(const d of s.daily){const key=d.date.slice(0,7);if(!months.has(key))months.set(key,[]);months.get(key).push(d);}for(const [key,days] of months){const month=node('div',null,calendar);month.className='stage-presence-month';node('h4',new Date(key+'-01T12:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'}),month);const g=node('div',null,month);g.className='stage-presence-grid';for(const day of ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'])node('span',day,g).className='stage-weekday';const pad=(new Date(days[0].date+'T12:00:00').getDay()+6)%7;for(let i=0;i<pad;i++)node('span',null,g);for(const d of days){const v=d[mode.value],warning=v.launch===0||v.students>(v.capacity??4*v.instructors);const b=node('button',null,g);b.type='button';b.className='stage-day'+(warning?' warning':'')+(selected===d.date?' selected':'');b.setAttribute('aria-pressed',String(selected===d.date));b.setAttribute('aria-label',stageDate(d.date)+', '+v.total+' présents'+(warning?', alerte encadrement ou mise en l’air':''));node('strong',String(Number(d.date.slice(8))),b);node('span',v.total+' pers.',b);b.dataset.date=d.date;b.onclick=()=>{selected=selected===d.date?null:d.date;draw();calendar.querySelector('[data-date="'+d.date+'"]')?.focus({preventScroll:true});};}}
 const d=s.daily.find(x=>x.date===selected);if(!d)return;const v=d[mode.value];node('h4',new Date(selected+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+v.total+' présent(s)',detail);const alerts=[];if(v.launch===0)alerts.push('Aucun treuilleur ni remorqueur inscrit.');if(v.students>(v.capacity??4*v.instructors))alerts.push('Encadrement insuffisant : '+v.students+' élèves pour '+v.instructors+' instructeur(s) (maximum '+(v.capacity??4*v.instructors)+').');for(const t of alerts)node('p',t,detail).className='stage-presence-alert';const present=new Map();const confirmedIds=new Set((d.confirmed_people||[]).map(x=>x.id));for(const x of (d[mode.value+'_people']||[])){const m=members.get(x.id);if(m?.active)present.set(x.id,{m:{...m,roles:x.roles},confirmed:confirmedIds.has(x.id)});}
 const definitions=[['instructeur','Instructeurs'],['responsable_plateforme','Responsable plateforme'],['moniteur_simulateur','Moniteurs simulateur'],['eleve','Élèves'],['eleve_solo','Élèves solo'],['treuilleur','Treuilleurs'],['remorqueur','Remorqueurs'],['pilote_brevete','Pilotes brevetés'],['pilote_vi','Pilotes VI'],['other','Autres membres']];
 const people=[...present.values()].sort((a,b)=>memberLabel(a.m).localeCompare(memberLabel(b.m),'fr'));
 const matches=(m,role)=>role==='all'||(role==='other'?!(m.roles||[]).some(x=>definitions.some(y=>y[0]===x&&x!=='other')):(m.roles||[]).includes(role));
 const filters=node('div',null,detail);filters.className='stage-presence-filters';filters.setAttribute('role','group');filters.setAttribute('aria-label','Filtrer les membres présents par qualification');
 const list=node('div',null,detail);list.className='stage-present-list';let selectedRole='all';const tabs=[];
 function drawPeople(){list.replaceChildren();for(const [role,b] of tabs)b.setAttribute('aria-pressed',String(selectedRole===role));const visible=people.filter(({m})=>matches(m,selectedRole));if(!visible.length){node('p','Aucun membre pour cette sélection.',list).className='stage-present-empty';return;}for(const {m,confirmed} of visible){const row=node('div',null,list);row.className='stage-present-row';const name=node('span',memberLabel(m),row);name.className='stage-present-name';const tags=node('span',null,row);tags.className='record-meta member-tags';for(const role of (m.roles||[])) {const tag=pill(tags,roleName(role));tag.classList.add('stage-qualification');tag.dataset.qualification=role;}if(!(m.roles||[]).length)pill(tags,'Sans qualification');if(!confirmed)pill(tags,'En attente');}}
 for(const [role,label] of [['all','Tous'],...definitions]){const count=people.filter(({m})=>matches(m,role)).length;const b=node('button',label+' · '+count,filters);b.type='button';b.className='stage-presence-filter';b.dataset.qualification=role;tabs.push([role,b]);b.onclick=()=>{selectedRole=role;drawPeople();};}drawPeople();
 }
 mode.onchange=draw;draw();
 stagePresenceDismiss=e=>{if(!panel.isConnected){stagePresenceDismiss=null;return;}if(!selected||panel.hidden||tab!=='stages')return;if(e.type!=='keydown'&&(detail.contains(e.target)||(panel.contains(e.target)&&e.target.closest?.('.stage-day,.stage-actions'))||e.target.closest?.('.member-picker-popup,.ppq-date-calendar')))return;selected=null;draw();};
 return panel;
}
function stageRooms(root,s,members){const stays=s.room_stays||[],dates=(s.daily||[]).map(d=>d.date);node('p','Occupation réelle des chambres · le jour du départ ne compte pas comme nuitée.',root).className='hint';if(!dates.length)return;const tools=node('div',null,root);tools.className='stage-room-export';const exportBtn=button(tools,'Imprimer / PDF',()=>{const today=dayKey(new Date()),start=today<s.start?s.start:today>s.end?s.end:today;showRoomWeekExport({start,min:s.start,max:s.end,stays,nameOf,title:'Planning · '+s.title,allowed:()=>hasRight(user,'access_manage_stages')&&tab==='stages'&&String(stageSelected)===String(s.id)});});exportBtn.classList.add('primary');const sc=node('div',null,root);sc.className='room-scroll stage-room-timeline-scroll';sc.tabIndex=0;sc.setAttribute('aria-label','Planning des chambres du stage');const grid=node('div',null,sc);grid.className='room-timeline';const info=node('div',null,root);info.className='stage-card';node('p','Sélectionnez un séjour ou une date pour afficher les détails.',info);const nameOf=id=>{const m=members.get(id)||members.get(Number(id));return m?memberLabel(m):'Membre #'+id;};function showDay(d){info.replaceChildren();node('h4','Nuit du '+roomFmt(d),info);const occ=stays.filter(x=>x.start<=d&&d<x.end);if(!occ.length)node('p','Aucun occupant.',info);for(const x of occ)node('p','Ch. '+x.room+' · '+nameOf(x.member_id),info);draw(d);}function showStay(x){info.replaceChildren();node('h4','Chambre '+x.room+' · '+nameOf(x.member_id),info);node('p',roomFmt(x.start)+' → '+roomFmt(x.end),info);}function draw(d){const left=sc.scrollLeft;drawRoomTimeline(grid,dates[0],dates.length,stays,nameOf,d,showDay,showStay);sc.scrollLeft=left;}draw(null);}

function stageReportUI(root,s){node('p','Les effectifs sont des prévisions, pas une autorisation de vol. Les qualifications validées sont utilisées ; un membre peut avoir plusieurs fonctions.',root).className='hint';const controls=node('div',null,root);controls.className='stage-actions';const mode=select(controls,[['forecast','Toutes les demandes'],['confirmed','Participations validées']],'forecast');mode.setAttribute('aria-label','Effectifs à contrôler');const type=select(controls,[['all','Toutes les alertes'],['instructors','Instructeurs / encadrement'],['launch','Treuilleurs / remorqueurs'],['rooms','Chambres / hébergement']],'all');type.setAttribute('aria-label','Type d’alerte');const only=node('label',null,controls);only.className='stage-check';const check=node('input',null,only);check.type='checkbox';check.checked=true;node('span','Afficher uniquement les alertes',only);const count=node('p',null,root);count.className='hint';count.setAttribute('aria-live','polite');const grid=node('div',null,root);grid.className='stage-table-wrap';function draw(){check.disabled=type.value!=='all';grid.replaceChildren();const table=node('table',null,grid);table.className='stage-table';const hr=node('tr',null,node('thead',null,table));for(const t of ['Date','Présents','Lits','Treuil / remorque','Instructeurs','Élèves','Alertes'])node('th',t,hr);const body=node('tbody',null,table);let alerts=0;for(const d of s.daily){const v=d[mode.value],w=stageWarningItems(d,mode.value).filter(x=>type.value==='all'||x.type===type.value);if(w.length)alerts++;if((check.checked||type.value!=='all')&&!w.length)continue;const tr=node('tr',null,body);if(w.length)tr.className='stage-alert';for(const t of [stageDate(d.date),v.total,(mode.value==='forecast'?d.beds+' + '+d.extra:d.beds)+' / '+totalRoomCapacity(),v.launch,v.instructors,v.students+' / '+(v.capacity??4*v.instructors),w.map(x=>x.text).join(' · ')||'OK'])node('td',String(t),tr);}count.textContent=alerts+' journée(s) avec alerte · '+body.children.length+' affichée(s)';if(!body.children.length){table.remove();node('p','Aucune alerte pour cette sélection.',grid);}}mode.onchange=check.onchange=type.onchange=draw;draw();}
function stageAdminAdd(s,members){const d=node('dialog',null,document.body);d.className='stage-add-dialog';const form=node('form',null,d);form.className='book';node('h3','Ajouter un membre au stage',form).className='full';const eligible=members.filter(m=>m.active&&!m.pending_approval&&!m.demo_stage_member).sort((a,b)=>memberLabel(a).localeCompare(memberLabel(b),'fr'));const label=(t,full=false)=>{const l=node('label',t,form);if(full)l.className='full';return l;};const m=select(label('Membre',true),[['','Choisir un membre'],...eligible.map(x=>[String(x.id),memberLabel(x)])],'');m.required=true;const date=(t,v)=>{const x=node('input',null,label(t));x.type='date';x.min=s.start;x.max=s.end;x.value=v;x.required=true;return x;};const start=date('Date de début',s.start),end=date('Date de fin',s.end);const rg=node('fieldset',null,form);rg.className='full';node('legend','Rôles',rg);const choices=node('div',null,rg);choices.className='stage-add-roles';function drawRoles(){choices.replaceChildren();const u=eligible.find(x=>String(x.id)===m.value);for(const role of (u?.roles||[]).filter(x=>['eleve','eleve_solo','pilote_brevete','instructeur','treuilleur','pilote_vi','remorqueur','moniteur_simulateur'].includes(x))){const l=node('label',null,choices);const c=node('input',null,l);c.type='checkbox';c.value=role;c.checked=true;node('span',roles.find(x=>x[0]===role)?.[1]||role,l);}}m.onchange=drawRoles;const bed=stageMealCheck(form,false,'Nuitées au club'),meal=select(label('Repas'),stageMealOptions,'none');const group=select(label('Groupe de chambre',true),[['','Choisir'],['garcons','Garçons / hommes'],['filles','Filles / femmes'],['individuel','Individuelle']],'');const roomLabel=label('Chambre',true);const room=select(roomLabel,[['','Choisir une chambre'],...roomNumbers.map(n=>[String(n),'Chambre '+n+' · '+roomCapacity[n]+' places'])],'');function sync(){roomLabel.hidden=!bed.checked;room.required=bed.checked;group.closest('label').hidden=!bed.checked;group.required=bed.checked;meal.disabled=bed.checked;if(bed.checked)meal.value='both';else meal.value='none';}bed.onchange=sync;sync();const note=node('textarea',null,label('Remarques',true));note.maxLength=800;note.rows=2;const feedback=node('p',null,form);feedback.className='full stage-feedback';feedback.setAttribute('role','status');const actions=node('div',null,form);actions.className='full stage-actions';button(actions,'Annuler',()=>d.close());const save=node('button','Inscrire le membre',actions);save.type='submit';save.className='btn primary';form.onsubmit=async e=>{e.preventDefault();save.disabled=true;feedback.textContent='';try{const result=await api('stage_admin_add',{stage_id:s.id,member_id:m.value,start:start.value,end:end.value,lodging:bed.checked?'1':'0',meals:meal.value!=='none'?'1':'0',meal_choice:meal.value,room:room.value,room_group:group.value,note:note.value,stage_roles:JSON.stringify([...choices.querySelectorAll('input:checked')].map(x=>x.value))});d.close();await loadStages();const msg=node('p','Membre inscrit. '+(result.stage_mail?.accepted?'Mail de confirmation transmis.':result.stage_mail?.failed?'Échec de l’envoi du mail.':'Aucun mail envoyé.'),$('#stageAdminList'));msg.className='stage-feedback';$('#stageAdminList').prepend(msg);}catch(err){feedback.textContent=err.message;save.disabled=false;}};d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();}

// Overview keeps the working sections together; focused tabs remain available.
// Planning table based on the actual requests, never on a separate copy of the roster.
function stageAcmStyles(){
 if(document.getElementById('stageAcmStyle'))return;
 const st=node('style',null,document.head);st.id='stageAcmStyle';st.textContent=`
 .stage-grid-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 12px}.stage-grid-tools input{max-width:320px;flex:1;min-width:130px}.stage-grid-scroll{overflow:auto;max-height:70vh;border:1px solid #d5e0e9;border-radius:12px;background:#fff}.stage-grid-matrix{border-collapse:separate;border-spacing:0;font-size:.84rem;width:100%;min-width:700px}.stage-grid-matrix th,.stage-grid-matrix td{padding:5px 7px;border-bottom:1px solid #e0e7ed;border-right:1px solid #edf1f5;text-align:center;white-space:nowrap;min-width:38px}.stage-grid-matrix th:first-child,.stage-grid-matrix td:first-child{text-align:left;position:sticky;left:0;z-index:1;background:#fff;min-width:165px}.stage-grid-matrix thead th{position:sticky;top:0;background:#e8f1f8;z-index:2;color:#16344b}.stage-grid-matrix thead th:first-child{z-index:3;background:#e8f1f8}.stage-grid-matrix .stage-grid-group th{background:#e8f1f8;text-align:left;color:#16344b;font-weight:700;position:static}.stage-grid-matrix td[data-state="approved"]{background:#e0f0e5;color:#19613a}.stage-grid-matrix td[data-state="pending"]{background:#fff1cf;color:#76551a}.stage-grid-matrix td[data-state="free"]{background:#e5edf5;color:#335d7a}.stage-grid-matrix td[data-state="extension"]{background:#fce5b5;color:#76551a}.stage-grid-matrix .stage-grid-action{background:none;border:0;color:inherit;padding:5px;cursor:pointer;font:inherit;width:100%;font-weight:600}.stage-grid-matrix .stage-grid-action:hover{text-decoration:underline}.stage-grid-matrix .stage-grid-action:focus-visible{outline:2px solid #175d80;outline-offset:1px}.stage-grid-matrix tfoot th,.stage-grid-matrix tfoot td{background:#f4f7fa;font-weight:700}.stage-grid-legend{display:flex;gap:12px;flex-wrap:wrap;font-size:.84rem;margin:10px 0;color:#43576a}.stage-grid-legend span:before{content:'';display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:5px;background:var(--swatch)}.stage-acm-row{display:grid;grid-template-columns:minmax(150px,1.3fr) repeat(4,minmax(100px,1fr)) auto;gap:8px;align-items:center;border-bottom:1px solid #dfe7ef;padding:10px 0}.stage-acm-row label{display:flex;gap:6px;align-items:center;font-size:.84rem}.stage-acm-row label input{width:auto}.stage-acm-row small{display:block;color:#526373}.stage-acm-row .stage-acm-legacy{grid-column:1/-1}.stage-acm-row .stage-acm-status{color:#8e5e12}.stage-acm-row .stage-acm-ok{color:#21683f}.stage-acm-row .stage-acm-error{grid-column:1/-1;color:#a52e31}.stage-acm-controls{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.stage-matrix-dialog{max-width:min(720px,94vw);max-height:85vh;border:1px solid #cbd9e3;border-radius:16px;padding:20px;overflow:auto;background:#fff}.stage-matrix-dialog::backdrop{background:#132d4088}.stage-matrix-dialog .stage-card{margin:10px 0}.stage-acm-row .stage-acm-unknown{grid-column:2/-1;color:#94630f}@media(max-width:750px){.stage-acm-row{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.stage-acm-row>div:first-child,.stage-acm-row .stage-acm-unknown{grid-column:1/-1}.stage-acm-row label{font-size:.92rem}.stage-grid-scroll{max-height:65vh}.stage-grid-matrix th:first-child,.stage-grid-matrix td:first-child{min-width:124px;max-width:150px;white-space:normal}}
 `;
}
function stagePrintDocument(title,build){
 const win=window.open('','_blank');if(!win)throw Error('Autorisez l’ouverture de la fenêtre d’impression.');win.opener=null;
 const doc=win.document;doc.title=title;doc.documentElement.lang='fr';
 const el=(tag,txt,parent=doc.body)=>{const a=doc.createElement(tag);if(txt!=null)a.textContent=txt;parent.append(a);return a;};
 const st=el('style',null,doc.head);st.textContent='body{font:13px Arial,sans-serif;color:#142a3b;margin:24px}h1{font-size:21px}h2{font-size:16px;margin:18px 0 8px}p{line-height:1.55}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #8a9da8;padding:5px;text-align:left}th{background:#e5edf3}td[data-state=approved]{background:#e0f0e5}td[data-state=pending],td[data-state=extension]{background:#fff1cf}td[data-state=free]{background:#e5edf5}button{border:1px solid #aac;padding:8px 14px;border-radius:6px;background:white}section{break-inside:avoid}@media print{button{display:none}body{margin:0}thead{display:table-header-group}tr{break-inside:avoid}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}';
 const b=el('button','Imprimer / Enregistrer en PDF');b.onclick=()=>win.print();el('h1',title);build(el,doc.body,doc);
}
function stagePrintAcm(s,registry,known={}){
 stagePrintDocument((registry?'Registre du stage':'Fiche sanitaire et autorisation')+' – '+s.title,(el,root)=>{
  el('p',stageDate(s.start)+' – '+stageDate(s.end)+' · Les Planeurs de Puivert');
  el('p','Confidentiel – à conserver sous la responsabilité de l’équipe habilitée, hors des espaces accessibles au public.');
  if(registry){
   el('p','Directeur du séjour : _____________________     Responsable sanitaire : _____________________');
   el('h2','Registre de présence effective des mineurs');el('p','Jour : _____________________ (à remplir chaque jour, indépendamment du planning des inscriptions).');
   const table=(headers,count)=>{const t=el('table',null);const h=el('tr',null,t);headers.forEach(x=>el('th',x,h));for(let i=0;i<count;i++){const tr=el('tr',null,t);headers.forEach(()=>el('td','________________',tr));}};
   table(['Nom et prénom','Arrivée (date / heure)','Départ (date / heure)','Vérification / visa'],12);
   el('h2','Registre des soins et traitements');el('p','Consigner les soins effectivement donnés, les médicaments administrés et l’information du responsable légal. Ne pas afficher en salle commune.');
   table(['Date / heure','Mineur','Soins / traitement administré','Personne / visa','Suite donnée / parent informé'],12);
   el('h2','Consignes alimentaires et médicamenteuses');el('p','Réservé aux personnes habilitées. Ne transmettre au traiteur que les consignes nécessaires aux repas.');table(['Mineur / repas','Allergène / précaution utile','Personne informée / date'],8);return;
  }
  el('p','À compléter et signer par un responsable légal du mineur avant son accueil. Remettre les pièces au responsable du stage sous enveloppe nominative fermée. Ne pas envoyer de renseignements médicaux par messagerie ordinaire.');
  const field=(label,lines=1,value='')=>{el('p',label+' : '+(value||'_______________________________________________________________'));for(let i=1;i<lines;i++)el('p','___________________________________________________________________________________');};
  el('h2','Identité et contacts');field('Nom et prénom du mineur',1,known.name);field('Date de naissance');field('Dates du séjour',1,known.dates);field('Nom et prénom du responsable légal',1,known.contact?.guardian);field('Téléphone et e-mail du responsable légal',1,known.contact?[known.contact.phone,known.contact.email].join(' · '):'');field('Autre contact en cas d’urgence');field('Personne(s) autorisée(s) à récupérer le mineur',1,known.contact?.pickup);
  el('h2','Renseignements sanitaires');el('p','□ Joindre un justificatif des vaccinations obligatoires ou une attestation médicale de contre-indication.');field('Allergies alimentaires, médicamenteuses, autres – ou aucune',2);field('Antécédents médicaux ou chirurgicaux ayant une incidence sur le séjour – ou aucun',2);field('Pathologies en cours et précautions nécessaires – ou aucune',2);field('Traitement à poursuivre ou à utiliser en cas de crise – ou aucun',2);field('Médecin traitant et téléphone (si nécessaire)');el('p','Si un traitement est nécessaire : joindre l’ordonnance et les modalités d’utilisation en cas de crise. Remettre les médicaments dans leur emballage d’origine avec la notice et le nom du mineur.');
  el('h2','Autorisation parentale');el('p','Je soussigné(e), responsable légal, autorise la participation de l’enfant identifié ci-dessus au stage et confirme l’exactitude des renseignements fournis. Je m’engage à signaler tout changement avant l’accueil. Les règles aéronautiques et médicales applicables au vol restent distinctes.');field('Nom, date et signature');
  el('p','À l’issue du séjour, restituer les documents et médicaments au responsable légal et l’informer des événements de santé survenus.');
 });
}
function stageMemberMatrix(root,s,members){
 stageAcmStyles();
 const dates=(s.daily||[]).map(d=>d.date);if(!dates.length)return;
 const grouped=new Map();
 function add(r){const mid=Number(r.member_id);if(!grouped.has(mid))grouped.set(mid,[]);grouped.get(mid).push(r);}
 for(const r of s.requests||[])if(r.status!=='rejected')add(r);
 for(const r of s.daily_presences||[])add({...r,start:r.date,end:r.date,daily_presence:true,stage_roles:r.roles});
 const categories=[['instructeur','Instructeurs'],['eleve','Élèves en double'],['eleve_solo','Élèves lâchés'],['pilote_brevete','Pilotes brevetés'],['other','Autres membres']];
 const name=id=>members.get(id)?memberLabel(members.get(id)):'Membre #'+id;
 const tools=node('div',null,root);tools.className='stage-grid-tools';const search=node('input',null,tools);search.type='search';search.placeholder='Rechercher un membre…';search.setAttribute('aria-label','Rechercher un membre dans le planning');
 const filter=select(tools,[['all','Tous les participants'],['pending','Demandes à traiter'],['approved','Validations']], 'all');
 const wrap=node('div',null,root);wrap.className='stage-grid-scroll';let table;
 button(tools,'Imprimer le planning',()=>stagePrintDocument('Planning – '+s.title,(el,body,doc)=>{el('p',stageDate(s.start)+' – '+stageDate(s.end)+' · V = validé, D = demandé, M = modification, P = présence libre');const clone=doc.importNode(table,true);for(const b of clone.querySelectorAll('button'))b.replaceWith(doc.createTextNode(b.textContent));body.append(clone);}));
 const legend=node('div',null,root);legend.className='stage-grid-legend';for(const [v,c] of [['Validé','#e0f0e5'],['Demandé','#fff1cf'],['Modification','#fce5b5'],['Clic Clac','#e5edf5']]){const e=node('span',v,legend);e.style.setProperty('--swatch',c);}
 function openMember(id,rows,day){const dialog=node('dialog',null,document.body);dialog.className='stage-matrix-dialog';const top=node('div',null,dialog);top.className='stage-flex';node('h3',name(id)+(day?' · '+stageDate(day):''),top);button(top,'Fermer',()=>dialog.close());dialog.addEventListener('close',()=>dialog.remove(),{once:true});const list=rows.filter(r=>!day||(r.start<=day&&r.end>=day)||(r.extension&&r.extension.start<=day&&r.extension.end>=day));for(const r of list){if(r.daily_presence){node('p',stageDate(r.start)+' · Présence libre à gérer dans Clic Clac',dialog);continue;}stageRequestCard(dialog,s,r,members.get(id));}dialog.showModal();}
 function category(id,rr){const all=new Set(rr.flatMap(r=>r.stage_roles??members.get(id)?.roles??[]));return ['instructeur','pilote_brevete','eleve_solo','eleve'].find(key=>all.has(key))||'other';}
 function perDay(rows,day){const a=rows.filter(r=>r.start<=day&&day<=r.end);if(a.some(r=>r.status==='approved'))return 'approved';if(rows.some(r=>r.extension&&r.extension.start<=day&&day<=r.extension.end))return 'extension';if(a.some(r=>r.status==='pending'))return 'pending';if(a.some(r=>r.daily_presence))return 'free';return '';}
 function render(){wrap.replaceChildren();table=node('table',null,wrap);table.className='stage-grid-matrix';const head=node('thead',null,table),hr=node('tr',null,head);node('th','Membre',hr);node('th','Souhait',hr);for(const d of dates){const th=node('th',new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'numeric'}),hr);th.title=stageDate(d);}
 const body=node('tbody',null,table);const norm=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const visible=[...grouped].filter(([id,rr])=>norm(name(id)).includes(norm(search.value))&&(filter.value==='all'||(filter.value==='pending'?rr.some(r=>r.status==='pending'||r.extension):rr.some(r=>r.status==='approved'||r.daily_presence))));for(const [key,label] of categories){const rr=visible.filter(([id,rows])=>category(id,rows)===key).sort((a,b)=>name(a[0]).localeCompare(name(b[0]),'fr'));if(!rr.length)continue;const group=node('tr',null,body);group.className='stage-grid-group';const th=node('th',label+' ('+rr.length+')',group);th.colSpan=dates.length+2;
 for(const [id,rows] of rr){const tr=node('tr',null,body);const n=node('td',null,tr);const nb=button(n,name(id),()=>openMember(id,rows));nb.className='stage-grid-action';const wishes=rows.filter(r=>r.flexible).map(r=>r.preferred_days?r.preferred_days+' j':'Flexible');node('td',wishes.join(' / ')||'—',tr);
 for(const day of dates){const state=perDay(rows,day),td=node('td',null,tr);if(!state){td.textContent='·';continue;}td.dataset.state=state;const b=button(td,({approved:'V',pending:'D',extension:'M',free:'P'})[state],()=>openMember(id,rows,day));b.className='stage-grid-action';b.title=name(id)+' · '+stageDate(day)+' · '+({approved:'Validé',pending:'Demandé',extension:'Modification',free:'Présence libre'})[state];b.setAttribute('aria-label',b.title);}}}
 if(!visible.length){const tr=node('tr',null,body);const td=node('td','Aucun participant pour cette sélection.',tr);td.colSpan=dates.length+2;}
 const foot=node('tfoot',null,table);for(const [label,states] of [['Validés (incl. Clic Clac)',['approved','free']],['Demandes / modifications',['pending','extension']]]){const tr=node('tr',null,foot);const h=node('th',label,tr);h.colSpan=2;for(const day of dates)node('td',String(visible.filter(([,rr])=>states.includes(perDay(rr,day))).length),tr);}
 }
 search.oninput=render;filter.onchange=render;render();
}
function stageAcmPanel(root,s,members){
 stageAcmStyles();const records=s.acm_dossiers||[];const minors=records.filter(d=>d.age==='minor'),unknown=records.filter(d=>d.age==='unknown');const complete=d=>d.parental&&d.vaccinations&&d.sanitary;
 node('p',minors.length+' mineur(s) · '+minors.filter(complete).length+' dossier(s) contrôlé(s)'+(unknown.length?' · '+unknown.length+' âge(s) à vérifier':''),root).className='hint';
 node('p','La validation des dates n’est pas un contrôle d’admission. Avant l’accueil, le responsable désigné vérifie les documents des parents et tient un registre de présence effective et de soins. Aucun renseignement clinique nouveau n’est enregistré dans ce tableau.',root).className='hint';
 const controls=node('div',null,root);controls.className='stage-acm-controls';button(controls,'Imprimer la fiche parentale et sanitaire',()=>stagePrintAcm(s,false));button(controls,'Imprimer les registres vierges',()=>stagePrintAcm(s,true));button(controls,'Imprimer la feuille d’accueil',()=>stagePrintArrivals(s,members));
 if(!records.length){node('p','Aucun mineur identifié ou âge manquant dans les inscriptions.',root).className='hint';return;}
 for(const d of [...records].sort((a,b)=>String(members.get(a.member_id)?memberLabel(members.get(a.member_id)):a.member_id).localeCompare(String(members.get(b.member_id)?memberLabel(members.get(b.member_id)):b.member_id),'fr'))){
 const row=node('div',null,root);row.className='stage-acm-row';const info=node('div',null,row);const m=members.get(d.member_id);node('strong',m?memberLabel(m):'Membre #'+d.member_id,info);
 if(d.age==='unknown'){node('span','Date de naissance à vérifier dans la fiche membre.',row).className='stage-acm-unknown';continue;}
 const status=node('small',d.returned?'Pièces restituées':complete(d)?'Dossier contrôlé':'Dossier incomplet',info);status.className=complete(d)?'stage-acm-ok':'stage-acm-status';
 stageContactLine(row,s,d,m);
 const fields={};for(const [k,label] of [['parental','Autorisation'],['vaccinations','Justificatif vaccinal'],['sanitary','Fiche et ordonnances si besoin'],['returned','Pièces restituées']]){const l=node('label',null,row);const c=node('input',null,l);c.type='checkbox';c.checked=!!d[k];c.disabled=!s.acm_editable;fields[k]=c;node('span',label,l);}
 if(s.acm_editable){const save=button(row,'Enregistrer',async()=>{save.disabled=true;try{await api('stage_acm_save',{stage_id:s.id,member_id:d.member_id,...Object.fromEntries(Object.entries(fields).map(([k,c])=>[k,c.checked?'1':'0']))});await loadStages();}finally{save.disabled=false;}});save.classList.add('primary');}else node('small','Lecture seule',row);
 if(d.legacy&&s.acm_editable){const legacy=node('div',null,row);legacy.className='stage-acm-legacy';button(legacy,'Consulter un ancien signalement (non vérifié)',async()=>{const r=await api('stage_acm_legacy',{stage_id:s.id,member_id:d.member_id});const detail=node('dialog',null,document.body);detail.className='stage-matrix-dialog';node('h3','Ancien signalement · à vérifier avec le responsable légal',detail);node('p',r.previous?.answer==='yes'?(r.previous.detail||'Traitement signalé'):'Aucun traitement signalé',detail);button(detail,'Fermer',()=>detail.close());detail.addEventListener('close',()=>detail.remove(),{once:true});detail.showModal();});}
 }
}
// Stage assistant: the server prepares, a person decides.
function stageGuardianFields(box,v){
 const input=(label,type,key,max,required=true,hint='')=>{const i=stageInput(box,label,type,v?.[key]||'');i.maxLength=max;i.required=required;if(hint)i.placeholder=hint;return i;};
 const f={guardian:input('Nom et prénom du responsable légal','text','guardian',75),phone:input('Téléphone (joignable pendant le stage)','tel','phone',30),email:input('E-mail','email','email',120),
  travel:input('Trajet (facultatif)','text','travel',180,false,'Ex. : arrivée en train à Quillan, samedi vers 15 h'),pickup:input('Qui peut venir le ou la chercher ? (facultatif)','text','pickup',140,false,'Nom et lien avec l’enfant')};
 return ()=>Object.fromEntries(Object.entries(f).map(([k,i])=>[k,i.value]));
}
function stageKnown(s,name,rows,contact){return {name,contact,dates:rows.filter(r=>r.status==='approved').map(r=>stageDate(r.start)+' – '+stageDate(r.end)).join(', ')};}
function stageMinorBox(root,s,done){
 const box=node('section',null,root);box.className='stage-slot sp-choice';const c=s.acm_self||{},ok=c.parental&&c.vaccinations&&c.sanitary;
 node('h3',ok?'Dossier complet':'Dossier à compléter',box);
 for(const [k,label] of [['parental','Autorisation parentale signée'],['vaccinations','Justificatif de vaccination'],['sanitary','Fiche sanitaire (et ordonnance si besoin)']]){const p=node('p',(c[k]?'✓ ':'○ ')+label+(c[k]?' : reçu':' : à remettre'),box);p.className=c[k]?'stage-acm-ok':'';}
 if(!ok){node('p','Un parent remet ces documents au responsable du stage, sous enveloppe fermée. Pas de document médical par mail.',box).className='hint';button(box,'Imprimer la fiche à remettre',()=>stagePrintAcm(s,false,stageKnown(s,memberLabel(user),s.mine,s.guardian_self)));}
 const d=node('details',null,box);d.className='stage-member-edit';d.open=!s.guardian_self;node('summary',s.guardian_self?'Responsable légal : '+s.guardian_self.guardian:'Renseigner le responsable légal',d);
 const f=node('form',null,d);f.className='stage-form';const read=stageGuardianFields(f,s.guardian_self);stageSubmit(f,'Enregistrer');stageFormSubmit(f,async()=>{await api('stage_minor_save',{stage_id:s.id,guardian:JSON.stringify(read())});await done();});
}
function stageSteps(root,s,today){
 const live=s.mine.filter(r=>r.status!=='rejected'&&r.end>=today);if(!live.length)return;
 const approved=live.some(r=>r.status==='approved'),c=s.acm_self||{},file=c.parental&&c.vaccinations&&c.sanitary;
 const steps=[['Demande envoyée',true],['Dates validées',approved],...(s.minor?[['Dossier complet',!!file]]:[]),['Prêt à venir',approved&&(!s.minor||!!file)]];
 const ol=node('ol',null,root);ol.className='sa-steps';for(const [t,ok] of steps){const li=node('li',(ok?'✓ ':'')+t,ol);if(ok)li.dataset.done='1';}
}
async function stageLiveDates(out,daysInfo,s,dates,bed,item){
 const days=await daysInfo;if(!days||!out.isConnected)return;const list=l=>l.slice(0,4).map(d=>stageDate(d.date)).join(', ')+(l.length>4?'…':'');
 function draw(){
  const a=dates.start.value,b=dates.end.value;out.textContent='';out.className='sa-live';const need=days.filter(d=>d.need);
  if(!a||!b||a>b){if(need.length)out.textContent='On a particulièrement besoin de vous : '+list(need)+'.';return;}
  const span=days.filter(d=>d.date>=a&&d.date<=b),full=span.filter(d=>d.full||(s.minor&&d.minors_full)||(bed.checked&&d.date<b&&d.beds<1)||(s.restricted_slots&&d.students<1));
  const help=span.filter(d=>d.need);
  if(full.length){out.classList.add('sa-warn');out.textContent=(s.restricted_slots&&full.every(d=>!d.full&&!d.minors_full&&d.students<1)?'Pas encore assez d’instructeurs : ':'Complet pour le moment : ')+list(full)+'. Vous pouvez quand même envoyer la demande : elle attendra qu’une place se libère. Un second souhait augmente vos chances.';}
  else out.textContent='Il reste de la place sur ces dates.'+(help.length?' Et vous nous dépanneriez bien : '+list(help)+'.':'');
 }
 item.addEventListener('change',draw);draw();
}
function stageContactLine(row,s,d,m){
 const box=node('div',null,row);box.className='sa-contact';const c=d.contact,name=m?memberLabel(m):'Membre #'+d.member_id;
 if(c){node('span',c.guardian+' · ',box);const tel=node('a',c.phone,box);tel.href='tel:'+c.phone.replace(/[^\d+]/g,'');node('span',' · ',box);const mail=node('a',c.email,box);mail.href='mailto:'+c.email;if(c.travel)node('small','Trajet : '+c.travel,box);if(c.pickup)node('small','Peut venir chercher : '+c.pickup,box);}
 else node('span','Responsable légal non renseigné',box).className='stage-acm-status';
 const tools=node('div',null,box);tools.className='stage-actions';
 if(s.end>=dayKey(new Date()))button(tools,c?'Modifier le contact':'Ajouter le contact',()=>{const dlg=spDialog('Responsable légal · '+name),f=node('form',null,dlg);f.className='stage-form';const read=stageGuardianFields(f,c);stageSubmit(f,'Enregistrer');stageFormSubmit(f,async()=>{await api('stage_minor_save',{stage_id:s.id,member_id:d.member_id,guardian:JSON.stringify(read())});dlg.close();await loadStages();});});
 button(tools,'Fiche préremplie',()=>stagePrintAcm(s,false,stageKnown(s,name,s.requests.filter(r=>r.member_id===d.member_id),c)));
}
function stagePrintArrivals(s,members){
 stagePrintDocument('Feuille d’accueil – '+s.title,(el,root)=>{
  el('p','Confidentiel : contient les coordonnées des familles. À détruire après le stage.');
  const files=new Map((s.acm_dossiers||[]).map(d=>[d.member_id,d])),rows=s.requests.filter(r=>r.status==='approved');
  for(const {date} of s.daily||[]){const list=[...rows.filter(r=>r.start===date).map(r=>[r,'Arrivée']),...rows.filter(r=>r.end===date).map(r=>[r,'Départ'])];if(!list.length)continue;
   const sec=el('section',null);el('h2',new Date(date+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}),sec);const t=el('table',null,sec),h=el('tr',null,t);for(const x of ['','Nom','Chambre','Mineur : responsable légal','Trajet / peut venir chercher','Dossier','Heure et visa'])el('th',x,h);
   for(const [r,kind] of list){const d=files.get(r.member_id),minor=d?.age==='minor',c=minor?d.contact:null,m=members.get(r.member_id),tr=el('tr',null,t);
    for(const x of [kind,m?memberLabel(m):'Membre #'+r.member_id,r.stay?String(r.stay.room):'–',minor?(c?c.guardian+' · '+c.phone:'À DEMANDER'):d?'Âge à vérifier':'',c?[c.travel,c.pickup].filter(Boolean).join(' / '):'',minor?(d.parental&&d.vaccinations&&d.sanitary?'Complet':'INCOMPLET'):'',''])el('td',x,tr);}
  }
  if(!rows.length)el('p','Aucune participation validée.');
 });
}
function stageSettings(s,members){
 const d=spDialog('Réglages · '+s.title),f=node('form',null,d);f.className='stage-form';const num=(label,v)=>{const i=stageInput(f,label,'number',v||'');i.min=0;i.max=200;i.placeholder='Sans limite';return i;};
 const total=num('Participants maximum par jour',s.max_participants),minors=num('Mineurs maximum par jour',s.max_minors);
 const close=stageInput(f,'Fermer les inscriptions tout seul après le (facultatif)','date',s.close_on||'');close.min=dayKey(new Date());close.max=s.end;
 const set=node('fieldset',null,f);set.className='qualifications';node('legend','Adultes référents des mineurs',set);node('p','Les adultes qui dorment sur place et veillent sur les mineurs. Un référent suffit jusqu’à 6 mineurs, deux à partir de 7.',set).className='hint';
 const chosen=new Set(s.referents||[]),inStage=new Set(s.requests.filter(r=>r.status!=='rejected').map(r=>r.member_id)),minorIds=new Set((s.acm_dossiers||[]).filter(x=>x.age==='minor').map(x=>x.member_id));
 const grid=node('div',null,set);grid.className='qual-grid';const others=[];
 const add=m=>{const l=node('label',null,grid);l.className='qual-choice';const c=node('input',null,l);c.type='checkbox';c.checked=chosen.has(m.id);c.onchange=()=>c.checked?chosen.add(m.id):chosen.delete(m.id);node('span',memberLabel(m),l);};
 for(const m of members.filter(m=>m.active&&!m.pending_approval&&!m.demo_stage_member&&!minorIds.has(m.id)).sort((a,b)=>memberLabel(a).localeCompare(memberLabel(b),'fr')))(inStage.has(m.id)||chosen.has(m.id)?add:x=>others.push(x))(m);
 if(!grid.children.length)node('p','Personne n’est encore inscrit au stage.',grid).className='hint';
 if(others.length){const pick=select(node('label','Ajouter quelqu’un d’autre',set),[['','Choisir un membre'],...others.map(m=>[String(m.id),memberLabel(m)])],'');pick.onchange=()=>{const m=others.find(x=>String(x.id)===pick.value);if(!m)return;chosen.add(m.id);add(m);pick.selectedOptions[0].remove();pick.value='';};}
 const declared=stageMealCheck(f,!!s.acm_declared,'La déclaration du séjour de mineurs (SDJES) est faite, ou vérifiée comme non nécessaire');
 stageSubmit(f,'Enregistrer');stageFormSubmit(f,async()=>{await api('stage_settings',{stage_id:s.id,max_participants:total.value,max_minors:minors.value,close_on:close.value,referents:JSON.stringify([...chosen]),acm_declared:declared.checked?'1':'0'});d.close();await loadStages();});
}
function stageMailResult(r){const m=r.stage_mail;return !m||!(m.accepted+m.failed)?'Aucun mail envoyé.':m.accepted+' mail(s) envoyé(s)'+(m.failed?', '+m.failed+' échec(s)':'')+'.';}
let stageTodoMessage=null;
async function stageTodoPanel(root,s,members){
 const wait=node('p','Préparation…',root);wait.className='hint';wait.setAttribute('role','status');let data;
 try{data=await api('stage_assist',{stage_id:s.id});}catch(e){wait.textContent=e.message;return;}
 if(!root.isConnected)return;wait.remove();
 const people=new Map(members.map(m=>[m.id,m])),byId=new Map(s.requests.map(r=>[r.id,r]));const who=id=>people.has(id)?memberLabel(people.get(id)):'Membre #'+id;
 const days=l=>l.slice(0,5).map(x=>stageDate(x.date)).join(', ')+(l.length>5?' et '+(l.length-5)+' autre(s)':'');const when=t=>t?' Dernier envoi le '+new Date(t).toLocaleDateString('fr-FR')+'.':'';
 if(stageTodoMessage?.id===s.id){const p=node('p',stageTodoMessage.text,root);p.className='stage-feedback';p.setAttribute('role','status');}stageTodoMessage=null;
 async function send(action,extra={}){try{const r=await api(action,{stage_id:s.id,...extra});stageTodoMessage={id:s.id,text:(r.approved?r.approved+' inscription(s) validée(s). ':'')+stageMailResult(r)};}catch(e){stageTodoMessage={id:s.id,text:e.message};}await loadStages();}
 const section=(title,count,hint)=>{const c=node('section',null,root);c.className='sa-block';const h=node('h3',title,c);if(count)node('span',String(count),h).className='stage-tab-count';if(hint)node('p',hint,c).className='hint';return c;};
 function line(parent,r,check){
  const src=byId.get(r.id),row=node(check?'label':'div',null,parent);row.className='sa-row';let box=null;if(check){box=node('input',null,row);box.type='checkbox';box.checked=true;}
  const t=node('div',null,row);node('strong',who(r.member_id),t);if(r.minor)node('span','Mineur',t).className='sa-tag';if(r.freed)node('span','Place libérée',t).className='sa-tag';
  node('small',stageDate(r.start)+' – '+stageDate(r.end)+(r.wish===2?' (2e souhait)':'')+(r.room?' · Ch. '+r.room:src?.lodging?'':' · Sans hébergement'),t);for(const x of r.reasons)node('small',x,t).className='sa-reason';
  if(!check)button(row,'Ouvrir',()=>{const d=node('dialog',null,document.body);d.className='stage-matrix-dialog';const top=node('div',null,d);top.className='stage-flex';node('h3',who(r.member_id),top);button(top,'Fermer',()=>d.close());d.addEventListener('close',()=>d.remove(),{once:true});if(src)stageRequestCard(d,s,src,people.get(r.member_id));d.showModal();});
  return box;
 }
 const ready=data.rows.filter(r=>r.state==='ready'),check=data.rows.filter(r=>r.state==='check'),waiting=data.rows.filter(r=>r.state==='wait'),ext=s.requests.filter(r=>r.extension);
 if(ready.length){const c=section('Prêtes à valider',ready.length,'Dates, encadrement et chambre sont compatibles. Décochez en cas de doute.');const boxes=ready.map(r=>[r.id,line(c,r,true)]);
  const act=node('div',null,c);act.className='stage-actions';const b=button(act,'',async()=>{const ids=boxes.filter(([,x])=>x.checked).map(([id])=>id);if(!confirm('Valider '+ids.length+' inscription(s) ? Un mail de confirmation part à chacun, et au responsable légal pour les mineurs.'))return;b.disabled=true;await send('stage_assist_approve',{snapshot:data.snapshot,ids:JSON.stringify(ids)});});b.classList.add('primary');
  const paint=()=>{const n=boxes.filter(([,x])=>x.checked).length;b.textContent='Valider ('+n+')';b.disabled=!n;};for(const [,x] of boxes)x.onchange=paint;paint();}
 if(check.length||ext.length){const c=section('Votre avis est nécessaire',check.length+ext.length);for(const r of check)line(c,r);for(const r of ext)line(c,{id:r.id,member_id:r.member_id,start:r.extension.start,end:r.extension.end,reasons:['Demande à modifier son séjour validé']});}
 const tasks=[];
 if(data.peak_minors>=data.declare_from&&!data.declared)tasks.push(['Déclaration du séjour',data.peak_minors+' mineurs dormiraient sur place la même nuit. À partir de '+data.declare_from+', le séjour se déclare au SDJES (en général 2 mois avant), avec un directeur et au moins 2 encadrants majeurs.','C’est fait',()=>stageSettings(s,members)]);
 if(data.nights.length)tasks.push([(s.referents||[]).length?'Nuits sans assez de référents':'Désigner les référents des mineurs',data.nights.length+' nuit(s) avec des mineurs à couvrir : '+days(data.nights)+'. Un référent compte s’il a une chambre cette nuit-là.','Choisir',()=>stageSettings(s,members)]);
 if(data.dossiers.length){const last=data.dossiers.map(d=>d.reminded).filter(Boolean).sort().at(-1);tasks.push(['Dossiers mineurs incomplets',data.dossiers.map(d=>who(d.member_id)+(d.contact?'':' (contact manquant)')).join(', ')+(data.days_left>=0?'. Stage dans '+data.days_left+' jour(s).':'.')+when(last),'Relancer par mail',async()=>{if(confirm('Envoyer un rappel aux jeunes concernés et à leurs responsables légaux ?'))await send('stage_remind');}]);}
 for(const [key,title] of [['instructor','Il manque un instructeur'],['launch','Il manque un treuilleur ou remorqueur']]){const l=data.needs.filter(n=>n.needs.includes(key));if(l.length)tasks.push([title,l.length+' jour(s) : '+days(l)+'.']);}
 if(data.needs.length)tasks.push(['Appel aux volontaires',data.call_targets?data.call_targets+' membre(s) qualifié(s) ne sont pas encore inscrits.'+when(data.called_at):'Tous les membres qualifiés sont déjà inscrits ou ne reçoivent pas ces mails.',data.call_targets?'Leur écrire':null,async()=>{if(confirm('Envoyer un mail à '+data.call_targets+' membre(s) avec les jours à renforcer ?'))await send('stage_call');}]);
 if(tasks.length){const c=section('Organisation');for(const [title,text,label,fn] of tasks){const row=node('div',null,c);row.className='sa-row';const t=node('div',null,row);node('strong',title,t);node('small',text,t);if(label)button(row,label,fn);}}
 if(waiting.length){const c=section('Liste d’attente',waiting.length,'Elles remontent toutes seules dès qu’une place se libère.');for(const r of waiting)line(c,r);}
 if(!ready.length&&!check.length&&!ext.length&&!tasks.length&&!waiting.length)node('p','Rien à faire pour ce stage, tout est en ordre.',root).className='hint';
}
const stageNavGroups=[
 {key:'overview',label:'Vue d’ensemble',views:['overview']},
 {key:'registration',label:'Inscriptions',views:['todo','pending','members','rejected']},
 {key:'organization',label:'Organisation',views:['planning','rooms','meals']},
 {key:'monitoring',label:'Suivi',views:['acm','alerts']}
];
const stageNavLabels={todo:'À faire',pending:'Demandes',members:'Participants',rejected:'Refusées',planning:'Planning',rooms:'Chambres',meals:'Repas',acm:'Accueil des mineurs',alerts:'Alertes'};
function stageSelectView23(key){
 const root=$('#stageAdminList'),tabs=root.querySelector('.stage-work-tabs'),content=root.querySelector('.stage-work-content');
 if(!tabs||!content)return;
 const panes=[...content.children].filter(p=>p.dataset.workView);
 const overview=key==='overview',target=panes.find(p=>p.dataset.workView===key&&!p.dataset.overviewOnly);
 if(!overview&&!target)return;
 const group=stageNavGroups.find(g=>g.views.includes(key));
 stageView23=key;content.dataset.mode=overview?'overview':'focus';
 for(const b of tabs.querySelectorAll('[data-group]'))b.setAttribute('aria-pressed',String(b.dataset.group===group?.key));
 for(const b of tabs.querySelectorAll('[data-view]')){b.hidden=!group?.views.includes(b.dataset.view);b.setAttribute('aria-pressed',String(b.dataset.view===key));}
 const sub=tabs.querySelector('.stage-subnav');sub.hidden=overview;
 for(const pane of panes){
  const show=overview?(pane.dataset.workView==='presence'||pane.dataset.overviewOnly==='true'):pane===target;
  pane.hidden=!show;
  if(pane.tagName==='DETAILS')pane.open=show;
 }
}
// A read-only live summary, never an accordion. Full controls remain in the tabs.
function stageDashboard40(content,s,members){
 const name=id=>{const m=members.get(id)||members.get(Number(id));return m?memberLabel(m):'Membre #'+id;};
 const requests=s.requests||[],pending=requests.filter(r=>r.status==='pending'||r.extension),approved=requests.filter(r=>r.status==='approved'),rejected=requests.filter(r=>r.status==='rejected');
 const dateSpan=(a,b)=>a===b?stageDate(a):stageDate(a)+' – '+stageDate(b);
 const sorted=(a,b)=>a.start.localeCompare(b.start)||name(a.member_id).localeCompare(name(b.member_id),'fr');
 const makeCard=(parent,title,subtitle,key,action)=>{
  const card=node('section',null,parent);card.className='stage-dash-card';
  const head=node('div',null,card);head.className='stage-dash-head';const text=node('div',null,head);
  node('h3',title,text);if(subtitle)node('p',subtitle,text);
  if(action)button(head,action,()=>stageSelectView23(key)).className='stage-dash-link';
  return card;
 };
 const lists=node('div',null,content);lists.className='stage-dash-lists';lists.dataset.workView='overview-lists';lists.dataset.overviewOnly='true';
 const requestsCard=makeCard(lists,'Demandes à traiter',pending.length?pending.length+' créneau'+(pending.length>1?'x':'')+' en attente':'Toutes les demandes sont traitées','pending','Gérer');
 if(pending.length){
  requestsCard.classList.add('stage-dash-attention');
  const list=node('div',null,requestsCard);list.className='stage-dash-rows';
  for(const r of [...pending].sort(sorted).slice(0,5)){
   const row=button(list,'',()=>stageOpenRequest(s,r,members));row.className='stage-dash-row stage-dash-row-link';const t=node('span',null,row);node('strong',name(r.member_id),t);
   const p=r.extension||r;node('small',dateSpan(p.start,p.end),t);
   node('span',r.extension?'Modification':r.lodging?'Hébergement':'Inscription',row).className='stage-dash-status';
  }
  if(pending.length>5)button(requestsCard,'Voir les '+pending.length+' demandes →',()=>stageSelectView23('pending')).className='stage-dash-more';
 }
 const grouped=new Map();
 for(const r of [...approved,...(s.daily_presences||[]).map(r=>({...r,start:r.date,end:r.date,daily_presence:true}))]){
  if(!grouped.has(r.member_id))grouped.set(r.member_id,[]);grouped.get(r.member_id).push(r);
 }
 const membersCard=makeCard(lists,'Participants',grouped.size+' membre'+(grouped.size!==1?'s':'')+' inscrit'+(grouped.size!==1?'s':''),'members','Voir la liste');
 if(grouped.size){
  const list=node('div',null,membersCard);list.className='stage-dash-rows';
  for(const [id,rows] of [...grouped].sort((a,b)=>name(a[0]).localeCompare(name(b[0]),'fr')).slice(0,6)){
   const row=node('div',null,list);row.className='stage-dash-row';const t=node('div',null,row);node('strong',name(id),t);
   const r=[...rows].sort(sorted);node('small',r.length===1?dateSpan(r[0].start,r[0].end):r.length+' créneaux',t);
   const rooms=[...new Set(r.filter(x=>x.stay?.room).map(x=>x.stay.room))];if(rooms.length)node('span','Ch. '+rooms.join(', '),row).className='stage-dash-room';
  }
  if(grouped.size>6)button(membersCard,'Voir les '+grouped.size+' participants →',()=>stageSelectView23('members')).className='stage-dash-more';
 }else node('p','Aucune participation validée.',membersCard).className='hint';
 const extra=node('div',null,content);extra.className='stage-dash-bottom';extra.dataset.workView='overview-extras';extra.dataset.overviewOnly='true';
 const total=totalRoomCapacity(),peak=Math.max(0,...s.daily.map(d=>d.beds)),potential=Math.max(0,...s.daily.map(d=>d.beds+d.extra));
 const room=makeCard(extra,'Chambres','Occupation maximale','rooms','Planning');
 const value=node('div',null,room);value.className='stage-dash-value';node('strong',String(peak),value);node('span','/ '+total+' lits',value);
 const meter=node('div',null,room);meter.className='stage-dash-meter';meter.setAttribute('aria-hidden','true');const fill=node('span',null,meter);fill.style.width=Math.max(0,Math.min(100,total?peak/total*100:0))+'%';
 node('small','Avec les demandes : '+potential+' / '+total,room).className='hint';
 const meals=makeCard(extra,'Repas','Déjeuners et dîners','meals','Consulter');
 const mealsCount=approved.filter(r=>r.meals||r.lodging).length;const mv=node('div',null,meals);mv.className='stage-dash-value';node('strong',String(mealsCount),mv);node('span','créneau'+(mealsCount!==1?'x':'')+' validé'+(mealsCount!==1?'s':'')+' avec repas',mv);
 node('small','Détail des repas par journée',meals).className='hint';
 const warnings=s.daily.filter(d=>stageWarnings(d).length);const alert=makeCard(extra,'Alertes',warnings.length?'Vérifications à effectuer':'Aucune alerte','alerts','Contrôler');
 if(warnings.length)alert.classList.add('stage-dash-attention');
 const av=node('div',null,alert);av.className='stage-dash-value';node('strong',String(warnings.length),av);node('span','jour'+(warnings.length!==1?'s':'')+' avec alerte',av);
 if(warnings.length)node('small',stageDate(warnings[0].date)+' · '+stageWarnings(warnings[0])[0],alert).className='hint';
 if(rejected.length){const card=makeCard(extra,'Demandes refusées',rejected.length+' créneau'+(rejected.length!==1?'x':'')+' refusé'+(rejected.length!==1?'s':''),'rejected','Consulter');card.classList.add('stage-dash-refused');}
}
function stageWorkTabs23(root,s,presence,pendingCount,members){
 const panels=[...root.querySelectorAll(':scope>details[data-stage-panel]')],byKey=new Map(panels.map(p=>[p.dataset.stagePanel,p]));
 const tabs=node('nav',null,root);tabs.className='stage-work-tabs';tabs.setAttribute('aria-label','Rubriques du stage');
 const main=node('div',null,tabs);main.className='stage-mainnav';const sub=node('div',null,tabs);sub.className='stage-subnav';sub.setAttribute('role','group');sub.setAttribute('aria-label','Sous-rubriques');
 const content=node('div',null,root);content.className='stage-work-content';content.dataset.stageId=String(s.id);
 if(presence){presence.dataset.workView='presence';content.append(presence);}
 for(const group of stageNavGroups){
  const available=group.views.filter(k=>k==='overview'||byKey.has(k));if(!available.length)continue;
  const b=button(main,group.label,()=>stageSelectView23(available.includes(stageView23)?stageView23:available[0]));b.dataset.group=group.key;
  if(group.key==='registration'&&pendingCount)node('span',String(pendingCount),b).className='stage-tab-count';
  for(const key of available){if(key==='overview')continue;const p=byKey.get(key);p.dataset.workView=key;content.append(p);
   const sb=button(sub,stageNavLabels[key],()=>stageSelectView23(key));sb.dataset.view=key;
   if(key==='pending'&&pendingCount)node('span',String(pendingCount),sb).className='stage-tab-count';
  }
 }
 stageDashboard40(content,s,members);
 stageSelectView23(stageView23==='overview'||byKey.has(stageView23)?stageView23:'overview');
}

function spDialog(title){
 const d=node('dialog',null,document.body);d.className='stage-edit-dialog sp-dialog';
 const head=node('div',null,d);head.className='stage-flex';node('h3',title,head);button(head,'Fermer',()=>d.close());
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;
}
function spOpenPlan(s,members){
 const d=spDialog('Proposition de planning · '+s.title);
 const lead=node('p','Priorité : instructeurs, puis jusqu’à 3 treuilleurs/remorqueurs par jour (ensemble), mineurs et majeurs. Les séjours déjà validés restent inchangés.',d);lead.className='hint';
 const info=node('p','Calcul en cours…',d);info.setAttribute('role','status');
 const body=node('div',null,d);const bottom=node('div',null,d);bottom.className='stage-actions';
 const byId=new Map(s.requests.map(r=>[r.id,r])),people=new Map(members.map(m=>[m.id,m]));let snapshot=null,edits=[];
 async function compute(){
  info.textContent='Calcul en cours…';body.replaceChildren();bottom.replaceChildren();
  try{
   const data=await api('stage_optimize',{stage_id:s.id});if(!d.isConnected)return;snapshot=data.snapshot;
   if(!data.rows.length){info.textContent='Aucune demande à traiter.';return;}
   const wrap=node('div',null,body);wrap.className='stage-table-wrap sp-table-wrap';const table=node('table',null,wrap);table.className='stage-table sp-table';
   const hr=node('tr',null,node('thead',null,table));for(const title of ['Membre','Premier / second souhait','Décision','Chambre'])node('th',title,hr);
   const tb=node('tbody',null,table);edits=[];
   for(const x of data.rows){
    const r=byId.get(x.id);if(!r)throw Error('Les demandes ont changé. Fermez puis rechargez le stage.');
    const tr=node('tr',null,tb),m=people.get(r.member_id);const n=node('td',null,tr);node('strong',m?memberLabel(m):'Membre '+r.member_id,n);node('small',(r.stage_roles??m?.roles??[]).map(roleName).join(' · '),n);if(x.reason)node('small',x.reason,n);
    const periods=node('td',null,tr);node('div','1. '+stageDate(r.start)+' – '+stageDate(r.end),periods);if(r.second)node('div','2. '+stageDate(r.second.start)+' – '+stageDate(r.second.end),periods);
    const wish=select(node('td',null,tr),[['0','Liste d’attente'],['1','Premier souhait'],...(r.second?[['2','Second souhait']]:[])],String(x.wish));
    const cell=node('td',null,tr),room=r.lodging?select(cell,[['','Choisir'],...roomNumbers.map(n=>[String(n),'Ch. '+n+' · '+roomCapacity[n]+' lits'])],x.room==null?'':String(x.room)):null;
    if(!room)cell.textContent='Sans hébergement';wish.setAttribute('aria-label','Décision pour '+(m?memberLabel(m):r.member_id));if(room)room.setAttribute('aria-label','Chambre pour '+(m?memberLabel(m):r.member_id));
    edits.push({id:x.id,wish,room});function refresh(){if(room)room.disabled=wish.value==='0';tr.classList.toggle('stage-alert',wish.value==='0');summary();}wish.onchange=refresh;if(room)room.onchange=summary;refresh();
   }
   function summary(){const first=edits.filter(e=>e.wish.value==='1').length,second=edits.filter(e=>e.wish.value==='2').length;info.textContent=first+' premier(s) souhait(s) · '+second+' second(s) souhait(s) · '+(edits.length-first-second)+' en attente';}
   summary();node('p','Modifiez les choix et les chambres si nécessaire. Les incompatibilités seront contrôlées à la validation. Le calcul optimise les demandes en attente, sans déplacer un séjour déjà attribué.',body).className='hint';
   button(bottom,'Recalculer',compute);
   const save=button(bottom,'Valider les affectations',async()=>{
    if(edits.some(e=>e.wish.value!=='0'&&e.room&&!e.room.value)){info.textContent='Choisissez une chambre pour chaque demande avec hébergement.';return;}
    if(!confirm('Valider ces affectations ? Les chambres et les dates confirmées seront enregistrées et les notifications habituelles envoyées.'))return;
    save.disabled=true;try{const result=await api('stage_optimize_apply',{stage_id:s.id,snapshot,rows:JSON.stringify(edits.map(e=>({id:e.id,wish:Number(e.wish.value),room:e.wish.value!=='0'&&e.room?Number(e.room.value):null})))});d.close();await loadStages();}catch(e){info.textContent=e.message;}finally{save.disabled=false;}
   });save.classList.add('primary');
  }catch(e){info.textContent=e.message;}
 }
 return compute();
}
function spOpenCsv(s,members){
 const d=spDialog('Importer des demandes · '+s.title);node('p','CSV UTF-8 séparé par des points-virgules. Utilisez les identifiants des fiches membres existantes. Aucune inscription n’est validée automatiquement.',d).className='hint';
 const headers='member_id;start;end;second_start;second_end;lodging;room_group;roles;meal_choice;training_module;training_goal;note';
 function download(name,content){const url=URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/csv;charset=utf-8'}));const a=node('a',null,document.body);a.href=url;a.download=name;a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
 const tools=node('div',null,d);tools.className='stage-actions';
 button(tools,'Modèle CSV',()=>download('demandes-stage.csv',headers+'\n'));
 const escaped=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 button(tools,'Liste des identifiants membres',()=>download('identifiants-membres.csv','member_id;nom;prenom\n'+members.filter(m=>m.active&&!m.demo_stage_member).map(m=>[m.id,m.nom,m.prenom].map(escaped).join(';')).join('\n')));
 node('p','Dates AAAA-MM-JJ · lodging 0/1 · room_group garcons/filles/individuel · roles séparés par | (vide = tous) · meal_choice none/lunch/dinner/both · module 1/2/3.',d).className='hint';
 const file=node('input',null,node('label','Fichier CSV',d));file.type='file';file.accept='.csv,text/csv';
 const info=node('p',null,d);info.setAttribute('role','status');const preview=node('div',null,d);let csv='',snapshot='';
 const actions=node('div',null,d);actions.className='stage-actions';
 const importBtn=button(actions,'Importer les demandes',async()=>{if(!snapshot)return;if(!confirm('Importer ces demandes en attente ?'))return;importBtn.disabled=true;try{await api('stage_csv_import',{stage_id:s.id,csv,snapshot});d.close();await loadStages();}catch(e){info.textContent=e.message;importBtn.disabled=false;}});importBtn.disabled=true;importBtn.classList.add('primary');
 file.onchange=()=>run(async()=>{importBtn.disabled=true;preview.replaceChildren();snapshot='';if(!file.files[0])return;try{if(file.files[0].size>250000)throw Error('CSV limité à 250 Ko.');csv=await file.files[0].text();const result=await api('stage_csv_preview',{stage_id:s.id,csv});snapshot=result.snapshot;for(const r of result.rows){const m=members.find(x=>x.id===r.member_id);node('p',(m?memberLabel(m):r.member_id)+' · '+stageDate(r.start)+' – '+stageDate(r.end)+(r.second?' / '+stageDate(r.second.start)+' – '+stageDate(r.second.end):'')+(r.lodging?' · Hébergement':''),preview);}info.textContent=result.rows.length+' demande(s) vérifiée(s).';importBtn.disabled=false;}catch(e){info.textContent=e.message;}});
}

function stageTextMatch(value,query){const norm=x=>String(x||'').toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'');return norm(query).trim().split(/\s+/).every(t=>norm(value).includes(t));}
function stagePersonSearch(m,r){return [m?memberLabel(m):'Membre '+r?.member_id,...(r?.stage_roles??m?.roles??[]).map(roleName)].join(' ');}
function stageSearchList(root,placeholder,options){
 const top=node('div',null,root);top.className='stage-list-tools';const search=node('input',null,top);search.type='search';search.placeholder=placeholder;search.setAttribute('aria-label',placeholder);const filter=select(top,options,'all');filter.setAttribute('aria-label','Filtrer');const count=node('span',null,top);count.className='stage-list-count';count.setAttribute('aria-live','polite');
 const list=node('div',null,root);list.className='stage-filter-list';const empty=node('p','Aucun résultat pour cette sélection.',root);empty.className='stage-filter-empty hint';empty.hidden=true;
 function refresh(){let shown=0;for(const x of list.children){x.hidden=!(stageTextMatch(x.dataset.search,search.value)&&(filter.value==='all'||x.dataset.kind===filter.value));if(!x.hidden)shown++;}count.textContent=shown+' / '+list.children.length;empty.hidden=shown!==0||!list.children.length;}
 search.oninput=filter.onchange=refresh;return {list,refresh};
}
function stageOpenRequest(s,r,members){const d=node('dialog',null,document.body);d.className='stage-matrix-dialog';const top=node('div',null,d);top.className='stage-flex';node('h3','Demande d’inscription',top);button(top,'Fermer',()=>d.close());d.addEventListener('close',()=>d.remove(),{once:true});stageRequestCard(d,s,r,members.get(r.member_id));d.showModal();}
async function loadStages(){if(!hasRight(user,'access_manage_stages'))return;const uid=user.id;const data=await api('stage_list');if(!hasRight(user,'access_manage_stages')||user.id!==uid)return;Object.assign(roomCapacity,data.room_capacities||{});const root=$('#stageAdminList');root.replaceChildren();const create=$('#stageCreateOpen');create.hidden=stageSelected!==null;if(stageSelected!==null){const match=data.stages.find(s=>String(s.id)===String(stageSelected));stageSelected=match?match.id:null;}if(stageSelected===null){create.hidden=false;const filters=node('div',null,root);filters.className='stage-overview-filters';const toolbar=node('div',null,root);toolbar.className='stage-list-toolbar';toolbar.append(filters);const search=node('input',null,toolbar);search.type='search';search.placeholder='Rechercher un stage…';search.setAttribute('aria-label','Rechercher un stage');const add=button(toolbar,'+ Créer un stage',()=>$('#stageCreateDialog').showModal());add.classList.add('primary');const list=node('div',null,root);list.className='stage-overview-grid';const filterButtons=[];for(const [key,label] of [['active','En cours et à venir'],['past','Terminés'],['all','Tous']]){const b=button(filters,label,()=>{stageFilter23=key;paintFilter();});filterButtons.push([key,b]);}function paintFilter(){for(const [k,b] of filterButtons)b.setAttribute('aria-pressed',String(k===stageFilter23));let count=0;for(const a of list.children){if(!a.dataset.stageState)continue;a.hidden=stageFilter23==='active'?a.dataset.stageState==='finished':stageFilter23==='past'?a.dataset.stageState!=='finished':false;if(!a.hidden&&search.value.trim()&&!stageTextMatch(a.dataset.search,search.value))a.hidden=true;if(!a.hidden)count++;}empty.hidden=count!==0;}search.oninput=paintFilter;const empty=node('p','Aucun stage dans cette catégorie.',root);empty.className='hint';const demo=data.stages.find(s=>s.demo_christmas);if(!data.stages.length)node('p','Aucun stage. Créez une première ouverture.',root).className='hint';for(const s of [...data.stages].sort((a,b)=>a.start.localeCompare(b.start))){const a=node('article',null,list);a.className='stage-card stage-overview';a.dataset.stageState=stageState(s)[0];a.dataset.search=[s.title,s.start,s.end,stageDate(s.start),stageDate(s.end)].join(' ');const h=node('div',null,a);h.className='stage-list-head';const date=node('div',null,h);date.className='stage-date-tile';node('strong',String(Number(s.start.slice(8))),date);node('small',new Date(s.start+'T12:00:00').toLocaleDateString('fr-FR',{month:'short'}),date);const title=node('div',null,h);node('h3',s.title,title);node('p',stageDate(s.start)+' – '+stageDate(s.end),title);stageStateTag(h,s);stageMetrics(a,s);const openStage=()=>{stageSelected=s.id;memberRouteWrite('stages',{stage:s.id});stageExpanded.clear();stageView23='';return loadStages();};const b=button(a,'Gérer le stage',openStage);b.classList.add('primary');a.style.cursor='pointer';a.addEventListener('click',ev=>{if(ev.target.closest('button,a,input,select,textarea,summary'))return;run(openStage);});}paintFilter();return;}const s=data.stages.find(s=>s.id===stageSelected);button(root,'← Tous les stages',()=>memberBack('stages',{},()=>{stageSelected=null;memberRouteWrite('stages');stageExpanded.clear();stageView23='';return loadStages();})).classList.add('stage-back-compact');const head=node('div',null,root);head.className='stage-summary';const identity=node('div',null,head);identity.className='stage-summary-identity';const title=node('div',null,identity);node('h3',s.title,title);node('p',stageDate(s.start)+' – '+stageDate(s.end)+' · '+(s.club_day?'Présences à la journée':s.open?'Inscriptions ouvertes':'Inscriptions fermées'),title);stageStateTag(identity,s);if(s.description)node('p',s.description,head).className='stage-description';if(!s.demo_christmas&&!s.club_day){const actions=node('div',null,head);actions.className='stage-summary-actions';button(actions,'+ Ajouter un membre',()=>stageAdminAdd(s,data.members)).classList.add('primary');if(s.end>=dayKey(new Date()))button(actions,'Répartition automatique',()=>spOpenPlan(s,data.members));const more=node('details',null,actions);more.className='stage-more';node('summary','Actions du stage',more);const menu=node('div',null,more);menu.className='stage-more-menu';if(s.end>=dayKey(new Date())){button(menu,'Réglages',()=>{more.open=false;stageSettings(s,data.members);});button(menu,'Importer un CSV',()=>{more.open=false;spOpenCsv(s,data.members);});}button(menu,s.open?'Fermer les inscriptions':'Rouvrir les inscriptions',async()=>{more.open=false;await api('stage_toggle',{id:s.id});await loadStages();}).classList.add(s.open?'stage-close-red':'stage-back-compact');}stageMetrics(root,s);for(const r of s.requests){if(stageMailFeedback.has(r.id)){const f=node('p',stageMailFeedback.get(r.id)+' — '+(data.members.find(m=>m.id===r.member_id)?memberLabel(data.members.find(m=>m.id===r.member_id)):'Membre'),root);f.className='stage-feedback';f.setAttribute('role','status');}}const members=new Map(data.members.map(m=>[m.id,m])),v=stageStats(s);const presence=stagePresenceCalendar(root,s,members)||root.querySelector('.stage-presence');const pending=s.requests.filter(r=>r.status==='pending'||r.extension),approved=s.requests.filter(r=>r.status==='approved'),rejected=s.requests.filter(r=>r.status==='rejected');if(!s.demo_christmas&&!s.club_day&&s.end>=dayKey(new Date()))stagePanel(root,'todo','À faire','Ce qui est prêt, ce qui attend votre avis',body=>stageTodoPanel(body,s,data.members));stagePanel(root,'planning','Planning des participants','Demandes et validations, par membre et par jour',body=>stageMemberMatrix(body,s,members));stagePanel(root,'acm','Accueil des mineurs','Contrôles administratifs et registres à imprimer',body=>stageAcmPanel(body,s,members));stagePanel(root,'pending','Demandes à traiter',pending.length?pending.length+' créneau(x) en attente · '+new Set(pending.map(r=>r.member_id)).size+' membre(s)':'Aucune demande en attente',req=>{if(!pending.length){node('p','Aucune demande en attente.',req).className='hint';return;}const items=stageSearchList(req,'Rechercher une demande…',[['all','Toutes les demandes'],['new','Nouvelles demandes'],['extension','Modifications'],['wait','Liste d’attente']]);for(const r of pending){const wrap=node('div',null,items.list);wrap.dataset.search=stagePersonSearch(members.get(r.member_id),r);wrap.dataset.kind=r.extension?'extension':r.waitlisted?'wait':'new';stageRequestCard(wrap,s,r,members.get(r.member_id));}items.refresh();});stagePanel(root,'members','Membres du stage',v.approved+' membre(s) · '+approved.length+' créneau(x) validé(s) · '+(s.daily_presences||[]).length+' présence(s) libre(s)',body=>{if(!approved.length&&!(s.daily_presences||[]).length)node('p','Aucune participation validée.',body);body.classList.add('stage-member-list');const items=stageSearchList(body,'Rechercher un participant…',[['all','Tous les participants'],['lodging','Avec hébergement'],['day','Sans hébergement']]);const grouped=new Map();for(const r of approved){if(!grouped.has(r.member_id))grouped.set(r.member_id,[]);grouped.get(r.member_id).push(r);}for(const r of s.daily_presences||[]){if(!grouped.has(r.member_id))grouped.set(r.member_id,[]);grouped.get(r.member_id).push({...r,start:r.date,end:r.date,daily_presence:true,stage_roles:r.roles});}for(const [id,rr] of [...grouped].sort((a,b)=>(members.has(a[0])?memberLabel(members.get(a[0])):String(a[0])).localeCompare(members.has(b[0])?memberLabel(members.get(b[0])):String(b[0]),'fr'))){const m=members.get(id);const periods=[...rr].sort((a,b)=>a.start.localeCompare(b.start));const {r:entry,meta,body:detail}=record(items.list,m?memberLabel(m):'Membre #'+id,periods.map(r=>r.daily_presence?stageDate(r.date)+' · Présence libre Clic Clac':stageDate(r.start)+' → '+stageDate(r.end)+' · '+(r.stay?'Ch. '+r.stay.room:'Sans hébergement')+(r.meals?' · Repas':'')).join('\n'));entry.classList.add('stage-member-record');entry.dataset.search=stagePersonSearch(m,periods[0]);entry.dataset.kind=periods.some(r=>r.lodging||r.stay||r.night)?'lodging':'day';if(!periods.every(r=>r.daily_presence))duesAlert(meta,m);meta.classList.add('member-tags');const displayedRoles=[...new Set(periods.flatMap(r=>r.stage_roles??m?.roles??[]))];for(const role of displayedRoles){const tag=pill(meta,roleName(role));tag.classList.add('stage-qualification');tag.dataset.qualification=role;}if(!displayedRoles.length)pill(meta,'Sans qualification');const key='m'+id;entry.open=stageExpanded.has(key);let built=false;function drawMember(){if(entry.open){stageExpanded.add(key);if(!built){built=true;periods.forEach(r=>{if(!r.daily_presence){stageRequestCard(detail,s,r,m);return;}const a=node('div',null,detail);a.className='stage-present-row';node('strong',stageDate(r.date)+' · Présence libre (Clic Clac)',a);node('p',(r.roles||[]).map(roleName).join(' · ')||'Présence',a);node('small',[r.lunch?'Midi':'',r.dinner?'Soir':'',r.night?'Nuitée':''].filter(Boolean).join(' · ')||'Sans repas ni nuitée',a);});}}else stageExpanded.delete(key);}entry.ontoggle=drawMember;drawMember();}items.refresh();});stagePanel(root,'rooms','Planning des chambres','Pic réel : '+Math.max(0,...s.daily.map(d=>d.beds))+' / '+totalRoomCapacity()+' · Pic avec souhaits : '+v.peak+' / '+totalRoomCapacity(),body=>stageRooms(body,s,members));stagePanel(root,'meals','Repas du stage','Consulter les inscriptions midi et soir',body=>run(async()=>{const data=await api('stage_meals',{stage_id:s.id});renderMeals(body,data.days,s.start);}));stagePanel(root,'alerts','Alertes et contrôles quotidiens','',body=>stageReportUI(body,s));if(rejected.length)stagePanel(root,'rejected','Demandes refusées',rejected.length+' créneau(x)',body=>rejected.forEach(r=>stageRequestCard(body,s,r,members.get(r.member_id))));stageWorkTabs23(root,s,presence,pending.length,members);const footer=node('details',null,root);footer.className='stage-delete-footer';node('summary','Gestion avancée',footer);const del=button(footer,s.demo_christmas?'Supprimer le stage et ses comptes associés':'Supprimer ce stage',async()=>{if(!confirm(s.demo_christmas?'Supprimer le stage, ses comptes associés et leurs séjours et repas ?':'Supprimer définitivement « '+s.title+' » ? Toutes ses inscriptions, ses repas et ses séjours liés, y compris passés, seront supprimés. Les comptes membres et les séjours indépendants seront conservés.'))return;del.disabled=true;try{await api(s.demo_christmas?'stage_demo_delete':'stage_delete',{id:s.id});stageSelected=null;stageExpanded.clear();await admin();await loadStages();}finally{del.disabled=false;}});} 
$('#stageCreateOpen').onclick=()=>{$('#stageCreateDialog').showModal();};$('#stageCreateCancel').onclick=()=>$('#stageCreateDialog').close();
$('#stageCreate').onsubmit=e=>{e.preventDefault();const f=e.target,b=f.querySelector('[type=submit]');b.disabled=true;run(async()=>{try{await api('stage_create',new FormData(f));f.reset();$('#stageCreateDialog').close();stageSelected=null;await loadStages();}finally{b.disabled=false;}});};

window.ppqBilletwebVerify=async reference=>api("bw_test_verify",{reference});
window.puivertReserveMode=async data=>{const result=await api("reserve_mode",data);if(isAdminUser(user))await admin();return result;};
window.puivertReserve=async data=>{await session();const result=await api('reserve',data);if(isAdminUser(user))try{await admin();}catch(e){console.warn('Actualisation administration',e);}return result;};if(!new URLSearchParams(location.search).has('site-preview'))paint().catch(()=>{$('#l-err').textContent='Connexion au serveur indisponible. Vérifiez l’installation du serveur.';}).finally(()=>{requestAnimationFrame(()=>document.documentElement.classList.remove('ppq-member-loading'));});

function mountSmtpDiagnostic(){
 if(!user?.is_superadmin||!isAdminUser(user))return;
 const root=$('#smtpDiagnosticRoot');root.replaceChildren();const uid=user.id;
 node('h2','Diagnostic e-mails',root);
 node('p','Test réel de l’envoi SMTP OVH utilisé par les VI, stages et autres e-mails du club. Aucun mot de passe affiché.',root).className='hint';
 node('p','info@planeur-puivert.fr · smtp.mail.ovh.net · port 465 · SSL/TLS',root);
 const form=node('form',null,root);form.style.maxWidth='620px';const label=node('label','Adresse destinataire du test',form);const email=node('input',null,label);email.type='email';email.required=true;email.maxLength=190;email.value=user.email||'';email.placeholder='Votre adresse e-mail';
 const send=node('button','Tester l’envoi d’un e-mail',form);send.type='submit';send.className='btn';
 const out=node('div',null,root);out.setAttribute('role','status');out.setAttribute('aria-live','polite');
 form.addEventListener('submit',async e=>{e.preventDefault();send.disabled=true;out.replaceChildren();node('p','Test SMTP en cours…',out);try{const d=await api('site_smtp_test',{email:email.value});if(user?.id!==uid||!user?.is_superadmin||!out.isConnected)return;out.replaceChildren();node('h3',d.ok?'Message accepté par OVH':'Échec du test SMTP',out);for(const step of d.steps||[]){const p=node('p',null,out);node('strong',(step.status==='ok'?'✓ ':'✗ ')+step.label+' : ',p);node('span',step.detail,p);}if(d.curl_code!==undefined)node('p','Code cURL : '+d.curl_code+' · Code SMTP : '+d.smtp_code,out).className='hint';if(d.ok)node('p','Vérifiez la boîte de réception et les indésirables. L’acceptation SMTP ne garantit pas la livraison finale.',out);}catch(err){out.replaceChildren();node('p',err.message||'Erreur du serveur.',out);}finally{send.disabled=false;}});
}
})();

