/*
 * Hero background: thin contour lines, like the height lines on a map. A slowly moving field of hills and
 * valleys is drawn as lines of equal height (marching squares), so the lines form ridges and closed rings that
 * swell and drift. Returns a cleanup function, so it can be used directly from a React effect.
 */
const LEVELS = 30;
const LOW = -1.5;
const HIGH = 1.5;
const STEP = (HIGH - LOW) / LEVELS;

/* The height at a point: a few smooth waves that slide through each other. */
function field(x, y, time) {
  const nx = x / 620;
  const ny = y / 620;
  return 0.62 * Math.sin(nx * 2.1 + 1.4 * Math.sin(ny * 1.7 + time * 0.22) + time * 0.18)
    + 0.58 * Math.cos(ny * 2.6 - nx * 1.3 - time * 0.15)
    + 0.4 * Math.sin((nx + ny) * 3.4 - time * 0.24)
    + 0.22 * Math.cos(nx * 6.1 + ny * 4.3 + time * 0.3);
}

/*
 * The triangles pattern: a grid of small triangles, pointing up and down in turn, drawn like a halftone print.
 * Waves travel through the grid and make the triangles swell and shrink as they pass, so the page seems to
 * ripple. Two soft foci wander slowly and decide where the pattern is strongest.
 */
const TRIANGLE_SIDE = 46;
const smooth = (value) => value * value * (3 - 2 * value);

