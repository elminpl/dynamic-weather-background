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
/* HYG v4.1, David Nash, https://github.com/astronexus/HYG-Database
   Filtered, quantized star data only: https://creativecommons.org/licenses/by-sa/4.0/ */
const starData = atob("@HYG@");

// Lokalny wschód, północ i zenit w układzie J2000. Odwrócenie precesji IAU 1976.
function starAxes(ms, lat, lon, frame) {
  const d = astroDays(ms), t = d/36525;
  const a = RAD*(280.46061837+360.98564736629*d+.000387933*t*t+lon);
  const c = Math.cos, s = Math.sin, p = lat*RAD;
  function j2000(x,y,z) {
    const k = RAD*t/3600;
    const A = k*(2306.2181+.30188*t+.017998*t*t);
    const B = k*(2306.2181+1.09468*t+.018203*t*t);
    const C = k*(2004.3109-.42665*t-.041833*t*t);
    const u = x*c(B)+y*s(B), v = y*c(B)-x*s(B);
    const w = u*c(C)+z*s(C);
    return [w*c(A)+v*s(A),v*c(A)-w*s(A),z*c(C)-u*s(C)];
  }
  return {
    east: j2000(-s(a),c(a),0),
    north: j2000(-s(p)*c(a),-s(p)*s(a),c(p)),
    up: j2000(c(p)*c(a),c(p)*s(a),s(p)),
    framing: [frame.yaw,frame.kAz,frame.kEl]
  };
}

// Tekstura równikowa powstaje raz na kontekst, bez pętli po gwiazdach w shaderze.
function starTexture(gl) {
  const w=1024, h=w/2, pixels=new Uint8Array(w*h*4);
  const nearest = new Float32Array(w*h).fill(Infinity);
  const bytes=new DataView(Uint8Array.from(starData,c=>c.charCodeAt(0)).buffer);
  for(let i=0;i<bytes.byteLength;i+=5){
    const x=bytes.getUint16(i)*w/65536, y=(1+bytes.getInt16(i+2)/32767)*h/2;
    const m=bytes.getUint8(i+4), bright=1-(m>>3)/31, red=(m&7)/7;
    // W komórce zapisujemy przesunięcie do najbliższej gwiazdy, a nie jej obraz.
    for(let j=Math.max(0,Math.floor(y)-7);j<Math.min(h,Math.floor(y)+8);j++){
      for(let k=Math.floor(x)-7;k<=Math.floor(x)+7;k++){
        const dx=x-k-.5, dy=y-j-.5;
        const idx=j*w+(k+w)%w, d=(dx*dx+dy*dy)/(1+bright);
        if(d>=nearest[idx]) continue;
        nearest[idx]=d;
        pixels.set([Math.round(128+16*dx),Math.round(128+16*dy),
          1+Math.round(254*bright), Math.round(255*red)],4*idx);
      }
    }
  }
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  return tex;
}
