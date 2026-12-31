
// Dodatkowe warstwy Classic są rysowane przed chmurami i przed opadami.
function classicLight(ctx,w,h,s){
  if(s.storm)return;
  const night=s.time==='night', low=['dawn','dusk'].includes(s.time);
  const x=w*(s.time==='dawn'?.29:.71),y=h*(low?.77:.23),r=Math.min(w,h);
  const light=ctx.createRadialGradient(x,y,0,x,y,r*.54);
  light.addColorStop(0,night?'#bfdaff99':low?'#ffbf6ee0':'#fffadfce');
  light.addColorStop(1,night?'#7798ff00':'#ffeccd00');
  ctx.globalAlpha=1-s.coverage*.009;
  ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
  ctx.fillStyle=night?'#e7f2ff':'#fff8df';
  ctx.beginPath();ctx.arc(x,y,r*(night?.021:.033),0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=1;
}
const profileKey='dwb_weather_lab_v1';
const keyFor=h=>'dwb.lab.v1.'+h.user.id;
let session;
// Kolejność kluczy po zapisie w HA nie jest częścią ustawień.
function signature(v){
  if(!v)return 'null';
  const options=v.options||{};
  return JSON.stringify([Object.keys(options).sort().map(k=>[k,options[k]]),[...(v.paths||[])].sort()]);
}
function prefs(h){
  if(session?.id===h.user?.id && session?.value)return session.value;
  try{return JSON.parse(localStorage.getItem(keyFor(h)))||{}}catch{return {}}
}
function receive(s,value){
  if(session!==s)return;
  if(value!=null && (!Array.isArray(value.paths)||!value.paths.every(p=>typeof p==='string')||
     !value.options||typeof value.options!=='object'))return;
  const changed=signature(s.value)!==signature(value);
  s.value=value;
  if(!changed)return;
  if(value)try{localStorage.setItem(keyFor(s.h),JSON.stringify(value))}catch{}
  window.dispatchEvent(new CustomEvent('dwb-profile',{detail:s.id}));
  updateRoute();
}
async function readProfile(h){
  const result=await h.callWS({type:'frontend/get_user_data',key:profileKey});
  if(!result||!Object.hasOwn(result,'value'))throw Error('HA');
  return result.value;
}
function syncProfile(h){
  if(!h?.user?.id||!h.callWS)return;
  if(session?.id===h.user.id&&session.connection===h.connection)return;
  session?.stop?.();clearInterval(session?.timer);
  const s=session={h,id:h.user.id,connection:h.connection};
  const poll=async()=>{
    if(document.hidden||s.reading)return;
    s.reading=true;
    try{receive(s,await readProfile(h))}catch{}finally{s.reading=false}
  };
  (async()=>{
    try{
      const stop=await h.connection.subscribeMessage(({value})=>receive(s,value),
        {type:'frontend/subscribe_user_data',key:profileKey});
      if(session===s)s.stop=stop;else stop();
    }catch{
      if(session!==s)return;
      s.timer=setInterval(poll,30000);
      poll();
    }
  })();
}
const hasType=(v,type)=>JSON.stringify(v).includes('"custom:'+type+'"');
const route=()=>{
  const path=location.pathname.replace(/\/$/,'');
  return path==='/weather-lab'?'/weather-lab/cielo':path;
};
function selectedPath(profile,path){
  const paths=profile.paths||[];
  return paths.includes(path)||paths.includes('/'+path.split('/')[1]+'/*');
}
function effective(h,config){
  const local=prefs(h);
  return selectedPath(local,route())?{...config,...local.options}:config;
}
const english=h=>languageFor(h)==='en';
const renderers={physical:'WebGL · Physical Sky',classic:'Classic · Canvas 2D'};
const choice=(obj,tag)=>Object.hasOwn(obj,tag)?tag:Object.keys(obj)[0];

class LabEditor extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'})}
  setConfig(config){this.config={...config};this.render()}
  set hass(h){
    const changed=!this.h||languageFor(h)!==languageFor(this.h)||h.user?.id!==this.h.user?.id;
    this.h=h;
    if(this.manager)syncProfile(h);
    if(changed)this.render();
  }
  render(){
    if(!this.config||!this.h)return;
    const en=english(this.h), t=(pl,us)=>en?us:pl;
    const local=this.manager?prefs(this.h):{};
    const baseline=signature(local);
    this.edited=false;
    const c=this.manager?{entity:this.config.entity,...(this.config.engine?{engine:this.config.engine}:{}),...local.options}:{...this.config};
    if(c.engine==='cielo')c.engine='physical';
    const root=this.shadowRoot;
    root.innerHTML=`<style>
      :host{display:block;min-width:0;max-width:100%;box-sizing:border-box;color:var(--primary-text-color,#213547);font:inherit}
      *,*::before,*::after{box-sizing:border-box}
      article{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;width:100%;gap:14px;padding:16px;background:var(--card-background-color,#fff);border-radius:18px}
      fieldset{margin:0;min-width:0;padding:14px;border:1px solid var(--divider-color,#8294ab55);border-radius:14px;display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
      legend{font-weight:600;padding:0 6px;color:var(--primary-color,#126791)}
      label{min-width:0;max-width:100%;overflow-wrap:anywhere;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
      select,button{min-width:0;box-sizing:border-box;font:inherit;padding:9px;max-width:100%;border-radius:9px;color:inherit;background:var(--secondary-background-color,#eef4fa);border:1px solid #8798ae70}
      label.choice,label.toggle,label.range{display:grid}
      label.choice{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
      label.choice select{width:100%}
      label.toggle{grid-template-columns:minmax(0,1fr) auto}
      label.range{grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto}
      label.range input{min-width:0;width:100%;margin:0}
      label.range output{text-align:right}
      @media(max-width:600px){label.choice{grid-template-columns:minmax(0,1fr)}label.range{grid-template-columns:minmax(0,1fr) auto}label.range span{grid-column:1/-1}}
      input{accent-color:var(--primary-color,#126791)} input[type=checkbox]{width:19px;height:19px;margin:0;justify-self:end}
      button{cursor:pointer}button.save{background:var(--primary-color,#126791);color:var(--text-primary-color,#fff)}
      [hidden]{display:none!important}output{min-width:3em}summary{cursor:pointer}details label{margin:9px 0}
      .sample{padding:18px;border-radius:12px;background:linear-gradient(125deg,#203952,#608fae 46%,#eca676 48%,#69483c)}
      .sample div{padding:12px;color:white;border-radius:10px}
    </style><article></article>`;
    const box=root.querySelector('article');
    const add=(parent,tag,text='')=>{
      const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
    };
    const group=title=>{const el=add(box,'fieldset');add(el,'legend',title);return el};
    if(this.manager)add(box,'strong',t('Dynamic Weather Background · Ustawienia','Dynamic Weather Background · Settings'));
    const sky=group(t('Tło pogodowe','Weather background'));
    const controls={};
    const field=(parent,key,label,def,values)=>{
      const row=add(parent,'label');row.className=values?'choice':typeof def==='boolean'?'toggle':'range';add(row,'span',label);
      const input=add(row,values?'select':'input');controls[key]=row;input.id=key;
      const val=c[key]??def;
      if(values){
        for(const [k,v] of Object.entries(values))input.add(new Option(v,k));
        input.value=choice(values,val);
      }else if(typeof def==='boolean'){
        input.type='checkbox';input.checked=val;
      }else{
        input.type='range';input.min=0;input.max=key==='glass_blur'?24:100;
        input.value=val;
        const out=add(row,'output');input.oninput=()=>{out.value=input.value+(key==='glass_blur'?' px':'%');paint()};
      }
      input.onchange=()=>{
        this.edited=true;
        c[key]=values?input.value:typeof def==='boolean'?input.checked:+input.value;
        paint();
        if(!this.manager)this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:{...c}},bubbles:true,composed:true}));
      };
    };
    const entities=Object.keys(this.h.states).filter(k=>k.startsWith('weather.'));
    if(c.entity&&!entities.includes(c.entity))entities.unshift(c.entity);
    field(sky,'entity',t('Pogoda','Weather'),entities[0],Object.fromEntries(entities.map(k=>[k,k])));
    field(sky,'engine',t('Silnik','Renderer'),'physical',{...renderers,off:t('Tylko wygląd kart','Card appearance only')});
    field(sky,'quality',t('Jakość','Quality'),'auto',Object.fromEntries(['auto','p30','lite','low','medium','high','cinema'].map(k=>[k,k.toUpperCase()])));
    field(sky,'motion',t('Animacja','Animation'),true);
    c.landscape='hills';
    add(sky,'p',t('Krajobraz: Wzgórza i łąki','Landscape: Hills and meadows'));
    const snowSensors=Object.keys(this.h.states).filter(k=>k.startsWith('sensor.')&&['mm','cm','m','in','ft','%'].includes(this.h.states[k].attributes?.unit_of_measurement));
    if(c.snow_depth_entity&&!snowSensors.includes(c.snow_depth_entity))snowSensors.unshift(c.snow_depth_entity);
    field(sky,'snow_depth_entity',t('Pokrywa śnieżna · czujnik (opcjonalnie)','Ground snow sensor (optional)'),'',{'':t('Automatycznie z pogody','Automatic from weather'),...Object.fromEntries(snowSensors.map(k=>[k,k]))});
    if(!this.manager){
      field(sky,'background',t('Cała zakładka','Full view'),false);
      field(sky,'hide_controls',t('Ukryj panel testowy','Hide test controls'),false);
    }
    if(this.manager){
      const navigation=group(t('Nawigacja','Navigation'));
      field(navigation,'view_swipe',t('Przesuwanie zakładek','Swipe between views'),true);
      field(navigation,'view_transition',t('Przejście','Transition'),'fade_slide',{
        fade_slide:t('Przesunięcie i zanikanie','Slide and fade'),fade:t('Zanikanie','Fade'),
        slide:t('Przesunięcie','Slide'),off:t('Wyłączone','Off')});
    }
    const look=group(t('Wygląd kart','Card appearance'));
    field(look,'card_effect',t('Powierzchnia','Surface'),'none',{none:t('Bez zmian','Unchanged'),soft:t('Przezroczystość','Transparency'),glass:'Glass',frosted:'Frosted'});
    field(look,'card_background_transparency',t('Przezroczystość tła','Background transparency'),55);
    field(look,'glass_blur',t('Rozmycie','Blur'),6);
    field(look,'glass_shine',t('Połysk','Shine'),35);
    field(look,'card_shadow',t('Cień','Shadow'),35);
    field(look,'card_border',t('Obramowanie','Border'),true);
    const sample=add(look,'div');sample.className='sample';
    const plate=add(sample,'div',t('Podgląd karty','Card preview'));
    const paint=()=>{
      const get=k=>root.getElementById(k).value;
      if(!this.manager)controls.hide_controls.hidden=!root.getElementById('background').checked;
      controls.quality.hidden=['classic','off'].includes(get('engine'));
      controls.motion.hidden=get('engine')==='off';
      const effect=get('card_effect'), none=effect==='none', glass=['glass','frosted'].includes(effect);
      for(const row of look.querySelectorAll('label'))row.hidden=none&&row!==controls.card_effect;
      controls.glass_blur.hidden=controls.glass_shine.hidden=!glass;
      const alpha=none?1:Math.max(.15,1-get('card_background_transparency')/100);
      plate.style.background='rgba(21,40,59,'+alpha+')';
      if(glass)plate.style.backgroundImage='linear-gradient(145deg,rgba(255,255,255,'+get('glass_shine')*.0028+'),transparent)';
      plate.style.backdropFilter=glass?'blur('+glassBlur({card_effect:effect,glass_blur:+get('glass_blur')},matchMedia('(pointer:coarse)').matches)+'px)':'none';
      plate.style.border=!none&&root.getElementById('card_border').checked?'1px solid #ffffff66':'none';
      plate.style.boxShadow=none?'none':'0 5px 16px rgba(0,0,0,'+get('card_shadow')/100+')';
    };
    paint();
    for(const input of root.querySelectorAll('input[type=range]'))input.oninput();
    if(!this.manager)return;
    const scope=group(t('Dashboardy i zakładki','Dashboards and views'));
    add(scope,'small',t('Profil konta HA na wszystkich urządzeniach. Odznaczenie przywraca ustawienia karty.','Your HA profile on all devices. Uncheck to restore the original card settings.'));
    const selected=new Set(local.paths||[]);
    for(const panel of Object.values(this.h.panels||{})){
      if(panel.component_name!=='lovelace'&&panel.component_name!=='lovelace-panel')continue;
      const path=panel.url_path;
      const item=add(scope,'details');
      add(item,'summary',panel.title||path);
      item.ontoggle=async()=>{
        if(!item.open||item.childElementCount>1)return;
        const msg=add(item,'small','…');
        try{
          const data=await this.h.callWS({type:'lovelace/config',url_path:path==='lovelace'?null:path});
          const views=data.views.map((v,i)=>[v,'/'+path+'/'+(v.path||i)]).filter(([v])=>!hasType(v,'dwb-lab-settings'));
          msg.remove();
          const boxes=[];
          const all=add(add(item,'label',t('Cały dashboard — także nowe zakładki','Entire dashboard — including future views')),'input');all.type='checkbox';
          const wildcard='/'+path+'/*';
          const sync=()=>{all.checked=selected.has(wildcard);all.indeterminate=!all.checked&&boxes.some(b=>b.checked)};
          for(const [v,url] of views){
            if(hasType(v,'dynamic-weather-background')){
              add(item,'p',(v.title||url)+t(' · starsza karta Classic',' · legacy Classic card'));
              continue;
            }
            const b=add(add(item,'label',v.title||url),'input');
            b.type='checkbox';b.dataset.path=url;b.checked=selected.has(url)||selected.has(wildcard);boxes.push(b);
            b.onchange=()=>{
              this.edited=true;
              if(selected.delete(wildcard))for(const box of boxes){if(box.checked)selected.add(box.dataset.path);else selected.delete(box.dataset.path)}
              if(b.checked)selected.add(url);else selected.delete(url);sync();
            };
          }
          all.onchange=()=>{
            this.edited=true;const value=all.checked;
            for(const url of [...selected])if(url.startsWith('/'+path+'/'))selected.delete(url);
            if(value)selected.add(wildcard);
            for(const b of boxes)b.checked=value;
            sync();
          };
          all.disabled=!boxes.length;sync();
        }catch{msg.textContent=t('Nie udało się odczytać zakładek','Unable to read views')}
      };
    }
    const save=add(box,'button',t('Zapisz w Home Assistant','Save to Home Assistant'));save.className='save';
    const reload=add(box,'button',t('Wczytaj profil z HA','Reload HA profile'));
    if(this.h.user?.is_admin){const setup=add(box,'button',t('Kreator instalacji','Setup wizard'));setup.onclick=()=>showDwbSetup(this.h)}
    const note=add(box,'div');note.setAttribute('role','status');
    const conflict=t('Profil zmieniono na innym urządzeniu. Wczytaj go ponownie.','Profile changed on another device. Reload it first.');
    this.refresh=()=>{
      if(this.saving)return;
      if(this.edited)note.textContent=conflict;
      else this.render();
    };
    reload.onclick=async()=>{
      try{const s=session;const value=await readProfile(this.h);receive(s,value);this.render()}
      catch{note.textContent=t('Odczyt HA niedostępny','HA read failed')}
    };
    save.onclick=async()=>{
      const h=this.h,s=session;
      const value={options:{...c},paths:[...selected].sort()};
      this.saving=true;save.disabled=reload.disabled=true;
      for(const field of box.querySelectorAll('fieldset'))field.disabled=true;
      try{
        const previous=await readProfile(h);
        if(session!==s||h.user.id!==this.h.user.id)return;
        if(previous && signature(previous)!==baseline){
          receive(s,previous);note.textContent=conflict;return;
        }
        await h.callWS({type:'frontend/set_user_data',key:profileKey,value});
        const stored=await readProfile(h);
        if(session!==s)return;
        receive(s,stored);
        if(signature(stored)!==signature(value)){note.textContent=conflict;return}
        this.render();
        this.shadowRoot.querySelector('[role=status]').textContent=t('Zapisano w HA','Saved to HA')+' · '+selected.size;
      }catch{note.textContent=t('Nie potwierdzono zapisu w HA. Sprawdź połączenie.','HA save unconfirmed. Check connection.')}
      finally{
        this.saving=false;save.disabled=reload.disabled=false;
        for(const field of box.querySelectorAll('fieldset'))field.disabled=false;
      }
    };
  }
}

