"""Kontrolowany zegar karty oraz rzeczywiste zakończenia GPU na SwiftShaderze."""
from pathlib import Path
from playwright.sync_api import sync_playwright

source = (Path(__file__).resolve().parents[1]/'experimental/ha-cielo-lab.js').read_text()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':1080,'height':1920},device_scale_factor=2)
    page.set_content('<hui-view></hui-view>')
    print(page.evaluate("""async src=>{
      const {SkyPacing,SkyRenderer,buildSkyTarget}=await import(URL.createObjectURL(new Blob(
        [src+'\\nexport {SkyPacing}'],{type:'text/javascript'})));
      const check=(v,k)=>{if(!v)throw Error(k)};
      for(const hz of [60,90,120]){
        const p=new SkyPacing('p30',true);
        let count=0;
        for(let i=0;i<hz*10;i++)if(p.due(i*1000/hz))count++;
        check(count===150,'dryf '+hz+' '+count);
      }
      const jitter=new SkyPacing('auto',false);
      jitter.sample(0,false);
      for(let i=1;i<=60;i++)jitter.sample(i*34,i%7===0);
      check(jitter.stats.includes('P95 68 ms')&&jitter.level===3,'pojedyncze okno');
      for(let i=61;i<=120;i++)jitter.sample(i*34,i%7===0);
      check(jitter.level===2,'regularne przerwy GPU');
      const slow=new SkyPacing('auto',false);
      slow.sample(0,false);slow.sample(2100,false);
      check(slow.level===2,'bardzo wolne GPU');
      const desktop=new SkyPacing('auto',false);
      const canvas=document.createElement('canvas');
      const target={canvas,quality:'high'};
      const dimensions=()=>{
        target.quality=desktop.budget.tier;
        SkyRenderer.prototype.resize.call(target,1956,1166,desktop.budget);
        return [canvas.width,canvas.height];
      };
      const initial=dimensions();
      check(initial[0]>=1956,'desktop start');
      for(let i=0;i<=180;i++)desktop.sample(i*1000/30,i%20===1);
      check(desktop.level===3,'krótkie zajęcie GPU');
      for(let t=6100;t<27000;t+=100)desktop.sample(t,true);
      const floor=dimensions();
      check(desktop.level===0&&floor[0]>=1090&&target.quality==='low','dolna granica');
      const p=new SkyPacing('auto',true);
      check(p.level===2,'start');
      for(let t=0;t<=2100;t+=100)p.sample(t,false);
      check(p.level===1,'wolne klatki');
      for(let i=1;i<=360;i++)p.sample(2100+i*1000/15,false);
      check(p.level===1,'blokada awansu');
      for(let i=361;i<=510&&p.level===1;i++)p.sample(2100+i*1000/15,false);
      check(p.level===2,'powrót');
      const card=document.createElement('dwb-cielo-lab');
      card.setConfig({entity:'weather.test',background:true});
      card.hass={config:{latitude:50,longitude:0,time_zone:'UTC'},states:{}};
      document.querySelector('hui-view').append(card);
      function tick(t){cancelAnimationFrame(card.raf);card.tick(t)}
      check(card.$('quality').value==='auto','Auto');
      card.$('quality').value='p30';
      tick(100);
      const r=card.renderer;
      check(r.software&&!card.moving&&r.quality==='lite','statyczny fallback');
      const start=r.canvas.width*r.canvas.height;
      check(start<=148000,'limit');
      r.software=false;
      let frames=0,busy=true;
      r.pending=()=>busy;
      r.draw=()=>frames++;
      for(let i=0;i<140;i++)tick(200+i*1000/60);
      check(!frames&&card.pacing.level===0,'kolejka');
      busy=false;
      for(let i=140;i<260;i++)tick(200+i*1000/60);
      check(frames===30&&r.canvas.width*r.canvas.height<=72000,'redukcja '+frames);
      card.media={matches:true};tick(4600);tick(4700);
      check(!card.moving&&frames===31,'reduced motion');
      card.$('quality').value='low';tick(4800);
      check(!card.pacing&&r.quality==='low','ręczny');
      card.remove();
      const c=document.createElement('canvas'),gpu=new SkyRenderer(c,{webgl2:true});
      gpu.setQuality('lite');gpu.resize(360,780,new SkyPacing('p30',true).budget);
      const sky=buildSkyTarget({t:Date.UTC(2026,5,21,12),lat:0,lon:0,yaw:0,hfov:1.15,physical:true,cond:'rainy'});
      const times=[];
      for(let i=0;i<7;i++){
        const t=performance.now();
        gpu.draw(sky,{trackGPU:true,time:i/15,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,
          hfov:1.15,hMin:-.145,hMax:.94,front:-.096,par:[0,0],scenery:1,snap:false});
        check(gpu.fence,'brak synchronizacji');
        gpu.gl.flush();
        while(gpu.pending()){
          check(performance.now()-t<30000,'timeout');
          await new Promise(resolve=>setTimeout(resolve,2));
        }
        check(!gpu.gl.getError(),'WebGL2');
        if(i)times.push(Math.round(performance.now()-t));
      }
      gpu.dispose();
      return {initial,floor,start,dimensions:[c.width,c.height],ms:times};
    }""",source))
    browser.close()
