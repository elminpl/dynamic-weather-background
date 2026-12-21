// Wspólny model sezonu i pomiarów pokrywy dla obu rendererów, bez zgadywania opadu.
function landSnow(h={},config={},a={}){
  const number=v=>typeof v==='number'||typeof v==='string'&&v.trim()?Number(v):NaN;
  const read=(v,u)=>{
    const unit=String(u).trim().toLowerCase(),n=number(v),factor={mm:.1,cm:1,m:100,in:2.54,ft:30.48}[unit];
    if(!Number.isFinite(n)||n<0)return;
    if(unit==='%'&&n<=100)return {groundSnow:n/100,snowPercent:n};
    if(Number.isFinite(factor)&&Number.isFinite(n*factor))return {groundSnow:1-Math.exp(-n*factor/2.5),snowCm:n*factor};
  };
  const sensor=h.states?.[config.snow_depth_entity];
  return read(sensor?.state,sensor?.attributes?.unit_of_measurement)
    ??read(a.snow_depth,a.snow_depth_unit??a.snow_depth_unit_of_measurement)
    ??read(a.snow_coverage,a.snow_coverage_unit??'%')
    ??read(a.snow_cover,a.snow_cover_unit)??{};
}
function landState(t=Date.now(),lat=45,snow=0){
  const date=new Date(t),year=date.getUTCFullYear();
  let phase=(t-Date.UTC(year,0,1))/(Date.UTC(year+1,0,1)-Date.UTC(year,0,1));
  if(!Number.isFinite(phase))phase=.48;
  if(!Number.isFinite(lat))lat=45;
  phase=(phase+(lat<0?.5:0))%1;
  const temperate=Math.max(0,Math.min(1,(Math.abs(lat)-12)/25));
  const green=.5+.5*Math.cos(2*Math.PI*(phase-.48));
  const distance=((phase-.80+1.5)%1)-.5;
  return [.82*(1-temperate)+green*temperate,Math.exp(-((distance/.105)**2))*temperate,
    Number.isFinite(snow)?Math.max(0,Math.min(1,snow)):0];
}
