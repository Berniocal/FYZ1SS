(function(){
'use strict';
const G=window.Forces,V=G.V,S=String.raw,$=id=>document.getElementById(id);
const state=Object.fromEntries(Object.keys(G.config).map(k=>[k,{known:[],auto:true,random:false,context:null,prev:'',varied:''}]));
const tabs=['vyslednice','tah-tlak','treni'];
let tab=tabs.includes(location.hash.slice(1))?location.hash.slice(1):tabs[0],forceMode='line',supportMode='hang',verticalAcc=false,frictionMode='slip',view='steps',current=null,frame=0;
const mode=()=>tab==='vyslednice'?forceMode:tab==='treni'?frictionMode:(supportMode==='hang'?'hang':'load')+(verticalAcc?'Move':'Rest'),st=()=>state[mode()];
const inline=t=>S`\(${t}\)`,block=t=>S`<div class="equation">\[${t}\]</div>`,num=G.fmt;
const val=(k,x)=>G.numberTex(num(x))+(G.unitTex[V[k][2]]?S`\,${G.unitTex[V[k][2]]}`:'');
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
function plans(known=st().known){return G.plans(mode(),known);}
function minimal(known,keep){
 const xs=[...known];
 for(const k of known)if(k!==keep&&plans(xs.filter(x=>x!==k))[k])xs.splice(xs.indexOf(k),1);
 return xs;
}
function asks(p){return G.qty(mode()).filter(k=>p[k]);}
function required(known,p,goals){
 const deps=new Set(goals.flatMap(k=>p[k].steps.flatMap(r=>r.deps)));
 return known.filter(k=>deps.has(k));
}
function pickGoals(known,p,random,exclude='',preferAll=false){
 const options=asks(p);
 if(!random||options.length<2)return options;
 const preferred=preferAll?options.filter(k=>required(known,p,[k]).length===known.length):[];
 const pool=preferred.length?preferred:options;
 const different=pool.filter(x=>x!==exclude);
 return [G.pick(different.length?different:pool)];
}
const asksFor={
 F1:'Jak velká je první síla?',F2:'Jak velká je druhá síla?',R:'Jak velká je výslednice sil?',m:'Jakou hmotnost má těleso?',a:'Jaké je zrychlení tělesa?',
 W:'Jak velká tíhová síla působí na těleso?',H:'Jakou silou táhne závěs těleso vzhůru?',N:'Jakou silou působí podložka na těleso?',
 P:'Jak velká je tažná síla?',T:'Jak velká je smyková třecí síla?',f:'Jaký je součinitel smykového tření?',
 T0:'Jak silně je potřeba táhnout, aby se těleso právě pohnulo?',f0:'Jaký je součinitel klidového tření?'
};
const names={line:['vozík','bedna','model vlaku','sáně','vozík','nákupní vozík'],right:['bedna','přepravka','krabice','box','přepravka','bedna'],
 hang:['závaží','květináč','kbelík','náklad','závaží','brašna'],load:['krabice','bedna','nářadí','závaží','krabice','přepravka'],fric:['bedna','krabice','přepravka','balík','bedna','box']};
function isVertical(){return tab==='tah-tlak';}
function sense(x,vertical=false){return x<0?(vertical?'dolů':'doleva'):(vertical?'nahoru':'doprava');}
function ask(goals){
 if(goals.length!==1)return 'Urči '+list(goals.map(k=>V[k][3]))+'.';
 const k=goals[0],asks=asksFor[k];
 if(['line','slip','hangMove','loadMove'].includes(mode())&&(['R','a'].includes(k)||mode()==='line'&&['F1','F2'].includes(k)))return asks.slice(0,-1)+' a kterým směrem míří?';
 return asks;
}
function story(c){
 const m=mode(),d=c.d,g=c.goals,known=k=>k in d;
 const x=k=>inline(val(k,Math.abs(d[k])));
 const mass=known('m')?' o hmotnosti '+x('m'):'';
 const first=cap((names[m]??names[tab==='tah-tlak'?(supportMode==='hang'?'hang':'load'):'fric'])[c.variant]);
 const parts=[];
 const signed=(label,k,vertical=false)=>G.sign(d[k])===0?label+' je nulová.':label+' má velikost '+x(k)+' a směr '+sense(d[k],vertical)+'.';
 if(m==='line'||m==='right'){
  if(known('F1')&&known('F2')){
   const dir1=m==='right'?'doprava':sense(d.F1),dir2=m==='right'?'nahoru':sense(d.F2);
   if(m==='right')parts.push('Na '+subjectCase(first)+mass+' působí na hladké desce dvě kolmé vodorovné síly: '+x('F1')+' doprava a '+x('F2')+' kolmo od nás.');
   else parts.push('Na '+subjectCase(first)+mass+' působí v jedné přímce dvě vodorovné síly: '+(G.sign(d.F1)?x('F1')+' '+dir1:x('F1'))+' a '+(G.sign(d.F2)?x('F2')+' '+dir2:x('F2'))+'.');
  }else{
   parts.push('Na '+subjectCase(first)+mass+' působí dvě vodorovné síly. '+(m==='line'?'Leží v jedné přímce.':'Jsou navzájem kolmé: první míří doprava, druhá od nás.'));
   if(known('F1'))parts.push(m==='right'?'První síla má velikost '+x('F1')+'.':signed('První síla','F1'));
   if(known('F2'))parts.push(m==='right'?'Druhá síla má velikost '+x('F2')+'.':signed('Druhá síla','F2'));
  }
  if(known('R'))parts.push(m==='right'?'Velikost výslednice je '+x('R')+'.':signed('Výslednice','R'));
  if(known('a'))parts.push(G.sign(d.a)===0?'Zrychlení je nulové.':'Zrychlení má velikost '+x('a')+(m==='line'?' a míří '+sense(d.a):'')+'.');
 }else if(tab==='tah-tlak'){
  const hanging=supportMode==='hang';
  const base=hanging?' visí na svislém laně':' leží na vodorovné podložce';
  if(verticalAcc&&known('a')){
   parts.push(first+mass+base+' ve výtahu. '+(G.sign(d.a)===0?'Výtah má nulové zrychlení.':'Zrychlení výtahu má velikost '+x('a')+' a směr '+sense(d.a,true)+'.'));
  }else if(verticalAcc)parts.push(first+mass+base+' ve výtahu, který má svislé zrychlení.');
  else parts.push(first+mass+base+' a je v klidu.');
  if(known('W'))parts.push('Tíhová síla má velikost '+x('W')+'.');
  if(known('H'))parts.push('Lano táhne vzhůru silou '+x('H')+'.');
  if(known('N'))parts.push('Podložka působí vzhůru silou '+x('N')+'.');
  if(known('R'))parts.push(signed('Výslednice','R',true));
 }else{
  if(m==='grip'){
   parts.push(first+mass+' stojí na vodorovné podlaze. Táhneme vodorovně a tah postupně zvětšujeme.');
  }else if(known('P'))parts.push(subjectCase(first,true)+mass+' táhneme po vodorovné podlaze doprava silou '+x('P')+'. '+first+' klouže.');
  else parts.push(first+mass+' klouže doprava po vodorovné podlaze.');
  if(known('N'))parts.push('Podložka působí kolmo vzhůru silou '+x('N')+'.');
  if(known('f'))parts.push('Součinitel smykového tření je '+x('f')+'.');
  if(known('f0'))parts.push('Součinitel klidového tření je '+x('f0')+'.');
  if(known('T'))parts.push('Smyková třecí síla má velikost '+x('T')+'.');
  if(known('T0'))parts.push('K uvedení do pohybu je potřeba tah alespoň '+x('T0')+'.');
  if(known('R'))parts.push(signed('Výslednice','R'));
  if(known('a'))parts.push(G.sign(d.a)===0?'Těleso klouže stálou rychlostí.':'Zrychlení má velikost '+x('a')+' a míří '+sense(d.a)+'.');
 }
 const usesG=g.some(k=>c.paths[k].steps.some(r=>['weight','normal','massSlide','massRope','massSupport'].includes(r.id)));
 if(usesG)parts.push('Počítej s tíhovým zrychlením '+inline(val('g',10))+'.');
 return [...parts,ask(g)].join(' ');
}
function subjectCase(s,upper=false){
 const v=s.toLocaleLowerCase('cs'),word=({'bedna':'bednu','přepravka':'přepravku','sáně':'sáně','krabice':'krabici'})[v]??v;
 return upper?cap(word):word;
}
function renderPick(focus){
 const s=st(),p=plans(),known=new Set(s.known);
 const labels=G.qty(mode()).map(k=>{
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
 const m=mode(),s=st(),v=tab==='vyslednice',z=tab==='tah-tlak';
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
 $('acc-option').hidden=!z;$('vertical-acc').checked=verticalAcc;
 $('condition-label').textContent=v?'Směr sil':z?'Na čem je těleso':'Druh tření';
 const data=v?[['line','V jedné přímce'],['right','Kolmé síly']]:z?[['hang','Závěs'],['load','Podložka']]:[['slip','Smykové'],['grip','Mez klidového']];
 const selected=v?forceMode:z?supportMode:frictionMode;
 $('condition-buttons').replaceChildren(...data.map(([key,label])=>{
  const b=document.createElement('button');b.type='button';b.dataset.mode=key;b.textContent=label;b.setAttribute('aria-pressed',String(selected===key));
  b.onclick=()=>{if(v)forceMode=key;else if(z)supportMode=key;else frictionMode=key;goTo(tab);};
  return b;
 }));
 $('auto').checked=s.auto;$('random-goal').checked=s.random;
 const cells=G.config[m].cards.map(k=>G.laws[k]);
 insert($('formula-list'),cells.map(f=>'<div>'+block(f)+'</div>').join(''));
 $('model-note').textContent=m==='line'?'Sčítáme podepsané složky sil, které působí na stejné těleso. Nulová výslednice znamená nulové zrychlení.':m==='right'?'Síly míří podél dvou kolmých os v rovině. Složky sčítáme vektorově; Pythagorova věta dává velikost výslednice.':m==='grip'?'Klidové tření se přizpůsobuje tahu až do vypočteného maxima. Hodnota na mezi není skutečná třecí síla v každé situaci.':m==='slip'?'Těleso klouže po vodorovné podlaze doprava. Smykové tření působí proti klouzání.':'Tah závěsu nebo normálová reakce působí na těleso vzhůru. Síla tělesa na závěs či podložku má stejnou velikost, opačný směr a působí na jiné těleso.';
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
 $('answer-rows').replaceChildren(...rows);$('feedback').textContent='';$('answer-direction').hidden=!current.goals.some(isDirected);$('answer-direction').textContent=isVertical()?'Nahoru je kladný směr, dolů záporný.':'Doprava je kladný směr, doleva záporný.';
 $('solution').hidden=$('answer-box').hidden=false;
 if(closePanels)$('solution').open=$('answer-box').open=false;
 renderSolution();math();
}
const defaults={
 line:{d:{F1:12,F2:-5},g:'R'},right:{d:{F1:6,F2:8},g:'R'},
 hangRest:{d:{m:3},g:'H'},loadRest:{d:{m:4},g:'N'},
 hangMove:{d:{m:4,a:2},g:'H'},loadMove:{d:{m:5,a:-2},g:'N'},
 slip:{d:{m:8,f:.25},g:'T'},grip:{d:{m:10,f0:.3},g:'T0'}
};
function teachingGoals(known,p,initial){
 const options=asks(p);
 if(!options.length)return [];
 if(initial&&p[defaults[mode()].g])return [defaults[mode()].g];
 const relevant=options.filter(k=>required(known,p,[k]).length===known.length);
 const pool=relevant.length?relevant:options;
 const longest=Math.max(...pool.map(k=>p[k].cost));
 const challenging=pool.filter(k=>p[k].cost===longest);
 const fresh=challenging.filter(k=>k!==st().previousGoal);
 return [G.pick(fresh.length?fresh:challenging)];
}
function seed(){
 const s=st(),set=G.starters[mode()],others=set.filter(x=>x.join(',')!==s.varied);
 const next=G.pick(others.length?others:set);s.varied=next.join(',');
 return minimal(next);
}
function generate({reseed=true,focus=null,initial=false}={}){
 const s=st(),m=mode(),attempts=s.auto&&reseed?13:1;
 for(let i=0;i<attempts;i++){
  const initialKeys=Object.keys(defaults[m].d);
  let known=s.auto&&reseed?(initial&&i===0?initialKeys:seed()):s.known;
  let p=plans(known);
  let goals=s.auto&&reseed&&!s.random?teachingGoals(known,p,initial):pickGoals(known,p,s.random,s.previousGoal,s.auto&&reseed);
  if(!goals.length)continue;
  if(s.auto&&reseed){
   known=required(known,p,goals);p=plans(known);
   if(goals.some(k=>!p[k]))continue;
  }
  let candidate=G.sample(m,known,p,goals,s.prev);
  if(!candidate)continue;
  if(initial&&i===0){
   const d=Object.fromEntries(known.map(k=>[k,defaults[m].d[k]]));
   const data={};for(const g of goals)data[g]=G.calc(m,d,p[g].steps)[g];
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
 const formula=V[r.out][0]+'='+tex(r.expr);
 if(r.middle)for(const [explanation,equation] of r.middle)html+=noteText(explanation)+block(equation);
 if(r.middle?.at(-1)?.[1]===formula||r.laws.includes(formula))return html;
 return html+noteText(r.note)+block(formula);
}
const isDirected=k=>['R','a','F1','F2'].includes(k)&&mode()!=='right';
function direction(k,v,solved){
 if(!isDirected(k)){
  if(mode()==='right'&&k==='R'){
   if(G.sign(v)===0)return 'Výslednice je nulová.';
   if(solved.F1===0)return 'Výslednice míří od nás ve směru druhé síly.';
   if(solved.F2===0)return 'Výslednice míří doprava ve směru první síly.';
   return 'Výslednice míří mezi směry obou sil.';
  }
  return '';
 }
 const n=G.sign(v);
 return !n?'Veličina je nulová.':(n<0?'Záporné':'Kladné')+' znaménko znamená směr '+sense(v,isVertical())+'.';
}
function renderSolution(){
 if(!current)return;
 const c=current,m=mode(),all=$('show-algebra').checked,seen=new Set(),written=new Set();
 let out=noteText((isVertical()?'Nahoru je kladný směr. ':m==='right'||m==='grip'?'':'Doprava je kladný směr. ')+'Ve výpočtu zachováme plnou přesnost.');
 for(const goal of c.goals){
  const steps=c.paths[goal].steps;
  const solved=G.calc(m,c.d,steps);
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
     if(c.goals.includes(k)&&direction(k,result,solved))out+='<p class="direction">'+direction(k,result,solved)+'</p>';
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
   if(direction(goal,solved[goal],solved))out+='<p class="direction">'+direction(goal,solved[goal],solved)+'</p>';
   out+='</div>';
  }
 }

 insert($('solution-content'),out);math();
}
function goTo(newTab){
 tab=newTab;history.replaceState(null,'','#'+tab);setup();
 if(st().context){current=st().context;renderPick();renderTask();}
 else generate({initial:true});
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>goTo(b.dataset.tab));
$('vertical-acc').onchange=()=>{verticalAcc=$('vertical-acc').checked;goTo('tah-tlak');};
$('generate').onclick=()=>generate();
$('auto').onchange=()=>{st().auto=$('auto').checked;if(st().auto)generate();};
$('random-goal').onchange=()=>{
 const s=st();s.random=$('random-goal').checked;
 if(!current)return;
 const goals=s.random?pickGoals(s.known,current.paths,true,current.goals[0],s.auto):(s.auto?current.defaultGoals??asks(current.paths):asks(current.paths));
 try{
  const data={};for(const k of goals)data[k]=G.calc(mode(),current.d,current.paths[k].steps)[k];
  current={...current,goals,data};s.context=current;
  if(!$('solution').hidden)renderTask(false);
 }catch(e){$('problem-note').textContent=e.message;}
};
$('apply').onclick=()=>{
 const s=st(),d=Object.fromEntries(s.known.map(k=>[k,G.parse($('input-'+k).value)])),p=plans();
 const goals=current?.goals??pickGoals(s.known,p,s.random);
 if(!goals.length){$('problem-note').textContent='Z vybraných veličin nejde nic dalšího jednoznačně dopočítat.';return;}
 try{
  const data={};for(const k of goals)data[k]=G.calc(mode(),d,p[k].steps)[k];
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
