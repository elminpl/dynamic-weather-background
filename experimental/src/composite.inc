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
vec3 skyColor(vec3 rd, float sharp) {
  float y = clamp(rd.y, 0.0, 1.0);
  float hy = 1.0 - y;
  float hy2 = hy * hy;
  vec3 c = mix(uZenith, uHorizon, hy2 * hy2 * hy);
  float mu = clamp(dot(rd, uSunDir), 0.0, 1.0);
  if (mu > 0.0001) {
    float mu2 = mu * mu;
    float mu4 = mu2 * mu2;
    c += uGlow * (0.18 * mu4 + sharp * (0.45 * pow(mu, 32.0) + 1.2 * pow(mu, 512.0)));
  }
  if (uSunset > 0.001) {
    vec2 a = safeNorm2(rd.xz);
    vec2 b = safeNorm2(uSunDir.xz);
    float side = clamp(dot(a, b) * 0.5 + 0.5, 0.0, 1.0);
    if (side > 0.0001) c += uGlow * uSunset * pow(side, 2.5) * exp(-y * 9.0) * 0.9;
  }
  if (uMoonVis > 0.001 && uMoonFrac > 0.001) {
    float mm = clamp(dot(rd, uMoonDir), 0.0, 1.0);
    if (mm > 0.0001) c += vec3(0.5, 0.58, 0.75) * uMoonVis * uMoonFrac * (1.0-uMoonDaylight) * (0.02 * pow(mm, 8.0) + 0.07 * pow(mm, 220.0));
  }
  if(uPhysical>0.001){vec3 physical=physicalAtmosphere(rd); float weatherBlend=clamp(uCover*uCover*0.75+uFog*0.65+uDark*0.25,0.0,0.95); c=mix(c,mix(physical,c,weatherBlend),uPhysical);}
  if (rd.y < 0.0) c = mix(uHorizon, uHorizon * 0.55, clamp(-rd.y * 5.0, 0.0, 1.0));
  return c;
}
`;

const SKY_FRAG =
  SKY_PRECISION +
  SKY_COMMON +
  `
uniform sampler2D uStars;
uniform vec3 uEast, uNorth, uUp;

vec3 catalogSky(float az, float hh) {
  float rel=az/uFraming.y;
  float a=rel+uFraming.x;
  float h=atan(hh)/uFraming.z;
  vec3 eq=normalize(cos(h)*(sin(a)*uEast+cos(a)*uNorth)+sin(h)*uUp);
  vec2 uv=vec2(atan(eq.y,eq.x)/6.2831853,0.5+asin(clamp(eq.z,-1.0,1.0))/3.14159265);
  vec4 entry=texture2D(uStars,uv);
  vec3 stars=vec3(0.0);
  if (entry.b>0.0) {
    vec2 grid=vec2(1024.0,512.0);
    vec2 pos=(floor(uv*grid)+0.5+(entry.rg*255.0-128.0)/16.0)/grid;
    float ra=pos.x*6.2831853, dec=(pos.y-0.5)*3.14159265;
    vec3 star=vec3(cos(ra)*cos(dec),sin(ra)*cos(dec),sin(dec));
    float e=dot(star,uEast), n=dot(star,uNorth);
    float da=atan(e*cos(a)-n*sin(a),e*sin(a)+n*cos(a));
    float alt=atan(dot(star,uUp),length(vec2(e,n)));
    vec2 px=uRes*vec2(da*uFraming.y/uHfov,(tan(alt*uFraming.z)-hh)/(uHMax-uHMin));
    float radius=0.46+0.56*entry.b;
    vec3 color=mix(vec3(.64,.8,1.0),vec3(1.,.61,.3),entry.a);
    stars=color*(.075+entry.b*entry.b)*exp(-dot(px,px)/(2.0*radius*radius));
  }
  // Biegun i centrum Galaktyki w ICRS. Pył i rozkład jasności są przybliżone.
  float b=dot(eq,vec3(-0.86766615,-0.19807637,0.45598378));
  float core=max(0.0,dot(eq,vec3(-0.05487556,-0.87343709,-0.48383502)));
  float dust=noise3(eq*13.0)+0.4*noise3(eq*47.0);
  float lane=b+0.038*(dust-0.7);
  float band=exp(-38.0*b*b)*(0.35+dust)*(1.0-0.72*exp(-780.0*lane*lane));
  vec3 galaxy=band*(vec3(.003,.0036,.005)+vec3(.016,.012,.008)*pow(core,9.0));
  float moon=uMoonVis*uMoonFrac;
  return (stars*(1.0-0.45*moon)+galaxy*(1.0-0.9*moon))
      *smoothstep(0.0,0.18,h)*(1.0-smoothstep(3.12,3.141593,abs(rel)));
}

vec3 starField(float az, float hh) {
  vec2 g = vec2(az, hh) * 62.0;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float r = hash12(id);
  if (r > 0.075) return vec3(0.0);
  vec2 o = (vec2(hash12(id + 7.13), hash12(id + 3.71)) - 0.5) * 0.7;
  float pxPerCell = uRes.x / (uHfov * 62.0);
  float d = length(f - o) * pxPerCell;
  float b = hash12(id + 11.9);
  b = pow(b, 6.0) * 1.6 + 0.05;
  float tw = 0.7 + 0.3 * sin(uTime * (1.3 + r * 30.0) + r * 600.0);
  float s = (1.0 - smoothstep(0.0, 0.55 + b * 0.5, d)) * b * tw;
  vec3 c = mix(vec3(1.0, 0.86, 0.72), vec3(0.75, 0.84, 1.0), hash12(id + 5.3));
  return c * s;
}

vec3 milkyWay(float az, float hh) {
  float center = 0.32 + 0.28 * sin(az * 0.7 + 1.3);
  float band = exp(-pow((hh - center) / 0.13, 2.0));
  float n = noise3(vec3(az * 5.0, hh * 7.0, 2.0)) * 0.6 + noise3(vec3(az * 13.0, hh * 15.0, 5.0)) * 0.4;
  return vec3(0.75, 0.8, 1.0) * band * smoothstep(0.35, 0.8, n) * 0.022;
}

// Screen-space circular lunar disc: avoids stretching caused by the compressed sky projection.
// Screen-space lunar sphere with stable antialiasing and procedural maria/craters.
float discRadius(float angularRadius) {
  // Skala styczna w środku pola przy horyzoncie, wspólna dla obu tarcz.
  return mix(0.024, uDiscScale*tan(angularRadius)/(uHMax-uHMin), uPhysical);
}

