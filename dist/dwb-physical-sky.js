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
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (e0, e1, x) => {
const k = clamp((x - e0) / (e1 - e0), 0, 1);
return k * k * (3 - 2 * k);
};

const num = (v) => {
if (v === null || v === undefined || v === "") return undefined;
const n = Number(v);
return Number.isFinite(n) ? n : undefined;
};


function windToMs(value, unit) {
if (value === undefined) return undefined;
switch (String(unit || "km/h").toLowerCase()) {
case "m/s":
return value;
case "mph":
return value * 0.44704;
case "kn":
case "kt":
case "knots":
return value * 0.514444;
case "ft/s":
return value * 0.3048;
case "mm/s":
return value / 1000;
default:
return value / 3.6;
}
}

const isFahrenheit = (unit) => /F/i.test(String(unit || ""));
const toCelsius = (v, unit) => (v === undefined ? undefined : isFahrenheit(unit) ? ((v - 32) * 5) / 9 : v);

const CARDINALS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

function bearingDeg(b) {
const n = num(b);
if (n !== undefined) return ((n % 360) + 360) % 360;
if (typeof b === "string") {
const i = CARDINALS.indexOf(b.trim().toUpperCase());
if (i >= 0) return i * 22.5;
}
return undefined;
}

const srgbToLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

function hexLin(hex) {
const v = parseInt(hex.slice(1), 16);
return [srgbToLin(((v >> 16) & 255) / 255), srgbToLin(((v >> 8) & 255) / 255), srgbToLin((v & 255) / 255)];
}

function mulberry32(seed) {
let a = seed >>> 0;
return () => {
a = (a + 0x6d2b79f5) >>> 0;
let x = a;
x = Math.imul(x ^ (x >>> 15), x | 1);
x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
}


function labObservations(h,config,a){
function convert(value,unit,units){
if(typeof value!=='number' && !(typeof value==='string' && value.trim())) return;
const v=num(value), factor=units[String(unit).trim().toLowerCase()];
if(v>=0 && Number.isFinite(factor)) return v*factor;
}
const vis=h.states[config.visibility_entity], rate=h.states[config.precipitation_rate_entity];
const distance={km:1,m:.001,mi:1.609344,ft:.0003048};
const rates={'mm/h':1,'mm/hr':1,'in/h':25.4,'in/hr':25.4,'cm/h':10};
const visibilityKm=convert(vis?.state,vis?.attributes?.unit_of_measurement,distance)
?? convert(a.visibility,a.visibility_unit,distance);
const precip=convert(rate?.state,rate?.attributes?.unit_of_measurement,rates)
?? convert(a.precipitation_rate,a.precipitation_rate_unit??a.precipitation_unit,rates)
?? convert(a.precipitation,a.precipitation_unit,rates);
const temp=num(a.temperature), dew=num(a.dew_point), humidity=num(a.humidity);
const spread=temp!==undefined && dew!==undefined && ['°F','°C'].includes(a.temperature_unit)
? Math.max(0,temp-dew)*(a.temperature_unit==='°F'?5/9:1) : undefined;
return {visibilityKm,precip,spread,humidity:humidity>=0&&humidity<=100?humidity:undefined};
}

var RAD = Math.PI / 180;
var OBLIQUITY = RAD * 23.4397;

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

var SUN_HORIZON = RAD * -0.833;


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
const candidates = [-86400000, 0, 86400000].map(delta => {
const sample = wanted + delta;
return wanted - (wall(sample) - sample);
}).sort((a, b) => a - b);
return candidates.find(t => wall(t) === wanted) ?? candidates.at(-1);
}
};
}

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

const node = RAD*(125.0445479 - 1934.1362891*t + .0020754*t*t);
const tilt = RAD*1.54242;
const ey = Y*Math.cos(eps) + Z*Math.sin(eps);
const ez = Z*Math.cos(eps) - Y*Math.sin(eps);
const along = X*Math.cos(node) + ey*Math.sin(node);
const across = ey*Math.cos(node) - X*Math.sin(node);
const librationLon = wrapPi(Math.atan2(across*Math.cos(tilt)-ez*Math.sin(tilt), along)-F);
const librationLat = Math.asin(clamp(-(across*Math.sin(tilt)+ez*Math.cos(tilt))/range,-1,1));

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

function lunarRefractionDeg(alt, pressureRatio = 1, temperatureC = 10) {
if (alt <= -2 || alt >= 90) return 0;
const h = Math.max(-1, alt);
const t = Number.isFinite(temperatureC) && temperatureC >= -90 && temperatureC <= 60
? temperatureC : 10;
const ratio = Number.isFinite(pressureRatio) ? clamp(pressureRatio, 0, 1.15) : 1;
const arcmin = 1.02 / Math.tan(RAD * (h + 10.3 / (h + 5.11)));
return Math.max(0, arcmin) / 60 * ratio * 283 / (273 + t) * smooth(-2, -1, alt);
}
/* HYG v4.1, David Nash, https://github.com/astronexus/HYG-Database
Filtered, quantized star data only: https://creativecommons.org/licenses/by-sa/4.0/ */
const starData = atob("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");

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

