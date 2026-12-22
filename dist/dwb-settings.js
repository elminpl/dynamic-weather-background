/*
MIT License

Copyright (c) 2026 elminpl

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
/* Dynamic Weather Background v2.1.0 | MIT | No runtime dependencies. */
export const VERSION = "2.1.0";
export const CONDITIONS = ["sunny", "clear-night", "partlycloudy", "cloudy", "rainy", "pouring", "snowy", "snowy-rainy", "fog", "lightning", "lightning-rainy", "windy", "windy-variant", "hail", "exceptional"];
const TRANSLATIONS = JSON.parse(await new Response(new Blob([Uint8Array.from(atob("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"),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("deflate"))).text());

export function languageFor(hass) {
  const locale = hass?.locale?.language || hass?.language || "en";
  const language = locale.toLowerCase().replaceAll("_", "-");
  if (Object.hasOwn(TRANSLATIONS, language)) return language;
  const base = language.split("-")[0];
  return Object.hasOwn(TRANSLATIONS, base) ? base : "en";
}

export function translate(language, key, values = {}) {
  const catalog = Object.hasOwn(TRANSLATIONS, language) ? TRANSLATIONS[language] : TRANSLATIONS.en;
  return (catalog[key] ?? TRANSLATIONS.en[key] ?? key).replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
}

export const DEFAULTS = Object.freeze({
  entity: "", sun_entity: "sun.sun",
  hide_card: true, view_transition_global: false, view_swipe: false, view_transition: "off", view_transition_ms: 800, view_fade_ms: 1300, cloud_speed: 42, cloud_speed_secondary: 68,
  cloud_opacity: 80, effects_opacity: 65, clouds: true, rain: true, snow: true,
  fog: true, hail: true, lightning: false, animation: "auto", performance: "balanced",
  precipitation_intensity: 100, precipitation_speed: 100,
  lightning_strength: 65, lightning_interval: 14,
  preview_weather: "off", preview_time: "auto", preview_cloud_coverage: 50,
  card_background_transparency: 0, fade_card_content: false, card_content_transparency: 0,
  card_effect: "none", glass_blur: 10, glass_shine: 35, card_border: true, card_shadow: 35,
});
const ENUMS = { view_transition: ["off", "fade_slide", "fade", "slide"], card_effect: ["none", "glass", "frosted", "soft"], animation: ["auto", "reduced", "off"], performance: ["high", "balanced", "battery"],
  preview_weather: ["off", ...CONDITIONS], preview_time: ["auto", "day", "night", "dawn", "dusk"] };
const RANGES = { view_transition_ms: [100, 2000], view_fade_ms: [100, 2500], cloud_speed: [10, 240], cloud_speed_secondary: [10, 240], cloud_opacity: [0, 100], effects_opacity: [0, 100], preview_cloud_coverage: [0, 100], card_background_transparency: [0, 100], card_content_transparency: [0, 100], precipitation_intensity: [0, 200], precipitation_speed: [10, 200], lightning_strength: [0, 100], lightning_interval: [6, 60], glass_blur: [0, 24], glass_shine: [0, 100], card_shadow: [0, 100] };
export function normalizeConfig(input, language = "en") {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error(translate(language, "invalidConfig"));
  const c = { ...DEFAULTS, ...input };
  for (const [key, choices] of Object.entries(ENUMS)) if (!choices.includes(c[key])) throw new Error(translate(language, "invalidOption", { key }));
  for (const [key, [min, max]] of Object.entries(RANGES)) {
    if (typeof c[key] !== "number" || !Number.isFinite(c[key]) || c[key] < min || c[key] > max) throw new Error(translate(language, "invalidNumber", { key, min, max }));
  }
  for (const key of ["clouds", "rain", "snow", "fog", "hail", "lightning", "hide_card", "fade_card_content", "card_border", "view_transition_global", "view_swipe"]) if (typeof c[key] !== "boolean") throw new Error(translate(language, "invalidBoolean", { key }));
  for (const [key, domain] of [["entity", "weather"], ["sun_entity", "sun"]]) {
    if (typeof c[key] !== "string" || !new RegExp(`^${domain}\\.[a-z0-9_]+$`).test(c[key])) throw new Error(translate(language, "invalidEntity", { key }));
  }
  // Old route selectors are deliberately discarded: placement defines the scope.
  delete c.target_path; delete c.target_paths; delete c.glass_tint;
  // Standardowy wygląd jest całkowitym wyłączeniem ingerencji w karty.
  if (c.card_effect === "none") {
    c.card_background_transparency = 0;
    c.fade_card_content = false;
    c.card_content_transparency = 0;
    c.card_border = false;
    c.card_shadow = 0;
  }
  return c;
}
const numeric = v => (typeof v === "number" || (typeof v === "string" && v.trim() !== "")) && Number.isFinite(Number(v)) ? Number(v) : null;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function matchesPath(path, target) { return (Array.isArray(target) ? target : [target]).includes(path.replace(/\/$/, "")); }
export function timeOfDay(sun, now = Date.now()) {
  const a = sun?.attributes || {};
  const e = numeric(a.elevation);
  if (sun?.state === "unavailable" || sun?.state === "unknown" || !sun) return "day";
  if (e !== null && e >= -6 && e <= 6) {
    let rising = a.rising;
    if (typeof rising !== "boolean") {
      const rise = Date.parse(a.next_rising), set = Date.parse(a.next_setting);
      rising = Number.isFinite(rise) && Number.isFinite(set) ? Math.abs(rise - now) < Math.abs(set - now) : sun.state === "below_horizon";
    }
    return rising ? "dawn" : "dusk";
  }
  return e !== null ? (e < -6 ? "night" : "day") : sun.state === "below_horizon" ? "night" : "day";
}
export function deriveScene(c, states = {}, now, language = "en") {
  const weather = states[c.entity];
  const preview = c.preview_weather !== "off";
  const condition = preview ? c.preview_weather : CONDITIONS.includes(weather?.state) ? weather.state : "partlycloudy";
  const raw = preview ? c.preview_cloud_coverage : numeric(weather?.attributes?.cloud_coverage);
  const fallback = { sunny: 0, "clear-night": 0, partlycloudy: 45, windy: 25, "windy-variant": 60 };
  const coverage = clamp(raw ?? fallback[condition] ?? 100, 0, 100);
  return { condition, coverage, storm: ["lightning", "lightning-rainy"].includes(condition), time: c.preview_time === "auto" ? (preview && condition === "clear-night" ? "night" : timeOfDay(states[c.sun_entity], now)) : c.preview_time,
    rain: c.rain && ["rainy", "pouring", "lightning-rainy", "snowy-rainy"].includes(condition),
    hail: c.hail && condition === "hail",
    snow: c.snow && ["snowy", "snowy-rainy"].includes(condition), fog: c.fog && condition === "fog",
    lightning: c.lightning && ["lightning", "lightning-rainy"].includes(condition),
    warning: !preview && (!weather || ["unknown", "unavailable"].includes(weather.state)) ? translate(language, "noWeather") : "" };
}
export function quality(c, reduced, mobile) {
  const still = c.animation === "off" || (c.animation === "auto" && reduced);
  const low = c.animation === "reduced" || c.performance === "battery";
  return { fps: still ? 0 : low ? 12 : c.performance === "high" && !mobile ? 30 : 20,
    dpr: low ? 1 : c.performance === "high" && !mobile ? 1.5 : 1,
    particles: low ? 16 : c.performance === "high" && !mobile ? 90 : 36,
    flash: !still && !low && !reduced };
}
const PALETTES = { day: ["#3277a7", "#a9d9ec", "#e4edf2"], night: ["#080e24", "#162c4d", "#4c6380"], dawn: ["#343354", "#be8c9b", "#f3c2a0"], dusk: ["#272d55", "#87698f", "#e3a39b"] };
const fraction = value => value - Math.floor(value);
export function stormFlash(seconds, interval) {
  const cycle=Math.floor(seconds/interval), phase=seconds%interval;
  const start=2+fraction(cycle*.618)*1.1;
  const pulse=(offset,duration) => {const t=(phase-start-offset)/duration;return t>=0&&t<1?Math.sin(t*Math.PI)*Math.exp(-t*1.6):0;};
  return { cycle, strength: Math.max(pulse(0,.36),pulse(.65,.28)*.6) };
}
export function precipitationBudget(c, q, w, h, condition) {
  const area = clamp(Math.sqrt(w * h / 850000), .6, 1.35);
  const density = condition === "pouring" || condition === "lightning-rainy" ? 1.6 : condition === "hail" ? .65 : 1;
  return Math.min(q.particles <= 16 ? 64 : q.particles <= 36 ? 210 : 380, Math.round(q.particles * 3.2 * area * density * c.precipitation_intensity / 100));
}
function precipitationSprites() {
  const sprites = {};
  for (const type of ["rain", "snow", "flake", "hail"]) {
    const canvas = document.createElement("canvas"); canvas.width = type === "rain" ? 24 : 40; canvas.height = type === "rain" ? 96 : 40;
    const ctx = canvas.getContext("2d");
    if (type === "rain") {
      const gradient = ctx.createLinearGradient(0, 0, 0, 96); gradient.addColorStop(0, "rgba(175,211,242,0)"); gradient.addColorStop(.7, "rgba(199,226,250,.65)"); gradient.addColorStop(1, "rgba(232,246,255,1)");
      ctx.strokeStyle = gradient; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(20, 1); ctx.lineTo(4, 91); ctx.stroke();
    } else if (type === "hail") {
      const gradient = ctx.createLinearGradient(9, 7, 29, 33); gradient.addColorStop(0, "#fff"); gradient.addColorStop(.4, "#d9efff"); gradient.addColorStop(1, "#789fbf");
      ctx.fillStyle = gradient; ctx.beginPath();
      for (let j=0;j<7;j++) { const a=j*Math.PI*2/7; const x=20+Math.cos(a)*14, y=20+Math.sin(a)*12; j ? ctx.lineTo(x,y) : ctx.moveTo(x,y); } ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.85)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(11,17);ctx.lineTo(17,10);ctx.lineTo(25,12);ctx.stroke();
    } else {
      const glow=ctx.createRadialGradient(20,20,0,20,20,19);glow.addColorStop(0,"rgba(255,255,255,1)");glow.addColorStop(.3,"rgba(239,248,255,.9)");glow.addColorStop(1,"rgba(221,238,255,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,40,40);
      if(type==="flake") {ctx.strokeStyle="#fff";ctx.lineWidth=1.7;for(let j=0;j<6;j++){ctx.save();ctx.translate(20,20);ctx.rotate(j*Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-14);ctx.moveTo(0,-8);ctx.lineTo(-4,-11);ctx.moveTo(0,-8);ctx.lineTo(4,-11);ctx.stroke();ctx.restore();}}
    }
    sprites[type] = canvas;
  }
  return sprites;
}
// Canvas uses a bounded pixel ratio, no CSS blur, no images, and no network requests.
export class SkyRenderer {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext("2d", { alpha: false });
    let seed = 87321;
    const random = () => { seed = (Math.imul(seed,1664525)+1013904223) >>> 0; return seed/4294967296; };
    this.particles = Array.from({length:380}, () => ({x:random(),y:random(),depth:random(),phase:random()*Math.PI*2,cycle:random()}));
  }
  _storm(scene,c,q,seconds) {
    if(!scene.lightning||!q.flash||!c.lightning_strength) return;
    const event=stormFlash(seconds,c.lightning_interval); if(event.strength<=0)return;
    const ctx=this.ctx,w=this.w,h=this.h,intensity=event.strength*c.lightning_strength/100;
    const origin=w*(.2+fraction(event.cycle*.381966)*.6);
    ctx.globalAlpha=intensity*.18;ctx.fillStyle="#c9dbff";ctx.fillRect(0,0,w,h);
    const glow=ctx.createRadialGradient(origin,h*.1,0,origin,h*.1,w*.65);glow.addColorStop(0,"rgba(210,224,255,.65)");glow.addColorStop(1,"rgba(130,160,220,0)");ctx.globalAlpha=intensity;ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    const points=[[origin,-10]];let x=origin;
    for(let i=1;i<=8;i++){x+=(fraction((i+1)*(event.cycle+3)*.754877)-.5)*w*.12;points.push([x,h*(i/8)*.62]);}
    const stroke=(width,color,alpha) => {ctx.lineWidth=width;ctx.strokeStyle=color;ctx.globalAlpha=intensity*alpha;ctx.beginPath();points.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.stroke();};
    ctx.lineJoin="round";stroke(9,"#8caaff",.15);stroke(3,"#c0d4ff",.7);stroke(1.1,"#f3f7ff",.95);
    ctx.lineWidth=.8;ctx.globalAlpha=intensity*.55;
    for(const n of [3,5]){const p=points[n];ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(p[0]+w*.055,p[1]+h*.04);ctx.lineTo(p[0]+w*.035,p[1]+h*.12);ctx.stroke();}
    ctx.globalAlpha=1;
  }
  _precipitation(scene, c, q, seconds) {
    if ((!scene.rain && !scene.snow && !scene.hail) || !c.effects_opacity || !c.precipitation_intensity) return;
    if (!this.sprites) this.sprites = precipitationSprites();
    const ctx=this.ctx, w=this.w, h=this.h, t=seconds*c.precipitation_speed/100;
    const count=precipitationBudget(c,q,w,h,scene.condition), opacity=c.effects_opacity/100;
    for(let i=0;i<count;i++) {
      const p=this.particles[i], d=.25+p.depth*.75;
      const snow=scene.snow && (!scene.rain || i%2===0);
      ctx.globalAlpha=opacity*(.35+d*.65);
      if(scene.hail) {
        const ground=h*(.78+p.y*.2), speed=270+d*480;
        const phase=fraction(p.cycle+t*speed/(ground+100));
        let x=fraction(p.x+t*(30+d*35)/(w+70))*(w+70)-35, y;
        if(phase<.78) {const f=phase/.78;y=-30+(ground+30)*f*f;}
        else {const bounce=(phase-.78)/.22;y=ground-(18+d*48)*4*bounce*(1-bounce);x+=bounce*(14+d*24);}
        const size=4+d*7;ctx.drawImage(this.sprites.hail,x-size/2,y-size/2,size,size);
        if(phase>.78 && phase<.83) {const radius=(phase-.78)*140;ctx.strokeStyle="rgba(215,237,255,.65)";ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,ground,radius,radius*.22,0,0,Math.PI*2);ctx.stroke();}
      } else if(snow) {
        const y=fraction(p.y+t*(18+d*63)/(h+35))*(h+35)-18;
        const wind=Math.sin(t*(.45+d*.55)+p.phase)*(12+d*34);
        const x=fraction(p.x+t*(5+d*12)/(w+60))*(w+60)-30+wind;
        const size=3+d*d*12;
        if(d>.75) {ctx.save();ctx.translate(x,y);ctx.rotate(t*.25+p.phase);ctx.drawImage(this.sprites.flake,-size/2,-size/2,size,size);ctx.restore();}
        else ctx.drawImage(this.sprites.snow,x-size/2,y-size/2,size,size);
      } else {
        const heavy=scene.condition==="pouring" || scene.condition==="lightning-rainy";
        const speed=(heavy?700:470)+d*600;
        const y=fraction(p.y+t*speed/(h+100))*(h+100)-60;
        const gust=45+Math.sin(t*.55)*12;
        const x=fraction(p.x-t*(gust+d*45)/(w+100))*(w+100)-50;
        const length=(heavy?28:18)+d*44;
        ctx.drawImage(this.sprites.rain,x,y,5+d*9,length);
        if(i%6===0) {const pulse=fraction(p.cycle+t*(heavy?2.3:1.7));if(pulse<.24){ctx.globalAlpha=opacity*(1-pulse/.24)*.38;ctx.strokeStyle="#cde9ff";ctx.lineWidth=.8;ctx.beginPath();ctx.ellipse(p.x*w,h*(.91+p.y*.08),2+pulse*32,1+pulse*5,0,Math.PI,Math.PI*2);ctx.stroke();}}
      }
    }
    ctx.globalAlpha=1;
  }
  resize(w, h, dpr) {
    this.w = Math.max(1, w); this.h = Math.max(1, h);
    this.canvas.width = Math.round(this.w * dpr); this.canvas.height = Math.round(this.h * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  draw(scene, c, q, seconds) {
    const ctx = this.ctx; if (!ctx) return;
    const w = this.w, h = this.h;
    const p = scene.storm ? (scene.time === "night" ? ["#070d1c","#17273e","#354759"] : ["#142235","#34495e","#6b7d89"]) : PALETTES[scene.time];
    ctx.globalAlpha = 1;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, p[0]); sky.addColorStop(0.65, p[1]); sky.addColorStop(1, p[2]);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    if (scene.time === "night" && !scene.storm) {
      ctx.globalAlpha = (1 - scene.coverage / 100) * .65;
      ctx.fillStyle = "#e4eeff";
      for (let i = 0; i < 55; i++) ctx.fillRect(((i * 137.51) % 997) / 997 * w, ((i * 73.7) % 431) / 431 * h * .65, 1.4, 1.4);
    }
    classicLight(ctx,w,h,scene);
    const darkness = scene.coverage / 100 * (scene.time === "night" ? .2 : .36);
    ctx.globalAlpha = darkness; ctx.fillStyle = "#25364c"; ctx.fillRect(0, 0, w, h);
    const coverage=scene.storm?Math.max(85,scene.coverage):scene.coverage;
    if (c.clouds && coverage>0 && (route().startsWith('/weather-lab/') || location.pathname.startsWith('/experimental/'))) classicClouds(ctx,w,h,scene,c,coverage,seconds);
    else if (c.clouds && coverage > 0) {
      for (let layer = 0; layer < 2; layer++) {
        const speed = layer ? c.cloud_speed_secondary : c.cloud_speed;
        for (let i = 0; i < 7; i++) {
          const size = w * (.24 + (i % 3) * .09);
          const x = (((i / 6 + seconds / speed * (scene.storm?2.1:1.5) * (layer ? -1 : 1)) % 1.5 + 1.5) % 1.5 - .25) * w;
          const y = h * (.06 + ((i * .137 + layer * .23) % .55));
          ctx.save(); ctx.translate(x, y); ctx.scale(1, .38);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
          const color = scene.storm ? "103,123,146" : scene.time === "night" ? "149,168,198" : "239,245,248";
          g.addColorStop(0, `rgba(${color},.8)`); g.addColorStop(.55, `rgba(${color},.38)`); g.addColorStop(1, `rgba(${color},0)`);
          ctx.globalAlpha = coverage / 100 * c.cloud_opacity / 100 * (scene.storm ? .9 : .66);
          ctx.fillStyle = g; ctx.fillRect(-size, -size, size * 2, size * 2); ctx.restore();
        }
      }
    }
    ctx.globalAlpha = c.effects_opacity / 100;
    classicHills(ctx,w,h,scene,c);
    this._precipitation(scene, c, q, seconds);
    ctx.globalAlpha = c.effects_opacity / 100;
    if (scene.fog) {
      const fog = ctx.createLinearGradient(0, 0, 0, h);
      fog.addColorStop(0, "rgba(200,215,225,.12)"); fog.addColorStop(1, "rgba(215,226,232,.8)");
      ctx.fillStyle = fog; ctx.fillRect(0, 0, w, h);
    }
    this._storm(scene,c,q,seconds);
    ctx.globalAlpha = 1;
  }
}
function composedParent(node) { return node.parentElement || node.getRootNode?.().host || null; }
export function fadeGradient(image, factor) {
  if (!/gradient\(/.test(image) || /url\(/.test(image)) return image;
  return image.replace(/rgba?\([^)]*\)/g, color => `color-mix(in srgb, ${color} ${factor * 100}%, transparent)`);
}
export function glassBlur(c,mobile) {
  if(c.performance==="battery"||c.card_effect==="soft"||c.card_effect==="none")return 0;
  return Math.min(mobile?8:24,c.glass_blur*(c.card_effect==="frosted"?1.5:1));
}
// Only touches surfaces inside the selected view; every inline property is reversible.
export class ViewCardStyles {
  constructor(view) { this.view = view; this.saved = new Map(); this.observers = []; this.dirty = true; this.bases = new WeakMap(); }
  _set(el, property, value) {
    let record = this.saved.get(el);
    if (!record) { record = new Map(); record.hadStyleAttribute = el.hasAttribute("style"); this.saved.set(el, record); }
    if (!record.has(property)) record.set(property, { value: el.style.getPropertyValue(property), priority: el.style.getPropertyPriority(property) });
    el.style.setProperty(property, value, "important"); record.get(property).applied = el.style.getPropertyValue(property);
  }
  _border(el,visible) {
    for(const side of ["top","right","bottom","left"]) {
      this._set(el,`border-${side}-width`,visible?"1px":"0px");
      if(visible) {
        this._set(el,`border-${side}-style`,"solid");
        this._set(el,`border-${side}-color`,"color-mix(in srgb, var(--primary-text-color, white) 32%, transparent)");
      }
    }
  }
  restore() {
    if(this.pending!==undefined)cancelAnimationFrame(this.pending);this.pending=undefined;
    for (const observer of this.observers) observer.disconnect(); this.observers = [];
    for (const [el, record] of this.saved) {
      for (const [property, original] of record) {
      // Preserve a newer inline edit made by another component while the effect was active.
      if (el.style.getPropertyValue(property) !== original.applied || el.style.getPropertyPriority(property) !== "important") {
        if(["background-color","background-image","opacity"].includes(property))this.bases.delete(el);
        continue;
      }
      if (original.value) el.style.setProperty(property, original.value, original.priority);
      else el.style.removeProperty(property);
      }
      if (!record.hadStyleAttribute && !el.style.length) el.removeAttribute("style");
    }
    this.saved.clear(); this.key = undefined; this.dirty = true;
  }
  apply(c) {
    this.config=c;
    const mobile=matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    const key = JSON.stringify([c.card_background_transparency,c.fade_card_content,c.card_content_transparency,c.card_effect,c.glass_blur,c.glass_shine,c.card_border,c.card_shadow,c.performance,mobile,c._sceneContrast]);
    if (this.key === key && !this.dirty) return;
    this.restore(); this.key = key; this.dirty = false;
    if (c.card_effect==="none") return;
    const roots = [this.view], surfaces = [], wrappers = [], details = [], fills = [];
    const seen = new Set();
    while (roots.length) {
      const root = roots.shift(); if (seen.has(root)) continue; seen.add(root);
      const observer = new MutationObserver(records => {
        this.dirty = true;
        for(const record of records) {
          if(record.type==="attributes")this.bases.delete(record.target);
          const node=record.target.nodeType===3?record.target.parentElement:record.target;
          if(node?.localName==="style")this.bases=new WeakMap();
        }
        if(this.pending===undefined)this.pending=requestAnimationFrame(()=>{this.pending=undefined;if(this.view.isConnected)this.apply(this.config);});
      });
      observer.observe(root, { childList: true, characterData:true, subtree: true, attributes:true,attributeFilter:["style","class"] }); this.observers.push(observer);
      for (const el of root.querySelectorAll("*")) {
        if (["dynamic-weather-background","dwb-cielo-lab","dwb-lab-settings"].includes(el.localName) || el.hasAttribute("data-dynamic-weather-background")) continue;
        // Keep native section heading cards untouched by the weather glass styling.
        let headingNode = el, isHeading = false;
        while (headingNode && headingNode !== this.view) {
          if (headingNode.localName === "hui-heading-card") { isHeading = true; break; }
          headingNode = composedParent(headingNode);
        }
        if (isHeading) continue;
        if (el.shadowRoot) roots.push(el.shadowRoot);
        if (el.matches("ha-card, .bubble-button-card-container, .bubble-climate-container")) surfaces.push(el);
        if(el.matches(".bubble-icon-container, .bubble-sub-button, .bubble-climate-button, .bubble-temperature-container, .bubble-sub-slider-background, .box"))details.push(el);
        if(el.matches(".bubble-button-background, .bubble-climate-background"))fills.push(el);
        if (el.localName === "hui-card") wrappers.push(el);
      }
    }
    const ownController = el => {
      for (let node = el; node && node !== this.view; node = composedParent(node)) if (node.localName === "dynamic-weather-background") return true;
      return !!el.querySelector?.("dynamic-weather-background,dwb-cielo-lab,dwb-lab-settings");
    };
    const factor = clamp(1 - c.card_background_transparency / 100 + (c.card_effect === "glass" ? (c._sceneContrast || 0) : 0), .15, 1);
    // A native background transition can expose our previous, already faded color
    // through getComputedStyle. Cancel it before measuring or applying the effect.
    // Ownership tracking restores the card's original transition on cleanup.
    for(const el of [...surfaces,...details,...fills,...wrappers])if(!ownController(el))this._set(el,"transition","none");
    for(const el of [...surfaces,...details,...fills,...wrappers])if(!this.bases.has(el)) {
      const style=getComputedStyle(el);this.bases.set(el,{color:style.backgroundColor,image:style.backgroundImage,opacity:Number.parseFloat(style.opacity)||0});
    }
    const mains=surfaces.filter(el=>el.localName!=="ha-card"),outerShells=new Set(),fillOwners=new Map();
    const nearestMain=el=>{for(let node=composedParent(el);node&&node!==this.view;node=composedParent(node))if(mains.includes(node))return node;return null;};
    for(const main of mains)for(let node=composedParent(main);node&&node!==this.view;node=composedParent(node))if(node.localName==="ha-card"){outerShells.add(node);break;}
    for(const fill of fills){const main=nearestMain(fill);if(main)fillOwners.set(fill,main);}
    const paintBases=new Map();
    for(const main of mains) {
      let base=this.bases.get(main);
      if(base.color==="rgba(0, 0, 0, 0)"||base.color==="transparent")for(const [fill,owner]of fillOwners)if(owner===main){const candidate=this.bases.get(fill);if(candidate.color!=="rgba(0, 0, 0, 0)"&&candidate.color!=="transparent"){base=candidate;break;}}
      paintBases.set(main,base);
      if(!ownController(main)){this._set(main,"background-color",base.color);this._set(main,"background-image",base.image);}
    }
    for(const el of [...outerShells,...fillOwners.keys()])if(!ownController(el)){this._set(el,"background-color","transparent");this._set(el,"background-image","none");}
    if(c.card_effect!=="none") {
      for(const el of surfaces) {
        if(ownController(el))continue;
        if(outerShells.has(el)) {
          // Bubble supplies its own rounded surface; avoid a second glass rectangle around it.
          for(const [property,value] of Object.entries({"background-color":"transparent","background-image":"none","box-shadow":"none","backdrop-filter":"none","-webkit-backdrop-filter":"none"}))this._set(el,property,value);
          this._border(el,false);
          continue;
        }
        if(c.card_effect!=="soft") {
          const shine=c.glass_shine/100*.28;
          this._set(el,"background-color","rgb(from var(--card-background-color, #1c1c1c) r g b / 1)");
          this._set(el,"background-image",`linear-gradient(145deg, rgba(255,255,255,${shine}), rgba(255,255,255,0) 55%)`);
          const filter=`blur(${glassBlur(c,mobile)}px) saturate(1.15)`;
          this._set(el,"backdrop-filter",filter);this._set(el,"-webkit-backdrop-filter",filter);
        }
        this._border(el,c.card_border);
        this._set(el,"box-shadow",c.card_shadow?`0 ${Math.round(2+4*c.card_shadow/100)}px ${Math.round(3+13*c.card_shadow/100)}px ${Math.round(2*c.card_shadow/100)}px rgba(0,0,0,${(.02+.73*Math.pow(c.card_shadow/100,1.3)).toFixed(3)}), 0 1px 3px rgba(0,0,0,${(.02+.28*c.card_shadow/100).toFixed(3)}), inset 0 1px 0 rgba(255,255,255,.12)`:"none");
      }
    }
    if (c.card_background_transparency || c.card_effect!=="none") for (const el of [...surfaces,...details]) {
      if (ownController(el)||outerShells.has(el)) continue;
      const style = c.card_effect!=="none"&&c.card_effect!=="soft"&&surfaces.includes(el)?getComputedStyle(el):null;
      const base=paintBases.get(el)||this.bases.get(el);
      const color = style?style.backgroundColor:base.color, image = style?style.backgroundImage:base.image;
      this._set(el, "background-color", (color==="transparent" || color==="rgba(0, 0, 0, 0)")?"transparent":`rgb(from ${color} r g b / ${factor})`);
      const faded = fadeGradient(image, factor);
      if (faded !== image) this._set(el, "background-image", faded);
    }
    if (c.fade_card_content && c.card_content_transparency) {
      // Foregrounds only: ancestor opacity would fade the painted backgrounds twice.
      const contentFactor=1-c.card_content_transparency/100, targets=[];
      const inCard=el=>{for(let n=el;n&&n!==this.view;n=composedParent(n))if(surfaces.includes(n))return true;return false;};
      for(const root of seen)for(const el of root.querySelectorAll("*")) {
        if(ownController(el)||!inCard(el)||el.closest("svg,script,style"))continue;
        if(el.matches("img,video,canvas"))targets.push([el,"opacity",String(Number.parseFloat(getComputedStyle(el).opacity)*contentFactor)]);
        else if([...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))targets.push([el,"color",`rgb(from ${getComputedStyle(el).color} r g b / calc(alpha * ${contentFactor}))`]);
      }
      for(const root of seen)for(const el of root.querySelectorAll("svg"))if(!ownController(el)&&inCard(el)&&!el.parentElement?.closest("svg")) {
        const style=getComputedStyle(el);
        targets.push([el,"color",style.color],[el,"opacity",String(Number.parseFloat(style.opacity)*contentFactor)]);
      }
      for(const [el,property,value]of targets)this._set(el,property,value);
    }
    // Our own style writes must not trigger another pass or become a new baseline.
    for(const observer of this.observers)observer.takeRecords();
  }
}
export function findView(node) {
  for (let el = composedParent(node); el; el = composedParent(el)) {
    if (["hui-card-preview", "hui-dialog-edit-card", "ha-dialog", "dialog"].includes(el.localName)) return null;
    if (el.localName === "hui-view") return el;
  }
  return null;
}
const tabTypes=["hui-sections-view","hui-masonry-view","hui-panel-view","hui-sidebar-view"];
function tabLayouts(view){
  const roots=[view.shadowRoot,view].filter(Boolean);
  return [...new Set(roots.flatMap(root=>tabTypes.flatMap(tag=>[...root.querySelectorAll(tag)])))].filter(el=>el.getClientRects().length);
}
function originalTabView(){
  const root=document.querySelector("home-assistant");
  if(!root)return null;
  const queue=[root],seen=new Set();
  while(queue.length){
    const node=queue.shift();if(!node||seen.has(node))continue;seen.add(node);
    if(node.localName==="hui-view"&&node.getClientRects().length&&getComputedStyle(node).visibility!=="hidden")return node;
    if(node.localName==="ha-card"||node.localName==="ha-dialog"||node.localName==="hui-card")continue;
    if(node.shadowRoot)queue.push(...node.shadowRoot.children);
    queue.push(...(node.children||[]));
  }
  return null;
}
let outgoingTab=null;
function clearOutgoingTab(){if(outgoingTab){clearTimeout(outgoingTab.timer);outgoingTab.layer.remove();outgoingTab=null;}}
function captureOutgoingTab(view){
  const layout=tabLayouts(view)[0];if(!layout)return;
  const vr=view.getBoundingClientRect(),lr=layout.getBoundingClientRect();
  const left=Math.max(0,vr.left),top=Math.max(0,vr.top,lr.top),right=Math.min(innerWidth,vr.right),bottom=Math.min(innerHeight,vr.bottom);
  if(right-left<20||bottom-top<20)return;
  clearOutgoingTab();
  const layer=document.createElement("div"),sheet=document.createElement("div");
  layer.dataset.dwbLabTransition="";layer.setAttribute("aria-hidden","true");layer.inert=true;
  Object.assign(layer.style,{position:"fixed",left:left+"px",top:top+"px",width:(right-left)+"px",height:(bottom-top)+"px",overflow:"hidden",zIndex:"40",pointerEvents:"none",visibility:"hidden"});
  Object.assign(sheet.style,{position:"absolute",inset:"0",pointerEvents:"none",textSizeAdjust:"none",webkitTextSizeAdjust:"none"});
  const bridge=document.createElement("div");
  Object.assign(bridge.style,{position:"absolute",inset:"0",overflow:"hidden",pointerEvents:"none",background:"var(--lovelace-background,var(--primary-background-color,transparent))"});
  layer.append(bridge,sheet);
  const props=["backgroundColor","backgroundImage","backgroundSize","backgroundPosition","backgroundRepeat","backgroundClip","borderTop","borderRight","borderBottom","borderLeft","borderRadius","boxShadow","color","fontFamily","fontSize","fontWeight","fontStyle","fontStretch","fontVariant","fontKerning","fontFeatureSettings","fontVariationSettings","lineHeight","letterSpacing","wordSpacing","textAlign","textDecoration","whiteSpace","wordBreak","overflowWrap","textTransform","opacity","objectFit","objectPosition","filter","backdropFilter","fill","stroke"];
  let count=0;
  const textMeasurements=[];
  const intersects=r=>r.width>0&&r.height>0&&r.right>left&&r.left<right&&r.bottom>top&&r.top<bottom;
  const styleOf=(el,copy)=>{const cs=getComputedStyle(el);for(const p of props)try{if(!cs[p].includes("url("))copy.style[p]=cs[p];}catch(_){}copy.style.setProperty("-webkit-text-size-adjust","none");copy.style.setProperty("text-size-adjust","none");copy.style.setProperty("font-size",cs.fontSize,"important");return cs;};
  function render(node,parent,originX,originY){
    if(++count>3500)return;
    if(node.nodeType===3){
      if(!node.textContent.trim())return;
      const range=document.createRange();range.selectNodeContents(node);const rect=range.getBoundingClientRect();
      if(!intersects(rect))return;
      const text=document.createElement("div");text.textContent=node.textContent;
      const source=node.parentElement||node.parentNode?.host;if(source)styleOf(source,text);
      Object.assign(text.style,{position:"absolute",margin:"0",padding:"0",border:"0",background:"none",boxShadow:"none",opacity:"1",left:(rect.left-originX)+"px",top:(rect.top-originY)+"px",width:Math.ceil(rect.width+2)+"px",height:rect.height+"px",whiteSpace:range.getClientRects().length<=1?"pre":"pre-wrap",overflow:"visible",lineHeight:source?getComputedStyle(source).lineHeight:"normal"});
      parent.append(text);if(range.getClientRects().length===1)textMeasurements.push({element:text,rect});return;
    }
    if(node.nodeType!==1||["style","script","link","template","dynamic-weather-background"].includes(node.localName)||node.hasAttribute("data-dynamic-weather-background"))return;
    const cs=getComputedStyle(node);if(cs.display==="none"||cs.visibility==="hidden"||cs.opacity==="0")return;
    if(node.localName==="slot"){for(const child of node.assignedNodes({flatten:true}).length?node.assignedNodes({flatten:true}):node.childNodes)render(child,parent,originX,originY);return;}
    const rect=node.getBoundingClientRect();
    const children=node.shadowRoot?[...node.shadowRoot.childNodes]:[...node.childNodes];
    if(!rect.width||!rect.height||cs.display==="contents"){for(const child of children)render(child,parent,originX,originY);return;}
    if(!intersects(rect))return;
    let copy;
    if(node.localName==="svg"){
      copy=node.cloneNode(true);
      const originals=[node,...node.querySelectorAll("*")],clones=[copy,...copy.querySelectorAll("*")];
      originals.forEach((source,i)=>{const s=getComputedStyle(source);for(const p of ["fill","stroke","strokeWidth","opacity","color","fontSize","fontFamily","fontWeight","textAnchor"])if(clones[i])clones[i].style[p]=s[p];});
    }else if(node.localName==="canvas"){
      copy=document.createElement("canvas");copy.width=node.width;copy.height=node.height;try{copy.getContext("2d").drawImage(node,0,0);}catch(_){}
    }else if(node.localName==="img"){
      copy=document.createElement("img");if(node.currentSrc?.startsWith("data:"))copy.src=node.currentSrc;
    }else copy=document.createElement("div");
    styleOf(node,copy);
    Object.assign(copy.style,{position:"absolute",boxSizing:"border-box",margin:"0",padding:"0",left:(rect.left-originX)+"px",top:(rect.top-originY)+"px",width:rect.width+"px",height:rect.height+"px",overflow:cs.overflow==="visible"?"visible":"hidden",pointerEvents:"none",display:"block"});
    parent.append(copy);
    if(!["svg","canvas","img"].includes(node.localName))for(const child of children)render(child,copy,rect.left+node.clientLeft,rect.top+node.clientTop);
  }
  try{render(layout,sheet,left,top);if(!sheet.childNodes.length)return;document.body.append(layer);
    // Match actual rendered glyph bounds, including mobile text autosizing.
    for(const entry of textMeasurements){
      const {element,rect}=entry;
      if(!element.isConnected)continue;
      const range=document.createRange();range.selectNodeContents(element);
      const measured=range.getBoundingClientRect();
      if(measured.width<1||measured.height<1)continue;
      const sx=rect.width/measured.width,sy=rect.height/measured.height;
      if(sx<.5||sx>2.5||sy<.5||sy>2.5)continue;
      const bounds=element.getBoundingClientRect();
      const dx=rect.left-bounds.left-(measured.left-bounds.left)*sx;
      const dy=rect.top-bounds.top-(measured.top-bounds.top)*sy;
      element.style.transformOrigin="0 0";
      element.style.transform="translate("+dx+"px,"+dy+"px) scale("+sx+","+sy+")";
    }
    outgoingTab={path:location.pathname.replace(/\/$/,""),layer,sheet,bridge,timer:setTimeout(clearOutgoingTab,1900)};}catch(_){layer.remove();}
}
// Dwie bezszwowe warstwy szumu. Koszt generowania ponosimy tylko przy
// zmianie pory lub pogody. Klatki animacji przesuwają gotowe tekstury.
let cloudCache;
// Stałe pola obu warstw są niezależne od zachmurzenia i oświetlenia.
const cloudFields=[];
function classicCloudField(layer){
  if(cloudFields[layer])return cloudFields[layer];
  const w=512,h=192;
  let seed=2179+layer*371;
  const grid=Float32Array.from({length:65536},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  });
  const smooth=x=>x*x*(3-2*x);
  function noise(x,y,n){
    const u=x*n,v=y*n,i=Math.floor(u),j=Math.floor(v);
    const a=smooth(u-i),b=smooth(v-j);
    const p=(j&255)*256,q=((j+1)&255)*256,l=i%n,r=(i+1)%n;
    return (grid[p+l]*(1-a)+grid[p+r]*a)*(1-b)+(grid[q+l]*(1-a)+grid[q+r]*a)*b;
  }
  const field=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h;
    const warp=noise(u,v,4)*.15;
    let f=0;
    for(let n=4,k=.49;n<=128;n*=2,k*=.53)
      f+=k*noise(u+warp,v*(layer?1.05:1.75)+warp,n);
    field[y*w+x]=f;
  }
  cloudFields[layer]=field;
  return field;
}
function cloudTile(layer,cover,night,storm,low){
  const tile=document.createElement('canvas'),w=tile.width=512,h=tile.height=192;
  const ctx=tile.getContext('2d'),img=ctx.createImageData(w,h);
  const field=classicCloudField(layer),smooth=x=>x*x*(3-2*x);
  const shade=night?[28,39,62]:storm?[47,60,78]:low?[96,82,104]:[103,127,154];
  const lit=night?[107,124,151]:storm?[153,165,179]:low?[255,192,145]:[255,253,248];
  for(let i=0;i<field.length;i++){
    const y=Math.floor(i/w),v=y/h,f=field[i];
    const density=smooth(Math.max(0,Math.min(1,(f-.69+cover*.54-v*v*.12)*5)));
    const light=Math.max(0,Math.min(1,.93-.58*f-.22*v+2.7*(f-field[Math.max(0,y-5)*w+i%w])));
    for(let c=0;c<3;c++)img.data[4*i+c]=shade[c]+(lit[c]-shade[c])*light;
    img.data[4*i+3]=255*density*smooth(Math.min(1,(1-v)*4))*(layer?.89:.64);
  }
  ctx.putImageData(img,0,0);
  return tile;
}
function classicClouds(ctx,w,h,scene,c,coverage,seconds){
  const cover=Math.round(coverage/5)*.05,key=[cover,scene.time,scene.storm].join();
  if(cloudCache?.key!==key)cloudCache={key,tiles:[0,1].map(layer=>
    cloudTile(layer,cover,scene.time==='night',scene.storm,['dawn','dusk'].includes(scene.time)))};
  ctx.save();
  ctx.globalAlpha=Math.min(1,coverage/20)*c.cloud_opacity/100;
  cloudCache.tiles.forEach((tile,layer)=>{
    const speed=layer?c.cloud_speed:c.cloud_speed_secondary;
    const span=Math.ceil(Math.max(w,h*1.6)*(layer?1.25:1.55));
    const offset=Math.round((seconds/speed*(scene.storm?1.45:1)%1)*span);
    for(const x of [offset-span,offset])ctx.drawImage(tile,x,0,span,h*(layer?.84:.74));
  });
  ctx.restore();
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
// Krajobraz Canvas 2D: stała geometria w kilometrach, buforowana oddzielnie od światła.
const classicLandCache=new Map();
function landNoise(x,z){
  const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
  const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
  const hash=(a,b)=>{let n=Math.imul(a,1597334677)^Math.imul(b,3812015801);n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967296};
  const a=hash(ix,iz),b=hash(ix+1,iz),c=hash(ix,iz+1),d=hash(ix+1,iz+1);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
const classicMountainCenter=mountainHeight(0,0),classicOriginNoise=landNoise(4.3,3.8);
function classicLandHeight(x,z,mountain){
  if(mountain){
    const distance=Math.hypot(x,z);
    if(distance>=3.8)return mountainHeight(x,z);
    const f=Math.max(0,Math.min(1,(distance-1)/2.8)),range=f*f*(3-2*f);
    const near=classicMountainCenter+.035*(landNoise(x*.85+4.3,z*.85+3.8)-classicOriginNoise);
    return near*(1-range)+mountainHeight(x,z)*range;
  }
  const qx=x*.85+4.3,qz=z*.85+3.8;
  const a=landNoise(qx,qz),b=landNoise(qx*2.07+12.4,qz*2.07),c=landNoise(qx*4.13,qz*4.13+27.1);
  const low=.64*a+.26*b+.10*c;
  return .38*low;
}
function classicLandGeometry(w,h,mountain,azimuth=0){
  const width=Math.min(960,Math.ceil(w)),fullHeight=Math.ceil(h*width/w),top=Math.floor(fullHeight*.42),height=fullHeight-top;
  const key=[width,fullHeight,mountain,azimuth].join();
  if(classicLandCache.has(key)){
    const cached=classicLandCache.get(key);classicLandCache.delete(key);classicLandCache.set(key,cached);return cached;
  }
  const data=new Float32Array(width*height*8),directions=mountain?new Float64Array(width*2):null;
  const hfov=Math.max(1.15,Math.min(2.25,1.12*w/h)),groundAtEye=classicLandHeight(0,0,mountain),eye=groundAtEye+.035;
  for(let x=0;x<width;x++){
    const angle=azimuth+((x+.5)/width-.5)*hfov,dx=Math.sin(angle),dz=Math.cos(angle);
    if(mountain){directions[x*2]=dx;directions[x*2+1]=dz;}
    let open=fullHeight,previousD=0,previousH=groundAtEye;
    for(let d=.035;d<18&&open>top;d=d*1.025+.003){
      const ground=classicLandHeight(dx*d,dz*d,mountain);
      const lastD=previousD,lastH=previousH;previousD=d;previousH=ground;
      const projected=(.9-(ground-eye)/d)/1.1*fullHeight;
      const y=Math.max(top,Math.floor(projected));
      if(y>=open)continue;
      // Przecięcie każdego wiersza z odcinkiem zbocza zamiast pionowych pasów jednego koloru.
      const slope=(ground-lastH)/(d-lastD);
      for(let row=y;row<open;row++){
        const ray=.9-(row+.5)/fullHeight*1.1,denom=ray-slope;
        const depth=Math.max(lastD,Math.min(d,Math.abs(denom)>1e-8?(lastH-eye-slope*lastD)/denom:d));
        const px=dx*depth,pz=dz*depth,h0=classicLandHeight(px,pz,mountain),e=Math.max(mountain?.12:.035,depth/fullHeight);
        const nx=(h0-classicLandHeight(px+e,pz,mountain))/e,nz=(h0-classicLandHeight(px,pz+e,mountain))/e,length=Math.hypot(nx,1,nz);
        const alpine=mountain?Math.max(0,Math.min(1,(h0-1.1)/.45)):0;
        const forest=Math.max(0,Math.min(1,(landNoise(px*.8+2,pz*.8+8)-.4)/.25))*(1-alpine);
        const detail=landNoise(px*38+21,pz*38),patch=landNoise(px*5,pz*5+5.1),crown=.72+.65*landNoise(px*95+32,pz*95);
        const i=((row-top)*width+x)*8;
        data[i]=patch;data[i+1]=forest;data[i+2]=crown*(.94+.1*detail);
        data[i+3]=nx/length;data[i+4]=1/length;data[i+5]=nz/length;data[i+6]=depth;
        data[i+7]=mountain?Math.max(alpine*.8,1-Math.max(0,Math.min(1,(1/length-.72)/.24))):0;
      }
      open=y;
    }
  }
  const land={key,width,height,top,fullHeight,data,directions};classicLandCache.set(key,land);
  if(classicLandCache.size>2)classicLandCache.delete(classicLandCache.keys().next().value);
  return land;
}
function classicHills(ctx,w,h,scene,config={}){
  const degrees=Number(config.landscape_azimuth)||0;
  const azimuth=((degrees%360)+360)%360*Math.PI/180;
  const mountain=config.landscape==='mountains',land=classicLandGeometry(w,h,mountain,azimuth);
  const dark=scene.time==='night'||scene.storm,low=['dawn','dusk'].includes(scene.time);
  const state=config.land_state||landState();
  const coverage=Math.round((scene.coverage||0)/10),key=[scene.time,scene.storm,scene.fog,scene.rain,coverage,...state.map(n=>Math.round(n*1024))].join();
  if(land.paintKey!==key){
    const canvas=land.canvas||document.createElement('canvas');canvas.width=land.width;canvas.height=land.height;
    const image=canvas.getContext('2d').createImageData(land.width,land.height),out=image.data;
    const sample=ctx.getImageData(Math.floor(ctx.canvas.width*.5),Math.floor(ctx.canvas.height*.8),1,1).data;
    const horizon=dark?[35,43,59]:[sample[0],sample[1],sample[2]];
    const sunX=scene.time==='dawn'?-.94:.65,sunY=low?.2:.8,sunZ=.35,length=Math.hypot(sunX,sunY,sunZ);
    const mix=(a,b,f)=>a.map((v,k)=>v*(1-f)+b[k]*f);
    const grass=mix(mix([112,102,79],[75,99,53],state[0]),[116,96,59],state[1]*.32);
    const leaves=mix(mix([65,57,41],[49,76,37],state[0]),[128,80,37],state[1]);
    const trees=mix([26,47,30],leaves,.45);
    const horizontal=Math.hypot(sunX,sunZ),sx=sunX/horizontal,sz=sunZ/horizontal;
    for(let p=0;p<land.width*land.height;p++){
      const i=p*8,d=land.data[i+6];if(!d)continue;
      let direct=Math.max(0,(land.data[i+3]*sunX+land.data[i+4]*sunY+land.data[i+5]*sunZ)/length);
      if(mountain&&direct>0){
        const column=p%land.width;
        const px=land.directions[column*2]*d,pz=land.directions[column*2+1]*d,base=classicLandHeight(px,pz,true);
        let shadow=1;
        for(let j=1;j<=3;j++){
          const distance=.24*j*j,rise=(classicLandHeight(px+sx*distance,pz+sz*distance,true)-base)/distance;
          shadow=Math.min(shadow,Math.max(0,Math.min(1,(sunY/horizontal-rise+.025)/.05)));
          if(shadow===0)break;
        }
        direct*=shadow;
      }
      const shade=dark?.16+.1*direct:low?.45+.55*direct:.62+.55*direct;
      const haze=Math.min(.97,1-Math.exp(-d*((mountain?.055:.13)+(scene.fog?1.8:0)+(scene.rain?.18:0))));
      const patch=land.data[i],forest=land.data[i+1];
      const f=Math.max(0,Math.min(1,(state[2]-patch*.85)/.15));
      const hold=Math.max(0,Math.min(1,(land.data[i+4]-.45)/.49));
      const snow=f*f*(3-2*f)*hold*hold*(3-2*hold)*(1-.45*forest);
      for(let k=0;k<3;k++){
        const grassColor=grass[k]*(1-land.data[i+7])+[122,117,105][k]*land.data[i+7];
        const albedo=grassColor*(.88+.24*patch)*(1-forest)+trees[k]*land.data[i+2]*forest;
        let c=(albedo*(1-snow)+[216,226,234][k]*snow)*shade;
        if(low)c*=[1.11,.96,.85][k];
        out[p*4+k]=c*(1-haze)+horizon[k]*haze;
      }
      out[p*4+3]=255;
    }
    canvas.getContext('2d').putImageData(image,0,0);land.canvas=canvas;land.paintKey=key;
  }
  ctx.save();ctx.globalAlpha=1;ctx.drawImage(land.canvas,0,land.top/land.fullHeight*h,w,land.height/land.fullHeight*h);ctx.restore();
}
// Pomiar asynchroniczny. Brak gl.finish/readPixels i brak zastępowania czasu GPU zegarem CPU.
export class GpuTiming {
constructor(gl){
this.load=uiLoad();
this.gl=gl;this.queue=[];this.values={};this.feedback=[];this.next=0;
this.lost=()=>{this.queue=[];this.active=null;this.values={};this.feedback=[];this.api=null;this.state='lost'};
this.restored=()=>this.init();
gl.canvas.addEventListener('webglcontextlost',this.lost);
gl.canvas.addEventListener('webglcontextrestored',this.restored);
this.init();
}
init(){
this.clear();
const gl=this.gl,ext=gl.getExtension(typeof gl.createQuery==='function'?'EXT_disjoint_timer_query_webgl2':'EXT_disjoint_timer_query');
this.ext=ext;
this.api=!ext?null:typeof gl.createQuery==='function'?{
create:()=>gl.createQuery(),begin:q=>gl.beginQuery(ext.TIME_ELAPSED_EXT,q),
end:()=>gl.endQuery(ext.TIME_ELAPSED_EXT),drop:q=>gl.deleteQuery(q),
ready:q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE),
result:q=>gl.getQueryParameter(q,gl.QUERY_RESULT),
current:()=>gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)
}:{
create:()=>ext.createQueryEXT(),begin:q=>ext.beginQueryEXT(ext.TIME_ELAPSED_EXT,q),
end:()=>ext.endQueryEXT(ext.TIME_ELAPSED_EXT),drop:q=>ext.deleteQueryEXT(q),
ready:q=>ext.getQueryObjectEXT(q,ext.QUERY_RESULT_AVAILABLE_EXT),
result:q=>ext.getQueryObjectEXT(q,ext.QUERY_RESULT_EXT),
current:()=>ext.getQueryEXT(ext.TIME_ELAPSED_EXT,ext.CURRENT_QUERY_EXT)
};
this.state=this.api?'waiting':'unsupported';
}
clear(){
if(this.active){this.api?.end();this.api?.drop(this.active.q);this.active=null}
for(const entry of this.queue)this.api?.drop(entry.q);
this.queue=[];this.values={};this.feedback=[];this.next=0;
if(this.api)this.state='waiting';
}
sample(r,now=performance.now()){
if(r.gl!==this.gl||r.failed||r.lost||this.gl.isContextLost())return;
this.renderer=r;
const key=[r.quality,r.canvas.width,r.canvas.height,r.cssW,r.cssH].join('|');
if(key!==this.key||r.program!==this.program){this.clear();this.key=key;this.program=r.program}
this.software=r.software;
this.label=r.quality+' '+r.canvas.width+'×'+r.canvas.height;
if(this.active)this.clear();
this.from=performance.now();
this.measuring=this.enabled!==false&&this.poll()&&!this.active&&now>=this.next&&this.queue.length<=6;
if(this.measuring)this.next=now+1000;
return this;
}
begin(name){
this.phase=name;
if(this.measuring===false||!this.api||this.active||this.queue.length>=8||this.api.current())return;
const q=this.api.create();
if(q){this.api.begin(q);this.active={q,name,at:performance.now()}}
}
end(){
if(this.phase==='sky'&&this.from!==undefined)this.load.draw(this.from);
this.phase=null;
if(!this.active)return;
this.api.end();this.queue.push(this.active);this.active=null;
}
poll(){
if(this.enabled===false||!this.api||this.gl.isContextLost())return false;
if(this.renderer&&this.renderer.program!==this.program){
this.clear();this.program=this.renderer.program;this.label='';return false;
}
const disjoint=()=>this.gl.getParameter(this.ext.GPU_DISJOINT_EXT);
if(disjoint()){this.clear();this.state='disjoint';return false}
const ready=[],pending=[];
for(const entry of this.queue){
if(this.api.ready(entry.q)){
const ns=this.api.result(entry.q);this.api.drop(entry.q);
if(Number.isFinite(ns)&&ns>=0)ready.push([entry.name,ns/1e6,entry.at]);
}else pending.push(entry);
}
this.queue=pending;
if(disjoint()){this.clear();this.state='disjoint';return false}
for(const [name,ms,at] of ready){
const samples=this.values[name]??=[];
samples.push(ms);if(samples.length>32)samples.shift();
if(name==='sky'){this.feedback.push([ms,at]);if(this.feedback.length>8)this.feedback.shift()}
}
this.state=Object.keys(this.values).length?'ready':'waiting';
return true;
}
report(en=false){
const labels=en?{unsupported:'timer extension unavailable',lost:'context lost',disjoint:'disjoint — samples discarded',waiting:'waiting for results'}:
{unsupported:'brak rozszerzenia pomiarowego',lost:'utrata kontekstu',disjoint:'disjoint — wyniki odrzucone',waiting:'oczekiwanie na wyniki'};
const parts=Object.entries(this.values).map(([name,samples])=>{
const sorted=[...samples].sort((a,b)=>a-b),p=q=>sorted[Math.ceil(q*sorted.length)-1];
return (name==='clouds'?(en?'clouds':'chmury'):(en?'sky/composite':'niebo/kompozycja'))+
(en?' median ':' mediana ')+p(.5).toFixed(2)+' ms · P95 '+p(.95).toFixed(2)+' ms · n='+samples.length;
});
return 'GPU'+(this.label?' '+this.label:'')+': '+(parts.length?parts.join(' | '):labels[this.state]||labels.waiting)+
(this.software?(en?' · software WebGL':' · WebGL programowy'):'');
}
reading(now=performance.now()){
if(this.enabled===false||this.state!=='ready'||this.software||this.renderer?.program!==this.program)return null;
const a=this.feedback.filter(x=>now-x[1]<5000).map(x=>x[0]).sort((a,b)=>a-b);
return a.length>=4?a[Math.ceil(a.length*.75)-1]:null;
}
hint(period){return this.load.hint(period,this.reading())}
dispose(){
this.load.dispose();
this.clear();this.api=null;
this.gl.canvas.removeEventListener('webglcontextlost',this.lost);
this.gl.canvas.removeEventListener('webglcontextrestored',this.restored);
}
}

