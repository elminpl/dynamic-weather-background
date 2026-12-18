"""Dane HA, kontrast terenu i światło Księżyca w rzeczywistym shaderze WebGL."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from sky_glsl import expand_shaders

source = expand_shaders((Path(__file__).resolve().parents[1]/'experimental/ha-cielo-lab.js').read_bytes()).decode()
# Izolacja dodatkowego światła chmur bez zmiany tarczy ani atmosfery.
source = source.replace('float flux=uPhysical*uNight', 'float flux=uBoltSeed*uPhysical*uNight')
source += '\nexport {labObservations};'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page = browser.new_page()
    print(page.evaluate("""async src=>{
      const {buildSkyTarget,SkyRenderer,labObservations}=await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
      const check=(ok,name)=>{if(!ok)throw Error(name)};
      const obs=labObservations({states:{v:{state:'800',attributes:{unit_of_measurement:'m'}},
        r:{state:'unavailable'}}},{visibility_entity:'v',precipitation_rate_entity:'r'},
        {precipitation_rate:.5,precipitation_rate_unit:'in/h',temperature:50,dew_point:41,temperature_unit:'°F'});
      check(obs.precip===12.7&&obs.visibilityKm===.8&&obs.spread===5,'jednostki');
      const missing=labObservations({states:{}},{},{precipitation:5,precipitation_unit:'mm',visibility:-1,visibility_unit:'km'});
      check(missing.precip===undefined&&missing.visibilityKm===undefined,'braki');
      const sky=(cond,o={})=>buildSkyTarget({t:Date.UTC(2026,5,21,12),lat:0,lon:0,yaw:0,hfov:2,physical:true,cond,...o});
      check(sky('cloudy',{humidity:99,spread:.1}).fog>sky('cloudy',{humidity:50,spread:8}).fog,'rosa');
      const c=document.createElement('canvas'),r=new SkyRenderer(c),gl=r.gl;
      r.setQuality('medium');r.resize(384,216);
      function pixels(s,light=0){
        r.draw(s,{time:1,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:light,
          hfov:2,hMin:-.145,hMax:.94,front:-.096,par:[0,0],scenery:1,snap:true});
        const data=new Uint8Array(c.width*c.height*4);
        gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
        check(!gl.getError()&&!r.failed,'GL');
        return data.filter((_,i)=>i%4===0);
      }
      const diff=(a,b)=>a.reduce((n,x,i)=>n+Math.abs(x-b[i]),0);
      for(const cond of ['rainy','snowy','snowy-rainy','hail']){
        const sample=precip=>sky(cond,{precip,visibilityKm:10});
        const dry=sample(0), light=sample(.2), heavy=sample(15);
        check(!dry.rain&&!dry.snow&&!dry.hail&&heavy.rain+heavy.snow+heavy.hail>light.rain+light.snow+light.hail,cond);
        check(diff(pixels(dry),pixels(heavy))>500,cond+' piksele');
      }
      function contrast(visibilityKm){
        const p=pixels(sky('cloudy',{visibilityKm}));
        let sum=0;
        for(let i=c.width;i<c.width*Math.floor(c.height*.2);i++)sum+=Math.abs(p[i]-p[i-c.width]);
        return sum;
      }
      const far=contrast(30),near=contrast(.3);
      check(near<far,'kontrast '+[near,far]);
      const moon=cond=>({...sky(cond,{t:Date.UTC(2026,5,21,0)}),moonFrac:1,moonVis:1,moonDir:[0,.4,.9165]});
      const impact=s=>diff(pixels(s,0),pixels(s,1));
      const lit=impact(moon('partlycloudy'));
      check(lit>100&&impact(moon('clear-night'))===0&&impact({...moon('cloudy'),moonVis:0})===0,'światło '+lit);
      r.dispose();
      return {far,near,lit};
    }""",source))
    browser.close()