// LOLA: długość ±112,5°, północ w pierwszym wierszu, jednostka 48 m.
float lunarHeight(vec2 uv) {
  return texture2D(uNoise, clamp(uv, 0.001954, 0.998046)).a * 12.24;
}

// Przekrój w stronę Słońca. Odległości i różnice wysokości w km.
vec2 lunarTerrain(vec2 uv, vec2 tangent, float mu, float cosLat) {
  float base = lunarHeight(uv);
  float horizontal = length(tangent);
  vec2 stepUV = tangent / max(horizontal, 0.0001)
      * vec2(1.0/(3.926991*max(cosLat,0.12)), -1.0/3.141593) * (22.0/1737.4);
  float nearH = lunarHeight(uv+stepUV);
  float slope = (nearH-lunarHeight(uv-stepUV))/44.0;
  if(uDiscScale>6.0){
    float fineSlope=(lunarHeight(uv+0.5*stepUV)-lunarHeight(uv-0.5*stepUV))/22.0;
    slope=mix(slope,fineSlope,smoothstep(6.0,12.0,uDiscScale));
  }
  float local = (mu-horizontal*slope)*inversesqrt(1.0+slope*slope);
  float horizon = 0.0;
  if (mu > -0.15 && mu < 0.32) {
    horizon = (nearH-base)/22.0 - 11.0/1737.4;
    for (int j=2; j<=8; ++j) {
      float dist = 22.0*float(j);
      float dh = lunarHeight(uv+float(j)*stepUV)-base;
      horizon = max(horizon, dh/dist-dist/(2.0*1737.4));
    }
  }
  float visible = smoothstep(-0.006,0.006,mu-horizontal*horizon);
  return vec2(local, visible);
}

vec4 moonDisc(vec2 uv) {
  vec3 m = normalize(uMoonDir);
  if(m.z < 0.0) return vec4(0.0);
  float ma = atan(m.x,m.z);
  float mh = m.y / max(length(m.xz),0.0001);
  vec2 center = vec2(0.5+(ma-uPar.x*0.015)/uHfov,(mh-uPar.y*0.012-uHMin)/(uHMax-uHMin));
  float radius = discRadius(uMoonRadius);
  vec2 q = (uv-center)*vec2(uRes.x/uRes.y,1.0)/radius;
  float d = length(q);
  float aa = max(0.025,0.65/(radius*uRes.y));
  if(d > 1.0+aa) return vec4(0.0);
  float z = sqrt(max(1.0-d*d,0.0));
  vec3 n = vec3(q,z);
  float phaseZ = clamp(2.0*uMoonFrac-1.0,-1.0,1.0);
  // North-up phase display, independent of the stylized/compressed sky camera.
  vec2 orient = vec2(cos(uMoonLightAngle),sin(uMoonLightAngle));
  vec3 L=vec3(orient*sqrt(max(0.0,1.0-phaseZ*phaseZ)),phaseZ);
  float incidence=dot(n,L);
  float lit=smoothstep(-aa,aa,incidence);
  float maria=noise3(vec3(q*2.7+4.0,3.0))*0.72+noise3(vec3(q*6.5+9.0,7.0))*0.28;
  float fine=noise3(vec3(q*17.0,11.0));
  float albedo=mix(0.38,0.83,smoothstep(0.32,0.66,maria))*(0.88+0.12*fine);
  if (uPhysical > 0.0) {
    // Wschód selenograficzny po prawej, północ mapy w pierwszym wierszu.
    vec2 north = vec2(-sin(uMoonPole), cos(uMoonPole));
    float east = dot(q, vec2(north.y, -north.x));
    float up = dot(q, north);
    float forward = z*cos(uMoonLat) - up*sin(uMoonLat);
    float lat = asin(clamp(z*sin(uMoonLat) + up*cos(uMoonLat), -1.0, 1.0));
    float lon = uMoonLon + atan(east, forward + 0.000001);
    vec2 mapUV = clamp(vec2(0.5+lon/3.926991,0.5-lat/3.14159265),0.0025,0.9975)*vec2(1.0,0.8125);
    // Ten sam obrót i libracja dla kierunku światła oraz punktu na mapie.
    float le = dot(L.xy, vec2(north.y,-north.x));
    float lu = dot(L.xy, north);
    float lf = L.z*cos(uMoonLat)-lu*sin(uMoonLat);
    float lz = L.z*sin(uMoonLat)+lu*cos(uMoonLat);
    float dl = lon-uMoonLon;
    vec2 tangent = vec2(le*cos(dl)-lf*sin(dl),
      lz*cos(lat)-(le*sin(dl)+lf*cos(dl))*sin(lat));
    vec2 terrain = lunarTerrain(vec2(0.5+lon/3.926991,0.5-lat/3.141593),
                                tangent, incidence, cos(lat));
    float direct = terrain.y * smoothstep(-0.005,0.012,terrain.x);
    lit = mix(lit, direct, uPhysical);
    incidence = mix(incidence, terrain.x, uPhysical);
    float value = texture2D(uNoise, mapUV).b;
    albedo = mix(albedo, clamp(1.65*value*value,0.07,0.96), uPhysical);
  }
  float relief=0.66+0.34*sqrt(max(incidence,0.0));
  float edge=1.0-smoothstep(1.0-aa,1.0+aa,d);
  // Only the lit limb adds reflected sunlight. Atmospheric scattering remains visible
  // across the unlit hemisphere, especially during daytime and twilight.
  float earthshine = 0.012 * (1.0-uMoonDaylight) * (1.0-uMoonFrac);
  return vec4(vec3(0.94,0.92,0.87)*albedo*(relief*lit+earthshine),edge);
}

#ifndef CLOUD_TEX
// Volumetric clouds

float density(vec3 p, float detail) {
  float h = (p.y - CB) / (CT - CB);
  if (h <= 0.0 || h >= 1.0) return 0.0;
  vec3 q = p * 0.45;
  q.xz = worldXZ(q.xz) + uWind;
  q.y -= uTime * 0.01;
  if(uPhysical>0.0){
    // Ścinanie z wysokością i drobne zaburzenia brzegu cumulusów.
    q.xz+=uPhysical*(h*h*vec2(0.31,-0.16)+0.13*(noise3(q*3.1)-0.5));
  }
  float thr = mix(0.8, 0.27, uCover);
  float top = mix(0.6, 1.0, uCover * uCover);
  float prof = smoothstep(0.0, 0.14, h) * (1.0 - smoothstep(top * 0.45, top, h));
  float a=noise3(q);
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  float limit=thr+(1.0-prof)*.3-.00001;
  bool bounded=uPhysical>.5&&uCover<.75;
  if(bounded&&a*.52+.48<limit)return 0.0;
  #endif
  float b=noise3(q*2.07+vec3(3.1,1.7,8.3));
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  if(bounded&&a*.52+b*.3+.18<limit)return 0.0;
  #endif
  float n=a*.52+b*.3+noise3(q*4.33+vec3(7.2,4.1,2.9))*.18;
  float d = n - thr - (1.0 - prof) * 0.3;
  if (d <= 0.0) return 0.0;
  if (detail > 0.5) {
    float e = noise3(q * 6.1 + vec3(0.0, uTime * 0.05, 0.0)) * 0.62 + noise3(q * 13.7) * 0.38;
    if(uPhysical>0.0){
      float wisps=noise3(q*26.0+vec3(3.0,0.06*uTime,0.0));
      d-=uPhysical*(0.14*(e-0.5)+0.055*(wisps-0.5))*(1.0-h*0.4);
    }
    d -= e * 0.085 * (1.0 + h);
    if (d <= 0.0) return 0.0;
  }
  return min(d * 5.0, 1.0);
}

