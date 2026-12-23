"""Kierunek, zenit, wyłączenie i inicjalizacja cieni koron w WebGL1/2."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page();errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    rows=page.evaluate('''async ([plants,sky])=>{
      const load=s=>import(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
      const {groundGLSL,hillsHeight,mountainGroundHeight}=await load(plants+'\\nexport {groundGLSL};');
      const {SkyRenderer,buildSkyTarget,SKY_PRECISION,SKY_COMMON}=await load(sky+'\\nexport {SKY_PRECISION,SKY_COMMON};');
      const rows=[];
      for(const webgl2 of [false,true])for(const mountains of [false,true]){
        const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
        const r=new SkyRenderer(canvas,{webgl2}),gl=r.gl;
        const height=(x,z)=>mountains?mountainGroundHeight(r.landNoise,r.dem,x,z):hillsHeight(r.landNoise,x,z);
        const a=[0,height(0,.1),.1,.025,1,0,.5,0],b=[.01,height(.01,.1),.1,.018,1,0,.7,0];
        const fbo=gl.createFramebuffer();
        function map(trees){
          r.ground.canopy([trees,[],[],[]],mountains);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
          gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,r.ground.textures[2],0);
          if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Mapa koron/FBO');
          const bytes=new Uint8Array(1024*1024*4);gl.readPixels(0,0,1024,1024,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);return bytes;
        }
        const ab=map([...a,...b]),ba=map([...b,...a]);
        const orderDifferences=ab.reduce((n,value,i)=>n+(value!==ba[i]),0);
        if(orderDifferences)throw Error('Mapa zależy od kolejności koron '+orderDifferences);
        gl.deleteFramebuffer(fbo);
        r.ground.canopy([a,[],[],[]],mountains);
        const p=r._program('attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}',SKY_PRECISION+SKY_COMMON+groundGLSL+
          'uniform vec2 uPoint;uniform float uHeight;uniform vec3 uProbeLight;void main(){gl_FragColor=vec4(vec3(canopyShadow(uPoint,uHeight,uProbeLight)),1.);}');
        if(!p)throw Error('Shader cieni');gl.useProgram(p.prog);gl.uniform1f(p.u.uScenery,mountains?1:2);
        gl.bindBuffer(gl.ARRAY_BUFFER,r.buffer);const pos=gl.getAttribLocation(p.prog,'aPos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
        gl.viewport(0,0,1,1);const pixel=new Uint8Array(4);
        function probe(x,light,enabled=true){
          r.ground.bind(p.u,null,{plants:enabled});gl.uniform2f(p.u.uPoint,x,.1);gl.uniform1f(p.u.uHeight,height(x,.1));gl.uniform3fv(p.u.uProbeLight,light);
          gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);return pixel[0]/255;
        }
        const east=[.894427,.447214,0],west=[-.894427,.447214,0];
        const result={webgl2,mountains,orderDifferences,eastShadow:probe(-.032,east),eastLit:probe(.032,east),westShadow:probe(.032,west),westLit:probe(-.032,west),zenith:probe(0,[0,1,0]),below:probe(0,[0,-1,0]),disabled:probe(-.032,east,false)};
        if(result.eastShadow>.6||result.westShadow>.6||result.zenith>.6||result.eastLit<.98||result.westLit<.98||result.below!==1||result.disabled!==1)throw Error(JSON.stringify(result));
        gl.deleteProgram(p.prog);
        r.setQuality('medium');r.resize(240,160);
        const s=buildSkyTarget({t:Date.UTC(2026,5,21,13),lat:52,lon:20,physical:true,cond:'sunny',hfov:1.6,yaw:0});
        r.draw(s,{time:2,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,hfov:1.6,hMin:-.2,hMax:.9,front:-.1,par:[0,0],scenery:mountains?1:2,snap:true});
        if(!r.plants?.program||!r.ground.canopyReady||gl.getUniform(r.program,r.u.uCanopyActive)!==1||gl.getError())throw Error('Cienie nieaktywne w pierwszej klatce');
        rows.push(result);r.dispose();
      }
      return rows;
    }''',[(root/'experimental/dwb-plants.js').read_text(),(root/'experimental/ha-cielo-lab.js').read_text()])
    assert not errors,errors
    print(json.dumps(rows));browser.close()
