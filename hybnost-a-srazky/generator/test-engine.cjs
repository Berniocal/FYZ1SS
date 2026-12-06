const assert=require('node:assert/strict');
const G=require('./engine.js');
const eq=(a,b)=>assert.ok(G.close(a,b),a+' != '+b);
const solve=(mode,kin,d,k)=>{
 const p=G.plans(mode,kin,Object.keys(d))[k];
 assert.ok(p,'no plan for '+mode+' '+Object.keys(d)+' → '+k);
 return G.calc(mode,kin,d,p.steps)[k];
};
const axis=['v1','v2','u1','u2'];
eq(solve('motion',false,{m:.8,v0:1.5,v:.5,dt:.4},'F'),-2);
eq(solve('motion',false,{m:2,a:3},'F'),6);
eq(solve('motion',false,{m:2,dv:-3,dt:2},'F'),-3);
eq(solve('motion',false,{p0:1.2,p:.4,dt:.4},'F'),-2);
eq(solve('motion',true,{m:2,F:4,v0:0,dt:2},'s'),4);
eq(solve('motion',true,{v0:4,a:-2,dt:2},'s'),4);
eq(solve('motion',true,{v0:4,a:-2,s:4},'dt'),2);
eq(solve('join',false,{m1:.6,m2:.4,v1:.8,v2:-.2},'w'),.4);
eq(solve('join',false,{m1:.6,m2:.4,v2:-.2,w:.4},'v1'),.8);
eq(solve('join',false,{m1:.6,v1:.8,v2:-.2,w:.4},'m2'),.4);
const est={m1:.6,m2:.4,v1:.8,v2:-.2};
eq(solve('elastic',false,est,'u1'),0);
eq(solve('elastic',false,est,'u2'),1);
eq(solve('elastic',false,{m1:.5,m2:.5,v1:.8,v2:-.2},'u1'),-.2);
eq(solve('elastic',false,{m1:.6,v1:.8,v2:-.2,u2:1},'m2'),.4);
assert.throws(()=>solve('elastic',false,{m1:1,m2:1,v1:2,u2:2},'u1'),/jednoznačně/);
assert.throws(()=>solve('join',false,{m1:.5,m2:.5,v1:-.5,v2:1},'w'),/přibližovat/);
assert.throws(()=>solve('motion',true,{v0:1,a:-2,dt:3},'s'),/zpět/);
assert.throws(()=>solve('motion',false,{m:0,a:2},'F'),/kladná/);
assert.equal(G.parse('−1,25'),-1.25);
assert.equal(G.fmt(1.002,'final'),'1,0');
assert.equal(G.fmt(1,'final'),'1');
assert.equal(G.fmt(.07294,'normal'),'0,0729');
assert.equal(G.plans('join',false,['m1','m2','v1','v2']).w.cost,1);
assert.equal(G.plans('elastic',false,axis.slice(0,2).concat('m1','m2')).u1.cost,2);
assert.ok(!G.plans('motion',false,['m','F','v0','dt']).s);
assert.ok(G.plans('motion',true,['m','F','v0','dt']).s);
assert.ok(!G.plans('join',false,['m1','v1','v2']).w);
const fractionNesting=s=>{
 function arg(i){if(s[i]!=='{')return ['',i];let d=1,j=i+1;for(;j<s.length&&d;j++)d+=(s[j]==='{')-(s[j]==='}');return [s.slice(i+1,j-1),j];}
 for(const f of s.matchAll(/\\frac(?=\{)/g)){const [a,j]=arg(f.index+5),[b]=arg(j);if(/\\frac/.test(a+b))return true;}
 return false;
};
let cases=0;
for(const [m,kin,set] of [['motion',false,G.starters.motion],['motion',true,[...G.starters.kin,...G.starters.motion]],['join',false,G.starters.join],['elastic',false,G.starters.elastic]]){
 for(const a of set){
  const paths=G.plans(m,kin,a);
  assert.ok(Object.keys(paths).length);
  for(const [k,p] of Object.entries(paths)){
   let valid=0;
   for(let i=0;i<36;i++){
    const scene=G.scene(m),d=Object.fromEntries(a.map(id=>[id,scene[id]]));
    try{
     const result=G.calc(m,kin,d,p.steps);
     eq(result[k],scene[k]);valid++;cases++;
     let exp=p.steps.at(-1).expr;
     for(const r of p.steps.slice(0,-1).reverse())exp=G.replace(exp,r.out,r.expr);
     eq(G.exprValue(exp,d),result[k]);
     for(const latex of [G.tex(exp),G.tex(exp,d)]){
      assert.ok(!fractionNesting(latex),latex);
      assert.doesNotMatch(latex,/\$\{|undefined|NaN/);
     }
    }catch(e){if(e.code==='ERR_ASSERTION')throw e;if(!/jednoznačně/.test(e.message))throw e;}
   }
   assert.ok(valid,'never solved '+m+' '+a.join(',')+' '+k);
  }
  assert.ok(G.sample(m,kin,a,paths,Object.keys(paths).slice(0,1),''),'no classroom-friendly variant for '+m+' '+a.join(','));
 }
}
console.log(cases+' checks: momentum, Newton, signed braking, both collision regimes, friendly numbers, no nested fractions.');
