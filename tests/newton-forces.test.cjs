const assert=require('node:assert/strict');
const G=require('../sily-a-newtonovy-zakony/generator/engine.js');
const approx=(a,b)=>assert(G.close(a,b),a+' != '+b);
assert.deepEqual(G.qty('motion'),['R','m','a','dv','dt']);
assert(!('line' in G.config)&&!('right' in G.config));
assert(!G.qty('motion').includes('s')&&G.qty('motionK').includes('s'));
assert(!G.config.motion.cards.includes('displacement')&&G.config.motionK.cards.includes('displacement'));
const solve=(m,d,k)=>G.calc(m,d,G.plans(m,Object.keys(d))[k].steps)[k];
approx(solve('motion',{m:1.6*G.scale('t'),dv:100*G.scale('km/h'),dt:8},'R'),50000/9);
approx(solve('motionK',{m:1200,R:2400,dt:5,v0:0},'s'),25);
approx(solve('motionK',{m:1200,R:2400,dt:5,v0:0},'v'),10);
approx(solve('hangMove',{m:5,a:2},'H'),60);
approx(solve('hangMove',{m:5,a:-2},'H'),40);
approx(solve('motionK',{v0:10,a:-1,s:42},'dt'),6);
approx(solve('motionK',{v0:0,a:2,s:25},'dt'),5);
approx(solve('motionK',{v0:10,v:5,s:45},'dt'),6);
assert.throws(()=>solve('motionK',{v0:10,a:-3,dt:5},'v'),/záporná|změny směru/);
assert.throws(()=>solve('hangMove',{m:5,a:-10},'H'),/povolil/);
assert.throws(()=>solve('motion',{m:5,dv:1,dt:0},'R'),/kladná/);
let checked=0;
for(const m of Object.keys(G.config)){
 const starts=G.starters[m];
 for(let caseIdx=0;caseIdx<42;caseIdx++){
  const profile=G.isMotion(m)?G.motions[caseIdx%G.motions.length]:undefined;
  const ref=G.scene(m,profile);
  for(const set of starts){
   const paths=G.plans(m,set);
   assert(Object.keys(paths).length>0,m+': '+set);
   for(const k of set)assert(!G.plans(m,set.filter(x=>x!==k))[k],m+' má nadbytečný vstup '+k+' / '+set);
   const given=Object.fromEntries(set.map(k=>[k,ref[k]]));
   const goals=Object.keys(paths);
   for(const out of goals){
    const steps=paths[out].steps;
    let combined=steps.at(-1).expr;
    for(const prior of steps.slice(0,-1).reverse())combined=G.replace(combined,prior.out,prior.expr);
    approx(G.calc(m,given,steps)[out],ref[out]);
    approx(G.exprValue(combined,given),ref[out]); checked++;
   }
   const c=G.sample(m,set,paths,goals,'',caseIdx);
   assert(c,m+' nemá platný generovaný příklad pro '+set);
   for(const k of set){
    const displayValue=c.d[k]/G.scale(c.units[k]);
    approx(Number(G.fmt(displayValue).replace(',','.'))*G.scale(c.units[k]),c.d[k]);
    assert(Math.abs(displayValue*1000-Math.round(displayValue*1000))<1e-6);
   }
   for(const k of goals)approx(c.data[k],G.calc(m,c.d,paths[k].steps)[k]);
  }
 }
}
console.log(checked+' výpočtů; vzorky, převody, znaménka i kontrolní úlohy v pořádku.');
