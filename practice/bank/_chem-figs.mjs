// Gambar untuk soal kimia.
import { fig, kit } from './_figures.mjs';
const { T, L, wrap, INK, MUTE, C } = kit;
const curve = (d, c, dash) => `<path d='${d}' stroke='${c}' stroke-width='2.5' fill='none'${dash ? " stroke-dasharray='6 4'" : ''}/>`;
const dot = (x, y, s, dx = 0, dy = -10) => `<circle cx='${x}' cy='${y}' r='4.5' fill='${INK}' stroke='#fff' stroke-width='1.5'/>` + T(x + dx, y + dy, s, { a: 'middle', b: 1 });
const head = (x, y, c) => `<path d='M${x} ${y}l-5 -9h10z' fill='${c}'/>`;

fig('chemgpt', 'diagram P–T air dan larutan', wrap(400, 300,
  L(50, 20, 50, 250, INK, 1.5) + L(50, 250, 385, 250, INK, 1.5) + T(217, 275, 'Suhu', { a: 'middle' }) + T(18, 135, 'Tekanan', { a: 'middle', r: 1 }) +
  L(50, 80, 385, 80, MUTE, 1.5, '4 4') + T(56, 73, '1 atm', { s: 13 }) +
  curve('M70 238Q130 225 165 195', C[0]) + curve('M165 195L152 45', C[0]) + curve('M165 195Q255 165 300 80T316 40', C[0]) +
  curve('M133 215L118 45', C[1], 1) + curve('M133 215Q285 185 338 80T354 45', C[1], 1) +
  dot(121, 80, 'P', -12) + dot(155, 80, 'Q', 13) + dot(300, 80, 'R', -13) + dot(338, 80, 'S', -13) + dot(165, 195, 'T', 14, -6) +
  L(215, 232, 239, 232, C[0], 2.5) + T(245, 236, 'air murni', { s: 13 }) + L(305, 232, 329, 232, C[1], 2.5, '6 4') + T(335, 236, 'larutan', { s: 13 })));

fig('chemghess', 'diagram tingkat energi tiga perubahan entalpi', wrap(330, 230,
  L(28, 215, 28, 25, INK, 1.5) + `<path d='M28 16l-5 9h10z'/>` + T(14, 120, 'Energi', { a: 'middle', r: 1 }) +
  L(50, 40, 310, 40, INK, 2) + T(180, 32, 'X + Y', { a: 'middle' }) + L(180, 110, 310, 110, INK, 2) + T(300, 103, 'Z', { a: 'middle' }) + L(50, 200, 310, 200, INK, 2) + T(180, 218, 'W', { a: 'middle' }) +
  L(100, 40, 100, 192, C[0], 2.5) + head(100, 200, C[0]) + T(110, 125, 'ΔH₁') + L(230, 40, 230, 102, C[1], 2.5) + head(230, 110, C[1]) + T(240, 80, 'ΔH₂') + L(230, 110, 230, 192, C[1], 2.5) + head(230, 200, C[1]) + T(240, 160, 'ΔH₃')));

const mini = d => wrap(170, 140, L(34, 12, 34, 112, INK, 1.5) + L(34, 112, 160, 112, INK, 1.5) + T(97, 131, 'Konsentrasi', { a: 'middle', s: 12 }) + T(16, 62, 'Laju', { a: 'middle', r: 1, s: 12 }) + curve(d, C[0]));
fig('chemgordn', 'garis mendatar', mini('M34 60H150'));
fig('chemgords', 'garis lurus naik dari titik nol', mini('M34 112L150 25'));
fig('chemgordd', 'kurva melengkung ke atas', mini('M34 112Q92 112 150 22'));
fig('chemgordt', 'garis lurus menurun', mini('M34 25L150 100'));
