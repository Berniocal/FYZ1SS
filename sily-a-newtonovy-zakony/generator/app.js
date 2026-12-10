(function(){
'use strict';
const G=window.Forces,V=G.V,S=String.raw,$=id=>document.getElementById(id);
const state=Object.fromEntries(Object.keys(G.config).map(k=>[k,{known:[],auto:true,context:null,prev:'',varied:'',cycle:0,held:{}}]));
const tabs=['vyslednice','tah-tlak','treni'];
let tab=tabs.includes(location.hash.slice(1))?location.hash.slice(1):tabs[0],kinematics=false,supportMode='hang',verticalAcc=false,frictionMode='slip',view='steps',current=null,frame=0;
const mode=()=>tab==='vyslednice'?(kinematics?'motionK':'motion'):tab==='treni'?frictionMode:(supportMode==='hang'?'hang':'load')+(verticalAcc?'Move':'Rest'),st=()=>state[mode()];
const inline=t=>S`\(${t}\)`,block=t=>S`<div class="equation">\[${t}\]</div>`,num=G.fmt;
const val=(k,x,u=V[k][2],style='given')=>G.numberTex(num(x,style))+(G.unitTex[u]?S`\,${G.unitTex[u]}`:'');
const shownUnit=(c,k)=>c?.units?.[k]??V[k][2];
const shownNumber=(c,k)=>c.d[k]/G.scale(shownUnit(c,k));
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
const asksFor={
 R:'Jak velká je výsledná síla?',m:'Jakou hmotnost má těleso?',a:'Jaké má zrychlení?',
 dv:'O kolik se změní rychlost?',dt:'Jak dlouho síla působí?',v0:'Jaká je počáteční rychlost tělesa?',v:'Jakou rychlost má těleso na konci?',s:'Jakou dráhu těleso urazí?',
 W:'Jak velká tíhová síla působí na těleso?',H:'Jakou silou táhne závěs těleso vzhůru?',N:'Jakou silou působí podložka na těleso?',
 P:'Jak velká je tažná síla?',T:'Jak velká je smyková třecí síla?',f:'Jaký je součinitel smykového tření?',
 T0:'Jak silně je potřeba táhnout, aby se těleso právě pohnulo?',f0:'Jaký je součinitel klidového tření?'
};
// Separate situations, not just another name for the same box.
const settings={
 hang:[
  ['závaží','Ve školní dílně'],['kbelík','Nad studnou'],
  ['brašna s nářadím','U lešení'],['pytel mouky','U zásobovacího otvoru'],
  ['reflektor','Nad jevištěm'],['síť s míči','V tělocvičně'],
  ['kanystr','Nad podlahou skladu'],['kufr s vrtačkou','V montážní hale'],
  ['koš s jablky','U horního okna stodoly'],['přepravka','Na dvoře']
 ],
 load:[
  ['krabice','ve výtahu'],['kufr','v hotelovém výtahu'],
  ['kbelík s barvou','na stavební plošině'],['pytel brambor','v nákladním výtahu'],
  ['brašna s nářadím','na zdviži v dílně'],['balík papíru','ve výtahu v tiskárně'],
  ['bedýnka hrušek','na plošině u skladu'],['přepravka se součástkami','v montážním výtahu'],
  ['plná taška','ve výtahu u nástupiště'],['sada knih','na plošině v knihovně']
 ],
 friction:[
  ['bedna','podlaze skladu'],['nízký regál','parketách v učebně'],
  ['sáňky','uježděném sněhu na rovině'],['pytel','betonu na dvoře'],
  ['sportovní žíněnka','podlaze tělocvičny'],['gumová rohož','podlaze šatny'],
  ['nářaďová skříňka','podlaze dílny'],['přepravka s lahvemi','dlažbě v chodbě'],
  ['dřevěný špalek','pracovní desce'],['ocelový díl','plastové podložce']
 ]
};
function isVertical(){return tab==='tah-tlak';}
function sense(x,vertical=false){
 if(G.isMotion(mode()))return x<0?'proti směru jízdy':'ve směru jízdy';
 return x<0?(vertical?'dolů':'doleva'):(vertical?'nahoru':'doprava');
}
function ask(goals){
 if(goals.length!==1)return 'Urči '+list(goals.map(k=>V[k][3]))+'.';
 const k=goals[0],asks=asksFor[k];
 if(['motion','motionK','slip','hangMove','loadMove'].includes(mode())&&['R','a'].includes(k))return (k==='a'?'Jak velké je zrychlení?':asks)+' Uveď i směr.';
 return asks;
}
function story(c){
 const m=mode(),d=c.d,g=c.goals,known=k=>k in d;
 const x=k=>inline(val(k,Math.abs(shownNumber(c,k)),shownUnit(c,k)));
 const mass=known('m')?' o hmotnosti '+x('m'):'';
 const parts=[];let specificQuestion;
 const signed=(label,k,vertical=false)=>G.sign(d[k])===0?label+' je nulová.':label+' má velikost '+x(k)+' a směr '+sense(d[k],vertical)+'.';
 if(G.isMotion(m)){
  const {name='Vozidlo',where='',verb='jede'}=c.profile??{};
  const subject=where?where+' '+name.toLocaleLowerCase('cs'):name;
  const timed=known('dt')?' za '+x('dt'):'';
  const startZero=known('v0')&&G.sign(d.v0)===0;
  let timeInIntro=false,accExplained=false;
  if(m==='motion'&&known('dv')&&c.profile?.v0===0&&d.dv>0){
   parts.push(subject+mass+' rovnoměrně zrychlí z klidu na '+x('dv')+timed+'.');
   timeInIntro=known('dt');accExplained=true;
  }else if(known('v0')&&known('v')&&G.sign(d.v-d.v0)!==0){
   const opening=startZero?' se rozjede z klidu':d.v>d.v0?' zrychlí z '+x('v0'):' zpomalí z '+x('v0');
   parts.push(subject+mass+opening+' na '+x('v')+timed+'.');
   timeInIntro=known('dt');
  }else if(known('dv')&&G.sign(d.dv)!==0){
   parts.push(subject+mass+(d.dv>0?' zrychlí':' zpomalí')+timed+' o '+x('dv')+'.');
   timeInIntro=known('dt');
  }else{
   if(startZero)parts.push(subject+mass+' se rozjíždí z klidu.');
   else if(where)parts.push(where+' '+verb+' '+name.toLocaleLowerCase('cs')+mass+(known('v0')?' rychlostí '+x('v0'):'')+'.');
   else parts.push(subject+mass+' '+verb+(known('v0')?' rychlostí '+x('v0'):' po rovné dráze')+'.');
   if(known('v'))parts.push('Na konci má rychlost '+x('v')+'.');
   if(known('dv'))parts.push('Rychlost se nemění.');
  }
  if(known('R')){
   const time=known('dt')&&!timeInIntro?'Po dobu '+x('dt')+' ':'';
   parts.push(G.sign(d.R)===0?(time?time+'se síly vyrovnávají.':'Síly se vyrovnávají.'):(time?time+'působí':'Působí')+' stálá výsledná síla '+x('R')+' '+sense(d.R)+'.');
  }else if(known('dt')&&!timeInIntro&&!known('s')){
   parts.push('Pohyb sledujeme po dobu '+x('dt')+'.');
  }
  if(known('a'))parts.push(G.sign(d.a)===0?'Rychlost se nemění.':'Zrychlení má velikost '+x('a')+' a míří '+sense(d.a)+'.');
  if(known('s')){
   if(known('dt')&&!timeInIntro&&!known('R'))parts.push('Za '+x('dt')+' urazí '+x('s')+'.');
   else parts.push((known('dt')?'Za tu dobu':'V tomto úseku')+' urazí '+x('s')+'.');
  }
  if(!known('a')&&!known('R')&&!accExplained)parts.push('Zrychlení je stálé.');
 }else if(tab==='tah-tlak'){
  const hanging=supportMode==='hang';
  const [subject,place]=settings[supportMode][c.variant%settings[supportMode].length];
  const direction=known('a')?sense(d.a,true):'';
  if(hanging){
   if(verticalAcc&&known('a')){
    parts.push(place+' je na svislém laně '+subject+mass+'.');
    if(g.length===1&&g[0]==='H'&&G.sign(d.a)!==0){
     specificQuestion='Jakou silou musí táhnout lano, aby zrychlení mířilo '+direction+' a mělo velikost '+x('a')+'?';
    }else parts.push(G.sign(d.a)===0?'Rychlost se nemění.':'Zrychlení '+direction+' má velikost '+x('a')+'.');
   }else if(verticalAcc)parts.push(place+' se na laně pohybuje '+subject+mass+' se svislým zrychlením.');
   else parts.push(place+' v klidu visí '+subject+mass+' na svislém laně.');
  }else{
   parts.push(cap(subject)+mass+' leží na vodorovné podlaze '+place+(verticalAcc?'.':' a je v klidu.'));
   if(verticalAcc)parts.push(known('a')?'Zrychlení podlahy míří '+direction+' a má velikost '+x('a')+'.':'Podlaha se pohybuje se svislým zrychlením.');
  }
  if(known('W'))parts.push('Tíhová síla má velikost '+x('W')+'.');
  if(known('H'))parts.push('Lano táhne vzhůru silou '+x('H')+'.');
  if(known('N'))parts.push('Podložka působí vzhůru silou '+x('N')+'.');
  if(known('R'))parts.push(signed('Výslednice','R',true));
 }else{
  const [subject,surface]=settings.friction[c.variant%settings.friction.length];
  if(m==='grip'){
   parts.push('Na '+surface+' je v klidu '+subject+mass+'. Postupně zvyšujeme vodorovný tah.');
  }else{
   parts.push(cap(subject)+mass+' klouže doprava po '+surface+(known('P')?'. Ve směru pohybu táhneme vodorovně silou '+x('P')+'.':'.'));
  }
  if(known('N'))parts.push('Podložka působí kolmo vzhůru silou '+x('N')+'.');
  if(known('f'))parts.push('Součinitel smykového tření je '+x('f')+'.');
  if(known('f0'))parts.push('Součinitel klidového tření je '+x('f0')+'.');
  if(known('T'))parts.push('Smyková třecí síla má velikost '+x('T')+'.');
  if(known('T0'))parts.push('Těleso se dá do pohybu, když tah dosáhne '+x('T0')+'.');
  if(known('R'))parts.push(signed('Výslednice','R'));
  if(known('a'))parts.push(G.sign(d.a)===0?'Těleso klouže stálou rychlostí.':'Zrychlení má velikost '+x('a')+' a míří '+sense(d.a)+'.');
 }
 const usesG=g.some(k=>c.paths[k].steps.some(r=>['weight','normal','massSlide','massRope','massSupport'].includes(r.id)));
 if(usesG)parts.push('Počítej s tíhovým zrychlením '+inline(val('g',10))+'.');
 return [...parts,specificQuestion??ask(g)].join(' ');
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
   s.held=Object.fromEntries(Object.entries(s.held).filter(([key])=>s.known.includes(key)));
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
  inp.value=current&&k in current.d?num(shownNumber(current,k)):'';
  lab.htmlFor=inp.id;lab.textContent=inline(V[k][0]);unit.className='unit';unit.textContent=shownUnit(current,k);div.append(lab,inp,unit);return div;
 });
 $('known-values').replaceChildren(...rows);
 $('apply').disabled=!rows.length;
}
function setup(){
 const m=mode(),s=st(),v=tab==='vyslednice',z=tab==='tah-tlak';
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
 $('acc-option').hidden=!z;$('vertical-acc').checked=verticalAcc;
 $('kinematics-option').hidden=!v;$('with-kinematics').checked=kinematics;
 $('conditions').hidden=v;
 $('condition-label').textContent=z?'Na čem je těleso':'Druh tření';
 const data=v?[]:z?[['hang','Závěs'],['load','Podložka']]:[['slip','Smykové'],['grip','Mez klidového']];
 const selected=z?supportMode:frictionMode;
 $('condition-buttons').replaceChildren(...data.map(([key,label])=>{
  const b=document.createElement('button');b.type='button';b.dataset.mode=key;b.textContent=label;b.setAttribute('aria-pressed',String(selected===key));
  b.onclick=()=>{if(z)supportMode=key;else frictionMode=key;goTo(tab);};
  return b;
 }));
 $('auto').checked=s.auto;
 const cells=v?[G.laws.motionForce,...(kinematics?[G.laws.velocity,G.laws.displacement]:[])]:G.config[m].cards.map(k=>G.laws[k]);
 insert($('formula-list'),cells.map(f=>'<div>'+block(f)+'</div>').join(''));
 const note=v?'Výslednice všech sil udává zrychlení tělesa.':m==='grip'?'Klidové tření se přizpůsobuje tahu až do vypočteného maxima. Hodnota na mezi není skutečná třecí síla v každé situaci.':m==='slip'?'Smykové tření působí proti klouzání.':'Tah závěsu nebo normálová reakce působí na těleso vzhůru. Síla tělesa na závěs či podložku má stejnou velikost, opačný směr a působí na jiné těleso.';
 insert($('model-note'),note+(v&&kinematics?' Počítáme od začátku měření, takže '+inline('t='+V.dt[0])+'. Dráha platí, pokud těleso nezmění směr.':''));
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
 $('answer-rows').replaceChildren(...rows);$('feedback').textContent='';$('answer-direction').hidden=!current.goals.some(isDirected);$('answer-direction').textContent=isVertical()?'Nahoru je kladný směr, dolů záporný.':G.isMotion(mode())?'Kladný směr odpovídá směru jízdy.':'Doprava je kladný směr, doleva záporný.';
 $('solution').hidden=$('answer-box').hidden=false;
 if(closePanels)$('solution').open=$('answer-box').open=false;
 renderSolution();math();
}
const defaults={
 motion:{d:{m:1600,dv:100/3.6,dt:8},g:'R',profile:G.motions[0]},
 motionK:{d:{m:1200,R:2400,dt:5,v0:0},g:['s','v'],profile:G.motions[1]},
 hangRest:{d:{m:3},g:'H'},loadRest:{d:{m:4},g:'N'},
 hangMove:{d:{m:5,a:2},g:'H'},loadMove:{d:{m:5,a:-2},g:'N'},
 slip:{d:{m:8,f:.25},g:'T'},grip:{d:{m:10,f0:.3},g:'T0'}
};
function teachingGoals(known,p,initial){
 const options=asks(p);
 if(!options.length)return [];
 const start=[defaults[mode()].g].flat();
 if(initial&&start.every(k=>p[k]))return start;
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
  const goals=s.auto&&reseed?teachingGoals(known,p,initial&&i===0):asks(p);
  if(!goals.length)continue;
  if(s.auto&&reseed){
   known=required(known,p,goals);p=plans(known);
   if(goals.some(k=>!p[k]))continue;
  }
  let candidate;
  if(initial&&i===0&&s.auto){
   const d=Object.fromEntries(known.map(k=>[k,defaults[m].d[k]]));
   const data={};for(const g of goals)data[g]=G.calc(m,d,p[g].steps)[g];
   const profile=defaults[m].profile,units=G.display(m,d,profile,s.cycle);
   candidate={d,goals,data,units,token:JSON.stringify(d),variant:0,profile};
  }else candidate=G.sample(m,known,p,goals,s.prev,s.cycle,s.held);
  if(!candidate)continue;
  s.known=known;s.prev=candidate.token;s.previousGoal=goals[0];
  current={...candidate,paths:p};s.context=current;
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
 const compact=x=>x.replace(/\s+/gu,'');
 if(r.direct||r.middle?.at(-1)?.[1]===formula||r.laws.some(l=>compact(l)===compact(formula)))return html;
 return html+noteText(r.note)+block(formula);
}
const isDirected=k=>['R','a','dv'].includes(k);
function direction(k,v){
 if(!isDirected(k))return '';
 const n=G.sign(v);
 if(k==='dv')return !n?'Rychlost se nezměnila.':n<0?'Rychlost se zmenšila.':'Rychlost se zvětšila.';
 return !n?'Veličina je nulová.':(n<0?'Záporné':'Kladné')+' znaménko označuje směr '+sense(v,isVertical())+'.';
}
function conversions(c,used,converted){
 let html='';
 for(const k of [...new Set(used)]){
  if(!(k in c.d)||converted.has(k))continue;
  const u=shownUnit(c,k),base=V[k][2];
  if(u===base||G.sign(c.d[k])===0)continue;
  converted.add(k);
  const x=shownNumber(c,k),n=G.numberTex(num(x)),w=G.unitTex[base],value=c.d[k],approx=!G.close(G.parse(num(value,'normal')),value);
  const math=u==='km/h'?S`\frac{${n}}{3{,}6}\,${w}`:S`${n}\cdot 1000\,${w}`;
  if(k==='dv'&&c.profile?.v0===0&&c.d.dv>0&&mode()==='motion')
   html+=noteText('Rozjíždí se z klidu. Změna rychlosti je tedy stejná jako rychlost na konci.');
  html+=noteText('Před dosazením převedeme '+V[k][3]+' do základní jednotky.')
   +block(V[k][0]+'='+val(k,x,u)+'='+math+(approx?S`\doteq`:'=')+val(k,value,base,'normal'));
 }
 return html;
}
const shortSI=(c,k)=>shownUnit(c,k)!==V[k][2]?G.parse(num(c.d[k],'normal')):c.d[k];
function renderSolution(){
 if(!current)return;
 const c=current,m=mode(),all=$('show-algebra').checked,seen=new Set(),written=new Set(),converted=new Set();
 let out=noteText((isVertical()?'Nahoru je kladný směr. ':m==='grip'?'':G.isMotion(m)?'Směr jízdy bereme jako kladný. ':'Doprava je kladný směr. ')+(m==='motionK'?'Počítáme od začátku měření: '+inline('t='+V.dt[0])+'. ':'')+'Ve výpočtu zachováme plnou přesnost.');
 for(const goal of c.goals){
  const steps=c.paths[goal].steps;
  const solved=G.calc(m,c.d,steps);
  if(view==='steps'){
   const values=Object.fromEntries(Object.keys(c.d).map(k=>[k,shortSI(c,k)]));
   for(const r of steps){
    const k=r.out,l=V[k][0],result=solved[k],approx=r.deps.some(x=>x in values&&!G.close(values[x],solved[x]));
    if(!written.has(k)){
     written.add(k);
     out+='<div class="step"><p><strong>'+cap(V[k][1])+'</strong></p>';
     out+=all?ruleIntro(r,seen):block(l+'='+tex(r.expr));
     out+=conversions(c,r.deps,converted);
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
   const keys=G.keys(expr),d=Object.fromEntries(keys.map(k=>[k,shortSI(c,k)])),approx=keys.some(k=>!G.close(d[k],c.d[k]));
   out+=conversions(c,keys,converted);
   if(all)out+=noteText('Teď dosadíme zadané hodnoty ve slučitelných jednotkách:');
   out+=block(l+(approx?S`\doteq`:'=')+G.tex(expr,d))+block(fmtResult(goal,solved[goal],'final'));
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
$('with-kinematics').onchange=()=>{kinematics=$('with-kinematics').checked;goTo('vyslednice');};
$('generate').onclick=()=>{st().cycle++;generate();};
$('auto').onchange=()=>{st().auto=$('auto').checked;if(st().auto){st().held={};generate();}};
$('apply').onclick=()=>{
 const s=st(),d=Object.fromEntries(s.known.map(k=>[k,G.parse($('input-'+k).value)*G.scale(shownUnit(current,k))])),p=plans();
 const goals=current?.goals??asks(p);
 if(!goals.length){$('problem-note').textContent='Z vybraných veličin nejde nic dalšího jednoznačně dopočítat.';return;}
 try{
  const data={};for(const k of goals)data[k]=G.calc(mode(),d,p[k].steps)[k];
  current={...current,d,goals,data,paths:p,variant:current?.variant??0};s.context=current;s.held={...d};s.auto=false;$('auto').checked=false;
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
