"""Porównanie GLSL ze sferycznym całkowaniem kolumny gazu ponad obserwatorem."""
from math import sin, radians, exp, sqrt
from pathlib import Path
from playwright.sync_api import sync_playwright
from sky_glsl import expand_shaders


def reference(y, scale, altitude):
    radius = 6360 + altitude
    # Koniec promienia na wysokości 30 skal ponad obserwatorem.
    end = sqrt((radius*y)**2 + 60*radius*scale + (30*scale)**2) - radius*y
    step = end / 8192
    total = 0
    for i in range(8192):
        s = (i + 0.5)*step
        height = sqrt(radius**2 + s*s + 2*s*radius*y) - radius
        total += exp(-height/scale)
    return total*step/scale


source = expand_shaders((Path(__file__).resolve().parents[1] / "experimental/ha-cielo-lab.js").read_bytes()).decode()
shader = source[source.index("float atmosphereMass("):source.index("vec3 physicalAtmosphere(")]
cases = [(sin(radians(a)), h, z) for z in (0, 2, 4) for h in (1.2, 8)
         for a in (0, .1, .2, .5, 1, 2, 3, 5, 10, 20, 45, 90)]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium",
        args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page()
    values = page.evaluate("""([fn, samples]) => {
      const gl = document.createElement('canvas').getContext('webgl2');
      const program = gl.createProgram();
      function attach(type, code) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, '#version 300 es\\nprecision highp float;\\n'+code);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
      }
      attach(gl.VERTEX_SHADER, `
        layout(location=0) in vec3 sampleData;
        out float mass;
        float uObserverKm;
        ${fn}
        void main() {
          uObserverKm = sampleData.z;
          mass = atmosphereMass(sampleData.x, sampleData.y);
          gl_Position = vec4(0.,0.,0.,1.);
        }`);
      attach(gl.FRAGMENT_SHADER, 'out vec4 color; void main(){color=vec4(0.);}');
      gl.transformFeedbackVaryings(program, ['mass'], gl.INTERLEAVED_ATTRIBS);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(samples.flat()), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      const output = new Float32Array(samples.length);
      const target = gl.TRANSFORM_FEEDBACK_BUFFER;
      gl.bindBufferBase(target, 0, gl.createBuffer());
      gl.bufferData(target, output.byteLength, gl.STREAM_READ);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, samples.length);
      gl.endTransformFeedback();
      gl.getBufferSubData(target, 0, output);
      if (gl.getError()) throw Error('WebGL');
      return Array.from(output);
    }""", [shader, cases])
    browser.close()

errors = []
baseline = []
for case, value in zip(cases, values, strict=True):
    y, h, z = case
    expected = reference(*case)
    old = 2/(sqrt(y*y + 2*h/(6360+z)) + y)
    baseline.append(abs(old/expected - 1))
    error = abs(value/expected - 1)
    if not error < .01:
        raise RuntimeError((case, value, expected))
    errors.append(error)
print(f"{len(errors)} próbek, maksymalny błąd względny {max(errors):.3%}, wcześniej {max(baseline):.3%}")
