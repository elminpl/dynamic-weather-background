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
        if name in ('ha-lab-ui.js','ha-cielo-lab.js','index.html'):
            r.fulfill(path=base/name)
        else:
            r.abort()
    page.route('http://lab.test/**',serve)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto('http://lab.test/experimental/')
    assert page.locator('#engine option').evaluate_all('(opts)=>opts.map(o=>o.value)')==['physical','classic']
    page.locator('#motion').uncheck()
    assert not errors,errors
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL')",timeout=30000)
    page.locator('#engine').select_option('classic')
    page.wait_for_function("document.querySelector('#status').textContent.includes('Canvas 2D')",timeout=5000)
    assert not errors,errors
    browser.close()
