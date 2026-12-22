"""Obraz i koszt chmur Physical Sky, WebGL1/2, profile standardowe i Cinema."""
from pathlib import Path
import argparse,base64,json,statistics
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source',type=Path)
mode=parser.add_mutually_exclusive_group()
mode.add_argument('--save',type=Path)
mode.add_argument('--compare',type=Path)
parser.add_argument('--report',type=Path)
parser.add_argument('--tiers',nargs='+',choices=['lite','low','medium','high','cinema'])
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
source=(args.source or root/'experimental/ha-cielo-lab.js').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    result=page.evaluate("""async ([source,tiers])=>{
      const {SkyRenderer,buildSkyTarget}=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
      const frames={},cost={},cases=[
        {cond:'partlycloudy',cover:45,hour:12,time:1,wind:[0,0]},
        {cond:'partlycloudy',cover:65,hour:6,time:7,wind:[.5,-.4]},
        {cond:'cloudy',cover:95,hour:12,time:3,wind:[1.2,.3]},
        {cond:'lightning-rainy',cover:100,hour:0,time:5,wind:[.3,.7]},
        {cond:'partlycloudy',cover:60,hour:12,time:2,wind:[0,0],reference:true}
      ];
      for(const webgl2 of [false,true]){
        const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2}),gl=r.gl;
        if(webgl2&&r.software)r.cinemaOK=!!gl.getExtension('EXT_color_buffer_float');
        for(const tier of webgl2?['lite','low','medium','high','cinema']:['lite','low','medium','high']){
          if(tiers&&!tiers.includes(tier))continue;
          r.setQuality(tier);r.resize(192,120);
          if(r.quality!==tier)throw Error('Profil niedostępny '+tier);
          for(let index=0;index<cases.length;index++){
            const o=cases[index],key=[webgl2,tier,index].join('-');
            const s=buildSkyTarget({t:Date.UTC(2026,5,21,o.hour),lat:50,lon:0,yaw:0,hfov:1.9,physical:!o.reference,cond:o.cond,cloud:o.cover,windMs:4,bearing:270});
            const pixel=new Uint8Array(4),v={time:o.time,wind:o.wind,flash:index===3?.3:0,flashAz:0,bolt:0,boltSeed:0,hfov:1.9,hMin:.015,hMax:1.115,front:-.1,par:[0,0],scenery:0,snap:true};
            const draw=()=>{r.draw(s,v);gl.finish();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)};
            draw();const samples=[];
            for(let i=0;i<3;i++){const t=performance.now();draw();samples.push(performance.now()-t)}cost[key]=samples;
            const p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);
            let b='';for(const value of p)b+=String.fromCharCode(value);frames[key]=btoa(b);
            if(r.failed||gl.getError()||new Set(p).size<10)throw Error('GL '+key);
          }
        }
        r.dispose();
      }
      return {frames,cost};
    }""",[source,args.tiers])
    browser.close()
if args.save:
    args.save.mkdir(parents=True,exist_ok=True)
    for key,value in result['frames'].items():(args.save/(key+'.rgba')).write_bytes(base64.b64decode(value))
    (args.save/'cost.json').write_text(json.dumps(result['cost']))
if args.compare:
    for key,value in result['frames'].items():
        a=base64.b64decode(value);b=(args.compare/(key+'.rgba')).read_bytes()
        assert a==b,(key,sum(x!=y for x,y in zip(a,b)))
    print('Bufory RGBA zgodne bajt w bajt:',len(result['frames']))
    old=json.loads((args.compare/'cost.json').read_text())
    for tier in ['lite','low','medium','high','cinema']:
        keys=[key for key in old if key.split('-')[1]==tier and not key.endswith('-4')]
        keys=[key for key in keys if key in result['cost']]
        if not keys:continue
        a=statistics.median(statistics.median(old[key]) for key in keys);b=statistics.median(statistics.median(result['cost'][key]) for key in keys)
        print(f'{tier}: {a:.2f} → {b:.2f} ms; {100*(1-b/a):.1f}% mniej' if a else tier+': poniżej rozdzielczości zegara')
else:print('Zestaw kadrów:',len(result['frames']))
if args.report:args.report.write_text(json.dumps({'frames':len(result['frames']),'cost':result['cost']},indent=2))
