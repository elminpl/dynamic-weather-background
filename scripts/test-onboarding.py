"""Kreator PL/EN na symulowanym WebSocket HA. Brak zapisu przed kliknięciem."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

source=(Path(__file__).resolve().parents[1]/'experimental/ha-lab-ui.js').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('DWB_CHROMIUM','/usr/bin/chromium'))
    def device(options=None):
        page=browser.new_page(viewport={'width':390,'height':844})
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.route('http://setup.test/**',lambda r:r.fulfill(content_type='text/html',body='<home-assistant></home-assistant>'))
        if (options or {}).get('clock'):page.clock.install()
        page.goto('http://setup.test/lovelace/home')
        page.evaluate("""async ([source,opt])=>{
          window.calls=[];window.dashboards=opt.dashboards||[];window.configs=opt.configs||{};
          window.failSave=opt.failSave;window.failList=opt.failList;window.uncertainSave=opt.uncertainSave;window.uncertainCreate=opt.uncertainCreate;window.stallList=opt.stallList;
          window.h=document.querySelector('home-assistant').hass={user:{id:'demo',is_admin:opt.admin!==false},language:opt.language||'pl',
            states:opt.noWeather?{}:{'weather.first':{attributes:{friendly_name:'Pogoda'}},'weather.second':{attributes:{friendly_name:'Stacja'}}},
            callWS:async msg=>{
              calls.push(structuredClone(msg));
              if(msg.type==='lovelace/dashboards/list'){
                if(window.stallList)return new Promise(()=>{});
                if(window.failList){window.failList=false;throw Error('offline')}
                return structuredClone(dashboards);
              }
              if(msg.type==='lovelace/dashboards/create'){
                if(dashboards.some(d=>d.url_path===msg.url_path))throw Error('exists');
                const d={...msg,id:msg.url_path};delete d.type;dashboards.push(d);if(window.uncertainCreate){window.uncertainCreate=false;throw Error('response lost')}return structuredClone(d);
              }
              if(msg.type==='lovelace/config'){
                if(!configs[msg.url_path])throw {code:'config_not_found'};
                return structuredClone(configs[msg.url_path]);
              }
              if(msg.type==='lovelace/config/save'){
                if(window.failSave){window.failSave=false;throw Error('offline')}
                configs[msg.url_path]=structuredClone(msg.config);
                if(window.uncertainSave){window.uncertainSave=false;throw Error('response lost')}
                return null;
              }
              if(msg.type==='frontend/get_user_data')return {value:null};
              throw Error('Unsupported '+msg.type);
            }};
          await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
          window.writes=()=>calls.filter(m=>['lovelace/dashboards/create','lovelace/config/save'].includes(m.type));
          window.manual=()=>{const c=document.createElement('dwb-setup');c.hass=h;c.setConfig({});document.body.append(c);c.shadowRoot.querySelector('button').click()};
        }""",[source,options or {}])
        return page
    def wizard(page):
        dialog=page.locator('dwb-setup-wizard dialog')
        dialog.wait_for(state='visible')
        return dialog
    errors=[]
    page=device()
    w=wizard(page)
    assert page.evaluate('writes().length')==0
    assert w.locator('.intro').inner_text().startswith('Wybierz pogodę')
    if capture:=os.environ.get('DWB_CAPTURE_DIR'):
        Path(capture).mkdir(parents=True,exist_ok=True)
        w.screenshot(path=str(Path(capture)/'v2-setup-pl.png'))
    w.locator('select[name=weather]').select_option('weather.second')
    w.locator('select[name=engine]').select_option('classic')
    page.evaluate("()=>{const b=document.querySelector('dwb-setup-wizard').shadowRoot.querySelector('.primary');b.click();b.click()}")
    page.wait_for_url('**/dynamic-weather-background/settings')
    assert page.evaluate("writes().filter(m=>m.type.endsWith('/create')).length")==1
    assert page.evaluate("writes().filter(m=>m.type.endsWith('/save')).length")==1
    assert page.evaluate("dashboards[0].show_in_sidebar&&dashboards[0].require_admin")
    assert page.evaluate("configs['dynamic-weather-background'].views[0].cards[0].entity")=='weather.second'
    assert page.evaluate("configs['dynamic-weather-background'].views[1].sections[0].cards[0].engine")=='classic'
    assert page.evaluate("""()=>{const settings=document.createElement('dwb-lab-settings');settings.hass=h;
      settings.setConfig(configs['dynamic-weather-background'].views[0].cards[0]);document.body.append(settings);
      return settings.shadowRoot.getElementById('engine').value}""")=='classic'

    page.locator('dwb-setup-wizard').wait_for(state='detached')
    page.close()
    print('OK: pierwsze uruchomienie, PL, telefon, wybór encji/silnika, podwójne kliknięcie')

    ready={'odd-path':{'views':[{'path':'my-settings','cards':[{'type':'custom:dwb-lab-settings','entity':'weather.first'}]}]}}
    page=device({'language':'en','noWeather':True,'dashboards':[{'url_path':'odd-path','title':'My sky','mode':'storage'}],'configs':ready})
    page.wait_for_timeout(500)
    assert page.locator('dwb-setup-wizard').count()==0
    page.evaluate('manual()');w=wizard(page)
    assert 'already complete' in w.locator('.intro').inner_text()
    w.locator('.primary').click();page.wait_for_url('**/odd-path/my-settings')
    assert page.evaluate('writes().length')==0
    page.close()
    print('OK: ponowna instalacja i własna nazwa dashboardu, EN, bez duplikatów')

    occupied={'dynamic-weather-background':{'views':[{'path':'important','cards':[{'type':'markdown','content':'Keep me'}]}]}}
    page=device({'dashboards':[{'url_path':'dynamic-weather-background','title':'Other','mode':'storage'}],'configs':occupied})
    wizard(page).locator('.primary').click();page.wait_for_url('**/dynamic-weather-background-2/settings')
    assert page.evaluate("configs['dynamic-weather-background']")==occupied['dynamic-weather-background']
    page.close()
    print('OK: zajęty adres, zachowanie obcej zawartości')

    for flag in ['failSave','uncertainSave','uncertainCreate']:
        page=device({flag:True});w=wizard(page);w.locator('.primary').click()
        page.wait_for_function("document.querySelector('dwb-setup-wizard').shadowRoot.querySelector('[role=status]').textContent.includes('Nie udało')")
        w.locator('.primary').click();page.wait_for_url('**/dynamic-weather-background/settings')
        assert page.evaluate("writes().filter(m=>m.type.endsWith('/create')).length")==1
        assert page.evaluate('dashboards.length')==1
        page.close()
    print('OK: ponowienie zapisu oraz utrata odpowiedzi po zapisie bez kolejnego dashboardu')

    page=device({'dashboards':[{'url_path':'dynamic-weather-background','title':'Dynamic Weather Background','mode':'storage'}]})
    w=wizard(page);assert 'Dokończ' in w.locator('.primary').inner_text()
    w.locator('.primary').click();page.wait_for_url('**/dynamic-weather-background/settings')
    assert page.evaluate("writes().filter(m=>m.type.endsWith('/create')).length")==0
    page.close()
    print('OK: odzyskanie pustego dashboardu po przerwaniu instalacji')

    page=device({'failList':True});w=wizard(page);assert w.locator('.primary').inner_text()=='Spróbuj ponownie'
    w.locator('.primary').click();w=wizard(page)
    page.wait_for_function("document.querySelector('dwb-setup-wizard').shadowRoot.querySelector('.primary').textContent==='Utwórz i otwórz'")
    assert page.evaluate('writes().length')==0
    w.locator('.primary').click();page.wait_for_url('**/dynamic-weather-background/settings');page.close()
    print('OK: błąd początkowego odczytu wymaga ponownego pokazania konfiguracji')

    page=device({'noWeather':True});w=wizard(page)
    assert w.locator('.primary').is_disabled()
    assert page.evaluate('writes().length')==0
    page.close()
    page=device({'admin':False});page.wait_for_timeout(500);page.evaluate('manual()')
    assert page.locator('dwb-setup button').is_disabled()
    assert page.locator('dwb-setup-wizard').count()==0
    assert page.evaluate('writes().length')==0
    page.close()
    page=device();w=wizard(page);w.locator('.later').click()
    page.evaluate("dispatchEvent(new CustomEvent('location-changed'))")
    page.wait_for_timeout(100)
    assert page.locator('dwb-setup-wizard').count()==0
    page.evaluate('manual()');wizard(page)
    assert page.evaluate('writes().length')==0
    page.close()
    print('OK: brak pogody, brak administratora, Później i ręczny powrót')
    page=device();wizard(page)
    page.evaluate("()=>{document.querySelector('dwb-setup-wizard').shadowRoot.querySelector('.primary').click();document.querySelector('home-assistant').hass={...h,user:{id:'other',is_admin:true}}}")
    page.wait_for_function("document.querySelector('dwb-setup-wizard').shadowRoot.querySelector('[role=status]').textContent.includes('Nie udało')")
    assert page.evaluate('writes().length')==0
    page.close()
    print('OK: zmiana konta w trakcie odczytu blokuje zapis')
    page=device({'clock':True,'stallList':True});page.clock.run_for(400);page.clock.fast_forward(13000)
    w=wizard(page);assert w.locator('.primary').inner_text()=='Spróbuj ponownie'
    assert page.evaluate('writes().length')==0
    page.close()
    print('OK: brak odpowiedzi API kończy się możliwością ponowienia')
    if capture:=os.environ.get('DWB_CAPTURE_DIR'):
        page=device({'language':'en'});wizard(page).screenshot(path=str(Path(capture)/'v2-setup-en.png'));page.close()
    assert not errors,errors
    browser.close()
