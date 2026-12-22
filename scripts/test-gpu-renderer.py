"""Timer na prawdziwym WebGL: kolejność przebiegów, identyczny obraz, brak fikcyjnych czasów."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    print(page.evaluate("""async ([sky,ui])=>{
      const load=src=>import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
      const {SkyRenderer,buildSkyTarget}=await load(sky),{GpuTiming}=await load(ui),result=[];
      for(const webgl2 of [false,true]){
        const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2}),gl=r.gl,timer=new GpuTiming(gl);
        if(webgl2)r.cinemaOK=!!gl.getExtension('EXT_color_buffer_float');
        for(const tier of webgl2?['high','cinema']:['high']){
          r.setQuality(tier);r.resize(64,48);
          if(r.quality!==tier)throw Error('Profil '+tier);
          const s=buildSkyTarget({t:Date.UTC(2026,5,21,12),lat:50,lon:0,yaw:0,hfov:1.9,physical:true,cond:'partlycloudy',cloud:65});
          const v={time:1,wind:[.5,-.4],flash:0,flashAz:0,bolt:0,boltSeed:0,hfov:1.9,hMin:.015,hMax:1.115,front:-.1,par:[0,0],scenery:0,snap:true};
          const pixels=()=>{const p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);return p};
          const draw=gpu=>{r._frameNo=0;r._reset=true;r.draw(s,{...v,gpu})};
          draw();const before=pixels(),events=[];
          timer.sample(r,0);
          draw({begin:name=>{events.push(name);timer.begin(name)},end:()=>{events.push('end');timer.end()}});
          gl.flush();
          const after=pixels();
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
    }""",[(root/'experimental/ha-cielo-lab.js').read_text(),(root/'experimental/ha-lab-ui.js').read_text()]))
    browser.close()
