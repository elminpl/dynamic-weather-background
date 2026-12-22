// Budżet geometrii i poprawność normalnych/windingu wpływających na światłocień.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('../experimental/dwb-plants.js',import.meta.url),'utf8')+'\nexport {geometry};';
const {geometry}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const report=[];
for(const [name,far,grass,shrub,budget] of [['near',false,false,false,1000],['far',true,false,false,400],['grass',false,true,false,144],['shrub',false,false,true,168]]){
 const a=geometry(far,grass,shrub);assert.equal(a.length%21,0);assert(a.every(Number.isFinite));
 assert(a.length/21<=budget);
 for(let i=0;i<a.length;i+=7)assert(Math.abs(Math.hypot(a[i+3],a[i+4],a[i+5])-1)<.021,name+' normalna');
 if(!grass)for(let i=0;i<a.length;i+=21){
  const u=[0,1,2].map(k=>a[i+7+k]-a[i+k]),v=[0,1,2].map(k=>a[i+14+k]-a[i+k]);
  const c=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  if(Math.hypot(...c)<1e-8)continue;
  const n=[0,1,2].map(k=>a[i+3+k]+a[i+10+k]+a[i+17+k]);
  assert(c.reduce((s,x,k)=>s+x*n[k],0)>0,name+' winding/normalna');
 }
 report.push({name,triangles:a.length/21});
}
console.log(report);