class LabSettings extends LabEditor {
  constructor(){
    super();this.manager=true;
    this.listener=e=>{if(e.detail===this.h?.user?.id)this.refresh?.()};
  }
  connectedCallback(){window.addEventListener('dwb-profile',this.listener)}
  disconnectedCallback(){window.removeEventListener('dwb-profile',this.listener)}
  getCardSize(){return 9}
}

// Poza wybranymi ścieżkami nie szukamy widoku ani nie tworzymy tła.
let injected, retry, watch;
function updateRoute(){
  clearTimeout(retry);clearInterval(watch);
  injected?.remove();injected=null;
  const path=route(),ha=document.querySelector('home-assistant');
  if(!ha?.hass?.user){retry=setTimeout(updateRoute,1000);return}
  syncProfile(ha.hass);
  const cfg=prefs(ha.hass);
  if(!selectedPath(cfg,path))return;
  const view=activeTabView();
  if(!view||!customElements.get('dwb-cielo-lab')){retry=setTimeout(updateRoute,400);return}
  const tabs=view.lovelace?.config?.views;
  const current=tabs?.find((v,i)=>String(v.path||i)===path.split('/').pop());
  if(!current)return;
  if(tabs[view.index]&&tabs[view.index]!==current){retry=setTimeout(updateRoute,80);return}
  if(/"custom:(dwb-cielo-lab|dynamic-weather-background|dwb-lab-settings)"/.test(JSON.stringify(current)))return;
  const card=document.createElement('dwb-cielo-lab');
  card.setConfig({...cfg.options,background:true,hide_controls:true});
  card.hass=ha.hass;
  (view.shadowRoot||view).append(card);
  injected=card;
  watch=setInterval(()=>{
    if(!card.isConnected||route()!==path||!selectedPath(prefs(ha.hass),path))updateRoute();
    else card.hass=ha.hass;
  },1000);
}
// Jedna próbka dopiero po zleceniu rzeczywistej klatki renderera.
function frameReport(gaps,target){
  const sorted=[...gaps].sort((a,b)=>a-b);
  const elapsed=gaps.reduce((a,b)=>a+b,0);
  const p=q=>sorted[Math.ceil(q*sorted.length)-1];
  return {fps:1000*gaps.length/elapsed,median:p(.5),p95:p(.95),max:p(1),
    slow:gaps.filter(x=>x>1500/target).length,count:gaps.length};
}
// Numery obiektów obowiązują tylko w bieżącym dokumencie. WeakMap nie
// utrzymuje odłączonych kart, kontekstów ani programów przy życiu.
const objectIds=new WeakMap();
let nextId=0,lastDraw;
function objectId(obj){
  if(!obj)return '-';
  if(!objectIds.has(obj))objectIds.set(obj,++nextId);
  return objectIds.get(obj);
}
function traceDraw(card,now){
  const r=card.renderer;
  if(!transitionDebug||!r||card.$('engine').value!=='physical')return;
  const renderer=objectId(r),gl=objectId(r.gl),canvas=objectId(r.canvas),program=objectId(r.program);
  const old=lastDraw;
  const first=card.firstLabFrame;
  const reused=old&&old.renderer===renderer&&old.gl===gl&&old.canvas===canvas;
  const count=reused?old.count+1:1;
  lastDraw={renderer,gl,canvas,program,now,count};
  if(first||!reused||program!==old.program||card.nextLabSample<=now){
    const reason=!old?'initial':!reused?'new':first?'reuse':program!==old.program?'shader':'sample';
    traceTab('WebGL '+reason+' renderer='+renderer+' gl='+gl+' canvas='+canvas+
      ' program='+program+' frame='+count+' t='+card.t.toFixed(3)+
      ' gap='+(old?Math.round(now-old.now)+'ms':'-')+' '+r.quality+' '+r.canvas.width+'x'+r.canvas.height+
      ' skipped='+card.labSkipped+' motion='+card.moving+' lost='+r.gl.isContextLost());
    if(first){
      const container=card.portal?.parentNode?.host||card.portal?.parentElement;
      traceTab('layer connected='+card.canvas.isConnected+' z='+getComputedStyle(card.portal).zIndex+
        ' container='+container?.localName+' isolation='+(container?getComputedStyle(container).isolation:'-')+
        ' view-z='+getComputedStyle(card.view).zIndex);
    }
    card.nextLabSample=first?now+650:Infinity;
    card.firstLabFrame=false;
  }
}
function diagnostics(card){
  if(!transitionDebug||card.measure)return;
  const en=english(card._hass),t=(pl,us)=>en?us:pl;
  const panel=document.createElement('details');
  panel.style.cssText='width:100%;line-height:1.75';
  panel.dataset.noSwipe='';
  panel.innerHTML=`<summary style="cursor:pointer">${t('Diagnostyka wydajności','Performance diagnostics')}</summary>
    <label>${t('Cel','Target')} <select id="benchTarget"><option value="15">P30 · 15 FPS</option>
    <option value="30">${t('Telefon','Phone')} · 30 FPS</option>
    <option value="60">${t('Komputer','Desktop')} · 60 FPS</option></select></label>
    <button id="benchStart"></button>
    <div style="font-size:.87em">${t('Bieżąca scena i jakość · 2 s rozgrzewki + 15 s pomiaru · cel nie zmienia jakości','Current scene and quality · 2 s warm-up + 15 s sampling · target does not change quality')}</div>
    <div id="benchResult" role="status" style="white-space:pre-line"></div>`;
  card.shadowRoot.querySelector('.controls').append(panel);
  const target=card.$('benchTarget'),button=card.$('benchStart'),out=card.$('benchResult');
  target.value=card.$('quality').value==='p30'?'15':matchMedia('(pointer:coarse)').matches?'30':'60';
  let run,timer;
  function stop(message){
    clearTimeout(timer);
    if(card.gpu!==card.renderer?.autoGpu)card.gpu?.dispose();card.gpu=null;
    run=null;target.disabled=false;button.textContent=t('Uruchom test','Run test');
    if(message)out.textContent=message;
  }
  stop();
  card.stopTest=()=>{if(run)stop(t('Test przerwany','Test interrupted'))};
  button.onclick=()=>{
    if(run){card.stopTest();return}
    const engine=card.$('engine').value;
    if(engine==='off'||card.media.matches||!card.$('motion').checked||
       (engine!=='classic'&&(!card.renderer||card.renderer.software||card.renderer.failed||card.renderer.lost))){
      stop(t('Włącz animację i sprawdź akcelerację GPU lub wybierz Classic.','Enable animation and check GPU acceleration or choose Classic.'));return;
    }
    const now=performance.now();
    if(engine!=='classic')card.gpu=card.renderer.autoGpu||new GpuTiming(card.renderer.gl);
    run={start:now+2000,next:now+500,gaps:[],busy:0,levels:new Set(),target:+target.value};
    target.disabled=true;button.textContent=t('Zatrzymaj','Stop');
    out.textContent=t('Rozgrzewka…','Warming up…');
    timer=setTimeout(()=>stop(t('Za mało klatek','Not enough frames')),24000);
  };
  card.shadowRoot.querySelector('.controls').addEventListener('change',e=>{
    if(!panel.contains(e.target))card.stopTest();
  });
  card.measure=(now,busy=false)=>{
    if(card.labTrace){
      if(!busy)traceDraw(card,now);
      else if(++card.labSkipped===1)traceTab('WebGL busy renderer='+objectId(card.renderer));
    }
    if(!run||now<run.start)return;
    if(!run.gpuStarted){card.gpu?.clear();run.gpuStarted=true}
    card.gpu?.poll();
    if(busy){run.busy++;return}
    const flat=card.$('engine').value==='classic',r=flat?card.flat:card.renderer;
    const label=(flat?'Classic':r.quality)+' '+r.canvas.width+'×'+r.canvas.height;
    run.levels.add(label);
    if(run.last!==undefined)run.gaps.push(now-run.last);
    else run.first=now;
    run.last=now;
    const elapsed=now-run.first;
    if(now<run.next&&elapsed<15000)return;
    run.next=now+1000;
    if(elapsed<15000){
      out.textContent=label+' · '+Math.floor(elapsed/1000)+' / 15 s'+(card.gpu?'\n'+card.gpu.report(en):'');return;
    }
    if(run.gaps.length<3){stop(t('Za mało klatek','Not enough frames'));return}
    const a=frameReport(run.gaps,run.target);
    stop([card.$('engine').value+' · '+card.$('cond').value+' · '+[...run.levels].join(' → '),
      a.fps.toFixed(1)+' / '+run.target+' FPS · '+t('mediana','median')+' '+a.median.toFixed(1)+' ms · P95 '+a.p95.toFixed(1)+' ms · max '+Math.round(a.max)+' ms',
      t('Opóźnione odstępy','Slow intervals')+' '+a.slow+'/'+a.count+' · '+t('pominięcia GPU','GPU skips')+' '+run.busy,
      card.gpu?.report(en)||t('GPU: Classic — brak pomiaru','GPU: Classic — not measured')].join('\n'));
  };
}

