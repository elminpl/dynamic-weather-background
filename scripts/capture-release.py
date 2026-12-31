"""Aktualne zrzuty pakietu dist: rzeczywiste renderery i ustawienia, syntetyczne dane HA."""
from pathlib import Path
import argparse,json,os,re
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--only',nargs='+',help='Nazwy kadrów bez rozszerzenia');args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
out=root/'docs/screenshots';out.mkdir(exist_ok=True)
version=re.search(r'export const VERSION = "([0-9.]+)";', (root/'dist/dynamic-weather-background.js').read_text())[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('DWB_CHROMIUM','/usr/bin/chromium'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def serve(r):
        assert r.request.url.startswith('http://capture.test/'),r.request.url
        name=r.request.url.split('?')[0].split('/')[-1]
        if name.endswith('.js'):
            r.fulfill(content_type='text/javascript',body=(root/'dist'/name).read_bytes())
        else:
            r.fulfill(content_type='text/html',body='''<meta name="viewport" content="width=device-width,initial-scale=1"><style>
            *{box-sizing:border-box}body{margin:0;background:#111b26;color:#edf4fa;font:17px system-ui;--primary-text-color:#edf4fa;--card-background-color:#172332;--secondary-background-color:#243448;--primary-color:#5cc7e6}
            canvas{position:fixed;inset:0;width:100%;height:100%}header{position:relative;display:flex;justify-content:space-between;gap:20px;padding:20px 28px;background:#101b28b8;border-bottom:1px solid #ffffff24}
            .example{position:relative;margin:28px;padding:22px;width:280px;background:#12243dcc;border:1px solid #ffffff33;border-radius:20px;backdrop-filter:blur(8px)}.example strong{font-size:36px;display:block;margin:10px 0}.example p{opacity:.8}
            dwb-lab-settings{display:block;max-width:760px;margin:16px auto}body.mobile dwb-lab-settings{margin:8px}
            </style><home-assistant></home-assistant>''')
    page.route('**/*',serve)
    def start(language='pl'):
        page.goto('http://capture.test/experimental/')
        page.evaluate('''async ([language,version])=>{
          window.ui=await import('/dwb-settings.js?v='+version);await import('/dwb-plants.js?v='+version);window.sky=await import('/dwb-physical-sky.js?v='+version);
          const profile={options:{engine:'physical',quality:'auto',card_effect:'frosted'},paths:[]};
          window.hass=document.querySelector('home-assistant').hass={user:{id:'demo',is_admin:false},language,config:{latitude:52.23,longitude:21.01,elevation:0,time_zone:'Europe/Warsaw'},
            states:{'weather.demo':{state:'partlycloudy',attributes:{temperature:22,humidity:54,wind_speed:12,wind_speed_unit:'km/h',wind_bearing:270}}},
            panels:{demo:{url_path:'dashboard-demo',title:language==='pl'?'Dom pokazowy':'Demo home',component_name:'lovelace'}},
            connection:{subscribeMessage:async cb=>{cb({value:profile});return ()=>{}}},callWS:async m=>m.type==='lovelace/config'?{views:[{path:'home',title:language==='pl'?'Salon':'Living room'},{path:'weather',title:language==='pl'?'Pogoda':'Weather'}]}:{value:profile}};
        }''',[language,version])
    rows=[]
    for name,engine,cond,t in [
        ('v22-physical-day','physical','partlycloudy',1782046800000),
        ('v22-physical-night','physical','clear-night',1797710400000),
        ('v22-classic-day','classic','partlycloudy',1782046800000)]:
        if args.only and name not in args.only:continue
        start()
        page.evaluate('''([engine,cond,t,version])=>{
          const canvas=document.createElement('canvas');document.body.append(canvas);const hfov=1.76,yaw=0;
          if(engine==='physical'){
            window.r=new sky.SkyRenderer(canvas,{webgl2:true});r.setQuality('high');r.resize(1440,900);
            window.state=sky.buildSkyTarget({physical:true,t,lat:52.23,lon:21.01,hfov,yaw,cond,cloud:cond==='clear-night'?0:47,windMs:4,bearing:270,tempC:15});
            window.draw=()=>r.draw(state,{time:2,wind:[0,0],hfov,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:2,snap:true,flash:0,bolt:0});
          }else{
            window.r=new ui.SkyRenderer(canvas);r.resize(1440,900,1);
            const cfg=ui.normalizeConfig({entity:'weather.demo',landscape:'hills',landscape_azimuth:0,land_state:sky.landState(t,52.23,0),preview_weather:cond,preview_time:'day',preview_cloud_coverage:47,animation:'off'});
            const scene=ui.deriveScene(cfg,hass.states,t);window.draw=()=>r.draw(scene,cfg,ui.quality(cfg),2);
          }
          draw();const header=document.createElement('header');header.textContent='Dynamic Weather Background '+version+' · '+(engine==='physical'?'Physical Sky · High':'Classic · Canvas 2D');
          const plate=document.createElement('section');plate.className='example';plate.innerHTML='<span>Pogoda · dane przykładowe</span><strong>'+(cond==='clear-night'?'8 °C':'22 °C')+'</strong><p>'+(cond==='clear-night'?'Pogodna noc':'Częściowe zachmurzenie')+'</p>';
          document.body.append(header,plate);
        }''',[engine,cond,t,version])
        page.wait_for_timeout(1500)
        result=page.evaluate('''engine=>{draw();if(r.failed)throw Error('Renderer failed');if(engine==='physical'){r.gl.finish();if(r.gl.getError())throw Error('GL error');if(!r.plants?.program)throw Error('Missing vegetation');}return {width:r.canvas?.width||document.querySelector('canvas').width,height:document.querySelector('canvas').height}}''',engine)
        page.screenshot(path=str(out/(name+'.png')));rows.append({'name':name,**result});print(name,flush=True)
    for language in ['pl','en']:
        for mobile in [False,True]:
            name='v22-settings-'+language+('-mobile' if mobile else '')
            if args.only and name not in args.only:continue
            page.set_viewport_size({'width':390 if mobile else 1000,'height':900});start(language)
            page.evaluate('''mobile=>{
              document.body.classList.toggle('mobile',mobile);const el=document.createElement('dwb-lab-settings');el.hass=hass;el.setConfig({entity:'weather.demo'});document.body.append(el);
            }''',mobile)
            page.wait_for_function("document.querySelector('dwb-lab-settings').shadowRoot.getElementById('card_effect').value==='frosted'")
            page.evaluate("document.querySelector('dwb-lab-settings').shadowRoot.querySelector('details').open=true")
            page.wait_for_function("document.querySelector('dwb-lab-settings').shadowRoot.querySelectorAll('details input').length>=3")
            name='v22-settings-'+language+('-mobile' if mobile else '')
            page.locator('dwb-lab-settings').screenshot(path=str(out/(name+'.png')));print(name,flush=True);rows.append({'name':name})
    assert not errors,errors
    print(json.dumps({'version':version,'captures':rows}));browser.close()
