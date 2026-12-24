// Zegar podglądu: tempo zlecania klatek, bez deklarowania czasu GPU/prezentacji.
// Formatowanie etykiety, bez zaokrąglania budżetu lub pomiarów.
export const formatPreviewRate=value=>Number.isFinite(value)&&value>=0?String(Number(value.toFixed(1))):'—';
export class PreviewTiming {
  reset(){this.next=0;this.target=null;this.previous=null;this.gaps=[];this.label='pomiar…'}
  constructor(){this.reset()}
  due(now,target,dirty){
    if(this.target!==target){this.reset();this.target=target}
    if(!target)return dirty;
    if(!dirty&&now+.5<this.next)return false;
    const period=1000/target;
    this.next=!dirty&&this.next&&now-this.next<period?this.next+period:now+period;
    return true;
  }
  record(now){
    if(this.previous!==null)this.gaps.push(now-this.previous);
    this.previous=now;
    const elapsed=this.gaps.reduce((a,b)=>a+b,0);
    if(elapsed>=1000){
      const sorted=[...this.gaps].sort((a,b)=>a-b);
      this.label=(1000*this.gaps.length/elapsed).toFixed(1)+' kl./s zleceń · P95 '+Math.round(sorted[Math.ceil(sorted.length*.95)-1])+' ms';
      this.gaps=[];
    }
    return this.label;
  }
}
