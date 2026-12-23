"""Bezstratne pakowanie statycznych literałów GLSL bez wykonywania kodu JS."""
import base64
import re
import zlib

# Kod wykonywany raz, przed rejestracją karty. Wynik to wyłącznie tekst GLSL.
LOADER = b'''const skyDeflate = "%s";
const labGLSL = (await new Response(
  new Blob([Uint8Array.from(atob(skyDeflate), c => c.charCodeAt(0))])
    .stream().pipeThrough(new DecompressionStream("deflate"))
).text()).split("\\0");
'''

INFLATE = b'''function skyInflate(b){return new Response(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("deflate")))}
'''
PACKED_LOADER = b'''const skyDeflate = "%s";
const labGLSL = (await skyInflate(skyDeflate).text()).split("\\0");
'''


def pack_shaders(section):
    chunks = section.split(b"`")
    shaders = chunks[1::2]
    if len(chunks) != 17 or any(not s or b"${" in s or b"\\" in s or b"\0" in s
                                for s in shaders):
        raise ValueError("Oczekiwano ośmiu statycznych literałów GLSL")
    raw = b"\0".join(shaders)
    payload = base64.b64encode(zlib.compress(raw, level=9))
    for i in range(len(shaders)):
        chunks[2*i+1] = f"labGLSL[{i}]".encode()
    packed = INFLATE + PACKED_LOADER % payload + b"".join(chunks)
    if expand_shaders(packed).replace(INFLATE,b"",1) != section:
        raise ValueError("Po rozpakowaniu GLSL różni się od źródła")
    return packed


def expand_shaders(bundle):
    """Przywróć dokładne literały do testów modyfikujących pojedyncze shadery."""
    match = re.search(rb'const skyDeflate = "([A-Za-z0-9+/=]+)";', bundle)
    if not match:
        raise ValueError("Brak archiwum GLSL")
    payload = match[1]
    chunks = zlib.decompress(base64.b64decode(payload, validate=True)).split(b"\0")
    bundle = bundle.replace(LOADER % payload, b"", 1)
    bundle = bundle.replace(PACKED_LOADER % payload, b"", 1)
    for i, shader in enumerate(chunks):
        bundle = bundle.replace(f"labGLSL[{i}]".encode(), b"`" + shader + b"`", 1)
    return bundle


def pack_named_shaders(bundle, names):
    """Pakuj tylko wskazane statyczne deklaracje; pozostały JS pozostaje identyczny."""
    found = []
    for name in names:
        pattern = rb'const ' + name.encode() + rb'\s*=\s*`([^`]*)`;'
        matches = list(re.finditer(pattern, bundle))
        if len(matches) != 1:
            raise ValueError('Niejednoznaczny shader ' + name)
        match = matches[0]
        if any(token in match[1] for token in [b'${', b'\\', b'\0']):
            raise ValueError('Shader nie jest statyczny: ' + name)
        found.append(match)
    payload = base64.b64encode(zlib.compress(b'\0'.join(m[1] for m in found), 9))
    result = bundle
    for index, match in sorted(enumerate(found), key=lambda p:p[1].start(), reverse=True):
        result = result[:match.start(1)-1] + f'labGLSL[{index}]'.encode() + result[match.end(1)+1:]
    pos = min(m.start() for m in found)
    result = result[:pos] + INFLATE + PACKED_LOADER % payload + result[pos:]
    if expand_shaders(result).replace(INFLATE, b'', 1) != bundle:
        raise ValueError('Pakowanie zmieniło źródło modułu')
    return result
