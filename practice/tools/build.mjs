// node tools/build.mjs   Checks every question, then writes dist/PracticeAmannzingly.gs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import katexPkg from '../site/vendor/katex/katex.min.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const katex = katexPkg; globalThis.katex = katex; (0, eval)(fs.readFileSync(path.join(root, 'site/vendor/katex/mhchem.min.js'), 'utf8'));
import { FIGS } from '../bank/_figures.mjs';
const errs = [];
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const shuffled = (n, seed) => { const a = [...Array(n).keys()]; let s = seed || 1; for (let i = n - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = (s >>> 12) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function parseNum(s) { s = String(s).replace(/\$|\\,|\s/g, '').replace(/\{,\}/g, '.').replace(/−/g, '-').replace(/,/g, '.'); const m = s.match(/^\\?-?\d+(\.\d+)?/); return m ? parseFloat(m[0].replace('\\', '')) : NaN; }
const checkMath = (txt, where) => { const t = String(txt).replace(/\\\$/g, ''); const parts = t.split('$'); if (parts.length % 2 === 0) errs.push(where + ': unbalanced $ in ' + txt); parts.forEach((p, i) => { if (i % 2) try { katex.renderToString(p, { throwOnError: true, strict: false }); } catch (e) { errs.push(where + ': ' + e.message + ' :: ' + p); } }); };
export async function build() {
  const bank = { subjects: [], passages: {}, q: {} };
  for (const f of fs.readdirSync(path.join(root, 'bank')).filter(f => /^\d.*\.mjs$/.test(f)).sort()) {
    const S = (await import('../bank/' + f)).default; const texts = new Set();
    for (const [k, v] of Object.entries(S.passages || {})) bank.passages[S.id + '-' + k] = v;
    const subj = { id: S.id, name: S.name, lang: S.lang, note: S.note, topics: [] };
    for (const t of S.topics) { const T = { id: t.id, name: t.name, level: t.level || '', lessons: [] }; subj.topics.push(T);
      for (const l of t.lessons) { const lid = `${S.id}.${t.id}.${l.id}`; const L = { id: lid, name: l.name, skills: l.skills, q: [] }; T.lessons.push(L);
        l.q.forEach((q, i) => { const id = `${lid}.${i + 1}`; L.q.push(id); const o = { ...q, l: lid }; delete o.v;
          const w = m => errs.push(id + ': ' + m);
          if (!l.skills[q.s]) w('unknown skill ' + q.s);
          if (texts.has(q.q + (q.p || '') + JSON.stringify(q.tb || '') + JSON.stringify(q.o || ''))) w('duplicate question'); texts.add(q.q + (q.p || '') + JSON.stringify(q.tb || '') + JSON.stringify(q.o || ''));
          if (q.p) { o.p = S.id + '-' + q.p; if (!bank.passages[o.p]) w('missing passage ' + q.p); }
          if (/undefined|NaN(?!3)/.test(JSON.stringify(q))) w('undefined/NaN in text');
          checkMath(q.q, id); checkMath(q.x, id); checkMath(q.note || '', id);
          if (q.t === 'mcq') {
            const txt = q.o.map(z => Array.isArray(z) ? z[0] : z), why = { ...(q.w || {}) }; q.o.forEach((z, k) => { if (Array.isArray(z)) why[k] = z[1]; });
            txt.forEach(z => checkMath(z, id)); Object.values(why).forEach(z => checkMath(z, id));
            if (txt.length < 3) w('fewer than 3 options'); if (new Set(txt.map(z => z.replace(/\s/g, ''))).size !== txt.length) w('repeated option: ' + txt.join(' | '));
            const nums = txt.map(parseNum); if (/^\$?-?[\d{},.]*\d\$?$/.test(txt[0])) nums.forEach((n, k) => { if (k && n === nums[0] && /^\$?-?[\d{},.]*\d\$?$/.test(txt[k])) w('same value twice'); });
            if (q.v !== undefined && Math.abs(parseNum(txt[0]) - q.v) > 1e-6 * Math.max(1, Math.abs(q.v))) w(`answer ${txt[0]} but check says ${q.v}`);
            const right = q.a ?? 0, ord = q.fixed ? txt.map((_, k) => k) : shuffled(txt.length, hash(id));
            o.o = ord.map(k => txt[k]); o.a = ord.indexOf(right); o.w = {}; ord.forEach((k, pos) => { if (why[k]) o.w[pos] = why[k]; });
          }
          if (q.t === 'short') { if (q.n !== undefined) { if (!Number.isFinite(q.n)) w('bad number'); o.n = +q.n.toPrecision(8); } else if (!q.a?.length) w('no accepted answers'); }
          bank.q[id] = o; }); } }
    bank.subjects.push(subj);
  }
  const used = new Set([...JSON.stringify(bank).matchAll(/\[\[pic:([a-z0-9]+)/g)].map(m => m[1]));
  for (const id of used) if (!FIGS[id]) errs.push('missing figure ' + id);
  for (const [id, svg] of Object.entries(FIGS)) { if (!used.has(id)) errs.push('unused figure ' + id); if (/NaN|undefined|Infinity/.test(svg)) errs.push('broken figure ' + id); }
  return bank;
}
const bank = await build();
if (errs.length) { console.error(errs.join('\n')); console.error(errs.length + ' problem(s) found'); process.exit(1); }
const counts = bank.subjects.map(s => `${s.name}: ${s.topics.flatMap(t => t.lessons).reduce((n, l) => n + l.q.length, 0)} questions, ${s.topics.flatMap(t => t.lessons).length} lessons`);
const code = fs.readFileSync(path.join(root, 'backend/Code.gs'), 'utf8');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const out = code + '\n\n// ===== QUESTION BANK (made by tools/build.mjs; do not edit here) =====\nvar BANK = ' + JSON.stringify(bank).replace(/\u2028|\u2029/g, ' ') .replace(/,"(subjects|passages|q)":/g, ',\n"$1":').replace(/("[a-z0-9]+(?:\.[a-z0-9]+){3}":\{"t")/g, '\n$1') + ';\n'
  + '\n// Graphs and figures used by the questions above.\nvar FIGS = {\n' + Object.entries(FIGS).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n};\n';
fs.writeFileSync(path.join(root, 'dist/PracticeAmannzingly.gs'), out);
console.log(counts.join('\n')); console.log('Total', Object.keys(bank.q).length, 'questions;', Math.round(out.length / 1024), 'KB');
