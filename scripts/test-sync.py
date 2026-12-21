"""Dwa niezależne magazyny przeglądarek i symulacja protokołu frontend/* HA."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ui=(Path(__file__).resolve().parents[1]/'experimental/ha-lab-ui.js').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    def device():
        page=browser.new_page()
        page.route('http://lab.test/**',lambda r:r.fulfill(content_type='text/html',body='<home-assistant></home-assistant>'))
        page.goto('http://lab.test/weather-lab/settings')
        page.evaluate("""async src=>{
          window.db=null;
          const h=document.querySelector('home-assistant').hass={
            user:{id:'test'},language:'pl',states:{'weather.test':{},'sensor.snow':{state:'10',attributes:{unit_of_measurement:'cm'}}},
            panels:{lab:{component_name:'lovelace',url_path:'weather-lab'}},
            connection:{subscribeMessage:async(cb,m)=>{
              if(m.type!=='frontend/subscribe_user_data'||m.key!=='dwb_weather_lab_v1')throw Error('subscribe');
              window.notify=value=>{db=value;cb({value})};notify(db);return ()=>{};
            }},
            callWS:async m=>{
              if(m.type==='lovelace/config')return {views:[{path:'cielo'},{path:'classic'}]};
              if(m.key!=='dwb_weather_lab_v1')throw Error('key');
              if(m.type==='frontend/get_user_data')return {value:db};
              if(m.type==='frontend/set_user_data'&&!window.fail){notify(m.value);return}
              throw Error('offline');
            }
          };
          await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
          const manager=document.createElement('dwb-lab-settings');
          manager.hass=h;manager.setConfig({entity:'weather.test'});document.body.append(manager);
          window.root=manager.shadowRoot;
          window.change=(key,val)=>{const el=root.getElementById(key);el.value=val;el.onchange()};
          window.save=()=>root.querySelector('.save').onclick();
        }""",ui)
        return page
    a,b=device(),device()
    a.evaluate("root.querySelector('details').open=true")
    a.wait_for_function("root.querySelectorAll('details input').length===3")
    a.evaluate("""async()=>{root.querySelectorAll('details input')[1].click();
      change('engine','classic');change('landscape','mountains');change('snow_depth_entity','sensor.snow');change('card_effect','glass');await save()}""")
    profile=a.evaluate('db')
    assert profile['options']['landscape']=='mountains'
    assert profile['options']['snow_depth_entity']=='sensor.snow'
    assert profile['paths']==['/weather-lab/cielo']
    b.evaluate('v=>notify(v)',profile)
    assert b.evaluate("root.getElementById('engine').value")== 'classic'
    assert b.evaluate("root.getElementById('card_effect').value")=='glass'
    assert b.evaluate("root.getElementById('landscape').value")=='mountains'
    assert b.evaluate("root.getElementById('snow_depth_entity').value")=='sensor.snow'
    b.evaluate("change('quality','p30')")
    a.evaluate("async()=>{change('engine','physical');await save()}")
    b.evaluate('v=>notify(v)',a.evaluate('db'))
    b.evaluate('save()')
    assert b.evaluate("root.querySelector('[role=status]').textContent.includes('innym')")
    assert b.evaluate('db.options.engine')=='physical'
    b.evaluate("root.querySelector('button:not(.save)').onclick()")
    b.evaluate("async()=>{window.fail=true;change('engine','classic');await save()}")
    assert b.evaluate("root.querySelector('[role=status]').textContent.includes('Nie potwierdzono')")
    assert b.evaluate("JSON.parse(localStorage['dwb.lab.v1.test']).options.engine")=='physical'
    a.evaluate("root.querySelector('details').open=true")
    a.wait_for_function("root.querySelectorAll('details input').length===3")
    a.evaluate("async()=>{root.querySelector('details input').click();await save()}")
    entire=a.evaluate('db')
    assert entire['paths']==['/weather-lab/*'],entire
    b.evaluate('v=>{window.fail=false;notify(v)}',entire)
    b.evaluate("root.querySelector('button:not(.save)').onclick()")
    b.evaluate("root.querySelector('details').open=true")
    b.wait_for_function("root.querySelectorAll('details input').length===3")
    assert b.locator('dwb-lab-settings').evaluate("el=>Array.from(el.shadowRoot.querySelectorAll('details input')).every(b=>b.checked)")
    # Odznaczenie pojedynczej zakładki świadomie zamienia wildcard na jawny wybór.
    b.evaluate("async()=>{root.querySelectorAll('details input')[2].click();await save()}")
    assert b.evaluate('db.paths')==['/weather-lab/cielo']
    print('OK: synchronizacja, cały dashboard, wyjątek zakładki, konflikt oraz błąd zapisu')
    browser.close()
