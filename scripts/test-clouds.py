"""Pomiar niezależnych masek chmur wysokich i średnich w shaderze WebGL."""
from pathlib import Path
from playwright.sync_api import sync_playwright

from sky_glsl import expand_shaders

source = expand_shaders((Path(__file__).resolve().parents[1]/'experimental/ha-cielo-lab.js').read_bytes()).decode()
# Odczyt grubości optycznych w kanałach R i G, bez wpływu ekspozycji i dolnej warstwy.
source = source.replace('return mix(sky,midLight,', 'return vec3(highTau,midTau,0.0)*path;\n  return mix(sky,midLight,')
source = source.replace('gl_FragColor = vec4(col, 1.0);',
                        'gl_FragColor = vec4(upperSky(vec3(0.),rd,hz),1.0);')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page = browser.new_page()
    print(page.evaluate("""async src=>{
      const {buildSkyTarget,SkyRenderer}=await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
      const c=document.createElement('canvas'),r=new SkyRenderer(c),gl=r.gl;
      r.setQuality('medium');
      r.resize(512,288);
      function masks(cond,wind,physical=true){
        const s=buildSkyTarget({t:Date.UTC(2026,5,21,12),lat:0,lon:0,yaw:0,hfov:2,physical,cond});
        r.draw(s,{time:0,wind,flash:0,flashAz:0,bolt:0,boltSeed:0,
          hfov:2,hMin:-.145,hMax:.94,front:-.096,par:[0,0],scenery:1,snap:true});
        const data=new Uint8Array(c.width*c.height*4);
        gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
        if(gl.getError()||r.failed)throw Error('WebGL');
        return [0,1].map(k=>data.filter((_,i)=>i%4===k));
      }
      for(const cond of ['sunny','clear-night','partlycloudy']){
        const clear=masks(cond,[0,0],cond!=='partlycloudy');
        if(clear.some(layer=>layer.some(Boolean)))throw Error(cond);
      }
      const a=masks('partlycloudy',[0,0]), b=masks('partlycloudy',[1,.3]);
      const wrap=masks('partlycloudy',[4096,-4096]);
      const stats=a.map((layer,k)=>{
        const meanDiff=other=>layer.reduce((sum,v,i)=>sum+Math.abs(v-other[i]),0)/layer.length;
        const visible=layer.filter(v=>v>4).length;
        const drift=meanDiff(b[k]), seam=meanDiff(wrap[k]);
        if(visible<100||drift<1||seam>0.5||meanDiff(a[1-k])<1)
          throw Error(JSON.stringify({k,visible,drift,seam}));
        return {visible,drift,seam};
      });
      r.dispose();
      return stats;
    }""",source))
    browser.close()
