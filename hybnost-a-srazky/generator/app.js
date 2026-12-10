(function(){
'use strict';
const G=window.Momentum,V=G.V,S=String.raw,$=id=>document.getElementById(id);
const state=Object.fromEntries(['motion','join','elastic'].map(k=>[k,{known:[],auto:true,random:false,context:null,prev:'',varied:''}]));
let tab=location.hash==='#srazky'?'srazky':'sila',condition='join',kin=false,view='steps',current=null,frame=0;
const mode=()=>tab==='sila'?'motion':condition,st=()=>state[mode()],K=()=>mode()==='motion'&&kin;
const inline=t=>S`\(${t}\)`,block=t=>S`<div class="equation">\[${t}\]</div>`,num=G.fmt;
const val=(k,x)=>G.numberTex(num(x))+S`\,${G.unitTex[V[k][2]]}`;
const cap=s=>s[0].toLocaleUpperCase('cs')+s.slice(1);
const normZero=x=>G.sign(x)===0?0:x;
const list=xs=>xs.length<=1?xs[0]??'':xs.slice(0,-1).join(', ')+' a '+xs.at(-1);
function tex(s){return G.tex(s);}
function math(){
 if(frame)return;
 frame=requestAnimationFrame(async()=>{frame=0;try{await window.MathJax?.startup?.promise;await window.MathJax?.typesetPromise?.();}catch(e){console.warn(e);}});
}
function insert(el,content){try{window.MathJax?.typesetClear?.([el]);}catch{}el.innerHTML=content;}
window.addEventListener('load',math);
function plans(known=st().known){return G.plans(mode(),K(),known);}
function minimal(known,keep){
 const xs=[...known];
 for(const k of known)if(k!==keep&&plans(xs.filter(x=>x!==k))[k])xs.splice(xs.indexOf(k),1);
 return xs;
}
function asks(p){return G.qty(mode(),K()).filter(k=>p[k]);}
function required(known,p,goals){
 const deps=new Set(goals.flatMap(k=>p[k].steps.flatMap(r=>r.deps)));
 return known.filter(k=>deps.has(k));
}
function pickGoals(known,p,random,exclude='',preferAll=false){
 const options=asks(p);
 if(!random||options.length<2)return options;
 // Both outgoing speeds are a natural single question in the elastic case.
 const preferred=preferAll?options.filter(k=>required(known,p,[k]).length===known.length):[];
 const pool=preferred.length?preferred:options;
 const different=pool.filter(x=>x!==exclude);
 return [G.pick(different.length?different:pool)];
}
const motionSettings=[
 ['vozík','Na rovné dráze zkoušíme školní vozík.'],
 ['model vlaku','Na rovné koleji zkoušíme model vlaku.'],
 ['robot','V tělocvičně zkoušíme po přímce pohyb malého robota.'],
 ['kluzák','Na vodorovné liště se pohybuje kluzák.'],
 ['model auta','Na rovné dráze zkoušíme model auta.'],
 ['puk','Pohyb cvičného puku sledujeme na hladké vodorovné ploše.'],
 ['plastový kotouč','Na vodorovné desce klouže plastový kotouč.'],
 ['dřevěný špalek','Po stole klouže dřevěný špalek.'],
 ['kovový díl','Na vodorovné dráze sledujeme kovový díl.'],
 ['malý vozík','V uličce skladu zkoušíme malý vozík.']
];
const collisionSettings=[
 ['vozík','Dva školní vozíky se srazí na rovné dráze.'],
 ['model vagonu','Na rovné koleji dojde ke srážce modelů vagonů.'],
 ['jezdec','Na vzduchové dráze se srazí dva jezdci.'],
 ['kluzák','Na zkušební kolejnici do sebe narazí dva kluzáky.'],
 ['model auta','Na rovné dráze do sebe narazí dva modely aut.'],
 ['kotouč','Na rovné zkušební dráze se srazí dva kotouče.'],
 ['cvičný puk','Na hladké ploše se srazí dva cvičné puky.'],
 ['špalek','Na vodorovné desce se podél vodicí lišty srazí dva špalky.'],
 ['díl','Na rovné lince do sebe narazí dva posouvané díly.'],
 ['malý vozík','Při zkoušce zarážek se srazí dva malé vozíky.']
];
const speed=(x,k)=>G.sign(x)===0?'stojí':'jede '+(x<0?'doleva':'doprava')+' rychlostí '+inline(val(k,Math.abs(x)));
const vector=(k,x)=>G.sign(x)===0?'je nulová':'má velikost '+inline(val(k,Math.abs(x)))+' a míří '+(x<0?'doleva':'doprava');
const ask={
 F:'Jak velká výsledná síla působí a kterým směrem?',a:'Jaké je zrychlení a kterým směrem míří?',dt:'Jak dlouho pohyb trvá?',
 s:'Jakou dráhu těleso urazí?',m:'Jakou hmotnost má těleso?',p0:'Jakou hybnost má na začátku?',p:'Jakou hybnost má na konci?',
 dp:'Jak se změní hybnost?',dv:'O kolik se změní rychlost?',I:'Jaký impulz udělí tělesu výsledná síla?',
 v0:'Jak rychle se těleso pohybuje na začátku?',v:'Jak rychle se těleso pohybuje na konci?',
 m1:'Jakou hmotnost má první těleso?',m2:'Jakou hmotnost má druhé těleso?',
 v1:'Jak rychle a kterým směrem jede první těleso před srážkou?',v2:'Jak rychle a kterým směrem jede druhé těleso před srážkou?',
 w:'Jak rychle a kterým směrem se budou po srážce pohybovat?',u1:'Jak rychle a kterým směrem se po srážce pohybuje první těleso?',u2:'Jak rychle a kterým směrem se po srážce pohybuje druhé těleso?'
};
function question(goals,d){
 if(goals.length===1)return goals[0]==='F'&&!('a' in d)?'Jak velká je průměrná výsledná síla a kterým směrem působí?':ask[goals[0]];
 const pair=[...goals].sort().join(',');
 if(pair==='u1,u2')return 'Jak rychle a kterým směrem pojedou obě tělesa po srážce?';
 if(pair==='v1,v2')return 'Jak rychle a kterým směrem jela obě tělesa před srážkou?';
 return 'Urči '+list(goals.map(k=>V[k][3]))+'.';
}
function motionStory(c){
 const d=c.d,[subject,intro]=motionSettings[c.variant],has=k=>k in d,x=k=>inline(val(k,d[k]));
 const mass=has('m')?' o hmotnosti '+x('m'):'';
 const time=has('dt')?' za '+x('dt'):'';
 const seen=new Set(['m']),sentences=[intro];
 if(has('v0')&&has('v')){
  seen.add('v0');seen.add('v');
  if(has('dt'))seen.add('dt');
  if(!G.sign(d.v0)&&G.sign(d.v))sentences.push(cap(subject)+mass+' se'+time+' rozjede z klidu na '+x('v')+' směrem doprava.');
  else if(G.sign(d.v0)&&!G.sign(d.v))sentences.push(cap(subject)+mass+' jede doprava rychlostí '+x('v0')+' a'+time+' zastaví.');
  else if(G.close(d.v,d.v0))sentences.push(cap(subject)+mass+(G.sign(d.v)?' jede doprava stálou rychlostí '+x('v'):' je v klidu')+(has('dt')?' po dobu '+x('dt'):'')+'.');
  else sentences.push(cap(subject)+mass+(d.v<d.v0?' jede doprava a'+time+' zpomalí':' jede doprava a'+time+' zrychlí')+' z '+x('v0')+' na '+x('v')+'.');
 }else if(has('v0')||has('v')){
  const k=has('v0')?'v0':'v';seen.add(k);
  sentences.push(cap(subject)+mass+(k==='v0'?' na začátku ':' na konci ')+speed(d[k],k)+'.');
 }else if(has('F')){
  seen.add('F');
  const same=G.sign(d.F)===0;
  sentences.push(same?'Na '+(subject==='robot'?'robota':subject)+mass+' nepůsobí žádná výsledná síla.':'Na '+(subject==='robot'?'robota':subject)+mass+' působí stálá výsledná síla '+xAbs('F',d)+' '+(d.F<0?'doleva':'doprava')+'.');
 }else if(has('a')){
  seen.add('a');sentences.push(cap(subject)+mass+(G.sign(d.a)===0?' má nulové zrychlení.':' má stálé zrychlení '+xAbs('a',d)+' '+(d.a<0?'doleva':'doprava')+'.'));
 }else if(has('m'))sentences.push(cap(subject)+' má hmotnost '+x('m')+'.');
 else sentences.push(cap(subject)+' se pohybuje po přímé dráze.');
 const slot={
  dt:()=> 'Od začátku do konce uplyne '+x('dt')+'.',
  F:()=> 'Výsledná síla '+vector('F',d.F)+'.',
  a:()=> 'Zrychlení '+(G.sign(d.a)===0?'je nulové':'má velikost '+xAbs('a',d)+' a míří '+(d.a<0?'doleva':'doprava'))+'.',
  p0:()=> 'Hybnost na začátku je '+x('p0')+'.',
  p:()=> 'Hybnost na konci je '+x('p')+'.',
  dv:()=> G.sign(d.dv)===0?'Rychlost se nezmění.':'Rychlost se '+(d.dv<0?'zmenší':'zvětší')+' o '+xAbs('dv',d)+'.',
  dp:()=> 'Změna hybnosti '+(G.sign(d.dp)===0?'je nulová':'má velikost '+xAbs('dp',d)+' a směr '+(d.dp<0?'doleva':'doprava'))+'.',
  I:()=> 'Impulz výsledné síly '+(G.sign(d.I)===0?'je nulový':'má velikost '+xAbs('I',d)+' a směr '+(d.I<0?'doleva':'doprava'))+'.',
  s:()=> 'Urazí '+x('s')+'.'
 };
 if(has('p0')&&has('p')){
  seen.add('p0');seen.add('p');sentences.push('Hybnost se změní z '+x('p0')+' na '+x('p')+'.');
 }
 for(const k of Object.keys(slot))if(has(k)&&!seen.has(k))sentences.push(slot[k]());
 if(K()&&!sentences.some(q=>/stálá|stálé|stálou/.test(q)))sentences.push('Zrychlení je stálé.');
 return sentences;
}
function xAbs(k,d){return inline(val(k,Math.abs(d[k])));}
function collisionStory(c){
 const d=c.d,has=k=>k in d,x=k=>inline(val(k,d[k]));
 const [subject,intro]=collisionSettings[c.variant];
 const body=(i,lower=false)=>(lower?(i===1?'první':'druhý'):cap(i===1?'první':'druhý'))+' '+subject+(has('m'+i)?' o hmotnosti '+x('m'+i):'');
 const sentences=[intro];
 const headOn=has('v1')&&has('v2')&&d.v1>0&&d.v2<0;
 if(headOn){
  sentences.push(body(1)+' jede doprava rychlostí '+xAbs('v1',d)+'. Proti němu jede '+body(2,true)+' rychlostí '+xAbs('v2',d)+'.');
 }else{
  sentences.push('Před nárazem je první '+subject+' vlevo od druhého.');
  for(const i of [1,2]){
   if(has('v'+i))sentences.push(body(i)+' '+speed(d['v'+i],'v'+i)+'.');
   else if(has('m'+i))sentences.push(cap(i===1?'první':'druhý')+' '+subject+' má hmotnost '+x('m'+i)+'.');
  }
 }
 if(mode()==='join')sentences.push(has('w')?'Tělesa se při nárazu spojí a soustava '+speed(d.w,'w')+'.':'Při nárazu se spojí.');
 else{
  sentences.push('Srážka je dokonale pružná.');
  if(has('u1'))sentences.push('Po srážce první '+subject+' '+speed(d.u1,'u1')+'.');
  if(has('u2'))sentences.push('Po srážce druhý '+subject+' '+speed(d.u2,'u2')+'.');
 }
 return sentences;
}
function story(c){
 return [...(mode()==='motion'?motionStory(c):collisionStory(c)),question(c.goals,c.d)].join(' ');
}
function renderPick(focus){
 const s=st(),p=plans(),known=new Set(s.known);
 const labels=G.qty(mode(),K()).map(k=>{
  const label=document.createElement('label'),input=document.createElement('input'),body=document.createElement('span');
  const sym=document.createElement('span'),name=document.createElement('span'),derived=p[k];
  label.dataset.computed=String(Boolean(derived));
  input.type='checkbox';input.id='var-'+k;input.dataset.key=k;input.checked=known.has(k);input.disabled=Boolean(derived);
  if(derived){
   const msg='Lze dopočítat, počet vztahů: '+derived.cost;
   input.setAttribute('aria-description',msg);label.title=msg;
  }
  sym.className='symbol';sym.textContent=inline(V[k][0]);name.className='pick-name';name.textContent=' '+V[k][1];body.append(sym,name);
  if(derived){const n=document.createElement('span');n.className='relation-count';n.textContent=' ('+derived.cost+')';body.append(n);}
  label.append(input,body);
  input.onchange=()=>{
   s.auto=false;$('auto').checked=false;
   s.known=input.checked?minimal([...s.known,k],k):s.known.filter(x=>x!==k);
   generate({reseed:false,focus:k});
  };
  return label;
 });
 try{window.MathJax?.typesetClear?.([$('pick')]);}catch{}
 $('pick').replaceChildren(...labels);renderInputs();
 if(focus)$('var-'+focus)?.focus({preventScroll:true});
 math();
}
function renderInputs(){
 const rows=st().known.map(k=>{
  const div=document.createElement('div'),lab=document.createElement('label'),inp=document.createElement('input'),unit=document.createElement('span');
  div.className='value';inp.id='input-'+k;inp.inputMode=isDirected(k)?'text':'decimal';inp.type='text';
  inp.value=current&&k in current.d?num(current.d[k]):'';
  lab.htmlFor=inp.id;lab.textContent=inline(V[k][0]);unit.className='unit';unit.textContent=V[k][2];div.append(lab,inp,unit);return div;
 });
 $('known-values').replaceChildren(...rows);
 $('apply').disabled=!rows.length;
}
function setup(){
 const m=mode(),s=st(),isMotion=m==='motion';
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
 $('conditions').hidden=isMotion;$('kin-option').hidden=!isMotion;$('kin').checked=kin;
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===condition)));
 $('auto').checked=s.auto;$('random-goal').checked=s.random;
 const cells=isMotion?[G.laws.mom,G.laws.diff,G.laws.force,G.laws.acc,S`I=F\,\Delta t=\Delta p`,G.laws.vel,...(K()?[S`v=v_0+a\Delta t`,G.laws.motion,G.laws.average,G.laws.noTime]:[])]:m==='join'?[G.laws.join]:[G.laws.conserve,G.laws.energy];
 insert($('formula-list'),cells.map(f=>'<div>'+block(f)+'</div>').join(''));
 $('model-note').textContent=isMotion?'Při stálé hmotnosti je impulz výsledné síly roven změně hybnosti. Záporné znaménko značí směr doleva.':m==='join'?'Po dokonale nepružné srážce mají tělesa společnou rychlost. Zachovává se hybnost, nikoli kinetická energie.':'U dokonale pružné srážky se zachovává hybnost i kinetická energie.';
 math();
}
function unavailable(text){
 current=null;st().context=null;
 insert($('problem'),'');$('problem-note').textContent=text;
 $('solution').hidden=$('answer-box').hidden=true;
}
function renderTask(closePanels=true){
 if(!current)return;
 insert($('problem'),'<p class="task-text">'+story(current)+'</p>');
 $('problem-note').textContent='';
 const rows=current.goals.map(k=>{
  const row=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input'),unit=document.createElement('span');
  row.className='answer-row';input.id='answer-'+k;input.type='text';input.inputMode=isDirected(k)?'text':'decimal';label.htmlFor=input.id;label.textContent=cap(V[k][1]);unit.className='unit';unit.textContent=V[k][2];row.append(label,input,unit);return row;
 });
 $('answer-rows').replaceChildren(...rows);$('feedback').textContent='';$('answer-direction').hidden=!current.goals.some(isDirected);
 $('solution').hidden=$('answer-box').hidden=false;
 if(closePanels)$('solution').open=$('answer-box').open=false;
 renderSolution();math();
}
function teachingGoals(known,p,initial){
 const options=asks(p);
 if(!options.length)return [];
 if(initial&&mode()==='motion'&&p.F)return ['F'];
 if(mode()==='elastic'&&p.u1&&p.u2&&known.includes('v1')&&known.includes('v2'))return ['u1','u2'];
 if(mode()==='elastic'&&p.v1&&p.v2&&known.includes('u1')&&known.includes('u2'))return ['v1','v2'];
 const relevant=options.filter(k=>required(known,p,[k]).length===known.length);
 const pool=relevant.length?relevant:options;
 if(K()&&pool.includes('s')&&known.some(k=>k==='F'||k==='a'))return ['s'];
 const longest=Math.max(...pool.map(k=>p[k].cost));
 const challenging=pool.filter(k=>p[k].cost===longest);
 const fresh=challenging.filter(k=>k!==st().previousGoal);
 return [G.pick(fresh.length?fresh:challenging)];
}
function seed(){
 const s=st(),m=mode(),normal=G.starters[m],set=K()&&Math.random()<.65?G.starters.kin:normal;
 const others=set.filter(x=>x.join(',')!==s.varied);
 const next=G.pick(others.length?others:set);s.varied=next.join(',');
 return minimal(next);
}
function generate({reseed=true,focus=null,initial=false}={}){
 const s=st(),m=mode(),attempts=s.auto&&reseed?13:1;
 for(let i=0;i<attempts;i++){
  const initialKeys=m==='motion'?['m','v0','v','dt']:['m1','m2','v1','v2'];
  let known=s.auto&&reseed?(initial&&i===0?initialKeys:seed()):s.known;
  let p=plans(known);
  let goals=s.auto&&reseed&&!s.random?teachingGoals(known,p,initial):pickGoals(known,p,s.random,s.previousGoal,s.auto&&reseed);
  if(!goals.length)continue;
  if(s.auto&&reseed){
   known=required(known,p,goals);p=plans(known);
   if(goals.some(k=>!p[k]))continue;
  }
  let candidate=G.sample(m,K(),known,p,goals,s.prev);
  if(!candidate)continue;
  if(initial&&i===0&&m!=='elastic'){
   const d=m==='motion'?{m:.8,v0:1.5,v:.5,dt:.4}:{m1:.6,m2:.4,v1:.8,v2:-.2};
   const data={};for(const g of goals)data[g]=G.calc(m,K(),d,p[g].steps)[g];
   candidate={d,goals,data,token:JSON.stringify(d),variant:0};
  }
  s.known=known;s.prev=candidate.token;s.previousGoal=goals[0];
  current={...candidate,paths:p,defaultGoals:s.auto&&reseed&&!s.random?goals:teachingGoals(known,p,false)};s.context=current;
  renderPick(focus);renderTask();return;
 }
 unavailable(s.known.length?'Zatím není co jednoznačně dopočítat. Vyber ještě další známou veličinu nebo zadej vlastní hodnoty.':'Zaškrtni dlaždice veličin, které mají být zadané.');renderPick(focus);
}
const fmtResult=(k,value,kind)=>{
 const shown=num(value,kind),sep=G.close(G.parse(shown),value)?'=':S`\doteq`;
 return V[k][0]+sep+G.numberTex(shown)+S`\,${G.unitTex[V[k][2]]}`;
};
const noteText=t=>'<p>'+t+'</p>';
function ruleIntro(r,seen){
 let html='';
 for(const law of r.laws)if(!seen.has(law)){
  html+=noteText('Vyjdeme ze vztahu:')+block(law);seen.add(law);
 }
 if(r.extra&&!seen.has(r.extra)){
  const line1=S`m_1(v_1-v_1')=m_2(v_2'-v_2)`;
  const line2=S`m_1(v_1-v_1')(v_1+v_1')=m_2(v_2'-v_2)(v_2'+v_2)`;
  html+=noteText('V zákonu hybnosti dáme změnu každého tělesa na jednu stranu.')+block(line1);
  html+=noteText('V rovnici energie obě strany vynásobíme dvěma a rozložíme rozdíly druhých mocnin.')+block(line2);
  html+=noteText('U skutečné srážky není přenesená hybnost nulová. Podle první rovnice jsou první součiny stejné, proto jimi vydělíme obě strany.')+block(S`v_1+v_1'=v_2'+v_2`);
  html+=noteText('Přeskupíme členy: při pružné srážce se obrátí znaménko relativní rychlosti.')+block(r.extra);seen.add(r.extra);
 }
 if(r.id==='noTime'&&!seen.has('no-time-proof')){
  html+=noteText('Bez času spojíme vztah pro dráhu z průměrné rychlosti a vztah pro zrychlení.')+block(S`2s=(v_0+v)\Delta t\qquad a\Delta t=v-v_0`);
  html+=noteText('První rovnici vynásobíme zrychlením, za součin zrychlení a času dosadíme rozdíl rychlostí a roznásobíme.')+block(S`2as=(v_0+v)(v-v_0)=v^2-v_0^2`);
  seen.add('no-time-proof');
 }
 if(r.system){
  const u=r.system,x=V[u.out][0],y=V[u.y][0],sgn=(coeff,k)=>coeff===1?' + '+k:coeff===-1?' - '+k:' + '+tex(coeff)+S`\cdot `+k;
  html+=noteText('Známé členy přeneseme napravo. Vlevo necháme jen dvě neznámé rychlosti.')+block(tex(u.a)+S`\cdot `+x+sgn(u.b,y)+'='+tex(u.r1))+block((u.c===-1?'-':'')+x+sgn(u.d,y)+'='+tex(u.r2));
  html+=noteText('Druhou rovnici vynásobíme výrazem '+inline(tex(u.factor))+' a odečteme od první. Zmizí člen s '+inline(y)+'.')+block(S`\left(${tex(u.den)}\right)\cdot ${x}=${tex(u.r1)}-${tex(u.factor)}\cdot\left(${tex(u.r2)}\right)`);
  html+=noteText('Vydělíme obě strany koeficientem u hledané rychlosti.');
 }else if(r.id==='acc'&&r.out==='dt'){
  html+=noteText('Obě strany vynásobíme dobou pohybu, aby zmizel jmenovatel.')+block(S`a\Delta t=\Delta v`);
  html+=noteText('Obě strany vydělíme zrychlením.');
 }else if(r.id==='motion'&&(r.out==='a'||r.out==='v0')){
  if(r.out==='a'){
   html+=noteText('Od obou stran odečteme dráhu, kterou by těleso urazilo při počáteční rychlosti.')+block(S`s-v_0\Delta t=\frac12a(\Delta t)^2`);
   html+=noteText('Obě strany vynásobíme dvěma.')+block(S`2(s-v_0\Delta t)=a(\Delta t)^2`);
   html+=noteText('Obě strany vydělíme druhou mocninou času.');
  }else{
   html+=noteText('Od obou stran odečteme člen se zrychlením.')+block(S`s-\frac12a(\Delta t)^2=v_0\Delta t`);
   html+=noteText('Obě strany vydělíme dobou pohybu.');
  }
 }else if(r.id==='average'&&r.out!=='s'){
  html+=noteText('Obě strany vynásobíme dvěma.')+block(S`2s=(v_0+v)\Delta t`);
  if(r.out==='dt')html+=noteText('Obě strany vydělíme součtem počáteční a konečné rychlosti.');
  else{
   html+=noteText('Obě strany vydělíme dobou pohybu.')+block(S`\frac{2s}{\Delta t}=v_0+v`);
   html+=noteText(r.out==='v'?'Od obou stran odečteme počáteční rychlost.':'Od obou stran odečteme konečnou rychlost.');
  }
 }else html+=noteText(r.note);
 return html+block(V[r.out][0]+'='+tex(r.expr));
}
const isDirected=k=>!['m','m1','m2','dt','s'].includes(k);
function direction(k,v){
 if(!isDirected(k))return '';
 const n=G.sign(v);
 if(!n&&['v0','v','v1','v2','u1','u2','w'].includes(k))return 'Těleso je v klidu.';
 return !n?'Veličina je nulová.':n<0?'Záporné znaménko znamená směr doleva.':'Kladné znaménko znamená směr doprava.';
}
function renderSolution(){
 if(!current)return;
 const c=current,m=mode(),all=$('show-algebra').checked,seen=new Set(),written=new Set();
 let out=noteText('Doprava je kladný směr.'+(m==='motion'?'':' Vnější vodorovný impulz během srážky zanedbáme.')+' Ve výpočtu zachováme plnou přesnost.');
 for(const goal of c.goals){
  const steps=c.paths[goal].steps;
  const solved=G.calc(m,K(),c.d,steps);
  if(view==='steps'){
   const values={...c.d};
   for(const r of steps){
    const k=r.out,l=V[k][0],result=solved[k],approx=r.deps.some(x=>x in values&&!G.close(values[x],solved[x]));
    if(!written.has(k)){
     written.add(k);
     out+='<div class="step"><p><strong>'+cap(V[k][1])+'</strong></p>';
     out+=all?ruleIntro(r,seen):block(l+'='+tex(r.expr));
     if(all)out+=noteText('Dosadíme hodnoty ve vzájemně slučitelných jednotkách SI:');
     out+=block(l+(approx?S`\doteq`:'=')+G.tex(r.expr,values));
     out+=block(fmtResult(k,result,c.goals.includes(k)?'final':'normal'));
     if(c.goals.includes(k)&&direction(k,result))out+='<p class="direction">'+direction(k,result)+'</p>';
     out+='</div>';
    }
    values[k]=G.parse(num(result,'normal'));
   }
  }else{
   const r=steps.at(-1),l=V[goal][0];let expr=r.expr;
   out+='<div class="step"><p><strong>'+cap(V[goal][1])+'</strong></p>';
   if(all)for(const step of steps)out+=ruleIntro(step,seen);
   for(const prior of steps.slice(0,-1).reverse()){
    if(!G.keys(expr).includes(prior.out))continue;
    expr=G.replace(expr,prior.out,prior.expr);
    if(all)out+=noteText('Za '+inline(V[prior.out][0])+' dosadíme jeho vyjádření a zlomky spojíme, pokud je to potřeba.')+block(l+'='+tex(expr));
   }
   if(!all)out+=block(l+'='+tex(expr));
   if(all)out+=noteText('Teď dosadíme původní zadané hodnoty:');
   out+=block(l+'='+G.tex(expr,c.d))+block(fmtResult(goal,solved[goal],'final'));
   if(direction(goal,solved[goal]))out+='<p class="direction">'+direction(goal,solved[goal])+'</p>';
   out+='</div>';
  }
 }
 if(m==='elastic'&&c.goals.some(x=>x==='u1'||x==='u2'))out+='<p class="note">Po srážce se musí tělesa vzdalovat. Algebraická možnost beze změny rychlostí nepopisuje náraz.</p>';
 insert($('solution-content'),out);math();
}
function goTo(newTab,newMode){
 tab=newTab;condition=newMode??condition;history.replaceState(null,'','#'+tab);setup();
 if(st().context){current=st().context;renderPick();renderTask();}
 else generate({initial:true});
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>goTo(b.dataset.tab));
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>goTo('srazky',b.dataset.mode));
$('kin').onchange=()=>{
 kin=$('kin').checked;st().known=st().known.filter(k=>G.qty(mode(),K()).includes(k));st().known=minimal(st().known);setup();generate({reseed:st().auto});
};
$('generate').onclick=()=>generate();
$('auto').onchange=()=>{st().auto=$('auto').checked;if(st().auto)generate();};
$('random-goal').onchange=()=>{
 const s=st();s.random=$('random-goal').checked;
 if(!current)return;
 const goals=s.random?pickGoals(s.known,current.paths,true,current.goals[0],s.auto):(s.auto?current.defaultGoals??asks(current.paths):asks(current.paths));
 try{
  const data={};for(const k of goals)data[k]=G.calc(mode(),K(),current.d,current.paths[k].steps)[k];
  current={...current,goals,data};s.context=current;
  if(!$('solution').hidden)renderTask(false);
 }catch(e){$('problem-note').textContent=e.message;}
};
$('apply').onclick=()=>{
 const s=st(),d=Object.fromEntries(s.known.map(k=>[k,G.parse($('input-'+k).value)])),p=plans();
 const goals=current?.goals??pickGoals(s.known,p,s.random);
 if(!goals.length){$('problem-note').textContent='Z vybraných veličin nejde nic dalšího jednoznačně dopočítat.';return;}
 try{
  const data={};for(const k of goals)data[k]=G.calc(mode(),K(),d,p[k].steps)[k];
  current={d,goals,data,paths:p,variant:current?.variant??0,defaultGoals:current?.defaultGoals??teachingGoals(s.known,p,false)};s.context=current;
  renderTask();
 }catch(e){$('problem-note').textContent=e.message;$('solution').hidden=$('answer-box').hidden=true;}
};
$('check').onclick=()=>{
 if(!current)return;
 let correct=0,entered=0;
 for(const k of current.goals){
  const el=$('answer-'+k);if(!el.value.trim())continue;entered++;
  const input=G.parse(el.value),trueValue=current.data[k],shown=G.parse(num(trueValue,'final'));
  const ok=Number.isFinite(input)&&(G.close(input,shown)||G.close(input,trueValue)||Math.abs(input-trueValue)<=Math.abs(trueValue)*.00055);
  el.setAttribute('aria-invalid',String(!ok));if(ok)correct++;
 }
 $('feedback').textContent=!entered?'Zadej alespoň jeden výsledek.':correct===current.goals.length?'Správně.':correct+' správně z '+entered+' zadaných výsledků.';
 $('feedback').className=correct===current.goals.length?'success':'error';
};
function changeView(m){view=m;$('by-quantity').setAttribute('aria-pressed',String(view==='steps'));$('one-formula').setAttribute('aria-pressed',String(view!=='steps'));renderSolution();}
$('by-quantity').onclick=()=>changeView('steps');$('one-formula').onclick=()=>changeView('one');$('show-algebra').onchange=renderSolution;
setup();generate({initial:true});
})();
