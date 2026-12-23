/*
MIT License

Copyright (c) 2026 elminpl
Copyright (c) 2026 Fabio Scarparo
Copyright (c) 2026 ZyFou

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.


Modele koron i instancing: inspiracja ProceduralTerrains (MIT),
https://github.com/ZyFou/ProceduralTerrains
Adaptacja do surowego WebGL; bez Three.js i zasobów zewnętrznych.
*/
const VERTEX=`
precision highp float;
attribute vec3 aPos,aNormal;
attribute float aTint;
attribute vec4 aTree,aVariation;
uniform vec2 uTurn,uPar;
uniform float uHMin,uHMax,uHfov,uEye;
varying vec3 vPoint,vNormal;
varying float vTint,vSeed,vLocal;
void main(){
  mat2 rot=mat2(aVariation.x,-aVariation.y,aVariation.y,aVariation.x);
  vec3 p=aPos,n=aNormal;
  vec2 scale=vec2(.82+.48*aVariation.z,.80+.4*fract(aVariation.z*7.31));
  vec2 lean=vec2(aVariation.z-.5,fract(aVariation.z*13.37)-.5)*.20;
  p.xz*=scale;n.xz/=scale;
  p.xz+=lean*p.y;n.y-=dot(lean,n.xz);
  p.xz=rot*p.xz;n.xz=rot*n.xz;
  vPoint=aTree.xyz+p*aTree.w;vNormal=n;vTint=aTint;vSeed=aVariation.z;vLocal=aPos.y;
  vec2 view=mat2(uTurn.x,uTurn.y,-uTurn.y,uTurn.x)*vPoint.xz;
  float d=length(view),az=atan(view.x,view.y)-uPar.x*.015;
  float hh=(vPoint.y-uEye)/d-uPar.y*.012;
  gl_Position=vec4(2.0*az/uHfov,(2.0*(hh-uHMin)/(uHMax-uHMin)-1.0),2.0*d/(d+1.0)-1.0,1.0)*d;
  // Krawędzie trójkątów przycina GPU; nie przenosimy pojedynczych wierzchołków.
}`;
const MAIN=`
uniform float uEye;
varying vec3 vPoint,vNormal;
varying float vTint,vSeed,vLocal;
void main(){
  float distance=length(vPoint.xz),slope=(vPoint.y-uEye)/distance;
  vec2 dir=vPoint.xz/distance;
  float rawLeaf=noise3(vec3(vPoint.xz*680.0,vPoint.y*820.0+vSeed*17.0));
  float detail=1.0-smoothstep(.45,1.4,distance*uHfov/uRes.x*680.0);
  if(vTint>.5&&vTint<1.5&&rawLeaf<.35*detail)discard;
  float leafNoise=mix(.5,rawLeaf,detail);
  float t=.035;
  for(int i=0;i<40;i++){
    if(t>=distance)break;
    if(uEye+slope*t<landHeight(dir*t,0.0,0.0))discard;
    t*=1.25;
  }
  if(vPoint.y<landHeight(vPoint.xz,0.0,0.0)-.0001)discard;
  vec3 n=normalize(vNormal);
  if(!gl_FrontFacing)n=-n;
  vec2 sun=worldXZ(uLightDir.xz);
  float direct=max(0.0,dot(n,vec3(sun.x,uLightDir.y,sun.y)));
  vec3 summer=mix(vec3(.055,.105,.040),vec3(.09,.125,.043),vSeed);
  summer=mix(summer,vec3(.16,.23,.055),step(1.5,vTint));
  vec3 leaves=mix(vec3(.16,.14,.055),summer,uLand.x);
  leaves=mix(leaves,vec3(.25,.095,.025),uLand.y);
  leaves=mix(leaves,vec3(.67,.72,.75),uLand.z*max(0.0,n.y)*.8);
  vec3 bark=mix(vec3(.040,.030,.020),vec3(.075,.055,.035),vSeed);
  vec3 albedo=mix(bark,leaves,step(.5,vTint));
  albedo*=mix(1.0,.64+.64*leafNoise,step(.5,vTint));
  float ao=mix(1.0,.56+.44*smoothstep(.35,1.0,vLocal),step(.5,vTint));
  float foliage=step(.5,vTint),back=max(0.,dot(-n,vec3(sun.x,uLightDir.y,sun.y)));
  float visibility=movingCloudShadow(vPoint);
  direct*=visibility;
  float transmission=foliage*.25*back*back*visibility;
  albedo*=mix(1.,.88+.20*fract(vTint*7.31),foliage);
  vec3 col=albedo*(uAmbBot*.36+uAmbTop*(.20+.18*max(0.,n.y))+uLightCol*(.12+.95*direct+transmission)*ao+uFlash*.22);
  vec2 uv=gl_FragCoord.xy/uRes;
  float azB=(uv.x-.5)*uHfov,az=azB+uPar.x*.015;
  float hh=mix(uHMin,uHMax,uv.y)+uPar.y*.012;
  vec3 rd=normalize(vec3(sin(az),hh,cos(az)));
  vec3 hz=skyColor(normalize(vec3(rd.x,.03,rd.z)),0.0);
  col=mix(col,hz,min(.97,1.0-exp(-distance*(.10+uExtinction+uFog*.45+uRain*.08))));
`;
export function terrainNoise(atlas,x,y,z){
  const mix=(a,b,f)=>a+(b-a)*f;
  const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);
  const smooth=f=>f*f*(3-2*f),fx=smooth(x-ix),fy=smooth(y-iy),fz=smooth(z-iz);
  const sample=(sx,sy)=>{
    const a=atlas[(sy&255)*256+(sx&255)],b=atlas[(sy&255)*256+((sx+1)&255)];
    const c=atlas[((sy+1)&255)*256+(sx&255)],d=atlas[((sy+1)&255)*256+((sx+1)&255)];
    return mix(mix(a,b,fx),mix(c,d,fx),fy)/255;
  };
  const u=ix+37*iz,v=iy+17*iz;
  return mix(sample(u-37,v-17),sample(u,v),fz);
}
// Ten sam atlas i interpolacja co shader wzgórz, bez odczytywania GPU w runtime.
export function hillsHeight(atlas,x,z){
  const n=(x,y,z)=>terrainNoise(atlas,x,y,z);
  const qx=x*.85+4.3,qz=z*.85+3.8;
  const base=.38*(.64*n(qx,qz,3.7)+.26*n(qx*2.07,qz*2.07,12.4)+.10*n(qx*4.13,qz*4.13,27.1));
  const distance=Math.hypot(x,z);
  if(distance<=1.7)return base;
  const broad=.7*n(x*.42+13.2,z*.42+7.6,6.8)+.3*n(x*.91+3.1,z*.91+17.4,22.3);
  const t=Math.max(0,Math.min(1,(distance-1.7)/3.1));
  return base+t*t*(3-2*t)*(.12+.32*broad);
}
function geometry(far=false,grass=false,shrub=false){
  const data=[];
  const vertex=(p,n,t)=>data.push(...p,...n,t);
  if(grass){
    for(let b=0;b<24;b++){
      const a=b*2.399,dx=Math.sin(a),dz=Math.cos(a),ox=.75*Math.sin(b*13)*Math.sqrt((b+.5)/24),oz=.75*Math.cos(b*7)*Math.sqrt((b+.5)/24);
      const height=.48+.52*(.5+.5*Math.sin(b*8.31));
      for(let j=0;j<3;j++){
        const y=j/3,h=(j+1)/3;
        const p=(v,sign)=>[ox+dx*v*v*.55+dz*.017*(1-v)*sign,v*height,oz+dz*v*v*.55-dx*.017*(1-v)*sign];
        for(const [v,sign] of [[y,-1],[h,-1],[h,1],[y,-1],[h,1],[y,1]])vertex(p(v,sign),[dz/1.044,.3/1.044,-dx/1.044],2+.18*Math.sin(b*3.1));
      }
    }
  }else{
    const sphere=(cx,cy,cz,r,phase)=>{
      const lat=far||shrub?2:3,lon=far||shrub?6:7;
      const point=(i,j)=>{
        const a=i/lat*Math.PI,b=j/lon*Math.PI*2,n=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];
        const bump=1+.12*Math.sin(n[0]*5+n[2]*4+phase)+.07*Math.sin(n[1]*9+phase);
        const normal=[n[0],n[1]/.85,n[2]],length=Math.hypot(...normal);
        return {p:[cx+n[0]*r*bump,cy+n[1]*r*bump*.85,cz+n[2]*r*bump],n:normal.map(v=>v/length)};
      };
      for(let i=0;i<lat;i++)for(let j=0;j<lon;j++)for(const [a,b] of [[i,j],[i+1,j+1],[i+1,j],[i,j],[i,j+1],[i+1,j+1]]){const v=point(a,b);vertex(v.p,v.n,1+.16*Math.sin(phase*4.3))}
    };
    if(shrub){
      for(let i=0;i<7;i++){
        const a=i*2.399,r=.12+.03*Math.sin(i*7);
        sphere(Math.sin(a)*.30,.26+.35*(i%3)/2,Math.cos(a)*.30,r+.13,i*2.1);
      }
      return new Float32Array(data);
    }
    // Mniejsze skupiska na końcach rozgałęzień zamiast sześciu dużych brył.
    const lobes=[];
    for(let arm=0;arm<6;arm++){
      const a=arm*2.399,r=.23+.06*Math.sin(arm*8.3),y=.43+.075*(arm%3);
      for(let j=0;j<(far?2:3);j++){
        const b=a+j*1.9;
        lobes.push([Math.sin(a)*r+Math.sin(b)*.09,y+j*.13,Math.cos(a)*r+Math.cos(b)*.09,.17+.025*Math.sin(arm*3+j)]);
      }
    }
    lobes.push([.015,.83,-.03,.15],[0,.58,0,.20]);
    lobes.forEach((v,i)=>sphere(...v,i*1.7));
    const branch=(a,b,r0,r1,sides)=>{
      const d=b.map((v,i)=>v-a[i]),len=Math.hypot(...d),axis=d.map(v=>v/len);
      let e=[axis[1],-axis[0],0];const length=Math.hypot(...e);e=e.map(v=>v/length);
      const f=[e[1]*axis[2]-e[2]*axis[1],e[2]*axis[0]-e[0]*axis[2],e[0]*axis[1]-e[1]*axis[0]];
      const point=(j,y)=>{const angle=j/sides*Math.PI*2,radial=e.map((v,i)=>v*Math.cos(angle)+f[i]*Math.sin(angle)),r=r0+(r1-r0)*y;
        const n=radial.map((v,i)=>v+axis[i]*(r0-r1)/len),l=Math.hypot(...n);
        return {p:a.map((v,i)=>v+d[i]*y+radial[i]*r),n:n.map(v=>v/l)};};
      for(let j=0;j<sides;j++)for(const [k,y] of [[j,0],[j,1],[j+1,1],[j,0],[j+1,1],[j+1,0]]){const v=point(k,y);vertex(v.p,v.n,0)}
    };
    branch([0,0,0],[.025,.55,-.015],.018,.006,far?5:6);
    // Każda gałąź kończy się wewnątrz rzeczywistego dolnego skupiska liści.
    for(let arm=0;arm<6;arm++){
      const tip=lobes[arm*(far?2:3)];
      branch([.01,.22+arm*.018,-.01],tip.slice(0,3),.007,.0015,3);
    }
  }
  return new Float32Array(data);
}
// Ta sama hybryda lokalnej rzeźby i SRTM co landHeight w shaderze.
export function mountainGroundHeight(atlas,dem,x,z){
  const d=Math.hypot(x,z);
  if(d>=3.8)return dem(x,z);
  const near=dem(0,0)+.035*(terrainNoise(atlas,x*.85+4.3,z*.85+3.8,3.7)-terrainNoise(atlas,4.3,3.8,3.7));
  if(d<=1)return near;
  const t=Math.max(0,Math.min(1,(d-1)/2.8)),w=t*t*(3-2*t);
  return near*(1-w)+dem(x,z)*w;
}
const mountainHabitat=(height,ny)=>{
  const t=Math.max(0,Math.min(1,(height-1.3)/.4)),s=Math.max(0,Math.min(1,(ny-.72)/.22));
  return (1-t*t*(3-2*t))*s*s*(3-2*s);
};
// Dolna granica pola wzgórz w prostokącie; dodatkowy relief jest nieujemny.
// Dla bilinearnego szumu ze smoothstep ekstrema komórki są na jej rogach.
class TerrainOcclusion{
  constructor(atlas,eye,first,dem=null){
    this.eye=eye;this.dem=dem;this.samples=[];
    for(let i=0,t=Math.fround(first);i<(dem?64:40);i++,t=Math.fround(t*Math.fround(dem?1.11:1.25)))this.samples.push(t);
    this.planes=(dem?[3.7]:[3.7,12.4,27.1]).map(z=>{
      const iz=Math.floor(z),f=z-iz,w=f*f*(3-2*f),out=new Float32Array(65536),bits=new Uint32Array(out.buffer);
      for(let y=0;y<256;y++)for(let x=0;x<256;x++){
        const u=x+37*iz,v=y+17*iz,a=atlas[((v-17)&255)*256+((u-37)&255)],b=atlas[(v&255)*256+(u&255)];
        const value=(a+(b-a)*w)/255,index=y*256+x;out[index]=value;
        if(out[index]>value)bits[index]--; // Granica zaokrąglana w dół, nie w górę.
      }
      return out;
    });
    if(dem)this.originMax=-this.minBox(this.planes[0],4.3,3.8,0,-1);
  }
  minBox(plane,x,y,r,sign=1){
    // Zapas współrzędnych UV i 1/16 wagi filtracji; nie zakładamy idealnej interpolacji.
    const loX=x-r-.001,hiX=x+r+.001,loY=y-r-.001,hiY=y+r+.001,smooth=f=>f*f*(3-2*f);
    let min=1;
    for(let ix=Math.floor(loX);ix<=Math.floor(hiX);ix++)for(let iy=Math.floor(loY);iy<=Math.floor(hiY);iy++){
      const x0=Math.max(0,smooth(Math.max(0,loX-ix))-.0625),x1=Math.min(1,smooth(Math.min(1,hiX-ix))+.0625);
      const y0=Math.max(0,smooth(Math.max(0,loY-iy))-.0625),y1=Math.min(1,smooth(Math.min(1,hiY-iy))+.0625);
      const a=plane[(iy&255)*256+(ix&255)]*sign,b=plane[(iy&255)*256+((ix+1)&255)]*sign;
      const c=plane[((iy+1)&255)*256+(ix&255)]*sign,d=plane[((iy+1)&255)*256+((ix+1)&255)]*sign;
      const l0=a+(b-a)*x0,h0=a+(b-a)*x1,l1=c+(d-c)*x0,h1=c+(d-c)*x1;
      min=Math.min(min,l0+(l1-l0)*y0,l0+(l1-l0)*y1,h0+(h1-h0)*y0,h0+(h1-h0)*y1);
    }
    return min;
  }
  lower(x,z,r){
    const qx=x*.85+4.3,qz=z*.85+3.8,span=r*.85;
    if(this.dem){
      const center=this.dem(0,0),origin=this.originMax,near=center+.035*(this.minBox(this.planes[0],qx,qz,span)-origin);
      const blend=d=>{const t=Math.max(0,Math.min(1,(d-1)/2.8));return t*t*(3-2*t)};
      const a=blend(Math.hypot(Math.max(0,Math.abs(x)-r),Math.max(0,Math.abs(z)-r))),b=blend(Math.hypot(Math.abs(x)+r,Math.abs(z)+r));
      if(!b)return near;
      // DEM jest bilinearny; rozszerzenie o 1/16 komórki obejmuje filtrację.
      const step=32/79,pad=step*.0635,x0=Math.max(-16,x-r-pad),x1=Math.min(16,x+r+pad),z0=Math.max(-16,z-r-pad),z1=Math.min(16,z+r+pad);
      const xs=[x0,x1],zs=[z0,z1];
      for(let q=Math.floor((x0+16)/step)+1;q*step-16<x1;q++)xs.push(q*step-16);
      for(let q=Math.floor((z0+16)/step)+1;q*step-16<z1;q++)zs.push(q*step-16);
      let low=Infinity;for(const X of xs)for(const Z of zs)low=Math.min(low,this.dem(X,Z));
      return Math.min(near*(1-a)+low*a,near*(1-b)+low*b);
    }
    return .38*(.64*this.minBox(this.planes[0],qx,qz,span)+.26*this.minBox(this.planes[1],qx*2.07,qz*2.07,span*2.07)+.10*this.minBox(this.planes[2],qx*4.13,qz*4.13,span*4.13));
  }
  hidden(x,z,radius,top){
    const d=Math.hypot(x,z),near=d-radius;
    if(near<=0)return 0;
    const slope=(top-this.eye)/(top>=this.eye?near:d+radius),cone=2*Math.sin(Math.asin(radius/d)*.5);
    for(const t of this.samples){
      if(t>=near)break;
      // Każdy punkt siatki ma przed sobą tę samą próbkę marszu; zapas pionowy 2 m.
      if(this.lower(t*x/d,t*z/d,t*cone+.00002)>this.eye+slope*t+.002)return t;
    }
    return 0;
  }
}
export class PhysicalPlants{
  constructor(renderer,common,sky,mountain=false){
    this.r=renderer;this.gl=renderer.gl;this.mountain=mountain;this.height=(x,z)=>mountain?mountainGroundHeight(renderer.landNoise,renderer.dem,x,z):hillsHeight(renderer.landNoise,x,z);this.meshes=[];this.buffers=[];this.calls=0;
    const gl=this.gl,ext=renderer.gl2?null:gl.getExtension('ANGLE_instanced_arrays');
    if(!renderer.gl2&&!ext)return;
    this.divisor=(i,v)=>renderer.gl2?gl.vertexAttribDivisor(i,v):ext.vertexAttribDivisorANGLE(i,v);
    this.instanced=(v,n)=>renderer.gl2?gl.drawArraysInstanced(gl.TRIANGLES,0,v,n):ext.drawArraysInstancedANGLE(gl.TRIANGLES,0,v,n);
    const land=sky.slice(sky.indexOf('float demPoint('),sky.indexOf('vec3 naturalLand('));
    const particles=sky.slice(sky.indexOf('float rainLayer('),sky.indexOf('float cloudRange('));
    const weather=sky.slice(sky.lastIndexOf('  vec3 fogc'),sky.lastIndexOf('  gl_FragColor'));
    let main=renderer.ground&&!mountain?MAIN.replace('float t=.035;','float t=.003;'):MAIN;
    if(mountain)main=main.replace('void main(){','void main(){float center=demHeight(vec2(0.0)),origin=noise3(vec3(4.3,3.8,3.7));').replaceAll('0.0,0.0','center,origin').replace('i<40','i<64').replace('t*=1.25','t*=1.11');
    this.program=renderer._program(VERTEX,common+land+particles+main+weather+'gl_FragColor=vec4(col,1.0); }');
    if(!this.program)return;
    this.locations=['aPos','aNormal','aTint','aTree','aVariation'].map(n=>gl.getAttribLocation(this.program.prog,n));
    const buffer=data=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);this.buffers.push(b);return b};
    let state=1729;const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)|0;return (state>>>0)/4294967296};
    const groups=[[],[],[],[]],groves=[];
    this.population={trees:0,saplings:0,shrubs:0,grass:0};
    const add=(x,z,h,type)=>{
      const y=this.height(x,z),d=Math.hypot(x,z);
      const slope=Math.hypot(this.height(x+.01,z)-y,this.height(x,z+.01)-y)/.01;
      if(slope>.55)return;
      const a=rnd()*Math.PI*2;
      const group=type===3?3:type===2?2:type===4?1:d<.6?0:1;
      this.population[type===3?'shrubs':type===4?'saplings':type===2?'grass':'trees']++;
      groups[group].push(x,y-.0003,z,h,Math.cos(a),Math.sin(a),rnd(),0);
    };
    if(renderer.ground){
      // Wspólne pole z materiałem ściółki, bez ręcznie rozstawionych wysp.
      const cover=(x,z)=>{
        const woods=renderer.ground.cover(x,z);if(!mountain)return woods;
        const y=this.height(x,z),dx=(this.height(x+.01,z)-y)/.01,dz=(this.height(x,z+.01)-y)/.01;
        return woods*mountainHabitat(y,1/Math.sqrt(1+dx*dx+dz*dz));
      };
      for(let x=-1.6;x<1.6;x+=.018)for(let z=-1.6;z<1.6;z+=.018){
        const px=x+rnd()*.018,pz=z+rnd()*.018,d=Math.hypot(px,pz),woods=cover(px,pz);
        if(d<.08||d>1.6||rnd()>woods*woods*.92)continue;
        const young=rnd()<.12+.32*(1-woods);
        add(px,pz,(young?.005+rnd()*.004:.012+rnd()*.009)*(.65+.35*woods),young?4:0);
      }
      for(let i=0;i<2800;i++){
        const az=rnd()*Math.PI*2,d=.06+Math.sqrt(rnd())*.85,x=Math.sin(az)*d,z=Math.cos(az)*d,c=cover(x,z);
        if(c>.2&&c<.82)add(x,z,.001+rnd()*.0025,3);
      }
      for(let i=0;i<9500;i++){
        const az=rnd()*Math.PI*2,d=.005+Math.sqrt(rnd())*.075,x=Math.sin(az)*d,z=Math.cos(az)*d;
        const meadow=terrainNoise(renderer.landNoise,x*90,z*90,42.);
        if(rnd()>cover(x,z)*.85)add(x,z,(.00018+rnd()*.0004)*(.55+.8*meadow),2);
      }
    }else{
    // Oddzielny, trwały strumień dla każdego istniejącego zagajnika.
    const groveSeeds=[1729,4220762703,3205973357,907561883,1804883033,2375133991,3945873285,3748758771,3642381041,2089403647,3327793821,773363531,2659541641,3172231127];
    for(let g=0;g<14;g++){
      state=groveSeeds[g];
      const jitter=rnd(),range=rnd(),az=g*Math.PI*2/14+(jitter-.5)*.24,d=.27+range*1.25,cx=Math.sin(az)*d,cz=Math.cos(az)*d;
      const axis=jitter*Math.PI*2,ca=Math.cos(axis),sa=Math.sin(axis),aspect=.4+.5*range;
      groves.push({cx,cz,ca,sa,aspect,jitter});
      for(let t=0;t<20;t++){
        const a=rnd()*Math.PI*2,edge=Math.sqrt(rnd())*(t<14?1:.6),reach=.025+rnd()*.035;
        let x=Math.sin(a)*edge*reach,z=Math.cos(a)*edge*reach*aspect;
        x+=.18*reach*Math.sin(z/reach*4+jitter*7);
        const h=(.012+rnd()*.013)*(1-.18*edge*edge);
        add(cx+ca*x-sa*z,cz+sa*x+ca*z,h,0);
      }
    }
    state=992651;
    // Piętro pośrednie na tej samej granicy zagajnika; nie zasiewamy otwartych polan.
    for(const {cx,cz,ca,sa,aspect,jitter} of groves)for(let t=0;t<18;t++){
      const a=rnd()*Math.PI*2,edge=.55+rnd()*.75,reach=.045;
      let x=Math.sin(a)*edge*reach,z=Math.cos(a)*edge*reach*aspect;
      x+=.18*reach*Math.sin(z/reach*4+jitter*7);
      const shrub=t<12,h=shrub?.0015+rnd()*.0025:.0035+rnd()*.0045;
      add(cx+ca*x-sa*z,cz+sa*x+ca*z,h,shrub?3:4);
    }
    state=4238816949; // niezależny układ dotychczasowej trawy
    for(let t=0;t<180;t++){const a=rnd()*Math.PI*2,d=.18+rnd()*.15;add(Math.sin(a)*d,Math.cos(a)*d,.0006+rnd()*.0006,2)}
    }
    renderer.ground?.canopy(groups,mountain); // Także zasłonięte drzewa nadal rzucają cień.
    this.eye=this.height(0,0)+(renderer.ground ? .0022 : .035);
    const precise=[gl.VERTEX_SHADER,gl.FRAGMENT_SHADER].every(stage=>gl.getShaderPrecisionFormat?.(stage,gl.HIGH_FLOAT)?.precision>=23);
    const occlusion=precise?new TerrainOcclusion(renderer.landNoise,this.eye,renderer.ground&&!mountain?.003:.035,mountain?renderer.dem:null):null;
    for(let i=0;i<4;i++){
      const vertices=geometry(i===1,i===2,i===3),instances=new Float32Array(groups[i]);
      // Niezmienne współrzędne liczymy z tych samych Float32 co selekcja widoku.
      const bearings=new Float64Array(instances.length/8),distances=new Float64Array(bearings.length);
      for(let j=0;j<bearings.length;j++){bearings[j]=Math.atan2(instances[j*8],instances[j*8+2]);distances[j]=Math.hypot(instances[j*8],instances[j*8+2])}
      let radial=0,absY=0,top=0;
      for(let j=0;j<vertices.length;j+=7){radial=Math.max(radial,Math.hypot(vertices[j],vertices[j+2]));absY=Math.max(absY,Math.abs(vertices[j+1]));top=Math.max(top,vertices[j+1])}
      // Obwiednia całej geometrii po maksymalnej skali, pochyleniu i obrocie z VERTEX.
      const envelope=(1.30001*radial+.14143*absY)*1.00001,hidden=new Float32Array(bearings.length);
      if(occlusion&&i!==2)for(let j=0;j<hidden.length;j++){const h=instances[j*8+3];hidden[j]=occlusion.hidden(instances[j*8],instances[j*8+2],h*envelope+.00002,instances[j*8+1]+h*top+.00002)}
      this.meshes.push({hidden,envelope,top,vertices:buffer(vertices),instances:buffer(instances),count:vertices.length/7,n:instances.length/8,all:instances,bearings,distances,visible:new Float32Array(instances.length)});
    }
    this.instances=this.meshes.map(m=>m.n);
  }
  draw(s,v){
    if(!this.program)return;
    const gl=this.gl,r=this.r,[pos,normal,tint,tree,variation]=this.locations;
    gl.useProgram(this.program.prog);r._uniforms(this.program.u,s,v,r.canvas.width,r.canvas.height);
    gl.uniform1f(this.program.u.uEye,this.eye);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,r.texture);gl.uniform1i(this.program.u.uNoise,0);
    // Selekcja na CPU tylko po zmianie kamery/rozmiaru; poza kadrem nie wysyłamy instancji.
    const yaw=s.framing[0]+v.par[0]*.015,key=[yaw,v.hfov,r.canvas.height,v.hMin,v.hMax].join();
    if(this.viewKey!==key){
      this.viewKey=key;
      for(const [index,mesh] of this.meshes.entries()){
        let count=0;
        for(let i=0;i<mesh.all.length;i+=8){
          if(mesh.hidden[i/8])continue;
          const angle=mesh.bearings[i/8]-yaw;
          if(Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))>v.hfov*.5+.15)continue;
          const d=mesh.distances[i/8];
          if(index===3&&d>.85)continue;
          if(mesh.all[i+3]/d*r.canvas.height/(v.hMax-v.hMin)<(index===3?1.5:.7))continue;
          for(let j=0;j<8;j++)mesh.visible[count*8+j]=mesh.all[i+j];
          count++;
        }
        mesh.n=count;gl.bindBuffer(gl.ARRAY_BUFFER,mesh.instances);
        gl.bufferData(gl.ARRAY_BUFFER,mesh.visible.subarray(0,count*8),gl.DYNAMIC_DRAW);
      }
    }
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
    const attribute=(i,size,stride,offset,divisor)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride,offset);this.divisor(i,divisor)};
    for(const [i,mesh] of this.meshes.entries()){
      if(!mesh.n||this.mask?.[i]===false)continue;
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vertices);attribute(pos,3,28,0,0);attribute(normal,3,28,12,0);attribute(tint,1,28,24,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh.instances);attribute(tree,4,32,0,1);attribute(variation,4,32,16,1);
      this.instanced(mesh.count,mesh.n);this.calls++;
    }
    for(const i of this.locations){this.divisor(i,0);gl.disableVertexAttribArray(i)}
    gl.disable(gl.DEPTH_TEST);
  }
  dispose(){if(this.program)this.gl.deleteProgram(this.program.prog);for(const b of this.buffers)this.gl.deleteBuffer(b);this.program=null;this.buffers=[];}
}
globalThis.DWBPhysicalPlants=(...args)=>new PhysicalPlants(...args);
