/* Newton’s laws and constant acceleration. The solver uses SI and signed components. */
(function(root){
'use strict';
const S=String.raw;
const V={
 m:['m','hmotnost','kg','hmotnost'],g:['g','tíhové zrychlení','m/s²','tíhové zrychlení'],
 dv:[S`\Delta v`,'změna rychlosti','m/s','změnu rychlosti'],
 dt:[S`\Delta t`,'doba působení síly','s','dobu působení síly'],
 v0:['v_0','počáteční rychlost','m/s','počáteční rychlost'],
 v:['v','konečná rychlost','m/s','konečnou rychlost'],s:['s','dráha','m','dráhu'],
 R:['F_\\\mathrm{v}','výslednice sil','N','výslednici sil'], a:['a','zrychlení','m/s²','zrychlení'],
 W:['F_g','tíhová síla','N','tíhovou sílu'],H:['F_\\\mathrm{z}','tahová síla závěsu','N','tahovou sílu závěsu'],
 N:['N','kolmá reakce podložky','N','kolmou reakci podložky'],
 P:['F','tažná síla','N','tažnou sílu'],T:['F_\\\mathrm{t}','smyková třecí síla','N','smykovou třecí sílu'],
 f:['f','součinitel smykového tření','','součinitel smykového tření'],
 T0:['F_{\\\mathrm{t,max}}','maximální klidová třecí síla','N','maximální klidovou třecí sílu'],
 f0:['f_0','součinitel klidového tření','','součinitel klidového tření']};
const unitTex={'kg':S`\mathrm{kg}`,'m':S`\mathrm{m}`,'km/h':S`\mathrm{km\,h^{-1}}`,'t':S`\mathrm{t}`,'m/s':S`\mathrm{m\,s^{-1}}`,'m/s²':S`\mathrm{m\,s^{-2}}`,'kg·m/s':S`\mathrm{kg\,m\,s^{-1}}`,'N·s':S`\mathrm{N\,s}`,'N':S`\mathrm{N}`,'s':S`\mathrm{s}`,'':''};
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
const keys=e=>typeof e==='string'?(e==='g'?[]:[e]):e&&typeof e==='object'?[...new Set(e.args.flatMap(keys))]:[];
function exprValue(e,data){
 if(typeof e==='number')return e;
 if(typeof e==='string')return e==='g'?10:data[e];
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
  const value=e==='g'?10:values[e],u=unitTex[V[e][2]];
  const text=numberTex(fmt(value))+(u?S`\,${u}`:'');
  return value<0&&level>=2?S`\left(${text}\right)`:text;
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
 newton:S`F_\mathrm{v}=m\cdot a`,
 change:S`a=\frac{\Delta v}{\Delta t}`,
 motionForce:S`F_\mathrm{v}=m\cdot a=m\cdot\frac{\Delta v}{\Delta t}`,
 velocity:S`v=v_0+a\cdot\Delta t`,
 displacement:S`s=v_0\cdot t+\frac{1}{2}\cdot a\cdot t^2`,
 weight:S`F_g=mg`,
 ropeAtRest:S`F_\mathrm{z}=F_g`,
 supportAtRest:S`N=F_g`,
 rope:S`F_\mathrm{v}=F_\mathrm{z}-F_g`,
 support:S`F_\mathrm{v}=N-F_g`,
 normal:S`N=mg`,
 kinetic:S`F_\mathrm{t}=fN`,
 static:S`F_{\mathrm{t,max}}=f_0N`,
 netSlide:S`F_\mathrm{v}=F-F_\mathrm{t}`
};
const rules={};
const closeNote='Hledaná veličina už je vyjádřená přímo.';
const math=x=>S`\(${tex(x)}\)`;
const divide=x=>'Obě strany vydělíme výrazem '+math(x)+'.';
const minus=x=>'Od obou stran odečteme '+math(x)+'.';
const plus=x=>'K oběma stranám přičteme '+math(x)+'.';
function put(id,out,expr,note=closeNote,more={}){
 expr=flatten(expr);
 (rules[id]??=[]).push({id,out,expr,note,groups:[id],laws:[laws[id]],deps:keys(expr),...more});
}
function equate(id,a,b){
 put(id,a,b);put(id,b,a,'Hledanou veličinu zapíšeme na levou stranu.');
}
function product(id,z,a,b){
 put(id,z,mul(a,b));
 if(a!=='g')put(id,a,div(z,b),divide(b));
 if(b!=='g')put(id,b,div(z,a),divide(a));
}
function difference(id,z,a,b){
 put(id,z,sub(a,b));
 put(id,a,add(z,b),plus(b));
 put(id,b,sub(a,z),'Přičteme '+math(b)+' k oběma stranám a odečteme '+math(z)+'.',
  {middle:[[plus(b),tex(add(z,b))+'='+tex(a)],[minus(z),tex(b)+'='+tex(sub(a,z))]]});
}
put('change','a',div('dv','dt'));
put('change','dv',mul('a','dt'),'Obě strany vynásobíme dobou.');
put('change','dt',div('dv','a'),'Obě strany vynásobíme dobou a pak vydělíme zrychlením.',
 {middle:[['Obě strany vynásobíme dobou.',tex(mul('a','dt'))+'='+tex('dv')]]});
for(const [k,n] of [['v','v0'],['v0','v']]){
 const step=mul('a','dt');
 put('velocity',k,k==='v'?add(n,step):sub(n,step),k==='v'?closeNote:minus(step));
}
put('velocity','a',div(sub('v','v0'),'dt'),'Odečteme počáteční rychlost a vydělíme dobou.');
put('velocity','dt',div(sub('v','v0'),'a'),'Odečteme počáteční rychlost a vydělíme zrychlením.');
difference('speedDifference','dv','v','v0');
for(const rule of rules.speedDifference){
 rule.groups=['change','velocity'];
 rule.laws=[laws.velocity,laws.change];
}
const initialDistance=mul('v0','dt'), accelerationDistance=div(mul('a',square('dt')),2);
put('displacement','s',add(initialDistance,accelerationDistance),closeNote,{direct:true});
put('displacement','v0',div(sub('s',accelerationDistance),'dt'),
 'Odečteme příspěvek zrychlení a obě strany vydělíme dobou.',
 {middle:[[minus(accelerationDistance),tex(initialDistance)+'='+tex(sub('s',accelerationDistance))]]});
put('displacement','a',div(mul(2,sub('s',initialDistance)),square('dt')),
 'Obě strany vynásobíme dvěma a vydělíme druhou mocninou doby.',
 {middle:[[minus(initialDistance),tex(accelerationDistance)+'='+tex(sub('s',initialDistance))]]});
const speedAtS=sqrt(add(square('v0'),mul(2,'a','s')));
put('displacement','dt',div(mul(2,'s'),add('v0',speedAtS)),
 'Zvolíme kladnou dobu, pro kterou se těleso ještě nepohybuje zpět. Pro nulové zrychlení použijeme vztah pro stálou rychlost.',
 {middle:[['Pokud je zrychlení nenulové, upravíme rovnici na kvadratickou.',S`a\cdot t^2+2\cdot v_0\cdot t-2\cdot s=0`]]});
put('timeFromSpeeds','dt',div(mul(2,'s'),add('v0','v')),
 'Ze vztahů pro rychlost a dráhu dostaneme součin průměrné rychlosti a času. Obě strany vydělíme průměrnou rychlostí.',
 {groups:['velocity','displacement'],laws:[laws.velocity,laws.displacement],
  middle:[['Dosadíme změnu rychlosti do vztahu pro dráhu a vytkneme dobu.',S`s=\frac{v_0+v}{2}\cdot\Delta t`]]});
const meanInfo={
 groups:['velocity','displacement'],laws:[laws.velocity,laws.displacement],
 middle:[['Z rovnic pro rychlost a dráhu vyjádříme dráhu jako součin průměrné rychlosti a času.',S`s=\frac{v_0+v}{2}\cdot\Delta t`]]
};
put('timeFromSpeeds','s',div(mul(add('v0','v'),'dt'),2),closeNote,meanInfo);
put('timeFromSpeeds','v0',sub(div(mul(2,'s'),'dt'),'v'),
 'Obě strany vynásobíme dvěma, vydělíme časem a odečteme konečnou rychlost.',meanInfo);
put('timeFromSpeeds','v',sub(div(mul(2,'s'),'dt'),'v0'),
 'Obě strany vynásobíme dvěma, vydělíme časem a odečteme počáteční rychlost.',meanInfo);
product('newton','R','m','a');product('weight','W','m','g');product('normal','N','m','g');
equate('ropeAtRest','H','W');equate('supportAtRest','N','W');
difference('rope','R','H','W');difference('support','R','N','W');
product('kinetic','T','f','N');product('static','T0','f0','N');difference('netSlide','R','P','T');
for(const [group,support] of [['massRope','H'],['massSupport','N']]){
 const id=support==='H'?'rope':'support';
 put(group,'m',div(support,add('g','a')),
   'Vydělíme součtem tíhového zrychlení a svislé složky zrychlení.',
   {groups:['weight',id,'newton'],laws:[laws[id],laws.weight,laws.newton],
    middle:[['Dosadíme za tíhovou sílu a výslednici.',tex(sub(support,mul('m','g')))+'='+tex(mul('m','a'))],
     ['Přičteme tíhovou sílu a hmotnost vytkneme.',tex(support)+'='+tex(mul('m',add('g','a')))]]});
}
put('massSlide','m',div('P',add('a',mul('f','g'))),'Vydělíme výrazem '+math(add('a',mul('f','g')))+'.',
 {groups:['netSlide','newton','kinetic','normal'],laws:[laws.netSlide,laws.newton,laws.kinetic,laws.normal],
  middle:[['Za třecí sílu dosadíme součin součinitele tření a kolmé reakce, za kolmou reakci dosadíme tíhu.',tex(sub('P',mul('f','m','g')))+'='+tex(mul('m','a'))],
   ['Přičteme třecí sílu a hmotnost vytkneme.',tex('P')+'='+tex(mul('m',add('a',mul('f','g'))))]]});
const config={
 motion:{tiles:['R','m','a','dv','dt'],cards:['newton','change']},
 motionK:{tiles:['R','m','a','dv','dt','v0','v','s'],cards:['newton','change','velocity','displacement'],extra:['speedDifference','timeFromSpeeds']},
 hangRest:{tiles:['m','W','H'],cards:['weight','ropeAtRest']},
 loadRest:{tiles:['m','W','N'],cards:['weight','supportAtRest']},
 hangMove:{tiles:['m','W','H','R','a'],cards:['weight','rope','newton'],extra:['massRope']},
 loadMove:{tiles:['m','W','N','R','a'],cards:['weight','support','newton'],extra:['massSupport']},
 slip:{tiles:['m','N','f','T','P','R','a'],cards:['normal','kinetic','netSlide','newton'],extra:['massSlide']},
 grip:{tiles:['m','N','f0','T0'],cards:['normal','static']}
};
const isMotion=mode=>mode==='motion'||mode==='motionK';
const qty=mode=>config[mode].tiles;
const edges=mode=>[...config[mode].cards,...config[mode].extra??[]].flatMap(id=>rules[id]);
function plans(mode,given){
 const allowed=qty(mode),bits=Object.fromEntries(allowed.map((k,i)=>[k,1<<i]));
 const mask=k=>k.reduce((a,x)=>a|(bits[x]??0),0),start=mask(given),out={},seen=new Map();
 const list=edges(mode).map(r=>({...r,need:mask(r.deps),bit:bits[r.out]}));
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
function validate(mode,d){
 const mag=['W','H','N','P','T','T0','f','f0'];
 for(const [k,v] of Object.entries(d)){
  if(!Number.isFinite(v))throw Error('Zadej platné číslo pro '+V[k][3]+'.');
  if((mag.includes(k)||['v0','v','s'].includes(k))&&v< -1e-10)throw Error('Velikost veličiny „'+V[k][1]+'“ nesmí být záporná.');
  if((['m','dt','H','N'].includes(k))&&!(v>0))throw Error(V[k][1]+' musí být v téhle úloze kladná.');
 }
 if(isMotion(mode)&&'v0' in d){
  const final='v' in d?d.v:'dv' in d?d.v0+d.dv:'dt' in d&&'a' in d?d.v0+d.a*d.dt:undefined;
  if(final!==undefined&&final< -1e-10)throw Error('Zadej údaje bez změny směru pohybu.');
 }
 if(['hangMove','loadMove'].includes(mode)&&'a' in d&&d.a<=-10)throw Error('Při takovém zrychlení by se provaz povolil nebo těleso ztratilo kontakt s podložkou.');
}
function checkEquations(mode,d){
 function eq(need,x,y){if(need.every(k=>k in d)&&!close(x,y))throw Error('Zadané veličiny si fyzikálně odporují.');}
 if(isMotion(mode)||['slip','hangMove','loadMove'].includes(mode))eq(['R','m','a'],d.R,d.m*d.a);
 if(isMotion(mode))eq(['a','dv','dt'],d.dv,d.a*d.dt);
 if(mode==='motionK'){
  eq(['v','v0','a','dt'],d.v,d.v0+d.a*d.dt);
  eq(['v','v0','dv'],d.dv,d.v-d.v0);
  eq(['s','v0','a','dt'],d.s,d.v0*d.dt+d.a*d.dt*d.dt/2);
 }
 if(mode.startsWith('hang')||mode.startsWith('load'))eq(['m','W'],d.W,10*d.m);
 if(mode==='hangRest')eq(['W','H'],d.H,d.W);
 if(mode==='loadRest')eq(['W','N'],d.N,d.W);
 if(mode==='hangMove')eq(['W','H','R'],d.R,d.H-d.W);
 if(mode==='loadMove')eq(['W','N','R'],d.R,d.N-d.W);
 if(mode==='slip'||mode==='grip')eq(['N','m'],d.N,10*d.m);
 if(mode==='slip'){
  eq(['T','N','f'],d.T,d.f*d.N);
  eq(['R','P','T'],d.R,d.P-d.T);
 }
 if(mode==='grip')eq(['T0','N','f0'],d.T0,d.f0*d.N);
}
function calc(mode,given,steps){
 const data={...given};validate(mode,data);checkEquations(mode,data);
 for(const r of steps){
  const n=exprValue(r.expr,data);
  if(!Number.isFinite(n))throw Error('Z těchto hodnot nelze hledanou veličinu jednoznačně určit.');
  data[r.out]=sign(n)===0?0:n;
  validate(mode,data);checkEquations(mode,data);
 }
 return data;
}
const pick=xs=>xs[Math.floor(Math.random()*xs.length)];
const tidy=x=>Number(x.toPrecision(13));
// Input choices are suitable for road vehicles or smaller loads; calculations remain in SI.
const motions=[
 {name:'Automobil',large:true,m:1600,v0:0,v:100/3.6,dt:8},
 {name:'Malé osobní auto',where:'Na nájezdu',large:true,m:1200,v0:0,v:20,dt:10},
 {name:'Dodávka',where:'Na rovném úseku silnice',large:true,m:2400,v0:10,v:20,dt:8},
 {name:'Autobus',where:'Na silnici za obcí',large:true,m:8000,v0:5,v:15,dt:10},
 {name:'Elektromobil',where:'Na zkušebním okruhu',large:true,m:1800,v0:0,v:15,dt:6},
 {name:'Autoškolní vůz',where:'Před obcí',large:true,m:1250,v0:20,v:10,dt:5},
 {name:'Cyklista i s kolem',where:'Na cyklostezce',m:80,v0:3,v:9,dt:6},
 {name:'Skladový vozík',where:'V uličce skladu',m:40,v0:1,v:4,dt:4},
 {name:'Sáně s jezdcem',where:'Na rovném dojezdu',verb:'jedou',m:45,v0:8,v:2,dt:4},
 {name:'Nákladní kolo i s jezdcem',where:'Na cestě mezi domy',m:125,v0:2,v:8,dt:5},
 {name:'Tramvaj',where:'Mezi dvěma zastávkami',large:true,m:24000,v0:3,v:12,dt:9},
 {name:'Traktor',where:'Na zpevněné cestě',large:true,m:3200,v0:5,v:10,dt:4},
 {name:'Motocykl s jezdcem',where:'Na příjezdu do obce',m:240,v0:20,v:10,dt:5},
 {name:'Vagón',where:'Na rovné koleji v depu',large:true,m:12000,v0:4,v:2,dt:5},
 {name:'Člun s posádkou',where:'Na klidné hladině',m:280,v0:2,v:5,dt:6}
];
const scale=u=>u==='km/h'?1/3.6:u==='t'?1000:1;
const display=(mode,v,profile,cycle)=>Object.fromEntries(Object.keys(v).map(k=>[
 k,isMotion(mode)&&k==='m'&&profile?.large?'t':isMotion(mode)&&['v','v0','dv'].includes(k)&&cycle%2===0&&sign(v[k])!==0?'km/h':V[k][2]
]));
const sensibleMass={
 hang:[[1,2,3,4,5,8,10],[2,3,4,5,6,8,10],[2,2.5,3,4,5,6,7.5],[8,10,12,15],[1.5,2,2.5,3,4,5,6],[1.5,2,2.5,3,4,5],[2,3,4,5,6,8,10],[3,4,5,6,7.5,8],[2,2.5,3,4,5,6,8],[3,4,5,6,8,10,12]],
 load:[[2,3,4,5,6,8,10],[5,6,8,10,12,15],[2,3,4,5,6,8],[5,6,8,10,12,15],[2,3,4,5,6,8,10],[2.5,3,4,5,6,8],[3,4,5,6,8,10],[3,4,5,6,8,10,12],[2,3,4,5,6,8],[2,3,4,5,6,8,10]],
 friction:[[5,6,8,10,12,15,20,25,30],[10,12,15,18,20,24,30],[2.5,3,4,5,6,8],[8,10,12,15,18,20,25],[4,5,6,8,10,12],[2.5,3,4,5,6,8],[6,8,10,12,15,18,20,24],[6,8,10,12,15,16,18],[2,2.5,3,4,5],[2,2.5,3,4,5,6,8,10,12]]
};
function scene(mode,profile,variant=0){
 if(isMotion(mode)){
  const {m,v0,v,dt}=profile??pick(motions),dv=v-v0,a=dv/dt;
  return {m,v0,v,dt,dv,a,R:m*a,s:(v0+v)*dt/2};
 }
 if(mode.startsWith('hang')||mode.startsWith('load')){
  const m=pick(sensibleMass[mode.startsWith('hang')?'hang':'load'][variant]),W=10*m;
  if(mode==='hangRest')return {m,W,H:W};
  if(mode==='loadRest')return {m,W,N:W};
  const a=pick([-4,-3,-2,-1,-.5,.5,1,1.5,2,2.5,3,4]),R=m*a;
  return {m,W,a,R,...(mode==='hangMove'?{H:W+R}:{N:W+R})};
 }
 const m=pick(sensibleMass.friction[variant]),N=10*m;
 if(mode==='grip'){
  const f0=pick(variant===2?[.1,.15,.2,.25]:[.2,.25,.3,.35,.4,.45,.5,.55,.6,.65]);
  return {m,N,f0,T0:N*f0};
 }
 const f=pick(variant===2?[.05,.08,.1,.15,.2]:[.1,.15,.2,.25,.3,.35,.4,.45]),T=f*N;
 const a=pick([-.75,-.5,0,.5,1,1.5,2,2.5,3,4].filter(x=>T+m*x>0)),R=m*a;
 return {m,N,f,T,P:R+T,R,a};
}
const human=x=>Math.abs(x*1000-Math.round(x*1000))<1e-7;
function sample(mode,known,paths,goals,previous,cycle=0,held={}){
 let best,score=Infinity;
 for(let i=0;i<140;i++){
  const profile=isMotion(mode)?(i<8?motions[cycle%motions.length]:pick(motions)):null;
  const ref=scene(mode,profile,cycle%10),units=display(mode,ref,profile,cycle);
  const d=Object.fromEntries(known.map(k=>[k,k in held?held[k]:tidy(ref[k]/scale(units[k]))*scale(units[k])]));
  if(known.some(k=>!(k in held)&&!human(d[k]/scale(units[k]))))continue;
  const token=JSON.stringify(d),data={};
  try{
   for(const g of goals)data[g]=calc(mode,d,paths[g].steps)[g];
   const p=(token===previous?5:0)+goals.reduce((sum,k)=>sum+(!human(data[k])?3:!close(data[k]*4,Math.round(data[k]*4))?.25:0)+(close(Math.abs(data[k]),1)?.12:0),0)/goals.length+i/5000+(profile&&i>=8?.4:0);
   if(p<score){score=p;best={d,goals,data,token,profile,units,variant:cycle%10};}
   if(score<.1)break;
  }catch{}
 }
 return best;
}
const starters={
 motion:[['m','a'],['m','dv','dt'],['m','R'],['R','a'],['a','dt'],['m','R','dt'],['a','dv']],
 motionK:[['m','R','v0','dt'],['m','v','v0','dt'],['m','R','v','v0'],['a','v0','s'],['s','dt','v0','m'],['m','s','dt','v'],['v0','v','s'],['m','a','dt','v0']],
 hangRest:[['m'],['H'],['W']], loadRest:[['m'],['N'],['W']],
 hangMove:[['m','a'],['H','a'],['H','m'],['H','W'],['m','R'],['W','R']],
 loadMove:[['m','a'],['N','a'],['N','m'],['N','W'],['m','R'],['W','R']],
 slip:[['m','f'],['T','f'],['N','f'],['m','f','P'],['f','P','a'],['T','P','m'],['N','T','a'],['P','R','f'],['m','R','f']],
 grip:[['m','f0'],['N','f0'],['T0','f0'],['T0','m'],['T0','N']]
};
const api={V,unitTex,laws,config,qty,plans,calc,sample,scene,starters,pick,keys,replace,tex,fmt,parse,numberTex,close,sign,exprValue,motions,scale,display,isMotion};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.Forces=api;
})(typeof window==='undefined'?globalThis:window);
