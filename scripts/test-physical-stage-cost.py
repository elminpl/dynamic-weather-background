"""Koszt etapów i porównanie A/B na tym samym WebGL; programowy renderer to nie P30."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse,json
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--before',type=Path)
p.add_argument('--report',type=Path)
p.add_argument('--samples',type=int,default=5)
p.add_argument('--tiers',nargs='+',choices=['medium','high','cinema'],default=['high','cinema'])
p.add_argument('--yaw',type=float,default=203)
a=p.parse_args()
if not 1<=a.samples<=32:p.error('--samples musi należeć do 1..32')
root=Path(__file__).resolve().parents[1]
current=[(root/'experimental/dwb-plants.js').read_text(),(root/'experimental/ha-cielo-lab.js').read_text()]
before=[(a.before/'plants-before.js').read_text(),(a.before/'sky-before.js').read_text()] if a.before else None
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:print(m.text,flush=True) if m.text.startswith('DWB stage ') else None)
    result=page.evaluate('''async ([before,current,ui,tiers,count,yaw])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      const {GpuTiming}=await load(ui),rows=[];
      const stages=['shadow','sky','terrain','plants','full'];
      const median=a=>{a=[...a].sort((a,b)=>a-b);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2};
      for(const tier of tiers){
        const engines=[];
        for(const [label,sources] of before?[['before',before],['after',current]]:[['current',current]]){
          await load(sources[0]);const {SkyRenderer,buildSkyTarget}=await load(sources[1]);
          const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2:true}),gl=r.gl;
          if(tier==='cinema')r.cinemaOK=!!gl.getExtension('EXT_color_buffer_float');
          r.setQuality(tier);r.resize(192,120);if(r.quality!==tier)throw Error('Profil '+tier);
          const s=buildSkyTarget({t:Date.UTC(2026,5,21,13),lat:52.23,lon:21.01,yaw:yaw*Math.PI/180,hfov:1.9,physical:true,cond:'partlycloudy',cloud:47});
          const v={time:2,wind:[0,0],hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:2,snap:true,flash:0,flashAz:0,bolt:0,boltSeed:0};
          const sync=()=>{gl.finish();const p=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);if(gl.getError()||r.failed)throw Error('GL '+label)};
          r.draw(s,v);sync();const plantsDraw=r.plants.draw.bind(r.plants),timer=new GpuTiming(gl);
          const run=stage=>{
            r._frameNo=0;r._reset=true;
            if(stage==='shadow'){r.cloudShadow.key=null;r.cloudShadow.update(s,v);return}
            if(stage==='plants'){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);plantsDraw(s,v);return}
            if(stage==='full')r.cloudShadow.key=null;
            r.plants.draw=stage==='terrain'?()=>{}:plantsDraw;
            r.draw(s,stage==='sky'?{...v,scenery:0}:v);r.plants.draw=plantsDraw;
          };
          const wall={},gpu={};for(const stage of stages){wall[stage]=[];gpu[stage]=[];run(stage);sync()}
          engines.push({label,r,gl,canvas,s,v,timer,run,sync,wall,gpu});
        }
        for(let i=0;i<count;i++)for(let j=0;j<stages.length;j++){
          const stage=stages[(j+i)%stages.length],order=(i+j)%2?[...engines].reverse():engines;
          for(const e of order){
            e.timer.next=0;e.timer.sample(e.r,performance.now());
            const started=performance.now();e.timer.begin(stage);e.run(stage);e.timer.end();e.sync();e.wall[stage].push(performance.now()-started);console.log('DWB stage '+tier+' '+e.label+' '+stage+' '+(i+1)+'/'+count);
            for(let poll=0;poll<100&&e.timer.queue.length;poll++){e.timer.poll();if(e.timer.queue.length)await new Promise(r=>setTimeout(r,1))}
          }
        }
        const images=[],maps=[];
        for(const e of engines){
          e.run('full');e.sync();const image=new Uint8Array(e.canvas.width*e.canvas.height*4);e.gl.readPixels(0,0,e.canvas.width,e.canvas.height,e.gl.RGBA,e.gl.UNSIGNED_BYTE,image);images.push(image);
          e.gl.bindFramebuffer(e.gl.FRAMEBUFFER,e.r.cloudShadow.fbo);const map=new Uint8Array(512*256*4);e.gl.readPixels(0,0,512,256,e.gl.RGBA,e.gl.UNSIGNED_BYTE,map);maps.push(map);e.gl.bindFramebuffer(e.gl.FRAMEBUFFER,null);
          const costs={};for(const stage of stages)costs[stage]={wallMedianMs:median(e.wall[stage]),wall:e.wall[stage],gpuMedianMs:e.timer.values[stage]?.length?median(e.timer.values[stage]):null,gpu:e.timer.values[stage]||[]};
          rows.push({tier,label:e.label,size:[e.canvas.width,e.canvas.height],software:e.r.software,costs});
        }
        if(before){
          const compare=(x,y)=>{let changes=0,maxDelta=0;for(let i=0;i<x.length;i++)if(x[i]!==y[i]){changes++;maxDelta=Math.max(maxDelta,Math.abs(x[i]-y[i]))}return {changes,maxDelta}};
          rows.push({tier,image:compare(...images),shadowMap:compare(...maps)});
        }
        for(const e of engines){e.timer.dispose();e.r.dispose()}
      }
      return rows;
    }''',[before,current,(root/'experimental/ha-lab-ui.js').read_text(),a.tiers,a.samples,a.yaw])
    assert not errors,errors
    browser.close()
if a.report:a.report.write_text(json.dumps(result,indent=2))
for row in result:
 if 'costs' in row:print(row['tier'],row['label'],row['size'],'software='+str(row['software']),{k:{'gpuMs':round(v['gpuMedianMs'],2) if v['gpuMedianMs'] is not None else None,'wallMs':round(v['wallMedianMs'],2)} for k,v in row['costs'].items()})
 else:print(row)
