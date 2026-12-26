"""Zgodność wspólnego pola lasu CPU/GPU, materiały lokalne i fallback."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page();errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    result=page.evaluate('''async ([plants,sky])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      const {groundGLSL}=await load(plants+'\\nexport {groundGLSL};');
      const {SkyRenderer,SKY_COMMON,SKY_PRECISION}=await load(sky+'\\nexport {SKY_COMMON,SKY_PRECISION};');
      const factory=globalThis.DWBPhysicalGround,rows=[];
      for(const webgl2 of [false,true]){
        const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
        const r=new SkyRenderer(canvas,{webgl2}),gl=r.gl;
        if(r.ground?.textures.length!==3||!r.ground.textures.every(t=>gl.isTexture(t)))throw Error('Brak materiałów');
        const p=r._program('attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}',
          SKY_PRECISION+SKY_COMMON+groundGLSL+'uniform vec2 uPoint;void main(){gl_FragColor=vec4(groundCover(uPoint),0.,0.,1.);}');
        if(!p)throw Error('Shader pola pokrycia');
        gl.useProgram(p.prog);gl.bindBuffer(gl.ARRAY_BUFFER,r.buffer);
        const pos=gl.getAttribLocation(p.prog,'aPos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,r.texture);gl.uniform1i(p.u.uNoise,0);gl.viewport(0,0,1,1);
        let error=0,min=1,max=0;
        const pixel=new Uint8Array(4);
        for(let i=0;i<256;i++){
          const x=(i%16-7.5)*.2,z=(Math.floor(i/16)-7.5)*.2;
          gl.uniform2f(p.u.uPoint,x,z);gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          const expected=r.ground.cover(x,z);error=Math.max(error,Math.abs(expected-pixel[0]/255));min=Math.min(min,expected);max=Math.max(max,expected);
        }
        if(error>.006||min>.05||max<.95||gl.getError())throw Error('Niezgodne pole pokrycia '+error);
        gl.deleteProgram(p.prog);r.dispose();
        globalThis.DWBPhysicalGround=undefined;
        const fallback=new SkyRenderer(document.createElement('canvas'),{webgl2});fallback.setQuality('medium');
        if(fallback.failed||fallback.ground||!fallback.program)throw Error('Fallback materiałów');fallback.dispose();
        globalThis.DWBPhysicalGround=factory;rows.push({webgl2,maxError:error,min,max});
      }
      return rows;
    }''',[(root/'experimental/dwb-plants.js').read_text(),(root/'experimental/ha-cielo-lab.js').read_text()])
    assert not errors,errors
    print(json.dumps(result));browser.close()
