/* One-dimensional momentum and collisions. Values are signed SI components. */
(function(root){
'use strict';
const S=String.raw;
const V={
 m:['m','hmotnost','kg','hmotnost'],v0:['v_0','počáteční rychlost','m/s','počáteční rychlost'],v:['v','konečná rychlost','m/s','konečnou rychlost'],dv:[S`\Delta v`,'změna rychlosti','m/s','změnu rychlosti'],
 a:['a','zrychlení','m/s²','zrychlení'],dt:[S`\Delta t`,'doba působení','s','dobu působení'],F:['F','výsledná síla','N','výslednou sílu'],
 p0:['p_0','počáteční hybnost','kg·m/s','počáteční hybnost'],p:['p','konečná hybnost','kg·m/s','konečnou hybnost'],dp:[S`\Delta p`,'změna hybnosti','kg·m/s','změnu hybnosti'],I:['I','impulz síly','N·s','impulz síly'],s:['s','dráha','m','dráhu'],
 m1:['m_1','hmotnost prvního tělesa','kg','hmotnost prvního tělesa'],m2:['m_2','hmotnost druhého tělesa','kg','hmotnost druhého tělesa'],
 v1:['v_1','rychlost prvního před srážkou','m/s','rychlost prvního před srážkou'],v2:['v_2','rychlost druhého před srážkou','m/s','rychlost druhého před srážkou'],
 w:["v'",'společná rychlost po srážce','m/s','společnou rychlost po srážce'],u1:["v_1'",'rychlost prvního po srážce','m/s','rychlost prvního po srážce'],u2:["v_2'",'rychlost druhého po srážce','m/s','rychlost druhého po srážce']};
const unitTex={'kg':S`\mathrm{kg}`,'m':S`\mathrm{m}`,'m/s':S`\mathrm{m\,s^{-1}}`,'m/s²':S`\mathrm{m\,s^{-2}}`,'kg·m/s':S`\mathrm{kg\,m\,s^{-1}}`,'N·s':S`\mathrm{N\,s}`,'N':S`\mathrm{N}`,'s':S`\mathrm{s}`};
const close=(a,b)=>Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(a),Math.abs(b));
const sign=x=>close(x,0)?0:Math.sign(x);
const fmt=(x,style='given')=>{
 if(!Number.isFinite(x))return '';
 if(Math.abs(x)<1e-12)return '0';
 const mag=Math.abs(x);
 if(mag<.0001||mag>=1e7){
  const [mant,exp]=x.toExponential(style==='given'?13:3).split('e');
  return (style==='given'?String(Number(mant)):mant).replace('.',',')+'e'+Number(exp);
 }
 if(style==='given')return String(Number(x.toPrecision(14))).replace('.',',');
 const digits=style==='final'&&mag>=1?1:Math.max(3,2-Math.floor(Math.log10(mag)));
 const shown=x.toFixed(Math.min(digits,13)),n=Number(shown);
 return (close(x,n)?String(n):shown).replace('.',',');
};
function parse(s){const t=String(s).trim().replace(/[\u00a0\u202f ]/g,'').replace('−','-').replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(t)?Number(t):NaN;}
const numberTex=x=>String(x).replace(',','{,}').replace(/e(-?\d+)$/, '\\cdot10^{$1}');
const E=(o,...args)=>({o,args});
const add=(...args)=>{args=args.filter(x=>x!==0);return args.length===0?0:args.length===1?args[0]:E('+',...args)};
const sub=(a,b)=>b===0?a:E('-',a,b);
const mul=(...args)=>{if(args.includes(0))return 0;args=args.filter(x=>x!==1);return args.length===0?1:args.length===1?args[0]:E('*',...args)};
const div=(a,b)=>b===1?a:E('/',a,b),square=x=>E('^',x,2),sqrt=x=>E('sqrt',x);
function flatten(e){
 if(!e||typeof e!=='object')return e;
 const xs=e.args.map(flatten);
 if(e.o==='+'||e.o==='-'||e.o==='^'||e.o==='sqrt')return E(e.o,...xs);
 const sides=[[],[]];
 function scan(x,side){
  if(x?.o==='*')x.args.forEach(y=>scan(y,side));
  else if(x?.o==='/'){scan(x.args[0],side);scan(x.args[1],1-side);}
  else sides[side].push(x);
 }
 scan(E(e.o,...xs),0);
 return div(mul(...sides[0]),mul(...sides[1]));
}
const keys=e=>typeof e==='string'?[e]:e&&typeof e==='object'?[...new Set(e.args.flatMap(keys))]:[];
function exprValue(e,data){
 if(typeof e==='number')return e;
 if(typeof e==='string')return data[e];
 const a=e.args.map(x=>exprValue(x,data));
 if(e.o==='+')return a.reduce((x,y)=>x+y,0);
 if(e.o==='-')return a[0]-a[1];
 if(e.o==='*')return a.reduce((x,y)=>x*y,1);
 if(e.o==='/')return close(a[1],0)?NaN:a[0]/a[1];
 if(e.o==='sqrt')return a[0]<-1e-10?NaN:close(a[0],0)?0:Math.sqrt(a[0]);
 return a[0]**a[1];
}
function tex(expr,values,level=0){
 const e=flatten(expr);
 if(typeof e==='number')return numberTex(fmt(e));
 if(typeof e==='string'){
  if(!values)return V[e][0];
  const text=numberTex(fmt(values[e]))+S`\,${unitTex[V[e][2]]}`;
  return values[e]<0&&level>=2?S`\left(${text}\right)`:text;
 }
 const [a,b]=e.args,t=(x,p=0)=>tex(x,values,p),group=x=>S`\left(${x}\right)`;
 if(e.o==='sqrt')return S`\sqrt{${t(a)}}`;
 if(e.o==='^')return S`${values&&typeof a==='string'||typeof a==='object'?group(t(a)):t(a,3)}^{${t(b)}}`;
 if(e.o==='/'){
  const n=t(a),d=t(b);
  return n.includes(S`\frac`)||d.includes(S`\frac`)?t(a,2)+S`\div`+group(d):S`\frac{${n}}{${d}}`;
 }
 const result=e.o==='*'?e.args.map(x=>t(x,2)).join(S`\cdot `):e.o==='-'?t(a,1)+' - '+t(b,2):e.args.map((x,i)=>t(x,i?2:1)).join(' + ');
 return level>(e.o==='*'?2:1)?group(result):result;
}
function replace(e,k,exp){
 if(e===k)return exp;
 return e&&typeof e==='object'?flatten(E(e.o,...e.args.map(x=>replace(x,k,exp)))):e;
}
const laws={
 mom:S`p=mv`,mom0:S`p_0=mv_0`,vel:S`\Delta v=v-v_0`,
 acc:S`a=\frac{\Delta v}{\Delta t}`,force:S`F=ma=m\frac{\Delta v}{\Delta t}`,
 diff:S`\Delta p=p-p_0`,equal:S`I=\Delta p`,imp:S`I=F\,\Delta t`,
 motion:S`s=v_0\Delta t+\frac12 a(\Delta t)^2`,
 average:S`s=\frac{v_0+v}{2}\,\Delta t`,
 noTime:S`v^2-v_0^2=2as`,
 join:S`m_1v_1+m_2v_2=(m_1+m_2)v'`,
 conserve:S`m_1v_1+m_2v_2=m_1v_1'+m_2v_2'`,
 energy:S`\frac12m_1v_1^2+\frac12m_2v_2^2=\frac12m_1(v_1')^2+\frac12m_2(v_2')^2`,
 relative:S`v_1'-v_2'=-(v_1-v_2)`
};
const rules={main:[],kin:[],join:[],elastic:[]};
const plain='Hledaná veličina už je vyjádřená.';
const divide=x=>'Obě strany vydělíme výrazem \\('+tex(x)+'\\).';
const times=x=>'Obě strany vynásobíme výrazem \\('+tex(x)+'\\).';
const subtract=x=>'Od obou stran odečteme \\('+tex(x)+'\\).';
const plus=x=>'K oběma stranám přičteme \\('+tex(x)+'\\).';
function put(group,id,out,expr,note=plain,opt={}){
 const x={id,out,expr:flatten(expr),note,groups:[id],laws:[laws[id]],...opt};
 x.deps=keys(x.expr);rules[group].push(x);
}
function product(group,id,z,a,b){
 put(group,id,z,mul(a,b));
 put(group,id,a,div(z,b),divide(b));
 put(group,id,b,div(z,a),divide(a));
}
function difference(group,id,z,a,b){
 put(group,id,z,sub(a,b));
 put(group,id,a,add(z,b),plus(b));
 put(group,id,b,sub(a,z),'Přičteme '+V[b][0]+' a od obou stran odečteme '+V[z][0]+'.');
}
product('main','mom','p','m','v');product('main','mom0','p0','m','v0');
difference('main','vel','dv','v','v0');difference('main','diff','dp','p','p0');
put('main','equal','I','dp');put('main','equal','dp','I');
put('main','acc','a',div('dv','dt'));
put('main','acc','dv',mul('a','dt'),times('dt'));
put('main','acc','dt',div('dv','a'),times('dt')+' '+divide('a'));
product('main','force','F','m','a');product('main','imp','I','F','dt');
const halfAt2=div(mul('a',square('dt')),2);
put('kin','motion','s',add(mul('v0','dt'),halfAt2));
put('kin','motion','v0',div(sub('s',halfAt2),'dt'),subtract(halfAt2)+' '+divide('dt'));
put('kin','motion','a',div(mul(2,sub('s',mul('v0','dt'))),square('dt')),subtract(mul('v0','dt'))+' Obě strany vynásobíme dvěma a vydělíme druhou mocninou času.');
put('kin','average','s',div(mul(add('v0','v'),'dt'),2));
put('kin','average','dt',div(mul(2,'s'),add('v0','v')),'Obě strany vynásobíme dvěma a vydělíme součtem rychlostí.');
put('kin','average','v',sub(div(mul(2,'s'),'dt'),'v0'),'Vynásobíme dvěma, vydělíme dobou pohybu a odečteme počáteční rychlost.');
put('kin','average','v0',sub(div(mul(2,'s'),'dt'),'v'),'Vynásobíme dvěma, vydělíme dobou pohybu a odečteme konečnou rychlost.');
const noteV='Převedeme známé členy na druhou stranu a odmocníme. Těleso se v uvažovaném úseku neotáčí, proto použijeme nezápornou rychlost.';
const kinMeta={groups:['motion','acc'],laws:[laws.noTime]};
put('kin','noTime','v',sqrt(add(square('v0'),mul(2,'a','s'))),noteV,kinMeta);
put('kin','noTime','v0',sqrt(sub(square('v'),mul(2,'a','s'))),noteV,kinMeta);
put('kin','noTime','s',div(sub(square('v'),square('v0')),mul(2,'a')),divide(mul(2,'a')),kinMeta);
put('kin','noTime','a',div(sub(square('v'),square('v0')),mul(2,'s')),divide(mul(2,'s')),kinMeta);
const allMomentum=add(mul('m1','v1'),mul('m2','v2')),massTotal=add('m1','m2');
put('join','join','w',div(allMomentum,massTotal),divide(massTotal));
put('join','join','v1',div(sub(mul(massTotal,'w'),mul('m2','v2')),'m1'),subtract(mul('m2','v2'))+' '+divide('m1'));
put('join','join','v2',div(sub(mul(massTotal,'w'),mul('m1','v1')),'m2'),subtract(mul('m1','v1'))+' '+divide('m2'));
put('join','join','m1',div(mul('m2',sub('w','v2')),sub('v1','w')),'Roznásobíme závorku, členy s první hmotností dáme na levou stranu a hmotnost vytkneme. '+divide(sub('v1','w')));
put('join','join','m2',div(mul('m1',sub('v1','w')),sub('w','v2')),'Roznásobíme závorku, členy s druhou hmotností dáme na levou stranu a hmotnost vytkneme. '+divide(sub('w','v2')));
const speedKeys=['v1','v2','u1','u2'];
const momCoeff={v1:'m1',v2:'m2',u1:mul(-1,'m1'),u2:mul(-1,'m2')},relCoeff={v1:1,v2:-1,u1:1,u2:-1};
const signed=(a,s)=>s===1?a:mul(-1,a);
const elasticLaws=[laws.conserve,laws.energy];
for(const out of speedKeys){
 const other=speedKeys.filter(x=>x!==out);
 put('elastic','relative',out,signed(add(...other.map(k=>signed(k,relCoeff[k]))),-relCoeff[out]),
  'Z obou zákonů vyjde, že se při nenulové změně hybnosti obrátí znaménko relativní rychlosti. Z takto upravené rovnice vyjádříme hledanou rychlost.',
  {laws:elasticLaws,groups:['conserve','energy'],extra:laws.relative});
 for(const y of other){
  const given=other.filter(k=>k!==y);
  const a= momCoeff[out], b=momCoeff[y], c=relCoeff[out],d=relCoeff[y];
  const r1=signed(add(...given.map(k=>mul(momCoeff[k],k))),-1);
  const r2=signed(add(...given.map(k=>signed(k,relCoeff[k]))),-1);
  const factor=signed(b,d),den=sub(a,signed(factor,c));
  const sharedEnd=out[0]===y[0];
  const obj=out.endsWith('1')?1:2;
  const near=given.find(k=>k.endsWith(String(obj))),far=given.find(k=>k!==near);
  const ownMass='m'+obj,otherMass='m'+(3-obj);
  const expr=sharedEnd?div(add(mul(sub(ownMass,otherMass),near),mul(2,otherMass,far)),massTotal):div(sub(r1,mul(factor,r2)),den);
  put('elastic','relative',out,expr,'V soustavě použijeme zachování hybnosti a obrácení relativní rychlosti. Druhou rovnici vynásobíme vhodným násobkem a odečteme ji od první.',
   {laws:elasticLaws,groups:['conserve','energy'],extra:laws.relative,system:{a,b,c,d,r1,r2,out,y,factor,den}});
 }
}
put('elastic','conserve','m1',div(mul('m2',sub('u2','v2')),sub('v1','u1')),'Členy s první hmotností dáme na levou stranu, vytkneme ji a vydělíme rozdílem jejích rychlostí.');
put('elastic','conserve','m2',div(mul('m1',sub('v1','u1')),sub('u2','v2')),'Členy s druhou hmotností dáme na levou stranu, vytkneme ji a vydělíme rozdílem jejích rychlostí.');
const dyn=['m','v0','v','dv','a','dt','F','p0','p','dp','I'];
const qty=(mode,kin)=>mode==='motion'?(kin?[...dyn,'s']:dyn):['m1','m2','v1','v2',...(mode==='join'?['w']:['u1','u2'])];
const edges=(mode,kin)=>mode==='motion'?(kin?[...rules.main,...rules.kin]:rules.main):rules[mode];
function plans(mode,kin,given){
 const allowed=qty(mode,kin),bits=Object.fromEntries(allowed.map((k,i)=>[k,1<<i]));
 const mask=k=>k.reduce((a,x)=>a|(bits[x]??0),0),start=mask(given),out={},seen=new Map();
 const list=edges(mode,kin).map(r=>({...r,need:mask(r.deps),bit:bits[r.out]}));
 const groups=[...new Set(list.flatMap(r=>r.groups))],gbit=Object.fromEntries(groups.map((g,i)=>[g,1<<i]));
 const pop=x=>{let n=0;for(;x;x&=x-1)n++;return n};
 for(const item of list)item.used=item.groups.reduce((m,g)=>m|gbit[g],0);
 const q=[[{m:start,used:0,path:[]}]],reachable=new Set(given);
 for(let i=0;i<q.length;i++)for(const st of q[i]??[]){
  const seenBy=seen.get(st.m)??[];
  if(seenBy.some(x=>(x&st.used)===x))continue;
  seenBy.push(st.used);seen.set(st.m,seenBy);
  const last=st.path.at(-1);
  if(last&&!out[last.out]){
   const rows=new Map(st.path.map(r=>[r.out,r])),usedSteps=new Set();
   function trace(k){const r=rows.get(k);if(r&&!usedSteps.has(r)){usedSteps.add(r);r.deps.forEach(trace);}}
   trace(last.out);
   const steps=st.path.filter(r=>usedSteps.has(r));
   out[last.out]={steps,cost:new Set(steps.flatMap(r=>r.groups)).size};reachable.add(last.out);
  }
  if(reachable.size>=allowed.length)return out;
  for(const item of list)if(!(st.m&item.bit)&&(st.m&item.need)===item.need){
   const used=st.used|item.used,m=st.m|item.bit;
   if((seen.get(m)??[]).some(x=>(x&used)===x))continue;
   (q[pop(used)]??=[]).push({m,used,path:[...st.path,item]});
  }
 }
 return out;
}
function validate(mode,kin,d){
 for(const [k,v] of Object.entries(d)){
  if(!Number.isFinite(v))throw Error('Zadej platné číslo pro '+V[k][3]+'.');
  if(['m','m1','m2','dt'].includes(k)&&!(v>0))throw Error(V[k][1]+' musí být kladná.');
  if((k==='s'||mode==='motion'&&['v0','v'].includes(k))&&v < -1e-10)throw Error('V této úloze se těleso nepohybuje zpět. Zadej nezápornou rychlost a dráhu.');
 }
 if(mode!=='motion'&&['v1','v2'].every(k=>k in d)&&!(d.v1>d.v2+1e-10))throw Error('Je-li první těleso vlevo, musí se k druhému přibližovat: v₁ > v₂.');
 if(mode==='elastic'&&['u1','u2'].every(k=>k in d)&&!(d.u1<d.u2-1e-10))throw Error('Po pružné srážce se tělesa musí vzdalovat: v₁′ < v₂′.');
 if(mode==='join'&&['v1','v2','w'].every(k=>k in d)&&!(d.v2<d.w&&d.w<d.v1))throw Error('Společná rychlost musí ležet mezi oběma počátečními rychlostmi.');
}
function checkEquations(mode,kin,d){
 const test=(deps,a,b)=>{if(deps.every(k=>k in d)&&!close(exprValue(a,d),exprValue(b,d)))throw Error('Zadané veličiny si fyzikálně odporují.');};
 if(mode==='motion'){
  test(['m','p0','v0'],'p0',mul('m','v0'));test(['m','p','v'],'p',mul('m','v'));
  test(['v','v0','dv'],'dv',sub('v','v0'));test(['I','dp'],'I','dp');test(['p','p0','dp'],'dp',sub('p','p0'));
  test(['a','dv','dt'],'dv',mul('a','dt'));test(['m','a','F'],'F',mul('m','a'));test(['I','F','dt'],'I',mul('F','dt'));
  if(kin){
   test(['v0','v','s','dt'],mul(2,'s'),mul(add('v0','v'),'dt'));
   test(['s','v0','a','dt'],'s',add(mul('v0','dt'),halfAt2));
   test(['s','v0','v','a'],sub(square('v'),square('v0')),mul(2,'a','s'));
  }
 }else if(mode==='join')test(['m1','m2','v1','v2','w'],allMomentum,mul(massTotal,'w'));
 else{
  test(['m1','m2','v1','v2','u1','u2'],allMomentum,add(mul('m1','u1'),mul('m2','u2')));
  test(speedKeys,sub('u2','u1'),sub('v1','v2'));
 }
}
function calc(mode,kin,given,steps){
 const data={...given};validate(mode,kin,data);checkEquations(mode,kin,data);
 for(const r of steps){
  const val=exprValue(r.expr,data);
  if(!Number.isFinite(val))throw Error('Z této kombinace hodnot nelze hledanou veličinu jednoznačně určit.');
  data[r.out]=sign(val)===0?0:val;
  validate(mode,kin,data);checkEquations(mode,kin,data);
 }
 return data;
}
const pick=xs=>xs[Math.floor(Math.random()*xs.length)];
const tidy=x=>Number(x.toPrecision(13));
function scene(mode){
 if(mode==='motion'){
  const v0=pick([0,.25,.5,.75,1,1.25,1.5,2,2.5,3]);
  const v=pick([0,.25,.5,.75,1,1.25,1.5,2,2.5,3].filter(x=>x!==v0));
  const dt=pick([.25,.4,.5,.75,.8,1,1.25,1.5,2,2.5,3,4]),m=pick([.4,.5,.6,.75,.8,1,1.2,1.25,1.5,2,2.5,3]);
  const dv=v-v0,a=dv/dt,F=m*a,p0=m*v0,p=m*v,dp=p-p0,I=F*dt,s=(v0+v)*dt/2;
  return {m,v0,v,dv,a,dt,F,p0,p,dp,I,s};
 }
 const [m1,m2]=pick([[.4,.6],[.6,.4],[.6,.9],[.75,.5],[.5,.75],[.5,.5],[1,1],[1,.5],[.75,1.25],[1.2,.8],[1.5,1],[1.2,.3],[.6,1.4],[2,1],[1,2]]);
 const combination=pick([[.8,-.2],[1,0],[1.5,0],[1.25,.25],[2,.75],[.5,-.5],[1.5,-.5],[.75,-.25],[1.2,-.8],[.9,-.6],[-.25,-1.25]]);
 const [v1,v2]=combination,w=(m1*v1+m2*v2)/(m1+m2),u1=2*w-v1,u2=2*w-v2;
 return mode==='join'?{m1,m2,v1,v2,w}:{m1,m2,v1,v2,u1,u2};
}
const human=x=>Math.abs(x*1000-Math.round(x*1000))<1e-7;
function sample(mode,kin,known,paths,goals,previous){
 let best,score=Infinity;
 for(let i=0;i<160;i++){
  const ref=scene(mode),d=Object.fromEntries(known.map(k=>[k,tidy(ref[k])]));
  if(Object.values(d).some(x=>!human(x)))continue;
  const token=JSON.stringify(d);
  try{
   const data={},computed=[];
   for(const g of goals){const result=calc(mode,kin,d,paths[g].steps);data[g]=result[g];computed.push(g);}
   const s=(token===previous?5:0)+(computed.reduce((v,k)=>v+(!human(data[k])?3:!close(data[k]*4,Math.round(data[k]*4))?.25:0)+(close(Math.abs(data[k]),1)?.12:0),0)/goals.length)+i/5000;
   if(s<score){score=s;best={d,goals,data,token,variant:Math.floor(Math.random()*10)};}
   if(score<.1)break;
  }catch{}
 }
 return best;
}
const starters={
 motion:[['m','v'],['p','v'],['m','F'],['a','m'],['F','dt'],['I','dt'],['p0','p'],['v0','v','dt'],['m','v0','v','dt'],['m','F','v0','dt'],['m','p0','v','dt'],['p0','p','m','dt'],['a','v0','dt']],
 kin:[['m','F','v0','dt'],['m','F','v0','s'],['v0','dt','s'],['v','v0','dt'],['m','v','v0','s'],['a','v','s']],
 join:[['m1','m2','v1','v2'],['m1','m2','v2','w'],['m1','m2','v1','w'],['m1','v1','v2','w'],['m2','v1','v2','w']],
 elastic:[['m1','m2','v1','v2'],['m1','m2','u1','u2'],['m1','v1','v2','u1'],['m2','v1','v2','u2'],['m1','m2','v1','u1'],['m1','m2','v2','u2']]
};
const api={V,unitTex,laws,qty,plans,calc,sample,scene,starters,pick,keys,replace,tex,fmt,parse,numberTex,close,sign,exprValue};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.Momentum=api;
})(typeof window==='undefined'?globalThis:window);
