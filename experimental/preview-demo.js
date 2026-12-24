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
