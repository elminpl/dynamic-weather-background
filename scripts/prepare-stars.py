"""Wyciąg HYG v4.1 (David Nash, CC BY-SA 4.0), współrzędne J2000."""
import csv
import hashlib
from pathlib import Path
import struct
import sys

source = Path(sys.argv[1])
if hashlib.sha256(source.read_bytes()).hexdigest() != 'd9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd':
    raise SystemExit('Niezgodna wersja katalogu HYG')
data = bytearray()
with source.open(encoding='utf8') as stream:
    for row in csv.DictReader(stream):
        mag = float(row['mag'])
        if row['id'] == '0' or mag > 5:
            continue
        ra = round(float(row['ra']) * 65536/24) % 65536
        dec = round(float(row['dec']) * 32767/90)
        bv = float(row['ci'] or .5)
        color = max(0, min(7, round((bv+.4)/.3)))
        data.extend(struct.pack('>HhB', ra, dec, round((mag+1.5)*31/6.5)*8+color))
(Path(__file__).resolve().parents[1]/'experimental/assets/hyg.bin').write_bytes(data)