// Long Task obejmuje cały task, więc odejmujemy czas własnego draw/submit.
function uiLoad(){
let until=0,cpu=0,spans=[],observer;
const nav=()=>{until=performance.now()+3000};
if(globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
try{
observer=new PerformanceObserver(list=>{
for(const e of list.getEntries()){
const end=e.startTime+e.duration;
const own=spans.reduce((s,[a,b])=>s+Math.max(0,Math.min(end,b)-Math.max(e.startTime,a)),0);
if(e.duration-own>=40)until=Math.max(until,end+3000);
}
});
observer.observe({type:'longtask'});
}catch{}
}
for(const e of ['location-changed','popstate'])globalThis.addEventListener?.(e,nav);
return {
draw(start){const end=performance.now();cpu=end-start;spans.push([start,end]);if(spans.length>240)spans.shift()},
hint(period,gpu){return performance.now()<until?2:gpu>0&&gpu<period*.8&&cpu<period*.5?1:0},
dispose(){observer?.disconnect();for(const e of ['location-changed','popstate'])globalThis.removeEventListener?.(e,nav)}
};
}

// Jedna sesja pomiarowa na renderer, współdzielona z diagnostyką.
function autoGpu(r,pace,moving){
if(!r)return;
if(pace&&moving&&!r.software){
const meter=r.autoGpu??=new GpuTiming(r.gl);
meter.poll();return meter;
}
r.autoGpu?.dispose();r.autoGpu=null;
}

