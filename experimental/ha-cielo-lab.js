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
return {...landSnow(h,config,a),visibilityKm,precip,spread,humidity:humidity>=0&&humidity<=100?humidity:undefined};
}
function landSnow(h={},config={},a={}){
const number=v=>typeof v==='number'||typeof v==='string'&&v.trim()?Number(v):NaN;
const read=(v,u)=>{
const unit=String(u).trim().toLowerCase(),n=number(v),factor={mm:.1,cm:1,m:100,in:2.54,ft:30.48}[unit];
if(!Number.isFinite(n)||n<0)return;
if(unit==='%'&&n<=100)return {groundSnow:n/100,snowPercent:n};
if(Number.isFinite(factor)&&Number.isFinite(n*factor))return {groundSnow:1-Math.exp(-n*factor/2.5),snowCm:n*factor};
};
const sensor=h.states?.[config.snow_depth_entity];
return read(sensor?.state,sensor?.attributes?.unit_of_measurement)
??read(a.snow_depth,a.snow_depth_unit??a.snow_depth_unit_of_measurement)
??read(a.snow_coverage,a.snow_coverage_unit??'%')
??read(a.snow_cover,a.snow_cover_unit)??{};
}
function landState(t=Date.now(),lat=45,snow=0){
const date=new Date(t),year=date.getUTCFullYear();
let phase=(t-Date.UTC(year,0,1))/(Date.UTC(year+1,0,1)-Date.UTC(year,0,1));
if(!Number.isFinite(phase))phase=.48;
if(!Number.isFinite(lat))lat=45;
phase=(phase+(lat<0?.5:0))%1;
const temperate=Math.max(0,Math.min(1,(Math.abs(lat)-12)/25));
const green=.5+.5*Math.cos(2*Math.PI*(phase-.48));
const distance=((phase-.80+1.5)%1)-.5;
return [.82*(1-temperate)+green*temperate,Math.exp(-((distance/.105)**2))*temperate,
Number.isFinite(snow)?Math.max(0,Math.min(1,snow)):0];
}
/* Terrain: NASA/JPL SRTM, N44W072 via tkrajina/srtm.py (c6e91b7). Source and attribution: experimental/assets/README.md. */
const mountainDEM=new Uint8Array(await new Response(new Blob([Uint8Array.from(atob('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'),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
for(let i=0;i<mountainDEM.length;i++)mountainDEM[i]=(mountainDEM[i]+(i%80?mountainDEM[i-1]:0)+(i>=80?mountainDEM[i-80]:0)-(i>=80&&i%80?mountainDEM[i-81]:0))&255;
function mountainHeight(x,z){
const a=Math.max(0,Math.min(79,(x+16)*79/32)),b=Math.max(0,Math.min(79,(z+16)*79/32));
const ix=Math.min(78,Math.floor(a)),iy=Math.min(78,Math.floor(b)),u=a-ix,v=b-iy,i=iy*80+ix;
return .016*((mountainDEM[i]*(1-u)+mountainDEM[i+1]*u)*(1-v)+(mountainDEM[i+80]*(1-u)+mountainDEM[i+81]*u)*v);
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
var snowGround = o.physical ? (o.groundSnow??0) : Math.max(c.snow, o.tempC !== undefined && o.tempC < -1 && cover > 0.6 ? 0.4 : 0);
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

var SKY_VEC3 = ["east", "north", "up", "land", "framing", "sunDir", "moonDir", "lightDir", "lightCol", "sunCol", "zenith", "horizon", "glow", "ambTop", "ambBot", "ridge"];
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
const bytes = Uint8Array.from(atob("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"), c => c.charCodeAt(0));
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
for(let i=0;i<6400;i++)data[((208+(Math.floor(i/80)%40))*256+i%80+80*Math.floor(i/3200))*4+2]=mountainDEM[i];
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

export { SkyRenderer, buildSkyTarget, QUALITY, landState, skyClock };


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
set hass(h){this._hass=h;const e=h.states[(this.options||this.config)?.entity];const k=JSON.stringify([h.config?.time_zone,h.config?.latitude,h.config?.longitude,h.config?.elevation,labObservations(h,this.options||this.config||{},e?.attributes||{}),e?.attributes?.humidity,e?.attributes?.wind_speed_unit,e?.state,e?.attributes?.cloud_coverage,e?.attributes?.wind_speed,e?.attributes?.wind_bearing,e?.attributes?.temperature_unit,e?.attributes?.temperature]);if(k!==this.key){this.key=k;this.dirty=true}}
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
? labObservations(this._hass,this.options||this.config,a) : null;
const sceneTime=(this.dirty||!this.target||now-(this.targetAt||0)>60000)?this.previewTime(loc,selected):this.sceneTime;this.sceneTime=sceneTime;const view=labCamera(this,rect),hfov=view.hfov;if(this.dirty||!this.target||now-(this.targetAt||0)>60000){this.target=buildSkyTarget({...obs,city:num(this.config.city_glow),yaw:0,t:sceneTime,physical:true,discScale:Number(this.$('scale').value),refractionTempC:selected==='live'&&['°C','°F'].includes(a.temperature_unit)?toCelsius(num(a.temperature),a.temperature_unit):10,pressureRatio:Math.exp(-Math.max(0,Number(loc.elevation)||0)/8400),observerKm:(Number(loc.elevation)||0)/1000,aerosol:selected==='live'?1+Math.max(0,(num(a.humidity)??50)-50)/45:1.2,lat:Number(loc.latitude),lon:Number(loc.longitude),hfov,cond,cloud:selected==='live'?(num(a.cloud_coverage)??undefined):undefined,windMs:windToMs(num(a.wind_speed),a.wind_speed_unit),bearing:bearingDeg(a.wind_bearing)??270});this.targetAt=now}if(!this.current||!moving||this.current.physical!==this.target.physical){this.current=structuredClone(this.target)}else{const duration=Math.max(1000,Math.min(30000,Number(this.config.weather_transition_duration)||8000));const k=1-Math.exp(-dt*1000*4/duration);for(const [key,value] of Object.entries(this.target)){if(typeof value==='number'){let old=this.current[key];if(key==='moonPhase'||key==='moonLightAngle'||key==='moonPole'){const delta=Math.atan2(Math.sin(value-old),Math.cos(value-old));this.current[key]=old+delta*k}else this.current[key]=lerp(old,value,k)}else if(Array.isArray(value)){this.current[key]=value.map((n,i)=>lerp(this.current[key][i],n,k));if(['sunDir','moonDir','lightDir'].includes(key))this.current[key]=v3norm(this.current[key]);}}}if(moving){this.t+=dt;this.wind=this.wind.map((v,i)=>(v+this.current.windDir[i]*this.current.windSpeed*dt)%4096)}const frame=cameraState(this,this.current,view,now);r.draw(frame,{trackGPU:adaptive&&moving,time:this.t,wind:this.wind,...stormPulse(this,frame,hfov,moving && this.target.physical && this.target.lightning),...view,front:-.096,par:[0,0],snap:!moving&&!this.travel});if(r.failed)throw Error('Błąd renderera');this.measure?.(now);this.canvas.style.visibility='visible';this.startFade?.();drawGuide(this,frame,view,rect.width,rect.height);if(this.dirty||now>=(this.nextStatus||0)){
this.nextStatus=now+1000;
this.$('status').textContent=cond+(obs?
' · '+(obs.visibilityKm===undefined?'zamglenie szacowane':'widoczność '+Number(obs.visibilityKm.toFixed(3))+' km')
+' · '+(obs.groundSnow===undefined?'śnieg na gruncie: brak danych':obs.snowCm!==undefined?'pokrywa '+Number(obs.snowCm.toFixed(2))+' cm':'pokrywa '+Math.round(obs.snowPercent)+'%')
+' · '+(obs.precip===undefined?'opad wg stanu':Number(obs.precip.toFixed(2))+' mm/h'):'')+' · WebGL '+(r.gl2?'2':'1')+' · '+(pace?mode+' → ':'')+r.quality+' '+this.canvas.width+'×'+this.canvas.height+
(pace?.stats&&moving?' · '+pace.stats:'')+(moving?' · animacja':' · statycznie')+' · Księżyc '+(this.target.moonFrac*100).toFixed(1)+'%'+(this.target.physical?' · az. '+this.target.moonAzDeg.toFixed(2)+'° · wys. geom. '+this.target.moonAltDeg.toFixed(2)+'° · poz. '+this.target.moonApparentDeg.toFixed(2)+'° · Ø '+(120*this.target.moonRadius/RAD).toFixed(1)+'′ · od środka Ziemi '+Math.round(this.target.moonDistanceKm)+' km':'')+' · kąt '+Math.round(this.target.moonLightAngle/RAD)+'° · '+new Intl.DateTimeFormat('pl-PL',{timeZone:loc.time_zone||undefined,dateStyle:'short',timeStyle:'short'}).format(sceneTime);}}catch(e){this.overlay.style.display='none';this.canvas.style.visibility='hidden';this.endFade?.();this.$('status').hidden=false;this.$('status').textContent='Tryb awaryjny CSS: '+e.message;}this.dirty=false}
}
if(!customElements.get('dwb-cielo-lab'))customElements.define('dwb-cielo-lab',DwbCieloLab);

window.customCards=window.customCards||[];
if(!window.customCards.some(c=>c.type==='dwb-cielo-lab'))window.customCards.push({type:'dwb-cielo-lab',name:'Dynamic Weather Background · Classic / WebGL',preview:true});
