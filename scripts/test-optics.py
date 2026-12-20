"""Kąty pierścieni, kolejność barw tęczy i poświata w buforze WebGL1."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from sky_glsl import expand_shaders

source = expand_shaders((Path(__file__).resolve().parents[1]/'experimental/ha-cielo-lab.js').read_bytes()).decode()
source = source.replace('gl_FragColor = vec4(col, 1.0);',
    'gl_FragColor=vec4(uBoltSeed>0.0?skyglow(rd,uBolt)*8.0:skyOptics(rd)*2.0,1.0);')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page = browser.new_page()
    print(page.evaluate("""async src=>{
      const {buildSkyTarget,SkyRenderer}=await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
      const c=document.createElement('canvas'),r=new SkyRenderer(c),gl=r.gl;
      r.setQuality('medium');r.resize(512,512);
      const h=10*Math.PI/360, y=Math.sin(h), z=Math.cos(h);
      const base=buildSkyTarget({t:Date.UTC(2026,5,21,12),lat:0,lon:0,yaw:0,hfov:2,physical:true,cond:'cirrostratus'});
      const sun={...base,sunDir:[0,y,z],sunVis:1,night:0};
      const moon={...sun,sunVis:0,moonDir:[0,y,z],moonVis:1,moonFrac:1,night:1};
      const rain={...sun,sunDir:[0,y,-z],ice:0,rain:.45,cover:.4};
      function line(s,city=0,cloud=0){
        r.draw(s,{time:1,wind:[0,0],flash:0,flashAz:0,bolt:cloud,boltSeed:city,
          hfov:2,hMin:0,hMax:.94,front:-.096,par:[0,0],scenery:0,snap:true});
        const data=new Uint8Array(c.height*4);
        gl.readPixels(Math.floor(c.width/2),0,1,c.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
        if(gl.getError()||r.failed) throw Error('WebGL');
        return data.filter((_,i)=>i%4!==3);
      }
      function peak(s,k,offset){
        const p=line(s).filter((_,i)=>i%3===k);
        const angle=Math.atan(.94*(p.indexOf(Math.max(...p))+.5)/p.length)*360/Math.PI;
        return angle+offset;
      }
      const angles=[peak(sun,0,-10),peak(moon,1,-10),...[0,1,2].map(k=>peak(rain,k,10))];
      if(angles.some((a,i)=>Math.abs(a-[22,22.5,42.15,41.25,40.45][i])>.75))throw Error(angles);
      for(const s of [{...moon,moonFrac:0},{...sun,ice:0},{...rain,rain:0},{...rain,cover:1},{...sun,physical:0}])
        if(line(s).some(Boolean))throw Error('Nieaktywna optyka');
      const town={...moon,framing:[Math.atan2(.8,-.6),1,.5]};
      const glow=line(town,1);
      if(line(sun,1).some(Boolean)||line({...town,city:0},1).some(Boolean)||
         glow[0]<=glow.at(-3)||glow[0]<=line(moon,1)[0]||line(town,1,1)[0]<=glow[0])
        throw Error('Poświata');
      r.dispose();
      return angles;
    }""",source))
    browser.close()