function connect(card){
  card.$('panelExpandedLabel').textContent=english(card._hass)?'Hide settings':'Ukryj ustawienia';
  card.$('panelCollapsedLabel').textContent=english(card._hass)?'Settings':'Ustawienia';
  card.$('status').hidden=!transitionDebug;
  card.labTrace=route().startsWith('/weather-lab/');
  if(card.labTrace){
    card.firstLabFrame=true;card.labSkipped=0;
    tracePanel();
    traceTab('connect '+route().split('/')[2]+' index='+card.view?.index+' engine='+(card.config.engine||'physical'));
  }
  syncProfile(card._hass);
  card.stopTest?.();
  const fixed=card.labTrace&&card.config.transition_test===true;
  const c={...(fixed?card.config:effective(card._hass,card.config))};
  if(c.engine==='cielo')c.engine='physical';
  if(!card.$('engine').querySelector('[value=off]'))card.$('engine').add(new Option(english(card._hass)?'Cards only':'Tylko karty','off'));
  card.options=c;
  for(const key of ['engine','quality','motion']){
    const el=card.$(key);
    if(key==='motion')el.checked=c.motion!==false;
    else el.value=c[key]??(key==='engine'?'physical':'auto');
  }
  card.$('engine').onchange=()=>{
    card.endFade?.();
    const mode=card.$('engine').value;
    for(const id of ['scale','quality','date','hour','period','motion','cond']){
      card.$(id).closest('label').style.display=mode==='off'||(mode==='classic'&&['scale','quality','date','hour'].includes(id))?'none':'';
    }
    card.$('period').querySelector('[value=custom]').disabled=mode==='classic';
    if(mode==='classic'&&card.$('period').value==='custom')card.$('period').value='auto';
    if(mode==='off')card.$('status').textContent=english(card._hass)?'Cards only':'Tylko wygląd kart';
  };
  card.$('engine').dispatchEvent(new Event('change'));
  resume(card);
  const panel=card.shadowRoot.querySelector('ha-card');
  panel.hidden=!!c.hide_controls&&!!card.portal;
  card.style.display=panel.hidden?'none':'block';
  card.surface?.restore();card.surface=null;
  if(card.portal){
    card.surface=new ViewCardStyles(card.view);
    card.surface.apply({...DEFAULTS,card_background_transparency:55,glass_blur:6,...c});
  }
  diagnostics(card);
  const controls=card.shadowRoot.querySelector('.controls');
  const glass=['glass','frosted'].includes(c.card_effect);
  controls.style.backdropFilter=glass?'blur('+glassBlur({...DEFAULTS,glass_blur:6,...c},matchMedia('(pointer:coarse)').matches)+'px)':'';
  controls.style.background=c.card_effect&&c.card_effect!=='none'?'rgba(16,34,56,'+Math.max(.15,1-(c.card_background_transparency??55)/100)+')':'';
}
function classic(card,rect,now){
  autoGpu(card.renderer);
  if(!card.flat){
    const canvas=document.createElement("canvas");
    card.canvas.after(canvas);
    card.flat=new SkyRenderer(canvas);
  }
  const r=card.flat;
  r.canvas.hidden=false;card.canvas.hidden=true;card.overlay.hidden=true;
  card.overlay.style.display='none';
  const moving=card.$('motion').checked&&!card.media.matches;
  const key=[rect.width,rect.height,moving,card.$('quality').value].join();
  if(!card.dirty&&key===card.flatKey&&now-card.flatAt<(moving?50:60000))return;
  card.flatKey=key;card.flatAt=now;
  const h=card._hass,cond=card.$('cond').value,period=card.$('period').value;
  const snow=cond==='live'?landSnow(h,card.options,h.states[card.options.entity]?.attributes):{};
  const c={...DEFAULTS,lightning:true,...card.options,land_state:landState(Date.now(),h.config?.latitude,snow.groundSnow),animation:moving?'auto':'off',
    preview_weather:cond==='live'?'off':cond==='sunshower'?'rainy':cond,
    preview_cloud_coverage:({sunny:0,'clear-night':0,sunshower:35,partlycloudy:45,cirrostratus:28})[cond]??90,
    preview_time:['day','dusk','dawn','night'].includes(period)?period:'auto'};
  const s=deriveScene(c,h.states,Date.now());
  const q=quality(c,!moving,rect.width<768);
  if(r.w!==rect.width||r.h!==rect.height)r.resize(rect.width,rect.height,q.dpr);
  if(moving)card.flatSeconds=(card.flatSeconds||0)+Math.min(.1,(now-(card.prevFlat||now))/1000);
  card.prevFlat=now;
  r.draw(s,c,q,card.flatSeconds||0);
  card.startFade?.();
  card.measure?.(now);
  card.$('status').textContent='Classic · Canvas 2D · '+s.condition+' · '+s.time;
  card.dirty=false;
}
// Stała warstwa ma własny kontekst nad tłem hui-view-background (-1).
// Widoki są nad płótnem. Zapisujemy tylko własne zmiany i cofamy je przy wyjściu.
function layerStyles(){
  const saved=[];
  return {
    set(el,property,value){
      saved.push({el,property,value:el.style.getPropertyValue(property),priority:el.style.getPropertyPriority(property),
        hadStyle:el.hasAttribute('style'),applied:value});
      el.style.setProperty(property,value,'important');
    },
    restore(){
      for(const row of saved.reverse()){
        const {el,property,value,priority,hadStyle,applied}=row;
        if(el.style.getPropertyValue(property)!==applied||el.style.getPropertyPriority(property)!=='important')continue;
        if(value)el.style.setProperty(property,value,priority);else el.style.removeProperty(property);
        if(!hadStyle&&!el.style.length)el.removeAttribute('style');
      }
      saved.length=0;
    }
  };
}
// Tło i kontener HA mogą być tworzone ponownie niezależnie od hui-view.
function styleViewContainer(portal,container){
  if(container?.localName==='hui-view-container'||container?.id==='view'){
    portal.dwbContainers??=new WeakSet();
    if(!portal.dwbContainers.has(container)){
      portal.dwbContainers.add(container);
      const base=portal.dwbStack;
      if(getComputedStyle(container).position==='static')base.set(container,'position','relative');
      base.set(container,'z-index','1');
      base.set(container,'background-color','transparent');
      base.set(container,'background-image','none');
    }
    portal.dwbBackgrounds??=new WeakSet();
    for(const node of [...container.children].filter(n=>n.localName==='hui-view-background')){
      if(portal.dwbBackgrounds.has(node))continue;
      portal.dwbBackgrounds.add(node);
      portal.dwbStack.set(node,'visibility','hidden');
    }
  }
}
let liveLayer;
function layerStack(portal,view){
  liveLayer=portal;
  if(!portal.dwbStack){
    const container=portal.parentNode?.host||portal.parentElement;
    const styles=layerStyles();
    if(container)styles.set(container,'isolation','isolate');
    portal.dwbStack=styles;
  }
  portal.style.zIndex='0';
  styleViewContainer(portal,view.parentElement);
  if(!portal.dwbObserver){
    const owner=portal.parentNode;
    portal.dwbObserver=new MutationObserver(records=>{
      if(!records.some(r=>r.target===owner||r.target.localName==='hui-view-container'||r.target.id==='view'))return;
      for(const node of owner.children)styleViewContainer(portal,node);
    });
    portal.dwbObserver.observe(owner,{childList:true,subtree:true});
  }
  const styles=layerStyles();
  if(getComputedStyle(view).position==='static')styles.set(view,'position','relative');
  styles.set(view,'z-index','1');
  return ()=>styles.restore();
}
function releasePortal(portal){
  if(parked?.portal===portal)return;
  portal.dwbObserver?.disconnect();
  portal.dwbStack?.restore();
  if(liveLayer===portal)liveLayer=null;
  portal.remove();
}
// Jedna sesja tła na użytkownika i dashboard. Bez drugiej pętli animacji.
let parked;
function discard(){
  if(!parked)return;
  clearTimeout(parked.timeout);
  parked.holder?.remove();
  if(parked.portal){parked.portal.dwbObserver?.disconnect();parked.portal.dwbStack?.restore();if(liveLayer===parked.portal)liveLayer=null;parked.portal.remove();}
  parked.state.renderer?.dispose();
  parked=null;
}
const sharedKeys=['renderer','canvas','flat','t','wind','flatSeconds','prevFlat',
  'current','camera','strike','mode','pacing','cameraTime','size'];
