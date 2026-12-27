import { players } from '../src/data/players';

// Use the same names, roles, IDs and photographs as the player's dossier.
const people = players.map(({ id, displayName, number, roles, avatar }) => ({
  id,
  name: displayName,
  n: number,
  role: roles.join(' / '),
  photo: avatar,
  mask: '/assets/campaign/' + id + '-mask.svg',
}));

const $ = (s) => document.querySelector(s),
  screenCanvas = $('#screen'),
  stage = $('#stage'),
  picker = $('.picker'),
  all = $('#all'),
  hold = $('#hold'),
  toggle = $('#toggle'),
  save = $('#save'),
  logo = $('#logo');
const motion = matchMedia('(prefers-reduced-motion: reduce)'),
  PI = Math.PI,
  TAU = 2 * PI;
const min = Math.min,
  max = Math.max,
  sin = Math.sin,
  cos = Math.cos,
  clamp = (x) => max(0, min(1, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const canvas = (w, h = w) =>
  Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
const image = async (src) => {
  let im = new Image();
  im.src = src;
  await im.decode();
  return im;
};
let seed = 7123;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const dust = Array.from({ length: 390 }, () => [rand(), rand(), rand(), rand()]);
const grain = canvas(180);
{
  const ctx = grain.getContext('2d'),
    raw = ctx.createImageData(180, 180);
  for (let i = 0; i < raw.data.length; i += 4) {
    const v = rand() * 255;
    raw.data[i] = raw.data[i + 1] = raw.data[i + 2] = v;
    raw.data[i + 3] = 12;
  }
  ctx.putImageData(raw, 0, 0);
}
const silk = new Image();
silk.src = '/assets/campaign/tension.webp';
const glyphs = {
  S: new Path2D(
    'M97 57H65V36Q65 26 51 26Q36 26 36 38V49Q36 58 48 65L76 81Q97 93 97 117V139Q97 174 51 174H46Q3 174 3 138V115H35V139Q35 149 50 149Q65 149 65 137V125Q65 114 51 106L21 89Q3 78 3 56V36Q3 1 48 1H53Q97 1 97 35Z',
  ),
  H: new Path2D('M3 3H36V73H66V3H99V172H66V101H36V172H3Z'),
  U: new Path2D('M3 3H36V134Q36 147 51 147Q66 147 66 134V3H99V136Q99 174 53 174H48Q3 174 3 136Z'),
};
const load = async (person) => {
  const [ph, mask] = await Promise.all([image(person.photo), image(person.mask)]);

  const cut = canvas(768),
    p = cut.getContext('2d');
  p.drawImage(ph, 0, 0);
  p.globalCompositeOperation = 'destination-in';
  p.drawImage(mask, 0, 0);
  person.cut = cut;
  // Soft rim only. The original photograph and cutout keep all 768 pixels.
  const edge = canvas(384),
    r = edge.getContext('2d');
  r.scale(0.5, 0.5);
  r.shadowBlur = 11;
  r.shadowColor = '#974cff';
  r.drawImage(cut, 0, 0);
  r.shadowBlur = 1.5;
  r.shadowColor = '#dfcaff';
  r.drawImage(cut, 0, 0);
  r.shadowBlur = 0;
  r.shadowColor = 'transparent';
  r.globalCompositeOperation = 'destination-out';
  r.drawImage(cut, 0, 0);
  person.edge = edge;
};
function stops(gradient, pairs) {
  for (let [n, color] of pairs) gradient.addColorStop(n, color);
  return gradient;
}
function over(c, opacity, mode) {
  c.globalAlpha = clamp(opacity);
  c.globalCompositeOperation = mode || 'source-over';
}
function rect(c, x, y, w, h, style) {
  c.fillStyle = style;
  c.fillRect(x, y, w, h);
}
function beam(c, x, y, rx, ry, col, power = 1) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  over(c, power, 'lighter');
  rect(
    c,
    -1,
    -1,
    2,
    2,
    stops(c.createRadialGradient(0, 0, 0, 0, 0, 1), [
      [0, col],
      [0.33, col + '70'],
      [0.7, col + '19'],
      [1, col + '00'],
    ]),
  );
  c.restore();
}
function text(
  c,
  s,
  x,
  y,
  size,
  style = '#f7f5ff',
  family = 'Manrope',
  weight = '700',
  align = 'left',
  spacing = 0,
  maxWidth = 1e5,
) {
  c.save();
  c.font = weight + ' ' + size + 'px ' + family + ',sans-serif';
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  if ('letterSpacing' in c) c.letterSpacing = spacing + 'px';
  c.fillStyle = style;
  c.fillText(s, x, y, maxWidth);
  c.restore();
}
function mono(c, s, x, y, z, align = 'left', col = '#f2eafc', ls = 0.13, maxWidth = 1e5) {
  text(c, s, x, y, z, col, 'Plex', 500, align, z * ls, maxWidth);
}
function metal(c, w, h, t, u, shine) {
  const narrow = w / h < 0.94,
    tw = w * (narrow ? 0.963 : 0.937),
    th = min(h * 0.525, tw * 0.56);
  const top = narrow ? max(h * 0.148, h * 0.25 - th * 0.38) : h * 0.159,
    x = (w - tw) / 2;
  c.save();
  c.translate(x, top);
  c.scale(tw / 514, th / 175);
  const g = stops(c.createLinearGradient(0, 0, 12, 175), [
    [0, '#eaddff'],
    [0.15, '#baa5df'],
    [0.34, '#705a90'],
    [0.54, '#2d204d'],
    [0.76, '#685297'],
    [1, '#130d1d'],
  ]);
  for (let j = 0; j < 5; j++) {
    c.save();
    c.translate(j * 103, 0);
    const path = glyphs['SHUSH'[j]];
    over(c, 0.82 - u * 0.48);
    c.fillStyle = g;
    c.fill(path);
    over(c, 0.78);
    c.strokeStyle = '#d3b8f5';
    c.lineWidth = 0.36;
    c.stroke(path);
    c.clip(path);
    const sx = 514 * (0.5 + 0.67 * sin(t * 0.63)) - 103 * j;
    const glint = stops(c.createLinearGradient(sx - 55, 0, sx + 30, 30), [
      [0, '#d7c3ff00'],
      [0.55, '#decaff'],
      [0.64, '#cca8e660'],
      [1, '#9979d300'],
    ]);
    over(c, 0.11 + 0.55 * shine, 'screen');
    rect(c, -5, 0, 111, 175, glint);
    c.restore();
  }
  c.restore();
}
function ground(c, w, h, t, power) {
  rect(c, 0, 0, w, h, '#07060d');
  over(c, 0.5 + power * 0.22);
  c.drawImage(silk, 0, 0, w, h);
  over(c, 1);
  rect(
    c,
    0,
    0,
    w,
    h,
    stops(c.createLinearGradient(0, 0, 0, h), [
      [0, '#070710e0'],
      [0.36, '#160d2d50'],
      [0.73, '#130a279c'],
      [1, '#06060aff'],
    ]),
  );
  beam(c, w * 0.48, h * 0.49, w * 0.71, h * 0.74, '#5123a2', 0.83);
  beam(c, w * 0.5, h * 0.6, w * 0.34, h * 0.47, '#8729e8', 0.8);
}
function atmosphere(c, w, h, t, u, shine, pos) {
  const y = h * (0.51 + pos * 0.08),
    m = min(w, h),
    breathe = sin(t * 1.6);
  const pinch = (1 - shine) ** 2,
    amp = h * (0.023 + 0.26 * u) * pinch;
  beam(c, w * 0.48, y, w * 0.94, h * (0.18 + u * 0.16), '#4515ca', 0.66 + u * 0.24);
  beam(c, w * 0.51, y, w * 0.75, h * 0.027, '#995ef5', 0.25 + shine * 0.65);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const count = c.canvas === fx?.el ? 26 : w < 670 ? 33 : 47;
  for (let j = 0; j < count; j++) {
    const r = j / (count - 1),
      q = r * 2 - 1;
    c.lineWidth = max(0.58, m * (j % 12 === 0 ? 0.0015 : 0.00078));
    c.strokeStyle = j % 12 === 0 ? '#eadfff' : j % 5 === 0 ? '#ff8fdc' : '#9274ff';
    c.globalAlpha = (0.16 + 0.2 * (1 - Math.abs(q)) + 0.15 * u) * (0.9 - 0.65 * shine);
    c.beginPath();
    const dx = c.canvas === fx?.el ? max(3, w / 134) : w < 650 ? 4 : 6;
    for (let px = -dx; px <= w + dx; px += dx) {
      const f = px / w,
        side = Math.abs(f - 0.5) * 2;
      const shift = 2.2 * t + q * 1.72 + f * (7 + 3 * u);
      const v =
        sin(shift) * 0.65 + sin(q * 1.9 - t * 1.3 + f * 16) * 0.25 + sin(f * 3.2 + q * 2.7 + t * 0.54) * 0.28;
      const envelope = 0.37 + 0.84 * sin(side * PI * 0.88) ** 2;
      const yy =
        y +
        amp * envelope * v +
        pinch * (q * m * (0.001 + 0.009 * u) + (f - 0.5) * m * (0.06 * breathe + pos * 0.1) * u);
      c.lineTo(px, yy);
    }
    c.stroke();
  }
  for (const [x0, yy, s, f] of dust) {
    let x = (x0 + 0.025 * t * (f - 0.5) + 0.055 * pos * (f - 0.5) + 1) % 1;
    let py = y + (yy - 0.5) * h * (0.6 + 0.6 * u) * (0.48 + s * 0.7) + sin(t * f + 10 * x0) * u * 24;
    c.globalAlpha = (0.2 + 0.65 * s) * (0.48 + 0.48 * u + 0.25 * shine);
    let size = max(0.55, m * 0.0023 * s);
    rect(c, x * w, py, size * (1 + u * 19 * f ** 4), size, s > 0.85 ? '#f9d6ff' : '#ac7aff');
  }
  c.restore();
  for (let side of [-1, 1]) {
    const lamp = w * (0.5 + side * (0.29 + u * 0.09));
    beam(c, lamp, y, 0.15 * w, 0.055 * h, '#b370ff', 0.26 + 0.54 * u + shine * 0.4);
  }
}
function slit(c, w, h, cy, energy) {
  let m = min(w, h);
  c.save();
  over(c, 1, 'lighter');
  const grad = stops(c.createLinearGradient(0, 0, w, 0), [
    [0, '#8259ff55'],
    [0.1, '#ecbcff'],
    [0.24, '#fbebff'],
    [0.5, '#c7c6ff'],
    [0.8, '#eed4ff'],
    [1, '#6b4fe19f'],
  ]);
  rect(c, 0, cy, w, max(0.8, m * 0.0015), grad);
  beam(c, w * 0.52, cy, w * 0.63, m * (0.022 + energy * 0.02), '#a078ff', 0.26 + energy * 0.56);
  for (const x of [0.2, 0.81]) {
    beam(c, w * x, cy, m * 0.06, m * 0.009, '#ffa5f7', 0.23 + energy * 0.64);
  }
  c.restore();
}
let echoOwner, lightEcho;
function getEcho(person) {
  if (echoOwner === person) return lightEcho;
  const cut = person.cut;
  let echo = canvas(490),
    e = echo.getContext('2d');
  e.drawImage(cut, 0, 0, 490, 490);
  e.globalCompositeOperation = 'source-atop';
  e.fillStyle = '#7748f2';
  e.fillRect(0, 0, 490, 490);
  e.globalCompositeOperation = 'luminosity';
  e.globalAlpha = 0.6;
  e.drawImage(cut, 0, 0, 490, 490);
  e.globalAlpha = 1;
  e.globalCompositeOperation = 'destination-in';
  e.drawImage(cut, 0, 0, 490, 490);
  echoOwner = person;
  lightEcho = echo;
  return echo;
}
function trails(c, person, x, y, d, w, h, power, dir, t) {
  if (power < 0.01) return;
  const echo = getEcho(person);
  c.save();
  const m = min(w, h);
  const copies = c.canvas === fx?.el ? 3 : 4;
  for (let side of [-1, 1])
    for (let j = copies; j > 0; j--) {
      let spread = side * j * (0.376 / copies) * m * power * (1 + dir * side * 0.4);
      let dy = -j * m * 0.011 * power;
      over(c, (0.06 + 0.23 * (1 - j / 5)) * power, 'lighter');
      c.drawImage(echo, x + spread, y + dy, d, d);
      over(c, (0.34 + 0.42 * (1 - j / 4)) * power, 'lighter');
      c.drawImage(person.edge, x + spread, y + dy, d, d);
    }
  over(c, power * 0.55, 'lighter');
  for (let i = 0; i < 27; i++) {
    const k = i / 27,
      sy = (0.12 + 0.78 * k) * 490,
      sh = 1 + 3 * sin(i * 0.42) ** 2;
    let dd = sin(i * 14.27 + t * 5) * power * m * 0.31;
    c.drawImage(echo, 0, sy, 490, sh, x + dd, y + (sy / 490) * d, d, (sh * d) / 490);
  }
  c.restore();
}
function matte(c, w, h, top = 0.54) {
  over(c, 1);
  rect(
    c,
    0,
    top * h,
    w,
    h * (1 - top),
    stops(c.createLinearGradient(0, top * h, 0, h), [
      [0, '#07061000'],
      [0.43, '#08061162'],
      [0.8, '#080710df'],
      [1, '#08070f'],
    ]),
  );
}
function finish(c, w, h) {
  c.save();
  over(c, 1);
  rect(c, 0, 0, w, h, c.createPattern(grain, 'repeat'));
  c.restore();
}
function credits(c, w, h, print) {
  const m = min(w, h),
    sz = min(w * 0.16, m * 0.135);
  c.save();
  over(c, 1);
  c.drawImage(logo, 0.048 * w, 0.043 * h, sz, sz * 0.553);
  mono(c, 'VALORANT   /   PORTUGAL', 0.95 * w, 0.077 * h, m * (w < h ? 0.023 : 0.018), 'right');
  c.restore();
}
let cache = null,
  fx = null,
  teamFrame = null;
function surface(w, h, ratio, alpha = true) {
  const el = canvas(w * ratio, h * ratio),
    c = el.getContext('2d', { alpha });
  c.setTransform(el.width / w, 0, 0, el.height / h, 0, 0);
  return { el, c };
}
function portrait(c, w, h, idx, t, u, hit, dir, print) {
  const p = people[idx],
    m = min(w, h),
    narrow = w / h < 0.94;
  const d = min(h * (narrow ? 1.03 : 1.04), w * (narrow ? 1.58 : 1.1)),
    x = (w - d) / 2;
  const y = narrow ? max(h * 0.127, h * 0.81 - d * 0.9) : h * 0.07;
  const cy = h * (0.51 + dir * 0.08);
  if (print || quiet || (!held && lights.has(idx)) || (u <= 0.003 && hit < 0.002)) {
    ground(c, w, h, t, u);
    metal(c, w, h, t, u, hit);
    atmosphere(c, w, h, t, u, hit, dir);
    slit(c, w, h, cy, hit);
    trails(c, p, x, y, d, w, h, u, dir, t);
    front(c, w, h, p, m, narrow, x, y, d, hit, print);
    finish(c, w, h);
  } else {
    if (!fx) fx = surface(w, h, min(dpr, Math.sqrt(176000 / (w * h))), false);
    const a = fx.c;
    ground(a, w, h, t, u);
    metal(a, w, h, t, u, hit);
    atmosphere(a, w, h, t, u, hit, dir);
    trails(a, p, x, y, d, w, h, u, dir, t);
    c.drawImage(fx.el, 0, 0, w, h);
    slit(c, w, h, cy, hit);
    if (!cache || cache.idx !== idx) {
      cache = surface(w, h, dpr);
      cache.idx = idx;
      front(cache.c, w, h, p, m, narrow, x, y, d, 0, false);
      finish(cache.c, w, h);
    }
    c.drawImage(cache.el, 0, 0, w, h);
  }
  if (hit > 0.002) {
    const sparkY = y + d * (0.06 + 0.86 * (1 - hit));
    for (let side of [-1, 1]) {
      let sx = x + d * (0.5 + side * (0.18 + 0.15 * (1 - hit)));
      beam(c, sx, sparkY, m * 0.105, m * 0.042, '#d893ff', hit * 0.83);
      beam(c, sx, sparkY, m * 0.16, m * 0.0035, '#fcdbff', hit * 0.8);
    }
  }
}
function front(c, w, h, p, m, narrow, x, y, d, hit, print) {
  c.save();
  over(c, 0.85, 'lighter');
  c.drawImage(p.edge, x - 2, y - 2, d + 4, d + 4);
  over(c, 1);
  c.drawImage(p.cut, x, y, d, d);
  over(c, 0.51 + 0.42 * hit, 'lighter');
  c.drawImage(p.edge, x, y, d, d);
  c.restore();
  matte(c, w, h, narrow ? 0.5 : 0.48);
  if (narrow && y + d < h * 0.985) {
    const lim = y + d;
    rect(
      c,
      0,
      lim - d * 0.18,
      w,
      d * 0.18,
      stops(c.createLinearGradient(0, lim - d * 0.18, 0, lim), [
        [0, '#08070f00'],
        [1, '#08070f'],
      ]),
    );
    rect(c, 0, lim - 1, w, h - lim + 1, '#08070f');
  }
  const xx = w * (narrow ? 0.05 : 0.046),
    yy = h * (narrow ? 0.817 : 0.804);
  const nameSize = min(h * (narrow ? 0.142 : 0.178), w * (narrow ? 0.214 : 0.122)),
    small = min(w * 0.028, h * 0.019);
  const width = narrow ? w * 0.69 : w * 0.41;
  c.save();
  const shade = stops(c.createLinearGradient(0, yy - nameSize * 0.76, 0, yy), [
    [0, '#fffaff'],
    [1, '#e6d9fc'],
  ]);
  c.shadowColor = '#0c061679';
  c.shadowBlur = m * 0.028;
  text(c, p.name, xx - nameSize * 0.036, yy, nameSize, shade, 'Manrope', 800, 'left', -nameSize * 0.072, width);
  c.restore();
  mono(c, p.role.toUpperCase(), xx, yy + small * 2.37, small, 'left', '#e2d5f8', 0.105, width);
  const num = min(h * 0.124, w * (narrow ? 0.152 : 0.099));
  text(c, p.n, w - xx, yy, num, '#e1caff', 'Hearth', 'italic 400', 'right', -num * 0.065, w * 0.235);
  mono(c, 'CAMISOLA', w - xx, yy + small * 2.37, small * 0.88, 'right', '#e2d5f8', 0.12, w * 0.21);
  if (!narrow) {
    const y0 = h * 0.508;
    for (let side of [-1, 1]) {
      let at = side < 0 ? xx : w - xx;
      for (let i = -6; i <= 6; i++) {
        let tw = i === 0 ? 0.031 * w : i % 3 === 0 ? 0.013 * w : 0.005 * w;
        rect(
          c,
          at + (side > 0 ? -tw : 0),
          y0 + i * h * 0.011,
          tw,
          i === 0 ? 2 : 1,
          i === 0 ? '#fff' : '#cabeed99',
        );
      }
    }
  }
  if (print) {
    credits(c, w, h, print);
    rect(c, xx, h * 0.902, w - 2 * xx, 1, '#afa4c561');
    text(
      c,
      'Sem barulho. Só rounds.',
      xx,
      h * 0.954,
      m * 0.042,
      '#e8dafa',
      'Hearth',
      'italic 400',
      'left',
      -0.03 * m * 0.042,
      w * 0.77,
    );
    mono(c, 'SHUSH', w - xx, h * 0.949, m * 0.021, 'right', '#f7eeff', 0.2);
  }
}
function cells(w, h) {
  const phone = w / h < 0.94,
    rows = phone ? [3, 4] : [7],
    boxes = [];
  let pad = w * (phone ? 0.039 : 0.032),
    g = max(2, w * 0.003),
    top = h * (phone ? 0.143 : 0.164),
    bottom = h * (phone ? 0.741 : 0.694);
  const bh = (bottom - top - (rows.length - 1) * g) / rows.length;
  for (let row = 0; row < rows.length; row++) {
    let bw = (w - pad * 2 - g * (rows[row] - 1)) / rows[row];
    for (let i = 0; i < rows[row]; i++) boxes.push([pad + i * (bw + g), top + row * (bh + g), bw, bh]);
  }
  return boxes;
}
function squad(c, w, h, idx, t, u, hit, dir, print) {
  const m = min(w, h),
    phone = w / h < 0.94,
    boxes = cells(w, h);
  ground(c, w, h, t, u);
  beam(c, 0.5 * w, 0.48 * h, 0.79 * w, 0.42 * h, '#6520a7', 0.49);
  for (let i = 0; i < 7; i++) {
    const p = people[i],
      [x, y, bw, bh] = boxes[i],
      on = i === idx;
    c.save();
    c.beginPath();
    c.rect(x, y, bw, bh);
    c.clip();
    const far = phone ? min(bh * 1.14, bw * 2.88) : min(bw * 3.1, bh * 1.23);
    let d = max(bh * 0.95, far),
      lx = x + bw * 0.5 - d * [0.5, 0.524, 0.536, 0.506, 0.502, 0.5, 0.506][i],
      ly = y + bh * 0.102;
    over(c, 1);
    rect(
      c,
      x,
      y,
      bw,
      bh,
      stops(c.createLinearGradient(x, y, x, y + bh), [
        [0, '#1b142c'],
        [0.46, on ? '#af66ff' : '#7143d9'],
        [1, '#0e0716'],
      ]),
    );
    c.drawImage(p.edge, lx - 1, ly - 1, d + 2, d + 2);
    c.drawImage(p.cut, lx, ly, d, d);
    over(c, 0.31, 'screen');
    c.drawImage(p.edge, lx, ly, d, d);
    over(c, 0.34, 'color');
    rect(c, x, y, bw, bh, '#a076ee');
    over(c, 1);
    rect(
      c,
      x,
      y,
      bw,
      bh,
      stops(c.createLinearGradient(0, y, 0, y + bh), [
        [0, '#10082854'],
        [0.24, '#0e071400'],
        [0.6, '#1108260a'],
        [0.89, '#110e21ac'],
        [1, '#080511'],
      ]),
    );
    const line = y + bh * (0.5 + 0.45 * sin(i * 0.36 - t * 2.7));
    if (u > 0.02) {
      beam(c, x + bw * 0.58, line, bw * 0.96, bh * 0.13, '#c384ff', u * 0.49);
      over(c, u * 0.7);
      rect(c, x, line, bw, 1, '#efdcff');
    }
    over(c, 1);
    const z = min(bw * 0.124, bh * 0.07);
    mono(c, p.n, x + bw * 0.08, y + bh * 0.125, max(9, z * 0.87), 'left', '#dfc8ff');
    text(
      c,
      p.name,
      x + bw * 0.5,
      y + bh * 0.903,
      z * 1.32,
      '#fffaff',
      'Manrope',
      800,
      'center',
      -z * 0.047,
      bw * 0.92,
    );
    rect(c, x, y, bw, on ? 3 : 1, on ? '#ecddff' : '#ccaeff72');
    c.restore();
  }
  const z = min(h * (phone ? 0.064 : 0.115), w * (phone ? 0.074 : 0.079));
  const base = h * (phone ? 0.84 : 0.835);
  text(
    c,
    'Sem barulho. Só rounds.',
    w * 0.5,
    base,
    z,
    '#f3e8ff',
    'Hearth',
    'italic 400',
    'center',
    -z * 0.05,
    0.916 * w,
  );
  if (print) {
    credits(c, w, h, true);
    mono(c, 'SHUSH    /    07', w * 0.5, h * 0.942, min(w, h) * 0.021, 'center', '#e1cbff', 0.24);
  }
  finish(c, w, h);
}
function scene(c, w, h, id, t, u = 0, hit = 0, dir = 0, print = false) {
  c.save();
  over(c, 1);
  if (id === 7 && !print) {
    if (!teamFrame) {
      teamFrame = surface(w, h, dpr, false);
      squad(teamFrame.c, w, h, -1, 0, 0, 0, 0, false);
    }
    c.drawImage(teamFrame.el, 0, 0, w, h);
    if (u > 0.02)
      cells(w, h).forEach(([x, y, bw, bh], i) => {
        const line = y + bh * (0.5 + 0.45 * sin(i * 0.36 - t * 2.7));
        c.save();
        c.beginPath();
        c.rect(x, y, bw, bh);
        c.clip();
        beam(c, x + bw * 0.58, line, bw * 0.96, bh * 0.13, '#c384ff', u * 0.49);
        over(c, u * 0.7);
        rect(c, x, line, bw, 1, '#efdcff');
        c.restore();
      });
  } else if (id === 7) squad(c, w, h, -1, t, u, hit, dir, print);
  else portrait(c, w, h, id, t, u, hit, dir, print);
  c.restore();
}
function composite(c, w, h, id, prev, progress, t, u, hit, dir, print = false, old) {
  if (progress <= 0 && !old && id !== prev) {
    scene(c, w, h, prev, t, u * 0.45, hit, dir, print);
    return;
  }
  if (progress >= 1 || id === prev) {
    scene(c, w, h, id, t, u, hit, dir, print);
    return;
  }
  if (old) c.drawImage(old, 0, 0, w, h);
  else scene(c, w, h, prev, t, u * 0.45, hit, dir, print);
  const sw = w / 7,
    stagger = 0.225;
  const stripes = [];
  c.save();
  c.beginPath();
  for (let i = 0; i < 7; i++) {
    let q = smooth((progress - (stagger * Math.abs(3 - i)) / 3) / (1 - stagger));
    const sh = h * q,
      sy = i % 2 ? h - sh : 0;
    if (sh > 0) c.rect(sw * i - 0.5, sy, sw + 1, sh);
    if (q > 0.001 && q < 0.998) stripes.push([sw * i, i % 2 ? sy : sh]);
  }
  c.clip();
  scene(c, w, h, id, t, u, hit, dir, print);
  c.restore();
  for (const [x, y] of stripes) {
    rect(c, x, y, sw, 1.8, '#efdfff');
    beam(c, x + sw * 0.5, y, sw, 0.027 * h, '#b777ff', 0.72);
  }
}
const ctx = screenCanvas.getContext('2d', { alpha: false });
let W = 0,
  H = 0,
  dpr = 1,
  selected = 0,
  last = 0,
  previous = 0,
  ready = false,
  wakeId = 0,
  quiet = motion.matches,
  changeAt = -1000,
  held = false,
  energy = 0,
  dir = 0,
  actualDir = 0,
  hitAt = -10000,
  openedAt = 0,
  frameAt = 0,
  settleAt = -1000,
  old = null;
function resize() {
  if (!ready) return;
  W = max(1, stage.clientWidth);
  H = max(1, stage.clientHeight);
  dpr = min(devicePixelRatio || 1, 2, Math.sqrt(2350000 / (W * H)));
  screenCanvas.width = Math.round(W * dpr);
  screenCanvas.height = Math.round(H * dpr);
  ctx.setTransform(screenCanvas.width / W, 0, 0, screenCanvas.height / H, 0, 0);
  old = null;
  cache = fx = teamFrame = null;
  changeAt = -1000;
  ui();
  draw(performance.now());
  wake();
}
function ui() {
  // Start with the player's own HTML on slow connections. React restores
  // the interactive ?player= URL once the roster bundle is ready.
  $('#back').href =
    selected === 7 ? '/esports/valorant/roster' : '/esports/valorant/roster/' + people[selected].id;
  document.documentElement.dataset.reduced = String(quiet);
  toggle.setAttribute('aria-pressed', String(quiet));
  toggle.title = quiet ? 'Ativar movimento' : 'Reduzir movimento';
  toggle.setAttribute('aria-label', toggle.title);
  all.setAttribute('aria-pressed', String(selected === 7));
  all.querySelector('span').textContent = selected === 7 ? 'Retrato' : 'Os sete';
  screenCanvas.style.cursor = selected === 7 ? 'pointer' : 'crosshair';
  const msg =
    selected === 7
      ? 'Os sete jogadores da SHUSH'
      : people[selected].name + ' · ' + people[selected].role + ' · Camisola ' + people[selected].n;
  screenCanvas.setAttribute('aria-label', msg);
  if ($('#live').textContent !== msg) $('#live').textContent = msg;
  Array.from(picker.children).forEach((el, i) => el.setAttribute('aria-pressed', String(selected === i)));
  const action =
    selected === 7
      ? 'Voltar a ' + people[last].name
      : quiet
        ? 'Mudar a luz'
        : W < 350 && W
          ? 'Mantém premido'
          : 'Mantém premido para criar ruído';
  hold.querySelector('span').textContent = action;
  hold.setAttribute('aria-label', action);
  if (light) {
    const pos = positionOf(selected);
    light.disabled = selected === 7;
    light.dataset.position = ['auto', 'left', 'center', 'right', 'custom'][pos];
    light.title = 'Mudar posição da luz · ' + lightNames[pos];
    light.setAttribute('aria-label', light.title);
  }
}
const light = $('#light'),
  lights = new Map(),
  presets = new Map();
const lightNames = ['Luz automática', 'Luz à esquerda', 'Luz ao centro', 'Luz à direita', 'Luz personalizada'];
const positionOf = (i) => (lights.has(i) ? presets.get(i) || 4 : 0);
let frameLight = null,
  framePlayer = -1,
  drag = null,
  before = null,
  spaceHeld = false;

function draw(now) {
  if (!ready) return;
  const dt = clamp((now - frameAt) / 1000);
  frameAt = now;
  const fixed = !held && lights.get(selected);
  const intro = now - openedAt < 1450 && !quiet && !fixed;
  if (!held && !quiet && now >= settleAt && settleAt > 0) {
    if (energy > 0.09) hitAt = now;
    dir = 0;
    settleAt = -1;
  }
  if (intro && now - openedAt > 690 && hitAt < openedAt) hitAt = openedAt + 690;
  if (!held && !quiet && settleAt < 0) energy *= Math.exp(-dt * 8.6);
  if (held && !quiet) energy += (1 - energy) * (1 - Math.exp(-dt * 9.5));
  actualDir += (dir - actualDir) * (1 - Math.exp(-dt * 9));
  const punch = quiet ? 0 : Math.pow(1 - clamp((now - hitAt) / 720), 2);
  const e = max(energy, intro ? 0.94 * (1 - smooth((now - openedAt - 290) / 550)) : 0);
  const progress = quiet ? 1 : clamp((now - changeAt) / 490);
  framePlayer = selected;
  frameLight = fixed || [quiet ? 1.14 : now * 0.001, e, punch, actualDir];
  composite(ctx, W, H, selected, previous, progress, ...frameLight, false, old);
  if (progress >= 1) old = null;
  if (
    !quiet &&
    (progress < 1 || (!fixed && (intro || e > 0.003 || punch > 0 || held || Math.abs(dir - actualDir) > 0.005)))
  )
    wake();
}
function wake() {
  if (ready && !wakeId && !document.hidden)
    wakeId = requestAnimationFrame((t) => {
      wakeId = 0;
      draw(t);
    });
}

const motionKey = 'shush:quiet-motion',
  heroKey = 'shush:study:hero';
function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function storeChoice(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
}
let preference = read(motionKey);
function preferredMotion() {
  return preference === '1' || (preference !== '0' && motion.matches);
}
quiet = preferredMotion();
function onMotion(q) {
  cancelGesture();
  quiet = q;
  energy = actualDir = dir = 0;
  settleAt = -1;
  hitAt = -10000;
  openedAt = -2000;
  changeAt = -1000;
  ui();
  wake();
}
motion.addEventListener('change', () => onMotion(preferredMotion()));
addEventListener('storage', (e) => {
  if (e.key !== motionKey && e.key !== null) return;
  preference = read(motionKey);
  onMotion(preferredMotion());
});
toggle.onclick = () => {
  const next = !quiet;
  preference = next === motion.matches ? null : next ? '1' : '0';
  storeChoice(motionKey, preference);
  onMotion(next);
  say((next ? 'Movimento reduzido' : 'Movimento ativo') + (preference === null ? ' · Sistema' : ''));
};

function select(i) {
  if (!ready) return;
  cancelGesture();
  if (i !== 7) storeChoice(heroKey, people[i].name);
  if (i === selected) {
    if (i !== 7) press();
    return;
  }
  if (!quiet) {
    old = canvas(screenCanvas.width, screenCanvas.height);
    old.getContext('2d').drawImage(screenCanvas, 0, 0);
  }
  if (i === 7) cache = fx = null;
  else teamFrame = null;
  previous = selected;
  selected = i;
  if (i !== 7) last = i;
  changeAt = performance.now();
  openedAt = -2000;
  hitAt = -10000;
  energy = quiet ? 0 : 0.74;
  settleAt = changeAt + 280;
  dir = actualDir = 0;
  ui();
  wake();
}
function setLight(params, pos = 0) {
  if (params) lights.set(selected, params);
  else lights.delete(selected);
  if (pos) presets.set(selected, pos);
  else presets.delete(selected);
  energy = params ? params[1] : 0;
  dir = actualDir = 0;
  settleAt = -1;
  openedAt = -2000;
  hitAt = -10000;
  ui();
  wake();
}
if (light)
  light.onclick = () => {
    if (!ready || selected === 7) return;
    cancelGesture();
    const pos = ((presets.get(selected) || 0) + 1) % 4;
    setLight(pos ? [1.33 + (pos - 2) * 0.75, 0.85, 0.08, (pos - 2) * 0.86] : null, pos);
    say(lightNames[pos]);
  };
function press() {
  if (quiet) {
    setLight([1.14, (lights.get(selected)?.[1] || 0) > 0.5 ? 0 : 1, 0, 0]);
    return;
  }
  if (lights.has(selected)) setLight(null);
  energy = max(0.88, energy);
  settleAt = performance.now() + 360;
  wake();
}
all.onclick = () => select(selected === 7 ? last : 7);
for (let i = 0; i < 7; i++) {
  const p = people[i],
    b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('aria-label', p.name + ', camisola ' + p.n);
  b.innerHTML =
    '<img alt="" draggable="false" src="' + p.photo + '"><span><small>' + p.n + '</small>' + p.name + '</span>';
  b.onclick = () => select(i);
  picker.appendChild(b);
}

function up() {
  held = false;
  drag = before = null;
  spaceHeld = false;
  if (!quiet) {
    settleAt = performance.now();
    wake();
  }
}
function cancelGesture() {
  const target = drag?.target,
    id = drag?.id;
  if (held || drag) up();
  before = null;
  if (target?.hasPointerCapture(id)) target.releasePointerCapture(id);
}
function startGesture(e) {
  if (!ready || drag || held || e.button !== 0 || !e.isPrimary) return;
  const target = e.currentTarget;
  if (target === hold && (selected === 7 || quiet)) return;
  target.setPointerCapture(e.pointerId);
  drag = { target, id: e.pointerId, x: e.offsetX, y: e.offsetY, at: performance.now() };
  before = null;
  if (selected !== 7 && !quiet) {
    held = true;
    dir = target === hold ? 0 : clamp(e.offsetX / W) * 2 - 1;
    energy = max(energy, 0.31);
    wake();
  }
}
for (const el of [hold, screenCanvas]) {
  el.onpointerdown = startGesture;
  el.onlostpointercapture = el.onpointercancel = (e) => {
    if (drag?.id === e.pointerId) cancelGesture();
  };
}
screenCanvas.addEventListener('pointermove', (e) => {
  if (!ready || quiet || !e.isPrimary || spaceHeld) return;
  if (drag ? drag.id !== e.pointerId : e.pointerType !== 'mouse' || lights.has(selected)) return;
  const now = performance.now();
  if (drag && selected !== 7) dir = clamp(e.offsetX / W) * 2 - 1;
  if (before) {
    const v = Math.hypot(e.offsetX - before[0], e.offsetY - before[1]) / max(9, now - before[2]);
    if (v > 0.012) {
      dir = clamp(e.offsetX / W) * 2 - 1;
      energy = max(energy, clamp(0.05 + 0.56 * v));
      settleAt = now + 122;
      wake();
    }
  }
  before = [e.offsetX, e.offsetY, now];
});
screenCanvas.onpointerleave = () => {
  before = null;
};
screenCanvas.onpointerup = (e) => {
  if (drag?.id !== e.pointerId || !e.isPrimary) return;
  const { x: x0, y: y0, at } = drag,
    x = e.offsetX,
    y = e.offsetY,
    dx = x - x0,
    dy = y - y0;
  const swipe = Math.abs(dx) > max(38, W * 0.08) && Math.abs(dx) > Math.abs(dy) * 1.5;
  const capture =
    held && framePlayer === selected && frameAt >= at && energy > 0.59 && performance.now() - at > 55;
  up();
  if (swipe) {
    select((last + (dx < 0 ? 1 : 6)) % 7);
    return;
  }
  if (x < 0 || x > W || y < 0 || y > H) return;
  if (selected === 7) {
    const i = cells(W, H).findIndex(
      ([a, b, w, h]) => min(x, x0) > a && max(x, x0) < a + w && min(y, y0) > b && max(y, y0) < b + h,
    );
    if (i >= 0) select(i);
  } else if (capture) {
    setLight(frameLight);
    say('Luz fixada no cartaz');
  } else press();
};
hold.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  up();
  if (lights.has(selected)) setLight(null);
  if (energy < 0.47) press();
};
hold.onclick = (e) => {
  if (selected === 7) select(last);
  else if (quiet || e.detail === 0) press();
};

