// Draws graphs and geometry figures for questions. Everything is computed from numbers, so a figure always matches its question.
//   fig('satg01', 'short description for screen readers and logs', plot({...}))  returns the code that shows the figure.
// Ids start with "satg", "chemg" or "ieltsg", so they can never clash with pictures that the teacher uploads (those are made of 0-9 and a-f).
export const FIGS = {};
export function fig(id, alt, svg) { if (FIGS[id]) throw new Error('Figure used twice: ' + id); if (!/^(satg|chemg|ieltsg)[a-z0-9]+$/.test(id) || /[|\]]/.test(alt)) throw new Error('Bad figure id or description: ' + id); FIGS[id] = svg; return `[[pic:${id}|${alt}]]`; }

const INK = '#22304f', MUTE = '#5a6680', GRID = '#dfe4ee', C = ['#2a78d6', '#eb6834'], TINT = '#cfe0f7';
const n1 = v => String(+v.toFixed(1)), num = v => { const s = String(+v.toFixed(4)); return (v < 0 ? '−' + s.slice(1) : s).replace(/\B(?=(\d{3})+(?!\d)(?!.*\.))/g, ','); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;');
const T = (x, y, s, o = {}) => `<text x='${n1(x)}' y='${n1(y)}'${o.a ? ` text-anchor='${o.a}'` : ''}${o.i ? " font-style='italic' font-family='Georgia,serif'" : ''}${o.b ? " font-weight='700'" : ''}${o.s ? ` font-size='${o.s}'` : ''}${o.c ? ` fill='${o.c}'` : ''}${o.halo ? " stroke='#fff' stroke-width='4' stroke-linejoin='round' paint-order='stroke'" : ''}${o.r ? ` transform='rotate(-90 ${n1(x)} ${n1(y)})'` : ''}>${esc(s)}</text>`;
const L = (x1, y1, x2, y2, c = INK, w = 1, d = '') => `<path d='M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}' stroke='${c}' stroke-width='${w}' fill='none'${d ? ` stroke-dasharray='${d}'` : ''}/>`;
const axis = (x, y, s, up) => s.length === 1 ? T(x, y, s, { a: 'middle', i: 1, s: 16 }) : T(x, y, s, { a: 'middle', r: up });
const wrap = (w, h, body) => `<svg xmlns='http://www.w3.org/2000/svg' width='${Math.round(w)}' height='${Math.round(h)}' viewBox='0 0 ${Math.round(w)} ${Math.round(h)}' font-family='Arial,Helvetica,sans-serif' font-size='14' fill='${INK}'><rect width='100%' height='100%' fill='#fff'/>${body}</svg>`;
const range = ([a, b, s]) => { const o = []; for (let i = 0; a + i * s <= b + 1e-9; i++) o.push(+(a + i * s).toFixed(6)); return o; };
// a legend: squares for bars, short line samples (solid with a dot, dashed with a square) for lines; long names go under each other
const lw = s => s.length * 7.2 + 50, stack = (names, w) => names.reduce((n, s) => n + lw(s), 0) > w + 20;
const legH = (names, w) => names.length < 2 ? 0 : stack(names, w) ? names.length * 20 + 6 : 26;
const legend = (names, x, y, line, w) => { let out = '', at = x; const st = stack(names, w); names.forEach((s, i) => { const Y = st ? y + i * 20 : y, X = st ? x : at; out += line ? L(X, Y - 5, X + 24, Y - 5, C[i], 2.5, i ? '6 4' : '') + (i ? `<rect x='${n1(X + 8)}' y='${n1(Y - 9)}' width='8' height='8' fill='${C[i]}'/>` : `<circle cx='${n1(X + 12)}' cy='${n1(Y - 5)}' r='4' fill='${C[i]}'/>`) : `<rect x='${n1(X)}' y='${n1(Y - 11)}' width='13' height='13' rx='2' fill='${C[i]}'/>`; out += T(X + (line ? 30 : 19), Y, s, { s: 13 }); at += lw(s); }); return out; };

// The xy-plane. x and y are [min, max]. fns: {f, from, to, dash}. shade: {f, side: 'above' | 'below'} or a list (the overlap is shaded).
export function plane({ x, y, fns = [], pts = [], shade, circle, unit = 24, every = 2, small }) {
  const p = 22, W = (x[1] - x[0]) * unit + p * 2, H = (y[1] - y[0]) * unit + p * 2, X = v => p + (v - x[0]) * unit, Y = v => p + (y[1] - v) * unit;
  let b = `<defs><clipPath id='c'><rect x='${p}' y='${p}' width='${W - 2 * p}' height='${H - 2 * p}'/></clipPath></defs>`;
  if (shade) { const S = [].concat(shade), N = 120, top = [], bot = []; for (let i = 0; i <= N; i++) { const v = x[0] + (x[1] - x[0]) * i / N; let lo = y[0], hi = y[1]; S.forEach(s => { if (s.side === 'above') lo = Math.max(lo, s.f(v)); else hi = Math.min(hi, s.f(v)); }); if (hi > lo) { top.push([v, hi]); bot.unshift([v, lo]); } } b += `<path d='M${[...top, ...bot].map(q => n1(X(q[0])) + ' ' + n1(Y(q[1]))).join('L')}Z' fill='${TINT}'/>`; }
  let g = ''; for (let v = x[0]; v <= x[1]; v++) g += `M${X(v)} ${Y(y[0])}V${Y(y[1])}`; for (let v = y[0]; v <= y[1]; v++) g += `M${X(x[0])} ${Y(v)}H${X(x[1])}`;
  b += `<path d='${g}' stroke='${shade ? '#c3cddf' : GRID}' fill='none'/>`;
  b += L(X(x[0]) - 8, Y(0), X(x[1]) + 10, Y(0), INK, 1.5) + L(X(0), Y(y[0]) + 8, X(0), Y(y[1]) - 10, INK, 1.5) + `<path d='M${X(x[1]) + 16} ${Y(0)}l-8 -4v8zM${X(0)} ${Y(y[1]) - 16}l-4 8h8z'/>`;
  if (!small) { for (let v = Math.ceil(x[0] / every) * every; v <= x[1]; v += every) if (v) b += T(X(v), Y(0) + 16, num(v), { a: 'middle', s: 12, halo: 1 }); for (let v = Math.ceil(y[0] / every) * every; v <= y[1]; v += every) if (v) b += T(X(0) - 7, Y(v) + 4, num(v), { a: 'end', s: 12, halo: 1 }); b += T(X(0) - 6, Y(0) + 15, 'O', { a: 'end', i: 1, s: 13, halo: 1 }); }
  else b += [2, -2].map(v => T(X(v), Y(0) + 15, num(v), { a: 'middle', s: 12, halo: 1 }) + T(X(0) - 6, Y(v) + 4, num(v), { a: 'end', s: 12, halo: 1 })).join('');
  for (const f of fns) { const a = f.from ?? x[0], z = f.to ?? x[1], N = f.curve ? 72 : 1, q = []; for (let i = 0; i <= N; i++) { const v = a + (z - a) * i / N, w = f.f(v); if (N === 1 || (w > y[0] - 6 && w < y[1] + 6)) q.push(n1(X(v)) + ' ' + n1(Y(w))); } b += `<path d='M${q.join('L')}' clip-path='url(#c)' stroke='${C[f.c || 0]}' stroke-width='2.5' fill='none' stroke-linejoin='round'${f.dash ? " stroke-dasharray='7 5'" : ''}/>`; if (f.name) b += T(X(f.at[0]), Y(f.at[1]), f.name, { i: 1, halo: 1, s: 16 }); }
  if (circle) b += `<circle cx='${X(circle[0])}' cy='${Y(circle[1])}' r='${circle[2] * unit}' fill='none' stroke='${C[0]}' stroke-width='2.5'/>`;
  b += T(X(x[1]) + 10, Y(0) - 9, 'x', { a: 'middle', i: 1, s: 16 }) + T(X(0) + 10, Y(y[1]) - 7, 'y', { i: 1, s: 16 });
  for (const q of pts) b += `<circle cx='${X(q[0])}' cy='${Y(q[1])}' r='4.5' fill='${INK}' stroke='#fff' stroke-width='1.5'/>` + (q[2] ? T(X(q[0]) + (q[3] ?? 9), Y(q[1]) + (q[4] ?? -8), q[2], { s: 13, halo: 1 }) : '');
  return wrap(W, H, b);
}

// A chart with a title for each axis. x and y are [min, max, step].
// series: {name, pts, line} for line graphs; dots for scatterplots; fit: a function; mark: {x, text} for a labelled vertical line.
export function chart({ x, y, xl, yl, title, series = [], dots, fit, mark, xfmt = num, w = 310, h = 220, curve }) {
  const l = 58, names = series.map(s => s.name), top = title ? 28 : 12, t = top + legH(names, w), W = w + l + 20, H = h + t + 52, X = v => l + (v - x[0]) / (x[1] - x[0]) * w, Y = v => t + (y[1] - v) / (y[1] - y[0]) * h;
  let b = title ? T(l, 17, title, { b: 1 }) : ''; if (names.length > 1) b += legend(names, l, top + 8, true, w);
  range(y).forEach(v => { b += L(l, Y(v), l + w, Y(v), v === y[0] ? INK : GRID) + T(l - 8, Y(v) + 4, num(v), { a: 'end', s: 13 }); });
  range(x).forEach(v => { b += (dots || !series.length ? L(X(v), t, X(v), t + h, v === x[0] ? INK : GRID) : L(X(v), t + h, X(v), t + h + 5, MUTE)) + T(X(v), t + h + 19, xfmt(v), { a: 'middle', s: 13 }); });
  b += axis(l + w / 2, H - 8, xl) + axis(15, t + h / 2, yl, 1);
  if (mark) b += L(X(mark.x), t, X(mark.x), t + h, MUTE, 1.5, '4 4') + T(X(mark.x) + 7, t + 14, mark.text, { s: 13, halo: 1 });
  if (fit) { const N = curve ? 60 : 1, q = []; for (let i = 0; i <= N; i++) { const v = x[0] + (x[1] - x[0]) * i / N; q.push([v, fit(v)]); } let [a, z] = [q[0], q[q.length - 1]]; if (!curve) { const m = (z[1] - a[1]) / (z[0] - a[0]); [a, z].forEach(e => { const c = Math.min(y[1], Math.max(y[0], e[1])); if (c !== e[1]) { e[0] += (c - e[1]) / m; e[1] = c; } }); } b += `<path d='M${q.map(e => n1(X(e[0])) + ' ' + n1(Y(e[1]))).join('L')}' stroke='${C[0]}' stroke-width='2' fill='none'/>`; }
  series.forEach((s, i) => { b += `<path d='M${s.pts.map(e => n1(X(e[0])) + ' ' + n1(Y(e[1]))).join('L')}' stroke='${C[i]}' stroke-width='2.5' fill='none' stroke-linejoin='round'${i ? " stroke-dasharray='6 4'" : ''}/>`; s.pts.forEach(e => { b += i ? `<rect x='${n1(X(e[0]) - 4.5)}' y='${n1(Y(e[1]) - 4.5)}' width='9' height='9' fill='${C[i]}' stroke='#fff' stroke-width='1.5'/>` : `<circle cx='${n1(X(e[0]))}' cy='${n1(Y(e[1]))}' r='5' fill='${C[i]}' stroke='#fff' stroke-width='1.5'/>`; }); });
  (dots || []).forEach(e => { b += `<circle cx='${n1(X(e[0]))}' cy='${n1(Y(e[1]))}' r='4.5' fill='${INK}' stroke='#fff' stroke-width='1.5'/>`; });
  return wrap(W, H, b);
}

// Bars, one or two per category. hist: true draws a histogram, where cats are the edges of the bars.
export function bars({ cats, series, y, xl, yl, title, hist, w = 310, h = 215 }) {
  const two = series.length > 1, names = series.map(s => s.name), l = 58, top = title ? 28 : 12, t = top + legH(names, w), W = w + l + 20, H = h + t + (xl ? 52 : 32), Y = v => t + (y[1] - v) / (y[1] - y[0]) * h, k = hist ? cats.length - 1 : cats.length, slot = w / k;
  let b = title ? T(l, 17, title, { b: 1 }) : ''; if (two) b += legend(names, l, top + 8, false, w);
  range(y).forEach(v => { b += L(l, Y(v), l + w, Y(v), GRID) + T(l - 8, Y(v) + 4, num(v), { a: 'end', s: 13 }); });
  const bw = hist ? slot - 2 : Math.min(two ? 38 : 54, slot * (two ? .36 : .6));
  series.forEach((s, i) => s.vals.forEach((v, j) => { const x = l + slot * j + (slot - bw * series.length - (two ? 2 : 0)) / 2 + i * (bw + 2), hh = Y(y[0]) - Y(v), R = hist ? 0 : Math.min(4, hh); if (v > 0) b += `<path d='M${n1(x)} ${n1(Y(y[0]))}v${n1(-hh + R)}q0 ${-R} ${R} ${-R}h${n1(bw - 2 * R)}q${R} 0 ${R} ${R}v${n1(hh - R)}z' fill='${C[i]}'/>`; }));
  b += L(l, Y(y[0]), l + w, Y(y[0]), INK, 1.5); cats.forEach((c, j) => { b += T(l + slot * (hist ? j : j + .5), t + h + 19, c, { a: 'middle', s: 13 }); });
  if (xl) b += axis(l + w / 2, H - 8, xl); if (yl) b += axis(15, t + h / 2, yl, 1);
  return wrap(W, H, b);
}
// rows: {name, from, counts}
export function dotplots(rows, xl) {
  const w = 340, top = 12; let y = top, b = '';
  rows.forEach(r => { const m = Math.max(...r.counts), step = w / r.counts.length; if (r.name) { b += T(30, y + 14, r.name, { b: 1 }); y += 22; } const base = y + m * 17 + 8; r.counts.forEach((c, i) => { for (let k = 0; k < c; k++) b += `<circle cx='${n1(30 + step * (i + .5))}' cy='${n1(base - 12 - k * 17)}' r='6.5' fill='${C[0]}'/>`; b += L(30 + step * (i + .5), base, 30 + step * (i + .5), base + 5) + T(30 + step * (i + .5), base + 20, num(r.from + i), { a: 'middle', s: 13 }); }); b += L(30, base, 30 + w, base, INK, 1.5) + T(30 + w / 2, base + 41, xl, { a: 'middle' }); y = base + 58; });
  return wrap(w + 60, y - 6, b);
}
// rows: {name, five: [min, q1, median, q3, max]}
export function boxplots(rows, x, xl) {
  const l = 78, w = 360, X = v => l + (v - x[0]) / (x[1] - x[0]) * w, h = rows.length * 58 + 10; let b = range(x).map(v => L(X(v), 6, X(v), h, GRID) + T(X(v), h + 18, num(v), { a: 'middle', s: 13 })).join('') + L(l, h, l + w, h, INK, 1.5);
  rows.forEach((r, i) => { const [a, q, m, u, z] = r.five.map(X), y = 34 + i * 58; b += T(l - 12, y + 5, r.name, { a: 'end' }) + L(a, y, q, y, INK, 1.5) + L(u, y, z, y, INK, 1.5) + L(a, y - 8, a, y + 8, INK, 1.5) + L(z, y - 8, z, y + 8, INK, 1.5) + `<rect x='${n1(q)}' y='${y - 16}' width='${n1(u - q)}' height='32' fill='${TINT}' stroke='${INK}' stroke-width='1.5'/>` + L(m, y - 16, m, y + 16, INK, 3); });
  return wrap(l + w + 24, h + 48, b + T(l + w / 2, h + 40, xl, { a: 'middle' }));
}

// Geometry: a list of parts in pixels.
export const G = {
  poly: (p, fill = 'none') => `<path d='M${p.map(q => q.map(n1).join(' ')).join('L')}Z' fill='${fill}' stroke='${INK}' stroke-width='2' stroke-linejoin='round'/>`,
  line: (a, b, d) => L(...a, ...b, INK, 2, d), text: (x, y, s, o) => T(x, y, s, { a: 'middle', s: 15, ...o }), name: (x, y, s) => T(x, y, s, { a: 'middle', i: 1, s: 17 }),
  dot: (x, y) => `<circle cx='${n1(x)}' cy='${n1(y)}' r='3.5'/>`, circle: (x, y, r) => `<circle cx='${x}' cy='${y}' r='${r}' fill='none' stroke='${INK}' stroke-width='2'/>`,
  // the square that marks a right angle at p, between the directions of a and b
  right: (p, a, b, s = 13) => { const u = q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / d * s, (q[1] - p[1]) / d * s]; }, [i, j] = [u(a), u(b)]; return `<path d='M${n1(p[0] + i[0])} ${n1(p[1] + i[1])}l${n1(j[0])} ${n1(j[1])}L${n1(p[0] + j[0])} ${n1(p[1] + j[1])}' fill='none' stroke='${INK}' stroke-width='1.5'/>`; },
  // an angle arc at p from the direction of a to the direction of b (the smaller way round), with a label
  angle: (p, a, b, s = 24, label = '', far = 20) => { let t = Math.atan2(a[1] - p[1], a[0] - p[0]), v = Math.atan2(b[1] - p[1], b[0] - p[0]), d = v - t; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const e = t + d / 2; return `<path d='M${n1(p[0] + s * Math.cos(t))} ${n1(p[1] + s * Math.sin(t))}A${s} ${s} 0 0 ${d > 0 ? 1 : 0} ${n1(p[0] + s * Math.cos(t + d))} ${n1(p[1] + s * Math.sin(t + d))}' fill='none' stroke='${INK}' stroke-width='1.5'/>` + (label ? T(p[0] + (s + far) * Math.cos(e), p[1] + (s + far) * Math.sin(e) + 5, label, { a: 'middle', s: 15 }) : ''); },
};
export const geo = (w, h, parts, note = true) => wrap(w, h + (note ? 22 : 0), parts.join('') + (note ? T(8, h + 14, 'Note: Figure not drawn to scale.', { s: 12, c: MUTE }) : ''));

// Building blocks for one-off drawings.
export const kit = { T, L, wrap, INK, MUTE, GRID, C };