float lightDepth(vec3 p) {
  float od = 0.0;
  for (int j = 0; j < LSTEPS; j++) {
    float s = (float(j) + 0.5) / float(LSTEPS);
    od += density(p + uLightDir * (0.06 + s * s * 1.3), 0.0);
  }
  float h = clamp((CT - p.y) / (CT - CB), 0.0, 1.0);
  float slab = max(uCover - 0.55, 0.0) * 6.0 * (1.0 + uDark) * h / max(uLightDir.y, 0.2);
  return od * 4.35 / float(LSTEPS) + slab;
}

// Raymarches the horizontal cloud slab with dual-lobe Henyey-Greenstein scattering,
// Beer-Lambert + powder attenuation, and per-pixel jitter to suppress banding.
vec4 clouds(vec3 rd, float jit, float az, out float dist) {
  dist = TMAX;
  if (rd.y < 0.012 || uCover < 0.01) return vec4(0.0);
  float t0 = CB / rd.y;
  if (t0 > TMAX) return vec4(0.0);
  float t1 = min(CT / rd.y, TMAX);
  float dt = (t1 - t0) / float(STEPS);
  float t = t0 + dt * jit;
  float T = 1.0;
  vec3 acc = vec3(0.0);
  float mu = dot(rd, uLightDir);
  float ph = 0.7 * hg(mu, 0.62) + 0.3 * hg(mu, -0.2);
  float flash = uFlash * exp(-abs(az - uFlashAz) * 3.2);
  float first = -1.0;
  float sigmaK = 3.4 + 2.6 * uDark;
  for (int i = 0; i < STEPS; i++) {
    vec3 p = rd * t;
    float d = density(p, 1.0);
    if (d > 0.001) {
      if (first < 0.0) first = t;
      float h = clamp((p.y - CB) / (CT - CB), 0.0, 1.0);
      float od = lightDepth(p);
      float beer = exp(-od) * 0.8 + exp(-od * 0.22) * 0.25;
      float powder = 1.0 - 0.5 * exp(-d * 7.0);
      vec3 amb = mix(uAmbBot, uAmbTop, h * h);
      vec3 L = cloudLight(uLightCol * beer * (0.3 + 0.7 * ph) * powder,amb,h,od);
      L += vec3(0.8, 0.85, 1.0) * flash * (1.4 - h) * 0.9;
      float a = 1.0 - exp(-d * sigmaK * dt);
      acc += T * a * L;
      T *= 1.0 - a;
      if (T < 0.015) break;
    }
    t += dt;
  }
  if (first > 0.0) dist = first;
  float fade = 1.0 - smoothstep(TMAX * 0.5, TMAX, dist);
  return vec4(acc, 1.0 - T) * fade;
}
#else
uniform sampler2D uClouds;

// Crepuscular rays (screen-space radial light shafts). Marches from each pixel toward
// the sun over the accumulated cloud alpha: sunlit air crossing broken cloud gaps adds
// warm forward scatter, while completely clear or fully sealed skies stay unaffected.
vec3 shafts(vec2 uv, vec3 rd, float jit, float cover, float hh) {
  if (uSunVis < 0.001 || uCover < 0.12 || hh < uFront - 0.05) return vec3(0.0);
  float azS = atan(uSunDir.x, uSunDir.z);
  float hhS = uSunDir.y / max(length(uSunDir.xz), 0.001);
  vec2 sp = vec2((azS - uPar.x * 0.015) / uHfov + 0.5, (hhS - uPar.y * 0.012 - uHMin) / (uHMax - uHMin));
  float frame = 1.0 - smoothstep(0.6, 1.25, abs(sp.x - 0.5));
  float mu = clamp(dot(rd, uSunDir), 0.0, 1.0);
  if (frame <= 0.0 || mu < 0.001) return vec3(0.0);
  float halo = pow(mu, 4.0) * 0.6 + pow(mu, 32.0) * 0.4;
  if (halo < 0.002) return vec3(0.0);
  vec2 d = sp - uv;
  float len = length(d * vec2(uRes.x / uRes.y, 1.0));
  vec2 stepv = d * min(1.0, 0.85 / max(len, 0.001)) / float(SHAFT_STEPS);
  vec2 p = uv + stepv * jit;
  float open = 0.0;
  float wsum = 0.0;
  float w = 1.0;
  for (int i = 0; i < SHAFT_STEPS; i++) {
    open += (1.0 - texture2D(uClouds, p).a) * w;
    wsum += w;
    w *= 0.94;
    p += stepv;
  }
  open = clamp(open / wsum, 0.0, 1.0);
  // Require both cloud presence and sunlit gaps so clear skies stay unchanged.
  float breaks = smoothstep(0.12, 0.38, uCover) * (1.0 - smoothstep(0.88, 0.99, uCover));
  float beam = open > 0.001 ? pow(open, 2.2) * smoothstep(0.12, 0.65, open) : 0.0;
  float k = 0.42 * (0.45 + 1.05 * uSunset + 0.5 * uHaze + 0.35 * uFog) * uSunVis * frame * breaks;
  return uGlow * halo * k * beam * (1.0 - 0.6 * cover);
}
#endif

// Terrain silhouettes (uScenery: 0 = none, 1 = mountains, 2 = hills)

