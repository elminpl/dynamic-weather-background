"""Sezony i pogoda z fotograficznym gruntem i roślinnością Physical Sky."""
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
  const cases=[
   {name:'summer',t:Date.UTC(2026,5,21,13),cond:'sunny'},
   {name:'autumn',t:Date.UTC(2026,9,20,11),cond:'sunny'},
   {name:'snow',t:Date.UTC(2026,0,15,11),cond:'sunny',groundSnow:1,tempC:-5},
   {name:'fog',t:Date.UTC(2026,5,21,13),cond:'fog',visibilityKm:.15,humidity:99},
   {name:'pouring',t:Date.UTC(2026,5,21,13),cond:'pouring',precip:20},
   {name:'night',t:Date.UTC(2026,5,21,0),cond:'clear-night'}];
  for(const webgl2 of [false,true]){
   const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2});r.setQuality(webgl2?'high':'medium');r.resize(400,240);
   const v={time:2,wind:[0,0],hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:2,snap:true,flash:0,flashAz:0,bolt:0,boltSeed:0};let model,geometry,program;
   for(const yaw of webgl2?[0,203]:[203])for(const entry of cases){
    const s=buildSkyTarget({...entry,lat:52.23,lon:21.01,physical:true,hfov:1.9,yaw:yaw*Math.PI/180});r.draw(s,v);
    if(!r.plants?.program||r.failed||r.gl.getError())throw Error('GL '+entry.name);
    if(!model){model=r.plants;geometry=model.meshes.map(m=>m.vertices);program=r.program;}
    if(r.plants!==model||r.program!==program||model.meshes.some((m,i)=>m.vertices!==geometry[i]))throw Error('Restart geometrii');
    if(entry.name==='snow'&&s.land[2]!==1||entry.name==='pouring'&&s.land[2]!==0)throw Error('Pokrywa nie jest opadem');
    const gl=r.gl,bytes=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    let light=0,green=0;for(let i=0;i<bytes.length;i+=4){if(bytes[i+3]!==255)throw Error('Alfa');light+=bytes[i]+bytes[i+1]+bytes[i+2];green+=bytes[i+1]-bytes[i];}
    rows.push({webgl2,yaw,name:entry.name,land:s.land,rain:s.rain,light:light/(bytes.length/4*3),green:green/(bytes.length/4)});
    if(capture&&webgl2){let raw='';for(const val of bytes)raw+=String.fromCharCode(val);images.push({yaw,name:entry.name,width:canvas.width,height:canvas.height,raw:btoa(raw)});}
   }
   r.dispose();
  }
  for(const yaw of [0,203]){const group=rows.filter(v=>v.webgl2&&v.yaw===yaw),summer=group.find(v=>v.name==='summer'),night=group.find(v=>v.name==='night');if(night.light>=summer.light)throw Error('Światło nocne');}
  return {rows,images};
 }''',[(root/'experimental/dwb-plants.js').read_text(),(root/'experimental/ha-cielo-lab.js').read_text(),bool(a.capture)])
 assert not errors,errors
 print(json.dumps(result['rows']));browser.close()
if a.capture:
 from PIL import Image,ImageDraw
 a.capture.mkdir(parents=True,exist_ok=True)
 sheet=Image.new('RGB',(800,6*190),(20,25,30));draw=ImageDraw.Draw(sheet)
 for i,v in enumerate(result['images']):
  im=Image.frombytes('RGBA',(v['width'],v['height']),base64.b64decode(v['raw'])).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
  im.save(a.capture/f"{v['name']}-{v['yaw']}.png")
  im=im.crop((0,int(im.height*.4),im.width,im.height)).resize((400,170));col=i//6;row=i%6
  sheet.paste(im,(col*400,row*190+20));draw.text((col*400+5,row*190+3),f"{v['name']} / {v['yaw']} deg",fill='white')
 sheet.save(a.capture/'matrix.png')
