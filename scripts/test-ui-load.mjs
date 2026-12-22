import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const source=await readFile(new URL('../experimental/src/gpu-timing.inc',import.meta.url),'utf8');
let clock=0,callback,stopped=0;
globalThis.performance={now:()=>clock};
const events=new EventTarget();
globalThis.addEventListener=events.addEventListener.bind(events);
globalThis.removeEventListener=events.removeEventListener.bind(events);
globalThis.PerformanceObserver=class {
  static supportedEntryTypes=['longtask'];
  constructor(fn){callback=fn}
  observe(o){assert.equal(o.type,'longtask')}
  disconnect(){stopped++}
};
const {uiLoad}=await import('data:text/javascript;base64,'+Buffer.from(source+'\nexport {uiLoad};').toString('base64'));
const load=uiLoad();
clock=20;load.draw(10);
callback({getEntries:()=>[{startTime:0,duration:200}]});
clock=201;assert.equal(load.hint(33,null),2);
clock=4000;assert.equal(load.hint(33,null),0);
clock=4300;load.draw(4100);
callback({getEntries:()=>[{startTime:4100,duration:210}]});
assert.equal(load.hint(33,5),0,'Własny koszt submit nie jest zadaniem HA');
clock=5002;load.draw(5000);
assert.equal(load.hint(33,5),1,'Zapas GPU i szybki submit');
assert.equal(load.hint(33,50),0,'Przeciążenie GPU');
assert.equal(load.hint(33,0),0,'Zerowy timer nie dowodzi zapasu GPU');
clock=6000;events.dispatchEvent(new Event('location-changed'));
assert.equal(load.hint(33,null),2);
clock=9100;assert.equal(load.hint(33,null),0);
load.dispose();assert.equal(stopped,1);
events.dispatchEvent(new Event('popstate'));assert.equal(load.hint(33,null),0);
globalThis.PerformanceObserver=undefined;
const fallback=uiLoad();clock=10000;events.dispatchEvent(new Event('popstate'));
assert.equal(fallback.hint(33,null),2,'Nawigacja bez Long Tasks');
fallback.dispose();
console.log('OK: zewnętrzny Long Task, odjęcie własnego renderowania, zapas GPU, nawigacja, brak API i zwalnianie obserwatorów.');
