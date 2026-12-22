"""Porównanie dolnej części kadru obu silników z włączonym i wyłączonym terenem."""
from pathlib import Path
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]/'experimental'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':600,'height':360})
    page.set_content('<style>body{margin:0}canvas{display:block}</style><canvas width="600" height="360"></canvas>')
    page.evaluate("""async ([ui,sky])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      const {classicHills,classicLandGeometry,classicLandHeight}=await load(ui+'\\nexport {classicHills,classicLandGeometry,classicLandHeight}');
      const {SkyRenderer,buildSkyTarget}=await load(sky);
      const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
      const heights=radius=>Array.from({length:32},(_,i)=>classicLandHeight(Math.sin(i*Math.PI/16)*radius,Math.cos(i*Math.PI/16)*radius,true));
      const near=heights(1),far=heights(7),mean=a=>a.reduce((n,x)=>n+x,0)/a.length;
      if(Math.max(...near)-Math.min(...near)>.15||Math.max(...far)<Math.max(...near)+.4||Math.max(...far)-Math.min(...far)<.5)throw Error('Dolina i odległe pasma');
      ctx.fillStyle='#aacde4';ctx.fillRect(0,0,600,360);
      classicHills(ctx,600,360,{time:'day'});
      if(new Set(ctx.getImageData(0,280,600,80).data).size<30)throw Error('Classic');
      const image=()=>ctx.getImageData(0,280,600,80).data;
      const hills=image(),geometry=classicLandGeometry(600,360,false);
      const zones=[0,0,0];let texture=0,count=0;
      for(let i=0;i<geometry.data.length;i+=8){
        if(!geometry.data[i+6])continue;
        if(!Array.from(geometry.data.slice(i,i+8)).every(Number.isFinite))throw Error('Niepoprawna geometria');
        const forest=geometry.data[i+1];zones[forest<.15?0:forest>.8?2:1]++;
        texture+=Math.abs(geometry.data[i+7]);count++;
      }
      if(zones.some(n=>n<100)||texture/count<.001||geometry.data.length!==geometry.width*geometry.height*8)throw Error('Polany, granica lasu, zagajniki, trawa lub rozmiar cache '+zones);
      classicHills(ctx,600,360,{time:'night'});
      const night=image();
      if(classicLandGeometry(600,360,false)!==geometry)throw Error('Przebudowa geometrii przy zmianie światła');
      classicLandGeometry(390,800,false);
      if(classicLandGeometry(600,360,false)!==geometry)throw Error('Konflikt cache tła i podglądu');
      if(night.reduce((n,x,i)=>n+(i%4===3?0:x),0)>=hills.reduce((n,x,i)=>n+(i%4===3?0:x),0))throw Error('Światło nocne Classic');
      classicHills(ctx,600,360,{time:'day'},{landscape:'mountains'});
      if(image().filter((x,i)=>x!==hills[i]).length<3000)throw Error('Wariant Classic');
      const c=document.createElement('canvas'),r=new SkyRenderer(c,{webgl2:true});
      r.setQuality('high');r.resize(600,360);
      const s=buildSkyTarget({t:Date.UTC(2026,5,21,12),lat:0,lon:0,hfov:1.8,physical:true,cond:'sunny'});
      function draw(scenery){
        r.draw(s,{time:0,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,
          hfov:1.8,hMin:-.145,hMax:.94,front:-.1,par:[0,0],scenery,snap:true});
        ctx.drawImage(c,0,0,600,360);
        return ctx.getImageData(0,300,600,60).data;
      }
      const hill=ctx.getImageData(0,260,600,100);
      const off=draw(0),on=draw(1),rolling=draw(2);
      if(rolling.filter((x,i)=>x!==on[i]).length<3000)throw Error('Wariant Physical Sky');
      if(r.failed||r.gl.getError()||on.filter((x,i)=>x!==off[i]).length<5000)throw Error('Physical '+[r.failed,c.width,c.height,on.filter((x,i)=>x!==off[i]).length]);
      ctx.putImageData(hill,0,150);
      r.dispose();
    }""",[(base/f).read_text() for f in ['ha-lab-ui.js','ha-cielo-lab.js']])
    print("Classic i Physical Sky OK")
    import sys
    if len(sys.argv)>1:
        page.screenshot(path=sys.argv[1],clip={'x':0,'y':150,'width':600,'height':210})
    browser.close()
