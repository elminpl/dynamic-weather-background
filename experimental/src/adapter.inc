/*
MIT License

Copyright (c) 2026 Fabio Scarparo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
// Upstream source blobs: 20-util.js:b829dddd95c2fee73ff9906c3d05f7160b49521a, 30-astro.js:a190a6b38f0837590c37e19c5a7a93ea9da6c7ac, 40-sky-model.js:019fc24140b5f237681790a64e57c4c6f4131a1e, 50-shader.js:395e8edd286db27412555e5183e8eaf7ecef3805, 55-cinema.js:5f27b6a9c0656894feff1875c69cc7f32478d8e3, 60-renderer.js:f9347aa721e1fe69dd33046373134c02e5996d23

class DwbCieloLab extends HTMLElement {
 static getConfigElement(){
   return document.createElement('dwb-lab-editor');
 }
 static getStubConfig(h){return {entity:Object.keys(h?.states||{}).find(k=>k.startsWith('weather.')),engine:'physical'}}
 constructor(){super();this.attachShadow({mode:'open'});setupLabPanel(this);this.tick=this.tick.bind(this);this.wind=[0,0];this.t=0;this.last=0;this.dirty=true;this.media=matchMedia('(prefers-reduced-motion: reduce)');}
 setConfig(c){
   if(this.portal&&!c.background){
     this.surface?.restore();this.flat?.canvas.remove();this.flat=null;
     this.unmountBackground();
   }
   this.config=c;this.boundUI=false;this.dirty=true}
 set hass(h){this._hass=h;const e=h.states[(this.options||this.config)?.entity];const k=JSON.stringify([h.config?.time_zone,h.config?.latitude,h.config?.longitude,h.config?.elevation,labObservations(h,this.options||this.config||{},e?.attributes||{}),e?.attributes?.humidity,e?.attributes?.wind_speed_unit,e?.state,e?.attributes?.cloud_coverage,e?.attributes?.wind_speed,e?.attributes?.wind_bearing,e?.attributes?.temperature_unit,e?.attributes?.temperature]);if(k!==this.key){this.key=k;this.dirty=true}}
 getCardSize(){return 3}
 previewTime(loc, cond) {
   const now = Date.now();
   const clock = skyClock(loc.time_zone);
   const mode = this.$('period').value;
   const date = this.$('date');
   if (!this.fixedDate || !date.value) date.value = clock.date(now);
   if (mode === 'live' || (mode === 'auto' && cond === 'live')) return now;
   const day = date.value;
   if (mode === 'custom') return clock.local(day, this.$('hour').value || '12:00');
   const period = mode === 'auto' ? (cond === 'clear-night' ? 'night' : 'day') : mode;
   if (period === 'night') return clock.local(day, '00:00');

   const tomorrow = new Date(Date.parse(day + 'T00:00Z') + 86400000).toISOString().slice(0, 10);
   const start = clock.local(day, '00:00');
   const end = clock.local(tomorrow, '00:00');
   const events = sunEvents(start, end - 1, Number(loc.latitude), Number(loc.longitude));
   const rise = events.find(e => e.type === 'rise')?.t;
   const set = events.find(e => e.type === 'set')?.t;
   if (period === 'dawn') return rise ?? clock.local(day, '06:00');
   if (period === 'dusk') return set ?? clock.local(day, '18:00');
   return rise < set ? (rise + set) / 2 : clock.local(day, '12:00');
 }
 mountBackground(){
 if(!this.config?.background||this.portal)return;
 let v=this;
 while(v&&v.localName!=='hui-view'){
   if(['hui-card-preview','hui-dialog-edit-card','ha-dialog','dialog'].includes(v.localName))return;
   v=v.parentElement||v.getRootNode()?.host;
 }
 if(!v)return;
 this.view=v;this.oldIsolation=[v.style.getPropertyValue('isolation'),v.style.getPropertyPriority('isolation')];
 v.style.setProperty('isolation','isolate','important');
 this.boundUI=false;
 const persistent=customElements.get('dwb-lab-editor')?.persistentBackground?.(this._hass)??false;
 this.portal=persistent?customElements.get('dwb-lab-editor')?.persistentPortal?.(this._hass):null;
 const existing=!!this.portal;
 this.portal??=document.createElement('div');this.portal.setAttribute('data-dynamic-weather-background','');
 Object.assign(this.portal.style,{position:'fixed',top:'0',left:'0',width:'100vw',height:'100dvh',zIndex:'-1',pointerEvents:'none',overflow:'hidden',background:'linear-gradient(#24466c,#94b4cc)'});
 const root=this.portal.shadowRoot||this.portal.attachShadow({mode:'open'});
 if(!existing)root.innerHTML='<style>:host{display:block}[hidden]{display:none!important}canvas{position:absolute;inset:0;display:block;width:100%;height:100%}</style>';
 if(!existing)root.append(this.canvas,this.overlay);
 if(persistent){
   this.portal.dataset.dwbPersistent='';
   if(!existing){
     const container=v.parentElement;
     const owner=(container?.localName==='hui-view-container'||container?.id==='view')?container.parentNode:v.parentNode;
     owner.prepend(this.portal);
   }
   this.releaseLayerView=customElements.get('dwb-lab-editor')?.layerStack(this.portal,v);
 }else (v.shadowRoot||v).prepend(this.portal);
 this.shadowRoot.querySelector('ha-card').style.minHeight='0';
 this.shadowRoot.querySelector('ha-card').style.background='transparent';this.style.display='block';this.shadowRoot.querySelector('ha-card').style.marginTop='0';this.shadowRoot.querySelector('ha-card').style.position='fixed';this.shadowRoot.querySelector('ha-card').style.bottom='16px';this.shadowRoot.querySelector('ha-card').style.left='50%';this.shadowRoot.querySelector('ha-card').style.transform='translateX(-50%)';this.shadowRoot.querySelector('ha-card').style.width='min(780px, calc(100vw - 32px))';this.shadowRoot.querySelector('ha-card').style.maxHeight='45vh';this.shadowRoot.querySelector('ha-card').style.overflow='auto';this.shadowRoot.querySelector('ha-card').style.zIndex='5';
 this.dirty=true;
 }
 unmountBackground(){if(!this.portal)return;this.shadowRoot.querySelector('ha-card').prepend(this.canvas,this.overlay);if(this.portal.hasAttribute('data-dwb-persistent'))customElements.get('dwb-lab-editor')?.releasePortal(this.portal);else this.portal.remove();this.releaseLayerView?.();this.releaseLayerView=null;if(this.oldIsolation[0])this.view.style.setProperty('isolation',...this.oldIsolation);else this.view.style.removeProperty('isolation');this.portal=null;this.view=null;this.shadowRoot.querySelector('ha-card').removeAttribute('style')}
 connectedCallback(){
   this.wake=()=>{this.stopTest?.();this.last=0;this.pacing?.reset();this.dirty=true};
   this.refreshProfile=e=>{
     if(e.detail===this._hass?.user?.id){this.boundUI=false;this.dirty=true}
   };
   window.addEventListener('dwb-profile',this.refreshProfile);
   document.addEventListener('visibilitychange',this.wake);
   this.last=0;this.dirty=true;this.raf=requestAnimationFrame(this.tick)}
 disconnectedCallback(){this.stopTest?.();window.removeEventListener('dwb-profile',this.refreshProfile);document.removeEventListener("visibilitychange",this.wake);cancelAnimationFrame(this.raf);this.surface?.restore();this.surface=null;this.boundUI=false;
 customElements.get('dwb-lab-editor')?.park?.(this);
 this.flat?.canvas.remove();this.flat=null;this.canvas.hidden=false;this.unmountBackground();this.renderer?.dispose();this.renderer=null;this.current=null;this.camera=null;this.travel=false;const c=this.canvas.cloneNode();this.canvas.replaceWith(c);this.canvas=c}
 tick(now){
   this.raf=requestAnimationFrame(this.tick);
   if(document.hidden||!this._hass||!this.config){
     this.last=0;this.pacing?.reset();return;
   }
   try{this.mountBackground()}catch(e){this.$('status').textContent='Błąd montowania: '+e.message;return}
   const ui=customElements.get('dwb-lab-editor');
   if(ui&&!this.boundUI){ui.connect(this);this.boundUI=true}
   if(this.$('engine').value==='off'){
     ui?.autoGpu?.(this.renderer);
     this.canvas.hidden=true;this.overlay.hidden=true;
     if(this.flat)this.flat.canvas.hidden=true;
     if(this.portal)this.portal.style.background='transparent';
     return;
   }
   if(this.portal&&this.portal.style.background==='transparent')this.portal.style.background='linear-gradient(#24466c,#94b4cc)';
   if(!this.flat)this.canvas.hidden=false;
   const mode=this.$('quality').value;
   const adaptive=mode==='auto'||mode==='p30';
   if(mode!==this.mode){
     this.mode=mode;
     this.pacing=adaptive?new SkyPacing(mode,matchMedia('(pointer: coarse)').matches):null;
     this.dirty=true;
   }
   const pace=this.pacing;
   const rect=this.portal?{width:innerWidth,height:innerHeight}:this.canvas.getBoundingClientRect();
   if(!rect.width||!rect.height||(!this.portal&&(rect.bottom<=0||rect.top>=innerHeight))){
     this.last=0;pace?.reset();return;
   }
   if(this.$('engine').value==='classic'&&ui){
     this.last=0;ui.classic(this,rect,now);return;
   }
   if(this.flat){this.flat.canvas.hidden=true;this.canvas.hidden=false}
   const size=[rect.width,rect.height,devicePixelRatio].join(',');
   if(size!==this.size||!this.last){
     this.size=size;this.dirty=true;pace?.reset();
   }
   try{
     if(!this.renderer)this.renderer=new SkyRenderer(this.canvas,{webgl2:true,
       onLost:()=>{this.last=0;this.dirty=true},onRestored:()=>{this.last=0;this.dirty=true}});
     const r=this.renderer;
     if(r.failed||r.lost)throw Error('WebGL niedostępny');
     const moving=this.$('motion').checked&&!this.media.matches&&!(adaptive&&r.software);
     if(this.moving!==moving){
       this.moving=moving;this.dirty=true;pace?.reset();
     }
     const meter=ui?.autoGpu?.(r,pace,moving)||this.gpu;
     if(!this.dirty&&!moving&&!this.travel&&now-(this.targetAt||0)<60000)return;
     if(pace&&moving){
       if(!pace.due(now))return;
       const busy=r.pending();
       pace.sample(now,busy,meter?.reading?.(),meter?.hint?.(pace.period));
       if(busy){this.measure?.(now,true);return}
     }else if(!this.dirty&&now-this.last<1000/(QUALITY[mode]?.fps||30)-.5)return;
     const dt=this.last?Math.min(.1,(now-this.last)/1000):0;
     this.last=now;
     const tier=pace?pace.budget.tier:mode;
     r.setQuality(tier);
     if(r.failed)throw Error('WebGL niedostępny');
     if(r.software&&moving)throw Error('GPU programowe – wyłącz animację');
     r.resize(rect.width,rect.height,pace?.budget);
const e=this._hass.states[(this.options||this.config).entity],a=e?.attributes||{},loc=this._hass.config;const selected=this.$('cond').value;const cond=selected==='live'?(e?.state||'partlycloudy'):selected;const obs=selected==='live' && this.$('engine').value==='physical'
   ? labObservations(this._hass,this.options||this.config,a) : null;
 const sceneTime=(this.dirty||!this.target||now-(this.targetAt||0)>60000)?this.previewTime(loc,selected):this.sceneTime;this.sceneTime=sceneTime;const view=labCamera(this,rect),hfov=view.hfov;if(this.dirty||!this.target||now-(this.targetAt||0)>60000){this.target=buildSkyTarget({...obs,city:num(this.config.city_glow),yaw:0,t:sceneTime,physical:true,discScale:Number(this.$('scale').value),refractionTempC:selected==='live'&&['°C','°F'].includes(a.temperature_unit)?toCelsius(num(a.temperature),a.temperature_unit):10,pressureRatio:Math.exp(-Math.max(0,Number(loc.elevation)||0)/8400),observerKm:(Number(loc.elevation)||0)/1000,aerosol:selected==='live'?1+Math.max(0,(num(a.humidity)??50)-50)/45:1.2,lat:Number(loc.latitude),lon:Number(loc.longitude),hfov,cond,cloud:selected==='live'?(num(a.cloud_coverage)??undefined):undefined,windMs:windToMs(num(a.wind_speed),a.wind_speed_unit),bearing:bearingDeg(a.wind_bearing)??270});this.targetAt=now}if(!this.current||!moving||this.current.physical!==this.target.physical){this.current=structuredClone(this.target)}else{const duration=Math.max(1000,Math.min(30000,Number(this.config.weather_transition_duration)||8000));const k=1-Math.exp(-dt*1000*4/duration);for(const [key,value] of Object.entries(this.target)){if(typeof value==='number'){let old=this.current[key];if(key==='moonPhase'||key==='moonLightAngle'||key==='moonPole'){const delta=Math.atan2(Math.sin(value-old),Math.cos(value-old));this.current[key]=old+delta*k}else this.current[key]=lerp(old,value,k)}else if(Array.isArray(value)){this.current[key]=value.map((n,i)=>lerp(this.current[key][i],n,k));if(['sunDir','moonDir','lightDir'].includes(key))this.current[key]=v3norm(this.current[key]);}}}if(moving){this.t+=dt;this.wind=this.wind.map((v,i)=>(v+this.current.windDir[i]*this.current.windSpeed*dt)%4096)}const frame=cameraState(this,this.current,view,now);r.draw(frame,{gpu:meter?.sample(r,now),trackGPU:adaptive&&moving,time:this.t,wind:this.wind,...stormPulse(this,frame,hfov,moving && this.target.physical && this.target.lightning),...view,front:-.096,par:[0,0],snap:!moving&&!this.travel});if(r.failed)throw Error('Błąd renderera');this.measure?.(now);this.canvas.style.visibility='visible';this.startFade?.();drawGuide(this,frame,view,rect.width,rect.height);if(this.dirty||now>=(this.nextStatus||0)){
 this.nextStatus=now+1000;
 this.$('status').textContent=cond+(obs?
   ' · '+(obs.visibilityKm===undefined?'zamglenie szacowane':'widoczność '+Number(obs.visibilityKm.toFixed(3))+' km')
   +' · '+(obs.groundSnow===undefined?'śnieg na gruncie: brak danych':obs.snowCm!==undefined?'pokrywa '+Number(obs.snowCm.toFixed(2))+' cm':'pokrywa '+Math.round(obs.snowPercent)+'%')
   +' · '+(obs.precip===undefined?'opad wg stanu':Number(obs.precip.toFixed(2))+' mm/h'):'')+' · WebGL '+(r.gl2?'2':'1')+' · '+(pace?mode+' → ':'')+r.quality+' '+this.canvas.width+'×'+this.canvas.height+
 (pace?.stats&&moving?' · '+pace.stats:'')+(moving?' · animacja':' · statycznie')+' · Księżyc '+(this.target.moonFrac*100).toFixed(1)+'%'+(this.target.physical?' · az. '+this.target.moonAzDeg.toFixed(2)+'° · wys. geom. '+this.target.moonAltDeg.toFixed(2)+'° · poz. '+this.target.moonApparentDeg.toFixed(2)+'° · Ø '+(120*this.target.moonRadius/RAD).toFixed(1)+'′ · od środka Ziemi '+Math.round(this.target.moonDistanceKm)+' km':'')+' · kąt '+Math.round(this.target.moonLightAngle/RAD)+'° · '+new Intl.DateTimeFormat('pl-PL',{timeZone:loc.time_zone||undefined,dateStyle:'short',timeStyle:'short'}).format(sceneTime);}}catch(e){this.overlay.style.display='none';this.canvas.style.visibility='hidden';this.endFade?.();this.$('status').hidden=false;this.$('status').textContent='Tryb awaryjny CSS: '+e.message;}this.dirty=false}
}
if(!customElements.get('dwb-cielo-lab'))customElements.define('dwb-cielo-lab',DwbCieloLab);

window.customCards=window.customCards||[];
if(!window.customCards.some(c=>c.type==='dwb-cielo-lab'))window.customCards.push({type:'dwb-cielo-lab',name:'Dynamic Weather Background · Classic / WebGL',preview:true});
