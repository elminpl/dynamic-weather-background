"""Pozycje HYG względem PyEphem oraz obrazy nocnego nieba w WebGL."""
import base64
import datetime as dt
import math
from pathlib import Path
import struct
import sys
import ephem
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
source = (root/'experimental/ha-cielo-lab.js').read_text()
catalog = (root/'experimental/assets/hyg.bin').read_bytes()
samples = [[int(dt.datetime(2026,month,15,tzinfo=dt.timezone.utc).timestamp()*1000),lat,0]
           for month in (1,4,7,10) for lat in (-45,0,45)]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page = browser.new_page()
    states, images = page.evaluate("""async ([src,cases])=>{
      const {buildSkyTarget,SkyRenderer}=await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
      const states=cases.map(([t,lat,lon])=>buildSkyTarget({t,lat,lon,physical:true,hfov:2,cond:'clear-night'}));
      const canvas=document.createElement('canvas'), r=new SkyRenderer(canvas);
      r.setQuality('high');
      r.resize(1440,810);
      const images=[2,8].map(i=>{
        r.draw(states[i],{time:0,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,
          hfov:2,hMin:.015,hMax:1.115,front:-.1,par:[0,0],scenery:0,snap:true});
        if(r.failed || r.gl.getError())throw Error('WebGL');
        return canvas.toDataURL();
      });
      r.dispose();
      return [states,images];
    }""",[source,samples])
    browser.close()
if images[0]==images[1]:
    raise RuntimeError('Identyczne niebo zimą i latem')
for path,data in zip(sys.argv[1:],images):
    Path(path).write_bytes(base64.b64decode(data.split(',')[1]))
errors=[]
for (ms,lat,lon),state in zip(samples,states,strict=True):
    obs=ephem.Observer()
    obs.lat,obs.lon,obs.pressure=str(lat),str(lon),0
    obs.date=dt.datetime.fromtimestamp(ms/1000,dt.timezone.utc)
    for index,name in [(124,'Polaris'),(322,'Rigel'),(388,'Betelgeuse'),(423,'Canopus'),
                       (441,'Sirius'),(826,'Acrux'),(1118,'Antares'),(1273,'Vega'),(1422,'Deneb')]:
        ra,dec,_=struct.unpack_from('>HhB',catalog,5*index)
        a,b=ra*math.tau/65536,dec*math.pi/65534
        vector=(math.cos(a)*math.cos(b),math.sin(a)*math.cos(b),math.sin(b))
        e,n,u=[sum(x*y for x,y in zip(vector,state[k])) for k in ('east','north','up')]
        ref=ephem.star(name,obs)
        errors.append(math.degrees(ephem.separation((math.atan2(e,n),math.asin(u)),(ref.az,ref.alt))))
print(len(errors),max(errors))
if max(errors)>.05:
    raise RuntimeError('Błąd położenia gwiazdy')
