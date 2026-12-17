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
      function draw(){
        cancelAnimationFrame(card.raf);
        card.tick(performance.now());
        if(card.canvas.style.visibility!=='visible') throw Error($('status').textContent);
      }
      set('grid',true);set('names',true);set('el',50);set('fov',90);
      for(let deg=0;deg<360;deg+=45){
        set('dir',deg);draw();
        if(+$('az').value!==deg || Math.abs(card.target.framing[0]-deg*Math.PI/180)>1e-6)
          throw Error('Kierunek '+deg);
      }
      set('az',359);draw();
      if($('dir').value!=='custom') throw Error('Własny azymut');
      set('az',360);texts.length=0;draw();
      if($('dir').value!=='0'||!texts.some(t=>t[0]==='N 0°'&&t[1]===483))
        throw Error('Północ');
      const polar=texts.find(t=>t[0]==='Polarna');
      if(!polar||Math.abs(polar[1]-486)>15||Math.abs(polar[2]-324)>15) throw Error('Polarna '+polar);
      const gl=card.renderer.gl;
      const x=Math.round((polar[1]-6)*gl.drawingBufferWidth/960);
      const y=Math.round((644-polar[2])*gl.drawingBufferHeight/640);
      const pixels=new Uint8Array(4*9*9);
      gl.readPixels(x-4,y-4,9,9,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      const red=pixels.filter((_,i)=>i%4===0);
      if(Math.max(...red)-Math.min(...red)<30) throw Error('Brak gwiazdy pod etykietą');
      set('names',false);texts.length=0;draw();
      if(texts.some(t=>t[0]==='Polarna')||card.overlay.hidden) throw Error('Siatka');
      set('grid',false);draw();
      if(getComputedStyle(card.overlay).display!=='none') throw Error('Ukrycie');
      set('grid',true);set('el',80);set('fov',20);draw();
      if(!texts.some(t=>t[0]==='75°')) throw Error('Wysokość');
      set('engine','cielo');draw();
      if(!card.overlay.hidden||!$('dir').closest('details').hidden) throw Error('Cielo');
      set('engine','physical');set('dir','auto');draw();
      if(card.target.framing[0]!==Math.PI) throw Error('Auto');
      card.remove();
      if(card.overlay.parentNode.localName!=='ha-card') throw Error('Demontaż');
      return polar;
    }""",source))
    browser.close()
