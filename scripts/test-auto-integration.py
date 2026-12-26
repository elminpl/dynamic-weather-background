"""Auto w karcie i podglądzie: kontrolowane renderowanie, brak rozszerzenia, wspólny timer."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
base=root/'experimental'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':600,'height':420})
    page.route('http://auto.test/**',lambda r:r.fulfill(content_type='text/html',body='<hui-view></hui-view>'))
    page.goto('http://auto.test/weather-lab/cielo?dwb_debug=1')
    print(page.evaluate("""async sources=>{
      for(const src of sources)await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
      const card=document.createElement('dwb-cielo-lab');
      card.setConfig({entity:'weather.test',engine:'physical',background:true,quality:'p30'});
      card.hass={user:{id:'auto-test'},language:'pl',config:{latitude:50,longitude:0,time_zone:'UTC'},states:{}};
      document.querySelector('hui-view').append(card);
      const tick=t=>{cancelAnimationFrame(card.raf);card.tick(t)};
      tick(100);
      const r=card.renderer;
      if(!r.software)throw Error('Oczekiwano software w teście kontrolera');
      r.software=false;
      const extension=r.gl.getExtension.bind(r.gl);
      r.gl.getExtension=n=>n.startsWith('EXT_disjoint_timer_query')?null:extension(n);
      let frames=0,lastTime=-1;
      r.draw=(_s,v)=>{frames++;if(v.time<lastTime)throw Error('Restart czasu');lastTime=v.time};
      r.pending=()=>card.pacing?.level===4;
      card.$('quality').value='auto';
      const changes=[];let previous=3;
      for(let i=0;i<18000;i++){
        const t=1000+i*1000/120;tick(t);
        const level=card.pacing.level;
        if(level!==previous){changes.push(level);previous=level}
      }
      if(JSON.stringify(changes)!=='[4,3]')throw Error('Oscylacje '+changes);
      if(card.renderer!==r||!frames||!r.autoGpu||r.autoGpu.api)throw Error('Fallback');
      const meter=r.autoGpu;let disposed=0;
      const dispose=meter.dispose.bind(meter);meter.dispose=()=>{disposed++;dispose()};
      card.$('benchStart').click();
      if(card.gpu!==meter)throw Error('Drugi timer diagnostyki');
      card.stopTest();if(disposed)throw Error('Auto utraciło współdzielony timer');
      card.$('quality').value='high';tick(152000);
      if(card.pacing||r.autoGpu||disposed!==1)throw Error('Nie zakończono Auto');
      card.$('quality').value='auto';r.pending=()=>false;
      r.autoGpu={poll(){},sample(){},reading:()=>40,dispose(){}};
      for(let i=0;i<3200;i++)tick(153000+i*1000/120);
      if(card.pacing.level>=3)throw Error('Nie wykorzystano odczytów GPU');
      const gpuLevel=card.pacing.level;
      card.$('quality').value='high';tick(181000);
      card.$('quality').value='auto';
      r.autoGpu={poll(){},sample(){},reading:()=>null,hint:()=>2,dispose(){}};
      for(let i=0;i<300;i++)tick(182000+i*100);
      if(card.pacing.level!==3||card.pacing.cause!=='UI')throw Error('Obniżono jakość przy obciążeniu UI');
      r.autoGpu.reading=()=>50;
      let gpuWon=false;
      for(let i=0;i<240;i++){tick(212000+i*100);gpuWon ||= card.pacing.cause==='GPU'}
      if(!gpuWon||card.pacing.level>=3)throw Error('GPU nie ma pierwszeństwa');
      card.$('quality').value='cinema';tick(237000);
      if(card.pacing)throw Error('Ręczne Cinema zachowało kontroler Auto');
      card.$('quality').value='auto';r.pending=()=>false;
      r.autoGpu={poll(){},sample(){},reading:()=>5,dispose(){}};
      for(let i=0;i<1200;i++)tick(238000+i*100);
      if(card.pacing.level!==3||card.pacing.cause!=='UI')throw Error('Cinema → Auto z szybkim GPU obniżyło chmury');
      card.remove();
      return {changes,frames,gpuLevel,uiProtected:true,gpuWon,sharedTimer:true,manualPreserved:true,cinemaToAuto:true,healthyGpuWithoutHint:true,backend:'software WebGL, kontrolowane draw/fence/GPU'};
    }""",[(base/f).read_text() for f in ['ha-lab-ui.js','ha-cielo-lab.js']]))
    page.close()
    page=browser.new_page(viewport={'width':600,'height':420})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def serve(route):
        name=route.request.url.split('/')[-1] or 'index.html'
        if name in ['index.html','ha-lab-ui.js','ha-cielo-lab.js','dwb-plants.js','preview-timing.js','preview-auto.js','preview-demo.js']:
            route.fulfill(path=base/name,content_type='text/html' if name.endswith('.html') else 'text/javascript')
        else:route.abort()
    page.route('http://auto.test/**',serve)
    page.goto('http://auto.test/experimental/')
    page.locator('#demo').uncheck()
    page.locator('#motion').uncheck()
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL')",timeout=30000)
    page.locator('#gpu').uncheck()
    page.evaluate("""async()=>{
      const {SkyRenderer}=await import('./ha-cielo-lab.js');
      SkyRenderer.prototype.draw=function(){window.r=this};
      const {GpuTiming}=await import('./ha-lab-ui.js'),sample=GpuTiming.prototype.sample;
      GpuTiming.prototype.sample=function(...args){window.autoMeterEnabled=this.enabled;return sample.apply(this,args)};
    }""")
    page.locator('#quality').select_option('auto')
    page.wait_for_function('window.r')
    page.evaluate("""()=>{
      r.gl.finish();r.software=false;
      const original=r.gl.getExtension.bind(r.gl);
      r.gl.getExtension=n=>n.startsWith('EXT_disjoint_timer_query')?null:original(n);
    }""")
    page.evaluate('window.autoMeterEnabled=false')
    page.locator('#motion').check()
    page.wait_for_function('window.autoMeterEnabled===true',timeout=5000)
    page.locator('#gpu').check()
    page.wait_for_function("document.querySelector('#status').textContent.includes('Auto: klatki/fence')",timeout=5000)
    page.wait_for_function("document.querySelector('#gpuStatus').textContent.includes('brak rozszerzenia')",timeout=5000)
    assert 'auto → high' in page.locator('#status').text_content()
    page.locator('#quality').select_option('high')
    page.wait_for_function("!document.querySelector('#status').textContent.includes('auto →')",timeout=5000)
    assert not errors,errors
    native=page.evaluate("""async()=>{
      if(!PerformanceObserver.supportedEntryTypes.includes('longtask'))return {supported:false};
      const {GpuTiming}=await import('./ha-lab-ui.js'),probe=new GpuTiming(r.gl);
      await new Promise(resolve=>setTimeout(()=>{const end=performance.now()+120;while(performance.now()<end){}resolve()},0));
      await new Promise(resolve=>setTimeout(resolve,40));
      const hint=probe.hint(33);probe.dispose();return {supported:true,hint};
    }""")
    assert not native['supported'] or native['hint']==2,native
    print('Long Task w rzeczywistym Chromium:',native)
    print('OK: rzeczywisty podgląd ma Auto i jawny fallback bez timera; ręczny high zachowany (draw kontrolowane)')
    browser.close()