// Dodatkowe warstwy Classic są rysowane przed chmurami i przed opadami.
function classicLight(ctx,w,h,s){
  if(s.storm)return;
  const night=s.time==='night', low=['dawn','dusk'].includes(s.time);
  const x=w*(s.time==='dawn'?.29:.71),y=h*(low?.77:.23),r=Math.min(w,h);
  const light=ctx.createRadialGradient(x,y,0,x,y,r*.54);
  light.addColorStop(0,night?'#bfdaff99':low?'#ffbf6ee0':'#fffadfce');
  light.addColorStop(1,night?'#7798ff00':'#ffeccd00');
  ctx.globalAlpha=1-s.coverage*.009;
  ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
  ctx.fillStyle=night?'#e7f2ff':'#fff8df';
  ctx.beginPath();ctx.arc(x,y,r*(night?.021:.033),0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=1;
}
const profileKey='dwb_weather_lab_v1';
const keyFor=h=>'dwb.lab.v1.'+h.user.id;
let session;
// Kolejność kluczy po zapisie w HA nie jest częścią ustawień.
function signature(v){
  if(!v)return 'null';
  const options=v.options||{};
  return JSON.stringify([Object.keys(options).sort().map(k=>[k,options[k]]),[...(v.paths||[])].sort()]);
}
function prefs(h){
  if(session?.id===h.user?.id && session?.value)return session.value;
  try{return JSON.parse(localStorage.getItem(keyFor(h)))||{}}catch{return {}}
}
function receive(s,value){
  if(session!==s)return;
  if(value!=null && (!Array.isArray(value.paths)||!value.paths.every(p=>typeof p==='string')||
     !value.options||typeof value.options!=='object'))return;
  const changed=signature(s.value)!==signature(value);
  s.value=value;
  if(!changed)return;
  if(value)try{localStorage.setItem(keyFor(s.h),JSON.stringify(value))}catch{}
  window.dispatchEvent(new CustomEvent('dwb-profile',{detail:s.id}));
  updateRoute();
}
async function readProfile(h){
  const result=await h.callWS({type:'frontend/get_user_data',key:profileKey});
  if(!result||!Object.hasOwn(result,'value'))throw Error('HA');
  return result.value;
}
function syncProfile(h){
  if(!h?.user?.id||!h.callWS)return;
  if(session?.id===h.user.id&&session.connection===h.connection)return;
  session?.stop?.();clearInterval(session?.timer);
  const s=session={h,id:h.user.id,connection:h.connection};
  const poll=async()=>{
    if(document.hidden||s.reading)return;
    s.reading=true;
    try{receive(s,await readProfile(h))}catch{}finally{s.reading=false}
  };
  (async()=>{
    try{
      const stop=await h.connection.subscribeMessage(({value})=>receive(s,value),
        {type:'frontend/subscribe_user_data',key:profileKey});
      if(session===s)s.stop=stop;else stop();
    }catch{
      if(session!==s)return;
      s.timer=setInterval(poll,30000);
      poll();
    }
  })();
}
const hasType=(v,type)=>JSON.stringify(v).includes('"custom:'+type+'"');
const route=()=>{
  const path=location.pathname.replace(/\/$/,'');
  return path==='/weather-lab'?'/weather-lab/cielo':path;
};
function selectedPath(profile,path){
  const paths=profile.paths||[];
  return paths.includes(path)||paths.includes('/'+path.split('/')[1]+'/*');
}
function effective(h,config){
  const local=prefs(h);
  return selectedPath(local,route())?{...config,...local.options}:config;
}
const english=h=>languageFor(h)==='en';
const renderers={physical:'WebGL · Physical Sky',classic:'Classic · Canvas 2D'};
const choice=(obj,tag)=>Object.hasOwn(obj,tag)?tag:Object.keys(obj)[0];

class LabEditor extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'})}
  setConfig(config){this.config={...config};this.render()}
  set hass(h){
    const changed=!this.h||languageFor(h)!==languageFor(this.h)||h.user?.id!==this.h.user?.id;
    this.h=h;
    if(this.manager)syncProfile(h);
    if(changed)this.render();
  }
  render(){
    if(!this.config||!this.h)return;
    const en=english(this.h), t=(pl,us)=>en?us:pl;
    const local=this.manager?prefs(this.h):{};
    const baseline=signature(local);
    this.edited=false;
    const c=this.manager?{entity:this.config.entity,...(this.config.engine?{engine:this.config.engine}:{}),...local.options}:{...this.config};
    if(c.engine==='cielo')c.engine='physical';
    const root=this.shadowRoot;
    root.innerHTML=`<style>
      :host{display:block;color:var(--primary-text-color,#213547);font:inherit}
      article{display:grid;gap:14px;padding:16px;background:var(--card-background-color,#fff);border-radius:18px}
      fieldset{margin:0;min-width:0;padding:14px;border:1px solid var(--divider-color,#8294ab55);border-radius:14px;display:grid;gap:12px}
      legend{font-weight:600;padding:0 6px;color:var(--primary-color,#126791)}
      label{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
      select,button{font:inherit;padding:9px;max-width:100%;border-radius:9px;color:inherit;background:var(--secondary-background-color,#eef4fa);border:1px solid #8798ae70}
      input{accent-color:var(--primary-color,#126791)} input[type=checkbox]{width:19px;height:19px}
      button{cursor:pointer}button.save{background:var(--primary-color,#126791);color:var(--text-primary-color,#fff)}
      [hidden]{display:none}output{min-width:3em}summary{cursor:pointer}details label{margin:9px 0}
      .sample{padding:18px;border-radius:12px;background:linear-gradient(125deg,#203952,#608fae 46%,#eca676 48%,#69483c)}
      .sample div{padding:12px;color:white;border-radius:10px}
    </style><article></article>`;
    const box=root.querySelector('article');
    const add=(parent,tag,text='')=>{
      const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
    };
    const group=title=>{const el=add(box,'fieldset');add(el,'legend',title);return el};
    if(this.manager)add(box,'strong',t('Dynamic Weather Background · Ustawienia','Dynamic Weather Background · Settings'));
    const sky=group(t('Tło pogodowe','Weather background'));
    const controls={};
    const field=(parent,key,label,def,values)=>{
      const row=add(parent,'label',label);
      const input=add(row,values?'select':'input');controls[key]=row;input.id=key;
      const val=c[key]??def;
      if(values){
        for(const [k,v] of Object.entries(values))input.add(new Option(v,k));
        input.value=choice(values,val);
      }else if(typeof def==='boolean'){
        input.type='checkbox';input.checked=val;
      }else{
        input.type='range';input.min=0;input.max=key==='glass_blur'?24:100;
        input.value=val;
        const out=add(row,'output');input.oninput=()=>{out.value=input.value+(key==='glass_blur'?' px':'%');paint()};
      }
      input.onchange=()=>{
        this.edited=true;
        c[key]=values?input.value:typeof def==='boolean'?input.checked:+input.value;
        paint();
        if(!this.manager)this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:{...c}},bubbles:true,composed:true}));
      };
    };
    const entities=Object.keys(this.h.states).filter(k=>k.startsWith('weather.'));
    if(c.entity&&!entities.includes(c.entity))entities.unshift(c.entity);
    field(sky,'entity',t('Pogoda','Weather'),entities[0],Object.fromEntries(entities.map(k=>[k,k])));
    field(sky,'engine',t('Silnik','Renderer'),'physical',{...renderers,off:t('Tylko wygląd kart','Card appearance only')});
    field(sky,'quality',t('Jakość','Quality'),'auto',Object.fromEntries(['auto','p30','lite','low','medium','high','cinema'].map(k=>[k,k.toUpperCase()])));
    field(sky,'motion',t('Animacja','Animation'),true);
    field(sky,'landscape',t('Krajobraz','Landscape'),'hills',{hills:t('Wzgórza i łąki','Hills and meadows'),mountains:t('Góry','Mountains')});
    const snowSensors=Object.keys(this.h.states).filter(k=>k.startsWith('sensor.')&&['mm','cm','m','in','ft','%'].includes(this.h.states[k].attributes?.unit_of_measurement));
    if(c.snow_depth_entity&&!snowSensors.includes(c.snow_depth_entity))snowSensors.unshift(c.snow_depth_entity);
    field(sky,'snow_depth_entity',t('Pokrywa śnieżna · czujnik (opcjonalnie)','Ground snow sensor (optional)'),'',{'':t('Automatycznie z pogody','Automatic from weather'),...Object.fromEntries(snowSensors.map(k=>[k,k]))});
    if(!this.manager){
      field(sky,'background',t('Cała zakładka','Full view'),false);
      field(sky,'hide_controls',t('Ukryj panel testowy','Hide test controls'),false);
    }
    if(this.manager){
      const navigation=group(t('Nawigacja','Navigation'));
      field(navigation,'view_swipe',t('Przesuwanie zakładek','Swipe between views'),true);
      field(navigation,'view_transition',t('Przejście','Transition'),'fade_slide',{
        fade_slide:t('Przesunięcie i zanikanie','Slide and fade'),fade:t('Zanikanie','Fade'),
        slide:t('Przesunięcie','Slide'),off:t('Wyłączone','Off')});
    }
    const look=group(t('Wygląd kart','Card appearance'));
    field(look,'card_effect',t('Powierzchnia','Surface'),'none',{none:t('Bez zmian','Unchanged'),soft:t('Przezroczystość','Transparency'),glass:'Glass',frosted:'Frosted'});
    field(look,'card_background_transparency',t('Przezroczystość tła','Background transparency'),55);
    field(look,'glass_blur',t('Rozmycie','Blur'),6);
    field(look,'glass_shine',t('Połysk','Shine'),35);
    field(look,'card_shadow',t('Cień','Shadow'),35);
    field(look,'card_border',t('Obramowanie','Border'),true);
    const sample=add(look,'div');sample.className='sample';
    const plate=add(sample,'div',t('Podgląd karty','Card preview'));
    const paint=()=>{
      const get=k=>root.getElementById(k).value;
      if(!this.manager)controls.hide_controls.hidden=!root.getElementById('background').checked;
      controls.quality.hidden=['classic','off'].includes(get('engine'));
      controls.motion.hidden=get('engine')==='off';
      const effect=get('card_effect'), none=effect==='none', glass=['glass','frosted'].includes(effect);
      for(const row of look.querySelectorAll('label'))row.hidden=none&&row!==controls.card_effect;
      controls.glass_blur.hidden=controls.glass_shine.hidden=!glass;
      const alpha=none?1:Math.max(.15,1-get('card_background_transparency')/100);
      plate.style.background='rgba(21,40,59,'+alpha+')';
      if(glass)plate.style.backgroundImage='linear-gradient(145deg,rgba(255,255,255,'+get('glass_shine')*.0028+'),transparent)';
      plate.style.backdropFilter=glass?'blur('+glassBlur({card_effect:effect,glass_blur:+get('glass_blur')},matchMedia('(pointer:coarse)').matches)+'px)':'none';
      plate.style.border=!none&&root.getElementById('card_border').checked?'1px solid #ffffff66':'none';
      plate.style.boxShadow=none?'none':'0 5px 16px rgba(0,0,0,'+get('card_shadow')/100+')';
    };
    paint();
    for(const input of root.querySelectorAll('input[type=range]'))input.oninput();
    if(!this.manager)return;
    const scope=group(t('Dashboardy i zakładki','Dashboards and views'));
    add(scope,'small',t('Profil konta HA na wszystkich urządzeniach. Odznaczenie przywraca ustawienia karty.','Your HA profile on all devices. Uncheck to restore the original card settings.'));
    const selected=new Set(local.paths||[]);
    for(const panel of Object.values(this.h.panels||{})){
      if(panel.component_name!=='lovelace'&&panel.component_name!=='lovelace-panel')continue;
      const path=panel.url_path;
      const item=add(scope,'details');
      add(item,'summary',panel.title||path);
      item.ontoggle=async()=>{
        if(!item.open||item.childElementCount>1)return;
        const msg=add(item,'small','…');
        try{
          const data=await this.h.callWS({type:'lovelace/config',url_path:path==='lovelace'?null:path});
          const views=data.views.map((v,i)=>[v,'/'+path+'/'+(v.path||i)]).filter(([v])=>!hasType(v,'dwb-lab-settings'));
          msg.remove();
          const boxes=[];
          const all=add(add(item,'label',t('Cały dashboard — także nowe zakładki','Entire dashboard — including future views')),'input');all.type='checkbox';
          const wildcard='/'+path+'/*';
          const sync=()=>{all.checked=selected.has(wildcard);all.indeterminate=!all.checked&&boxes.some(b=>b.checked)};
          for(const [v,url] of views){
            if(hasType(v,'dynamic-weather-background')){
              add(item,'p',(v.title||url)+t(' · starsza karta Classic',' · legacy Classic card'));
              continue;
            }
            const b=add(add(item,'label',v.title||url),'input');
            b.type='checkbox';b.dataset.path=url;b.checked=selected.has(url)||selected.has(wildcard);boxes.push(b);
            b.onchange=()=>{
              this.edited=true;
              if(selected.delete(wildcard))for(const box of boxes){if(box.checked)selected.add(box.dataset.path);else selected.delete(box.dataset.path)}
              if(b.checked)selected.add(url);else selected.delete(url);sync();
            };
          }
          all.onchange=()=>{
            this.edited=true;const value=all.checked;
            for(const url of [...selected])if(url.startsWith('/'+path+'/'))selected.delete(url);
            if(value)selected.add(wildcard);
            for(const b of boxes)b.checked=value;
            sync();
          };
          all.disabled=!boxes.length;sync();
        }catch{msg.textContent=t('Nie udało się odczytać zakładek','Unable to read views')}
      };
    }
    const save=add(box,'button',t('Zapisz w Home Assistant','Save to Home Assistant'));save.className='save';
    const reload=add(box,'button',t('Wczytaj profil z HA','Reload HA profile'));
    if(this.h.user?.is_admin){const setup=add(box,'button',t('Kreator instalacji','Setup wizard'));setup.onclick=()=>showDwbSetup(this.h)}
    const note=add(box,'div');note.setAttribute('role','status');
    const conflict=t('Profil zmieniono na innym urządzeniu. Wczytaj go ponownie.','Profile changed on another device. Reload it first.');
    this.refresh=()=>{
      if(this.saving)return;
      if(this.edited)note.textContent=conflict;
      else this.render();
    };
    reload.onclick=async()=>{
      try{const s=session;const value=await readProfile(this.h);receive(s,value);this.render()}
      catch{note.textContent=t('Odczyt HA niedostępny','HA read failed')}
    };
    save.onclick=async()=>{
      const h=this.h,s=session;
      const value={options:{...c},paths:[...selected].sort()};
      this.saving=true;save.disabled=reload.disabled=true;
      for(const field of box.querySelectorAll('fieldset'))field.disabled=true;
      try{
        const previous=await readProfile(h);
        if(session!==s||h.user.id!==this.h.user.id)return;
        if(previous && signature(previous)!==baseline){
          receive(s,previous);note.textContent=conflict;return;
        }
        await h.callWS({type:'frontend/set_user_data',key:profileKey,value});
        const stored=await readProfile(h);
        if(session!==s)return;
        receive(s,stored);
        if(signature(stored)!==signature(value)){note.textContent=conflict;return}
        this.render();
        this.shadowRoot.querySelector('[role=status]').textContent=t('Zapisano w HA','Saved to HA')+' · '+selected.size;
      }catch{note.textContent=t('Nie potwierdzono zapisu w HA. Sprawdź połączenie.','HA save unconfirmed. Check connection.')}
      finally{
        this.saving=false;save.disabled=reload.disabled=false;
        for(const field of box.querySelectorAll('fieldset'))field.disabled=false;
      }
    };
  }
}

