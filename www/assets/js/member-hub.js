// Older API responses only include the unavailability map. The fallback is
// the list accepted by mechanics_availability in this release of api.php.
window.ppqActiveAircraft = data => Array.isArray(data.fleet) ? data.fleet :
 'F-CIHG F-CIHM F-CJBA F-CGFD F-CGSN F-CFRV F-CAPT F-CKAL F-CPHI F-CEGA F-CEXK F-CFMD F-COUF F-CHCB F-CPQC F-GPPQ'.split(' ').map(reg=>({
   reg,active:true,category:reg==='F-GPPQ'?'REMORQUEUR':reg==='F-CHCB'?'TMG':'PLANEUR'
 }));
/* Dashboard built on the existing member routes and authenticated API. */
window.createMemberHub = ({api,go,account,allowed}) => {
  const id = key => document.getElementById(key);
  const lib=id('libSection'), home=id('memberHome'), nav=id('adminNav');
  const source=k=>nav.querySelector('[data-admin-tab="'+k+'"]');
  const names={memberhome:'Mon espace',clicclac:'Clic Clac',meteo:'Météo',board:'Planche de vol',flightlog:'Carnet de vol',
    documents:'Documents',annuaire:'Annuaire',mechanics:'Mécanique',bookings:'Vols découverte',rex:'Gestion des REX',
    rooms:'Chambres',meals:'Repas',stages:'Stages',news:'Actualités',users:'Membres',billing:'Facturation',blackbook:'Carnet noir',
    activity:'Journal d’activité',siteeditor:'Éditeur du site',webmastersetup:'Configuration webmaster',account:'Mon compte'};
  const dateKey=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
  const fmt=d=>new Date(d+'T12:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'Europe/Paris'});
  const make=(tag,parent,cls='',text='')=>{
    const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e;
  };
  const btn=(p,label,fn,cls='hub-btn')=>{
    const b=make('button',p,cls,label);b.type='button';b.onclick=fn;return b;
  };
  const navigate=k=>{
    const target=k==='account'?id('myAccount'):source(k);
    if(target&&!target.hidden&&!target.disabled&&allowed(k))target.click();
  };
  let uid=null,epoch=0,controller,selected=[],notices=[],issues=[],profile='',day='';
  const get=(k,f)=>{try{return JSON.parse(localStorage.getItem('puivert.hub.'+uid+'.'+k))??f}catch{return f}};
  const set=(k,v)=>{try{localStorage.setItem('puivert.hub.'+uid+'.'+k,JSON.stringify(v))}catch{}};
  const bar=make('div',home,'hub-head'),identity=make('div',bar,'hub-identity');
  const meta=make('small',identity),greeting=make('h2',identity),controls=make('div',bar,'hub-controls');
  const favorites=make('div',home,'hub-pins');
  const panel=make('dialog',lib,'hub-dialog');panel.setAttribute('aria-label','Mes raccourcis');
  const theme=btn(controls,'',()=>applyTheme(!lib.classList.contains('hub-night')));
  function applyTheme(night){
    lib.classList.toggle('hub-night',night);
    document.body.classList.toggle('hub-night-nav',night&&!lib.hidden);
    theme.textContent=night?'☀ Clair':'☾ Sombre';
    theme.setAttribute('aria-label','Mode sombre');theme.setAttribute('aria-pressed',String(night));
    if(uid!=null)set('night',night);
  }
  btn(controls,'☆ Favoris',()=>{
    panel.replaceChildren();
    make('h2',panel,'','Mes raccourcis');
    make('p',panel,'hint','Épinglez jusqu’à cinq rubriques sur cet appareil.');
    const list=make('div',panel,'hub-options');
    const choices=[];
    for(const k of Object.keys(names)){
      if(k==='memberhome'||!allowed(k)||(k!=='account'&&(!source(k)||source(k).hidden)))continue;
      const row=make('label',list),box=make('input',row);
      box.type='checkbox';box.value=k;box.checked=selected.includes(k);choices.push(box);row.append(names[k]);
    }
    const limit=()=>{const full=choices.filter(b=>b.checked).length>=5;for(const b of choices)b.disabled=full&&!b.checked};
    list.onchange=limit;limit();
    const foot=make('div',panel,'hub-controls');
    btn(foot,'Annuler',()=>panel.close());
    btn(foot,'Enregistrer',()=>{
      selected=choices.filter(b=>b.checked).map(b=>b.value);set('pins',selected);paintPins();panel.close();
    },'btn primary');panel.showModal();
  });
  const refresh=btn(controls,'↻ Actualiser',()=>go('memberhome'));
  const stats=make('div',home,'hub-stats'),alerts=make('div',home,'hub-alerts');
  alerts.setAttribute('aria-live','polite');
  const weather=make('details',home,'hub-weather'),summary=make('summary',weather);
  const wxBody=make('div',weather,'hub-wx-body');
  // Each panel keeps the original module nodes and their event handlers.
  const groups=make('div',home,'hub-groups');
  const tabs=make('div',groups,'air-tabs');
  tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Mon espace');
  const pages=new Map();
  function show(key,focus=false){
    for(const [name,{tab,body}] of pages){
      const on=name===key;
      body.hidden=!on;tab.tabIndex=on?0:-1;tab.setAttribute('aria-selected',String(on));
      if(on&&focus)tab.focus();
    }
  }
  function page(key,label,...nodes){
    const tab=btn(tabs,label,()=>show(key),'air-tab');
    const body=make('div',groups,'air-panel');
    tab.id='air-tab-'+key;body.id='air-view-'+key;
    tab.setAttribute('role','tab');tab.setAttribute('aria-controls',body.id);
    body.setAttribute('role','tabpanel');body.setAttribute('aria-labelledby',tab.id);
    body.append(...nodes.filter(Boolean));pages.set(key,{tab,body});
    tab.onkeydown=e=>{
      const names=[...pages.keys()],i=names.indexOf(key);
      const n={ArrowRight:(i+1)%names.length,ArrowLeft:(i+names.length-1)%names.length,Home:0,End:names.length-1}[e.key];
      if(Number.isInteger(n)){e.preventDefault();show(names[n],true)}
    };
    return body;
  }
  const main=page('home','Accueil');
  const scene=make('div',main,'air-scene');
  const image=make('div',scene,'air-image');
  make('span',image,'air-field','PUIVERT   /   LFNW');
  image.append(bar);
  const schedule=make('div',scene,'air-schedule');
  const top=make('div',schedule,'air-top');
  const month=make('h3',top);
  const arrows=make('div',top,'air-arrows');
  const prev=btn(arrows,'‹',()=>shift(-1),'air-step');
  const nextWeek=btn(arrows,'›',()=>shift(1),'air-step');
  prev.setAttribute('aria-label','Semaine précédente');nextWeek.setAttribute('aria-label','Semaine suivante');
  const week=make('div',schedule,'air-week');
  const upcoming=btn(schedule,'',()=>go('presence',nextDate||dateKey()),'air-next');
  const caption=make('small',upcoming),when=make('strong',upcoming);
  make('span',upcoming,'air-arrow','↗').setAttribute('aria-hidden','true');
  let offset=0,nextDate='',periods=[];
  const local=(d,opts)=>d.toLocaleDateString('fr-FR',{...opts,timeZone:'Europe/Paris'});
  function shift(delta){
    offset=Math.max(0,Math.min(51,offset+delta));prev.disabled=offset===0;nextWeek.disabled=offset===51;
    const today=dateKey(),start=new Date(today+'T12:00:00Z');
    const days=Array.from({length:7},(_,i)=>new Date(start.getTime()+(offset*7+i)*86400000));
    const a=local(days[0],{month:'long'}),b=local(days[6],{month:'long'});
    month.textContent=(a===b?a:a+' – '+b)+' '+days[6].getUTCFullYear();
    week.replaceChildren();
    for(const d of days){
      const key=d.toISOString().slice(0,10),mine=periods.some(p=>p.start<=key&&key<=p.end)||nextDate===key;
      const dayButton=btn(week,'',()=>go('presence',key),'air-day');
      make('span',dayButton,'',local(d,{weekday:'short'}).replace('.',''));
      make('b',dayButton,'',String(d.getUTCDate()));
      dayButton.setAttribute('aria-label',local(d,{dateStyle:'full'})+(mine?' · Présence prévue':'')+' · Ouvrir Clic Clac');
      if(key===today)dayButton.setAttribute('aria-current','date');
      if(mine)dayButton.dataset.present='yes';
    }
  }
  function updateNext(value){
    nextDate=value||'';
    caption.textContent=nextDate?'Ma prochaine présence':'Clic Clac';
    when.textContent=nextDate===dateKey()?'Aujourd’hui':nextDate?local(new Date(nextDate+'T12:00:00Z'),{weekday:'long',day:'numeric',month:'long'}):'Planifier ma venue';
    shift(0);
  }
  main.append(id('puBrief'),favorites);
  const booking=make('div',home,'hub-booking');
  page('agenda','Agenda',stats,booking,weather,home.querySelector('.member-top-grid'),home.querySelector('.member-personal-summary'));
  page('club','Club',id('memberInfo').closest('section'),id('memberStages').closest('section'),home.querySelector('.member-document-summary'));
  page('safety','Sécurité',id('memberSafety').closest('section'));
  page('tools','Plus',id('puTools'),controls);
  const oldColumns=home.querySelector('.member-columns');
  if(oldColumns&&!oldColumns.children.length)oldColumns.hidden=true;
  home.classList.add('air-home');home.prepend(alerts,groups);
  show('home');updateNext('');
  function paintPins(){
    favorites.replaceChildren();
    for(const k of selected)if(Object.hasOwn(names,k)&&allowed(k)&&(k==='account'||source(k)&&!source(k).hidden))
      btn(favorites,'★ '+names[k],()=>navigate(k),'hub-pin');
  }
  function count(key,n){
    const target=source(key);if(!target)return;
    if(n){target.dataset.hubCount=String(n);target.setAttribute('aria-label',names[key]+' · '+n+' notifications')}
    else if(target.hasAttribute('data-hub-count')){delete target.dataset.hubCount;target.setAttribute('aria-label',names[key])}
  }
  function notify(){
    alerts.replaceChildren();
    const unread=notices.filter(n=>n.type==='safety'&&!n.read).length;
    if(unread)btn(alerts,'Sécurité · '+unread+' à lire',()=>{
      show('safety');
      const el=id('memberSafety').querySelector('[data-unread]')||id('memberSafety');
      el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'center'});
    },'hub-alert warning');
    for(const {text,open,tone} of issues)btn(alerts,text,open,'hub-alert '+tone);
    count('memberhome',unread+issues.filter(x=>x.tone!=='ok').length);
  }
  function add(text,open,tone){issues.push({text,open,tone});notify()}
  function metric(k,label){
    const tile=btn(stats,'',()=>navigate(k),'hub-metric');
    make('small',tile,'',label);const value=make('strong',tile,'','…'),desc=make('span',tile,'','Chargement');
    return (v,d,open)=>{value.textContent=v;desc.textContent=d;if(open)tile.onclick=open};
  }
  function reset(){
    epoch++;controller?.abort();if(panel.open)panel.close();panel.replaceChildren();
    for(const k of Object.keys(names))count(k,0);
    periods=[];offset=0;updateNext('');show('home');
    for(const el of [stats,alerts,favorites,meta,greeting,wxBody,summary,booking])el.replaceChildren();
    selected=[];notices=[];issues=[];uid=null;applyTheme(false);weather.open=false;
    for(const el of document.querySelectorAll('#puActions button,#puTools button'))el.style.removeProperty('order');
  }
  function identify(u,first){
    if(uid!==u.id){reset();uid=u.id;const pins=get('pins',[]);selected=Array.isArray(pins)?pins.slice(0,5):[];applyTheme(get('night',false)===true)}
    const roles=u.roles||[];
    profile=u.is_admin?'Administration':roles.includes('instructeur')?'Instructeur':roles.includes('remorqueur')?'Pilote remorqueur':
      roles.includes('responsable_securite')?'Sécurité des vols':roles.includes('pilote_vi')?'Pilote VI':roles.includes('pilote_brevete')?'Pilote breveté':
      roles.includes('eleve_solo')?'Élève solo':roles.includes('eleve')?'Élève':'Membre';
    greeting.textContent=first?'Bonjour, '+first:'Bonjour';
    meta.textContent=new Date().toLocaleDateString('fr-FR',{timeZone:'Europe/Paris',weekday:'long',day:'numeric',month:'long'});
    paintPins();
    const priority=u.is_admin||roles.some(k=>['responsable_plateforme','instructeur','remorqueur'].includes(k));
    if(id('boardHomeShortcut'))id('boardHomeShortcut').style.order=priority?'-1':'0';
    if(id('towDayHome'))id('towDayHome').style.order=roles.includes('remorqueur')?'-4':'-2';
    if(id('myFlightsHome411'))id('myFlightsHome411').style.order='-3';
    const tools=id('puTools');
    if(tools)for(const b of tools.children)b.style.order=(!u.is_admin&&roles.some(k=>['eleve','eleve_solo'].includes(k))&&b.textContent.includes('Documents'))||
      (roles.includes('responsable_securite')&&b.textContent.includes('REX'))||(roles.includes('pilote_vi')&&b.textContent.includes('découverte'))?'-1':'0';
  }
  function showWeather(data){
    const rows=data.tables?.find(t=>t.some(row=>row.some(c=>c.text?.trim())));
    if(!rows)throw Error('Prévisions manquantes');
    summary.textContent='Météo de Puivert · Prévisions horaires'+(data.briefing?' · '+data.briefing:' · date à vérifier');
    const wrap=make('div',wxBody,'hub-wx-scroll');wrap.tabIndex=0;
    const table=make('table',wrap);table.setAttribute('aria-label','Prévisions horaires de Puivert');
    for(const [i,row] of rows.entries()){
      const tr=make('tr',table);
      for(const [j,cell] of row.entries())make(i&&j?'td':'th',tr,'',cell.text||'—');
    }
    make('p',wxBody,'hint','Source : briefing du club. Vérifiez la date et les sources aéronautiques officielles avant le vol.');
    btn(wxBody,'Ouvrir le briefing complet',()=>navigate('meteo'));
  }
  async function load(data){
    if(uid==null||home.hidden||lib.hidden)return;
    const token=++epoch;controller?.abort();controller=new AbortController();
    const current=()=>token===epoch&&uid===account()?.id;
    const date=day=dateKey();stats.replaceChildren();issues=[];notices=data.notices||[];notify();paintPins();
    refresh.disabled=true;
    const people=metric('clicclac','Pilotes inscrits'),presence=metric('clicclac','Ma prochaine présence');
    const board=allowed('board'),mechanics=allowed('mechanics');
    const planes=board||mechanics?metric(mechanics?'mechanics':'board','Machines en service'):null;
    const flights=board?metric('board','Vols terminés'):null;
    periods=data.presences||[];
    const days=periods.filter(p=>p.end>=date).map(p=>p.start<date?date:p.start).sort();
    const stay=(data.stays||[]).find(x=>x.end>date);
    booking.replaceChildren();
    if(stay)btn(booking,'Chambre '+stay.room+' réservée · '+fmt(stay.start)+' – '+fmt(stay.end),()=>go('room',stay),'hub-alert ok');
    const next=()=>{updateNext(days[0]);presence(days[0]===date?'Aujourd’hui':days[0]?fmt(days[0]):'À prévoir',days[0]?'Voir dans Clic Clac':'Je m’inscris',()=>go('presence',days[0]||date));};
    next();
    const missing=fn=>fn?.('—','Données indisponibles');
    const jobs=[];
    const request=(action,params,success,fail)=>jobs.push(api(action,params).then(x=>{if(current())success(x)}).catch(()=>{if(current())fail()}));
    request('cc_get',{date,month:date.slice(0,7)},d=>{
      const waiting=new Set((d.waiting||[]).map(String));
      const pilots=d.people.filter(p=>p.present&&!waiting.has(String(p.id))&&p.roles.some(r=>['pilote_brevete','pilote_vi','eleve_solo','eleve','instructeur','remorqueur'].includes(r)));
      const instructors=pilots.filter(p=>p.roles.includes('instructeur')).length;
      people(pilots.length,instructors+' instructeur'+(instructors>1?'s':'')+' · hors attente');
      if(d.self?.present&&!waiting.has(String(d.self.id))){days.unshift(date);next()}
    },()=>missing(people));
    count('mechanics',0);count('board',0);count('flightlog',0);
    if(planes)request(board?'board_list':'mechanics_list',{date},d=>{
      if(flights){
        const real=d.rows.filter(r=>!r.demo&&r.departure);
        flights(real.filter(r=>r.arrival).length,real.filter(r=>!r.arrival).length+' en vol');
      }
      const fleet=window.ppqActiveAircraft(d).filter(m=>m.active&&m.category!=='MATERIEL');
      if(!d.unavailable||!fleet.length){missing(planes);return}
      const blocked=fleet.filter(m=>d.unavailable[m.reg]).map(m=>m.reg);
      planes(fleet.length-blocked.length,(Array.isArray(d.fleet)?'Sur ':'Parc de référence · ')+fleet.length+' · '+blocked.length+' à l’arrêt');
      if(blocked.length){
        const dest=mechanics?'mechanics':'board';count(dest,blocked.length);
        add(blocked.length>2?blocked.length+' machines indisponibles':'Indisponible'+(blocked.length>1?'s':'')+' · '+blocked.join(', '),()=>navigate(dest),'danger');
      }
    },()=>{missing(planes);missing(flights)});
    request('my_flights_list',{date},d=>{
      const incomplete=d.rows.filter(r=>!r.type||r.type==='non renseigné'||!r.launch||!Number(r.pilot_id)||
        (['Instruction','À deux'].includes(r.type)&&!Number(r.second_id))||(r.type==='VI'&&!Number(r.vi_id))||(r.type==='VI perso'&&!r.passenger));
      if(incomplete.length){
        if(allowed('flightlog'))count('flightlog',incomplete.length);
        add(incomplete.length+' vol'+(incomplete.length>1?'s':'')+' à compléter',()=>go('mine',date),'info');
      }
    },()=>add('Mes vols · réessayer',()=>go('memberhome'),'info'));
    wxBody.replaceChildren();summary.textContent='Météo de Puivert · Chargement…';
    const signal=controller.signal;
    const timer=setTimeout(()=>{if(current())controller.abort()},16000);
    fetch('meteo.php?source=meteotable&v='+Math.floor(Date.now()/900000),{signal,cache:'no-store'})
      .then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(current())showWeather(d)})
      .catch(()=>{if(current()){summary.textContent='Météo de Puivert · Prévisions indisponibles';btn(wxBody,'Ouvrir la météo',()=>navigate('meteo'))}})
      .finally(()=>clearTimeout(timer));
    await Promise.allSettled(jobs);if(current())refresh.disabled=false;
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&uid&&!lib.hidden&&!home.hidden&&!lib.classList.contains('ppq-board-open')&&day&&day!==dateKey()){
      identify(account(),account().prenom||account().first_name||'');go('memberhome');
    }
  });
  return {identify,reset,load,notify,show};
};