/* `pattern` is 'triangles' (halftone triangles), 'tile' (the same, packed into a small square) or 'contours' (map height lines). */
export function paintLines(host, canvas, pattern = 'triangles') {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let time = 7;
  let last = 0;
  let frame = 0;
  let visible = true;
  let disposed = false;
  let cell = 16;
  let cols = 0;
  let rows = 0;
  let values = new Float32Array(0);

  function layout() {
    const box = host.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    cell = Math.max(14, Math.round(width / 96));
    cols = Math.ceil(width / cell) + 1;
    rows = Math.ceil(height / cell) + 1;
    values = new Float32Array((cols + 1) * (rows + 1));
    draw();
  }

  function drawTriangles(dark) {
    /* A small square needs smaller, darker triangles and quicker waves than a whole page. */
    const tile = pattern === 'tile';
    const side = tile ? 22 : Math.max(34, Math.min(TRIANGLE_SIDE, width / 22));
    const rowHeight = side * 0.866;
    const full = side / 1.732; /* the largest triangle that still fits its cell */
    const span = Math.max(width, height);
    const foci = tile ? [
      [width * (0.5 + 0.3 * Math.sin(time * 0.9)), height * (0.5 + 0.3 * Math.cos(time * 0.7)), span * 0.75]
    ] : [
      [width * (0.78 + 0.07 * Math.sin(time * 0.13)), height * (0.22 + 0.08 * Math.cos(time * 0.11)), span * 0.5],
      [width * (0.14 + 0.05 * Math.cos(time * 0.1)), height * (0.78 + 0.06 * Math.sin(time * 0.14)), span * 0.42]
    ];
    const [ripple] = foci;
    /* A wave sweeping diagonally across the page, about 330 pixels from crest to crest. */
    const kx = tile ? 0.034 : 0.0173;
    const ky = tile ? 0.018 : 0.0081;
    const clock = tile ? time * 2.6 : time;
    ctx.fillStyle = dark ? `rgba(255, 255, 255, ${tile ? 0.32 : 0.1})` : `rgba(16, 18, 44, ${tile ? 0.3 : 0.085})`;
    ctx.beginPath();
    const rowCount = Math.ceil(height / rowHeight) + 1;
    const colCount = Math.ceil(width / (side / 2)) + 1;
    for (let r = 0; r < rowCount; r++) {
      for (let c = 0; c < colCount; c++) {
        const up = (r + c) % 2 === 0;
        const cx = c * side / 2;
        const cy = r * rowHeight + (up ? rowHeight * 0.667 : rowHeight * 0.333);

        let strength = 0;
        for (const [fx, fy, reach] of foci) {
          strength = Math.max(strength, 1 - smooth(Math.min(1, Math.hypot(cx - fx, cy - fy) / reach)));
        }
        /* The sweeping wave, and a ring that spreads out from the main focus. */
        const sweep = 0.5 + 0.5 * Math.sin(cx * kx + cy * ky - clock * 1.5);
        const ring = 0.5 + 0.5 * Math.sin(Math.hypot(cx - ripple[0], cy - ripple[1]) * 0.021 - clock * 1.3);
        const wave = Math.pow(0.6 * sweep + 0.4 * ring, 1.6);

        const size = full * 0.9 * strength * (0.12 + 0.88 * wave);
        const radius = tile ? Math.max(1.6, size) : size; /* the square stays filled between waves */
        if (radius < 0.7) continue;
        const flip = up ? -1 : 1;
        ctx.moveTo(cx, cy + flip * radius);
        ctx.lineTo(cx + radius * 0.866, cy - flip * radius * 0.5);
        ctx.lineTo(cx - radius * 0.866, cy - flip * radius * 0.5);
        ctx.closePath();
      }
    }
    ctx.fill();
  }

  function draw() {
    if (disposed || !width) return;
    const dark = document.documentElement.dataset.theme === 'dark';
    ctx.clearRect(0, 0, width, height);
    if (pattern !== 'contours') { drawTriangles(dark); return; }

    const stride = cols + 1;
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) values[r * stride + c] = field(c * cell, r * cell, time);
    }

    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.17)' : 'rgba(16, 18, 44, 0.2)';
    ctx.beginPath();

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tl = values[r * stride + c];
        const tr = values[r * stride + c + 1];
        const bl = values[(r + 1) * stride + c];
        const br = values[(r + 1) * stride + c + 1];
        const low = Math.min(tl, tr, bl, br);
        const high = Math.max(tl, tr, bl, br);
        /* Only the levels that pass through this cell. */
        const from = Math.max(0, Math.ceil((low - LOW) / STEP));
        const to = Math.min(LEVELS, Math.floor((high - LOW) / STEP));
        const x = c * cell;
        const y = r * cell;

        for (let k = from; k <= to; k++) {
          const level = LOW + k * STEP;
          const shape = (tl > level ? 8 : 0) | (tr > level ? 4 : 0) | (br > level ? 2 : 0) | (bl > level ? 1 : 0);
          if (shape === 0 || shape === 15) continue;
          /* Where the level crosses each edge of the cell. */
          const top = [x + cell * ((level - tl) / (tr - tl)), y];
          const right = [x + cell, y + cell * ((level - tr) / (br - tr))];
          const bottom = [x + cell * ((level - bl) / (br - bl)), y + cell];
          const left = [x, y + cell * ((level - tl) / (bl - tl))];
          const join = (a, b) => { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); };
          switch (shape) {
            case 1: case 14: join(left, bottom); break;
            case 2: case 13: join(bottom, right); break;
            case 3: case 12: join(left, right); break;
            case 4: case 11: join(top, right); break;
            case 5: join(top, left); join(bottom, right); break;
            case 6: case 9: join(top, bottom); break;
            case 7: case 8: join(top, left); break;
            case 10: join(top, right); join(left, bottom); break;
            default: break;
          }
        }
      }
    }
    ctx.stroke();
  }

  function loop(now) {
    frame = 0;
    if (disposed || !visible || document.hidden || reducedMotion.matches) return;
    /* About 30 frames a second is plenty for something this slow. */
    if (now - last > 33) {
      time += (now - last > 200 ? 16 : now - last) / 1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(loop);
  }

  function start() {
    if (!frame && visible && !document.hidden && !reducedMotion.matches) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  }

  const resize = new ResizeObserver(layout);
  resize.observe(host);
  const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); }, { threshold: 0 });
  watch.observe(host);
  const onVisibility = () => { if (!document.hidden) start(); };
  document.addEventListener('visibilitychange', onVisibility);
  reducedMotion.addEventListener('change', start);
  /* Redraw at once when the theme changes, even while paused. */
  const theme = new MutationObserver(draw);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  layout();
  start();

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    resize.disconnect();
    watch.disconnect();
    theme.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    reducedMotion.removeEventListener('change', start);
  };
}