class LabSettings extends LabEditor {
  constructor(){
    super();this.manager=true;
    this.listener=e=>{if(e.detail===this.h?.user?.id)this.refresh?.()};
  }
  connectedCallback(){window.addEventListener('dwb-profile',this.listener)}
  disconnectedCallback(){window.removeEventListener('dwb-profile',this.listener)}
  getCardSize(){return 9}
}

// Poza wybranymi ścieżkami nie szukamy widoku ani nie tworzymy tła.
let injected, retry, watch;
function updateRoute(){
  clearTimeout(retry);clearInterval(watch);
  injected?.remove();injected=null;
  const path=route(),ha=document.querySelector('home-assistant');
  if(!ha?.hass?.user){retry=setTimeout(updateRoute,1000);return}
  syncProfile(ha.hass);
  const cfg=prefs(ha.hass);
  if(!selectedPath(cfg,path))return;
  const view=activeTabView();
  if(!view||!customElements.get('dwb-cielo-lab')){retry=setTimeout(updateRoute,400);return}
  const tabs=view.lovelace?.config?.views;
  const current=tabs?.find((v,i)=>String(v.path||i)===path.split('/').pop());
  if(!current)return;
  if(tabs[view.index]&&tabs[view.index]!==current){retry=setTimeout(updateRoute,80);return}
  if(/"custom:(dwb-cielo-lab|dynamic-weather-background|dwb-lab-settings)"/.test(JSON.stringify(current)))return;
  const card=document.createElement('dwb-cielo-lab');
  card.setConfig({...cfg.options,background:true,hide_controls:true});
  card.hass=ha.hass;
  (view.shadowRoot||view).append(card);
  injected=card;
  watch=setInterval(()=>{
    if(!card.isConnected||route()!==path||!selectedPath(prefs(ha.hass),path))updateRoute();
    else card.hass=ha.hass;
  },1000);
}
// Jedna próbka dopiero po zleceniu rzeczywistej klatki renderera.
function frameReport(gaps,target){
  const sorted=[...gaps].sort((a,b)=>a-b);
  const elapsed=gaps.reduce((a,b)=>a+b,0);
  const p=q=>sorted[Math.ceil(q*sorted.length)-1];
  return {fps:1000*gaps.length/elapsed,median:p(.5),p95:p(.95),max:p(1),
    slow:gaps.filter(x=>x>1500/target).length,count:gaps.length};
}
// Numery obiektów obowiązują tylko w bieżącym dokumencie. WeakMap nie
// utrzymuje odłączonych kart, kontekstów ani programów przy życiu.
const objectIds=new WeakMap();
let nextId=0,lastDraw;
function objectId(obj){
  if(!obj)return '-';
  if(!objectIds.has(obj))objectIds.set(obj,++nextId);
  return objectIds.get(obj);
}
function traceDraw(card,now){
  const r=card.renderer;
  if(!transitionDebug||!r||card.$('engine').value!=='physical')return;
  const renderer=objectId(r),gl=objectId(r.gl),canvas=objectId(r.canvas),program=objectId(r.program);
  const old=lastDraw;
  const first=card.firstLabFrame;
  const reused=old&&old.renderer===renderer&&old.gl===gl&&old.canvas===canvas;
  const count=reused?old.count+1:1;
  lastDraw={renderer,gl,canvas,program,now,count};
  if(first||!reused||program!==old.program||card.nextLabSample<=now){
    const reason=!old?'initial':!reused?'new':first?'reuse':program!==old.program?'shader':'sample';
    traceTab('WebGL '+reason+' renderer='+renderer+' gl='+gl+' canvas='+canvas+
      ' program='+program+' frame='+count+' t='+card.t.toFixed(3)+
      ' gap='+(old?Math.round(now-old.now)+'ms':'-')+' '+r.quality+' '+r.canvas.width+'x'+r.canvas.height+
      ' skipped='+card.labSkipped+' motion='+card.moving+' lost='+r.gl.isContextLost());
    if(first){
      const container=card.portal?.parentNode?.host||card.portal?.parentElement;
      traceTab('layer connected='+card.canvas.isConnected+' z='+getComputedStyle(card.portal).zIndex+
        ' container='+container?.localName+' isolation='+(container?getComputedStyle(container).isolation:'-')+
        ' view-z='+getComputedStyle(card.view).zIndex);
    }
    card.nextLabSample=first?now+650:Infinity;
    card.firstLabFrame=false;
  }
}
function diagnostics(card){
  if(!transitionDebug||card.measure)return;
  const en=english(card._hass),t=(pl,us)=>en?us:pl;
  const panel=document.createElement('details');
  panel.style.cssText='width:100%;line-height:1.75';
  panel.dataset.noSwipe='';
  panel.innerHTML=`<summary style="cursor:pointer">${t('Diagnostyka wydajności','Performance diagnostics')}</summary>
    <label>${t('Cel','Target')} <select id="benchTarget"><option value="15">P30 · 15 FPS</option>
    <option value="30">${t('Telefon','Phone')} · 30 FPS</option>
    <option value="60">${t('Komputer','Desktop')} · 60 FPS</option></select></label>
    <button id="benchStart"></button>
    <div style="font-size:.87em">${t('Bieżąca scena i jakość · 2 s rozgrzewki + 15 s pomiaru · cel nie zmienia jakości','Current scene and quality · 2 s warm-up + 15 s sampling · target does not change quality')}</div>
    <div id="benchResult" role="status" style="white-space:pre-line"></div>`;
  card.shadowRoot.querySelector('.controls').append(panel);
  const target=card.$('benchTarget'),button=card.$('benchStart'),out=card.$('benchResult');
  target.value=card.$('quality').value==='p30'?'15':matchMedia('(pointer:coarse)').matches?'30':'60';
  let run,timer;
  function stop(message){
    clearTimeout(timer);
    if(card.gpu!==card.renderer?.autoGpu)card.gpu?.dispose();card.gpu=null;
    run=null;target.disabled=false;button.textContent=t('Uruchom test','Run test');
    if(message)out.textContent=message;
  }
  stop();
  card.stopTest=()=>{if(run)stop(t('Test przerwany','Test interrupted'))};
  button.onclick=()=>{
    if(run){card.stopTest();return}
    const engine=card.$('engine').value;
    if(engine==='off'||card.media.matches||!card.$('motion').checked||
       (engine!=='classic'&&(!card.renderer||card.renderer.software||card.renderer.failed||card.renderer.lost))){
      stop(t('Włącz animację i sprawdź akcelerację GPU lub wybierz Classic.','Enable animation and check GPU acceleration or choose Classic.'));return;
    }
    const now=performance.now();
    if(engine!=='classic')card.gpu=card.renderer.autoGpu||new GpuTiming(card.renderer.gl);
    run={start:now+2000,next:now+500,gaps:[],busy:0,levels:new Set(),target:+target.value};
    target.disabled=true;button.textContent=t('Zatrzymaj','Stop');
    out.textContent=t('Rozgrzewka…','Warming up…');
    timer=setTimeout(()=>stop(t('Za mało klatek','Not enough frames')),24000);
  };
  card.shadowRoot.querySelector('.controls').addEventListener('change',e=>{
    if(!panel.contains(e.target))card.stopTest();
  });
  card.measure=(now,busy=false)=>{
    if(card.labTrace){
      if(!busy)traceDraw(card,now);
      else if(++card.labSkipped===1)traceTab('WebGL busy renderer='+objectId(card.renderer));
    }
    if(!run||now<run.start)return;
    if(!run.gpuStarted){card.gpu?.clear();run.gpuStarted=true}
    card.gpu?.poll();
    if(busy){run.busy++;return}
    const flat=card.$('engine').value==='classic',r=flat?card.flat:card.renderer;
    const label=(flat?'Classic':r.quality)+' '+r.canvas.width+'×'+r.canvas.height;
    run.levels.add(label);
    if(run.last!==undefined)run.gaps.push(now-run.last);
    else run.first=now;
    run.last=now;
    const elapsed=now-run.first;
    if(now<run.next&&elapsed<15000)return;
    run.next=now+1000;
    if(elapsed<15000){
      out.textContent=label+' · '+Math.floor(elapsed/1000)+' / 15 s'+(card.gpu?'\n'+card.gpu.report(en):'');return;
    }
    if(run.gaps.length<3){stop(t('Za mało klatek','Not enough frames'));return}
    const a=frameReport(run.gaps,run.target);
    stop([card.$('engine').value+' · '+card.$('cond').value+' · '+[...run.levels].join(' → '),
      a.fps.toFixed(1)+' / '+run.target+' FPS · '+t('mediana','median')+' '+a.median.toFixed(1)+' ms · P95 '+a.p95.toFixed(1)+' ms · max '+Math.round(a.max)+' ms',
      t('Opóźnione odstępy','Slow intervals')+' '+a.slow+'/'+a.count+' · '+t('pominięcia GPU','GPU skips')+' '+run.busy,
      card.gpu?.report(en)||t('GPU: Classic — brak pomiaru','GPU: Classic — not measured')].join('\n'));
  };
}

