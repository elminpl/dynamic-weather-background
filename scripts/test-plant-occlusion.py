"""Ścisłe A/B siatek na tym samym tle/programie, bez redukcji detalu roślin."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse,json,statistics
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--quick',action='store_true')
p.add_argument('--samples',type=int,default=3)
p.add_argument('--report',type=Path)
a=p.parse_args()
if not 0<=a.samples<=8:p.error('--samples musi należeć do 0..8')
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:print(m.text,flush=True) if m.text.startswith('occlusion ') else None)
    rows=page.evaluate('''async ([plants,sky,ui,quick,samples])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      await load(plants);const {SkyRenderer,buildSkyTarget}=await load(sky),{GpuTiming}=await load(ui),rows=[];
      for(const [webgl2,tier] of quick?[[true,'high']]:[[false,'medium'],[true,'high'],[true,'cinema']]){
        const c=document.createElement('canvas'),r=new SkyRenderer(c,{webgl2}),gl=r.gl;
        if(tier==='cinema')r.cinemaOK=!!gl.getExtension('EXT_color_buffer_float');
        r.setQuality(tier);r.resize(192,120);if(r.quality!==tier)throw Error('Profil '+tier);
        const state=(yaw,night,hfov=1.9)=>buildSkyTarget({t:Date.UTC(2026,5,21,night?0:13),lat:52.23,lon:21.01,yaw:yaw*Math.PI/180,hfov,physical:true,cond:night?'clear-night':'partlycloudy',cloud:47});
        const v={time:2,wind:[0,0],hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:2,snap:true,plants:false,flash:0,flashAz:0,bolt:0,boltSeed:0};
        r.draw(state(0,false),v);
        const model=r.plants,timer=new GpuTiming(gl),saved=model.meshes.map(m=>m.hidden.slice());
        const hidden=saved.map(a=>a.reduce((n,x)=>n+(x>0),0));if(hidden.reduce((a,b)=>a+b,0)<2000)throw Error('Brak certyfikowanej selekcji');
        const capture=()=>{const p=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,p);if(gl.getError()||r.failed)throw Error('GL');return p};
        const run=(s,enabled)=>{
          for(let k=0;k<saved.length;k++)if(enabled)model.meshes[k].hidden.set(saved[k]);else model.meshes[k].hidden.fill(0);
          model.viewKey=null;
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,c.width,c.height);
          gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.DEPTH_TEST);
          gl.clearColor(.07,.11,.13,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          timer.next=0;timer.sample(r,performance.now());timer.begin(enabled?'culled':'all');
          const start=performance.now();model.draw(s,v);timer.end();gl.finish();const pixels=capture(),wall=performance.now()-start;
          return {pixels,wall,visible:model.meshes.map(m=>m.n)};
        };
        for(const [yaw,night] of quick?[[0,false],[203,false]]:[[0,false],[137,false],[203,false],[359,true]]){
          v.hfov=yaw===137?1.1:1.9;r.resize(yaw===137?120:192,yaw===137?192:120);
          const s=state(yaw,night,v.hfov);r.draw(s,v); // Pełne, nieredukowane mapy cieni i parametry sceny.
          const before=run(s,false),after=run(s,true);
          let changes=0,maxDelta=0;for(let i=0;i<before.pixels.length;i++)if(before.pixels[i]!==after.pixels[i]){changes++;maxDelta=Math.max(maxDelta,Math.abs(before.pixels[i]-after.pixels[i]))}
          const wall={all:[],culled:[]};timer.clear();
          for(let i=0;i<(tier==='high'&&yaw===0?samples:0);i++)for(const enabled of i%2?[true,false]:[false,true]){
            const out=run(s,enabled);wall[enabled?'culled':'all'].push(out.wall);
            for(let poll=0;poll<100&&timer.queue.length;poll++){timer.poll();if(timer.queue.length)await new Promise(r=>setTimeout(r,1))}
          }
          rows.push({webgl2,tier,yaw,night,size:[c.width,c.height],software:r.software,hidden,before:before.visible,after:after.visible,changes,maxDelta,wall,gpu:timer.values});
          console.log('occlusion '+tier+' '+yaw+' changes='+changes+' visible='+before.visible+' → '+after.visible);
          if(changes)throw Error('Zmiana obrazu '+JSON.stringify(rows.at(-1)));
        }
        timer.dispose();r.dispose();
      }
      return rows;
    }''',[(root/'experimental/dwb-plants.js').read_text(),(root/'experimental/ha-cielo-lab.js').read_text(),(root/'experimental/ha-lab-ui.js').read_text(),a.quick,a.samples])
    browser.close();assert not errors,errors
if a.report:a.report.write_text(json.dumps(rows,indent=2))
for row in rows:
 print({k:v for k,v in row.items() if k not in ['wall','gpu']},'medianGPU',{k:round(statistics.median(v),2) for k,v in row['gpu'].items()},'medianWall',{k:round(statistics.median(v),2) if v else None for k,v in row['wall'].items()})
