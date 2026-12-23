"""Obrót Physical Sky: ciągłość świata, zasoby oraz kontrolne kadry pory dnia i proporcji."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse,json,base64
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--capture',type=Path);a=p.parse_args()
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 result=page.evaluate('''async ([plants,sky,capture])=>{
  const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
  await load(plants);const {SkyRenderer,buildSkyTarget}=await load(sky);const rows=[],images=[];
  for(const portrait of [false,true]){
   const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2:true});r.setQuality('high');r.resize(portrait?240:480,portrait?426:270);
   const v={time:2,wind:[0,0],hfov:portrait?1.1:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:2,snap:true,flash:0,flashAz:0,bolt:0,boltSeed:0};
   const state=(yaw,hour)=>buildSkyTarget({t:Date.UTC(2026,5,21,hour),lat:52.23,lon:21.01,physical:true,cond:hour===0?'clear-night':'sunny',hfov:v.hfov,yaw:yaw*Math.PI/180});
   const read=()=>{const out=new Uint8Array(canvas.width*canvas.height*4);r.gl.readPixels(0,0,canvas.width,canvas.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,out);if(r.failed||r.gl.getError())throw Error('GL');for(let i=3;i<out.length;i+=4)if(out[i]!==255)throw Error('Prześwit alfa');return out};
   r.draw(state(0,13),v);read();const models=r.plants,gl=r.gl,program=r.program;
   if(!models?.program)throw Error('Brak roślin');
   for(const hour of [13,4,0]){
    let first;
    for(const yaw of hour===13?[0,30,60,90,120,150,180,210,240,270,300,330,360]:[0,90,180,270]){
     r.draw(state(yaw,hour),v);const bytes=read();
     if(r.gl!==gl||r.program!==program||r.plants!==models||!canvas.width||!canvas.height)throw Error('Restart krajobrazu');
     if(yaw===0)first=bytes;
     if(yaw===360){let sum=0,max=0;for(let i=0;i<bytes.length;i++){const d=Math.abs(bytes[i]-first[i]);sum+=d;max=Math.max(max,d)}if(sum/bytes.length>.1)throw Error('Szew pełnego obrotu');rows.push({portrait,seamMean:sum/bytes.length,seamMax:max});}
     if(capture&&yaw<360){let raw='';for(const val of bytes)raw+=String.fromCharCode(val);images.push({portrait,hour,yaw,width:canvas.width,height:canvas.height,raw:btoa(raw)});}
    }
   }
   r.dispose();rows.push({portrait,frames:22});
  }
  return {rows,images};
 }''',[(root/'experimental/dwb-plants.js').read_text(),(root/'experimental/ha-cielo-lab.js').read_text(),bool(a.capture)])
 assert not errors,errors
 print(json.dumps(result['rows']));browser.close()
if a.capture:
 from PIL import Image,ImageDraw
 a.capture.mkdir(parents=True,exist_ok=True)
 for portrait in [False,True]:
  entries=[v for v in result['images'] if v['portrait']==portrait];w,h=(174,250) if portrait else (348,150)
  sheet=Image.new('RGB',(w*4,h*((len(entries)+3)//4)),(20,25,30));draw=ImageDraw.Draw(sheet)
  for i,v in enumerate(entries):
   im=Image.frombytes('RGBA',(v['width'],v['height']),base64.b64decode(v['raw'])).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
   im=im.crop((0,int(im.height*.55),im.width,im.height)).resize((w,h-20))
   sheet.paste(im,(i%4*w,i//4*h+20));draw.text((i%4*w+5,i//4*h+3),f"{v['yaw']} deg / UTC {v['hour']}:00",fill='white')
  sheet.save(a.capture/('portrait.png' if portrait else 'landscape.png'))
