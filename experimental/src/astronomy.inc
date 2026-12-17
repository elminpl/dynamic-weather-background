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
// Low-precision solar and lunar ephemeris (accurate to a few arcminutes), based on
// Jean Meeus / Astronomy Answers formulas. Uses plain function declarations so unit
// tests can evaluate this file directly in a vm context.

var RAD = Math.PI / 180;
var OBLIQUITY = RAD * 23.4397;

// Julian days elapsed since the J2000.0 epoch (2000-01-01T12:00:00Z).
function astroDays(ms) {
  return ms / 86400000 - 10957.5;
}

function rightAscension(l, b) {
  return Math.atan2(Math.sin(l) * Math.cos(OBLIQUITY) - Math.tan(b) * Math.sin(OBLIQUITY), Math.cos(l));
}

function declination(l, b) {
  return Math.asin(Math.sin(b) * Math.cos(OBLIQUITY) + Math.cos(b) * Math.sin(OBLIQUITY) * Math.sin(l));
}

function siderealTime(d, lw) {
  return RAD * (280.16 + 360.9856235 * d) - lw;
}

function wrapPi(a) {
  a = (a + Math.PI) % (2 * Math.PI);
  if (a < 0) a += 2 * Math.PI;
  return a - Math.PI;
}

function sunCoords(d) {
  var M = RAD * (357.5291 + 0.98560028 * d);
  var C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  var L = M + C + RAD * 102.9372 + Math.PI;
  return { dec: declination(L, 0), ra: rightAscension(L, 0) };
}

function moonCoords(d) {
  var L = RAD * (218.316 + 13.176396 * d);
  var M = RAD * (134.963 + 13.064993 * d);
  var F = RAD * (93.272 + 13.22935 * d);
  var l = L + RAD * 6.289 * Math.sin(M);
  var b = RAD * 5.128 * Math.sin(F);
  return { ra: rightAscension(l, b), dec: declination(l, b), dist: 385001 - 20905 * Math.cos(M) };
}

// Convert equatorial coordinates (RA, Dec) to local horizon coordinates
// (altitude and clockwise azimuth from north), in radians.
function horizontalPosition(d, lat, lon, ra, dec) {
  var phi = RAD * lat;
  var H = siderealTime(d, RAD * -lon) - ra;
  var alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  var azSouth = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
  var az = azSouth + Math.PI;
  return { alt: alt, az: az - 2 * Math.PI * Math.floor(az / (2 * Math.PI)) };
}

function sunPosition(ms, lat, lon) {
  var d = astroDays(ms);
  var c = sunCoords(d);
  var p = horizontalPosition(d, lat, lon, c.ra, c.dec);
  p.dec = c.dec;
  return p;
}

function moonPosition(ms, lat, lon) {
  var d = astroDays(ms);
  var c = moonCoords(d);
  return horizontalPosition(d, lat, lon, c.ra, c.dec);
}

// Lunar illumination fraction [0, 1] and cycle phase [0, 1):
// 0 = new moon, 0.25 = first quarter, 0.5 = full moon, 0.75 = last quarter.
function moonIllumination(ms) {
  var d = astroDays(ms);
  var s = sunCoords(d);
  var m = moonCoords(d);
  var sdist = 149598000;
  var phi = Math.acos(clamp(
    Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra), -1, 1
  ));
  var inc = Math.atan2(sdist * Math.sin(phi), m.dist - sdist * Math.cos(phi));
  var angle = Math.atan2(
    Math.cos(s.dec) * Math.sin(s.ra - m.ra),
    Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra)
  );
  return {
    fraction: (1 + Math.cos(inc)) / 2,
    angle: angle,
    phase: 0.5 + (0.5 * inc * (angle < 0 ? -1 : 1)) / Math.PI,
  };
}

// Apparent horizon threshold accounting for solar semidiameter and atmospheric refraction (-0.833 deg).
var SUN_HORIZON = RAD * -0.833;