function persistentBackground(h){
  return route().startsWith('/weather-lab/')||!!(h?.user?.id&&selectedPath(prefs(h),route()));
}
function persistentPortal(h){
  const key=JSON.stringify([h?.user?.id,route().split('/')[1]]);
  if(parked?.key!==key){discard();return null}
  return parked.portal;
}
function park(card){
  if(card.portal?.hasAttribute('data-dwb-persistent')&&!persistentBackground(card._hass)){
    releasePortal(card.portal);return;
  }
  traceTab('park index='+card.view?.index+' engine='+card.$('engine')?.value);
  if(!card.portal||!card.labKey||(!card.renderer&&!card.flat))return;
  discard();
  card.endFade?.();
  const state={};
  for(const key of sharedKeys)state[key]=card[key];
  const placeholder=card.canvas.cloneNode();
  placeholder.hidden=false;
  const persistent=card.portal.hasAttribute('data-dwb-persistent');
  if(!persistent){
    card.canvas.replaceWith(placeholder);
    card.flat?.canvas.remove();
  }
  const holder=null;
  card.canvas=placeholder;
  card.renderer=card.flat=card.pacing=card.mode=null;
  card.wind=[0,0];card.t=card.flatSeconds=0;card.strike=null;
  const controls={};
  if(persistent)for(const id of ['cond','period','date','hour','scale','dir','az','names']){
    const el=card.$(id);
    controls[id]=el.type==='checkbox'?el.checked:el.value;
  }
  parked={portal:persistent?card.portal:null,holder,controls,state,key:card.labKey,at:performance.now(),engine:card.$('engine').value,
    moving:card.$('motion').checked,timeout:setTimeout(discard,60000)};
}
function resume(card){
  if(!card.portal||!card._hass?.user?.id)return;
  card.labKey=JSON.stringify([card._hass.user.id,route().split('/')[1]]);
  if(!parked||card.renderer||card.flat)return;
  if(parked.key!==card.labKey){discard();return}
  const {state,at,engine,moving,controls,holder}=parked;
  if(state.canvas.parentNode?.host?.hasAttribute('data-dwb-persistent')&&engine===card.$('engine').value){
    for(const [id,value] of Object.entries(controls||{})){
      const el=card.$(id);
      if(el.type==='checkbox')el.checked=value;else el.value=value;
    }
  }
  if(card.labTrace)traceTab('resume renderer='+objectId(state.renderer)+' t='+state.t.toFixed(3));
  clearTimeout(parked.timeout);parked=null;
  if(!state.canvas.parentNode?.host?.hasAttribute('data-dwb-persistent'))card.canvas.replaceWith(state.canvas);
  Object.assign(card,state);
  if(card.flat&&card.flat.canvas.parentNode!==card.canvas.parentNode)card.canvas.after(card.flat.canvas);
  holder?.remove();
  if(card.labTrace)traceTab('canvas resumed connected='+card.canvas.isConnected);
  if(card.renderer)card.renderer._onLostCb=card.renderer._onRestoredCb=card.wake;
  const dt=Math.max(0,(performance.now()-at)/1000);
  if(moving&&!card.media.matches&&dt<2){
    if(engine==='classic')card.flatSeconds=(card.flatSeconds||0)+dt;
    else if(engine!=='off'&&card.current){
      card.t+=dt;
      card.wind=card.wind.map((v,i)=>(v+card.current.windDir[i]*card.current.windSpeed*dt)%4096);
    }
  }
  card.prevFlat=undefined;
  card.last=0;card.dirty=true;
  const next=card.$('engine').value;
  if(engine!==next&&next!=='off'&&engine!=='off'&&dt<2&&!card.media.matches&&prefs(card._hass).options?.view_transition!=='off'){
    const old=engine==='classic'?card.flat?.canvas:card.canvas;
    if(old){
      // Używamy istniejącej powierzchni. Odczyt bufora WebGL po prezentacji
      // przy preserveDrawingBuffer=false zwróciłby pustą klatkę.
      old.style.setProperty('display','block','important');
      old.style.zIndex='2';
      const fade=old.animate([{opacity:1},{opacity:0}],{duration:480,easing:'ease-in-out'});
      // Czekamy na pierwszą klatkę nowego silnika, także po kompilacji GLSL.
      fade.pause();
      card.startFade=()=>{card.startFade=null;fade.play()};
      card.endFade=()=>{
        card.startFade=null;
        fade.onfinish=fade.oncancel=null;
        fade.cancel();
        old.style.removeProperty('display');old.style.removeProperty('z-index');
        card.endFade=null;
      };
      fade.onfinish=fade.oncancel=card.endFade;
    }
  }
}