function starTexture(gl) {
const w=1024, h=w/2, pixels=new Uint8Array(w*h*4);
const nearest = new Float32Array(w*h).fill(Infinity);
const bytes=new DataView(Uint8Array.from(starData,c=>c.charCodeAt(0)).buffer);
for(let i=0;i<bytes.byteLength;i+=5){
const x=bytes.getUint16(i)*w/65536, y=(1+bytes.getInt16(i+2)/32767)*h/2;
const m=bytes.getUint8(i+4), bright=1-(m>>3)/31, red=(m&7)/7;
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
if (o.cond === "sunny" || o.cond === "clear-night") cover = 0;
var rain = c.rain;
var snow = c.snow;
var hail = c.hail;
if (o.physical && Number.isFinite(o.precip) && o.precip>=0) {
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
ambBot = v3add(ambBot, v3scale([0.03, 0.022, 0.014], nightF * cover));
ambTop = v3add(ambTop, v3scale(moonLight, 0.3));
ambTop = v3scale(ambTop, 1 - 0.45 * c.dark);
ambBot = v3scale(ambBot, 1 - 0.45 * c.dark);

var ridge = v3scale(v3mix(RIDGE_NIGHT, RIDGE_DAY, dayF), 1 - 0.35 * c.dark);
var snowGround = Math.max(c.snow, o.tempC !== undefined && o.tempC < -1 && cover > 0.6 ? 0.4 : 0);
if (snowGround) ridge = v3mix(ridge, v3mix(SNOW_NIGHT, SNOW_DAY, dayF), 0.65 * snowGround);

var phaseAngle = ill.phase * 2 * Math.PI;
var md = lunar || moonCoords(astroDays(o.t));
var H = lunar ? lunar.H : siderealTime(astroDays(o.t), -o.lon * RAD) - md.ra;
var pa = Math.atan2(Math.sin(H), Math.tan(o.lat * RAD) * Math.cos(md.dec) - Math.sin(md.dec) * Math.cos(H));
var limb = ill.angle - pa;
var moonLightAngle = Math.atan2(Math.cos(limb), -Math.sin(limb));

var windMs = (o.windMs || 0) + c.wind * 9;
var fromWind = (o.bearing ?? 270) * RAD;
var toward = o.physical ? fromWind + Math.PI : (o.bearing === undefined ? 270 : o.bearing + 180) * RAD;
var rel = wrapPi(toward - frame.yaw);
var side = Math.sin(rel);
if (!o.physical) side = (side < 0 ? -1 : 1) * Math.max(Math.abs(side), 0.6);
var ahead = Math.cos(rel);
var wl = Math.sqrt(side * side + ahead * ahead);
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

var SKY_VEC3 = ["east", "north", "up", "framing", "sunDir", "moonDir", "lightDir", "lightCol", "sunCol", "zenith", "horizon", "glow", "ambTop", "ambBot", "ridge"];
var SKY_FLOAT = ["sunset", "sunVis", "moonVis", "moonRadius", "moonPole", "moonLon", "moonLat", "discScale", "moonFrac", "moonDaylight", "physical", "pressureRatio", "aerosol", "observerKm", "night", "cover", "dark", "rain", "snow", "hail", "fog", "ice", "city", "extinction", "haze", "exposure"];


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
const skyDeflate = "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";
const labGLSL = (await new Response(
  new Blob([Uint8Array.from(atob(skyDeflate), c => c.charCodeAt(0))])
    .stream().pipeThrough(new DecompressionStream("deflate"))
).text()).split("\0");

const SKY_VERT = labGLSL[0];

const SKY_PRECISION = labGLSL[1];

const SKY_COMMON = labGLSL[2];

const SKY_FRAG =
  SKY_PRECISION +
  SKY_COMMON +
  labGLSL[3];


const SKY_VERT3 = labGLSL[4];

const CLOUD_HEAD = labGLSL[5];

const CLOUD_PASS = labGLSL[6];

const NOISE_BAKE = labGLSL[7];


const SKY_BUDGETS=[
  {tier:'lite',pixels:72000,fps:15,scale:.72},
  {tier:'lite',pixels:148000,fps:15},
  {tier:'low',pixels:245000,fps:30},
  {tier:'medium',pixels:480000,fps:30},
  {tier:'high',pixels:950000,fps:60}
];

const DESKTOP_BUDGETS=[
  {tier:'low',pixels:720000,fps:15,cssScale:.72},
  {tier:'medium',pixels:1100000,fps:24,cssScale:.84},
  {tier:'medium',pixels:1650000,fps:30,cssScale:1},
  {tier:'high',pixels:2400000,fps:30,cssScale:1},
  {tier:'high',pixels:2400000,fps:60,cssScale:1}
];

class SkyPacing {
  constructor(mode,touch){
    this.mode=mode;
    this.desktop=mode==='auto'&&!touch;
    this.ceiling=mode==='p30'?2:touch?3:4;
    this.level=mode==='p30'?1:touch?2:3;
    this.hold=0;
    this.reset();
  }
  reset(){
    this.next=0;
    this.start=null;
    this.stats='';this.bad=0;
    this.stable=0;
  }
  get budget(){return (this.desktop?DESKTOP_BUDGETS:SKY_BUDGETS)[this.level]}
  get period(){return 1000/(this.mode==='p30'?15:this.budget.fps)}
  due(now){
    if(now+.5<this.next)return false;
    this.next=this.next && now-this.next<this.period ? this.next+this.period : now+this.period;
    return true;
  }
  sample(now,busy){
    if(this.start===null || now-this.previous>5000){
      this.bad=0;this.start=this.previous=now;this.drawn=busy?null:now;
      this.frames=this.blocked=0;this.gaps=[];
      this.stable=0;
      return;
    }

    this.previous=now;
    if(busy)this.blocked++;
    else {
      this.frames++;
      if(this.drawn!=null)this.gaps.push(now-this.drawn);
      this.drawn=now;
    }
    const elapsed=now-this.start;
    if(elapsed<2000)return;
    const fps=this.frames*1000/elapsed;
    const gaps=this.gaps.sort((a,b)=>a-b);
    const p95=gaps[Math.ceil(gaps.length*.95)-1]||0;
    const late=gaps.filter(ms=>ms>this.period*1.5+.5).length;
    this.stats=this.frames?fps.toFixed(1)+' kl./s · '+Math.round(elapsed/this.frames)+' ms'+(p95?' · P95 '+Math.round(p95)+' ms':''):'GPU zajęte';
    const ratio=fps*this.period/1000;
    const misses=this.blocked/Math.max(1,this.frames+this.blocked);
    const overloaded=ratio<.82 || misses>.18 || (late>=3 && late>gaps.length*.12);
    this.bad=overloaded?this.bad+1:0;
    const smooth=ratio>.94 && misses<.05 && late<=1 && p95<=this.period*1.5+.5;
    this.stable=smooth?this.stable+1:0;
    if(this.bad>=(ratio<.6||misses>.4?1:2) && this.level>0){
      this.bad=0;
      this.level--;this.next=now+this.period;this.drawn=null;
      this.hold=now+30000;
      this.stable=0;
    }else if(this.stable>=6 && now>=this.hold && this.level<this.ceiling){
      this.level++;this.next=now+this.period;this.drawn=null;
      this.stable=0;
    }

    this.start=now;
    this.frames=this.blocked=0;this.gaps=[];
  }
}

const QUALITY = {
  lite: { scale: 0.25, steps: 12, light: 1, fps: 15 },
  low: { scale: 0.34, steps: 16, light: 2, fps: 24 },
  medium: { scale: 0.5, steps: 26, light: 3, fps: 30 },
  high: { scale: 0.72, steps: 40, light: 4, fps: 60 },
  cinema: { scale: 1, steps: 48, light: 5, fps: 30, dpr: 1.5, cloud: 0.75, maxCloudPx: 520000 },
};

const CLOUD_HISTORY = 0.86;

function halton(i, base) {
  let f = 1;
  let r = 0;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

async function decodeLunarAtlas() {
  const bytes = Uint8Array.from(atob("UklGRiI/AABXRUJQVlA4IBY/AABQJAGdASoAAdABPpE+mEglo6KjrPUsWLASCWlotfO7n18dAiwSu56n+k+M7571x/n33f/m9Ze7X8P4Gf13+N//vW5/m9/P7D/aegjiV29YD+7ynefV/+PXlf53qH/6v0hf/Tzh/v3/t9XJAz1pEBmBP+VaLmTUXnImDoHczTMgDsXRXaUOfGkrwiHXv6AoasKzrH0MIvzVTBr0aVQlcaT9fl6nARlEJxwJ0IS6Tp+nxyFtajPjop7UITSTX1KAaNKmdKb8Q2ELwJ19iu4oE7AnHF3Bqcp+alC5QpHGPHav/4SCNoG/PcsNUaCnua7w2gy+1eKWaYQFj+Ruzdrw48n3GV5ci5Nk+xajpS8WsFXpL8gU4OxKRZrjxG90dUy6AErRQqSomfg9fm/N7HqRqA+jEOuV4XmyJNzwohEwK/SOpYtTXX0cMwVWyR26CIjB18gPGV0YMjXjYgxrY+sVEY2TbVNKwBHAseKP0fc2uxkInqgziMHFKkVdh8+WzjgxsITBa37sUULA9pims95Gas+/6ekRrvr9LjDfcPj5EMl0BI9+an1GILbXMj4UKYEz8f6Pdu5Q9EtLwKrx3GOWU4xLk7EP1hX+L895S7mct6Q6hLlC0sWND2wyCqJLbbbdZb+dQxMDrhfOThNvwYxfl9lTsHx97ehf2jGZl8hfbl8I/40fjfSfucu0EJElCPorCVtLNBllSHIzZYAECOnq7SUzmmiulc4o01Nd9+ndJdLc2g9PsM2LWnGFOJYicI8jVrCxvdd4K9Rx7uw4v0Gb50i3L5ZXOfMkNrG4JWWEsmPdqEcKy4XyptB3qiOgsjPLfHtwfrsZBM78DcZbfvdVPPrlraEy+v0jBEh+jc7Gak80sM+f/IMbY2FFWAgwf+snZteUEM4IKMWaeFJTBPG3XflHIpz/SsaKvehOVWVnIn7nl2C8Qte5tRHmpiU/lwSs2UWKxwtNuNJQd7Ku7I6tKQwsInjeeEHyf5SJmRbzupFSBgwJiU3I3+LO93m150bLTIUTwlkxPyVf62cgtQra9blfD79qTE4RUdcc4qLmz/Mu6KteXwnr1FlFuK7l5O0eBXEQHMT3AHnnyyacJfOnVGIYEct1z9v9w+YVl39wboH79t7L8MT4SRlAmkdJ6NeULjFIHETIigwz6w2fKomZd89QC2l36MEgO41HItYpnyiz5OdEA1vgfqnESAXry2gDPm4GtYvxO8u01Xrds20MjWCXPurVSvbdE3MXY4G/XGTjXYepXepbYgAJQb5/8HvMh3gicI1N007OuYJz+jIsnjAWu21/I8OXX1SZ7/zTtJDdsPX8NkocQazayRGJTnSRP+zwGpUjFBeA1OgJCVMH+kwKjFV5qzQgP0G+JdybkLJJa9gizq3+YMntCRrL8UIY1sIdr6yBfXZTjeId0fbnDeveSksUnuiyyaahGqklDkKrk2OAaWj8IsiLR/+lzG+OORddhYvvA/XfhSF1qe/cT5pB1XBtkQDUypQzbcPdAKPZmDiY5hbITxbqBYLwihRf6H3qQOeC0UL7KiCzadPK+wNvxC78Rj17uDPI+5Y4zoqnh4UPG0fkpLkKBQZ73Y61TcEiVDm81mIZ0HK6BoysDg86pp8cQ8s7V+Wlli2FJDNnzel/Ab8fV8qv7VYygRZfB3FJu3jACR61vyeWa4wxX0+lK/LtmENhVx6UNdfNqYraYTx3CNKFPZYRATDEX160OqTC6WycSj1MQe1wkH4JJdkaiOt5K9nFK4demN+ly5kEj8L7lavRe4xqBsMSCnXsbe+TXZn4reSmHpSo8pTPnhHMwSXnO/ARBbBSx0KR1IYMIF2fnWfWQf+Ew6QnnuLTtUAHj0zMOYYSTK4KkyuQP+ZmzzezBd62CamU05GYH4NFcC/pNp9Mw4sx9eD2OnyC6UCmu8WnEYUOxRw7+wS020VPIru+cYFeuJ9GZDgpBg5FnHaI6kN1Gk3lvLN0vgOJP2W3L567r3kOMwYNM5TkFXxi1SqfvRq9WQkN0COyP1evn1p0OkWl3fU7W0MC+tfRcZCP7aZXlklBR8FP+LHJ/ATCZ+yjIj+uja+p9IikqqnRpCdaa4nlrVsCWb1cfQE+tbGfWeiT40mxe58eouOasNu3rNwXegYrClQCkxK1kl4VITYa+ikTroMLv0Z8CAm3BzB2IHMmR2bpt3IyPAhy7hr3QZ3WjVSz26zP6sHuDRaLOt+hRN03KKoVpiAgwK7nxMAjAK7kNf8kTPJUw56fpyz82ncRhRBHXGjbWtE46OuZm+sWF24xy3+R3ySLKv8lqBDjW3TjADnryiWZ4WfkixFxBBhPAHBt4FySOFVz/6bNtDGzh1bfeTteIc3zxYQxFZX9ZUR/bpvM8kbI746rZvw8Pkl4LZDMzxJcTRgWynVAURzSk0mXh8L95gd1115IA3YZU4cR4ox2sFl61xOIwrzgvEdJAgF5fZUqGv1wJc75smgelPr40pBukSHSC1ryAcgPiA8BGhZ6bNlhjF90g+URIt+CaG6AhUQCdr8KAptsZGa/LKQ2lm5VhN9PfWryuu4B0z2scdw0rmRo9dAxsWCW4odCMryXgdwKBdaCJe6XinhVR69mkUlxsDG4/fNBTVTHJiBhfIOLTZ8VM57VfQ+gD37E9oW4tlP8JEw8ng7ykeVRttD2IA1CBUN9MiAsTxUHQpFNiDjcB/ch2yk8KjlZgLa4jujQDgoz+8QNQDAhtfzNJkh9RWdbQ4su2s1FbcSGwY0trvguvGDH74ygDr53EAoFxpgokM4rjSqrlWMX33eLGEthsbLZp77NGllecAAeNYjiu56ecAIabkr0So2OSCAgDHmlV0RUOWhwHek2cNqP8t/Flr1JYThTTijDyUNwCq1UdllZe5JYumb6BQBc8Rfbfksgvev54n9DoEyFmoQ8zkqZVAsSIBtR73ivexAo4tym/cwloQdI627gOXEbm7w0E8udvcO7v55SdVUhLvo2rr+4hZdnuXMYzTtdduNxuj+ivagvmeG9v9OLQeb5ID3+OqMdH01HT2GAwmRDl8HrNe0jho80AzC+uN25RWJ0KMzuGa7Q8xVubY/eu+bTDqkxmsxcjyiXREgj6NddzzYlf6I0O+9KINTwAP7uwGbsGaEeuUe3HOHsSgt0gnrJqOhX5TquQqGsKREA8gKNwTIF34IMH2vwcaO8H8vQG/zhrEnE+xf7fz3H4Bz+/0W8dMAwYTdBWdrj4r/QiPWS43d3Ikj8IQdfUVnLX160bvaSiVlaYtWlNCgsbe0Kmu4ByVFBubi+88K++hAGYQbRr/zSbEHlALPoOuPOqOKdbADEdYdEdxr3FVNr5Jybfsi8GGwiimZBKJcAKiHtT3gHodIaQToOv2Wqap8INACJbYO+cYQixWXcmXH4bFFaCGrY3YSoAUyeq7WV731roJIkJn4L616A54MowVIQJHizJkbsuSBoX7qPl+PZdfAx+DSmx1jJWZED0W+04oA/iZZsjBpjlkh5wxJXeLnDk993VwYQE4NZD71QMpzT6XvHTnGVL2zrwN46Htr6ikSn+m/CDkunIvkZpV5654tZ9dbv+03u9qM+N0i70V/JQo2isN7nvutlj+vsDa8oUZBU+c7xGhjQ52Dxre0r+ROzAtMAh2gxo/X77CqIpk90y4AwK8EEHWtmxfAMjVA1fw8qD2TLlaDV8Qqk2G+IUBwHnd6VN2LYUon+3egsSTKews22RB2Ab4egrIWfwySRseFmVI1kqtrWHEVrZYZFAtDQ3TOdQVo5awEzMNjsCJSyqbfpuNQ6kyW9oq1GQBGVckyhtFg+mUWgUqoLJCzrIzABPW8mr122kqvDQ/8qyefbRFIXuxwtM8Q1FasXzJYRxnNvIMN+bIlnsToFmXNNot6WekrtZK9+ITaHHd3G3Ax/9nNhB4PiAJYLs/x2u2zWJ+RKsAq0SXE+hEMh0y8ujS+IzMUwKTG/LhSa/f/PNHzlDndCOw3AcRLVxkrw91gM2Zsf44TKBy98e2BBnBb/VEMEUNQeMNbDvs1llJV+/JJVKA9CtQOBpJe1QvZeAaGq61o464CcX4m+mLGJltoWf1wfv6a8yEmMDbHVKs+akj3sckRhOvFzrLJxGAbh2yDzT0dk8QA55dcejxdivSzZdNLUI5AZksXCrEM/S012aXl13b0Qd5ZuHy32ywfSnNXOYQctLMYBYrNKJEz5mShpS2iX26mDVs9CUzHmB8OV/doSyioxHkUMhsDsh3AeMmgpaVzlQjrdGlUrKOh339chhtkXicN1RxUHzRaAPb1kwUR4fDDRUzcOMrg4IvWrCsPth/N1RB/huHNlT4IR5d9RLyk34aRlWJOFWMRrkb5qIlsKHxPllhatb/dtqaHRNJ4f9UQFoa0RmUOu8AEjqW59THVtP1M+OYuOwyTo94GLvPUqyaUiweRUvkkBbK/J9bPIX6ME3JJY9Ny8BV9v+P1SuREvaXJtZqeNInsm4q8RWs0ZKOEI7RSILMKIWz6Bg4PhuQTu/aeqwih1+9Z8qgXb/OH4jaoCZuBMQE6O9bZA0rSS5cjNtXB2crCnFYhrfr4sls2PQoBtCS+Ug0jtGlhW7jx5911LgMTCIRhs++ceYOJhwmFue18Elb1whcFqaDvic5AaC+O27uKNIMX71zTdkfxeOvnKIeQ1mSkxNtJtROSbc0hv4um0oPNB+ULNhf56hSEe62D6051W41QGVfbOcsFieNB2RXJxH4pfYzbDjwMvF25cONBj41EXXSDM6t3sNguvsQvvbzHAym6jmn2m3+BXBMn2k1aZBzZe48ElHJh32pwJqtVjfLQSM+snehiUUyCqAguryqVg3NtNgrL8yIJZ51/c1Y4Qx7Tmu30CJtEBZWsZgMOIsNu0bvh9X5xCvgB0gZaXOTTWGQ+jLCLJyHTnubd6kbQWE3NU0bFUxGnEZiX3LHui0WnRn6pBPU1k7q15QfxHVnS0iSiT7Fmqkt2WjC6W/sDpmj3sjHxdfSkii6mu9gO2SGIOgFH09IxhkwGP6j7wvMVmtR6yevvYG7aZDJM4PNULPSllQGE6v8C8bD/t2spyRC8zMEz2eUD8fUWoodGTyUtW94ZWg8ZKxHMhydMvzv1GkO8yq92IQ4bLdN2Scd3WuiyiN1Br1LGTm0jUk+CcvK53euH8NqeM3YuLAHIuXb3BH82fF9FTpvWYPz1+9W09SSF2P8qkYK66YwpumSlwQczAyHKuwL8hsf/Xs+bLd/XdMuoAWsryGN69oyCRhWSHqiET2B0vEgo1VG5dWDo3jVYxynlfeSPz94jA3v9rm1pt9fYkxFTdhqF9KGSL+GNI4Xe8bPFrJLRjKFkWpKqVAvIC8qoMFSxv/LDJBm8JiJ7yvzNlByR4t6NMxPq8KdMj+EBA2rUOhfpqcqxGCo2UGrN0+NxGqmFdJjSsA7Cl73i7vH9HnHRzszTnYWAGuZt5WWsS1wfCafc7h+dTapTXJgMd3O6sj2fj6pVIPPWzwSFmRYd/guJeyAy8s0Xx7gK8EtfinLZHWWkeiuCMc/3D9VzoyfnbdFOJDz+hMeycTtVafcfwdoLVJwyoCY+0WH+Bt++p9+dH2vJwkePk8HRn+yM+OcjvX2GxwtUqjkgcI8xZ8U95ourcESiqUrmeLVILRsNEVFiwKDml+LxrmuRe3LDysstHNL8jcWLU2ceiIRPYR/dKoqpOVD3fZo87mpvBKIKg34Ia3ro0iHuGOa0AaHIHwXBoVvri6XfeIOmHVYNnunQXa4Hem8z+mvb146U12hMlmrj6sgg/LOShI1AnhrzuPCT53H5bRQaXEWeU5UDY4DUpevxI6POwnw36XoVfeM3P4x+nYnEQpQt/CaIYYCYq0gKHr6nomZKOPDdJrzNaeQLzXp8uApY/q0LPa8tnm9ul8oLR8eXvuNEbIIGy5LxkZEgimmJhyN/ZV/CjwRo1quusc29Axl8Pj4hRMRk+QZo1IyXEr1lODfXdQpD0KCZMuB6Lc4FX84DSJ+d0FfHrdpY5SI4t9HA/o+DbpsGEIOhVc3GpYwnH4HnAZORVygOMFERL+oJo45Bt5sZZkK4gBqyPKmKR94HOnabSuoOB2roNaCLqHgd/ntp+fUFMVCPvj+CNemwCL5jcKThYPlGpKjPgQNdOvPNgbi2yOV79s0XXbW+bl2hAicwLyq3PvDll7wzTp1bG3Y7w+uNZQzqqpfe1wn2KP3l75e3IUl5OaxuolFtt9hJh02tNEEaMocAfcu2clWHDhxIXyA+tmBv30Ad1KW5JxDxJ5AHL1kMp9pVorVQ/L8ImuHN5GStgjnEe65ttX8HO17ZXWXgnPBy4CESRJqCtpo3EfU3vR8hyKbKeL8scTiFOpJEWSIe2g4AysjGQ2vFjpJC9iwi/xPCiGNBVRB+tKgzXz+FvOs1zUoV6bVFomDPjRLyGnieMpl2bM+kO4K44ck53ZOfvVA9SOHiXBOA5SIO4aC3iI/aWL8I/3ZZtl38gQ7xM3EpnqPZAU4rycDiV/oBa/kIHc7RaXFTOFNHUNpGDCwo4N9hoSqpmT/pIpsFSSbN1ByECDug2OzVPLUHzQ0qFGTJ+tx/2SaXmKIeAjHiiZJNPZJsbMqF9pcQNWJYXuqzOE/7Vf76/oxAra+BozaEZuE2fSBTrP7U8l39IXX0gyP0hRW0Ssdw+KkWMg+1qEd+mIf8FtKhnZnGMAfHCSNLSO5sNgOz6Bojpm7pYie4PMo+BLdMPf3ipHyYNh0qJVlrtdQY+INV6A9rPqX3Z0m1BO2JO7eE/Czt6d6+h7OvJxEumHTjHk7jlTQ1Rlzd/s1R2F38ROzIwADynletvtJvLj3tbqxy3SEIZ9y9sDaIPDXeClP/fEvYihRgKCye21pbJUaI7tY4Fh2UrS7nNjTA7jctU+rMLRHKyycFcvuDcYjZ2pGgDgqtWl4u+z1ecwM4Hdw0L3GdYtcHFIbJpGCUevSn1nug6I47rWCFMrj7LeQD84u4Z0LIVgPMvZi+BNIHb53tbrRk9VrrQOnqPN/rx+Z5HdkrujD40s8yIdcVOEEQjmxpFxdBVCqu3PQ4e0Ub8vnuzxujUAB8AxAxDqCfSsWSse5UbdWlIDEHsOtQJVVCIPk4/Dkx5f9PP598ciDC6s/K+U0umxrIY3w4dNT0Ayc+XkIlopOGZGMEyIhUBcX1Yq/3176o4yJHbernoRa2F9sfp30cDz6UFUd3AAS5nEfO5bvUUpLCmwl6+t7c11JRSID5/NBNJ5jDg1D4gOM3jFhMKXQvgTmEYNfDEMc+lfcQjfH4uzG5DcTx8tg4HjKfHZfpI2nSDY9aHiWtmikjeY9SjP/fH+ANUKjmci7Gez+g03iZu546DhYZw9U9rYRzrpBa2MrudlsMzJra1uA9P0cAiTpNTMr1sq5F0E/pofh8j3BoR0NvN833G3SZqZJvdq/DexMlKjQrGWIVaMvsZqS/ZMnaj9ZDnL5cd0K+M4Igy7B93XEXei3sbDNGfK2msXLGtPqGeBx6mNKzb27NW+wRzeh3h4YWElauMMlMnk5TnlkSHgk/5pVX2tcUBstAluHPj38XeFncZ+4KQVyY5rcDcY62ffUWbTHwuHw6UJ889qpNT+ID0cHs4S2uQMqk38QhmfdTolq79BXbN3rteI1uV/8bt0Tn0oik2Y3K94WYT0E0pbltyvT/E0YdbyD608tCRuoUB1aWPJXjhU8jkbFmPzl6d2dEfTYU56UWNOvpXUZLl+odceswa4bh0d9vinF/w9pZCJrhYt8uJlddqsFF8r3IK63Tnj++AFxw+3qVYscyfVsxIyvVUoNr9VNV2/aeRlSix/Q9owCAAoNnnpfUzHKGaL3PzLfqEsJIi0XZXj4KuvOkcctRF2STTd98R6ip0gnhgGJyweB15wC/TRDXt/+DhmYPThH4KymRXyYPgDftTf9d9iTPN8lmykaMaul30ojIR1E+1F6OWKk6FGHPmcDx/5EaJJlu/lnhIvbmQzmz8ZwD3tf6LbP73hcqGzmYcZXilU5nmGQ5IaHSyYLQLxmO9ydYyNQ/rNIpIJM/+pTsuGRGA6Dzsd+prfK2IKsZ4yjnW32Oor9+IBt2B9FA/9IB8F5Q2ZmcFlC235GYTpk3MpiUbRHyhZi+gcNTP4djpSKkVr5x4KQldOZuEvahHmYVGwRP5TcTBTGuYDtkSNebW7xc09Rv5BFH4PV3vnslSGygQ0N+/7uRzXySQ0ajWNo67WMo9rv1nhkM1+i0qj4liqJbl4sYxMr45scJERdLsZo7fAim8cIAXpvpXYejGhCHtCkhnq/VYTmnlMiUOioS/mMbHCn7uRNS0B9Q1NR1cKOXNKWIShkEnTe6BkamatKKnamCpKb4MCtje1bcijyfyLeg2Rlj28aM89ePjq+ctaC4xskEXlf/0dcckLNW7bY2IQQK9r1RG1WvmMBbwGpNqVepyb/cidCvnv1QtZrRKYH9hoTSp5fal24k9B1KIL9yRpCdZaXuuV9Hzqy5v4vhSyZw7XBeQdPnXTD6I4kJaiNKzjLMuxrsEWlqN/nQf57CEpf6p/UnBtCJhfFnksLppvwAaglC5ZnZbjcAaxjQ5XZmW69YGv/EqRkqeLy2nojISyIGlGY1tp7xTA/7ftyWxgTMEu5JYdH5sgXCi6bXHxKrJGi+R8RJyL4xU8+TEE1ZJ1HeLpuZ6P1FJVLcj0W4oMbQm4gtHyefk6WyH82R+PDnpf2oEPvZ7s4FT6e6rvDRkItsKpYRETueKZdp0Dir78Cg6CPsM85WDIrmXIe/SvFalaLD3P4sCXihqLNPDMXes+0uZ3Xihy9UA27Hsiucm2X/BZ5qznhQrQT068b9Wp/dPY0NlSKVDSzGEIu1lUdHwU9Y4ldRSnuEfxvmL93o+mRsZynYgrmTXGw6Odd4ILiXBPCr0S08djwOVJEMDB2afFBed/zZrK7vTjtIBDXWE4ZbQNbc7ctQ1aKmIJ58xBcOhlZCq4cpKVXfyqFHG+YJeSTUL1IF9yRCRsYj8RQQ5q7u2Ojs+FRicSIZHUctiGGDNqcq0XDuckjFDIWGfZtrV4H+CyaHG1Imu6ULT4PegiNQdz8izD/13BarVkh+fU6CjjlX2LYdWvOndMTDkqYT2jiJLQs4VXuBRzkeYWCc7au6q+Oh08S5xKt/ve3g23zOlY1YASYdwqAgzXnIMA2QZKzqxUSKqrHQ7CclXJOyDHAprLfDmbvsAMiUCdFre6urjBSLi7owjPLY8Kp0mH7O9equdVPwssuu3RMpCi7wK/WKuhwIrv1ip+JPCxErW9r804qNtFeTpqhd/j2mIyOWplSNDzGzV19UzQjwlHWnB5Mhk87BpAvBFsxlt1jU5s85upHCp/byLUhfaNier/rG/we2Vf1Vedj1+B4VDrhDkvTJU6/xJvmPuCnpF6vq01BnL9pBUYvNWuWC0RgeQlhAKsdg06fkF5z2Gk3gzijCXfaHyYWoP3CtROZAbIpiPx0MZYnL6PuluAot2znydwCOfwMlLvywEM0WdvuJ/V8jzPBEzlTCgNfCjGVKEZJR0KXKVm62336I/d+6JO0nvIPL82a+Vp45i/AZ/yIbX2OeYmjmJm4KeQp1kFBw35HcrUqUqTWEKlsLit79XBY6bg2JGByH1/+TDR7kLk4yrKcLm4/qzSmIU/tT2MJSOQrB1xwS9LOE5giOlYGhlwPq1nMl4fNHIhvHcOukB/2f79dtF9uA0gqmY2RLwDg5nC0Mcwvx9+usRllH8JwLNBzSXGTEo8VhEgRzspytIi+u0D93B7J+feL8Nj9dEthIdzKA1UUorYsWGh+tMgCwIor+yAdfsrO1k9oWo9hgSh8OkaRH8Xjnk06kfHxvzgOtVOrLFZ6C1hekJtK6MCC3/r/iHcex3ZuJKn006CgWLswmNDj9z9zLr3qe9jN9RR59gJWqLthTNw51EYWzA1IUF97/fFh31tmR2iSj0jiBLmHnlojp99bW07xNqC1rFYR4WLdw4IjS7iwex9fYQw+vp7RWQVqIm16GhmAIdLjlLVbA9SUQNIKfM4qNpjtbuVDKIM0CAuCeXMMRgzuygGb/P7GGyqNYnohs+pTFf8nEwJhQIkpix8P7sEefFHYofnmK9/uR8crwawLiqN0fRnl+kPsnvFKhjTWglkwSe09JJ/Gijxu/IoCbZXxD3UvlhkQ8yFPa5AhSnANXd/KJwrjZp82zJHlMATB/k5e7twfD1mTgmw3nvtH5MKXeY6FCfkG3zYP6vrxxADK2XCX4BwWTDEdDl2LCb9Ncjrh75OpcFxxl31sHUweKsKJJ/6X/98gDKBbQVWhS8P9YFY746gvx92KUKCl5CuCXp97ZUCTTMrUHPiYOKtTf1YWZM4c4sGYAPRcLzTdBW7cUEuFR23arlca2HXBwzOoYEiVmQzuhC0i1zSt+HZvVJa+Q5Kc87hRndflSaaL7EojUa/ci+RwApxzj3FbL5neDyYhiazKfYjNQ509D60wpylfalOVEJl2cK62cF6qoyjNvob51eI78pNORRJwghioxVPbPR65khx1Rnhk4q15mBzY8rdshFIv5Y0bYUUrq97hNcYoFBOTVpDU9MPN+aFts0Nb3aqND9n2W6JJB2Y4fkM1LFmAAF8i9t3KquOGLagYNgX7PFw6mGADrLdnKyUUPPcRVdM2Yp+M+CZ9Qsz7ezsnQjls/8cTFUugyjWPbCqPPjIq7Y33XWrKd9udnpztaquT1mdigqMqdd+jY2sWbOlEK+VP0eCrB5al64OJYb0ae4AmKHJujRV0hSx5ZsJtuSIKVLBcWMi1bl3bJUmzlGhptbEZ0CQ8F3hqG73ZBbGQG2XOnzlrk0tA5i4+OQ66xPY3fS5O25hAEnFyc6NP5BMuQ8/4i4mchcjeuPoEJGAgIC94RHOtlRlYPipXJBM42bGQqDq7bXL+zkZTGMIUppN8OFgfOzPy0hFxzzn12tNc5MhXxYkeEyXjTBB7/wz7IxCzmtFSqjf4rVTRLombzYUsbsiC3X7rakOicJIlBMgXntVVRyeL6wN2xcDZx0Bs6WpIDv8578/AvmVkDlBgO+T6t9oZ7r0uWZvXd37FfkASVlHDXRt4jUbP69k8DYcIeGObZcCB6s1qyXJwJ7YJnz18HvCvvVZ+D2uhITcLRNbJuncGp/VlwqfugHn5MY6Qu/vVK8kRnGHx6WjyB/oXlF/cE2v0JM7EiJgTITi0S8YALtFwQtFOGj+Trto+r9WlLZakTrDDuIHVzquzS7+JiCVXX+wDXlSNEmTbcw3gGnARYStMUMWF2fpfm5NbjLglpFdQyb56ZZPQKFGeL4Tfh3xzvdQjXl3CT+05H6948+SnnJFDi2mN/mhQyPypd2RSJpXKHkiuhUjNmgvYvWBzn0fYy5EaQjBv/6N/TUiB7yULEwvRxGuVBZQxogn9jjGNzDP/Z9bmciuYw+KO58ITXPqZ3K5VG3P3usUeBbTS4kJrYI6OLLDp52YHQl/pNUCq7ynpo121+pP/AZaw3bpQiSsWaJjZekjsYtrdRvJiG/vbz4tQ+w0noo9HpeoH59YdZZtLjpB5QpzJuaYFVJ1VCA8mMFg3wtYhzKS0RkHQLmJX5o3MhrK5dL7p6ZfbyT5wVZbCrBOVOz7jW8OFiysKXBgfUNw7p7mQhpf+f8zVFhT1w9Zm4cpLnW2yGDjZXuLlNl5k9u1XQH7JIpKyqGPrJUiyOxsJUJSDWEZ9v3ZZLMhgJPtLoQTBzqWq5lGMZz2+ry+25mPOptZ1ybWHFg6EL4r5adG66KaTvh9jI4Qvz5zkJvUKuxPyjoFsCaNPevccJFU4KcR0mGUGwXJXTH2X/nGuIsLzi6mE2XqtWr53M0xfBhsE0m7jrIHJobpKpAgeUvGao1ZHIU2HLh3W5D99H6LK/r2P0k69P8xkkVcXjNQ5NC9Jfqu8EzLJOliWgxKyFXUliwmOrEIRtULAnghItwQH5U+kycanDdBtTMWILQyXelhk3ytLwvMvH4v8wFYYd6NR2NrHgVKQf015m0vhv74Zqz23Y73Tw87MGneRuF+xCw0h0dqoxD8GX1J6G2v9ezA4n3EImOtgL3D06h2/mxzY0MMwK1P0Wt+nY+lejC5WDl59ms/UijiqImiDyIAsdZqtmNjVdF41tX+oJx5srE+VWAm+6p9MomXPLEvbjFIameUQVy5PrBme7fdVk3pkl6JKbZLgoa+Ghu3oIrvnatUkBsVHSW9liElIov/K9aFW7DExHeAVEbrPGv7GhqCOAENYFKrjp1nBY/R71UiRPo3ulkxmHLD4U3sVnJSjLyu7Hl1KAznP1d84Bz2qXTGjg9DgsstdmDqYICDEDyvfHs0LFelsacbCohe+/cOG+RyZF4lpXfkLWNBOf7V7WVnDbaHsPI60uxzW8qp54KvUY+x05wOU1KSMskoydmBGMTqThxmkB6CiVF+TQSj3FWWvmroIagAggDHeHaqmeLWTAd6oFsR01UCxkl/QKvBDQlXEmU5v0YMrx06qaPBhHeJ/lJgNHHSqVo47bb0NullDalP/uoXqhNZMsbop2UZX3cbd+6dbJJ0ZWkc9EAyEC7nV6tdEDsGuMz78e27BDVtzm3QfAnHXZukEvQ65UB71Ym69AGNbHp6/HXb+2y7wvqRRAbk1q5aGkQJfD74gzuvaYASnCpGwWQaNo+E4DCVBC4ptOknaFHpx+hphmCZJLuIEE6C5SM7PsGBhwy2wmKWa83Sh9sImCw+vCJqOk0QoTSs/VvooDp0c2I0ZJAgr5nxRT8gAF4aHUpPjwv38WhLiwpM0sNoFhGnC5uCu5y3b2Jr1IxmOMl4jMz9a2Sa+cONWusLSDOyx0twhoaKBY4tQHrloz9JV7aIBj+zm4hkEqrxbZVDDWc1d3GOYp27CSh7YrK1dPDnRDk9GUIyE/L+rLafFURo4eeRvGLZRNiLDNalMasLrZrlPaqq2ERnWxk7wMr773XqlCH7MqIwr1rip3KofRzBpsNfKACaQdPRwu0B9AC36b+Llvo/mMGMUwoJP3gMbXrZkrEO8Vo5e6myLPBo/KtOOUYC4cdI+zvSkKCgYXUJ7qUzNsiJgyfkFrOpsjMvEy0foNG9q6YrIvTEgOjEwl3RNFK+apgbGYRB8XPiCT10oZV7J5yGtOzKgjI6K7rpm9HdYTA8rRkuakGBKv4+30hUmtbEEnOviSp5CLacstYE3OP7BmtpnVKLSvA2dFnzekY1AAstnFNSMrN5NMrAKS9ifyOwRW8Oef66fgYsmriZKTi/oVp/Ja3nINh4zic+cX/1KQUZ8YpaPA2B4W+fSPt7+FJjsbdSr2QHxlMFp0cG0TVwH+9MUKLzJ/3Z6LoiAGyDtIwF2m1RoNWDyv+IRuv4ySSvnsZxQcjwpcJ+ZL60ANrGiwX3KnqG8lpsAXiFaoLYNuzVLdVzGpT/Px/bbQk1lrxtZ0helbE7o3rHU8t/+sOhcB5r/LoaIvdRkH0dh22gI0Y5wsNJaI/ImyWT4+HhmJ8/WsJPuak3LxtpaRcHIWi4CS78VWhrHYGvmmLNYD/7BFr7pnBfvB+EokXrP0wrFQd76xLlAY5z1b7nJXx13HINhZEUuQZcJPLz8XllmIDeIqJiKr5Wjr1CzyCOjdsPkaEs8xxN6g2R6Ldlr+AfnCF9d2giPcwffJfmo3T/zpzlUFS3RQzYeWs7h09XmznLV/wQ/w7rSSc71pkmSMe4P+K9gOZLUL0DYoIYYwgi94MKDs7kpoD7lTrx6+PVQoSGOI5nJ7xvpZGQqfre2ZvdH0zweGk1cRSdUmI+C5m+9a3slHZTLOZSp67x9PGCYZhmoKdPllMRrF62lX0nvF0ixPGBW/HE+Y7puMlZcp1CKlQTv4JJ+mgKu3joC42wUEYYYOKY1FyUor1Hgrj2ihk0MRoZhhwsMtfeEzmTHLPiRd33/FQC1Nd43id2Q0eSECM1GPp57hgF0wVnIXifo5t023vbtAvDfMDkurT49+wTM/b0sznlGdMRRUtDWx7m2ci/c19sOITPH1hQR/cGE09mcDxUTp/L3ISW5suXyLYE0RpMIFvawNVAhUES9mVZEVZJtMugZ6i/hgaxt6iz6pIcVFyAhYwP567X1BnzjYJN22llUSZJPfZH6GnlPt8SFSpf7ab8amVyrJBiMqeaNKShv3gVG41xT4X5bBPWDszJQIacwTDzZvZoS/k28VnvSxNQ18XVsniKp1oUiLhETUxqTRS4WPcNL8lzWBreqZcR2ZMKdpX7pHlQHH4JcS49QU7/7c9fco388BZHFqz5unb0wwxbLwZA5cDvS28xoTsh6PGreLu+COKUof+limdHO3RzlhLTH5lIV6Pd4LmfbdoqwEVI/RfmsDUA8pQw/NUiVl31wjdU8zBbEecRGWA/cWV67sbINWALZfHWYbbXVd8wpZaB0H/e+X7ZoGqeHJGYS8qP1pSUDgYKKLFBGiYsYr24N4KkVl91p9QmrNIimS/sz3LKwl3idFGZpKQCVImyI8r+Zv92pFIzrVUaSByeXksbYgXpiMGeh6dAF684OUxaUDwNccPU/QVRrwrcWHxwyPWE+hMV19GgnaBpLKGH2BH+3CO8y35/bwSTunNCBDhml01pcKnRPP+LGdBBXymHzfzJji/WfcHDdz45xpPdLJW9M+Yp7ngIcE+jAi933wd4c4OppVgqCOmvJAEcGOg/dX59I9A64dHWFUzPii2TITnZSWc8+07jXHmWxlDb3vRg5yC+K+2IxS8eCDHBY0lwPVB/OpeLWYfo7nuKpW6CyyXJxhuNLq8AJLeN7E6+a1oF28nq/n03YJTYvjV4DL/si9qJZMMvnO3zElRk3LF+wsFFNDHArQyB0fmSfq0jmPOd/cilGPWu4O5BBwqkq0wmcbaoB70o42GqlExXJ5wqhC587EtWwhHjiggj9xDpKkcPcyfcO+tvmlKN7sBIUA3KdjDguw6MjT6u/c5dQD7t72xd8QQoeNuF6cm0c/k2lXC9JM6MKjZm0m+/MaCvyZSYQmgLdz8iJXOUy/t/lPcbteZETpNApXhWk1V9HRKh0XzQbDzfFf5RHPZ8nMO49teKT+qXtj72PLwWlywI2S5t1IeheW5JnC2tqLpEbR13wCNILcWQQZef6Uob/LQpZIZ3WDfZIbRwDc964a1XQDGlEYKjsxXwSdU8np3Nbgndz22kfO08uAxPOn3yiblaV1TyH6S2R3qkhN8ZpqIDh0VZurd9CS0mUrddcLjA8MdInFx50UQrIRZRUrDbT06MaeFQXkX46kticJvIW3p6M/3DaF7hG+I40fMGQaND2rcj4x8UY4IwKDjAN4IK/HLfskMGApQJZi5FXAnK3PG1Z9PyyOIFPXJujG1dH7Mq/7JK3jUy3tT1xBtMImmXqcIJQxQmUKAtKRboB/fCJyL9RABYkUZcI0dvxMsR/Whlh+b8W/bsrAzZmgQKRk3k+MiVqjCPSqPVRe2ztxiZcefiUA1EoIrRfnQOxrwEbx56VkUVPhumoKofNipSlM3FEA89mD2Wn7fJdWiFNYSsUXqWqgh4nQfIBoNhZJdkxtIlMduS95goE2g18Lrk3jsgONYoAqEmUODFUX22Z43I9+j+u5wQrNcylBimEB+CdjoNs0tsZgm2u7zVKZYBZpA230hD/WFGsqWLmw+TvLM9BF4yrPvq0mmUtw935AXQXvSO27w8DwpifRiCiUW0XlRvEPlKIY921Bfqbn2COTeVu0RmS+bnGcRlo8S2aYgGd2tzBCXR47LDyDPXdm6jH5IxP31xnDjQ2FFV4a6mqWXenKc3u/QbbpBQxEPxylB/zl8hxUUznKktF31SeZX8bleCVNT2sNcjvr4Bepa7DE/vC2nXicdZCyYPKRsD0MLqWQrjJqMbJP8+roeripZ5QPnCuZZsXbu9BexcHtd+GruvmUlUaMraWgVWvDPa0uOF5k+SpjM9OYlEnKFotmtdlQegLn3Uq1Qba3dAmfon68D9djb9ELB0MQy32LyYmQx1xUNiSvq3P2u7IlOejo6Aof60dkdaZxo07KBJf6VFGIDThMJemw5ZelAxdmtZmh9jw/dvwgAIUTZSM8pWgfbyziGi4LcRchWZSWzquCzvIoDF/QN8plHTXZkpP6OC+V3/WiW2Sh2TMQB9mbM9qBE3iPqNeCYxOeCM9yxhp5eK6kGdttjN1KJDtM+zFBsXB4RCdMHLm7agsk1Rd+uBFE3V6U/gqhQBpB5IwOCJBhtIHkb1s0M5qZ42U7ReQ7awyK98aKtJ7gew/KDo/Cyf3iS64bprL0Agot7ulsX2yf9nlM4zeFSeIeVea5i5FdHG/7k1C8KrsPE7d8jhVsnDYJmoapUysW88Odb8l+SK8/6tlBEohYIOKedHcQ+4qB0V/wjZ+tmkMnWnYECD+3//kC5spBpORcpDbu2ktRw1IOCACeHe94Z4TCyfRr8mITtWoSXRAYzsnThDV+QBB9LnIMfkbiBgmZ2TITevdsSdlGm7KTNFiBg2TuQLzwukGQErREjX+OlAbQWwMgsMJLR2yxmhLLMpoXetbO6Fe1Nv3H53eu77eQPrLAY8X9/eYeJSAnkSYJ9vfNERAVkmMjfrf0S+0H5HIuxdwG3JvNCrSnsBsJpaLT/e21ozj74lex/mLe9/8DmM/0SbEDcPrII0xl5fg+AhSuv0uNT+ffAksScdPxFLPL1b5uP2uLYqGkDEJJYAdtJHeL92sUQaP3sdUoD/fHy8zFlR5TSXHcQ0C4frUOphJPyJMUZEyVHSVTc3pW8I7+vrs4kffFdTUSJxAMB9AcJeU8TaS2R5LTkCLN/1dj6GD5Q74cZqlCD7NIrdG5h79sl1KiaBpzBjm1oTrqmMFruJs3wrbhPeMQt43eGxtwvwIYN+vmeA3KtBRcCdnplRn3uHqiADm3Eh99/kiqgiRl1K3cNpL5A227R5Zv8EH7CxpwpgSSZ4AryavQsqlU43Cmj/1Ziy7WNToLwqigt5sWOiA4IT8q+jod7JWbmH85nAxLyUUah1dKZPGZZGbjGAwYw/0wULuFVjfV17PzaZt1FnWQvo5RxXQEjeOx75/RYlMw+i2KFxU9yYcu74dUJjMt6DyVBUwtkRRspG22pecmBmdQhDPgpuSj/hb45sTDhDbQ5m2KJyjWoP6G5pWNtUwtULGOqIP1qcUQk0LCTMMcW5JdnUEJjpag/mtEb36JnBNrwhg73fa2qW5QtxXGfC481esNMMYDFqklYSPdQ3ozYt5aP3ssXI2+MyrvPyIaI0S0a8HcxNwsj2MPNfX7CGriQtaosbDCdMWVU1cIsGdDmvRo86Xq4/vaC8GDBUYXpl6rp0X3zGcxik0T3uxEu7NKMgNL31u2B59tGWpOI1nMhwfYwMyLOy8zWYkK3L906vz3Ad4gLoGQuFr7XvX81488L1fqU2CPJUOmLLTIByPsQLihx1nOx+JxMtC77mm/LXwAdAXGQ0YbJfV/6sYw82EvI0iIXGIJs9QDIDdkfPDWuuBiOcLBHvRyX3JGTV0uXmlHztit8pNAZsx2CpxE9yLeknOl2JCR8svOGrXSYfsXV9GQken48Y73A2syOsVXsaEJBlVtO6KvIjHpLHoEswPEBZD/+5YIWVcAP+0Y07zEoVIcc1lDboKDmW4jI1daosYEf3xavhKEmfv/MNNGbRIMLbgf8/4q9Khzx3l0HZLDwvsBPU5m8W0195jf3bI078NB5yuw9I26EhA0XfaEz4JjTPxRZow1iuY9TFoWLjn7EcWC8Tv8lh+3jTRukb4UhKXPn3DCuDvuX0GAkRfa2HZOUix6vA9vCGtbQTR/ByrzTqJChHQwEyB00hx82bJPkFH2lLrtb7lyT8Z3G6YNANz0W7Ae2oq14cAS6Btm4JhTwsu0aC/JT4rfT7uDl2Wl/ANrLqq//xo5e5jTUlo07o6ySmu88VXE7wQzWvWkJZ+5zGGQmrsC+QbM2EnttUISPRAryPbGjJY4HS7NXofPorCXCfu8YyL5LIizkb9o4VPSG9GKkUtsVfwq8XGR1ITbmtLR778yZrndpR5aoxNzebutUCCqs90BSmReprPbCu3hkAIaBTvwTIK3cBe9dDQrhyC770gCrZJ2sJoTehgjLXQgsDl3NlkmBHLsb/rMCqMrwwVNKNN+m+m46MAgSjC8+oFRTQMYOMnuOHwCyJ1B5rkqV0sh7SblXYc6YcHxGi5HhwSzFklTpPR6sp51NuNcQ3JeKJT3KZV6PtrceOmyyDJYpTaxR2T9dgPAiOhWgccFEi80vtpnASgdwVqjf3uiep9cx86/BVGPKSoVVIUj3BNkxbt92hGJwte05tiFXuJD41McBFj9R9n0zsk/dGrCt+cdaACGNUQC3/tGGD/gGYyIQQfbp72uczCl1cIp3U3i1WAvkrCYmtCT/H9U+BFSns5NoFtvnY7LnttMfJ2TwEXXaPrMFsvM2nCrEDWIz1AgTr23g3aDYxpdjaMC2MQ6+f0y/Z1KTsJm2+PxRLV3VkPfot+JZinY74iY4/YRR1UVXwN3WPZSaFyK/s7yWw2teHJI5rQparteQ24ehG2QL8wXd50QzqmSEGCFKosJxe2QY1HBB87RyiQsNjjw2KsFep0nOpfPRLRmwOvKpfZH9PpWpcTW03nyaZPu2ALbW4kdnB+mJxwV/IzMmAIZNLPqyZzfGnSKP+Bl+HzfDyofWv7ryZ1CfXFlOhCLhXdvc5RGLKb6o70W8P1yH3cXN0AJS9c2OrFaw1kFKiDOyGaftxabjTg0YPgYmHeSLc1KKz/KZtjNkq69whlK/4mJGZwS0gfBE59HpcSgt/4pFXAA5YJta74t97hKGLXxz5921AqGdYRCtgWlmXh96V3mUpyy9SVNMzU1iPRZVMobfAlmQ2HsDcWWJzmEmYEgAl8mhuVrBjG23+UXuyEKicOpcb2pLbzxSUdZTUZni9huc1QNDLQbRmFfuiQnJTAGM+kcpYdgrw9I/gcbjVgUuKJ0NGhYPU0Ql/Ed6twqL4AYcmdyJ/HjvKT9mszCQuzkh+b1DeDgG1MqdiSDS/MCpZQdOdXh6fZcDPx6X+IRRO9gUj87FwT5VYU9+YLm2lwEi5PTNP9vyezQft9AK+sgSowft0dvo3ycha+dw14vAhgHzXR9VqOppWtvU+NesScMOCtQmlRAvdNuPepGp/M9UDvNrkJuU3kMqwQCHSZYFbmZZidr1+W7hMChmsNQr/NZDcSafEdNErXFA3tmmzpUqfQvjfmsl9lGha4ePkw/1Exzcp0ajojZz9/su/FkqNj9MT+3yI5lR8TC0NV0PmWgbbhMdqn2FH1tei4GgCtzVvJbaN238x87gh6TZlh0QCjYZTJcZmr4brD6cAaDabSDrABeXdkObP4mjB6Z2Hv75m2lPjYUiFS0Bqgp1P51YF2q6nsfKQeuVkVg+dzfv9rY4SDubO5sXWQr45BNRZSYKPr+AfT5sfEVJrSHRFMbt+3/q1tCkxXnBNI6Bo//KkesVo5FNha+aEC+nj8OVx0XYGBIEUnE1TEsJoi6oRx1iJoqpS07sYAI+nhxnBmQd3X7/JCltBcHtgZHU0rLwQWsXV+WXQWWS9X5c4pguGuvYmvilJbzX41yxWWpIH5hx+J7/dpNTOcjqQd/Q2EI0oNKN0V4TW/gvHpXDzMjiceeSj0GG1y3pS4mw1Px9Qvj6bNHOGLttr/1Mkx12kV2JSkPvsj+mhZJt70H7ICwWZQJrQFlHHGf/gPqp0GXt+SS2J8MnLkYjkxZhWLlM9cfB93YTgK7EbiH9eL6Tjb8QFQ2B1i2K4s2Zex0Yg9wpID4lvQKStexlkAfs6YpDUNtm0tosFKgVBlHHLsCRhM0hFXBUJmMeWgycFq5QDTFPhXBRpEwtgwv0sXv5x8lvOHpZX4cM/BGLrMbD5Xuz2Us4MtsGNaCY1HIrw4lnXRpPeBdCAmX1i/1/2tIGZaz7SVDEa2mNSoui5g70PqQCT/NmibNszvfwUWTueNQoqFZ3aYJTDVK43nD8owLQCyifb+6T+cYJdAlcNHiVe9Qkqa2ioNs2NuGZCoA4zXbTC5u5vj34A3qaVcgQb9i2htD1GvqZxvCydWfL5ia4n+mcq7/kWMbCO2YIX42mxf4pmfpGQThPDcFWzi80SbHhr4YNz/kbpmcmnHP/QS8Pf7WU/NQhm0JFri5+6G7Cuq3BBOv09oGv8DtaIKymjRPW9VWGNQXWcdCVKd455bcwhxr3Qr3j/JBiTNnDHCHIzC8+fyboW6fs7ME/O0W1mB+xR+G2BZtxNJT49Ef1i/nhw1ksxdZD841qsCmq8cbJEpZ9fprUaTAggkUSnIyL4nXdvsOmtb2FGxnliihhnxvW4JESiXWhh0KSf9ec4y82RMHQCzb7D07xXqG7BKJzy1fFssbwhrjqzWI5p7QNnvWPZ9YOnqA2VZ1XYUn3RNJmOLYcuuHYrndoHZoqk14OfEcX24awemVqVada7kxHXsCgmga6q9hjPJdwc33LfB/1WdSMi1Y1Fe6GwMacUzFxpYmPPh/BsmIxzG8UQHgalfRxSC36/hSXUDpL4LEzIyhXswAmdZOggKhEiA9KMtvkgCWHkr2eEfVKMP4G/QMpy1Q0w9VqiGo/95YwS/gD9QIIbhTd55xm+ikIWPPmG8OEUK+UvLNTGGRs+ipigemaH4k2T2wbzd+CgHTnGnVbJzqpSP2SsHIZShkFpsH0TX9rOt2pCoGFDxHA2yDWCAWgfUXlQaReKR0KA/Fw6eh/a0/zvGMQTnAvGIDBdRPbFQgk48SoaHeRi2w9Odkw1NsfSmhCSYg3Z6QO0N8HW98o3zY6fcGn5HIh6urMHLjLPZqaZqqt2jMLyjepEznLOEbGim4NA5S+Os13Bf2nb9OjgQJloSHyH15B7rdHgxPNKTtuKtS4f1o14qeG20KeY7T8P2yGY2//PEagSjiGaGDSZ+S39djBvzAYMQXsfv5xaTvyyga1k/4+4KvDCQumlC3XY05Q8DMEnjKusQHP4cJr9jhM8k1lC+bQZIDgo0X2T6hR89I7zbPv1HWJ2Kmcbyk+V7fsZ6WrS7V2wtexc6HPslKlpFB1W7GN8+feMHuaLfPsNMvsyDOcdS6j1qucTyaX413uBklYm6ID3DQd92ZW45c/ALsxK1bX2Jws0BQpL0xjfVxa5vafet+GGpr0il04GJ9KKRN/dCU9U/DE6j1hUW5W+fmh5YvBZO+UOl8wWlqjIkUSiHUuXhjqLZgISkJOcZXzDxNcCtB1aPvXcJaH+yT2ZIO3BKCc6LUm22FtN36RpjxkZ0TC8k8STPtoFbKV0j7BCdhcQn0ZZCkBOnOhWi7+toq5Ye5EyGuNePe4JnTR5rMfhZKu25Ct68lPyJCsBdtQKzwkhwZXSG+P1Kcem0ISegx+6Yrl+7uGbxea+AxVyitteS8iG9fVANPybcQ51j70LEVYprp/9i7Dv8oy5NEz9eSG7+QXovorV3AJpQm7rob8WARgbGEKPSW0RE1wyrXEIULRmOhORAAA"), c => c.charCodeAt(0));
  const bitmap = await createImageBitmap(new Blob([bytes], {type: "image/webp"}));
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return ctx.getImageData(0, 0, 256, 464).data;
}
const lunarAtlas = typeof document === "undefined" ? null : await decodeLunarAtlas();

class SkyRenderer {
  constructor(canvas, options = {}) {
    this.retainFrame=options.retainFrame===true;
    this.canvas = canvas;
    this.wantGL2 = !!options.webgl2;
    this._onLostCb = options.onLost || null;
    this._onRestoredCb = options.onRestored || null;
    this.failed = false;
    this.lost = false;
    this.quality = null;
    this._onLost = (ev) => {
      ev.preventDefault();
      this.lost = true;
      this.fence = null;
      this._onLostCb?.();
    };
    this._onRestored = () => {
      this.lost = false;
      this._setup();
      const q = this.requested;
      this.quality = null;
      if (q) this.setQuality(q);
      this._onRestoredCb?.();
    };
    canvas.addEventListener("webglcontextlost", this._onLost);
    canvas.addEventListener("webglcontextrestored", this._onRestored);
    this._setup();
  }

  _setup() {
    const opts = {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: this.retainFrame,
      powerPreference: "low-power",
    };
    const types = this.wantGL2 ? ["webgl2", "webgl"] : ["webgl"];
    const open = (extra) => {
      for (const type of types) {
        let ctx = null;
        try {
          ctx = this.canvas.getContext(type, { ...opts, ...extra });
        } catch (e) {
          ctx = null;
        }
        if (ctx) return ctx;
      }
      return null;
    };
    let gl = open({ failIfMajorPerformanceCaveat: true });
    this.software = !gl;
    if (!gl) gl = open({});
    if (gl && !this.software) {
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      const name = String((info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || "");
      this.software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    }
    if (!gl) {
      this.failed = true;
      return;
    }
    this.gl = gl;
    this.gl2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
    this.cinemaOK = this.gl2 && !this.software && !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
    this.program = null;
    this.cloud = null;
    this.shapeTex = this.detailTex = null;
    this.fbo = null;
    this.hist = null;
    this.histW = this.histH = 0;
    this.histIdx = 0;
    this._frameNo = 0;
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.texture = this._noiseTexture(gl);
    this.stars = starTexture(gl);
  }

  _noiseTexture(gl) {
    const size = 256;
    const rnd = mulberry32(20261215);
    const r = new Uint8Array(size * size);
    for (let i = 0; i < r.length; i++) r[i] = (rnd() * 256) | 0;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        const j = ((y - 17) & 255) * size + ((x - 37) & 255);
        data[i * 4] = r[i];
        data[i * 4 + 1] = r[j];
        data[i * 4 + 2] = lunarAtlas[(i % 53248) * 4];
        data[i * 4 + 3] = lunarAtlas[(53248 + i) * 4];
      }
    }
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    return tex;
  }

  setQuality(name) {
    if (this.failed) return;
    this.requested = name;
    if (name === "cinema" && !this.cinemaOK) name = "high";
    if (this.quality === name) return;
    this.quality = name;
    this._compile(name);
  }

  _compile(name) {
    const gl = this.gl;
    if (!gl || gl.isContextLost()) return;
    const q = QUALITY[name] || QUALITY.medium;
    let defines = `#define STEPS ${q.steps}\n#define LSTEPS ${q.light}\n`;
    if (q.cloud) defines += "#define CLOUD_TEX\n#define SHAFT_STEPS 16\n";
    const main = this._program(SKY_VERT, defines + SKY_FRAG);
    let cloud = null;
    if (main && q.cloud) {
      cloud = this._program(SKY_VERT3, `#version 300 es\n${defines}${CLOUD_HEAD}${SKY_COMMON}${CLOUD_PASS}`);
      if (!cloud || !this._bakeNoise()) {
        console.warn("Cielo: cinema quality is not available here, using high");
        gl.deleteProgram(main.prog);
        if (cloud) gl.deleteProgram(cloud.prog);
        this.cinemaOK = false;
        this.quality = "high";
        this._compile("high");
        return;
      }
    }
    if (!main) {
      this.failed = true;
      return;
    }
    if (this.program) gl.deleteProgram(this.program);
    if (this.cloud) gl.deleteProgram(this.cloud.prog);
    this.program = main.prog;
    this.u = main.u;
    this.cloud = cloud;
    this._reset = true;
    if (!cloud) this._dropHistory();
  }

  _program(vsSrc, fsSrc) {
    const gl = this.gl;
    const vs = this._shader(gl.VERTEX_SHADER, vsSrc);
    const fs = vs && this._shader(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, "aPos");
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("Cielo: sky program did not link", gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    const u = {};
    const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(prog, i);
      u[info.name] = gl.getUniformLocation(prog, info.name);
    }
    return { prog, u };
  }

  _shader(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("Cielo: sky shader did not compile", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  _bindQuad() {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  _bakeNoise() {
    if (this.shapeTex) return true;
    const gl = this.gl;
    const bake = this._program(SKY_VERT3, NOISE_BAKE);
    if (!bake) return false;
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.useProgram(bake.prog);
    this._bindQuad();
    let ok = true;
    const make = (size, kind, mips) => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_3D, tex);
      gl.texStorage3D(gl.TEXTURE_3D, mips ? Math.log2(size) + 1 : 1, gl.RGBA8, size, size, size);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, wrap, gl.REPEAT);
      gl.viewport(0, 0, size, size);
      gl.uniform1f(bake.u.uKind, kind);
      gl.uniform1f(bake.u.uSize, size);
      for (let z = 0; z < size && ok; z++) {
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, z);
        if (z === 0) ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.uniform1f(bake.u.uZ, (z + 0.5) / size);
        if (ok) {
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          if ((z & 15) === 15) gl.flush();
        }
      }
      if (ok && mips) gl.generateMipmap(gl.TEXTURE_3D);
      return tex;
    };
    const shape = make(128, 0, false);
    const detail = ok ? make(64, 1, true) : null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    gl.deleteProgram(bake.prog);
    if (!ok) {
      gl.deleteTexture(shape);
      if (detail) gl.deleteTexture(detail);
      return false;
    }
    this.shapeTex = shape;
    this.detailTex = detail;
    return true;
  }

  _sizeClouds(w, h) {
    if (this.hist && this.histW === w && this.histH === h) return true;
    const gl = this.gl;
    this._dropHistory();
    const make = () => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    };
    this.hist = [make(), make()];
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    let ok = true;
    for (const tex of this.hist) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) ok = false;
      else gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) {
      this._dropHistory();
      return false;
    }
    this.histW = w;
    this.histH = h;
    this.histIdx = 0;
    this._reset = true;
    return true;
  }

  _dropHistory() {
    const gl = this.gl;
    if (!gl) return;
    if (this.hist) for (const t of this.hist) gl.deleteTexture(t);
    if (this.fbo) gl.deleteFramebuffer(this.fbo);
    this.hist = null;
    this.fbo = null;
    this.histW = this.histH = 0;
  }

  pending(){
    if(!this.fence)return false;
    const gl=this.gl;
    if(gl.clientWaitSync(this.fence,0,0)===gl.TIMEOUT_EXPIRED)return true;
    this.clearFence();
    return false;
  }

  clearFence(){
    if(this.fence)this.gl.deleteSync(this.fence);
    this.fence=null;
  }

  resize(cssW, cssH, budget) {
    if (this.failed) return;
    const q = QUALITY[this.quality] || QUALITY.medium;
    const dpr = Math.min(window.devicePixelRatio || 1, q.dpr || 2);
    const pixelLimit=budget?.pixels;
    const scale=budget?.cssScale ? Math.max(budget.cssScale,dpr*q.scale) : dpr*q.scale*(budget?.scale??1);
    const factor=pixelLimit?Math.min(scale,Math.sqrt(pixelLimit/(cssW*cssH))):scale;
    const round=pixelLimit?Math.floor:Math.round;
    const w=Math.max(1,round(cssW*factor));
    const h=Math.max(1,round(cssH*factor));
    this.cssW = cssW;
    this.cssH = cssH;
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  _uniforms(u, s, v, w, h) {
    const gl = this.gl;
    const f1 = (name, x) => u[name] && gl.uniform1f(u[name], x);
    const f2 = (name, x, y) => u[name] && gl.uniform2f(u[name], x, y);
    const f3 = (name, a) => u[name] && gl.uniform3f(u[name], a[0], a[1], a[2]);
    f2("uRes", w, h);
    f1("uCssHeight",this.cssH||h);
    f1("uTime", v.time);
    for (const k of SKY_VEC3) f3(`u${k[0].toUpperCase()}${k.slice(1)}`, s[k]);
    for (const k of SKY_FLOAT) f1(`u${k[0].toUpperCase()}${k.slice(1)}`, s[k]);
    f1("uMoonPhase", s.moonPhase);
    f1("uMoonLightAngle", s.moonLightAngle);
    const yaw=s.physical*s.framing[0];
    f2("uTurn",Math.cos(yaw),Math.sin(yaw));
    f2("uWind", v.wind[0], v.wind[1]);
    f1("uSlant", s.slant);
    f1("uFlash", v.flash);
    f1("uFlashAz", v.flashAz);
    f1("uBolt", v.bolt);
    f1("uBoltSeed", v.boltSeed);
    f1("uHfov", v.hfov);
    f1("uHMin", v.hMin);
    f1("uHMax", v.hMax);
    f1("uFront", v.front);
    f2("uPar", v.par[0], v.par[1]);
    f1("uScenery", v.scenery);
  }

  _drawClouds(s, v, w, h) {
    const gl = this.gl;
    const q = QUALITY[this.quality];
    let cw = Math.max(1, Math.round((this.cssW || w) * q.cloud));
    let ch = Math.max(1, Math.round((this.cssH || h) * q.cloud));
    if (q.maxCloudPx && cw * ch > q.maxCloudPx) {
      const k = Math.sqrt(q.maxCloudPx / (cw * ch));
      cw = Math.max(1, Math.round(cw * k));
      ch = Math.max(1, Math.round(ch * k));
    }
    if (!this._sizeClouds(cw, ch)) {
      console.warn("Cielo: cinema cloud framebuffer is unsupported here, using high");
      this.cinemaOK = false;
      this.quality = "high";
      this._compile("high");
      return false;
    }
    const view = `${s.framing[0]}|${v.hfov}|${v.hMin}|${v.hMax}`;
    if (view !== this._view) {
      this._view = view;
      this._reset = true;
    }
    const fresh = this._reset || v.snap || !this._prevWind;
    const wrap = (d) => (d > 2048 ? d - 4096 : d < -2048 ? d + 4096 : d);
    const dw = fresh ? [0, 0] : [wrap(v.wind[0] - this._prevWind[0]), wrap(v.wind[1] - this._prevWind[1])];
    const pp = fresh ? v.par : this._prevPar;
    let histWeight = CLOUD_HISTORY;
    if (!fresh && this._prevSky) {
      const delta =
        Math.abs(s.cover - this._prevSky.cover) * 8 +
        Math.abs(s.dark - this._prevSky.dark) * 6 +
        Math.abs(Math.asin(clamp(s.sunDir[1], -1, 1)) - this._prevSky.sunAlt) * 23;
      if (delta > 0.02) histWeight = Math.max(0.25, CLOUD_HISTORY * Math.exp(-delta * 1.4));
    }
    const c = this.cloud;
    const u = c.u;
    gl.useProgram(c.prog);
    this._bindQuad();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_3D, this.shapeTex);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_3D, this.detailTex);
    if (u.uNoise) gl.uniform1i(u.uNoise, 0);
    if (u.uShape) gl.uniform1i(u.uShape, 1);
    if (u.uDetail) gl.uniform1i(u.uDetail, 2);
    if (u.uHistory) gl.uniform1i(u.uHistory, 3);
    this._uniforms(u, s, v, cw, ch);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, cw, ch);
    const passes = v.snap ? 8 : 1;
    for (let i = 0; i < passes; i++) {
      const src = this.hist[this.histIdx];
      const dst = this.hist[1 - this.histIdx];
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dst, 0);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, src);
      this._frameNo = (this._frameNo + 1) % 4096;
      const k = (this._frameNo % 16) + 1;
      const jx = v.snap ? halton(k, 2) - 0.5 : 0;
      const jy = v.snap ? halton(k, 3) - 0.5 : 0;
      gl.uniform2f(u.uJitter, jx, jy);
      if (u.uFrame) gl.uniform1f(u.uFrame, this._frameNo % 64);
      gl.uniform2f(u.uWindDelta, i ? 0 : dw[0], i ? 0 : dw[1]);
      gl.uniform2f(u.uPrevPar, (i ? v.par : pp)[0], (i ? v.par : pp)[1]);
      gl.uniform1f(u.uBlend, i === 0 && fresh ? 0 : v.snap ? i / (i + 1) : histWeight);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.histIdx = 1 - this.histIdx;
    }
    this._reset = false;
    this._prevPar = [v.par[0], v.par[1]];
    this._prevWind = [v.wind[0], v.wind[1]];
    this._prevSky = { cover: s.cover, dark: s.dark, sunAlt: Math.asin(clamp(s.sunDir[1], -1, 1)) };
  }

  draw(s, v) {
    const gl = this.gl;
    if (this.failed || this.lost || !gl || !this.program || gl.isContextLost()) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (this.cloud && this._drawClouds(s, v, w, h) === false) {
      if (this.failed || !this.program) return;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.program);
    this._bindQuad();
    const u = this.u;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    if (u.uNoise) gl.uniform1i(u.uNoise, 0);
    if (u.uStars) {
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, this.stars);
      gl.uniform1i(u.uStars, 4);
    }
    if (this.cloud && u.uClouds) {
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, this.hist[this.histIdx]);
      gl.uniform1i(u.uClouds, 3);
    }
    this._uniforms(u, s, v, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.clearFence();
    if(v.trackGPU && this.gl2)this.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  }

  dispose() {
    this.canvas.removeEventListener("webglcontextlost", this._onLost);
    this.canvas.removeEventListener("webglcontextrestored", this._onRestored);
    const gl = this.gl;
    if (gl && !gl.isContextLost()) {
      this.clearFence();
      if (this.program) gl.deleteProgram(this.program);
      if (this.cloud) gl.deleteProgram(this.cloud.prog);
      if (this.texture) gl.deleteTexture(this.texture);
      if (this.stars) gl.deleteTexture(this.stars);
      if (this.shapeTex) gl.deleteTexture(this.shapeTex);
      if (this.detailTex) gl.deleteTexture(this.detailTex);
      this._dropHistory();
      if (this.buffer) gl.deleteBuffer(this.buffer);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    this.gl = null;
    this.failed = true;
  }
}

