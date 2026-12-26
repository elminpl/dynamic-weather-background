"""Sezony, jednostki pokrywy i odróżnienie śniegu na gruncie od opadu, oba silniki."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'experimental'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    print(page.evaluate("""async ([sky,ui])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      const {landState,landSnow,labObservations,buildSkyTarget,SkyRenderer}=await load(sky+'\\nexport {landSnow,labObservations};');
      const {classicHills}=await load(ui+'\\nexport {classicHills};');
      const check=(v,s)=>{if(!v)throw Error(s)};
      const snow=(a,h={},c={})=>landSnow(h,c,a);
      for(const [unit,value] of [['cm',10],['mm',100],['m',.1],['in',10/2.54],['ft',10/30.48]]){
        check(Math.abs(snow({snow_depth:value,snow_depth_unit:unit}).snowCm-10)<1e-8,'jednostka '+unit);
      }
      for(const value of [-1,'unavailable','unknown','',null,true,Infinity])check(snow({snow_depth:value,snow_depth_unit:'cm'}).groundSnow===undefined,'brak '+value);
      for(const unit of [undefined,'mm/h','constructor','__proto__'])check(snow({snow_depth:5,snow_depth_unit:unit}).groundSnow===undefined,'błędna jednostka');
      check(snow({snow_depth:0,snow_depth_unit:'cm'}).groundSnow===0,'zmierzone zero');
      check(snow({snow_coverage:40}).groundSnow===.4,'pokrycie');
      check(snow({snow_cover:50,snow_cover_unit:'%'}).groundSnow===.5,'procent');
      check(snow({snow_cover:50}).groundSnow===undefined,'nieznana jednostka pokrycia');
      const h={states:{s:{state:'0',attributes:{unit_of_measurement:'cm'}}}},cfg={snow_depth_entity:'s'};
      check(snow({snow_depth:10,snow_depth_unit:'cm'},h,cfg).groundSnow===0,'priorytet czujnika i zero');
      h.states.s.state='unavailable';
      check(snow({snow_depth:10,snow_depth_unit:'cm'},h,cfg).snowCm===10,'fallback weather');
      check(labObservations(h,cfg,{snow_depth:2,snow_depth_unit:'cm'}).snowCm===2,'adapter');
      const june=Date.UTC(2026,5,21,12),winter=Date.UTC(2026,0,15,12),autumn=Date.UTC(2026,9,20,12);
      check(landState(june,50)[0]>landState(winter,50)[0]+.7,'północ');
      check(landState(june,-50)[0]<landState(winter,-50)[0]-.7,'południe');
      check(landState(june,0)[0]===landState(winter,0)[0]&&landState(winter,0)[1]===0,'równik');
      const base=buildSkyTarget({t:june,lat:50,lon:0,yaw:0,hfov:1.9,physical:true,cond:'sunny'});
      check(buildSkyTarget({t:winter,lat:50,lon:0,hfov:1.9,physical:true,cond:'snowy',tempC:-10}).land[2]===0,'opad i mróz nie mierzą pokrywy');
      const states=[landState(june,50),landState(winter,50),landState(autumn,50),landState(winter,50,1)];
      const metrics=p=>{let r=0,g=0,b=0;for(let i=0;i<p.length;i+=4){r+=p[i];g+=p[i+1];b+=p[i+2]}const n=p.length/4;return {green:(g-r)/n,light:(r+g+b)/n/3}};
      const verify=(images,name)=>{const a=images.map(metrics);check(a[0].green>a[1].green+2,name+' zieleń '+JSON.stringify(a));check(a[3].light>a[1].light+15,name+' śnieg '+JSON.stringify(a));check(images[0].some((x,i)=>x!==images[2][i]),name+' jesień');return a};
      const result={};
      for(const webgl2 of [false,true]){
        const c=document.createElement('canvas'),r=new SkyRenderer(c,{webgl2});r.setQuality('medium');r.resize(320,200);
        const gl=r.gl;
        const images=states.map(land=>{
          r.draw({...base,land},{time:0,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:2,snap:true});
          const p=new Uint8Array(c.width*32*4);gl.readPixels(0,0,c.width,32,gl.RGBA,gl.UNSIGNED_BYTE,p);
          check(!r.failed&&!gl.getError(),'GL');return p;
        });
        result[webgl2?'WebGL2':'WebGL1']=verify(images,'WebGL');r.dispose();
      }
      const c=document.createElement('canvas');c.width=600;c.height=360;const ctx=c.getContext('2d');
      const images=states.map(land_state=>{
        ctx.fillStyle='#b0c7ca';ctx.fillRect(0,0,600,360);
        classicHills(ctx,600,360,{time:'day'},{land_state});
        return ctx.getImageData(0,328,600,32).data;
      });
      result.Classic=verify(images,'Classic');
      let paints=0;const paint=CanvasRenderingContext2D.prototype.putImageData;
      CanvasRenderingContext2D.prototype.putImageData=function(...a){paints++;return paint.apply(this,a)};
      for(const dt of [0,100]){
        ctx.fillStyle='#b0c7ca';ctx.fillRect(0,0,600,360);
        classicHills(ctx,600,360,{time:'day'},{land_state:landState(june+dt,50)});
      }
      check(paints===1,'Cache sezonu nie przebudowuje obrazu co klatkę '+paints);
      return result;
    }""",[(root/f).read_text() for f in ['ha-cielo-lab.js','ha-lab-ui.js']]))
    browser.close()
