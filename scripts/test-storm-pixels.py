"""Rzeczywiste piksele błysku i kanału w WebGL1/2, Cinema i Classic."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    print(page.evaluate("""async sources=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      const {SkyRenderer,buildSkyTarget,stormPulse}=await load(sources[0]);
      const {SkyRenderer:Classic,deriveScene,normalizeConfig,quality,stormFlash}=await load(sources[1]);
      const results=[];
      const s=buildSkyTarget({t:Date.UTC(2026,5,21,0),lat:50,lon:0,yaw:0,hfov:1.9,physical:true,cond:'lightning-rainy'});
      const carrier={t:0};stormPulse(carrier,s,1.9,true);carrier.t=1.2;
      const random=Math.random;Math.random=()=>.5;const pulse=stormPulse(carrier,s,1.9,true);Math.random=random;
      if(!(pulse.bolt>0&&pulse.flash>0))throw Error('Brak impulsu');
      for(const webgl2 of [false,true]){
        const c=document.createElement('canvas'),r=new SkyRenderer(c,{webgl2}),gl=r.gl;
        if(webgl2)r.cinemaOK=!!gl.getExtension('EXT_color_buffer_float');
        for(const tier of webgl2?['medium','cinema']:['medium']){
          r.setQuality(tier);r.resize(192,120);
          for(const hour of [0,12]){
          const target=buildSkyTarget({t:Date.UTC(2026,5,21,hour),lat:50,lon:0,yaw:0,hfov:1.9,physical:true,cond:'lightning-rainy'});
          const pixels=flash=>{
            r._frameNo=0;r._reset=true;
            r.draw(target,{time:1,wind:[0,0],...flash,hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:2,snap:true});
            const p=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,p);return p;
          };
          const dark=pixels({flash:0,flashAz:0,bolt:0,boltSeed:0}),light=pixels(pulse);
          let brighter=0;for(let i=0;i<light.length;i+=4)if(light[i]+light[i+1]+light[i+2]>dark[i]+dark[i+1]+dark[i+2]+10)brighter++;
          if(brighter<50||gl.getError()||r.failed)throw Error('Niewidoczna burza '+[webgl2,tier,brighter]);
          results.push({webgl2,tier,hour,brighter});
          }
        }
        r.dispose();
      }
      const c=document.createElement('canvas'),r=new Classic(c);r.resize(384,240,1);
      const config=normalizeConfig({entity:'weather.test',preview_weather:'lightning-rainy',preview_time:'night',preview_cloud_coverage:100,animation:'auto',performance:'balanced',lightning:true});
      const q=quality(config,false,false),ctx=c.getContext('2d');
      let t=0,best=0;
      for(let v=0;v<14;v+=.01){const x=stormFlash(v,config.lightning_interval).strength;if(x>best){best=x;t=v}}
      const draw=enabled=>{const cfg={...config,lightning:enabled};r.draw(deriveScene(cfg,{}),cfg,q,t);return ctx.getImageData(0,0,c.width,c.height).data};
      const dark=draw(false),light=draw(true);let brighter=0;
      for(let i=0;i<light.length;i+=4)if(light[i]+light[i+1]+light[i+2]>dark[i]+dark[i+1]+dark[i+2]+10)brighter++;
      if(brighter<50)throw Error('Classic niewidoczny '+brighter);
      results.push({engine:'classic',brighter});return results;
    }""",[(root/'experimental/ha-cielo-lab.js').read_text(),(root/'experimental/ha-lab-ui.js').read_text()]))
    browser.close()
