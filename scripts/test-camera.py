"""Test karty HA i nakładki kamery na syntetycznej północnej szerokości."""
from pathlib import Path
from playwright.sync_api import sync_playwright

source = (Path(__file__).resolve().parents[1]/'experimental/ha-cielo-lab.js').read_text()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':960,'height':640})
    page.set_content('<hui-view></hui-view>')
    print(page.evaluate("""async source=>{
      await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
      const card=document.createElement('dwb-cielo-lab'), $=card.$;
      card.setConfig({entity:'weather.test',background:true});
      card.hass={config:{latitude:50,longitude:0,time_zone:'UTC'},states:{}};
      $('motion').checked=false;
      $('date').value='2026-01-15';
      $('hour').value='00:00';
      $('period').value='custom';
      card.fixedDate=true;
      $('cond').value='clear-night';
      $('quality').value='high';
      document.querySelector('hui-view').append(card);
      const ctx=card.overlay.getContext('2d'), texts=[];
      const write=ctx.fillText.bind(ctx);
      ctx.fillText=(...args)=>{texts.push(args);write(...args)};
      function set(id,value){
        const el=$(id);
        if(el.type==='checkbox') el.checked=value; else el.value=value;
        for(const type of ['input','change']) el.dispatchEvent(new Event(type,{bubbles:true}));
      }
      let now=1000;
      function draw(ms=50){
        now+=ms;
        cancelAnimationFrame(card.raf);
        card.tick(now);
        if(card.canvas.style.visibility!=='visible') throw Error($('status').textContent);
        return card.camera;
      }
      if($('grid')||$('fov')||$('el')) throw Error('Stary panel');
      set('names',true);
      draw();
      const renderer=card.renderer;
      const render=renderer.draw.bind(renderer);
      let frame,view;
      renderer.draw=(s,v)=>{frame=s;view=v};
      set('scale',1); draw();draw(400);
      if(Math.abs(frame.discScale-3.5)>.01||!card.travel) throw Error('Skok skali');
      draw(500);
      if(frame.discScale!==1) throw Error('1×');
      set('scale',12);draw();draw(900);
      if(frame.discScale!==12||view.scenery!==2||view.hMin>=0) throw Error('12× lub krajobraz');
      card.config.landscape='mountains';card.dirty=true;draw();
      if(view.scenery!==2)throw Error('Migracja starego wyboru gór');
      card.config.landscape='hills';card.dirty=true;draw();
      for(let deg=0;deg<360;deg+=45){
        set('dir',deg);draw();draw(500);
        if(!card.travel || frame.framing[0]===deg*Math.PI/180) throw Error('Skok kierunku');
        draw(1800);
        if(+$('az').value!==deg || Math.abs(frame.framing[0]-deg*Math.PI/180)>1e-6)
          throw Error('Kierunek '+deg);
      }
      set('az',359);
      for(let i=0;i<20;i++) draw(60);
      if($('dir').value!=='custom') throw Error('Własny azymut');
      set('az',1);draw();
      if(frame.framing[0]<6.26||frame.framing[0]>6.31) throw Error('Przejście przez północ');
      set('az',360);
      for(let i=0;i<20;i++) draw(60);
      renderer.draw=render;
      card.guideKey=null;
      texts.length=0;card.dirty=true;draw();
      if($('dir').value!=='0'||card.travel) throw Error('Północ');
      const polar=texts.find(t=>t[0]==='Polarna');
      if(!polar||Math.abs(polar[1]-486)>15||Math.abs(polar[2]-284)>15) throw Error('Polarna '+polar);
      const gl=card.renderer.gl;
      const x=Math.round((polar[1]-6)*gl.drawingBufferWidth/960);
      const y=Math.round((644-polar[2])*gl.drawingBufferHeight/640);
      const pixels=new Uint8Array(4*9*9);
      gl.readPixels(x-4,y-4,9,9,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      const red=pixels.filter((_,i)=>i%4===0);
      if(Math.max(...red)-Math.min(...red)<30) throw Error('Brak gwiazdy pod etykietą');
      set('names',false);texts.length=0;draw();
      if(getComputedStyle(card.overlay).display!=='none') throw Error('Ukrycie');
      card.media={matches:true};
      set('dir',90);draw();
      if(card.travel||card.camera.yaw!==Math.PI/2) throw Error('Ograniczenie ruchu');
      if($('engine').querySelector('[value=cielo]'))throw Error('Stary silnik');
      set('engine','physical');set('dir','auto');draw();
      if(card.camera.yaw!==Math.PI) throw Error('Auto');
      renderer.draw=(s,v)=>{frame=s;view=v};
      function readFrame(v){
        render(frame,v);
        const data=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
        gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,data);
        return data;
      }
      set('hour','12:00');set('cond','sunny');
      card.hass={config:card._hass.config,states:{'weather.test':{state:'cloudy',
        attributes:{wind_bearing:'W',wind_speed:18,wind_speed_unit:'km/h'}}}};
      set('dir',0);draw();
      if(Math.abs(frame.windDir[0]+1)>1e-6||Math.abs(frame.windDir[1])>1e-6||
         Math.abs(frame.windSpeed-.11)>1e-6) throw Error('Wiatr z zachodu');
      const width=gl.drawingBufferWidth, step=64;
      const ridge=yaw=>{
        frame.framing[0]=yaw;
        return readFrame(view).slice(0,width*Math.floor(gl.drawingBufferHeight*.12)*4);
      };
      const d=step*view.hfov/width, a=ridge(2*Math.PI-d/2), b=ridge(d/2);
      let same=0,shift=0;
      for(let i=0;i<a.length;i+=4){
        if(i/4%width>=width-step) continue;
        same+=Math.abs(a[i]-b[i]);
        shift+=Math.abs(a[i+4*step]-b[i]);
      }
      if(shift>=same*.6) throw Error('Panorama '+[shift,same]);
      renderer.software=false; // Tylko w teście kontrolowanej animacji na SwiftShaderze.
      set('motion',true);
      for(const cond of ['lightning','lightning-rainy']){
        set('cond',cond);draw(100);
        if(view.bolt) throw Error('Ograniczenie ruchu');
        card.media={matches:false};
        for(let i=0;i<17&&!view.bolt;i++) draw(100);
        if(!view.bolt||!view.flash) throw Error(cond);
        const lit=readFrame(view), dark=readFrame({...view,bolt:0});
        if(lit.filter((n,i)=>n-dark[i]>35).length<20) throw Error('Brak kanału');
        set('motion',false);draw(100);
        if(view.flash||view.bolt) throw Error('Wyłącznik');
        card.media={matches:true};set('motion',true);
      }
      if($('bolts'))throw Error('Przełącznik');
      set('cond','live');set('motion',false);
      const update=(visibility,rate,snow)=>{
        card.hass={config:card._hass.config,states:{'weather.test':{state:'rainy',
          attributes:{snow_depth:snow,snow_depth_unit:'cm',visibility,visibility_unit:'km',precipitation_rate:rate,precipitation_rate_unit:'mm/h'}}}};
        draw();
        return frame;
      };
      const wet=update(12,5), dry=update(.5,0);
      if(!wet.rain||dry.rain||dry.extinction<=wet.extinction||!$('status').textContent.includes('0.5 km'))
        throw Error('Aktualizacja pomiarów HA');
      const snowGround=update(12,0,10);
      if(snowGround.land[2]<.95)throw Error('Pomiar śniegu na gruncie');
      if(update(12,0,0).land[2]!==0)throw Error('Zerowa pokrywa');
      update(.5,0);
      set('cond','rainy');draw();
      if(!frame.rain||frame.extinction===dry.extinction) throw Error('Scenariusz ręczny');
      card.remove();
      if(card.overlay.parentNode.localName!=='ha-card') throw Error('Demontaż');
      return polar;
    }""",source))
    browser.close()
