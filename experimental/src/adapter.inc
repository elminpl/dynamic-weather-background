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
 constructor(){super();this.attachShadow({mode:'open'});setupLabPanel(this);this.tick=this.tick.bind(this);this.wind=[0,0];this.t=0;this.last=0;this.dirty=true;this.media=matchMedia('(prefers-reduced-motion: reduce)');}
 setConfig(c){this.config=c;this.dirty=true}
 set hass(h){this._hass=h;const e=h.states[this.config?.entity];const k=JSON.stringify([e?.state,e?.attributes?.cloud_coverage,e?.attributes?.wind_speed,e?.attributes?.wind_bearing,e?.attributes?.temperature]);if(k!==this.key){this.key=k;this.dirty=true}}
 getCardSize(){return 3}
 previewTime(loc,cond){const now=Date.now(),mode=this.$('period').value,tz=loc.time_zone||Intl.DateTimeFormat().resolvedOptions().timeZone;const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});const parts=t=>Object.fromEntries(fmt.formatToParts(t).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));const p=parts(now);const date=p.year+'-'+p.month+'-'+p.day;if(!this.$('date').value)this.$('date').value=date;const local=(d,h)=>{const wanted=Date.parse(d+'T'+h+':00Z');if(!Number.isFinite(wanted))return now;let t=wanted;for(let i=0;i<3;i++){const p=parts(t);const observed=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);t+=wanted-observed;}return t;};if(mode==='custom')return local(this.$('date').value,this.$('hour').value||'12:00');if(mode==='live'||(mode==='auto'&&cond==='live'))return now;const lat=Number(loc.latitude),lon=Number(loc.longitude);const noon=local(date,'12:00');const events=sunEvents(noon-86400000/2,noon+86400000/2,lat,lon);const rise=events.find(e=>e.type==='rise')?.t,set=events.find(e=>e.type==='set')?.t;let m=mode==='auto'?(cond==='clear-night'?'night':'day'):mode;if(m==='day')return rise&&set?(rise+set)/2:noon;if(m==='dawn')return rise||local(date,'06:00');if(m==='dusk')return set||local(date,'18:00');return local(date,'00:00');}
 mountBackground(){
 if(!this.config?.background||this.portal)return;
 let v=this;while(v&&v.localName!=='hui-view')v=v.parentElement||v.getRootNode()?.host;
 if(!v)return;
 this.view=v;this.oldIsolation=[v.style.getPropertyValue('isolation'),v.style.getPropertyPriority('isolation')];
 v.style.setProperty('isolation','isolate','important');
 this.portal=document.createElement('div');
 Object.assign(this.portal.style,{position:'fixed',top:'0',left:'0',width:'100vw',height:'100dvh',zIndex:'-1',pointerEvents:'none',overflow:'hidden',background:'linear-gradient(#24466c,#94b4cc)'});
 const root=this.portal.attachShadow({mode:'open'});
 root.innerHTML='<style>:host{display:block}canvas{display:block;width:100%;height:100%}</style>';
 root.append(this.canvas);
 (v.shadowRoot||v).prepend(this.portal);
 this.shadowRoot.querySelector('ha-card').style.minHeight='0';
 this.shadowRoot.querySelector('ha-card').style.background='transparent';this.style.display='block';this.shadowRoot.querySelector('ha-card').style.marginTop='0';this.shadowRoot.querySelector('ha-card').style.position='fixed';this.shadowRoot.querySelector('ha-card').style.bottom='16px';this.shadowRoot.querySelector('ha-card').style.left='50%';this.shadowRoot.querySelector('ha-card').style.transform='translateX(-50%)';this.shadowRoot.querySelector('ha-card').style.width='min(780px, calc(100vw - 32px))';this.shadowRoot.querySelector('ha-card').style.maxHeight='45vh';this.shadowRoot.querySelector('ha-card').style.overflow='auto';this.shadowRoot.querySelector('ha-card').style.zIndex='5';
 this.dirty=true;
 }
 unmountBackground(){if(!this.portal)return;this.shadowRoot.querySelector('ha-card').prepend(this.canvas);this.portal.remove();if(this.oldIsolation[0])this.view.style.setProperty('isolation',...this.oldIsolation);else this.view.style.removeProperty('isolation');this.portal=null;this.view=null}
 connectedCallback(){this.last=0;this.dirty=true;this.raf=requestAnimationFrame(this.tick)}
 disconnectedCallback(){cancelAnimationFrame(this.raf);this.unmountBackground();this.renderer?.dispose();this.renderer=null;this.current=null;const c=this.canvas.cloneNode();this.canvas.replaceWith(c);this.canvas=c}
 tick(now){this.raf=requestAnimationFrame(this.tick);if(document.hidden||!this._hass||!this.config){this.last=0;return}try{this.mountBackground()}catch(e){this.$('status').textContent='Błąd montowania: '+e.message;return}const tier=this.$('quality').value;const moving=this.$('motion').checked&&!this.media.matches;const rect=this.portal?{width:innerWidth,height:innerHeight}:this.canvas.getBoundingClientRect();if(!rect.width||!rect.height){this.$('status').textContent='Oczekiwanie na rozmiar tła';return;}const size=rect.width+','+rect.height+','+tier;if(size!==this.size){this.size=size;this.dirty=true}if(!this.dirty&&now-(this.targetAt||0)<60000&&(!moving||now-this.last<1000/(QUALITY[tier]?.fps||15)))return;const dt=this.last?Math.min(.1,(now-this.last)/1000):0;this.last=now;try{if(!this.renderer)this.renderer=new SkyRenderer(this.canvas,{webgl2:true,onLost:()=>{this.dirty=true},onRestored:()=>{this.dirty=true}});const r=this.renderer;r.setQuality(tier);if(r.failed||r.lost)throw Error('WebGL niedostępny');if(r.software&&moving)throw Error('GPU programowe – wyłącz animację');const e=this._hass.states[this.config.entity],a=e?.attributes||{},loc=this._hass.config;const selected=this.$('cond').value;const cond=selected==='live'?(e?.state||'partlycloudy'):selected;const sceneTime=(this.dirty||!this.target||now-(this.targetAt||0)>60000)?this.previewTime(loc,selected):this.sceneTime;this.sceneTime=sceneTime;const hfov=Math.max(1.1,Math.min(2.9,1.1*rect.width/rect.height));if(this.dirty||!this.target||now-(this.targetAt||0)>60000){this.target=buildSkyTarget({t:sceneTime,physical:this.$('engine').value==='physical',pressureRatio:Math.exp(-Math.max(0,Number(loc.elevation)||0)/8400),observerKm:(Number(loc.elevation)||0)/1000,aerosol:selected==='live'?1+Math.max(0,(num(a.humidity)??50)-50)/45:1.2,lat:Number(loc.latitude),lon:Number(loc.longitude),hfov,cond,cloud:selected==='live'?(num(a.cloud_coverage)??undefined):undefined,windMs:windToMs(num(a.wind_speed),a.wind_speed_unit)||0,bearing:bearingDeg(a.wind_bearing)??270});this.targetAt=now;r.resize(rect.width,rect.height)}if(!this.current||!moving){this.current=structuredClone(this.target)}else{const duration=Math.max(1000,Math.min(30000,Number(this.config.weather_transition_duration)||8000));const k=1-Math.exp(-dt*1000*4/duration);for(const [key,value] of Object.entries(this.target)){if(typeof value==='number'){let old=this.current[key];if(key==='moonPhase'||key==='moonLightAngle'){const delta=Math.atan2(Math.sin(value-old),Math.cos(value-old));this.current[key]=old+delta*k}else this.current[key]=lerp(old,value,k)}else if(Array.isArray(value)){this.current[key]=value.map((n,i)=>lerp(this.current[key][i],n,k));if(['sunDir','moonDir','lightDir'].includes(key))this.current[key]=v3norm(this.current[key]);}}}if(moving){this.t+=dt;this.wind=this.wind.map((v,i)=>(v+this.current.windDir[i]*this.current.windSpeed*dt)%4096)}r.draw(this.current,{time:this.t,wind:this.wind,flash:0,flashAz:0,bolt:0,boltSeed:0,hfov,hMin:0.015,hMax:1.115,front:-.1,par:[0,0],scenery:0,snap:!moving});if(r.failed)throw Error('Błąd renderera');this.canvas.style.visibility='visible';this.$('status').textContent=cond+' · WebGL '+(r.gl2?'2':'1')+' · '+r.quality+(moving?' · animacja':' · statycznie')+' · Księżyc '+(this.target.moonFrac*100).toFixed(1)+'% · kąt '+Math.round(this.target.moonLightAngle/RAD)+'° · '+new Intl.DateTimeFormat('pl-PL',{timeZone:loc.time_zone||undefined,dateStyle:'short',timeStyle:'short'}).format(sceneTime);}catch(e){this.canvas.style.visibility='hidden';this.$('status').textContent='Tryb awaryjny CSS: '+e.message;}this.dirty=false}
}
if(!customElements.get('dwb-cielo-lab'))customElements.define('dwb-cielo-lab',DwbCieloLab);
