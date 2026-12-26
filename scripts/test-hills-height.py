"""CPU użyte do posadzenia drzew odpowiada rzeczywistemu polu wysokości GPU."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from sky_glsl import expand_shaders
root=Path(__file__).resolve().parents[1]
source=expand_shaders((root/'experimental/ha-cielo-lab.js').read_bytes()).decode()
needle='void main() {\n  vec2 uv = gl_FragCoord.xy / uRes;'
assert source.count(needle)==1
source=source.replace(needle,needle+'''
  float height=landHeight((uv-.5)*uHeightSpan,0.0,0.0);
  vec3 enc=fract(height*vec3(1.0,255.0,65025.0));
  enc-=enc.yzz*vec3(1.0/255.0,1.0/255.0,0.0);
  gl_FragColor=vec4(enc,1.0);return;
''')
source=source.replace('uniform vec2 uRes;','uniform float uHeightSpan;uniform vec2 uRes;')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    result=page.evaluate('''async ([plants,sky])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      const {hillsHeight}=await load(plants);globalThis.DWBPhysicalPlants=undefined;
      const {SkyRenderer,buildSkyTarget}=await load(sky);const results=[];
      for(const webgl2 of [false,true])for(const span of [3.2,16]){
        const c=document.createElement('canvas'),r=new SkyRenderer(c,{webgl2});r.setQuality('medium');r.resize(128,128);r.gl.useProgram(r.program);r.gl.uniform1f(r.u.uHeightSpan,span);
        r.draw(buildSkyTarget({physical:true,cond:'sunny',t:Date.UTC(2026,5,21,12),lat:50,lon:0,hfov:1.9}),{time:0,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:2,snap:true});
        const p=new Uint8Array(c.width*c.height*4);r.gl.readPixels(0,0,c.width,c.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,p);
        let max=0;
        for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
          const i=(y*c.width+x)*4,h=p[i]/255+p[i+1]/65025+p[i+2]/16581375;
          max=Math.max(max,Math.abs(h-hillsHeight(r.landNoise,((x+.5)/c.width-.5)*span,((y+.5)/c.height-.5)*span)));
        }
        if(max>.0003||r.gl.getError())throw Error('Wysokość CPU/GPU '+max);
        results.push({webgl2,span,maxErrorMetres:max*1000});r.dispose();
      }
      return results;
    }''',[(root/'experimental/dwb-plants.js').read_text(),source])
    print(result);browser.close()
