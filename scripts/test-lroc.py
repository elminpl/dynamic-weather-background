"""Obrót mapy w WebGL przy stałym oświetleniu tarczy."""
import base64
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

source = (Path(__file__).resolve().parents[1] / 'experimental/ha-cielo-lab.js').read_text()
source = source.replace('gl_FragColor = vec4(col, 1.0);',
                        'vec4 disc = moonDisc(uv); gl_FragColor = vec4(disc.rgb*disc.a,1.0);')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page()
    png = page.evaluate("""async source => {
      const url = URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
      const {SkyRenderer,buildSkyTarget} = await import(url);
      const canvas = document.createElement('canvas');
      const r = new SkyRenderer(canvas);
      r.setQuality('medium');
      r.resize(512,512);
      const gl = r.gl;
      const s = buildSkyTarget({t:Date.UTC(2026,0,1),lat:0,lon:0,hfov:2,
        physical:true,cond:'clear-night'});
      Object.assign(s,{moonDir:[0,.5,1],moonRadius:Math.atan(.4/6),discScale:6,
        moonLat:0,moonLon:0,moonFrac:1,moonPole:0});
      function draw(angle){
        s.moonPole = angle;
        r.draw(s,{time:0,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,
          hfov:2,hMin:0,hMax:1,front:-.1,par:[0,0],scenery:0,snap:true});
        const data = new Uint8Array(256*256*4);
        gl.readPixels(0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,data);
        if(gl.getError() || r.failed) throw Error('WebGL');
        return data.filter((v,i)=>i%4===0);
      }
      const a = draw(0);
      const preview = canvas.toDataURL();
      const b = draw(Math.PI);
      const error = a.reduce((sum,v,i)=>sum+Math.abs(v-b[b.length-1-i]),0)/a.length;
      // Mare Crisium na północnym wschodzie i jasne wyżyny południowe.
      if(error>1 || a[158*256+213]+20>=a[70*256+150]) throw Error('Orientacja '+error);
      r.dispose();
      return preview;
    }""",source)
    if len(sys.argv)>1:
        Path(sys.argv[1]).write_bytes(base64.b64decode(png.split(',')[1]))
    browser.close()
    print('Obrót i kontrast mapy OK')