float crest0(vec2 x) {
  if(uPhysical>.5 && uScenery<1.5) return .012+.145*(terrain(x*1.05+3.,.22)-.48);
  if (uScenery < 1.5) return 0.035 + 0.2 * (terrain(x * 1.3 + 3.0, 0.7) - 0.45);
  return 0.012 + 0.06 * (terrain(x * 1.1 + 3.0, 0.0) - 0.5);
}
float crest1(vec2 x) {
  if(uPhysical>.5 && uScenery<1.5) return -.025+.116*(terrain(x*1.52+11.,.12)-.5);
  if (uScenery < 1.5) return -0.005 + 0.13 * (terrain(x * 2.2 + 11.0, 0.5) - 0.45);
  return -0.012 + 0.05 * (terrain(x * 1.7 + 11.0, 0.0) - 0.5);
}
float crest2(vec2 x) {
  if(uPhysical>.5 && uScenery<1.5) return -.062+.096*(terrain(x*2.35+23.,.06)-.49);
  if (uScenery < 1.5) return -0.045 + 0.075 * (terrain(x * 3.6 + 23.0, 0.25) - 0.45);
  return -0.04 + 0.04 * (terrain(x * 2.6 + 23.0, 0.0) - 0.5);
}
float crestFront(vec2 x) {
  return uFront + 0.075 * (terrain(x * 1.6 + 41.0, 0.0) - 0.5);
}

float settlement(vec2 dir);
vec3 ridgeColor(float c, float hh, float haze, vec3 hz, vec3 rd, float pxh) {
  float below = clamp((c - hh) * 5.0, 0.0, 1.0);
  float k = clamp(haze + below * 0.16 * (1.0 - haze) + uFog * 0.35 + uRain * 0.15 + uHaze * 0.15, 0.0, 0.97);
  // Umowne odległości kolejnych grzbietów w km.
  float rangeKm=haze>0.5?6.0:(haze>0.3?2.0:0.45);
  k=1.0-(1.0-k)*exp(-rangeKm*uExtinction);
  vec3 rock=uRidge;
  if(uPhysical>0.5 && hh<c+pxh){
    vec2 dir=worldXZ(safeNorm2(rd.xz));
    vec2 slope=dir*15.0*(1.0+below*.12);
    float folds=noise3(vec3(slope,below*2.0+haze*17.0));
    float detail=noise3(vec3(slope*4.0,below*6.0+folds));
    float aspect=dot(worldXZ(uLightDir.xz),vec2(dir.y,-dir.x));
    float sunlit=clamp(.45+aspect*(folds-.5)*2.0+.34*(detail-.5),0.0,1.0);
    vec3 pine=vec3(.36,.64,.34)*(.6+.65*detail);
    rock*=mix(pine,vec3(1.05,.95,.87),smoothstep(.3,.57,haze));
    rock*=.62+sunlit*(.35+uSunVis*.75);
    rock=mix(rock,uRidge*1.6,uSnow*smoothstep(.28,.65,folds));
    if(haze>.25 && haze<.5 && uCity*uNight>0.0){
      // Pasma zabudowy w dolinach, drobne punkty o zmiennej temperaturze.
      float valley=hh+.014*folds;
      float cluster=smoothstep(.47,.78,noise3(vec3(dir*32.0,valley*105.0)));
      vec2 cell=vec2(atan(dir.y,dir.x)*190.986,hh*190.0);
      vec2 id=floor(cell);
      float seed=hash12(id);
      vec2 delta=fract(cell)-.25-.5*vec2(hash12(id+4.1),hash12(id+9.7));
      float radius=clamp(pxh*150.0,.11,.29);
      float r2=dot(delta,delta)/(radius*radius);
      float lights=cluster*(.012+step(.46,seed)*(.28*exp(-r2*2.0)+.035*exp(-r2*.32))*.11/radius);
      rock+=mix(vec3(1.,.47,.19),vec3(.85,.76,.59),seed*seed)*lights*settlement(dir)*uCity*uNight*smoothstep(.04,.16,below);
    }
  }
  vec3 col = mix(rock, hz, k);
  vec2 a = safeNorm2(rd.xz);
  vec2 b = safeNorm2(uSunDir.xz);
  float side = clamp(dot(a, b), 0.0, 1.0);
  float s2 = side * side;
  float rim = (1.0 - smoothstep(0.0, pxh * 3.0, c - hh)) * (s2 * s2 * s2) * (uSunset * 0.8 + 0.2 * uSunVis);
  return col + uGlow * rim * 0.6;
}

