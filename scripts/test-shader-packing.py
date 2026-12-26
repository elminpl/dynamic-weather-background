"""Bezstratne pakowanie wybranych shaderów przy zachowaniu komentarzy/licencji i JS."""
from sky_glsl import pack_named_shaders,expand_shaders,INFLATE
source=b'/* MIT copyright */\nconst X = `precision highp float;\\n`;'
# Statyczne prawdziwe nowe linie; niezwiązany dynamiczny template musi pozostać JS.
source=source.replace(b'\\n',b'\n')+b'\nconst elsewhere=`${example}`;\nconst Y=`void main() {}`;'
packed=pack_named_shaders(source,['X','Y'])
assert packed.startswith(b'/* MIT copyright */')
assert expand_shaders(packed).replace(INFLATE,b'',1)==source
for invalid,names in [(b'const X=`${dynamic}`;',['X']),(b'const X=`ok`;',['missing']),(b'const X=`a`;const X=`b`;',['X'])]:
 try:pack_named_shaders(invalid,names)
 except ValueError:pass
 else:raise AssertionError('Nie odrzucono niejednoznacznego/dynamicznego źródła')
print('OK: byte-exact GLSL/JS/licencja, odstępy w deklaracji, dynamiczny JS poza shaderami, błędne wejścia.')