export { SkyRenderer, buildSkyTarget, QUALITY };


const compass8 = ['N','NE','E','SE','S','SW','W','NW'];
const guideStars = {
124:'Polarna',441:'Syriusz',423:'Kanopus',937:'Arktur',967:'Alfa Centauri',
1273:'Wega',323:'Kapella',322:'Rigel',517:'Procjon',77:'Achernar',
388:'Betelgeza',925:'Hadar',1362:'Altair',826:'Acrux',273:'Aldebaran',
890:'Spika',1118:'Antares',528:'Polluks',1563:'Fomalhaut',851:'Mimosa',
1422:'Deneb',688:'Regulus',509:'Kastor',337:'Bellatrix',857:'Alioth'
};
const guideData = new DataView(Uint8Array.from(starData,c=>c.charCodeAt(0)).buffer);

function setupCamera(card) {
const $=card.$;
const panel=document.createElement('details');
panel.style.cssText='width:100%;line-height:2';
panel.innerHTML=`<summary style="cursor:pointer">Kamera i oznaczenia</summary>
<label>Kierunek <select id="dir"><option value="auto">Auto</option>
${compass8.map((d,i)=>`<option value="${45*i}">${d}</option>`).join('')}
<option value="custom" disabled>Własny</option></select></label>
<label>Azymut <input id="az" type="range" min="0" max="360" value="180"><output>180°</output></label>
<label><input id="names" type="checkbox">Nazwy gwiazd</label>`;
card.shadowRoot.querySelector('.controls').append(panel);
const overlay=card.overlay=document.createElement('canvas');
overlay.style.cssText='position:absolute;inset:0;pointer-events:none;width:100%;height:100%';
card.canvas.after(overlay);
function update(event) {
panel.hidden=$('engine').value!=='physical';
const id=event.target.id;
if(id==='dir' && $('dir').value!=='custom' && $('dir').value!=='auto') $('az').value=$('dir').value;
if(id==='az'){
const az=+$('az').value%360;
$('dir').value=az%45?'custom':String(az);
}
$('az').nextElementSibling.value=$('az').value+'°';
if(id==='az'||id==='dir') card.dragAz=id==='az';
card.dirty=true;
}
panel.addEventListener('input',update);
$('engine').addEventListener('change',update);
}

