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
// Dolna granica pola wzgórz w prostokącie; dodatkowy relief jest nieujemny.
// Dla bilinearnego szumu ze smoothstep ekstrema komórki są na jej rogach.
class TerrainOcclusion{
  constructor(atlas,eye,first){
    this.eye=eye;this.samples=[];
    for(let i=0,t=Math.fround(first);i<40;i++,t=Math.fround(t*1.25))this.samples.push(t);
    this.planes=[3.7,12.4,27.1].map(z=>{
      const iz=Math.floor(z),f=z-iz,w=f*f*(3-2*f),out=new Float32Array(65536),bits=new Uint32Array(out.buffer);
      for(let y=0;y<256;y++)for(let x=0;x<256;x++){
        const u=x+37*iz,v=y+17*iz,a=atlas[((v-17)&255)*256+((u-37)&255)],b=atlas[(v&255)*256+(u&255)];
        const value=(a+(b-a)*w)/255,index=y*256+x;out[index]=value;
        if(out[index]>value)bits[index]--; // Granica zaokrąglana w dół, nie w górę.
      }
      return out;
    });
  }
  minBox(plane,x,y,r){
    // Zapas współrzędnych UV i 1/16 wagi filtracji; nie zakładamy idealnej interpolacji.
    const loX=x-r-.001,hiX=x+r+.001,loY=y-r-.001,hiY=y+r+.001,smooth=f=>f*f*(3-2*f);
    let min=1;
    for(let ix=Math.floor(loX);ix<=Math.floor(hiX);ix++)for(let iy=Math.floor(loY);iy<=Math.floor(hiY);iy++){
      const x0=Math.max(0,smooth(Math.max(0,loX-ix))-.0625),x1=Math.min(1,smooth(Math.min(1,hiX-ix))+.0625);
      const y0=Math.max(0,smooth(Math.max(0,loY-iy))-.0625),y1=Math.min(1,smooth(Math.min(1,hiY-iy))+.0625);
      const a=plane[(iy&255)*256+(ix&255)],b=plane[(iy&255)*256+((ix+1)&255)];
      const c=plane[((iy+1)&255)*256+(ix&255)],d=plane[((iy+1)&255)*256+((ix+1)&255)];
      const l0=a+(b-a)*x0,h0=a+(b-a)*x1,l1=c+(d-c)*x0,h1=c+(d-c)*x1;
      min=Math.min(min,l0+(l1-l0)*y0,l0+(l1-l0)*y1,h0+(h1-h0)*y0,h0+(h1-h0)*y1);
    }
    return min;
  }
  lower(x,z,r){
    const qx=x*.85+4.3,qz=z*.85+3.8,span=r*.85;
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
  constructor(renderer,common,sky){
    this.r=renderer;this.gl=renderer.gl;this.meshes=[];this.buffers=[];this.calls=0;
    const gl=this.gl,ext=renderer.gl2?null:gl.getExtension('ANGLE_instanced_arrays');
    if(!renderer.gl2&&!ext)return;
    this.divisor=(i,v)=>renderer.gl2?gl.vertexAttribDivisor(i,v):ext.vertexAttribDivisorANGLE(i,v);
    this.instanced=(v,n)=>renderer.gl2?gl.drawArraysInstanced(gl.TRIANGLES,0,v,n):ext.drawArraysInstancedANGLE(gl.TRIANGLES,0,v,n);
    const land=sky.slice(sky.indexOf('float demPoint('),sky.indexOf('vec3 naturalLand('));
    const particles=sky.slice(sky.indexOf('float rainLayer('),sky.indexOf('float cloudRange('));
    const weather=sky.slice(sky.lastIndexOf('  vec3 fogc'),sky.lastIndexOf('  gl_FragColor'));
    const main=renderer.ground?MAIN.replace('float t=.035;','float t=.003;'):MAIN;
    this.program=renderer._program(VERTEX,common+land+particles+main+weather+'gl_FragColor=vec4(col,1.0); }');
    if(!this.program)return;
    this.locations=['aPos','aNormal','aTint','aTree','aVariation'].map(n=>gl.getAttribLocation(this.program.prog,n));
    const buffer=data=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);this.buffers.push(b);return b};
    let state=1729;const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)|0;return (state>>>0)/4294967296};
    const groups=[[],[],[],[]],groves=[];
    this.population={trees:0,saplings:0,shrubs:0,grass:0};
    const add=(x,z,h,type)=>{
      const y=hillsHeight(renderer.landNoise,x,z),d=Math.hypot(x,z);
      const slope=Math.hypot(hillsHeight(renderer.landNoise,x+.01,z)-y,hillsHeight(renderer.landNoise,x,z+.01)-y)/.01;
      if(slope>.55)return;
      const a=rnd()*Math.PI*2;
      const group=type===3?3:type===2?2:type===4?1:d<.6?0:1;
      this.population[type===3?'shrubs':type===4?'saplings':type===2?'grass':'trees']++;
      groups[group].push(x,y-.0003,z,h,Math.cos(a),Math.sin(a),rnd(),0);
    };
    if(renderer.ground){
      // Wspólne pole z materiałem ściółki, bez ręcznie rozstawionych wysp.
      const cover=(x,z)=>renderer.ground.cover(x,z);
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
    renderer.ground?.canopy(groups); // Także zasłonięte drzewa nadal rzucają cień.
    this.eye=hillsHeight(renderer.landNoise,0,0)+(renderer.ground ? .0022 : .035);
    const precise=[gl.VERTEX_SHADER,gl.FRAGMENT_SHADER].every(stage=>gl.getShaderPrecisionFormat?.(stage,gl.HIGH_FLOAT)?.precision>=23);
    const occlusion=precise?new TerrainOcclusion(renderer.landNoise,this.eye,renderer.ground?.003:.035):null;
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

/* MIT: elminpl, Fabio Scarparo (2026). Materiały CC0: assets/ground/README.md. */
// Dekodowanie raz na moduł; odtworzenie kontekstu ponownie tworzy tylko tekstury GL.
const groundImages=typeof createImageBitmap==='function'?await Promise.all([
  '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'
].map(async data=>{
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  return createImageBitmap(new Blob([bytes],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
})).catch(error=>{console.warn('DWB: materiały podłoża niedostępne',error);return null}):null;
const groundGLSL=`
uniform sampler2D uGroundColor,uGroundProps,uCanopy;
uniform float uCanopyActive;
vec2 groundUV(vec2 p,float tile){
  return (vec2(mod(tile,2.0),floor(tile*.5))+.0625+.875*fract(p))*.5;
}
float groundCover(vec2 p){
  return smoothstep(.44,.67,noise3(vec3(p*2.7+vec2(12.,7.),6.4))+.15*noise3(vec3(p*11.,18.)));
}
// Kierunkowy cień objętości koron; bez zaciemniania rozproszonego światła nieba.
float canopyShadow(vec2 p,float height,vec3 light){
  if(uCanopyActive<.5||light.y<.01)return 1.;
  float base=height+.0006;
  float visibility=1.,d=.003;
  for(int i=0;i<15;i++){
    vec2 uv=(p+light.xz*d)/3.6+.5;
    if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
    vec3 canopy=texture2D(uCanopy,uv).rgb;
    float cover=canopy.b,top=canopy.r*.5/max(cover,.001),bottom=canopy.g*.5/max(cover,.001);
    float ray=base+light.y*d,penumbra=.001+d*.012;
    float hit=smoothstep(bottom-penumbra,bottom+penumbra,ray)*(1.-smoothstep(top-penumbra,top+penumbra,ray));
    visibility=min(visibility,1.-hit*cover*.85);
    d*=1.34;
  }
  return visibility;
}
vec3 groundMaterial(vec2 p,float far,float pixel,float height,vec3 n,inout float forest,inout float direct){
  float woods=groundCover(p),soil=smoothstep(.57,.76,noise3(vec3(p*17.,4.7)))*(1.-woods);
  float herbs=smoothstep(.36,.68,noise3(vec3(p*8.+3.,12.)));
  // Dwie skale zakotwiczone w świecie; makro nie znika wraz z mipmapami trawy.
  forest=woods;
  vec2 uv=groundUV(p*80.,0.),uvHerbs=groundUV(p*80.,1.);
  vec2 macro=p*7.1+vec2(.31,.67);
  vec3 fine=mix(texture2D(uGroundColor,uv).rgb,texture2D(uGroundColor,uvHerbs).rgb,herbs);
  vec3 broad=mix(texture2D(uGroundColor,groundUV(macro,0.)).rgb,texture2D(uGroundColor,groundUV(macro,1.)).rgb,herbs);
  vec3 meadow=mix(fine,broad,.36);
  vec3 litter=texture2D(uGroundColor,groundUV(p*65.,3.)).rgb;
  vec3 earth=texture2D(uGroundColor,groundUV(p*70.,2.)).rgb;
  vec3 albedo=pow(mix(mix(meadow,earth,soil*.65),litter,woods),vec3(2.2));
  // Jesień, wyschnięcie i wilgoć zmieniają materiał, zachowując jego strukturę.
  vec3 dry=vec3(dot(albedo,vec3(.30,.59,.11)))*vec3(1.16,.94,.62);
  albedo=mix(dry,albedo,.35+.65*uLand.x);
  albedo=mix(albedo,albedo*vec3(1.16,.88,.64),uLand.y*.4);
  vec3 props=mix(mix(texture2D(uGroundProps,uv).rgb,texture2D(uGroundProps,uvHerbs).rgb,herbs),texture2D(uGroundProps,groundUV(p*65.,3.)).rgb,woods);
  float detail=1.-smoothstep(.004,.045,far*pixel);
  vec2 bump=(props.rg*2.-1.)*.35*detail;
  vec3 normal=normalize(n+vec3(bump.x,0.,bump.y));
  vec2 light=worldXZ(uLightDir.xz);
  vec3 sun=normalize(vec3(light.x,uLightDir.y,light.y));
  direct=max(0.,dot(normal,sun))*canopyShadow(p,height,sun);
  // Zwarta roślinność zacienia ściółkę; wilgotny materiał ciemnieje.
  albedo*=mix(1.,.52,woods)*(1.-uRain*.24);
  float rough=max(.3,props.b),wet=uRain*(1.-woods)*detail;
  vec3 halfVector=normalize(normalize(vec3(light.x,uLightDir.y,light.y))+normalize(vec3(-p.x,.0022,-p.y)));
  albedo+=uLightCol*pow(max(0.,dot(normal,halfVector)),mix(48.,12.,rough))*wet*.035*movingCloudShadow(vec3(p.x,height,p.y));
  return albedo;
}
`;
if(groundImages)globalThis.DWBPhysicalGround=renderer=>{
  const gl=renderer.gl;
  const textures=groundImages.map(image=>{
    const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return texture;
  });
  const canopyTexture=gl.createTexture();textures.push(canopyTexture);
  gl.bindTexture(gl.TEXTURE_2D,canopyTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return {
    textures,
    canopy(groups){
      // Elipsoidalne obwiednie koron na mapie świata ±1,8 km, niezależnej od kamery.
      const size=1024,metres=3.6/size,data=new Uint8Array(size*size*4),field=new Float32Array(size*size*3);
      for(const group of [groups[0],groups[1],groups[3]])for(let k=0;k<group.length;k+=8){
        const [x,y,z,h]=group.slice(k,k+4),radius=h*.58;
        const x0=Math.max(0,Math.floor((x-radius+1.8)/metres)),x1=Math.min(size-1,Math.ceil((x+radius+1.8)/metres));
        const z0=Math.max(0,Math.floor((z-radius+1.8)/metres)),z1=Math.min(size-1,Math.ceil((z+radius+1.8)/metres));
        for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++){
          const q=((ix+.5)*metres-1.8-x)**2+((iz+.5)*metres-1.8-z)**2,r=q/(radius*radius);
          if(r>=1)continue;
          const coverage=Math.min(1,(1-r)*4),vertical=Math.sqrt(1-r),i=(iz*size+ix)*3;
          const top=(y+h*(.62+.42*vertical))/.5,bottom=(y+h*(.62-.38*vertical))/.5;
          const old=field[i+2];
          field[i]=Math.max(top,field[i]);
          field[i+1]=old?Math.min(bottom,field[i+1]):bottom;
          field[i+2]=Math.max(old,coverage);
        }
      }
      // Pakowanie po połączeniu koron: bez wzmacniania błędu kwantyzacji w nakładkach.
      for(let pixel=0;pixel<size*size;pixel++){
        const f=pixel*3,i=pixel*4,coverage=field[f+2];
        data[i]=Math.round(field[f]*coverage*255);
        data[i+1]=Math.round(field[f+1]*coverage*255);
        data[i+2]=Math.round(coverage*255);data[i+3]=255;
      }
      gl.bindTexture(gl.TEXTURE_2D,canopyTexture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
      this.canopyReady=true;
    },
    cover(x,z){
      const a=terrainNoise(renderer.landNoise,x*2.7+12,z*2.7+7,6.4)+.15*terrainNoise(renderer.landNoise,x*11,z*11,18);
      const t=Math.max(0,Math.min(1,(a-.44)/.23));return t*t*(3-2*t);
    },
    shader(source){
      return source.replace('landHeight(vec2(0.0),center,origin)+.035','landHeight(vec2(0.0),center,origin)+mix(.0022,.035,mountain)')
        .replace('float near=0.0,far=.035;','float near=0.0,far=mix(.003,.035,mountain);')
        .replace('vec3 naturalLand(',groundGLSL+'\nvec3 naturalLand(')
        .replace('float snowMask=smoothstep','if(mountain<.5)albedo=groundMaterial(p,far,pxh,h,normal,forest,direct);\n  float snowMask=smoothstep');
    },
    bind(u,s,v){
      if(u.uCanopy){gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,canopyTexture);gl.uniform1i(u.uCanopy,5)}
      if(u.uCanopyActive)gl.uniform1f(u.uCanopyActive,this.canopyReady&&v.plants!==false?1:0);
      for(const [i,name] of ['uGroundColor','uGroundProps'].entries())if(u[name]){
        gl.activeTexture(gl.TEXTURE0+1+i);gl.bindTexture(gl.TEXTURE_2D,textures[i]);gl.uniform1i(u[name],1+i);
      }
    },
    dispose(){for(const t of textures)gl.deleteTexture(t);textures.length=0}
  };
};

/*
MIT License

Copyright (c) 2026 elminpl
Copyright (c) 2026 Fabio Scarparo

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


Ruchome cienie z tego samego pola chmur co renderer nieba. Bez zasobów sieciowych.
*/
const CLOUD_SHADOW_GLSL=`
uniform sampler2D uCloudShadowMap;
uniform vec3 uCloudShadowSun;
uniform float uCloudShadowEye,uCloudShadowEnabled;
vec4 cloudShadowTile(vec2 p,float span,float tile){
  vec2 uv=p/span+.5;
  uv=clamp(uv,vec2(.5/256.),vec2(1.-.5/256.));
  return texture2D(uCloudShadowMap,vec2((uv.x+tile)*.5,uv.y));
}
float movingCloudShadow(vec3 p){
  if(uCloudShadowEnabled<=0.)return 1.;
  float height=p.y-uCloudShadowEye;
  vec2 q=p.xz-uCloudShadowSun.xz*(height/uCloudShadowSun.y);
  vec4 near=cloudShadowTile(q,8.,0.),far=cloudShadowTile(q,64.,1.);
  vec4 transmission=mix(near,far,smoothstep(3.1,3.8,max(abs(q.x),abs(q.y))));
  float low=transmission.r;
  if(height>CB){
    if(height<1.8)low=exp(mix(log(max(low,.0001)),log(max(transmission.g,.0001)),(height-CB)/.8));
    else low=pow(max(transmission.g,.0001),clamp((CT-height)/.8,0.,1.));
  }
  float value=low*(height<4.6?transmission.b:1.)*(height<9.?transmission.a:1.);
  float edge=1.-smoothstep(29.,32.,max(abs(q.x),abs(q.y)));
  return mix(1.,value,uCloudShadowEnabled*edge);
}
`;
const CLOUD_SHADOW_PASS=`
uniform vec3 uShadowSun;
float shellRay(vec3 origin,float height){
  float b=dot(origin,uShadowSun)+6371.*uShadowSun.y;
  float c=dot(origin,origin)+12742.*origin.y-height*(12742.+height);
  return -c/max(sqrt(max(0.,b*b-c))+b,.0001);
}
void main(){
  float tile=step(.5,gl_FragCoord.x/uRes.x);
  vec2 uv=vec2(fract(gl_FragCoord.x/(uRes.x*.5)),gl_FragCoord.y/uRes.y);
  float span=mix(8.,64.,tile);
  vec2 plane=(uv-.5)*span;
  float stepY=(CT-CB)/float(SHADOW_STEPS),depth=0.,above=0.;
  for(int i=0;i<SHADOW_STEPS;i++){
    if(uCover<=.01)break;
    float y=CB+(float(i)+.5)*stepY;
    vec3 p=vec3(plane.x,y,plane.y);
    p.xz+=uShadowSun.xz*(y/uShadowSun.y);
#ifdef CINEMA_SHADOW
    float h;vec3 q;
    float density=shape(p,coverage(p),h,q);
    if(density>0.)density=erode(density,q,h,log2(max(span/256.*DETAIL*64.,1.)));
    float optical=density*SIG*(1.+.55*uDark)*stepY/uShadowSun.y;
#else
    float optical=density(p,1.)*(3.4+2.6*uDark)*stepY/uShadowSun.y;
#endif
    depth+=optical;
    if(y>=1.8)above+=optical;
  }
  vec3 origin=vec3(plane.x,0.,plane.y);
  vec3 highPoint=origin+uShadowSun*shellRay(origin,9.);
  float highElevation=highPoint.y/max(length(highPoint),.0001);
  vec2 crossWind=vec2(-uWind.y,uWind.x);
  vec2 p=highPoint.xz*.18+uWind*.75+crossWind*.25;
  HIGH_FIELD
  vec3 midPoint=origin+uShadowSun*shellRay(origin,4.6);
  float midElevation=midPoint.y/max(length(midPoint),.0001);
  vec2 m=midPoint.xz*.55+uWind*1.5-crossWind*.25;
  MID_FIELD
  float path=uPhysical*smoothstep(0.,.32,uCover);
  float highDepth=path*highTau/(.45+uShadowSun.y);
  float midDepth=path*midTau*1.3/(.35+uShadowSun.y);
  SHADOW_OUTPUT=exp(-vec4(depth,above,midDepth,highDepth));
}
`;
class PhysicalCloudShadow{
  constructor(renderer,common,sky,cinema,mountainEye){
    this.r=renderer;this.gl=renderer.gl;this.common=common;this.sky=sky;this.cinema=cinema;this.mountainEye=mountainEye;
    this.draws=0;this.enabled=0;this.ready=false;
    const gl=this.gl;
    this.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,256,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.texture,0);
    this.valid=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    if(this.valid){gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT)}gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  extend(source){return source.replace('float movingCloudShadow(vec3 p){return 1.;}',CLOUD_SHADOW_GLSL)}
  configure(q){
    const gl=this.gl;
    if(this.program)gl.deleteProgram(this.program.prog);
    this.program=null;this.key=null;this.ready=false;this.q=q;
    if(!this.valid)return;
    const cut=(text,from,to)=>{
      const a=text.indexOf(from),b=text.indexOf(to,a);
      if(a<0||b<a)throw Error('DWB: niezgodne źródło pola chmur '+from);
      return text.slice(a,b);
    };
    const base=cut(this.sky,'float density(','float lightDepth(');
    const volume=cut(this.cinema,'const float SHAPE','float lightDepth(');
    const high=cut(this.sky,'  float veil=noise3','  float twilight=').replaceAll('rd.y','highElevation');
    const mid=cut(this.sky,'  float field=noise3(vec3(m*0.25','  vec2 sun=worldXZ(uLightDir.xz);').replaceAll('rd.y','midElevation');
    const bank=cut(this.sky,'float bank(','vec3 lunarCloud(');
    const pass=CLOUD_SHADOW_PASS.replace('HIGH_FIELD',high).replace('MID_FIELD',mid).replace('SHADOW_OUTPUT',q.cloud?'outShadow':'gl_FragColor');
    const prefix=`#define STEPS ${q.steps}\n#define LSTEPS ${q.light}\n#define SHADOW_STEPS 32\n`;
    const v='attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}';
    const fs=prefix+this.common+bank+(q.cloud?'uniform highp sampler3D uShape,uDetail;\n'+volume:base)+pass;
    this.program=q.cloud?this.r._program('#version 300 es\nin vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}',
      '#version 300 es\n#define CINEMA_SHADOW\n#define texture2D texture\nprecision highp sampler3D;\n'+fs.replace('uniform vec3 uShadowSun;','out vec4 outShadow;\nuniform vec3 uShadowSun;')):this.r._program(v,fs);
  }
  update(s,v){
    this.enabled=0;
    if(!this.program||!s.physical||s.cover<.001||s.lightCol.reduce((a,b)=>a+b,0)<.00001)return;
    const yaw=s.physical*s.framing[0],c=Math.cos(yaw),a=Math.sin(yaw),light=s.lightDir;
    const sun=[c*light[0]+a*light[2],Math.max(.04,light[1]),-a*light[0]+c*light[2]];
    const weight=x=>{const t=Math.max(0,Math.min(1,(x-.02)/.08));return t*t*(3-2*t)};
    this.enabled=weight(light[1]);if(!this.enabled)return;
    this.sun=sun;
    this.eye=v.scenery>1.5?hillsHeight(this.r.landNoise,0,0)+(this.r.ground?.0022:.035):this.mountainEye;
    const key=[s.cover,s.dark,v.time,...v.wind,...sun].map(n=>Math.round(n*1e7)).join();
    if(key===this.key&&this.ready)return;
    const gl=this.gl,u=this.program.u;
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.viewport(0,0,512,256);gl.useProgram(this.program.prog);this.r._bindQuad();
    this.r._uniforms(u,s,v,512,256);
    if(u.uTurn)gl.uniform2f(u.uTurn,1,0);
    gl.uniform3fv(u.uShadowSun,sun);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.r.texture);if(u.uNoise)gl.uniform1i(u.uNoise,0);
    if(this.q.cloud){
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_3D,this.r.shapeTex);gl.uniform1i(u.uShape,1);
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_3D,this.r.detailTex);gl.uniform1i(u.uDetail,2);
    }
    gl.drawArrays(gl.TRIANGLES,0,3);this.draws++;this.key=key;this.ready=true;
  }
  bind(u){
    if(!u.uCloudShadowMap)return;
    const gl=this.gl;
    gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.uniform1i(u.uCloudShadowMap,6);
    gl.uniform3fv(u.uCloudShadowSun,this.sun||[0,1,0]);gl.uniform1f(u.uCloudShadowEye,this.eye||0);
    gl.uniform1f(u.uCloudShadowEnabled,this.ready?this.enabled:0);
  }
  dispose(){const gl=this.gl;if(this.program)gl.deleteProgram(this.program.prog);gl.deleteFramebuffer(this.fbo);gl.deleteTexture(this.texture);this.program=null;this.texture=null;this.fbo=null;this.ready=false}
}
globalThis.DWBPhysicalCloudShadow=(...args)=>new PhysicalCloudShadow(...args);
