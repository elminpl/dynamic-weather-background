"""Test lokalnego modułu HA w Chromium z programowym WebGL."""
import argparse
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
mode = parser.add_mutually_exclusive_group()
mode.add_argument('--save', type=Path, help='zapisz referencyjne bufory RGBA')
mode.add_argument('--compare', type=Path, help='porównaj każdy bajt z referencją')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
source = (root / "experimental/ha-cielo-lab.js").read_text()
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium",
        args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("request", lambda r: errors.append(r.url) if r.url.startswith("http") else None)
    hashes, frames = page.evaluate("""async ([source, capture]) => {
      const url = URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
      const {SkyRenderer, buildSkyTarget} = await import(url);
      const card = document.createElement('dwb-cielo-lab');
      card.$("hour").dispatchEvent(new Event("change"));
      if (card.$("period").value !== "custom") throw Error("Czas własny");
      card.$("cond").value = "fog";
      card.$("reset").click();
      if (card.$("period").value !== "auto" || card.$("cond").value !== "live") throw Error("Reset panelu");
      const select = (id, value) => {
        card.$(id).value = value;
        card.$(id).dispatchEvent(new Event('change'));
      };
      const loc = {time_zone:'Europe/Warsaw', latitude:0, longitude:0};
      for (const [zone, day, hour, utc] of [
        ['Europe/Warsaw','2026-12-17','17:52','16:52'],
        ['Europe/Warsaw','2026-03-29','02:30','01:30'],
        ['Europe/Warsaw','2026-10-25','02:30','00:30'],
        ['Asia/Kathmandu','2024-02-29','12:00','06:15'],
        ['Australia/Lord_Howe','2026-10-04','02:15','15:45']
      ]) {
        select('date', day);
        select('hour', hour);
        const t = card.previewTime({...loc, time_zone:zone}, 'sunny');
        const dateUTC = zone === 'Australia/Lord_Howe' ? '2026-10-03' : day;
        if (t !== Date.parse(dateUTC+'T'+utc+'Z')) throw Error(zone+' '+day);
      }
      select('date','2026-03-29');
      for (const [mode, lo, hi] of [['dawn',5,7],['day',11,13],['dusk',17,19],['night',-1,0]]) {
        select('period',mode);
        const hours = (card.previewTime(loc,'sunny') - Date.parse('2026-03-29T00:00Z'))/3600000;
        if (!(hours >= lo && hours < hi)) throw Error(mode+' '+hours);
      }
      select('date','2026-10-25');
      if (card.previewTime(loc,'sunny') !== Date.parse('2026-10-24T22:00Z')) throw Error('Noc DST');
      card.$('reset').click();
      if (card.fixedDate || Math.abs(card.previewTime(loc,'live')-Date.now())>1000) throw Error('Reset daty');
      const conditions = Array.from(card.$('cond').options, o => o.value).slice(1);
      if (new Set(conditions).size !== 17 || !conditions.includes('sunshower') || !conditions.includes('cirrostratus')) throw Error('Lista pogody');
      const hashes = {}, frames = {};
      for (const webgl2 of [false,true]) {
        const canvas = document.createElement('canvas');
        const r = new SkyRenderer(canvas,{webgl2});
        const gl = r.gl;
        if (webgl2 && r.software) {
          r.setQuality("cinema");
          if (r.quality !== "high") throw Error("Fallback Cinema");
          r.cinemaOK = !!gl.getExtension("EXT_color_buffer_float");
        }
        for (const tier of webgl2 ? ['cinema'] : ['lite','low','medium','high']) {
          r.setQuality(tier);
          r.resize(160,96);
          const pixels = new Uint8Array(canvas.width*canvas.height*4);
          for (const physical of [false,true]) {
            for (const cond of conditions) {
              const t = Date.UTC(2026,5,21,cond==='clear-night'?0:12);
              const s = buildSkyTarget({t,lat:0,lon:0,hfov:1.8,physical,cond,windMs:0,bearing:270});
              if (!Object.values(s).flat().every(Number.isFinite)) throw Error(JSON.stringify(s));
              if (['sunny','clear-night'].includes(cond) && s.cover) throw Error(cond);
              if (cond !== "partlycloudy" && !(tier==="medium" && cond==="clear-night")) continue;
              r.draw(s,{time:0,wind:[0,0],flash:0,flashAz:0,bolt:0,boltSeed:0,
                hfov:1.8,hMin:.015,hMax:1.115,front:-.1,par:[0,0],scenery:0,snap:true});
              gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
              if (r.failed || !!r.gl2!==webgl2 || r.quality!==tier || gl.getError()
                  || new Set(pixels).size<10) throw Error(tier+' '+r.quality);
              if (capture) {
                let bytes = '';
                for (const byte of pixels) bytes += String.fromCharCode(byte);
                frames[tier+physical+cond] = btoa(bytes);
              }
              hashes[tier+physical+cond] = pixels.reduce((h,x)=>Math.imul(h^x,16777619),2166136261);
            }
          }
          if (hashes[tier+"truepartlycloudy"]===hashes[tier+"falsepartlycloudy"]) throw Error(tier);
        }
        r.dispose();
      }
      return [hashes, frames];
    }""", [source, bool(args.save or args.compare)])
    print(hashes)
    browser.close()
if errors:
    raise RuntimeError(errors)

if args.save:
    args.save.mkdir(parents=True, exist_ok=True)
if args.save or args.compare:
    if len(frames) != 12:
        raise RuntimeError('Niekompletny zestaw obrazów')
    for key, encoded in frames.items():
        path = (args.save or args.compare) / (key + '.rgba')
        pixels = base64.b64decode(encoded)
        if args.save:
            path.write_bytes(pixels)
        elif pixels != path.read_bytes():
            raise RuntimeError(f'Różnica w buforze {key}')
    print('Zapisano' if args.save else 'Zgodne bajt w bajt:', len(frames), 'buforów RGBA')