function labCamera(card,rect) {
const $=card.$, aspect=rect.width/rect.height;
if($('engine').value!=='physical')
return {hfov:clamp(1.1*aspect,1.1,2.9),hMin:.015,hMax:1.115,scenery:0};
if($('dir').value==='auto'){
$('az').value=card._hass.config.latitude<0?0:180;
$('az').nextElementSibling.value=$('az').value+'°';
}
return {yaw:+$('az').value%360*RAD,hfov:clamp(1.12*aspect,1.15,2.25),
hMin:-.145,hMax:.94,scenery:(card.options||card.config).landscape==='mountains'?1:2};
}

function cameraState(card,s,view,now){
if(view.yaw===undefined){
card.camera=null;
card.travel=false;
return s;
}
const yaw=view.yaw, scale=card.target.discScale;
let c=card.camera;
if(!c||card.media.matches){
c=card.camera={yaw,scale,to:yaw,end:scale,start:now-2000};
}
if(c.to!==yaw||c.end!==scale){
c=card.camera={yaw:c.yaw,scale:c.scale,from:c.yaw,initial:c.scale,
to:yaw,end:scale,start:now};
}
const angle=wrapPi(yaw-(c.from??yaw));
const k=smooth(0,800+250*Math.abs(angle),now-c.start);
if(card.dragAz){
const delta=wrapPi(yaw-c.yaw);
const dt=clamp(now-(card.cameraTime??now),0,65);
c.yaw=Math.abs(delta)<.0008?yaw:c.yaw+delta*(1-Math.exp(-dt/105));
} else c.yaw=k===1?yaw:c.from+angle*k;
card.cameraTime=now;
card.travel=c.yaw!==yaw || (k<1&&c.initial!==scale);
c.scale=k===1?scale:lerp(c.initial,scale,k);
const a=Math.cos(c.yaw), b=Math.sin(c.yaw);
const rotate=([x,y,z])=>[a*x-b*z,y,b*x+a*z];
const slant=-(a*s.windDir[0]-b*s.windDir[1])*Math.min(1,s.windSpeed/.308)*.45;
return {...s,slant,framing:[c.yaw,1,.5],discScale:c.scale,
sunDir:rotate(s.sunDir),moonDir:rotate(s.moonDir),lightDir:rotate(s.lightDir)};
}

