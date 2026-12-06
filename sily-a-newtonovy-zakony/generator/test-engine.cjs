const assert=require('node:assert/strict');
const G=require('./engine.js');
const eq=(a,b)=>assert.ok(G.close(a,b),a+' != '+b);
function solve(mode,given,k){
 const p=G.plans(mode,Object.keys(given))[k];
 assert.ok(p,'no plan for '+mode+' '+Object.keys(given)+' → '+k);
 return G.calc(mode,given,p.steps)[k];
}
eq(solve('line',{F1:12,F2:-5},'R'),7);
eq(solve('line',{F1:15,F2:-20,m:5},'a'),-1);
eq(solve('line',{F1:12,F2:-12,m:4},'a'),0);
eq(solve('right',{F1:6,F2:8,m:2},'a'),5);
eq(solve('right',{R:10,F2:8},'F1'),6);
eq(solve('hangRest',{m:3},'H'),30);
eq(solve('loadRest',{N:40},'m'),4);
eq(solve('hangMove',{m:4,a:2},'H'),48);
eq(solve('hangMove',{H:48,a:2},'m'),4);
eq(solve('loadMove',{m:5,a:-2},'N'),40);
eq(solve('loadMove',{N:40,a:-2},'m'),5);
eq(solve('slip',{m:8,f:.25},'T'),20);
eq(solve('slip',{m:6,f:.25,P:27},'a'),2);
eq(solve('slip',{P:27,f:.25,a:2},'m'),6);
eq(solve('slip',{m:6,f:.25,P:9},'a'),-1);
eq(solve('grip',{m:10,f0:.3},'T0'),30);
eq(solve('grip',{T0:30,f0:.3},'m'),10);
assert.throws(()=>solve('right',{R:5,F1:6},'F2'),/nelze/);
assert.throws(()=>solve('hangMove',{m:5,a:-11},'H'),/povolil/);
assert.throws(()=>solve('line',{R:0,a:0},'m'),/nelze/);
assert.throws(()=>solve('slip',{m:3,f:-.25},'T'),/nesmí být záporná/);
assert.equal(G.plans('slip',['m','f']).T.cost,2);
assert.equal(G.plans('hangMove',['m','a']).H.cost,3);
assert.ok(!G.plans('slip',['m']).T);
assert.equal(G.fmt(1.002,'final'),'1,0');
assert.equal(G.fmt(2,'final'),'2');
assert.equal(G.parse('−1,25'),-1.25);
const nested=s=>{
 const arg=i=>{if(s[i]!=='{')return ['',i];let d=1,j=i+1;for(;j<s.length&&d;j++)d+=(s[j]==='{')-(s[j]==='}');return [s.slice(i+1,j-1),j];};
 for(const m of s.matchAll(/\\frac(?=\{)/g)){const [a,j]=arg(m.index+5),[b]=arg(j);if(/\\frac/.test(a+b))return true;}
 return false;
};
let cases=0;
for(const mode of Object.keys(G.config)){
 for(const known of G.starters[mode]){
  const p=G.plans(mode,known);
  for(const [k,path] of Object.entries(p)){
   let valid=0;
   for(let j=0;j<28;j++){
    const source=G.scene(mode),d=Object.fromEntries(known.map(key=>[key,source[key]]));
    try{
     const result=G.calc(mode,d,path.steps)[k];eq(result,source[k]);cases++;valid++;
     let exp=path.steps.at(-1).expr;
     for(const r of path.steps.slice(0,-1).reverse())exp=G.replace(exp,r.out,r.expr);
     eq(G.exprValue(exp,d),result);
     for(const f of [G.tex(exp),G.tex(exp,d)]){assert.ok(!nested(f),f);assert.doesNotMatch(f,/\$\{|undefined|NaN/);}
    }catch(e){if(e.code==='ERR_ASSERTION')throw e;if(!/jednoznačně/.test(e.message))throw e;}
   }
   assert.ok(valid,'never solved '+mode+' '+known+' '+k);
  }
  assert.ok(G.sample(mode,known,p,Object.keys(p).slice(0,1),''),mode+' '+known);
 }
}
console.log(cases+' checks: signs, both perpendicular and collinear forces, vertical support, friction, independent givens and both forms.');
