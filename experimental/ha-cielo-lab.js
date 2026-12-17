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

const escapeHtml = (s) =>
String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (e0, e1, x) => {
const k = clamp((x - e0) / (e1 - e0), 0, 1);
return k * k * (3 - 2 * k);
};
const NO_VALUE = new Set(["unavailable", "unknown", ""]);

const num = (v) => {
if (v === null || v === undefined || v === "") return undefined;
const n = Number(v);
return Number.isFinite(n) ? n : undefined;
};


function numberLocale(hass) {
switch (hass?.locale?.number_format) {
case "comma_decimal":
return "en-US";
case "decimal_comma":
return "de";
case "space_comma":
return "fr";
case "quote_decimal":
return "de-CH";
case "system":
return undefined;
default:
return hass?.locale?.language || hass?.language;
}
}

const _formatters = new Map();
function cachedFormatter(kind, locale, options) {
const key = `${kind}|${locale}|${JSON.stringify(options)}`;
let f = _formatters.get(key);
if (!f) {
try {
f = kind === "n" ? new Intl.NumberFormat(locale, options) : new Intl.DateTimeFormat(locale, options);
} catch (err) {
f = kind === "n" ? new Intl.NumberFormat(undefined, options) : new Intl.DateTimeFormat(undefined, { ...options, timeZone: undefined });
}
_formatters.set(key, f);
}
return f;
}

function formatNumber(hass, value, digits = 0) {
if (value === undefined || value === null || !Number.isFinite(value)) return "";
const f = cachedFormatter("n", numberLocale(hass), {
minimumFractionDigits: digits,
maximumFractionDigits: digits,
useGrouping: hass?.locale?.number_format !== "none",
});
const rounded = Math.round(value * 10 ** digits) / 10 ** digits;
return f.format(Object.is(rounded, -0) ? 0 : rounded);
}

function timeZoneOf(hass) {
const tz = hass?.locale?.time_zone;
if (tz === "server") return hass?.config?.time_zone || undefined;
return undefined; // "local" or unset delegates to the browser time zone.
}

function hour12Of(hass) {
const f = hass?.locale?.time_format;
if (f === "12") return true;
if (f === "24") return false;
return undefined; // "language" or "system" defers to locale defaults.
}

function dateLocale(hass) {
return hass?.locale?.time_format === "system" ? undefined : hass?.locale?.language || hass?.language;
}

function dateParts(ms, hass) {
const f = cachedFormatter("d", "en-CA", {
timeZone: timeZoneOf(hass),
year: "numeric",
month: "2-digit",
day: "2-digit",
hour: "2-digit",
minute: "2-digit",
hourCycle: "h23",
});
const p = {};
for (const part of f.formatToParts(new Date(ms))) p[part.type] = part.value;
const hour = Number(p.hour) % 24;
return { key: `${p.year}-${p.month}-${p.day}`, hour, minute: Number(p.minute) };
}

function formatTime(ms, hass) {
return cachedFormatter("d", dateLocale(hass), {
timeZone: timeZoneOf(hass),
hour: "numeric",
minute: "2-digit",
hour12: hour12Of(hass),
}).format(new Date(ms));
}

function formatHour(ms, hass) {
const h12 = hour12Of(hass);
const probe = cachedFormatter("d", dateLocale(hass), { hour: "numeric", hour12: h12, timeZone: timeZoneOf(hass) });
const uses12 = probe.resolvedOptions().hour12;
if (uses12) return probe.format(new Date(ms));
return cachedFormatter("d", dateLocale(hass), {
timeZone: timeZoneOf(hass),
hour: "2-digit",
minute: "2-digit",
hour12: false,
}).format(new Date(ms));
}

function formatWeekday(ms, hass, style = "short") {
return cachedFormatter("d", dateLocale(hass), { timeZone: timeZoneOf(hass), weekday: style }).format(new Date(ms));
}

function formatDayLong(ms, hass) {
return cachedFormatter("d", dateLocale(hass), {
timeZone: timeZoneOf(hass),
weekday: "long",
day: "numeric",
month: "long",
}).format(new Date(ms));
}

function formatDayShort(ms, hass) {
return cachedFormatter("d", dateLocale(hass), {
timeZone: timeZoneOf(hass),
weekday: "short",
day: "numeric",
month: "short",
}).format(new Date(ms));
}

function formatMonthDay(ms, hass) {
return cachedFormatter("d", dateLocale(hass), {
timeZone: timeZoneOf(hass),
day: "numeric",
month: "long",
}).format(new Date(ms));
}

const capitalize = (s) => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);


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
const fromCelsius = (v, unit) => (isFahrenheit(unit) ? (v * 9) / 5 + 32 : v);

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

function cardinal(deg, hass) {
if (deg === undefined) return "";
const letters = CARDINAL_LETTERS[langOf(hass)] || CARDINAL_LETTERS.en;
const c = CARDINALS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
return c.replace(/[NESW]/g, (l) => letters[l]);
}


const srgbToLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const linToSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

function hexLin(hex) {
const v = parseInt(hex.slice(1), 16);
return [srgbToLin(((v >> 16) & 255) / 255), srgbToLin(((v >> 8) & 255) / 255), srgbToLin((v & 255) / 255)];
}

function linCss(c, scale = 1) {
const ch = (x) => Math.round(clamp(linToSrgb(clamp(x * scale, 0, 1)), 0, 1) * 255);
return `rgb(${ch(c[0])}, ${ch(c[1])}, ${ch(c[2])})`;
}

const TEMP_STOPS = [
[-12, "deep-purple", "#673ab7"],
[-4, "indigo", "#3f51b5"],
[2, "blue", "#2196f3"],
[8, "light-blue", "#03a9f4"],
[13, "cyan", "#00bcd4"],
[18, "green", "#4caf50"],
[23, "amber", "#ffc107"],
[28, "orange", "#ff9800"],
[33, "deep-orange", "#ff5722"],
[38, "red", "#f44336"],
];
const tempStopColor = (stop) => `var(--${stop[1]}-color, ${stop[2]})`;

function tempColorVar(celsius) {
let best = TEMP_STOPS[0];
for (const s of TEMP_STOPS) if (Math.abs(s[0] - celsius) < Math.abs(best[0] - celsius)) best = s;
return tempStopColor(best);
}

