// Small helpers for writing questions.
//   Q(skill, question, [RIGHT ANSWER FIRST, wrong, wrong, ...], explanation, extra)
//     a wrong option can be ["text", "why a student might pick this"]
//   N(skill, question, number, explanation, {tol})   typed number
//   T(skill, question, ["accepted", "answers"], explanation)   typed words
//   E(skill, question, {min, model}, extra)          essay, marked by the teacher
// Options are shuffled at build time, so always write the right one first.
// extra: p (passage id), d (difficulty 1-3), fixed (keep option order), v (number the build checks), fam (near-identical variants)
export const r = String.raw;
export const Q = (s, q, o, x, e = {}) => ({ t: 'mcq', s, q, o, x, ...e });
export const N = (s, q, n, x, e = {}) => ({ t: 'short', s, q, n, x, ...e });
export const T = (s, q, a, x, e = {}) => ({ t: 'short', s, q, a, x, ...e });
export const E = (s, q, e = {}) => ({ t: 'essay', s, q, x: '', ...e });
let famNo = 0;
export const vary = (list, fn) => { const fam = 'f' + ++famNo; return list.map((p, i) => ({ ...fn(...p, i), fam })); };
const trim = (n, d) => String(+n.toFixed(d));
export const round = (n, sig = 3) => +n.toPrecision(sig);
export const id = (n, d = 4) => trim(n, d).replace('.', '{,}');       // Indonesian decimal comma, inside $...$
export const en = (n, d = 4) => trim(n, d);
export const sci = (n, sig = 2) => { let [m, e] = n.toExponential(sig - 1).split('e'); m = String(+m).replace('.', '{,}'); return (m === '1' ? '' : m + r` \times `) + `10^{${+e}}`; };
