"""Pełne przebiegi diagnostyki w Chromium. Rozmiary ekranów są symulowane."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]/'experimental'
sources=[(base/name).read_text() for name in ['ha-lab-ui.js','ha-cielo-lab.js']]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label,w,h,goal in [('P30',360,780,15),('Telefon',390,844,30),('PC',1920,1080,60)]:
        if len(sys.argv)>1 and label not in sys.argv[1:]:continue
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=goal!=60,device_scale_factor=2 if goal!=60 else 1)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.route('http://diagnostics.test/**',lambda r:r.fulfill(content_type='text/html',body='<hui-view></hui-view>'))
        page.goto('http://diagnostics.test/weather-lab/cielo?dwb_debug=1')
        page.evaluate("""async ([sources,goal])=>{
          for(const src of sources)await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
          const card=window.lab=document.createElement('dwb-cielo-lab');
          card.setConfig({entity:'weather.test',engine:'physical',background:true,quality:goal===15?'p30':goal===60?'lite':'auto'});
          card.hass={user:{id:'test'},language:'pl',config:{latitude:50,longitude:0,time_zone:'UTC'},
            states:{'weather.test':{state:'rainy',attributes:{wind_speed:15}}}};
          document.querySelector('hui-view').append(card);
          await new Promise(requestAnimationFrame);
          card.$('benchStart').click();
          if(!card.renderer.software||card.$('benchTarget').disabled)throw Error('SwiftShader');
          // Tylko w teście dopuszczamy animację programową.
          card.renderer.software=false;card.dirty=true;
          // Przed pomiarem zakończ pierwszą kompilację i wypełnienie bufora.
          await new Promise(requestAnimationFrame);
          const gl=card.renderer.gl;
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
          if(card.canvas.style.visibility!=='visible')throw Error(card.$('status').textContent);
          card.$('benchTarget').value=String(goal);
          card.$('benchStart').click();
          if(!card.$('benchTarget').disabled)throw Error('start');
        }""",[sources,goal])
        page.wait_for_function("!lab.$('benchTarget').disabled",timeout=45000)
        result=page.evaluate("lab.$('benchResult').textContent")
        print(label+' (symulowany ekran, SwiftShader)',result,flush=True)
        assert f'/ {goal} FPS' in result and 'P95' in result and not errors,(result,errors)
        assert 'GPU' in result,result
        if goal==60:
            page.evaluate("async()=>{const el=lab.$('engine');el.value='classic';el.dispatchEvent(new Event('change'));await new Promise(requestAnimationFrame);lab.$('benchStart').click();}")
            page.wait_for_function("!lab.$('benchTarget').disabled",timeout=45000)
            result=page.evaluate("lab.$('benchResult').textContent")
            print('Classic',result,flush=True)
            assert 'P95' in result and 'Classic' in result and not errors
        page.close()
    browser.close()
