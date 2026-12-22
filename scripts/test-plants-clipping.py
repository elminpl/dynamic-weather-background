"""Projekcja roślinności przy krawędzi kadru: nie może zmieniać nieba nad siatkami."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse,base64,json
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source',type=Path)
parser.add_argument('--quick',action='store_true')
parser.add_argument('--capture',type=Path)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
source=(args.source or root/'experimental/dwb-plants.js').read_text()+'\nexport {geometry};'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    result=page.evaluate('''async ([plants,sky,quick])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      const {geometry}=await load(plants);const {SkyRenderer,buildSkyTarget}=await load(sky);
      const rows=[];let capture;
      const cases=quick?[[504,951,137,1.1]]:[[504,951,203,1.1],[504,951,137,1.1],[400,800,136,1.1],[400,800,138,1.1],[800,400,137,2.2],[600,400,0,1.65],[400,800,1,1.1],[400,800,180,1.1],[400,800,359,1.1],[400,800,360,1.1]];
      for(const webgl2 of quick?[true]:[false,true]){
        const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2});r.setQuality('medium');
        const models=[geometry(),geometry(true),geometry(false,true),geometry(false,false,true)].map(a=>{let top=0,radius=0;for(let i=0;i<a.length;i+=7){top=Math.max(top,a[i+1]);radius=Math.max(radius,Math.hypot(a[i],a[i+2]))}return {top,radius:radius*1.3+top*.15}});
        for(const [w,h,degrees,hfov] of cases){
          r.resize(w,h);const s=buildSkyTarget({t:Date.UTC(2026,5,21,13),lat:52.23,lon:21.01,physical:true,cond:'partlycloudy',cloud:40,hfov,yaw:degrees*Math.PI/180});
          const v={time:2,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,hfov,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:2,snap:true};
          const draw=enabled=>{r.draw(s,{...v,plants:enabled});const p=new Uint8Array(canvas.width*canvas.height*4);r.gl.readPixels(0,0,canvas.width,canvas.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,p);if(r.gl.getError()||r.failed)throw Error('GL');return p};
          const on=draw(true),off=draw(false);if(!r.plants?.program)throw Error('Brak siatek');
          let top=-Infinity;
          r.plants.meshes.forEach((m,k)=>{for(let i=0;i<m.all.length;i+=8){const d=Math.hypot(m.all[i],m.all[i+2]),y=m.all[i+1]+m.all[i+3]*models[k].top-r.plants.eye,rad=m.all[i+3]*models[k].radius;top=Math.max(top,y/(y>=0?Math.max(.05,d-rad):d+rad))}});
          const first=Math.max(0,Math.ceil((top+.01-v.hMin)/(v.hMax-v.hMin)*canvas.height));
          let bad=0,changed=0;
          for(let i=0;i<on.length;i+=4){if(on[i]!==off[i]||on[i+1]!==off[i+1]||on[i+2]!==off[i+2]){changed++;if(i>=first*canvas.width*4)bad++}}
          rows.push({webgl2,degrees,size:[canvas.width,canvas.height],changed,bad,skyFrom:first});
          if(webgl2&&degrees===137&&w===504){let raw='';for(const val of on)raw+=String.fromCharCode(val);capture={width:canvas.width,height:canvas.height,raw:btoa(raw)}}
        }
        r.dispose();
      }
      return {rows,capture};
    }''',[source,(root/'experimental/ha-cielo-lab.js').read_text(),args.quick])
    print(json.dumps(result['rows']))
    if args.capture:
        from PIL import Image
        c=result['capture'];im=Image.frombytes('RGBA',(c['width'],c['height']),base64.b64decode(c['raw']))
        im.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(args.capture)
    browser.close()
    assert all(r['bad']==0 for r in result['rows']), 'Roślinność zmienia niebo ponad wysokością wszystkich siatek'
    assert any(r['changed']>100 for r in result['rows']), 'Brak widocznej roślinności'
