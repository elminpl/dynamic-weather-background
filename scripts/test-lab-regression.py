"""Pasywny pomiar na DOM, migracja Cielo, podgląd Classic i ciągłość chmur."""
from pathlib import Path
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]/'experimental'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':720,'height':480})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.route('http://lab.test/**',lambda r:r.fulfill(content_type='text/html',body='''
      <style>hui-view,hui-sections-view,hui-card{display:block;height:300px}</style>
      <home-assistant><hui-view><hui-sections-view><hui-card>OK</hui-card></hui-sections-view></hui-view></home-assistant>'''))
    page.goto('http://lab.test/dashboard-dom/a' + '?dwb_debug=1')
    page.evaluate("""async src=>{
      document.querySelector('home-assistant').hass={user:{id:'test'},language:'pl'};
      const {classicClouds}=await import(URL.createObjectURL(new Blob([src+'\\nexport {classicClouds}'],{type:'text/javascript'})));
      const c=document.createElement('canvas');c.width=640;c.height=380;
      document.body.prepend(c);
      const ctx=c.getContext('2d');
      function draw(t){
        ctx.fillStyle='#7299c1';ctx.fillRect(0,0,640,380);
        classicClouds(ctx,640,380,{time:'day'},{cloud_speed:42,cloud_speed_secondary:68,cloud_opacity:95},65,t);
        return c.toDataURL();
      }
      const first=draw(0);
      if(draw(3)===first||draw(0)!==first)throw Error('Chmury');
      history.pushState(null,'','/dashboard-dom/b');
      window.dispatchEvent(new CustomEvent('location-changed'));
    }""",(base/'ha-lab-ui.js').read_text())
    page.locator('canvas').screenshot(path='/tmp/classic-lab-test.png')
    page.locator('summary').click()
    page.wait_for_function("document.querySelector('textarea').value.includes('+860')",timeout=3000)
    log=page.locator('textarea').input_value()
    assert 'outside profile' in log and 'animations=0' in log and 'card=8,' in log
    assert not page.locator('dwb-cielo-lab,[inert]').count()
    assert not errors,errors
    browser.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':600,'height':420})
    def serve(r):
        name=r.request.url.split('/')[-1] or 'index.html'
        if name in ('ha-lab-ui.js','ha-cielo-lab.js','dwb-plants.js','preview-timing.js','preview-auto.js','preview-demo.js','index.html'):
            r.fulfill(path=base/name,content_type='text/javascript' if name.endswith('.js') else 'text/html')
        else:
            r.abort()
    page.route('http://lab.test/**',serve)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto('http://lab.test/experimental/')
    page.locator('#demo').uncheck()
    assert page.locator('#quality').input_value()=='auto'
    page.locator('#quality').select_option('medium')
    assert page.locator('#engine option').evaluate_all('(opts)=>opts.map(o=>o.value)')==['physical','classic']
    page.locator('#motion').uncheck()
    assert not errors,errors
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL')",timeout=30000)
    page.evaluate("""async()=>{
      const {SkyRenderer}=await import('./ha-cielo-lab.js');
      const draw=SkyRenderer.prototype.draw;
      window.previewFrames=[];
      SkyRenderer.prototype.draw=function(s,v){
        draw.call(this,s,v);
        const data=new Uint8Array(this.canvas.width*40*4);
        this.gl.readPixels(0,0,this.canvas.width,40,this.gl.RGBA,this.gl.UNSIGNED_BYTE,data);
        previewFrames.push({land:s.land,yaw:s.framing[0],hash:data.reduce((n,x)=>Math.imul(n^x,16777619),2166136261),renderer:this});
      };
    }""")
    def azimuth(deg):
        page.locator('#azimuth').evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(deg))
        page.wait_for_function("v=>document.querySelector('#bearing').value.startsWith(v+'°')",arg=deg%360)
    frames=[]
    for deg in [0,90,360]:
        count=page.evaluate('previewFrames.length')
        azimuth(deg)
        page.wait_for_function('n=>previewFrames.length>n',arg=count)
        frames.append(page.evaluate('previewFrames.at(-1).hash'))
    assert frames[0]!=frames[1] and frames[0]==frames[2],frames
    assert page.evaluate('previewFrames.every(f=>f.renderer===previewFrames[0].renderer)')
    assert page.evaluate('Math.abs(previewFrames[1].yaw-Math.PI/2)<1e-8')
    def preview_input(selector,value):
        count=page.evaluate('previewFrames.length')
        page.locator(selector).fill(str(value))
        page.wait_for_function('n=>previewFrames.length>n',arg=count)
    summer_green=page.evaluate('previewFrames.at(-1).land[0]')
    preview_input('#date','2026-01-21')
    winter_hash=page.evaluate('previewFrames.at(-1).hash')
    assert page.evaluate('previewFrames.at(-1).land[0]')<summer_green-.7
    preview_input('#snowDepth',10)
    assert page.evaluate('previewFrames.at(-1).land[2]')>.95
    assert page.evaluate('previewFrames.at(-1).hash')!=winter_hash
    preview_input('#snowDepth',0)
    assert page.evaluate('previewFrames.at(-1).hash')==winter_hash
    page.evaluate('window.grove=previewFrames.at(-1).renderer.plants;window.groveCalls=grove.calls')
    n=page.evaluate('previewFrames.length')
    page.locator('#plants').uncheck()
    page.wait_for_function('n=>previewFrames.length>n',arg=n)
    assert page.evaluate('grove.calls===groveCalls&&previewFrames.at(-1).renderer.plants===grove')
    page.locator('#plants').check()
    page.wait_for_function('grove.calls>groveCalls')
    assert page.evaluate('previewFrames.at(-1).renderer.plants===grove')
    print('OK: porównanie roślinności 3D włącz/wyłącz bez restartu zasobów')
    page.locator('#engine').select_option('classic')
    page.wait_for_function("document.querySelector('#status').textContent.includes('Canvas 2D')",timeout=5000)
    def terrain():
        return page.locator('#classic').evaluate("el=>{const c=el.getContext('2d'),d=c.getImageData(0,el.height-40,el.width,40).data;return d.reduce((n,x)=>Math.imul(n^x,16777619),2166136261)}")
    north=terrain()
    azimuth(90)
    east=terrain()
    azimuth(360)
    assert north!=east and north==terrain(),[north,east,terrain()]
    print('OK: azymut podglądu WebGL i Classic 0/90/360°, ciągłość renderera')
    page.locator('#motion').check()
    page.wait_for_function("document.querySelector('#status').textContent.includes('kl./s zleceń')",timeout=10000)
    status=page.locator('#status').text_content()
    assert 'Canvas 2D' in status and 'limit 20 kl./s' in status,status
    assert 'Classic — brak pomiaru' in page.locator('#gpuStatus').text_content()
    page.locator('#engine').select_option('physical')
    page.wait_for_function("document.querySelector('#status').textContent.includes('zastępczy Classic (wybrano medium)')",timeout=10000)
    assert page.locator('#physical').evaluate("el=>getComputedStyle(el).visibility")=='hidden'
    assert page.locator('#classic').evaluate("el=>getComputedStyle(el).visibility")=='visible'
    page.locator('#gpu').uncheck()
    page.wait_for_function("document.querySelector('#gpuStatus').textContent==='GPU: wyłączony'")
    print('OK: licznik zleceń, limit Classic i jawny fallback programowego WebGL')
    assert not errors,errors
    browser.close()
