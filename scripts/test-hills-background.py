"""Dalekie wzgórza rzeczywiście trafiają do obrazu przy azymucie zgłoszenia 203°."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from sky_glsl import expand_shaders
import json
root=Path(__file__).resolve().parents[1]
source=expand_shaders((root/'experimental/ha-cielo-lab.js').read_bytes()).decode()
needle='return mix(color,hz,min(.97,mist));'
assert source.count(needle)==1 and source.count('hillsBack(p)')==1
marked=source.replace(needle,'return far>3.0?vec3(1.,0.,0.):vec3(0.,1.,0.);')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    result=page.evaluate('''async ([plants,sky])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      await load(plants);globalThis.DWBPhysicalPlants=undefined;
      const rows=[];
      for(const webgl2 of [false,true]){
        const counts=[];
        for(const enabled of [false,true]){
          const {SkyRenderer,buildSkyTarget}=await load(enabled?sky:sky.replace('hillsBack(p)','0.0'));
          const c=document.createElement('canvas'),r=new SkyRenderer(c,{webgl2});r.setQuality('medium');r.resize(504,951);
          const s=buildSkyTarget({t:Date.UTC(2026,5,21,13),lat:52.23,lon:21.01,physical:true,cond:'sunny',hfov:1.1,yaw:203*Math.PI/180});
          r.draw(s,{time:2,wind:[0,0],hfov:1.1,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:2,snap:true,plants:false,flash:0,flashAz:0,bolt:0,boltSeed:0});
          const pixel=new Uint8Array(c.width*c.height*4);r.gl.readPixels(0,0,c.width,c.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,pixel);
          let far=0;for(let i=0;i<pixel.length;i+=4)if(pixel[i]>pixel[i+1]*2+30&&pixel[i]>pixel[i+2]*2+30)far++;
          if(r.gl.getError()||r.failed)throw Error('GL');counts.push(far);r.dispose();
        }
        if(counts[1]<counts[0]+300)throw Error('Brak dalszych wzgórz '+JSON.stringify(counts));
        rows.push({webgl2,withoutBackdrop:counts[0],withBackdrop:counts[1]});
      }
      return rows;
    }''',[(root/'experimental/dwb-plants.js').read_text(),marked])
    assert not errors,errors
    print(json.dumps(result));browser.close()
