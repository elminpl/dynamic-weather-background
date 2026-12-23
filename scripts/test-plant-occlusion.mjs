// Obwiednia modeli, dolna granica terenu, świadek marszu i bezpieczny fallback.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const src=readFileSync(new URL('../experimental/dwb-plants.js',import.meta.url),'utf8')+'\nexport {TerrainOcclusion};';
const {PhysicalPlants,TerrainOcclusion,hillsHeight,terrainNoise}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
let seed=20261215;const random=()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
const atlas=Uint8Array.from({length:65536},()=>random()*256);
function create(precise,Plants=PhysicalPlants){
 let bound,canopy;
 const gl=new Proxy({createBuffer:()=>({}),getAttribLocation:()=>0,getShaderPrecisionFormat:()=>({precision:precise?23:10}),
 bindBuffer:(_t,b)=>{bound=b},bufferData:(_t,d)=>{bound.data=d.slice()}},{get:(o,k)=>k in o?o[k]:()=>{}});
 const ground={canopy(groups){canopy=groups.map(g=>Float64Array.from(g))},cover(x,z){const a=terrainNoise(atlas,x*2.7+12,z*2.7+7,6.4)+.15*terrainNoise(atlas,x*11,z*11,18);const t=Math.max(0,Math.min(1,(a-.44)/.23));return t*t*(3-2*t)}};
 const r={gl,gl2:true,ground,landNoise:atlas,canvas:{height:694},_program:()=>({prog:{},u:{}}),_uniforms(){}};
 return {p:new Plants(r,'',''),get canopy(){return canopy}};
}
const {p,canopy}=create(true),fallback=create(false);
assert.deepEqual(p.population,{trees:7614,saplings:1304,shrubs:564,grass:8830});
const canopyCounts=canopy.map(a=>a.length/8);
assert.deepEqual(canopyCounts,p.instances,'Mapa cieni musi obejmować wszystkie rośliny');
assert.deepEqual(canopy,fallback.canopy);
for(let i=0;i<4;i++){
 assert.deepEqual(p.meshes[i].all,fallback.p.meshes[i].all,'Rozmieszczenie nie może się zmienić');
 assert.deepEqual(p.meshes[i].vertices.data,fallback.p.meshes[i].vertices.data,'Siatka nie może się zmienić');
 assert(fallback.p.meshes[i].hidden.every(x=>x===0),'Niska precyzja musi wyłączyć skrót');
}
const terrain=new TerrainOcclusion(atlas,p.eye,.003);
let checkedBounds=0;
for(let k=0;k<6000;k++){
 const x=(random()-.5)*6.4,z=(random()-.5)*6.4,r=random()*.1,low=terrain.lower(x,z,r);
 for(const a of [-1,0,1])for(const b of [-1,0,1]){
  assert(low<=hillsHeight(atlas,x+a*r,z+b*r),'Dolna granica przekracza teren');checkedBounds++;
 }
}
let vertices=0,minMargin=Infinity,hidden=0;
for(const mesh of p.meshes)for(let j=0;j<mesh.all.length;j+=8){
 const t=mesh.hidden[j/8];if(!t)continue;hidden++;
 assert(terrain.samples.includes(t),'Świadek musi być próbką rzeczywistego marszu');
 const x=mesh.all[j],y=mesh.all[j+1],z=mesh.all[j+2],h=mesh.all[j+3],ca=mesh.all[j+4],sa=mesh.all[j+5],v=mesh.all[j+6];
 const sx=.82+.48*v,sz=.80+.4*(v*7.31%1),lx=(v-.5)*.2,lz=(v*13.37%1-.5)*.2;
 const radius=h*mesh.envelope+.00002,top=y+h*mesh.top+.00002;
 for(let k=0;k<mesh.vertices.data.length;k+=7){
  const a=mesh.vertices.data,px=a[k]*sx+lx*a[k+1],pz=a[k+2]*sz+lz*a[k+1];
  const X=x+h*(ca*px+sa*pz),Y=y+h*a[k+1],Z=z+h*(-sa*px+ca*pz),d=Math.hypot(X,Z);
  assert(Math.hypot(X-x,Z-z)<=radius&&Y<=top,'Wierzchołek poza obwiednią');
  assert(t<d);
  const margin=hillsHeight(atlas,X/d*t,Z/d*t)-(p.eye+(Y-p.eye)/d*t);
  assert(margin>.002,'Brak certyfikowanego zasłonięcia');minMargin=Math.min(minMargin,margin);vertices++;
 }
}
assert(hidden>2000);assert(vertices>1000000);
assert.equal(terrain.hidden(0,0,.1,1),0,'Roślina obejmująca obserwatora nie może zniknąć');
console.log({hidden,vertices,checkedBounds,minMarginMetres:minMargin*1000,fallback:true,canopy:canopyCounts});

if(process.argv.includes('--bench')){
 for(const precise of [false,true])create(precise);
 const samples={without:[],with:[]};
 for(let i=0;i<3;i++)for(const precise of i%2?[true,false]:[false,true]){
  const start=performance.now();const value=create(precise);samples[precise?'with':'without'].push(performance.now()-start);value.p.dispose();
 }
 console.log({constructorWallMs:samples,scope:'Node, fake GL/canopy, klasyfikacja włączona/wyłączona; nie sprzętowy start aplikacji'});
}


for(let index=0;index<process.argv.length;index++)if(process.argv[index]==='--reference'){
 const text=readFileSync(process.argv[index+1],'utf8');
 const {PhysicalPlants:Reference}=await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
 const reference=create(true,Reference);
 assert.deepEqual(canopy,reference.canopy,'Pełne dane cieni muszą być identyczne');
 for(let i=0;i<4;i++){
  assert.deepEqual(p.meshes[i].all,reference.p.meshes[i].all);
  assert.deepEqual(p.meshes[i].vertices.data,reference.p.meshes[i].vertices.data);
  if(reference.p.meshes[i].hidden)assert.deepEqual(p.meshes[i].hidden,reference.p.meshes[i].hidden);
 }
 console.log('OK: geometria, instancje, dane cieni i istniejące maski zgodne z '+process.argv[index+1]);
}
