"""Składa fragmenty JS i GLSL w jeden lokalny zasób HA."""
from pathlib import Path
import argparse
import hashlib
import base64
import zlib
import json
from sky_glsl import pack_shaders, pack_named_shaders

LIMIT = 128000

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--check", action="store_true", help="sprawdź bez zapisu")
args = parser.parse_args()
base = Path(__file__).resolve().parents[1] / "experimental"
target = base / "ha-cielo-lab.js"
parts = "utils astronomy stars weather sky atmosphere composite cinema renderer camera panel adapter"
raw=(base/'assets/terrain.bin').read_bytes()
if len(raw)!=6400:raise SystemExit('Błędny DEM')
delta=bytearray()
for i,v in enumerate(raw):
    delta.append((v-(raw[i-1] if i%80 else 0)-(raw[i-80] if i>=80 else 0)+(raw[i-81] if i>=80 and i%80 else 0))%256)
mountain=(base/'src/mountain-map.inc').read_bytes().replace(b'@TERRAIN@',base64.b64encode(zlib.compress(delta,9)))
# Wspólny lokalny model danych, bez zapytań sieciowych w przeglądarce.
state=(base/'src/landscape-state.inc').read_bytes()
shared=b''.join(line.lstrip(b' ') for line in (state+mountain).splitlines(True) if not line.lstrip().startswith(b'//'))
bundle = bytearray()
for name in parts.split():
    data = (base / "src" / f"{name}.inc").read_bytes()
    if not bundle:
        header, marker, body = data.partition(b"*/\n")
        if not marker or b"MIT License" not in header or b"Copyright (c) 2026 Fabio Scarparo" not in header:
            raise SystemExit("Brak nagłówka licencji Cielo")
        header += marker + body.splitlines(keepends=True)[0]
        bundle.extend(header)
    if not data.startswith(header):
        raise SystemExit(f"Niezgodna licencja w {name}")
    if name == "astronomy":
        # Bezstratne dane JSON, nie kod. Źródłowe szeregi pozostają czytelne.
        start=data.index(b"const lunarOrbitTerms = ")
        middle=data.index(b"const lunarLatitudeTerms = ",start)
        end=data.index(b";",middle)+1
        orbit=json.loads(data[start+len(b"const lunarOrbitTerms = "):data.index(b";",start)])
        latitude=json.loads(data[middle+len(b"const lunarLatitudeTerms = "):end-1])
        raw=json.dumps([orbit,latitude],separators=(',',':')).encode()
        packed=base64.b64encode(zlib.compress(raw,9)).decode()
        assert json.loads(zlib.decompress(base64.b64decode(packed)))==[orbit,latitude]
        loader='const [lunarOrbitTerms,lunarLatitudeTerms]=JSON.parse(await skyInflate("'+packed+'").text());'
        data=data[:start]+loader.encode()+data[end:]
    if name == "sky":
        shader_start = len(bundle)
    if name == "renderer":
        pixels = (base / "assets/moon.webp").read_bytes()
        if pixels[8:12] != b"WEBP" or data.count(b"@MOON@") != 1:
            raise SystemExit("Błędna mapa Księżyca")
        data = data.replace(b"@MOON@", base64.b64encode(pixels))
    if name == "stars":
        catalog = (base / "assets/hyg.bin").read_bytes()
        if len(catalog) != 1637 * 5:
            raise SystemExit("Niezgodny katalog HYG")
        # Delta w pięciu płaszczyznach bajtów; odtwarzamy identyczny katalog HYG.
        plane=bytes(catalog[i] for j in range(5) for i in range(j,len(catalog),5))
        delta=bytes((v-(plane[i-1] if i%1637 else 0))%256 for i,v in enumerate(plane))
        packed=base64.b64encode(zlib.compress(delta,9))
        loader=b'const starBytes=new Uint8Array(await skyInflate("'+packed+b'").arrayBuffer()),starRaw=new Uint8Array(8185);for(let j=0;j<5;j++)for(let i=0,v=0;i<1637;i++){v=(v+starBytes[j*1637+i])&255;starRaw[i*5+j]=v}const starData=String.fromCharCode(...starRaw);'
        data=data.replace(b'const starData = atob("@HYG@");',loader)
    # Pomijamy samodzielne komentarze liniowe w zasobie HA, zachowujemy licencje.
    # Limit inline HA wynosi 128 000 bajtów. Usuń wcięcia poza literałami GLSL.
    trim = name in ("utils", "astronomy", "stars", "weather", "camera", "renderer", "panel", "adapter")
    bundle.extend(b"".join((line.lstrip(b" ") if trim else line)
                           for line in data[len(header):].splitlines(True)
                           if not line.lstrip().startswith(b"//") and (line.strip() or not trim or name == "camera")))
    if name == "utils":
        # Ten sam dekoder co GLSL i szeregi Księżyca; dane DEM bez zmian.
        prefix=b"new Response(new Blob([Uint8Array.from(atob("
        suffix=b"),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate')))"
        assert shared.count(prefix)==shared.count(suffix)==1
        bundle.extend(shared.replace(prefix,b"skyInflate(").replace(suffix,b")"))
    if name == "cinema":
        section = bytes(bundle[shader_start:])
        packed = pack_shaders(section)
        bundle[shader_start:] = packed
        print(f"GLSL z deklaracjami JS: {len(section)} B → {len(packed)} B")