function tempGradientCss(lo, hi, unit, direction = "to top") {
const span = Math.max(hi - lo, 0.001);
const stops = TEMP_STOPS.map((s) => {
const pos = ((fromCelsius(s[0], unit) - lo) / span) * 100;
return `${tempStopColor(s)} ${pos.toFixed(1)}%`;
});
return `linear-gradient(${direction}, ${stops.join(", ")})`;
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
const starData = atob("AEmSZvYAWfdy5wCq51jpAM3xDv8A8/fi7QF+KV+JAaFUH5MBrL7w1QIB6gDzAloVmKkCmRy99wKa5RPnAwo3A+oDQjRR6gN083PFA5CjvdsEkJIhqwSpweHSBKzD1Z0E99EP9wWWupjxBZymduEFnKZ06gWmTYrxBd5ZgNoGji/04QaTTKfJBtspsOQG/ivkvgc0UGiVB1m+de0HekfW8Qe1rkfhB7pC4foHwOZrjQfb8On1B/NEq+kIaiKD3QioCsrmCK5IfPkIulI5wwjbOmzpCWz+X/cJb1bu8wnHU9/1ChNUK+0KFVZaiQoXNsHSCiwhTuQKa9ZA4QsxCznlC8C9j7wMKLFu0Qwy8YXFDDh6rN0MW0Mw2QxmMqmPDKROb+IMtB3q7Qy9KsvtDRwi9u0NXr8/+w14ngzbDiEmxvEOPVLR/A6jQMD1DvD0XcUPOes9/Q9BVaqiD0dg5fUPlUCU8w+2wmW+EAgIvfYQObo21RBEFdPFELNUPe0RNTrj2xFfrplJEWxFKMYR4jm1+RIIB87mEhg8m/sSQ/rA/hJuSBfREoDpVsQSvQ0G3BN78M3qE9HxTc0UGioRuxQvG3DRFDAEiewUNL4m5xRWWo25FGEdmKIUb5/L7BSdtprMFJ9hr/kUvt/2/hTUvJz0FPchj/IVHahwqhVW4gbXFa5k2OoVsgPuyRW+TX75FfJm/9EWBzwzjhYi1lbpFpwhXo0W2DXY8hcCJOT6FwgxwqoXiCsZ/BelDJXkF68+6PYYRba+wRhdMKzzGGkwI9EZM55b2RnjR4H2GfLuhfEaIbwo2RpXDAjhGoBf3OIa/H7zixsK6lLzG1rX2fkbtgf09BxaAHjZHF7vHvMcX57q2RxpwwDyHJDHUt0c2Dkq+x0IBJrCHQ8naOkdLexK2R0xRgPbHVMOYuIdWuWW4x1un9byHdopmO0eD9Hq5R44JsXBHk+VPvYeUzZ/2h5ZT37PHmjiIfQefjHc7x77SwrUH13zWNUfscauqh/IOGjqH8mk4fof1TIJ/R/cHlrpH/MMq/EgaAXRnyBt3mfaINpMGawg7Dc9viD8UKX1IXQ6P4khnEaP0yGwP8zNIgI4Vu0iERwO5SIfac3xIibWxssiph3u8SLR83XyI0Tf/PQjVDCs9iNxBMv0I3jhDs8jisK/3COOXV/xI54pUOcj0D2f+iRTRumDJGkM18Qk1Q3XyST9Rcf5JStVP9slOUZp6SU5pn7zJVFTvOslb0RC5iVx+MjxJX0SZt0l2/KMzCYC4TzZJn1EiuEmjgCS4yaYxrntJ4PSlPkniTBO+Sedyu/tJ6JD9rEnsPIdxCfbo9XNJ+Et68kn+iJLySgJPI7LKAkizOEoJiKo0SgvWhf0KDTuyucoPCIP2ShU3u/bKGaWa78ocSJIqSikyn/hKL0iNcEoy8yE3CjOXTHnKPRlcuopjNz/6SmgLViqKaf7zOQqKFbo/io1WbP5Kkk456kqUezKrypyqK7vKnwy59Eqp93Y6SrKEcO5KtOnme4q5qkj/is6CIXRK3VUIfsrgB9o5SvWR5zZLDVD29EsmMRH+izH9kfSLSUNLfQtKMPa1S068Wr1LTunJ7wtUDmT7S1RRNncLWL1HuQtbgym4S2EtsfaLZmrqeUtvB1E+i3Zz+/BLelHh+kuLxY6zS5JJub9LkwxKf0ugEIh8S6+GPPNLvHPn9Yu8xjP8i8tH7XaLzMZf+EvWCBy4i9aFjbqL2YU7fUvuRdE/S+/FrPNL8EbR8UvwxaSujAaFwjyMFX/8P4woNWr7TCvFR3qMLaxt7kw/dSJzTEBDnPaMQ0Xe14xIPs70TEwOrDdMXMRy+IxdOuo1TGV7sL6MaYWo+ox2+QG5zHhxHbiMi0gpuEywvtf0TOHCeazM4o1UfYzqgyo4TPFB/nJNAEURPc0BjQz9jQS+D/iNEdeWtk0UAN5yTRtDnDqNLATON00zS8rpjTaTHLhNRMCcOY1NDXj+TVS7ivyNZbjfPk1l/XM8TWvPlOzNcY6a8014h606jXxVfbUNh7Nie02JRXo6TZO4C+2NlCuQ/M2fjqlsTaFSWL6NqgahPw2u/jEojb2843ZNw8WL/I3he8f4Tei6PS5N7DtmOE3sgQS5Te4NrvyN8egc/Y36/RWQThNQWtEOHHOX/U4d/ZEwTiRL3buOLw5B/M4wx9t/DjQ7UPhOPjhy/E5NP918TllBQr5OZf05dw5rRi5+zmv/Je5ObwCoPE5zQkIeToCKK95OhsEZ+k6Px8z8Tpb4nqsOp/+cvc6zgh22TrizY7VOwP1nug7Bv+TkTsPGnLnOyctyPI7J+anmjtQpyHLO4YNf+E7kPd38TuVDiG5O5r4V/s7oPhM+Tug+R7pO6L3mKE7xf5KeTvlDTfdPAceEqk8OfxNyTw/9b7yPE0F3ek8Ys+KoTyU/T15PJj+Zfk8rReE8TzjAhn9PT3gE8M9S6KD4j2u6uzCPb23YNI90/JAiT4MIvD1PhM3uew+JBH+8T4xsB/tPmXNIrU+aDUO9z514k7NPn03rdU+qAKj9j7Hz+7xPtAnRek+86ZG7T8AHNbjPxVPOvo/JAqJTj8zyzX9P1zr2so/kM3S4T+lJOnxP9nDHNU/6k00zT/rP+yCP/M07KE//UFV50AD+6HtQFTw7vlAbA242kCyHKTqQLwhFtxA4+iO+kEY6sLpQVfLBflBWRUB4UHVsdPxQh8UNeFCJRbx+UKk9xPWQqUgAr9CvCn05ULN7H35QvHOBuVDWmKW8UN9U+3hQ4770P9DnNU/sUPu0HPURAnmd4lEFSAFr0Q6BojiREK1DyJEbUYZ/0UC0arhRSD1/8lFJhy/2UWq3rLhRdkKbuFGOLSp4UY731fpRobkndVGtBdTgUa3wpGxRrzmEOVG/Ovi9kb+PG31R0kOE+lHzyO+tkfSEtDtSAfoOgFIDRJXu0g4VInySGoLbvZIggNu7UiRp+m6SNzRxMFI3bO95EjhuAStSQY7bP5JC88g/kliME3CSYXjPfFJoN2b10mi7uHeSbcSvvJJ5ONd60n67Af9Sfvnv+FKAbq2/0ovUxbkSj5AIvlKbNbMcUqubXruSvnYRsdLL/n5+Us03huxS1bpxNlLXLl8+ktmHUHUTCnad4RMOZu9zUw9x5rxTHz5+f1MpisE5ky9N+z+TMf/TdlM5r2A6k0Ev77xTRPAhOZNM9qG4U1Fu1nxTU3Z7dFNndhZ702f3tf3TamfWtRNt8s+p03iF4bCTezLwulN9kZZ+k383RPxTf7cg+FOPh9Dw06e5PT5TvPWU5lPOg0x/U8+J4nNT2pF/elPfgvKqU+sDLLmT9gtNNpP3cJrvk/3ERPuT/nfQfJQINP37FAxdTT/UK3rWPZQuOBK41DRLVp5UPXXp+lRArVK/lEOJkDeUU/ORelRetvt8VGS2eHJUaExL/NRpwduS1GuyYXxUdnqS/5SAPJr1VIamL7VUlBTf/pSXikU3VJo15jvUnTW0tJSkiKzxFK2ygDHUrkn3G1S3hpT9lM32x3hU0O9DPVTbL4N2VNu3KW9U/PGS81UB8i76VQauXHpVCW7l9lULSYR+lTDtKbBVMbfdtxU69Tc8lUFuffhVUn6xP1VT+XV6lVkpZnxVY3+BfZVvANS5lX1J4f9VfjHHJBWrd1vq1a+nmrhVtZJQPFW3PvC5VbwqNHzVvDkoeFXB7yugVdW7Z70V1rHqOdXXsLd8leBGRnrV7TpjP1Xu8zy8VfVxp7lWEUNEMZYoJKb01iiy93iWQGRzuVZI9D+9llWq16FWVe7CvFZZT1s31nl+nLRWemh8c1at1ZavFudrYD1XAfC3dpcBwgd2Vw5BMHlXGTV9fRcc+5C/lx2zcnUXHxbfO1cf7S8wVyOqwLhXI69qMxcqby18lzA6VP1XOC0dvFdBQTV4V0HHojpXRXQzsldGfW27F06w1jUXUcZ0tVdSLIygV2EvoXRXZTsvORdoyjn1V2jr0PpXaYJIbxd8ghN4V4wv5D5XlHYl9ZfH6nByV8uCHW1XzTYovJfWbUF6V92q8T5X7sQ3dpf3ERTsmAExVTjYB07bNNgb6GT0mB0YC72YKVDEcFgvb0FzWDqmL/jYQGbr+lhEAc+/WEpNrDtYWzCO5dhbts572GUSWTiYdlfevNh8VpU62HzrCPBYfjAMfpiAadg0WJZnNp6Yo4DS9Fix8km/WLNysvrYuFM1PJi4a4q52MKq7OSY1o0V8pjhO749GOk8mn0Y7mnQPRjvjDqt2PS2xP3Y+6xxJlkINb+9GRiJTzlZNvgOfVk6POwjmUv/BDrZTPM3+5ldcZzw2WNruO2ZZtZr8tlpCCq5mWuEBL9ZbD+Uepl2El/s2YWM8TsZiCrxNlmIWNQ7GYxSgfhZjw4WfVmjLnP4maYc6nmZp4Juf1m1gad7mb/qMjpZxb+YNZnUQ4Sw2dX3nPxZ4Ld/ftn3NiC82gLpxrNaCch0KxoYKN1qmkRU/fKaSfq49xpML3N7WlDTOTpaWEk/dVpo9sf9WnB5Pf/ahyyZcFqtAtx72uU7Wvpa/gX18Fr/TIg6mwSDjjmbBT/eelsKBEFcWxBtlHxbI3ubsVtHJxluW1JxBjSbaIhTsJttKjGvm21PQjBbiexve9uLRux8244HDiNbmKwTOluo8TE9W6jOwW3bsCg2/lu9V0/+W8BlrfTb0YwEPJvTugOzm9+09Hmb4quB+tvn6x2ym+gNDTccA+ZnfFwHU+d83Avl97/cD6zm/NwXKhGuXCADTzJcJM5fvJw6Gut9XD5kDXfcP6uJedxSdkE93FMu2rKcVjs9/dxh+gA/HGNLXrscY6r1fdxqLDs5XItpFHxck6ka6FyaKnd73KCpQnxcs6NdeFy+7m3pHL/pG/xc33o+LV0JTCpzXQtrE3MdEM9bel0jiMz4XTAyy/tdUvl+t11XMPz4nVvBSX1dXcIrfp1qfx393WpUDCRdb8cs+J1/1fShXY6Cm/qdkjZL/t2f6c57XbcrCDVdw0/Sa13aN+K4XeTqjjrd9cdMJp33RXyuXgJINnveEz6z+J4ni8Rxni8Nk/yeMbq+8V5EbKB0XkXCJPReWQ91/15dsyR/nmWDvrTebXwjvd5wuba2npNBBD9ern7uvZ662Kaz3sS1mP7ezPSscR7g7LU6XuypmCxe9vyD/F75/7U5Xx7zpbxfJqnsv19Eqch/H1L5ef1fWILv/J9caEawn18CUnWfYVD8819mqj+3H2bxmf0fd0cwet96aD69n4OFLmKfiulSOF+Npwg/n5ZAoLDfm2/weZ+jaNE8X69z8fhfudMXZl/75DB8YAoCWjqgIql9eKAxaYr8YDtDGvdgTmkHNuBcLfz4YF8t92ZgX/c1dKBzd/VtoIStYbRgrGsc6GCvlEcuoLP5w2ZgugiDv2C7y8F/YMgn1nfg0OPNNmDR6T62YOK/w3Rg54Etv2DrxlO9YPMqhnGhAAkwvOERUlV9ISyJsj6hLe21PGEu6ZDWYTKKDTlhMwmJ/qE/LiQ0YVP6IOphYquxn+FtOj344XGmWrJhfRjQNGGADrR24Yd3rqkhi1jlf6GMiAv8Yacna2hhrS699GG+vSh7YcXxyLph2K6X5GHaP3wo4dyDo/yh3WrHvmHkrqU7YgdqUb1iDqfI7GIP6+q6Yh8qx1piQPPpvmJMScr/IlxumXmiXoeN/SJgMbc2ombT5aBiaryb/eJta6v0Ym3q+LpieME1b+J9jZ/qYp6GML3ircryPWKzFAq+4sOD5asixKaP8WLTLmQ8YvIuxTxi+W5BuGL8SdK9oxH3x/9jG/4H+GMcRju44zHJ6bbjM/KPfSM2qrI6Y0bORv9jTOr8vuNYZ9x8Y26oQb2jck5tPKNzAfH943w5fX0jgjfDKyOVMvKoo6xqUPpjuxOHZKO76Q47I8l8CBhjydONNKPjOlI9Y+5E5n8kDDH9dWQWfca75C8BTT5kMtFtuqQ1v8nupDaNOH7kVQznvKRwrP2kZHpTcTvkheyaPmSytEC25L2ttrtkxIY1OuTHkYigZN1zwHek3YWeNaTeMS2uZN9w5jBk4EePv6TiOY2/ZPPXAzvk+Aw/PeT4dEU4ZQg0pjxlGMaKqOUiry/mZTqpW31lQfEIMmVGcBI0ZWgAjLalaS/JeOWA6okUZYdW47JlmnFb+GWd9oOvZaGzEeNluhuSfaXGbQA9JcvI6/zl0Po0f+XgwNt+Zeg8WTel7tJqOqYHhtIPZgu93fbmDVJDvKYP0GM2piIMoD1mJOMy/KYu+z86pjIvn/BmNgXMfWY8q/P4pj9yh/RmQS/vPKZW6zc9Jlux8/hmXDYh/aZfQwD8ZnQSb7Tmfu/sOmZ/b9245ofiQLmmjprp96aWNYP+ZpZ/NX0mv4rMsabCTZ7spsiuD7hm4AqTuObpcQLkZwSubXRnGGpenScYql8PJyTF1rpnKYThsmcvQuc9ZzKvJuRnMvKQNGc5KOYspz99/TTnQ4luvedGM363p1VzfP5nVUmgZWdYBgg7Z2OArHJndiPls6eRtg85p5ZaXaOnmHpMKKeZ/y7/Z54GyrsnoPCB+GfgPnS4p+SXcXvn73CqKGf2sQfsaAs8+L5oFk5ccWgYCOR9qCEAvnloK1DxvOgudwLv6DKJlPtoOm9FtGhTCNe+6GSv5vZoh+6sNGiLOPa6aIvtei8okjAtvGimdMt+6LCL2HFowbyqKGjHaxg2qMjpYn2oyvVIOWjS7vq4aNdnlOpo69mKaqjzcYxuaPgzG7Go/C71/ukCMByuaQey5XppCArE/ukKKuj6qRN8VL7pFs1KOKkb1PcvaSByOrppPMpZcqllm4B/qWmOiv6pdssmdmmE/Gw7aYrJf6RpjAO/cqmP8V0qaZR6vfVpmHAEOmmh6Gv3aaV1/3GpsTDduam39WnyacANBrppxLPD+2nKd4g/qdTwHzrp2Mb+uqndeQD96eXzqPxp5klZsmn1W6j4affCSOlqDYV78qoQgp146iqGc3fqNElE+yo0vsfwakJBl7KqQ/QLdGpENth6akcMrb1qR0d1vapXTxg66mI2/vpqZLoNd2pzqXKqqoJFkbTqh3WdNGqPSY63apGTd36qljrsfmqdtrcqaqUxKL9qrDJZbmqut/UkarsKnT5qwFTStOrEyBv8qsqQXnxqz25/eyrQ9s3/atGyRr5q0yt1eqrouPVmaui49f5q9K/wfKr18up2avg4pvRq/ziUuSsGhg+/Kw6P+jZrEMz5vWszeRT0qzN8bD6rNvYSemtELJO/a04+r+nrWmlbdWtsbjL/K3Ha737revXTvGt7PlUva4tQd7RrjK4q9WuSZAV765W3aDsrm/bmqqukBs9yq6XAXfyrpgr7/Wu71d8pK7044Htry8T9emvN96n6q955cDar4C8XuGvnPQY6q+kYc35r7qcVPuvwjuQ9q/l2mlnsAncSPGwCh6QpLAqAtLJsDToYOSwP86l2bBh4XnisHcQV/awnY/L1LC6wVzxsLs8WtmxDNffqbEizdzesUbw+ZmxjkWW97HxW9v1sgIs8qyyD+bE/bJLN1vEslSRwt2yuFDB87LXdKzcs1Gd1Yaza0Fm8rOErAjPs4fwquuzls87lbPjyeSps/nJ78G0RMPB87RFDnXhtF/Dwca0oFyi87TrDVW1tRewX7e1QrRl3rVjK/zRtYb5//a15BQL/7Yxz3nytkhNd/u2ShIf8rblXXWxty7po5q3fsKCu7fwFHeluAEjU7K4AjRZtrgQ2ivkuEn/XvW4ai8T8bh6NQnpuQntu+G5EeH547k+n571uT/ccrm5izTU2bnVsQeuudmv0rm6Bd2e2roMBePmuhH4xOu6MtWG47q+SmKluswlIua6zcr1obrdqbLBuuvd7PG6/rkRqbsOTnvyuw97JOG7Ek538rtPyzt5u4sR3Yq7rL3c6bvVyQ7du+dhyfO7+MLZg7wE6hrCvBD0dOq8WUFuybyEubnzvLLtsNq8ymac67zjyH6ZvQ7hKvO9EAZ/pb13o/PFvZgnbLy9ythr673Lxu+rvdkD2sm+E9Lq8b4yy1G1vkHG/PK+2VDizb9VNPrWv2ZJOpa/bsDw9b+aKZnMv5zErPe/vCrv47/U8hq9v9bU+v+/994h8cADF9PuwAwGN/HAFvrA68AdBCvRwEUet9vAUAHb4cCM9F7zwOTV7+zA+AOO1MEI1LutwRMfmf/BLrjDycE3wj76wU0MbO3BTg2aysFUPdD8wVco6MnBcNeH7MGGpXTiwY8dmuHB/76l7cIV3kv9wh4sqv/CcuINysJ4W5b7wyLLuLfDNtmK78OIM0rlw5wfPP/DsWV12cO2BM70w7vVlKbDvmdww8PK++G8xCGoi+bENfNL7MQ3HvbVxEBToPrETM8ZgcSC4sn2xJ9dPvXEzL6gwcT529mtxSC6Nt3FMetJ6sWUp27pxaW+s/nFy1Eh88X1w9PtxkL0R9bGkTcoOceE8yDzx6eaa9XHvfQ79cfhzVDxx+I4a+rH5DhW6sf2NXviyBSjvvLIHtmdscgeHTjbyDEl6/XIXBnb4shj+T/dyOcvc8HJGlR27clIp4/ZyXZIHvzJod+n9smsZWb1ybE0et/JvCA17MnN38L+ydPamonJ1j6A3sn/BfrqygAF+vrKIKBi48ol96/1ykPh/MXKZbS28cpxyzrzynsufrnKmRVu1cqrLbf+yuxCwPrK9/fX1csi1YGiyzjEIvHLgOEUzcuhE7epy8f5DsHLz8tK28vn2Ka9zCfGaO3MWsoY2cxn4hqrzHPIDd3M5mA6tc0dN6zhzSRSEf3NbtwV881vaFPmzY0ebPHNlDY85s21S+bNzc3lDPXOUvhM/M5XXXXpzoXmntLOh+lP6s6xwMXRzsvASeLO6sY90c71KiD5zzMEbrrPYgB768/FIxTmz/NJksrQISfDtdBRMQDx0GtjEuzQugp/5dDRHB/50O27mPXRJUds69Ex3Jzp0TL+LOHROvYB+dGrKuLt0cwZnuTR9xjb5dKKNSD00qpAL6nS5A8YptLp4+X10uwv9/vTFxpcztM7Y+/M07IMnVrTvyAo+dP/AW7T1CwiP+nUUAwJ9dR+xHXd1IAJHczUjkqU+tSY2pn01Jk2vPnUnFOx/9StMeXV1MrZXO7VHRu5x9Um2r/01UnN1eHVcJhP0dWHJ3jq1aWrj/7VztiX59XWYIfu1ffKC/bWGtJp/daltMv/1uKh4cTW6m6F4dcCNGT511j+1bnXs0KV8te3UHPi18JCec7X3xWd+tfrNFj62AwkZfHYFUPc1tgjJ4/u2HnuNuTYfzYX89iL7inE2QLt2/HZEur6tNlJOUGU2ZMtyObZ5a9Qgdp35qrz2o8rMdPamFmX2tqb++X92q1FnvnbPRAT0dtcMiLv25wU3+rbqanY8tvd/GD/3AIUwsvcA7y+tdwEqH7z3Cb+buTcLx4n8dxhFqHJ3LNAZmrdDxVw4t0qtinq3VAj8P3dU6HZut1iV/K83WVR4+vdcyuw3d2H3A/b3YwwUJ3doRbu5d25MOP+3cMz5endz/J/yd3S+Nrn3glBlfPeIb5C/t43z/b13ozZt9/emiaJ7N6y8zny3s0/IPHfFKzezt9/OozR3/hDlfHgO9Ig7ODI48Py4OA+ec/hD+d+2eEsQ8Tv4UTccO/hte/U7OHXDmny4k0q/bXikw474+KhNhvL4tAHd9PjGTgH2uMvMaHh4zDSP/LjTVkCmuOIs/zi47HF9vHj7Rwq3eP06A/k5LOjCtvkvuAhzeUYZFq55Rvg/OzlUyGe7+Wc+BSs5gtA19TmLzbN9eaY5FHp5rb01OrmvlhL8uch6E7K52CR8M3ndGVr7ed8SM3x55XlK/TnvFOZ3+fZKOHr59sOC57n6hit5efwJHnb5/7RCOHoFFbt2+hSRiHZ6F3pEKrplsrcqepMscri60KvPfXrQfzv8etXW+rb660HMvbrsv+MrevBx8Pm69DsRuHr6iQMy+whvTd57CjRFursKs+V/uxpZuL07HEvL+PseNG2++x7CNHC7JlSxr/tIjh77u1XUSDa7XHFM/TtgTWv3u2p9O7d7fWqTa7uaEIv6e51KEvx7n4RXPHuhP4H0e7bSkfl7wZGXervKQH18e+Ho5vp758GrvXvy//5y+/aUxTc79/CJNXv60PZ5+/1wcjf8BY9VOnwHfDQ8fA7R4PJ8EXSAOHwiafa//D0/9XR8VBJTurxpTeJ8fHfPvju8eXZitnyCg9nufIXKa7x8kC9Uo/yUCr7rPJmxRr18mrlOO7yx7Pq9fLbjEPa8vAhhNXy+BFQ2/McdkL280y3BcLzfOyr1/OAXibF844i/cTz6z2Z//QB0T/h9AX1OM/0V3f19vRi6YC69HwMivn0ndG53fSzRrv/9OrV32r1fbT53fWtPDLB9gEn8J/2BgVv6fYURy/t9i4VoJn2glSB8faF3jzs9o7CG+P2lA1i7/aZJDj29r1rN+T3A+HkzfcZ4BD09y2/p9X3kEZE6vfh92be+CnzE934VPUD//hjBKvM+G+tLtP4fUW19/iE8vHh+KVg3vT4rtG85fi08lX5+QEhw+r5a+Nq1fnAWJT/+dghSeP59+Kl5vofAcn5+k4JEuX6hBIm7PqsU0Tx+zLKN+H7QOJB8ftfLI3++5LDZfL8A0ISzfwQv03y/B09ieH8VG5otfxo68b6/HAIANv8hD8N2fzC5qn0/M8CiOr87utR6f0nKcL8/YRCBf39lQT1//2zU2r1/gjX/un/AFHG7f+SpI76/5ojwe//xPrx9P/TT0vx/+EJw9P//KK96ThMQWxjUNItW6tdSLIy+2V1xnPreJEs1+N4kSzX84do/fDDjuxOG9Krce/T86tx79P7ty3porvLzstK+w==");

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
const discScale = Number.isFinite(o.discScale) ? clamp(o.discScale, 1, 8) : 6;
var P = paletteAt(altDeg);
var c = conditionLook(o.cond);

var wet = c.rain || c.snow || c.hail || c.lightning;
var cover = c.cover;
if (o.cloud !== undefined) {
cover = clamp(0.2 * c.cover + 0.8 * (o.cloud / 100), 0, 1);
if (wet) cover = Math.max(cover, 0.85);
}
if (o.cond === "sunny" || o.cond === "clear-night") cover = 0;
var rain = c.rain;
var snow = c.snow;
var hail = c.hail;
if (o.precip !== undefined && wet) {
var k = clamp(0.45 + o.precip / 3, 0.45, 1.25);
rain = clamp(rain * k * 1.3, 0, 1);
snow = clamp(snow * k * 1.3, 0, 1);
hail = clamp(hail * k * 1.3, 0, 1);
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
var toward = (o.bearing === undefined ? 270 : o.bearing + 180) * RAD;
var rel = wrapPi(toward - frame.yaw);
var side = Math.sin(rel);
side = (side < 0 ? -1 : 1) * Math.max(Math.abs(side), 0.6);
var ahead = Math.cos(rel);
var wl = Math.sqrt(side * side + ahead * ahead);
var windDir = [side / wl, ahead / wl];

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
fog: c.fog,
haze: c.haze,
lightning: c.lightning,
exposure: 1 + 0.7 * nightF,
windDir: windDir,
windSpeed: 0.05 + Math.min(windMs, 20) * 0.014,
slant: -Math.sin(rel) * Math.min(windMs / 14, 1) * 0.35,
altDeg: altDeg,
};
}