// Finds sunrise and sunset crossings in [fromMs, toMs] as [{ t, type: "rise" | "set" }].
// Coarse 10-minute sampling with 12-iteration bisection handles polar day and night safely.

function sunEvents(fromMs, toMs, lat, lon) {
  var out = [];
  var step = 600000;
  var prevT = fromMs;
  var prevUp = sunPosition(prevT, lat, lon).alt > SUN_HORIZON;
  for (var t = fromMs + step; t <= toMs + step; t += step) {
    var up = sunPosition(t, lat, lon).alt > SUN_HORIZON;
    if (up !== prevUp) {
      var a = prevT;
      var b = t;
      for (var i = 0; i < 12; i++) {
        var mid = (a + b) / 2;
        if (sunPosition(mid, lat, lon).alt > SUN_HORIZON === prevUp) a = mid;
        else b = mid;
      }
      var when = Math.round((a + b) / 2);
      if (when >= fromMs && when <= toMs) out.push({ t: when, type: up ? "rise" : "set" });
    }
    prevT = t;
    prevUp = up;
  }
  return out;
}

function isSunUp(ms, lat, lon) {
  return sunPosition(ms, lat, lon).alt > SUN_HORIZON;
}

// Returns continuous nighttime spans [[startMs, endMs], ...] within [fromMs, toMs] for graph shading.
function nightIntervals(fromMs, toMs, lat, lon) {
  var events = sunEvents(fromMs, toMs, lat, lon);
  var out = [];
  var start = isSunUp(fromMs, lat, lon) ? null : fromMs;
  for (var i = 0; i < events.length; i++) {
    var e = events[i];
    if (e.type === "set") start = e.t;
    else if (start !== null) {
      out.push([start, e.t]);
      start = null;
    }
  }
  if (start !== null) out.push([start, toMs]);
  return out;
}

// Doba obserwatora może mieć inną długość niż 24 godziny.
function skyClock(timeZone) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: timeZone || undefined, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  const parts = t => Object.fromEntries(fmt.formatToParts(t).map(p => [p.type, p.value]));
  function wall(t) {
    const p = parts(t);
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  }
  return {
    date(t) {
      const p = parts(t);
      return p.year + '-' + p.month + '-' + p.day;
    },
    local(date, hour) {
      const wanted = Date.parse(date + 'T' + hour + ':00Z');
      if (!Number.isFinite(wanted)) throw new RangeError('Nieprawidłowa data lub godzina');
      // Oba przesunięcia strefy po stronach zmiany czasu.
      const candidates = [-86400000, 0, 86400000].map(delta => {
        const sample = wanted + delta;
        return wanted - (wall(sample) - sample);
      }).sort((a, b) => a - b);
      // Jesienią wcześniejsze wystąpienie, wiosną przesunięcie o długość luki.
      return candidates.find(t => wall(t) === wanted) ?? candidates.at(-1);
    }
  };
}

