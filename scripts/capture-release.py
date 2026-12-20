"""Zrzuty rzeczywistej karty i edytora 2.0 na lokalnych danych demonstracyjnych."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
out=root/'docs/screenshots'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    def serve(r):
        name=r.request.url.split('?')[0].split('/')[-1]
        if name.endswith('.js'):
            r.fulfill(content_type='text/javascript',body=(root/'dist'/name).read_bytes())
        else:
            r.fulfill(content_type='text/html',body='''<style>
              body{margin:0;background:#111b26;color:#edf4fa;font:17px system-ui}
              hui-view{display:block;min-height:100vh}ha-card{display:block}
              header{position:relative;z-index:5;display:flex;align-items:center;gap:40px;padding:20px 32px;background:#101b28a8;border-bottom:1px solid #ffffff24}
              .example{position:relative;z-index:2;margin:32px;padding:24px;width:280px;background:#12243dcc;border:1px solid #ffffff33;border-radius:20px;backdrop-filter:blur(8px)}
              .example strong{font-size:38px;display:block;margin:10px 0}.example p{opacity:.8}
              dwb-lab-settings{display:block;max-width:980px;margin:24px auto}
              </style><home-assistant><hui-view></hui-view></home-assistant>''')
    page.route('http://capture.test/**',serve)
    def start(language='pl'):
        page.goto('http://capture.test/weather-lab/cielo')
        page.evaluate("""async language=>{
          await import('/dynamic-weather-background.js?v=2.0.0');
          const ha=document.querySelector('home-assistant'),view=ha.firstElementChild;
          view.index=0;view.lovelace={config:{views:[{path:'cielo',title:'Physical Sky'},{path:'classic',title:'Classic'},{path:'new',title:language==='pl'?'Nowa zakładka':'New view'}]}};
          window.hass=ha.hass={user:{id:'demo'},language,
            config:{latitude:50,longitude:0,elevation:0,time_zone:'UTC'},
            states:{'weather.demo':{state:'partlycloudy',attributes:{temperature:22,humidity:54,wind_speed:12,wind_speed_unit:'km/h',wind_bearing:270}}},
            panels:{demo:{url_path:'weather-lab',title:'Dynamic Weather Background',component_name:'lovelace'}},
            callWS:async m=>m.type==='lovelace/config'?view.lovelace.config:{value:null}};
          window.view=view;
        }""",language)
    for name,engine,condition,date,hour in [
        ('v2-physical-day','physical','partlycloudy','2026-06-21','12:00'),
        ('v2-physical-night','physical','clear-night','2026-12-19','20:00'),
        ('v2-classic-day','classic','partlycloudy','2026-06-21','12:00')]:
        start()
        page.evaluate("""([engine,condition,date,hour])=>{
          const card=window.card=document.createElement('dwb-cielo-lab');
          card.setConfig({entity:'weather.demo',engine,background:true,hide_controls:true,motion:false,quality:'high',card_effect:'glass'});
          card.hass=hass;view.append(card);
          card.$('date').value=date;card.$('hour').value=hour;card.$('period').value='custom';card.fixedDate=true;
          card.$('cond').value=condition;card.dirty=true;
          cancelAnimationFrame(card.raf);card.tick(performance.now()+1000);cancelAnimationFrame(card.raf);
          if(engine==='physical'&&card.canvas.style.visibility!=='visible')throw Error(card.$('status').textContent);
          const title=engine==='physical'?'Physical Sky · WebGL':'Classic · Canvas 2D';
          const header=document.createElement('header');header.innerHTML='<b>Dynamic Weather Background</b><span>'+title+'</span>';
          const plate=document.createElement('ha-card');plate.className='example';
          plate.innerHTML='<span>Pogoda · dane przykładowe</span><strong>'+(condition==='clear-night'?'8 °C':'22 °C')+'</strong><p>'+(condition==='clear-night'?'Pogodna noc':'Częściowe zachmurzenie')+'</p><p>Wiatr zachodni · 12 km/h</p>';
          view.append(header,plate);
        }""",[engine,condition,date,hour])
        page.wait_for_timeout(1200)
        page.screenshot(path=str(out/(name+'.png')))
        print(name,flush=True)
    for language in ['pl','en']:
        start(language)
        page.evaluate("""()=>{
          const settings=document.createElement('dwb-lab-settings');settings.hass=hass;
          settings.setConfig({entity:'weather.demo'});view.append(settings);
          settings.shadowRoot.querySelector('details').open=true;
        }""")
        page.wait_for_function("document.querySelector('dwb-lab-settings').shadowRoot.querySelectorAll('details input').length===4")
        page.evaluate("""()=>{const r=document.querySelector('dwb-lab-settings').shadowRoot;const effect=r.getElementById('card_effect');effect.value='frosted';effect.onchange();r.querySelector('details input').click()}""")
        page.locator('dwb-lab-settings').screenshot(path=str(out/('v2-settings-'+language+'.png')))
        print('settings',language,flush=True)
    assert not errors,errors
    browser.close()
