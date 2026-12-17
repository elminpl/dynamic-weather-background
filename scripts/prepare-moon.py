"""Opcjonalna regeneracja atlasu WebP z kopii height_4k.png (Pillow, NumPy)."""
import hashlib
from pathlib import Path
import sys
import numpy as np
from PIL import Image

assets = Path(__file__).resolve().parents[1] / 'experimental/assets'
source = Path(sys.argv[1])
if hashlib.sha256(source.read_bytes()).hexdigest() != '0e74b3be23534ce3a90e1984f7d407122130058eeb7c94725698e614c192459a':
    raise SystemExit('Niezgodna mapa wysokości')
pixels = np.asarray(Image.open(source)).astype('float32')
height = (pixels[:, 768:3328, 0]*256 + pixels[:, 768:3328, 1])*4 - 8982
photo = Path(sys.argv[2])
if hashlib.sha256(photo.read_bytes()).hexdigest() != 'a9cd31c39c08a0d57009c260c607a7ed1c657d1b423f7641df2f4c18d661873c':
    raise SystemExit('Niezgodna mapa LROC')
color = np.asarray(Image.open(photo).convert('L').crop((96,0,416,256))
                   .resize((256,208),Image.Resampling.LANCZOS))
terrain = np.asarray(Image.fromarray(height).resize((256, 256), Image.Resampling.LANCZOS))
atlas = np.vstack([color, np.clip(128 + terrain/48, 0, 255).astype('uint8')])
Image.fromarray(atlas).save(assets/'moon.webp', quality=75)
