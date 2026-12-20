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
// Single-scattering approximation: exponential atmosphere, Rayleigh and
// Henyey-Greenstein Mie phase functions, ozone extinction. Distances in km.
// A bounded analytic optical depth is used instead of nested ray marching.
float atmosphereMass(float y, float H) {
  float r = 6360.0 + uObserverKm;
  float t = max(y,0.0);
  // Granice dla atmosfery wykładniczej: 8/pi przy horyzoncie,
  // 4 dla dużych kątów. Współczynnik 0.8 jest empiryczny.
  float h = H/r;
  float k = 4.0 - 1.45352091/(1.0 + 0.8*t*inversesqrt(h));
  return 2.0/(sqrt(t*t+k*h)+t);
}
vec3 physicalAtmosphere(vec3 rd) {
  float y=max(rd.y,0.0);
  float sy=uSunDir.y;
  float mu=clamp(dot(rd,uSunDir),-1.0,1.0);
  vec3 betaR=vec3(0.0058,0.0135,0.0331)*8.0*uPressureRatio;
  vec3 betaM=vec3(0.0040,0.0040,0.0040)*1.2*uAerosol;
  vec3 betaO=vec3(0.00065,0.00188,0.000085)*15.0;
  // uPressureRatio uwzględnia już wysokość obserwatora.
  float ar=atmosphereMass(y,8.0);
  float am=atmosphereMass(y,1.2)*exp(-uObserverKm/1.2);
  float sr=atmosphereMass(max(sy,0.0),8.0);
  float sm=atmosphereMass(max(sy,0.0),1.2);
  vec3 tau=betaR*ar+betaM*am+betaO*ar;
  vec3 sunT=exp(-betaR*sr*0.55-betaM*sm*0.45-betaO*sr*0.65);
  float pr=0.0596831*(1.0+mu*mu);
  float g=0.76;
  float pm=0.0795775*(1.0-g*g)/pow(max(0.01,1.0+g*g-2.0*g*mu),1.5);
  vec3 scatter=(betaR*ar*pr+betaM*am*pm)/max(tau,vec3(0.00001));
  vec3 light=14.0*sunT*(1.0-exp(-tau))*scatter;
  // Approximate Earth shadow / twilight; retain existing night palette.
  float day=smoothstep(-0.19,0.04,sy);
  float offsetSun=(sy+0.07)/0.12;
  float twilight=exp(-offsetSun*offsetSun);
  light+=vec3(0.12,0.035,0.015)*twilight*exp(-y*5.0)*pow(max(0.0,mu*0.5+0.5),2.0);
  vec3 nightSky=mix(uHorizon,uZenith,smoothstep(0.0,0.65,y));
  return mix(nightSky,light,day);
}
