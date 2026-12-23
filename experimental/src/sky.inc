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
// Single-pass procedural sky fragment shader (WebGL 1 / GLSL ES 1.00).
// Renders the atmospheric gradient, celestial bodies, raymarched volumetric clouds,
// lightning, layered parallax terrain with aerial perspective, fog, and precipitation.
// Raymarch sample counts (STEPS, LSTEPS) are injected as #define directives at compile time.
// With CLOUD_TEX defined (cinema tier) the clouds come from the accumulated cloud pass in
// 55-cinema.js instead of the inline raymarch, and light shafts are added on top.

const SKY_VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const SKY_PRECISION = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

// Uniforms and helpers shared by the sky shader and the cinema cloud pass.
const SKY_COMMON = `
uniform vec2 uRes;
uniform float uCssHeight;
uniform float uTime;
uniform sampler2D uNoise;
uniform vec3 uSunDir;
uniform vec3 uMoonDir;
uniform vec3 uLightDir;
uniform vec3 uLightCol;
uniform vec3 uSunCol;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGlow;
uniform vec3 uAmbTop;
uniform vec3 uAmbBot;
uniform vec3 uRidge;
uniform vec3 uLand;
uniform float uSunset;
uniform float uSunVis;
uniform float uMoonVis;
uniform float uMoonRadius;
uniform float uMoonPole;
uniform float uMoonLon;
uniform float uMoonLat;
uniform float uDiscScale;
uniform float uMoonPhase;
uniform float uMoonLightAngle;
uniform float uMoonFrac;
uniform float uMoonDaylight;
uniform float uPhysical;
uniform vec3 uFraming;
uniform vec2 uTurn;

vec2 worldXZ(vec2 v) {
  return mat2(uTurn.x,-uTurn.y,uTurn.y,uTurn.x)*v;
}

// Rozproszone światło nieba w cieniu i cieplejsze krawędzie na szczycie chmur.
vec3 cloudLight(vec3 direct,vec3 ambient,float h,float depth) {
  float openSky=exp(-0.45*depth);
  float top=smoothstep(0.08,0.82,h);
  float lowSun=1.0-smoothstep(0.02,0.32,uSunDir.y);
  vec3 fill=mix(ambient, uZenith*0.68+ambient*0.32, lowSun*(1.0-top)*0.45);
  float shadow=lowSun*(1.0-top)*(1.0-0.6*openSky);
  fill=mix(fill,vec3(0.78,0.87,1.0)*dot(fill,vec3(0.30,0.59,0.11)),shadow*0.75);
  vec3 lit=direct*mix(0.27,1.12,top+0.30*openSky)*(1.0-0.58*shadow)
          +fill*(0.62+0.24*openSky+0.25*top);
  return mix(direct+ambient,lit,uPhysical);
}
uniform float uPressureRatio;
uniform float uAerosol;
uniform float uObserverKm;
uniform float uNight;
uniform float uCover;
uniform float uDark;
uniform float uRain;
uniform float uSnow;
uniform float uHail;
uniform float uFog;
uniform float uIce;
uniform float uCity;
uniform float uExtinction;
uniform float uHaze;
uniform float uExposure;
uniform vec2 uWind;
uniform float uSlant;
uniform float uFlash;
uniform float uFlashAz;
uniform float uBolt;
uniform float uBoltSeed;
uniform float uHfov;
uniform float uHMin;
uniform float uHMax;
uniform float uFront;
uniform vec2 uPar;
uniform float uScenery;

// Cloud slab altitude bounds [CB, CT] and maximum raymarch distance in world units.
const float CB = 1.0;
const float CT = 2.6;
const float TMAX = 44.0;
float movingCloudShadow(vec3 p){return 1.;}

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Single-lookup 3D value noise using a 256x256 RG noise atlas where G stores R shifted
// by (37, 17), encoding adjacent z-slices for hardware bilinear interpolation.
float noise3(vec3 x) {
  vec3 p = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  vec2 uv = (p.xy + vec2(37.0, 17.0) * p.z) + f.xy;
  vec2 rg = texture2D(uNoise, (uv + 0.5) / 256.0).yx;
  return mix(rg.x, rg.y, f.z);
}

float noise1(float x) {
  float i = floor(x);
  float f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(hash11(i), hash11(i + 1.0), f);
}

// 5-octave circular fBM normalized to [0, 1]; ridged blends between rolling hills and sharp peaks.
float terrain(vec2 x, float ridged) {
  float s = 0.0;
  float a = 0.5;
  float f = 1.0;
  for (int i = 0; i < 5; i++) {
    float n = noise3(vec3(x * f, float(i) * 17.0));
    n = mix(n, 1.0 - abs(2.0 * n - 1.0), ridged);
    s += a * n;
    a *= 0.5;
    f *= 2.13;
  }
  return s / 0.96875;
}

// Guarded 2D normalization that avoids NaN on degenerate zero-length horizontal projections.
vec2 safeNorm2(vec2 v) {
  float l = length(v);
  return l > 1e-5 ? v / l : vec2(0.0, 1.0);
}

// Henyey-Greenstein phase function for forward and backward cloud scattering.
float hg(float mu, float g) {
  float g2 = g * g;
  float denom = max(1.0 + g2 - 2.0 * g * clamp(mu, -1.0, 1.0), 1e-4);
  return (1.0 - g2) / (denom * sqrt(denom));
}

// Exponential shoulder compressor above 0.8 linear to prevent harsh highlight clipping.
vec3 softClip(vec3 c) {
  vec3 hi = 1.0 - 0.2 * exp(-(c - 0.8) / 0.2);
  return mix(c, hi, step(0.8, c));
}

// Sky dome

// Evaluates background sky radiance. Setting sharp = 0 omits the tight solar corona
// so horizon samples reused for haze and fog do not stretch into a vertical glare band.
