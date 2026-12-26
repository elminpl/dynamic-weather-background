"""Dokładność buforów i koszt ponownego kolorowania chmur Classic po zmianie pogody."""
from pathlib import Path
import argparse,base64,json,statistics
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source',type=Path)
parser.add_argument('--save',type=Path)
parser.add_argument('--compare',type=Path)
parser.add_argument('--report',type=Path)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
source=(args.source or root/'experimental/ha-lab-ui.js').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    page=browser.new_page()
    result=page.evaluate("""async source=>{
      const {cloudTile,cloudCacheProbe}=await import(URL.createObjectURL(new Blob([source+'\\nexport {cloudTile};export function cloudCacheProbe(){return typeof cloudFields==="undefined"?null:cloudFields;}'],{type:'text/javascript'})));
      const frames={},cost={},seen=[];
      for(const layer of [0,1])for(const cover of [.15,.5,.9])for(const time of ['day','dawn','night'])for(const storm of [false,true]){
        const c=cloudTile(layer,cover,time==='night',storm,time==='dawn');
        const fields=cloudCacheProbe();
        if(fields){if(seen[layer]&&seen[layer]!==fields[layer])throw Error('Przebudowa pola chmur');seen[layer]=fields[layer]}
        const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        let b='';for(const v of p)b+=String.fromCharCode(v);
        frames[[layer,cover,time,storm].join('-')]=btoa(b);
      }
      for(const layer of [0,1]){
        const samples=[];
        for(let i=0;i<6;i++){
          const t=performance.now(),c=cloudTile(layer,.5,false,false,false);
          c.getContext('2d').getImageData(0,0,1,1);
          if(i)samples.push(performance.now()-t);
        }
        cost[layer]=samples;
      }
      const fields=cloudCacheProbe();
      if(fields&&(fields.length!==2||fields.some(f=>!(f instanceof Float32Array)||f.length!==512*192)))throw Error('Nieograniczony cache');
      return {frames,cost,cacheBytes:fields?.reduce((n,f)=>n+f.byteLength,0)??0};
    }""",source)
    browser.close()
if args.save:
    args.save.mkdir(parents=True,exist_ok=True)
    for key,value in result['frames'].items():(args.save/(key+'.rgba')).write_bytes(base64.b64decode(value))
    (args.save/'cost.json').write_text(json.dumps(result['cost']))
if args.compare:
    for key,value in result['frames'].items():
        assert base64.b64decode(value)==(args.compare/(key+'.rgba')).read_bytes(),key
    before=json.loads((args.compare/'cost.json').read_text())
    for key,values in result['cost'].items():
        a=statistics.median(before[key]);b=statistics.median(values)
        change=f'{100*(1-b/a):.1f}% mniej' if a else 'poniżej rozdzielczości zegara'
        print(f'Warstwa {key}: {a:.2f} → {b:.2f} ms; {change}')
    print('Bufory RGBA zgodne bajt w bajt:',len(result['frames']))
else:print('Bufory chmur:',len(result['frames']))

if args.report:args.report.write_text(json.dumps({'cost':result['cost'],'frames':len(result['frames']),'cacheBytes':result['cacheBytes']},indent=2))
