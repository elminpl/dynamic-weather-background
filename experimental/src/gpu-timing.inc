// Pomiar asynchroniczny. Brak gl.finish/readPixels i brak zastępowania czasu GPU zegarem CPU.
export class GpuTiming {
  constructor(gl){
    this.gl=gl;this.queue=[];this.values={};this.feedback=[];this.next=0;
    this.lost=()=>{this.queue=[];this.active=null;this.values={};this.feedback=[];this.api=null;this.state='lost'};
    this.restored=()=>this.init();
    gl.canvas.addEventListener('webglcontextlost',this.lost);
    gl.canvas.addEventListener('webglcontextrestored',this.restored);
    this.init();
  }
  init(){
    this.clear();
    const gl=this.gl,ext=gl.getExtension(typeof gl.createQuery==='function'?'EXT_disjoint_timer_query_webgl2':'EXT_disjoint_timer_query');
    this.ext=ext;
    this.api=!ext?null:typeof gl.createQuery==='function'?{
      create:()=>gl.createQuery(),begin:q=>gl.beginQuery(ext.TIME_ELAPSED_EXT,q),
      end:()=>gl.endQuery(ext.TIME_ELAPSED_EXT),drop:q=>gl.deleteQuery(q),
      ready:q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE),
      result:q=>gl.getQueryParameter(q,gl.QUERY_RESULT),
      current:()=>gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)
    }:{
      create:()=>ext.createQueryEXT(),begin:q=>ext.beginQueryEXT(ext.TIME_ELAPSED_EXT,q),
      end:()=>ext.endQueryEXT(ext.TIME_ELAPSED_EXT),drop:q=>ext.deleteQueryEXT(q),
      ready:q=>ext.getQueryObjectEXT(q,ext.QUERY_RESULT_AVAILABLE_EXT),
      result:q=>ext.getQueryObjectEXT(q,ext.QUERY_RESULT_EXT),
      current:()=>ext.getQueryEXT(ext.TIME_ELAPSED_EXT,ext.CURRENT_QUERY_EXT)
    };
    this.state=this.api?'waiting':'unsupported';
  }
  clear(){
    if(this.active){this.api?.end();this.api?.drop(this.active.q);this.active=null}
    for(const entry of this.queue)this.api?.drop(entry.q);
    this.queue=[];this.values={};this.feedback=[];this.next=0;
    if(this.api)this.state='waiting';
  }
  sample(r,now=performance.now()){
    if(r.gl!==this.gl||r.failed||r.lost||this.gl.isContextLost())return;
    this.renderer=r;
    const key=[r.quality,r.canvas.width,r.canvas.height,r.cssW,r.cssH].join('|');
    if(key!==this.key||r.program!==this.program){this.clear();this.key=key;this.program=r.program}
    this.software=r.software;
    this.label=r.quality+' '+r.canvas.width+'×'+r.canvas.height;
    if(!this.poll()||this.active||now<this.next||this.queue.length>6)return;
    this.next=now+1000;
    return this;
  }
  begin(name){
    if(!this.api||this.active||this.queue.length>=8||this.api.current())return;
    const q=this.api.create();
    if(q){this.api.begin(q);this.active={q,name,at:performance.now()}}
  }
  end(){
    if(!this.active)return;
    this.api.end();this.queue.push(this.active);this.active=null;
  }
  poll(){
    if(!this.api||this.gl.isContextLost())return false;
    if(this.renderer&&this.renderer.program!==this.program){
      this.clear();this.program=this.renderer.program;this.label='';return false;
    }
    const disjoint=()=>this.gl.getParameter(this.ext.GPU_DISJOINT_EXT);
    if(disjoint()){this.clear();this.state='disjoint';return false}
    const ready=[],pending=[];
    for(const entry of this.queue){
      if(this.api.ready(entry.q)){
        const ns=this.api.result(entry.q);this.api.drop(entry.q);
        if(Number.isFinite(ns)&&ns>=0)ready.push([entry.name,ns/1e6,entry.at]);
      }else pending.push(entry);
    }
    this.queue=pending;
    if(disjoint()){this.clear();this.state='disjoint';return false}
    for(const [name,ms,at] of ready){
      const samples=this.values[name]??=[];
      samples.push(ms);if(samples.length>32)samples.shift();
      if(name==='sky'){this.feedback.push([ms,at]);if(this.feedback.length>8)this.feedback.shift()}
    }
    this.state=Object.keys(this.values).length?'ready':'waiting';
    return true;
  }
  report(en=false){
    const labels=en?{unsupported:'timer extension unavailable',lost:'context lost',disjoint:'disjoint — samples discarded',waiting:'waiting for results'}:
      {unsupported:'brak rozszerzenia pomiarowego',lost:'utrata kontekstu',disjoint:'disjoint — wyniki odrzucone',waiting:'oczekiwanie na wyniki'};
    const parts=Object.entries(this.values).map(([name,samples])=>{
      const sorted=[...samples].sort((a,b)=>a-b),p=q=>sorted[Math.ceil(q*sorted.length)-1];
      return (name==='clouds'?(en?'clouds':'chmury'):(en?'sky/composite':'niebo/kompozycja'))+
        (en?' median ':' mediana ')+p(.5).toFixed(2)+' ms · P95 '+p(.95).toFixed(2)+' ms · n='+samples.length;
    });
    return 'GPU'+(this.label?' '+this.label:'')+': '+(parts.length?parts.join(' | '):labels[this.state]||labels.waiting)+
      (this.software?(en?' · software WebGL':' · WebGL programowy'):'');
  }
  reading(now=performance.now()){
    if(this.state!=='ready'||this.software||this.renderer?.program!==this.program)return null;
    const a=this.feedback.filter(x=>now-x[1]<5000).map(x=>x[0]).sort((a,b)=>a-b);
    return a.length>=4?a[Math.ceil(a.length*.75)-1]:null;
  }
  dispose(){
    this.clear();this.api=null;
    this.gl.canvas.removeEventListener('webglcontextlost',this.lost);
    this.gl.canvas.removeEventListener('webglcontextrestored',this.restored);
  }
}

// Jedna sesja pomiarowa na renderer, współdzielona z diagnostyką.
function autoGpu(r,pace,moving){
  if(!r)return;
  if(pace&&moving&&!r.software){
    const meter=r.autoGpu??=new GpuTiming(r.gl);
    meter.poll();return meter;
  }
  r.autoGpu?.dispose();r.autoGpu=null;
}
