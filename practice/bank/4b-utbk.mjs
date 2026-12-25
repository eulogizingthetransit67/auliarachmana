// UTBK-SNBT and TKA English: its own subject. The questions live in _eng-more3.mjs.
import { utbk, passages } from './_eng-more3.mjs';
const pick = (...ids) => ids.map(i => utbk.lessons.find(l => l.id === i));
export default { id: 'utbk', name: 'UTBK-SNBT and TKA English', lang: 'en', note: 'Grade 12 and gap year; five options, as in the real test', topics: [
  { id: 'reading', name: 'Reading', lessons: pick('main', 'purpose', 'pair', 'data', 'thread') },
  { id: 'fill', name: 'Fill in the blanks', lessons: pick('cloze') },
], passages };
