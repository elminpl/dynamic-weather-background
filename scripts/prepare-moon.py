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
packed = np.fromfile(assets/'lroc-256x128.bin', dtype='uint8')
color = np.stack((packed >> 4, packed & 15), axis=1).reshape(128, 256)*12 + 48
terrain = np.asarray(Image.fromarray(height).resize((256, 256), Image.Resampling.LANCZOS))
atlas = np.vstack([color, np.clip(128 + terrain/48, 0, 255).astype('uint8')])
Image.fromarray(atlas).save(assets/'moon.webp', quality=75)
