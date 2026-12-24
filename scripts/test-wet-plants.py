"""Zwilżenie rzeczywistego materiału roślin: kora/liście/trawa, sezony i pokrywa."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 result=page.evaluate('''async ([plants,sky])=>{
  const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
  const {MAIN}=await load(plants+'\\nexport {MAIN};');
  const {SkyRenderer,SKY_PRECISION,SKY_COMMON}=await load(sky+'\\nexport {SKY_PRECISION,SKY_COMMON};');const rows=[];
  // Prawdziwy fragment materiału przed światłem/mgłą: pogoda nie może ukryć reakcji albedo.
  const begin=MAIN.indexOf('  vec3 n=normalize(vNormal);'),end=MAIN.indexOf('  float ao=');
  if(begin<0||end<=begin)throw Error('Granice materiału');
  const material=MAIN.slice(begin,end);
  for(const webgl2 of [false,true]){
   const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2}),gl=r.gl;canvas.width=canvas.height=1;
   const fs=SKY_PRECISION+SKY_COMMON+`uniform float vTint,vSeed;uniform vec3 vNormal;const float leafNoise=.5;void main(){`+material+'gl_FragColor=vec4(albedo,1.);}';
   const p=r._program('attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}',fs);
   if(!p)throw Error('Shader materiału roślin');gl.useProgram(p.prog);gl.bindBuffer(gl.ARRAY_BUFFER,r.buffer);const pos=gl.getAttribLocation(p.prog,'aPos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);gl.viewport(0,0,1,1);
   gl.uniform1f(p.u.vSeed,.37);gl.uniform3f(p.u.vNormal,0,1,0);
   const read=rain=>{gl.uniform1f(p.u.uRain,rain);gl.drawArrays(gl.TRIANGLES,0,3);const b=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);if(gl.getError()||b[3]!==255)throw Error('GL');return b;};
   let tests=0,maxError=0;
   for(const land of [[1,0,0],[.2,1,0],[.1,0,1]])for(const tint of [0,1,2,3]){
    gl.uniform3fv(p.u.uLand,land);gl.uniform1f(p.u.vTint,tint);const dry=read(0);
    for(const rain of [.5,1]){
     const wet=read(rain),factor=1-rain*(tint===0?.30:.12);let changed=false;
     for(let i=0;i<3;i++){const error=Math.abs(wet[i]-dry[i]*factor);maxError=Math.max(maxError,error);if(error>1.5||wet[i]>dry[i])throw Error('Zwilżenie '+JSON.stringify({land,tint,rain,dry:Array.from(dry),wet:Array.from(wet),error}));changed||=wet[i]<dry[i];}
     if(!changed)throw Error('Brak reakcji na deszcz');tests++;
    }
   }
   rows.push({webgl2,tests,maxError});gl.deleteProgram(p.prog);r.dispose();
  }
  return rows;
 }''',[(root/'experimental/dwb-plants.js').read_text(),(root/'experimental/ha-cielo-lab.js').read_text()])
 assert not errors,errors
 print(json.dumps(result));browser.close()
