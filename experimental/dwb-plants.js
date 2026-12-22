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
  vec3 p=aPos,n=aNormal;p.xz=rot*p.xz;n.xz=rot*n.xz;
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
  float t=.035;
  for(int i=0;i<22;i++){
    if(t>=distance)break;
    if(uEye+slope*t<landHeight(dir*t,0.0,0.0))discard;
    t*=1.35;
  }
  if(vPoint.y<landHeight(vPoint.xz,0.0,0.0)-.0001)discard;
  vec3 n=normalize(vNormal);
  if(!gl_FrontFacing)n=-n;
  vec2 sun=worldXZ(uLightDir.xz);
  float direct=max(0.0,dot(n,vec3(sun.x,uLightDir.y,sun.y)));
  float leafNoise=noise3(vec3(vPoint.xz*360.0,vPoint.y*480.0+vSeed*17.0));
  vec3 leaves=mix(vec3(.11,.095,.045),vec3(.065,.105,.038),uLand.x);
  leaves=mix(leaves,vec3(.25,.095,.025),uLand.y);
  leaves=mix(leaves,vec3(.67,.72,.75),uLand.z*max(0.0,n.y)*.8);
  vec3 albedo=mix(vec3(.09,.060,.038),leaves,step(.5,vTint));
  albedo*=mix(1.0,.76+.45*leafNoise,step(.5,vTint));
  float ao=mix(1.0,.56+.44*smoothstep(.35,1.0,vLocal),step(.5,vTint));
  vec3 col=albedo*(uAmbBot*.6+uAmbTop*.22+uLightCol*(.12+.95*direct)*ao+uFlash*.22);
  vec2 uv=gl_FragCoord.xy/uRes;
  float azB=(uv.x-.5)*uHfov,az=azB+uPar.x*.015;
  float hh=mix(uHMin,uHMax,uv.y)+uPar.y*.012;
  vec3 rd=normalize(vec3(sin(az),hh,cos(az)));
  vec3 hz=skyColor(normalize(vec3(rd.x,.03,rd.z)),0.0);
  col=mix(col,hz,min(.97,1.0-exp(-distance*(.10+uExtinction+uFog*.45+uRain*.08))));