addEventListener('keydown', (e) => {
  if (!ready || e.defaultPrevented || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
  const inPicker = picker.contains(e.target);
  if (
    !inPicker &&
    e.target !== document.body &&
    e.target !== screenCanvas &&
    ![all, hold, light, toggle, save].includes(e.target)
  )
    return;
  if (e.key === 'Escape') {
    if (held || drag) cancelGesture();
    else if (selected === 7) select(last);
    return;
  }
  let next;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') next = (last + (e.key === 'ArrowRight' ? 1 : 6)) % 7;
  else if (inPicker && /^[1-7]$/.test(e.key)) next = +e.key - 1;
  else if (inPicker && e.key === 'Home') next = 0;
  else if (inPicker && e.key === 'End') next = 6;
  if (next !== undefined) {
    e.preventDefault();
    if (next !== selected) select(next);
    if (inPicker) picker.children[next].focus({ preventScroll: true });
  } else if (e.code === 'Space' && selected !== 7 && (e.target === document.body || e.target === hold)) {
    e.preventDefault();
    if (e.repeat || drag) return;
    if (quiet) press();
    else {
      if (lights.has(selected)) setLight(null);
      held = spaceHeld = true;
      dir = 0;
      wake();
    }
  }
});
addEventListener('keyup', (e) => {
  if (e.code === 'Space' && spaceHeld) {
    e.preventDefault();
    up();
  }
});
addEventListener('blur', cancelGesture);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(wakeId);
    wakeId = 0;
    cancelGesture();
  } else wake();
});

