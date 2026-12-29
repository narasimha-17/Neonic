/*
 * Draws one ad on a canvas, in one of the styles in data/ads.js. The previews and the downloaded files both
 * come from here. Original layouts.
 */
const FONT = 'system-ui, "Segoe UI", "Nirmala UI", "Yu Gothic UI", sans-serif';

const loaded = new Map();
export const loadPicture = (src) => {
  if (!loaded.has(src)) {
    loaded.set(src, new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => { loaded.delete(src); reject(new Error('That picture couldn’t be read.')); };
      image.src = src;
    }));
  }
  return loaded.get(src);
};

/* Lines that fit the width. Text without spaces, as in Japanese, breaks between characters. */
function wrap(context, text, width) {
  const spaced = text.includes(' ');
  const parts = spaced ? text.split(/\s+/) : [...text];
  const lines = [];
  let line = '';
  for (const part of parts) {
    const next = line ? `${line}${spaced ? ' ' : ''}${part}` : part;
    if (line && context.measureText(next).width > width) { lines.push(line); line = part; }
    else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/* Text at `x`, no wider than `width` and no longer than `most` lines; it shrinks until it fits. Returns where it ends. */
function block(context, text, { x, y, size, weight, width, most, leading = 1.2 }) {
  let px = size;
  let lines;
  do {
    context.font = `${weight} ${px}px ${FONT}`;
    lines = wrap(context, text, width);
    px -= 2;
  } while (px > size * 0.45 && (lines.length > most || lines.some((line) => context.measureText(line).width > width)));
  px += 2;
  lines.slice(0, most).forEach((line, i) => context.fillText(line, x, y + i * px * leading, width));
  return y + Math.min(lines.length, most) * px * leading;
}

/* The picture filling a box, cropped to its shape. */
function cover(context, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const w = width / scale;
  const h = height / scale;
  context.drawImage(image, (image.width - w) / 2, (image.height - h) / 2, w, h, x, y, width, height);
}

function pill(context, text, { x, y, size, fill, ink, width, centred = false }) {
  context.save();
  context.font = `700 ${size}px ${FONT}`;
  const wide = Math.min(width, context.measureText(text).width + size * 2.4);
  const tall = size * 2.4;
  const left = centred ? x - wide / 2 : x;
  context.shadowColor = 'transparent';
  context.fillStyle = fill;
  context.beginPath();
  context.roundRect(left, y, wide, tall, tall / 2);
  context.fill();
  context.fillStyle = ink;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, left + wide / 2, y + tall / 2, wide - size);
  context.restore();
}

function shade(context, width, height, stops) {
  const fade = context.createLinearGradient(0, 0, 0, height);
  stops.forEach(([at, colour]) => fade.addColorStop(at, colour));
  context.fillStyle = fade;
  context.fillRect(0, 0, width, height);
}

/* A bird in flight, as two wings, a body and a long tail. */
function bird(context, x, y, size) {
  context.save();
  context.translate(x, y);
  context.scale(size / 100, size / 100);
  const colour = context.createLinearGradient(0, -60, 0, 30);
  colour.addColorStop(0, '#d7263d');
  colour.addColorStop(0.55, '#ffb11f');
  colour.addColorStop(1, '#d7263d');
  context.fillStyle = colour;
  context.beginPath();
  context.moveTo(-70, 2);
  context.quadraticCurveTo(-48, -14, -24, -6);
  context.quadraticCurveTo(-44, -42, -36, -66);
  context.quadraticCurveTo(-8, -46, 4, -14);
  context.quadraticCurveTo(20, -48, 56, -52);
  context.quadraticCurveTo(48, -20, 22, 0);
  context.quadraticCurveTo(52, 16, 96, 40);
  context.quadraticCurveTo(48, 34, 10, 18);
  context.quadraticCurveTo(-30, 22, -70, 2);
  context.fill();
  context.restore();
}

/* Fine speckle, for a printed look. The same every time, so previews and downloads match. */
function grain(context, width, height) {
  let seed = 7;
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const dot = Math.max(1, width / 540);
  for (let i = 0; i < (width * height) / (dot * dot * 14); i += 1) {
    context.fillStyle = next() > 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(60,20,60,.09)';
    context.fillRect(next() * width, next() * height, dot, dot);
  }
}

const STYLES = {
  classic(context, image, { brand, headline, line, button }, width, height, unit) {
    cover(context, image, 0, 0, width, height);
    shade(context, width, height, [[0, 'rgba(10,30,48,.5)'], [0.48, 'rgba(10,30,48,0)']]);
    context.fillStyle = '#fff';
    context.textAlign = 'center';
    context.shadowColor = 'rgba(6,20,34,.4)';
    context.shadowBlur = unit * 0.016;
    const x = width / 2;
    const room = width * 0.86;
    let y = block(context, brand, { x, y: height * 0.05, size: unit * 0.042, weight: 700, width: room, most: 1 }) + unit * 0.024;
    y = block(context, headline, { x, y, size: unit * 0.08, weight: 700, width: room, most: 2 }) + unit * 0.012;
    block(context, line, { x, y, size: unit * 0.04, weight: 500, width: room, most: 2 });
    if (button) pill(context, button, { x, y: height * 0.93 - unit * 0.095, size: unit * 0.038, fill: '#0b0b0f', ink: '#fff', width: room, centred: true });
  },

  /* Soft colour, two birds and a sun; the words sit at the foot. */
  bloom(context, image, { brand, headline, line }, width, height, unit) {
    context.fillStyle = '#f3b7c0';
    context.fillRect(0, 0, width, height);
    for (const [x, y, r, colour] of [[0, 0.1, 0.7, '#8fc3ec'], [1, 0, 0.75, '#f7897b'], [0.95, 0.55, 0.6, '#ff9a3c'], [0.05, 0.95, 0.75, '#3f8a2c'], [0.85, 1, 0.55, '#d9c441'], [0.3, 0.35, 0.4, '#ffffff'], [0.6, 0.62, 0.45, '#d8486a']]) {
      const spread = r * Math.max(width, height);
      const blot = context.createRadialGradient(x * width, y * height, 0, x * width, y * height, spread);
      blot.addColorStop(0, colour);
      blot.addColorStop(1, `${colour}00`);
      context.fillStyle = blot;
      context.fillRect(0, 0, width, height);
    }
    grain(context, width, height);
    bird(context, width * 0.3, height * 0.2, unit * 0.2);
    bird(context, width * 0.7, height * 0.29, unit * 0.14);
    context.fillStyle = '#ffe436';
    context.beginPath();
    context.arc(width * 0.4, height * 0.46, unit * 0.032, 0, Math.PI * 2);
    context.fill();
    shade(context, width, height, [[0.45, 'rgba(20,50,15,0)'], [1, 'rgba(20,50,15,.82)']]);
    context.textAlign = 'left';
    context.fillStyle = '#fff';
    const x = width * 0.07;
    const room = width * 0.86;
    let y = height * 0.6;
    y = block(context, brand.toUpperCase(), { x, y, size: unit * 0.032, weight: 700, width: room, most: 1 });
    context.fillRect(x, y, Math.min(room, context.measureText(brand.toUpperCase()).width), Math.max(1, unit * 0.003));
    y = block(context, headline, { x, y: y + unit * 0.03, size: unit * 0.082, weight: 400, width: room, most: 2, leading: 1.15 });
    block(context, line, { x, y: y + unit * 0.035, size: unit * 0.037, weight: 400, width: room, most: 3, leading: 1.35 });
  },

  /* A bright headline band over a muted picture, with a map pin lighting the spot. */
  spot(context, image, { brand, headline, line, button }, width, height, unit) {
    const band = height * 0.39;
    context.save();
    context.filter = 'grayscale(.75) brightness(.72)';
    cover(context, image, 0, band, width, height - band);
    context.restore();
    context.fillStyle = '#d9ff0a';
    context.fillRect(0, 0, width, band);
    const x = width * 0.06;
    context.textAlign = 'left';
    pill(context, brand.toUpperCase(), { x, y: height * 0.028, size: unit * 0.024, fill: '#2457e6', ink: '#fff', width: width * 0.8 });
    context.fillStyle = '#0b0b0f';
    const y = block(context, headline.toUpperCase(), { x, y: height * 0.1, size: Math.min(unit * 0.08, band * 0.21), weight: 800, width: width * 0.86, most: 2, leading: 1.04 });
    block(context, line, { x, y: y + unit * 0.02, size: Math.min(unit * 0.03, band * 0.08), weight: 600, width: width * 0.44, most: 2 });

    const cx = width * 0.66;
    const r = unit * 0.13;
    const top = band + height * 0.02;
    const tip = top + r * 2.3;
    const floor = height * 0.82;
    const light = context.createLinearGradient(0, tip, 0, floor);
    light.addColorStop(0, 'rgba(217,255,10,.85)');
    light.addColorStop(1, 'rgba(217,255,10,.12)');
    context.fillStyle = light;
    context.beginPath();
    context.moveTo(cx - r * 0.2, tip);
    context.lineTo(cx + r * 0.2, tip);
    context.lineTo(cx + r * 1.6, floor);
    context.lineTo(cx - r * 1.6, floor);
    context.fill();
    context.beginPath();
    context.ellipse(cx, floor, r * 1.6, r * 0.34, 0, 0, Math.PI * 2);
    context.fillStyle = 'rgba(217,255,10,.45)';
    context.fill();
    context.fillStyle = '#1637c9';
    context.beginPath();
    context.arc(cx, top, r, Math.PI * 0.82, Math.PI * 0.18);
    context.lineTo(cx, tip);
    context.closePath();
    context.fill();
    context.fillStyle = '#e9edf5';
    context.beginPath();
    context.arc(cx, top, r * 0.4, 0, Math.PI * 2);
    context.fill();
    if (button) pill(context, button, { x: width / 2, y: height - unit * 0.12, size: unit * 0.032, fill: '#0c1533', ink: '#fff', width: width * 0.88, centred: true });
  },

  /* A saturated blue, a tilted picture card and two looping ribbons. */
  pop(context, image, { brand, headline, line, button }, width, height, unit) {
    const blue = context.createRadialGradient(width * 0.7, height * 0.5, 0, width * 0.5, height * 0.5, Math.max(width, height) * 0.8);
    blue.addColorStop(0, '#9cc8ff');
    blue.addColorStop(1, '#1673ff');
    context.fillStyle = blue;
    context.fillRect(0, 0, width, height);
    context.save();
    context.translate(width * 0.6, height * 0.66);
    context.rotate(0.07);
    const w = unit * 0.66;
    const h = Math.min(w, height * 0.46);
    context.shadowColor = 'rgba(0,30,90,.4)';
    context.shadowBlur = unit * 0.05;
    context.shadowOffsetY = unit * 0.025;
    context.fillStyle = '#fff';
    context.beginPath();
    context.roundRect(-w / 2, -h / 2, w, h, unit * 0.05);
    context.fill();
    context.shadowColor = 'transparent';
    context.beginPath();
    context.roundRect(-w / 2 + unit * 0.014, -h / 2 + unit * 0.014, w - unit * 0.028, h - unit * 0.028, unit * 0.04);
    context.clip();
    cover(context, image, -w / 2, -h / 2, w, h);
    context.restore();
    context.lineWidth = unit * 0.07;
    context.lineCap = 'round';
    context.strokeStyle = '#c8ff5a';
    context.beginPath();
    context.moveTo(-unit * 0.05, height * 0.7);
    context.bezierCurveTo(width * 0.2, height * 0.9, width * 0.46, height * 0.99, width * 0.42, height * 0.84);
    context.bezierCurveTo(width * 0.38, height * 0.72, width * 0.14, height * 0.86, width * 0.34, height * 0.95);
    context.bezierCurveTo(width * 0.6, height * 1.04, width * 0.82, height * 0.8, width * 1.05, height * 0.6);
    context.stroke();
    context.fillStyle = '#fff';
    context.textAlign = 'center';
    block(context, brand.toUpperCase(), { x: width / 2, y: height * 0.045, size: unit * 0.075, weight: 800, width: width * 0.8, most: 1 });
    context.textAlign = 'left';
    const x = width * 0.08;
    let y = block(context, headline, { x, y: height * 0.16, size: unit * 0.072, weight: 700, width: width * 0.84, most: 2 });
    if (button) { pill(context, button, { x, y: y + unit * 0.012, size: unit * 0.035, fill: '#fff', ink: '#1667e8', width: width * 0.84 }); y += unit * 0.105; }
    block(context, line, { x, y: y + unit * 0.015, size: unit * 0.034, weight: 500, width: width * 0.7, most: 2 });
  },

  /* One picture in a set: a big word, what it means, and the brand at the foot. */
  series(context, image, { brand, headline, line, button }, width, height, unit) {
    cover(context, image, 0, 0, width, height);
    shade(context, width, height, [[0, 'rgba(14,52,66,.72)'], [0.4, 'rgba(14,52,66,.05)'], [0.62, 'rgba(6,14,18,.1)'], [1, 'rgba(6,14,18,.88)']]);
    context.textAlign = 'left';
    context.fillStyle = '#fff';
    const x = width * 0.08;
    const room = width * 0.84;
    const y = block(context, headline, { x, y: height * 0.07, size: unit * 0.13, weight: 700, width: room, most: 2, leading: 1.05 }) + unit * 0.025;
    context.fillRect(x, y, unit * 0.12, Math.max(1, unit * 0.003));
    block(context, line, { x, y: y + unit * 0.025, size: unit * 0.035, weight: 600, width: width * 0.7, most: 3, leading: 1.3 });
    const foot = height - unit * 0.16;
    if (button) block(context, button, { x, y: foot - unit * 0.07, size: unit * 0.032, weight: 500, width: room, most: 1 });
    block(context, brand, { x, y: foot, size: unit * 0.056, weight: 800, width: room * 0.7, most: 1 });
    context.fillRect(x, foot + unit * 0.085, room, Math.max(1, unit * 0.0022));
  },

  /* The picture on top, a solid block of colour below. */
  split(context, image, { brand, headline, line, button }, width, height, unit) {
    const cut = height * 0.56;
    context.fillStyle = '#f4ead8';
    context.fillRect(0, 0, width, height);
    cover(context, image, 0, 0, width, cut);
    context.fillStyle = '#e4572e';
    context.fillRect(0, cut, width, unit * 0.018);
    context.textAlign = 'left';
    context.fillStyle = '#241c15';
    const x = width * 0.07;
    const room = width * 0.86;
    let y = block(context, brand.toUpperCase(), { x, y: cut + height * 0.05, size: unit * 0.028, weight: 700, width: room, most: 1 }) + unit * 0.012;
    y = block(context, headline, { x, y, size: Math.min(unit * 0.078, height * 0.075), weight: 800, width: room, most: 2, leading: 1.1 }) + unit * 0.012;
    block(context, line, { x, y, size: unit * 0.033, weight: 500, width: room, most: 2 });
    if (button) pill(context, button, { x, y: height - unit * 0.125, size: unit * 0.033, fill: '#241c15', ink: '#fff', width: room });
  },

  /* Only words, very large. */
  type(context, image, { brand, headline, line, button }, width, height, unit) {
    context.fillStyle = '#ff5a36';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#ffd23f';
    context.beginPath();
    context.arc(width * 0.92, height * 0.1, unit * 0.3, 0, Math.PI * 2);
    context.fill();
    context.textAlign = 'left';
    context.fillStyle = '#1b0f2e';
    const x = width * 0.07;
    const room = width * 0.86;
    block(context, brand, { x, y: height * 0.055, size: unit * 0.042, weight: 800, width: width * 0.55, most: 1 });
    const y = block(context, headline.toUpperCase(), { x, y: height * 0.22, size: Math.min(unit * 0.16, height * 0.14), weight: 800, width: room, most: 4, leading: 1 });
    block(context, line, { x, y: y + unit * 0.035, size: unit * 0.038, weight: 600, width: width * 0.7, most: 2 });
    if (button) pill(context, button, { x, y: height - unit * 0.14, size: unit * 0.037, fill: '#1b0f2e', ink: '#fff', width: room });
  }
};

export function drawAd(canvas, image, copy, width, height, style = 'classic') {
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.textBaseline = 'top';
  context.fillStyle = '#fff';
  (STYLES[style] || STYLES.classic)(context, image, copy, width, height, Math.min(width, height));
}
