import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('../experimental/preview-demo.js',import.meta.url),'utf8');
const {PreviewSkyTransition}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const flow=new PreviewSkyTransition(6000),a={cover:0,rain:0,night:0,moonPole:350*Math.PI/180,framing:[350*Math.PI/180,1,.5],sunDir:[0,1,0],lightDir:[1,0,0],land:[1,0,0]},b={...a,cover:1,rain:1,night:1,moonPole:10*Math.PI/180,framing:[10*Math.PI/180,1,.5],sunDir:[0,-1,0],lightDir:[0,1,0],land:[.1,1,1]};
const original=structuredClone(b);
flow.update(a,0);assert.deepEqual(flow.sample(0),a);
flow.update(b,1000);assert.deepEqual(flow.sample(1000),a);
let last=-1;
for(let time=1000;time<=7000;time+=100){const s=flow.sample(time);assert(s.cover>=last&&s.cover<=1);last=s.cover;assert(Math.abs(Math.hypot(...s.sunDir)-1)<1e-8);assert(Math.abs(Math.hypot(...s.lightDir)-1)<1e-8)}
assert.deepEqual(flow.sample(7000),b);assert.deepEqual(b,original);
flow.update(a,8000);const mid=flow.sample(11000);assert(Math.abs(mid.cover-.5)<1e-10);assert(Math.abs(Math.sin(mid.framing[0]))<1e-10);assert(Math.abs(Math.sin(mid.moonPole))<1e-10);
flow.update(b,11000);assert.deepEqual(flow.sample(11000),mid);assert.deepEqual(flow.sample(17000),b);
flow.update(a,18000);assert.deepEqual(flow.sample(18100,false),a);
flow.reset();flow.update(b,20000);assert.deepEqual(flow.sample(20000),b);
console.log('OK: 6 s, stany pośrednie, jednostkowe kierunki także przeciwne, krótkie kąty, przerwanie, pauza, reset, brak mutacji.');
