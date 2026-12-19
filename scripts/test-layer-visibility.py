"""Widoczne piksele stałej warstwy pod kartami i nad tłem HA."""
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]/'experimental'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':480,'height':360})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.route('http://lab.test/**',lambda r:r.fulfill(content_type='text/html',body='''
      <style>body{margin:0;background:#111}home-assistant{display:block;background:#111}</style>
      <home-assistant></home-assistant>'''))
    page.goto('http://lab.test/weather-lab/a')
    sources=[(base/f).read_text() for f in ['ha-lab-ui.js','ha-cielo-lab.js']]
    page.evaluate("""async sources=>{
      const ha=document.querySelector('home-assistant');
      const root=ha.attachShadow({mode:'open'});
      root.innerHTML=`<style>
        header{position:fixed;inset:0 0 auto;height:56px;background:#202020;z-index:4}
        aside{position:fixed;inset:56px auto 0 0;width:56px;background:#282828;z-index:4}
        hui-view-container{display:block;position:relative;margin-left:56px;min-height:360px;background:#111}
        hui-view-background{position:absolute;inset:0;background:#111;z-index:-1}
        hui-view{display:block;min-height:360px;padding-top:56px}
        hui-sections-view{display:block;min-height:304px}
        ha-card{position:absolute;left:24px;top:80px;width:160px;height:80px;background:#ffff00}
      </style><header>HA</header><aside></aside><hui-view-container><hui-view-background></hui-view-background></hui-view-container>`;
      const container=root.querySelector('hui-view-container');
      const hass=ha.hass={user:{id:'test'},language:'pl',config:{latitude:50,longitude:0,time_zone:'UTC'},
        states:{'weather.test':{state:'cloudy',attributes:{wind_speed:15}}}};
      const views=[{path:'a'},{path:'b'},{path:'c'}];
      for(const src of sources)await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
      let card,view,now=0,clicks=0;
      let originalCanvas,originalParent,originalPortal;
      const previousViews=[];
      function render(){
        cancelAnimationFrame(card.raf);card.tick(now+=100);cancelAnimationFrame(card.raf);
        if(!card.renderer||card.renderer.failed)throw Error(card.$('status').textContent);
      }
      window.layerTest={
        mount(i){
          if(view)throw Error('remove first');
          view=Object.assign(document.createElement('hui-view'),{index:i,lovelace:{config:{views}},hass});
          const layout=document.createElement('hui-sections-view'),plate=document.createElement('ha-card');
          plate.textContent='Karta';plate.onclick=()=>clicks++;layout.append(plate);view.append(layout);container.append(view);
          card=document.createElement('dwb-cielo-lab');
          card.setConfig({entity:'weather.test',engine:'physical',background:true,quality:'lite',motion:false,hide_controls:true});
          card.hass=hass;
          card.$('cond').value='sunny';card.$('period').value='day';
          layout.append(card);render();
          if(!originalCanvas){
            originalCanvas=card.canvas;originalParent=card.canvas.parentNode;originalPortal=card.portal;
          }else if(card.canvas!==originalCanvas||card.canvas.parentNode!==originalParent||card.portal!==originalPortal)
            throw Error('zmiana warstwy');
          if(card.renderer.gl.getContextAttributes().preserveDrawingBuffer)throw Error('niepotrzebny bufor');
        },
        paint(color){
          const gl=card.renderer.gl;
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);
          gl.clearColor(...color,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.finish();
          if(gl.getError())throw Error('GL');
        },
        remove(i){
          history.pushState(null,'','/weather-lab/'+views[i].path);
          dispatchEvent(new CustomEvent('location-changed'));
          previousViews.push(view);view.remove();view=null;
          if(!originalPortal.isConnected||originalCanvas.parentNode!==originalParent)throw Error('odłączone tło');
        },
        clicks:()=>clicks,
        settle(){
          document.getAnimations().forEach(a=>a.finish());
          view.querySelector('hui-sections-view').getAnimations().forEach(a=>a.finish());
        },
        exit(){
          history.pushState(null,'','/other/a');dispatchEvent(new PopStateEvent('popstate'));
          if(view){previousViews.push(view);view.remove();view=null}
          if(originalPortal.isConnected)throw Error('pozostawiona warstwa');
          if(container.style.length)throw Error('pozostawiony styl kontenera '+container.getAttribute('style'));
          if(previousViews.some(v=>v.style.length))throw Error('pozostawiony styl widoku '+previousViews.map(v=>v.getAttribute('style')));
        }
      };
      layerTest.mount(0);
    }""",sources)

    def pixels(color, card=True):
        image=Image.open(BytesIO(page.screenshot())).convert('RGB')
        expected=tuple(round(c*255) for c in color)
        actual=image.getpixel((400,220))
        assert all(abs(a-b)<=1 for a,b in zip(actual,expected)), (actual,expected)
        assert image.getpixel((400,25))==(32,32,32), 'nagłówek przykryty'
        assert image.getpixel((20,200))==(40,40,40), 'panel boczny przykryty'
        if card:
            assert image.getpixel((100,130))==(255,255,0), 'karta przykryta'
        return actual

    # Prawdziwa scena Physical Sky jest widoczna przed kontrolowanymi
    # klatkami testowymi, którymi sprawdzamy kolejność składania warstw.
    scene=Image.open(BytesIO(page.screenshot())).convert('RGB')
    sky=scene.crop((300,160,470,270))
    assert len(sky.getcolors(sky.width*sky.height))>20 and sum(sky.getpixel((50,50)))>90, 'brak sceny'
    for turn,i in enumerate([1,2,1,0,2,0]):
        color=[.1,.4,.7] if turn%2==0 else [.7,.2,.1]
        page.evaluate('c=>layerTest.paint(c)',color)
        pixels(color)
        page.evaluate('i=>layerTest.remove(i)',i)
        pixels(color,card=False)
        page.evaluate('i=>layerTest.mount(i)',i)
        page.evaluate('c=>layerTest.paint(c)',color)
        pixels(color,card=False)
        page.evaluate('layerTest.settle()')
        page.wait_for_function("!document.querySelector('body > [inert]')")
        print(i, pixels(color))
        page.get_by_text('Karta',exact=True).click()
        assert page.evaluate('layerTest.clicks()')==turn+1, 'karta nie reaguje'
    page.evaluate('layerTest.exit()')
    assert not errors,errors
    browser.close()
