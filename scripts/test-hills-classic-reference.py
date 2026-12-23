"""Wzgórza Classic po usunięciu gór: porównanie obrazu z poprzednim modułem."""
from pathlib import Path
import argparse,json
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('reference',type=Path);a=p.parse_args()
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page()
 result=page.evaluate("""async sources=>{
  const sets=[];
  for(const source of sources){
   const {classicHills}=await import(URL.createObjectURL(new Blob([source+'\\nexport {classicHills};'],{type:'text/javascript'})));
   const c=document.createElement('canvas');c.width=240;c.height=160;const ctx=c.getContext('2d'),frames=[];
   for(const yaw of [0,137,203])for(const time of ['day','dawn','night']){
    ctx.fillStyle='#aacde4';ctx.fillRect(0,0,240,160);classicHills(ctx,240,160,{time},{landscape:'hills',landscape_azimuth:yaw,land_state:[1,0,0]});
    frames.push(ctx.getImageData(0,0,240,160).data.slice());
   }sets.push(frames);
  }
  let differences=0;for(let i=0;i<sets[0].length;i++)for(let j=0;j<sets[0][i].length;j++)differences+=sets[0][i][j]!==sets[1][i][j];
  if(differences)throw Error('Zmiana obrazu wzgórz '+differences);
  return {frames:sets[0].length,differences};
 }""",[a.reference.read_text(),(root/'experimental/ha-lab-ui.js').read_text()])
 print(json.dumps(result));browser.close()