let notice;
function say(s) {
  let box = $('#status');
  box.textContent = s;
  box.classList.add('show');
  clearTimeout(notice);
  notice = setTimeout(() => box.classList.remove('show'), 2300);
}
save.onclick = async () => {
  if (!ready || save.hasAttribute('aria-busy')) return;
  const id = selected,
    name = id === 7 ? 'Os-sete' : people[id].name;
  const params = lights.get(id) || (framePlayer === id ? frameLight : [1.14, 0, 0, 0]);
  save.setAttribute('aria-busy', 'true');
  try {
    const poster = canvas(1080, 1350);
    scene(poster.getContext('2d'), 1080, 1350, id, ...params, true);
    const blob = await new Promise((resolve) => poster.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG');
    const link = document.createElement('a'),
      url = URL.createObjectURL(blob);
    link.download = 'SHUSH-' + name + '.png';
    link.href = url;
    document.body.append(link);
    try {
      link.click();
    } finally {
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 40000);
    }
    say('Cartaz preparado · ' + (id === 7 ? 'Os sete' : name) + ' · 1080 × 1350');
  } catch {
    say('Não foi possível gerar o cartaz. Tenta novamente.');
  } finally {
    save.removeAttribute('aria-busy');
  }
};
async function init() {
  $('#prepare').textContent = 'A preparar os retratos…';
  try {
    await Promise.all([
      logo.decode(),
      silk.decode(),
      ...people.map(load),
      ...['800 64px Manrope', 'italic 400 64px Hearth', '500 14px Plex'].map((s) =>
        document.fonts.load(s).catch(() => {}),
      ),
    ]);
    const query = new URLSearchParams(location.search);
    const requested = (query.get('jogador') || query.get('player') || '').trim().toLowerCase();
    const linked = people.findIndex(
      (p) => requested && (p.name.toLowerCase() === requested || p.id?.toLowerCase() === requested),
    );
    const saved = read(heroKey);
    const chosen = linked >= 0 ? linked : people.findIndex((p) => p.name === saved);
    if (chosen >= 0) selected = last = chosen;
    ready = true;
    openedAt = performance.now();
    resize();
    if (linked < 0 && chosen >= 0 && !quiet) {
      previous = 7;
      changeAt = openedAt + 180;
      draw(openedAt);
    }
    new ResizeObserver(() => {
      if (W !== stage.clientWidth || H !== stage.clientHeight) {
        cancelGesture();
        resize();
      }
    }).observe(stage);
    $('main').dataset.ready = 'true';
  } catch (e) {
    ready = false;
    console.error(e);
    $('#prepare').textContent =
      'Não foi possível carregar os retratos. Volta a tentar ou abre a página noutro navegador.';
    $('#retry').href = location.href;
    $('#retry').hidden = false;
  }
}
init();