// Skrócone szeregi okresowe wg J. Meeusa, Astronomical Algorithms, rozdz. 47.
// Argumenty w kolejności D, M, M', F. Długość i szerokość w mikrostopniach,
// poprawka promienia w metrach. Pominięto mniejsze wyrazy i nutację.
const lunarOrbitTerms = [
  [0,0,1,0,6288774,-20905355], [2,0,-1,0,1274027,-3699111],
  [2,0,0,0,658314,-2955968], [0,0,2,0,213618,-569925],
  [0,1,0,0,-185116,48888], [0,0,0,2,-114332,-3149],
  [2,0,-2,0,58793,246158], [2,-1,-1,0,57066,-152138],
  [2,0,1,0,53322,-170733], [2,-1,0,0,45758,-204586],
  [0,1,-1,0,-40923,-129620], [1,0,0,0,-34720,108743],
  [0,1,1,0,-30383,104755], [2,0,0,-2,15327,10321],
  [0,0,1,2,-12528,0], [0,0,1,-2,10980,79661],
  [4,0,-1,0,10675,-34782], [0,0,3,0,10034,-23210],
  [4,0,-2,0,8548,-21636], [2,1,-1,0,-7888,24208],
  [2,1,0,0,-6766,30824], [1,0,-1,0,-5163,-8379],
  [1,1,0,0,4987,-16675], [2,-1,1,0,4036,-12831],
  [2,0,2,0,3994,-10445], [4,0,0,0,3861,-11650],
  [2,0,-3,0,3665,14403], [0,1,-2,0,-2689,-7003],
  [2,0,-1,2,-2602,0], [2,-1,-2,0,2390,10056]
];
const lunarLatitudeTerms = [
  [0,0,0,1,5128122], [0,0,1,1,280602], [0,0,1,-1,277693],
  [2,0,0,-1,173237], [2,0,-1,1,55413], [2,0,-1,-1,46271],
  [2,0,0,1,32573], [0,0,2,1,17198], [2,0,1,-1,9266],
  [0,0,2,-1,8822], [2,-1,0,-1,8216], [2,0,-2,-1,4324],
  [2,0,1,1,4200], [2,1,0,-1,-3359], [2,-1,-1,1,2463],
  [2,-1,0,1,2211], [2,-1,-1,-1,2065], [0,1,-1,-1,-1870]
];

