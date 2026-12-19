"""Klik w zakładkę, wymiana hui-view i powrót do widoku z pamięci HA."""
from pathlib import Path
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]/'experimental'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    page=browser.new_page(viewport={'width':480,'height':720})
    page.route('http://lab.test/**',lambda r:r.fulfill(content_type='text/html',body='''
      <style>hui-view,hui-sections-view,hui-masonry-view{display:block;min-height:500px}
      ha-tab-group-tab{display:inline-block;padding:12px}</style>
      <home-assistant><ha-tab-group-tab data-path="a">A</ha-tab-group-tab>
      <ha-tab-group-tab data-path="b">B</ha-tab-group-tab></home-assistant>'''))
    page.goto('http://lab.test/weather-lab/a')
    page.evaluate("""async src=>{
      const ha=document.querySelector('home-assistant');
      ha.hass={user:{id:'test'}};
      const lovelace={config:{views:[{path:'a'},{path:'b'}]}};
      const views=lovelace.config.views.map((v,i)=>{
        const view=document.createElement('hui-view');
        Object.assign(view,{index:i,lovelace,hass:ha.hass});
        const layout=document.createElement('hui-sections-view');
        layout.style.background=i?'blue':'red';
        layout.textContent=i?'Zakładka B':'Zakładka A';
        view.append(layout);
        return view;
      });
      ha.append(views[0]);
      ha.addEventListener('click',e=>{
        const path=e.target.dataset.path;
        history.pushState(null,'','/weather-lab/'+path);
        window.dispatchEvent(new CustomEvent('location-changed'));
        ha.lastElementChild.remove();
        setTimeout(()=>ha.append(views[path==='b'?1:0]),80);
      });
      await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
    }""",(base/'ha-lab-ui.js').read_text())
    for path in ['b','a']:
        page.click(f'[data-path="{path}"]')
        page.wait_for_function("document.querySelector('hui-view')?.firstElementChild.getAnimations().length")
        report=page.evaluate("""direction=>{
          const node=document.querySelector('hui-view').firstElementChild;
          const old=document.querySelector('body > [inert]');
          if(!old||old.style.visibility!=='visible')throw Error('brak starego widoku');
          const [slide,a]=node.getAnimations(),[out,b]=old.getAnimations({subtree:true});
          const all=[slide,a,out,b];
          const width=node.getBoundingClientRect().width;
          const samples=[0,400,800,1250].map(ms=>{
            for(const anim of all){anim.pause();anim.currentTime=ms}
            const x=el=>parseFloat(getComputedStyle(el).translate)||0;
            const expected=direction*width*Math.min(ms/800,1);
            if(Math.abs(x(node)-(direction*width-expected))>1||
               Math.abs(x(out.effect.target)+expected)>1)throw Error('dystans '+ms);
            if(Math.abs(+getComputedStyle(node).opacity-ms/1300)>.001)throw Error('czas zanikania');
            return [+getComputedStyle(node).opacity,+getComputedStyle(b.effect.target).opacity];
          });
          all.forEach(anim=>anim.finish());return samples;
        }""",1 if path=='b' else -1)
        print(path,report)
        assert all(x[0]<y[0] and x[1]>y[1] for x,y in zip(report,report[1:]))
        page.wait_for_function("!document.querySelector('body > [inert]')")
    browser.close()
