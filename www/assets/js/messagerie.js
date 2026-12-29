/* Messagerie membres : boîte de réception + fil en bulles façon iMessage.
   Contenus : texte, documents du site, sondages, demandes avec inscription, journées Clic Clac.
   Groupes : conversations à plusieurs, nommées, avec ajout/départ ; groupes rapides par qualification. */
(()=>{
  let ctx=null,root=null,me=0,threads=[],contacts=null,current=null,mode='list',query='',poll=0,badgeTimer=0,seq=0;
  let draft={to:[],subject:'',text:'',docs:[]};
  const ROLE_GROUPS=[['pilote_vi','Pilotes VI'],['instructeur','Instructeurs'],['remorqueur','Remorqueurs'],['treuilleur','Treuilleurs'],
    ['pilote_brevete','Pilotes brevetés'],['eleve_solo','Élèves lâchés'],['eleve','Élèves'],['responsable_plateforme','Responsables plateforme']];
  const CC_ROLES=[['pilote_vi','Pilote VI'],['instructeur','Instructeur'],['remorqueur','Pilote remorqueur'],['treuilleur','Treuilleur'],['pilote_brevete','Pilote breveté'],['eleve_solo','Élève lâché'],['eleve','Élève en double'],['responsable_plateforme','Responsable plateforme'],['moniteur_simulateur','Moniteur simulateur']];
  const roleLabel=k=>(CC_ROLES.find(r=>r[0]===k)||[,k])[1];
  const nav=()=>document.querySelector('#adminNav [data-admin-tab="messages"]');
  const el=(tag,parent,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;if(parent)parent.append(e);return e;};
  const btn=(parent,text,fn,cls='btn small')=>{const b=el('button',parent,cls,text);b.type='button';b.onclick=fn;return b;};
  const toast=msg=>{const t=el('p',document.body,'msg-toast',msg);setTimeout(()=>t.remove(),4000);};
  const fail=e=>toast(e.message||String(e));
  const initials=n=>(n||'?').split(/[\s.-]+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join('');
  const hue=id=>(Number(id)*47)%360;
  const first=n=>(n||'').split(' ')[0];
  function avatar(parent,people){
    const a=el('span',parent,'msg-avatar'+(people.length>1?' group':''));
    for(const p of people.slice(0,people.length>1?2:1)){const s=el('span',a,'',initials(p.name));s.style.setProperty('--h',hue(p.id));}
    return a;
  }
  const others=t=>t.members.filter(p=>p.id!==me);
  const names=t=>{const o=others(t);return o.length?o.map(p=>o.length>2?first(p.name):p.name).join(', '):'Moi';};
  const title=t=>t.subject||names(t);
  const dayKey=d=>new Date(d).toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
  const tz={timeZone:'Europe/Paris'};
  function when(d,long){
    const x=new Date(d),k=dayKey(x),hm=x.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',...tz});
    if(k===dayKey(Date.now()))return hm;
    if(k===dayKey(Date.now()-864e5))return long?'Hier '+hm:'Hier';
    return x.toLocaleDateString('fr-FR',{day:'numeric',month:'short',...(long?{hour:'2-digit',minute:'2-digit'}:{}),...tz});
  }
  const fmtDate=d=>d?new Date(d+'T12:00:00Z').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}):'';
  function setBadge(n){
    document.body.classList.toggle('ppq-msg-unread',n>0);
    const b=nav();if(!b)return;
    if(n>0)b.dataset.unread=n>99?'99+':String(n);else delete b.dataset.unread;
  }
  async function refreshBadge(){
    if(!ctx||!ctx.account()||document.hidden)return;
    const uid=ctx.account()?.id;
    try{const data=await ctx.api('msg_unread');if(ctx.account()?.id!==uid)return;setBadge(data.unread);
      document.dispatchEvent(new CustomEvent('ppq-message-preview',{detail:{uid,data}}));
    }catch{}
  }
  function startBadge(){clearInterval(badgeTimer);badgeTimer=setInterval(refreshBadge,60000);refreshBadge();}

  /* ---------- fenêtres façon Apple : un clic à côté ferme ---------- */
  function overlay(cls,onClose){
    const back=el('div',document.body,'msg-overlay '+cls);
    const close=()=>{if(!back.isConnected||back.classList.contains('out'))return;back.classList.add('out');document.removeEventListener('keydown',esc);setTimeout(()=>back.remove(),180);onClose?.();};
    const esc=e=>{if(e.key==='Escape')close()};
    back.addEventListener('pointerdown',e=>{back.downOnBack=e.target===back});
    back.addEventListener('click',e=>{if(e.target===back&&back.downOnBack)close()});
    document.addEventListener('keydown',esc);
    return {back,close};
  }
  // Feuille d'actions (menu « + », confirmations).
  function sheet(items,head){
    const {back,close}=overlay('msg-sheet-back');
    const box=el('div',back,'msg-sheet');box.setAttribute('role','menu');
    const group=el('div',box,'msg-sheet-group');
    if(head)el('p',group,'msg-sheet-head',head);
    for(const it of items){
      const b=btn(group,'',()=>{close();it.fn()},'msg-sheet-item'+(it.danger?' danger':''));b.setAttribute('role','menuitem');
      if(it.icon)el('span',b,'msg-sheet-icon',it.icon);
      const tx=el('span',b,'msg-sheet-text');el('strong',tx,'',it.label);if(it.sub)el('small',tx,'',it.sub);
    }
    btn(box,'Annuler',close,'msg-sheet-cancel');
    setTimeout(()=>group.querySelector('button')?.focus(),30);
    return close;
  }
  // Carte modale : « Annuler » à gauche, titre au centre, action à droite.
  function card(titleText,actionText,build,onAction){
    const {back,close}=overlay('msg-card-back');
    const box=el('form',back,'msg-card');box.noValidate=true;
    const head=el('div',box,'msg-card-head');
    btn(head,'Annuler',close,'msg-card-link');
    el('strong',head,'',titleText);
    const go=el('button',head,'msg-card-link strong',actionText||'');go.type='submit';go.hidden=!actionText;
    const body=el('div',box,'msg-card-body');
    const api=build(body,close)||{};
    box.onsubmit=async e=>{e.preventDefault();if(go.disabled)return;go.disabled=true;try{if(await onAction(api)!==false)close();}catch(err){fail(err)}finally{go.disabled=false}};
    setTimeout(()=>body.querySelector('input,textarea')?.focus(),40);
    return {close,go};
  }
  const field=(parent,label,attrs={})=>{const l=el('label',parent,'msg-form-row');el('span',l,'',label);const i=el(attrs.tag||'input',l);for(const [k,v] of Object.entries(attrs))if(k!=='tag')i[k]=v;return i;};

  /* ---------- rendu principal ---------- */
  // Historique : une conversation ouverte = une étape, le retour du navigateur ramène à la liste.
  const track=(view,id)=>{const n=window.ppqMemberNav;n?.write('messages',{view,id},!!n.route()?.view);};
  function toList(refresh){
    current=null;mode='list';stopPoll();shell();
    const go=()=>{window.ppqMemberNav?.write('messages');if(refresh)loadList().catch(fail);};
    if(window.ppqMemberNav)window.ppqMemberNav.back('messages',{},go);else go();
  }
  function shell(){
    if(!root)return;
    root.replaceChildren();
    const box=el('div',root,'msg-app');box.dataset.mode=mode;
    const side=el('aside',box,'msg-side'),main=el('section',box,'msg-main');
    const head=el('div',side,'msg-side-head');
    el('h3',head,'','Messages');
    const nw=btn(head,'',()=>compose(),'msg-icon-btn msg-new');nw.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
    nw.title='Nouveau message';nw.setAttribute('aria-label','Nouveau message');
    const search=el('input',side,'msg-search');search.type='search';search.placeholder='Rechercher';search.value=query;
    search.setAttribute('aria-label','Rechercher dans les messages');
    const list=el('div',side,'msg-list');list.setAttribute('role','list');
    search.oninput=()=>{query=search.value;paintList(list)};
    paintList(list);
    if(mode==='thread'&&current)paintThread(main);
    else if(mode==='new')paintCompose(main);
    else{const e=el('div',main,'msg-empty');el('span',e,'msg-empty-icon','💬');el('p',e,'',threads.length?'Choisissez une conversation':'Aucun message pour l’instant');btn(e,'Nouveau message',()=>compose(),'btn small primary');}
  }
  function paintList(list){
    list.replaceChildren();
    const q=query.trim().toLocaleLowerCase('fr');
    const rows=threads.filter(t=>!q||[t.subject,names(t),t.last?.text||''].join(' ').toLocaleLowerCase('fr').includes(q));
    if(!rows.length)el('p',list,'hint msg-none',q?'Aucun résultat.':'Votre boîte est vide.');
    for(const t of rows){
      const wrap=el('div',list,'msg-swipe');wrap.setAttribute('role','listitem');
      const del=btn(wrap,'',()=>confirmDelete(t),'msg-swipe-del');del.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
      del.tabIndex=-1;del.setAttribute('aria-label','Supprimer');
      const r=el('button',wrap,'msg-row'+(t.unread?' unread':'')+(current?.id===t.id?' active':''));r.type='button';
      avatar(r,others(t).length?others(t):t.members);
      const body=el('span',r,'msg-row-body');
      const top=el('span',body,'msg-row-top');el('strong',top,'msg-row-names',title(t));el('time',top,'',t.last?when(t.last.at):'');
      if(t.subject)el('span',body,'msg-row-subject',names(t));
      const who=t.last&&t.last.from===me?'Vous : ':t.last&&others(t).length>1&&t.last.from?first(t.members.find(p=>p.id===t.last.from)?.name)+' : ':'';
      el('span',body,'msg-row-snippet',t.last?who+t.last.text:'');
      if(t.unread)el('span',r,'msg-dot').setAttribute('aria-label',t.unread+' non lu'+(t.unread>1?'s':''));
      r.onclick=()=>{if(Number(r.dataset.swipeUntil||0)>Date.now())return;if(wrap.classList.contains('open')){wrap.classList.remove('open');del.tabIndex=-1;return;}openThread(t.id)};
      r.oncontextmenu=e=>{e.preventDefault();if(matchMedia('(pointer:coarse)').matches)return;sheet([{icon:'🗑',label:'Supprimer la conversation',danger:true,fn:()=>confirmDelete(t)}],title(t));};
      swipeable(wrap,r,t);
    }
  }
  // Un balayage horizontal révèle l’action. La suppression reste une action explicite.
  function swipeable(wrap,row,t){
    let x0=0,y0=0,dx=0,base=0,lock=null,tracking=false,settle=0;
    const del=wrap.querySelector('.msg-swipe-del'),width=()=>del.offsetWidth||92;
    function setOpen(on){wrap.classList.toggle('open',on);del.tabIndex=on?0:-1;}
    row.addEventListener('touchstart',e=>{
      if(e.touches.length!==1)return;clearTimeout(settle);wrap.classList.remove('drag');
      const p=e.touches[0];x0=p.clientX;y0=p.clientY;base=wrap.classList.contains('open')?-width():0;dx=base;lock=null;tracking=true;row.style.transition='none';
      for(const o of wrap.parentNode.querySelectorAll('.msg-swipe.open'))if(o!==wrap){o.classList.remove('open');const b=o.querySelector('.msg-swipe-del');if(b)b.tabIndex=-1;}
    },{passive:true});
    row.addEventListener('touchmove',e=>{
      if(!tracking||e.touches.length!==1)return;
      const p=e.touches[0],mx=p.clientX-x0,my=p.clientY-y0;
      if(lock===null&&(Math.abs(mx)>8||Math.abs(my)>8))lock=Math.abs(mx)>Math.abs(my)*1.3?'x':'y';
      if(lock!=='x')return;
      if(e.cancelable)e.preventDefault();wrap.classList.add('drag');dx=Math.min(0,Math.max(-width(),base+mx));row.style.transform='translateX('+dx+'px)';
    },{passive:false});
    function finish(cancelled){
      if(!tracking)return;tracking=false;
      if(lock==='x'){row.dataset.swipeUntil=String(Date.now()+350);setOpen(cancelled?base<0:dx<-width()/2);}
      row.style.transition='';row.style.transform='';if(lock==='x')settle=setTimeout(()=>wrap.classList.remove('drag'),260);else wrap.classList.remove('drag');lock=null;
    }
    row.addEventListener('touchend',()=>finish(false));row.addEventListener('touchcancel',()=>finish(true));
  }
  function confirmDelete(t){
    root?.querySelectorAll('.msg-swipe.open,.msg-swipe.drag').forEach(w=>{
      const row=w.querySelector('.msg-row'),del=w.querySelector('.msg-swipe-del');
      w.classList.remove('open','drag');
      if(row){row.style.transition='none';row.style.transform='';requestAnimationFrame(()=>{row.style.transition='';});}
      if(del)del.tabIndex=-1;
    });
    sheet([{icon:'🗑',label:'Supprimer',sub:'La conversation et son historique disparaissent pour vous. Elle est effacée du site quand tous les participants l’ont supprimée.',danger:true,fn:async()=>{
      try{await ctx.api('msg_delete',{id:t.id});if(current?.id===t.id)toList(true);else await loadList();}catch(e){fail(e)}}}],'Supprimer « '+title(t)+' » ?');
  }
  function paintThread(main){
    const t=current;
    const head=el('header',main,'msg-head');
    btn(head,'‹',()=>toList(),'msg-back').setAttribute('aria-label','Retour aux messages');
    const who=btn(head,'',()=>groupInfo(t),'msg-head-who');who.title='Infos de la conversation';
    avatar(who,others(t).length?others(t):t.members);
    const tt=el('span',who,'msg-head-title');
    el('strong',tt,'',title(t));
    el('small',tt,'',(t.subject?names(t)+' · ':'')+t.members.length+' participant'+(t.members.length>1?'s':'')+' ›');
    const info=btn(head,'ⓘ',()=>groupInfo(t),'msg-icon-btn');info.setAttribute('aria-label','Infos de la conversation');
    const scroll=el('div',main,'msg-scroll');
    let lastDay='',lastFrom=-1,lastAt=0;
    const mine=t.messages.filter(m=>m.from===me&&m.kind!=='event').at(-1);
    const group=t.members.length>2;
    for(const m of t.messages){
      const d=dayKey(m.at);
      if(d!==lastDay){el('div',scroll,'msg-day',when(m.at,true));lastDay=d;lastFrom=-1;}
      if(m.kind==='event'){el('div',scroll,'msg-event',m.text);lastFrom=-1;continue;}
      if(m.kind==='deleted'){const dr=el('div',scroll,'msg-bubble-row '+(m.from===me?'me':'them'));el('div',dr,'msg-bubble msg-deleted',m.from===me?'Vous avez supprimé ce message':'Message supprimé');lastFrom=-1;continue;}
      const self=m.from===me,gap=new Date(m.at)-lastAt>600000;
      const row=el('div',scroll,'msg-bubble-row '+(self?'me':'them')+(lastFrom===m.from&&!gap?' cont':'')+(m.kind!=='text'?' wide':''));
      if(!self&&group&&(lastFrom!==m.from||gap))el('span',row,'msg-from',m.from_name);
      messageActions(row,t,m);
      if(m.kind==='poll')paintPoll(row,t,m);
      else if(m.kind==='request')paintRequest(row,t,m);
      else if(m.kind==='day')paintDay(row,m);
      else{
        const b=el('div',row,'msg-bubble');b.title=when(m.at,true);
        if(m.text)el('p',b,'',m.text);
        for(const d of m.docs){
          const c=el('button',b,'msg-doc'+(d.available?'':' off'));c.type='button';
          el('span',c,'msg-doc-icon','📄');const tx=el('span',c,'msg-doc-text');el('strong',tx,'',d.title);
          el('small',tx,'',d.available?(d.category||'Document du club')+' · Ouvrir':'Non accessible');
          c.onclick=()=>{if(d.available)ctx.openDoc(d.id)};c.disabled=!d.available;
        }
      }
      if(mine&&m.id===mine.id){
        const o=others(t),readers=o.filter(p=>(t.read_by[p.id]||0)>=m.id);
        el('small',row,'msg-status',readers.length&&readers.length===o.length?'Lu':readers.length?'Lu par '+readers.map(p=>first(p.name)).join(', '):'Distribué');
      }
      lastFrom=m.from;lastAt=new Date(m.at);
    }
    composer(main,()=>ctx.api('msg_send',{thread:t.id,text:draft.text,docs:JSON.stringify(draft.docs.map(d=>d.id))}),t.id);
    requestAnimationFrame(()=>{scroll.scrollTop=scroll.scrollHeight});
  }
  // Appui long (téléphone) ou clic droit (ordi) sur un message : supprimer.
  function messageActions(row,t,m){
    const open=()=>{const items=[];
      if(m.from===me)items.push({icon:'🗑',label:'Supprimer pour tous',sub:'Le message est remplacé par « Message supprimé » chez chacun.',danger:true,fn:()=>act('msg_unsend',{id:t.id,msg:m.id,scope:'all'})});
      items.push({icon:'🙈',label:'Supprimer pour moi',sub:'Les autres le gardent.',danger:m.from!==me,fn:()=>act('msg_unsend',{id:t.id,msg:m.id,scope:'me'})});
      sheet(items,'Ce message');};
    row.addEventListener('contextmenu',e=>{if(e.target.closest('input,textarea'))return;e.preventDefault();open();});
    let timer=0,x0=0,y0=0;
    row.addEventListener('touchstart',e=>{const p=e.touches[0];x0=p.clientX;y0=p.clientY;timer=setTimeout(()=>{timer=0;row.classList.add('pressed');navigator.vibrate?.(10);open();setTimeout(()=>row.classList.remove('pressed'),300);},480);},{passive:true});
    const stop=()=>{clearTimeout(timer);timer=0};
    row.addEventListener('touchmove',e=>{const p=e.touches[0];if(Math.abs(p.clientX-x0)>8||Math.abs(p.clientY-y0)>8)stop();},{passive:true});
    row.addEventListener('touchend',e=>{if(!timer&&row.classList.contains('pressed'))e.preventDefault();stop();});
    row.addEventListener('touchcancel',stop);
  }
  async function act(action,data){try{const r=await ctx.api(action,data);current=r.thread;shell();}catch(e){fail(e)}}
  function paintPoll(row,t,m){
    const p=m.poll,c=el('div',row,'msg-card-msg');
    el('small',c,'msg-kind','📊 Sondage'+(p.multi?' · plusieurs choix':'')+(p.closed?' · clos':''));
    el('strong',c,'msg-card-title',p.question);
    const max=Math.max(1,...p.counts);
    p.options.forEach((o,i)=>{
      const on=p.mine.includes(i);
      const b=btn(c,'',()=>{if(p.closed)return;const ch=p.multi?(on?p.mine.filter(x=>x!==i):[...p.mine,i]):(on?[]:[i]);act('msg_vote',{id:t.id,msg:m.id,choices:JSON.stringify(ch)});},'msg-opt'+(on?' on':''));
      b.disabled=p.closed;b.style.setProperty('--w',(p.counts[i]/max*100)+'%');
      el('span',b,'msg-opt-check',on?'✓':'');el('span',b,'msg-opt-label',o);el('span',b,'msg-opt-n',p.counts[i]||'');
      if(p.voters[i].length)b.title=p.voters[i].join(', ');
    });
    const foot=el('div',c,'msg-card-foot');el('small',foot,'',p.total+' votant'+(p.total>1?'s':''));
    if(m.from===me)btn(foot,p.closed?'Rouvrir':'Clore',()=>act('msg_close',{id:t.id,msg:m.id}),'msg-link');
  }
  function paintRequest(row,t,m){
    const r=m.request,c=el('div',row,'msg-card-msg');
    el('small',c,'msg-kind','🙋 Demande'+(r.role?' · '+roleLabel(r.role):'')+(r.closed?' · close':''));
    el('strong',c,'msg-card-title',r.title);
    if(r.date)el('span',c,'msg-card-when','📅 '+fmtDate(r.date)+(r.time?' · '+r.time.replace(':','h'):''));
    if(r.note)el('p',c,'msg-card-note',r.note);
    const n=r.signups.length;
    el('small',c,'msg-card-count',n+(r.slots?' / '+r.slots:'')+' inscrit'+(n>1?'s':'')+(n?' : '+r.signups.map(s=>s.id===me?'vous':first(s.name)).join(', '):''));
    const acts=el('div',c,'msg-card-actions');
    if(!r.closed){
      const full=r.slots&&n>=r.slots&&!r.mine;
      const b=btn(acts,r.mine?'Me désinscrire':full?'Complet':!r.can?'Réservé aux '+roleLabel(r.role).toLowerCase()+'s':'Je m’inscris',()=>act('msg_signup',{id:t.id,msg:m.id,on:r.mine?'0':'1'}),r.mine?'btn small':'btn small primary');b.disabled=!!full||(!r.can&&!r.mine);
      if(r.role&&!r.mine&&r.can)el('small',c,'msg-card-hint','Vous serez inscrit comme '+roleLabel(r.role).toLowerCase()+' dans Clic Clac.');
    }
    if(r.date&&ctx.openClicClac)btn(acts,'Voir dans Clic Clac',()=>ctx.openClicClac(r.date),'btn small');
    if(m.from===me)btn(acts,r.closed?'Rouvrir':'Clore',()=>act('msg_close',{id:t.id,msg:m.id}),'msg-link');
  }
  function paintDay(row,m){
    const c=el('div',row,'msg-card-msg');
    el('small',c,'msg-kind','📅 Clic Clac');
    el('strong',c,'msg-card-title',fmtDate(m.day.date).replace(/^./,x=>x.toUpperCase()));
    if(m.day.note)el('p',c,'msg-card-note',m.day.note);
    if(ctx.openClicClac)btn(el('div',c,'msg-card-actions'),'Ouvrir dans Clic Clac',()=>ctx.openClicClac(m.day.date),'btn small primary');
  }
  function paintCompose(main){
    const head=el('header',main,'msg-head');
    btn(head,'‹',()=>toList(),'msg-back').setAttribute('aria-label','Retour aux messages');
    el('strong',head,'msg-head-title','Nouveau message');
    const form=el('div',main,'msg-compose');
    const nameRow=el('label',null,'msg-field');el('span',nameRow,'msg-label','Objet :');
    const si=el('input',nameRow,'msg-name-input');si.maxLength=150;si.placeholder='Nom du groupe ou objet (facultatif)';si.value=draft.subject;si.oninput=()=>{draft.subject=si.value};
    recipientsField(form,draft.to,null,[],label=>{if(!draft.subject){draft.subject=label;si.value=label;}});
    form.append(nameRow);
    el('div',main,'msg-scroll');
    composer(main,async()=>{
      if(!draft.to.length)throw Error('Choisissez au moins un destinataire.');
      return ctx.api('msg_send',{to:JSON.stringify(draft.to.map(p=>p.id)),subject:draft.subject,text:draft.text,docs:JSON.stringify(draft.docs.map(d=>d.id))});
    },null);
  }
  // Champ « À : » avec puces, suggestions de membres et de groupes par qualification.
  function recipientsField(form,list,changed,exclude=[],onGroup){
    const toRow=el('div',form,'msg-field msg-to');el('span',toRow,'msg-label','À :');
    const chips=el('span',toRow,'msg-chips');
    const input=el('input',toRow,'msg-to-input');input.setAttribute('aria-label','Destinataires');input.autocomplete='off';
    const sugg=el('div',form,'msg-sugg');sugg.hidden=true;
    const paintChips=()=>{chips.replaceChildren();for(const p of list){const c=el('span',chips,'msg-chip',p.name);btn(c,'×',()=>{list.splice(list.indexOf(p),1);paintChips();input.focus()},'msg-chip-x').setAttribute('aria-label','Retirer '+p.name);}input.placeholder=list.length?'':'Membre ou groupe';changed?.();};
    const addAll=ps=>{for(const c of ps)if(!list.some(x=>x.id===c.id))list.push(c);input.value='';paintChips();show();input.focus();};
    const show=()=>{
      const q=input.value.trim().toLocaleLowerCase('fr');sugg.replaceChildren();
      const pool=(contacts||[]).filter(c=>!exclude.includes(c.id));
      const groups=ROLE_GROUPS.map(([k,label])=>({label,people:pool.filter(c=>c.roles?.includes(k))})).filter(g=>g.people.length&&(!q||g.label.toLocaleLowerCase('fr').includes(q)));
      const people=pool.filter(c=>!list.some(x=>x.id===c.id)&&(!q||c.name.toLocaleLowerCase('fr').includes(q))).slice(0,q?12:60);
      if(groups.length)el('small',sugg,'msg-sugg-cat','Groupes');
      for(const g of groups){const o=el('button',sugg,'msg-sugg-row');o.type='button';const a=el('span',o,'msg-avatar');el('span',a,'msg-group-icon','👥');
        const tx=el('span',o,'msg-sugg-text');el('span',tx,'',g.label);el('small',tx,'',g.people.length+' membre'+(g.people.length>1?'s':''));
        o.onmousedown=e=>e.preventDefault();o.onclick=()=>{if(!list.length)onGroup?.(g.label);addAll(g.people)};}
      if(people.length)el('small',sugg,'msg-sugg-cat','Membres');
      for(const c of people){const o=el('button',sugg,'msg-sugg-row');o.type='button';avatar(o,[c]);el('span',o,'',c.name);
        o.onmousedown=e=>e.preventDefault();o.onclick=()=>addAll([c]);}
      sugg.hidden=!sugg.childElementCount||document.activeElement!==input;
    };
    input.oninput=show;input.onfocus=show;input.onblur=()=>setTimeout(()=>{sugg.hidden=true},150);
    input.onkeydown=e=>{
      if(e.key==='Backspace'&&!input.value&&list.length){list.pop();paintChips();}
      if(e.key==='Enter'){e.preventDefault();sugg.querySelector('button')?.click();}
      if(e.key==='Escape'&&!sugg.hidden){e.stopPropagation();sugg.hidden=true;}
    };
    paintChips();
    if(!contacts)ctx.api('msg_contacts').then(r=>{contacts=r.contacts;if(document.activeElement===input)show()}).catch(fail);
    setTimeout(()=>input.focus(),0);
    return input;
  }
  function composer(main,send,threadId){
    const box=el('form',main,'msg-composer');
    const att=el('div',box,'msg-attached');
    const paintAtt=()=>{att.replaceChildren();att.hidden=!draft.docs.length;for(const d of draft.docs){const c=el('span',att,'msg-chip','📄 '+d.title);btn(c,'×',()=>{draft.docs=draft.docs.filter(x=>x.id!==d.id);paintAtt()},'msg-chip-x').setAttribute('aria-label','Retirer '+d.title);}};
    paintAtt();
    const line=el('div',box,'msg-compose-line');
    const plus=btn(line,'+',()=>plusMenu(paintAtt,threadId),'msg-attach');plus.title='Joindre';plus.setAttribute('aria-label','Joindre un document, un sondage, une demande…');
    const ta=el('textarea',line,'msg-input');ta.rows=1;ta.placeholder='Message';ta.maxLength=8000;ta.value=draft.text;ta.setAttribute('aria-label','Message');
    const grow=()=>{ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,160)+'px'};
    ta.oninput=()=>{draft.text=ta.value;grow()};setTimeout(grow,0);
    ta.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();box.requestSubmit();}};
    const go=el('button',line,'msg-send','↑');go.type='submit';go.setAttribute('aria-label','Envoyer');
    box.onsubmit=async e=>{
      e.preventDefault();if(go.disabled)return;
      if(!draft.text.trim()&&!draft.docs.length){ta.focus();return;}
      go.disabled=true;
      try{const r=await send();draft={to:[],subject:'',text:'',docs:[]};await done(r);}
      catch(err){fail(err)}finally{go.disabled=false}
    };
  }
  async function done(r){me=r.me;current=r.thread;mode='thread';track('thread',current.id);await loadList(true);startPoll();}
  // Envoi d'un contenu spécial : dans la conversation ouverte, ou dans une nouvelle avec les destinataires choisis.
  async function sendSpecial(threadId,data){
    if(threadId)return done(await ctx.api('msg_send',{thread:threadId,...data}));
    if(!draft.to.length)throw Error('Choisissez d’abord les destinataires.');
    const r=await ctx.api('msg_send',{to:JSON.stringify(draft.to.map(p=>p.id)),subject:draft.subject,...data});
    draft={to:[],subject:'',text:'',docs:[]};return done(r);
  }
  function plusMenu(paintAtt,threadId){
    if(!threadId&&!draft.to.length){toast('Choisissez d’abord les destinataires.');return;}
    sheet([
      {icon:'📄',label:'Documents du site',sub:'Joindre un ou plusieurs documents',fn:()=>pickDocs(paintAtt)},
      {icon:'📊',label:'Sondage',sub:'Une question, plusieurs réponses',fn:()=>newPoll(threadId)},
      {icon:'🙋',label:'Demande avec inscription',sub:'Ex. besoin d’un pilote VI samedi',fn:()=>newRequest(threadId)},
      {icon:'📅',label:'Journée Clic Clac',sub:'Partager un jour du planning',fn:()=>newDay(threadId)}
    ]);
  }
  function newPoll(threadId){
    card('Sondage','Envoyer',body=>{
      const q=field(body,'Question',{maxLength:300,placeholder:'Ex. Repas de fin de saison ?'});
      const opts=el('div',body,'msg-form-group');el('span',opts,'msg-form-label','Réponses');
      const inputs=[];
      const add=()=>{const i=el('input',opts,'msg-form-opt');i.maxLength=120;i.placeholder='Réponse '+(inputs.length+1);inputs.push(i);
        i.oninput=()=>{if(i===inputs.at(-1)&&i.value&&inputs.length<12)add();};};
      add();add();
      const multi=el('label',body,'msg-form-switch');const cb=el('input',multi);cb.type='checkbox';el('span',multi,'','Plusieurs réponses possibles');
      return {q,inputs,cb};
    },({q,inputs,cb})=>{
      const options=inputs.map(i=>i.value.trim()).filter(Boolean);
      if(!q.value.trim())throw Error('Écrivez la question.');if(options.length<2)throw Error('Au moins 2 réponses.');
      return sendSpecial(threadId,{kind:'poll',question:q.value.trim(),options:JSON.stringify(options),multi:cb.checked?'1':'0'});
    });
  }
  function newRequest(threadId){
    card('Demande','Envoyer',body=>{
      // Menu déroulant façon iOS (le site remplace les <select> natifs par son propre sélecteur).
      const rl=el('div',body,'msg-form-row');el('span',rl,'','Rôle recherché (inscrit dans Clic Clac)');
      const role=btn(rl,'',()=>{const box=rl.querySelector('.msg-menu');if(box){box.remove();return;}const m=el('div',rl,'msg-menu');m.setAttribute('role','listbox');
        for(const [v,l] of opts){const o=btn(m,'',()=>{set(v);m.remove();},'msg-menu-item'+(v===role.value?' on':''));o.setAttribute('role','option');el('span',o,'msg-menu-check',v===role.value?'✓':'');el('span',o,'',l);}
        m.querySelector('.on')?.scrollIntoView({block:'nearest'});},'msg-select');
      const opts=[['','Aucun rôle (simple inscription)'],...CC_ROLES];
      body.addEventListener('pointerdown',e=>{if(!e.target.closest('.msg-menu,.msg-select'))rl.querySelector('.msg-menu')?.remove();});
      const set=v=>{role.value=v;role.textContent=(opts.find(o=>o[0]===v)||opts[0])[1];role.onchange?.();};
      set('');
      const ti=field(body,'Quoi ?',{maxLength:200,placeholder:'Ex. Besoin d’un pilote VI'});
      role.onchange=()=>{if(role.value&&(!ti.value||ti.dataset.auto)){ti.value='Besoin : '+roleLabel(role.value).toLowerCase();ti.dataset.auto='1';}};ti.oninput=()=>{delete ti.dataset.auto};
      const row=el('div',body,'msg-form-pair');
      const d=field(row,'Jour',{type:'date'});const h=field(row,'Heure',{type:'time'});
      const s=field(body,'Places (vide = sans limite)',{type:'number',min:0,max:200,inputMode:'numeric'});
      const n=field(body,'Détails',{tag:'textarea',maxLength:2000,rows:3,placeholder:'Facultatif'});
      return {ti,d,h,s,n,role};
    },({ti,d,h,s,n,role})=>{
      if(!ti.value.trim())throw Error('Décrivez la demande.');if(role.value&&!d.value)throw Error('Choisissez le jour.');
      return sendSpecial(threadId,{kind:'request',role:role.value,title:ti.value.trim(),date:d.value,time:h.value,slots:s.value||'0',note:n.value.trim()});
    });
  }
  function newDay(threadId){
    card('Journée Clic Clac','Envoyer',body=>{
      const d=field(body,'Jour',{type:'date'});d.value=dayKey(Date.now());
      const n=field(body,'Message',{maxLength:500,placeholder:'Ex. Qui vient voler ?'});
      return {d,n};
    },({d,n})=>{if(!d.value)throw Error('Choisissez un jour.');return sendSpecial(threadId,{kind:'day',date:d.value,note:n.value.trim()});});
  }
  function pickDocs(paintAtt){
    const lib=ctx.docs()||{categories:[],documents:[]};
    const docs=(lib.documents||[]).filter(d=>!d.youtube_id);
    const cat=id=>lib.categories.find(c=>String(c.id)===String(id))?.name||'Documents';
    const chosen=new Set(draft.docs.map(d=>d.id));
    let go=null;const label=()=>{if(go)go.textContent=chosen.size?'Joindre ('+chosen.size+')':'Joindre';};
    ({go}=card('Documents','Joindre',body=>{
      const s=el('input',body,'msg-search');s.type='search';s.placeholder='Rechercher un document';
      const list=el('div',body,'msg-picker-list');
      const paint=()=>{
        list.replaceChildren();const q=s.value.trim().toLocaleLowerCase('fr');let last='';
        const rows=docs.filter(d=>!q||(d.title+' '+cat(d.category_id)).toLocaleLowerCase('fr').includes(q))
          .sort((a,b)=>cat(a.category_id).localeCompare(cat(b.category_id),'fr')||String(a.title).localeCompare(String(b.title),'fr'));
        if(!rows.length)el('p',list,'hint','Aucun document.');
        for(const d of rows){
          const c=cat(d.category_id);if(c!==last){el('small',list,'msg-sugg-cat',c);last=c;}
          const l=el('label',list,'msg-picker-row'),cb=el('input',l);cb.type='checkbox';cb.checked=chosen.has(Number(d.id));
          cb.onchange=()=>{if(cb.checked){if(chosen.size>=10){cb.checked=false;toast('10 documents maximum.');return;}chosen.add(Number(d.id))}else chosen.delete(Number(d.id));label();};
          el('span',l,'',d.title);
        }
      };
      s.oninput=paint;paint();
    },()=>{draft.docs=[...chosen].map(id=>({id,title:docs.find(x=>Number(x.id)===id)?.title||'Document'}));paintAtt();}));
    label();
  }
  // Fiche de la conversation : nom, participants, ajout, départ, suppression.
  function groupInfo(t){
    const add=[];
    card('Infos','OK',(body,close)=>{
      const big=el('div',body,'msg-info-top');avatar(big,others(t).length?others(t):t.members);
      const name=field(body,'Nom de la conversation',{maxLength:150,placeholder:'Sans nom',value:t.subject});
      el('span',body,'msg-form-label',t.members.length+' participant'+(t.members.length>1?'s':''));
      const ul=el('div',body,'msg-info-members');
      for(const p of t.members){const r=el('div',ul,'msg-sugg-row');avatar(r,[p]);el('span',r,'',p.id===me?p.name+' (vous)':p.name);}
      const adder=el('div',body,'msg-compose msg-info-add');el('span',adder,'msg-form-label','Ajouter des personnes');
      const inp=recipientsField(adder,add,null,t.members.map(p=>p.id));setTimeout(()=>inp.blur(),60);
      const danger=el('div',body,'msg-info-danger');
      if(t.members.length>2)btn(danger,'Quitter le groupe',()=>{close();sheet([{label:'Quitter le groupe',danger:true,fn:async()=>{try{await ctx.api('msg_leave',{id:t.id});toList(true);}catch(e){fail(e)}}}],'Vous ne recevrez plus les messages de ce groupe.');},'msg-danger-link');
      btn(danger,'Supprimer la conversation',()=>{close();confirmDelete(t);},'msg-danger-link');
      return {name};
    },async({name})=>{
      if(name.value.trim()!==(t.subject||''))current=(await ctx.api('msg_rename',{id:t.id,subject:name.value.trim()})).thread;
      if(add.length)current=(await ctx.api('msg_add',{id:t.id,to:JSON.stringify(add.map(p=>p.id))})).thread;
      await loadList(true);
    });
  }

  /* ---------- données ---------- */
  async function loadList(keep){
    const n=++seq;const r=await ctx.api('msg_list');if(n!==seq)return;
    threads=r.threads;me=r.me;setBadge(r.unread);
    if(current&&!keep&&!threads.some(t=>t.id===current.id)){current=null;if(mode==='thread')mode='list';}
    shell();
  }
  async function openThread(id){
    try{const r=await ctx.api('msg_get',{id});me=r.me;
      if(current?.id!==id)draft={to:[],subject:'',text:'',docs:[]};
      current=r.thread;mode='thread';track('thread',id);const t=threads.find(x=>x.id===id);if(t)t.unread=0;
      setBadge(threads.reduce((s,x)=>s+x.unread,0));shell();startPoll();}
    catch(e){fail(e)}
  }
  function compose(){current=null;stopPoll();if(mode!=='new')draft={to:[],subject:'',text:'',docs:[]};mode='new';track('new');shell();}
  function stopPoll(){clearInterval(poll);poll=0;}
  function busy(){return document.querySelector('.msg-overlay')||(document.activeElement?.closest?.('.msg-composer')&&draft.text);}
  function startPoll(){
    stopPoll();
    poll=setInterval(async()=>{
      if(!root||document.hidden||!current||mode!=='thread'||busy())return;
      try{const r=await ctx.api('msg_list');if(!current||busy())return;
        const sig=a=>JSON.stringify(a.map(x=>[x.id,x.rev,x.unread]));const changed=sig(r.threads)!==sig(threads);
        threads=r.threads;setBadge(r.unread);
        const t=threads.find(x=>x.id===current.id);
        if(t&&t.rev!==current.rev){const g=await ctx.api('msg_get',{id:current.id});current=g.thread;t.unread=0;setBadge(threads.reduce((s,x)=>s+x.unread,0));shell();}
        else if(changed)shell();
      }catch{}
    },12000);
  }

  window.ppqMessages={
    prepareTo(contact){stopPoll();current=null;mode='new';draft={to:[contact],subject:'',text:'',docs:[]};},
    init(c){ctx=c;startBadge();},
    open(route){root=document.getElementById('messagesRoot');if(!root||!ctx)return;
      let wanted=null;
      if(route){stopPoll();wanted=route.view==='thread'?route.id:null;if(wanted===null||String(current?.id)!==wanted)current=null;mode=route.view==='new'?'new':current?'thread':'list';}
      if(mode==='thread'&&!current)mode='list';
      if(mode==='new')track('new');
      if(root.childElementCount)shell();else root.replaceChildren(el('p',null,'hint','Chargement…'));
      loadList().then(()=>{const id=current?.id??threads.find(t=>String(t.id)===wanted)?.id;if(id!=null&&mode!=='new')return openThread(id)}).catch(e=>{root?.replaceChildren(el('p',null,'hint','Messagerie indisponible : '+e.message))});},
    close(){stopPoll();for(const o of document.querySelectorAll('.msg-overlay'))o.remove();if(root)root.replaceChildren();root=null;},
    reset(){this.close();clearInterval(badgeTimer);threads=[];contacts=null;current=null;mode='list';draft={to:[],subject:'',text:'',docs:[]};setBadge(0);}
  };
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshBadge()});
})();
