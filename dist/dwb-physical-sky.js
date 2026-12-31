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
const [lunarOrbitTerms,lunarLatitudeTerms]=JSON.parse(await skyInflate("eNpNUwuywkAIu9B2hs/yO4vj/a/xAm7bp1XbQJYQ8PP50KLF+LhkRux1CRWZmn3XR4BfHWSJTRLrUq9i5hPrt1sqN63MyhORRjsqrM65LgNHbAI8lIvTmH3txOsQmnIxb1X84sC6y/eXZZQu2c6Wg0PU6LIgd9waauVhDI5jOisoVG9GF9kWlt3jtvQjaULXphLFvZQLIcKnv0t3CNIoY+thDEFJU4HveLwauWwKp5hU+PTG05uY5KIH6kyqpBXl3pn7MZs8bOqmnHQdmLR9xrl0p3fRtN0dsauPjLuhgLnwTCgPPPo8YJhSyj49/pIN9HWlRg18zKrEyNkh5/awA5u0PRfM/fTdH62COtix7agb4emth93oHmj3ou62eOOkewa/WXsWhBPpu3zSMMmiZ/BTUWscMf8CPxvEy6CKRR6TQU8C+3UdSISXvhNDVqhovCVxjm3+pwHXdol37XmpWOiz7H0G17uBIJS4P3E8Z46us4kNYGTvkncJnaHIUY7J0TO5FqFq9W/7uf8Q/5Ybz3L+mb+E7pXc3i2fK4O+3+8fLlPR5w==").text());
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
const starBytes=new Uint8Array(await skyInflate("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").arrayBuffer()),starRaw=new Uint8Array(8185);for(let j=0;j<5;j++)for(let i=0,v=0;i<1637;i++){v=(v+starBytes[j*1637+i])&255;starRaw[i*5+j]=v}const starData=String.fromCharCode(...starRaw);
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
function skyInflate(b){return new Response(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("deflate")))}
const skyDeflate = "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";
const labGLSL = (await skyInflate(skyDeflate).text()).split("\0");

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
const TOUCH_BUDGETS=SKY_BUDGETS.map(b=>b.tier==='high'?{...b,fps:30}:b);
const DESKTOP_BUDGETS=[
{tier:'low',pixels:720000,fps:15,cssScale:.72},
{tier:'medium',pixels:1100000,fps:24,cssScale:.84},
{tier:'medium',pixels:1650000,fps:30,cssScale:1},
{tier:'high',pixels:2400000,fps:30,cssScale:1},
{tier:'high',pixels:2400000,fps:60,cssScale:1}
];
class SkyPacing {
constructor(q,v){
this.mode=q;
this.desktop=q==='auto'&&!v;
this.ceiling=q==='p30'?2:4;
this.level=q==='p30'?1:3;
this.hold=0;
this.retry=[];
this.reset();
}
reset(){
this.next=0;
this.start=null;
this.stats='';this.bad=this.gpuBad=0;this.ui=0;this.cause='';
this.stable=0;
}
get budgets(){return this.desktop?DESKTOP_BUDGETS:this.mode==='auto'?TOUCH_BUDGETS:SKY_BUDGETS}
get budget(){return this.budgets[this.level]}
get period(){return 1000/(this.mode==='p30'?15:this.budget.fps)}
due(t){
if(t+.5<this.next)return false;
this.next=this.next && t-this.next<this.period ? this.next+this.period : t+this.period;
return true;
}
sample(t,b,g=null,ui=0){
if(this.start===null || t-this.previous>5000){
this.bad=this.gpuBad=0;this.ui=0;this.previous=t;this.start=t+4000;this.drawn=null;
this.frames=this.blocked=0;this.gaps=[];
this.stable=0;
return;
}
this.previous=t;
if(t<this.start){this.drawn=b?null:t;return}
this.ui=Math.max(this.ui,ui);
if(b)this.blocked++;
else {
this.frames++;
if(this.drawn!=null)this.gaps.push(t-this.drawn);
this.drawn=t;
}
const e=t-this.start;
if(e<2000)return;
const f=this.frames*1000/e;
const a=this.gaps.sort((a,b)=>a-b);
const p=a[Math.ceil(a.length*.95)-1]||0;
const l=a.filter(ms=>ms>this.period*1.5+.5).length;
this.stats=this.frames?f.toFixed(1)+' kl./s · '+Math.round(e/this.frames)+' ms'+(p?' · P95 '+Math.round(p)+' ms':''):'GPU zajęte';
const r=f*this.period/1000;
const m=this.blocked/Math.max(1,this.frames+this.blocked);
const F=r<.82||m>.18||(l>=3&&l>a.length*.12),G=g>this.period*1.15;
const U=this.ui===2||F&&(this.ui===1||g>0&&g<this.period*.8);
const o=G||F&&!U;
this.cause=G?'GPU':U?'UI':F?'klatki':'OK';
this.stats+=' · '+this.cause;
this.bad=o?this.bad+1:0;this.gpuBad=G?this.gpuBad+1:0;
const A=this.mode==='auto';
const s=!U&&!o&&(A?r>.94&&m<.08&&l<=Math.max(1,a.length*.08)&&p<=this.period*2+.5:r>.97&&m<.02&&l<=1&&p<=this.period*1.5+.5);
const n=this.budgets[this.level+1];
const h=!g||!n||g*n.pixels/this.budget.pixels*(n.tier===this.budget.tier?1:2.2)<800/(this.mode==='p30'?15:n.fps);
this.headroom=h;
this.stable=A&&this.level>=this.ceiling?0:s&&h?this.stable+1:A&&!o&&h?Math.max(0,this.stable-.25):0;
if((this.gpuBad>=3||this.bad>=6) && t>=(this.downAt||0) && this.level>0){
this.bad=this.gpuBad=0;
this.retry[this.level]=t+300000;
this.level--;this.next=t+this.period;this.drawn=null;
this.downAt=t+20000;this.hold=t+60000;this.start=t+4000;
this.stable=0;
}else if(s&&h&&this.stable>=(g?15:30) && t>=this.hold && t>=(this.retry[this.level+1]||0) && this.level<this.ceiling){
this.level++;this.next=t+this.period;this.drawn=null;
this.stable=0;
this.downAt=t+10000;this.hold=t+30000;this.start=t+4000;
}
this.start=Math.max(this.start,t);
this.frames=this.blocked=0;this.gaps=[];this.ui=0;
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
antialias: true,
depth: true,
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
this.plants = null;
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
this.ground = globalThis.DWBPhysicalGround?.(this);
this.cloudShadow=globalThis.DWBPhysicalCloudShadow?.(this,SKY_PRECISION+SKY_COMMON,SKY_FRAG,CLOUD_PASS);
}
_noiseTexture(gl) {
const size = 256;
const rnd = mulberry32(20261215);
const r = new Uint8Array(size * size);
for (let i = 0; i < r.length; i++) r[i] = (rnd() * 256) | 0;
this.landNoise=r;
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
const frag=this.cloudShadow?.extend(SKY_FRAG)||SKY_FRAG;
const main = this._program(SKY_VERT, defines + (this.ground?.shader(frag)||frag));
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
this.cloudShadow?.configure(q);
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
const cache=u.values??={};
const changed=(n,x,y,z)=>{
const a=cache[n]??=[];
if(a.length&&Object.is(a[0],x)&&Object.is(a[1],y)&&Object.is(a[2],z))return false;
a[0]=x;a[1]=y;a[2]=z;return true;
};
const f1 = (n, x) => u[n] && !Object.is(cache[n],x) && (cache[n]=x,gl.uniform1f(u[n], x));
const f2 = (n, x, y) => u[n] && changed(n,x,y) && gl.uniform2f(u[n], x, y);
const f3 = (n, a) => u[n] && changed(n,a[0],a[1],a[2]) && gl.uniform3f(u[n], a[0], a[1], a[2]);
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
this.cloudShadow?.bind(u);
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
v.gpu?.begin('clouds');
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
v.gpu?.end();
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
if(s.physical>.5&&v.scenery>.5)this.plants??=globalThis.DWBPhysicalPlants?.(this,this.cloudShadow?.extend(SKY_PRECISION+SKY_COMMON)||(SKY_PRECISION+SKY_COMMON),SKY_FRAG);
v.gpu?.begin('sky');
if(s.physical>.5&&v.scenery>.5)this.cloudShadow?.update(s,v);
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
this.ground?.bind(u,s,v);
gl.drawArrays(gl.TRIANGLES, 0, 3);
if(s.physical>.5&&v.scenery>.5&&v.plants!==false){
this.plants?.draw(s,v);
}
v.gpu?.end();
this.clearFence();
if(v.trackGPU && this.gl2)this.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
}
dispose() {
this.plants?.dispose();
this.ground?.dispose();
this.cloudShadow?.dispose();
this.autoGpu?.dispose();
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
export { SkyRenderer, SkyPacing, buildSkyTarget, QUALITY, landState, skyClock, stormPulse };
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
hMin:-.145,hMax:.94,scenery:2};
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
card.shadowRoot.innerHTML = `<style>:host{display:block}ha-card{position:relative;min-height:75vh;overflow:hidden;background:linear-gradient(#24466c,#94b4cc);color:white}[hidden]{display:none!important}canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.controls{position:relative;padding:12px;background:#102238dc;border-radius:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center}select,input,button{font:inherit;max-width:100%}label{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap}p{position:relative;margin:8px;padding:12px;background:#102238aa;border-radius:12px;width:fit-content}#previewPanel>summary{position:sticky;top:0;z-index:2;width:fit-content;padding:12px;cursor:pointer;background:#102238dc;border:1px solid #ffffff40;border-radius:12px}#previewPanel>summary:focus-visible{outline:2px solid #8bdcff;outline-offset:2px}#previewPanel[open] .collapsed-label,#previewPanel:not([open]) .expanded-label{display:none}#previewPanel:not([open])>summary{margin-left:auto}#previewPanel[open]>summary{margin-bottom:6px}</style><ha-card><canvas></canvas><details id="previewPanel" open><summary><span id="panelExpandedLabel" class="expanded-label">Ukryj ustawienia</span><span id="panelCollapsedLabel" class="collapsed-label">Ustawienia</span></summary><div class="controls"><b>Dynamic Weather Background</b><label>Silnik <select id="engine"><option value="physical" selected>WebGL · Physical Sky</option><option value="classic">Classic · Canvas 2D</option></select></label><label>Pogoda <select id="cond"><option value="live">Na żywo</option><option value="sunny">Słonecznie</option><option value="sunshower">Deszcz ze słońcem</option><option value="cirrostratus">Chmury lodowe</option><option value="partlycloudy">Częściowe zachmurzenie</option><option value="cloudy">Pochmurno</option><option value="rainy">Deszcz</option><option value="pouring">Ulewa</option><option value="snowy">Śnieg</option><option value="snowy-rainy">Deszcz ze śniegiem</option><option value="hail">Grad</option><option value="fog">Mgła</option><option value="lightning">Burza</option><option value="lightning-rainy">Burza z deszczem</option><option value="clear-night">Pogodna noc</option><option value="windy">Wietrznie</option><option value="windy-variant">Wietrznie i pochmurno</option><option value="exceptional">Nietypowa pogoda</option></select></label><label>Tarcze Physical Sky <select id="scale"><option value="1">1×</option><option value="3">3×</option><option value="6" selected>6×</option><option value="12">12×</option></select></label><label>Jakość <select id="quality"><option value="auto" selected>Auto</option><option value="p30">P30</option><option>lite</option><option>low</option><option>medium</option><option>high</option><option>cinema</option></select></label><label>Pora <select id="period"><option value="auto">Automatyczna</option><option value="live">Aktualna</option><option value="dawn">Świt</option><option value="day">Dzień</option><option value="dusk">Zmierzch</option><option value="night">Noc</option><option value="custom">Własna data i godzina</option></select></label><label>Data <input id="date" type="date"></label><label>Godzina <input id="hour" type="time" value="12:00"></label><label><input id="motion" type="checkbox" checked> Animacja</label><button id="reset" type="button">Na żywo</button></div><p id="status">Inicjalizacja</p></details></ha-card>`;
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
ui?.autoGpu?.(this.renderer);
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
const meter=ui?.autoGpu?.(r,pace,moving)||this.gpu;
if(!this.dirty&&!moving&&!this.travel&&now-(this.targetAt||0)<60000)return;
if(pace&&moving){
if(!pace.due(now))return;
const busy=r.pending();
pace.sample(now,busy,meter?.reading?.(),meter?.hint?.(pace.period));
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
const sceneTime=(this.dirty||!this.target||now-(this.targetAt||0)>60000)?this.previewTime(loc,selected):this.sceneTime;this.sceneTime=sceneTime;const view=labCamera(this,rect),hfov=view.hfov;if(this.dirty||!this.target||now-(this.targetAt||0)>60000){this.target=buildSkyTarget({...obs,city:num(this.config.city_glow),yaw:0,t:sceneTime,physical:true,discScale:Number(this.$('scale').value),refractionTempC:selected==='live'&&['°C','°F'].includes(a.temperature_unit)?toCelsius(num(a.temperature),a.temperature_unit):10,pressureRatio:Math.exp(-Math.max(0,Number(loc.elevation)||0)/8400),observerKm:(Number(loc.elevation)||0)/1000,aerosol:selected==='live'?1+Math.max(0,(num(a.humidity)??50)-50)/45:1.2,lat:Number(loc.latitude),lon:Number(loc.longitude),hfov,cond,cloud:selected==='live'?(num(a.cloud_coverage)??undefined):undefined,windMs:windToMs(num(a.wind_speed),a.wind_speed_unit),bearing:bearingDeg(a.wind_bearing)??270});this.targetAt=now}if(!this.current||!moving||this.current.physical!==this.target.physical){this.current=structuredClone(this.target)}else{const duration=Math.max(1000,Math.min(30000,Number(this.config.weather_transition_duration)||8000));const k=1-Math.exp(-dt*1000*4/duration);for(const [key,value] of Object.entries(this.target)){if(typeof value==='number'){let old=this.current[key];if(key==='moonPhase'||key==='moonLightAngle'||key==='moonPole'){const delta=Math.atan2(Math.sin(value-old),Math.cos(value-old));this.current[key]=old+delta*k}else this.current[key]=lerp(old,value,k)}else if(Array.isArray(value)){this.current[key]=value.map((n,i)=>lerp(this.current[key][i],n,k));if(['sunDir','moonDir','lightDir'].includes(key))this.current[key]=v3norm(this.current[key]);}}}if(moving){this.t+=dt;this.wind=this.wind.map((v,i)=>(v+this.current.windDir[i]*this.current.windSpeed*dt)%4096)}const frame=cameraState(this,this.current,view,now);r.draw(frame,{gpu:meter?.sample(r,now),trackGPU:adaptive&&moving,time:this.t,wind:this.wind,...stormPulse(this,frame,hfov,moving && this.target.physical && this.target.lightning),...view,front:-.096,par:[0,0],snap:!moving&&!this.travel});if(r.failed)throw Error('Błąd renderera');this.measure?.(now);this.canvas.style.visibility='visible';this.startFade?.();drawGuide(this,frame,view,rect.width,rect.height);if(this.dirty||now>=(this.nextStatus||0)){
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
