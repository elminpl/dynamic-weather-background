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
// Shared numeric, locale formatting, unit conversion, and color utilities.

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

// Locale-aware number and date formatting aligned with the Home Assistant user profile.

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
  // Normalize -0 produced by rounding near-zero negative values.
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

// Extract calendar components in the active time zone: { key: "YYYY-MM-DD", hour, minute }.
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

// Compact axis tick label for the hourly graph (e.g. "15:00" or "3 PM").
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

// sRGB/linear color conversions and Home Assistant temperature scale.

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

// Temperature-to-color stops in Celsius, backed by Home Assistant theme variables.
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

// Builds a CSS linear gradient mapping [lo, hi] in display units onto TEMP_STOPS.
function tempGradientCss(lo, hi, unit, direction = "to top") {
  const span = Math.max(hi - lo, 0.001);
  const stops = TEMP_STOPS.map((s) => {
    const pos = ((fromCelsius(s[0], unit) - lo) / span) * 100;
    return `${tempStopColor(s)} ${pos.toFixed(1)}%`;
  });
  return `linear-gradient(${direction}, ${stops.join(", ")})`;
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

