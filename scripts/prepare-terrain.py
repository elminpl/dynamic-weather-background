"""Odtwórz demonstracyjny wyciąg SRTM. Wejście: przypięty N44W072.hgt; runtime jest offline."""
from pathlib import Path
import hashlib
import sys
import numpy as np

source=Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(source).hexdigest()=='893b68e241df5f8a8a89fe067c629b78591313f571c77ab610f65efe85b458fa','Inne źródło SRTM'
h=np.frombuffer(source,dtype='>i2').reshape(1201,1201).astype(float)
n=80
# Umowny obserwator i obszar 32×32 km; wiersze od południa ku północy.
x=np.linspace(-16,16,n);z=np.linspace(-16,16,n)
lat=44.22+z[:,None]/111.2
lon=-71.33+x[None,:]/(111.2*np.cos(np.deg2rad(44.22)))
yy=np.broadcast_to((45-lat)*1200,(n,n));xx=np.broadcast_to((lon+72)*1200,(n,n))
y=yy.astype(int);x=xx.astype(int);fy=yy-y;fx=xx-x
v=h[y,x]*(1-fx)*(1-fy)+h[y,x+1]*fx*(1-fy)+h[y+1,x]*(1-fx)*fy+h[y+1,x+1]*fx*fy
assert np.isfinite(v).all() and (v>=0).all()
raw=np.clip(np.round(v/16),0,255).astype('uint8').tobytes()
path=Path(__file__).resolve().parents[1]/'experimental/assets/terrain.bin'
path.write_bytes(raw)
print(len(raw),hashlib.sha256(raw).hexdigest())
