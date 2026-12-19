"""Drugi widok pozostaje w drzewie HA poza ekranem. Kolejność węzłów jest stała."""
from pathlib import Path
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]/'experimental'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    page=browser.new_page()
    page.route('http://lab.test/**',lambda r:r.fulfill(content_type='text/html',body='''
      <home-assistant><ha-tab data-path="a">A</ha-tab><ha-tab data-path="b">B</ha-tab></home-assistant>'''))
    page.goto('http://lab.test/weather-lab/b')
    page.evaluate("""async src=>{
      const ha=document.querySelector('home-assistant');
      const hass=ha.hass={user:{id:'test'}};
      const lovelace={config:{views:[{path:'a'},{path:'b'}]}};
      const views=lovelace.config.views.map(({path},index)=>{
        const view=Object.assign(document.createElement('hui-view'),{index,lovelace,hass});
        view.style.cssText='position:fixed;inset:50px auto 0 0;width:100vw';
        view.attachShadow({mode:'open'}).innerHTML='<hui-sections-view style="display:block;height:500px">'+path+'</hui-sections-view>';
        ha.append(view);
        return view;
      });
      const show=path=>views.forEach((v,i)=>v.style.left=lovelace.config.views[i].path===path?'0':'-200vw');
      show('b');
      ha.onclick=e=>{
        const path=e.target.dataset.path;
        history.pushState(null,'','/weather-lab/'+path);
        show(path);
        dispatchEvent(new CustomEvent('location-changed'));
      };
      await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
    }""",(base/'ha-lab-ui.js').read_text())
    for i in [0,1,0,1]:
        page.locator('ha-tab').nth(i).click()
        page.wait_for_function("""i=>document.querySelectorAll('hui-view')[i].shadowRoot.firstElementChild
          .getAnimations().some(a=>a.currentTime>100&&a.currentTime<700)""",arg=i,timeout=2100)
        page.wait_for_function("!document.querySelector('body > [inert]')")
    browser.close()
