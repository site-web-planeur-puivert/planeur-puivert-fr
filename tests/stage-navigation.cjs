// Page stage, chambres et repas : les fonctions appelées existent et les données sensibles restent anonymes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ui=fs.readFileSync('www/assets/js/sejours.js','utf8'),club=fs.readFileSync('www/assets/js/members-club.js','utf8'),html=fs.readFileSync('www/index.html','utf8');
class El{constructor(t){this.tagName=t;this.children=[];this.dataset={};this.attrs={};this.textContent='';this.className='';this.hidden=false;this.isConnected=true;this.classList={toggle(){},add(){}};}append(e){this.children.push(e)}setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]}replaceChildren(){this.children=[]}querySelector(){return null}all(){return this.children.flatMap(c=>[c,...c.all()])}querySelectorAll(){return this.all().filter(e=>e.className==='sj-person')}text(){return this.textContent+' '+this.children.map(c=>c.text()).join(' ')}get lastChild(){return this.children.at(-1)}get firstChild(){return this.children[0]}remove(){}}
const node=(t,text,p)=>{const e=new El(t);if(text!=null)e.textContent=text;p?.append(e);return e;};
const calls=[],window={},shift=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
vm.runInNewContext(ui,{window,requestAnimationFrame(){},confirm:()=>true,document:{},Date,Map,Set,Object,Array,String,Number,Promise});
const cap=Object.fromEntries([2,3,4,5,6,7,8,9,10,11].map(r=>[r,r>6?4:2]));
const api=async(a,d)=>{calls.push([a,d]);if(a==='room_options')return {rooms:{2:'',3:'complète',4:''}};if(a==='stage_meals')return {days:[{date:'2030-01-05',lunch:[{confirmed:true,member:{id:1}}],dinner:[],diets:{lunch:{'Sans porc':1},dinner:{}}}]};return {};};
const sj=window.ppqSejours({node,select:(p,o,v)=>Object.assign(node('select',null,p),{value:v}),api,run:f=>f(),memberLabel:m=>'P'+m.id,roleName:r=>r,roomNumbers:[4,3,2],roomLayout:[[4,3,'SDB'],[2]],roomCapacity:cap,shift,today:()=>'2030-01-01'});
const c={total:2,instructors:0,capacity:0,students:1,launch:0},day=d=>({date:d,confirmed:c,confirmed_people:[{id:1,roles:['eleve']},{id:2,roles:['pilote_brevete']}]});
const s={id:5,referents:[],daily:[day('2030-01-05'),day('2030-01-06')],acm_dossiers:[{member_id:1,age:'minor'}],requests:[{id:9,member_id:1,status:'approved',start:'2030-01-05',end:'2030-01-06',lodging:true,revision:'x',stay:{id:3,room:3}},{id:10,member_id:3,status:'pending',start:'2030-01-05',end:'2030-01-06',lodging:true,revision:'y'}],room_stays:[{id:3,member_id:1,room:3,start:'2030-01-05',end:'2030-01-06'},{id:4,member_id:2,room:3,start:'2030-01-05',end:'2030-01-06'}]};
const members=new Map([1,2,3].map(id=>[id,{id,roles:['eleve']}]));let todo=0;
const draw=extra=>{const root=new El('div');sj.stage(root,s,members,{admin:true,reload:async()=>{},todo:()=>todo++,acm(){},openPerson(){},...extra});return root;};
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 let root=draw();const tabs=()=>root.children[0].children,go=k=>tabs().find(b=>b.dataset.view===k).onclick();
 assert.deepEqual(tabs().map(b=>b.dataset.view),['todo','days','people','rooms','meals','acm']);assert.equal(todo,1);
 assert.equal(draw({todo:null}).children[0].children.length,5,'no to-do tab on a finished stage');
 root=draw();go('days');assert.match(root.text(),/Aucun instructeur pour 1 élève/);assert.match(root.text(),/aucun référent/);assert.match(root.text(),/Mineur et majeur ensemble/);
 go('rooms');const people=root.querySelectorAll();assert.equal(people.length,3);
 const p=people.find(b=>b.text().includes('P1'));await p.onclick({stopPropagation(){}});await tick();assert.equal(calls.at(-1)[0],'room_options');
 const room=n=>root.all().find(e=>e.className==='sj-room'&&e.text().includes('Ch. '+n));const click=n=>room(n).onclick({target:{closest:()=>null}});
 const before=calls.length;await click(3);assert.equal(calls.length,before,'same room: nothing sent');
 await click(2);await tick();assert.deepEqual([calls.at(-1)[0],calls.at(-1)[1].room,calls.at(-1)[1].revision],['stage_assign',2,'x']);
 go('meals');await tick();await tick();assert.match(root.text(),/1 × Sans porc/);
 sj.open(5,'alerts');root=draw();assert.equal(tabs().find(b=>b.attrs['aria-pressed']==='true').dataset.view,'days');
 for(const id of ['roomPlan','roomPlanBox','roomTimeBox','roomListBox','roomModes','roomWeekExport','mealsAdminList'])assert.ok(html.includes('id="'+id+'"'),id);
 assert.ok(html.indexOf('js/sejours.js')<html.indexOf('js/members-club.js'));for(const old of ['stageSelectView23','renderCatering','stagePanel('])assert.ok(!club.includes(old),old);
 console.log('stage page, rooms and meals OK');
})().catch(e=>{console.error(e);process.exit(1);});
