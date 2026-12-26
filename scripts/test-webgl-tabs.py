"""Trzy widoki Weather Lab. Rzeczywisty WebGL2 i kontrolowana wymiana hui-view."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

dashboard=sys.argv[1] if len(sys.argv)>1 else 'weather-lab'
root=Path(__file__).resolve().parents[1]
views=json.loads((root/'examples/weather-lab-transitions.json').read_text())
assert len(set(v['path'] for v in views))==len(views)==3
configs=[v['sections'][0]['cards'][0] for v in views]
assert all(c==configs[0] and c['engine']=='physical' for c in configs)
for c in configs:c['landscape']='hills'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':360,'height':520})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.route('http://lab.test/**',lambda r:r.fulfill(content_type='text/html',body='''
      <style>hui-view,hui-sections-view{display:block;min-height:500px}</style>
      <home-assistant></home-assistant>'''))
    page.goto('http://lab.test/'+dashboard+'/'+views[0]['path'] + '?dwb_debug=1')
    page.evaluate("""async ([views,sources])=>{
      const ha=document.querySelector('home-assistant');
      const hass=ha.hass={user:{id:'test'},language:'pl',config:{latitude:50,longitude:0,time_zone:'UTC'},
        states:{'weather.demo':{state:'cloudy',attributes:{wind_speed:15}}}};
      const prefix='/'+location.pathname.split('/')[1]+'/';
      localStorage.setItem('dwb.lab.v1.test',JSON.stringify({paths:views.map(v=>prefix+v.path),options:{engine:prefix.includes('weather-lab')?'classic':'physical'}}));
      for(const src of sources)await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
      let card,view,now=0;
      function frame(){
        cancelAnimationFrame(card.raf);card.tick(now+=100);cancelAnimationFrame(card.raf);
        if(!card.renderer||card.renderer.failed)throw Error(card.$('status').textContent);
      }
      async function mount(index){
        if(view){
          history.pushState(null,'',prefix+views[index].path);
          dispatchEvent(new CustomEvent('location-changed'));
          const previous=card.canvas,parent=previous.parentNode;
          view.remove();
          if(!previous.isConnected||!previous.parentNode.host.hasAttribute('data-dwb-persistent'))throw Error('płótno odłączone');
          await new Promise(resolve=>requestAnimationFrame(resolve));
          if(previous.parentNode!==parent)throw Error('przeniesione płótno');
          if(!previous.getBoundingClientRect().width)throw Error('płótno bez rozmiaru');

        }
        view=Object.assign(document.createElement('hui-view'),{index,lovelace:{config:{views}},hass});
        const layout=document.createElement('hui-sections-view');
        view.append(layout);ha.append(view);
        card=document.createElement('dwb-cielo-lab');
        card.setConfig(views[index].sections[0].cards[0]);card.hass=hass;
        layout.append(card);frame();
        // Jawne wymuszenie ruchu wyłącznie w teście ze SwiftShaderem.
        card.renderer.software=false;
        const ready=async()=>{
          const start=performance.now();
          card.renderer.gl.flush();
          while(card.renderer.pending()){
            if(performance.now()-start>20000)throw Error('GPU timeout');
            await new Promise(resolve=>setTimeout(resolve,10));
          }
        };
        await ready();frame();await ready();
        if(card.labTrace&&card.firstLabFrame)throw Error('brak klatki');
        if(document.querySelector('[data-dwb-parked]'))throw Error('warstwa nieusunięta');
      }
      await mount(0);
      card.$('scale').value='12';
      card.$('dir').value='90';card.$('az').value='90';
      const r=card.renderer,gl=r.gl,canvas=card.canvas,program=r.program,plants=r.plants,ground=r.ground,textures=[...r.ground.textures],cloudShadow=r.cloudShadow,cloudMap=r.cloudShadow.texture;
      if(!plants?.program||ground?.textures.length!==3)throw Error('Brak roślinności/materiałów');
      for(const i of [1,2,1,0,2,0]){
        const t=card.t;
        await mount(i);
        if(card.$('scale').value!=='12'||card.$('az').value!=='90')throw Error('reset sceny');
        if(card.renderer!==r||r.gl!==gl||card.canvas!==canvas||r.program!==program||r.plants!==plants||r.ground!==ground||r.cloudShadow!==cloudShadow||cloudShadow.texture!==cloudMap||textures.some((t,i)=>ground.textures[i]!==t)||
           gl.isContextLost()||gl.getError()||!(card.t>t))throw Error('restart '+i);
      }
    }""",[views,[(root/'experimental'/f).read_text() for f in ['ha-lab-ui.js','dwb-plants.js','ha-cielo-lab.js']]])
    page.locator('#dwb-transition-log summary').click()
    page.wait_for_function("document.querySelector('textarea').value.length>0",timeout=3000)
    report=page.locator('textarea').input_value()
    assert not errors,errors
    if dashboard=='weather-lab':
        assert report.count('WebGL reuse')==6 and 'WebGL new' not in report,(report,errors)
    print(*[line for line in report.splitlines() if 'WebGL ' in line],sep='\n')
    page.evaluate("()=>{history.pushState(null,'','/other/a');dispatchEvent(new CustomEvent('location-changed'));document.querySelector('hui-view').remove();if(document.querySelector('[data-dwb-persistent]'))throw Error('pozostawiona warstwa')}")
    browser.close()
