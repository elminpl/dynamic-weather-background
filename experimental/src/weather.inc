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
// Maps timestamp, coordinates, and weather state into linear-space uniform targets
// consumed by the WebGL sky shader.

// Baseline visual profile per Home Assistant weather condition.
// cover: fractional cloud coverage [0, 1]; dark: storm optical darkening [0, 1];
// remaining fields encode normalized effect intensities [0, 1].
var CONDITION_LOOK = {
  sunny: { cover: 0 },
  sunshower: { cover: .43, rain: .42 },
  cirrostratus: { cover: .29 },
  "clear-night": { cover: 0 },
  partlycloudy: { cover: 0.47 },
  cloudy: { cover: 0.9, dark: 0.25 },
  fog: { cover: 0.6, dark: 0.1, fog: 1 },
  rainy: { cover: 0.93, dark: 0.45, rain: 0.55 },
  pouring: { cover: 1, dark: 0.75, rain: 1 },
  lightning: { cover: 0.92, dark: 0.7, lightning: 1 },
  "lightning-rainy": { cover: 1, dark: 0.8, rain: 0.8, lightning: 1 },
  snowy: { cover: 0.93, dark: 0.2, snow: 0.75 },
  "snowy-rainy": { cover: 0.93, dark: 0.4, rain: 0.4, snow: 0.45 },
  hail: { cover: 0.96, dark: 0.6, hail: 0.85, rain: 0.3 },
  windy: { cover: 0.32, wind: 1 },
  "windy-variant": { cover: 0.66, dark: 0.15, wind: 1 },
  exceptional: { cover: 0.75, dark: 0.5, haze: 1 },
};

function conditionLook(cond) {
  var base = { cover: 0.4, dark: 0, rain: 0, snow: 0, hail: 0, fog: 0, lightning: 0, wind: 0, haze: 0 };
  var look = CONDITION_LOOK[cond] || {};
  for (var k in look) base[k] = look[k];
  return base;
}

// Solar-altitude palette keyframes in degrees, authored in sRGB and converted to linear space:
// [altDeg, zenith, horizon, sunGlow, directLight, glowStrength, lightStrength, sunsetBand]
var SKY_KEYS = [
  [-90, "#03050b", "#0c1324", "#000000", "#000000", 0, 0, 0],
  [-18, "#050915", "#111a31", "#000000", "#000000", 0, 0, 0],
  [-12, "#08112b", "#172042", "#241a3e", "#000000", 0.35, 0, 0.3],
  [-8, "#0f1a40", "#34345e", "#5c3159", "#000000", 0.6, 0, 0.7],
  [-4, "#182a5c", "#74506f", "#b5525a", "#c0402a", 0.85, 0.14, 1],
  [-1, "#22397a", "#c97564", "#ff6a3d", "#ff4d1f", 1, 0.55, 1],
  [2, "#2c4d95", "#eea079", "#ff8a4c", "#ff7a3a", 1, 0.9, 1],
  [6, "#3462ad", "#f1c39c", "#ffae6c", "#ffad6a", 0.8, 1.15, 0.75],
  [12, "#3a72c3", "#d4dfeb", "#ffd9a8", "#ffe1bd", 0.55, 1.35, 0.3],
  [25, "#2f71cf", "#b0d0ee", "#fff1dc", "#fff3e6", 0.4, 1.5, 0.05],
  [45, "#2a69ca", "#a2c7ee", "#ffffff", "#ffffff", 0.3, 1.55, 0],
  [90, "#2565c4", "#9dc4ed", "#ffffff", "#ffffff", 0.3, 1.6, 0],
].map(function (k) {
  return { alt: k[0], zenith: hexLin(k[1]), horizon: hexLin(k[2]), glow: hexLin(k[3]), light: hexLin(k[4]), glowK: k[5], lightK: k[6], sunsetK: k[7] };
});