var SKY_VEC3 = ["east", "north", "up", "framing", "sunDir", "moonDir", "lightDir", "lightCol", "sunCol", "zenith", "horizon", "glow", "ambTop", "ambBot", "ridge"];
var SKY_FLOAT = ["sunset", "sunVis", "moonVis", "moonRadius", "moonPole", "moonLon", "moonLat", "discScale", "moonFrac", "moonDaylight", "physical", "pressureRatio", "aerosol", "observerKm", "night", "cover", "dark", "rain", "snow", "hail", "fog", "haze", "exposure"];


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

const SKY_COMMON = `
uniform vec2 uRes;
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

const float CB = 1.0;
const float CT = 2.6;
const float TMAX = 44.0;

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

float terrain(float x, float ridged) {
  float s = 0.0;
  float a = 0.5;
  float f = 1.0;
  for (int i = 0; i < 5; i++) {
    float n = noise1(x * f + float(i) * 17.31);
    n = mix(n, 1.0 - abs(2.0 * n - 1.0), ridged);
    s += a * n;
    a *= 0.5;
    f *= 2.13;
  }
  return s / 0.96875;
}

vec2 safeNorm2(vec2 v) {
  float l = length(v);
  return l > 1e-5 ? v / l : vec2(0.0, 1.0);
}

float hg(float mu, float g) {
  float g2 = g * g;
  float denom = max(1.0 + g2 - 2.0 * g * clamp(mu, -1.0, 1.0), 1e-4);
  return (1.0 - g2) / (denom * sqrt(denom));
}

vec3 softClip(vec3 c) {
  vec3 hi = 1.0 - 0.2 * exp(-(c - 0.8) / 0.2);
  return mix(c, hi, step(0.8, c));
}


float atmosphereMass(float y, float H) {
  float r = 6360.0 + uObserverKm;
  float t = max(y,0.0);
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
  float day=smoothstep(-0.19,0.04,sy);
  float offsetSun=(sy+0.07)/0.12;
  float twilight=exp(-offsetSun*offsetSun);
  light+=vec3(0.12,0.035,0.015)*twilight*exp(-y*5.0)*pow(max(0.0,mu*0.5+0.5),2.0);
  vec3 nightSky=mix(uHorizon,uZenith,smoothstep(0.0,0.65,y));
  return mix(nightSky,light,day);
}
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
uniform vec3 uEast, uNorth, uUp, uFraming;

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

float discRadius(float angularRadius) {
  return mix(0.024, uDiscScale*tan(angularRadius)/(uHMax-uHMin), uPhysical);
}

float lunarHeight(vec2 uv) {
  return texture2D(uNoise, clamp(uv, 0.001954, 0.998046)).a * 12.24;
}

vec2 lunarTerrain(vec2 uv, vec2 tangent, float mu, float cosLat) {
  float base = lunarHeight(uv);
  float horizontal = length(tangent);
  vec2 stepUV = tangent / max(horizontal, 0.0001)
      * vec2(1.0/(3.926991*max(cosLat,0.12)), -1.0/3.141593) * (22.0/1737.4);
  float nearH = lunarHeight(uv+stepUV);
  float slope = (nearH-lunarHeight(uv-stepUV))/44.0;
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
  vec2 orient = vec2(cos(uMoonLightAngle),sin(uMoonLightAngle));
  vec3 L=vec3(orient*sqrt(max(0.0,1.0-phaseZ*phaseZ)),phaseZ);
  float incidence=dot(n,L);
  float lit=smoothstep(-aa,aa,incidence);
  float maria=noise3(vec3(q*2.7+4.0,3.0))*0.72+noise3(vec3(q*6.5+9.0,7.0))*0.28;
  float fine=noise3(vec3(q*17.0,11.0));
  float albedo=mix(0.38,0.83,smoothstep(0.32,0.66,maria))*(0.88+0.12*fine);
  if (uPhysical > 0.0) {
    vec2 north = vec2(-sin(uMoonPole), cos(uMoonPole));
    float east = dot(q, vec2(north.y, -north.x));
    float up = dot(q, north);
    float forward = z*cos(uMoonLat) - up*sin(uMoonLat);
    float lat = asin(clamp(z*sin(uMoonLat) + up*cos(uMoonLat), -1.0, 1.0));
    float lon = uMoonLon + atan(east, forward + 0.000001);
    vec2 mapUV = vec2(0.5 + lon/6.2831853, clamp(0.5-lat/3.14159265, 0.00390625, 0.99609375)*0.5);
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
  float earthshine = 0.012 * (1.0-uMoonDaylight) * (1.0-uMoonFrac);
  return vec4(vec3(0.94,0.92,0.87)*albedo*(relief*lit+earthshine),edge);
}

#ifndef CLOUD_TEX

float cloudField(vec3 q) {
  return noise3(q) * 0.52 + noise3(q * 2.07 + vec3(3.1, 1.7, 8.3)) * 0.3 + noise3(q * 4.33 + vec3(7.2, 4.1, 2.9)) * 0.18;
}

float density(vec3 p, float detail) {
  float h = (p.y - CB) / (CT - CB);
  if (h <= 0.0 || h >= 1.0) return 0.0;
  vec3 q = p * 0.45;
  q.xz += uWind;
  q.y -= uTime * 0.01;
  float n = cloudField(q);
  float thr = mix(0.8, 0.27, uCover);
  float top = mix(0.6, 1.0, uCover * uCover);
  float prof = smoothstep(0.0, 0.14, h) * (1.0 - smoothstep(top * 0.45, top, h));
  float d = n - thr - (1.0 - prof) * 0.3;
  if (d <= 0.0) return 0.0;
  if (detail > 0.5) {
    float e = noise3(q * 6.1 + vec3(0.0, uTime * 0.05, 0.0)) * 0.62 + noise3(q * 13.7) * 0.38;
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
      vec3 L = uLightCol * beer * (0.3 + 0.7 * ph) * powder + amb;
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
  float breaks = smoothstep(0.12, 0.38, uCover) * (1.0 - smoothstep(0.88, 0.99, uCover));
  float beam = open > 0.001 ? pow(open, 2.2) * smoothstep(0.12, 0.65, open) : 0.0;
  float k = 0.42 * (0.45 + 1.05 * uSunset + 0.5 * uHaze + 0.35 * uFog) * uSunVis * frame * breaks;
  return uGlow * halo * k * beam * (1.0 - 0.6 * cover);
}
#endif


float crest0(float x) {
  if (uScenery < 1.5) return 0.035 + 0.2 * (terrain(x * 1.3 + 3.0, 0.7) - 0.45);
  return 0.012 + 0.06 * (terrain(x * 1.1 + 3.0, 0.0) - 0.5);
}
float crest1(float x) {
  if (uScenery < 1.5) return -0.005 + 0.13 * (terrain(x * 2.2 + 11.0, 0.5) - 0.45);
  return -0.012 + 0.05 * (terrain(x * 1.7 + 11.0, 0.0) - 0.5);
}
float crest2(float x) {
  if (uScenery < 1.5) return -0.045 + 0.075 * (terrain(x * 3.6 + 23.0, 0.25) - 0.45);
  return -0.04 + 0.04 * (terrain(x * 2.6 + 23.0, 0.0) - 0.5);
}
float crestFront(float x) {
  return uFront + 0.075 * (terrain(x * 1.6 + 41.0, 0.0) - 0.5);
}

vec3 ridgeColor(float c, float hh, float haze, vec3 hz, vec3 rd, float pxh) {
  float below = clamp((c - hh) * 5.0, 0.0, 1.0);
  float k = clamp(haze + below * 0.16 * (1.0 - haze) + uFog * 0.35 + uRain * 0.15 + uHaze * 0.15, 0.0, 0.97);
  vec3 col = mix(uRidge, hz, k);
  vec2 a = safeNorm2(rd.xz);
  vec2 b = safeNorm2(uSunDir.xz);
  float side = clamp(dot(a, b), 0.0, 1.0);
  float s2 = side * side;
  float rim = (1.0 - smoothstep(0.0, pxh * 3.0, c - hh)) * (s2 * s2 * s2) * (uSunset * 0.8 + 0.2 * uSunVis);
  return col + uGlow * rim * 0.6;
}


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
  return line * (1.0 - smoothstep(0.0, len, f.y));
}

float flakeLayer(vec2 p, float scale, float speed, float amount, float px, float seed, float size, float sway) {
  p.x += p.y * uSlant * 0.6;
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

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float azB = (uv.x - 0.5) * uHfov;
  float az = azB + uPar.x * 0.015;
  float hh = mix(uHMin, uHMax, uv.y) + uPar.y * 0.012;
  vec3 rd = normalize(vec3(sin(az), hh, cos(az)));
  float pxh = (uHMax - uHMin) / uRes.y;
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
    col *= 1.0 - moon.a * uMoonVis * 0.55 * (1.0-uMoonDaylight);
    col += moon.rgb * tint * moon.a * uMoonVis * transmission * contrast;
  }
  if (uSunVis > 0.001) {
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
    float elevation = max(sd.y,0.015);
    float airMass = min(20.0,1.0/elevation);
    vec3 transmittance = exp(-vec3(0.035,0.075,0.15)*airMass);
    float veil = (1.0-smoothstep(0.7,0.92,uCover))*(1.0-0.7*uFog);
    col += uSunCol * transmittance * disc * limb * 9.0 * uSunVis * veil;
  }

#ifdef CLOUD_TEX
  vec4 cl = texture2D(uClouds, uv) * smoothstep(0.0,0.06,uCover);
  cl.rgb += vec3(0.8, 0.85, 1.0) * uFlash * exp(-abs(az - uFlashAz) * 3.2) * 0.8 * cl.a;
  col = col * (1.0 - cl.a) + cl.rgb;
  col += shafts(uv, rd, jit, cl.a, hh);
#else
  float dist;
  vec4 cl = clouds(rd, jit, az, dist);
  cl.rgb = mix(cl.rgb, hz * cl.a, (1.0 - exp(-dist * 0.035)) * 0.85);
  col = col * (1.0 - cl.a) + cl.rgb;
#endif

  col += vec3(0.55, 0.6, 0.8) * uFlash * 0.1 * exp(-abs(az - uFlashAz) * 2.0) * smoothstep(-0.1, 0.3, hh);

  if (uBolt > 0.001 && hh < 0.32 && hh > -0.12) {
    float bx = uFlashAz + (noise1(hh * 18.0 + uBoltSeed) - 0.5) * 0.07 + (noise1(hh * 55.0 + uBoltSeed * 1.7) - 0.5) * 0.025;
    float dx = abs(az - bx) / (uHfov / uRes.x);
    float fadeTop = 1.0 - smoothstep(0.24, 0.32, hh);
    col += vec3(0.8, 0.85, 1.0) * (exp(-dx * dx * 0.5) * 6.0 + exp(-dx * 0.25) * 0.25) * uBolt * fadeTop;
  }

  float cf = uFront;
  if (uScenery > 0.5) {
    float c0 = crest0(azB + uPar.x * 0.025);
    col = mix(col, ridgeColor(c0, hh, 0.6, hz, rd, pxh), 1.0 - smoothstep(c0 - pxh, c0 + pxh, hh));
    float c1 = crest1(azB + uPar.x * 0.04);
    col = mix(col, ridgeColor(c1, hh, 0.4, hz, rd, pxh), 1.0 - smoothstep(c1 - pxh, c1 + pxh, hh));
    float c2 = crest2(azB + uPar.x * 0.06);
    col = mix(col, ridgeColor(c2, hh, 0.2, hz, rd, pxh), 1.0 - smoothstep(c2 - pxh, c2 + pxh, hh));
    cf = crestFront(azB + uPar.x * 0.09);
  }
  if (uScenery > 0.5) {
    vec3 g = mix(uRidge * 0.72, hz, 0.08 + uFog * 0.3 + uRain * 0.08);
    g *= 0.8 + 0.2 * smoothstep(uHMin, cf, hh);
    vec2 ga = safeNorm2(rd.xz);
    vec2 gb = safeNorm2(uSunDir.xz);
    float gs = clamp(dot(ga, gb), 0.0, 1.0);
    float gs2 = gs * gs;
    float rim = (1.0 - smoothstep(0.0, pxh * 2.5, cf - hh)) * (gs2 * gs2) * (uSunset * 0.9 + 0.25 * uSunVis);
    g += uGlow * rim * 0.5 + hz * (1.0 - smoothstep(0.0, pxh * 1.5, cf - hh)) * 0.12;
    col = mix(col, g, 1.0 - smoothstep(cf - pxh * 0.75, cf + pxh * 0.75, hh));
  }

  vec3 fogc = mix(hz, vec3(dot(hz, vec3(0.3, 0.55, 0.15))), 0.4) * 1.08 + uAmbTop * 0.1;
  if (uFog > 0.001) {
    float fn = noise3(vec3(azB * 2.5 + uTime * 0.015, hh * 9.0, uTime * 0.01));
    float fb = uFog * exp(-max(hh + 0.02, 0.0) * 6.0) * (0.65 + 0.35 * fn);
    col = mix(col, fogc, clamp(fb, 0.0, 0.95));
    col = mix(col, fogc, uFog * 0.25);
  }
  col = mix(col, hz * 0.9, uRain * 0.25 * exp(-max(hh, 0.0) * 5.0));
  if (uHaze > 0.001) col = mix(col, uHorizon * 1.05, uHaze * 0.3);

  vec2 sp = vec2(gl_FragCoord.x / uRes.y, uv.y);
  float px = 1.0 / uRes.y;
  if (uRain > 0.01) {
    float r = rainLayer(sp, 13.0, 2.1, uRain, px, 0.0, 1.6) * 0.6
            + rainLayer(sp, 23.0, 2.7, uRain, px, 1.7, 1.2) * 0.42
            + rainLayer(sp, 38.0, 3.3, uRain, px, 3.3, 1.0) * 0.3;
    vec3 rc = mix(uHorizon, vec3(0.9), 0.55) * 0.8 + uAmbTop + vec3(0.6, 0.65, 0.8) * uFlash * 0.5;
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

  col *= uExposure;
  col = softClip(max(col, vec3(0.0)));
  col = pow(col, vec3(1.0 / 2.2));
  col += (hash12(gl_FragCoord.xy + fract(uTime) * 17.0) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;


const SKY_VERT3 = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const CLOUD_HEAD = `
precision highp float;
precision highp sampler3D;
#define texture2D texture
`;

const CLOUD_PASS = `
uniform sampler3D uShape;
uniform sampler3D uDetail;
uniform sampler2D uHistory;
uniform float uBlend;
uniform vec2 uPrevPar;
uniform vec2 uWindDelta;
uniform vec2 uJitter;
uniform float uFrame;
out vec4 outColor;

