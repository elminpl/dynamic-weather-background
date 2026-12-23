"""Prawdziwe siatki drzew/trawy, instancing, zasoby i kadry WebGL1/2."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse,base64,json
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--landscape',choices=['hills','mountains'],default='hills')
parser.add_argument('--capture',type=Path)
parser.add_argument('--quick',action='store_true')
parser.add_argument('--yaw',type=float,default=0)
parser.add_argument('--portrait',action='store_true')
parser.add_argument('--weather',choices=['sunny','partlycloudy','cloudy','clear-night'],default='sunny')
parser.add_argument('--width',type=int,default=1440)
parser.add_argument('--height',type=int,default=900)
parser.add_argument('--hour',type=int,choices=range(24),default=12)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    result=page.evaluate('''async ([plants,sky,quick,yaw,portrait,hour,width,height,weather,landscape])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      await load(plants);const {SkyRenderer,buildSkyTarget}=await load(sky);
      const rows=[];let capture;
      for(const webgl2 of quick?[true]:[false,true])for(const quality of quick?['high']:['high','cinema']){
        const c=document.createElement('canvas'),r=new SkyRenderer(c,{webgl2});
        if(webgl2&&quality==='cinema')r.cinemaOK=!!r.gl.getExtension('EXT_color_buffer_float');
        r.setQuality(quality);r.resize(portrait?600:width,portrait?1100:height);
        const hfov=portrait?1.1:1.9;
        const s=buildSkyTarget({t:Date.UTC(2026,5,21,hour),lat:50,lon:0,hfov,yaw:yaw*Math.PI/180,physical:true,cond:weather});
        const images=[];
        const v={time:2,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,hfov,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:landscape==='mountains'?1:2,snap:true};
        for(const mask of [[true,true,true,true],[false,false,true,true],[true,true,false,true],[true,true,true,false]]){
          if(r.plants)r.plants.mask=mask;
          const calls=r.plants?.calls||0;
          r.draw(s,v);
          if(r.plants.calls-calls>4||r.plants.meshes.length!==4||r.plants.instances.reduce((a,b)=>a+b,0)>44000)throw Error('Budżet roślinności');
          if(!r.plants?.program)throw Error('Brak siatek 3D');
          const p=new Uint8Array(c.width*c.height*4);r.gl.readPixels(0,0,c.width,c.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,p);
          if(r.failed||r.gl.getError()||!r.u.uGroundColor||r.ground?.textures.length!==3)throw Error('GL/materiały '+quality);
          images.push(p);
          if(webgl2&&quality==='high'&&images.length===1){let raw='';for(const val of p)raw+=String.fromCharCode(val);capture={width:c.width,height:c.height,raw:btoa(raw)}}
        }
        const changed=images.slice(1).map(p=>{let n=0;for(let i=0;i<p.length;i+=4)if(Math.abs(p[i]-images[0][i])+Math.abs(p[i+1]-images[0][i+1])+Math.abs(p[i+2]-images[0][i+2])>12)n++;return n});
        rows.push({webgl2,quality,actual:r.quality,antialias:r.gl.getContextAttributes().antialias,trees:changed[0],grass:changed[1],shrubs:changed[2],population:r.plants.population,instances:r.plants.instances,visible:r.plants.meshes.map(m=>m.n),vertices:r.plants.meshes.map(m=>m.count)});
        const plants=r.plants;r.dispose();if(plants.buffers.length||plants.program)throw Error('Dispose roślinności');
      }
      return {rows,capture};
    }''',[(root/'experimental/dwb-plants.js').read_text(),(root/'experimental/ha-cielo-lab.js').read_text(),args.quick,args.yaw,args.portrait,args.hour,args.width,args.height,args.weather,args.landscape])
    print(json.dumps(result['rows']))
    if args.capture:
        from PIL import Image
        c=result['capture'];im=Image.frombytes('RGBA',(c['width'],c['height']),base64.b64decode(c['raw']))
        im.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(args.capture)
    browser.close()
    assert all(r['trees']>200 and r['grass']>10 and r['shrubs']>20 and r['population']['trees']>=250 and r['population']['shrubs']>=120 and r['population']['saplings']>=60 and sum(r['instances'][:2])>80 for r in result['rows']),result['rows']