// Ciągła powierzchnia w kilometrach. Kontury i światło wynikają z tej samej wysokości.
float demPoint(vec2 p){
  return texture2D(uNoise,(vec2(p.x+80.0*step(40.0,p.y),208.0+mod(p.y,40.0))+.5)/256.0).b*4.08;
}
float demHeight(vec2 p){
  vec2 q=clamp((p+16.0)*79.0/32.0,0.0,79.0),i=min(floor(q),vec2(78.0)),f=q-i;
  return mix(mix(demPoint(i),demPoint(i+vec2(1,0)),f.x),mix(demPoint(i+vec2(0,1)),demPoint(i+1.0),f.x),f.y);
}
// Dalekie, szerokie wzgórza; otoczenie obserwatora i stanowiska roślin bez zmian.
float hillsBack(vec2 p){
  float distance=length(p);
  if(distance<=1.7)return 0.0;
  float broad=.7*noise3(vec3(p*.42+vec2(13.2,7.6),6.8))+.3*noise3(vec3(p*.91+vec2(3.1,17.4),22.3));
  return smoothstep(1.7,4.8,distance)*(.12+.32*broad);
}
float landHeight(vec2 p,float center,float origin){
  if(uScenery<1.5){
    float d=length(p);if(d>=3.8)return demHeight(p);
    float near=center+.035*(noise3(vec3(p*.85+vec2(4.3,3.8),3.7))-origin);
    if(d<=1.0)return near;
    return mix(near,demHeight(p),smoothstep(1.0,3.8,d));
  }
  vec2 q=p*.85+vec2(4.3,3.8);
  return .38*(.64*noise3(vec3(q,3.7))+.26*noise3(vec3(q*2.07,12.4))+.10*noise3(vec3(q*4.13,27.1)))+hillsBack(p);
}
vec3 naturalLand(vec3 sky,vec3 hz,vec3 rd,float hh,float pxh){
  vec2 dir=worldXZ(safeNorm2(rd.xz));
  float mountain=1.0-step(1.5,uScenery);
  float center=0.0,origin=0.0;
  if(mountain>.5){center=demHeight(vec2(0.0));origin=noise3(vec3(4.3,3.8,3.7));}
  if(mountain<.5){
    vec2 land=dir*3.2;
    float distant=.006+mix(.055,.20,mountain)*(terrain(land*.7+3.,mountain*.65)-.43);
    float middle=-.018+mix(.055,.10,mountain)*(terrain(land*.9+11.,.12)-.5);
    sky=mix(sky,mix(uRidge*.9,hz,.82),1.0-smoothstep(distant-pxh,distant+pxh,hh));
    sky=mix(sky,mix(uRidge*.82,hz,.64),1.0-smoothstep(middle-pxh,middle+pxh,hh));
  }
  float eye=landHeight(vec2(0.0),center,origin)+.035;
  if(mountain>.5){
    float back=max(.004,(demHeight(dir*16.0)-eye)/16.0);
    sky=mix(sky,mix(hz,uRidge,.12),1.0-smoothstep(back-pxh,back+pxh,hh));
  }
  float near=0.0,far=.035;
  bool hit=false;
  #if STEPS >= 26
  #define LAND_STEPS 64
  #define LAND_GROW 1.11
  #else
  #define LAND_STEPS 40
  #define LAND_GROW 1.18
  #endif
  for(int i=0;i<LAND_STEPS;i++){
    if(i>=40&&mountain<.5)break;
    if(eye+hh*far<landHeight(dir*far,center,origin)){hit=true;break;}
    near=far;far*=mix(1.25,LAND_GROW,mountain);
  }
  if(!hit)return sky;
  for(int i=0;i<7;i++){
    float mid=(near+far)*.5;
    if(eye+hh*mid<landHeight(dir*mid,center,origin))far=mid;else near=mid;
  }
  vec2 p=dir*far;
  float h=landHeight(p,center,origin),e=max(mix(.025,.12,mountain),far*pxh);
  vec3 normal=normalize(vec3(h-landHeight(p+vec2(e,0.0),center,origin),e,h-landHeight(p+vec2(0.0,e),center,origin)));
  vec2 sun=worldXZ(uLightDir.xz);
  float direct=max(0.0,dot(normal,normalize(vec3(sun.x,uLightDir.y,sun.y))));
  if(mountain>.5&&direct>0.0){
    vec2 sunXZ=safeNorm2(sun);
    float shadow=1.0,slope=uLightDir.y/max(length(sun),.001);
    for(int i=1;i<=3;i++){
      float d=.24*float(i*i);
      float rise=(landHeight(p+sunXZ*d,center,origin)-h)/d;
      shadow=min(shadow,smoothstep(-.025,.025,slope-rise));
      if(shadow==0.0)break;
    }
    direct*=shadow;
  }
  float forest=smoothstep(.30,.58,noise3(vec3(p*.8+2.0,8.0)))*smoothstep(.65,.94,normal.y);
  float alpine=mountain*smoothstep(1.1,1.55,h);
  forest*=1.0-alpine;
  float patch=noise3(vec3(p*5.0,5.1));
  float detail=noise3(vec3(p*vec2(38.0,mix(110.0,38.0,mountain)),21.0));
  // Polany i zagajniki korzystają z tych samych pól co ściółka; bez dodatkowych próbek szumu.
  vec3 grass=mix(vec3(.20,.17,.10),vec3(.11,.17,.060),uLand.x);
  grass=mix(grass,vec3(.21,.14,.065),uLand.y*.32)*(.88+.24*patch);
  vec3 leaves=mix(vec3(.065,.055,.035),vec3(.055,.105,.04),uLand.x);
  leaves=mix(leaves,vec3(.19,.080,.025),uLand.y);
  vec3 trees=mix(vec3(.032,.068,.035),leaves,.45);
  vec3 rock=vec3(.17,.16,.145);
  grass=mix(grass,rock,max(alpine*.8,mountain*(1.0-smoothstep(.72,.96,normal.y))));
  float crown=noise3(vec3(p*95.0,32.0));
  if(mountain<.5){
    // Rozmywanie drobnej trawy i koron wraz ze śladem piksela zapobiega migotaniu.
    float fine=clamp(1.0-far*pxh*125.0,0.0,1.0);
    forest=clamp(forest+.6*(patch-.5)+.18*(detail-.5),0.0,1.0);
    grass*=1.0+fine*.16*(detail-.5);
    crown=mix(.5,crown*crown*(3.0-2.0*crown),fine);
  }
  trees*=.72+.65*crown;
  vec3 albedo=mix(grass,trees,forest)*(.87+.22*detail*exp(-far*.3));
  float cloudVisibility=movingCloudShadow(vec3(p.x,h,p.y));
  float snowMask=smoothstep(patch*.85,patch*.85+.15,uLand.z)
    *smoothstep(.45,.94,normal.y)*(1.0-.45*forest);
  vec3 snowColor=mix(vec3(.64,.70,.74),vec3(.85,.89,.92),detail);
  albedo=mix(albedo,snowColor,snowMask);
  direct*=cloudVisibility;
  vec3 color=albedo*(uAmbBot*.58+uAmbTop*.16+uLightCol*(.17+.95*direct));
  float mist=1.0-exp(-far*(mix(.10,.045,mountain)+uExtinction+uFog*.45+uRain*.08));
  return mix(color,hz,min(.97,mist));
}

// Screen-space precipitation layers

float rainLayer(vec2 p, float scale, float speed, float amount, float px, float seed, float width) {
  p.x += p.y * uSlant;
  vec2 q = vec2(p.x * scale, p.y * scale * 0.18 + uTime * speed + seed);
  float cx = floor(q.x);
  q.y += hash11(cx + seed * 13.0) * 10.0;
  vec2 id = vec2(cx, floor(q.y));
  vec2 f = fract(q);
  if (hash12(id + seed) > amount * 0.9) return 0.0;
  float x0 = 0.15 + 0.7 * hash12(id + 7.7 + seed);
  float w = px * scale * width;
  float line = 1.0 - smoothstep(0.0, w, abs(f.x - x0));
  float len = 0.25 + 0.35 * hash12(id + 3.3);
  len *= mix(1.0,clamp(470.0/uCssHeight,.34,.82),uPhysical);
  return line * (1.0 - smoothstep(0.0, len, f.y));
}

float flakeLayer(vec2 p, float scale, float speed, float amount, float px, float seed, float size, float sway) {
  p.x += p.y * uSlant * mix(0.6, sway>0.1?1.6:0.42,uPhysical);
  vec2 q = p * scale;
  q.y += uTime * speed;
  vec2 id = floor(q);
  vec2 f = fract(q) - 0.5;
  float r = hash12(id + seed);
  if (r > amount) return 0.0;
  vec2 o = (vec2(hash12(id + 1.3 + seed), hash12(id + 5.1 + seed)) - 0.5) * 0.55;
  o.x += sin(uTime * (0.8 + r) + r * 40.0) * sway;
  float d = length(f - o) / (px * scale);
  return 1.0 - smoothstep(size * 0.35, size, d);
}

