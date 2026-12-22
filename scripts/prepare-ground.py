"""Przygotuj lokalne atlasy CC0 z przypiętych paczek ProceduralTerrains (Pillow)."""
from pathlib import Path
import argparse,hashlib,json,zlib
from PIL import Image
p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);args=p.parse_args()
root=Path(__file__).resolve().parents[1]/'experimental/assets/ground'
sources=[('grass1024',1024),('herbs512',512),('soil512',512),('forest512',512)]
manifest=json.loads((root/'sources.json').read_text())
atlases=[Image.new('RGB',(512,512)),Image.new('RGB',(256,256))]
for i,(name,n) in enumerate(sources):
 packed=(args.source/(name+'.pbr')).read_bytes()
 if hashlib.sha256(packed).hexdigest()!=manifest[i]['sha256']:raise SystemExit('Błędna paczka '+name)
 raw=zlib.decompress(packed);count=n*n*4
 if len(raw)!=sum((n//(2**j))**2*8 for j in range(n.bit_length())):raise SystemExit('Błędne mipmapy')
 for atlas,offset,tile,gutter in [(atlases[0],0,256,16),(atlases[1],count,128,8)]:
  inner=tile-2*gutter
  im=Image.frombytes('RGBA',(n,n),raw[offset:offset+count]).convert('RGB').resize((inner,inner),Image.Resampling.LANCZOS)
  # Okresowe obrzeże każdego materiału ogranicza przenikanie kafli atlasu.
  padded=Image.new('RGB',(tile,tile))
  for y in range(-1,2):
   for x in range(-1,2):padded.paste(im,(gutter+x*inner,gutter+y*inner))
  atlas.paste(padded,((i%2)*tile,(i//2)*tile))
for atlas,name,quality in zip(atlases,['color','props'],[72,80]):
 atlas.save(root/(name+'.webp'),quality=quality,method=6)
 print(name,(root/(name+'.webp')).stat().st_size)
