/*
 * Hero artwork: ribbons in the logo colours that flow out from the logo.
 * The ribbons sway gently, with a wave travelling away from the logo while the
 * junction stays still. Small glints run along them.
 */

/* Sampled from the Neonic mark, plus two deep shades for contrast between ribbons. */
const COLOURS = [
  '#fe442b', '#fe5d3f', '#fda341', '#ffbe3d', '#f89795', '#ff9fd0', '#d191ce', '#a788d2',
  '#857fd4', '#4470da', '#1c66d2', '#106294', '#0e565b', '#14804f', '#0a1a4a', '#fff1ea'
];

/* Seeded so the artwork looks the same on every visit. */
function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Cubic bezier for the ribbon edge at position u (-1 to 1) across a lobe, at a moment in seconds. */
function edge({ from, c1, c2, to, spread }, u, phase, time) {
  const wave = Math.sin(u * 5.5 + phase + time * 0.55) * spread * 0.22;
  const swell = Math.cos(u * 3.2 + phase * 2 - time * 0.4) * spread * 0.14;
  /* Each control point lags the one before it, so the movement reads as a travelling wave. */
  const sway = (lag, size) => Math.sin(time * 0.9 - lag + phase) * size;
  return [
    [from.x, from.y + u * 3.5],
    [c1.x, c1.y + u * spread * 0.1 + swell * 0.15 + sway(0, 5)],
    [c2.x, c2.y + u * spread * 0.4 + wave + sway(1.5, 17)],
    [to.x, to.y + u * spread + sway(3, 14)]
  ];
}

function ribbon(ctx, lobe, a, b, colour, phase, opacity, time) {
  const gradient = ctx.createLinearGradient(lobe.from.x, lobe.from.y, lobe.to.x, lobe.to.y);
  gradient.addColorStop(0, `${colour}aa`);
  gradient.addColorStop(0.06, `${colour}ee`);
  gradient.addColorStop(1, colour);
  const [p0, p1, p2, p3] = edge(lobe, a, phase, time);
  const [q0, q1, q2, q3] = edge(lobe, b, phase, time);
  ctx.globalAlpha = opacity;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(...p0);
  ctx.bezierCurveTo(...p1, ...p2, ...p3);
  ctx.lineTo(...q3);
  ctx.bezierCurveTo(...q2, ...q1, ...q0);
  ctx.closePath();
  ctx.fill();
}

