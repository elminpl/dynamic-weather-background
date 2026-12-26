"""Próba obu zasobów HA z syntetycznym dashboardem i dwoma użytkownikami."""
from pathlib import Path
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]/'experimental'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':390,'height':800})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.route('http://lab.test/**',lambda r:r.fulfill(content_type='text/html',body='''
      <style>hui-view,ha-card{display:block;min-height:120px}ha-card{background:#345}</style>
      <home-assistant><hui-view><ha-card>Forecast</ha-card></hui-view></home-assistant>'''))
    page.goto('http://lab.test/weather-lab/classic')
    print(page.evaluate("""async sources=>{
      const check=(v,k)=>{if(!v)throw Error(k)};
      const ha=document.querySelector('home-assistant'),view=ha.firstElementChild,plate=view.firstElementChild;
      view.lovelace={config:{views:[{path:'classic',title:'Classic'},{path:'other'}]}};
      let stored=null;
      const h=ha.hass={user:{id:'a'},language:'pl',config:{latitude:50,longitude:0,time_zone:'UTC'},
        states:{'weather.test':{state:'sunny',attributes:{}},'sensor.snow':{state:'5',attributes:{unit_of_measurement:'cm'}}},panels:{lab:{url_path:'weather-lab',component_name:'lovelace'}},
        callWS:async msg=>{
          if(msg.type==='lovelace/config')return view.lovelace.config;
          if(msg.type==='frontend/set_user_data')stored=msg.value;
          return {value:stored};
        }};
      for(const src of sources)await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
      const Card=customElements.get('dwb-cielo-lab'),ed=await Card.getConfigElement();
      const cfg={type:'custom:dwb-cielo-lab',entity:'weather.test',engine:'classic',background:true,motion:false,landscape:'mountains',other:23};
      ed.hass=h;ed.setConfig(cfg);document.body.append(ed);
      const root=ed.shadowRoot;
      check(root.textContent.includes('Wygląd kart'),'PL');
      let config;
      ed.addEventListener('config-changed',e=>config=e.detail.config);
      function set(id,value){
        const el=root.getElementById(id);el.value=value;el.dispatchEvent(new Event('change'));
      }
      check(!root.getElementById('landscape')&&root.textContent.includes('Wzgórza i łąki'),'jeden krajobraz');
      set('snow_depth_entity','sensor.snow');
      set('card_effect','glass');set('glass_blur',5);
      check(config.snow_depth_entity==='sensor.snow'&&config.landscape==='hills'&&config.other===23&&config.glass_blur===5&&config.engine==='classic','zapis');
      ed.hass={...h,language:'en'};
      check(root.textContent.includes('Card appearance'),'EN');
      const card=new Card();card.setConfig(config);card.hass=h;view.append(card);
      function tick(t){cancelAnimationFrame(card.raf);card.tick(t)}
      tick(100);
      check(!card.renderer&&card.flat&&plate.style.backdropFilter.includes('5px'),'classic glass');
      check(!card.$('benchStart')&&!card.measure&&card.$('status').hidden,'bez diagnostyki w zwykłym trybie');
      const ctx=card.flat.ctx, pixels=ctx.getImageData(0,0,390,800).data;
      check(new Set(pixels).size>80,'obraz');
      const groundMean=()=>{const p=ctx.getImageData(0,ctx.canvas.height-32,ctx.canvas.width,32).data;return p.reduce((n,x,i)=>n+(i%4===3?0:x),0)/p.length};
      const snowyGround=groundMean();
      card.hass={...h,states:{...h.states,'sensor.snow':{state:'0',attributes:{unit_of_measurement:'cm'}}}};tick(150);
      check(snowyGround>groundMean()+2,'Classic: pomiar śniegu i aktualizacja do zera');
      card.hass=h;tick(175);
      card.setConfig({...config,card_effect:'frosted'});tick(200);
      check(plate.style.backdropFilter.includes('7.5px'),'frosted');
      card.setConfig({...config,engine:'cielo',card_effect:'none'});tick(300);
      check(card.$('engine').value==='physical'&&card.target.physical,'migracja Cielo');
      check(card.renderer&&card.flat.canvas.hidden&&!plate.style.backdropFilter,'WebGL');
      card.setConfig({...config,engine:'off'});tick(400);
      check(card.canvas.hidden&&card.flat.canvas.hidden&&plate.style.backdropFilter,'tylko karty');
      card.remove();
      check(plate.style.length===0,'przywracanie '+plate.outerHTML);
      const manager=document.createElement('dwb-lab-settings');manager.hass=h;manager.setConfig({entity:'weather.test'});
      document.body.append(manager);
      const m=manager.shadowRoot;
      m.querySelector('details').open=true;
      await new Promise(resolve=>setTimeout(resolve,80));
      const boxes=m.querySelectorAll('details input');
      check(boxes.length===3,'zakładki');
      boxes[0].click();
      await m.querySelector('.save').onclick();
      check(JSON.parse(localStorage['dwb.lab.v1.a']).paths[0]==='/weather-lab/*','cały dashboard');
      view.lovelace.config.views.push({path:'future',title:'Future'});
      history.pushState({},'','/weather-lab/future');dispatchEvent(new PopStateEvent('popstate'));
      await new Promise(resolve=>setTimeout(resolve,80));
      check(view.querySelector('dwb-cielo-lab'),'nowa zakładka');
      history.pushState({},'','/weather-lab/classic');dispatchEvent(new PopStateEvent('popstate'));
      m.querySelector('details').open=true;
      await new Promise(resolve=>setTimeout(resolve,80));
      m.querySelectorAll('details input')[2].click();
      m.querySelectorAll('details input')[3].click();
      m.getElementById('engine').value='classic';m.getElementById('engine').onchange();
      await m.querySelector('.save').onclick();
      check(view.querySelector('dwb-cielo-lab')&&JSON.parse(localStorage['dwb.lab.v1.a']).paths.length===1,'montaż');
      history.pushState({},'','/weather-lab/other');dispatchEvent(new PopStateEvent('popstate'));
      check(!view.querySelector('dwb-cielo-lab'),'demontaż');
      ha.hass={...h,user:{id:'b'}};
      history.pushState({},'','/weather-lab/classic');dispatchEvent(new PopStateEvent('popstate'));
      check(!view.querySelector('dwb-cielo-lab'),'izolacja użytkownika');
      return 'PL EN Classic WebGL Glass Frosted scope';
    }""",[(base/name).read_text() for name in ['ha-lab-ui.js','ha-cielo-lab.js']]))
    assert not errors,errors
    browser.close()
