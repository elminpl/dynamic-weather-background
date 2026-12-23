"""Timer na prawdziwym WebGL: kolejność przebiegów, identyczny obraz, brak fikcyjnych czasów."""
from pathlib import Path
import argparse
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--cloud-shadows',action='store_true');args=parser.parse_args()
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    print(page.evaluate("""async ([sky,ui,plants])=>{
      const load=src=>import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
      if(plants){await load(plants);globalThis.DWBPhysicalPlants=undefined}
      const {SkyRenderer,buildSkyTarget}=await load(sky),{GpuTiming}=await load(ui),result=[];
      for(const webgl2 of [false,true]){
        const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2}),gl=r.gl,timer=new GpuTiming(gl);
        const update=plants?r.cloudShadow.update.bind(r.cloudShadow):null;
        if(webgl2)r.cinemaOK=!!gl.getExtension('EXT_color_buffer_float');
        for(const tier of webgl2?['high','cinema']:['high']){
          r.setQuality(tier);r.resize(64,48);
          if(r.quality!==tier)throw Error('Profil '+tier);
          const s=buildSkyTarget({t:Date.UTC(2026,5,21,12),lat:50,lon:0,yaw:0,hfov:1.9,physical:true,cond:'partlycloudy',cloud:65});
          const v={time:1,wind:[.5,-.4],flash:0,flashAz:0,bolt:0,boltSeed:0,hfov:1.9,hMin:plants ? .4 : .015,hMax:plants ? 1.5 : 1.115,front:-.1,par:[0,0],scenery:plants?2:0,snap:true};
          const pixels=()=>{const p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);return p};
          let active=null,checking=false;
          if(plants){r.cloudShadow.update=(s,v)=>{if(checking&&active!=='sky')throw Error('Mapa poza pomiarem GPU');return update(s,v)}}
          const map=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,r.cloudShadow.fbo);const p=new Uint8Array(512*256*4);gl.readPixels(0,0,512,256,gl.RGBA,gl.UNSIGNED_BYTE,p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return p};
          const mapStart=plants?r.cloudShadow.draws:0;
          const draw=gpu=>{r._frameNo=0;r._reset=true;if(plants)r.cloudShadow.key=null;r.draw(s,{...v,gpu})};
          draw();const before=pixels(),beforeMap=plants?map():null,events=[];
          timer.sample(r,0);
          checking=true;draw({begin:name=>{active=name;events.push(name);timer.begin(name)},end:()=>{events.push('end');timer.end();active=null}});
          if(plants&&(!r.cloudShadow.ready||r.cloudShadow.draws<mapStart+2))throw Error('Mapa pominięta przez test');
          gl.flush();
          const after=pixels();
          if(plants){const afterMap=map();if(beforeMap.some((n,i)=>n!==afterMap[i]))throw Error('Zmiana mapy przez timer '+tier)}
          if(before.some((n,i)=>n!==after[i]))throw Error('Zmiana obrazu przez timer '+tier);
          const expected=tier==='cinema'?['clouds','end','sky','end']:['sky','end'];
          if(JSON.stringify(events)!==JSON.stringify(expected))throw Error('Kolejność '+events);
          for(let i=0;i<100&&timer.queue.length;i++){await new Promise(resolve=>setTimeout(resolve,10));timer.poll()}
          if(timer.api){
            if(!timer.values.sky?.length||(tier==='cinema'&&!timer.values.clouds?.length))throw Error('Brak wyniku dostępnego timera '+timer.report());
          }else if(Object.keys(timer.values).length||!timer.report().includes('brak rozszerzenia'))throw Error('Fikcyjny czas');
          if(gl.getError()||r.failed)throw Error('GL');
          result.push({webgl2,tier,events,report:timer.report()});
        }
        timer.dispose();r.dispose();
      }
      return result;
    }""",[(root/'experimental/ha-cielo-lab.js').read_text(),(root/'experimental/ha-lab-ui.js').read_text(),(root/'experimental/dwb-plants.js').read_text() if args.cloud_shadows else None]))
    browser.close()