function connect(card){
  card.$('status').hidden=!transitionDebug;
  card.labTrace=route().startsWith('/weather-lab/');
  if(card.labTrace){
    card.firstLabFrame=true;card.labSkipped=0;
    tracePanel();
    traceTab('connect '+route().split('/')[2]+' index='+card.view?.index+' engine='+(card.config.engine||'physical'));
  }
  syncProfile(card._hass);
  card.stopTest?.();
  const fixed=card.labTrace&&card.config.transition_test===true;
  const c={...(fixed?card.config:effective(card._hass,card.config))};
  if(c.engine==='cielo')c.engine='physical';
  if(!card.$('engine').querySelector('[value=off]'))card.$('engine').add(new Option(english(card._hass)?'Cards only':'Tylko karty','off'));
  card.options=c;
  for(const key of ['engine','quality','motion']){
    const el=card.$(key);
    if(key==='motion')el.checked=c.motion!==false;
    else el.value=c[key]??(key==='engine'?'physical':'auto');
  }
  card.$('engine').onchange=()=>{
    card.endFade?.();
    const mode=card.$('engine').value;
    for(const id of ['scale','quality','date','hour','period','motion','cond']){
      card.$(id).closest('label').style.display=mode==='off'||(mode==='classic'&&['scale','quality','date','hour'].includes(id))?'none':'';
    }
    card.$('period').querySelector('[value=custom]').disabled=mode==='classic';
    if(mode==='classic'&&card.$('period').value==='custom')card.$('period').value='auto';
    if(mode==='off')card.$('status').textContent=english(card._hass)?'Cards only':'Tylko wygląd kart';
  };
  card.$('engine').dispatchEvent(new Event('change'));
  resume(card);
  const panel=card.shadowRoot.querySelector('ha-card');
  panel.hidden=!!c.hide_controls&&!!card.portal;
  card.style.display=panel.hidden?'none':'block';
  card.surface?.restore();card.surface=null;
  if(card.portal){
    card.surface=new ViewCardStyles(card.view);
    card.surface.apply({...DEFAULTS,card_background_transparency:55,glass_blur:6,...c});
  }
  diagnostics(card);
  const controls=card.shadowRoot.querySelector('.controls');
  const glass=['glass','frosted'].includes(c.card_effect);
  controls.style.backdropFilter=glass?'blur('+glassBlur({...DEFAULTS,glass_blur:6,...c},matchMedia('(pointer:coarse)').matches)+'px)':'';
  controls.style.background=c.card_effect&&c.card_effect!=='none'?'rgba(16,34,56,'+Math.max(.15,1-(c.card_background_transparency??55)/100)+')':'';
}
function classic(card,rect,now){
  autoGpu(card.renderer);
  if(!card.flat){
    const canvas=document.createElement("canvas");
    card.canvas.after(canvas);
    card.flat=new SkyRenderer(canvas);
  }
  const r=card.flat;
  r.canvas.hidden=false;card.canvas.hidden=true;card.overlay.hidden=true;
  card.overlay.style.display='none';
  const moving=card.$('motion').checked&&!card.media.matches;
  const key=[rect.width,rect.height,moving,card.$('quality').value].join();
  if(!card.dirty&&key===card.flatKey&&now-card.flatAt<(moving?50:60000))return;
  card.flatKey=key;card.flatAt=now;
  const h=card._hass,cond=card.$('cond').value,period=card.$('period').value;
  const snow=cond==='live'?landSnow(h,card.options,h.states[card.options.entity]?.attributes):{};
  const c={...DEFAULTS,lightning:true,...card.options,land_state:landState(Date.now(),h.config?.latitude,snow.groundSnow),animation:moving?'auto':'off',
    preview_weather:cond==='live'?'off':cond==='sunshower'?'rainy':cond,
    preview_cloud_coverage:({sunny:0,'clear-night':0,sunshower:35,partlycloudy:45,cirrostratus:28})[cond]??90,
    preview_time:['day','dusk','dawn','night'].includes(period)?period:'auto'};
  const s=deriveScene(c,h.states,Date.now());
  const q=quality(c,!moving,rect.width<768);
  if(r.w!==rect.width||r.h!==rect.height)r.resize(rect.width,rect.height,q.dpr);
  if(moving)card.flatSeconds=(card.flatSeconds||0)+Math.min(.1,(now-(card.prevFlat||now))/1000);
  card.prevFlat=now;
  r.draw(s,c,q,card.flatSeconds||0);
  card.startFade?.();
  card.measure?.(now);
  card.$('status').textContent='Classic · Canvas 2D · '+s.condition+' · '+s.time;
  card.dirty=false;
}
// Stała warstwa ma własny kontekst nad tłem hui-view-background (-1).
// Widoki są nad płótnem. Zapisujemy tylko własne zmiany i cofamy je przy wyjściu.
function layerStyles(){
  const saved=[];
  return {
    set(el,property,value){
      saved.push({el,property,value:el.style.getPropertyValue(property),priority:el.style.getPropertyPriority(property),
        hadStyle:el.hasAttribute('style'),applied:value});
      el.style.setProperty(property,value,'important');
    },
    restore(){
      for(const row of saved.reverse()){
        const {el,property,value,priority,hadStyle,applied}=row;
        if(el.style.getPropertyValue(property)!==applied||el.style.getPropertyPriority(property)!=='important')continue;
        if(value)el.style.setProperty(property,value,priority);else el.style.removeProperty(property);
        if(!hadStyle&&!el.style.length)el.removeAttribute('style');
      }
      saved.length=0;
    }
  };
}
// Tło i kontener HA mogą być tworzone ponownie niezależnie od hui-view.
function styleViewContainer(portal,container){
  if(container?.localName==='hui-view-container'||container?.id==='view'){
    portal.dwbContainers??=new WeakSet();
    if(!portal.dwbContainers.has(container)){
      portal.dwbContainers.add(container);
      const base=portal.dwbStack;
      if(getComputedStyle(container).position==='static')base.set(container,'position','relative');
      base.set(container,'z-index','1');
      base.set(container,'background-color','transparent');
      base.set(container,'background-image','none');
    }
    portal.dwbBackgrounds??=new WeakSet();
    for(const node of [...container.children].filter(n=>n.localName==='hui-view-background')){
      if(portal.dwbBackgrounds.has(node))continue;
      portal.dwbBackgrounds.add(node);
      portal.dwbStack.set(node,'visibility','hidden');
    }
  }
}
let liveLayer;
function layerStack(portal,view){
  liveLayer=portal;
  if(!portal.dwbStack){
    const container=portal.parentNode?.host||portal.parentElement;
    const styles=layerStyles();
    if(container)styles.set(container,'isolation','isolate');
    portal.dwbStack=styles;
  }
  portal.style.zIndex='0';
  styleViewContainer(portal,view.parentElement);
  if(!portal.dwbObserver){
    const owner=portal.parentNode;
    portal.dwbObserver=new MutationObserver(records=>{
      if(!records.some(r=>r.target===owner||r.target.localName==='hui-view-container'||r.target.id==='view'))return;
      for(const node of owner.children)styleViewContainer(portal,node);
    });
    portal.dwbObserver.observe(owner,{childList:true,subtree:true});
  }
  const styles=layerStyles();
  if(getComputedStyle(view).position==='static')styles.set(view,'position','relative');
  styles.set(view,'z-index','1');
  return ()=>styles.restore();
}
function releasePortal(portal){
  if(parked?.portal===portal)return;
  portal.dwbObserver?.disconnect();
  portal.dwbStack?.restore();
  if(liveLayer===portal)liveLayer=null;
  portal.remove();
}
// Jedna sesja tła na użytkownika i dashboard. Bez drugiej pętli animacji.
let parked;
function discard(){
  if(!parked)return;
  clearTimeout(parked.timeout);
  parked.holder?.remove();
  if(parked.portal){parked.portal.dwbObserver?.disconnect();parked.portal.dwbStack?.restore();if(liveLayer===parked.portal)liveLayer=null;parked.portal.remove();}
  parked.state.renderer?.dispose();
  parked=null;
}
const sharedKeys=['renderer','canvas','flat','t','wind','flatSeconds','prevFlat',
  'current','camera','strike','mode','pacing','cameraTime','size'];
