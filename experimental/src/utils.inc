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

// Unit conversions and compass bearings.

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

// Deterministic PRNG (Mulberry32) used to generate a consistent noise texture across devices.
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


// Wyłącznie pomiary bieżące. Suma dobowa i prawdopodobieństwo nie są strumieniem opadu.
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
