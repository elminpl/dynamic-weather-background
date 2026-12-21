// Krajobraz Canvas 2D: stała geometria w kilometrach, buforowana oddzielnie od światła.
let classicLandCache;
function landNoise(x,z){
  const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
  const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
  const hash=(a,b)=>{let n=Math.imul(a,1597334677)^Math.imul(b,3812015801);n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967296};
  const a=hash(ix,iz),b=hash(ix+1,iz),c=hash(ix,iz+1),d=hash(ix+1,iz+1);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
function classicLandHeight(x,z,mountain){
  const scale=mountain?.32:.85,qx=x*scale+4.3,qz=z*scale+3.8;
  const a=landNoise(qx,qz),b=landNoise(qx*2.07+12.4,qz*2.07),c=landNoise(qx*4.13,qz*4.13+27.1);
  const low=.64*a+.26*b+.10*c;
  const peaks=.70*(1-Math.abs(2*a-1))+.22*(1-Math.abs(2*b-1))+.08*c;
  const f=Math.max(0,Math.min(1,(Math.hypot(x,z)-1.8)/5.2)),range=f*f*(3-2*f);
  return (mountain?.18:.38)*low+(mountain?range*(.25+1.05*peaks):0);
}
function classicLandGeometry(w,h,mountain,azimuth=0){
  const width=Math.min(960,Math.ceil(w)),fullHeight=Math.ceil(h*width/w),top=Math.floor(fullHeight*.42),height=fullHeight-top;
  const key=[width,fullHeight,mountain,azimuth].join();
  if(classicLandCache?.key===key)return classicLandCache;
  const data=new Float32Array(width*height*7);
  const hfov=Math.max(1.15,Math.min(2.25,1.12*w/h)),eye=classicLandHeight(0,0,mountain)+.035;
  for(let x=0;x<width;x++){
    const angle=azimuth+((x+.5)/width-.5)*hfov,dx=Math.sin(angle),dz=Math.cos(angle);
    let open=fullHeight;
    for(let d=.035;d<18&&open>top;d=d*1.025+.003){
      const px=dx*d,pz=dz*d,ground=classicLandHeight(px,pz,mountain);
      const projected=(.9-(ground-eye)/d)/1.1*fullHeight;
      const y=Math.max(top,Math.floor(projected));
      if(y>=open)continue;
      const e=Math.max(.008,d/fullHeight),nx=(ground-classicLandHeight(px+e,pz,mountain))/e,nz=(ground-classicLandHeight(px,pz+e,mountain))/e;
      const length=Math.hypot(nx,1,nz),forest=Math.max(0,Math.min(1,(landNoise(px*.8+2,pz*.8+8)-.4)/.25));
      const detail=landNoise(px*38+21,pz*38),patch=landNoise(px*5,pz*5+5.1);
      const crown=.72+.65*landNoise(px*95+32,pz*95);
      for(let row=y;row<open;row++){
        const i=((row-top)*width+x)*7;
        data[i]=patch;data[i+1]=forest;data[i+2]=crown*(.94+.1*detail);
        data[i+3]=nx/length;data[i+4]=1/length;data[i+5]=nz/length;data[i+6]=d;
      }
      open=y;
    }
  }
  classicLandCache={key,width,height,top,fullHeight,data};
  return classicLandCache;
}
function classicHills(ctx,w,h,scene,config={}){
  const degrees=Number(config.landscape_azimuth)||0;
  const azimuth=((degrees%360)+360)%360*Math.PI/180;
  const land=classicLandGeometry(w,h,config.landscape==='mountains',azimuth);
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
    for(let p=0;p<land.width*land.height;p++){
      const i=p*7,d=land.data[i+6];if(!d)continue;
      const direct=Math.max(0,(land.data[i+3]*sunX+land.data[i+4]*sunY+land.data[i+5]*sunZ)/length);
      const shade=dark?.16+.1*direct:low?.45+.55*direct:.62+.55*direct;
      const haze=Math.min(.97,1-Math.exp(-d*(.13+(scene.fog?1.8:0)+(scene.rain?.18:0))));
      const patch=land.data[i],forest=land.data[i+1];
      const f=Math.max(0,Math.min(1,(state[2]-patch*.85)/.15));
      const hold=Math.max(0,Math.min(1,(land.data[i+4]-.45)/.49));
      const snow=f*f*(3-2*f)*hold*hold*(3-2*hold)*(1-.45*forest);
      for(let k=0;k<3;k++){
        const albedo=grass[k]*(.88+.24*patch)*(1-forest)+trees[k]*land.data[i+2]*forest;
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
