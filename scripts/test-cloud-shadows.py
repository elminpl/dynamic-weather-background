"""Wspólne pole chmur: transmisja, ruch, kamera, wysokość i dokładniejsza referencja."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page();errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:print(m.text) if m.type in ['warning','error'] else None)
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    rows=page.evaluate('''async ([plants,sky])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      await load(plants);globalThis.DWBPhysicalPlants=undefined;
      const {SkyRenderer,buildSkyTarget,SKY_PRECISION,SKY_COMMON}=await load(sky+'\\nexport {SKY_PRECISION,SKY_COMMON};');
      const rows=[];
      for(const webgl2 of [false,true])for(const quality of webgl2?['medium','high','cinema']:['medium','high']){
        const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2}),gl=r.gl;
        let source;
        const original=r._program.bind(r);r._program=(vs,fs)=>{if(fs.includes('#define SHADOW_STEPS'))source=[vs,fs];return original(vs,fs)};
        if(quality==='cinema')r.cinemaOK=!!gl.getExtension('EXT_color_buffer_float');
        r.setQuality(quality);r.resize(240,160);
        const state=(yaw=0,cond='partlycloudy')=>buildSkyTarget({t:Date.UTC(2026,5,21,13),lat:52.23,lon:21.01,physical:true,cond,cloud:47,hfov:1.9,yaw});
        const s=state(),v={time:2,wind:[0,0],hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:2,snap:true,plants:false,flash:0,flashAz:0,bolt:0,boltSeed:0};
        r.draw(s,v);const shadow=r.cloudShadow;
        if(r.failed||!shadow?.program||!shadow.ready||shadow.enabled<.99||shadow.draws!==1||gl.getError())throw Error('Mapa chmur '+quality);
        function map(){
          gl.bindFramebuffer(gl.FRAMEBUFFER,shadow.fbo);const p=new Uint8Array(512*256*4);gl.readPixels(0,0,512,256,gl.RGBA,gl.UNSIGNED_BYTE,p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return p;
        }
        const base=map();let min=255,max=0;
        for(let i=0;i<base.length;i+=4){min=Math.min(min,base[i]);max=Math.max(max,base[i])}
        if(min>230||max<250)throw Error('Brak plam światła '+[quality,min,max]);
        r.draw(s,v);if(shadow.draws!==1)throw Error('Przeliczanie pauzy');
        r.draw(state(1.4),v);if(shadow.draws!==1||map().some((x,i)=>x!==base[i]))throw Error('Mapa zależy od kamery');
        // Gęstsza referencja w sześciu częściowo zacienionych punktach obu kaskad.
        const points=[];
        for(const tile of [0,1])for(const target of [64,128,220]){
          let best=-1,error=1e9;
          for(let y=8;y<248;y++)for(let x=tile*256+8;x<tile*256+248;x++){
            const i=(y*512+x)*4,e=Math.abs(base[i]-target);if(e<error){best=i;error=e}
          }
          if(!points.includes(best))points.push(best);
        }
        const normal=shadow.program,reference=original(source[0],source[1].replace('#define SHADOW_STEPS 32','#define SHADOW_STEPS 256'));
        if(!reference)throw Error('Referencja transmisji');
        shadow.program=reference;let integrationError=0;
        gl.enable(gl.SCISSOR_TEST);
        for(const i of points){
          const pixel=i/4,x=pixel%512,y=Math.floor(pixel/512);gl.scissor(x,y,1,1);shadow.key=null;shadow.update(s,v);
          const p=new Uint8Array(4);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
          integrationError=Math.max(integrationError,Math.abs(p[0]-base[i])/255,Math.abs(p[1]-base[i+1])/255);
        }
        gl.disable(gl.SCISSOR_TEST);gl.deleteProgram(reference.prog);shadow.program=normal;shadow.key=null;shadow.update(s,v);
        if(integrationError>.075)throw Error('Niedokładna integracja '+[quality,integrationError]);
        const fixed=map();const moved={...v,wind:[.21,-.13]};shadow.update(s,moved);const wind=map();
        const difference=(a,b)=>{let n=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])n++;return n};
        const windChanged=difference(fixed,wind);if(windChanged<500)throw Error('Brak ruchu z wiatrem');
        shadow.update(s,{...moved,time:42});const evolved=map(),timeChanged=difference(wind,evolved);
        if(timeChanged<100)throw Error('Brak ewolucji');
        shadow.key=null;shadow.update(state(1.4),{...moved,time:42});const rotated=map();
        if(difference(evolved,rotated)>4)throw Error('Inne pole po obrocie kamery');
        // Punkty na jednym promieniu do światła mają tę samą transmisję poniżej chmur.
        const helper=original('attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}',shadow.extend(SKY_PRECISION+SKY_COMMON)+
          'uniform vec3 uPoint;void main(){gl_FragColor=vec4(vec3(movingCloudShadow(uPoint)),1.);}');
        if(!helper)throw Error('Próbkowanie cienia');
        function probe(p){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,1,1);gl.useProgram(helper.prog);r._bindQuad();shadow.bind(helper.u);gl.uniform3fv(helper.u.uPoint,p);gl.drawArrays(gl.TRIANGLES,0,3);const out=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,out);return out[0]/255}
        const p=[.2,shadow.eye+.01,-.4],ray=shadow.sun;
        const low=probe(p),along=probe(p.map((x,i)=>x+ray[i]*.08));
        if(Math.abs(low-along)>1/255+.00001)throw Error('Niezgodna projekcja wysokości');
        const inside=p.map((x,i)=>x+ray[i]*(1.95/ray[1]));if(probe(inside)+1/255<low)throw Error('Transmisja rośnie w dół chmury');
        const above=p.map((x,i)=>x+ray[i]*(10/ray[1]));if(probe(above)<.996)throw Error('Cień nad chmurami');
        r.draw(s,v);const mapDraws=shadow.draws,eye=shadow.eye;r.draw(s,{...v,scenery:1});
        if(r.failed||gl.getError()||shadow.eye!==eye||shadow.draws!==mapDraws)throw Error('Starszy dodatni kod krajobrazu');
        shadow.update({...s,cover:.005},v);const thin=map();
        for(let i=0;i<thin.length;i+=4)if(thin[i]!==255||thin[i+1]!==255)throw Error('Cień nieobecnej warstwy niskiej');
        shadow.update(state(0,'sunny'),v);if(shadow.enabled!==0||probe(p)!==1)throw Error('Cień przy bezchmurnym niebie');
        shadow.update({...s,lightDir:[1,-.1,0]},v);if(shadow.enabled!==0||probe(p)!==1)throw Error('Cień przy świetle pod horyzontem');
        const texture=shadow.texture,fbo=shadow.fbo;gl.deleteProgram(helper.prog);
        if(quality==='medium'){
          const night=buildSkyTarget({t:Date.UTC(2026,1,1,0),lat:52.23,lon:21.01,physical:true,cond:'partlycloudy',cloud:47,hfov:1.9,yaw:0});
          r.draw(night,v);if(!shadow.ready||shadow.enabled<=0||night.night<.9||gl.getError())throw Error('Cienie w świetle Księżyca');
          r.draw(s,v);const before=map(),ext=gl.getExtension('WEBGL_lose_context');
          const event=name=>new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error(name)),15000);canvas.addEventListener(name,()=>{clearTimeout(timeout);resolve()},{once:true})});
          const lost=event('webglcontextlost');ext.loseContext();await lost;
          const restored=event('webglcontextrestored');setTimeout(()=>ext.restoreContext(),50);await restored;
          r.draw(s,v);
          if(r.cloudShadow===shadow||!r.cloudShadow.ready||r.cloudShadow.texture===texture)throw Error('Nieodtworzony cień chmur');
          gl.bindFramebuffer(gl.FRAMEBUFFER,r.cloudShadow.fbo);const after=new Uint8Array(before.length);gl.readPixels(0,0,512,256,gl.RGBA,gl.UNSIGNED_BYTE,after);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
          if(before.some((x,i)=>Math.abs(x-after[i])>1))throw Error('Niezgodna mapa po odtworzeniu');
        }
        r.dispose();
        if(r.cloudShadow.texture||r.cloudShadow.fbo||r.cloudShadow.program||gl.isTexture(texture)||gl.isFramebuffer(fbo))throw Error('Wyciek mapy');
        rows.push({webgl2,quality,min:min/255,max:max/255,integrationError,windChanged,timeChanged});
      }
      return rows;
    }''',[(root/'experimental/dwb-plants.js').read_text(),(root/'experimental/ha-cielo-lab.js').read_text()])
    assert not errors,errors
    print(json.dumps(rows));browser.close()