const float SHAPE = 0.10986328125;
const float DETAIL = 0.87890625;
const float WIND_K = 2.2222222;
const float SIG = 12.0;
const float GAIN = 0.96;

float remap(float v, float a, float b, float c, float d) {
  return c + (v - a) / max(b - a, 1e-4) * (d - c);
}

float weather(vec3 p) {
  vec2 w = p.xz * 0.45 + uWind;
  return noise3(vec3(w * 0.25, 1.7)) * 0.65 + noise3(vec3(w * 0.5 + 7.0, 4.2)) * 0.35;
}

float coverage(vec3 p) {
  float c = clamp(uCover, 0.0, 1.0);
  float wm = clamp((weather(p) - 0.5) * 1.9, -0.5, 0.5);
  float m = max(4.0 * c * (1.0 - c), 0.0);
  float broken = m > 0.0001 ? pow(m, 0.85) : 0.0;
  float spread = mix(0.15, 0.9, broken) * (1.0 - 0.75 * smoothstep(0.62, 0.9, c));
  return clamp(c + wm * spread, 0.0, 1.0);
}

float shape(vec3 p, float cov, out float h, out vec3 q) {
  h = (p.y - CB) / (CT - CB);
  q = vec3(0.0);
  if (h <= 0.0 || h >= 1.0 || cov <= 0.01) return 0.0;
  vec2 xz = p.xz + uWind * WIND_K;
  q = vec3(xz.x, p.y * 1.45 - uTime * 0.003, xz.y) * SHAPE;
  vec4 n = textureLod(uShape, q, 0.0);
  float low = dot(n.gba, vec3(0.625, 0.25, 0.125));
  float base = clamp(remap(n.r, (1.0 - low) * 0.26, 1.0, 0.0, 1.0), 0.0, 1.0);
  float top = mix(0.66, 1.0, clamp(cov + uDark * 0.25, 0.0, 1.0));
  float prof = smoothstep(0.0, 0.11, h) * (1.0 - smoothstep(top * 0.55, top, h));
  float thr = mix(0.52, 0.06, cov > 0.0001 ? pow(cov, 0.85) : 0.0);
  float d = max(remap(base * prof, thr, 1.0, 0.0, 1.0), 0.0);
  float deck = smoothstep(0.72, 0.9, uCover) * smoothstep(0.6, 0.85, cov);
  float sprof = smoothstep(0.0, 0.06, h) * (1.0 - smoothstep(0.3, 0.7, h));
  d = max(d, deck * sprof * (0.24 + 0.36 * base));
  return d * smoothstep(0.02, 0.26, cov);
}

