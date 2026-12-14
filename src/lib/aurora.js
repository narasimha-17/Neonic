/*
 * Login backdrop: three ribbon waves in the logo colours that weave across each other.
 * The outer two travel one way and the middle one the opposite way.
 * A single fragment shader, redrawn at about 30 fps. Falls back to the CSS gradient without WebGL.
 */
const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';

const FRAGMENT = `
precision highp float;
uniform vec2 res;
uniform float time;
uniform float dark;
uniform vec2 pointer;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

/* Each ribbon fades between three logo colours along its length */
vec3 tint(vec3 a, vec3 b, vec3 c, float t) {
  return t < 0.5 ? mix(a, b, smoothstep(0.0, 0.5, t)) : mix(b, c, smoothstep(0.5, 1.0, t));
}

void main() {
  vec2 uv = gl_FragCoord.xy / res;
  float x = uv.x;

  vec3 onBlack = vec3(0.0);
  vec3 onWhite = vec3(1.0);

  for (int i = 0; i < 3; i++) {
    float n = float(i);
    float dir = i == 1 ? -1.0 : 1.0;                 /* the middle ribbon runs the other way */
    float freq = i == 0 ? 5.2 : (i == 1 ? 7.0 : 4.0);
    float amp = i == 0 ? 0.105 : (i == 1 ? 0.085 : 0.12);
    float base = i == 0 ? 0.43 : (i == 1 ? 0.33 : 0.23);
    float speed = (0.75 + 0.18 * n) * dir;

    float y = base
      + amp * sin(x * freq - time * speed + n * 2.1)
      + amp * 0.32 * sin(x * freq * 2.3 + time * speed * 0.6 + n)
      + (pointer.y - 0.5) * 0.04 * (n + 1.0);
    float d = uv.y - y;

    /* a swell that rolls along the ribbon */
    float swell = 0.5 + 0.5 * sin(x * 3.1 - time * speed * 0.8 + n * 1.7 + (pointer.x - 0.5) * 2.0);
    float width = 0.022 + 0.150 * swell * swell;

    float body = smoothstep(-0.006, 0.004, d) * exp(-pow(max(d, 0.0) / width, 1.5) * 1.8);
    body *= 0.82 + 0.18 * sin(d / width * 9.0 - time * 1.2 + x * 6.0);   /* fine silk folds */
    float line = exp(-abs(d) / 0.0022);

    float along = 0.5 + 0.5 * sin(x * 3.4 - time * 0.35 * dir + n * 2.4);
    vec3 colour = i == 0 ? tint(vec3(0.110, 0.400, 0.824), vec3(0.522, 0.498, 0.831), vec3(1.000, 0.520, 0.760), along)
                : i == 1 ? tint(vec3(0.996, 0.267, 0.169), vec3(0.996, 0.450, 0.200), vec3(1.000, 0.760, 0.260), along)
                         : tint(vec3(0.165, 0.660, 0.420), vec3(0.060, 0.450, 0.560), vec3(0.110, 0.400, 0.824), along);

    onBlack += colour * body * 0.82 + mix(colour, vec3(1.0), 0.6) * line * 0.75;
    onWhite = mix(onWhite, colour, body * 0.62);
    onWhite = mix(onWhite, colour, line * 0.85);
  }

  vec3 colour = mix(onWhite, onBlack, dark);
  colour += (hash(gl_FragCoord.xy + fract(time)) - 0.5) / 255.0;
  gl_FragColor = vec4(colour, 1.0);
}`;

export function startAurora(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return undefined;

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name) => gl.getUniformLocation(program, name);
  const [res, time, dark, pointer] = ['res', 'time', 'dark', 'pointer'].map(uniform);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const target = [0.5, 0.5];
  const current = [0.5, 0.5];
  let frame = 0;
  let last = 0;
  const start = performance.now();

  function draw(now) {
    /* Half resolution is plenty for soft light and keeps the GPU cool. */
    const scale = Math.min(window.devicePixelRatio || 1, 2) * 0.6;
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    current[0] += (target[0] - current[0]) * 0.05;
    current[1] += (target[1] - current[1]) * 0.05;
    gl.uniform2f(res, width, height);
    gl.uniform1f(time, reducedMotion.matches ? 0 : (now - start) / 1000);
    gl.uniform1f(dark, document.documentElement.dataset.theme === 'dark' ? 1 : 0);
    gl.uniform2f(pointer, current[0], current[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function loop(now) {
    frame = requestAnimationFrame(loop);
    if (now - last < 33) return;
    last = now;
    draw(now);
  }

  function run() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) frame = requestAnimationFrame(draw);
    else frame = requestAnimationFrame(loop);
  }

  const onPointer = (event) => {
    target[0] = event.clientX / window.innerWidth;
    target[1] = 1 - event.clientY / window.innerHeight;
  };
  const theme = new MutationObserver(run);
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('resize', run);
  reducedMotion.addEventListener('change', run);
  run();

  return () => {
    cancelAnimationFrame(frame);
    theme.disconnect();
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('resize', run);
    reducedMotion.removeEventListener('change', run);
  };
}
