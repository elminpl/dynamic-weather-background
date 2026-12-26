import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const source=await readFile(new URL('../experimental/src/gpu-timing.inc',import.meta.url),'utf8');
const {GpuTiming}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
function fake(webgl2,supported=true){
  const ext={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2,CURRENT_QUERY_EXT:3,QUERY_RESULT_EXT:4,QUERY_RESULT_AVAILABLE_EXT:5};
  const gl={canvas:new EventTarget(),queries:new Set(),current:null,disjoint:false,lost:false,reads:0,
    CURRENT_QUERY:3,QUERY_RESULT:4,QUERY_RESULT_AVAILABLE:5,
    getExtension:n=>supported&&n===(webgl2?'EXT_disjoint_timer_query_webgl2':'EXT_disjoint_timer_query')?ext:null,
    isContextLost(){return this.lost},
    getParameter(n){assert.equal(n,2);return this.disjoint},
    finish(){throw Error('Blokujące finish')},readPixels(){throw Error('Blokujące readPixels')}};
  const create=()=>{const q={ready:false,ns:17000000};gl.queries.add(q);return q};
  const begin=(target,q)=>{assert.equal(target,1);assert.equal(gl.current,null);gl.current=q};
  const end=target=>{assert.equal(target,1);assert(gl.current);gl.current=null};
  const drop=q=>{assert(gl.queries.delete(q),'Podwójne usunięcie query')};
  const result=(q,what)=>{
    assert(gl.queries.has(q),'Użycie usuniętego query');
    if(what===5)return q.ready;
    assert.equal(what,4);assert(q.ready,'Wynik przed dostępnością');
    gl.reads++;if(gl.disjointAfterRead)gl.disjoint=true;return q.ns;
  };
  const current=(target,what)=>{assert.equal(target,1);assert.equal(what,3);return gl.current};
  if(webgl2)Object.assign(gl,{createQuery:create,beginQuery:begin,endQuery:end,deleteQuery:drop,getQueryParameter:result,getQuery:current});
  else Object.assign(ext,{createQueryEXT:create,beginQueryEXT:begin,endQueryEXT:end,deleteQueryEXT:drop,getQueryObjectEXT:result,getQueryEXT:current});
  const r={gl,canvas:{width:100,height:80},cssW:100,cssH:80,quality:'high',program:{},software:false};
  return {gl,r,t:new GpuTiming(gl)};
}
for(const webgl2 of [false,true]){
  const {gl,r,t}=fake(webgl2);
  assert.equal(t.sample(r,0),t);
  t.begin('sky');t.end();
  assert(t.poll());assert.equal(gl.reads,0);assert(!t.report().includes(' ms'));
  for(const q of gl.queries)q.ready=true;
  t.poll();assert.equal(gl.reads,1);assert(t.report().includes('17.00 ms'));
  assert.equal(t.reading(),null,'Pojedynczy wynik nie steruje jakością');
  assert(t.report(true).includes('sky/composite median 17.00 ms'));
  assert.equal(t.sample(r,500),t);assert.equal(t.measuring,false);
  assert.equal(t.sample(r,1000),t);
  t.begin('clouds');t.end();t.begin('sky');t.end();
  gl.disjoint=true;t.poll();assert.equal(gl.queries.size,0);assert.equal(Object.keys(t.values).length,0);
  assert(t.report().includes('odrzucone'));
  gl.disjoint=false;t.sample(r,2000);t.begin('sky');t.end();
  for(const q of gl.queries)q.ready=true;
  gl.disjointAfterRead=true;t.poll();
  assert.equal(Object.keys(t.values).length,0);assert.equal(gl.queries.size,0);
  gl.disjointAfterRead=false;gl.disjoint=false;
  // Dwie próbki przebiegów na klatkę, ograniczona kolejka przy wolnym GPU.
  for(let i=3;i<20;i++)if(t.sample(r,i*1000)){t.begin('clouds');t.end();t.begin('sky');t.end()}
  assert.equal(gl.queries.size,8);assert.equal(t.queue.length,8);
  r.canvas.width++;t.sample(r,21000);assert.equal(gl.queries.size,0);
  t.begin('sky');t.end();r.program={};assert.equal(t.poll(),false);assert.equal(gl.queries.size,0);
  t.sample(r,22000);
  // Nie kończ cudzego aktywnego zapytania.
  const foreign=webgl2?gl.createQuery():gl.getExtension('EXT_disjoint_timer_query').createQueryEXT();
  (webgl2?gl.beginQuery:gl.getExtension('EXT_disjoint_timer_query').beginQueryEXT)(1,foreign);
  t.begin('sky');t.end();assert.equal(gl.current,foreign);
  (webgl2?gl.endQuery:gl.getExtension('EXT_disjoint_timer_query').endQueryEXT)(1);
  (webgl2?gl.deleteQuery:gl.getExtension('EXT_disjoint_timer_query').deleteQueryEXT)(foreign);
  t.begin('sky');t.end();
  gl.lost=true;gl.queries.clear();gl.canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(t.sample(r,23000),undefined);assert(t.report().includes('utrata'));
  gl.lost=false;gl.canvas.dispatchEvent(new Event('webglcontextrestored'));
  t.sample(r,24000);t.begin('sky');t.end();
  for(const q of gl.queries){q.ns=0;q.ready=true}t.poll();
  assert(t.report().includes('0.00 ms'));
  for(let i=0;i<40;i++){
    t.sample(r,25000+i*1000);t.begin('sky');t.end();
    for(const q of gl.queries){q.ready=true;q.ns=i*1e6}t.poll();
  }
  assert.equal(t.values.sky.length,32);assert.equal(gl.queries.size,0);
  assert.equal(t.feedback.length,8);
  assert.notEqual(t.reading(),null);
  assert.equal(t.reading(performance.now()+6000),null,'Nieaktualne wyniki');
  t.clear();
  for(let i=0;i<4;i++){t.begin('sky');t.end();t.queue.at(-1).at-=6000}
  for(const q of gl.queries){q.ready=true;q.ns=1e6}t.poll();
  assert.equal(t.reading(),null,'Późno odebrane stare zapytania');
  r.software=true;t.sample(r,66000);assert(t.report(true).includes('software WebGL'));
  assert.equal(t.reading(),null);
  t.enabled=false;t.sample(r,68000);t.begin('sky');t.end();
  assert.equal(t.measuring,false);assert.equal(gl.queries.size,0);
  t.dispose();assert.equal(gl.queries.size,0);
  for(const supported of [false]){
    const f=fake(webgl2,supported);assert.equal(f.t.sample(f.r,0),f.t);assert.equal(f.t.measuring,false);
    assert(f.t.report().includes('brak rozszerzenia'));assert(f.t.report(true).includes('timer extension unavailable'));f.t.dispose();
  }
}
console.log('OK: WebGL1/2, gotowość, disjoint przed/po odczycie, limit kolejki, zmiana profilu, utrata/odtworzenie i brak rozszerzenia.');
