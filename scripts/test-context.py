"""Start inline, odzyskanie zasobów i zgodnej klatki po utracie WebGL."""
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

bundle = (Path(__file__).resolve().parents[1]/'experimental/ha-cielo-lab.js').read_bytes()
url = 'data:text/javascript;base64,' + base64.b64encode(bundle).decode('ascii')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    print(page.evaluate("""async ([url,plants]) => {
      await import(plants);
      const {SkyRenderer, buildSkyTarget} = await import(url);
      if (!customElements.get('dwb-cielo-lab')) throw Error('Brak rejestracji karty');
      const s = buildSkyTarget({t:Date.UTC(2026,0,15),lat:0,lon:0,hfov:2,
        physical:true,cond:'clear-night',windMs:0,bearing:270});
      const result = [];
      for (const webgl2 of [false,true]) {
        const canvas = document.createElement('canvas');
        const r = new SkyRenderer(canvas,{webgl2});
        const gl = r.gl;
        if (!!r.gl2 !== webgl2) throw Error('Nieoczekiwany kontekst');
        const ext = gl.getExtension('WEBGL_lose_context');
        if (!ext) throw Error('Brak WEBGL_lose_context');
        function frame() {
          r.resize(480,270);
          r.draw(s,{time:0,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,
            hfov:2,hMin:-.145,hMax:.94,front:-.096,par:[0,0],scenery:2,snap:true});
          const data = new Uint8Array(canvas.width*canvas.height*4);
          gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
          if (gl.getError() || r.failed || r.lost || r.quality!=='medium' || new Set(data).size<10)
            throw Error('Nieprawidłowa klatka');
          return data;
        }
        function event(name) {
          return new Promise((resolve,reject)=>{
            const id = setTimeout(()=>reject(Error(name)),10000);
            canvas.addEventListener(name,()=>{clearTimeout(id); resolve()}, {once:true});
          });
        }
        r.setQuality('medium');
        const before = frame();
        const grove=r.plants,ground=r.ground,cloudShadow=r.cloudShadow;if(!grove?.program||ground?.textures.length!==3)throw Error('Brak roślinności/materiałów przed utratą');
        const lost = event('webglcontextlost');
        ext.loseContext();
        await lost;
        if (!r.lost) throw Error('Brak reakcji na utratę kontekstu');
        const restored = event('webglcontextrestored');
        setTimeout(()=>ext.restoreContext(),50);
        await restored;
        const after = frame();
        if(!r.plants?.program||r.plants===grove)throw Error('Nieodtworzona roślinność');
        if(r.cloudShadow===cloudShadow||!r.cloudShadow.program||r.ground===ground||r.ground?.textures.length!==3)throw Error('Nieodtworzone materiały');
        let differences=0;
        if(before.length!==after.length)throw Error('Zmiana rozmiaru');
        for(let i=0;i<before.length;i++)if(before[i]!==after[i]){
          differences++;
          // Mipmapy/filtracja normalnych mogą zaokrąglić kanał o 1/255.
          // Nie dopuszczamy zmiany alfy, nieba ani większej różnicy.
          if(i%4===3||i>=before.length*.45||Math.abs(before[i]-after[i])>1)
            throw Error('Niezgodny obraz po odtworzeniu '+[i,before[i],after[i],before.length]);
        }
        if(differences>before.length*.001)throw Error('Niestabilne materiały');
        result.push({context:webgl2?'WebGL2':'WebGL1',differences});
        const textures=[...r.ground.textures],cloudMap=r.cloudShadow.texture,cloudFbo=r.cloudShadow.fbo;r.dispose();
        if(r.cloudShadow.texture||r.cloudShadow.fbo||r.cloudShadow.program||gl.isTexture(cloudMap)||gl.isFramebuffer(cloudFbo))throw Error('Niezwolniona mapa chmur');
        if(r.ground.textures.length||textures.some(t=>gl.isTexture(t)))throw Error('Niezwolnione tekstury');
      }
      return result;
    }""",[url,'data:text/javascript;base64,'+base64.b64encode((Path(__file__).resolve().parents[1]/'experimental/dwb-plants.js').read_bytes()).decode()]))
    browser.close()
    if errors:
        raise RuntimeError(errors)
