"""Przejścia na syntetycznych zakładkach HA, prawdziwe konteksty WebGL i Canvas."""
from pathlib import Path
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]/'experimental'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':420,'height':750},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.route('http://lab.test/**',lambda r:r.fulfill(content_type='text/html',body='''
      <style>hui-view,hui-sections-view{display:block;min-height:500px}</style>
      <home-assistant><hui-view><hui-sections-view><input type="range"></hui-sections-view></hui-view></home-assistant>'''))
    page.goto('http://lab.test/weather-lab/a')
    print(page.evaluate("""async sources=>{
      const check=(v,k)=>{if(!v)throw Error(k)};
      const ha=document.querySelector('home-assistant'),view=ha.firstElementChild,layout=view.firstElementChild;
      view.lovelace={config:{views:[{path:'a'},{path:'hidden',visible:false},{subview:true},{path:'b'},{path:'c'}]}};
      const h=ha.hass={user:{id:'a'},language:'pl',config:{latitude:50,longitude:0,time_zone:'UTC'},
        states:{'weather.test':{state:'cloudy',attributes:{wind_speed:20}}}};
      for(const src of sources)await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
      let card,now=100;
      function frame(){
        cancelAnimationFrame(card.raf);card.tick(now+=100);cancelAnimationFrame(card.raf);
        check(!card.$('status').textContent.includes('awaryjny'),card.$('status').textContent);
      }
      function mount(engine){
        card?.remove();
        card=document.createElement('dwb-cielo-lab');
        card.setConfig({entity:'weather.test',engine,quality:'p30',background:true,motion:true});
        card.hass=h;layout.append(card);frame();
      }
      function swipe(x,y,el=layout,start=230){
        const send=(type,a,b)=>{
          const touch=new Touch({identifier:1,clientX:a,clientY:b,target:el});
          el.dispatchEvent(new TouchEvent(type,{bubbles:true,composed:true,
            touches:type==='touchend'?[]:[touch],changedTouches:[touch]}));
        };
        send('touchstart',start,200);send('touchmove',x,y);send('touchend',x,y);
      }
      const path=()=>location.pathname.split('/').pop();
      view.index=0;mount('classic');frame();
      const classic=card.flat,t=card.flatSeconds;
      swipe(70,200,layout.firstElementChild);swipe(110,460);swipe(240,200,layout,8);
      view.lovelace.editMode=true;swipe(60,200);view.lovelace.editMode=false;
      check(path()==='a','interakcje');
      swipe(60,200);
      check(path()==='b','pomijanie ukrytych');
      view.index=3;mount('classic');
      check(card.flat===classic&&card.flatSeconds>=t&&t>0,'ciągłość Classic '+[card.flat===classic,card.flatSeconds,t,card.labKey]);
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      check(layout.getAnimations().length===1&&!card.portal.getAnimations().length,'animacja treści');
      swipe(60,200);view.index=4;mount('physical');
      function overlap(old){
        const a=old.getAnimations()[0];
        check(a,'brak przejścia');
        a.pause();a.currentTime=240;
        const x=card.canvas.getBoundingClientRect(),y=card.flat.canvas.getBoundingClientRect();
        check(x.height>0&&x.height===y.height&&x.top===y.top&&x.left===y.left&&x.width===y.width,'rozłączne warstwy');
        check(Math.abs(+getComputedStyle(old).opacity-.5)<.05,'krycie');
      }
      overlap(classic.canvas);
      const renderer=card.renderer,canvas=card.canvas,gl=renderer.gl;
      renderer.software=false;frame();frame();
      const seconds=card.t,wind=card.wind[0];
      check(seconds>0&&wind!==0,'start WebGL');
      swipe(60,200);check(path()==='c','koniec');
      swipe(360,200);view.index=3;mount('physical');frame();
      check(card.renderer===renderer&&card.canvas===canvas&&card.renderer.gl===gl&&
        card.t>seconds&&Math.abs(card.wind[0])>=Math.abs(wind),'ciągłość WebGL');
      swipe(360,200);view.index=0;mount('classic');
      check(card.flat===classic&&card.flatSeconds>=t,'powrót Classic');
      overlap(canvas);
      check(!gl.isContextLost()&&gl.getError()===gl.NO_ERROR,'kontekst przed opuszczeniem');
      check(card.endFade&&canvas.getAnimations().length===1,'zanikanie WebGL');
      localStorage.setItem('dwb.lab.v1.a',JSON.stringify({options:{view_swipe:false}}));
      swipe(60,200);check(path()==='a','wyłączony gest');
      card.remove();history.pushState(null,'','/other/a');dispatchEvent(new PopStateEvent('popstate'));
      swipe(60,200);check(location.pathname==='/other/a','zakres');
      check(renderer.gl===null,'zwalnianie zasobów');
      return {seconds,classicTime:t,disposed:renderer.gl===null};
    }""",[(base/name).read_text() for name in ['ha-lab-ui.js','ha-cielo-lab.js']]))
    page.emulate_media(reduced_motion="reduce")
    page.evaluate("""async()=>{
      const view=document.querySelector('hui-view'),layout=view.firstElementChild;
      localStorage.clear();
      for(const a of layout.getAnimations())a.cancel();
      for(const [index,path] of [[0,'a'],[3,'b']]){
        view.index=index;
        history.pushState(null,'','/weather-lab/'+path);
        dispatchEvent(new CustomEvent('location-changed'));
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      }
      if(layout.getAnimations().length)throw Error('reduced motion');
    }""")
    assert not errors,errors
    browser.close()
