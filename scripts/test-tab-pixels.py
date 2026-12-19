"""Pozycja i czytelność kart w połowie sześciu przejść na tym samym tle."""
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

source=(Path(__file__).resolve().parents[1]/'experimental/ha-lab-ui.js').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for dashboard in ('weather-lab','dashboard-dom'):
        page=browser.new_page(viewport={'width':1388,'height':827})
        page.route('http://lab.test/**',lambda r:r.fulfill(content_type='text/html',body='''
          <style>body{margin:0;background:#000}ha-tab{display:inline-block;padding:12px}
          hui-view{position:fixed;inset:56px 0 0 56px}
          hui-sections-view{display:block;height:771px}
          hui-card{display:block;position:absolute;inset:24px 32px}</style>
          <home-assistant><hui-view></hui-view></home-assistant>'''))
        page.goto('http://lab.test/'+dashboard+'/1')
        page.evaluate("""async src=>{
          const ha=document.querySelector('home-assistant'),v=ha.firstElementChild;
          ha.hass={user:{id:'test'}};
          const views=Array.from({length:5},(_,i)=>({path:String(i)}));
          const prefix='/'+location.pathname.split('/')[1]+'/';
          localStorage.setItem('dwb.lab.v1.test',JSON.stringify({paths:views.map(t=>prefix+t.path),options:{view_transition:'fade_slide'}}));
          v.lovelace={config:{views}};
          const root=v.attachShadow({mode:'open'});
          root.innerHTML='<hui-sections-view style="display:block;height:771px"><hui-card style="display:block;position:absolute;inset:24px 32px"></hui-card></hui-sections-view>';
          function render(i){
            v.index=i;
            root.querySelector('hui-card').style.background='rgb('+(155+i*20)+',255,0)';
          }
          render(1);
          views.forEach(({path},i)=>{
            const tab=document.createElement('ha-tab');
            tab.dataset.path=path;tab.textContent=path;ha.append(tab);
            tab.onclick=()=>{
              history.pushState(null,'',prefix+path);
              dispatchEvent(new CustomEvent('location-changed'));
              setTimeout(()=>render(i),30);
            };
          });
          await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
        }""",source)
        prev=1
        for dest in [2,3,4,2,1,0]:
            page.locator('ha-tab').nth(dest).click()
            page.wait_for_function("document.querySelector('hui-view').shadowRoot.firstChild.getAnimations().some(a=>a.currentTime>100)",timeout=2200)
            page.evaluate("""()=>{
              for(const a of [...document.getAnimations(),...document.querySelector('hui-view').shadowRoot.firstChild.getAnimations()]){a.pause();a.currentTime=400}
            }""")
            page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))")
            img=Image.open(BytesIO(page.screenshot())).convert('RGB')
            old,new=[img.getpixel((x,350)) for x in ([360,1060] if dest>prev else [1060,360])]
            print(dashboard,prev,dest,old,new,flush=True)
            for pixel,index in [(old,prev),(new,dest)]:
                assert pixel[1]>0 and abs(255*pixel[0]/pixel[1]-(155+20*index))<4
            if dashboard=='weather-lab':
                assert min(old[1],new[1])>=210
            else:
                assert abs(old[1]-177)<3 and abs(new[1]-78)<3
            page.evaluate("[...document.getAnimations(),...document.querySelector('hui-view').shadowRoot.firstChild.getAnimations()].forEach(a=>a.finish())")
            page.wait_for_function("!document.querySelector('body > [inert]')")
            prev=dest
        page.close()
    browser.close()
