import assert from 'node:assert/strict';
globalThis.HTMLElement=class {};
globalThis.window={};
globalThis.customElements={get:()=>true};
const {SkyPacing}=await import(new URL('../experimental/ha-cielo-lab.js',import.meta.url));
function run(p,start,end,{hz=120,gpu=null,busy=()=>false,ui=0}={}){
  const changes=[];
  for(let i=0;i<=(end-start)*hz/1000;i++){
    const now=start+i*1000/hz;
    if(!p.due(now))continue;
    const before=p.level;
    p.sample(now,busy(p,now),typeof gpu==='function'?gpu(p,now):gpu,ui);
    if(before!==p.level)changes.push({at:Math.round(now),from:before,to:p.level});
  }
  return changes;
}
const fallback=new SkyPacing('auto',false);
assert.deepEqual(run(fallback,0,59000),[]);
const up=run(fallback,59000,90000);
assert.equal(up.length,1);assert.equal(up[0].to,4);assert(up[0].at>=60000);
const gpu=new SkyPacing('auto',false),fast=run(gpu,0,50000,{gpu:5});
assert.equal(fast.length,1);assert.equal(fast[0].to,4);assert(fast[0].at>=30000);
const boundary=new SkyPacing('auto',false);
assert.deepEqual(run(boundary,0,180000,{gpu:15}),[]);
assert.equal(boundary.level,3);
assert.deepEqual(run(boundary,180000,205000,{gpu:5}),[]);
assert.equal(run(boundary,205000,225000,{gpu:5}).length,1,'Potrzebny trwały zapas, nie pojedynczy lepszy odczyt');
const load=new SkyPacing('auto',false);
assert(run(load,0,25000,{gpu:40}).some(c=>c.to<3));
const warm=new SkyPacing('auto',false);
assert.deepEqual(run(warm,0,25000,{busy:(_,t)=>t<1500||t>=10000&&t<10100}),[]);
const failing=new SkyPacing('auto',false);
const failure=run(failing,0,250000,{busy:p=>p.level===4});
assert.equal(failure.length,2,JSON.stringify(failure));
assert.deepEqual(failure.map(c=>c.to),[4,3]);
const lock=failing.retry[4];assert(lock>250000);
failing.reset();
assert.deepEqual(run(failing,250000,lock-1000),[]);
const retry=run(failing,lock-1000,lock+8000);
assert(retry.some(c=>c.to===4));
const webgl1=new SkyPacing('auto',false);
assert(run(webgl1,0,24000,{hz:10}).length>=3);assert.equal(webgl1.level,0);
const external=new SkyPacing('auto',false);
assert.deepEqual(run(external,0,120000,{hz:10,ui:2}),[]);assert.equal(external.cause,'UI');
assert(run(external,120000,150000,{hz:10}).length>0,'Trwałe nieznane przeciążenie nadal obniża jakość');
const healthy=new SkyPacing('auto',false);
assert.deepEqual(run(healthy,0,60000,{hz:10,gpu:5,ui:1}),[]);
assert.equal(healthy.cause,'UI');
const both=new SkyPacing('auto',false);
assert(run(both,0,24000,{hz:10,gpu:50,ui:2}).length>0,'GPU ma pierwszeństwo przed ochroną UI');
const smoothBackend=new SkyPacing('auto',false);
assert.equal(run(smoothBackend,0,50000,{gpu:5,ui:1}).length,1,'Zdrowy GPU nie blokuje awansu przy płynnych klatkach');
for(const [mode,touch,ceiling] of [['auto',true,3],['p30',true,2]]){
  const p=new SkyPacing(mode,touch);
  run(p,0,240000,{gpu:1});
  assert.equal(p.level,ceiling);assert.notEqual(p.budget.tier,'cinema');
}
console.log('OK: 60 s bez timera, 30 s z zapasem GPU, graniczne obciążenie, rozgrzewka, awans/wycofanie i blokada 5 min, pauza, WebGL1 i limity mobilne.');