`;
// Ten sam atlas i interpolacja co shader wzgórz, bez odczytywania GPU w runtime.
export function hillsHeight(atlas,x,z){
  const mix=(a,b,f)=>a+(b-a)*f;
  const n=(x,y,z)=>{
    const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);
    const smooth=f=>f*f*(3-2*f),fx=smooth(x-ix),fy=smooth(y-iy),fz=smooth(z-iz);
    const sample=(sx,sy)=>{
      const a=atlas[(sy&255)*256+(sx&255)],b=atlas[(sy&255)*256+((sx+1)&255)];
      const c=atlas[((sy+1)&255)*256+(sx&255)],d=atlas[((sy+1)&255)*256+((sx+1)&255)];
      return mix(mix(a,b,fx),mix(c,d,fx),fy)/255;
    };
    const u=ix+37*iz,v=iy+17*iz;
    return mix(sample(u-37,v-17),sample(u,v),fz);
  };
  const qx=x*.85+4.3,qz=z*.85+3.8;
  return .38*(.64*n(qx,qz,3.7)+.26*n(qx*2.07,qz*2.07,12.4)+.10*n(qx*4.13,qz*4.13,27.1));
}
function geometry(far=false,grass=false){
  const data=[];
  const vertex=(p,n,t)=>data.push(...p,...n,t);
  if(grass){
    for(let b=0;b<7;b++){
      const a=b*2.399,dx=Math.sin(a),dz=Math.cos(a),ox=.22*Math.sin(b*13),oz=.22*Math.cos(b*7);
      for(let j=0;j<3;j++){
        const y=j/3,h=(j+1)/3;
        const p=(v,sign)=>[ox+dx*v*v*.4+dz*.065*(1-v)*sign,v,oz+dz*v*v*.4-dx*.065*(1-v)*sign];
        for(const [v,sign] of [[y,-1],[h,-1],[h,1],[y,-1],[h,1],[y,1]])vertex(p(v,sign),[dz,.2,-dx],2);
      }
    }
  }else{
    const sphere=(cx,cy,cz,r,phase)=>{
      const lat=far?3:4,lon=far?6:8;
      const point=(i,j)=>{
        const a=i/lat*Math.PI,b=j/lon*Math.PI*2,n=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];
        const bump=1+.09*Math.sin(n[0]*5+n[2]*4+phase)+.06*Math.sin(n[1]*9+phase);
        return {p:[(cx+n[0]*r*bump)*.78,cy+n[1]*r*bump,(cz+n[2]*r*bump)*.78],n};
      };
      for(let i=0;i<lat;i++)for(let j=0;j<lon;j++)for(const [a,b] of [[i,j],[i+1,j+1],[i+1,j],[i,j],[i,j+1],[i+1,j+1]]){const v=point(a,b);vertex(v.p,v.n,1)}
    };
    const lobes=[[0,.76,0,.32],[.24,.68,.06,.24],[-.16,.65,.23,.25],[-.12,.70,-.24,.25],[.03,.96,-.02,.23]];
    (far?lobes.slice(0,3):lobes).forEach((v,i)=>sphere(...v,i*1.7));
    for(let j=0;j<7;j++){
      const point=(k,y)=>{const a=k/7*Math.PI*2,n=[Math.cos(a),0,Math.sin(a)],r=.027*(1-y*.7);return {p:[n[0]*r+y*.06,y,n[2]*r],n}};
      for(const [k,y] of [[j,0],[j,.72],[j+1,.72],[j,0],[j+1,.72],[j+1,0]]){const v=point(k,y);vertex(v.p,v.n,0)}
    }
  }
  return new Float32Array(data);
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
    this.program=renderer._program(VERTEX,common+land+particles+MAIN+weather+'gl_FragColor=vec4(col,1.0); }');
    if(!this.program)return;
    this.locations=['aPos','aNormal','aTint','aTree','aVariation'].map(n=>gl.getAttribLocation(this.program.prog,n));
    const buffer=data=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);this.buffers.push(b);return b};
    let state=1729;const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)|0;return (state>>>0)/4294967296};
    const groups=[[],[],[]];
    const add=(x,z,h,type)=>{
      const y=hillsHeight(renderer.landNoise,x,z),d=Math.hypot(x,z);
      const slope=Math.hypot(hillsHeight(renderer.landNoise,x+.01,z)-y,hillsHeight(renderer.landNoise,x,z+.01)-y)/.01;
      if(slope>.55)return;
      const a=rnd()*Math.PI*2;
      groups[type===2?2:d<.6?0:1].push(x,y-.0003,z,h,Math.cos(a),Math.sin(a),rnd(),0);
    };
    for(let g=0;g<14;g++){
      const az=g*Math.PI*2/14+(rnd()-.5)*.24,d=.27+rnd()*1.25,cx=Math.sin(az)*d,cz=Math.cos(az)*d;
      for(let t=0;t<14;t++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*(.025+rnd()*.035);add(cx+Math.sin(a)*r,cz+Math.cos(a)*r,.012+rnd()*.013,0)}
    }
    for(let t=0;t<180;t++){const a=rnd()*Math.PI*2,d=.18+rnd()*.15;add(Math.sin(a)*d,Math.cos(a)*d,.0006+rnd()*.0006,2)}
    for(let i=0;i<3;i++){const vertices=geometry(i===1,i===2),instances=new Float32Array(groups[i]);this.meshes.push({vertices:buffer(vertices),instances:buffer(instances),count:vertices.length/7,n:instances.length/8,all:instances,visible:new Float32Array(instances.length)});}
    this.instances=this.meshes.map(m=>m.n);this.eye=hillsHeight(renderer.landNoise,0,0)+.035;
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
      for(const mesh of this.meshes){
        let count=0;
        for(let i=0;i<mesh.all.length;i+=8){
          const angle=Math.atan2(mesh.all[i],mesh.all[i+2])-yaw;
          if(Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))>v.hfov*.5+.15)continue;
          const d=Math.hypot(mesh.all[i],mesh.all[i+2]);
          if(mesh.all[i+3]/d*r.canvas.height/(v.hMax-v.hMin)<.7)continue;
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
