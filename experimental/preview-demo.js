// Wyłącznie lokalny podgląd: bez timerów w tle i bez zmiany stanu rendererów/Auto.
export function mountPreviewDemo({root=document,onChange=()=>{},now=()=>performance.now(),random=Math.random}={}){
 const get=id=>root.getElementById(id),enabled=get('demo'),period=get('demoPeriod'),next=get('demoNext');
 const weather=get('weather'),hour=get('hour');let deadline=null;const listeners=[];
 const listen=(el,event,fn)=>{el.addEventListener(event,fn);listeners.push(()=>el.removeEventListener(event,fn))};
 const schedule=()=>{deadline=enabled.checked&&!root.hidden?now()+Number(period.value)*1000:null;paint(now())};
 const pick=values=>values[Math.min(values.length-1,Math.floor(random()*values.length))];
 function paint(time){
  const seconds=Math.min(Number(period.value),Math.max(0,Math.ceil(((deadline??time)-time)/1000)));
  const label=enabled.checked?(root.hidden?'Pokaz wstrzymany':'Następna zmiana za '+seconds+' s'):'Pokaz zatrzymany';
  if(next.textContent!==label)next.textContent=label;
 }
 function change(){
  weather.value=pick([...weather.options].map(o=>o.value).filter(v=>v!==weather.value));
  const hours=weather.value==='clear-night'?[0,1,2,3,22,23]:weather.value==='sunny'?[9,10,11,12,13,14,15,16,17]:[0,5,7,10,13,16,19,21,23];
  hour.value=pick(hours.filter(h=>h!==Number(hour.value)));onChange();schedule();
 }
 for(const id of ['weather','hour','date'])listen(get(id),'input',()=>{enabled.checked=false;schedule()});
 listen(enabled,'change',schedule);listen(period,'change',schedule);listen(get('demoNow'),'click',change);
 listen(root,'visibilitychange',schedule);listen(root.defaultView||window,'pageshow',schedule);
 schedule();
 return {tick(time){if(root.hidden)return;if(enabled.checked&&deadline!==null&&time>=deadline)change();paint(time)},dispose(){for(const remove of listeners)remove();deadline=null}};
}

const clone=value=>structuredClone(value);
const ease=t=>t*t*(3-2*t);
const angle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const norm=v=>{const d=Math.hypot(...v);return d>1e-10?v.map(x=>x/d):v};
function direction(a,b,t){
 a=norm(a);b=norm(b);const dot=Math.max(-1,Math.min(1,a.reduce((s,x,i)=>s+x*b[i],0)));
 if(dot>.9995)return norm(a.map((x,i)=>x+(b[i]-x)*t));
 let perpendicular=b.map((x,i)=>x-a[i]*dot);
 if(Math.hypot(...perpendicular)<1e-8){const axis=Math.abs(a[0])<.8?[1,0,0]:[0,1,0];perpendicular=[a[1]*axis[2]-a[2]*axis[1],a[2]*axis[0]-a[0]*axis[2],a[0]*axis[1]-a[1]*axis[0]]}
 perpendicular=norm(perpendicular);const theta=Math.acos(dot)*t;
 return a.map((x,i)=>x*Math.cos(theta)+perpendicular[i]*Math.sin(theta));
}
export class PreviewSkyTransition{
 constructor(duration=6000){this.duration=duration;this.reset()}
 reset(){this.to=this.from=null}
 update(target,time,animated=true){
  const previous=this.to&&this.sample(time,animated);
  this.from=animated&&previous?clone(previous):null;this.to=clone(target);this.start=time;
 }
 sample(time,animated=true){
  if(!this.to)return null;
  const progress=Math.max(0,Math.min(1,(time-this.start)/this.duration));
  if(!animated||!this.from||progress>=1){this.from=null;return this.to}
  const k=ease(progress),out=clone(this.to);
  for(const [key,value] of Object.entries(this.to)){
   const old=this.from[key];
   if(typeof value==='number'&&typeof old==='number')out[key]=['moonPhase','moonLightAngle','moonPole'].includes(key)?angle(old,value,k):old+(value-old)*k;
   else if(Array.isArray(value)&&Array.isArray(old)){
    out[key]=['sunDir','moonDir','lightDir'].includes(key)?direction(old,value,k):value.map((n,i)=>key==='framing'&&i===0?angle(old[i],n,k):old[i]+(n-old[i])*k);
   }
  }
  return out;
 }
}
// Canvas 2D zachowuje ostatni obraz. Jedna kopia przy zmianie, bez kopiowania WebGL.
export class PreviewClassicTransition{
 constructor(duration=6000){this.duration=duration;this.reset()}
 reset(){this.key=null;this.image=null}
 draw(renderer,scene,config,quality,seconds,time,key,animated=true){
  if(!animated)this.image=null;
  else if(this.key!==null&&key!==this.key){
   const image=this.image||document.createElement('canvas');
   if(image.width!==renderer.canvas.width)image.width=renderer.canvas.width;
   if(image.height!==renderer.canvas.height)image.height=renderer.canvas.height;
   const copy=image.getContext('2d');copy.clearRect(0,0,image.width,image.height);copy.drawImage(renderer.canvas,0,0);this.image=image;this.start=time;
  }
  this.key=key;renderer.draw(scene,config,quality,seconds);
  if(this.image){
   const progress=Math.max(0,Math.min(1,(time-this.start)/this.duration));
   if(progress>=1){this.image=null;return}
   const ctx=renderer.ctx;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1-ease(progress);ctx.drawImage(this.image,0,0);ctx.restore();
  }
 }
}