float erode(float d, vec3 q, float h, float lod) {
  vec3 dq = q * (DETAIL / SHAPE) + vec3(uTime * 0.005, uTime * 0.009, 0.0);
  float hf = dot(textureLod(uDetail, dq, lod).rgb, vec3(0.625, 0.25, 0.125));
  float m = mix(hf, 1.0 - hf, clamp(h * 4.5, 0.0, 1.0));
  return max(remap(d, m * 0.3, 1.0, 0.0, 1.0), 0.0);
}

float lightDepth(vec3 p, float cov) {
  float od = 0.0;
  float s = 0.07;
  float x = 0.0;
  for (int j = 0; j < LSTEPS; j++) {
    x += s;
    float hh;
    vec3 qq;
    od += shape(p + uLightDir * (x - 0.5 * s), cov, hh, qq) * s;
    s *= 1.65;
  }
  float rest = clamp((CT - p.y) / (CT - CB), 0.0, 1.0);
  float deck = max(uCover - 0.58, 0.0) * 3.8 * (1.0 + 0.9 * uDark) * rest / max(uLightDir.y, 0.22);
  return od * (SIG * (1.0 + 0.45 * uDark)) + deck;
}

float phase(float mu, float c) {
  return 0.2 + 0.8 * (0.54 * hg(mu, 0.6 * c) + 0.22 * hg(mu, 0.87 * c) + 0.24 * hg(mu, -0.25 * c));
}