function persistentBackground(h){
  return route().startsWith('/weather-lab/')||!!(h?.user?.id&&selectedPath(prefs(h),route()));
}
function persistentPortal(h){
  const key=JSON.stringify([h?.user?.id,route().split('/')[1]]);
  if(parked?.key!==key){discard();return null}
  return parked.portal;
}
function park(card){
  if(card.portal?.hasAttribute('data-dwb-persistent')&&!persistentBackground(card._hass)){
    releasePortal(card.portal);return;
  }
  traceTab('park index='+card.view?.index+' engine='+card.$('engine')?.value);
  if(!card.portal||!card.labKey||(!card.renderer&&!card.flat))return;
  discard();
  card.endFade?.();
  const state={};
  for(const key of sharedKeys)state[key]=card[key];
  const placeholder=card.canvas.cloneNode();
  placeholder.hidden=false;
  const persistent=card.portal.hasAttribute('data-dwb-persistent');
  if(!persistent){
    card.canvas.replaceWith(placeholder);
    card.flat?.canvas.remove();
  }
  const holder=null;
  card.canvas=placeholder;
  card.renderer=card.flat=card.pacing=card.mode=null;
  card.wind=[0,0];card.t=card.flatSeconds=0;card.strike=null;
  const controls={};
  if(persistent)for(const id of ['cond','period','date','hour','scale','dir','az','names']){
    const el=card.$(id);
    controls[id]=el.type==='checkbox'?el.checked:el.value;
  }
  parked={portal:persistent?card.portal:null,holder,controls,state,key:card.labKey,at:performance.now(),engine:card.$('engine').value,
    moving:card.$('motion').checked,timeout:setTimeout(discard,60000)};
}
function resume(card){
  if(!card.portal||!card._hass?.user?.id)return;
  card.labKey=JSON.stringify([card._hass.user.id,route().split('/')[1]]);
  if(!parked||card.renderer||card.flat)return;
  if(parked.key!==card.labKey){discard();return}
  const {state,at,engine,moving,controls,holder}=parked;
  if(state.canvas.parentNode?.host?.hasAttribute('data-dwb-persistent')&&engine===card.$('engine').value){
    for(const [id,value] of Object.entries(controls||{})){
      const el=card.$(id);
      if(el.type==='checkbox')el.checked=value;else el.value=value;
    }
  }
  if(card.labTrace)traceTab('resume renderer='+objectId(state.renderer)+' t='+state.t.toFixed(3));
  clearTimeout(parked.timeout);parked=null;
  if(!state.canvas.parentNode?.host?.hasAttribute('data-dwb-persistent'))card.canvas.replaceWith(state.canvas);
  Object.assign(card,state);
  if(card.flat&&card.flat.canvas.parentNode!==card.canvas.parentNode)card.canvas.after(card.flat.canvas);
  holder?.remove();
  if(card.labTrace)traceTab('canvas resumed connected='+card.canvas.isConnected);
  if(card.renderer)card.renderer._onLostCb=card.renderer._onRestoredCb=card.wake;
  const dt=Math.max(0,(performance.now()-at)/1000);
  if(moving&&!card.media.matches&&dt<2){
    if(engine==='classic')card.flatSeconds=(card.flatSeconds||0)+dt;
    else if(engine!=='off'&&card.current){
      card.t+=dt;
      card.wind=card.wind.map((v,i)=>(v+card.current.windDir[i]*card.current.windSpeed*dt)%4096);
    }
  }
  card.prevFlat=undefined;
  card.last=0;card.dirty=true;
  const next=card.$('engine').value;
  if(engine!==next&&next!=='off'&&engine!=='off'&&dt<2&&!card.media.matches&&prefs(card._hass).options?.view_transition!=='off'){
    const old=engine==='classic'?card.flat?.canvas:card.canvas;
    if(old){
      // Używamy istniejącej powierzchni. Odczyt bufora WebGL po prezentacji
      // przy preserveDrawingBuffer=false zwróciłby pustą klatkę.
      old.style.setProperty('display','block','important');
      old.style.zIndex='2';
      const fade=old.animate([{opacity:1},{opacity:0}],{duration:480,easing:'ease-in-out'});
      // Czekamy na pierwszą klatkę nowego silnika, także po kompilacji GLSL.
      fade.pause();
      card.startFade=()=>{card.startFade=null;fade.play()};
      card.endFade=()=>{
        card.startFade=null;
        fade.onfinish=fade.oncancel=null;
        fade.cancel();
        old.style.removeProperty('display');old.style.removeProperty('z-index');
        card.endFade=null;
      };
      fade.onfinish=fade.oncancel=card.endFade;
    }
  }
}

