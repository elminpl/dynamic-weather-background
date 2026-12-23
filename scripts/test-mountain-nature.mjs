// Rzeczywisty DEM, sadzenie modeli i certyfikowane zasłonięcie górskiego terenu.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const src=readFileSync(new URL('../experimental/dwb-plants.js',import.meta.url),'utf8')+'\nexport {TerrainOcclusion,mountainHabitat};';
const {PhysicalPlants,TerrainOcclusion,mountainGroundHeight,mountainHabitat,terrainNoise}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const demData=readFileSync(new URL('../experimental/assets/terrain.bin',import.meta.url));
function dem(x,z){const a=Math.max(0,Math.min(79,(x+16)*79/32)),b=Math.max(0,Math.min(79,(z+16)*79/32)),ix=Math.min(78,Math.floor(a)),iy=Math.min(78,Math.floor(b)),u=a-ix,v=b-iy,i=iy*80+ix;return .016*((demData[i]*(1-u)+demData[i+1]*u)*(1-v)+(demData[i+80]*(1-u)+demData[i+81]*u)*v)}
let seed=20261215;const random=()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
const atlas=Uint8Array.from({length:65536},()=>random()*256);
let bound,canopyType;
const gl=new Proxy({createBuffer:()=>({}),getAttribLocation:()=>0,getShaderPrecisionFormat:()=>({precision:23}),bindBuffer:(_t,b)=>{bound=b},bufferData:(_t,a)=>{bound.data=a.slice()}},{get:(o,k)=>k in o?o[k]:()=>{}});
const ground={canopy(_groups,mountain){canopyType=mountain},cover(x,z){const a=terrainNoise(atlas,x*2.7+12,z*2.7+7,6.4)+.15*terrainNoise(atlas,x*11,z*11,18);const t=Math.max(0,Math.min(1,(a-.44)/.23));return t*t*(3-2*t)}};
const r={gl,gl2:true,ground,dem,landNoise:atlas,canvas:{height:694},_program:()=>({prog:{},u:{}}),_uniforms(){}};
const p=new PhysicalPlants(r,'','',true),terrain=new TerrainOcclusion(atlas,p.eye,.035,dem);
assert.equal(p.mountain,true);assert.equal(canopyType,true);assert.equal(p.eye,dem(0,0)+.0022);
assert.equal(terrain.samples.length,64);assert.equal(terrain.samples[0],Math.fround(.035));
assert.equal(mountainHabitat(1,1),1);assert.equal(mountainHabitat(1.8,1),0);assert.equal(mountainHabitat(1,.7),0);
let checks=0;
for(let i=0;i<6000;i++){
 const x=(random()-.5)*16,z=(random()-.5)*16,span=random()*.1,low=terrain.lower(x,z,span);
 for(const a of [-1,0,1])for(const b of [-1,0,1]){assert(low<=mountainGroundHeight(atlas,dem,x+a*span,z+b*span)+1e-8);checks++}
}
let vertices=0,hidden=0,minMargin=Infinity,roots=0;
for(const mesh of p.meshes)for(let j=0;j<mesh.all.length;j+=8){
 const a=mesh.all,x=a[j],y=a[j+1],z=a[j+2],h=a[j+3],ca=a[j+4],sa=a[j+5],v=a[j+6];
 assert(Math.abs(y+.0003-mountainGroundHeight(atlas,dem,x,z))<1e-6,'Korzeń nie trafia w teren');roots++;
 const t=mesh.hidden[j/8];if(!t)continue;hidden++;
 const sx=.82+.48*v,sz=.80+.4*(v*7.31%1),lx=(v-.5)*.2,lz=(v*13.37%1-.5)*.2;
 for(let k=0;k<mesh.vertices.data.length;k+=7){
  const g=mesh.vertices.data,px=g[k]*sx+lx*g[k+1],pz=g[k+2]*sz+lz*g[k+1];
  const X=x+h*(ca*px+sa*pz),Y=y+h*g[k+1],Z=z+h*(-sa*px+ca*pz),d=Math.hypot(X,Z);
  assert(t<d);const margin=mountainGroundHeight(atlas,dem,X/d*t,Z/d*t)-(p.eye+(Y-p.eye)/d*t);
  assert(margin>.002,'Niesłuszne zasłonięcie korony');minMargin=Math.min(minMargin,margin);vertices++;
 }
}
assert(roots>10000);assert(hidden>0);
console.log({population:p.population,roots,checks,hidden,vertices,minMarginMetres:minMargin*1000,eye:p.eye});