void main() {
  vec2 uv0 = gl_FragCoord.xy / uRes;
  vec2 uv = (gl_FragCoord.xy + uJitter) / uRes;
  float az0 = (uv0.x - 0.5) * uHfov + uPar.x * 0.015;
  float hh0 = mix(uHMin, uHMax, uv0.y) + uPar.y * 0.012;
  vec3 rd0 = normalize(vec3(sin(az0), hh0, cos(az0)));
  float az = (uv.x - 0.5) * uHfov + uPar.x * 0.015;
  float hh = mix(uHMin, uHMax, uv.y) + uPar.y * 0.012;
  vec3 rd = normalize(vec3(sin(az), hh, cos(az)));
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uFrame * 0.618034);

  vec4 cur = vec4(0.0);
  float depth = (CB + CT) * 0.5 / max(rd.y, 0.04);
  if (rd.y > 0.012 && uCover > 0.01 && CB / rd.y < TMAX) {
    float t0 = CB / rd.y;
    float t1 = min(CT / rd.y, TMAX);
    int n = int(clamp((t1 - t0) / 0.045, 20.0, float(STEPS)));
    float dt = (t1 - t0) / float(n);
    float t = t0 + dt * jit;
    vec3 hz = skyColor(normalize(vec3(rd.x, 0.03, rd.z)), 0.0);
    float mu = dot(rd, uLightDir);
    float p0 = phase(mu, 1.0);
    float p1 = phase(mu, 0.45);
    float p2 = phase(mu, 0.15);
    float pd = phase(mu, 0.3) * (0.12 + 0.3 * smoothstep(0.6, 0.95, uCover));
    float px = uHfov / uRes.x;
    float T = 1.0;
    vec3 acc = vec3(0.0);
    float dz = 0.0;
    float wz = 0.0;
    for (int i = 0; i < STEPS; i++) {
      if (i >= n || T < 0.01) break;
      vec3 p = rd * t;
      float cov = coverage(p);
      float h;
      vec3 q;
      float d = shape(p, cov, h, q);
      if (d > 0.0) {
        d = erode(d, q, h, log2(max(t * px * DETAIL * 64.0, 1.0)));
        d *= 1.0 - smoothstep(TMAX * 0.5, TMAX, t);
      }
      if (d > 0.001) {
        float sig = d * SIG * (1.0 + 0.55 * uDark);
        float od = lightDepth(p, cov);
        float ms = exp(-od) * p0 + 0.5 * exp(-od * 0.5) * p1 + 0.25 * exp(-od * 0.25) * p2;
        float powder = mix(1.0 - 0.55 * exp(-sig * 0.45), 1.0, smoothstep(0.15, 0.8, mu));
        float ao = mix(0.42, 1.0, smoothstep(0.0, 0.85, h)) * (0.55 + 0.45 * exp(-od * 0.25));
        vec3 amb = mix(uAmbBot * (0.45 + 0.4 * ao), uAmbTop * (0.75 + 0.25 * ao), smoothstep(0.0, 0.9, h));
        vec3 S = uLightCol * (ms * powder * GAIN + pd / (1.0 + 0.11 * od)) + amb;
        S = mix(S, hz, (1.0 - exp(-t * 0.035)) * 0.85);
        float a = T * (1.0 - exp(-sig * dt));
        acc += a * S;
        dz += a * t;
        wz += a;
        T -= a;
      }
      t += dt;
    }
    cur = vec4(acc, 1.0 - T);
    if (wz > 0.001) depth = dz / wz;
  }

  vec3 P = rd0 * depth;
  P.xz += uWindDelta * WIND_K;
  float azP = atan(P.x, P.z);
  float hhP = P.y / max(length(P.xz), 0.0001);
  vec2 prev = vec2((azP - uPrevPar.x * 0.015) / uHfov + 0.5, (hhP - uPrevPar.y * 0.012 - uHMin) / (uHMax - uHMin));
  float valid = step(0.0, prev.x) * step(prev.x, 1.0) * step(0.0, prev.y) * step(prev.y, 1.0);
  if (any(isnan(cur)) || any(isinf(cur))) cur = vec4(0.0);
  cur = clamp(cur, vec4(0.0), vec4(64.0, 64.0, 64.0, 1.0));
  float w = uBlend * valid;
  vec4 outC = cur;
  if (w > 0.001) {
    vec4 hist = texture(uHistory, prev);
    if (!any(isnan(hist)) && !any(isinf(hist))) outC = mix(cur, hist, w);
  }
  outColor = outC;
}
`;

const NOISE_BAKE = `#version 300 es
precision highp float;
uniform float uZ;
uniform float uKind;
uniform float uSize;
out vec4 outColor;