// Buforowane zakładki HA mogą mieć rozmiar i visibility:visible poza ekranem.
// Nie zatrzymuj wyszukiwania na pierwszym hui-view z poprzednim indeksem.
function activeTabView(){
  if(!route().startsWith('/weather-lab/'))return originalTabView();
  const target=route().split('/')[2],queue=[document.querySelector('home-assistant')];
  let fallback;
  for(const node of queue){
    if(!node||node.matches('ha-card,ha-dialog,hui-card,[hidden],[inert],[aria-hidden=true]'))continue;
    if(node.localName==='hui-view'){
      const rect=node.getBoundingClientRect();
      if(rect.right<=0||rect.left>=innerWidth||rect.bottom<=0||rect.top>=innerHeight||
         getComputedStyle(node).visibility==='hidden')continue;
      const current=node.lovelace?.config?.views?.[node.index];
      if(current&&String(current.path??node.index)===target)return node;
      if(!current)fallback??=node;
      continue;
    }
    if(node.shadowRoot)queue.push(...node.shadowRoot.children);
    queue.push(...node.children);
  }
  return fallback;
}
function navConfig(view){
  const h=view?.hass||document.querySelector('home-assistant')?.hass;
  const views=view?.lovelace?.config?.views;
  if(!h?.user||!views||view.lovelace.editMode)return;
  const profile=prefs(h),path=route(),lab=path.startsWith('/weather-lab/');
  if(!lab&&!selectedPath(profile,path))return;
  const tabs=views.map((v,i)=>({v,path:String(v.path??i)}))
    .filter(({v})=>!v.subview&&v.visible!==false&&(!Array.isArray(v.visible)||v.visible.some(e=>e.user===h.user.id)));
  const index=tabs.findIndex(t=>t.path===path.split('/')[2]);
  if(index<0||hasType(tabs[index].v,'dynamic-weather-background'))return;
  const options=profile.options||{};
  return {tabs,index,swipe:options.view_swipe??true,mode:options.view_transition??'fade_slide'};
}
let gesture;
const touchOptions={capture:true,passive:true};
window.addEventListener('touchstart',e=>{
  gesture=null;
  if(e.touches.length!==1||e.defaultPrevented)return;
  const path=e.composedPath(),view=path.find(el=>el.localName==='hui-view');
  if(!navConfig(view)?.swipe)return;
  const t=e.touches[0];
  if(t.clientX<24||t.clientX>innerWidth-24)return;
  for(const el of path){
    if(el===view)break;
    if(!el.matches)continue;
    if(el.matches('input,textarea,button,select,a,summary,label,[contenteditable],[role=slider],[role=dialog],[role=button],ha-dialog,ha-slider,ha-switch,ha-chart-base,ha-history-graph,ha-control-slider,ha-map,[data-no-swipe]'))return;
    if(el.scrollWidth>el.clientWidth+4&&/auto|scroll/.test(getComputedStyle(el).overflowX))return;
  }
  gesture={view,path:route(),x:t.clientX,y:t.clientY,id:t.identifier,time:performance.now()};
},touchOptions);
window.addEventListener('touchcancel',()=>{gesture=null},touchOptions);
window.addEventListener('touchmove',e=>{
  if(!gesture)return;
  const t=e.touches[0];
  if(e.touches.length!==1||t.identifier!==gesture.id||
     Math.abs(t.clientY-gesture.y)>Math.max(20,Math.abs(t.clientX-gesture.x)*.8))gesture=null;
},touchOptions);
window.addEventListener('touchend',e=>{
  const g=gesture;gesture=null;
  if(!g||e.touches.length||e.defaultPrevented||!g.view.isConnected||route()!==g.path||performance.now()-g.time>1100)return;
  const t=Array.from(e.changedTouches).find(x=>x.identifier===g.id);
  if(!t)return;
  const dx=t.clientX-g.x,dy=t.clientY-g.y;
  if(Math.abs(dx)<Math.max(48,Math.min(90,innerWidth*.12),Math.abs(dy)*1.6))return;
  const cfg=navConfig(g.view);
  if(!cfg?.swipe)return;
  const next=cfg.tabs[cfg.index+(dx<0?1:-1)];
  if(!next||next.path==='..'||next.path==='.'||!next.path||/[/?#]/.test(next.path))return;
  const dest='/'+g.path.split('/')[1]+'/'+next.path;
  traceTab('swipe');
  capture(g.view);
  history.pushState(null,'',dest);
  window.dispatchEvent(new CustomEvent('location-changed',{detail:{replace:false}}));
},touchOptions);

// Poza hui-view, żeby wynik przetrwał wymianę karty i układu.
// Odczyt geometrii bez przejmowania nawigacji, także przy braku profilu tła.
const transitionDebug=new URLSearchParams(location.search).has('dwb_debug');
const traceScope=()=>transitionDebug?/^\/(weather-lab|dashboard-dom)(?:\/|$)/.exec(route())?.[1]:null;
function visibleCard(layout){
  const queue=[layout];
  for(const node of queue){
    if(node.matches('ha-card,hui-card')&&node.getBoundingClientRect().height>2)return node;
    if(node.shadowRoot)queue.push(...node.shadowRoot.children);
    queue.push(...node.children);
    if(queue.length>500)break;
  }
}
// Bez odczytów GPU. Rejestrujemy każdą klatkę widoczności przez całe przejście.
function observeCanvas(id){
  if(!transitionDebug||!route().startsWith('/weather-lab/')||!liveLayer)return;
  const portal=liveLayer,canvas=portal.shadowRoot.querySelector('canvas'),parent=canvas.parentNode;
  const start=performance.now();
  let frames=0,hidden=0,resizes=0,moved=0,previousSize,lastState,previous=start,maxGap=0;
  function sample(now){
    const rect=canvas.getBoundingClientRect(),size=canvas.width+'x'+canvas.height;
    const visible=canvas.isConnected&&canvas.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&rect.width>0&&rect.height>0;
    frames++;if(!visible)hidden++;
    if(previousSize&&size!==previousSize)resizes++;
    if(canvas.parentNode!==parent)moved++;
    previousSize=size;maxGap=Math.max(maxGap,now-previous);previous=now;
    const state=[visible,size,Math.round(rect.x),Math.round(rect.y)].join(' ');
    if(state!==lastState){
      traceTab('#'+id+' canvas '+state);
      lastState=state;
    }
    if(id===transitionId&&route().startsWith('/weather-lab/')&&now-start<1400)requestAnimationFrame(sample);
    else traceTab('#'+id+' canvas audit frames='+frames+' hidden='+hidden+' resizes='+resizes+' moved='+moved+' max-gap='+Math.round(maxGap)+'ms');
  }
  requestAnimationFrame(sample);
}
function observeTab(id){
  const scope=traceScope();
  if(!scope)return;
  for(const delay of [100,390,860,1400])setTimeout(()=>{
    if(transitionId!==id||traceScope()!==scope)return;
    const view=activeTabView();
    if(!view){traceTab('#'+id+' no view');return}
    const layouts=tabLayouts(view);
    const describe=node=>{
      if(!node)return '-';
      const r=node.getBoundingClientRect(),css=getComputedStyle(node);
      return Math.round(r.left)+','+Math.round(r.top)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' α='+Number(css.opacity).toFixed(2);
    };
    const layout=layouts[0];
    const card=layout&&visibleCard(layout);
    traceTab('#'+id+' +'+delay+' index='+view.index+' layouts='+layouts.length+
      ' animations='+(layout?.getAnimations().length||0)+' layout='+describe(layout)+' card='+describe(card)+
      ' exit='+describe(outgoingTab?.sheet));
  },delay);
}
let traceBox,traceOutput,traceDashboard;
const traceLines=[];
function traceTab(message){
  if(!traceScope())return;
  traceLines.push(Math.round(performance.now())+' '+message);
  if(traceLines.length>120)traceLines.shift();
  if(traceBox?.open)showTrace();
}
function showTrace(){
  traceOutput.value=traceLines.join('\n');
  traceOutput.scrollTop=traceOutput.scrollHeight;
}
function tracePanel(){
  const scope=traceScope();
  if(traceDashboard!==scope){
    traceBox?.remove();traceBox=null;traceOutput=null;traceLines.length=0;traceDashboard=scope;lastDraw=null;
  }
  if(!scope||!transitionDebug||traceBox||!document.body)return;
  const en=english(document.querySelector('home-assistant')?.hass||{language:navigator.language});
  traceBox=document.createElement('details');
  traceBox.id='dwb-transition-log';
  traceBox.dataset.noSwipe='';
  traceBox.style.cssText='position:fixed;top:calc(64px + env(safe-area-inset-top));right:10px;z-index:90;background:#122137ed;color:white;border-radius:10px;padding:8px 12px;font:14px/1.5 sans-serif;max-width:calc(100vw - 48px)';
  traceBox.innerHTML=`<summary style="cursor:pointer">${en?'Tab diagnostics':'Diagnostyka przejść'}</summary>
    <textarea readonly aria-label="Dynamic Weather Background log" style="display:block;width:min(510px,78vw);height:32vh;font:12px/1.5 monospace"></textarea>
    <button>${en?'Copy':'Kopiuj'}</button> <button>${en?'Clear':'Wyczyść'}</button> <span role="status"></span>`;
  traceOutput=traceBox.querySelector('textarea');
  const [copy,clear]=traceBox.querySelectorAll('button'),status=traceBox.querySelector('span');
  traceBox.ontoggle=()=>{if(traceBox?.open)showTrace()};
  copy.onclick=async()=>{
    showTrace();
    try{await navigator.clipboard.writeText(traceOutput.value);status.textContent=en?'Copied':'Skopiowano'}
    catch{traceOutput?.select();status.textContent=en?'Copy selection':'Skopiuj zaznaczenie'}
  };
  clear.onclick=()=>{traceLines.length=0;status.textContent='';showTrace()};
  document.body.append(traceBox);
  traceTab(scope==='dashboard-dom'?'DOM · ms':'Dynamic Weather Background · ms · '+route().split('/')[2]);
}
tracePanel();
let previous=route(),transitionId=0,arrival=[];
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
// Starszy moduł Classic tworzy kopię także przy braku konfiguracji przejścia.
// Jej nieanimowany bridge zasłania laboratorium przez 1900 ms. Usuwamy tylko
// kopię o strukturze tego znanego modułu, wyłącznie na ścieżkach Dynamic Weather Background.
let replicaGuard;
function syncReplicaGuard(){
  if(!route().startsWith('/weather-lab/')){
    replicaGuard?.disconnect();replicaGuard=null;return;
  }
  if(replicaGuard||!document.body)return;
  const removeLegacy=node=>{
    if(!route().startsWith('/weather-lab/')||!(node instanceof HTMLElement)||
       node.parentElement!==document.body||node.hasAttribute('data-dwb-lab-transition')||
       !node.inert||node.getAttribute('aria-hidden')!=='true'||node.style.position!=='fixed'||
       node.style.zIndex!=='40'||node.children.length!==2)return;
    const [bridge,sheet]=node.children;
    if(!bridge.style.background.includes('--lovelace-background')||
       sheet.style.position!=='absolute'||sheet.style.pointerEvents!=='none'||
       (sheet.style.textSizeAdjust!=='none'&&sheet.style.webkitTextSizeAdjust!=='none'))return;
    node.remove();
    traceTab('compat removed legacy replica');
  };
  replicaGuard=new MutationObserver(records=>{
    for(const record of records)for(const node of record.addedNodes)removeLegacy(node);
  });
  replicaGuard.observe(document.body,{childList:true});
  for(const node of [...document.body.children])removeLegacy(node);
}
syncReplicaGuard();
function capture(view){
  const cfg=navConfig(view);
  if(!cfg||cfg.mode==='off'||reduceMotion())return;
  captureOutgoingTab(view);
  if(outgoingTab){
    outgoingTab.path=route();
    outgoingTab.bridge.remove();
  }
}
// Przechwyć wygląd przed odłączeniem przez HA. Nie blokuj obsługi kliknięcia.
window.addEventListener('click',e=>{
  if(e.button||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  const tab=e.composedPath().find(n=>n.matches?.('ha-tab-group-tab,ha-tab,ha-tab-group [role=tab]'));
  if(!tab||tab.dataset.path===route().split('/')[2])return;
  traceTab('click '+tab.localName);
  const h=document.querySelector('home-assistant')?.hass;
  if(!h||(!route().startsWith('/weather-lab/')&&!selectedPath(prefs(h),route())))return;
  capture(activeTabView());
},true);
function transition(event){
  tracePanel();
  syncReplicaGuard();
  traceTab(event?.type||'history');
  const from=previous,to=route();
  if(to===from)return;
  previous=to;gesture=null;
  const id=++transitionId;
  observeTab(id);
  observeCanvas(id);
  const log=msg=>traceTab('#'+id+' '+msg);
  if(to.startsWith('/weather-lab/')&&from.startsWith('/weather-lab/'))log(from.split('/')[2]+' → '+to.split('/')[2]);
  for(const a of arrival)if(a.playState!=='finished')a.cancel();
  arrival=[];
  if(from.split('/')[1]!==to.split('/')[1]){clearOutgoingTab();discard();return}
  const h=document.querySelector('home-assistant')?.hass;
  if(!h||reduceMotion()||(!to.startsWith('/weather-lab/')&&!selectedPath(prefs(h),to))){
    log(!h?'no hass':reduceMotion()?'reduced motion':'outside profile');
    clearOutgoingTab();return;
  }
  const old=outgoingTab?.path===from?outgoingTab:null;
  log('snapshot='+!!old);
  if(old)old.layer.style.visibility='visible';
  const start=performance.now();
  let started,waiting;
  function enter(){
    if(id!==transitionId)return;
    if(performance.now()-start>1600){log('timeout');clearOutgoingTab();return}
    const view=activeTabView(),cfg=navConfig(view);
    const lab=to.startsWith('/weather-lab/');
    const layout=view&&(lab?tabLayouts(view).find(el=>getComputedStyle(el).visibility!=='hidden'):
      tabLayouts(view)[0]||view.querySelector(tabTypes.join(',')));
    const actual=view?.lovelace?.config?.views?.[view.index];
    if(!cfg||!layout||layout.hidden||view.hidden||(actual&&String(actual.path??view.index)!==to.split('/')[2])){
      const reason='wait view='+view?.index+' cfg='+!!cfg+' layout='+layout?.localName+' hidden='+!!(view?.hidden||layout?.hidden);
      if(reason!==waiting)log(waiting=reason);
      requestAnimationFrame(enter);return;
    }
    const before=cfg.tabs.findIndex(tab=>tab.path===from.split('/')[2]);
    if(before<0||cfg.mode==='off'){log('skip '+cfg.mode+' from='+before);clearOutgoingTab();return}
    // W laboratorium przesuwane karty zajmują rozłączne części kadru.
    // Pełne zanikanie wygaszało nową kartę na większość drogi.
    const paired=to.startsWith('/weather-lab/')&&cfg.mode==='fade_slide';
    const duration=paired?800:1300;
    const distance=(before<cfg.index?1:-1)*Math.max(1,Math.round(view.getBoundingClientRect().width));
    function move(node,exit){
      const animations=[];
      const play=(key,edge,center,duration,easing)=>{
        const frames=[{[key]:edge},{[key]:center}];
        animations.push(node.animate(exit?frames.reverse():frames,
          {duration,easing,fill:exit?'forwards':'none'}));
      };
      const ease='cubic-bezier(.42,0,.58,1)';
      if(cfg.mode!=='fade')play('translate',(exit?-distance:distance)+'px 0','0px 0',800,ease);
      if(cfg.mode!=='slide')play('opacity',paired ? .8 : 0,1,duration,paired?ease:'linear');
      return animations;
    }
    const surface=getComputedStyle(layout).display==='contents'?view:layout;
    log('start '+cfg.mode+' '+surface.localName+' index='+view.index+' dx='+distance);
    arrival=move(surface,false);
    const lastIn=arrival.at(-1);
    lastIn.onfinish=()=>log('finish connected='+surface.isConnected);
    lastIn.oncancel=()=>log('cancel');
    let sampled=false;
    // HA może wymienić układ po aktualizacji indeksu. Kontynuuj od tej
    // samej klatki, bez ponownego uruchamiania animacji wyjścia.
    const first=started===undefined;
    started??=document.timeline.currentTime;
    if(!first)for(const a of arrival)a.startTime=started;
    function follow(){
      if(id!==transitionId||document.timeline.currentTime-started>=duration)return;
      if(!sampled&&document.timeline.currentTime-started>=380&&traceBox){
        sampled=true;
        const css=getComputedStyle(surface),rect=surface.getBoundingClientRect();
        log('sample '+lastIn.playState+' x='+css.translate+' opacity='+css.opacity+' size='+Math.round(rect.width)+'x'+Math.round(rect.height)+' visible='+css.visibility);
      }
      // HA może zachować poprzednią sekcję pod display:none bez atrybutu hidden.
      if(!layout.isConnected||layout.hidden||view.hidden||
         (lab&&(!layout.getClientRects().length||getComputedStyle(layout).visibility==='hidden'))){
        log('layout replaced');
        for(const a of arrival)a.cancel();
        enter();
        return;
      }
      requestAnimationFrame(follow);
    }
    requestAnimationFrame(follow);
    if(first&&old&&old===outgoingTab){
      clearTimeout(old.timer);
      const finish=()=>{if(old===outgoingTab)clearOutgoingTab()};
      old.timer=setTimeout(finish,duration+150);
      const last=move(old.sheet,true).at(-1);
      last.onfinish=last.oncancel=finish;
    }
  }
  requestAnimationFrame(enter);
}
// Zmiana historii może nastąpić bez zdarzenia HA. transition pomija duplikaty.
window.navigation?.addEventListener('currententrychange',()=>queueMicrotask(transition));
window.addEventListener('location-changed',transition);
window.addEventListener('popstate',transition);
Object.assign(LabEditor,{autoGpu,connect,classic,effective,park,resume,layerStack,releasePortal,persistentBackground,persistentPortal});
if(!customElements.get('dwb-lab-editor')){
  customElements.define('dwb-lab-editor',LabEditor);
  customElements.define('dwb-lab-settings',LabSettings);
  window.addEventListener('location-changed',()=>{
    injected?.remove();injected=null;clearInterval(watch);
    clearTimeout(retry);retry=setTimeout(updateRoute,32);
  });
  window.addEventListener('popstate',updateRoute);
  window.addEventListener('storage',e=>{if(e.key?.startsWith('dwb.lab.'))updateRoute()});
  if(document.querySelector('home-assistant'))updateRoute();
}
// Pierwsze uruchomienie. Zapis dashboardu następuje dopiero po kliknięciu użytkownika.
const setupTitle='Dynamic Weather Background';
function hasSetupSettings(value){
  return !!value&&typeof value==='object'&&(value.type==='custom:dwb-lab-settings'||Object.values(value).some(hasSetupSettings));
}
async function setupCall(h,message){
  let timer;
  try{return await Promise.race([Promise.resolve().then(()=>h.callWS(message)),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('setup_timeout')),12000)})])}
  finally{clearTimeout(timer)}
}
const emptySetupConfig=c=>!c||Object.keys(c).every(k=>['views','title'].includes(k))&&(!c.views||Array.isArray(c.views)&&c.views.length===0);
async function readSetupConfig(h,path){
  try{return await setupCall(h,{type:'lovelace/config',url_path:path})}
  catch(e){if(e.code==='config_not_found')return null;throw e}
}
async function inspectSetup(h){
  const dashboards=await setupCall(h,{type:'lovelace/dashboards/list'});
  if(!Array.isArray(dashboards))throw Error('dashboard_list');
  let empty;
  const candidate=d=>['weather-lab','dynamic-weather-background'].includes(d.url_path)||d.title===setupTitle;
  const ordered=[...dashboards.filter(candidate),...dashboards.filter(d=>!candidate(d))];
  for(const dashboard of ordered){
    if(dashboard.mode==='yaml')continue;
    const config=await readSetupConfig(h,dashboard.url_path);
    const index=config?.views?.findIndex(hasSetupSettings)??-1;
    if(index>=0)return {ready:dashboard,view:String(config.views[index].path??index)};
    if(!empty&&candidate(dashboard)&&emptySetupConfig(config))empty=dashboard;
  }
  let path='dynamic-weather-background',suffix=2;
  while(dashboards.some(d=>d.url_path===path))path='dynamic-weather-background-'+suffix++;
  return {empty,path};
}
function setupConfig(entity,engine,en){
  return {views:[
    {title:en?'Settings':'Ustawienia',path:'settings',icon:'mdi:tune-variant',type:'masonry',cards:[{type:'custom:dwb-lab-settings',entity,engine}]},
    {title:en?'Preview':'Podgląd',path:'preview',icon:'mdi:weather-partly-cloudy',type:'sections',max_columns:3,
      sections:[{type:'grid',cards:[{type:'custom:dwb-cielo-lab',entity,engine,quality:'auto',background:true,motion:true}]}]}
  ]};
}
function setupNavigate(path,view='settings'){
  history.pushState(null,'','/'+path+'/'+view);
  window.dispatchEvent(new CustomEvent('location-changed'));
}
let setupDialog,setupTimer,setupChecks=0,setupFound=false;
const setupSkip=h=>'dwb.setup.skip.'+VERSION+'.'+h.user.id;
class DwbSetupWizard extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'})}
  connectedCallback(){this.render();this.shadowRoot.querySelector('dialog').showModal()}
  render(){
    const h=this.h,en=english(h),t=(pl,us)=>en?us:pl;
    const root=this.shadowRoot;
    root.innerHTML=`<style>
      dialog{box-sizing:border-box;width:min(560px,calc(100vw - 32px));max-height:90vh;overflow:auto;border:1px solid var(--divider-color,#ccd6df);border-radius:20px;padding:24px;color:var(--primary-text-color,#203448);background:var(--card-background-color,#fff);font:16px/1.5 system-ui}
      dialog::backdrop{background:#081322a6}h2{font-size:23px;margin:0 0 12px}p{margin:12px 0}label{display:grid;gap:6px;margin:16px 0}
      select,button{box-sizing:border-box;min-height:44px;padding:10px 12px;border:1px solid #8797a8;border-radius:10px;color:inherit;background:var(--secondary-background-color,#edf3f8);font:inherit}
      select{width:100%}button{cursor:pointer}.primary{background:var(--primary-color,#176e96);color:var(--text-primary-color,#fff);border:0}button:disabled{opacity:.55;cursor:default}
      footer{display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;margin-top:20px}[role=status]{min-height:1.5em;color:var(--error-color,#b00020)}[hidden]{display:none!important}
    </style><dialog aria-labelledby="setup-title"><h2 id="setup-title">${setupTitle}</h2><p class="intro"></p><form>
      <div class="fields"><label>${t('Encja pogody','Weather entity')}<select name="weather" required></select></label>
      <label>${t('Silnik tła','Background renderer')}<select name="engine"><option value="physical">Physical Sky · WebGL</option><option value="classic">Classic · Canvas 2D</option></select></label></div>
      <p class="destination"></p><p role="status" aria-live="polite"></p>
      <footer><button type="button" class="later">${t('Później','Later')}</button><button type="submit" class="primary"></button></footer></form></dialog>`;
    const dialog=root.querySelector('dialog'),form=root.querySelector('form'),weather=form.elements.weather;
    const intro=root.querySelector('.intro'),destination=root.querySelector('.destination'),note=root.querySelector('[role=status]'),button=root.querySelector('.primary');
    for(const [id,state] of Object.entries(h.states||{}))if(id.startsWith('weather.'))weather.add(new Option(state.attributes?.friendly_name?state.attributes.friendly_name+' · '+id:id,id));
    const ready=this.state?.ready;
    root.querySelector('.fields').hidden=!!ready||!!this.error;
    weather.required=!ready&&!this.error;
    intro.textContent=ready?t('Instalacja jest już gotowa. Otwórz istniejące ustawienia.','Setup is already complete. Open your existing settings.'):
      t('Wybierz pogodę. Kreator doda menu z ustawieniami i podglądem tła.','Choose your weather entity. The wizard adds a sidebar dashboard with settings and a background preview.');
    destination.textContent=ready?ready.title:this.state?.empty?
      t('Dokończymy pusty dashboard: ','Complete the empty dashboard: ')+this.state.empty.title:
      t('Utworzymy dashboard „Dynamic Weather Background”. W ustawieniach zaznaczysz, gdzie ma działać tło.','Create the “Dynamic Weather Background” dashboard. In Settings, choose where the background should appear.');
    button.textContent=ready?t('Otwórz ustawienia','Open settings'):this.state?.empty?t('Dokończ i otwórz','Finish and open'):t('Utwórz i otwórz','Create and open');
    if(this.error){note.textContent=t('Nie udało się sprawdzić dashboardów. Spróbuj ponownie.','Could not check dashboards. Please retry.');button.textContent=t('Spróbuj ponownie','Retry')}
    else if(!ready&&!weather.options.length){note.textContent=t('Najpierw dodaj integrację pogody w Ustawienia → Urządzenia i usługi.','First add a weather integration in Settings → Devices & services.');button.disabled=true}
    dialog.addEventListener('close',()=>{this.remove();if(setupDialog===this)setupDialog=null},{once:true});
    const dismiss=()=>{try{sessionStorage.setItem(setupSkip(h),'1')}catch{}};
    dialog.addEventListener('cancel',event=>{if(this.busy)event.preventDefault();else dismiss()});
    root.querySelector('.later').onclick=()=>{dismiss();dialog.close()};
    form.onsubmit=async event=>{
      event.preventDefault();if(this.busy)return;
      if(!h.user?.is_admin||document.querySelector('home-assistant')?.hass?.user?.id!==h.user.id){note.textContent=t('Instalację musi wykonać administrator tego konta.','Setup requires the current administrator account.');return}
      this.busy=true;button.disabled=true;root.querySelector('.later').disabled=true;weather.disabled=form.elements.engine.disabled=true;note.textContent='';
      try{
        const state=await inspectSetup(h);
        if(state.ready){setupFound=true;dialog.close();setupNavigate(state.ready.url_path,state.view);return}
        // Błąd odczytu wymaga ponownego pokazania konkretnego zakresu, przed zapisem.
        if(this.error){dialog.addEventListener('close',()=>showDwbSetup(h),{once:true});dialog.close();return}
        if(document.querySelector('home-assistant')?.hass?.user?.id!==h.user.id)throw Error('account_changed');
        let target=this.created||this.state?.empty||(this.pendingPath===state.empty?.url_path?state.empty:null);
        if(target){
          const config=await readSetupConfig(h,target.url_path);
          if(!emptySetupConfig(config))throw Error('dashboard_changed');
        }else{
          // Zachowaj wybór pokazany użytkownikowi. Nie omijaj konfliktu przez tworzenie kopii.
          const path=this.state.path;
          if(path!==state.path)throw Error('dashboard_changed');
          this.pendingPath=path;
          target=await setupCall(h,{type:'lovelace/dashboards/create',url_path:path,title:setupTitle,icon:'mdi:weather-partly-cloudy',show_in_sidebar:true,require_admin:true,mode:'storage'});
          if(target?.url_path!==path)throw Error('create_unconfirmed');
          this.created=target;
        }
        if(document.querySelector('home-assistant')?.hass?.user?.id!==h.user.id)throw Error('account_changed');
        await setupCall(h,{type:'lovelace/config/save',url_path:target.url_path,config:setupConfig(weather.value,form.elements.engine.value,en)});
        const saved=await readSetupConfig(h,target.url_path);
        if(!saved?.views?.some(hasSetupSettings))throw Error('save_unconfirmed');
        setupFound=true;dialog.close();setupNavigate(target.url_path);
      }catch(e){note.textContent=e.message==='dashboard_changed'?
        t('Lista dashboardów zmieniła się. Zamknij kreator i uruchom go ponownie. Niczego nie nadpisano.','Dashboards changed. Close and reopen setup. Nothing was overwritten.'):
        t('Nie udało się dokończyć instalacji. Sprawdź połączenie i spróbuj ponownie.','Setup could not finish. Check your connection and retry.')}
      finally{this.busy=false;button.disabled=false;root.querySelector('.later').disabled=false;weather.disabled=form.elements.engine.disabled=false}
    };
  }
}
async function showDwbSetup(h,automatic=false){
  if(!h?.user?.is_admin||!h.callWS||setupDialog)return;
  // Rezerwuj miejsce także na czas odczytu, aby kilka zdarzeń nie otworzyło kilku okien.
  const marker={};setupDialog=marker;
  let state,error;
  try{state=await inspectSetup(h)}catch(e){error=e}
  if(setupDialog!==marker)return;
  if(automatic&&state?.ready){setupFound=true;setupDialog=null;return}
  if(document.querySelector('home-assistant')?.hass?.user?.id!==h.user.id){setupDialog=null;return}
  const wizard=document.createElement('dwb-setup-wizard');wizard.h=h;wizard.state=state;wizard.error=error;
  setupDialog=wizard;document.body.append(wizard);
}
function checkDwbSetup(){
  clearTimeout(setupTimer);
  if(setupFound||setupDialog)return;
  const h=document.querySelector('home-assistant')?.hass;
  if(!h?.user){if(++setupChecks<60)setupTimer=setTimeout(checkDwbSetup,1000);return}
  if(!h.user.is_admin)return;
  try{if(sessionStorage.getItem(setupSkip(h)))return}catch{}
  showDwbSetup(h,true);
}
class DwbSetupCard extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'})}
  setConfig(){this.render()}
  set hass(h){this.h=h;this.render()}
  getCardSize(){return 2}
  static getStubConfig(){return {}}
  render(){
    if(!this.h)return;
    const en=english(this.h);
    this.shadowRoot.innerHTML=`<style>ha-card{display:block;padding:20px;font:16px/1.5 system-ui}button{padding:10px 16px;font:inherit;cursor:pointer}</style><ha-card><b>${setupTitle}</b><p></p><button></button></ha-card>`;
    const button=this.shadowRoot.querySelector('button');
    this.shadowRoot.querySelector('p').textContent=this.h.user?.is_admin?(en?'Create or open the settings dashboard.':'Utwórz lub otwórz dashboard ustawień.'):(en?'Ask an administrator to complete setup.':'Poproś administratora o dokończenie instalacji.');
    button.textContent=en?'Open setup wizard':'Otwórz kreator instalacji';button.disabled=!this.h.user?.is_admin;button.onclick=()=>showDwbSetup(this.h);
  }
}
if(!customElements.get('dwb-setup-wizard')){
  customElements.define('dwb-setup-wizard',DwbSetupWizard);
  customElements.define('dwb-setup',DwbSetupCard);
  window.customCards=window.customCards||[];
  window.customCards.push({type:'dwb-setup',name:'Dynamic Weather Background · Setup / Instalacja',preview:false});
  window.addEventListener('location-changed',checkDwbSetup);
  setupTimer=setTimeout(checkDwbSetup,300);
}
