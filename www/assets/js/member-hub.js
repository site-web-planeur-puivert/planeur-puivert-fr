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
  let uid=null,epoch=0,selected=[],notices=[],issues=[],day='';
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
  const alerts=make('div',home,'hub-alerts');
  alerts.setAttribute('aria-live','polite');
  const personal=home.querySelector('.member-personal-summary');
  const booking=make('div',personal,'hub-booking');
  home.classList.add('club-home');
  home.prepend(bar,id('puBrief'),alerts,favorites);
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
      const el=id('memberSafety').querySelector('[data-unread]')||id('memberSafety');
      el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'center'});
    },'hub-alert warning');
    for(const {text,open,tone} of issues)btn(alerts,text,open,'hub-alert '+tone);
    count('memberhome',unread+issues.filter(x=>x.tone!=='ok').length);
  }
  function add(text,open,tone){issues.push({text,open,tone});notify()}
  function reset(){
    epoch++;if(panel.open)panel.close();panel.replaceChildren();
    for(const k of Object.keys(names))count(k,0);
    for(const el of [alerts,favorites,meta,greeting,booking])el.replaceChildren();
    selected=[];notices=[];issues=[];uid=null;applyTheme(false);
    for(const el of document.querySelectorAll('#puActions button'))el.style.removeProperty('order');
  }
  function identify(u,first){
    if(uid!==u.id){reset();uid=u.id;const pins=get('pins',[]);selected=Array.isArray(pins)?pins.slice(0,5):[];applyTheme(get('night',false)===true)}
    const roles=u.roles||[];
    greeting.textContent=first?'Bonjour, '+first:'Bonjour';
    meta.textContent=new Date().toLocaleDateString('fr-FR',{timeZone:'Europe/Paris',weekday:'long',day:'numeric',month:'long'});
    paintPins();
    if(id('towDayHome'))id('towDayHome').style.order=roles.includes('remorqueur')?'-4':'-2';
    if(id('myFlightsHome411'))id('myFlightsHome411').style.order='-3';
  }
  async function load(data){
    if(uid==null||home.hidden||lib.hidden)return;
    const token=++epoch;
    const current=()=>token===epoch&&uid===account()?.id;
    const date=day=dateKey();issues=[];notices=data.notices||[];notify();paintPins();
    const board=allowed('board'),mechanics=allowed('mechanics');
    const stay=(data.stays||[]).find(x=>x.end>date);
    booking.replaceChildren();
    if(stay)btn(booking,'Chambre '+stay.room+' réservée · '+fmt(stay.start)+' – '+fmt(stay.end),()=>go('room',stay),'hub-alert ok');
    const jobs=[];
    const request=(action,params,success,fail)=>jobs.push(api(action,params).then(x=>{if(current())success(x)}).catch(()=>{if(current())fail()}));
    count('mechanics',0);count('board',0);count('flightlog',0);
    if(board||mechanics)request(board?'board_list':'mechanics_list',{date},d=>{
      const fleet=window.ppqActiveAircraft(d).filter(m=>m.active&&m.category!=='MATERIEL');
      if(!d.unavailable||!fleet.length)return;
      const blocked=fleet.filter(m=>d.unavailable[m.reg]).map(m=>m.reg);
      if(blocked.length){
        const dest=mechanics?'mechanics':'board';count(dest,blocked.length);
        add(blocked.length>2?blocked.length+' machines indisponibles':'Indisponible'+(blocked.length>1?'s':'')+' · '+blocked.join(', '),()=>navigate(dest),'danger');
      }
    },()=>add('Disponibilité des machines à vérifier',()=>navigate(mechanics?'mechanics':'board'),'warning'));
    request('my_flights_list',{date},d=>{
      const incomplete=d.rows.filter(r=>!r.type||r.type==='non renseigné'||!r.launch||!Number(r.pilot_id)||
        (['Instruction','À deux'].includes(r.type)&&!Number(r.second_id))||(r.type==='VI'&&!Number(r.vi_id))||(r.type==='VI perso'&&!r.passenger));
      if(incomplete.length){
        if(allowed('flightlog'))count('flightlog',incomplete.length);
        add(incomplete.length+' vol'+(incomplete.length>1?'s':'')+' à compléter',()=>go('mine',date),'info');
      }
    },()=>add('Mes vols · réessayer',()=>go('memberhome'),'info'));
    await Promise.allSettled(jobs);
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&uid&&!lib.hidden&&!home.hidden&&!lib.classList.contains('ppq-board-open')&&day&&day!==dateKey()){
      identify(account(),account().prenom||account().first_name||'');go('memberhome');
    }
  });
  return {identify,reset,load,notify};
};