function drawGuide(card,s,v,w,h) {
const canvas=card.overlay, names=card.$('names').checked;
canvas.hidden=!card.target.physical||!names;
canvas.style.display=canvas.hidden?"none":"block";
if(canvas.hidden) return;
const key=[names,w,h,v.hfov,v.hMin,v.hMax,...s.framing,...s.east,...s.up,s.night].map(n=>Number(n).toFixed(5)).join();
if(key===card.guideKey) return;
card.guideKey=key;
canvas.width=w; canvas.height=h;
const ctx=canvas.getContext('2d');
const [yaw,k,el]=s.framing;
const X=a=>w*(.5+wrapPi(a-yaw)*k/v.hfov);
const Y=b=>h*(v.hMax-Math.tan(b*el))/(v.hMax-v.hMin);
ctx.font='13px sans-serif';
ctx.fillStyle='#edfbff';
ctx.shadowColor='#081222';
ctx.shadowBlur=3;
if(!names||s.night<.05) return;
const used=[];
for(const [id,name] of Object.entries(guideStars)){
const a=guideData.getUint16(id*5)*Math.PI/32768;
const b=guideData.getInt16(id*5+2)*Math.PI/65534;
const dot=([x,y,z])=>Math.cos(b)*(x*Math.cos(a)+y*Math.sin(a))+z*Math.sin(b);
const e=dot(s.east),n=dot(s.north),alt=Math.atan2(dot(s.up),Math.hypot(e,n));
const x=X(Math.atan2(e,n)),y=Y(alt),len=ctx.measureText(name).width;
if(alt<.05||x<0||x>w||y<22||y>h-6) continue;
const left=x+len+8>w?x-len-6:x+6;
if(used.some(([l,r,t])=>Math.abs(t-y)<16&&left<r+4&&left+len>l-4)) continue;
ctx.fillText(name,left,y+4);
used.push([left,left+len,y]);
}
}
function setupLabPanel(card) {
  card.shadowRoot.innerHTML = `<style>:host{display:block}ha-card{position:relative;min-height:75vh;overflow:hidden;background:linear-gradient(#24466c,#94b4cc);color:white}[hidden]{display:none!important}canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.controls{position:relative;padding:12px;background:#102238dc;border-radius:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center}select,input,button{font:inherit;max-width:100%}label{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap}p{position:relative;margin:8px;padding:12px;background:#102238aa;border-radius:12px;width:fit-content}</style><ha-card><canvas></canvas><div class="controls"><b>Dynamic Weather Background</b><label>Silnik <select id="engine"><option value="physical" selected>WebGL · Physical Sky</option><option value="classic">Classic · Canvas 2D</option></select></label><label>Pogoda <select id="cond"><option value="live">Na żywo</option><option value="sunny">Słonecznie</option><option value="sunshower">Deszcz ze słońcem</option><option value="cirrostratus">Chmury lodowe</option><option value="partlycloudy">Częściowe zachmurzenie</option><option value="cloudy">Pochmurno</option><option value="rainy">Deszcz</option><option value="pouring">Ulewa</option><option value="snowy">Śnieg</option><option value="snowy-rainy">Deszcz ze śniegiem</option><option value="hail">Grad</option><option value="fog">Mgła</option><option value="lightning">Burza</option><option value="lightning-rainy">Burza z deszczem</option><option value="clear-night">Pogodna noc</option><option value="windy">Wietrznie</option><option value="windy-variant">Wietrznie i pochmurno</option><option value="exceptional">Nietypowa pogoda</option></select></label><label>Tarcze Physical Sky <select id="scale"><option value="1">1×</option><option value="3">3×</option><option value="6" selected>6×</option><option value="12">12×</option></select></label><label>Jakość <select id="quality"><option value="auto" selected>Auto</option><option value="p30">P30</option><option>lite</option><option>low</option><option>medium</option><option>high</option><option>cinema</option></select></label><label>Pora <select id="period"><option value="auto">Automatyczna</option><option value="live">Aktualna</option><option value="dawn">Świt</option><option value="day">Dzień</option><option value="dusk">Zmierzch</option><option value="night">Noc</option><option value="custom">Własna data i godzina</option></select></label><label>Data <input id="date" type="date"></label><label>Godzina <input id="hour" type="time" value="12:00"></label><label><input id="motion" type="checkbox" checked> Animacja</label><button id="reset" type="button">Na żywo</button></div><p id="status">Inicjalizacja</p></ha-card>`;
  card.$ = id => card.shadowRoot.getElementById(id);
  card.canvas = card.shadowRoot.querySelector('canvas');
  setupCamera(card);
  for (const id of ['engine', 'scale', 'cond', 'quality', 'motion', 'period', 'date', 'hour']) {
    card.$(id).addEventListener('change', () => {
      if (id === 'period' && card.$('period').value === 'live') card.fixedDate = false;
      if (id === 'date') card.fixedDate = Boolean(card.$('date').value);
      if (id === 'hour' || (id === 'date' && ['auto', 'live'].includes(card.$('period').value))) {
        card.$('period').value = 'custom';
      }
      if (card.$('period').value === 'custom') card.fixedDate = Boolean(card.$('date').value);
      card.dirty = true;
    });
  }
  card.$('reset').addEventListener('click', () => {
    card.fixedDate = false;
    card.$('date').value = '';
    card.$('cond').value = 'live';
    card.$('period').value = 'auto';
    card.dirty = true;
  });
}