print(f"Moduł: {len(bundle)} / {LIMIT} B, zapas: {LIMIT-len(bundle)} B")
if len(bundle) > LIMIT:
    raise SystemExit("Moduł przekracza limit 128 000 bajtów Weather Lab")
if args.check:
    if bundle != target.read_bytes():
        raise SystemExit("Przebuduj moduł poleceniem python3 scripts/build-sky.py")
else:
    target.write_bytes(bundle)
print(hashlib.sha256(bundle).hexdigest())

# Oddzielna rejestracja laboratorium. Bez uruchamiania kontrolera produkcyjnego.
classic = (base.parent / 'dist/dynamic-weather-background.js').read_text()
def section(start, end):
    return classic[classic.index(start):classic.index(end, classic.index(start))]
core = section('/* Dynamic Weather', 'const owners =')
# Słownik jest danymi JSON: pakowanie bez eval i bez zmiany tekstów PL/EN.
translation_start=core.index('const TRANSLATIONS = ')
translation_end=core.index(';\n',translation_start)
translation_raw=core[translation_start+len('const TRANSLATIONS = '):translation_end].encode()
translation_data=zlib.compress(translation_raw,9)
assert json.loads(zlib.decompress(translation_data))==json.loads(translation_raw)
translation_base64=base64.b64encode(translation_data).decode()
translation_loader=f'const TRANSLATIONS = JSON.parse(await new Response(new Blob([Uint8Array.from(atob("{translation_base64}"),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("deflate"))).text());'
core=core[:translation_start]+translation_loader+core[translation_end+1:]

# Z Classic korzystamy tylko z pasywnego obrazu treści, bez kopiowania tła WebGL.
core += section('const tabTypes=', 'function globalTabConfig(').replace('function activeTabView()', 'function originalTabView()')
snapshot = section('let outgoingTab=null;', 'window.addEventListener("click",event=>')
snapshot = snapshot[:snapshot.index('  const weather=')] + snapshot[snapshot.index('  layer.append(bridge,sheet);'):]
snapshot = snapshot.replace('copy.src=node.currentSrc||node.src;', 'if(node.currentSrc?.startsWith("data:"))copy.src=node.currentSrc;')
snapshot = snapshot.replace('copy.style[p]=cs[p];', 'if(!cs[p].includes("url("))copy.style[p]=cs[p];')
# Własna kopia ma jawny znacznik. Pozwala odróżnić ją od starszego modułu HA.
snapshot = snapshot.replace('layer.setAttribute("aria-hidden","true");',
    'layer.dataset.dwbLabTransition="";layer.setAttribute("aria-hidden","true");')