vec3 hash33(vec3 c, float seed) {
  uint s = uint(seed);
  uvec3 v = uvec3(ivec3(c)) + uvec3(s * 7919u, s * 104729u, s * 1299709u);
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  return vec3(v) * (1.0 / 4294967296.0);
}

float worley(vec3 p, float period, float seed) {
  vec3 x = p * period;
  vec3 i = floor(x);
  vec3 f = x - i;
  float d = 1.0;
  for (int k = 0; k < 27; k++) {
    vec3 o = vec3(float(k % 3), float((k / 3) % 3), float(k / 9)) - 1.0;
    vec3 r = o + hash33(mod(i + o, period), seed) - f;
    d = min(d, dot(r, r));
  }
  return sqrt(d);
}

float worleyFbm(vec3 p, float freq, float seed) {
  float f0 = clamp((1.0 - worley(p, freq, seed)) * 1.25 - 0.12, 0.0, 1.0);
  float f1 = clamp((1.0 - worley(p, freq * 2.0, seed + 1.0)) * 1.25 - 0.12, 0.0, 1.0);
  float f2 = clamp((1.0 - worley(p, freq * 4.0, seed + 2.0)) * 1.25 - 0.12, 0.0, 1.0);
  return f0 * 0.625 + f1 * 0.25 + f2 * 0.125;
}

float corner(vec3 i, vec3 o, vec3 f, float period, float seed) {
  vec3 v = hash33(mod(i + o, period), seed) * 2.0 - 1.0;
  float l = length(v);
  vec3 g = l > 1e-4 ? v / l : vec3(0.0, 1.0, 0.0);
  return dot(g, f - o);
}

float perlin(vec3 p, float period, float seed) {
  vec3 x = p * period;
  vec3 i = floor(x);
  vec3 f = x - i;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = corner(i, vec3(0.0, 0.0, 0.0), f, period, seed);
  float b = corner(i, vec3(1.0, 0.0, 0.0), f, period, seed);
  float c = corner(i, vec3(0.0, 1.0, 0.0), f, period, seed);
  float d = corner(i, vec3(1.0, 1.0, 0.0), f, period, seed);
  float e = corner(i, vec3(0.0, 0.0, 1.0), f, period, seed);
  float g = corner(i, vec3(1.0, 0.0, 1.0), f, period, seed);
  float h = corner(i, vec3(0.0, 1.0, 1.0), f, period, seed);
  float k = corner(i, vec3(1.0, 1.0, 1.0), f, period, seed);
  return mix(mix(mix(a, b, u.x), mix(c, d, u.x), u.y), mix(mix(e, g, u.x), mix(h, k, u.x), u.y), u.z);
}

float perlinFbm(vec3 p, float freq, float seed) {
  float s = 0.0;
  float amp = 1.0;
  float w = 0.0;
  for (int o = 0; o < 5; o++) {
    s += amp * perlin(p, freq, seed + float(o));
    w += amp;
    amp *= 0.5;
    freq *= 2.0;
  }
  return s / w;
}

void main() {
  vec3 p = vec3(gl_FragCoord.xy / uSize, uZ);
  if (uKind < 0.5) {
    float pf = clamp(perlinFbm(p, 4.0, 1.0) * 1.15 + 0.5, 0.0, 1.0);
    float wf = worleyFbm(p, 4.0, 11.0);
    float low = (1.0 - wf) * 0.45;
    float pw = clamp((pf - low) / max(1.0 - low, 0.001), 0.0, 1.0);
    outColor = vec4(pw, worleyFbm(p, 4.0, 21.0), worleyFbm(p, 8.0, 31.0), worleyFbm(p, 16.0, 41.0));
  } else {
    outColor = vec4(worleyFbm(p, 2.0, 51.0), worleyFbm(p, 4.0, 61.0), worleyFbm(p, 8.0, 71.0), 1.0);
  }
}
`;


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
  return ctx.getImageData(0, 0, 256, 384).data;
}
const lunarAtlas = typeof document === "undefined" ? null : await decodeLunarAtlas();

class SkyRenderer {
  constructor(canvas, options = {}) {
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
      preserveDrawingBuffer: false,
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
        data[i * 4 + 2] = lunarAtlas[(i % 32768) * 4];
        data[i * 4 + 3] = lunarAtlas[(32768 + i) * 4];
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

  resize(cssW, cssH) {
    if (this.failed) return;
    const q = QUALITY[this.quality] || QUALITY.medium;
    const dpr = Math.min(window.devicePixelRatio || 1, q.dpr || 2);
    const w = Math.max(1, Math.round(cssW * dpr * q.scale));
    const h = Math.max(1, Math.round(cssH * dpr * q.scale));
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
    f1("uTime", v.time);
    for (const k of SKY_VEC3) f3(`u${k[0].toUpperCase()}${k.slice(1)}`, s[k]);
    for (const k of SKY_FLOAT) f1(`u${k[0].toUpperCase()}${k.slice(1)}`, s[k]);
    f1("uMoonPhase", s.moonPhase);
    f1("uMoonLightAngle", s.moonLightAngle);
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
  }

  dispose() {
    this.canvas.removeEventListener("webglcontextlost", this._onLost);
    this.canvas.removeEventListener("webglcontextrestored", this._onRestored);
    const gl = this.gl;
    if (gl && !gl.isContextLost()) {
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
${[['az','Azymut',0,360,180],['el','Wysokość',10,80,40],['fov','FOV poziomy',20,160,100]].map(
([id,title,min,max,val])=>`<label>${title}<input type="range" id="${id}" min="${min}" max="${max}" value="${val}"><output>${val}°</output></label>`
).join(' ')}
<label><input id="grid" type="checkbox">Siatka</label>
<label><input id="names" type="checkbox">Nazwy gwiazd</label>`;
card.shadowRoot.querySelector('.controls').append(panel);
const overlay=card.overlay=document.createElement('canvas');
overlay.style.cssText='position:absolute;inset:0;pointer-events:none;width:100%;height:100%';
card.canvas.after(overlay);
function update(event) {
panel.hidden=$('engine').value!=='physical';
const id=event.target.id;
if(id==='dir' && $('dir').value!=='custom' && $('dir').value!=='auto') $('az').value=$('dir').value;
if(id==='az'||id==='el'||id==='fov'||$('dir').value==='custom'){
const az=+$('az').value%360;
$('dir').value=az%45?'custom':String(az);
}
for(const key of ['az','el','fov']) $(key).nextElementSibling.value=$(key).value+'°';
card.dirty=true;
}
panel.addEventListener('input',update);
$('engine').addEventListener('change',update);
}

function labCamera(card,rect) {
const $=card.$, aspect=rect.width/rect.height;
if($('engine').value!=='physical'||$('dir').value==='auto')
return {hfov:clamp(1.1*aspect,1.1,2.9),hMin:.015,hMax:1.115};
const yaw=+$('az').value%360*RAD, hfov=+$('fov').value*RAD;
const mid=Math.tan(+$('el').value*RAD/2);
const half=Math.min(mid,1-mid,hfov*(1+mid*mid)/(4*aspect));
return {yaw,hfov,hMin:mid-half,hMax:mid+half};
}

