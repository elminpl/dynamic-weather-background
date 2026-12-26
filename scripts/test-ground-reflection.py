"""Mokry grunt: kierunek obserwatora nad/pod zboczem i tłumienie połysku przez korony."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 result=page.evaluate('''async ([plants,sky])=>{
  const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
  const {groundGLSL}=await load(plants+'\\nexport {groundGLSL};');
  const {SkyRenderer,SKY_PRECISION,SKY_COMMON}=await load(sky+'\\nexport {SKY_PRECISION,SKY_COMMON};');const rows=[];
  for(const webgl2 of [false,true]){
   const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2}),gl=r.gl;canvas.width=canvas.height=1;
   // Izolacja połysku: jednorodna polana i wyzerowanie wyłącznie składnika rozproszonego.
   const material=groundGLSL.replace(groundGLSL.slice(groundGLSL.indexOf('float groundCover('),groundGLSL.indexOf('// Kierunkowy')),'float groundCover(vec2 p){return 0.;}\\n').replace('  albedo+=canopy','  albedo=vec3(0.);\\n  albedo+=canopy');
   const program=r._program('attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}',SKY_PRECISION+SKY_COMMON+material+`
    uniform float uTestHeight,uTestEye;
    void main(){float forest=0.,direct=1.;gl_FragColor=vec4(groundMaterial(vec2(.003,0.),.01,.001,uTestHeight,uTestEye,vec3(0.,1.,0.),forest,direct),1.);}`);
   if(!program)throw Error('Shader odbić');gl.useProgram(program.prog);gl.bindBuffer(gl.ARRAY_BUFFER,r.buffer);
   const pos=gl.getAttribLocation(program.prog,'aPos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);gl.viewport(0,0,1,1);
   gl.uniform3f(program.u.uLightDir,0,1,0);gl.uniform3f(program.u.uLightCol,20,20,20);gl.uniform3f(program.u.uLand,1,0,0);gl.uniform1f(program.u.uRain,1);
   const props=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,props);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,200,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   r.ground.canopy([[0,.14,0,.025,1,0,.5,0],[],[],[]]);
   function render(delta,canopy=false){
    r.ground.bind(program.u,null,{plants:canopy});gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,props);
    gl.uniform1f(program.u.uTestHeight,.15-delta);gl.uniform1f(program.u.uTestEye,.15);
    gl.drawArrays(gl.TRIANGLES,0,3);const p=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);if(gl.getError())throw Error('GL');return p[0]/255;
   }
   const normalize=v=>{const d=Math.hypot(...v);return v.map(x=>x/d)};
   const n=normalize([(128/255*2-1)*.35,1,(128/255*2-1)*.35]),rough=200/255;
   const samples=[];
   for(const delta of [.0022,.01,-.01]){
    const view=normalize([-.003,delta,0]),half=normalize([view[0],1+view[1],view[2]]),cos=n.reduce((s,x,i)=>s+x*half[i],0);
    const expected=Math.pow(Math.max(0,cos),48+(12-48)*rough)*.035*20,actual=render(delta);
    if(Math.abs(actual-expected)>1.5/255)throw Error('Kierunek patrzenia '+JSON.stringify({delta,actual,expected}));samples.push({delta,actual,expected});
   }
   const open=render(.01),shadow=render(.01,true);
   if(open<.1||shadow>open*.25||shadow<=0)throw Error('Połysk nie podlega koronie '+[open,shadow]);
   rows.push({webgl2,samples,open,shadow});gl.deleteTexture(props);gl.deleteProgram(program.prog);r.dispose();
  }
  return rows;
 }''',[(root/'experimental/dwb-plants.js').read_text(),(root/'experimental/ha-cielo-lab.js').read_text()])
 assert not errors,errors
 print(json.dumps(result));browser.close()