// Buforowane zakładki HA mogą mieć rozmiar i visibility:visible poza ekranem.
// Nie zatrzymuj wyszukiwania na pierwszym hui-view z poprzednim indeksem.
function activeTabView(){
  if(!route().startsWith('/weather-lab/'))return originalTabView();
  const target=route().split('/')[2],queue=[document.querySelector('home-assistant')];
  let fallback;
  for(const node of queue){
    if(!node||node.matches('ha-card,ha-dialog,hui-card,[hidden],[inert],[aria-hidden=true]'))continue;
    if(node.localName==='hui-view'){
      const rect=node.getBoundingClientRect();
      if(rect.right<=0||rect.left>=innerWidth||rect.bottom<=0||rect.top>=innerHeight||
         getComputedStyle(node).visibility==='hidden')continue;
      const current=node.lovelace?.config?.views?.[node.index];
      if(current&&String(current.path??node.index)===target)return node;
      if(!current)fallback??=node;
      continue;
    }
    if(node.shadowRoot)queue.push(...node.shadowRoot.children);
    queue.push(...node.children);
  }
  return fallback;
}
function navConfig(view){
  const h=view?.hass||document.querySelector('home-assistant')?.hass;
  const views=view?.lovelace?.config?.views;
  if(!h?.user||!views||view.lovelace.editMode)return;
  const profile=prefs(h),path=route(),lab=path.startsWith('/weather-lab/');
  if(!lab&&!selectedPath(profile,path))return;
  const tabs=views.map((v,i)=>({v,path:String(v.path??i)}))
    .filter(({v})=>!v.subview&&v.visible!==false&&(!Array.isArray(v.visible)||v.visible.some(e=>e.user===h.user.id)));
  const index=tabs.findIndex(t=>t.path===path.split('/')[2]);
  if(index<0||hasType(tabs[index].v,'dynamic-weather-background'))return;
  const options=profile.options||{};
  return {tabs,index,swipe:options.view_swipe??true,mode:options.view_transition??'fade_slide'};
}
let gesture;
const touchOptions={capture:true,passive:true};
window.addEventListener('touchstart',e=>{
  gesture=null;
  if(e.touches.length!==1||e.defaultPrevented)return;
  const path=e.composedPath(),view=path.find(el=>el.localName==='hui-view');
  if(!navConfig(view)?.swipe)return;
  const t=e.touches[0];
  if(t.clientX<24||t.clientX>innerWidth-24)return;
  for(const el of path){
    if(el===view)break;
    if(!el.matches)continue;
    if(el.matches('input,textarea,button,select,a,summary,label,[contenteditable],[role=slider],[role=dialog],[role=button],ha-dialog,ha-slider,ha-switch,ha-chart-base,ha-history-graph,ha-control-slider,ha-map,[data-no-swipe]'))return;
    if(el.scrollWidth>el.clientWidth+4&&/auto|scroll/.test(getComputedStyle(el).overflowX))return;
  }
  gesture={view,path:route(),x:t.clientX,y:t.clientY,id:t.identifier,time:performance.now()};
},touchOptions);
window.addEventListener('touchcancel',()=>{gesture=null},touchOptions);
window.addEventListener('touchmove',e=>{
  if(!gesture)return;
  const t=e.touches[0];
  if(e.touches.length!==1||t.identifier!==gesture.id||
     Math.abs(t.clientY-gesture.y)>Math.max(20,Math.abs(t.clientX-gesture.x)*.8))gesture=null;
},touchOptions);
window.addEventListener('touchend',e=>{
  const g=gesture;gesture=null;
  if(!g||e.touches.length||e.defaultPrevented||!g.view.isConnected||route()!==g.path||performance.now()-g.time>1100)return;
  const t=Array.from(e.changedTouches).find(x=>x.identifier===g.id);
  if(!t)return;
  const dx=t.clientX-g.x,dy=t.clientY-g.y;
  if(Math.abs(dx)<Math.max(48,Math.min(90,innerWidth*.12),Math.abs(dy)*1.6))return;
  const cfg=navConfig(g.view);
  if(!cfg?.swipe)return;
  const next=cfg.tabs[cfg.index+(dx<0?1:-1)];
  if(!next||next.path==='..'||next.path==='.'||!next.path||/[/?#]/.test(next.path))return;
  const dest='/'+g.path.split('/')[1]+'/'+next.path;
  traceTab('swipe');
  capture(g.view);
  history.pushState(null,'',dest);
  window.dispatchEvent(new CustomEvent('location-changed',{detail:{replace:false}}));
},touchOptions);

// Poza hui-view, żeby wynik przetrwał wymianę karty i układu.
// Odczyt geometrii bez przejmowania nawigacji, także przy braku profilu tła.
const transitionDebug=new URLSearchParams(location.search).has('dwb_debug');
const traceScope=()=>transitionDebug?/^\/(weather-lab|dashboard-dom)(?:\/|$)/.exec(route())?.[1]:null;
function visibleCard(layout){
  const queue=[layout];
  for(const node of queue){
    if(node.matches('ha-card,hui-card')&&node.getBoundingClientRect().height>2)return node;
    if(node.shadowRoot)queue.push(...node.shadowRoot.children);
    queue.push(...node.children);
    if(queue.length>500)break;
  }
}
// Bez odczytów GPU. Rejestrujemy każdą klatkę widoczności przez całe przejście.
function observeCanvas(id){
  if(!transitionDebug||!route().startsWith('/weather-lab/')||!liveLayer)return;
  const portal=liveLayer,canvas=portal.shadowRoot.querySelector('canvas'),parent=canvas.parentNode;
  const start=performance.now();
  let frames=0,hidden=0,resizes=0,moved=0,previousSize,lastState,previous=start,maxGap=0;
  function sample(now){
    const rect=canvas.getBoundingClientRect(),size=canvas.width+'x'+canvas.height;
    const visible=canvas.isConnected&&canvas.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&rect.width>0&&rect.height>0;
    frames++;if(!visible)hidden++;
    if(previousSize&&size!==previousSize)resizes++;
    if(canvas.parentNode!==parent)moved++;
    previousSize=size;maxGap=Math.max(maxGap,now-previous);previous=now;
    const state=[visible,size,Math.round(rect.x),Math.round(rect.y)].join(' ');
    if(state!==lastState){
      traceTab('#'+id+' canvas '+state);
      lastState=state;
    }
    if(id===transitionId&&route().startsWith('/weather-lab/')&&now-start<1400)requestAnimationFrame(sample);
    else traceTab('#'+id+' canvas audit frames='+frames+' hidden='+hidden+' resizes='+resizes+' moved='+moved+' max-gap='+Math.round(maxGap)+'ms');
  }
  requestAnimationFrame(sample);
}
function observeTab(id){
  const scope=traceScope();
  if(!scope)return;
  for(const delay of [100,390,860,1400])setTimeout(()=>{
    if(transitionId!==id||traceScope()!==scope)return;
    const view=activeTabView();
    if(!view){traceTab('#'+id+' no view');return}
    const layouts=tabLayouts(view);
    const describe=node=>{
      if(!node)return '-';
      const r=node.getBoundingClientRect(),css=getComputedStyle(node);
      return Math.round(r.left)+','+Math.round(r.top)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' α='+Number(css.opacity).toFixed(2);
    };
    const layout=layouts[0];
    const card=layout&&visibleCard(layout);
    traceTab('#'+id+' +'+delay+' index='+view.index+' layouts='+layouts.length+
      ' animations='+(layout?.getAnimations().length||0)+' layout='+describe(layout)+' card='+describe(card)+
      ' exit='+describe(outgoingTab?.sheet));
  },delay);
}
let traceBox,traceOutput,traceDashboard;
const traceLines=[];
function traceTab(message){
  if(!traceScope())return;
  traceLines.push(Math.round(performance.now())+' '+message);
  if(traceLines.length>120)traceLines.shift();
  if(traceBox?.open)showTrace();
}
function showTrace(){
  traceOutput.value=traceLines.join('\n');
  traceOutput.scrollTop=traceOutput.scrollHeight;
}
function tracePanel(){
  const scope=traceScope();
  if(traceDashboard!==scope){
    traceBox?.remove();traceBox=null;traceOutput=null;traceLines.length=0;traceDashboard=scope;lastDraw=null;
  }
  if(!scope||!transitionDebug||traceBox||!document.body)return;
  const en=english(document.querySelector('home-assistant')?.hass||{language:navigator.language});
  traceBox=document.createElement('details');
  traceBox.id='dwb-transition-log';
  traceBox.dataset.noSwipe='';
  traceBox.style.cssText='position:fixed;top:calc(64px + env(safe-area-inset-top));right:10px;z-index:90;background:#122137ed;color:white;border-radius:10px;padding:8px 12px;font:14px/1.5 sans-serif;max-width:calc(100vw - 48px)';
  traceBox.innerHTML=`<summary style="cursor:pointer">${en?'Tab diagnostics':'Diagnostyka przejść'}</summary>
    <textarea readonly aria-label="Dynamic Weather Background log" style="display:block;width:min(510px,78vw);height:32vh;font:12px/1.5 monospace"></textarea>
    <button>${en?'Copy':'Kopiuj'}</button> <button>${en?'Clear':'Wyczyść'}</button> <span role="status"></span>`;
  traceOutput=traceBox.querySelector('textarea');
  const [copy,clear]=traceBox.querySelectorAll('button'),status=traceBox.querySelector('span');
  traceBox.ontoggle=()=>{if(traceBox?.open)showTrace()};
  copy.onclick=async()=>{
    showTrace();
    try{await navigator.clipboard.writeText(traceOutput.value);status.textContent=en?'Copied':'Skopiowano'}
    catch{traceOutput?.select();status.textContent=en?'Copy selection':'Skopiuj zaznaczenie'}
  };
  clear.onclick=()=>{traceLines.length=0;status.textContent='';showTrace()};
  document.body.append(traceBox);
  traceTab(scope==='dashboard-dom'?'DOM · ms':'Dynamic Weather Background · ms · '+route().split('/')[2]);
}
tracePanel();
let previous=route(),transitionId=0,arrival=[];
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
// Starszy moduł Classic tworzy kopię także przy braku konfiguracji przejścia.
// Jej nieanimowany bridge zasłania laboratorium przez 1900 ms. Usuwamy tylko
// kopię o strukturze tego znanego modułu, wyłącznie na ścieżkach Dynamic Weather Background.
let replicaGuard;
function syncReplicaGuard(){
  if(!route().startsWith('/weather-lab/')){
    replicaGuard?.disconnect();replicaGuard=null;return;
  }
  if(replicaGuard||!document.body)return;
  const removeLegacy=node=>{
    if(!route().startsWith('/weather-lab/')||!(node instanceof HTMLElement)||
       node.parentElement!==document.body||node.hasAttribute('data-dwb-lab-transition')||
       !node.inert||node.getAttribute('aria-hidden')!=='true'||node.style.position!=='fixed'||
       node.style.zIndex!=='40'||node.children.length!==2)return;
    const [bridge,sheet]=node.children;
    if(!bridge.style.background.includes('--lovelace-background')||
       sheet.style.position!=='absolute'||sheet.style.pointerEvents!=='none'||
       (sheet.style.textSizeAdjust!=='none'&&sheet.style.webkitTextSizeAdjust!=='none'))return;
    node.remove();
    traceTab('compat removed legacy replica');
  };
  replicaGuard=new MutationObserver(records=>{
    for(const record of records)for(const node of record.addedNodes)removeLegacy(node);
  });
  replicaGuard.observe(document.body,{childList:true});
  for(const node of [...document.body.children])removeLegacy(node);
}
syncReplicaGuard();
function capture(view){
  const cfg=navConfig(view);
  if(!cfg||cfg.mode==='off'||reduceMotion())return;
  captureOutgoingTab(view);
  if(outgoingTab){
    outgoingTab.path=route();
    outgoingTab.bridge.remove();
  }
}
// Przechwyć wygląd przed odłączeniem przez HA. Nie blokuj obsługi kliknięcia.
window.addEventListener('click',e=>{
  if(e.button||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  const tab=e.composedPath().find(n=>n.matches?.('ha-tab-group-tab,ha-tab,ha-tab-group [role=tab]'));
  if(!tab||tab.dataset.path===route().split('/')[2])return;
  traceTab('click '+tab.localName);
  const h=document.querySelector('home-assistant')?.hass;
  if(!h||(!route().startsWith('/weather-lab/')&&!selectedPath(prefs(h),route())))return;
  capture(activeTabView());
},true);
function transition(event){
  tracePanel();
  syncReplicaGuard();
  traceTab(event?.type||'history');
  const from=previous,to=route();
  if(to===from)return;
  previous=to;gesture=null;
  const id=++transitionId;
  observeTab(id);
  observeCanvas(id);
  const log=msg=>traceTab('#'+id+' '+msg);
  if(to.startsWith('/weather-lab/')&&from.startsWith('/weather-lab/'))log(from.split('/')[2]+' → '+to.split('/')[2]);
  for(const a of arrival)if(a.playState!=='finished')a.cancel();
  arrival=[];
  if(from.split('/')[1]!==to.split('/')[1]){clearOutgoingTab();discard();return}
  const h=document.querySelector('home-assistant')?.hass;
  if(!h||reduceMotion()||(!to.startsWith('/weather-lab/')&&!selectedPath(prefs(h),to))){
    log(!h?'no hass':reduceMotion()?'reduced motion':'outside profile');
    clearOutgoingTab();return;
  }
  const old=outgoingTab?.path===from?outgoingTab:null;
  log('snapshot='+!!old);
  if(old)old.layer.style.visibility='visible';
  const start=performance.now();
  let started,waiting;
  function enter(){
    if(id!==transitionId)return;
    if(performance.now()-start>1600){log('timeout');clearOutgoingTab();return}
    const view=activeTabView(),cfg=navConfig(view);
    const lab=to.startsWith('/weather-lab/');
    const layout=view&&(lab?tabLayouts(view).find(el=>getComputedStyle(el).visibility!=='hidden'):
      tabLayouts(view)[0]||view.querySelector(tabTypes.join(',')));
    const actual=view?.lovelace?.config?.views?.[view.index];
    if(!cfg||!layout||layout.hidden||view.hidden||(actual&&String(actual.path??view.index)!==to.split('/')[2])){
      const reason='wait view='+view?.index+' cfg='+!!cfg+' layout='+layout?.localName+' hidden='+!!(view?.hidden||layout?.hidden);
      if(reason!==waiting)log(waiting=reason);
      requestAnimationFrame(enter);return;
    }
    const before=cfg.tabs.findIndex(tab=>tab.path===from.split('/')[2]);
    if(before<0||cfg.mode==='off'){log('skip '+cfg.mode+' from='+before);clearOutgoingTab();return}
    // W laboratorium przesuwane karty zajmują rozłączne części kadru.
    // Pełne zanikanie wygaszało nową kartę na większość drogi.
    const paired=to.startsWith('/weather-lab/')&&cfg.mode==='fade_slide';
    const duration=paired?800:1300;
    const distance=(before<cfg.index?1:-1)*Math.max(1,Math.round(view.getBoundingClientRect().width));
    function move(node,exit){
      const animations=[];
      const play=(key,edge,center,duration,easing)=>{
        const frames=[{[key]:edge},{[key]:center}];
        animations.push(node.animate(exit?frames.reverse():frames,
          {duration,easing,fill:exit?'forwards':'none'}));
      };
      const ease='cubic-bezier(.42,0,.58,1)';
      if(cfg.mode!=='fade')play('translate',(exit?-distance:distance)+'px 0','0px 0',800,ease);
      if(cfg.mode!=='slide')play('opacity',paired ? .8 : 0,1,duration,paired?ease:'linear');
      return animations;
    }
    const surface=getComputedStyle(layout).display==='contents'?view:layout;
    log('start '+cfg.mode+' '+surface.localName+' index='+view.index+' dx='+distance);
    arrival=move(surface,false);
    const lastIn=arrival.at(-1);
    lastIn.onfinish=()=>log('finish connected='+surface.isConnected);
    lastIn.oncancel=()=>log('cancel');
    let sampled=false;
    // HA może wymienić układ po aktualizacji indeksu. Kontynuuj od tej
    // samej klatki, bez ponownego uruchamiania animacji wyjścia.
    const first=started===undefined;
    started??=document.timeline.currentTime;
    if(!first)for(const a of arrival)a.startTime=started;
    function follow(){
      if(id!==transitionId||document.timeline.currentTime-started>=duration)return;
      if(!sampled&&document.timeline.currentTime-started>=380&&traceBox){
        sampled=true;
        const css=getComputedStyle(surface),rect=surface.getBoundingClientRect();
        log('sample '+lastIn.playState+' x='+css.translate+' opacity='+css.opacity+' size='+Math.round(rect.width)+'x'+Math.round(rect.height)+' visible='+css.visibility);
      }
      // HA może zachować poprzednią sekcję pod display:none bez atrybutu hidden.
      if(!layout.isConnected||layout.hidden||view.hidden||
         (lab&&(!layout.getClientRects().length||getComputedStyle(layout).visibility==='hidden'))){
        log('layout replaced');
        for(const a of arrival)a.cancel();
        enter();
        return;
      }
      requestAnimationFrame(follow);
    }
    requestAnimationFrame(follow);
    if(first&&old&&old===outgoingTab){
      clearTimeout(old.timer);
      const finish=()=>{if(old===outgoingTab)clearOutgoingTab()};
      old.timer=setTimeout(finish,duration+150);
      const last=move(old.sheet,true).at(-1);
      last.onfinish=last.oncancel=finish;
    }
  }
  requestAnimationFrame(enter);
}
// Zmiana historii może nastąpić bez zdarzenia HA. transition pomija duplikaty.
window.navigation?.addEventListener('currententrychange',()=>queueMicrotask(transition));
window.addEventListener('location-changed',transition);
window.addEventListener('popstate',transition);
Object.assign(LabEditor,{autoGpu,connect,classic,effective,park,resume,layerStack,releasePortal,persistentBackground,persistentPortal});
if(!customElements.get('dwb-lab-editor')){
  customElements.define('dwb-lab-editor',LabEditor);
  customElements.define('dwb-lab-settings',LabSettings);
  window.addEventListener('location-changed',()=>{
    injected?.remove();injected=null;clearInterval(watch);
    clearTimeout(retry);retry=setTimeout(updateRoute,32);
  });
  window.addEventListener('popstate',updateRoute);
  window.addEventListener('storage',e=>{if(e.key?.startsWith('dwb.lab.'))updateRoute()});
  if(document.querySelector('home-assistant'))updateRoute();
}
