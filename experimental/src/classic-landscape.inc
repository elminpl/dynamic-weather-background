// Krajobraz Canvas 2D: stała geometria w kilometrach, buforowana oddzielnie od światła.
const classicLandCache=new Map();
function landNoise(x,z){
  const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
  const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
  const hash=(a,b)=>{let n=Math.imul(a,1597334677)^Math.imul(b,3812015801);n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967296};
  const a=hash(ix,iz),b=hash(ix+1,iz),c=hash(ix,iz+1),d=hash(ix+1,iz+1);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
const classicMountainCenter=mountainHeight(0,0),classicOriginNoise=landNoise(4.3,3.8);
function classicLandHeight(x,z,mountain){
  if(mountain){
    const distance=Math.hypot(x,z);
    if(distance>=3.8)return mountainHeight(x,z);
    const f=Math.max(0,Math.min(1,(distance-1)/2.8)),range=f*f*(3-2*f);
    const near=classicMountainCenter+.035*(landNoise(x*.85+4.3,z*.85+3.8)-classicOriginNoise);
    return near*(1-range)+mountainHeight(x,z)*range;
  }
  const qx=x*.85+4.3,qz=z*.85+3.8;
  const a=landNoise(qx,qz),b=landNoise(qx*2.07+12.4,qz*2.07),c=landNoise(qx*4.13,qz*4.13+27.1);
  const low=.64*a+.26*b+.10*c;
  return .38*low;
}
function classicLandGeometry(w,h,mountain,azimuth=0){
  const width=Math.min(960,Math.ceil(w)),fullHeight=Math.ceil(h*width/w),top=Math.floor(fullHeight*.42),height=fullHeight-top;
  const key=[width,fullHeight,mountain,azimuth].join();
  if(classicLandCache.has(key)){
    const cached=classicLandCache.get(key);classicLandCache.delete(key);classicLandCache.set(key,cached);return cached;
  }
  const data=new Float32Array(width*height*8),directions=mountain?new Float64Array(width*2):null;
  const hfov=Math.max(1.15,Math.min(2.25,1.12*w/h)),groundAtEye=classicLandHeight(0,0,mountain),eye=groundAtEye+.035;
  for(let x=0;x<width;x++){
    const angle=azimuth+((x+.5)/width-.5)*hfov,dx=Math.sin(angle),dz=Math.cos(angle);
    if(mountain){directions[x*2]=dx;directions[x*2+1]=dz;}
    let open=fullHeight,previousD=0,previousH=groundAtEye;
    for(let d=.035;d<18&&open>top;d=d*1.025+.003){
      const ground=classicLandHeight(dx*d,dz*d,mountain);
      const lastD=previousD,lastH=previousH;previousD=d;previousH=ground;
      const projected=(.9-(ground-eye)/d)/1.1*fullHeight;
      const y=Math.max(top,Math.floor(projected));
      if(y>=open)continue;
      // Przecięcie każdego wiersza z odcinkiem zbocza zamiast pionowych pasów jednego koloru.
      const slope=(ground-lastH)/(d-lastD);
      for(let row=y;row<open;row++){
        const ray=.9-(row+.5)/fullHeight*1.1,denom=ray-slope;
        const depth=Math.max(lastD,Math.min(d,Math.abs(denom)>1e-8?(lastH-eye-slope*lastD)/denom:d));
        const px=dx*depth,pz=dz*depth,h0=classicLandHeight(px,pz,mountain),e=Math.max(mountain?.12:.035,depth/fullHeight);
        const nx=(h0-classicLandHeight(px+e,pz,mountain))/e,nz=(h0-classicLandHeight(px,pz+e,mountain))/e,length=Math.hypot(nx,1,nz);
        const alpine=mountain?Math.max(0,Math.min(1,(h0-1.1)/.45)):0;
        let forest=Math.max(0,Math.min(1,(landNoise(px*.8+2,pz*.8+8)-.4)/.25))*(1-alpine);
        const detail=landNoise(px*38+21,pz*(mountain?38:110)),patch=landNoise(px*5,pz*5+5.1);
        let crown=.72+.65*landNoise(px*95+32,pz*95);
        const i=((row-top)*width+x)*8;
        let meadow=0;
        if(!mountain){
          const edge=Math.max(0,Math.min(1,(forest+.6*(patch-.5)+.18*(detail-.5)-.22)/.5));
          forest=edge*edge*(3-2*edge);
          const f=Math.max(0,Math.min(1,(depth/fullHeight-.001)/.007)),fine=1-f*f*(3-2*f);
          const bud=Math.max(0,Math.min(1,((crown-.72)/.65-.22)/.56));
          crown=.72+.65*(.5*(1-fine)+fine*bud*bud*(3-2*bud));
          meadow=fine*.16*(detail-.5);
        }
        data[i]=patch;data[i+1]=forest;data[i+2]=crown*(.94+.1*detail);
        data[i+3]=nx/length;data[i+4]=1/length;data[i+5]=nz/length;data[i+6]=depth;
        data[i+7]=mountain?Math.max(alpine*.8,1-Math.max(0,Math.min(1,(1/length-.72)/.24))):meadow;
      }
      open=y;
    }
  }
  const land={key,width,height,top,fullHeight,data,directions};classicLandCache.set(key,land);
  if(classicLandCache.size>2)classicLandCache.delete(classicLandCache.keys().next().value);
  return land;
}
function classicHills(ctx,w,h,scene,config={}){
  const degrees=Number(config.landscape_azimuth)||0;
  const azimuth=((degrees%360)+360)%360*Math.PI/180;
  const mountain=config.landscape==='mountains',land=classicLandGeometry(w,h,mountain,azimuth);
  const dark=scene.time==='night'||scene.storm,low=['dawn','dusk'].includes(scene.time);
  const state=config.land_state||landState();
  const coverage=Math.round((scene.coverage||0)/10),key=[scene.time,scene.storm,scene.fog,scene.rain,coverage,...state.map(n=>Math.round(n*1024))].join();
  if(land.paintKey!==key){
    const canvas=land.canvas||document.createElement('canvas');canvas.width=land.width;canvas.height=land.height;
    const image=canvas.getContext('2d').createImageData(land.width,land.height),out=image.data;
    const sample=ctx.getImageData(Math.floor(ctx.canvas.width*.5),Math.floor(ctx.canvas.height*.8),1,1).data;
    const horizon=dark?[35,43,59]:[sample[0],sample[1],sample[2]];
    const sunX=scene.time==='dawn'?-.94:.65,sunY=low?.2:.8,sunZ=.35,length=Math.hypot(sunX,sunY,sunZ);
    const mix=(a,b,f)=>a.map((v,k)=>v*(1-f)+b[k]*f);
    const grass=mix(mix([112,102,79],[75,99,53],state[0]),[116,96,59],state[1]*.32);
    const leaves=mix(mix([65,57,41],[49,76,37],state[0]),[128,80,37],state[1]);
    const trees=mix([26,47,30],leaves,.45);
    const horizontal=Math.hypot(sunX,sunZ),sx=sunX/horizontal,sz=sunZ/horizontal;
    for(let p=0;p<land.width*land.height;p++){
      const i=p*8,d=land.data[i+6];if(!d)continue;
      let direct=Math.max(0,(land.data[i+3]*sunX+land.data[i+4]*sunY+land.data[i+5]*sunZ)/length);
      if(mountain&&direct>0){
        const column=p%land.width;
        const px=land.directions[column*2]*d,pz=land.directions[column*2+1]*d,base=classicLandHeight(px,pz,true);
        let shadow=1;
        for(let j=1;j<=3;j++){
          const distance=.24*j*j,rise=(classicLandHeight(px+sx*distance,pz+sz*distance,true)-base)/distance;
          shadow=Math.min(shadow,Math.max(0,Math.min(1,(sunY/horizontal-rise+.025)/.05)));
          if(shadow===0)break;
        }
        direct*=shadow;
      }
      const shade=dark?.16+.1*direct:low?.45+.55*direct:.62+.55*direct;
      const haze=Math.min(.97,1-Math.exp(-d*((mountain?.055:.13)+(scene.fog?1.8:0)+(scene.rain?.18:0))));
      const patch=land.data[i],forest=land.data[i+1];
      const f=Math.max(0,Math.min(1,(state[2]-patch*.85)/.15));
      const hold=Math.max(0,Math.min(1,(land.data[i+4]-.45)/.49));
      const snow=f*f*(3-2*f)*hold*hold*(3-2*hold)*(1-.45*forest);
      for(let k=0;k<3;k++){
        const grassColor=mountain?grass[k]*(1-land.data[i+7])+[122,117,105][k]*land.data[i+7]:grass[k]*(1+land.data[i+7]);
        const albedo=grassColor*(.88+.24*patch)*(1-forest)+trees[k]*land.data[i+2]*forest;
        let c=(albedo*(1-snow)+[216,226,234][k]*snow)*shade;
        if(low)c*=[1.11,.96,.85][k];
        out[p*4+k]=c*(1-haze)+horizon[k]*haze;
      }
      out[p*4+3]=255;
    }
    canvas.getContext('2d').putImageData(image,0,0);land.canvas=canvas;land.paintKey=key;
  }
  ctx.save();ctx.globalAlpha=1;ctx.drawImage(land.canvas,0,land.top/land.fullHeight*h,w,land.height/land.fullHeight*h);ctx.restore();
}
