"""Składa fragmenty JS i GLSL w jeden lokalny zasób HA."""
from pathlib import Path
import argparse
import hashlib
import base64

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--check", action="store_true", help="sprawdź bez zapisu")
args = parser.parse_args()
base = Path(__file__).resolve().parents[1] / "experimental"
target = base / "ha-cielo-lab.js"
parts = "utils astronomy weather sky atmosphere composite cinema renderer panel adapter"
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
    if name == "renderer":
        pixels = (base / "assets/lroc-256x128.bin").read_bytes()
        if len(pixels) != 256 * 128 // 2 or data.count(b"@LROC@") != 1:
            raise SystemExit("Błędna mapa Księżyca")
        data = data.replace(b"@LROC@", base64.b64encode(pixels))
    bundle.extend(data[len(header):])
if args.check:
    if bundle != target.read_bytes():
        raise SystemExit("Przebuduj moduł poleceniem python3 scripts/build-sky.py")
else:
    target.write_bytes(bundle)
print(hashlib.sha256(bundle).hexdigest())
