/* Terrain: NASA/JPL SRTM, N44W072 via tkrajina/srtm.py (c6e91b7). Source and attribution: experimental/assets/README.md. */
// SRTM: lokalny wyciąg przykładowych Gór Białych, 80×80, krok wysokości 16 m.
const mountainDEM=new Uint8Array(await new Response(new Blob([Uint8Array.from(atob('@TERRAIN@'),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
for(let i=0;i<mountainDEM.length;i++)mountainDEM[i]=(mountainDEM[i]+(i%80?mountainDEM[i-1]:0)+(i>=80?mountainDEM[i-80]:0)-(i>=80&&i%80?mountainDEM[i-81]:0))&255;
function mountainHeight(x,z){
  const a=Math.max(0,Math.min(79,(x+16)*79/32)),b=Math.max(0,Math.min(79,(z+16)*79/32));
  const ix=Math.min(78,Math.floor(a)),iy=Math.min(78,Math.floor(b)),u=a-ix,v=b-iy,i=iy*80+ix;
  return .016*((mountainDEM[i]*(1-u)+mountainDEM[i+1]*u)*(1-v)+(mountainDEM[i+80]*(1-u)+mountainDEM[i+81]*u)*v);
}
