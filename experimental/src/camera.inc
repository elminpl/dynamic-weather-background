/*
MIT License

Copyright (c) 2026 Fabio Scarparo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
// Upstream source blobs: 20-util.js:b829dddd95c2fee73ff9906c3d05f7160b49521a, 30-astro.js:a190a6b38f0837590c37e19c5a7a93ea9da6c7ac, 40-sky-model.js:019fc24140b5f237681790a64e57c4c6f4131a1e, 50-shader.js:395e8edd286db27412555e5183e8eaf7ecef3805, 55-cinema.js:5f27b6a9c0656894feff1875c69cc7f32478d8e3, 60-renderer.js:f9347aa721e1fe69dd33046373134c02e5996d23
const compass8 = ['N','NE','E','SE','S','SW','W','NW'];
const guideStars = {
  124:'Polarna',441:'Syriusz',423:'Kanopus',937:'Arktur',967:'Alfa Centauri',
  1273:'Wega',323:'Kapella',322:'Rigel',517:'Procjon',77:'Achernar',
  388:'Betelgeza',925:'Hadar',1362:'Altair',826:'Acrux',273:'Aldebaran',
  890:'Spika',1118:'Antares',528:'Polluks',1563:'Fomalhaut',851:'Mimosa',
  1422:'Deneb',688:'Regulus',509:'Kastor',337:'Bellatrix',857:'Alioth'
};
const guideData = new DataView(Uint8Array.from(starData,c=>c.charCodeAt(0)).buffer);

function setupCamera(card) {
  const $=card.$;
  const panel=document.createElement('details');
  panel.style.cssText='width:100%;line-height:2';
  panel.innerHTML=`<summary style="cursor:pointer">Kamera i oznaczenia</summary>
    <label>Kierunek <select id="dir"><option value="auto">Auto</option>
    ${compass8.map((d,i)=>`<option value="${45*i}">${d}</option>`).join('')}
    <option value="custom" disabled>Własny</option></select></label>
    <label>Azymut <input id="az" type="range" min="0" max="360" value="180"><output>180°</output></label>
    <label><input id="names" type="checkbox">Nazwy gwiazd</label>`;
  card.shadowRoot.querySelector('.controls').append(panel);
  const overlay=card.overlay=document.createElement('canvas');
  overlay.style.cssText='position:absolute;inset:0;pointer-events:none;width:100%;height:100%';
  card.canvas.after(overlay);
  function update(event) {
    panel.hidden=$('engine').value!=='physical';
    const id=event.target.id;
    if(id==='dir' && $('dir').value!=='custom' && $('dir').value!=='auto') $('az').value=$('dir').value;
    if(id==='az'){
      const az=+$('az').value%360;
      $('dir').value=az%45?'custom':String(az);
    }
    $('az').nextElementSibling.value=$('az').value+'°';
    if(id==='az'||id==='dir') card.dragAz=id==='az';
    card.dirty=true;
  }
  panel.addEventListener('input',update);
  $('engine').addEventListener('change',update);
}

function labCamera(card,rect) {
  const $=card.$, aspect=rect.width/rect.height;
  if($('engine').value!=='physical')
    return {hfov:clamp(1.1*aspect,1.1,2.9),hMin:.015,hMax:1.115,scenery:0};
  if($('dir').value==='auto'){
    $('az').value=card._hass.config.latitude<0?0:180;
    $('az').nextElementSibling.value=$('az').value+'°';
  }
  return {yaw:+$('az').value%360*RAD,hfov:clamp(1.12*aspect,1.15,2.25),
    hMin:-.145,hMax:.94,scenery:(card.options||card.config).landscape==='mountains'?1:2};
}

// Krótkie przejścia sterowania są niezależne od ciągłego ruchu pogody.
function cameraState(card,s,view,now){
  if(view.yaw===undefined){
    card.camera=null;
    card.travel=false;
    return s;
  }
  const yaw=view.yaw, scale=card.target.discScale;
  let c=card.camera;
  if(!c||card.media.matches){
    c=card.camera={yaw,scale,to:yaw,end:scale,start:now-2000};
  }
  if(c.to!==yaw||c.end!==scale){
    c=card.camera={yaw:c.yaw,scale:c.scale,from:c.yaw,initial:c.scale,
      to:yaw,end:scale,start:now};
  }
  const angle=wrapPi(yaw-(c.from??yaw));
  const k=smooth(0,800+250*Math.abs(angle),now-c.start);
  if(card.dragAz){
    const delta=wrapPi(yaw-c.yaw);
    const dt=clamp(now-(card.cameraTime??now),0,65);
    c.yaw=Math.abs(delta)<.0008?yaw:c.yaw+delta*(1-Math.exp(-dt/105));
  } else c.yaw=k===1?yaw:c.from+angle*k;
  card.cameraTime=now;
  card.travel=c.yaw!==yaw || (k<1&&c.initial!==scale);
  c.scale=k===1?scale:lerp(c.initial,scale,k);
  const a=Math.cos(c.yaw), b=Math.sin(c.yaw);
  const rotate=([x,y,z])=>[a*x-b*z,y,b*x+a*z];
  // Wiatr meteorologiczny wskazuje źródło. Składowa poprzeczna zmienia znak po obrocie.
  const slant=-(a*s.windDir[0]-b*s.windDir[1])*Math.min(1,s.windSpeed/.308)*.45;
  return {...s,slant,framing:[c.yaw,1,.5],discScale:c.scale,
    sunDir:rotate(s.sunDir),moonDir:rotate(s.moonDir),lightDir:rotate(s.lightDir)};
}

function drawGuide(card,s,v,w,h) {
  const canvas=card.overlay, names=card.$('names').checked;
  canvas.hidden=!card.target.physical||!names;
  canvas.style.display=canvas.hidden?"none":"block";
  if(canvas.hidden) return;
  const key=[names,w,h,v.hfov,v.hMin,v.hMax,...s.framing,...s.east,...s.up,s.night].map(n=>Number(n).toFixed(5)).join();
  if(key===card.guideKey) return;
  card.guideKey=key;
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d');
  const [yaw,k,el]=s.framing;
  const X=a=>w*(.5+wrapPi(a-yaw)*k/v.hfov);
  const Y=b=>h*(v.hMax-Math.tan(b*el))/(v.hMax-v.hMin);
  ctx.font='13px sans-serif';
  ctx.fillStyle='#edfbff';
  ctx.shadowColor='#081222';
  ctx.shadowBlur=3;
  if(!names||s.night<.05) return;
  const used=[];
  for(const [id,name] of Object.entries(guideStars)){
    const a=guideData.getUint16(id*5)*Math.PI/32768;
    const b=guideData.getInt16(id*5+2)*Math.PI/65534;
    const dot=([x,y,z])=>Math.cos(b)*(x*Math.cos(a)+y*Math.sin(a))+z*Math.sin(b);
    const e=dot(s.east),n=dot(s.north),alt=Math.atan2(dot(s.up),Math.hypot(e,n));
    const x=X(Math.atan2(e,n)),y=Y(alt),len=ctx.measureText(name).width;
    if(alt<.05||x<0||x>w||y<22||y>h-6) continue;
    const left=x+len+8>w?x-len-6:x+6;
    if(used.some(([l,r,t])=>Math.abs(t-y)<16&&left<r+4&&left+len>l-4)) continue;
    ctx.fillText(name,left,y+4);
    used.push([left,left+len,y]);
  }
}
