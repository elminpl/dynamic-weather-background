"""Dekodowanie DEM, zgodność próbkowania CPU/GPU i pakowanie obok atlasu Księżyca."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from sky_glsl import expand_shaders
root=Path(__file__).resolve().parents[1]
source=expand_shaders((root/'experimental/ha-cielo-lab.js').read_bytes()).decode()
needle='void main() {\n  vec2 uv = gl_FragCoord.xy / uRes;'
assert needle in source
source=source.replace(needle,needle+'\n  gl_FragColor=vec4(vec3(demHeight((uv-.5)*32.0)/4.08),1.0);return;',1)
source+='\nexport {mountainDEM,mountainHeight};'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    print(page.evaluate("""async ([source,raw])=>{
      const {SkyRenderer,buildSkyTarget,mountainDEM,mountainHeight}=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
      if(mountainDEM.length!==6400||mountainDEM.some((v,i)=>v!==raw[i]))throw Error('Dekodowanie DEM');
      const result=[];
      for(const webgl2 of [false,true]){
        const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2});r.setQuality('medium');r.resize(160,160);
        const gl=r.gl,fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,r.texture,0);
        const tex=new Uint8Array(256*256*4);gl.readPixels(0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,tex);
        for(let i=0;i<6400;i++){
          const slot=((208+Math.floor(i/80)%40)*256+i%80+80*Math.floor(i/3200))*4+2;
          if(tex[slot]!==raw[i])throw Error('Pakowanie DEM '+i);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fbo);
        const s=buildSkyTarget({t:Date.UTC(2026,5,21,5),lat:50,lon:0,hfov:1.9,physical:true,cond:'sunny'});
        r.draw(s,{time:0,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:1,snap:true});
        const p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);
        let error=0;
        for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
          const h=mountainHeight(((x+.5)/canvas.width-.5)*32,((y+.5)/canvas.height-.5)*32);
          error=Math.max(error,Math.abs(p[(y*canvas.width+x)*4]-h/.016));
        }
        if(error>1.01||r.failed||gl.getError())throw Error('Próbkowanie CPU/GPU '+error);
        result.push({webgl2,maxError:error});r.dispose();
      }
      return result;
    }""",[source,list((root/'experimental/assets/terrain.bin').read_bytes())]))
    browser.close()
