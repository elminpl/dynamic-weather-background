"""Raport startu dotykowego Medium, brak timera i kopiowanie w prawdziwym podglądzie."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'experimental'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':600,'height':420},has_touch=True,is_mobile=True)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copiedAuto=text}}})")
    def serve(route):
        name=route.request.url.split('/')[-1] or 'index.html'
        if name not in ['index.html','ha-lab-ui.js','ha-cielo-lab.js','dwb-plants.js','preview-timing.js','preview-auto.js','preview-demo.js']:
            route.abort();return
        data=(root/name).read_text()
        if name=='index.html':data=data.replace('id="motion" type="checkbox" checked','id="motion" type="checkbox"')
        if name=='ha-cielo-lab.js':data+='\nSkyRenderer.prototype.draw=function(){window.testRenderer=this};const sample=SkyPacing.prototype.sample;SkyPacing.prototype.sample=function(...args){window.testPacing=this;return sample.apply(this,args)};'
        route.fulfill(body=data,content_type='text/html' if name.endswith('.html') else 'text/javascript')
    page.route('http://trace.test/**',serve)
    page.goto('http://trace.test/')
    page.locator('#demo').uncheck()
    page.wait_for_function('window.testRenderer')
    page.locator('#gpu').uncheck()
    page.evaluate("""()=>{
      testRenderer.software=false;
      const extension=testRenderer.gl.getExtension.bind(testRenderer.gl);
      testRenderer.gl.getExtension=n=>n.startsWith('EXT_disjoint_timer_query')?null:extension(n);
    }""")
    page.locator('#quality').select_option('auto')
    page.locator('#autoTrace summary').click()
    page.wait_for_function("document.querySelector('#autoTrace pre').textContent.includes('START 3:medium/30fps')")
    page.locator('#motion').check()
    page.wait_for_function("document.querySelector('#autoTrace pre').textContent.includes('aktywne Auto=true')")
    page.wait_for_function("document.querySelector('#autoTrace pre').textContent.includes('ROZGRZEWKA')")
    page.wait_for_function("document.querySelector('#autoTrace pre').textContent.includes('awans=')",timeout=12000)
    page.locator('#autoTrace button').click()
    page.wait_for_function('window.copiedAuto')
    report=page.evaluate('window.copiedAuto')
    for value in ['auto-trace-4','pointer:coarse=true','limit=4:high/30fps','timer=unsupported','enabled=true','odczyt=—ms','START 3:medium','awans=','prognoza=brak timera']:
        assert value in report,(value,report)
    assert 'SPADEK' not in report,report
    page.evaluate('testPacing.level=testPacing.ceiling;testPacing.stable=9')
    page.wait_for_function("document.querySelector('#autoTrace pre').textContent.includes('Teraz: 4:high/30fps/950000px · awans=osiągnięto limit')")
    page.wait_for_function('testPacing.stable===0',timeout=12000)
    page.wait_for_function("document.querySelector('#autoTrace pre').textContent.includes('prognoza=nie dotyczy (limit)')")
    page.locator('#autoTrace button').click()
    page.wait_for_function("window.copiedAuto.includes('prognoza=nie dotyczy (limit)')")
    assert 'awans=osiągnięto limit' in page.evaluate('window.copiedAuto')
    page.locator('#quality').select_option('high')
    page.wait_for_function("document.querySelector('#autoTrace pre').textContent.includes('RĘCZNY high')")
    page.locator('#quality').select_option('auto')
    page.wait_for_function("(document.querySelector('#autoTrace pre').textContent.match(/START 3:medium/g)||[]).length>=3")
    assert not errors,errors
    print('OK: pointer:coarse Medium to start, nie spadek; limit High, brak timera bez fałszywego 0 ms, aktywny Auto, kopiowanie i ręczny High/Auto. Draw kontrolowane w SwiftShader.')
    browser.close()