core += snapshot
core = core.replace('entity: "weather.forecast_dom"', 'entity: ""')
core = core.replace('el.localName === "dynamic-weather-background"', '["dynamic-weather-background","dwb-cielo-lab","dwb-lab-settings"].includes(el.localName)')
core = core.replace('el.querySelector?.("dynamic-weather-background")','el.querySelector?.("dynamic-weather-background,dwb-cielo-lab,dwb-lab-settings")')
core = core.replace('    const darkness = scene.coverage', '    classicLight(ctx,w,h,scene);\n    const darkness = scene.coverage')
core = core.replace('    this._precipitation(scene, c, q, seconds);','    classicHills(ctx,w,h,scene,c);\n    this._precipitation(scene, c, q, seconds);')
# Produkcyjne dashboardy zachowują poprzedni rysunek chmur.
start = core.index('    if (c.clouds && coverage > 0) {')
end = core.index('    ctx.globalAlpha = c.effects_opacity', start)
core = (core[:start] + "    if (c.clouds && coverage>0 && (route().startsWith('/weather-lab/') || location.pathname.startsWith('/experimental/'))) classicClouds(ctx,w,h,scene,c,coverage,seconds);\n    else " +
        core[start:end].lstrip() + core[end:])
core += (base/'src/classic-clouds.inc').read_text()
core += shared.decode()
# Źródło krajobrazu nie zawiera wieloliniowych literałów; usuwamy wyłącznie wcięcia i komentarze.
core += '\n'.join(line.lstrip() for line in (base/'src/classic-landscape.inc').read_text().splitlines() if not line.lstrip().startswith('//'))+'\n'
gpu='\n'.join(line.lstrip() for line in (base/'src/gpu-timing.inc').read_text().splitlines())+'\n'
ui = ('/*\n'+(base.parent/'LICENSE').read_text()+'*/\n'+core+gpu+(base/'src/lab-ui.inc').read_text()+(base/'src/onboarding.inc').read_text()).encode()
ui_file = base/'ha-lab-ui.js'
if len(ui)>LIMIT:
    raise SystemExit("Przekroczony limit edytora")
if args.check:
    if ui_file.read_bytes()!=ui:
        raise SystemExit("Przebuduj edytor")
else:
    ui_file.write_bytes(ui)
print('Edytor i Classic',len(ui),hashlib.sha256(ui).hexdigest())

# HACS pobiera wszystkie pliki JS z dist. Jeden zasób wejściowy importuje moduły towarzyszące.
for name, content in (("dwb-physical-sky.js", bundle), ("dwb-settings.js", ui)):
    path = base.parent / "dist" / name
    if args.check:
        if not path.exists() or path.read_bytes() != content:
            raise SystemExit(f"Przebuduj plik dystrybucyjny {name}")
    else:
        path.write_bytes(content)

# Samodzielny moduł roślinności: brak zależności sieciowych i osobny limit HA.
ground=(base/'src/ground.js').read_bytes()
for name in ['color','props']:
    ground=ground.replace(('@GROUND_'+name.upper()+'@').encode(),base64.b64encode((base/'assets/ground'/f'{name}.webp').read_bytes()))
plants=(base/'src/plants.js').read_bytes()+b'\n'+ground+b'\n'+(base/'src/cloud-shadows.js').read_bytes()
plants=pack_named_shaders(plants,['VERTEX','MAIN','groundGLSL','CLOUD_SHADOW_GLSL','CLOUD_SHADOW_PASS'])
if len(plants)>LIMIT:raise SystemExit('Przekroczony limit roślinności')
for path in [base/'dwb-plants.js',base.parent/'dist/dwb-plants.js']:
    if args.check:
        if not path.exists() or path.read_bytes()!=plants:raise SystemExit('Przebuduj roślinność')
    else:path.write_bytes(plants)
print('Roślinność',len(plants),hashlib.sha256(plants).hexdigest())
