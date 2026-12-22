"""Porównaj stan prawdziwych uniformów GL, liczbę wywołań i koszt CPU high/Cinema."""
from pathlib import Path
import argparse,json,statistics
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--reference',type=Path,required=True)
parser.add_argument('--report',type=Path)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    result=page.evaluate("""async sources=>{
      const load=source=>import(URL.createObjectURL(new Blob([source+'\\nexport {SKY_VEC3,SKY_FLOAT}'],{type:'text/javascript'})));
      const [old,current]=await Promise.all(sources.map(load));
      const {SkyRenderer,buildSkyTarget,SKY_VEC3,SKY_FLOAT}=current;
      const methods=[old.SkyRenderer.prototype._uniforms,SkyRenderer.prototype._uniforms];
      const results=[{},{}];
      const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2:true}),gl=r.gl;
      r.cinemaOK=!!gl.getExtension('EXT_color_buffer_float');
      for(const tier of ['high','cinema']){
        r.setQuality(tier);r.resize(64,48);
        if(r.quality!==tier)throw Error('Profil '+tier);
        for(const [name,program,u] of [['sky',r.program,r.u],...(r.cloud?[['cloud',r.cloud.prog,r.cloud.u]]:[])]){
          gl.useProgram(program);
          const names=Object.keys(u);
          const base=buildSkyTarget({t:Date.UTC(2026,5,21,12),lat:50,lon:0,yaw:0,hfov:1.9,physical:true,cond:'partlycloudy',cloud:65});
          const view=()=>({time:1,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:2});
          const pair=[];
          for(const method of methods){
            let s=structuredClone(base),v=view();
            delete u.values;
            const originals={};let calls=0;
            for(const methodName of ['uniform1f','uniform2f','uniform3f']){
              const original=gl[methodName];originals[methodName]=original;
              gl[methodName]=function(...values){calls++;return original.apply(this,values)};
            }
            const states=[],counts=[];
            const sample=()=>{
              calls=0;method.call(r,u,s,v,64,48);counts.push(calls);
              states.push(Object.fromEntries(names.map(n=>{
                const value=gl.getUniform(program,u[n]);return [n,ArrayBuffer.isView(value)?Array.from(value):value];
              })));
            };
            sample();sample();s=structuredClone(s);sample();
            s.lightDir[1]+=.01;v.wind[0]=.2;sample();sample();
            s.framing[0]=1.4;sample();sample();
            for(const k of SKY_FLOAT)s[k]+=.001;
            for(const k of SKY_VEC3)s[k]=s[k].map(x=>x+.001);
            for(const k of ['time','flash','flashAz','bolt','boltSeed','hfov','hMin','hMax','front','scenery'])v[k]+=.001;
            v.par[1]=.1;sample();sample();
            for(const methodName of Object.keys(originals))gl[methodName]=originals[methodName];
            pair.push({states,counts,cost:{steady:[],transition:[]}});
          }
          // Ten sam rzeczywisty program/kontekst. Kolejność naprzemienna ogranicza dryf.
          for(const changing of [false,true]){
            const s=structuredClone(base),v=view();
            const batch=method=>{
              for(let i=0;i<2000;i++){
                v.time+=.01;v.wind[0]+=.0001;
                if(changing){
                  for(const k of SKY_FLOAT)s[k]+=.000001;
                  for(const k of SKY_VEC3)for(let j=0;j<3;j++)s[k][j]+=.000001;
                }
                method.call(r,u,s,v,64,48);
              }
            };
            for(const method of methods)batch(method);
            for(let repeat=0;repeat<7;repeat++)for(const index of repeat%2?[1,0]:[0,1]){
              methods[index].call(r,u,s,v,64,48);gl.finish();
              const start=performance.now();batch(methods[index]);
              pair[index].cost[changing?'transition':'steady'].push(performance.now()-start);
            }
          }
          if(gl.getError())throw Error('GL '+tier+'/'+name);
          pair.forEach((value,i)=>results[i][tier+'/'+name]=value);
        }
      }
      r.dispose();return results;
    }""",[args.reference.read_text(),(root/'experimental/ha-cielo-lab.js').read_text()])
    browser.close()
old,new=result
for key,value in new.items():
    assert value['states']==old[key]['states'],key
    assert value['counts'][0]>0 and value['counts'][3]>0 and value['counts'][5]>0 and value['counts'][7]>0,key
    assert all(value['counts'][i]==0 for i in [1,2,4,6,8]),(key,value['counts'])
    print(key,'zgodne stany GL; wywołania stare/nowe:',old[key]['counts'],value['counts'])
    for mode,cost in value['cost'].items():
        a=statistics.median(old[key]['cost'][mode]);b=statistics.median(cost)
        print(f'  CPU 2000 aktualizacji {mode}: {a:.2f} → {b:.2f} ms ({100*(1-b/a):.1f}% mniej)')
if args.report:args.report.write_text(json.dumps(result,indent=2))
