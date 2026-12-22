"""Porównaj bufory RGBA i mediany czasu renderowania; programowy WebGL nie zastępuje sprzętu."""
from pathlib import Path
import argparse,base64,json,statistics
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--save',type=Path)
parser.add_argument('--physical-hills-change',action='store_true',help='dopuść zmiany łąk tylko WebGL; Classic ma być identyczny')
parser.add_argument('--hills-change',action='store_true',help='dopuść zmieniony obraz łąk; wymagaj niezmienionych gór i nieba')
parser.add_argument('--compare',type=Path)
parser.add_argument('--source-dir',type=Path)
parser.add_argument('--report',type=Path)
parser.add_argument('--classic-only',action='store_true',help='mierz CPU bez wcześniejszego obciążania programowego GPU')
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
folder=args.source_dir or root/'experimental'
files=['sky-before.js','ui-before.js'] if args.source_dir else ['ha-cielo-lab.js','ha-lab-ui.js']
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    result=page.evaluate("""async ([sky,ui,plants,onlyClassic])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      await load(plants);
      const {SkyRenderer,buildSkyTarget,landState}=await load(sky);
      const {classicHills,classicLandGeometry,classicLandCache}=await load(ui+'\\nexport {classicHills,classicLandGeometry,classicLandCache};');
      const frames={},cost={};
      const encode=(name,p)=>{let b='';for(const v of p)b+=String.fromCharCode(v);frames[name]=btoa(b)};
      function measure(name,fn){fn();const samples=[];for(let i=0;i<5;i++){const t=performance.now();fn();samples.push(performance.now()-t)}cost[name]=samples}
      for(const webgl2 of onlyClassic?[]:[false,true]){
        const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2});r.setQuality('medium');r.resize(384,240);const gl=r.gl,syncPixel=new Uint8Array(4);
        for(const scenery of [1,2])for(const hour of [5,12,23])for(const yaw of [0,1.4]){
          const s=buildSkyTarget({t:Date.UTC(2026,5,21,hour),lat:50,lon:0,hfov:1.9,yaw,physical:true,cond:hour===23?'clear-night':'sunny',groundSnow:hour===23?.7:0});
          const draw=()=>{r.draw(s,{time:2,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery,snap:true});gl.finish();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,syncPixel)};
          const key=['gl',webgl2,scenery,hour,yaw].join('-');
          measure(key,draw);
          const p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);encode(key,p);
          if(r.failed||gl.getError())throw Error('GL '+key);
        }
        r.dispose();
      }
      const c=document.createElement('canvas');c.width=640;c.height=400;const ctx=c.getContext('2d');
      for(const mountain of [false,true])for(const yaw of [0,80]){
        const config={landscape:mountain?'mountains':'hills',landscape_azimuth:yaw,land_state:landState(Date.UTC(2026,5,21),50)};
        const key=['classic',mountain,yaw].join('-');
        measure(key+'-geometry',()=>{classicLandCache.clear();classicLandGeometry(640,400,mountain,yaw*Math.PI/180)});
        for(const time of ['day','dawn','night']){
          const scene={time,coverage:40};
          const draw=()=>{ctx.fillStyle='#b0c7ca';ctx.fillRect(0,0,640,400);classicHills(ctx,640,400,scene,config)};
          measure(key+'-'+time+'-paint',()=>{classicLandGeometry(640,400,mountain,yaw*Math.PI/180).paintKey=null;draw()});
          encode(key+'-'+time,ctx.getImageData(0,0,640,400).data);
          measure(key+'-'+time+'-cached',draw);
        }
      }
      return {frames,cost};
    }""",[(folder/f).read_text() for f in files]+[(root/'experimental/dwb-plants.js').read_text(),args.classic_only])
    browser.close()
if args.save:
    args.save.mkdir(parents=True,exist_ok=True)
    for key,value in result['frames'].items():(args.save/(key+'.rgba')).write_bytes(base64.b64decode(value))
    (args.save/'cost.json').write_text(json.dumps(result['cost']))
if args.compare:
    for key,value in result['frames'].items():
        p=base64.b64decode(value);q=(args.compare/(key+'.rgba')).read_bytes()
        hills=key.startswith('classic-false-') or key.startswith('gl-') and key.split('-')[2]=='2'
        if hills and (args.hills_change or args.physical_hills_change and key.startswith('gl-')):
            width,height=(640,400) if key.startswith('classic') else (192,120)
            row=width*4
            # Bufor GL ma początek na dole, Canvas na górze.
            sky=slice(row*height//2,None) if key.startswith('gl-') else slice(None,row*height//2)
            assert p[sky]==q[sky],('Zmiana nieba',key)
            assert sum(a!=b for a,b in zip(p,q))>100,('Brak roślinności',key)
        else:assert p==q,(key,sum(a!=b for a,b in zip(p,q)))
    before=json.loads((args.compare/'cost.json').read_text())
    groups={'Classic geometry':lambda k:k.endswith('-geometry'),'Classic repaint':lambda k:k.endswith('-paint'),'Classic cached':lambda k:k.endswith('-cached'),'WebGL mountains':lambda k:k.startswith('gl-') and k.split('-')[2]=='1','WebGL hills':lambda k:k.startswith('gl-') and k.split('-')[2]=='2'}
    print('Sprawdzone bufory (góry/niebo bez zmian, łąki celowo zmienione):' if args.hills_change or args.physical_hills_change else 'RGBA zgodne bajt w bajt:',len(result['frames']))
    for name,predicate in groups.items():
        keys=[k for k in before if predicate(k) and k in result["cost"]]
        if not keys:continue
        a=statistics.median(statistics.median(before[k]) for k in keys);b=statistics.median(statistics.median(result['cost'][k]) for k in keys)
        change=f'{100*(1-b/a):.1f}%' if a else 'poniżej rozdzielczości zegara'
        print(f'{name}: {a:.2f} → {b:.2f} ms; {change}')
else:print('Zapisano bufory i czasy:' if args.save else 'Sprawdzono rendering:',len(result['frames']))

if args.report:args.report.write_text(json.dumps({"cost":result["cost"],"frames":len(result["frames"])},indent=2))
