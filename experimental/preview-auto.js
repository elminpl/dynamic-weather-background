// Diagnostyka wyłącznie podglądu: pamięć bieżącej karty, bez telemetrii i zmian Auto.
const fmt=v=>Number.isFinite(v)?v.toFixed(1):'—';
const budget=p=>`${p.level}:${p.budget.tier}/${p.budget.fps}fps/${p.budget.pixels}px`;
const ceiling=p=>{const probe=Object.create(p);probe.level=p.ceiling;return budget(probe)};
export class AutoTrace {
  constructor(){this.rows=[];this.mode=null;this.start='';this.version='auto-trace-4'}
  note(t,text){this.rows.push(`${Math.round(t)} ms · ${text}`);if(this.rows.length>80)this.rows.shift()}
  select(t,mode,p,input){
    this.mode=mode;
    if(p){
      this.start=`START ${budget(p)} · profil=${p.desktop?'desktop':'dotykowy'} · limit=${ceiling(p)} · pointer:coarse=${input.coarse} · any-pointer:fine=${input.fine} · touchPoints=${input.touch}`;
      this.note(t,this.start);
    }else this.note(t,`RĘCZNY ${mode}`);
  }
  sample(p,t,b,g=null,ui=0){
    const level=p.level,period=p.period,label=budget(p),start=p.start,bad=p.bad,gpuBad=p.gpuBad,stable=p.stable;
    const resume=start===null||t-p.previous>5000;
    const due=!resume&&t-start>=2000;
    let metrics='';
    if(due){
      const frames=p.frames+(b?0:1),blocked=p.blocked+(b?1:0),gaps=p.gaps.slice();
      if(!b&&p.drawn!=null)gaps.push(t-p.drawn);
      gaps.sort((a,b)=>a-b);
      metrics=`GPU=${fmt(g)}ms · budżet=${fmt(period)}ms · FPS=${fmt(frames*1000/(t-start))} · P95=${fmt(gaps[Math.ceil(gaps.length*.95)-1])}ms · busy=${fmt(100*blocked/Math.max(1,frames+blocked))}% · hintUI(okno)=${Math.max(p.ui,ui||0)}`;
    }
    p.sample(t,b,g,ui);
    if(resume)this.note(t,`ROZGRZEWKA ${label} · do ${Math.round(p.start)} ms`);
    if(due){
      const action=p.level<level?'SPADEK':p.level>level?'AWANS':'BEZ ZMIANY';
      const wait=Math.max(0,(p.downAt||0)-t),hold=Math.max(0,p.hold-t),retry=Math.max(0,(p.retry[p.level+1]||0)-t);
      const capped=p.level>=p.ceiling;
      const forecast=level>=p.ceiling?'ocena po spadku':g?(p.headroom?'zapas':'brak zapasu'):'brak timera';
      const promotion=capped?'awans=osiągnięto limit · prognoza=nie dotyczy (limit)':`awans=${stable}→${p.stable}/${g?15:30} · prognoza=${forecast}`;
      const locks=`blokada spadku=${Math.round(wait)}ms`+(capped?'':` awansu=${Math.round(hold)}ms ponowienia=${Math.round(retry)}ms`);
      this.note(t,`${action} ${label} → ${budget(p)} · powód=${p.cause} · ${metrics} · ${promotion} · dowody=${bad}→${p.bad}/6 GPU=${gpuBad}→${p.gpuBad}/3 · ${locks}`);
    }
  }
  report(state=''){return `${this.version}\nCzas od otwarcia karty. GPU=—: brak użytecznego odczytu, nie 0 ms.\n${this.start}\n${state}\n\n${this.rows.join('\n')}`}
}
export function mountAutoTrace(details){
  const trace=new AutoTrace(),out=details.querySelector('pre'),button=details.querySelector('button');
  let state='',next=0;
  button.addEventListener('click',async()=>{
    const text=trace.report(state);out.textContent=text;
    try{await navigator.clipboard.writeText(text);button.textContent='Skopiowano'}
    catch{const selection=getSelection(),range=document.createRange();range.selectNodeContents(out);selection.removeAllRanges();selection.addRange(range);button.textContent='Zaznaczono — skopiuj raport'}
  });
  trace.panel=(t,p,r,meter,active,actual,moving)=>{
    if(t<next)return;next=t+500;
    state=`Teraz: ${p?budget(p):'ręczny '+trace.mode}${p&&p.level>=p.ceiling?' · awans=osiągnięto limit':''} · silnik=${actual} · profil WebGL=${r?.quality||'—'} · bufor=${r?.canvas?.width||0}×${r?.canvas?.height||0} · aktywne Auto=${!!active} · animacja=${moving} · backend=${r?.software?'software':r?.gl2?'WebGL2':r?'WebGL1':'—'} · timer=${meter?.state||'brak'} · enabled=${meter?meter.enabled!==false:'—'} · odczyt=${fmt(meter?.reading())}ms`;
    if(details.open)out.textContent=trace.report(state);
  };
  details.addEventListener('toggle',()=>{if(details.open)out.textContent=trace.report(state)});
  return trace;
}
