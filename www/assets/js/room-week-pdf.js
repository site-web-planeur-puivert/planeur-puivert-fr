/* Weekly room export. Data stays in the authenticated browser. */
((root)=>{
'use strict';
const date=d=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(d))throw Error('Choisissez une date valide.');const x=new Date(d+'T12:00:00Z');if(!Number.isFinite(+x)||x.toISOString().slice(0,10)!==d)throw Error('Choisissez une date valide.');return x};
const shift=(d,n)=>{const x=date(d);x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const monday=d=>shift(d,-((date(d).getUTCDay()+6)%7));
const fmt=(d,opts)=>date(d).toLocaleDateString('fr-FR',{...opts,timeZone:'UTC'});
const short=d=>fmt(d,{day:'2-digit',month:'2-digit'});
const long=d=>fmt(d,{day:'numeric',month:'long',year:'numeric'});
const weekdays=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
function build(selected,rooms,capacities,stays,nameOf){
 const start=monday(selected),days=Array.from({length:7},(_,i)=>shift(start,i));
 const rows=rooms.map(room=>({room,capacity:Number(capacities[room])||0,cells:days.map(d=>{
  const people=new Map();
  for(const s of stays)if(Number(s.room)===Number(room)&&s.start<=d&&d<s.end)people.set(String(s.member_id),String(nameOf(s.member_id)||'Membre #'+s.member_id));
  return [...people.values()].sort((a,b)=>a.localeCompare(b,'fr'));
 })}));
 const totals=days.map((_,i)=>rows.reduce((n,r)=>n+r.cells[i].length,0));
 return {start,end:days[6],days,rows,totals,capacity:rows.reduce((n,r)=>n+r.capacity,0)};
}
const cp={0x20ac:128,0x201a:130,0x192:131,0x201e:132,0x2026:133,0x2020:134,0x2021:135,0x2c6:136,0x2030:137,0x160:138,0x2039:139,0x152:140,0x17d:142,0x2018:145,0x2019:146,0x201c:147,0x201d:148,0x2022:149,0x2013:150,0x2014:151,0x2dc:152,0x2122:153,0x161:154,0x203a:155,0x153:156,0x17e:158,0x178:159};
function hex(s){return Array.from(String(s).normalize('NFC'),ch=>{let n=ch.codePointAt(0);if(n>=32&&n<=126||n>=160&&n<=255){}else if(cp[n])n=cp[n];else{const plain=ch.normalize('NFKD').replace(/\p{M}/gu,'');n=/^[ -~]$/.test(plain)?plain.charCodeAt(0):63;}return n.toString(16).padStart(2,'0')}).join('')}
function widthOf(s){return Array.from(s.normalize('NFD').replace(/\p{M}/gu,'')).reduce((n,c)=>n+('ilI.,:;!|\''.includes(c)?2.5:' MW@%'.includes(c)?8:'ABCDEFGHKNOPQRSTUVXYZ'.includes(c)?6.8:c===' '?2.7:5.1),0)}
function wrap(s,max=84){const out=[];let line='';for(let word of String(s).replace(/\s+/g,' ').trim().split(' ')){while(widthOf(word)>max){if(line){out.push(line);line=''}let i=1;while(i<word.length&&widthOf(word.slice(0,i+1)+'-')<=max)i++;out.push(word.slice(0,i)+'-');word=word.slice(i)}if(line&&widthOf(line+' '+word)>max){out.push(line);line=''}line+=(line?' ':'')+word;}if(line)out.push(line);return out.length?out:['—']}
function pdf(model){
 const W=841.89,H=595.28,left=26,right=W-26,width=right-left,label=81,col=(width-label)/7;
 const pages=[];let current=[],top=112;
 // A row can span several pages in unusual cases of historical overbooking.
 for(const r of model.rows){
  const cells=r.cells.map(a=>a.length?a.flatMap(n=>wrap(n)):['—']);
  const size=Math.max(...cells.map(a=>a.length));
  let offset=0;
  while(offset<size){
   const lines=Math.min(size-offset,Math.floor((516-top-9)/10.4));
   if(lines<1){pages.push(current);current=[];top=112;continue}
   const part=cells.map(a=>a.slice(offset,offset+lines)),height=Math.max(27,9+lines*10.4);
   if(top+height>516&&current.length){pages.push(current);current=[];top=112;continue}
   current.push({r,y:top,height,cells:part,continued:offset>0});top+=height;offset+=lines;
   if(offset<size){pages.push(current);current=[];top=112}
  }
 }
 if(current.length||!pages.length)pages.push(current);
 const objects=['','<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
 const kids=[];
 pages.forEach((rows,p)=>{
  const cmds=[];const rect=(x,y,w,h,fill,stroke)=>{if(fill)cmds.push(fill+' rg');if(stroke)cmds.push(stroke+' RG 0.45 w');cmds.push([x,H-y-h,w,h].map(n=>n.toFixed(2)).join(' ')+' re '+(fill&&stroke?'B':fill?'f':'S'))};
  const text=(x,y,t,size=9,bold=false,color='0.10 0.19 0.28')=>cmds.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 1 0 0 1 '+x.toFixed(2)+' '+(H-y).toFixed(2)+' Tm <'+hex(t)+'> Tj ET');
  text(left,32,'LES PLANEURS DE PUIVERT',10,true,'0.20 0.36 0.48');
  text(left,55,'Planning des chambres',23,true);
  text(left,73,'Du lundi '+long(model.start)+' au dimanche '+long(model.end)+' • Nuits réservées',10);
  rect(left,82,label,30,'0.91 0.94 0.96','0.76 0.81 0.85');text(left+7,100,'Chambres',10,true);
  model.days.forEach((d,i)=>{const x=left+label+i*col;rect(x,82,col,30,i>=5?'0.85 0.90 0.94':'0.91 0.94 0.96','0.76 0.81 0.85');text(x+7,94,weekdays[i],10,true);text(x+7,106,short(d),9)});
  rows.forEach(({r,y,height,cells,continued})=>{
   rect(left,y,label,height,'0.95 0.96 0.97','0.76 0.81 0.85');text(left+7,y+11,'Chambre '+r.room,10,true);text(left+7,y+22,continued?'Suite':r.capacity+' place'+(r.capacity!==1?'s':''),8);
   cells.forEach((a,i)=>{const x=left+label+i*col;rect(x,y,col,height,r.cells[i].length>r.capacity?'1 0.91 0.85':i>=5?'0.97 0.98 0.99':null,'0.76 0.81 0.85');a.forEach((line,j)=>text(x+7,y+11+j*10.4,line,9))});
  });
  const totalY=rows.length?Math.min(525,rows.at(-1).y+rows.at(-1).height+7):120;
  rect(left,totalY,label,23,'0.91 0.94 0.96','0.76 0.81 0.85');text(left+7,totalY+15,'Total nuit',10,true);
  model.totals.forEach((n,i)=>{const x=left+label+i*col;rect(x,totalY,col,23,'0.91 0.94 0.96','0.76 0.81 0.85');text(x+7,totalY+15,n+' / '+model.capacity,10,true)});
  text(left,565,'Le jour du départ n’est pas compté comme une nuit. Usage interne du club.',9);
  text(right-60,565,(p+1)+' / '+pages.length,9,true);
  const stream=cmds.join('\n')+'\n',pageId=objects.length,streamId=pageId+1;
  kids.push(pageId+' 0 R');objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+streamId+' 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
 });
 objects[2]='<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>';
 let result='%PDF-1.4\n',offsets=[0];for(let i=1;i<objects.length;i++){offsets.push(result.length);result+=i+' 0 obj\n'+objects[i]+'\nendobj\n'}
 const xref=result.length;result+='xref\n0 '+objects.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return new TextEncoder().encode(result);
}
const filename=m=>'planning-chambres-'+m.start+'.pdf';
function download(model){
 const url=URL.createObjectURL(new Blob([pdf(model)],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download=filename(model);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function print(model){
 const win=window.open('','_blank');if(!win)throw Error('Autorisez l’ouverture de la fenêtre d’impression.');
 win.opener=null;
 const doc=win.document;doc.open();doc.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Planning des chambres</title><style>@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{font:10pt Arial,sans-serif;color:#142a3b;margin:0}h1{font-size:20pt;margin:4px 0}p{margin:4px 0 12px}table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{border:1px solid #adb9c4;padding:5px;text-align:left;vertical-align:top;overflow-wrap:anywhere}thead th,tfoot th,tfoot td{background:#e8eef2}th:first-child{width:12%}tbody th{background:#f2f4f6}tbody td{font-size:9pt}td div{padding:1px 0}tr{break-inside:avoid}thead{display:table-header-group}tfoot{display:table-footer-group}small{font-size:8pt}button{margin:8px 0;padding:8px 12px}@media print{button{display:none}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body></body></html>');doc.close();
 const el=(tag,parent,str)=>{const x=doc.createElement(tag);if(str!=null)x.textContent=str;parent.append(x);return x};
 const button=el('button',doc.body,'Imprimer');button.onclick=()=>win.print();
 el('strong',doc.body,'LES PLANEURS DE PUIVERT');el('h1',doc.body,'Planning des chambres');el('p',doc.body,'Du lundi '+long(model.start)+' au dimanche '+long(model.end)+' · Nuits réservées');
 const table=el('table',doc.body),head=el('tr',el('thead',table));el('th',head,'Chambres');model.days.forEach((d,i)=>el('th',head,weekdays[i]+' '+short(d)));
 const body=el('tbody',table);
 model.rows.forEach(r=>{const tr=el('tr',body);const name=el('th',tr,'Chambre '+r.room);el('br',name);el('small',name,r.capacity+' places');r.cells.forEach(a=>{const td=el('td',tr);if(a.length>r.capacity)td.style.backgroundColor='#ffe8d9';(a.length?a:['—']).forEach(n=>el('div',td,n))})});
 const foot=el('tr',el('tfoot',table));el('th',foot,'Total nuit');model.totals.forEach(n=>el('td',foot,n+' / '+model.capacity));
 el('p',doc.body,'Le jour du départ n’est pas compté comme une nuit. Usage interne du club.');
 win.focus();setTimeout(()=>win.print(),150);
}
root.ppqRoomWeek={monday,shift,short,long,build,pdf,filename,download,print};
})(typeof window==='undefined'?globalThis:window);
