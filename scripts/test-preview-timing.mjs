import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const source=await readFile(new URL('../experimental/preview-timing.js',import.meta.url),'utf8');
const {PreviewTiming,formatPreviewRate}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
for(const hz of [60,90,120])for(const target of [12,20,24,30,60]){
  const clock=new PreviewTiming();let count=0;
  for(let i=0;i<hz*10;i++)if(clock.due(i*1000/hz,target,false)){count++;clock.record(i*1000/hz)}
  assert.equal(count,target*10,[hz,target].join('/'));
  if(hz%target===0)assert(clock.label.startsWith(target.toFixed(1)+' kl./s'),clock.label);
}
const slow=new PreviewTiming();
for(let i=0;i<=10;i++)if(slow.due(i*100,30,false))slow.record(i*100);
assert.equal(slow.label,'10.0 kl./s zleceń · P95 100 ms');
assert(slow.due(1010,0,true));
assert(!slow.due(1020,0,false));
assert.equal(slow.label,'pomiar…');
slow.record(1020);assert.equal(slow.label,'pomiar…');
console.log('OK: 15 kombinacji 60/90/120 Hz i limitów 12/20/24/30/60, wolne klatki i reset.');

assert.equal(formatPreviewRate(29.999999999999996),"30");
assert.equal(formatPreviewRate(59.99999999999999),"60");
assert.equal(formatPreviewRate(29.94),"29.9");
assert.equal(formatPreviewRate(Infinity),"—");
assert.equal(formatPreviewRate(0),"0");
