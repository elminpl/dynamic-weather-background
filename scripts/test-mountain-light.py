"""Regresja rozświetlania zacienionego górskiego gruntu przez bump i mokry połysk."""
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
      const {SkyRenderer,SKY_PRECISION,SKY_COMMON}=await load(sky+'\\nexport {SKY_PRECISION,SKY_COMMON};');
      const rows=[];
      for(const webgl2 of [false,true]){
        const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2}),gl=r.gl;
        canvas.width=canvas.height=8;
        // Jednorodna polana izoluje połysk od losowej maski ściółki (woods=1 wyłącza wilgoć).
        const material=groundGLSL.replace(groundGLSL.slice(groundGLSL.indexOf('float groundCover('),groundGLSL.indexOf('float mountainHabitat(')),'float groundCover(vec2 p){return 0.;}');
        const fs=SKY_PRECISION+SKY_COMMON+material+`
          uniform float uMode;
          void main(){
            vec2 p=(gl_FragCoord.xy/8.-.5)*.001;
            float forest=0.,direct=uMode>1.5?1.:0.;
            vec3 normal=uMode<.5?normalize(vec3(.9,.435,0.)):vec3(0.,1.,0.);
            vec3 color=groundMaterial(p,.01,.001,.914,normal,forest,direct);
            gl_FragColor=vec4(uMode<.5?vec3(direct):color,1.);
          }`;
        const program=r._program('attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}',fs);
        if(!program)throw Error('Shader światła');
        gl.useProgram(program.prog);gl.bindBuffer(gl.ARRAY_BUFFER,r.buffer);
        const pos=gl.getAttribLocation(program.prog,'aPos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);gl.viewport(0,0,8,8);
        r.ground.bind(program.u,null,{plants:false});gl.uniform3f(program.u.uLand,1,0,0);gl.uniform3f(program.u.uLightCol,5,5,5);
        r.ground.canopy([[0,.914,0,.025,1,0,.5,0],[],[],[]],true);
        function render(mountain,mode,rain){
          r.ground.bind(program.u,null,{plants:mode===2});
          gl.uniform1f(program.u.uScenery,mountain?1:2);gl.uniform1f(program.u.uMode,mode);gl.uniform1f(program.u.uRain,rain);
          gl.uniform3f(program.u.uLightDir,mode<.5?-.5:0,1,0);
          gl.drawArrays(gl.TRIANGLES,0,3);const pixels=new Uint8Array(8*8*4);gl.readPixels(0,0,8,8,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          if(gl.getError())throw Error('GL');return pixels;
        }
        const back=render(true,0,0),control=render(false,0,0);
        let maxBack=0,maxControl=0;
        for(let i=0;i<back.length;i++)if(i%4!==3){maxBack=Math.max(maxBack,back[i]);maxControl=Math.max(maxControl,control[i]);}
        if(maxBack!==0||maxControl===0)throw Error('Światło na odwróconym zboczu '+[maxBack,maxControl]);
        const dry=render(true,1,0),wet=render(true,1,1),wetControl=render(false,1,1);let residual=0,positive=0;
        for(let i=0;i<dry.length;i++)if(i%4!==3){residual=Math.max(residual,Math.abs(wet[i]-dry[i]*.76));positive=Math.max(positive,wetControl[i]-dry[i]*.76);}
        if(residual>1.5||positive<5)throw Error('Połysk w cieniu '+[residual,positive]);
        const canopyDry=render(true,2,0),canopyWet=render(true,2,1),openWet=render(true,3,1),openDry=render(true,3,0);
        let canopySpec=0,openSpec=0;
        for(let i=0;i<canopyDry.length;i++)if(i%4!==3){canopySpec=Math.max(canopySpec,canopyWet[i]-.76*canopyDry[i]);openSpec=Math.max(openSpec,openWet[i]-.76*openDry[i]);}
        if(openSpec<5||canopySpec>openSpec*.25+1)throw Error('Połysk pomija koronę '+[canopySpec,openSpec]);
        rows.push({canopySpec,openSpec,webgl2,maxBack,maxControl,wetResidual:residual,unshadowedControl:positive});gl.deleteProgram(program.prog);r.dispose();
      }
      return rows;
    }''',[(root/'experimental/dwb-plants.js').read_text(),(root/'experimental/ha-cielo-lab.js').read_text()])
    assert not errors,errors
    print(json.dumps(result));browser.close()