function paintLobe(ctx, lobe, seed, dark, time) {
  const next = random(seed);
  /* The near-white strand would disappear on a white page. */
  const pick = () => {
    const colour = COLOURS[Math.floor(next() * COLOURS.length)];
    return !dark && colour === '#fff1ea' ? '#ffc4ad' : colour;
  };

  /* Body: ribbons of uneven width that sit side by side. */
  ctx.globalCompositeOperation = 'source-over';
  let u = -1;
  while (u < 1) {
    const step = 0.03 + next() * 0.11;
    ribbon(ctx, lobe, u, Math.min(1, u + step), pick(), lobe.phase, 0.55 + next() * 0.45, time);
    u += step;
  }

  /* Crossing strands give the liquid, iridescent look. */
  ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
  for (let i = 0; i < 40; i++) {
    const at = -1 + next() * 2;
    ribbon(ctx, lobe, at, at + 0.006 + next() * 0.022, pick(), lobe.phase + (next() - 0.5) * 2.4, 0.2 + next() * 0.4, time);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

function point([p0, p1, p2, p3], t) {
  const s = 1 - t;
  const mix = (i) => s * s * s * p0[i] + 3 * s * s * t * p1[i] + 3 * s * t * t * p2[i] + t * t * t * p3[i];
  return [mix(0), mix(1)];
}

/* Returns a cleanup function, so it can be used directly from a React effect. */
export function paintStreams(host, base, glow, anchor) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const baseCtx = base.getContext('2d');
  const glowCtx = glow.getContext('2d');
  let width = 0;
  let height = 0;
  let lobes = [];
  let glints = [];
  let time = 0;
  let visible = true;
  let frame = 0;
  let last = 0;
  let timer = 0;
  let disposed = false;

  function size(canvas, ctx, ratio) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.height = `${height}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function drawGlints() {
    glowCtx.clearRect(0, 0, width, height);
    if (reducedMotion.matches) return;
    glowCtx.globalCompositeOperation = 'lighter';
    glowCtx.lineCap = 'round';
    glowCtx.lineWidth = 1.6;
    glints.forEach((glint) => {
      const curve = edge(glint.lobe, glint.u, glint.lobe.phase, time);
      glowCtx.strokeStyle = `rgba(255, 255, 255, ${0.75 * Math.sin(Math.PI * glint.t)})`;
      glowCtx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const [px, py] = point(curve, Math.min(1, glint.t + i * 0.012));
        if (i) glowCtx.lineTo(px, py); else glowCtx.moveTo(px, py);
      }
      glowCtx.stroke();
    });
  }

  function draw() {
    if (disposed || !width) return;
    const dark = document.documentElement.dataset.theme === 'dark';
    baseCtx.clearRect(0, 0, width, height);
    lobes.forEach((lobe, i) => paintLobe(baseCtx, lobe, 11 + i * 17, dark, time));
    drawGlints();
  }

  /* Measures the page and places the ribbons around the logo. */
  function layout() {
    if (disposed) return;
    const box = host.getBoundingClientRect();
    const mark = anchor.getBoundingClientRect();
    width = box.width;
    const x = mark.left - box.left + mark.width / 2;
    const y = mark.top - box.top + mark.height / 2;
    /* Nothing is drawn far below the logo, so the canvas stops there to keep each frame cheap. */
    height = Math.min(box.height, y + 640);
    const narrow = width < 640;
    const reach = Math.max(width - x, 320);
    const half = mark.width * 0.46; /* the sides of the logo */

    lobes = [
      { /* to the left, kept low so it never runs behind the logo */
        from: { x: x - half, y },
        c1: { x: x - half - reach * 0.22, y: y - 4 },
        c2: { x: x - reach * 0.6, y: y - 6 },
        to: { x: x - reach - 90, y: y + (narrow ? 10 : 36) },
        spread: narrow ? 62 : Math.min(128, width * 0.095),
        phase: 1.3
      },
      { /* down and to the right */
        from: { x: x + half, y },
        c1: { x: x + half + reach * 0.3, y: y + 4 },
        c2: { x: x + reach * 0.78, y: y + 20 },
        to: { x: x + reach + 110, y: y + (narrow ? 130 : 330) },
        spread: narrow ? 80 : Math.min(190, width * 0.14),
        phase: 4.1
      }
    ];

    const next = random(5);
    glints = Array.from({ length: 22 }, (_, i) => ({
      lobe: lobes[i % 2], u: -1 + next() * 2, t: next(), speed: 0.05 + next() * 0.11
    }));

    size(base, baseCtx, Math.min(window.devicePixelRatio || 1, 1.25));
    size(glow, glowCtx, 1);
    draw();
    host.classList.add('ready');
  }

  /* About 30 frames a second is smooth enough for movement this slow. */
  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now - last < 32) return;
    const delta = Math.min((now - last) / 1000, 0.1);
    last = now;
    time += delta;
    glints.forEach((glint) => { glint.t = (glint.t + glint.speed * delta) % 1; });
    draw();
  }

  function run() {
    cancelAnimationFrame(frame);
    if (disposed) return;
    if (reducedMotion.matches) draw();
    else if (visible) frame = requestAnimationFrame(animate);
  }

  const resize = new ResizeObserver(() => {
    if (Math.abs(host.clientWidth - width) < 2) return;
    clearTimeout(timer);
    timer = setTimeout(layout, width ? 180 : 0);
  });
  resize.observe(host);

  const theme = new MutationObserver(draw);
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });

  const section = anchor.closest('section');
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    section.classList.toggle('offscreen', !visible);
    run();
  });
  view.observe(section);
  reducedMotion.addEventListener('change', run);
  /* Web fonts and the logo image can shift the anchor, so measure again once they are in. */
  document.fonts?.ready.then(layout);
  anchor.querySelector('img')?.decode().then(layout).catch(() => {});

  return () => {
    disposed = true;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    resize.disconnect();
    view.disconnect();
    theme.disconnect();
    reducedMotion.removeEventListener('change', run);
  };
}
