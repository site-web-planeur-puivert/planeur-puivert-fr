// Older API responses only include the unavailability map. The fallback is
// the list accepted by mechanics_availability in this release of api.php.
window.ppqActiveAircraft = data => Array.isArray(data.fleet) ? data.fleet :
 'F-CIHG F-CIHM F-CJBA F-CGFD F-CGSN F-CFRV F-CAPT F-CKAL F-CPHI F-CEGA F-CEXK F-CFMD F-COUF F-CHCB F-CPQC F-GPPQ'.split(' ').map(reg=>({
   reg,active:true,category:reg==='F-GPPQ'?'REMORQUEUR':reg==='F-CHCB'?'TMG':'PLANEUR'
 }));
/* Dashboard built on the existing member routes and authenticated API. */
window.createMemberHub = ({api,go,account}) => {
  const id = key => document.getElementById(key);
  const lib=id('libSection'), home=id('memberHome');
  const dateKey=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
  const fmt=d=>new Date(d+'T12:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'Europe/Paris'});
  const make=(tag,parent,cls='',text='')=>{
    const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e;
  };
  const btn=(p,label,fn,cls='hub-btn')=>{
    const b=make('button',p,cls,label);b.type='button';b.onclick=fn;return b;
  };
  let uid=null,epoch=0,day='';
  const get=(k,f)=>{try{return JSON.parse(localStorage.getItem('puivert.hub.'+uid+'.'+k))??f}catch{return f}};
  const set=(k,v)=>{try{localStorage.setItem('puivert.hub.'+uid+'.'+k,JSON.stringify(v))}catch{}};
  const top=make('div',home,'hub-topline'),bar=make('div',top,'hub-head'),avatar=make('div',bar,'dir-avatar hub-avatar'),identity=make('div',bar,'hub-identity');
  const topActions=make('div',top,'hub-top-actions'),accountSlot=make('div',topActions,'hub-account-slot');
  // Move the existing controls, not copies: their handlers and IDs remain unchanged.
  const accountButtons=lib.querySelector('.member-account-buttons'),accountOrigin=accountButtons?.parentElement;
  const desktopAccount=matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)');
  function syncAccountDock(){
    const dock=desktopAccount.matches&&!home.hidden&&!lib.hidden&&!lib.classList.contains('ppq-board-open');
    if(accountButtons&&accountOrigin){
      const target=dock?accountSlot:accountOrigin;
      if(accountButtons.parentElement!==target)target.append(accountButtons);
      if(lib.classList.contains('hub-account-docked')!==dock)lib.classList.toggle('hub-account-docked',dock);
    }
  }
  const accountObserver=new MutationObserver(syncAccountDock);
  accountObserver.observe(home,{attributes:true,attributeFilter:['hidden']});
  accountObserver.observe(lib,{attributes:true,attributeFilter:['hidden','class']});
  desktopAccount.addEventListener('change',syncAccountDock);
  make('p',identity,'eyebrow','Mon espace');
  const greeting=make('h2',identity),meta=make('small',identity);
  const isNight=()=>lib.classList.contains('hub-night');
  function applyTheme(night){
    lib.classList.toggle('hub-night',night);
    document.body.classList.toggle('hub-night-nav',night&&!lib.hidden);
    if(uid!=null)set('night',night);
  }
  const unread=make('button',topActions,'hub-unread');unread.type='button';unread.hidden=true;
  const dot=make('span',unread,'hub-unread-dot');dot.setAttribute('aria-hidden','true');
  const copy=make('span',unread,'hub-unread-copy'),messageTitle=make('strong',copy,'hub-unread-title'),messagePreview=make('span',copy,'hub-unread-preview');
  const arrow=make('span',unread,'hub-unread-arrow','›');arrow.setAttribute('aria-hidden','true');
  let messageThread=null;
  unread.onclick=()=>{if(messageThread!=null)go('message',messageThread)};
  function paintUnread(d){
    const m=d?.latest_unread;
    messageThread=m?.thread_id??null;unread.hidden=messageThread==null;
    messageTitle.textContent=m?'Message non lu · '+m.from_name:'';
    messagePreview.textContent=m?.text||'';
  }
  const alerts=make('div',home,'hub-alerts');
  alerts.setAttribute('aria-live','polite');
  const personal=home.querySelector('.member-personal-summary');
  const booking=make('div',personal,'hub-booking');
  home.classList.add('club-home');
  home.prepend(top,id('puBrief'),alerts);syncAccountDock();
  function add(text,open,tone){btn(alerts,text,open,'hub-alert '+tone)}
  function reset(){
    epoch++;
    for(const el of [avatar,alerts,meta,greeting,booking])el.replaceChildren();
    paintUnread(null);uid=null;applyTheme(false);
    for(const el of document.querySelectorAll('#puActions button'))el.style.removeProperty('order');
  }
  function identify(u,first){
    if(uid!==u.id){reset();uid=u.id;applyTheme(get('night',false)===true)}
    const roles=u.roles||[];
    greeting.textContent=first?'Bonjour '+first:'Bonjour';
    meta.textContent=new Date().toLocaleDateString('fr-FR',{timeZone:'Europe/Paris',weekday:'long',day:'numeric',month:'long'});
    if(id('towDayHome'))id('towDayHome').style.order=roles.includes('remorqueur')?'-4':'-2';
    if(id('myFlightsHome411'))id('myFlightsHome411').style.order='-3';
  }
  // Photo du membre connecté, sinon ses initiales comme dans l'annuaire.
  function paintAvatar(photo){
    const u=account();avatar.replaceChildren();avatar.setAttribute('aria-hidden','true');
    if(photo){const img=make('img',avatar);img.alt='';img.src=photo;return;}
    const names=[u?.prenom,u?.nom].filter(Boolean);
    avatar.textContent=(names.length?names:[u?.username||'•']).map(x=>x[0].toUpperCase()).join('');
  }
  async function load(data){
    if(uid==null||home.hidden||lib.hidden)return;
    const token=++epoch;
    const current=()=>token===epoch&&uid===account()?.id;
    const date=day=dateKey();alerts.replaceChildren();
    const stay=(data.stays||[]).find(x=>x.end>date);
    booking.replaceChildren();
    if(stay)btn(booking,'Chambre '+stay.room+' réservée · '+fmt(stay.start)+' – '+fmt(stay.end),()=>go('room',stay),'hub-alert ok');
    const jobs=[];
    const request=(action,params,success,fail)=>jobs.push(api(action,params).then(x=>{if(current())success(x)}).catch(()=>{if(current())fail()}));
    request('msg_unread',{},paintUnread,()=>paintUnread(null));
    request('member_account_get',{},d=>paintAvatar(d.profile?.photo),()=>{if(!avatar.hasChildNodes())paintAvatar('')});
    request('my_flights_list',{date},d=>{
      const incomplete=d.rows.filter(r=>!r.type||r.type==='non renseigné'||!r.launch||!Number(r.pilot_id)||
        (['Instruction','À deux'].includes(r.type)&&!Number(r.second_id))||(r.type==='VI'&&!Number(r.vi_id))||(r.type==='VI perso'&&!r.passenger));
      if(incomplete.length){
        add(incomplete.length+' vol'+(incomplete.length>1?'s':'')+' à compléter',()=>go('mine',date),'info');
      }
    },()=>add('Mes vols · réessayer',()=>go('memberhome'),'info'));
    await Promise.allSettled(jobs);
  }
  document.addEventListener('ppq-message-preview',e=>{
    if(uid!=null&&uid===account()?.id&&e.detail?.uid===uid)paintUnread(e.detail.data);
  });
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&uid&&!lib.hidden&&!home.hidden&&!lib.classList.contains('ppq-board-open')&&day&&day!==dateKey()){
      identify(account(),account().prenom||account().first_name||'');go('memberhome');
    }
  });
  return {identify,reset,load,isNight,setNight:applyTheme};
};
