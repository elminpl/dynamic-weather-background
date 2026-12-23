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
const mountainDEM=new Uint8Array(await skyInflate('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').arrayBuffer());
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
this.cloudShadow=globalThis.DWBPhysicalCloudShadow?.(this,SKY_PRECISION+SKY_COMMON,SKY_FRAG,CLOUD_PASS,mountainHeight(0,0)+(this.ground?.0022:.035));
}
_noiseTexture(gl) {
const size = 256;
const rnd = mulberry32(20261215);
const r = new Uint8Array(size * size);
for (let i = 0; i < r.length; i++) r[i] = (rnd() * 256) | 0;
this.landNoise=r;this.dem=mountainHeight;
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
if(s.physical>.5&&v.scenery>.5&&(!this.plants||this.plants.mountain!==(v.scenery<1.5))){this.plants?.dispose();this.plants=globalThis.DWBPhysicalPlants?.(this,this.cloudShadow?.extend(SKY_PRECISION+SKY_COMMON)||(SKY_PRECISION+SKY_COMMON),SKY_FRAG,v.scenery<1.5);}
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