// Dwa cienkie piętra nad warstwą wolumetryczną. Odległość do powłoki
// o promieniu R+h, w umownych kilometrach. Przy horyzoncie zanika kontrast.
float cloudRange(float y,float h){
  return 2.0*h/(sqrt(y*y+2.0*h/6371.0)+y);
}

float bank(vec2 p){
  return noise3(vec3(p,12.7))*0.52+noise3(vec3(p*2.0,5.3))*0.31
        +noise3(vec3(p*4.0,17.1))*0.17;
}

// Rozpraszanie na kroplach w stronę obserwatora, wygaszane przez grubą warstwę.
vec3 lunarCloud(vec3 rd){
  float mu=max(0.0,dot(rd,uMoonDir));
  float flux=uPhysical*uNight*uMoonVis*uMoonFrac*uMoonFrac*(1.0-0.8*uDark);
  return vec3(0.68,0.79,1.0)*flux*(0.012+0.12*pow(mu,18.0)+0.13*pow(mu,96.0));
}

vec3 upperSky(vec3 sky,vec3 rd,vec3 hz){
  if(uPhysical<=0.0||rd.y<=0.025||uCover<=0.0)return sky;
  vec2 dir=worldXZ(rd.xz);
  float path=uPhysical*smoothstep(0.025,0.19,rd.y)*smoothstep(0.0,0.32,uCover);
  float mu=max(0.0,dot(rd,uLightDir));
  vec3 beam=lunarCloud(rd)+uLightCol*(0.24+0.36*pow(mu,8.0));

  // Cirrus: szeroka wstęga, deformacja poprzeczna i dwa pasma włókien.
  // Okres przesunięć jest zgodny z zawijaniem wiatru co 4096 jednostek.
  vec2 crossWind=vec2(-uWind.y,uWind.x);
  vec2 p=dir*cloudRange(rd.y,9.0)*0.18+uWind*0.75+crossWind*0.25;
  float veil=noise3(vec3(p,31.0));
  vec2 q=vec2(p.x+0.5*p.y,4.0*p.y-2.0*p.x+3.0*veil);
  float ice=0.60*veil+0.28*noise3(vec3(q,9.4))+0.12*noise3(vec3(q*3.0,8.3));
#if STEPS >= 26
  ice+=0.12*(noise3(vec3(q*7.0,2.1))-0.5)*smoothstep(0.18,0.5,rd.y);
#endif
  float highTau=0.37*smoothstep(0.62-0.21*uCover,0.81,ice);
  // Wysokie chmury dłużej pozostają w słońcu po zachodzie.
  float twilight=1.0-smoothstep(0.0,0.09,abs(uSunDir.y));
  vec3 highLight=uAmbTop*0.76+beam+uGlow*twilight*(0.15+0.28*mu);
  sky=mix(sky,highLight,1.0-exp(-path*highTau/(0.45+rd.y)));

  // Altocumulus: ławice z chłodniejszą podstawą i cieniem od strony Słońca.
  vec2 m=dir*cloudRange(rd.y,4.6)*0.55+uWind*1.5-crossWind*0.25;
  float field=noise3(vec3(m*0.25,44.0));
  vec2 cell=m*1.5+vec2(field,-field)*1.6;
  float n=bank(cell);
#if STEPS >= 26
  n+=0.15*(noise3(vec3(cell*8.0,21.5))-0.5)*smoothstep(0.16,0.42,rd.y);
#endif
  float midTau=smoothstep(0.77-0.34*uCover,0.88,0.64*n+0.36*field);
  vec2 sun=worldXZ(uLightDir.xz);
  float shade=0.55;
#if STEPS >= 26
  shade=clamp(0.55+3.0*(n-bank(cell+sun*0.32)),0.0,1.0);
#endif
  vec3 midLight=mix(uAmbBot,uAmbTop,0.25+0.65*shade)+beam*shade*exp(-highTau);
  midLight=mix(midLight,hz,0.5*exp(-4.0*rd.y));
  return mix(sky,midLight,1.0-exp(-path*midTau*1.3/(0.35+rd.y)));
}

// Odwrócenie kompresji wysokości 1:2. Kąty optyczne są niezależne od zoomu tarcz.
vec3 opticalRay(vec3 v){
  if(v.y<=0.0) return v;
  vec2 flatDir=safeNorm2(v.xz)*(1.0-2.0*v.y*v.y);
  return vec3(flatDir.x,2.0*v.y*length(v.xz),flatDir.y);
}

vec3 iceRing(float mu){
  if(mu<0.855 || mu>0.947) return vec3(0.0);
  float d=degrees(acos(mu))-22.0;
  vec3 edge=smoothstep(vec3(-0.65,-0.23,0.12),vec3(0.05,0.47,0.82),vec3(d));
  return edge*exp(-max(0.0,d)*0.46);
}

vec3 skyOptics(vec3 rd){
  if(uPhysical<0.5 || rd.y<=0.0) return vec3(0.0);
  vec3 ray=opticalRay(rd);
  vec3 sun=opticalRay(uSunDir);
  float mu=dot(ray,sun);
  vec3 light=vec3(0.0);
  if(uIce>0.001){
    light=iceRing(mu)*uSunVis*0.32;
    if(uMoonVis*uNight>0.0){
      vec3 ring=iceRing(dot(ray,opticalRay(uMoonDir)));
      light+=mix(ring,vec3(ring.g),0.72)*vec3(.034,.04,.05)*uMoonVis*uNight*uMoonFrac*uMoonFrac;
    }
    vec2 icePos=worldXZ(rd.xz)*cloudRange(rd.y,9.0)*.18
      +uWind*.75+vec2(-uWind.y,uWind.x)*.25;
    light*=uIce*(.24+.74*noise3(vec3(icePos,31.0)));
  }
  if(uRain>0.001 && sun.y>0.0 && mu<-.68 && mu>-.83){
    float angle=degrees(acos(-mu));
    vec3 band=(vec3(angle)-vec3(42.15,41.25,40.45))/vec3(.59,.55,.61);
    float beam=smoothstep(0.0,.07,sun.y)*(1.0-smoothstep(.57,.98,uCover));
    light+=vec3(.64,.54,.59)*exp(-band*band)*beam*sqrt(uRain)*(1.0-uDark);
  }
  return light*(1.0-uFog)*smoothstep(0.0,.025,rd.y);
}

// Dwa umowne skupiska świateł przywiązane do panoramy.
float settlement(vec2 dir){
  float a=max(0.0,dot(dir,vec2(.8,-.6)));
  float b=max(0.0,dot(dir,vec2(-.96,.28)));
  return pow(a,8.0)+.57*pow(b,16.0);
}
vec3 skyglow(vec3 rd,float cloud){
  if(uCity*uNight<=0.0) return vec3(0.0);
  float h=max(0.0,rd.y);
  float town=settlement(worldXZ(safeNorm2(rd.xz)));
  float scatter=(.07+town)*exp(-8.0*h)*(1.0+.45*uFog);
  float bounce=cloud*(.14+town)*exp(-3.5*h);
  return uNight*uCity*(vec3(.048,.025,.013)*scatter+vec3(.065,.041,.028)*bounce);
}