function drawGuide(card,s,v,w,h) {
const canvas=card.overlay, grid=card.$('grid').checked, names=card.$('names').checked;
canvas.hidden=!card.target.physical||!(grid||names);
canvas.style.display=canvas.hidden?"none":"block";
if(canvas.hidden) return;
const key=[grid,names,w,h,v.hfov,v.hMin,v.hMax,...s.framing,...s.east,...s.up,s.night].map(n=>Number(n).toFixed(5)).join();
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
if(grid){
ctx.strokeStyle='rgba(190,230,255,.32)';
ctx.beginPath();
for(let i=0;i<360;i+=15){
const x=X(i*RAD);
ctx.moveTo(x,0);ctx.lineTo(x,h);
if(i%45===0||v.hfov<1.6) ctx.fillText((compass8[i/45]||'')+' '+i+'°',x+3,17);
}
for(let i=0;i<90;i+=15){
const y=Y(i*RAD);
ctx.moveTo(0,y);ctx.lineTo(w,y);
ctx.fillText(i+'°',5,y-3);
}
ctx.stroke();
}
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
  card.shadowRoot.innerHTML = `<style>:host{display:block}ha-card{position:relative;min-height:75vh;overflow:hidden;background:linear-gradient(#24466c,#94b4cc);color:white}canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.controls{position:relative;padding:12px;background:#102238bb;display:flex;flex-wrap:wrap;gap:12px;align-items:center}select,input,button{font:inherit;max-width:100%}label{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap}p{position:relative;margin:8px;padding:12px;background:#102238aa;border-radius:12px;width:fit-content}</style><ha-card><canvas></canvas><div class="controls"><b>DWB · WebGL Lab</b><label>Silnik <select id="engine"><option value="physical" selected>Physical Sky α</option><option value="cielo">Cielo</option></select></label><label>Pogoda <select id="cond"><option value="live">Na żywo</option><option value="sunny">Słonecznie</option><option value="partlycloudy">Częściowe zachmurzenie</option><option value="cloudy">Pochmurno</option><option value="rainy">Deszcz</option><option value="pouring">Ulewa</option><option value="snowy">Śnieg</option><option value="snowy-rainy">Deszcz ze śniegiem</option><option value="hail">Grad</option><option value="fog">Mgła</option><option value="lightning">Burza</option><option value="lightning-rainy">Burza z deszczem</option><option value="clear-night">Pogodna noc</option><option value="windy">Wietrznie</option><option value="windy-variant">Wietrznie i pochmurno</option><option value="exceptional">Nietypowa pogoda</option></select></label><label>Tarcze Physical Sky <select id="scale"><option value="1">1×</option><option value="3">3×</option><option value="6" selected>6×</option></select></label><label>Jakość <select id="quality"><option>low</option><option selected>medium</option><option>high</option><option>cinema</option></select></label><label>Pora <select id="period"><option value="auto">Automatyczna</option><option value="live">Aktualna</option><option value="dawn">Świt</option><option value="day">Dzień</option><option value="dusk">Zmierzch</option><option value="night">Noc</option><option value="custom">Własna data i godzina</option></select></label><label>Data <input id="date" type="date"></label><label>Godzina <input id="hour" type="time" value="12:00"></label><label><input id="motion" type="checkbox" checked> Animacja</label><button id="reset" type="button">Na żywo</button></div><p id="status">Inicjalizacja</p></ha-card>`;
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
 constructor(){super();this.attachShadow({mode:'open'});setupLabPanel(this);this.tick=this.tick.bind(this);this.wind=[0,0];this.t=0;this.last=0;this.dirty=true;this.media=matchMedia('(prefers-reduced-motion: reduce)');}
 setConfig(c){this.config=c;this.dirty=true}
 set hass(h){this._hass=h;const e=h.states[this.config?.entity];const k=JSON.stringify([h.config?.time_zone,h.config?.latitude,h.config?.longitude,h.config?.elevation,e?.attributes?.humidity,e?.attributes?.wind_speed_unit,e?.state,e?.attributes?.cloud_coverage,e?.attributes?.wind_speed,e?.attributes?.wind_bearing,e?.attributes?.temperature_unit,e?.attributes?.temperature]);if(k!==this.key){this.key=k;this.dirty=true}}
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
 let v=this;while(v&&v.localName!=='hui-view')v=v.parentElement||v.getRootNode()?.host;
 if(!v)return;
 this.view=v;this.oldIsolation=[v.style.getPropertyValue('isolation'),v.style.getPropertyPriority('isolation')];
 v.style.setProperty('isolation','isolate','important');
 this.portal=document.createElement('div');
 Object.assign(this.portal.style,{position:'fixed',top:'0',left:'0',width:'100vw',height:'100dvh',zIndex:'-1',pointerEvents:'none',overflow:'hidden',background:'linear-gradient(#24466c,#94b4cc)'});
 const root=this.portal.attachShadow({mode:'open'});
 root.innerHTML='<style>:host{display:block}canvas{display:block;width:100%;height:100%}</style>';
 root.append(this.canvas,this.overlay);
 (v.shadowRoot||v).prepend(this.portal);
 this.shadowRoot.querySelector('ha-card').style.minHeight='0';
 this.shadowRoot.querySelector('ha-card').style.background='transparent';this.style.display='block';this.shadowRoot.querySelector('ha-card').style.marginTop='0';this.shadowRoot.querySelector('ha-card').style.position='fixed';this.shadowRoot.querySelector('ha-card').style.bottom='16px';this.shadowRoot.querySelector('ha-card').style.left='50%';this.shadowRoot.querySelector('ha-card').style.transform='translateX(-50%)';this.shadowRoot.querySelector('ha-card').style.width='min(780px, calc(100vw - 32px))';this.shadowRoot.querySelector('ha-card').style.maxHeight='45vh';this.shadowRoot.querySelector('ha-card').style.overflow='auto';this.shadowRoot.querySelector('ha-card').style.zIndex='5';
 this.dirty=true;
 }
 unmountBackground(){if(!this.portal)return;this.shadowRoot.querySelector('ha-card').prepend(this.canvas,this.overlay);this.portal.remove();if(this.oldIsolation[0])this.view.style.setProperty('isolation',...this.oldIsolation);else this.view.style.removeProperty('isolation');this.portal=null;this.view=null}
 connectedCallback(){this.last=0;this.dirty=true;this.raf=requestAnimationFrame(this.tick)}
 disconnectedCallback(){cancelAnimationFrame(this.raf);this.unmountBackground();this.renderer?.dispose();this.renderer=null;this.current=null;const c=this.canvas.cloneNode();this.canvas.replaceWith(c);this.canvas=c}
 tick(now){this.raf=requestAnimationFrame(this.tick);if(document.hidden||!this._hass||!this.config){this.last=0;return}try{this.mountBackground()}catch(e){this.$('status').textContent='Błąd montowania: '+e.message;return}const tier=this.$('quality').value;const moving=this.$('motion').checked&&!this.media.matches;const rect=this.portal?{width:innerWidth,height:innerHeight}:this.canvas.getBoundingClientRect();if(!rect.width||!rect.height){this.$('status').textContent='Oczekiwanie na rozmiar tła';return;}const size=rect.width+','+rect.height+','+tier;if(size!==this.size){this.size=size;this.dirty=true}if(!this.dirty&&now-(this.targetAt||0)<60000&&(!moving||now-this.last<1000/(QUALITY[tier]?.fps||15)))return;const dt=this.last?Math.min(.1,(now-this.last)/1000):0;this.last=now;try{if(!this.renderer)this.renderer=new SkyRenderer(this.canvas,{webgl2:true,onLost:()=>{this.dirty=true},onRestored:()=>{this.dirty=true}});const r=this.renderer;r.setQuality(tier);if(r.failed||r.lost)throw Error('WebGL niedostępny');if(r.software&&moving)throw Error('GPU programowe – wyłącz animację');const e=this._hass.states[this.config.entity],a=e?.attributes||{},loc=this._hass.config;const selected=this.$('cond').value;const cond=selected==='live'?(e?.state||'partlycloudy'):selected;const sceneTime=(this.dirty||!this.target||now-(this.targetAt||0)>60000)?this.previewTime(loc,selected):this.sceneTime;this.sceneTime=sceneTime;const view=labCamera(this,rect),hfov=view.hfov;if(this.dirty||!this.target||now-(this.targetAt||0)>60000){this.target=buildSkyTarget({yaw:view.yaw,t:sceneTime,physical:this.$('engine').value==='physical',discScale:Number(this.$('scale').value),refractionTempC:selected==='live'&&['°C','°F'].includes(a.temperature_unit)?toCelsius(num(a.temperature),a.temperature_unit):10,pressureRatio:Math.exp(-Math.max(0,Number(loc.elevation)||0)/8400),observerKm:(Number(loc.elevation)||0)/1000,aerosol:selected==='live'?1+Math.max(0,(num(a.humidity)??50)-50)/45:1.2,lat:Number(loc.latitude),lon:Number(loc.longitude),hfov,cond,cloud:selected==='live'?(num(a.cloud_coverage)??undefined):undefined,windMs:windToMs(num(a.wind_speed),a.wind_speed_unit)||0,bearing:bearingDeg(a.wind_bearing)??270});this.targetAt=now;r.resize(rect.width,rect.height)}if(!this.current||!moving||this.current.framing[0]!==this.target.framing[0]||this.current.framing[1]!==this.target.framing[1]){this.current=structuredClone(this.target)}else{const duration=Math.max(1000,Math.min(30000,Number(this.config.weather_transition_duration)||8000));const k=1-Math.exp(-dt*1000*4/duration);for(const [key,value] of Object.entries(this.target)){if(typeof value==='number'){let old=this.current[key];if(key==='moonPhase'||key==='moonLightAngle'||key==='moonPole'){const delta=Math.atan2(Math.sin(value-old),Math.cos(value-old));this.current[key]=old+delta*k}else this.current[key]=lerp(old,value,k)}else if(Array.isArray(value)){this.current[key]=value.map((n,i)=>lerp(this.current[key][i],n,k));if(['sunDir','moonDir','lightDir'].includes(key))this.current[key]=v3norm(this.current[key]);}}}if(moving){this.t+=dt;this.wind=this.wind.map((v,i)=>(v+this.current.windDir[i]*this.current.windSpeed*dt)%4096)}r.draw(this.current,{time:this.t,wind:this.wind,flash:0,flashAz:0,bolt:0,boltSeed:0,...view,front:-.1,par:[0,0],scenery:0,snap:!moving});if(r.failed)throw Error('Błąd renderera');this.canvas.style.visibility='visible';drawGuide(this,this.current,view,rect.width,rect.height);this.$('status').textContent=cond+' · WebGL '+(r.gl2?'2':'1')+' · '+r.quality+(moving?' · animacja':' · statycznie')+' · Księżyc '+(this.target.moonFrac*100).toFixed(1)+'%'+(this.target.physical?' · az. '+this.target.moonAzDeg.toFixed(2)+'° · wys. geom. '+this.target.moonAltDeg.toFixed(2)+'° · poz. '+this.target.moonApparentDeg.toFixed(2)+'° · Ø '+(120*this.target.moonRadius/RAD).toFixed(1)+'′ · od środka Ziemi '+Math.round(this.target.moonDistanceKm)+' km':'')+' · kąt '+Math.round(this.target.moonLightAngle/RAD)+'° · '+new Intl.DateTimeFormat('pl-PL',{timeZone:loc.time_zone||undefined,dateStyle:'short',timeStyle:'short'}).format(sceneTime);}catch(e){this.overlay.style.display='none';this.canvas.style.visibility='hidden';this.$('status').textContent='Tryb awaryjny CSS: '+e.message;}this.dirty=false}
}
if(!customElements.get('dwb-cielo-lab'))customElements.define('dwb-cielo-lab',DwbCieloLab);
