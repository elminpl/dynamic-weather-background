// Diagnostyka nie może wpływać na decyzje ani polepszać wyniku przez zmianę zegara.
import assert from 'node:assert/strict';
import {AutoTrace} from '../experimental/preview-auto.js';
globalThis.HTMLElement=class {};globalThis.window={};globalThis.customElements={get:()=>true};
const {SkyPacing}=await import('../experimental/ha-cielo-lab.js');
for(const [touch,hz,g] of [[false,10,5],[false,120,120],[true,120,1],[false,10,null]]){
 const raw=new SkyPacing('auto',touch),p=new SkyPacing('auto',touch),trace=new AutoTrace();
 trace.select(0,'auto',p,{coarse:touch,fine:!touch,touch:touch?5:0});
 const initial=JSON.stringify(raw);assert.equal(JSON.stringify(p),initial,'Odczyt limitu zmienił kontroler');
 for(let i=0;i<100*hz;i++){
  const t=i*1000/hz;
  const due=raw.due(t);assert.equal(p.due(t),due);
  if(!due)continue;
  raw.sample(t,false,g,0);trace.sample(p,t,false,g,0);
  assert.equal(JSON.stringify(p),JSON.stringify(raw),'Diagnostyka zmieniła decyzję');
 }
 const report=trace.report('fixture');
 assert(report.includes('pointer:coarse='+touch));
 assert(report.includes('GPU='+ (g==null?'—':g.toFixed(1))+'ms'));
 assert(report.includes('awans=')&&report.includes('prognoza='));
 assert(report.includes('FPS=')&&report.includes('P95=')&&report.includes('busy=')&&report.includes('limit='));
 if(touch){assert(report.includes('START 3:medium/30fps'));assert(report.includes('limit=4:high/30fps'));assert(!report.includes('SPADEK'))}
 if(g===120){assert(report.includes('SPADEK'));assert(report.includes('powód=GPU'))}
 if(g===5){assert(report.includes('powód=UI'));assert(!report.includes('SPADEK'))}
 if(g===null)assert(report.includes('powód=klatki'));
 for(let i=0;i<200;i++)trace.note(100000+i,'próba');
 assert.equal(trace.rows.length,80);assert(trace.report().includes('START'));
}
console.log('OK: identyczne decyzje z/bez diagnostyki, Medium jako start dotykowy, spadki GPU/fallback, ochrona UI, limit 80 wpisów.');
for(const touch of [false,true])for(const gpu of [null,5]){
 const p=new SkyPacing('auto',touch),trace=new AutoTrace();p.level=p.ceiling;
 trace.select(0,'auto',p,{coarse:touch,fine:!touch,touch:touch?5:0});
 for(let i=0;i<120*90;i++){
  const t=i*1000/120;if(!p.due(t))continue;trace.sample(p,t,false,gpu);
  assert.equal(p.stable,0,'Nie naliczamy awansu na poziomie maksymalnym');
 }
 assert.equal(p.level,p.ceiling);
 const row=trace.rows.at(-1);
 assert(row.includes('awans=osiągnięto limit'));assert(row.includes('prognoza=nie dotyczy (limit)'));
 assert(!/awans=\d/.test(row));assert(!row.includes('ms awansu='));assert(!row.includes('ponowienia='));
 assert(row.includes('blokada spadku=')&&row.includes('GPU='));
}
const afterDrop=new SkyPacing('auto',true),dropTrace=new AutoTrace();afterDrop.level=afterDrop.ceiling;
for(let i=0;i<120*30;i++){
 const t=i*1000/120;if(!afterDrop.due(t))continue;
 dropTrace.sample(afterDrop,t,false,afterDrop.level===afterDrop.ceiling?120:1);
}
const dropRow=dropTrace.rows.find(s=>s.includes('SPADEK'));
assert(dropRow?.includes('prognoza=ocena po spadku'));assert(!dropRow.includes('osiągnięto limit'));
assert.equal(afterDrop.level,3);assert(afterDrop.stable>0,'Postęp wraca poniżej limitu');
console.log('OK: limit desktop/dotyk z timerem i bez, zero punktów na szczycie, aktywna kontrola przeciążenia i postęp po spadku.');
