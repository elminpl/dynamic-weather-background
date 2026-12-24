"""Przenikanie Classic w Canvas 2D i rzeczywiste podłączenie interpolacji strony WebGL."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];base=root/'experimental'
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page()
 print(page.evaluate('''async source=>{
  const {PreviewClassicTransition}=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
  const canvas=document.createElement('canvas');canvas.width=canvas.height=2;const ctx=canvas.getContext('2d');
  const renderer={canvas,ctx,draw(color){ctx.globalAlpha=1;ctx.fillStyle=color;ctx.fillRect(0,0,2,2)}};
  const blend=new PreviewClassicTransition(),draw=(color,t,key=color,animated=true)=>blend.draw(renderer,color,{}, {},t/1000,t,key,animated),read=()=>Array.from(ctx.getImageData(0,0,1,1).data);
  const check=(v,s)=>{if(!v)throw Error(s)};
  draw('red',0);draw('blue',1000);check(read()[0]===255&&read()[2]===0,'początek');
  draw('blue',4000);const mid=read();check(mid[0]>120&&mid[0]<135&&mid[2]>120&&mid[2]<135&&mid[3]===255,'środek');
  draw('green',4000);check(JSON.stringify(read())===JSON.stringify(mid),'przerwanie');
  draw('green',10000);check(read()[1]===128&&!blend.image,'koniec/zwolnienie');
  draw('red',11000,'red',false);check(read()[0]===255,'pauza');blend.reset();draw('blue',12000);check(read()[2]===255,'reset');
  return 'OK: Classic początek/środek/koniec, przerwanie, pauza, zwolnienie kopii i reset';
 }''',(base/'preview-demo.js').read_text()));page.close()
 page=browser.new_page(viewport={'width':500,'height':350});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script("window.requestAnimationFrame=fn=>{window.frame=fn;return 1};window.cancelAnimationFrame=()=>{};window.captures=[];Math.random=()=>0;")
 page.route('http://transition.test/**',lambda r:r.fulfill(path=base/(r.request.url.split('/')[-1] or 'index.html'),content_type='text/html' if r.request.url.endswith('/') else 'text/javascript'))
 page.goto('http://transition.test/')
 page.wait_for_function("typeof frame==='function'",polling=50)
 page.locator('#demo').uncheck();page.locator('#quality').select_option('medium');page.locator('#gpu').uncheck()
 page.evaluate('''async()=>{
  const {SkyRenderer}=await import('./ha-cielo-lab.js');const setup=SkyRenderer.prototype._setup;
  SkyRenderer.prototype._setup=function(){setup.call(this);this.software=false};SkyRenderer.prototype.pending=()=>false;
  SkyRenderer.prototype.draw=function(s,v){captures.push({state:structuredClone(s),time:v.time,renderer:this})};
  frame(1000);
 }''')
 initial=page.evaluate('captures.at(-1).state.cover')
 page.locator('#weather').select_option('clear-night');page.locator('#hour').fill('0')
 page.evaluate('frame(1500)');assert abs(page.evaluate('captures.at(-1).state.cover')-initial)<1e-10
 page.evaluate('frame(4500)');mid=page.evaluate('captures.at(-1).state.cover');assert 0<mid<initial
 page.evaluate('frame(7500)');assert page.evaluate('captures.at(-1).state.cover')==0
 # Kolejne losowanie też zaczyna od bieżącego obrazu, zachowując renderer i zegar.
 page.locator('#demoNow').click();page.evaluate('frame(8000)');assert page.evaluate('captures.at(-1).state.cover')==0
 page.evaluate('frame(11000)');assert page.evaluate('captures.at(-1).state.cover')>0
 assert page.evaluate('captures.every(c=>c.renderer===captures[0].renderer)&&captures.at(-1).time>captures[0].time')
 assert not errors,errors
 print('OK: strona WebGL ma stany pośrednie, dokładny cel, kolejne losowanie bez skoku i ciągły renderer/zegar (draw kontrolowane)')
 browser.close()
