/* Messagerie membres : liste des conversations (boîte de réception) + fil en bulles (iMessage).
   Pièces jointes = documents déjà publiés dans la bibliothèque du site. */
(()=>{
  let ctx=null,root=null,me=0,threads=[],contacts=null,current=null,mode='list',query='',poll=0,badgeTimer=0,seq=0;
  let draft={to:[],subject:'',text:'',docs:[]};
  const nav=()=>document.querySelector('#adminNav [data-admin-tab="messages"]');
  const el=(tag,parent,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;if(parent)parent.append(e);return e;};
  const btn=(parent,text,fn,cls='btn small')=>{const b=el('button',parent,cls,text);b.type='button';b.onclick=fn;return b;};
  const fail=e=>{if(root){const t=el('p',null,'msg-toast',e.message||String(e));root.append(t);setTimeout(()=>t.remove(),4000);}};
  const initials=n=>(n||'?').split(/[\s-]+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join('');
  const hue=id=>(Number(id)*47)%360;
  function avatar(parent,people){
    const a=el('span',parent,'msg-avatar'+(people.length>1?' group':''));
    for(const p of people.slice(0,people.length>1?2:1)){const s=el('span',a,'',initials(p.name));s.style.setProperty('--h',hue(p.id));}
    return a;
  }
  const others=t=>t.members.filter(p=>p.id!==me);
  const names=t=>{const o=others(t);return o.length?o.map(p=>o.length>2?p.name.split(' ')[0]:p.name).join(', '):'Moi';};
  const dayKey=d=>new Date(d).toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
  function when(d,long){
    const x=new Date(d),today=dayKey(Date.now()),k=dayKey(x);
    if(k===today)return x.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Paris'});
    if(k===dayKey(Date.now()-864e5))return long?'Hier '+x.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Paris'}):'Hier';
    return x.toLocaleDateString('fr-FR',{day:'numeric',month:'short',...(long?{hour:'2-digit',minute:'2-digit'}:{}),timeZone:'Europe/Paris'});
  }
  function setBadge(n){
    const b=nav();if(!b){document.body.classList.toggle('ppq-msg-unread',n>0);return;}
    if(n>0)b.dataset.unread=n>99?'99+':String(n);else delete b.dataset.unread;
    document.body.classList.toggle('ppq-msg-unread',n>0);
  }
  async function refreshBadge(){
    if(!ctx||!ctx.account()||document.hidden)return;
    try{setBadge((await ctx.api('msg_unread')).unread)}catch{}
  }
  function startBadge(){clearInterval(badgeTimer);badgeTimer=setInterval(refreshBadge,60000);refreshBadge();}

  /* ---------- rendu ---------- */
  function shell(){
    root.replaceChildren();
    const box=el('div',root,'msg-app');box.dataset.mode=mode;
    const side=el('aside',box,'msg-side'),main=el('section',box,'msg-main');
    const head=el('div',side,'msg-side-head');
    el('h3',head,'','Messages');
    btn(head,'✎ Nouveau',()=>compose(),'btn small primary msg-new');
    const search=el('input',side,'msg-search');search.type='search';search.placeholder='Rechercher';search.value=query;
    search.setAttribute('aria-label','Rechercher dans les messages');
    search.oninput=()=>{query=search.value;paintList(list)};
    const list=el('div',side,'msg-list');list.setAttribute('role','list');
    paintList(list);
    if(mode==='thread'&&current)paintThread(main);
    else if(mode==='new')paintCompose(main);
    else{const e=el('div',main,'msg-empty');el('span',e,'msg-empty-icon','✉');el('p',e,'',threads.length?'Choisissez une conversation':'Aucun message pour l’instant');btn(e,'Écrire un message',()=>compose(),'btn small primary');}
  }
  function paintList(list){
    list.replaceChildren();
    const q=query.trim().toLocaleLowerCase('fr');
    const rows=threads.filter(t=>!q||[t.subject,names(t),t.last?.text||''].join(' ').toLocaleLowerCase('fr').includes(q));
    if(!rows.length)el('p',list,'hint msg-none',q?'Aucun résultat.':'Votre boîte est vide.');
    for(const t of rows){
      const r=el('button',list,'msg-row'+(t.unread?' unread':'')+(current?.id===t.id?' active':''));r.type='button';r.setAttribute('role','listitem');
      avatar(r,others(t).length?others(t):t.members);
      const body=el('span',r,'msg-row-body');
      const top=el('span',body,'msg-row-top');el('strong',top,'msg-row-names',names(t));el('time',top,'',t.last?when(t.last.at):'');
      if(t.subject)el('span',body,'msg-row-subject',t.subject);
      const who=t.last&&t.last.from===me?'Vous : ':'';
      el('span',body,'msg-row-snippet',t.last?who+(t.last.text||(t.last.docs?'📎 '+t.last.docs+' document'+(t.last.docs>1?'s':''):'')):'');
      if(t.unread)el('span',r,'msg-dot').setAttribute('aria-label',t.unread+' non lu'+(t.unread>1?'s':''));
      r.onclick=()=>openThread(t.id);
    }
  }
  function paintThread(main){
    const t=current;
    const head=el('header',main,'msg-head');
    btn(head,'‹ Messages',()=>{mode='list';current=null;stopPoll();shell()},'msg-back');
    avatar(head,others(t).length?others(t):t.members);
    const title=el('div',head,'msg-head-title');
    el('strong',title,'',t.subject||names(t));
    el('small',title,'',(t.subject?names(t)+' · ':'')+t.members.length+' participant'+(t.members.length>1?'s':''));
    const more=btn(head,'Masquer',async()=>{if(!confirm('Masquer cette conversation ? Elle réapparaîtra si quelqu’un y répond.'))return;try{await ctx.api('msg_hide',{id:t.id});current=null;mode='list';await loadList();}catch(e){fail(e)}},'btn small msg-hide');
    more.title='Retirer de ma boîte';
    const scroll=el('div',main,'msg-scroll');
    const byId=new Map(t.members.map(p=>[p.id,p]));
    let lastDay='',lastFrom=0,lastAt=0;
    const mine=t.messages.filter(m=>m.from===me).at(-1);
    for(const m of t.messages){
      const d=dayKey(m.at);
      if(d!==lastDay){el('div',scroll,'msg-day',when(m.at,true));lastDay=d;lastFrom=0;}
      const self=m.from===me,gap=new Date(m.at)-lastAt>600000;
      const row=el('div',scroll,'msg-bubble-row '+(self?'me':'them')+(lastFrom===m.from&&!gap?' cont':''));
      if(!self&&t.members.length>2&&(lastFrom!==m.from||gap))el('span',row,'msg-from',byId.get(m.from)?.name||'Ancien membre');
      const b=el('div',row,'msg-bubble');b.title=when(m.at,true);
      if(m.text)el('p',b,'',m.text);
      for(const d of m.docs){
        const c=el('button',b,'msg-doc'+(d.available?'':' off'));c.type='button';
        el('span',c,'msg-doc-icon','📄');const tx=el('span',c,'msg-doc-text');el('strong',tx,'',d.title);
        el('small',tx,'',d.available?(d.category||'Document du club')+' · Ouvrir':'Non accessible');
        c.onclick=()=>{if(d.available)ctx.openDoc(d.id)};c.disabled=!d.available;
      }
      if(mine&&m.id===mine.id){
        const readers=others(t).filter(p=>(t.read_by[p.id]||0)>=m.id);
        el('small',row,'msg-status',readers.length===others(t).length&&readers.length?'Lu':readers.length?'Lu par '+readers.map(p=>p.name.split(' ')[0]).join(', '):'Envoyé');
      }
      lastFrom=m.from;lastAt=new Date(m.at);
    }
    composer(main,async()=>{const r=await ctx.api('msg_send',{thread:t.id,text:draft.text,docs:JSON.stringify(draft.docs.map(d=>d.id))});return r;});
    requestAnimationFrame(()=>{scroll.scrollTop=scroll.scrollHeight});
  }
  function paintCompose(main){
    const head=el('header',main,'msg-head');
    btn(head,'‹ Messages',()=>{mode='list';shell()},'msg-back');
    el('strong',head,'msg-head-title','Nouveau message');
    const form=el('div',main,'msg-compose');
    const toRow=el('div',form,'msg-field msg-to');el('span',toRow,'msg-label','À :');
    const chips=el('span',toRow,'msg-chips');
    const input=el('input',toRow,'msg-to-input');input.placeholder=draft.to.length?'':'Nom d’un membre';input.setAttribute('aria-label','Destinataires');
    const sugg=el('div',form,'msg-sugg');sugg.hidden=true;
    const paintChips=()=>{chips.replaceChildren();for(const p of draft.to){const c=el('span',chips,'msg-chip',p.name);btn(c,'×',()=>{draft.to=draft.to.filter(x=>x.id!==p.id);paintChips();input.focus()},'msg-chip-x').setAttribute('aria-label','Retirer '+p.name);}input.placeholder=draft.to.length?'':'Nom d’un membre';};
    const showSugg=()=>{
      const q=input.value.trim().toLocaleLowerCase('fr');sugg.replaceChildren();
      const list=(contacts||[]).filter(c=>!draft.to.some(x=>x.id===c.id)&&(!q||c.name.toLocaleLowerCase('fr').includes(q))).slice(0,q?12:40);
      sugg.hidden=!list.length||document.activeElement!==input&&!sugg.matches(':hover');
      for(const c of list){const o=el('button',sugg,'msg-sugg-row');o.type='button';avatar(o,[c]);el('span',o,'',c.name);
        o.onmousedown=e=>e.preventDefault();o.onclick=()=>{draft.to.push(c);input.value='';paintChips();showSugg();input.focus();};}
    };
    input.oninput=showSugg;input.onfocus=showSugg;input.onblur=()=>setTimeout(()=>{sugg.hidden=true},150);
    input.onkeydown=e=>{
      if(e.key==='Backspace'&&!input.value&&draft.to.length){draft.to.pop();paintChips();}
      if(e.key==='Enter'){e.preventDefault();sugg.querySelector('button')?.click();}
    };
    paintChips();
    const subj=el('label',form,'msg-field');el('span',subj,'msg-label','Objet :');
    const si=el('input',subj);si.maxLength=150;si.placeholder='Facultatif';si.value=draft.subject;si.oninput=()=>{draft.subject=si.value};
    el('div',main,'msg-scroll');
    composer(main,async()=>{
      if(!draft.to.length)throw Error('Choisissez au moins un destinataire.');
      return ctx.api('msg_send',{to:JSON.stringify(draft.to.map(p=>p.id)),subject:draft.subject,text:draft.text,docs:JSON.stringify(draft.docs.map(d=>d.id))});
    });
    if(!contacts)ctx.api('msg_contacts').then(r=>{contacts=r.contacts;if(document.activeElement===input)showSugg()}).catch(fail);
    setTimeout(()=>input.focus(),0);
  }
  function composer(main,send){
    const box=el('form',main,'msg-composer');
    const att=el('div',box,'msg-attached');
    const paintAtt=()=>{att.replaceChildren();att.hidden=!draft.docs.length;for(const d of draft.docs){const c=el('span',att,'msg-chip','📄 '+d.title);btn(c,'×',()=>{draft.docs=draft.docs.filter(x=>x.id!==d.id);paintAtt()},'msg-chip-x').setAttribute('aria-label','Retirer '+d.title);}};
    paintAtt();
    const line=el('div',box,'msg-compose-line');
    const clip=btn(line,'＋',()=>pickDocs(paintAtt),'msg-attach');clip.title='Joindre un document du site';clip.setAttribute('aria-label','Joindre un document du site');
    const ta=el('textarea',line,'msg-input');ta.rows=1;ta.placeholder='Message';ta.maxLength=8000;ta.value=draft.text;ta.setAttribute('aria-label','Message');
    const grow=()=>{ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,160)+'px'};
    ta.oninput=()=>{draft.text=ta.value;grow()};setTimeout(grow,0);
    ta.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();box.requestSubmit();}};
    const go=el('button',line,'msg-send','↑');go.type='submit';go.setAttribute('aria-label','Envoyer');
    box.onsubmit=async e=>{
      e.preventDefault();if(go.disabled)return;
      if(!draft.text.trim()&&!draft.docs.length){ta.focus();return;}
      go.disabled=true;
      try{const r=await send();draft={to:[],subject:'',text:'',docs:[]};me=r.me;current=r.thread;mode='thread';await loadList(true);startPoll();}
      catch(err){fail(err)}finally{go.disabled=false}
    };
  }
  function pickDocs(done){
    const lib=ctx.docs()||{categories:[],documents:[]};
    const docs=(lib.documents||[]).filter(d=>!d.youtube_id);
    const cat=id=>lib.categories.find(c=>String(c.id)===String(id))?.name||'Documents';
    const dlg=el('dialog',document.body,'msg-picker');
    el('h3',dlg,'','Joindre des documents du site');
    const s=el('input',dlg,'msg-search');s.type='search';s.placeholder='Rechercher un document';
    const list=el('div',dlg,'msg-picker-list');
    const chosen=new Set(draft.docs.map(d=>d.id));
    const paint=()=>{
      list.replaceChildren();const q=s.value.trim().toLocaleLowerCase('fr');let last='';
      const rows=docs.filter(d=>!q||(d.title+' '+cat(d.category_id)).toLocaleLowerCase('fr').includes(q))
        .sort((a,b)=>cat(a.category_id).localeCompare(cat(b.category_id),'fr')||String(a.title).localeCompare(String(b.title),'fr'));
      if(!rows.length)el('p',list,'hint','Aucun document.');
      for(const d of rows){
        const c=cat(d.category_id);if(c!==last){el('small',list,'msg-picker-cat',c);last=c;}
        const l=el('label',list,'msg-picker-row'),cb=el('input',l);cb.type='checkbox';cb.checked=chosen.has(Number(d.id));
        cb.onchange=()=>{if(cb.checked){if(chosen.size>=10){cb.checked=false;return;}chosen.add(Number(d.id))}else chosen.delete(Number(d.id));count.textContent=chosen.size?'Joindre ('+chosen.size+')':'Joindre';};
        el('span',l,'',d.title);
      }
    };
    s.oninput=paint;
    const foot=el('div',dlg,'msg-picker-foot');el('small',foot,'hint','10 documents maximum');
    btn(foot,'Annuler',()=>dlg.close());
    const count=btn(foot,'Joindre',()=>{draft.docs=[...chosen].map(id=>{const d=docs.find(x=>Number(x.id)===id);return {id,title:d?.title||'Document'}});done();dlg.close();},'btn small primary');
    count.textContent=chosen.size?'Joindre ('+chosen.size+')':'Joindre';
    dlg.addEventListener('close',()=>dlg.remove());
    paint();dlg.showModal();s.focus();
  }

  /* ---------- données ---------- */
  async function loadList(keep){
    const n=++seq;const r=await ctx.api('msg_list');if(n!==seq||!root)return;
    threads=r.threads;me=r.me;setBadge(r.unread);
    if(current&&!keep)current=threads.some(t=>t.id===current.id)?current:null;
    shell();
  }
  async function openThread(id){
    try{const r=await ctx.api('msg_get',{id});me=r.me;
      if(current?.id!==id)draft={to:[],subject:'',text:'',docs:[]};
      current=r.thread;mode='thread';const t=threads.find(x=>x.id===id);if(t)t.unread=0;
      setBadge(threads.reduce((s,x)=>s+x.unread,0));shell();startPoll();}
    catch(e){fail(e)}
  }
  function compose(){current=null;stopPoll();if(mode!=='new')draft={to:[],subject:'',text:'',docs:[]};mode='new';shell();}
  function stopPoll(){clearInterval(poll);poll=0;}
  function startPoll(){
    stopPoll();
    poll=setInterval(async()=>{
      if(!root||document.hidden||!current||mode!=='thread')return;
      if(document.activeElement?.closest?.('.msg-composer')&&draft.text)return;
      try{const r=await ctx.api('msg_list');const t=r.threads.find(x=>x.id===current.id);
        const changed=JSON.stringify(r.threads.map(x=>[x.id,x.updated,x.unread]))!==JSON.stringify(threads.map(x=>[x.id,x.updated,x.unread]));
        threads=r.threads;setBadge(r.unread);
        if(t&&(t.unread||t.count!==current.messages.length)){const g=await ctx.api('msg_get',{id:current.id});current=g.thread;t.unread=0;setBadge(threads.reduce((s,x)=>s+x.unread,0));shell();}
        else if(changed)shell();
      }catch{}
    },15000);
  }

  window.ppqMessages={
    init(c){const first=!ctx;ctx=c;if(first||me!==c.account()?.id)startBadge();},
    open(){root=document.getElementById('messagesRoot');if(!root||!ctx)return;mode=current?'thread':mode==='new'?'new':'list';
      root.replaceChildren(el('p',null,'hint','Chargement…'));
      loadList().then(()=>{if(current)return openThread(current.id)}).catch(e=>{root.replaceChildren(el('p',null,'hint','Messagerie indisponible : '+e.message))});},
    close(){stopPoll();if(root)root.replaceChildren();root=null;},
    reset(){this.close();clearInterval(badgeTimer);threads=[];contacts=null;current=null;mode='list';draft={to:[],subject:'',text:'',docs:[]};setBadge(0);}
  };
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshBadge()});
})();
