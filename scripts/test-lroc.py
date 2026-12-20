"""Obrót mapy w WebGL przy stałym oświetleniu tarczy."""
import base64
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from sky_glsl import expand_shaders

source = expand_shaders((Path(__file__).resolve().parents[1] / 'experimental/ha-cielo-lab.js').read_bytes()).decode()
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
      const full = canvas.toDataURL();
      const b = draw(Math.PI);
      const error = a.reduce((sum,v,i)=>sum+Math.abs(v-b[b.length-1-i]),0)/a.length;
      // Mare Crisium na północnym wschodzie i jasne wyżyny południowe.
      if(error>1 || a[158*256+213]+20>=a[70*256+150]) throw Error('Orientacja '+error);
      s.moonFrac = .5;
      s.moonLightAngle = 0;
      draw(0);
      const quarter = canvas.toDataURL();
      // Przekrój okolic Tycho. Czerwony: niskie Słońce na wschodzie,
      // zielony: wyższe, niebieski: niskie po przeciwnej stronie.
      const probe = source.replace("gl_FragColor = vec4(disc.rgb*disc.a,1.0);", `
        vec2 point = vec2(uv.x,189.5/256.0);
        gl_FragColor = vec4(lunarTerrain(point,vec2(1.,0.),.05,.73).y,
          lunarTerrain(point,vec2(.975,0.),.22,.73).y,
          lunarTerrain(point,vec2(-1.,0.),.05,.73).y,1.);`);
      const mod = await import(URL.createObjectURL(new Blob([probe],{type:'text/javascript'})));
      const check = new mod.SkyRenderer(document.createElement('canvas'));
      check.setQuality('medium');
      check.resize(512,512);
      check.draw(s,{time:0,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,
          hfov:2,hMin:0,hMax:1,front:-.1,par:[0,0],scenery:0,snap:true});
      const row = new Uint8Array(256*4);
      const gl2 = check.gl;
      gl2.readPixels(0,128,256,1,gl2.RGBA,gl2.UNSIGNED_BYTE,row);
      const profile = Array.from({length:7},(_,i)=>Array.from(row.slice((112+i)*4,(112+i)*4+3)));
      if(gl2.getError() || profile[3][0]>20 || profile[3][1]<235 ||
         !profile.some(([east,high,west])=>Math.abs(east-west)>200))
        throw Error('Cień Tycho '+JSON.stringify(profile));
      check.dispose();
      r.dispose();
      return [full,quarter];
    }""",source)
    if len(sys.argv)>1:
        for path, data in zip(sys.argv[1:], png):
            Path(path).write_bytes(base64.b64decode(data.split(',')[1]))
    browser.close()
    print('Obrót i kontrast mapy OK')
