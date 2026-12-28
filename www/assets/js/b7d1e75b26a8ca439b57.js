(()=>{
 const mq=matchMedia('(max-width:767px)'),nav=document.getElementById('adminNav'),lib=document.getElementById('libSection'),view=document.getElementById('v-membres'),account=document.getElementById('myAccount'),logout=document.getElementById('logout');
 if(!nav||!lib||!view)return;
 const primary=['memberhome','clicclac','meteo','board','flightlog'];
 const labels={memberhome:'Accueil',clicclac:'Clic Clac',meteo:'Météo',board:'Planche',flightlog:'Carnet de vol'};
 const groups=[['Vie du club',['annuaire','messages','news','stages','bookings','planning']],['Gestion du club',['mechanics','rooms','meals','billing','users','blackbook','rex','activity','siteeditor','webmastersetup']],['Ressources',['documents']]];
 const svg=(path)=>'<svg class="navglyph" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
 const menuIcon=svg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>');
 const arrow=svg('<path d="m9 6 6 6-6 6"/>');
 const icons={account:svg('<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>'),logout:svg('<path d="M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>'),mechanics:svg('<path d="m14 7 3 3 4-4a6 6 0 0 1-8 8l-7 7-3-3 7-7a6 6 0 0 1 8-8z"/>')};
 let bar,menu,menuContent,more,headerActions,signature='',queued=false,isOpen=false,previousInert=false;
 const header=document.querySelector('header.site'),brand=header?.querySelector('.brand');
 function button(source,label,kind='dock'){
   const b=document.createElement('button');b.type='button';
   if(source.id==='boardNavButton')b.dataset.ppqBoardLink='1';
   const k=source.dataset.adminTab||source.id;
   const icon=source.querySelector('.navglyph,svg');
   if(icon){const c=icon.cloneNode(true);c.classList.add('navglyph');c.setAttribute('aria-hidden','true');if(c.localName==='svg'){c.setAttribute('viewBox','0 0 24 24');c.setAttribute('preserveAspectRatio','xMidYMid meet');if(k==='meteo')c.innerHTML='<path d="M6 17a4 4 0 0 1-.7-7.94 6 6 0 0 1 11.6 1.44A3.5 3.5 0 0 1 18 17H6zM8 21h8"/>';}b.append(c);}
   else b.innerHTML=icons[k]||menuIcon;
   const t=document.createElement('span');t.textContent=label||source.textContent.trim().replace(/^[⚙✈≡✎⚿]\s*/, '');b.append(t);
   if(kind==='menu'){b.className='ppq-menu-link';b.insertAdjacentHTML('beforeend',arrow);}
   if(source.getAttribute('aria-selected')==='true')b.setAttribute('aria-current','page');
   b.addEventListener('click',()=>{if(source.hidden)return;const fromMenu=isOpen&&history.state?.ppqPhoneMenu===true;closeMenu();if(fromMenu&&source===logout){const state={...history.state};delete state.ppqPhoneMenu;history.replaceState(state,'',location.href);}source.click();if(fromMenu&&source!==logout){const state={...history.state,ppqFromMenu:true};if(state.ppqPhoneMenu){delete state.ppqPhoneMenu;history.pushState(state,'',location.href);}else history.replaceState(state,'',location.href);}});return b;
 }
 function init(){
   if(header&&brand){headerActions=document.createElement('div');headerActions.id='ppqPhoneAccountActions';brand.after(headerActions);brand.addEventListener('click',e=>{if(document.body.classList.contains('ppq-phone-member')&&account&&!account.hidden){e.preventDefault();e.stopPropagation();closeMenu();account.click();}});}
   bar=document.createElement('nav');bar.id='ppqPhoneBar';bar.setAttribute('aria-label','Navigation mobile des membres');
   menu=document.createElement('section');menu.id='ppqPhoneMenu';menu.hidden=true;menu.setAttribute('aria-labelledby','ppqPhoneMenuTitle');
   menu.innerHTML='<div class="ppq-menu-inner"><header class="ppq-menu-heading"><h1 id="ppqPhoneMenuTitle" tabindex="-1">Menu</h1><button type="button" class="ppq-menu-close" aria-label="Fermer le menu">×</button></header><div class="ppq-menu-content"></div></div>';
   menuContent=menu.querySelector('.ppq-menu-content');menu.querySelector('.ppq-menu-close').onclick=()=>closeMenu(true,true);
   document.body.append(menu,bar);
 }
 function selection(){
   if(!bar)return;
   for(const b of bar.querySelectorAll('button[data-tab]')){const src=nav.querySelector('button[data-admin-tab="'+b.dataset.tab+'"]');if(!isOpen&&src?.getAttribute('aria-selected')==='true')b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
   const activeExtra=[...nav.querySelectorAll('button[data-admin-tab][aria-selected=true]:not([hidden])')].some(b=>!primary.includes(b.dataset.adminTab))||account?.getAttribute('aria-selected')==='true';
   if(isOpen||activeExtra)more?.setAttribute('aria-current','page');else more?.removeAttribute('aria-current');more?.setAttribute('aria-expanded',String(isOpen));
 }
 function openMenu(push=true){if(!menu||isOpen)return;if(push&&!history.state?.ppqPhoneMenu)history.pushState({...history.state,ppqPhoneMenu:true},'',location.href);isOpen=true;previousInert=view.inert;view.inert=true;menu.hidden=false;document.body.classList.add('ppq-phone-menu-open');menu.scrollTop=0;selection();menu.querySelector('h1').focus({preventScroll:true});}
 function closeMenu(focus=false,back=false){if(!isOpen)return;const shouldBack=back&&history.state?.ppqPhoneMenu===true;isOpen=false;menu.hidden=true;view.inert=previousInert;document.body.classList.remove('ppq-phone-menu-open');selection();if(focus)more?.focus({preventScroll:true});if(shouldBack)history.back();}
 function group(title,sources){if(!sources.length)return;const section=document.createElement('section');section.className='ppq-menu-group';if(title){const h=document.createElement('h2');h.textContent=title;section.append(h);}const list=document.createElement('div');list.className='ppq-menu-list';for(const source of sources)list.append(button(source,source===account?'Mon compte':source===logout?'Se déconnecter':null,'menu'));section.append(list);menuContent.append(section);}
 function update(){
   queued=false;
   const active=mq.matches&&!nav.hidden&&!lib.hidden&&!view.hidden&&/^#(?:membres(?:[&?]|$)|meteo$)/.test(window.ppqLoc?.hash||location.hash);
   document.body.classList.toggle('ppq-phone-member',active);
   if(!active){closeMenu();if(brand)brand.setAttribute('aria-label','Les Planeurs de Puivert, accueil');return;}
   if(brand)brand.setAttribute('aria-label','Les Planeurs de Puivert, mon compte');if(!bar)init();
   const sources=[...nav.querySelectorAll('button[data-admin-tab]:not([hidden])')];
   const extra=sources.filter(b=>!primary.includes(b.dataset.adminTab));
   const key=sources.map(b=>b.dataset.adminTab+':'+b.getAttribute('aria-selected')+':'+b.textContent.trim()).join('|')+'|'+account?.getAttribute('aria-selected')+'|'+account?.hidden+'|'+logout?.hidden;
   if(key===signature){if(history.state?.ppqPhoneMenu)openMenu(false);selection();return;}signature=key;
   bar.replaceChildren();menuContent.replaceChildren();
   if(headerActions){headerActions.replaceChildren();if(account&&!account.hidden)headerActions.append(button(account,'Mon compte'));if(logout&&!logout.hidden)headerActions.append(button(logout,'Se déconnecter'));}
   for(const id of primary){const src=sources.find(b=>b.dataset.adminTab===id);if(!src)continue;const b=button(src,labels[id]);b.dataset.tab=id;bar.append(b);}
   more=document.createElement('button');more.type='button';more.dataset.menu='true';more.innerHTML=menuIcon+'<span>Menu</span>';more.setAttribute('aria-controls',menu.id);more.onclick=()=>isOpen?closeMenu(true,true):openMenu();bar.append(more);
   const bucketed=new Set();for(const [title,ids] of groups){const matching=extra.filter(b=>ids.includes(b.dataset.adminTab));matching.forEach(b=>bucketed.add(b));group(title,matching);}
   group('Autres rubriques',extra.filter(b=>!bucketed.has(b)));
   group('Mon compte',[account,logout].filter(b=>b&&!b.hidden));if(history.state?.ppqPhoneMenu)openMenu(false);selection();
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(update);}}
 const obs=new MutationObserver(schedule);obs.observe(nav,{subtree:true,attributes:true,attributeFilter:['hidden','aria-selected'],childList:true});
 for(const el of [lib,view,account,logout])if(el)obs.observe(el,{attributes:true,attributeFilter:['hidden','aria-selected']});
 for(const ev of ['hashchange','popstate'])window.addEventListener(ev,()=>{if(history.state?.ppqPhoneMenu&&document.body.classList.contains('ppq-phone-member'))openMenu(false);else closeMenu();schedule();});
 window.addEventListener('pageshow',schedule);mq.addEventListener?.('change',schedule);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen)closeMenu(true,true);});schedule();
})();
