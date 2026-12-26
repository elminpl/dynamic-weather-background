"""Porównanie Physical Sky z PyEphem, bez refrakcji i bez sieci."""
import datetime as dt
import json
import math
from pathlib import Path
import subprocess
import ephem

root = Path(__file__).resolve().parents[1]
cases = []
for day in range(0, 365, 3):
    instant = dt.datetime(2026, 1, 1, tzinfo=dt.timezone.utc) + dt.timedelta(days=day, hours=day % 23)
    for lat in (-60, 0, 60):
        cases.append([int(instant.timestamp()*1000), lat, (day % 360)-180, (day % 4)])
code = """
globalThis.HTMLElement = class {};
globalThis.window = {};
globalThis.customElements = {get:()=>true};
const {buildSkyTarget} = await import('./experimental/ha-cielo-lab.js');
const samples = JSON.parse(process.argv[1]);
console.log(JSON.stringify(samples.map(([t,lat,lon,observerKm])=>{
  const s = buildSkyTarget({t,lat,lon,observerKm,physical:true,hfov:2,cond:'clear-night'});
  return [s.moonAzDeg,s.moonAltDeg,s.moonDistanceKm,s.moonFrac*100];
})));
"""
results = json.loads(subprocess.check_output(
    ['node','--input-type=module','-e',code,json.dumps(cases)], cwd=root))
errors = []
for (ms, lat, lon, km), (az, alt, dist, phase) in zip(cases, results, strict=True):
    o = ephem.Observer()
    o.lat, o.lon, o.elevation = str(lat), str(lon), km*1000
    o.pressure = 0
    o.date = dt.datetime.fromtimestamp(ms/1000, dt.timezone.utc)
    m = ephem.Moon(o)
    geo = ephem.Moon(o.date)
    # Odległość kątowa na sferze pozostaje stabilna również przy zenicie.
    sep = ephem.separation((math.radians(az), math.radians(alt)), (m.az, m.alt))
    errors.append((math.degrees(sep), abs(dist-geo.earth_distance*149597870.7), abs(phase-geo.phase)))
maxima = list(map(max, zip(*errors)))
print(ephem.__version__, len(errors), maxima)
if not all(x < limit for x, limit in zip(maxima, (.05, 150, .15))):
    raise RuntimeError('Przekroczenie tolerancji efemeryd')

# PyEphem podaje librację geocentryczną. Na równiku odejmujemy
# promień WGS84, aby w teście przenieść obserwatora do środka Ziemi.
geo_cases = [[ms, 0, 0, -6378.137] for ms, *_ in cases[::3]]
lib_code = code.replace('s.moonAzDeg,s.moonAltDeg,s.moonDistanceKm,s.moonFrac*100',
                        's.moonLon,s.moonLat')
angles = json.loads(subprocess.check_output(
    ['node','--input-type=module','-e',lib_code,json.dumps(geo_cases)], cwd=root))
lib_errors = []
for (ms, *_), (lon, lat) in zip(geo_cases, angles, strict=True):
    ref = ephem.Moon(dt.datetime.fromtimestamp(ms/1000, dt.timezone.utc))
    lib_errors.append((math.degrees(abs(lon-ref.libration_long)),
                       math.degrees(abs(lat-ref.libration_lat))))
limits = list(map(max, zip(*lib_errors)))
print('Libracja', len(angles), limits)
if not all(x < .12 for x in limits):
    raise RuntimeError('Błąd libracji')
