// Dwie bezszwowe warstwy szumu. Koszt generowania ponosimy tylko przy
// zmianie pory lub pogody. Klatki animacji przesuwają gotowe tekstury.
let cloudCache;
// Stałe pola obu warstw są niezależne od zachmurzenia i oświetlenia.
const cloudFields=[];
function classicCloudField(layer){
  if(cloudFields[layer])return cloudFields[layer];
  const w=512,h=192;
  let seed=2179+layer*371;
  const grid=Float32Array.from({length:65536},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  });
  const smooth=x=>x*x*(3-2*x);
  function noise(x,y,n){
    const u=x*n,v=y*n,i=Math.floor(u),j=Math.floor(v);
    const a=smooth(u-i),b=smooth(v-j);
    const p=(j&255)*256,q=((j+1)&255)*256,l=i%n,r=(i+1)%n;
    return (grid[p+l]*(1-a)+grid[p+r]*a)*(1-b)+(grid[q+l]*(1-a)+grid[q+r]*a)*b;
  }
  const field=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h;
    const warp=noise(u,v,4)*.15;
    let f=0;
    for(let n=4,k=.49;n<=128;n*=2,k*=.53)
      f+=k*noise(u+warp,v*(layer?1.05:1.75)+warp,n);
    field[y*w+x]=f;
  }
  cloudFields[layer]=field;
  return field;
}
function cloudTile(layer,cover,night,storm,low){
  const tile=document.createElement('canvas'),w=tile.width=512,h=tile.height=192;
  const ctx=tile.getContext('2d'),img=ctx.createImageData(w,h);
  const field=classicCloudField(layer),smooth=x=>x*x*(3-2*x);
  const shade=night?[28,39,62]:storm?[47,60,78]:low?[96,82,104]:[103,127,154];
  const lit=night?[107,124,151]:storm?[153,165,179]:low?[255,192,145]:[255,253,248];
  for(let i=0;i<field.length;i++){
    const y=Math.floor(i/w),v=y/h,f=field[i];
    const density=smooth(Math.max(0,Math.min(1,(f-.69+cover*.54-v*v*.12)*5)));
    const light=Math.max(0,Math.min(1,.93-.58*f-.22*v+2.7*(f-field[Math.max(0,y-5)*w+i%w])));
    for(let c=0;c<3;c++)img.data[4*i+c]=shade[c]+(lit[c]-shade[c])*light;
    img.data[4*i+3]=255*density*smooth(Math.min(1,(1-v)*4))*(layer?.89:.64);
  }
  ctx.putImageData(img,0,0);
  return tile;
}
function classicClouds(ctx,w,h,scene,c,coverage,seconds){
  const cover=Math.round(coverage/5)*.05,key=[cover,scene.time,scene.storm].join();
  if(cloudCache?.key!==key)cloudCache={key,tiles:[0,1].map(layer=>
    cloudTile(layer,cover,scene.time==='night',scene.storm,['dawn','dusk'].includes(scene.time)))};
  ctx.save();
  ctx.globalAlpha=Math.min(1,coverage/20)*c.cloud_opacity/100;
  cloudCache.tiles.forEach((tile,layer)=>{
    const speed=layer?c.cloud_speed:c.cloud_speed_secondary;
    const span=Math.ceil(Math.max(w,h*1.6)*(layer?1.25:1.55));
    const offset=Math.round((seconds/speed*(scene.storm?1.45:1)%1)*span);
    for(const x of [offset-span,offset])ctx.drawImage(tile,x,0,span,h*(layer?.84:.74));
  });
  ctx.restore();
}
