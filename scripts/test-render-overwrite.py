"""Pełne nadpisanie RGBA bez clear: nieparzyste rozmiary i oba tryby zachowania bufora."""
from pathlib import Path
from playwright.sync_api import sync_playwright
source=(Path(__file__).resolve().parents[1]/'experimental/ha-cielo-lab.js').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    print(page.evaluate("""async source=>{
      const {SkyRenderer,buildSkyTarget}=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
      let compared=0;
      for(const [webgl2,retainFrame] of [[false,true],[true,false],[true,true]]){
        const canvas=document.createElement('canvas'),r=new SkyRenderer(canvas,{webgl2,retainFrame}),gl=r.gl;
        if(webgl2)r.cinemaOK=!!gl.getExtension('EXT_color_buffer_float');
        for(const tier of webgl2?['high','cinema']:['high'])for(const [w,h] of [[65,43],[117,79]]){
          r.setQuality(tier);r.resize(w,h);
          const s=buildSkyTarget({t:Date.UTC(2026,5,21,w===65?12:0),lat:50,lon:0,yaw:.7,hfov:1.9,physical:true,cond:w===65?'cloudy':'clear-night'});
          const v={time:1,wind:[.5,-.4],flash:0,flashAz:0,bolt:0,boltSeed:0,hfov:1.9,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:w===65?1:2,snap:true};
          const pixels=()=>{const p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);return p};
          const draw=()=>{r._frameNo=0;r._reset=true;r.draw(s,v)};
          draw();const expected=pixels();
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clearColor(1,0,1,.5);gl.clear(gl.COLOR_BUFFER_BIT);
          const clear=gl.clear;let defaultClears=0;
          gl.clear=function(mask){if(!gl.getParameter(gl.FRAMEBUFFER_BINDING))defaultClears++;return clear.call(this,mask)};
          draw();gl.clear=clear;const actual=pixels();
          if(defaultClears)throw Error('Zbędne czyszczenie '+tier);
          for(let i=0;i<actual.length;i++)if(actual[i]!==expected[i])throw Error('Niepełny zapis '+[webgl2,retainFrame,tier,w,h,i]);
          if(gl.getError()||r.failed)throw Error('GL');
          compared++;
        }
        r.dispose();
      }
      return {compared,defaultClears:0};
    }""",source))
    browser.close()
