"""Produkcja Classic i Weather Lab załadowane razem, tak jak w zasobach HA."""
from io import BytesIO
import sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
sources=[(root/f).read_text() for f in ['dist/dynamic-weather-background.js','experimental/ha-lab-ui.js']]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for mode in ('lab','profile','classic','off','none'):
        if len(sys.argv)>1 and mode not in sys.argv[1:]:
            continue
        dashboard='weather-lab' if mode=='lab' else 'dashboard-dom'
        page=browser.new_page(viewport={'width':1388,'height':827})
        page.route('http://lab.test/**',lambda r:r.fulfill(content_type='text/html',body='''
          <style>body{margin:0;background:#265eaa;--primary-background-color:#111}
          ha-tab{display:inline-block;padding:12px}
          hui-view{position:fixed;inset:56px 0 0 56px}
          hui-sections-view{display:block;height:771px}
          hui-card{display:block;position:absolute;left:32px;top:24px;width:500px;height:200px}</style>
          <home-assistant><hui-view></hui-view></home-assistant>
          <div id="unrelated" inert aria-hidden="true" style="position:fixed;right:0;bottom:0;z-index:40;width:1px;height:1px"><div></div><div></div></div>'''))
        page.goto('http://lab.test/'+dashboard+'/0')
        page.evaluate("""async ([sources,mode])=>{
          const ha=document.querySelector('home-assistant'),view=ha.firstElementChild;
          view.hass=ha.hass={user:{id:'test'}};
          const views=[0,1,2].map(i=>({path:String(i),cards:['classic','off'].includes(mode)?[{type:'custom:dynamic-weather-background',view_transition:mode==='off'?'off':'fade_slide',view_transition_global:true}]:[]}));
          view.lovelace={config:{views}};
          if(mode==='profile')localStorage.setItem('dwb.lab.v1.test',JSON.stringify({
            paths:views.map(v=>'/dashboard-dom/'+v.path),options:{view_transition:'fade_slide'}
          }));
          view.index=0;
          const root=view.attachShadow({mode:'open'});
          root.innerHTML='<hui-sections-view style="display:block;height:771px"><hui-card style="display:block;position:absolute;left:32px;top:24px;width:500px;height:200px"></hui-card></hui-sections-view>';
          function render(i){view.index=i;root.querySelector('hui-card').textContent='Zakładka '+i}
          render(0);
          views.forEach(({path},i)=>{
            const tab=document.createElement('ha-tab');tab.dataset.path=path;tab.textContent='Tab '+i;ha.append(tab);
            tab.onclick=()=>{
              history.pushState(null,'','/'+location.pathname.split('/')[1]+'/'+path);
              dispatchEvent(new CustomEvent('location-changed'));
              setTimeout(()=>render(i),30);
            };
          });
          for(const src of sources)await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
        }""",[sources,mode])
        previous=0
        for dest in [1,2,0,2,1,0]:
            page.get_by_text('Tab '+str(dest),exact=True).click()
            if mode in ('off','none'):
                page.wait_for_timeout(120)
                assert page.locator('body > [inert]:not(#unrelated)').count()==0,(mode,dest)
                assert page.locator('hui-card').evaluate('(n)=>n.getBoundingClientRect().left')==88
                assert page.locator('#unrelated').count()==1
                continue
            page.wait_for_function("document.querySelector('hui-view').shadowRoot.firstChild.getAnimations().some(a=>a.currentTime>150)",timeout=2500)
            page.evaluate("()=>[...document.getAnimations(),...document.querySelector('hui-view').shadowRoot.firstChild.getAnimations()].forEach(a=>{a.pause();a.currentTime=400})")
            position=page.locator('hui-card').evaluate('(node)=>node.getBoundingClientRect().left')
            assert abs(position-(88+(666 if dest>previous else -666)))<1,position
            image=Image.open(BytesIO(page.screenshot())).convert('RGB')
            replicas=page.locator('body > [inert]:not(#unrelated)').count()
            print(mode,dest,'replicas',replicas,'background',image.getpixel((700,600)),flush=True)
            assert replicas==1
            if mode in ('lab','profile'):
                assert image.getpixel((700,600))==(38,94,170), 'czarna kopia nad tłem'
            page.evaluate("""()=>{
              for(const a of [...document.getAnimations(),...document.querySelector('hui-view').shadowRoot.firstChild.getAnimations()])a.finish();
            }""")
            if mode in ('off','none'):
                page.wait_for_timeout(120)
                assert page.locator('body > [inert]:not(#unrelated)').count()==0,(mode,dest)
                assert page.locator('hui-card').evaluate('(n)=>n.getBoundingClientRect().left')==88
                assert page.locator('#unrelated').count()==1
                continue
            page.wait_for_function("document.querySelectorAll('body > [inert]:not(#unrelated)').length===0",timeout=2500)
            assert page.locator('#unrelated').count()==1
            previous=dest
        page.close()
    browser.close()
