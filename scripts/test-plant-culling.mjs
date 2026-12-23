// Selekcja po obrocie kamery musi wysyłać dokładnie te same instancje co przed cache.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
const source=readFileSync(new URL('../experimental/dwb-plants.js',import.meta.url),'utf8');
const {PhysicalPlants}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
let uploads=0;
const gl=new Proxy({STATIC_DRAW:1,DYNAMIC_DRAW:2,createBuffer:()=>({}),getAttribLocation:()=>0,
 bufferData:(_target,_data,usage)=>{if(usage===2)uploads++}}, {get:(o,k)=>k in o?o[k]:()=>{}});
const r={gl,gl2:true,landNoise:new Uint8Array(256*256).fill(128),ground:{canopy(){},cover:(x,z)=>.5+.4*Math.sin(x*11+z*7)},canvas:{height:694},
 _program:()=>({prog:{},u:{}}),_uniforms(){}};
const plants=new PhysicalPlants(r,'','');
const reference=(mesh,index,yaw,v)=>{
 const out=[];
 for(let i=0;i<mesh.all.length;i+=8){
  const angle=Math.atan2(mesh.all[i],mesh.all[i+2])-yaw;
  if(Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))>v.hfov*.5+.15)continue;
  const d=Math.hypot(mesh.all[i],mesh.all[i+2]);
  if(index===3&&d>.85)continue;
  if(mesh.all[i+3]/d*r.canvas.height/(v.hMax-v.hMin)<(index===3?1.5:.7))continue;
  out.push(...mesh.all.subarray(i,i+8));
 }
 return new Float32Array(out);
};
for(const mesh of plants.meshes)for(let j=0;j<mesh.bearings.length;j++){
 assert.equal(mesh.bearings[j],Math.atan2(mesh.all[j*8],mesh.all[j*8+2]));
 assert.equal(mesh.distances[j],Math.hypot(mesh.all[j*8],mesh.all[j*8+2]));
}
let cases=0;
for(const [height,hfov] of [[694,1.9],[951,1.1],[1241,2.4]])for(const degrees of [0,.001,359.999,360,-.001,...Array.from({length:36},(_,i)=>i*10)]){
 r.canvas.height=height;
 const s={framing:[degrees*Math.PI/180]},v={par:[0,0],hfov,hMin:-.2,hMax:.9};
 plants.draw(s,v);const before=uploads;plants.draw(s,v);assert.equal(uploads,before,'Pauza ponownie wysyła instancje');
 for(const [index,mesh] of plants.meshes.entries())assert.deepEqual(mesh.visible.subarray(0,mesh.n*8),reference(mesh,index,s.framing[0],v));
 cases++;
}
const time=fn=>{const start=performance.now();let checksum=0;for(let repeat=0;repeat<20;repeat++)for(const mesh of plants.meshes)for(let i=0;i<mesh.all.length;i+=8)checksum+=fn(mesh,i);return {ms:performance.now()-start,checksum}};
// Osobny mikrobenchmark wyłącznie niezmiennych kątów i odległości, nie FPS sceny.
const raw=(m,i)=>Math.atan2(m.all[i],m.all[i+2])+Math.hypot(m.all[i],m.all[i+2]);
const cached=(m,i)=>m.bearings[i/8]+m.distances[i/8];
time(raw);time(cached);const old=time(raw),now=time(cached);assert.equal(now.checksum,old.checksum);
const oldSource=source.replace('const angle=mesh.bearings[i/8]-yaw;','const angle=Math.atan2(mesh.all[i],mesh.all[i+2])-yaw;').replace('const d=mesh.distances[i/8];','const d=Math.hypot(mesh.all[i],mesh.all[i+2]);');
assert.notEqual(oldSource,source);
const {PhysicalPlants:Reference}=await import('data:text/javascript;base64,'+Buffer.from(oldSource).toString('base64'));
const previous=new Reference(r,'','');
const cameraBenchmark=engine=>{
 const started=performance.now();
 for(let i=0;i<120;i++)engine.draw({framing:[i*Math.PI/60]},{par:[0,0],hfov:1.9,hMin:-.2,hMax:.9});
 return performance.now()-started;
};
cameraBenchmark(previous);cameraBenchmark(plants);
const timings={before:[],after:[]};
for(let sample=0;sample<5;sample++)for(const [key,engine] of sample%2?[['after',plants],['before',previous]]:[['before',previous],['after',plants]])timings[key].push(cameraBenchmark(engine));
console.log({cases,instances:plants.meshes.map(m=>m.all.length/8),invariantMathMs:old.ms,cachedReadMs:now.ms,cameraCPU120Frames:timings});
