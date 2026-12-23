"""Górskie modele, materiały/cienie i przełączanie świata bez restartu nieba."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,base64,argparse
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--capture',type=Path);a=p.parse_args()
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    result=page.evaluate('''async ([plants,sky])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      await load(plants);const {SkyRenderer,buildSkyTarget}=await load(sky);const rows=[];let capture;
      for(const webgl2 of [false,true]){
        const c=document.createElement('canvas'),r=new SkyRenderer(c,{webgl2}),gl=r.gl;
        r.setQuality(webgl2?'high':'medium');r.resize(320,200);
        const v={time:2,wind:[0,0],hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:1,snap:true,plants:false,flash:0,flashAz:0,bolt:0,boltSeed:0};
        const state=(yaw,night=false,hfov=1.9)=>buildSkyTarget({t:Date.UTC(2026,5,21,night?0:13),lat:52.23,lon:21.01,yaw:yaw*Math.PI/180,hfov,physical:true,cond:night?'clear-night':'partlycloudy',cloud:47});
        const pixels=()=>{const out=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,out);if(gl.getError()||r.failed)throw Error('GL');return out};
        for(const yaw of [0,203]){
          const s=state(yaw);r.draw(s,v);const base=pixels(),model=r.plants;
          if(!model.mountain||model.population.trees<1000||model.population.grass<1000||!r.ground.canopyReady)throw Error('Brak górskiej roślinności');
          if(Math.abs(model.eye-(r.dem(0,0)+.0022))>1e-10||r.cloudShadow.eye!==model.eye)throw Error('Niezgodne oko/cienie chmur');
          if(!(r.ground.canopyOrigin>.5&&r.ground.canopySpan>=.5))throw Error('Wysokość mapy koron');
          r.draw(s,{...v,plants:true});const withModels=pixels();let changed=0;
          for(let i=0;i<base.length;i+=4)if(base[i]!==withModels[i]||base[i+1]!==withModels[i+1]||base[i+2]!==withModels[i+2])changed++;
          if(changed<100||r.plants!==model)throw Error('Modele nie zmieniają sceny');
          rows.push({webgl2,yaw,changed,eye:model.eye,origin:r.ground.canopyOrigin,span:r.ground.canopySpan,population:model.population,hidden:model.meshes.map(m=>m.hidden.reduce((n,x)=>n+(x>0),0))});
          if(webgl2&&yaw===203){let raw='';for(const val of withModels)raw+=String.fromCharCode(val);capture={width:c.width,height:c.height,raw:btoa(raw)}}
        }
        const context=r.gl,program=r.program,canopy=r.ground.textures[2],shadow=r.cloudShadow.texture;
        for(const scenery of [2,1,2,1]){
          const old=r.plants,buffers=old.buffers.slice();r.draw(state(137),{...v,scenery});pixels();
          if(r.gl!==context||r.program!==program||r.ground.textures[2]!==canopy||r.cloudShadow.texture!==shadow)throw Error('Restart tła przy przełączeniu krajobrazu');
          if(r.plants===old||old.program||old.buffers.length||buffers.some(b=>gl.isBuffer(b)))throw Error('Nie zwolniono starej geometrii');
          if(r.plants.mountain!==(scenery===1))throw Error('Niewłaściwe pole modeli');
          if(scenery===2&&r.ground.canopyOrigin!==0)throw Error('Stary offset gór w polu wzgórz');
        }
        // A/B w kierunku rzeczywiście kwalifikowanej korony, z buforem pionowym.
        const model=r.plants,saved=model.meshes.map(m=>m.hidden.slice());let yaw;
        for(const mesh of model.meshes){const i=mesh.hidden.findIndex(x=>x>0);if(i>=0){yaw=Math.atan2(mesh.all[i*8],mesh.all[i*8+2])*180/Math.PI;break}}
        if(yaw===undefined)throw Error('Brak przypadku zasłonięcia gór');
        r.resize(360,640);const target=state(yaw,false,1.1),view={...v,hfov:1.1,plants:true};r.draw(target,{...view,plants:false});
        const layer=enabled=>{
          for(let i=0;i<saved.length;i++)if(enabled)model.meshes[i].hidden.set(saved[i]);else model.meshes[i].hidden.fill(0);
          model.viewKey=null;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,c.width,c.height);gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.DEPTH_TEST);gl.clearColor(.07,.11,.13,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);model.draw(target,view);
          return {pixels:pixels(),visible:model.meshes.reduce((n,m)=>n+m.n,0)};
        };
        const all=layer(false),filtered=layer(true);let diff=0;for(let i=0;i<all.pixels.length;i++)diff+=all.pixels[i]!==filtered.pixels[i];
        if(diff||filtered.visible>=all.visible)throw Error('Niesłuszna selekcja gór '+diff);
        rows.push({webgl2,occlusionYaw:yaw,diff,before:all.visible,after:filtered.visible});
        if(webgl2){
          r.cinemaOK=!!gl.getExtension('EXT_color_buffer_float');r.setQuality('cinema');if(r.quality!=='cinema')throw Error('Cinema');
          r.draw(state(203,true),{...v,plants:true});pixels();if(!r.plants.mountain)throw Error('Noc/Cinema');
        }
        r.dispose();
      }
      return {rows,capture};
    }''',[(root/'experimental/dwb-plants.js').read_text(),(root/'experimental/ha-cielo-lab.js').read_text()])
    assert not errors,errors
    print(json.dumps(result['rows']));browser.close()
if a.capture:
    from PIL import Image
    c=result['capture'];im=Image.frombytes('RGBA',(c['width'],c['height']),base64.b64decode(c['raw']));im.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(a.capture)
