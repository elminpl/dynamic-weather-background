"""Izolacja cieni rzucanych przez teren przez sterowany parametr testowego shadera."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from sky_glsl import expand_shaders
root=Path(__file__).resolve().parents[1]
src=expand_shaders((root/'experimental/ha-cielo-lab.js').read_bytes()).decode()
assert src.count('direct*=shadow;')==1
src=src.replace('direct*=shadow;','direct*=mix(1.0,shadow,uBoltSeed);')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']);p=b.new_page()
 print(p.evaluate('''async src=>{
 const {SkyRenderer,buildSkyTarget}=await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
 const c=document.createElement('canvas'),r=new SkyRenderer(c);r.setQuality('medium');r.resize(320,200);const gl=r.gl;
 const base=buildSkyTarget({t:Date.UTC(2026,5,21,5),lat:50,lon:0,yaw:0,hfov:1.9,physical:true,cond:'sunny'});
 function draw(s,seed){r.draw(s,{time:0,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:seed,hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:1,snap:true});const a=new Uint8Array(c.width*40*4);gl.readPixels(0,0,c.width,40,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;}
 const results=[];
 for(const lightDir of [[.8,.12,.58],[-.8,.15,.58],[.8,.1,-.58]]){const s={...base,lightDir,lightCol:[1,.8,.6],ambTop:[.1,.12,.15],ambBot:[.1,.12,.15]};const a=draw(s,0),b=draw(s,1);results.push(a.filter((v,i)=>v>b[i]+2).length)}
 if(Math.max(...results)<100||r.failed||gl.getError())throw Error('Cienie '+results);r.dispose();return results;
 }''',src));b.close()
