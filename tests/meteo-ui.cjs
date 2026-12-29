const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../www/assets/js/meteo-club-v0383.js'),'utf8');
class Element{
 constructor(tag,cls='',text=''){this.tag=tag;this.className=cls;this.textContent=text;this.children=[];this.classList={add:()=>{}}}
 append(...nodes){this.children.push(...nodes)}
 setAttribute(){}
}
const el=(...args)=>new Element(...args);
const root=new Element('div');
const context={el,url:k=>'meteo.php?source='+k,q:()=>root,console};
vm.createContext(context);
const start=src.indexOf('function wxSourceLink'),end=src.indexOf('function table(key,title)',start);
vm.runInContext(src.slice(start,end),context);
const doc=new Element('div');
context.wxNotamBlocks(doc,{text:'FIR LFBB\nA1234/26 NOTAMN\nQ) TEXTE\nE) TEST 1\nB1234/26 NOTAMN\nE) TEST 2'},'notam_fir');
assert.equal(doc.children.filter(x=>x.className==='wx-notam-block').length,2);
assert.equal(doc.children[3].children[1].textContent,'E) TEST 2');
assert.equal(doc.children[1].textContent,'FIR LFBB');
const thermal=new Element('div');
context.wxThermal(thermal,{text:'Risque thermique',images:[{index:0,alt:'Carte thermique'}],tables:[[[{text:'Donnée test',bg:'red'}]]].map(t=>t.map(r=>r.map(c=>({...c,bg:null}))))});
assert.equal(thermal.children[0].children[0].src,'meteo.php?source=canicule&image=0');
assert.equal(thermal.children[1].textContent,'Risque thermique');
const seq=vm.runInNewContext(src.slice(src.indexOf('const sequence='),src.indexOf('function move(n)'))+'\nsequence.today');
assert.equal(seq[1][0],'Risque d’agression thermique');assert.equal(seq[6][0],'Satellite colorée');assert.equal(seq[8][0],'Vent FL050');assert.equal(seq[12][0],'METAR/TAF');assert.equal(seq[22][0],'Tableau Récap');assert(seq.some(x=>x[1]==='cape'));
assert(!src.includes('Validité : lire la date et l’heure sur la carte.'));
console.log('Briefing : titres, carte thermique et affichage NOTAM OK');
