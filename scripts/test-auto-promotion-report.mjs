// Agregaty pierwszych 30 okien zgłoszenia, bez danych urządzenia/lokalizacji.
// Odstępy odtworzone syntetycznie: raport nie zawierał wszystkich surowych klatek.
import assert from 'node:assert/strict';
globalThis.HTMLElement=class {};globalThis.window={};globalThis.customElements={get:()=>true};
const {SkyPacing}=await import('../experimental/ha-cielo-lab.js');
const rows=[
 [15794,30.1,33.4,0],[17813,29.7,33.5,1.6],[19815,30,33.5,0],
 [21817,29.5,34.1,1.7],[23819,29.5,33.6,1.7],[25821,30,33.5,0],
 [27823,29.5,33.6,1.7],[29825,30,33.4,0],[31853,29.6,33.5,1.6],
 [33879,30.1,41.7,0],[35890,29.3,41.7,1.7],[37892,29,49.9,3.3],
 [39894,30,33.4,0],[41913,29.7,33.5,1.6],[43915,29,50.1,3.3],
 [45917,30,33.5,0],[47919,29.5,33.5,1.7],[49921,30,33.5,0],
 [51923,30,33.4,0],[53951,29.1,50,3.3],[55953,29.5,50,1.7],
 [57955,28.5,58.4,5],[59957,29.5,33.5,1.7],[61959,30,33.5,0],
 [63979,29.2,33.7,3.3],[65981,28.5,50.1,5],[67983,29.5,33.4,1.7],
 [69985,30,33.5,0],[71987,30,33.5,0],[74014,30.1,33.5,0]
];
const p=new SkyPacing('auto',true);p.sample(9771,false);
let legacy=0,legacyMax=0;
for(const [t,fps,p95,busy] of rows){
 const elapsed=t-p.start,n=Math.round(fps*elapsed/1000),blocked=Math.round(n*busy/(100-busy));
 const gaps=Array(n-1).fill(1000/30),tail=Math.floor(n*.05)+1;
 gaps.fill(p95,Math.max(0,gaps.length-tail));
 p.frames=n-1;p.blocked=blocked;p.gaps=gaps;p.drawn=t-1000/30;p.previous=t-1000/30;
 const ratio=n*1000/elapsed/30,m=blocked/(n+blocked),late=gaps.filter(v=>v>50.5).length;
 const oldGood=ratio>.97&&m<.02&&late<=1&&p95<=50.5;
 legacy=oldGood?legacy+1:0;legacyMax=Math.max(legacyMax,legacy);
 p.sample(t,false,null,0);
}
assert(legacyMax<30,'Fixture musi odtwarzać blokadę poprzedniej reguły');
assert.equal(p.level,4);assert.equal(p.budget.tier,'high');assert.equal(p.budget.fps,30);
// Po zgromadzeniu kredytu awans nie może nastąpić podczas okna UI lub przeciążenia.
for(const [g,ui] of [[5,2],[120,0]]){
 const q=new SkyPacing('auto',true);q.sample(0,false);q.stable=100;
 q.frames=59;q.gaps=Array(59).fill(1000/30);q.drawn=6000-1000/30;q.previous=q.drawn;
 q.sample(6000,false,g,ui);assert.equal(q.level,3);
}
const near=new SkyPacing('auto',true);near.sample(0,false);near.stable=10;
near.frames=54;near.blocked=5;near.gaps=Array(54).fill(1000/30);near.drawn=6000-1000/30;near.previous=near.drawn;
near.sample(6000,false);assert.equal(near.stable,9.75,'Małe zakłócenie wygasza kredyt, nie kasuje go');
console.log({windows:rows.length,legacyMax,newLevel:p.level,promotedAt:rows.at(-1)[0],fps:p.budget.fps,fixture:'agregaty + syntetyczne odstępy'});