class DwbCieloLab extends HTMLElement {
 static getConfigElement(){
   return document.createElement('dwb-lab-editor');
 }
 static getStubConfig(h){return {entity:Object.keys(h?.states||{}).find(k=>k.startsWith('weather.')),engine:'physical'}}
 constructor(){super();this.attachShadow({mode:'open'});setupLabPanel(this);this.tick=this.tick.bind(this);this.wind=[0,0];this.t=0;this.last=0;this.dirty=true;this.media=matchMedia('(prefers-reduced-motion: reduce)');}
 setConfig(c){
   if(this.portal&&!c.background){
     this.surface?.restore();this.flat?.canvas.remove();this.flat=null;
     this.unmountBackground();
   }
   this.config=c;this.boundUI=false;this.dirty=true}
 set hass(h){this._hass=h;const e=h.states[(this.options||this.config)?.entity];const k=JSON.stringify([h.config?.time_zone,h.config?.latitude,h.config?.longitude,h.config?.elevation,labObservations(h,this.config||{},e?.attributes||{}),e?.attributes?.humidity,e?.attributes?.wind_speed_unit,e?.state,e?.attributes?.cloud_coverage,e?.attributes?.wind_speed,e?.attributes?.wind_bearing,e?.attributes?.temperature_unit,e?.attributes?.temperature]);if(k!==this.key){this.key=k;this.dirty=true}}
 getCardSize(){return 3}
 previewTime(loc, cond) {
   const now = Date.now();
   const clock = skyClock(loc.time_zone);
   const mode = this.$('period').value;
   const date = this.$('date');
   if (!this.fixedDate || !date.value) date.value = clock.date(now);
   if (mode === 'live' || (mode === 'auto' && cond === 'live')) return now;
   const day = date.value;
   if (mode === 'custom') return clock.local(day, this.$('hour').value || '12:00');
   const period = mode === 'auto' ? (cond === 'clear-night' ? 'night' : 'day') : mode;
   if (period === 'night') return clock.local(day, '00:00');

   const tomorrow = new Date(Date.parse(day + 'T00:00Z') + 86400000).toISOString().slice(0, 10);
   const start = clock.local(day, '00:00');
   const end = clock.local(tomorrow, '00:00');
   const events = sunEvents(start, end - 1, Number(loc.latitude), Number(loc.longitude));
   const rise = events.find(e => e.type === 'rise')?.t;
   const set = events.find(e => e.type === 'set')?.t;
   if (period === 'dawn') return rise ?? clock.local(day, '06:00');
   if (period === 'dusk') return set ?? clock.local(day, '18:00');
   return rise < set ? (rise + set) / 2 : clock.local(day, '12:00');
 }
 mountBackground(){
 if(!this.config?.background||this.portal)return;
 let v=this;
 while(v&&v.localName!=='hui-view'){
   if(['hui-card-preview','hui-dialog-edit-card','ha-dialog','dialog'].includes(v.localName))return;
   v=v.parentElement||v.getRootNode()?.host;
 }
 if(!v)return;
 this.view=v;this.oldIsolation=[v.style.getPropertyValue('isolation'),v.style.getPropertyPriority('isolation')];
 v.style.setProperty('isolation','isolate','important');
 this.boundUI=false;
 const persistent=customElements.get('dwb-lab-editor')?.persistentBackground?.(this._hass)??false;
 this.portal=persistent?customElements.get('dwb-lab-editor')?.persistentPortal?.(this._hass):null;
 const existing=!!this.portal;
 this.portal??=document.createElement('div');this.portal.setAttribute('data-dynamic-weather-background','');
 Object.assign(this.portal.style,{position:'fixed',top:'0',left:'0',width:'100vw',height:'100dvh',zIndex:'-1',pointerEvents:'none',overflow:'hidden',background:'linear-gradient(#24466c,#94b4cc)'});
 const root=this.portal.shadowRoot||this.portal.attachShadow({mode:'open'});
 if(!existing)root.innerHTML='<style>:host{display:block}[hidden]{display:none!important}canvas{position:absolute;inset:0;display:block;width:100%;height:100%}</style>';
 if(!existing)root.append(this.canvas,this.overlay);
 if(persistent){
   this.portal.dataset.dwbPersistent='';
   if(!existing){
     const container=v.parentElement;
     const owner=(container?.localName==='hui-view-container'||container?.id==='view')?container.parentNode:v.parentNode;
     owner.prepend(this.portal);
   }
   this.releaseLayerView=customElements.get('dwb-lab-editor')?.layerStack(this.portal,v);
 }else (v.shadowRoot||v).prepend(this.portal);
 this.shadowRoot.querySelector('ha-card').style.minHeight='0';
 this.shadowRoot.querySelector('ha-card').style.background='transparent';this.style.display='block';this.shadowRoot.querySelector('ha-card').style.marginTop='0';this.shadowRoot.querySelector('ha-card').style.position='fixed';this.shadowRoot.querySelector('ha-card').style.bottom='16px';this.shadowRoot.querySelector('ha-card').style.left='50%';this.shadowRoot.querySelector('ha-card').style.transform='translateX(-50%)';this.shadowRoot.querySelector('ha-card').style.width='min(780px, calc(100vw - 32px))';this.shadowRoot.querySelector('ha-card').style.maxHeight='45vh';this.shadowRoot.querySelector('ha-card').style.overflow='auto';this.shadowRoot.querySelector('ha-card').style.zIndex='5';
 this.dirty=true;
 }
 unmountBackground(){if(!this.portal)return;this.shadowRoot.querySelector('ha-card').prepend(this.canvas,this.overlay);if(this.portal.hasAttribute('data-dwb-persistent'))customElements.get('dwb-lab-editor')?.releasePortal(this.portal);else this.portal.remove();this.releaseLayerView?.();this.releaseLayerView=null;if(this.oldIsolation[0])this.view.style.setProperty('isolation',...this.oldIsolation);else this.view.style.removeProperty('isolation');this.portal=null;this.view=null;this.shadowRoot.querySelector('ha-card').removeAttribute('style')}
 connectedCallback(){
   this.wake=()=>{this.stopTest?.();this.last=0;this.pacing?.reset();this.dirty=true};
   this.refreshProfile=e=>{
     if(e.detail===this._hass?.user?.id){this.boundUI=false;this.dirty=true}
   };
   window.addEventListener('dwb-profile',this.refreshProfile);
   document.addEventListener('visibilitychange',this.wake);
   this.last=0;this.dirty=true;this.raf=requestAnimationFrame(this.tick)}
 disconnectedCallback(){this.stopTest?.();window.removeEventListener('dwb-profile',this.refreshProfile);document.removeEventListener("visibilitychange",this.wake);cancelAnimationFrame(this.raf);this.surface?.restore();this.surface=null;this.boundUI=false;
 customElements.get('dwb-lab-editor')?.park?.(this);
 this.flat?.canvas.remove();this.flat=null;this.canvas.hidden=false;this.unmountBackground();this.renderer?.dispose();this.renderer=null;this.current=null;this.camera=null;this.travel=false;const c=this.canvas.cloneNode();this.canvas.replaceWith(c);this.canvas=c}
 tick(now){
   this.raf=requestAnimationFrame(this.tick);
   if(document.hidden||!this._hass||!this.config){
     this.last=0;this.pacing?.reset();return;
   }
   try{this.mountBackground()}catch(e){this.$('status').textContent='Błąd montowania: '+e.message;return}
   const ui=customElements.get('dwb-lab-editor');
   if(ui&&!this.boundUI){ui.connect(this);this.boundUI=true}
   if(this.$('engine').value==='off'){
     this.canvas.hidden=true;this.overlay.hidden=true;
     if(this.flat)this.flat.canvas.hidden=true;
     if(this.portal)this.portal.style.background='transparent';
     return;
   }
   if(this.portal&&this.portal.style.background==='transparent')this.portal.style.background='linear-gradient(#24466c,#94b4cc)';
   if(!this.flat)this.canvas.hidden=false;
   const mode=this.$('quality').value;
   const adaptive=mode==='auto'||mode==='p30';
   if(mode!==this.mode){
     this.mode=mode;
     this.pacing=adaptive?new SkyPacing(mode,matchMedia('(pointer: coarse)').matches):null;
     this.dirty=true;
   }
   const pace=this.pacing;
   const rect=this.portal?{width:innerWidth,height:innerHeight}:this.canvas.getBoundingClientRect();
   if(!rect.width||!rect.height||(!this.portal&&(rect.bottom<=0||rect.top>=innerHeight))){
     this.last=0;pace?.reset();return;
   }
   if(this.$('engine').value==='classic'&&ui){
     this.last=0;ui.classic(this,rect,now);return;
   }
   if(this.flat){this.flat.canvas.hidden=true;this.canvas.hidden=false}
   const size=[rect.width,rect.height,devicePixelRatio].join(',');
   if(size!==this.size||!this.last){
     this.size=size;this.dirty=true;pace?.reset();
   }
   try{
     if(!this.renderer)this.renderer=new SkyRenderer(this.canvas,{webgl2:true,
       onLost:()=>{this.last=0;this.dirty=true},onRestored:()=>{this.last=0;this.dirty=true}});
     const r=this.renderer;
     if(r.failed||r.lost)throw Error('WebGL niedostępny');
     const moving=this.$('motion').checked&&!this.media.matches&&!(adaptive&&r.software);
     if(this.moving!==moving){
       this.moving=moving;this.dirty=true;pace?.reset();
     }
     if(!this.dirty&&!moving&&!this.travel&&now-(this.targetAt||0)<60000)return;
     if(pace&&moving){
       if(!pace.due(now))return;
       const busy=r.pending();
       pace.sample(now,busy);
       if(busy){this.measure?.(now,true);return}
     }else if(!this.dirty&&now-this.last<1000/(QUALITY[mode]?.fps||30)-.5)return;
     const dt=this.last?Math.min(.1,(now-this.last)/1000):0;
     this.last=now;
     const tier=pace?pace.budget.tier:mode;
     r.setQuality(tier);
     if(r.failed)throw Error('WebGL niedostępny');
     if(r.software&&moving)throw Error('GPU programowe – wyłącz animację');
     r.resize(rect.width,rect.height,pace?.budget);
const e=this._hass.states[(this.options||this.config).entity],a=e?.attributes||{},loc=this._hass.config;const selected=this.$('cond').value;const cond=selected==='live'?(e?.state||'partlycloudy'):selected;const obs=selected==='live' && this.$('engine').value==='physical'
   ? labObservations(this._hass,this.config,a) : null;
 const sceneTime=(this.dirty||!this.target||now-(this.targetAt||0)>60000)?this.previewTime(loc,selected):this.sceneTime;this.sceneTime=sceneTime;const view=labCamera(this,rect),hfov=view.hfov;if(this.dirty||!this.target||now-(this.targetAt||0)>60000){this.target=buildSkyTarget({...obs,city:num(this.config.city_glow),yaw:0,t:sceneTime,physical:true,discScale:Number(this.$('scale').value),refractionTempC:selected==='live'&&['°C','°F'].includes(a.temperature_unit)?toCelsius(num(a.temperature),a.temperature_unit):10,pressureRatio:Math.exp(-Math.max(0,Number(loc.elevation)||0)/8400),observerKm:(Number(loc.elevation)||0)/1000,aerosol:selected==='live'?1+Math.max(0,(num(a.humidity)??50)-50)/45:1.2,lat:Number(loc.latitude),lon:Number(loc.longitude),hfov,cond,cloud:selected==='live'?(num(a.cloud_coverage)??undefined):undefined,windMs:windToMs(num(a.wind_speed),a.wind_speed_unit),bearing:bearingDeg(a.wind_bearing)??270});this.targetAt=now}if(!this.current||!moving||this.current.physical!==this.target.physical){this.current=structuredClone(this.target)}else{const duration=Math.max(1000,Math.min(30000,Number(this.config.weather_transition_duration)||8000));const k=1-Math.exp(-dt*1000*4/duration);for(const [key,value] of Object.entries(this.target)){if(typeof value==='number'){let old=this.current[key];if(key==='moonPhase'||key==='moonLightAngle'||key==='moonPole'){const delta=Math.atan2(Math.sin(value-old),Math.cos(value-old));this.current[key]=old+delta*k}else this.current[key]=lerp(old,value,k)}else if(Array.isArray(value)){this.current[key]=value.map((n,i)=>lerp(this.current[key][i],n,k));if(['sunDir','moonDir','lightDir'].includes(key))this.current[key]=v3norm(this.current[key]);}}}if(moving){this.t+=dt;this.wind=this.wind.map((v,i)=>(v+this.current.windDir[i]*this.current.windSpeed*dt)%4096)}const frame=cameraState(this,this.current,view,now);r.draw(frame,{trackGPU:adaptive&&moving,time:this.t,wind:this.wind,...stormPulse(this,frame,hfov,moving && this.target.physical && this.target.lightning),...view,front:-.096,par:[0,0],snap:!moving&&!this.travel});if(r.failed)throw Error('Błąd renderera');this.measure?.(now);this.canvas.style.visibility='visible';this.startFade?.();drawGuide(this,frame,view,rect.width,rect.height);if(this.dirty||now>=(this.nextStatus||0)){
 this.nextStatus=now+1000;
 this.$('status').textContent=cond+(obs?
   ' · '+(obs.visibilityKm===undefined?'zamglenie szacowane':'widoczność '+Number(obs.visibilityKm.toFixed(3))+' km')
   +' · '+(obs.precip===undefined?'opad wg stanu':Number(obs.precip.toFixed(2))+' mm/h'):'')+' · WebGL '+(r.gl2?'2':'1')+' · '+(pace?mode+' → ':'')+r.quality+' '+this.canvas.width+'×'+this.canvas.height+
 (pace?.stats&&moving?' · '+pace.stats:'')+(moving?' · animacja':' · statycznie')+' · Księżyc '+(this.target.moonFrac*100).toFixed(1)+'%'+(this.target.physical?' · az. '+this.target.moonAzDeg.toFixed(2)+'° · wys. geom. '+this.target.moonAltDeg.toFixed(2)+'° · poz. '+this.target.moonApparentDeg.toFixed(2)+'° · Ø '+(120*this.target.moonRadius/RAD).toFixed(1)+'′ · od środka Ziemi '+Math.round(this.target.moonDistanceKm)+' km':'')+' · kąt '+Math.round(this.target.moonLightAngle/RAD)+'° · '+new Intl.DateTimeFormat('pl-PL',{timeZone:loc.time_zone||undefined,dateStyle:'short',timeStyle:'short'}).format(sceneTime);}}catch(e){this.overlay.style.display='none';this.canvas.style.visibility='hidden';this.endFade?.();this.$('status').hidden=false;this.$('status').textContent='Tryb awaryjny CSS: '+e.message;}this.dirty=false}
}
if(!customElements.get('dwb-cielo-lab'))customElements.define('dwb-cielo-lab',DwbCieloLab);

window.customCards=window.customCards||[];
if(!window.customCards.some(c=>c.type==='dwb-cielo-lab'))window.customCards.push({type:'dwb-cielo-lab',name:'Dynamic Weather Background · Classic / WebGL',preview:true});
