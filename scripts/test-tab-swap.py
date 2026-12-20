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
    page.goto('http://lab.test/weather-lab/a' + '?dwb_debug=1')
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
      let turn=0;
      ha.addEventListener('click',e=>{
        const path=e.target.dataset.path;
        history.pushState(null,'','/weather-lab/'+path);
        turn++;
        if(turn!==3)window.dispatchEvent(new CustomEvent('location-changed'));
        if(turn===4){
          const view=ha.lastElementChild;
          views[1]=Object.assign(view.cloneNode(true),{index:1,lovelace,hass:ha.hass});
          view.index=0;
          setTimeout(()=>{
            const next=views[0].firstElementChild.cloneNode(true);
            view.firstElementChild.style.display='none';
            view.append(next);
            view.dataset.cached='true';
          },100);
          return;
        }
        if(turn===2){
          // HA zmienia indeks przed wymianą układu w tym samym hui-view.
          const view=ha.lastElementChild;
          view.index=0;
          setTimeout(()=>{
            view.replaceChildren(views[0].firstElementChild.cloneNode(true));
            view.dataset.ready='yes';
            views[0]=view;
            views[1]=Object.assign(view.cloneNode(true),{index:1,lovelace,hass:ha.hass});
            views[1].firstElementChild.textContent='Zakładka B';
          },100);
          return;
        }
        ha.lastElementChild.remove();
        setTimeout(()=>ha.append(views[path==='b'?1:0]),80);
      });
      await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
    }""",(base/'ha-lab-ui.js').read_text())
    for turn,path in enumerate(['b','a']*3,1):
        page.click(f'[data-path="{path}"]')
        if turn==2:
            page.wait_for_selector('hui-view[data-ready]')
        if turn==4:
            page.wait_for_selector('hui-view[data-cached]')
        page.wait_for_function("document.querySelector('hui-view')?.lastElementChild.getAnimations().length",timeout=2200)
        report=page.evaluate("""direction=>{
          const node=document.querySelector('hui-view').lastElementChild;
          const old=document.querySelector('body > [inert]');
          if(!old||old.style.visibility!=='visible')throw Error('brak starego widoku');
          const [slide,a]=node.getAnimations(),[out,b]=old.getAnimations({subtree:true});
          const all=[slide,a,out,b];
          const width=node.getBoundingClientRect().width;
          const samples=[0,400,800].map(ms=>{
            for(const anim of all){anim.pause();anim.currentTime=ms}
            const x=el=>parseFloat(getComputedStyle(el).translate)||0;
            const expected=direction*width*Math.min(ms/800,1);
            if(Math.abs(x(node)-(direction*width-expected))>1||
               Math.abs(x(out.effect.target)+expected)>1)throw Error('dystans '+ms);
            if(Math.abs(+getComputedStyle(node).opacity-(.8+.2*ms/800))>.001)throw Error('czas zanikania');
            return [+getComputedStyle(node).opacity,+getComputedStyle(b.effect.target).opacity];
          });
          all.forEach(anim=>anim.finish());return samples;
        }""",1 if path=='b' else -1)
        if turn==4:
            page.evaluate("document.querySelector('hui-view').firstElementChild.remove()")
        print(path,report)
        assert all(x[0]<y[0] and x[1]>y[1] for x,y in zip(report,report[1:]))
        page.wait_for_function("!document.querySelector('body > [inert]')")
    # Powroty przed końcem poprzedniej animacji, bez finish().
    for path in ['b','a','b','a']:
        page.click(f'[data-path="{path}"]')
        page.wait_for_function("""()=>document.querySelector('hui-view')?.firstElementChild
            .getAnimations().some(a=>a.currentTime>170&&a.currentTime<800)""",timeout=2000)
        assert page.locator('body > [inert]').count()==1
    page.wait_for_function("!document.querySelector('body > [inert]')",timeout=2500)
    panel=page.locator('#dwb-transition-log')
    panel.locator('summary').click()
    page.wait_for_function("document.querySelector('#dwb-transition-log textarea').value.includes('#10 finish')",timeout=3000)
    log=panel.locator('textarea').input_value()
    assert 'layout replaced' in log and 'sample' in log and '#10 finish' in log, log
    assert 'snapshot=true' in log and 'cancel' in log and 'timeout' not in log
    panel.locator('button').last.click()
    assert panel.locator('textarea').input_value()==''
    page.evaluate("history.pushState(null,'','/other/a');dispatchEvent(new PopStateEvent('popstate'))")
    assert panel.count()==0
    browser.close()
