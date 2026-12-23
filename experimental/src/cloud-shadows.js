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