function physicalMoon(ms, lat, lon, km = 0) {
  const d = astroDays(ms);
  const t = (d + 69.184 / 86400) / 36525; // TT−UTC przyjęte dla współczesnych dat
  const L = RAD * (218.3164477 + 481267.88123421*t - .0015786*t*t);
  const D = RAD * (297.8501921 + 445267.1114034*t - .0018819*t*t);
  const M = RAD * (357.5291092 + 35999.0502909*t - .0001536*t*t);
  const P = RAD * (134.9633964 + 477198.8675055*t + .0087414*t*t);
  const F = RAD * (93.272095 + 483202.0175233*t - .0036539*t*t);
  const E = 1 - .002516*t - .0000074*t*t;
  const A = RAD * (119.75 + 131.849*t);
  let dl = 3958*Math.sin(A) + 1962*Math.sin(L-F) + 318*Math.sin(RAD*(53.09+479264.29*t));
  let db = -2235*Math.sin(L) + 382*Math.sin(RAD*(313.45+481266.484*t));
  let dist = 385000.56;
  for (const [i,j,k,n,l,r] of lunarOrbitTerms) {
    const arg = i*D+j*M+k*P+n*F;
    const weight = E ** Math.abs(j);
    dl += weight*l*Math.sin(arg);
    dist += weight*r*Math.cos(arg)/1000;
  }
  for (const [i,j,k,n,b] of lunarLatitudeTerms) {
    db += E ** Math.abs(j)*b*Math.sin(i*D+j*M+k*P+n*F);
  }
  const lambda = L + RAD*dl/1e6;
  const beta = RAD*db/1e6;
  const eps = RAD*(23.439291 - .0130042*t);
  const x = Math.cos(beta)*Math.cos(lambda);
  const y = Math.cos(beta)*Math.sin(lambda)*Math.cos(eps) - Math.sin(beta)*Math.sin(eps);
  const z = Math.cos(beta)*Math.sin(lambda)*Math.sin(eps) + Math.sin(beta)*Math.cos(eps);

  // Pozycja obserwatora na elipsoidzie WGS84 w układzie równikowym.
  const phi = RAD*lat;
  const theta = RAD*(280.46061837 + 360.98564736629*d + .000387933*t*t + lon);
  const e2 = .00669437999;
  const N = 6378.137 / Math.sqrt(1-e2*Math.sin(phi)**2);
  const rho = (N+km)*Math.cos(phi);
  const X = dist*x - rho*Math.cos(theta);
  const Y = dist*y - rho*Math.sin(theta);
  const Z = dist*z - (N*(1-e2)+km)*Math.sin(phi);
  const range = Math.hypot(X,Y,Z);
  const ra = Math.atan2(Y,X);
  const dec = Math.asin(Z/range);
  const H = theta-ra;
  const east = -Math.cos(dec)*Math.sin(H);
  const north = Math.sin(dec)*Math.cos(phi)-Math.cos(dec)*Math.cos(H)*Math.sin(phi);
  const up = Math.sin(dec)*Math.sin(phi)+Math.cos(dec)*Math.cos(H)*Math.cos(phi);

  const sun = RAD*(280.46646+36000.76983*t+.0003032*t*t+
    (1.914602-.004817*t)*Math.sin(M)+.019993*Math.sin(2*M)+.000289*Math.sin(3*M));
  const elong = Math.acos(clamp(Math.cos(beta)*Math.cos(lambda-sun), -1, 1));
  const au = 149597870.7*(1.00014-.01671*Math.cos(M)-.00014*Math.cos(2*M));
  const inc = Math.atan2(au*Math.sin(elong), dist-au*Math.cos(elong));
  const delta = Math.atan2(Math.cos(eps)*Math.sin(sun),Math.cos(sun))-ra;
  const sd = Math.asin(Math.sin(eps)*Math.sin(sun));

  // Libracja optyczna (Meeus, rozdz. 53) dla kierunku topocentrycznego.
  const node = RAD*(125.0445479 - 1934.1362891*t + .0020754*t*t);
  const tilt = RAD*1.54242;
  const ey = Y*Math.cos(eps) + Z*Math.sin(eps);
  const ez = Z*Math.cos(eps) - Y*Math.sin(eps);
  const along = X*Math.cos(node) + ey*Math.sin(node);
  const across = ey*Math.cos(node) - X*Math.sin(node);
  const librationLon = wrapPi(Math.atan2(across*Math.cos(tilt)-ez*Math.sin(tilt), along)-F);
  const librationLat = Math.asin(clamp(-(across*Math.sin(tilt)+ez*Math.cos(tilt))/range,-1,1));

  // Rzut osi północnej Księżyca na lokalny wschód i północ niebieską.
  const px = -Math.sin(tilt)*Math.sin(node);
  const py = Math.sin(tilt)*Math.cos(node)*Math.cos(eps)-Math.cos(tilt)*Math.sin(eps);
  const pz = Math.sin(tilt)*Math.cos(node)*Math.sin(eps)+Math.cos(tilt)*Math.cos(eps);
  const poleAngle = Math.atan2(py*Math.cos(ra)-px*Math.sin(ra),
    pz*Math.cos(dec)-(px*Math.cos(ra)+py*Math.sin(ra))*Math.sin(dec));
  return {
    alt: Math.atan2(up, Math.hypot(east,north)),
    az: (Math.atan2(east,north)+2*Math.PI)%(2*Math.PI),
    dist, range, dec, H, librationLon, librationLat, poleAngle,
    fraction: (1+Math.cos(inc))/2,
    phase: .5 - Math.sign(Math.sin(lambda-sun))*inc/(2*Math.PI),
    angle: Math.atan2(Math.cos(sd)*Math.sin(delta),
      Math.sin(sd)*Math.cos(dec)-Math.cos(sd)*Math.sin(dec)*Math.cos(delta))
  };
}

// Sæmundsson: wysokość geometryczna w stopniach, wynik w stopniach.
// Poniżej zakresu wzoru wygaszamy poprawkę bez osobliwości pod horyzontem.
function lunarRefractionDeg(alt, pressureRatio = 1, temperatureC = 10) {
  if (alt <= -2 || alt >= 90) return 0;
  const h = Math.max(-1, alt);
  const t = Number.isFinite(temperatureC) && temperatureC >= -90 && temperatureC <= 60
    ? temperatureC : 10;
  const ratio = Number.isFinite(pressureRatio) ? clamp(pressureRatio, 0, 1.15) : 1;
  const arcmin = 1.02 / Math.tan(RAD * (h + 10.3 / (h + 5.11)));
  return Math.max(0, arcmin) / 60 * ratio * 283 / (273 + t) * smooth(-2, -1, alt);
}