var GREY_DAY_Z = hexLin("#7f8996");
var GREY_DAY_H = hexLin("#aab2bc");
var GREY_NIGHT_Z = hexLin("#0b0e14");
var GREY_NIGHT_H = hexLin("#151920");
var RIDGE_DAY = hexLin("#46566b");
var RIDGE_NIGHT = hexLin("#030407");
var SNOW_DAY = hexLin("#c9d3de");
var SNOW_NIGHT = hexLin("#1d2330");
var DUST = hexLin("#b0844f");
var MOONLIGHT = [0.62, 0.7, 0.9];

function v3mix(a, b, k) {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
function v3scale(a, s) {
  return [a[0] * s, a[1] * s, a[2] * s];
}
function v3add(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function v3norm(a) {
  var l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
function v3lum(a) {
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function paletteAt(altDeg) {
  var i = 0;
  while (i < SKY_KEYS.length - 2 && SKY_KEYS[i + 1].alt < altDeg) i++;
  var a = SKY_KEYS[i];
  var b = SKY_KEYS[i + 1];
  var k = clamp((altDeg - a.alt) / (b.alt - a.alt), 0, 1);
  k = k * k * (3 - 2 * k);
  return {
    zenith: v3mix(a.zenith, b.zenith, k),
    horizon: v3mix(a.horizon, b.horizon, k),
    glow: v3mix(a.glow, b.glow, k),
    light: v3mix(a.light, b.light, k),
    glowK: lerp(a.glowK, b.glowK, k),
    lightK: lerp(a.lightK, b.lightK, k),
    sunsetK: lerp(a.sunsetK, b.sunsetK, k),
  };
}

// Computes camera framing oriented toward the equator (south in the northern hemisphere).
// Compresses azimuth so sunrise and sunset remain inside the viewport margins, and
// compresses elevation so solar noon stays visible within the card aspect ratio.
function viewFrame(ms, lat, hfov) {
  var yaw = lat >= 0 ? Math.PI : 0;
  var dec = sunCoords(astroDays(ms)).dec;
  var phi = lat * RAD;
  var x = Math.sin(dec) / Math.max(Math.cos(phi), 0.01);
  var riseAz = Math.acos(clamp(x, -1, 1));
  var dev = clamp(Math.abs(wrapPi(riseAz - yaw)), 35 * RAD, 170 * RAD);
  var kAz = clamp((hfov * 0.5 * 0.84) / dev, 0.3, 1.25);
  var noon = Math.PI / 2 - Math.abs(phi - dec);
  var kEl = noon > 0 ? Math.min(1, (25 * RAD) / noon) : 1;
  return { yaw: yaw, kAz: kAz, kEl: kEl };
}

function viewDir(az, alt, frame) {
  var rel = wrapPi(az - frame.yaw) * frame.kAz;
  var el = alt > 0 ? alt * frame.kEl : alt;
  var ce = Math.cos(el);
  return [Math.sin(rel) * ce, Math.sin(el), Math.cos(rel) * ce];
}

// Builds the shader target state for a timestamp and forecast sample.
// Input: { t, lat, lon, hfov, cond, cloud (0..100), precip (mm/h), windMs, bearing, tempC }
function buildSkyTarget(o) {
  var frame = viewFrame(o.t, o.lat, o.hfov);
  if (o.physical) frame.kEl = Math.max(frame.kEl, Math.atan(1.115)/(Math.PI/2));
  if (o.physical && Number.isFinite(o.yaw)) frame = {yaw:o.yaw,kAz:1,kEl:.5};
  var sun = sunPosition(o.t, o.lat, o.lon);
  var lunar = o.physical ? physicalMoon(o.t, o.lat, o.lon, o.observerKm) : null;
  var moon = lunar || moonPosition(o.t, o.lat, o.lon);
  var ill = lunar || moonIllumination(o.t);
  var altDeg = sun.alt / RAD;
  var moonAltDeg = moon.alt / RAD;
  const moonApparentDeg = moonAltDeg + (lunar
    ? lunarRefractionDeg(moonAltDeg, o.pressureRatio, o.refractionTempC) : 0);
  const moonRadius = Math.asin(1737.4 / (lunar ? lunar.range : 384400));
  const discScale = Number.isFinite(o.discScale) ? clamp(o.discScale, 1, 12) : 6;
  var P = paletteAt(altDeg);
  var c = conditionLook(o.cond);

  var wet = c.rain || c.snow || c.hail || c.lightning;
  var cover = c.cover;
  if (o.cloud !== undefined) {
    cover = clamp(0.2 * c.cover + 0.8 * (o.cloud / 100), 0, 1);
    if (wet && (!o.physical || c.lightning)) cover = Math.max(cover, 0.85);
  }
  // Explicit clear conditions take precedence over potentially stale cloud attributes.
  if (o.cond === "sunny" || o.cond === "clear-night") cover = 0;
  var rain = c.rain;
  var snow = c.snow;
  var hail = c.hail;
  if (o.physical && Number.isFinite(o.precip) && o.precip>=0) {
    // Mieszanka zachowuje udział śniegu i gradu. Jawne zero zatrzymuje opad.
    const strength=1-Math.exp(-Math.sqrt(o.precip/4));
    const total=rain+snow+hail;
    rain=total ? strength*rain/total : strength;
    snow=total ? strength*snow/total : 0;
    hail=total ? strength*hail/total : 0;
  } else if (o.precip !== undefined && wet) {
    var k = clamp(0.45 + o.precip / 3, 0.45, 1.25);
    rain = clamp(rain * k * 1.3, 0, 1);
    snow = clamp(snow * k * 1.3, 0, 1);
    hail = clamp(hail * k * 1.3, 0, 1);
  }

  // MOR przy progu kontrastu 5%. Bez pomiaru modelujemy tylko efekt wizualny.
  let extinction=0;
  if(o.physical){
    if(Number.isFinite(o.visibilityKm) && o.visibilityKm>=0){
      extinction=3/Math.max(.05,o.visibilityKm);
      c.fog=1-Math.exp(-.32*extinction);
    }else{
      const damp=o.humidity===undefined?0:smooth(85,100,o.humidity);
      const nearDew=o.spread===undefined?damp:1-smooth(.2,3,o.spread);
      const calm=1-smooth(1,7,o.windMs??3);
      c.fog=Math.max(c.fog,(.12*damp+.34*nearDew*calm)*(.5+.5*cover));
      extinction=1.6*c.fog+.28*rain+.65*snow+.2*hail;
    }
  }
  var dayF = smooth(-8, 8, altDeg);
  var nightF = 1 - dayF;
  var overcast = smooth(0.55, 1, cover) * (0.75 + 0.25 * c.dark);
  var storm = 1 - 0.55 * c.dark;
  var gz = v3scale(v3mix(GREY_NIGHT_Z, GREY_DAY_Z, dayF), storm);
  var gh = v3scale(v3mix(GREY_NIGHT_H, GREY_DAY_H, dayF), storm);
  var zenith = v3mix(P.zenith, gz, overcast);
  var horizon = v3mix(P.horizon, gh, overcast);
  if (c.fog) {
    var l = v3lum(horizon) * 1.15;
    horizon = v3mix(horizon, [l, l, l * 1.03], 0.6 * c.fog);
    zenith = v3mix(zenith, horizon, 0.55 * c.fog);
  }
  if (c.haze) {
    horizon = v3mix(horizon, v3scale(DUST, 0.15 + 0.85 * dayF), 0.55 * c.haze);
    zenith = v3mix(zenith, v3scale(DUST, 0.08 + 0.4 * dayF), 0.35 * c.haze);
  }
  var glow = v3scale(P.glow, P.glowK * (1 - 0.92 * overcast) * (1 - 0.5 * c.fog));

  var sunDir = viewDir(sun.az, sun.alt, frame);
  var moonDir = viewDir(moon.az, lunar ? moonApparentDeg * RAD : moon.alt, frame);

  var sunI = P.lightK;
  var moonI = smooth(-2, 10, moonApparentDeg) * ill.fraction * 0.16 * nightF;
  var sunLight = v3scale(P.light, sunI);
  var moonLight = v3scale(MOONLIGHT, moonI);
  var w = sunI / (sunI + moonI + 1e-4);
  var lightDir = sunI + moonI > 1e-4 ? v3norm(v3mix(moonDir, sunDir, w)) : [0, 1, 0];
  var lightCol = v3scale(v3add(sunLight, moonLight), 1 - 0.6 * c.dark);

  var ambTop = v3add(v3scale(zenith, 0.9), v3scale(horizon, 0.25));
  var ambBot = v3add(v3scale(horizon, 0.5), v3scale(zenith, 0.12));
  ambTop = v3add(ambTop, [0.006, 0.008, 0.016]);
  // Subtle warm bounce on nocturnal overcast clouds to simulate ambient ground light.
  ambBot = v3add(ambBot, v3scale([0.03, 0.022, 0.014], nightF * cover));
  ambTop = v3add(ambTop, v3scale(moonLight, 0.3));
  ambTop = v3scale(ambTop, 1 - 0.45 * c.dark);
  ambBot = v3scale(ambBot, 1 - 0.45 * c.dark);

  var ridge = v3scale(v3mix(RIDGE_NIGHT, RIDGE_DAY, dayF), 1 - 0.35 * c.dark);
  var snowGround = o.physical ? (o.groundSnow??0) : Math.max(c.snow, o.tempC !== undefined && o.tempC < -1 && cover > 0.6 ? 0.4 : 0);
  if (snowGround) ridge = v3mix(ridge, v3mix(SNOW_NIGHT, SNOW_DAY, dayF), 0.65 * snowGround);

  // Phase angle in radians for lunar disc shading; mirrored in the southern hemisphere.
  var phaseAngle = ill.phase * 2 * Math.PI;
  // Bright limb relative to the observer's local vertical, not the compressed sky camera.
  var md = lunar || moonCoords(astroDays(o.t));
  var H = lunar ? lunar.H : siderealTime(astroDays(o.t), -o.lon * RAD) - md.ra;
  var pa = Math.atan2(Math.sin(H), Math.tan(o.lat * RAD) * Math.cos(md.dec) - Math.sin(md.dec) * Math.cos(H));
  var limb = ill.angle - pa;
  var moonLightAngle = Math.atan2(Math.cos(limb), -Math.sin(limb));

  var windMs = (o.windMs || 0) + c.wind * 9;
  var fromWind = (o.bearing ?? 270) * RAD;
  var toward = o.physical ? fromWind + Math.PI : (o.bearing === undefined ? 270 : o.bearing + 180) * RAD;
  var rel = wrapPi(toward - frame.yaw);
  // Enforce a minimum lateral wind component so cloud drift remains visible across
  // the viewport even when wind blows directly toward or away from the camera.
  var side = Math.sin(rel);
  if (!o.physical) side = (side < 0 ? -1 : 1) * Math.max(Math.abs(side), 0.6);
  var ahead = Math.cos(rel);
  var wl = Math.sqrt(side * side + ahead * ahead);
  // Shader dodaje przesunięcie do próbek, więc tekstura płynie w przeciwną stronę.
  var windDir = o.physical ? [Math.sin(fromWind), Math.cos(fromWind)] : [side / wl, ahead / wl];

  return {
    ...starAxes(o.t, o.lat, o.lon, frame),
    sunDir: sunDir,
    moonDir: moonDir,
    lightDir: lightDir,
    lightCol: lightCol,
    sunCol: v3scale(P.light, (1 - 0.3 * c.dark) * (1 - 0.95 * overcast)),
    zenith: zenith,
    horizon: horizon,
    glow: glow,
    ambTop: ambTop,
    ambBot: ambBot,
    ridge: ridge,
    land:landState(o.t,o.lat,o.groundSnow),
    sunset: P.sunsetK * (1 - 0.7 * overcast),
    sunVis: smooth(-2, 0.5, altDeg),
    moonVis: smooth(-1, 3, moonApparentDeg),
    moonApparentDeg,
    moonRadius,
    discScale,
    moonDaylight: smooth(-12, 12, altDeg),
    physical: o.physical ? 1 : 0,
    pressureRatio: clamp(o.pressureRatio ?? 1,0.65,1.15),
    aerosol: clamp(o.aerosol ?? 1.2,0.3,5),
    observerKm: clamp(o.observerKm ?? 0,0,4),
    moonPhase: phaseAngle,
    moonLightAngle: moonLightAngle,
    moonPole: lunar ? wrapPi(lunar.poleAngle - pa) : 0,
    moonLon: lunar ? lunar.librationLon : 0,
    moonLat: lunar ? lunar.librationLat : 0,
    moonFrac: ill.fraction,
    moonAzDeg: moon.az / RAD,
    moonAltDeg,
    moonDistanceKm: lunar ? lunar.dist : md.dist,
    night: smooth(-4, -13, altDeg) * (1 - 0.8 * c.fog),
    cover: cover,
    dark: c.dark,
    rain: rain,
    snow: snow,
    hail: hail,
    fog: c.fog, extinction,
    city: o.physical ? clamp(o.city ?? .65,0,1) : 0,
    ice: !o.physical ? 0 : o.cond==='cirrostratus' ? 1 :
      .32*smooth(.12,.38,cover)*(1-smooth(.5,.78,cover))*(1-rain)*(1-snow),
    haze: c.haze,
    lightning: c.lightning,
    exposure: 1 + 0.7 * nightF,
    windDir: windDir,
    windSpeed: o.physical ? Math.min(20,Math.max(0,o.windMs ?? (c.wind ? 9 : 3))) * .022 : 0.05 + Math.min(windMs, 20) * 0.014,
    slant: -Math.sin(rel) * Math.min(windMs / 14, 1) * 0.35,
    altDeg: altDeg,
  };
}

// Target keys interpolated per frame by the card renderer.
var SKY_VEC3 = ["east", "north", "up", "land", "framing", "sunDir", "moonDir", "lightDir", "lightCol", "sunCol", "zenith", "horizon", "glow", "ambTop", "ambBot", "ridge"];
var SKY_FLOAT = ["sunset", "sunVis", "moonVis", "moonRadius", "moonPole", "moonLon", "moonLat", "discScale", "moonFrac", "moonDaylight", "physical", "pressureRatio", "aerosol", "observerKm", "night", "cover", "dark", "rain", "snow", "hail", "fog", "ice", "city", "extinction", "haze", "exposure"];


// Jeden impuls bez stroboskopu. Kanał pozostaje w miejscu podczas obrotu kamery.
function stormPulse(card, frame, hfov, enabled) {
  const off = {flash:0, flashAz:0, bolt:0, boltSeed:0};
  if (!enabled) {
    card.strike = null;
    return off;
  }
  const t = card.t, yaw = frame.framing[0];
  if (!card.strike) card.strike = {next:t+1.2};
  if (t >= card.strike.next) {
    card.strike = {start:t, next:t+6+Math.random()*7,
      az:yaw+(Math.random()-.5)*hfov*.68, seed:Math.random()*96};
  }
  const s = card.strike;
  if (s.start === undefined || t-s.start >= .65) return off;
  const age = t-s.start;
  return {flash:.42*Math.exp(-age*5), flashAz:wrapPi(s.az-yaw),
    bolt:Math.exp(-age*12), boltSeed:s.seed};
}
