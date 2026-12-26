"""Ustawienia i edytor PL/EN: brak poziomego przepełnienia i obsługa większego tekstu."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse,os
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--capture',type=Path);a=p.parse_args()
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('DWB_CHROMIUM','/usr/bin/chromium'))
 page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.route('http://layout.test/**',lambda r:r.fulfill(content_type='text/html',body='<style>body{margin:8px;background:#111;color:#ddd;font:16px sans-serif;--primary-text-color:#ddd;--card-background-color:#1c1c1c;--secondary-background-color:#262626;--primary-color:#00b6d6}</style><home-assistant></home-assistant>'))
 page.goto('http://layout.test/dynamic-weather-background/settings')
 page.evaluate('''async source=>{
  const profile={options:{engine:'physical',quality:'auto',card_effect:'frosted'},paths:[]};
  const h={user:{id:'layout',is_admin:false},language:'pl',states:{'weather.provider_forecast_with_a_very_long_name':{},'sensor.snow_depth_with_a_long_name':{state:'10',attributes:{unit_of_measurement:'cm'}}},panels:{lab:{title:'Dynamic Weather Background',component_name:'lovelace',url_path:'dynamic-weather-background'}},
   connection:{subscribeMessage:async cb=>{cb({value:profile});return ()=>{}}},callWS:async m=>m.type==='lovelace/config'?{views:[{path:'preview',title:'Bardzo długa nazwa zakładki podglądu tła pogodowego'}]}:{value:profile}};
  document.querySelector('home-assistant').hass=h;
  await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
  window.h=h;window.card=document.createElement('dwb-lab-settings');card.hass=h;card.setConfig({entity:'weather.provider_forecast_with_a_very_long_name',card_effect:'frosted'});document.body.append(card);
 }''',(root/'experimental/ha-lab-ui.js').read_text())
 rows=[]
 for manager in [True,False]:
  for language in ['pl','en']:
   for width,scale in [(320,1),(390,1),(430,1),(768,1),(1280,1),(390,1.4),(390,2)]:
    page.set_viewport_size({'width':width,'height':844})
    page.evaluate('''([manager,language,scale])=>{
     card.remove();document.body.style.fontSize=16*scale+'px';h.language=language;
     card=document.createElement(manager?'dwb-lab-settings':'dwb-lab-editor');card.hass=h;card.setConfig({entity:'weather.provider_forecast_with_a_very_long_name',card_effect:'frosted'});document.body.append(card);
    }''',[manager,language,scale])
    page.wait_for_function("card.shadowRoot.getElementById('card_effect').value==='frosted'")
    page.evaluate("()=>{for(const el of card.shadowRoot.querySelectorAll('details'))el.open=true}")
    page.wait_for_function("!card.manager||card.shadowRoot.querySelectorAll('details input').length>=2")
    result=page.evaluate('''()=>{
     const root=card.shadowRoot,host=card.getBoundingClientRect(),width=innerWidth;
     const hidden=[...root.querySelectorAll('[hidden]')].filter(el=>el.getClientRects().length);if(hidden.length)throw Error('Ukryte pole jest widoczne');
     const bad=[...root.querySelectorAll('article,fieldset,label,select,input,output,button')].filter(el=>el.getClientRects().length).filter(el=>{const r=el.getBoundingClientRect();return r.left<host.left-.75||r.right>Math.min(host.right,width)+.75}).map(el=>el.id||el.tagName);
     return {bad,documentWidth:document.documentElement.scrollWidth,width};
    }''')
    if a.capture and manager and language=='pl' and width==390 and scale==1:
     a.capture.parent.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(a.capture),full_page=True)
    assert not result['bad'] and result['documentWidth']<=width+1,dict(manager=manager,language=language,scale=scale,**result)
    page.evaluate("()=>{const el=card.shadowRoot.getElementById('engine');el.value='off';el.dispatchEvent(new Event('change'));for(const id of ['quality','motion'])if(getComputedStyle(card.shadowRoot.getElementById(id).parentElement).display!=='none')throw Error('Ukrycie '+id)}")
    rows.append({'manager':manager,'language':language,'width':width,'scale':scale})
 assert not errors,errors
 print('OK:',len(rows),'układów PL/EN, manager/edytor, 320–1280 px i tekst do 200%.')
 browser.close()