// Drzewa o różnych wysokościach i zagęszczeniu, z ciągłością na północy.
float treeline(float az,vec2 land,float pxh){
  float cell=az*(768.0/6.2831853)+1.4*noise3(vec3(land*14.0,2.0));
  float seed=hash11(mod(floor(cell),768.0));
  float crown=1.0-abs(2.0*fract(cell)-1.0);
  float grove=smoothstep(.32,.68,noise3(vec3(land*5.0,8.0)));
  float canopy=noise3(vec3(land*42.,4.));
  float rounded=sqrt(max(0.,crown*(2.-crown)));
  return grove*(.004+.012*seed+.008*canopy)*(.42+.58*mix(rounded,crown,smoothstep(.35,.8,seed)))*(1.0-smoothstep(.004,.012,pxh));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float azB = (uv.x - 0.5) * uHfov;
  float az = azB + uPar.x * 0.015;
  float hh = mix(uHMin, uHMax, uv.y) + uPar.y * 0.012;
  vec3 rd = normalize(vec3(sin(az), hh, cos(az)));
  float pxh = (uHMax - uHMin) / uRes.y;
  // Interleaved gradient noise (Jimenez 2014) offsets the initial raymarch step per pixel.
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

  vec3 col = skyColor(rd, 1.0);
  vec3 hz = skyColor(normalize(vec3(rd.x, 0.03, rd.z)), 0.0);

  vec4 lunarDisc = vec4(0.0);
  if (uMoonVis > 0.001) lunarDisc = moonDisc(uv);
  if (uNight > 0.001 && hh > -0.05) {
    float above = smoothstep(-0.02, 0.12, hh);
    vec3 field = vec3(0.0);
    if (uPhysical < 1.0) field = starField(az, hh) + milkyWay(az, hh);
    if (uPhysical > 0.0) {
      float mask = lunarDisc.a;
      field = mix(field, catalogSky(az, hh)*(1.0-mask), uPhysical);
    }
    col += field * uNight * above;
  }
  if (uMoonVis > 0.001) {
    vec4 moon = lunarDisc;
    float airmass = 1.0 / max(uMoonDir.y, 0.12);
    float transmission = exp(-0.09 * airmass);
    float contrast = mix(0.90, 0.48, uMoonDaylight);
    vec3 tint = mix(vec3(1.0,0.72,0.48),vec3(0.96,0.98,1.0),smoothstep(0.0,0.55,uMoonDir.y));
    // At night a faint occultation hides stars behind the disc; in daylight the
    // atmospheric foreground dominates and the unlit limb blends into the sky.
    col *= 1.0 - moon.a * uMoonVis * 0.55 * (1.0-uMoonDaylight);
    col += moon.rgb * tint * moon.a * uMoonVis * transmission * contrast;
  }
  if (uSunVis > 0.001) {
    // Project the centre using the same camera as the sky; draw a circular
    // disc in pixel space, independent of the camera's angular compression.
    vec3 sd = normalize(uSunDir);
    float sa = atan(sd.x,sd.z);
    float sh = sd.y / max(length(sd.xz),0.0001);
    vec2 center = vec2(0.5+(sa-uPar.x*0.015)/uHfov,
                       (sh-uPar.y*0.012-uHMin)/(uHMax-uHMin));
    float radius = discRadius(0.00465);
    vec2 q = (uv-center)*vec2(uRes.x/uRes.y,1.0)/radius;
    float d = length(q);
    float aa = max(0.015,0.65/(radius*uRes.y));
    float disc = (1.0-smoothstep(1.0-aa,1.0+aa,d))*step(0.0,sd.z);
    float limb = 0.65+0.35*sqrt(max(1.0-d*d,0.0));
    // Approximate atmospheric extinction and wavelength-dependent scattering.
    float elevation = max(sd.y,0.015);
    float airMass = min(20.0,1.0/elevation);
    vec3 transmittance = exp(-vec3(0.035,0.075,0.15)*airMass);
    float veil = (1.0-smoothstep(0.7,0.92,uCover))*(1.0-0.7*uFog);
    col += uSunCol * transmittance * disc * limb * 9.0 * uSunVis * veil;
  }

  col = upperSky(col,rd,hz);
  col += skyOptics(rd);
#ifdef CLOUD_TEX
  // Cinema: clouds arrive shaded and hazed from the cloud pass. Lightning lights them
  // here, so the accumulated layer stays steady while the flash stays instant.
  vec4 cl = texture2D(uClouds, uv) * smoothstep(0.0,0.06,uCover);
  cl.rgb += vec3(0.8, 0.85, 1.0) * uFlash * exp(-abs(az - uFlashAz) * 3.2) * 0.8 * cl.a;
  col = col * (1.0 - cl.a) + cl.rgb;
  col += shafts(uv, rd, jit, cl.a, hh);
#else
  float dist;
  vec4 cl = clouds(rd, jit, az, dist);
  // Blend distant clouds into the horizon color via exponential aerial perspective.
  cl.rgb = mix(cl.rgb, hz * cl.a, (1.0 - exp(-dist * 0.035)) * 0.85);
  col = col * (1.0 - cl.a) + cl.rgb;
#endif

  if(uPhysical>0.5 && uNight>0.0 && cl.a>0.0)
    col+=lunarCloud(rd)*cl.a*(1.0-0.94*cl.a);

  col += vec3(0.55, 0.6, 0.8) * uFlash * 0.1 * exp(-abs(az - uFlashAz) * 2.0) * smoothstep(-0.1, 0.3, hh);

  if (uBolt > 0.001 && hh < 0.32 && hh > -0.12) {
    float bx = uFlashAz + (noise1(hh * 18.0 + uBoltSeed) - 0.5) * 0.07 + (noise1(hh * 55.0 + uBoltSeed * 1.7) - 0.5) * 0.025;
    float dx = abs(az - bx) / (uHfov / uRes.x);
    float fadeTop = 1.0 - smoothstep(0.24, 0.32, hh);
    col += vec3(0.8, 0.85, 1.0) * (exp(-dx * dx * 0.5) * 6.0 + exp(-dx * 0.25) * 0.25) * uBolt * fadeTop;
  }

  vec3 cityLight=skyglow(rd,cl.a);
  col+=cityLight;
  hz+=cityLight;
  if(uPhysical>.5){
    if(uScenery>.5&&hh<.36+pxh)col=naturalLand(col,hz,rd,hh,pxh);
  }else{
  float cf = uFront;
  if (uScenery > 0.5 && hh < 0.16 + pxh) {
    float angle = azB + uFraming.x;
    vec2 land = 3.2 * vec2(sin(angle),cos(angle));
    float c0 = crest0(land + uPar.x * 0.025);
    col = mix(col, ridgeColor(c0, hh, 0.6, hz, rd, pxh), 1.0 - smoothstep(c0 - pxh, c0 + pxh, hh));
    float c1 = crest1(land + uPar.x * 0.04);
    col = mix(col, ridgeColor(c1, hh, 0.4, hz, rd, pxh), 1.0 - smoothstep(c1 - pxh, c1 + pxh, hh));
    float c2 = crest2(land + uPar.x * 0.06);
    if(uPhysical>0.5 && hh<.06) c2+=treeline(angle,land,pxh);
    col = mix(col, ridgeColor(c2, hh, 0.2, hz, rd, pxh), 1.0 - smoothstep(c2 - pxh, c2 + pxh, hh));
    cf = crestFront(land + uPar.x * 0.09);
  }
  if (uScenery > 0.5 && hh < 0.16 + pxh) {
    // Foreground meadow silhouette with directional solar rim lighting along the crest.
    vec3 g = mix(uRidge * 0.72, hz, 0.08 + uFog * 0.3 + uRain * 0.08);
    if(uPhysical>0.5 && hh<cf+pxh){
      vec2 ground=worldXZ(rd.xz)/max(.025,-hh);
      float grass=noise3(vec3(ground*2.0,3.0))+.38*noise3(vec3(ground*11.0,9.0));
      g*=mix(vec3(.65,.82,.46)*(.58+grass*.53),vec3(1.2),uSnow);
    }
    g *= 0.8 + 0.2 * smoothstep(uHMin, cf, hh);
    vec2 ga = safeNorm2(rd.xz);
    vec2 gb = safeNorm2(uSunDir.xz);
    float gs = clamp(dot(ga, gb), 0.0, 1.0);
    float gs2 = gs * gs;
    float rim = (1.0 - smoothstep(0.0, pxh * 2.5, cf - hh)) * (gs2 * gs2) * (uSunset * 0.9 + 0.25 * uSunVis);
    g += uGlow * rim * 0.5 + hz * (1.0 - smoothstep(0.0, pxh * 1.5, cf - hh)) * 0.12;
    col = mix(col, g, 1.0 - smoothstep(cf - pxh * 0.75, cf + pxh * 0.75, hh));
  }

  }

  vec3 fogc = mix(hz, vec3(dot(hz, vec3(0.3, 0.55, 0.15))), 0.4) * 1.08 + uAmbTop * 0.1;
  if (uFog > 0.001) {
    float fn = noise3(vec3(azB * 2.5 + uTime * 0.015, hh * 9.0, uTime * 0.01));
    if(uPhysical>0.5){
      vec2 bankPos=worldXZ(vec2(sin(az),cos(az)))*3.0+uWind*.25;
      fn=noise3(vec3(bankPos,hh*15.0+uTime*.008));
    }
    float fb = uFog * exp(-max(hh + 0.02, 0.0) * 6.0) * (0.65 + 0.35 * fn);
    col = mix(col, fogc, clamp(fb, 0.0, 0.95));
    float pathKm=.09/(.04+max(0.0,hh));
    float veil=1.0-exp(-uExtinction*pathKm*(.65+.5*fn));
    col = mix(col, fogc, mix(uFog*.25,veil*smoothstep(-.14,.0,hh),uPhysical));
  }
  col = mix(col, hz * 0.9, uRain * 0.25 * exp(-max(hh, 0.0) * 5.0));
  if (uHaze > 0.001) col = mix(col, uHorizon * 1.05, uHaze * 0.3);

  vec2 sp = vec2(gl_FragCoord.x / uRes.y, uv.y);
  // Rozmiar cząstek w pikselach CSS, z dolną granicą próbkowania.
  float px = mix(1.0/uRes.y,max(.52/uRes.y,1.0/uCssHeight),uPhysical);
  if (uRain > 0.01) {
    float r = rainLayer(sp, 13.0, 2.1, uRain, px, 0.0, 1.6) * 0.6
            + rainLayer(sp, 23.0, 2.7, uRain, px, 1.7, 1.2) * 0.42
            + rainLayer(sp, 38.0, 3.3, uRain, px, 3.3, 1.0) * 0.3;
    vec3 rc = mix(uHorizon, vec3(0.9), 0.55) * 0.8 + uAmbTop + vec3(0.6, 0.65, 0.8) * uFlash * 0.5;
    if(uPhysical>0.5){
      float sheet=noise3(vec3(worldXZ(rd.xz)*4.0+uWind,hh*2.0+uTime*.15));
      r*=.58+.65*sheet;
      rc*=.35+.65*(1.0-uNight)+.55*uFlash;
    }
    col = mix(col, rc, clamp(r, 0.0, 1.0) * 0.55);
  }
  if (uSnow > 0.01) {
    float s = flakeLayer(sp, 6.0, 1.6, uSnow * 0.55, px, 0.0, 3.4, 0.16)
            + flakeLayer(sp, 10.0, 1.8, uSnow * 0.6, px, 2.1, 2.4, 0.14) * 0.8
            + flakeLayer(sp, 16.0, 2.0, uSnow * 0.65, px, 4.7, 1.7, 0.12) * 0.6;
    vec3 sc = clamp(uAmbTop * 2.5 + uLightCol * 0.4, vec3(0.16), vec3(1.0));
    col = mix(col, sc, clamp(s, 0.0, 1.0) * 0.9);
  }
  if (uHail > 0.01) {
    float g = flakeLayer(sp, 9.0, 9.0, uHail * 0.45, px, 8.0, 2.8, 0.02)
            + flakeLayer(sp, 15.0, 11.0, uHail * 0.5, px, 9.5, 2.0, 0.02) * 0.7;
    vec3 gc = clamp(uAmbTop * 2.8 + uLightCol * 0.5, vec3(0.2), vec3(1.0));
    col = mix(col, gc, clamp(g, 0.0, 1.0) * 0.85);
  }

  // Exposure, soft highlight roll-off, gamma encoding, and 8-bit dithering to reduce banding.
  col *= uExposure;
  col = softClip(max(col, vec3(0.0)));
  col = pow(col, vec3(1.0 / 2.2));
  col += (hash12(gl_FragCoord.xy + fract(uTime) * 17.0) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

