"""Pomiar maski tarczy w pikselach i testy refrakcji w Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright

from sky_glsl import expand_shaders

source = expand_shaders((Path(__file__).resolve().parents[1] / 'experimental/ha-cielo-lab.js').read_bytes()).decode()
# Wyodrębnienie maski usuwa wpływ jasności, fazy, chmur i szumu.
source = source.replace('gl_FragColor = vec4(col, 1.0);',
                        'gl_FragColor = vec4(vec3(moonDisc(uv).a),1.0);')
source += '\nexport { lunarRefractionDeg, physicalMoon };'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page()
    print(page.evaluate("""async source => {
      const url = URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
      const {SkyRenderer,buildSkyTarget,physicalMoon,lunarRefractionDeg:f} = await import(url);
      if (Math.abs(f(0)-0.483)>0.001 || Math.abs(f(40.5)-0.0197)>0.001 ||
          f(-5)!==0 || f(90)!==0 || f(0,0)!==0 || f(0,1,30)>=f(0) ||
          Math.abs(f(0,.8)/f(0)-.8)>1e-6) throw Error('Refrakcja');
      let last = -4;
      for(let i=-300;i<=9000;i++){
        const apparent = i/100+f(i/100);
        if (!(apparent>last)) throw Error('Ciągłość '+i);
        last = apparent;
      }
      const r = new SkyRenderer(document.createElement('canvas'),{webgl2:false});
      r.setQuality('high');
      const gl = r.gl;
      const out = [];
      for(const [w,h] of [[960,540],[540,960],[640,640]]) {
        r.resize(w,h);
        const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
        for(const discScale of [1,3,6,12]) {
          const t = Date.UTC(2026,0,discScale);
          const s = buildSkyTarget({t,lat:0,lon:0,hfov:2,physical:true,discScale,cond:'clear-night'});
          const m = physicalMoon(t,0,0);
          const radius = Math.asin(1737.4/m.range);
          if (s.moonRadius!==radius || s.moonApparentDeg!==s.moonAltDeg+f(s.moonAltDeg))
            throw Error('Stan tarczy');
          s.moonDir = [Math.sin(.2),.565,Math.cos(.2)];
          r.draw(s,{time:0,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,
            hfov:2,hMin:.015,hMax:1.115,front:-.1,par:[0,0],scenery:0,snap:true});
          const pixels = new Uint8Array(W*H*4);
          gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          let l=W,b=H,u=-1,v=-1;
          for(let i=0;i<W*H;i++) if(pixels[4*i]>=128){
            const x=i%W,y=Math.floor(i/W);
            l=Math.min(l,x);u=Math.max(u,x);b=Math.min(b,y);v=Math.max(v,y);
          }
          const dx=u-l+1,dy=v-b+1,expected=2*H*discScale*Math.tan(radius)/1.1;
          if(gl.getError() || dx<=0 || dy<=0 || Math.abs(dx-dy)>1 ||
             Math.abs(dx-expected)>1.1 || Math.abs(dy-expected)>1.1 ||
             Math.abs((l+u+1)/2-.6*W)>1 || Math.abs((b+v+1)/2-.5*H)>1)
            throw Error(JSON.stringify({W,H,dx,dy,expected,l,b,u,v}));
          out.push([W,H,discScale,dx,dy]);
        }
      }
      r.dispose();
      return out;
    }""",source))
    browser.close()
