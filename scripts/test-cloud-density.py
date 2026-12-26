"""Porównaj surową gęstość z wersją odniesienia, również przy granicy filtra pustych próbek."""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright
from sky_glsl import expand_shaders
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--reference',type=Path,required=True)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
source=expand_shaders((root/'experimental/ha-cielo-lab.js').read_bytes()).decode()
old=expand_shaders(args.reference.read_bytes()).decode()
assert 'float cloudField(vec3 q)' in old,'Wskaż pełny sampler odniesienia, np. z 1412ce1'
a=old.index('float cloudField(vec3 q)');b=old.index('float lightDepth(vec3 p)',a)
reference=old[a:b].replace('cloudField(', 'referenceCloudField(').replace('density(', 'referenceDensity(')
source=source.replace('float density(vec3 p, float detail)',reference+'\nfloat density(vec3 p, float detail)',1)
source=source.replace('if(bounded&&a*.52+.48<limit)return 0.0;','if(bounded&&a*.52+.48<limit)return -1.0;')
source=source.replace('if(bounded&&a*.52+b*.3+.18<limit)return 0.0;','if(bounded&&a*.52+b*.3+.18<limit)return -2.0;')
needle='void main() {\n  vec2 uv = gl_FragCoord.xy / uRes;'
probe='''
  vec3 p=vec3((uv.x-.5)*24.0,mix(CB-.02,CT+.02,uv.y),sin(uv.x*17.0+uv.y*11.0)*3.0+uTime*.17);
  float detail=step(.5,fract(gl_FragCoord.x*.25));
  float value=density(p,detail),expected=referenceDensity(p,detail);
  gl_FragColor=vec4(max(value,0.0)!=expected?1.0:0.0,value>0.0?1.0:0.0,max(-value*.5,0.0),1.0);return;
'''
assert source.count(needle)==1
source=source.replace(needle,needle+probe)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    print(page.evaluate("""async source=>{
      const {SkyRenderer,buildSkyTarget}=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
      const result=[];
      for(const webgl2 of [false,true]){
        const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2}),gl=r.gl;r.setQuality('medium');r.resize(256,256);
        let tested=0,skipped=0,positive=0;
        for(const cover of [1,15,45,65,74.999,75,95,100])for(const time of [0,7]){
          const s=buildSkyTarget({t:Date.UTC(2026,5,21,12),lat:50,lon:0,yaw:0,hfov:1.9,physical:true,cond:'partlycloudy',cloud:cover});
          r.draw(s,{time,wind:time?[.5,-.4]:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,hfov:1.9,hMin:.015,hMax:1.115,front:-.1,par:[0,0],scenery:0,snap:true});
          const p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);
          for(let i=0;i<p.length;i+=4){if(p[i])throw Error('Zmiana gęstości '+[webgl2,cover,time,i/4]);if(p[i+1])positive++;if(p[i+2])skipped++;tested++}
          if(r.failed||gl.getError())throw Error('GL');
        }
        if(skipped<100||positive<100)throw Error('Brak pokrycia próbek '+[skipped,positive]);
        result.push({webgl2,tested,skipped,positive});r.dispose();
      }
      return result;
    }""",source))
    browser.close()
