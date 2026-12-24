"""Podgląd burzy: rzeczywiste parametry obu silników, animacja i reduced motion."""
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]/'experimental'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':600,'height':420})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("window.requestAnimationFrame=fn=>{window.frame=fn;return 1};window.cancelAnimationFrame=()=>{};window.captures=[]")
    def serve(route):
        name=route.request.url.split('/')[-1] or 'index.html'
        if name in ['index.html','ha-lab-ui.js','ha-cielo-lab.js','dwb-plants.js','preview-timing.js','preview-auto.js','preview-demo.js']:
            route.fulfill(path=base/name,content_type='text/html' if name.endswith('.html') else 'text/javascript')
        else:route.abort()
    page.route('http://storm.test/**',serve)
    page.goto('http://storm.test/experimental/')
    page.wait_for_function("typeof window.frame==='function'",polling=50)
    page.evaluate("""async()=>{
      const {SkyRenderer}=await import('./ha-cielo-lab.js');
      const setup=SkyRenderer.prototype._setup;
      SkyRenderer.prototype._setup=function(){setup.call(this);this.software=false};
      SkyRenderer.prototype.draw=function(s,v){captures.push({engine:'physical',...v})};
      const {SkyRenderer:Classic}=await import('./ha-lab-ui.js');
      Classic.prototype.draw=function(s,c,q){captures.push({engine:'classic',enabled:c.lightning,scene:s.lightning,flash:q.flash})};
      window.time=1000;
      window.tick=()=>{time+=50;frame(time)};
    }""")
    page.locator('#weather').select_option('lightning-rainy')
    page.evaluate('for(let i=0;i<45;i++)tick()')
    assert page.evaluate("captures.some(x=>x.engine==='physical'&&x.flash>0&&x.bolt>0)")
    page.locator('#motion').uncheck();page.evaluate('tick()')
    assert page.evaluate('captures.at(-1).bolt===0&&captures.at(-1).flash===0')
    page.locator('#motion').check()
    page.emulate_media(reduced_motion='reduce')
    page.evaluate('tick()')
    assert page.evaluate('captures.at(-1).bolt===0&&captures.at(-1).flash===0')
    page.emulate_media(reduced_motion='no-preference')
    page.locator('#weather').select_option('sunny');page.evaluate('tick()')
    assert page.evaluate('captures.at(-1).bolt===0&&captures.at(-1).flash===0')
    page.locator('#engine').select_option('classic')
    page.locator('#weather').select_option('lightning-rainy');page.evaluate('tick()')
    assert page.evaluate("captures.at(-1).engine==='classic'&&captures.at(-1).enabled&&captures.at(-1).scene&&captures.at(-1).flash")
    page.locator('#motion').uncheck();page.evaluate('tick()')
    assert page.evaluate('!captures.at(-1).enabled&&!captures.at(-1).flash')
    assert not errors,errors
    print('OK: burza wysyła impuls i kanał do WebGL, Classic dostaje błyskawice, inne pogody/pauza/reduced motion je wyłączają (draw kontrolowane)')
    browser.close()
