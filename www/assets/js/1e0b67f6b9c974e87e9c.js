
(function(){
  var VIEWS=["accueil","initiation","club","histoire","performances","briefing","tarifs","photos","membres","rejoindre","reservation","paiement-vi","paiement-confirme","pack","mentions-legales","confidentialite","cookies","report-bug"];
  var $=function(s,r){return (r||document).querySelector(s)};
  var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};

  function toast(msg){var t=$("#toast");t.textContent=msg;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){t.hidden=true},2600)}

  function show(){
    var h=(ppqLoc.hash||"").replace("#","");
    if(h==="meteo"){ppqLoc.replace("#membres&tab=meteo");return;}
    if(h.startsWith("membres&")){h="membres"}
    if(h==="reservation&cash"){h="reservation"}
    if(h==="reserver-vol"){h="reservation"}
    if(h==="pack-3"||h==="pack-6"){h="pack"}
    if(VIEWS.indexOf(h)<0){h="accueil"}
    VIEWS.forEach(function(v){$("#v-"+v).hidden=(v!==h)});
    $$("[data-nav]").forEach(function(a){if(a.getAttribute("data-nav")===h||(a.getAttribute("data-nav")==="club"&&["histoire","performances","briefing"].includes(h))){a.setAttribute("aria-current","page")}else{a.removeAttribute("aria-current")}});
    window.scrollTo(0,0);
  }
  window.addEventListener("hashchange",show);window.addEventListener("popstate",show);show();

  $$("[data-scroll]").forEach(function(a){a.addEventListener("click",function(e){
    e.preventDefault();var el=document.getElementById(a.getAttribute("data-scroll"));if(el){el.scrollIntoView({behavior:"smooth",block:"start"})}
  })});

  function copyText(text,okMsg){
    function fallback(){
      var ta=document.createElement("textarea");ta.value=text;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();
      var ok=false;try{ok=document.execCommand("copy")}catch(e){}
      document.body.removeChild(ta);toast(ok?okMsg:"Sélectionnez le texte pour le copier.");
    }
    try{navigator.clipboard.writeText(text).then(function(){toast(okMsg)},fallback)}catch(e){fallback()}
  }
  $$("[data-copy]").forEach(function(b){b.addEventListener("click",function(){copyText(b.getAttribute("data-copy"),"Copié dans le presse-papiers")})});

  /* Réservation : URL du déploiement Apps Script (voir guide). */
  
  const form=$('#bookForm'), choice=$('#bwModeChoice'), back=$('#bwChangeMode'), step=$('#bookingStep'), success=$('#bookingSuccess'), panel=$('#bwCheckout');
  let cashRef='',sending=false,active=false,timer=null,busy=false;
  const mobileCheckout=()=>matchMedia('(max-width:767px)').matches;
  const cashRoute='#reservation&cash';
  function goChoice(){if(mobileCheckout()&&(ppqLoc.hash===cashRoute||ppqLoc.hash==='#paiement-vi')){ppqLoc.hash='reservation';}else choose();}
  function choose(){choice.hidden=false;back.hidden=true;step.hidden=true;form.hidden=true;success.hidden=true;$('#payCard').hidden=true;}
  function cash(){choice.hidden=true;back.hidden=false;step.hidden=false;step.textContent='Vos informations';form.hidden=false;success.hidden=true;}
  $('#bwContinue').onclick=()=>{if($('input[name=bwChoice]:checked').value==='cash'){if(mobileCheckout())ppqLoc.hash='reservation&cash';else cash();}else if(mobileCheckout()){ppqLoc.hash='paiement-vi';}else {history.pushState({ppqCheckout:true},'', '#paiement-vi');show();routeBooking();window.dispatchEvent(new Event('hashchange'));}};back.onclick=goChoice;$('#newBooking').onclick=()=>{cashRef='';form.reset();choose();};
  form.addEventListener('submit',async e=>{e.preventDefault();if(sending||!form.reportValidity())return;const v=id=>$('#b-'+id).value.trim(),tel=normalizedBookingPhone();if(!tel){alert('Numéro de téléphone invalide.');return;}sending=true;const b=form.querySelector('button[type=submit]');b.disabled=true;cashRef=cashRef||'PV-'+Date.now().toString(36).toUpperCase()+'-'+Math.random().toString(36).slice(2,10).toUpperCase();try{await window.puivertReserve({reference:cashRef,prenom:v('prenom'),nom:v('nom'),tel,email:v('mail'),nombre:v('nb'),dispo:'',poids:v('poids'),message:v('msg'),mode:'Espèces',abandon_consent:'0'});const r=await window.puivertReserveMode({reference:cashRef,mode:'Espèces'});$('#bookingRef').textContent=r.reference;success.querySelector('.stepno').textContent='RÉSERVATION CONFIRMÉE';success.querySelector('h2').textContent='Votre vol est réservé !';const ps=success.querySelectorAll('p');ps[1].textContent='Merci pour votre confiance. Le règlement sera effectué sur place.';ps[2].textContent='Retrouvez les informations et le lien de disponibilités dans votre e-mail de confirmation.';$('#bookingPaymentNote').textContent='Règlement en espèces sur place.';form.hidden=true;step.hidden=true;back.hidden=true;success.hidden=false;success.scrollIntoView({block:'center'});cashRef='';}catch(err){alert(err.message||'Impossible de réserver.');}finally{sending=false;b.disabled=false;}});
  async function sync(){const s=await fetch('api.php?a=session',{credentials:'same-origin',cache:'no-store'}).then(r=>r.json());const f=new FormData();f.set('csrf',s.csrf);const r=await fetch('api.php?a=bw_direct_sync',{method:'POST',body:f,credentials:'same-origin'});if(!r.ok)throw Error('Synchronisation indisponible');return r.json();}
  function openBW(){if(active)return;active=true;panel.replaceChildren();const title=document.createElement('h2');title.textContent='Réservez et payez en ligne';const state=document.createElement('p');state.className='bw-status';state.setAttribute('role','status');const exit=document.createElement('a');exit.href='#reservation';exit.textContent='← Retour au choix du paiement';exit.className='bw-back-link';exit.addEventListener('click',e=>{e.preventDefault();ppqLoc.hash='#reservation';});panel.append(exit,title,state);const url='https://www.billetweb.fr/shop.php?event=test-vi&ticket=7415355';const frame=document.createElement('a');frame.title='Vente de billets en ligne';frame.href=url;frame.className='shop_frame';frame.target='_blank';frame.rel='noopener noreferrer';Object.assign(frame.dataset,{src:url,maxWidth:'100%',initialHeight:'600',scrolling:'no',id:'test-vi',resize:'1'});frame.textContent='Ouvrir la billetterie';panel.append(frame);const script=document.createElement('script');script.src='https://www.billetweb.fr/js/export.js';script.async=true;panel.append(script);async function check(){if(!active||busy)return;busy=true;clearTimeout(timer);try{const r=await sync();if(r.unavailable||r.error)throw Error('API indisponible');if(active)state.textContent='';}catch(e){if(active)state.textContent='Transmission temporairement indisponible. Si vous avez payé, ne payez pas une seconde fois.';}finally{busy=false;if(active)timer=setTimeout(check,9000);}}check();}
  let returnTimer=null, returnSeen=false;
  function paymentReturn(){
    if(returnSeen)return;returnSeen=true;
    if(window.top!==window){try{if(window.top.location.origin===location.origin){window.top.location.replace(location.href);return;}}catch(e){}}
    const note=$('#bwReturnCountdown');let remaining=5;
    note.textContent='Retour automatique à l’accueil dans 5 secondes.';
    // One last reconciliation; the return URL is not proof of any individual payment.
    (async()=>{try{const session=await fetch('api.php?a=session',{credentials:'same-origin',cache:'no-store',keepalive:true}).then(r=>r.json());const f=new FormData();f.set('csrf',session.csrf);await fetch('api.php?a=bw_direct_sync',{method:'POST',body:f,credentials:'same-origin',keepalive:true});}catch(e){}})();
    returnTimer=setInterval(()=>{if(ppqLoc.hash!=='#paiement-confirme'){clearInterval(returnTimer);return;}remaining--;if(remaining<=0){clearInterval(returnTimer);ppqLoc.replace('#accueil');}else note.textContent='Retour automatique à l’accueil dans '+remaining+' seconde'+(remaining===1?'':'s')+'.';},1000);
  }
  function routeBooking(){if(ppqLoc.hash==='#paiement-vi'){openBW();}else{if(active){active=false;panel.replaceChildren();}clearTimeout(timer);if(ppqLoc.hash===cashRoute){if(success.hidden)cash();}else if(ppqLoc.hash==='#reservation'){if(mobileCheckout()){choose();}else if(success.hidden&&form.hidden)choose();}}if(ppqLoc.hash==='#paiement-confirme'){paymentReturn();}else{clearInterval(returnTimer);returnSeen=false;}}
  window.addEventListener('hashchange',routeBooking);window.addEventListener('popstate',routeBooking);choose();routeBooking();

  /* Photos */
  var SLOTS=[
    ["Les planeurs sur la plateforme","wide"],["Décollage remorqué",""],["Lancement au treuil",""],
    ["En vol au-dessus de l'Aude",""],["Briefing du matin",""],["Le simulateur de vol","wide"],
    ["Atterrissage",""],["Ambiance du club",""]
  ];
  var gal=$("#gallery");
  [{"src": "assets/images/310672b7a037e51a68e0.jpg", "title": "Décollage à Puivert"}, {"src": "assets/images/d8acbbbdfbc5fad0fdfe.webp", "title": "ASK 13 en vol"}, {"src": "assets/images/681792ad4def997e8709.webp", "title": "ASW28 en vol"}, {"src": "assets/images/8a47e184206978c6957c.webp", "title": "Au-dessus du Quercorb"}, {"src": "assets/images/4ba091931ab2a8031ca7.webp", "title": "Au-dessus des nuages"}, {"src": "assets/images/c15f2f78331549a5babb.jpg", "title": "Vol au-dessus des forêts"}].forEach(function(item,i){var f=document.createElement("figure");f.className="tile";var im=document.createElement("img");im.dataset.siteImage="gallery-extra-"+i;im.src=item.src;im.alt=item.title;im.loading="lazy";im.style.cssText="width:100%;aspect-ratio:4/3;object-fit:cover;display:block";var c=document.createElement("figcaption");c.dataset.siteText="gallery-extra-"+i;c.textContent=item.title;f.append(im,c);gal.appendChild(f);});
  $("#photoInput").addEventListener("change",function(e){
    var files=Array.prototype.slice.call(e.target.files||[]);
    var placeholders=$$(".tile",gal).filter(function(t){return !$("img",t)});
    files.forEach(function(file,i){
      if(!/^image\//.test(file.type)){return}
      var url=URL.createObjectURL(file);
      var tile=placeholders[i];
      if(!tile){tile=document.createElement("figure");tile.className="tile";tile.innerHTML="<figcaption>"+"<small>Votre photo</small></figcaption>";gal.appendChild(tile)}
      var old=$("svg.ph",tile);if(old){old.remove()}
      var img=document.createElement("img");img.src=url;img.alt=file.name;
      img.addEventListener("click",function(){openLb(url)});
      tile.insertBefore(img,tile.firstChild);
      var cap=$("figcaption",tile);if(cap){cap.innerHTML=file.name.replace(/[<>&]/g,"")+"<small>Votre photo</small>"}
    });
    e.target.value="";
  });

  $("#yr").textContent=new Date().getFullYear();
})();
