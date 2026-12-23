/**
 * Practice Aman(n)zing.ly: marking, feedback and student logs.
 * This runs inside YOUR Google Sheet. Students never see this file.
 *
 * FIRST TIME: choose "setup" in the toolbar above, press Run, and allow access.
 * Then Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 * The step-by-step guide is in practice/SETUP.md.
 */
var APP = 'Practice Aman(n)zing.ly';

// The tabs of the spreadsheet. "n" = number column, everything else is stored as plain text.
var TABS = {
  Settings: ['key', 'value', 'note'],
  Tests: ['code', 'title', 'subjects', 'lessons', 'questions', 'groups', 'options', 'status', 'created'],
  Students: ['id', 'name', 'group', 'aliases', 'status', 'created'],
  Attempts: ['id', 'code', 'title', 'student', 'group', 'typedName', 'submitted', 'minutes', 'right', 'total', 'percent', 'band', 'goodAt', 'toImprove', 'status', 'studentId', 'detail'],
  Responses: ['attemptId', 'submitted', 'group', 'student', 'test', 'no', 'lesson', 'skill', 'question', 'answer', 'correctAnswer', 'result', 'seconds', 'questionId'],
  Questions: ['id', 'lesson', 'skill', 'question', 'correctAnswer', 'status', 'created', 'data'],
  Passages: ['id', 'subject', 'title', 'text', 'created'],
  Pictures: ['id', 'part', 'data', 'created']
};
var NUM = { minutes: 1, right: 1, total: 1, percent: 1, band: 1, no: 1, seconds: 1 };

/* ---------- Setup and menu ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu(APP).addItem('Set up / repair tabs', 'setup').addItem('Show my teacher passcode', 'showPasscode').addToUi();
}
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('SHEET_ID', ss.getId());
  Object.keys(TABS).forEach(tab_);
  if (!setting_('Teacher passcode')) {
    append_('Settings', [{ key: 'Teacher passcode', value: 'aman-' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), note: 'You type this to open the teacher page. You can change it here (use at least 10 characters).' }]);
  }
  showPasscode();
}
function showPasscode() {
  var msg = 'Your teacher passcode is: ' + setting_('Teacher passcode');
  console.log(msg);
  try { SpreadsheetApp.getUi().alert(APP, msg, SpreadsheetApp.getUi().ButtonSet.OK); } catch (e) { /* run from the script editor: see the log */ }
}

/* ---------- Web entry points ---------- */
function doGet() { return json_({ ok: true, app: APP, message: 'The practice backend is running.' }); }
function doPost(e) {
  var out;
  try { out = api_(JSON.parse(e.postData.contents)); }
  catch (err) { out = { ok: false, error: err.userMessage || 'Something went wrong. Please try again.', code: err.code || 'error', debug: err.userMessage ? undefined : String(err) }; }
  return json_(out);
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_(msg, code) { var e = new Error(msg); e.userMessage = msg; e.code = code || 'invalid'; throw e; }

var PUBLIC = { test: getTest_, submit: submit_, result: getResult_ };
var TEACHER = { login: function () { return {}; }, bank: function () { return { bank: BANK, own: true, pictures: true }; }, load: load_, createTest: createTest_, updateTest: updateTest_, attempt: teacherAttempt_, stats: stats_,
  renameStudent: rename_, mergeStudents: merge_, splitStudent: split_, setStudentStatus: studentStatus_, deleteStudent: deleteStudent_, setAttemptStatus: attemptStatus_, gradeEssay: gradeEssay_, saveQuestion: saveQuestion_, setQuestionStatus: questionStatus_, pictures: function (req) { return { pictures: pictures_((req.ids || []).slice(0, 40).map(function (i) { return '[[pic:' + i; }).join()) }; }, savePicture: savePicture_, setShortLink: shortLink_ };
var POOL = { test: 1, submit: 1, result: 1, bank: 1, createTest: 1, attempt: 1, stats: 1, gradeEssay: 1, saveQuestion: 1, setQuestionStatus: 1 };   // requests that need the question pool
var READS = { pictures: 1, login: 1, bank: 1, load: 1, attempt: 1, stats: 1 };

function api_(req) {
  var a = String(req.action || ''), out;
  if (Object.prototype.hasOwnProperty.call(PUBLIC, a)) { if (POOL[a]) addOwn_(); out = PUBLIC[a](req); }
  else if (Object.prototype.hasOwnProperty.call(TEACHER, a)) {
    var pass = setting_('Teacher passcode');
    if (!pass || String(req.key || '') !== pass) { Utilities.sleep(700); fail_('That passcode is not right.', 'auth'); }
    if (POOL[a]) addOwn_();
    out = READS[a] ? TEACHER[a](req) : locked_(function () { return TEACHER[a](req); });
  } else fail_('Unknown request.');
  out.ok = true;
  return out;
}
function locked_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) fail_('Many people are sending at once. Trying again…', 'busy');
  try { var r = fn(); SpreadsheetApp.flush(); return r; } finally { lock.releaseLock(); }
}

/* ---------- Spreadsheet helpers ---------- */
var SS_;
function ss_() {
  if (SS_) return SS_;
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) fail_('The Google Sheet is not set up yet. Run "setup" first.', 'setup');
  return (SS_ = SpreadsheetApp.openById(id));
}
// Finds a tab, and makes it first if it is not there yet.
function tab_(name) {
  var sh = ss_().getSheetByName(name) || ss_().insertSheet(name);
  if (sh.getLastRow() === 0) { sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
function rows_(tab) {
  var v = tab_(tab).getDataRange().getValues(), cols = TABS[tab], out = [];
  for (var i = 1; i < v.length; i++) {
    if (v[i][0] === '') continue;
    var o = { _row: i + 1 };
    for (var c = 0; c < cols.length; c++) o[cols[c]] = NUM[cols[c]] ? (v[i][c] === '' ? '' : Number(v[i][c])) : String(v[i][c]);
    out.push(o);
  }
  return out;
}
// Text a student typed must never turn into a spreadsheet formula.
function cell_(col, v) { if (v === undefined || v === null) return ''; if (NUM[col]) return v; v = String(v).slice(0, 49000); return /^[=+]/.test(v) ? ' ' + v : v; }
function write_(tab, row, objs) {
  if (!objs.length) return;
  var sh = ss_().getSheetByName(tab), cols = TABS[tab], need = row + objs.length - 1;
  if (need > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows() + 200);
  var rg = sh.getRange(row, 1, objs.length, cols.length);
  rg.setNumberFormats(objs.map(function () { return cols.map(function (c) { return NUM[c] ? '0.##' : '@'; }); }));
  rg.setValues(objs.map(function (o) { return cols.map(function (c) { return cell_(c, o[c]); }); }));
}
function append_(tab, objs) { write_(tab, ss_().getSheetByName(tab).getLastRow() + 1, objs); }
function save_(tab, o) { write_(tab, o._row, [o]); }
function remove_(tab, rowNumbers) { var sh = ss_().getSheetByName(tab); rowNumbers.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); }); }
function find_(list, key, val, what) { for (var i = 0; i < list.length; i++) if (list[i][key] === val) return list[i]; fail_('Could not find that ' + what + '.', 'missing'); }
function setting_(key) { var r = rows_('Settings').filter(function (x) { return x.key === key; })[0]; return r ? r.value.trim() : ''; }
function now_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'); }
function parse_(s, d) { try { return JSON.parse(s); } catch (e) { return d; } }
function has_(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

/* ---------- Names ---------- */
function clean_(s, max) { return String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 60); }
function nameKey_(s) { return clean_(s).toLowerCase().replace(/[.,'’`"_-]/g, ' ').replace(/\s+/g, ' ').trim(); }
function titleCase_(s) { return clean_(s).toLowerCase().replace(/(^|[\s.'’-])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }
// Same name + same group = same student, unless the teacher has decided otherwise.
function studentFor_(typed, group, list) {
  var key = nameKey_(typed);
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (s.status === 'active' && s.group === group && (nameKey_(s.name) === key || parse_(s.aliases, []).indexOf(key) > -1)) return s;
  }
  var n = { id: 's' + Utilities.getUuid().slice(0, 8), name: titleCase_(typed), group: group, aliases: '[]', status: 'active', created: now_() };
  append_('Students', [n]);
  return n;
}

/* ---------- Student side ---------- */
function testView_(t) {
  var o = parse_(t.options, {}), closed = t.status !== 'open' || (o.closes && new Date(o.closes).getTime() < Date.now());
  return { code: t.code, title: t.title, groups: parse_(t.groups, []), options: o, closed: !!closed };
}
function getTest_(req) {
  var t = find_(rows_('Tests'), 'code', String(req.code || '').toUpperCase().trim(), 'test. Check the link with your tutor');
  if (t.status === 'deleted') fail_('This test is no longer available.', 'missing');
  var v = testView_(t), ids = parse_(t.questions, []).filter(function (id) { return has_(BANK.q, id); });
  v.lang = langOf_(ids); v.count = ids.length;
  if (v.closed) return { test: v };
  var P = {};
  v.questions = ids.map(function (id) {
    var q = BANK.q[id]; if (q.p) P[q.p] = BANK.passages[q.p];
    return { id: id, t: q.t, q: q.q, o: q.o, p: q.p, tb: q.tb, ch: q.ch, fixed: q.fixed, unit: q.unit, num: q.n !== undefined, min: q.min, task: q.task };
  });
  v.passages = P;
  v.pictures = pictures_(JSON.stringify([v.questions, P]));
  return { test: v };
}
function langOf_(ids) { var id = ids.length && ids.every(function (q) { return q.indexOf('chem.') === 0; }); return id ? 'id' : 'en'; }

function submit_(req) {
  var id = String(req.attemptId || '');
  if (!/^[a-z0-9-]{20,40}$/.test(id)) fail_('This attempt could not be read.');
  var name = clean_(req.name, 60);
  if (!nameKey_(name)) fail_('Please type your name.');
  return locked_(function () {
    var before = rows_('Attempts').filter(function (a) { return a.id === id; })[0];
    if (before) return { result: resultView_(before, false) };              // the same attempt sent twice is stored once
    var t = find_(rows_('Tests'), 'code', String(req.code || '').toUpperCase(), 'test'), groups = parse_(t.groups, []), opt = parse_(t.options, {});
    if (t.status !== 'open') fail_('This test is closed. Please tell your tutor.', 'closed');
    if (opt.closes && Date.now() > new Date(opt.closes).getTime() + 3 * 3600e3) fail_('This test is closed. Please tell your tutor.', 'closed');  // people who started in time may finish
    var group = groups.length === 1 ? groups[0] : clean_(req.group, 60);
    if (groups.indexOf(group) < 0) fail_('Please choose your class.');
    var ans = req.answers || {}, secs = req.times || {};
    var items = parse_(t.questions, []).filter(function (q) { return has_(BANK.q, q); }).map(function (qid) {
      for (var old = qid; !has_(ans, qid) && old && has_(BANK.q, old); old = BANK.q[old].prev) if (has_(ans, old)) qid = old;   // changed while this student was working: mark the version they saw
      var q = BANK.q[qid], v = has_(ans, qid) ? ans[qid] : null;
      if (v !== null) v = String(v).slice(0, 12000);
      if (v !== null && !v.trim()) v = null;
      return { id: qid, a: v, ok: q.t === 'essay' ? null : isRight_(q, v), s: Math.max(0, Math.min(14400, Math.round(Number(secs[qid]) || 0))) };
    });
    var auto = items.filter(function (i) { return i.ok !== null; }), right = auto.filter(function (i) { return i.ok; }).length;
    var student = studentFor_(name, group, rows_('Students')), when = now_(), fb = feedback_(items, student.name, langOf_(items.map(function (i) { return i.id; })));
    var at = { id: id, code: t.code, title: t.title, student: student.name, group: group, typedName: name, submitted: when, minutes: Math.round(Math.max(0, Math.min(1440, (Number(req.seconds) || 0) / 60)) * 10) / 10,
      right: right, total: auto.length, percent: auto.length ? Math.round(right / auto.length * 100) : '', band: '',
      goodAt: fb.strengths.map(function (s) { return s.skill; }).join('; '), toImprove: fb.improve.map(function (s) { return s.skill; }).join('; '), status: 'active', studentId: student.id, detail: JSON.stringify({ items: items }) };
    append_('Attempts', [at]);
    append_('Responses', items.map(function (it, n) {
      var q = BANK.q[it.id], L = lesson_(q.l);
      return { attemptId: id, submitted: when, group: group, student: student.name, test: t.title, no: n + 1, lesson: L.name, skill: L.skills[q.s][0], question: plain_(q.q), answer: plain_(show_(q, it.a)), correctAnswer: plain_(key_(q)),
        result: it.a === null ? 'Blank' : it.ok === null ? 'To mark' : it.ok ? 'Correct' : 'Wrong', seconds: it.s, questionId: it.id };
    }));
    return { result: resultView_(at, false) };
  });
}
function getResult_(req) {
  var a = find_(rows_('Attempts'), 'id', String(req.id || ''), 'result');
  if (a.status !== 'active') fail_('This result is no longer available.', 'missing');
  return { result: withPictures_(resultView_(a, false)) };
}
function withPictures_(view) { view.pictures = pictures_(JSON.stringify([view.items, view.passages, view.feedback])); return view; }
function resultView_(a, full) {
  var t = rows_('Tests').filter(function (x) { return x.code === a.code; })[0], opt = t ? parse_(t.options, {}) : {}, d = parse_(a.detail, { items: [] });
  var items = d.items.filter(function (i) { return has_(BANK.q, i.id); }), lang = langOf_(items.map(function (i) { return i.id; }));
  var view = { id: a.id, code: a.code, title: a.title, name: a.student, group: a.group, submitted: a.submitted, minutes: a.minutes, right: a.right, total: a.total, percent: a.percent, band: a.band, lang: lang,
    feedback: feedback_(items, a.student, lang), review: full || opt.review !== false, passages: {} };
  view.items = items.map(function (i) {
    var q = BANK.q[i.id], L = lesson_(q.l), r = { id: i.id, ok: i.ok, blank: i.a === null, lesson: L.name, skill: L.skills[q.s][0] };
    if (full || q.t === 'essay') { r.s = i.s; r.typed = i.typed; }
    if (view.review || q.t === 'essay') {
      if (q.p) view.passages[q.p] = BANK.passages[q.p];
      r.t = q.t; r.q = q.q; r.o = q.o; r.tb = q.tb; r.ch = q.ch; r.p = q.p; r.a = i.a; r.unit = q.unit; r.min = q.min;
      if (q.t === 'mcq') { r.key = q.a; r.why = i.a !== null && !i.ok ? (q.w || {})[i.a] : undefined; }
      if (q.t === 'short') r.key = key_(q);
      if (q.t === 'essay') { r.checks = i.a ? essayChecks_(i.a, q) : null; r.mark = i.mark; }
      r.x = q.x;
    }
    return r;
  });
  return view;
}

/* ---------- Marking ---------- */
function numbers_(s) {
  s = String(s).replace(/[−–]/g, '-').replace(/\s/g, '').replace(/^[a-z]=/i, '').replace(/^\$|%$/g, '').replace(/(\d)[a-z°\/·³²]*$/i, '$1');
  var f = s.match(/^(-?[\d.,]+)\/(-?[\d.,]+)$/), out = [];
  if (f) { var x = numbers_(f[1]), y = numbers_(f[2]); if (x.length && y.length && y[0]) return [x[0] / y[0]]; return []; }
  if (/^[+-]?\d*[.,]?\d+$|^[+-]?\d+[.,]$/.test(s)) out.push(parseFloat(s.replace(',', '.')));
  if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) out.push(parseFloat(s.replace(/,/g, '')));
  if (/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) out.push(parseFloat(s.replace(/\./g, '').replace(',', '.')));
  return out;
}
function words_(s) { return String(s).toLowerCase().replace(/[’`]/g, "'").replace(/[.,;:!?"()]/g, ' ').replace(/^\s*(the|a|an)\s+/, '').replace(/\s+/g, ' ').trim(); }
function isRight_(q, v) {
  if (v === null || v === undefined || String(v).trim() === '') return false;
  if (q.t === 'mcq') return String(v) === String(q.a);
  if (q.n !== undefined) { var tol = q.tol || Math.max(1e-6, Math.abs(q.n) * 1e-6); return numbers_(v).some(function (x) { return Math.abs(x - q.n) <= tol + 1e-9; }); }
  return q.a.some(function (k) { return words_(k) === words_(v); });
}
function numText_(n) { return String(Math.abs(n) >= 1 ? Math.round(n * 1000) / 1000 : Number(n.toPrecision(4))); }
function key_(q) { if (q.t === 'mcq') return q.o[q.a]; if (q.t === 'essay') return ''; if (q.n !== undefined) { var s = numText_(q.n); return (q.l.indexOf('chem.') === 0 ? s.replace('.', ',') : s) + (q.unit ? ' ' + q.unit : ''); } return q.a[0]; }
function show_(q, v) { if (v === null || v === undefined) return ''; return q.t === 'mcq' ? (q.o[v] === undefined ? '' : q.o[v]) : v; }
// Turns "$\ce{H2O}$" style text into something readable in a spreadsheet cell.
function plain_(s) {
  s = String(s).replace(/\[\[pic:[a-z0-9]+(?:\|([^\]]*))?\]\]/g, function (m, d) { return d && d !== 'picture' ? '[picture: ' + d + ']' : '[picture]'; }).replace(/\\\$/g, '\u0001').replace(/\$/g, '').replace(/\{,\}/g, ',').replace(/\*\*|\*/g, '');
  s = s.replace(/\\[dt]?frac(\d)(\d)/g, '$1/$2').replace(/\\(cos|sin|tan|log|sqrt)\b(?!\{)/g, '$1').replace(/\\ell\b/g, 'ℓ').replace(/\\approx/g, '≈').replace(/\\ne\b/g, '≠').replace(/\\Rightarrow/g, '→');
  for (var i = 0; i < 4; i++) s = s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)').replace(/\\(?:ce|text|overline|sqrt(?:\[\d\])?)\{([^{}]*)\}/g, function (m, a) { return m.indexOf('sqrt') > 0 ? '√(' + a + ')' : a; }).replace(/([\^_])\{([^{}]*)\}/g, '$1$2');
  return s.replace(/\\times/g, '×').replace(/\\cdot/g, '·').replace(/\\pi/g, 'π').replace(/\\le\b/g, '≤').replace(/\\ge\b/g, '≥').replace(/\\Delta/g, 'Δ').replace(/\\alpha/g, 'α').replace(/\\circ/g, '°').replace(/<=>/g, '⇌').replace(/->|\\rightarrow/g, '→').replace(/\\[a-zA-Z]+/g, '').replace(/\\[,\s]/g, ' ').replace(/[{}]/g, '').replace(/\u0001/g, '$').replace(/[ \t]+/g, ' ').trim();
}
var LES_;
function lesson_(id) {
  if (!LES_) { LES_ = {}; BANK.subjects.forEach(function (s) { s.topics.forEach(function (t) { t.lessons.forEach(function (l) { LES_[l.id] = l; }); }); }); }
  return LES_[id];
}
function essayChecks_(text, q) {
  var w = (text.match(/\S+/g) || []).length, paras = text.split(/\n+/).filter(function (p) { return p.trim(); }).length;
  var out = [{ ok: w >= q.min, text: w + ' words (the minimum is ' + q.min + ')' }, { ok: paras >= (q.task === 1 ? 3 : 4), text: paras + (paras === 1 ? ' paragraph' : ' paragraphs') + (q.task === 1 ? ' (3 or 4 suit a Task 1 report)' : ' (4 or 5 suit a Task 2 essay)') }];
  if (q.task === 1) { var ov = /\b(overall|in general|in summary|it is clear that)\b/i.test(text); out.push({ ok: ov, text: ov ? 'An overview sentence was found' : 'No overview sentence was found. Try starting one with "Overall, …"' }); }
  else { var cn = /\b(don't|can't|won't|isn't|aren't|it's|doesn't|didn't|gonna|wanna|lots of)\b/i.exec(text); out.push({ ok: !cn, text: cn ? 'Informal language found ("' + cn[0] + '"). Use the full, formal form' : 'No contractions or common informal words found' }); }
  return out;
}

/* ---------- Personal feedback ---------- */
var TXT = {
  en: {
    head: ['Outstanding work, {n}!', 'Strong work, {n}.', 'Good progress, {n}.', 'You have a start to build on, {n}.', 'Thank you for giving it a go, {n}.'],
    essay: 'Your writing is in, {n}.', essayText: 'Your tutor will read it and add a band score and comments. Keep this page\'s link to see them later.', marked: 'Your writing has been marked, {n}.', markedText: 'Read the band for each part and your tutor\'s comments below.',
    score: 'You answered {r} of {t} questions correctly.', all: 'You got every question right in this skill ({r} of {t}).', most: 'You got {r} of {t} right, so the idea is in place.',
    none: 'You got {r} of {t} here.', hard: 'You also solved one of the harder questions in this set, on {s}.',
    some: 'You found the right answer {r} times, including on {s}. Start from what worked there.', full: 'You answered every question without leaving a gap. That gives you and your tutor a clear picture of what to work on.', part: 'You finished and sent your test. Every answer here shows what to practise next.',
    fast: 'You worked quickly: about {x} seconds per question. Slowing down to re-read each question could earn you easy marks.', blank: '{b} left blank. A careful guess is better than no answer.', blank1: '1 question was', blankN: '{b} questions were',
    next: 'Next step: review the explanations below, then practise {s} again.', perfect: 'Nothing to repair this time. Ask your tutor for a harder set or the next lesson.'
  },
  id: {
    head: ['Luar biasa, {n}!', 'Hasil yang kuat, {n}.', 'Kemajuan yang baik, {n}.', 'Dasarnya sudah ada, {n}.', 'Terima kasih sudah mencoba, {n}.'],
    essay: 'Tulisanmu sudah terkirim, {n}.', essayText: 'Tutor akan membaca dan memberi nilai.', marked: 'Tulisanmu sudah dinilai, {n}.', markedText: 'Baca nilai dan komentar tutor di bawah.',
    score: 'Kamu menjawab {r} dari {t} soal dengan benar.', all: 'Semua soal pada kemampuan ini benar ({r} dari {t}).', most: 'Benar {r} dari {t}, jadi konsepnya sudah kamu pegang.',
    none: 'Benar {r} dari {t} di bagian ini.', hard: 'Kamu juga berhasil menyelesaikan salah satu soal tersulit di tes ini, yaitu {s}.',
    some: 'Ada {r} jawaban benar, termasuk pada bagian {s}. Mulailah dari cara berpikir yang berhasil di situ.', full: 'Kamu menjawab semua soal tanpa ada yang kosong. Itu memberi gambaran jelas tentang apa yang perlu dilatih.', part: 'Kamu sudah menyelesaikan dan mengirim tes ini. Setiap jawaban menunjukkan apa yang perlu dilatih berikutnya.',
    fast: 'Kamu bekerja cepat, sekitar {x} detik per soal. Membaca ulang tiap soal bisa menambah nilaimu.', blank: '{b} kosong. Tebakan yang dipikirkan lebih baik daripada tidak menjawab.', blank1: '1 soal', blankN: '{b} soal',
    next: 'Langkah berikutnya: baca pembahasan di bawah, lalu latih lagi bagian {s}.', perfect: 'Tidak ada yang perlu diperbaiki kali ini. Minta tutor memberi soal yang lebih sulit atau materi berikutnya.'
  }
};
function fill_(s, o) { return s.replace(/\{(\w)\}/g, function (m, k) { return o[k] === undefined ? m : o[k]; }); }
function feedback_(items, name, lang) {
  var T = TXT[lang], auto = items.filter(function (i) { return i.ok !== null; }), right = auto.filter(function (i) { return i.ok; }).length, total = auto.length, first = name.split(' ')[0];
  var out = { headline: '', summary: '', strengths: [], improve: [], notes: [], next: '' };
  var marked = items.some(function (i) { return i.mark; });
  if (!total) { out.headline = fill_(marked ? T.marked : T.essay, { n: first }); out.summary = marked ? T.markedText : T.essayText; return out; }
  var pct = right / total * 100, by = {}, order = [];
  out.headline = fill_(T.head[pct >= 90 ? 0 : pct >= 75 ? 1 : pct >= 55 ? 2 : pct >= 30 ? 3 : 4], { n: first });
  out.summary = fill_(T.score, { r: right, t: total }) + (items.length > total ? ' ' + (marked ? T.markedText : T.essayText) : '');
  auto.forEach(function (i) {
    var q = BANK.q[i.id], L = lesson_(q.l), k = q.l + '|' + q.s;
    if (!by[k]) { by[k] = { skill: L.skills[q.s][0], tip: L.skills[q.s][1], lesson: L.name, right: 0, total: 0, why: [] }; order.push(by[k]); }
    by[k].total++; if (i.ok) by[k].right++;
    else if (i.a !== null && q.w && q.w[i.a] && by[k].why.length < 2) by[k].why.push(q.w[i.a]);
  });
  var good = order.filter(function (s) { return s.right / s.total >= 0.75; }).sort(function (a, b) { return b.right - a.right; });
  var weak = order.filter(function (s) { return s.right / s.total < 0.75; }).sort(function (a, b) { return (b.total - b.right) - (a.total - a.right) || a.right / a.total - b.right / b.total; });
  out.strengths = good.slice(0, 4).map(function (s) { return { skill: s.skill, lesson: s.lesson, right: s.right, total: s.total, text: fill_(s.right === s.total ? T.all : T.most, { r: s.right, t: s.total }) }; });
  out.improve = weak.slice(0, 4).map(function (s) { return { skill: s.skill, lesson: s.lesson, right: s.right, total: s.total, text: fill_(T.none, { r: s.right, t: s.total }), tip: s.tip, why: s.why }; });
  var hard = auto.filter(function (i) { return i.ok && BANK.q[i.id].d === 3; })[0], blanks = auto.filter(function (i) { return i.a === null; }).length;
  var any = auto.filter(function (i) { return i.ok; })[0], skillOf = function (i) { var q = BANK.q[i.id]; return lesson_(q.l).skills[q.s][0]; };
  if (!good.length) out.notes.push({ good: true, text: any ? fill_(T.some, { r: right, s: skillOf(any) }) : blanks ? T.part : T.full });
  if (hard) out.notes.push({ good: true, text: fill_(T.hard, { s: skillOf(hard) }) });
  if (blanks) out.notes.push({ good: false, text: fill_(T.blank, { b: blanks === 1 ? T.blank1 : fill_(T.blankN, { b: blanks }) }) });
  var secs = auto.filter(function (i) { return i.s > 0; }).map(function (i) { return i.s; }).sort(function (a, b) { return a - b; }), med = secs[Math.floor(secs.length / 2)];
  if (pct < 70 && auto.length >= 5 && secs.length >= 5 && med < 12) out.notes.push({ good: false, text: fill_(T.fast, { x: med }) });
  out.next = weak.length ? fill_(T.next, { s: weak[0].skill }) : right === total ? T.perfect : '';
  return out;
}

/* ---------- Teacher side ---------- */
function load_() {
  return {
    tests: rows_('Tests').filter(function (t) { return t.status !== 'deleted'; }).map(function (t) { var v = testView_(t); v.status = t.status; v.created = t.created; v.lessons = parse_(t.lessons, []); v.questions = parse_(t.questions, []); return v; }).reverse(),
    students: rows_('Students').map(function (s) { return { id: s.id, name: s.name, group: s.group, aliases: parse_(s.aliases, []), status: s.status, created: s.created }; }),
    attempts: rows_('Attempts').map(function (a) {
      var toMark = parse_(a.detail, { items: [] }).items.filter(function (i) { return i.ok === null && i.a && !i.mark; }).length;
      return { id: a.id, code: a.code, title: a.title, studentId: a.studentId, typed: a.typedName, group: a.group, submitted: a.submitted, minutes: a.minutes, right: a.right, total: a.total, percent: a.percent, band: a.band, goodAt: a.goodAt, toImprove: a.toImprove, status: a.status, toMark: toMark };
    }).reverse(),
    short: setting_('Short link'),
    sheetUrl: ss_().getUrl()
  };
}
function code_(used) { var A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', c; do { c = ''; for (var i = 0; i < 6; i++) c += A[Math.floor(Math.random() * A.length)]; } while (used.indexOf(c) > -1); return c; }
function groups_(g) { var seen = {}, out = (g || []).map(function (x) { return clean_(x, 60); }).filter(function (x) { var k = x.toLowerCase(); if (!x || seen[k]) return false; return (seen[k] = true); }); if (!out.length) fail_('Add at least one group or class.'); return out; }
function options_(o) { o = o || {}; return { minutes: Math.max(0, Math.min(300, Math.round(Number(o.minutes) || 0))), shuffle: o.shuffle !== false, review: o.review !== false, closes: o.closes && !isNaN(new Date(o.closes)) ? new Date(o.closes).toISOString() : '' }; }
function createTest_(req) {
  var ids = (req.questions || []).filter(function (id, i, a) { return has_(BANK.q, id) && a.indexOf(id) === i; });
  if (!ids.length) fail_('Choose at least one question.');
  if (ids.length > 120) fail_('That is a lot of questions. Please keep a test to 120 or fewer.');
  var title = clean_(req.title, 120); if (!title) fail_('Give the test a title.');
  var lessons = [], subjects = [];
  ids.forEach(function (id) { var l = BANK.q[id].l, s = l.split('.')[0]; if (lessons.indexOf(l) < 0) lessons.push(l); if (subjects.indexOf(s) < 0) subjects.push(s); });
  var groups = canonicalGroups_(groups_(req.groups));
  var t = { code: code_(rows_('Tests').map(function (x) { return x.code; })), title: title, subjects: BANK.subjects.filter(function (s) { return subjects.indexOf(s.id) > -1; }).map(function (s) { return s.name; }).join(', '), lessons: JSON.stringify(lessons), questions: JSON.stringify(ids), groups: JSON.stringify(groups), options: JSON.stringify(options_(req.options)), status: 'open', created: now_() };
  append_('Tests', [t]);
  return { code: t.code };
}
// "xi ipa 1" typed later becomes the existing "XI IPA 1", so one class never splits in two.
function canonicalGroups_(gs) {
  var known = {}; rows_('Tests').forEach(function (t) { parse_(t.groups, []).forEach(function (g) { known[g.toLowerCase()] = known[g.toLowerCase()] || g; }); });
  rows_('Students').forEach(function (s) { known[s.group.toLowerCase()] = known[s.group.toLowerCase()] || s.group; });
  return gs.map(function (g) { return known[g.toLowerCase()] || g; });
}
function updateTest_(req) {
  var t = find_(rows_('Tests'), 'code', req.code, 'test');
  if (req.status && ['open', 'closed', 'deleted'].indexOf(req.status) > -1) t.status = req.status;
  if (req.title) t.title = clean_(req.title, 120) || t.title;
  if (req.groups) t.groups = JSON.stringify(canonicalGroups_(groups_(req.groups)));
  if (req.options) t.options = JSON.stringify(options_(req.options));
  save_('Tests', t);
  return {};
}
function teacherAttempt_(req) { return { result: withPictures_(resultView_(find_(rows_('Attempts'), 'id', req.id, 'attempt'), true)) }; }
function stats_(req) {
  var t = find_(rows_('Tests'), 'code', req.code, 'test'), S = {};
  var row = function (id) { if (!S[id] && has_(BANK.q, id)) S[id] = { id: id, n: 0, right: 0, blank: 0, picks: {}, secs: 0 }; return S[id]; };
  parse_(t.questions, []).forEach(row);
  rows_('Attempts').filter(function (a) { return a.code === t.code && a.status === 'active'; }).forEach(function (a) {
    parse_(a.detail, { items: [] }).items.forEach(function (i) { var s = row(i.id); if (!s) return; s.n++; s.secs += i.s; if (i.a === null) s.blank++; else if (i.ok) s.right++; else if (i.ok === false) { var k = String(i.a).slice(0, 60); s.picks[k] = (s.picks[k] || 0) + 1; } });
  });
  return { items: Object.keys(S).map(function (k) { return S[k]; }) };
}

/* ---------- The tutor's own questions ----------
   Built-in questions live in BANK below. The tutor's own are rows in the Questions tab and are mixed in on every request.
   A question that a test already uses is never rewritten when its answer changes: the new version gets its own id,
   so results that were already sent keep showing exactly what the student saw. */
var BUILT_IN_;
function addOwn_() {
  if (BUILT_IN_) BANK = JSON.parse(BUILT_IN_); else BUILT_IN_ = JSON.stringify(BANK);
  LES_ = null;
  rows_('Passages').forEach(function (p) { BANK.passages[p.id] = { title: p.title, text: p.text.trim(), own: p.subject }; });
  var replaced = {}, live = [];
  rows_('Questions').forEach(function (r) {
    var d = parse_(r.data, null), q = d && d.q; if (!q || !q.l || !q.t || !q.q) return;       // a row that was edited by hand and broke is skipped
    var L = place_(q.l, d.lesson); if (!L) return;
    if (!L.skills[q.s]) L.skills[q.s] = d.skill || [L.name, ''];
    q.own = r.status; BANK.q[r.id] = q;
    if (r.status === 'active') { live.push([L, r.id]); if (q.from) replaced[q.from] = 1; }
  });
  Object.keys(replaced).forEach(function (id) { var L = has_(BANK.q, id) && lesson_(BANK.q[id].l); if (L) L.q = L.q.filter(function (x) { return x !== id; }); });
  live.forEach(function (x) { x[0].q.push(x[1]); });
}
function subject_(id) { return BANK.subjects.filter(function (s) { return s.id === id; })[0]; }
// Finds a lesson by id, and makes the tutor's own lesson if it is not in the pool yet.
function place_(id, name) {
  var L = lesson_(id); if (L) return L;
  var p = id.split('.'), S = subject_(p[0]); if (!S || !name) return null;
  var T = S.topics.filter(function (t) { return t.id === p[1]; })[0];
  if (!T) { T = { id: 'own', name: S.lang === 'id' ? 'Materi tambahan' : 'My own lessons', level: '', lessons: [] }; S.topics.push(T); }
  L = { id: id, name: name, skills: {}, q: [], own: true }; T.lessons.push(L); LES_[id] = L;
  return L;
}
function short_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 8); }
function text_(s, max, what) {
  s = String(s === undefined || s === null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (s.length > max) fail_('The ' + what + ' is too long. Please keep it under ' + max + ' characters.');
  return s;
}
function sameName_(a, b) { return clean_(a, 200).toLowerCase() === clean_(b, 200).toLowerCase(); }
function saveQuestion_(req) {
  var f = req.question || {}, base = null, S = subject_(f.subject); if (!S) fail_('Choose a subject.');
  if (req.id) { if (!has_(BANK.q, req.id)) fail_('Could not find that question.', 'missing'); base = BANK.q[req.id]; }
  var mine = base && base.own ? find_(rows_('Questions'), 'id', req.id, 'question') : null;
  if (mine && mine.status !== 'active') fail_('This question was changed or removed in another window. Refresh the page and try again.');

  // Lesson and skill: an existing one, or a new one with the name the tutor typed.
  var all = []; S.topics.forEach(function (t) { t.lessons.forEach(function (l) { all.push(l); }); });
  var L = all.filter(function (l) { return l.id === f.lesson; })[0], lname = clean_(f.newLesson, 100);
  if (!L) {
    if (!lname) fail_('Choose a lesson, or type a name for a new one.');
    L = all.filter(function (l) { return sameName_(l.name, lname); })[0];
    if (!L) { var T = S.topics.filter(function (t) { return t.id === f.topic; })[0]; L = { id: S.id + '.' + (T ? T.id : 'own') + '.u' + short_(), name: lname, skills: {}, q: [], own: true }; }
  }
  var q = { t: f.type, l: L.id }, sk = has_(L.skills, f.skill) ? f.skill : null, sname = clean_(f.newSkill, 120) || L.name;
  if (!sk) sk = Object.keys(L.skills).filter(function (k) { return sameName_(L.skills[k][0], sname); })[0];
  var skill = sk ? L.skills[sk] : [sname, text_(f.tip, 500, 'study tip') || (S.lang === 'id' ? 'Baca lagi pembahasannya, lalu kerjakan soal serupa tanpa melihat jawaban.' : 'Read the explanation again, then try a similar question without looking.')];
  q.s = sk || 'u' + short_();

  q.q = text_(f.text, 6000, 'question'); if (!q.q) fail_('Type the question.');
  q.x = text_(f.explanation, 6000, 'explanation');
  q.d = [1, 2, 3].indexOf(Number(f.level)) > -1 ? Number(f.level) : 2;
  if (q.t === 'mcq') {
    var opts = (f.options || []).slice(0, 8).map(function (o, i) { return { text: text_(o.text, 1500, 'option'), why: text_(o.why, 1000, 'note'), right: i === Number(f.right) }; }).filter(function (o) { return o.text; });
    if (opts.length < 2) fail_('Type at least two options.');
    if (!opts.some(function (o) { return o.right; })) fail_('Mark which option is correct.');
    opts.forEach(function (o, i) { opts.forEach(function (p, j) { if (j > i && o.text.replace(/\s+/g, ' ') === p.text.replace(/\s+/g, ' ')) fail_('Two options are the same: "' + plain_(o.text) + '".'); }); });
    if (f.keepOrder) q.fixed = 1;
    else if (!base) for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), z = opts[i]; opts[i] = opts[j]; opts[j] = z; }
    q.o = opts.map(function (o) { return o.text; }); q.w = {};
    opts.forEach(function (o, k) { if (o.right) q.a = k; else if (o.why) q.w[k] = o.why; });
  } else if (q.t === 'number') {
    q.t = 'short'; var typed = text_(f.number, 40, 'answer'), n = numbers_(typed)[0];
    if (n === undefined || !isFinite(n)) fail_('Type the correct answer as a number, such as 0.25 or 3/4. Put the unit in its own box.');
    if (n !== 0 && Math.abs(n) < 1e-6) fail_('That number is too small to type as a decimal. Use multiple choice for this question.');
    q.n = Number(n.toPrecision(10)); q.unit = clean_(f.unit, 20) || undefined;
    var tol = String(f.tolerance === undefined ? '' : f.tolerance).trim() ? numbers_(f.tolerance)[0] : 0;
    if (tol === undefined || tol < 0) fail_('Type the accepted difference as a number, such as 0.02, or leave it empty.');
    if (!tol && Math.abs(q.n - Number(numText_(q.n))) > 1e-9) tol = Number((Math.abs(q.n) * 0.012).toPrecision(2));   // 1/3: accept 0.33
    if (!tol && q.n && Math.abs(q.n) < 0.001) tol = Number((Math.abs(q.n) * 0.01).toPrecision(2));   // small values need a tighter check than the usual 0.000001
    if (tol) q.tol = tol;
  } else if (q.t === 'words') {
    q.t = 'short'; q.a = String(f.accept || '').split('\n').map(function (w) { return text_(w, 80, 'answer'); }).filter(function (w) { return words_(w); });
    if (!q.a.length) fail_('Type at least one accepted answer.');
  } else if (q.t === 'essay') {
    if (S.id !== 'iew') fail_('Essay tasks belong in IELTS Writing.');
    q.task = Number(f.task) === 1 ? 1 : 2; q.min = Math.max(20, Math.min(1000, Math.round(Number(f.min) || (q.task === 1 ? 150 : 250))));
  } else fail_('Choose the type of question.');

  // Reading passage: one that exists, or a new one. Several questions can share it.
  var P = f.passage || {}, pid = String(P.id || ''), known = pid && has_(BANK.passages, pid), newP = null;
  if (known && !BANK.passages[pid].own) q.p = pid;
  else if (known || pid === 'new') {
    newP = { subject: S.id, title: clean_(P.title, 120), text: text_(P.text, 20000, 'passage') };
    if (!newP.text) fail_('Paste the reading passage, or choose "No passage".');
    if (!newP.title) fail_('Give the passage a title.');
    q.p = known ? pid : 'own-' + short_();
  } else if (pid) fail_('Could not find that passage.');

  var id = req.id, before = null, sameSubject = base && base.l.split('.')[0] === S.id;
  if (base) {
    ['tb', 'ch', 'fam'].forEach(function (k) { if (base[k] !== undefined && (k === 'fam' || f.keepFigure !== false)) q[k] = base[k]; });
    if (base.from || !base.own) q.from = base.from || req.id;
    if (base.prev) q.prev = base.prev;
    var sig = function (x) { return JSON.stringify([x.t, x.o, x.a, x.n, x.tol, x.p, x.task, x.fixed]); };
    var inUse = function () { var k = '"' + req.id + '"'; return rows_('Tests').some(function (t) { return t.questions.indexOf(k) > -1; }) || rows_('Attempts').some(function (a) { return a.detail.indexOf(k) > -1; }); };
    if (!mine || !sameSubject || (sig(base) !== sig(q) && inUse())) { before = req.id; q.prev = before; id = null; }
  }
  if (!id) id = L.id + '.u' + short_();
  var row = { id: id, lesson: L.name, skill: skill[0], question: plain_(q.q), correctAnswer: plain_(key_(q)), status: 'active', created: mine ? mine.created : now_(), data: JSON.stringify({ q: q, lesson: L.name, skill: skill }) };
  if (row.data.length > 45000) fail_('This question is too long to store. Move the long text to a reading passage.');

  if (newP) {
    var old = rows_('Passages').filter(function (p) { return p.id === q.p; })[0];
    if (old) { if (old.title !== newP.title || old.text.trim() !== newP.text) { old.title = newP.title; old.text = newP.text; save_('Passages', old); } }
    else { newP.id = q.p; newP.created = now_(); append_('Passages', [newP]); }
  }
  if (mine && !before) { row._row = mine._row; save_('Questions', row); }
  else {
    append_('Questions', [row]);
    if (before) {
      if (mine) { mine.status = 'replaced'; save_('Questions', mine); }
      rows_('Tests').forEach(function (t) { var ids = parse_(t.questions, []), at = ids.indexOf(before); if (at > -1 && sameSubject) { ids[at] = id; t.questions = JSON.stringify(ids); save_('Tests', t); } });
    }
  }
  addOwn_();
  return { id: id, bank: BANK };
}
function questionStatus_(req) {
  var r = find_(rows_('Questions'), 'id', req.id, 'question');
  if (['active', 'removed'].indexOf(req.status) < 0 || r.status === 'replaced') fail_('This question cannot be changed.');
  r.status = req.status; save_('Questions', r); addOwn_();
  return { bank: BANK };
}

/* ---------- Pictures ----------
   A question holds "[[pic:id|description]]" where the picture goes. The picture itself is text in the Pictures tab,
   cut into parts because one cell holds at most 50,000 characters. */
var PART = 45000;
function savePicture_(req) {
  var d = String(req.data || '');
  if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/]+=*$/.test(d)) fail_('That file could not be read as a picture. Save it as JPG or PNG and try again.');
  if (d.length > 200000) fail_('That picture is too large.');
  var id = short_() + short_().slice(0, 4), when = now_(), parts = [];
  for (var i = 0; i < d.length; i += PART) parts.push({ id: id, part: i / PART + 1, data: d.slice(i, i + PART), created: when });
  tab_('Pictures'); append_('Pictures', parts);
  return { id: id };
}
// Reads only the pictures that the given text mentions.
function pictures_(text) {
  var want = {}, out = {}, m, re = /\[\[pic:([a-z0-9]+)/g, any = false;
  while ((m = re.exec(text))) { want[m[1]] = 1; any = true; }
  if (!any) return out;
  var sh = tab_('Pictures'), n = sh.getLastRow() - 1; if (n < 1) return out;
  var ids = sh.getRange(2, 1, n, 1).getValues();
  for (var i = 0; i < n; i++) {
    var id = String(ids[i][0]); if (!has_(want, id) || has_(out, id)) continue;
    var len = 1; while (i + len < n && String(ids[i + len][0]) === id) len++;
    out[id] = sh.getRange(i + 2, 3, len, 1).getValues().map(function (r) { return r[0]; }).join('').replace(/\s/g, '');
    i += len - 1;
  }
  return out;
}
function shortLink_(req) {
  var u = String(req.url || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  if (u && !/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s<>"']*)?$/i.test(u)) fail_('That does not look like a link. It should look like tinyurl.com/your-name.');
  if (u.length > 80) fail_('That link is not short. Paste the short one.');
  var r = rows_('Settings').filter(function (x) { return x.key === 'Short link'; })[0];
  if (r) { r.value = u; save_('Settings', r); } else append_('Settings', [{ key: 'Short link', value: u, note: 'A short link to the start page of your website. You can change it on the tutor page.' }]);
  return { short: u };
}

/* Student records: rename, merge, separate, remove, restore, delete */
function relabel_(attemptIds, student) {                       // moves attempts (and their answers) to a student
  var set = {}; attemptIds.forEach(function (i) { set[i] = 1; });
  [['Attempts', 'id'], ['Responses', 'attemptId']].forEach(function (p) {
    var sh = ss_().getSheetByName(p[0]), cols = TABS[p[0]], n = sh.getLastRow() - 1; if (n < 1) return;
    var ids = sh.getRange(2, cols.indexOf(p[1]) + 1, n, 1).getValues();
    ['student'].concat(p[0] === 'Attempts' ? ['studentId'] : []).forEach(function (c) {
      var rg = sh.getRange(2, cols.indexOf(c) + 1, n, 1), v = rg.getValues(), hit = false;
      ids.forEach(function (r, i) { if (set[r[0]]) { v[i][0] = c === 'student' ? student.name : student.id; hit = true; } });
      if (hit) rg.setValues(v);
    });
  });
}
function attemptsOf_(id) { return rows_('Attempts').filter(function (a) { return a.studentId === id; }).map(function (a) { return a.id; }); }
function clash_(list, name, group, exceptId) { var k = nameKey_(name); return list.filter(function (s) { return s.id !== exceptId && s.status === 'active' && s.group === group && (nameKey_(s.name) === k || parse_(s.aliases, []).indexOf(k) > -1); })[0]; }
function rename_(req) {
  var list = rows_('Students'), s = find_(list, 'id', req.id, 'student'), name = clean_(req.name, 60);
  if (!nameKey_(name)) fail_('Type a name.');
  if (clash_(list, name, s.group, s.id)) fail_('There is already a "' + name + '" in ' + s.group + '. Merge them instead, or choose a different name.');
  var al = parse_(s.aliases, []), old = nameKey_(s.name);
  if (old !== nameKey_(name) && al.indexOf(old) < 0) al.push(old);   // the old spelling still leads to this student
  s.name = name; s.aliases = JSON.stringify(al.filter(function (a) { return a !== nameKey_(name); }));
  save_('Students', s); relabel_(attemptsOf_(s.id), s);
  return {};
}
function merge_(req) {
  var list = rows_('Students'), into = find_(list, 'id', req.into, 'student'), from = find_(list, 'id', req.from, 'student');
  if (into.id === from.id) fail_('Choose two different students.');
  if (into.group !== from.group) fail_('Only students in the same group can be merged.');
  var al = parse_(into.aliases, []);
  parse_(from.aliases, []).concat(nameKey_(from.name)).forEach(function (a) { if (al.indexOf(a) < 0 && a !== nameKey_(into.name)) al.push(a); });
  into.aliases = JSON.stringify(al); save_('Students', into);
  relabel_(attemptsOf_(from.id), into);
  remove_('Students', [from._row]);
  return {};
}
function split_(req) {
  var list = rows_('Students'), from = find_(list, 'id', req.id, 'student'), mine = attemptsOf_(from.id), ids = (req.attempts || []).filter(function (a) { return mine.indexOf(a) > -1; });
  if (!ids.length) fail_('Tick at least one test to move.');
  var to, name = clean_(req.name, 60);
  if (req.to) { to = find_(list, 'id', req.to, 'student'); if (to.group !== from.group) fail_('Choose a student in the same group.'); }
  else {
    if (!nameKey_(name)) fail_('Type a name for the other student.');
    if (nameKey_(name) === nameKey_(from.name)) fail_('Give the second student a different name, for example "' + from.name + ' B".');
    var al = parse_(from.aliases, []), k = nameKey_(name);           // separating an earlier merge: release that spelling
    if (al.indexOf(k) > -1) { from.aliases = JSON.stringify(al.filter(function (a) { return a !== k; })); save_('Students', from); }
    else if (clash_(list, name, from.group, from.id)) fail_('There is already a "' + name + '" in ' + from.group + '. Pick that student from the list instead.');
    to = { id: 's' + Utilities.getUuid().slice(0, 8), name: name, group: from.group, aliases: '[]', status: 'active', created: now_() };
    append_('Students', [to]);
  }
  relabel_(ids, to);
  return { id: to.id };
}
function studentStatus_(req) {
  var list = rows_('Students'), s = find_(list, 'id', req.id, 'student'); if (['active', 'removed'].indexOf(req.status) < 0) fail_('Unknown status.');
  if (req.status === 'active' && clash_(list, s.name, s.group, s.id)) fail_('Another "' + s.name + '" is now in ' + s.group + '. Rename that student first, then restore this one.');
  s.status = req.status; save_('Students', s);
  rows_('Attempts').filter(function (a) { return a.studentId === s.id; }).forEach(function (a) { a.status = req.status; save_('Attempts', a); });
  return {};
}
function deleteStudent_(req) {
  var s = find_(rows_('Students'), 'id', req.id, 'student'); if (s.status !== 'removed') fail_('Remove the student first.');
  var set = {}; attemptsOf_(s.id).forEach(function (i) { set[i] = 1; });
  remove_('Responses', rows_('Responses').filter(function (r) { return set[r.attemptId]; }).map(function (r) { return r._row; }));
  remove_('Attempts', rows_('Attempts').filter(function (r) { return set[r.id]; }).map(function (r) { return r._row; }));
  remove_('Students', [s._row]);
  return {};
}
function attemptStatus_(req) { var a = find_(rows_('Attempts'), 'id', req.id, 'attempt'); if (['active', 'removed'].indexOf(req.status) < 0) fail_('Unknown status.'); a.status = req.status; save_('Attempts', a); return {}; }
function gradeEssay_(req) {
  var a = find_(rows_('Attempts'), 'id', req.id, 'attempt'), d = parse_(a.detail, { items: [] }), it = d.items.filter(function (i) { return i.id === req.question; })[0];
  if (!it || !has_(BANK.q, it.id) || BANK.q[it.id].t !== 'essay') fail_('Could not find that essay.');
  var b = (req.bands || []).map(Number); if (b.length !== 4 || b.some(function (x) { return !(x >= 0 && x <= 9 && x * 2 === Math.round(x * 2)); })) fail_('Give each of the four criteria a band from 0 to 9, in steps of 0.5.');
  it.mark = { bands: b, band: Math.round((b[0] + b[1] + b[2] + b[3]) / 4 * 2) / 2, comment: String(req.comment || '').slice(0, 4000) };
  // Overall writing band: Task 2 counts twice as much as Task 1.
  var w = 0, sum = 0; d.items.forEach(function (i) { if (i.mark) { var k = BANK.q[i.id].task === 2 ? 2 : 1; w += k; sum += k * i.mark.band; } });
  a.band = Math.round(sum / w * 2) / 2; a.detail = JSON.stringify(d); save_('Attempts', a);
  var rs = rows_('Responses').filter(function (r) { return r.attemptId === a.id && r.questionId === it.id; })[0];
  if (rs) { rs.result = 'Band ' + it.mark.band; save_('Responses', rs); }
  return { result: withPictures_(resultView_(a, true)) };
}


// ===== QUESTION BANK (made by tools/build.mjs; do not edit here) =====
var BANK = {"subjects":[{"id":"chem","name":"Chemistry","lang":"id","note":"Kimia SMA kelas 10–12","topics":[{"id":"atom","name":"Struktur Atom dan Sistem Periodik","level":"Kelas 10","lessons":[{"id":"chem.atom.konfig","name":"Partikel penyusun atom dan konfigurasi elektron","skills":{"partikel":["menentukan jumlah proton, neutron, dan elektron","Ingat: proton = nomor atom, neutron = nomor massa − nomor atom. Muatan ion hanya mengubah jumlah elektron."],"konfig":["menulis konfigurasi elektron","Isi subkulit sesuai urutan 1s 2s 2p 3s 3p 4s 3d. Saat membentuk ion logam transisi, elektron 4s dilepas lebih dulu daripada 3d."],"kuantum":["membaca bilangan kuantum","Latih pasangan subkulit dan nilai l: s = 0, p = 1, d = 2, f = 3, lalu m bergerak dari −l sampai +l."]},
"q":["chem.atom.konfig.1","chem.atom.konfig.2","chem.atom.konfig.3","chem.atom.konfig.4","chem.atom.konfig.5","chem.atom.konfig.6"]},{"id":"chem.atom.periodik","name":"Sifat keperiodikan unsur","skills":{"letak":["menentukan golongan dan periode","Kulit terluar menunjukkan periode, jumlah elektron valensi menunjukkan golongan. Tuliskan konfigurasi elektronnya dulu."],"tren":["membandingkan jari-jari, energi ionisasi, dan keelektronegatifan","Gambar panah tren pada tabel periodik: ke kanan jari-jari mengecil, energi ionisasi dan keelektronegatifan membesar; ke bawah sebaliknya."]},
"q":["chem.atom.periodik.1","chem.atom.periodik.2","chem.atom.periodik.3","chem.atom.periodik.4","chem.atom.periodik.5"]}]},{"id":"ikatan","name":"Ikatan Kimia","level":"Kelas 10","lessons":[{"id":"chem.ikatan.ikat","name":"Jenis ikatan, bentuk molekul, dan kepolaran","skills":{"jenis":["membedakan ikatan ion, kovalen, dan logam","Lihat unsur penyusunnya: logam + nonlogam cenderung ion, nonlogam + nonlogam kovalen. Cocokkan dengan sifat fisiknya."],"bentuk":["meramalkan bentuk molekul (VSEPR)","Hitung pasangan ikatan (PEI) dan pasangan bebas (PEB) di atom pusat dulu, baru tentukan bentuknya."],"polar":["menentukan kepolaran dan gaya antarmolekul","Ikatan polar belum tentu molekul polar. Periksa simetri bentuknya dan ada tidaknya PEB pada atom pusat."]},
"q":["chem.ikatan.ikat.1","chem.ikatan.ikat.2","chem.ikatan.ikat.3","chem.ikatan.ikat.4","chem.ikatan.ikat.5"]}]},{"id":"stoik","name":"Stoikiometri","level":"Kelas 10","lessons":[{"id":"chem.stoik.mol","name":"Konsep mol","skills":{"konversi":["mengubah massa, mol, jumlah partikel, dan volume gas","Jadikan mol sebagai jembatan: ubah besaran yang diketahui ke mol dulu, baru ke besaran yang ditanyakan."],"rumus":["menentukan rumus empiris dan rumus molekul","Bagi massa tiap unsur dengan Ar-nya, sederhanakan perbandingan mol, lalu bandingkan dengan Mr."]},
"q":["chem.stoik.mol.1","chem.stoik.mol.2","chem.stoik.mol.3","chem.stoik.mol.4","chem.stoik.mol.5","chem.stoik.mol.6"]},{"id":"chem.stoik.pembatas","name":"Pereaksi pembatas dan hasil reaksi","skills":{"batas":["menentukan pereaksi pembatas","Bagi mol tiap pereaksi dengan koefisiennya. Hasil bagi terkecil adalah pereaksi pembatas; jangan membandingkan massa atau mol mentahnya."],"hasil":["menghitung hasil dan sisa pereaksi","Semua hitungan produk bertolak dari mol pereaksi pembatas, bukan dari pereaksi yang berlebih."],"persen":["menghitung persen hasil","Persen hasil = hasil nyata ÷ hasil teoretis × 100%. Hitung hasil teoretisnya lewat perbandingan koefisien."]},
"q":["chem.stoik.pembatas.1","chem.stoik.pembatas.2","chem.stoik.pembatas.3","chem.stoik.pembatas.4","chem.stoik.pembatas.5"]}]},{"id":"termo","name":"Termokimia","level":"Kelas 11","lessons":[{"id":"chem.termo.kalor","name":"Eksoterm, endoterm, dan kalorimetri","skills":{"jenis":["membedakan reaksi eksoterm dan endoterm","Tentukan arah kalor antara sistem dan lingkungan. Eksoterm: lingkungan menghangat, ΔH negatif."],"kalorimeter":["menghitung ΔH dari data kalorimeter","Hitung q = m·c·ΔT, bagi dengan mol zat yang bereaksi, lalu beri tanda: suhu naik berarti ΔH negatif."]},
"q":["chem.termo.kalor.1","chem.termo.kalor.2","chem.termo.kalor.3","chem.termo.kalor.4","chem.termo.kalor.5"]},{"id":"chem.termo.hess","name":"Hukum Hess, entalpi pembentukan, dan energi ikatan","skills":{"hess":["menjumlahkan reaksi dengan hukum Hess","Susun reaksi sampai jumlahnya sama dengan reaksi target. Reaksi dibalik: tanda ΔH dibalik. Reaksi dikali: ΔH ikut dikali."],"hf":["menghitung ΔH dari entalpi pembentukan","Pakai ΔH = Σ ΔHf produk − Σ ΔHf pereaksi, dan jangan lupa mengalikan koefisien."],"ikatan":["menghitung ΔH dari energi ikatan","Urutannya kebalikan dari ΔHf: energi ikatan pereaksi (diputus) dikurangi produk (dibentuk). Gambar strukturnya agar jumlah ikatan tidak keliru."]},
"q":["chem.termo.hess.1","chem.termo.hess.2","chem.termo.hess.3","chem.termo.hess.4","chem.termo.hess.5"]}]},{"id":"laju","name":"Laju Reaksi","level":"Kelas 11","lessons":[{"id":"chem.laju.orde","name":"Orde reaksi dan persamaan laju","skills":{"orde":["menentukan orde dari data percobaan","Pilih dua percobaan yang konsentrasi salah satu pereaksinya tetap, lalu bandingkan perubahan konsentrasi dengan perubahan laju."],"k":["menghitung tetapan laju k dan laju reaksi","Setelah orde diketahui, masukkan satu baris data untuk mencari k, lalu periksa satuannya."]},
"q":["chem.laju.orde.1","chem.laju.orde.2","chem.laju.orde.3","chem.laju.orde.4","chem.laju.orde.5"]},{"id":"chem.laju.faktor","name":"Teori tumbukan dan faktor laju reaksi","skills":{"tumbukan":["menjelaskan faktor laju dengan teori tumbukan","Hubungkan tiap faktor dengan dua hal: frekuensi tumbukan dan energi partikel dibanding energi aktivasi."],"suhu":["menghitung pengaruh suhu terhadap laju","Cari berapa kali kenaikan (ΔT dibagi selang), lalu jadikan pangkat, bukan pengali."]},
"q":["chem.laju.faktor.1","chem.laju.faktor.2","chem.laju.faktor.3","chem.laju.faktor.4","chem.laju.faktor.5"]}]},{"id":"setimbang","name":"Kesetimbangan Kimia","level":"Kelas 11","lessons":[{"id":"chem.setimbang.konsep","name":"Konsep kesetimbangan dinamis","skills":{"dinamis":["menjelaskan ciri kesetimbangan dinamis","Yang sama adalah laju maju dan laju balik, bukan konsentrasi pereaksi dan produk. Reaksi tetap berjalan pada tingkat molekul."],"makna":["menafsirkan besar kecilnya nilai K","K besar berarti produk dominan saat setimbang. K tidak memberi tahu seberapa cepat setimbang tercapai."],"jenis":["membedakan kesetimbangan homogen dan heterogen","Periksa fase setiap zat. Satu fase saja = homogen; lebih dari satu fase = heterogen."]},
"q":["chem.setimbang.konsep.1","chem.setimbang.konsep.2","chem.setimbang.konsep.3","chem.setimbang.konsep.4","chem.setimbang.konsep.5"]},{"id":"chem.setimbang.kckp","name":"Perhitungan nilai Kc dan Kp","skills":{"rumus":["menuliskan persamaan Kc dan Kp","Produk di atas, pereaksi di bawah, koefisien menjadi pangkat. Zat padat (s) dan cair murni (l) tidak ikut; untuk Kp hanya gas."],"kons":["menghitung Kc dari mol dan volume wadah","Selalu ubah mol menjadi konsentrasi (mol ÷ liter) sebelum memasukkannya ke rumus Kc."],"mrb":["menghitung Kc dengan tabel MRB (mula-mula, reaksi, setimbang)","Tulis tabel M-R-S lengkap. Baris reaksi harus mengikuti perbandingan koefisien, dan yang masuk ke rumus hanya baris setimbang."],"kp":["menghitung Kp dari tekanan parsial","Cari tekanan parsial tiap gas dulu: (mol gas ÷ mol total) × tekanan total. Baru masukkan ke rumus Kp."],"konversi":["mengubah Kc menjadi Kp","Kp = Kc(RT)^Δn dengan Δn = koefisien gas produk − koefisien gas pereaksi. Suhu harus dalam kelvin."],"gabung":["menentukan K reaksi yang dibalik, dikali, atau dijumlahkan","Dibalik: 1/K. Koefisien dikali n: Kⁿ. Dua reaksi dijumlahkan: K₁ × K₂."]},
"q":["chem.setimbang.kckp.1","chem.setimbang.kckp.2","chem.setimbang.kckp.3","chem.setimbang.kckp.4","chem.setimbang.kckp.5","chem.setimbang.kckp.6","chem.setimbang.kckp.7","chem.setimbang.kckp.8","chem.setimbang.kckp.9","chem.setimbang.kckp.10","chem.setimbang.kckp.11","chem.setimbang.kckp.12","chem.setimbang.kckp.13","chem.setimbang.kckp.14","chem.setimbang.kckp.15","chem.setimbang.kckp.16","chem.setimbang.kckp.17"]},{"id":"chem.setimbang.lechat","name":"Pergeseran kesetimbangan (asas Le Chatelier)","skills":{"kons":["meramalkan pergeseran akibat konsentrasi","Sistem bergeser menjauhi zat yang ditambah dan mendekati zat yang diambil. Zat padat tidak berpengaruh."],"tekanan":["meramalkan pergeseran akibat tekanan dan volume","Hitung mol gas tiap ruas. Tekanan naik (volume turun): bergeser ke ruas dengan mol gas lebih sedikit."],"suhu":["meramalkan pergeseran akibat suhu","Perlakukan kalor seperti zat. Suhu naik selalu menggeser ke arah endoterm."]},
"q":["chem.setimbang.lechat.1","chem.setimbang.lechat.2","chem.setimbang.lechat.3","chem.setimbang.lechat.4","chem.setimbang.lechat.5","chem.setimbang.lechat.6"]},{"id":"chem.setimbang.disos","name":"Derajat disosiasi dan kuosien reaksi (Qc)","skills":{"alfa":["menghitung derajat disosiasi (α)","α = mol yang terurai ÷ mol mula-mula. Penyebutnya selalu mol mula-mula, bukan mol sisa."],"qc":["membandingkan Qc dengan Kc","Hitung Qc dengan data saat itu. Qc < Kc bergeser ke kanan, Qc > Kc ke kiri, Qc = Kc setimbang."]},
"q":["chem.setimbang.disos.1","chem.setimbang.disos.2","chem.setimbang.disos.3","chem.setimbang.disos.4","chem.setimbang.disos.5"]}]},{"id":"asambasa","name":"Asam, Basa, dan Larutan","level":"Kelas 11","lessons":[{"id":"chem.asambasa.ph","name":"pH asam dan basa","skills":{"teori":["menerapkan teori asam basa","Brønsted-Lowry: asam memberi H⁺, basa menerima H⁺. Pasangan konjugasi hanya berbeda satu H⁺."],"kuat":["menghitung pH asam dan basa kuat","Kalikan konsentrasi dengan jumlah H⁺ atau OH⁻ (valensi). Untuk basa, hitung pOH dulu, lalu 14 − pOH."],"lemah":["menghitung pH asam dan basa lemah","Asam/basa lemah hanya terion sebagian: pakai akar dari Ka × M (atau Kb × M), jangan langsung konsentrasinya."]},
"q":["chem.asambasa.ph.1","chem.asambasa.ph.2","chem.asambasa.ph.3","chem.asambasa.ph.4","chem.asambasa.ph.5","chem.asambasa.ph.6"]},{"id":"chem.asambasa.buffer","name":"Larutan penyangga dan hidrolisis garam","skills":{"kenal":["mengenali larutan penyangga","Cari pasangan asam lemah + basa konjugasinya (atau basa lemah + asam konjugasinya). Jika dari pencampuran, yang lemah harus bersisa."],"phbuf":["menghitung pH larutan penyangga","[H⁺] = Ka × (mol asam ÷ mol basa konjugasi). Jika ada reaksi, buat tabel mol dulu."],"hidro":["menentukan sifat dan pH larutan garam","Lihat asal garam: ion dari asam atau basa lemah yang terhidrolisis. Yang kuat menentukan sifat larutannya."]},
"q":["chem.asambasa.buffer.1","chem.asambasa.buffer.2","chem.asambasa.buffer.3","chem.asambasa.buffer.4","chem.asambasa.buffer.5"]}]},{"id":"elektro","name":"Redoks dan Elektrokimia","level":"Kelas 12","lessons":[{"id":"chem.elektro.redoks","name":"Bilangan oksidasi dan reaksi redoks","skills":{"biloks":["menentukan bilangan oksidasi","Jumlah biloks = muatan total. Mulai dari yang pasti (O = −2, H = +1, golongan IA = +1), lalu hitung sisanya."],"redoks":["mengenali oksidator dan reduktor","Biloks naik = oksidasi = reduktor. Biloks turun = reduksi = oksidator."],"setara":["menyetarakan reaksi redoks","Samakan jumlah elektron yang dilepas dan diterima dulu, lalu setarakan muatan dengan H⁺/OH⁻ dan atom O dengan H₂O."]},
"q":["chem.elektro.redoks.1","chem.elektro.redoks.2","chem.elektro.redoks.3","chem.elektro.redoks.4"]},{"id":"chem.elektro.volta","name":"Sel Volta dan elektrolisis","skills":{"esel":["menghitung potensial sel dan menentukan elektrode","E° sel = E° katode − E° anode. Yang E°-nya lebih besar mengalami reduksi (katode)."],"faraday":["menerapkan hukum Faraday","Hitung mol elektron = i·t / 96.500 dulu, lalu bandingkan dengan koefisien elektron pada setengah reaksi."],"elektrolisis":["meramalkan hasil elektrolisis","Di katode, ion logam IA, IIA, Al, Mn dalam air tidak tereduksi; airlah yang tereduksi menjadi H₂. Di anode, periksa jenis elektrode dulu."]},
"q":["chem.elektro.volta.1","chem.elektro.volta.2","chem.elektro.volta.3","chem.elektro.volta.4","chem.elektro.volta.5","chem.elektro.volta.6","chem.elektro.volta.7"]}]},{"id":"koligatif","name":"Sifat Koligatif Larutan","level":"Kelas 12","lessons":[{"id":"chem.koligatif.kolig","name":"Kenaikan titik didih, penurunan titik beku, dan tekanan osmosis","skills":{"molal":["menghitung perubahan titik didih dan titik beku","Molalitas memakai kilogram pelarut, bukan larutan. Ingat ΔT adalah perubahan; tambahkan ke 100 °C atau kurangkan dari 0 °C."],"vanthoff":["menerapkan faktor van ’t Hoff pada elektrolit","Elektrolit menghasilkan lebih banyak partikel. Hitung i = 1 + (n − 1)α sebelum memakai rumus."],"osmosis":["menghitung tekanan osmosis","π = M·R·T·i dengan M dalam mol per liter dan T dalam kelvin."]},
"q":["chem.koligatif.kolig.1","chem.koligatif.kolig.2","chem.koligatif.kolig.3","chem.koligatif.kolig.4","chem.koligatif.kolig.5","chem.koligatif.kolig.6"]}]},{"id":"organik","name":"Kimia Organik","level":"Kelas 11–12","lessons":[{"id":"chem.organik.hidrokarbon","name":"Tata nama dan isomer hidrokarbon","skills":{"nama":["memberi nama IUPAC","Cari rantai terpanjang dulu (boleh berbelok), lalu nomori dari ujung yang membuat cabang atau ikatan rangkap bernomor terkecil."],"isomer":["menentukan isomer","Gambarkan secara sistematis: mulai dari rantai lurus, pendekkan satu demi satu, dan pastikan tidak ada gambar yang sama jika diputar."],"reaksi":["mengenali reaksi hidrokarbon","Ikatan rangkap menjadi tunggal = adisi. Tunggal menjadi rangkap = eliminasi. Atom H diganti = substitusi."]},
"q":["chem.organik.hidrokarbon.1","chem.organik.hidrokarbon.2","chem.organik.hidrokarbon.3","chem.organik.hidrokarbon.4","chem.organik.hidrokarbon.5"]},{"id":"chem.organik.gugus","name":"Gugus fungsi senyawa karbon","skills":{"kenal":["mengenali gugus fungsi","Hafalkan enam pasangan: −OH alkohol, −O− eter, −CHO aldehida, −CO− keton, −COOH asam karboksilat, −COO− ester."],"reaksi":["meramalkan reaksi senyawa karbon","Oksidasi alkohol primer → aldehida → asam karboksilat; sekunder → keton; tersier tidak teroksidasi."]},
"q":["chem.organik.gugus.1","chem.organik.gugus.2","chem.organik.gugus.3","chem.organik.gugus.4"]}]}]},{"id":"satrw","name":"SAT Reading and Writing","lang":"en","note":"Digital SAT, all four Reading and Writing domains","topics":[{"id":"info","name":"Information and Ideas","level":"","lessons":[{"id":"satrw.info.central","name":"Central ideas and details","skills":{"main":["identifying the central idea","Sum up the text in your own words before looking at the choices. A true detail is still wrong if it covers only one sentence."],"detail":["locating a stated detail","Go back to the exact line. The right answer restates it; the traps add something the text never says."]},
"q":["satrw.info.central.1","satrw.info.central.2","satrw.info.central.3","satrw.info.central.4"]},{"id":"satrw.info.inference","name":"Inferences","skills":{"infer":["completing an argument with a supported inference","Predict the ending from the facts given. Choose the most cautious statement that must follow; reject anything that needs outside knowledge."]},
"q":["satrw.info.inference.1","satrw.info.inference.2","satrw.info.inference.3","satrw.info.inference.4"]},{"id":"satrw.info.evidence","name":"Command of evidence","skills":{"text":["choosing textual evidence for a claim","Underline the exact claim, including limits such as \"only\" or \"more than\". Evidence must touch every part of it."],"quant":["using data from a table to support a claim","Check that the numbers are read correctly and that they answer the claim. A true figure can still be irrelevant."]},
"q":["satrw.info.evidence.1","satrw.info.evidence.2","satrw.info.evidence.3","satrw.info.evidence.4"]}]},{"id":"craft","name":"Craft and Structure","level":"","lessons":[{"id":"satrw.craft.words","name":"Words in context","skills":{"precise":["choosing the most precise word","Cover the choices and write your own word for the blank first. Then pick the option closest to it in meaning and tone."],"meaning":["working out meaning from context","Look for the clue: a definition, contrast or example nearby. Test each option by reading it back in the sentence."]},
"q":["satrw.craft.words.1","satrw.craft.words.2","satrw.craft.words.3","satrw.craft.words.4","satrw.craft.words.5"]},{"id":"satrw.craft.structure","name":"Text structure, purpose and cross-text connections","skills":{"purpose":["identifying purpose and structure","Describe what each sentence does (introduces, questions, gives an example), not what it says. Match that sequence."],"cross":["connecting two texts","Write each author's position in five words. Then ask what the second author would say about one specific claim of the first."]},
"q":["satrw.craft.structure.1","satrw.craft.structure.2","satrw.craft.structure.3","satrw.craft.structure.4"]}]},{"id":"expression","name":"Expression of Ideas","level":"","lessons":[{"id":"satrw.expression.transitions","name":"Transitions","skills":{"trans":["choosing logical transitions","Name the relationship between the two sentences first (contrast, cause, addition, example, sequence). Only then look at the choices."]},
"q":["satrw.expression.transitions.1","satrw.expression.transitions.2","satrw.expression.transitions.3","satrw.expression.transitions.4","satrw.expression.transitions.5"]},{"id":"satrw.expression.synthesis","name":"Rhetorical synthesis","skills":{"goal":["selecting notes that meet a stated goal","Read the goal before the notes. Tick each demand in the goal; the right choice meets all of them, and the traps are true but off-target."]},
"q":["satrw.expression.synthesis.1","satrw.expression.synthesis.2","satrw.expression.synthesis.3","satrw.expression.synthesis.4"]}]},{"id":"conventions","name":"Standard English Conventions","level":"","lessons":[{"id":"satrw.conventions.boundaries","name":"Boundaries (sentence punctuation)","skills":{"join":["joining and separating clauses","Check whether each side can stand alone. Two complete sentences need a full stop, a semicolon, or a comma with a conjunction."],"extra":["punctuating extra information and lists","Extra information needs a matching pair: two commas, two dashes or two brackets. A colon must follow a complete sentence."]},
"q":["satrw.conventions.boundaries.1","satrw.conventions.boundaries.2","satrw.conventions.boundaries.3","satrw.conventions.boundaries.4","satrw.conventions.boundaries.5"]},{"id":"satrw.conventions.form","name":"Form, structure and sense","skills":{"agree":["making subjects, verbs and pronouns agree","Cross out everything between the subject and the verb, then read them together."],"verb":["choosing verb tense and form","Find the time markers and the other verbs in the text; the tense has to fit that timeline. Every sentence needs one finite verb."],"modifier":["placing modifiers and possessives correctly","An opening phrase must describe the noun right after the comma. For possessives, ask who owns it and how many there are."]},
"q":["satrw.conventions.form.1","satrw.conventions.form.2","satrw.conventions.form.3","satrw.conventions.form.4","satrw.conventions.form.5"]}]}]},{"id":"satm","name":"SAT Math","lang":"en","note":"Digital SAT, four Math domains","topics":[{"id":"algebra","name":"Algebra","level":"","lessons":[{"id":"satm.algebra.lineq","name":"Linear equations in one variable","skills":{"solve":["solving linear equations","Clear brackets and fractions first, then move every variable term to one side. Check by substituting your answer back in."],"count":["deciding how many solutions an equation has","Simplify both sides to ax + b. Different a: one solution. Same a, different b: none. Both the same: infinitely many."],"model":["turning a word problem into an equation","Name the unknown, find the fixed part and the per-unit part, and write \"fixed + rate × quantity = total\"."]},
"q":["satm.algebra.lineq.1","satm.algebra.lineq.2","satm.algebra.lineq.3","satm.algebra.lineq.4","satm.algebra.lineq.5","satm.algebra.lineq.6","satm.algebra.lineq.7"]},{"id":"satm.algebra.linfn","name":"Linear functions and inequalities","skills":{"slope":["finding slope and the equation of a line","Slope = change in y ÷ change in x. Then substitute one point to find b. Perpendicular slopes multiply to −1."],"interpret":["interpreting slope and intercept in context","The slope carries \"per\" units; the intercept is the starting value when x = 0."],"ineq":["writing and solving linear inequalities","\"At least\" is ≥ and \"at most\" is ≤. Flip the sign only when you multiply or divide by a negative."]},
"q":["satm.algebra.linfn.1","satm.algebra.linfn.2","satm.algebra.linfn.3","satm.algebra.linfn.4","satm.algebra.linfn.5","satm.algebra.linfn.6","satm.algebra.linfn.7"]},{"id":"satm.algebra.system","name":"Systems of linear equations","skills":{"solve":["solving a system by elimination or substitution","Line up like terms and look for a quick add or subtract. Before solving fully, check whether the question only wants x + y."],"count":["finding the number of solutions of a system","Compare ratios of coefficients. Same slope with different intercepts means parallel lines and no solution."],"model":["building a system from a context","Write one equation for the count of items and one for the total value."]},
"q":["satm.algebra.system.1","satm.algebra.system.2","satm.algebra.system.3","satm.algebra.system.4","satm.algebra.system.5","satm.algebra.system.6"]}]},{"id":"advanced","name":"Advanced Math","level":"","lessons":[{"id":"satm.advanced.quad","name":"Quadratic equations and functions","skills":{"roots":["solving quadratics","Set the equation to zero first. Try factoring; if it does not factor quickly, use the quadratic formula."],"vertex":["finding the vertex, maximum or minimum","The vertex is at x = −b/(2a), halfway between the zeros. Substitute that x to get the maximum or minimum value."],"disc":["using the discriminant","b² − 4ac > 0: two real solutions; = 0: one; < 0: none. A line touching a parabola once means the discriminant is 0."]},
"q":["satm.advanced.quad.1","satm.advanced.quad.2","satm.advanced.quad.3","satm.advanced.quad.4","satm.advanced.quad.5","satm.advanced.quad.6","satm.advanced.quad.7"]},{"id":"satm.advanced.expo","name":"Exponential functions and exponent rules","skills":{"growth":["modelling growth and decay","Growth of r% uses the factor 1 + r/100, decay uses 1 − r/100. The exponent counts how many periods have passed."],"rules":["using exponent and radical rules","Multiply powers: add exponents. Power of a power: multiply. A denominator in the exponent is a root."]},
"q":["satm.advanced.expo.1","satm.advanced.expo.2","satm.advanced.expo.3","satm.advanced.expo.4","satm.advanced.expo.5","satm.advanced.expo.6"]},{"id":"satm.advanced.poly","name":"Equivalent expressions, polynomials and functions","skills":{"equiv":["rewriting expressions","Expand or factor fully, then compare term by term. Plugging in an easy number like x = 2 is a quick check."],"factor":["using zeros and factors","If p(c) = 0 then (x − c) is a factor. The remainder on division by (x − c) is p(c)."],"func":["evaluating and composing functions","Work from the inside out and replace every x with the whole input, in brackets."]},
"q":["satm.advanced.poly.1","satm.advanced.poly.2","satm.advanced.poly.3","satm.advanced.poly.4","satm.advanced.poly.5","satm.advanced.poly.6"]}]},{"id":"psda","name":"Problem-Solving and Data Analysis","level":"","lessons":[{"id":"satm.psda.percent","name":"Ratios, rates and percentages","skills":{"ratio":["working with ratios and unit rates","Write units next to every number and set up the fraction so unwanted units cancel."],"percent":["solving percentage problems","Successive changes multiply: +20% then −20% is 1.2 × 0.8. To undo a change, divide by its factor."]},
"q":["satm.psda.percent.1","satm.psda.percent.2","satm.psda.percent.3","satm.psda.percent.4","satm.psda.percent.5","satm.psda.percent.6"]},{"id":"satm.psda.stats","name":"Statistics and probability","skills":{"center":["working with mean, median and spread","Turn a mean into a total: mean × count. Outliers pull the mean and range but barely move the median."],"prob":["finding probability from a table","Read the condition (\"given that…\") first. It fixes which row or column total goes in the denominator."],"infer":["drawing conclusions from samples and studies","Random selection lets you generalise to the population; random assignment lets you claim cause."]},
"q":["satm.psda.stats.1","satm.psda.stats.2","satm.psda.stats.3","satm.psda.stats.4","satm.psda.stats.5"]}]},{"id":"geo","name":"Geometry and Trigonometry","level":"","lessons":[{"id":"satm.geo.area","name":"Area, volume, angles and triangles","skills":{"area":["finding area and volume","When lengths scale by k, area scales by k² and volume by k³. Write the formula before the numbers."],"tri":["using angle facts and similar triangles","Mark all equal angles on the figure. Match corresponding sides in the same order before writing a proportion."]},
"q":["satm.geo.area.1","satm.geo.area.2","satm.geo.area.3","satm.geo.area.4","satm.geo.area.5","satm.geo.area.6"]},{"id":"satm.geo.trig","name":"Right triangles, trigonometry and circles","skills":{"trig":["using sine, cosine and tangent","Label opposite, adjacent and hypotenuse from the angle you are using. For complementary angles, sin A = cos B."],"circle":["working with circle equations and arcs","Complete the square to reach (x − h)² + (y − k)² = r². Arc length is the same fraction of 2πr as the angle is of 360°."]},
"q":["satm.geo.trig.1","satm.geo.trig.2","satm.geo.trig.3","satm.geo.trig.4","satm.geo.trig.5","satm.geo.trig.6"]}]}]},{"id":"eng","name":"General English","lang":"en","note":"High school, about CEFR A2–B2","topics":[{"id":"grammar","name":"Grammar","level":"","lessons":[{"id":"eng.grammar.tenses","name":"Tenses","skills":{"present":["present simple, continuous and perfect","Look for time words. \"Every day\" → simple, \"now\" → continuous, \"since / for / just / already\" → perfect."],"past":["past simple, continuous and past perfect","Finished time (yesterday, in 2019) → past simple. A longer action in progress → past continuous. The earlier of two past events → past perfect."],"future":["talking about the future","Decision made now → will. Plan or visible evidence → be going to. Fixed arrangement → present continuous."]},
"q":["eng.grammar.tenses.1","eng.grammar.tenses.2","eng.grammar.tenses.3","eng.grammar.tenses.4","eng.grammar.tenses.5","eng.grammar.tenses.6"]},{"id":"eng.grammar.cond","name":"Conditionals and wishes","skills":{"real":["zero and first conditionals","After \"if\" use the present, even for the future. \"Will\" goes in the other half of the sentence."],"unreal":["second and third conditionals, and wishes","Unreal now: if + past, would + verb. Unreal past: if + had + V3, would have + V3. \"Wish\" moves the tense one step back."]},
"q":["eng.grammar.cond.1","eng.grammar.cond.2","eng.grammar.cond.3","eng.grammar.cond.4","eng.grammar.cond.5"]},{"id":"eng.grammar.passive","name":"Passive voice and reported speech","skills":{"passive":["forming the passive","Passive = be + V3. Put \"be\" in the same tense as the active verb."],"report":["reporting statements, questions and commands","Move the tense one step back, change pronouns and time words, and use normal word order in reported questions."]},
"q":["eng.grammar.passive.1","eng.grammar.passive.2","eng.grammar.passive.3","eng.grammar.passive.4","eng.grammar.passive.5"]},{"id":"eng.grammar.sva","name":"Agreement, articles and quantifiers","skills":{"agree":["subject-verb agreement","Find the real subject and ignore the words between it and the verb. Each, every and everyone are singular."],"article":["using a, an, the and no article","First mention or one of many: a/an. Known or unique: the. General plural or uncountable: no article."],"quant":["using quantifiers","Countable: many, few, a few. Uncountable: much, little, a little. \"Few/little\" is negative; \"a few/a little\" is positive."]},
"q":["eng.grammar.sva.1","eng.grammar.sva.2","eng.grammar.sva.3","eng.grammar.sva.4","eng.grammar.sva.5"]},{"id":"eng.grammar.clauses","name":"Relative clauses, gerunds and infinitives","skills":{"relative":["using relative pronouns","who for people, which for things, whose for possession, where for places. Do not repeat the pronoun: \"the book that I bought it\" is wrong."],"gerund":["choosing gerund or infinitive","Learn verbs in groups: enjoy, avoid, finish, suggest + -ing; want, decide, hope, promise + to. After a preposition, always use -ing."]},
"q":["eng.grammar.clauses.1","eng.grammar.clauses.2","eng.grammar.clauses.3","eng.grammar.clauses.4","eng.grammar.clauses.5"]}]},{"id":"vocab","name":"Vocabulary and expressions","level":"","lessons":[{"id":"eng.vocab.colloc","name":"Word choice, collocations and phrasal verbs","skills":{"colloc":["using natural word partnerships","Record words in pairs (make a decision, do homework, heavy rain) instead of single words."],"phrasal":["understanding phrasal verbs","The particle changes the meaning. Learn each phrasal verb inside a full sentence of your own."],"form":["choosing the right word form","Check the slot: before a noun → adjective, after a verb → adverb, after an article → noun."]},
"q":["eng.vocab.colloc.1","eng.vocab.colloc.2","eng.vocab.colloc.3","eng.vocab.colloc.4","eng.vocab.colloc.5","eng.vocab.colloc.6"]},{"id":"eng.vocab.express","name":"Everyday expressions","skills":{"respond":["responding naturally in conversation","Ask what the speaker is doing: offering, asking, complaining, inviting? Then answer that, not just the words."],"register":["choosing the right level of politeness","Longer, less direct requests (\"Would you mind…\", \"I was wondering if…\") are more polite. Match the relationship."]},
"q":["eng.vocab.express.1","eng.vocab.express.2","eng.vocab.express.3","eng.vocab.express.4","eng.vocab.express.5"]}]},{"id":"reading","name":"Reading","level":"","lessons":[{"id":"eng.reading.short","name":"Short texts: announcement, report and narrative","skills":{"detail":["finding specific information","Underline the key word in the question, scan for it or its synonym, then read that whole sentence."],"gist":["understanding main idea and purpose","Ask why the writer wrote this. The first and last sentences usually help most."],"infer":["reading between the lines and guessing words","Use the sentences before and after. The answer needs a clue in the text, not only your own opinion."]},
"q":["eng.reading.short.1","eng.reading.short.2","eng.reading.short.3","eng.reading.short.4","eng.reading.short.5","eng.reading.short.6","eng.reading.short.7"]}]}]},{"id":"ier","name":"IELTS Reading","lang":"en","note":"Academic-style passages, sorted by question type","topics":[{"id":"types","name":"Question types","level":"","lessons":[{"id":"ier.types.tfng","name":"True / False / Not Given and Yes / No / Not Given","skills":{"tfng":["deciding True, False or Not Given","False means the passage says the opposite. Not Given means it neither confirms nor denies. Point to the line; if there is no line, it is Not Given."],"ynng":["recognising the writer's views (Yes / No / Not Given)","Look for opinion language (should, overstated, surely). Separate what the writer believes from what other people are reported to believe."]},
"q":["ier.types.tfng.1","ier.types.tfng.2","ier.types.tfng.3","ier.types.tfng.4","ier.types.tfng.5","ier.types.tfng.6","ier.types.tfng.7","ier.types.tfng.8","ier.types.tfng.9","ier.types.tfng.10"]},{"id":"ier.types.headings","name":"Matching headings","skills":{"head":["matching headings to paragraphs","Read the first and last sentences, then name the paragraph's topic in your own words before you look at the list. Beware of headings that match one detail only."]},
"q":["ier.types.headings.1","ier.types.headings.2","ier.types.headings.3","ier.types.headings.4","ier.types.headings.5","ier.types.headings.6","ier.types.headings.7","ier.types.headings.8","ier.types.headings.9","ier.types.headings.10"]},{"id":"ier.types.complete","name":"Sentence and summary completion","skills":{"gap":["completing sentences with words from the passage","Predict the word type first (noun, number, adjective). Copy the word exactly as it appears and respect the word limit."]},
"q":["ier.types.complete.1","ier.types.complete.2","ier.types.complete.3","ier.types.complete.4","ier.types.complete.5","ier.types.complete.6","ier.types.complete.7"]},{"id":"ier.types.mcq","name":"Multiple choice and matching information","skills":{"mcq":["answering multiple-choice questions","Every option will use words from the passage. Choose by meaning, and check that nothing in the option goes further than the text."],"info":["finding which paragraph contains information","Work out what kind of information is wanted (a reason, a figure, an example) and skim for that, not for the same words."]},
"q":["ier.types.mcq.1","ier.types.mcq.2","ier.types.mcq.3","ier.types.mcq.4","ier.types.mcq.5","ier.types.mcq.6","ier.types.mcq.7"]}]}]},{"id":"iew","name":"IELTS Writing","lang":"en","note":"Auto-marked skills practice, plus full tasks that you mark","topics":[{"id":"skills","name":"Skills practice (marked automatically)","level":"","lessons":[{"id":"iew.skills.t1","name":"Task 1: overview and describing data","skills":{"overview":["writing an overview","Give the two or three biggest patterns without exact figures. Look for the overall direction, the highest and lowest, and any clear exception."],"data":["describing data accurately","Check the preposition (rose by 5 / rose to 5), the unit, and whether the figure is a percentage or a number."],"compare":["comparing instead of listing","Group similar items and link them with while, whereas, twice as many as, followed by."]},
"q":["iew.skills.t1.1","iew.skills.t1.2","iew.skills.t1.3","iew.skills.t1.4","iew.skills.t1.5"]},{"id":"iew.skills.t2","name":"Task 2: thesis, position and paragraphs","skills":{"thesis":["writing a clear thesis","Answer the exact question in one sentence. If it asks \"to what extent\", say how far you agree and why."],"para":["building a developed paragraph","Topic sentence → explanation (why?) → specific example → link back to the question. One main idea per paragraph."],"task":["answering every part of the question","Underline the instruction words. \"Discuss both views and give your own opinion\" needs three things."]},
"q":["iew.skills.t2.1","iew.skills.t2.2","iew.skills.t2.3","iew.skills.t2.4","iew.skills.t2.5"]},{"id":"iew.skills.cohesion","name":"Coherence and cohesion","skills":{"link":["using linking words accurately","Link only where there is a real relationship. Too many linkers at the start of sentences lowers the score."],"ref":["using reference and substitution","Use this/these + noun (\"this trend\"), such, the former and the latter to avoid repeating yourself."]},
"q":["iew.skills.cohesion.1","iew.skills.cohesion.2","iew.skills.cohesion.3","iew.skills.cohesion.4"]},{"id":"iew.skills.gra","name":"Grammar and vocabulary for writing","skills":{"range":["using complex sentences accurately","Aim for accurate variety: one relative clause, one conditional and one participle phrase are better than three broken long sentences."],"lexis":["choosing precise, formal vocabulary","Swap vague words (good, bad, thing, a lot of) for exact ones, and avoid contractions and slang."]},
"q":["iew.skills.gra.1","iew.skills.gra.2","iew.skills.gra.3","iew.skills.gra.4"]}]},{"id":"tasks","name":"Full writing tasks (you mark these)","level":"","lessons":[{"id":"iew.tasks.task1","name":"Academic Task 1 reports","skills":{"t1":["writing a Task 1 report","Check that you have a paraphrased introduction, a clear overview, and body paragraphs that compare key figures."]},
"q":["iew.tasks.task1.1","iew.tasks.task1.2","iew.tasks.task1.3"]},{"id":"iew.tasks.task2","name":"Task 2 essays","skills":{"t2":["writing a Task 2 essay","Check that your position is clear from the introduction on, that each body paragraph develops one idea, and that you answered every part of the question."]},
"q":["iew.tasks.task2.1","iew.tasks.task2.2","iew.tasks.task2.3","iew.tasks.task2.4"]}]}]}],
"passages":{"eng-club":{"title":"Notice: Photography Club","text":"This week's Photography Club meeting has moved from Wednesday to **Friday at 3.30 p.m.** We will meet in the library, not in Room 12, because the room is being painted.\n\nPlease bring three printed photos that you took this month. You do not need your camera. New members are welcome and there is no fee.\n\nNadia, club secretary"},"eng-hornbill":{"title":"Hornbills","text":"Hornbills are large birds found in the forests of Africa and Asia. They are easy to recognise by their long, curved bills. Many species also have a hard growth, called a casque, on top of the bill.\n\nHornbills eat mostly fruit. After eating, they fly long distances and drop the seeds far from the parent tree. For this reason, some scientists call them the farmers of the forest.\n\nTheir nesting habits are unusual. The female enters a hole in a living tree and closes the entrance with mud, leaving only a narrow opening. For weeks the male brings food to her and the chicks through this gap. This makes the family **vulnerable**: if the male is killed by hunters, the female and chicks may starve."},"eng-river":{"title":"The Crocodile","text":"Dimas had never been fishing before, and he had not slept well. His cousins had told him stories about the river all evening.\n\nThe water was grey and still when Grandfather pushed the boat away from the bank. For an hour nothing happened. Then Dimas saw it: something long and dark, drifting slowly towards them.\n\n\"Crocodile!\" he shouted, and dropped his rod into the water.\n\nGrandfather did not even stand up. He reached out with his paddle and gently pushed the thing away. It rolled over and showed a row of pale mushrooms.\n\n\"In fifty years,\" he said, \"I have never seen a log bite anyone.\"\n\nDimas felt his face grow hot. Then he began to laugh, and he could not stop."},"ier-subak":{"title":"The Temples That Manage Water","text":"**A** For about a thousand years, farmers on the volcanic slopes of Bali have grown rice on terraces cut into the hills. The water that feeds these terraces comes from crater lakes and rivers, and passes through tunnels and canals from one farmer's land to the next. All the farmers who take water from the same source belong to a group called a *subak*. Each has one vote, whatever the size of the farm.\n\n**B** Because those upstream could easily take more than their share, the system depends on cooperation. Representatives of the subaks meet at water temples, where priests and farmers together fix the dates on which each group will flood, plant and rest its fields. The calendar does more than share out water. When a whole hillside is harvested and left dry at the same time, rats and insects have no food and nowhere to go, and their numbers fall. Farmers downstream, who need water, and farmers upstream, who fear pests, both gain from keeping to the plan.\n\n**C** In the 1970s, officials encouraged Balinese farmers to plant new, fast-growing varieties of rice as often as they could, and to ignore the temple calendar. At first, harvests rose. Within a few years, however, the results were alarming. With no shared resting period, brown planthoppers and rats moved from one green field to the next. Water ran short because everyone wanted it at once. Farmers spent more and more on chemicals, and still lost much of their crop.\n\n**D** The anthropologist Stephen Lansing, who had been studying the temples, suspected that they were doing practical work that outsiders had mistaken for ritual alone. Together with the ecologist James Kremer, he built a computer model of 172 subaks along two rivers, and tested different ways of coordinating them. When every subak acted alone, pests spread; when all planted on the same day, water ran out. The pattern that gave the best harvests closely matched the network of temples. The traditional schedule, in other words, came close to the best that could be achieved. By the end of the 1980s officials had dropped their objections, and in 2012 UNESCO added the subak landscape to its World Heritage List."},"ier-reef":{"title":"The Sound of a Living Reef","text":"**A** Divers often describe the sea as silent, but this says more about human ears than about the sea. A healthy coral reef is one of the noisiest places in the sea. Snapping shrimp produce a constant crackle, like fat in a frying pan, by closing their claws so fast that a bubble forms and collapses. Fish grunt, whoop and purr to defend their territory or attract a mate. Together these sounds can be detected several kilometres away.\n\n**B** For some animals, the noise is a signpost. Most reef fish spend their first weeks as larvae in the open ocean, where there is more to eat and less to fear. When the time comes to settle, they must find a reef, often in the dark. Experiments have shown that many of them swim towards the crackle of a living reef, and that they prefer the sound of a healthy reef to that of a damaged one.\n\n**C** This makes sound useful to scientists too. By leaving underwater microphones, or hydrophones, on the seabed, researchers can follow a reef day and night without disturbing it. A reef that has been damaged by bleaching becomes quieter, and the mix of sounds becomes less varied as species disappear. Computers can now be trained to tell a healthy reef from a poor one after hearing recordings only a minute long.\n\n**D** If silence keeps young fish away, could noise bring them back? One team placed loudspeakers on patches of dead coral and played recordings of a healthy reef for forty days. Twice as many fish arrived on these patches as on similar patches without sound, and they stayed. The number of species was higher too, and included fish that eat seaweed and so clear space in which new coral can grow.\n\n**E** The researchers are careful not to claim too much. A loudspeaker can invite fish back, but it cannot cool the water or make a dead coral grow. If the seas continue to warm, a reef that has been filled with fish may simply bleach again. Sound, they suggest, is best seen as one tool among several, to be used where fishing is controlled and the water is clean, while the larger problem is dealt with elsewhere."},"ier-bored":{"title":"In Defence of Boredom","text":"**A** \"Only boring people get bored,\" parents have told their children for generations. The accusation is unfair. Boredom is not a fault of character but a signal, much like hunger: it tells us that what we are doing no longer satisfies us, and pushes us to look for something that will. The question is not how to avoid the signal but what we do when it arrives.\n\n**B** Psychologists at a British university tested the effect of a dull task on creativity. They asked one group of volunteers to copy numbers from a telephone directory for fifteen minutes. A second group went straight to the next stage, in which everyone had to think of as many uses as possible for a pair of plastic cups. The bored group produced more ideas. In a further experiment, some volunteers only read the numbers instead of writing them down, a task that was even more passive. They did better still.\n\n**C** Why should this be? When the outside world offers too little, attention turns inward. The mind begins to wander, joining memories, plans and odd fragments in ways that it would never attempt while busy. It is searching for something more interesting than the task in front of it, and sometimes it finds it. Seen in this light, the habit of reaching for a phone at every bus stop is a poor bargain. It relieves the discomfort, but ends the search before it has begun.\n\n**D** None of this means that more boredom is always better. People who are bored often and for long periods, in jobs or places that they cannot leave, are more likely to overeat, to gamble and to take risks. The benefits seem to belong to short spells of boredom in lives that are otherwise full enough. What we should protect, then, is not boredom itself but the small gaps in the day, a walk, a queue, a train window, in which the mind has nothing to do and is allowed to do it."}},
"q":{
"chem.atom.konfig.1":{"t":"mcq","s":"partikel",
"q":"Jumlah proton, neutron, dan elektron dalam ion $\\ce{^{56}_{26}Fe^{3+}}$ berturut-turut adalah …","o":["26, 30, 29","26, 56, 23","26, 30, 23","23, 30, 26","26, 30, 26"],"x":"Proton = nomor atom = 26. Neutron = 56 − 26 = 30. Ion bermuatan 3+ kehilangan 3 elektron, jadi elektronnya 26 − 3 = 23.","fam":"f1","l":"chem.atom.konfig","a":2,"w":{"0":"Muatan positif berarti elektron berkurang, bukan bertambah.","1":"Angka di atas adalah nomor massa (proton + neutron), bukan jumlah neutron.","3":"Proton tidak berubah ketika atom menjadi ion.","4":"Ini jumlah elektron atom netral. Ion positif sudah melepas elektron."}},
"chem.atom.konfig.2":{"t":"mcq","s":"partikel",
"q":"Jumlah proton, neutron, dan elektron dalam ion $\\ce{^{27}_{13}Al^{3+}}$ berturut-turut adalah …","o":["13, 14, 10","13, 14, 13","13, 27, 10","10, 14, 13","13, 14, 16"],"x":"Proton = nomor atom = 13. Neutron = 27 − 13 = 14. Ion bermuatan 3+ kehilangan 3 elektron, jadi elektronnya 13 − 3 = 10.","fam":"f1","l":"chem.atom.konfig","a":0,"w":{"1":"Ini jumlah elektron atom netral. Ion positif sudah melepas elektron.","2":"Angka di atas adalah nomor massa (proton + neutron), bukan jumlah neutron.","3":"Proton tidak berubah ketika atom menjadi ion.","4":"Muatan positif berarti elektron berkurang, bukan bertambah."}},
"chem.atom.konfig.3":{"t":"mcq","s":"partikel",
"q":"Jumlah proton, neutron, dan elektron dalam ion $\\ce{^{40}_{20}Ca^{2+}}$ berturut-turut adalah …","o":["18, 20, 20","20, 20, 22","20, 20, 18","20, 20, 20","20, 40, 18"],"x":"Proton = nomor atom = 20. Neutron = 40 − 20 = 20. Ion bermuatan 2+ kehilangan 2 elektron, jadi elektronnya 20 − 2 = 18.","fam":"f1","l":"chem.atom.konfig","a":2,"w":{"0":"Proton tidak berubah ketika atom menjadi ion.","1":"Muatan positif berarti elektron berkurang, bukan bertambah.","3":"Ini jumlah elektron atom netral. Ion positif sudah melepas elektron.","4":"Angka di atas adalah nomor massa (proton + neutron), bukan jumlah neutron."}},
"chem.atom.konfig.4":{"t":"mcq","s":"konfig",
"q":"Konfigurasi elektron ion $\\ce{Fe^{3+}}$ (nomor atom Fe = 26) adalah …","o":["$[\\ce{Ar}]\\,3d^3\\,4s^2$","$[\\ce{Ar}]\\,3d^5$","$[\\ce{Ar}]\\,3d^4\\,4s^1$","$[\\ce{Ar}]\\,3d^6\\,4s^2$","$[\\ce{Ar}]\\,3d^6$"],"x":"Fe netral: $[\\ce{Ar}]\\,3d^6\\,4s^2$. Tiga elektron yang dilepas adalah dua dari 4s lalu satu dari 3d, sehingga tersisa $[\\ce{Ar}]\\,3d^5$.","d":2,"l":"chem.atom.konfig","a":1,"w":{"0":"Elektron 4s dilepas lebih dulu daripada elektron 3d."}},
"chem.atom.konfig.5":{"t":"mcq","s":"konfig",
"q":"Unsur dengan nomor atom 24 (Cr) memiliki konfigurasi elektron keadaan dasar …","o":["$[\\ce{Ar}]\\,3d^6$","$[\\ce{Ar}]\\,3d^4\\,4s^2$","$[\\ce{Ar}]\\,3d^3\\,4s^2\\,4p^1$","$[\\ce{Ar}]\\,3d^5\\,4s^1$","$[\\ce{Ar}]\\,4s^2\\,4p^4$"],"x":"Subkulit d setengah penuh ($3d^5$) lebih stabil, sehingga satu elektron 4s berpindah ke 3d.","d":2,"l":"chem.atom.konfig","a":3,"w":{"1":"Aturan penuh/setengah penuh berlaku di sini: 3d⁵ lebih stabil."}},
"chem.atom.konfig.6":{"t":"mcq","s":"kuantum",
"q":"Elektron terakhir suatu atom terletak pada $3p^4$. Dengan elektron pertama mengisi $m=-1$ dan spin $+\\tfrac12$ lebih dulu, keempat bilangan kuantumnya adalah …","o":["$n=3,\\ l=1,\\ m=0,\\ s=-\\tfrac12$","$n=3,\\ l=1,\\ m=+1,\\ s=+\\tfrac12$","$n=3,\\ l=1,\\ m=-1,\\ s=-\\tfrac12$","$n=3,\\ l=2,\\ m=-1,\\ s=-\\tfrac12$","$n=3,\\ l=0,\\ m=0,\\ s=-\\tfrac12$"],"x":"Subkulit p berarti $l=1$. Tiga elektron pertama mengisi $m=-1,0,+1$ dengan spin $+\\tfrac12$; elektron keempat kembali ke $m=-1$ dengan spin $-\\tfrac12$.","d":3,"l":"chem.atom.konfig","a":2,"w":{}},
"chem.atom.periodik.1":{"t":"mcq","s":"letak",
"q":"Unsur X mempunyai nomor atom 17. Letak X dalam tabel periodik adalah …","o":["golongan VIIB, periode 3","golongan VIIA, periode 3","golongan VIIA, periode 2","golongan IIIA, periode 7","golongan VA, periode 3"],"x":"Konfigurasi: $[\\ce{Ne}]\\,3s^2\\,3p^5$. Kulit terluar 3 (periode 3) dengan 7 elektron valensi (golongan VIIA).","l":"chem.atom.periodik","a":1,"w":{}},
"chem.atom.periodik.2":{"t":"mcq","s":"letak",
"q":"Ion $\\ce{Y^{2+}}$ memiliki konfigurasi elektron $1s^2\\,2s^2\\,2p^6\\,3s^2\\,3p^6$. Unsur Y terletak pada …","o":["golongan IIA, periode 4","golongan IIA, periode 3","golongan VIA, periode 3","golongan VIIIA, periode 3","golongan IVA, periode 4"],"x":"Ion memiliki 18 elektron, maka atom Y memiliki 20 elektron: $[\\ce{Ar}]\\,4s^2$, yaitu golongan IIA periode 4.","d":2,"l":"chem.atom.periodik","a":0,"w":{"2":"Ion 2+ berarti atom netralnya punya elektron lebih banyak, bukan lebih sedikit.","3":"Itu letak unsur dengan 18 elektron. Y kehilangan 2 elektron, jadi nomor atomnya 20."}},
"chem.atom.periodik.3":{"t":"mcq","s":"tren",
"q":"Urutan jari-jari atom dari yang terbesar untuk unsur Na, Mg, Al, dan Cl adalah …","o":["Na > Mg > Al > Cl","Cl > Al > Mg > Na","Al > Mg > Na > Cl","Mg > Na > Al > Cl","Na > Al > Mg > Cl"],"x":"Keempatnya seperiode. Dari kiri ke kanan muatan inti efektif naik sehingga jari-jari mengecil.","l":"chem.atom.periodik","a":0,"w":{"1":"Elektron bertambah, tetapi muatan inti juga bertambah dan menarik kulit yang sama lebih kuat."}},
"chem.atom.periodik.4":{"t":"mcq","s":"tren",
"q":"Jari-jari partikel $\\ce{Na+}$, $\\ce{Mg^{2+}}$, $\\ce{F-}$, dan $\\ce{O^{2-}}$ (semuanya memiliki 10 elektron) dari yang terkecil adalah …","o":["$\\ce{Mg^{2+}} < \\ce{Na+} < \\ce{O^{2-}} < \\ce{F-}$","$\\ce{F-} < \\ce{O^{2-}} < \\ce{Na+} < \\ce{Mg^{2+}}$","$\\ce{Na+} < \\ce{Mg^{2+}} < \\ce{O^{2-}} < \\ce{F-}$","$\\ce{O^{2-}} < \\ce{F-} < \\ce{Na+} < \\ce{Mg^{2+}}$","$\\ce{Mg^{2+}} < \\ce{Na+} < \\ce{F-} < \\ce{O^{2-}}$"],"x":"Untuk partikel isoelektronik, makin banyak proton makin kuat tarikan inti dan makin kecil jari-jarinya: Mg (12), Na (11), F (9), O (8).","d":3,"l":"chem.atom.periodik","a":4,"w":{}},
"chem.atom.periodik.5":{"t":"mcq","s":"tren",
"q":"Data energi ionisasi suatu unsur (kJ/mol) berturut-turut: 738; 1.451; 7.733; 10.540. Unsur tersebut paling mungkin terletak pada golongan …","o":["IA","IIA","IIIA","VIIA","IVA"],"x":"Lonjakan besar terjadi dari energi ionisasi ke-2 ke ke-3. Artinya elektron ketiga berasal dari kulit yang lebih dalam, jadi elektron valensinya 2.","d":2,"l":"chem.atom.periodik","a":1,"w":{}},
"chem.ikatan.ikat.1":{"t":"mcq","s":"jenis",
"q":"Zat X meleleh pada 801 °C, rapuh, tidak menghantarkan listrik saat padat, tetapi menghantarkan listrik saat meleleh. Ikatan dalam zat X adalah …","o":["ikatan logam","ikatan kovalen nonpolar","ikatan hidrogen","ikatan kovalen polar","ikatan ion"],"x":"Ion-ion terkunci dalam kisi padat sehingga tidak menghantar, lalu bebas bergerak ketika meleleh. Itu ciri khas senyawa ion.","l":"chem.ikatan.ikat","a":4,"w":{"0":"Logam menghantarkan listrik juga dalam wujud padat dan dapat ditempa."}},
"chem.ikatan.ikat.2":{"t":"mcq","s":"jenis",
"q":"Pasangan senyawa yang keduanya berikatan kovalen adalah …","o":["$\\ce{H2O}$ dan $\\ce{KBr}$","$\\ce{CaCl2}$ dan $\\ce{K2O}$","$\\ce{MgO}$ dan $\\ce{CO2}$","$\\ce{NH3}$ dan $\\ce{CCl4}$","$\\ce{NaCl}$ dan $\\ce{HCl}$"],"x":"N, H, C, dan Cl semuanya nonlogam sehingga berbagi elektron. Pilihan lain memuat logam Na, Mg, K, atau Ca.","l":"chem.ikatan.ikat","a":3,"w":{}},
"chem.ikatan.ikat.3":{"t":"mcq","s":"bentuk",
"q":"Bentuk molekul $\\ce{NH3}$ (nomor atom N = 7, H = 1) adalah …","o":["linear","trigonal planar","trigonal piramida","tetrahedral","bentuk V"],"x":"N memiliki 3 PEI dan 1 PEB (tipe AX₃E). PEB mendorong ketiga ikatan sehingga terbentuk trigonal piramida.","l":"chem.ikatan.ikat","a":2,"w":{"1":"Itu bentuk untuk tiga pasangan ikatan tanpa pasangan bebas. N masih punya satu PEB."}},
"chem.ikatan.ikat.4":{"t":"mcq","s":"polar",
"q":"Molekul berikut yang bersifat nonpolar meskipun ikatannya polar adalah …","o":["$\\ce{NH3}$","$\\ce{SO2}$","$\\ce{CO2}$","$\\ce{HCl}$","$\\ce{H2O}$"],"x":"$\\ce{CO2}$ linear dan simetris, jadi kedua momen dipol C=O saling meniadakan.","d":2,"l":"chem.ikatan.ikat","a":2,"w":{}},
"chem.ikatan.ikat.5":{"t":"mcq","s":"polar",
"q":"Titik didih $\\ce{HF}$ (20 °C) jauh lebih tinggi daripada $\\ce{HCl}$ (−85 °C) karena …","o":["gaya London pada $\\ce{HF}$ lebih kuat","$\\ce{HCl}$ bersifat nonpolar","antarmolekul $\\ce{HF}$ terdapat ikatan hidrogen","massa molekul $\\ce{HF}$ lebih besar","$\\ce{HF}$ merupakan senyawa ion"],"x":"H yang terikat pada F, O, atau N dapat membentuk ikatan hidrogen, gaya antarmolekul yang jauh lebih kuat daripada dipol-dipol biasa.","d":2,"l":"chem.ikatan.ikat","a":2,"w":{"3":"Justru massa molekul HF (20) lebih kecil daripada HCl (36,5)."}},
"chem.stoik.mol.1":{"t":"mcq","s":"konversi",
"q":"Jumlah molekul dalam $9$ gram $\\ce{H2O}$ ($M_r = 18$; $L = 6{,}02\\times10^{23}$) adalah …","o":["$3{,}01 \\times 10^{23}$","$1{,}2 \\times 10^{24}$","$0{,}5 \\times 10^{-23}$","$5{,}42 \\times 10^{24}$"],"x":"$n = \\dfrac{9}{18} = 0{,}5$ mol, sehingga jumlah molekul $= 0{,}5 \\times 6{,}02\\times10^{23} = 3{,}01 \\times 10^{23}$.","fam":"f2","l":"chem.stoik.mol","a":0,"w":{"1":"Kamu membagi bilangan Avogadro dengan mol. Seharusnya dikali.","2":"Bilangan Avogadro berpangkat positif 23.","3":"Massa langsung dikali L. Ubah dulu gram menjadi mol."}},
"chem.stoik.mol.2":{"t":"mcq","s":"konversi",
"q":"Jumlah molekul dalam $8{,}8$ gram $\\ce{CO2}$ ($M_r = 44$; $L = 6{,}02\\times10^{23}$) adalah …","o":["$1{,}2 \\times 10^{23}$","$0{,}2 \\times 10^{-23}$","$3{,}01 \\times 10^{24}$","$5{,}3 \\times 10^{24}$"],"x":"$n = \\dfrac{8{,}8}{44} = 0{,}2$ mol, sehingga jumlah molekul $= 0{,}2 \\times 6{,}02\\times10^{23} = 1{,}2 \\times 10^{23}$.","fam":"f2","l":"chem.stoik.mol","a":0,"w":{"1":"Bilangan Avogadro berpangkat positif 23.","2":"Kamu membagi bilangan Avogadro dengan mol. Seharusnya dikali.","3":"Massa langsung dikali L. Ubah dulu gram menjadi mol."}},
"chem.stoik.mol.3":{"t":"mcq","s":"konversi",
"q":"Jumlah molekul dalam $6{,}8$ gram $\\ce{NH3}$ ($M_r = 17$; $L = 6{,}02\\times10^{23}$) adalah …","o":["$2{,}41 \\times 10^{23}$","$4{,}09 \\times 10^{24}$","$0{,}4 \\times 10^{-23}$","$1{,}51 \\times 10^{24}$"],"x":"$n = \\dfrac{6{,}8}{17} = 0{,}4$ mol, sehingga jumlah molekul $= 0{,}4 \\times 6{,}02\\times10^{23} = 2{,}41 \\times 10^{23}$.","fam":"f2","l":"chem.stoik.mol","a":0,"w":{"1":"Massa langsung dikali L. Ubah dulu gram menjadi mol.","2":"Bilangan Avogadro berpangkat positif 23.","3":"Kamu membagi bilangan Avogadro dengan mol. Seharusnya dikali."}},
"chem.stoik.mol.4":{"t":"short","s":"konversi",
"q":"Berapa liter volume $16$ gram gas $\\ce{SO2}$ ($M_r = 64$) pada keadaan STP (0 °C, 1 atm; volume molar 22,4 L/mol)?","n":5.6,"x":"$n = \\dfrac{16}{64} = 0{,}25$ mol. $V = 0{,}25 \\times 22{,}4 = 5{,}6$ L.","tol":0.05,"unit":"L","fam":"f3","l":"chem.stoik.mol"},
"chem.stoik.mol.5":{"t":"short","s":"konversi",
"q":"Berapa liter volume $22$ gram gas $\\ce{CO2}$ ($M_r = 44$) pada keadaan STP (0 °C, 1 atm; volume molar 22,4 L/mol)?","n":11.2,"x":"$n = \\dfrac{22}{44} = 0{,}5$ mol. $V = 0{,}5 \\times 22{,}4 = 11{,}2$ L.","tol":0.05,"unit":"L","fam":"f3","l":"chem.stoik.mol"},
"chem.stoik.mol.6":{"t":"mcq","s":"rumus",
"q":"Suatu senyawa mengandung 40% C, 6,7% H, dan 53,3% O ($A_r$ C = 12, H = 1, O = 16) dengan $M_r = 180$. Rumus molekulnya adalah …","o":["$\\ce{C6H12O6}$","$\\ce{C3H6O3}$","$\\ce{C2H4O2}$","$\\ce{CH2O}$","$\\ce{C12H22O11}$"],"x":"Perbandingan mol C : H : O $= \\frac{40}{12} : \\frac{6{,}7}{1} : \\frac{53{,}3}{16} \\approx 1:2:1$. Rumus empiris $\\ce{CH2O}$ (massa 30), $180/30 = 6$, jadi $\\ce{C6H12O6}$.","d":2,"l":"chem.stoik.mol","a":0,"w":{"3":"Ini rumus empirisnya. Lanjutkan dengan membandingkan terhadap Mr = 180."}},
"chem.stoik.pembatas.1":{"t":"mcq","s":"batas",
"q":"Sebanyak $0{,}4$ mol $\\ce{N2}$ direaksikan dengan $0{,}9$ mol $\\ce{H2}$ menurut reaksi $\\ce{N2 + 3H2 -> 2NH3}$. Pereaksi pembatas dan jumlah $\\ce{NH3}$ yang terbentuk adalah …","o":["$\\ce{H2}$; $0{,}9$ mol","$\\ce{N2}$; $0{,}8$ mol","$\\ce{H2}$; $0{,}6$ mol","$\\ce{N2}$; $0{,}4$ mol"],"x":"$\\ce{N2}$: $0{,}4/1 = 0{,}4$; $\\ce{H2}$: $0{,}9/3 = 0{,}3$ (lebih kecil, jadi pembatas). Mol $\\ce{NH3} = \\frac23 \\times 0{,}9 = 0{,}6$ mol.","d":2,"fam":"f4","l":"chem.stoik.pembatas","a":2,"w":{"0":"Pereaksi pembatasnya benar, tetapi perbandingan koefisien H₂ : NH₃ adalah 3 : 2.","1":"N₂ memang lebih sedikit molnya, tetapi H₂ dipakai tiga kali lebih banyak. Bandingkan mol ÷ koefisien."}},
"chem.stoik.pembatas.2":{"t":"mcq","s":"batas",
"q":"Sebanyak $0{,}5$ mol $\\ce{N2}$ direaksikan dengan $1{,}2$ mol $\\ce{H2}$ menurut reaksi $\\ce{N2 + 3H2 -> 2NH3}$. Pereaksi pembatas dan jumlah $\\ce{NH3}$ yang terbentuk adalah …","o":["$\\ce{N2}$; $0{,}5$ mol","$\\ce{N2}$; $1$ mol","$\\ce{H2}$; $0{,}8$ mol","$\\ce{H2}$; $1{,}2$ mol"],"x":"$\\ce{N2}$: $0{,}5/1 = 0{,}5$; $\\ce{H2}$: $1{,}2/3 = 0{,}4$ (lebih kecil, jadi pembatas). Mol $\\ce{NH3} = \\frac23 \\times 1{,}2 = 0{,}8$ mol.","d":2,"fam":"f4","l":"chem.stoik.pembatas","a":2,"w":{"1":"N₂ memang lebih sedikit molnya, tetapi H₂ dipakai tiga kali lebih banyak. Bandingkan mol ÷ koefisien.","3":"Pereaksi pembatasnya benar, tetapi perbandingan koefisien H₂ : NH₃ adalah 3 : 2."}},
"chem.stoik.pembatas.3":{"t":"short","s":"hasil",
"q":"Sebanyak 5,4 gram Al ($A_r = 27$) direaksikan dengan larutan HCl berlebih: $\\ce{2Al + 6HCl -> 2AlCl3 + 3H2}$. Berapa liter gas $\\ce{H2}$ yang terbentuk pada STP (22,4 L/mol)?","n":6.72,"x":"Mol Al $= 5{,}4/27 = 0{,}2$. Mol $\\ce{H2} = \\frac32 \\times 0{,}2 = 0{,}3$. Volume $= 0{,}3 \\times 22{,}4 = 6{,}72$ L.","tol":0.03,"unit":"L","l":"chem.stoik.pembatas"},
"chem.stoik.pembatas.4":{"t":"mcq","s":"hasil",
"q":"Sebanyak 4 gram $\\ce{CH4}$ ($M_r=16$) dibakar dengan 12 gram $\\ce{O2}$ ($M_r=32$): $\\ce{CH4 + 2O2 -> CO2 + 2H2O}$. Massa $\\ce{CH4}$ yang tersisa adalah …","o":["2 gram","1 gram","0,25 gram","0 gram","3 gram"],"x":"$\\ce{CH4}$ = 0,25 mol; $\\ce{O2}$ = 0,375 mol. $\\ce{O2}$ habis dan memakai $0{,}1875$ mol $\\ce{CH4}$. Sisa $0{,}0625$ mol $\\times 16 = 1$ gram.","d":3,"l":"chem.stoik.pembatas","a":1,"w":{"3":"CH₄ bukan pereaksi pembatas: 0,375 mol O₂ hanya cukup untuk 0,1875 mol CH₄."}},
"chem.stoik.pembatas.5":{"t":"mcq","s":"persen",
"q":"Pemanasan 50 gram $\\ce{CaCO3}$ ($M_r=100$) menghasilkan 21 gram $\\ce{CaO}$ ($M_r=56$) menurut $\\ce{CaCO3 -> CaO + CO2}$. Persen hasilnya adalah …","o":["56%","84%","42%","37,5%","75%"],"x":"Teoretis: $0{,}5$ mol $\\ce{CaO} = 28$ gram. Persen hasil $= 21/28 \\times 100\\% = 75\\%$.","d":2,"l":"chem.stoik.pembatas","a":4,"w":{"2":"Ini 21 ÷ 50. Pembandingnya harus hasil teoretis CaO, bukan massa CaCO₃."}},
"chem.termo.kalor.1":{"t":"mcq","s":"jenis",
"q":"Ketika amonium klorida dilarutkan dalam air, dinding gelas terasa dingin. Pernyataan yang tepat adalah …","o":["reaksi endoterm, sistem melepas kalor, ΔH < 0","reaksi eksoterm, sistem menyerap kalor, ΔH > 0","reaksi eksoterm, sistem melepas kalor, ΔH < 0","tidak terjadi perpindahan kalor","reaksi endoterm, sistem menyerap kalor, ΔH > 0"],"x":"Kalor mengalir dari lingkungan (gelas, tangan) ke sistem, sehingga lingkungan mendingin dan ΔH positif.","l":"chem.termo.kalor","a":4,"w":{"2":"Kalau sistem melepas kalor, gelas akan terasa hangat."}},
"chem.termo.kalor.2":{"t":"mcq","s":"jenis",
"q":"Pada diagram tingkat energi reaksi eksoterm, …","o":["entalpi produk lebih rendah daripada entalpi pereaksi","energi aktivasinya selalu nol","entalpi produk lebih tinggi daripada entalpi pereaksi","entalpi produk sama dengan entalpi pereaksi","ΔH bernilai positif"],"x":"Sistem melepas energi, sehingga produk berada pada tingkat entalpi yang lebih rendah dan ΔH negatif.","l":"chem.termo.kalor","a":0,"w":{}},
"chem.termo.kalor.3":{"t":"mcq","s":"kalorimeter",
"q":"Dalam kalorimeter, reaksi yang melibatkan $0{,}05$ mol pereaksi menaikkan suhu $100$ gram larutan sebesar 6 °C. Jika $c = 4{,}2$ J/g·°C dan kapasitas kalor wadah diabaikan, ΔH reaksi per mol adalah …","o":["$-0{,}126$ kJ/mol","$+50{,}4$ kJ/mol","$-50{,}4$ kJ/mol","$-2{,}52$ kJ/mol"],"x":"$q = 100\\times4{,}2\\times6 = 2520$ J $= 2{,}52$ kJ. $\\Delta H = -\\dfrac{2{,}52}{0{,}05} = -50{,}4$ kJ/mol.","d":2,"fam":"f5","l":"chem.termo.kalor","a":2,"w":{"0":"Kalor dikali mol, seharusnya dibagi mol.","1":"Besarnya tepat, tetapi suhu larutan naik berarti reaksi melepas kalor, jadi tandanya negatif.","3":"Ini kalor total. Bagi lagi dengan jumlah mol yang bereaksi."}},
"chem.termo.kalor.4":{"t":"mcq","s":"kalorimeter",
"q":"Dalam kalorimeter, reaksi yang melibatkan $0{,}05$ mol pereaksi menaikkan suhu $200$ gram larutan sebesar 4 °C. Jika $c = 4{,}2$ J/g·°C dan kapasitas kalor wadah diabaikan, ΔH reaksi per mol adalah …","o":["$-67{,}2$ kJ/mol","$-3{,}36$ kJ/mol","$-0{,}168$ kJ/mol","$+67{,}2$ kJ/mol"],"x":"$q = 200\\times4{,}2\\times4 = 3360$ J $= 3{,}36$ kJ. $\\Delta H = -\\dfrac{3{,}36}{0{,}05} = -67{,}2$ kJ/mol.","d":2,"fam":"f5","l":"chem.termo.kalor","a":0,"w":{"1":"Ini kalor total. Bagi lagi dengan jumlah mol yang bereaksi.","2":"Kalor dikali mol, seharusnya dibagi mol.","3":"Besarnya tepat, tetapi suhu larutan naik berarti reaksi melepas kalor, jadi tandanya negatif."}},
"chem.termo.kalor.5":{"t":"mcq","s":"jenis",
"q":"Proses berikut yang bersifat endoterm adalah …","o":["pengembunan uap air","respirasi sel","pembakaran bensin","fotosintesis","pembekuan air"],"x":"Fotosintesis menyerap energi cahaya. Pembakaran, respirasi, pembekuan, dan pengembunan melepas energi.","l":"chem.termo.kalor","a":3,"w":{}},
"chem.termo.hess.1":{"t":"mcq","s":"hess",
"q":"Diketahui:\n$\\ce{C(s) + O2(g) -> CO2(g)}$, $\\Delta H = -394$ kJ\n$\\ce{2CO(g) + O2(g) -> 2CO2(g)}$, $\\Delta H = -566$ kJ\nΔH untuk reaksi $\\ce{C(s) + 1/2 O2(g) -> CO(g)}$ adalah …","o":["+111 kJ","+172 kJ","−677 kJ","−111 kJ","−960 kJ"],"x":"Balik dan bagi dua reaksi kedua: $\\ce{CO2 -> CO + 1/2 O2}$, $\\Delta H = +283$ kJ. Jumlahkan: $-394 + 283 = -111$ kJ.","d":2,"l":"chem.termo.hess","a":3,"w":{"1":"Reaksi kedua juga harus dibagi dua karena targetnya hanya 1 mol CO.","2":"Reaksi kedua dibalik, jadi tanda ΔH-nya juga harus dibalik."}},
"chem.termo.hess.2":{"t":"mcq","s":"hf",
"q":"Diketahui $\\Delta H_f^\\circ$: $\\ce{CH4(g)} = -75$, $\\ce{CO2(g)} = -394$, $\\ce{H2O(l)} = -286$ kJ/mol. ΔH pembakaran 1 mol $\\ce{CH4}$ ($\\ce{CH4 + 2O2 -> CO2 + 2H2O}$) adalah …","o":["−891 kJ","−605 kJ","+891 kJ","−755 kJ","−1.041 kJ"],"x":"$\\Delta H = [-394 + 2(-286)] - [-75 + 0] = -966 + 75 = -891$ kJ.","d":2,"l":"chem.termo.hess","a":0,"w":{"1":"Koefisien H₂O adalah 2, jadi ΔHf-nya harus dikali 2.","2":"Urutannya produk dikurangi pereaksi.","4":"ΔHf CH₄ harus dikurangkan: −(−75) = +75."}},
"chem.termo.hess.3":{"t":"mcq","s":"ikatan",
"q":"Energi ikatan rata-rata (kJ/mol): H–H = 436, Cl–Cl = 242, H–Cl = 431. ΔH reaksi $\\ce{H2 + Cl2 -> 2HCl}$ adalah …","o":["−1.540 kJ","−247 kJ","+247 kJ","−184 kJ","+184 kJ"],"x":"$\\Delta H = (436 + 242) - 2(431) = 678 - 862 = -184$ kJ.","l":"chem.termo.hess","a":3,"w":{"2":"Terbentuk 2 mol HCl, jadi ada dua mol ikatan H–Cl.","4":"Gunakan ikatan yang diputus dikurangi ikatan yang dibentuk."}},
"chem.termo.hess.4":{"t":"mcq","s":"ikatan",
"q":"Energi ikatan (kJ/mol): C=C = 614, C–H = 413, C–C = 348, H–H = 436. ΔH reaksi $\\ce{C2H4 + H2 -> C2H6}$ adalah …","o":["+124 kJ","−124 kJ","−560 kJ","−472 kJ","+702 kJ"],"x":"Diputus: $614 + 4(413) + 436 = 2702$. Dibentuk: $348 + 6(413) = 2826$. $\\Delta H = 2702 - 2826 = -124$ kJ.","d":3,"l":"chem.termo.hess","a":1,"w":{"0":"Tandanya terbalik: diputus dikurangi dibentuk.","4":"C₂H₆ memiliki 6 ikatan C–H, dua lebih banyak daripada C₂H₄."}},
"chem.termo.hess.5":{"t":"mcq","s":"hf",
"q":"Reaksi yang ΔH-nya merupakan entalpi pembentukan standar adalah …","o":["$\\ce{1/2 N2(g) + 3/2 H2(g) -> NH3(g)}$","$\\ce{NH3(g) + HCl(g) -> NH4Cl(s)}$","$\\ce{CO(g) + 1/2 O2(g) -> CO2(g)}$","$\\ce{N2(g) + 3H2(g) -> 2NH3(g)}$","$\\ce{NaOH(aq) + HCl(aq) -> NaCl(aq) + H2O(l)}$"],"x":"Syaratnya: tepat 1 mol senyawa terbentuk dari unsur-unsurnya dalam keadaan standar.","d":2,"l":"chem.termo.hess","a":0,"w":{"3":"Reaksi ini membentuk 2 mol. Entalpi pembentukan selalu untuk 1 mol."}},
"chem.laju.orde.1":{"t":"mcq","s":"orde",
"q":"Data percobaan reaksi $\\ce{2NO + Br2 -> 2NOBr}$ pada suhu tetap ditunjukkan pada tabel. Persamaan lajunya adalah …","o":["$v = k[\\ce{NO}]^{2}[\\ce{Br2}]^{2}$","$v = k[\\ce{NO}][\\ce{Br2}]$","$v = k[\\ce{NO}][\\ce{Br2}]^{2}$","$v = k[\\ce{NO}]^{2}[\\ce{Br2}]$"],"x":"Saat [NO] naik 2 kali ([Br₂] tetap), laju naik 4 kali: orde 2. Saat [Br₂] naik 2 kali ([NO] tetap), laju naik 2 kali: orde 1.","d":2,"tb":{"head":["Percobaan","[NO] (M)","[Br₂] (M)","Laju (M/s)"],"rows":[[1,"0,1","0,1","0,002"],[2,"0,2","0,1","0,008"],[3,"0,1","0,2","0,004"]]},"fam":"f6","l":"chem.laju.orde","a":3,"w":{}},
"chem.laju.orde.2":{"t":"mcq","s":"orde",
"q":"Data percobaan reaksi $\\ce{2NO + Br2 -> 2NOBr}$ pada suhu tetap ditunjukkan pada tabel. Persamaan lajunya adalah …","o":["$v = k[\\ce{NO}][\\ce{Br2}]^{2}$","$v = k[\\ce{NO}][\\ce{Br2}]$","$v = k[\\ce{NO}]^{2}[\\ce{Br2}]^{2}$","$v = k[\\ce{NO}]^{2}[\\ce{Br2}]$"],"x":"Saat [NO] naik 2 kali ([Br₂] tetap), laju naik 2 kali: orde 1. Saat [Br₂] naik 2 kali ([NO] tetap), laju naik 4 kali: orde 2.","d":2,"tb":{"head":["Percobaan","[NO] (M)","[Br₂] (M)","Laju (M/s)"],"rows":[[1,"0,1","0,1","0,002"],[2,"0,2","0,1","0,004"],[3,"0,1","0,2","0,008"]]},"fam":"f6","l":"chem.laju.orde","a":0,"w":{}},
"chem.laju.orde.3":{"t":"short","s":"k",
"q":"Reaksi $\\ce{A + B -> C}$ mempunyai persamaan laju $v = k[\\ce{A}]^2[\\ce{B}]$. Pada [A] = 0,1 M dan [B] = 0,2 M, lajunya $0{,}008$ M/s. Berapa nilai $k$ (dalam $\\text{M}^{-2}\\text{s}^{-1}$)?","n":4,"x":"$k = \\dfrac{0{,}008}{(0{,}1)^2(0{,}2)} = \\dfrac{0{,}008}{0{,}002} = 4$.","tol":0.01,"d":2,"l":"chem.laju.orde"},
"chem.laju.orde.4":{"t":"mcq","s":"k",
"q":"Jika persamaan laju $v = k[\\ce{A}][\\ce{B}]^2$, laju reaksi ketika [A] dijadikan dua kali dan [B] tiga kali semula menjadi …","o":["36 kali","6 kali","9 kali","18 kali","12 kali"],"x":"$2^1 \\times 3^2 = 18$ kali laju semula.","l":"chem.laju.orde","a":3,"w":{"1":"Orde B adalah 2, jadi faktor 3 harus dikuadratkan."}},
"chem.laju.orde.5":{"t":"mcq","s":"orde",
"q":"Grafik laju terhadap konsentrasi pereaksi berupa garis mendatar (laju tetap berapa pun konsentrasinya). Orde reaksi terhadap pereaksi itu adalah …","o":["1","3","0","2","½"],"x":"Laju tidak dipengaruhi konsentrasi, artinya pangkatnya 0.","l":"chem.laju.orde","a":2,"w":{"0":"Orde 1 menghasilkan garis lurus miring melalui titik asal."}},
"chem.laju.faktor.1":{"t":"mcq","s":"tumbukan",
"q":"Katalis mempercepat reaksi karena …","o":["memperbesar ΔH reaksi","menggeser kesetimbangan ke arah produk","memperbesar konsentrasi pereaksi","menyediakan jalur reaksi dengan energi aktivasi lebih rendah","menambah energi kinetik partikel"],"x":"Dengan energi aktivasi yang lebih rendah, lebih banyak tumbukan yang energinya cukup. ΔH dan posisi kesetimbangan tidak berubah.","l":"chem.laju.faktor","a":3,"w":{"4":"Itu pengaruh kenaikan suhu."}},
"chem.laju.faktor.2":{"t":"mcq","s":"tumbukan",
"q":"Serbuk pualam bereaksi lebih cepat dengan HCl daripada kepingan pualam bermassa sama karena …","o":["luas permukaan sentuhnya lebih besar sehingga tumbukan lebih sering","konsentrasi HCl menjadi lebih besar","suhu serbuk lebih tinggi","massa serbuk lebih kecil","energi aktivasinya lebih rendah"],"x":"Memperkecil ukuran partikel menambah permukaan yang bersentuhan dengan asam, jadi frekuensi tumbukan naik.","l":"chem.laju.faktor","a":0,"w":{}},
"chem.laju.faktor.3":{"t":"mcq","s":"suhu",
"q":"Laju suatu reaksi menjadi 2 kali lebih cepat setiap kenaikan 10 °C. Dibandingkan pada 25 °C, laju reaksi pada 55 °C adalah …","o":["16 kali","8 kali","6 kali","4 kali"],"x":"Kenaikan suhu 30 °C = 3 kali selang 10 °C, sehingga laju menjadi 2^3 = 8 kali.","fam":"f7","l":"chem.laju.faktor","a":1,"w":{"2":"Faktor kelipatan dipangkatkan, bukan dikalikan dengan jumlah kenaikan."}},
"chem.laju.faktor.4":{"t":"mcq","s":"suhu",
"q":"Laju suatu reaksi menjadi 2 kali lebih cepat setiap kenaikan 10 °C. Dibandingkan pada 20 °C, laju reaksi pada 60 °C adalah …","o":["8 kali","32 kali","16 kali","64 kali"],"x":"Kenaikan suhu 40 °C = 4 kali selang 10 °C, sehingga laju menjadi 2^4 = 16 kali.","fam":"f7","l":"chem.laju.faktor","a":2,"w":{"0":"Faktor kelipatan dipangkatkan, bukan dikalikan dengan jumlah kenaikan."}},
"chem.laju.faktor.5":{"t":"mcq","s":"suhu",
"q":"Reaksi berlangsung 40 menit pada 30 °C. Jika laju menjadi dua kali setiap kenaikan 10 °C, pada 50 °C reaksi itu berlangsung selama …","o":["80 menit","20 menit","160 menit","10 menit","5 menit"],"x":"Laju menjadi 2² = 4 kali, sehingga waktu menjadi 40 ÷ 4 = 10 menit.","d":2,"l":"chem.laju.faktor","a":3,"w":{"1":"Suhu naik dua kali selang, jadi faktornya 2² = 4.","2":"Laju lebih cepat berarti waktunya lebih singkat."}},
"chem.setimbang.konsep.1":{"t":"mcq","s":"dinamis",
"q":"Suatu reaksi reversibel dikatakan mencapai kesetimbangan apabila …","o":["semua pereaksi telah habis","konsentrasi pereaksi sama dengan konsentrasi produk","reaksi telah berhenti","jumlah mol pereaksi sama dengan jumlah mol produk","laju reaksi maju sama dengan laju reaksi balik"],"x":"Pada kesetimbangan dinamis kedua arah berlangsung dengan laju yang sama, sehingga konsentrasi setiap zat tetap.","l":"chem.setimbang.konsep","a":4,"w":{"1":"Konsentrasinya tetap, tetapi tidak harus sama besar."}},
"chem.setimbang.konsep.2":{"t":"mcq","s":"dinamis",
"q":"Pernyataan yang benar tentang sistem dalam kesetimbangan dinamis adalah …","o":["massa total sistem berkurang","warna sistem terus berubah","tidak ada lagi molekul yang bereaksi","dapat dicapai dalam wadah terbuka untuk reaksi yang menghasilkan gas","konsentrasi setiap zat tetap karena laju maju dan balik sama"],"x":"Secara makroskopis tidak tampak perubahan, tetapi secara mikroskopis reaksi berlangsung ke dua arah.","l":"chem.setimbang.konsep","a":4,"w":{}},
"chem.setimbang.konsep.3":{"t":"mcq","s":"makna",
"q":"Pada suhu tertentu reaksi $\\ce{A <=> B}$ memiliki $K_c = 1{,}0\\times10^{-5}$. Artinya, pada saat setimbang …","o":["sebagian besar zat sudah menjadi B","[A] sama dengan [B]","reaksi berlangsung sangat lambat","sebagian besar zat masih berupa A","reaksi balik tidak terjadi"],"x":"$K_c = [\\ce{B}]/[\\ce{A}] = 10^{-5}$, jadi [B] sangat kecil dibanding [A]. Nilai K tidak menjelaskan kecepatan reaksi.","d":2,"l":"chem.setimbang.konsep","a":3,"w":{"0":"K jauh lebih kecil dari 1 berarti [B] jauh lebih kecil dari [A]."}},
"chem.setimbang.konsep.4":{"t":"mcq","s":"jenis",
"q":"Di antara reaksi berikut, yang termasuk kesetimbangan heterogen adalah …","o":["$\\ce{H2(g) + I2(g) <=> 2HI(g)}$","$\\ce{CaCO3(s) <=> CaO(s) + CO2(g)}$","$\\ce{N2(g) + 3H2(g) <=> 2NH3(g)}$","$\\ce{2SO2(g) + O2(g) <=> 2SO3(g)}$","$\\ce{CH3COOH(aq) + H2O(l) <=> CH3COO-(aq) + H3O+(aq)}$"],"x":"Hanya reaksi penguraian kapur yang memuat lebih dari satu fase yang terpisah (padat dan gas).","l":"chem.setimbang.konsep","a":1,"w":{}},
"chem.setimbang.konsep.5":{"t":"mcq","s":"makna",
"q":"Nilai tetapan kesetimbangan suatu reaksi tertentu hanya akan berubah jika …","o":["suhu diubah","katalis ditambahkan","volume wadah diperkecil","konsentrasi pereaksi ditambah","tekanan diperbesar"],"x":"Konsentrasi, tekanan, volume, dan katalis dapat mengubah posisi atau kecepatan, tetapi hanya suhu yang mengubah nilai K.","d":2,"l":"chem.setimbang.konsep","a":0,"w":{"3":"Penambahan zat menggeser kesetimbangan sampai nilai K yang sama tercapai kembali."}},
"chem.setimbang.kckp.1":{"t":"mcq","s":"rumus",
"q":"Ungkapan tetapan kesetimbangan $K_c$ untuk reaksi $\\ce{Fe3O4(s) + 4H2(g) <=> 3Fe(s) + 4H2O(g)}$ adalah …","o":["$K_c = \\dfrac{[\\ce{Fe}]^3[\\ce{H2O}]^4}{[\\ce{Fe3O4}][\\ce{H2}]^4}$","$K_c = \\dfrac{[\\ce{Fe}]^3}{[\\ce{Fe3O4}]}$","$K_c = \\dfrac{[\\ce{H2O}]^4}{[\\ce{H2}]^4}$","$K_c = \\dfrac{[\\ce{H2}]^4}{[\\ce{H2O}]^4}$","$K_c = \\dfrac{4[\\ce{H2O}]}{4[\\ce{H2}]}$"],"x":"$\\ce{Fe3O4}$ dan $\\ce{Fe}$ berwujud padat sehingga konsentrasinya tetap dan tidak ditulis. Yang tersisa hanya gas $\\ce{H2O}$ dan $\\ce{H2}$ dengan pangkat 4.","l":"chem.setimbang.kckp","a":2,"w":{"0":"Zat padat tidak dimasukkan ke persamaan Kc.","3":"Produk seharusnya menjadi pembilang.","4":"Koefisien menjadi pangkat, bukan pengali."}},
"chem.setimbang.kckp.2":{"t":"mcq","s":"rumus",
"q":"Persamaan $K_p$ yang benar untuk $\\ce{CaCO3(s) <=> CaO(s) + CO2(g)}$ adalah …","o":["$K_p = P_{\\ce{CaO}} \\cdot P_{\\ce{CO2}}$","$K_p = \\dfrac{P_{\\ce{CO2}}}{P_{\\ce{CaCO3}}}$","$K_p = \\dfrac{P_{\\ce{CaO}} \\cdot P_{\\ce{CO2}}}{P_{\\ce{CaCO3}}}$","$K_p = P_{\\ce{CO2}}$","$K_p = \\dfrac{1}{P_{\\ce{CO2}}}$"],"x":"Kp hanya memuat gas. CaCO₃ dan CaO padat, sehingga tersisa tekanan parsial CO₂.","l":"chem.setimbang.kckp","a":3,"w":{}},
"chem.setimbang.kckp.3":{"t":"mcq","s":"kons",
"q":"Dalam wadah 2 L terdapat kesetimbangan $\\ce{N2O4(g) <=> 2NO2(g)}$ dengan $0{,}4$ mol $\\ce{N2O4}$ dan $0{,}2$ mol $\\ce{NO2}$. Nilai $K_c$ adalah …","o":["$0{,}05$","$0{,}1$","$0{,}5$","$20$"],"x":"$[\\ce{N2O4}] = 0{,}4/2 = 0{,}2$ M dan $[\\ce{NO2}] = 0{,}2/2 = 0{,}1$ M. $K_c = \\dfrac{(0{,}1)^2}{0{,}2} = 0{,}05$.","fam":"f8","l":"chem.setimbang.kckp","a":0,"w":{"1":"Kamu memasukkan mol langsung. Bagi dulu dengan volume wadah.","2":"Koefisien NO₂ adalah 2, jadi konsentrasinya dikuadratkan.","3":"Pembilang dan penyebut tertukar: produk di atas."}},
"chem.setimbang.kckp.4":{"t":"mcq","s":"kons",
"q":"Dalam wadah 4 L terdapat kesetimbangan $\\ce{N2O4(g) <=> 2NO2(g)}$ dengan $0{,}8$ mol $\\ce{N2O4}$ dan $1{,}6$ mol $\\ce{NO2}$. Nilai $K_c$ adalah …","o":["$0{,}8$","$3{,}2$","$2$","$1{,}25$"],"x":"$[\\ce{N2O4}] = 0{,}8/4 = 0{,}2$ M dan $[\\ce{NO2}] = 1{,}6/4 = 0{,}4$ M. $K_c = \\dfrac{(0{,}4)^2}{0{,}2} = 0{,}8$.","fam":"f8","l":"chem.setimbang.kckp","a":0,"w":{"1":"Kamu memasukkan mol langsung. Bagi dulu dengan volume wadah.","2":"Koefisien NO₂ adalah 2, jadi konsentrasinya dikuadratkan.","3":"Pembilang dan penyebut tertukar: produk di atas."}},
"chem.setimbang.kckp.5":{"t":"mcq","s":"kons",
"q":"Dalam wadah 5 L terdapat kesetimbangan $\\ce{N2O4(g) <=> 2NO2(g)}$ dengan $1$ mol $\\ce{N2O4}$ dan $0{,}5$ mol $\\ce{NO2}$. Nilai $K_c$ adalah …","o":["$20$","$0{,}05$","$0{,}25$","$0{,}5$"],"x":"$[\\ce{N2O4}] = 1/5 = 0{,}2$ M dan $[\\ce{NO2}] = 0{,}5/5 = 0{,}1$ M. $K_c = \\dfrac{(0{,}1)^2}{0{,}2} = 0{,}05$.","fam":"f8","l":"chem.setimbang.kckp","a":1,"w":{"0":"Pembilang dan penyebut tertukar: produk di atas.","2":"Kamu memasukkan mol langsung. Bagi dulu dengan volume wadah.","3":"Koefisien NO₂ adalah 2, jadi konsentrasinya dikuadratkan."}},
"chem.setimbang.kckp.6":{"t":"mcq","s":"mrb",
"q":"Sebanyak $1$ mol $\\ce{HI}$ dipanaskan dalam wadah 1 L hingga terurai: $\\ce{2HI(g) <=> H2(g) + I2(g)}$. Saat setimbang terdapat $0{,}2$ mol $\\ce{I2}$. Nilai $K_c$ adalah …","o":["$0{,}0625$","$0{,}111$","$0{,}0667$","$0{,}04$"],"x":"Terbentuk $\\ce{H2} = \\ce{I2} = 0{,}2$ mol, jadi $\\ce{HI}$ bereaksi $0{,}4$ mol dan tersisa $0{,}6$ mol. Jumlah koefisien kedua ruas sama, sehingga volume saling meniadakan: $K_c = \\dfrac{(0{,}2)(0{,}2)}{(0{,}6)^2} = 0{,}111$.","d":2,"fam":"f9","l":"chem.setimbang.kckp","a":1,"w":{"0":"HI yang bereaksi adalah 2 kali mol I₂ yang terbentuk, karena koefisiennya 2.","2":"[HI] harus dikuadratkan sesuai koefisiennya.","3":"Mol mula-mula HI terpakai di rumus. Gunakan mol saat setimbang."}},
"chem.setimbang.kckp.7":{"t":"mcq","s":"mrb",
"q":"Sebanyak $4$ mol $\\ce{HI}$ dipanaskan dalam wadah 2 L hingga terurai: $\\ce{2HI(g) <=> H2(g) + I2(g)}$. Saat setimbang terdapat $1$ mol $\\ce{I2}$. Nilai $K_c$ adalah …","o":["$0{,}5$","$0{,}0625$","$0{,}111$","$0{,}25$"],"x":"Terbentuk $\\ce{H2} = \\ce{I2} = 1$ mol, jadi $\\ce{HI}$ bereaksi $2$ mol dan tersisa $2$ mol. Jumlah koefisien kedua ruas sama, sehingga volume saling meniadakan: $K_c = \\dfrac{(1)(1)}{(2)^2} = 0{,}25$.","d":2,"fam":"f9","l":"chem.setimbang.kckp","a":3,"w":{"0":"[HI] harus dikuadratkan sesuai koefisiennya.","1":"Mol mula-mula HI terpakai di rumus. Gunakan mol saat setimbang.","2":"HI yang bereaksi adalah 2 kali mol I₂ yang terbentuk, karena koefisiennya 2."}},
"chem.setimbang.kckp.8":{"t":"mcq","s":"mrb",
"q":"Sebanyak $1$ mol $\\ce{HI}$ dipanaskan dalam wadah 5 L hingga terurai: $\\ce{2HI(g) <=> H2(g) + I2(g)}$. Saat setimbang terdapat $0{,}4$ mol $\\ce{I2}$. Nilai $K_c$ adalah …","o":["$0{,}8$","$0{,}444$","$4$","$0{,}16$"],"x":"Terbentuk $\\ce{H2} = \\ce{I2} = 0{,}4$ mol, jadi $\\ce{HI}$ bereaksi $0{,}8$ mol dan tersisa $0{,}2$ mol. Jumlah koefisien kedua ruas sama, sehingga volume saling meniadakan: $K_c = \\dfrac{(0{,}4)(0{,}4)}{(0{,}2)^2} = 4$.","d":2,"fam":"f9","l":"chem.setimbang.kckp","a":2,"w":{"0":"[HI] harus dikuadratkan sesuai koefisiennya.","1":"HI yang bereaksi adalah 2 kali mol I₂ yang terbentuk, karena koefisiennya 2.","3":"Mol mula-mula HI terpakai di rumus. Gunakan mol saat setimbang."}},
"chem.setimbang.kckp.9":{"t":"short","s":"mrb",
"q":"Dalam wadah 2 L, 4 mol $\\ce{NH3}$ terurai menurut $\\ce{2NH3(g) <=> N2(g) + 3H2(g)}$. Saat setimbang tersisa 2 mol $\\ce{NH3}$. Hitung nilai $K_c$ (dua angka desimal).","n":1.69,"x":"$\\ce{NH3}$ bereaksi 2 mol, terbentuk 1 mol $\\ce{N2}$ dan 3 mol $\\ce{H2}$. Konsentrasi setimbang: $[\\ce{NH3}] = 1$ M, $[\\ce{N2}] = 0{,}5$ M, $[\\ce{H2}] = 1{,}5$ M. $K_c = \\dfrac{(0{,}5)(1{,}5)^3}{(1)^2} = 1{,}6875 \\approx 1{,}69$.","tol":0.02,"d":3,"l":"chem.setimbang.kckp"},
"chem.setimbang.kckp.10":{"t":"mcq","s":"kp",
"q":"Pada kesetimbangan $\\ce{N2O4(g) <=> 2NO2(g)}$ terdapat 2 mol $\\ce{N2O4}$ dan 3 mol $\\ce{NO2}$ dengan tekanan total 10 atm. Nilai $K_p$ adalah …","o":["$1{,}5$ atm","$4{,}5$ atm","$2{,}67$ atm","$9$ atm"],"x":"Mol total 5. $P_{\\ce{N2O4}} = \\frac{2}{5}\\times10 = 4$ atm; $P_{\\ce{NO2}} = \\frac{3}{5}\\times10 = 6$ atm. $K_p = \\dfrac{(6)^2}{4} = 9$ atm.","d":2,"fam":"f10","l":"chem.setimbang.kckp","a":3,"w":{"0":"Tekanan parsial NO₂ perlu dikuadratkan.","1":"Kamu memakai mol, bukan tekanan parsial.","2":"Letak produk dan pereaksi tertukar."}},
"chem.setimbang.kckp.11":{"t":"mcq","s":"kp",
"q":"Pada kesetimbangan $\\ce{N2O4(g) <=> 2NO2(g)}$ terdapat 1 mol $\\ce{N2O4}$ dan 4 mol $\\ce{NO2}$ dengan tekanan total 10 atm. Nilai $K_p$ adalah …","o":["$0{,}5$ atm","$32$ atm","$16$ atm","$4$ atm"],"x":"Mol total 5. $P_{\\ce{N2O4}} = \\frac{1}{5}\\times10 = 2$ atm; $P_{\\ce{NO2}} = \\frac{4}{5}\\times10 = 8$ atm. $K_p = \\dfrac{(8)^2}{2} = 32$ atm.","d":2,"fam":"f10","l":"chem.setimbang.kckp","a":1,"w":{"0":"Letak produk dan pereaksi tertukar.","2":"Kamu memakai mol, bukan tekanan parsial.","3":"Tekanan parsial NO₂ perlu dikuadratkan."}},
"chem.setimbang.kckp.12":{"t":"mcq","s":"kp",
"q":"Dalam ruang tertutup, $\\ce{NH4HS(s) <=> NH3(g) + H2S(g)}$ setimbang dengan tekanan total 0,8 atm. Jika mula-mula hanya ada padatan $\\ce{NH4HS}$, nilai $K_p$ adalah …","o":["$0{,}8$","$1{,}6$","$0{,}4$","$0{,}64$","$0{,}16$"],"x":"Kedua gas terbentuk sama banyak, jadi masing-masing $0{,}4$ atm. $K_p = 0{,}4 \\times 0{,}4 = 0{,}16$.","d":2,"l":"chem.setimbang.kckp","a":4,"w":{"0":"Ini tekanan totalnya. Kp adalah hasil kali kedua tekanan parsial.","3":"Tekanan total dibagi rata dulu untuk kedua gas, baru dikalikan."}},
"chem.setimbang.kckp.13":{"t":"mcq","s":"konversi",
"q":"Pada 500 K, reaksi $\\ce{N2(g) + 3H2(g) <=> 2NH3(g)}$ memiliki $K_c = 0{,}5$. Jika $R = 0{,}082$ L·atm/mol·K, nilai $K_p$ adalah …","o":["$3 \\times 10^{-4}$","$841$","$0{,}5$","$0{,}0122$"],"x":"$\\Delta n = 2 - (1+3) = -2$ dan $RT = 0{,}082\\times500 = 41$. $K_p = 0{,}5\\,(41)^{-2} = 3 \\times 10^{-4}$.","d":2,"fam":"f11","l":"chem.setimbang.kckp","a":0,"w":{"1":"Tanda Δn terbalik. Δn = mol gas produk − mol gas pereaksi.","2":"Kp hanya sama dengan Kc jika Δn = 0.","3":"Periksa lagi Δn: hitung semua koefisien gas di kedua ruas."}},
"chem.setimbang.kckp.14":{"t":"mcq","s":"konversi",
"q":"Pada 500 K, reaksi $\\ce{PCl5(g) <=> PCl3(g) + Cl2(g)}$ memiliki $K_c = 0{,}02$. Jika $R = 0{,}082$ L·atm/mol·K, nilai $K_p$ adalah …","o":["$33{,}6$","$4{,}9 \\times 10^{-4}$","$0{,}82$","$0{,}02$"],"x":"$\\Delta n = (1+1) - 1 = 1$ dan $RT = 0{,}082\\times500 = 41$. $K_p = 0{,}02\\,(41)^{1} = 0{,}82$.","d":2,"fam":"f11","l":"chem.setimbang.kckp","a":2,"w":{"0":"Periksa lagi Δn: hitung semua koefisien gas di kedua ruas.","1":"Tanda Δn terbalik. Δn = mol gas produk − mol gas pereaksi.","3":"Kp hanya sama dengan Kc jika Δn = 0."}},
"chem.setimbang.kckp.15":{"t":"mcq","s":"konversi",
"q":"Reaksi yang memiliki $K_p = K_c$ adalah …","o":["$\\ce{H2(g) + I2(g) <=> 2HI(g)}$","$\\ce{N2(g) + 3H2(g) <=> 2NH3(g)}$","$\\ce{2SO2(g) + O2(g) <=> 2SO3(g)}$","$\\ce{PCl5(g) <=> PCl3(g) + Cl2(g)}$","$\\ce{CaCO3(s) <=> CaO(s) + CO2(g)}$"],"x":"$K_p = K_c(RT)^{\\Delta n}$ sama dengan $K_c$ bila $\\Delta n = 0$. Pada $\\ce{H2 + I2 <=> 2HI}$, $\\Delta n = 2 - 2 = 0$.","l":"chem.setimbang.kckp","a":0,"w":{}},
"chem.setimbang.kckp.16":{"t":"mcq","s":"gabung",
"q":"Diketahui $\\ce{2SO2(g) + O2(g) <=> 2SO3(g)}$ dengan $K_c = 25$. Nilai $K_c$ untuk $\\ce{SO3(g) <=> SO2(g) + 1/2 O2(g)}$ pada suhu yang sama adalah …","o":["$-25$","$0{,}2$","$12{,}5$","$0{,}04$","$5$"],"x":"Dibalik: $1/25$. Koefisien dikali ½: $(1/25)^{1/2} = 1/5 = 0{,}2$.","d":2,"l":"chem.setimbang.kckp","a":1,"w":{"2":"Mengubah koefisien memangkatkan K, bukan membaginya.","3":"Reaksi sudah dibalik dengan benar, tetapi koefisien juga dibagi dua sehingga K diakarkan.","4":"Koefisien sudah dibagi dua, tetapi reaksinya juga dibalik."}},
"chem.setimbang.kckp.17":{"t":"mcq","s":"gabung",
"q":"Diketahui:\n(1) $\\ce{A <=> B}$, $K_1 = 4$\n(2) $\\ce{C <=> B}$, $K_2 = 0{,}5$\nNilai K untuk $\\ce{A <=> C}$ adalah …","o":["$4{,}5$","$2$","$3{,}5$","$0{,}125$","$8$"],"x":"Balik reaksi (2): $\\ce{B <=> C}$, $K = 1/0{,}5 = 2$. Jumlahkan dengan (1): $K = 4 \\times 2 = 8$.","d":2,"l":"chem.setimbang.kckp","a":4,"w":{"1":"Reaksi (2) harus dibalik dulu, jadi pakai 1/K₂.","2":"K dikalikan atau dibagi ketika reaksi dijumlahkan, bukan dikurangkan."}},
"chem.setimbang.lechat.1":{"t":"mcq","s":"tekanan",
"q":"Pada $\\ce{N2(g) + 3H2(g) <=> 2NH3(g)}$, jika volume wadah diperkecil pada suhu tetap, kesetimbangan bergeser ke …","o":["kanan, karena reaksinya endoterm","tidak bergeser","kanan, karena jumlah mol gasnya lebih sedikit","kiri, karena jumlah mol gasnya lebih banyak","kiri, karena konsentrasi NH₃ berkurang"],"x":"Ruas kiri 4 mol gas, ruas kanan 2 mol gas. Tekanan yang naik dikurangi dengan membentuk lebih sedikit mol gas.","l":"chem.setimbang.lechat","a":2,"w":{"3":"Volume kecil berarti tekanan besar, sistem memilih ruas dengan mol gas lebih sedikit."}},
"chem.setimbang.lechat.2":{"t":"mcq","s":"suhu",
"q":"Reaksi $\\ce{2SO2(g) + O2(g) <=> 2SO3(g)}$ mempunyai $\\Delta H = -198$ kJ. Agar $\\ce{SO3}$ yang dihasilkan maksimal saat setimbang, kondisi yang dipilih adalah …","o":["suhu tinggi dan volume besar","suhu rendah dan tekanan tinggi","suhu tinggi dan tekanan tinggi","suhu rendah dan tekanan rendah","suhu tinggi dan tekanan rendah"],"x":"Reaksi maju eksoterm (disukai suhu rendah) dan mengurangi mol gas dari 3 menjadi 2 (disukai tekanan tinggi).","d":2,"l":"chem.setimbang.lechat","a":1,"w":{"2":"Reaksi maju eksoterm, jadi suhu tinggi justru menggeser ke kiri."}},
"chem.setimbang.lechat.3":{"t":"mcq","s":"kons",
"q":"Pada kesetimbangan $\\ce{Fe^{3+}(aq) + SCN-(aq) <=> FeSCN^{2+}(aq)}$ (merah darah), penambahan larutan $\\ce{KSCN}$ menyebabkan …","o":["warna merah memudar karena bergeser ke kiri","warna tidak berubah karena K tetap","warna merah memudar karena bergeser ke kanan","terbentuk endapan sehingga bergeser ke kiri","warna merah makin tua karena bergeser ke kanan"],"x":"Penambahan $\\ce{SCN-}$ membuat sistem mengurangi $\\ce{SCN-}$ dengan membentuk lebih banyak $\\ce{FeSCN^{2+}}$ yang merah.","l":"chem.setimbang.lechat","a":4,"w":{}},
"chem.setimbang.lechat.4":{"t":"mcq","s":"kons",
"q":"Pada $\\ce{C(s) + H2O(g) <=> CO(g) + H2(g)}$, tindakan yang TIDAK menggeser kesetimbangan adalah …","o":["menambah sedikit karbon padat","mengambil gas CO","menambah uap air","memperbesar volume","menambah gas H₂"],"x":"Konsentrasi zat padat tetap, sehingga menambah karbon tidak mengubah kesetimbangan.","d":2,"l":"chem.setimbang.lechat","a":0,"w":{}},
"chem.setimbang.lechat.5":{"t":"mcq","s":"suhu",
"q":"Nilai $K_c$ suatu reaksi adalah 0,08 pada 300 K dan 1,5 pada 500 K. Kesimpulan yang tepat adalah …","o":["reaksi berlangsung tanpa energi aktivasi","reaksi tidak dipengaruhi suhu","reaksi maju bersifat endoterm","produk berkurang pada suhu tinggi","reaksi maju bersifat eksoterm"],"x":"K membesar saat suhu naik, artinya kenaikan suhu menggeser ke arah produk. Arah yang disukai suhu tinggi adalah endoterm.","d":3,"l":"chem.setimbang.lechat","a":2,"w":{"4":"Untuk reaksi eksoterm, K mengecil ketika suhu naik."}},
"chem.setimbang.lechat.6":{"t":"mcq","s":"tekanan",
"q":"Penambahan volume wadah TIDAK mempengaruhi letak kesetimbangan reaksi …","o":["$\\ce{PCl5(g) <=> PCl3(g) + Cl2(g)}$","$\\ce{CaCO3(s) <=> CaO(s) + CO2(g)}$","$\\ce{2NO2(g) <=> N2O4(g)}$","$\\ce{2SO3(g) <=> 2SO2(g) + O2(g)}$","$\\ce{CO(g) + H2O(g) <=> CO2(g) + H2(g)}$"],"x":"Jumlah mol gas kedua ruas sama (2 dan 2), sehingga perubahan volume atau tekanan tidak menggeser.","l":"chem.setimbang.lechat","a":4,"w":{}},
"chem.setimbang.disos.1":{"t":"short","s":"alfa",
"q":"Sebanyak $0{,}5$ mol $\\ce{N2O4}$ terurai menurut $\\ce{N2O4(g) <=> 2NO2(g)}$. Saat setimbang terdapat $0{,}4$ mol $\\ce{NO2}$. Berapa derajat disosiasinya (α, dalam bentuk desimal)?","n":0.4,"x":"Terbentuk $0{,}4$ mol $\\ce{NO2}$ berarti $\\ce{N2O4}$ yang terurai $0{,}2$ mol. $\\alpha = \\dfrac{0{,}2}{0{,}5} = 0{,}4$.","tol":0.005,"d":2,"fam":"f12","l":"chem.setimbang.disos"},
"chem.setimbang.disos.2":{"t":"short","s":"alfa",
"q":"Sebanyak $2$ mol $\\ce{N2O4}$ terurai menurut $\\ce{N2O4(g) <=> 2NO2(g)}$. Saat setimbang terdapat $1$ mol $\\ce{NO2}$. Berapa derajat disosiasinya (α, dalam bentuk desimal)?","n":0.25,"x":"Terbentuk $1$ mol $\\ce{NO2}$ berarti $\\ce{N2O4}$ yang terurai $0{,}5$ mol. $\\alpha = \\dfrac{0{,}5}{2} = 0{,}25$.","tol":0.005,"d":2,"fam":"f12","l":"chem.setimbang.disos"},
"chem.setimbang.disos.3":{"t":"short","s":"alfa",
"q":"Sebanyak $0{,}8$ mol $\\ce{N2O4}$ terurai menurut $\\ce{N2O4(g) <=> 2NO2(g)}$. Saat setimbang terdapat $1{,}2$ mol $\\ce{NO2}$. Berapa derajat disosiasinya (α, dalam bentuk desimal)?","n":0.75,"x":"Terbentuk $1{,}2$ mol $\\ce{NO2}$ berarti $\\ce{N2O4}$ yang terurai $0{,}6$ mol. $\\alpha = \\dfrac{0{,}6}{0{,}8} = 0{,}75$.","tol":0.005,"d":2,"fam":"f12","l":"chem.setimbang.disos"},
"chem.setimbang.disos.4":{"t":"mcq","s":"alfa",
"q":"Sebanyak 1 mol $\\ce{PCl5}$ dalam wadah 1 L terurai 50% menurut $\\ce{PCl5(g) <=> PCl3(g) + Cl2(g)}$. Nilai $K_c$ adalah …","o":["$0{,}125$","$2$","$0{,}25$","$1$","$0{,}5$"],"x":"Setimbang: $\\ce{PCl5} = 0{,}5$ M, $\\ce{PCl3} = \\ce{Cl2} = 0{,}5$ M. $K_c = \\dfrac{0{,}5\\times0{,}5}{0{,}5} = 0{,}5$.","d":2,"l":"chem.setimbang.disos","a":4,"w":{"2":"Bagi hasil kali produk dengan [PCl₅] yang tersisa, yaitu 0,5 M."}},
"chem.setimbang.disos.5":{"t":"mcq","s":"qc",
"q":"Reaksi $\\ce{H2(g) + I2(g) <=> 2HI(g)}$ memiliki $K_c = 50$. Jika suatu saat $[\\ce{H2}] = [\\ce{I2}] = 0{,}1$ M dan $[\\ce{HI}] = 1$ M, maka …","o":["Qc = Kc dan sistem setimbang","Qc > Kc dan reaksi bergeser ke kanan","Qc < Kc dan reaksi bergeser ke kanan","Qc > Kc dan reaksi bergeser ke kiri","Qc < Kc dan reaksi bergeser ke kiri"],"x":"$Q_c = \\dfrac{1^2}{(0{,}1)(0{,}1)} = 100 > 50$. Produk berlebih, sehingga reaksi bergeser ke kiri.","d":2,"l":"chem.setimbang.disos","a":3,"w":{"1":"Qc terlalu besar berarti produk berlebih, jadi harus berkurang."}},
"chem.asambasa.ph.1":{"t":"mcq","s":"teori",
"q":"Pada reaksi $\\ce{NH3 + H2O <=> NH4+ + OH-}$, pasangan asam-basa konjugasinya adalah …","o":["$\\ce{H2O}$ dan $\\ce{NH4+}$","$\\ce{NH4+}$ dan $\\ce{NH3}$","$\\ce{NH4+}$ dan $\\ce{OH-}$","$\\ce{NH3}$ dan $\\ce{OH-}$","$\\ce{NH3}$ dan $\\ce{H2O}$"],"x":"$\\ce{NH3}$ menerima $\\ce{H+}$ menjadi $\\ce{NH4+}$. Keduanya berbeda tepat satu $\\ce{H+}$.","l":"chem.asambasa.ph","a":1,"w":{}},
"chem.asambasa.ph.2":{"t":"mcq","s":"kuat",
"q":"pH larutan $\\ce{H2SO4}$ $0{,}05$ M (terionisasi sempurna) adalah …","o":["2","1 + log 2","13","1"],"x":"$[\\ce{H+}] = 2\\times0{,}05 = 10^{-1}$ M, jadi pH = 1.","fam":"f13","l":"chem.asambasa.ph","a":3,"w":{"0":"Periksa lagi pangkat sepuluhnya.","1":"Ada 2 ion H⁺ per molekul, jadi [H⁺] = 2 × konsentrasi."}},
"chem.asambasa.ph.3":{"t":"mcq","s":"kuat",
"q":"pH larutan $\\ce{H2SO4}$ $0{,}005$ M (terionisasi sempurna) adalah …","o":["12","2","2 + log 2","3"],"x":"$[\\ce{H+}] = 2\\times0{,}005 = 10^{-2}$ M, jadi pH = 2.","fam":"f13","l":"chem.asambasa.ph","a":1,"w":{"2":"Ada 2 ion H⁺ per molekul, jadi [H⁺] = 2 × konsentrasi.","3":"Periksa lagi pangkat sepuluhnya."}},
"chem.asambasa.ph.4":{"t":"short","s":"kuat",
"q":"Hitung pH larutan $\\ce{Ca(OH)2}$ 0,005 M pada 25 °C.","n":12,"x":"$[\\ce{OH-}] = 2\\times0{,}005 = 10^{-2}$ M, pOH = 2, sehingga pH = 14 − 2 = 12.","tol":0.01,"d":2,"l":"chem.asambasa.ph"},
"chem.asambasa.ph.5":{"t":"mcq","s":"lemah",
"q":"pH larutan $\\ce{CH3COOH}$ 0,1 M ($K_a = 10^{-5}$) adalah …","o":["1","6","5","3","11"],"x":"$[\\ce{H+}] = \\sqrt{K_a \\cdot M} = \\sqrt{10^{-5}\\times10^{-1}} = 10^{-3}$ M, jadi pH = 3.","l":"chem.asambasa.ph","a":3,"w":{"0":"Itu pH jika asamnya kuat. Asam asetat hanya terion sebagian."}},
"chem.asambasa.ph.6":{"t":"mcq","s":"lemah",
"q":"Larutan $\\ce{NH3}$ 0,1 M mempunyai $K_b = 10^{-5}$. pH-nya adalah …","o":["11","3","13","9","5"],"x":"$[\\ce{OH-}] = \\sqrt{10^{-5}\\times10^{-1}} = 10^{-3}$, pOH = 3, pH = 11.","d":2,"l":"chem.asambasa.ph","a":0,"w":{"1":"Ini nilai pOH. Karena basa, pH = 14 − pOH."}},
"chem.asambasa.buffer.1":{"t":"mcq","s":"kenal",
"q":"Campuran berikut yang membentuk larutan penyangga adalah …","o":["100 mL $\\ce{HCl}$ 0,2 M + 100 mL $\\ce{NaOH}$ 0,1 M","100 mL $\\ce{CH3COOH}$ 0,1 M + 100 mL $\\ce{NaOH}$ 0,1 M","100 mL $\\ce{HCl}$ 0,1 M + 100 mL $\\ce{NaCl}$ 0,1 M","100 mL $\\ce{CH3COOH}$ 0,2 M + 100 mL $\\ce{NaOH}$ 0,1 M","100 mL $\\ce{CH3COOH}$ 0,1 M + 100 mL $\\ce{NaOH}$ 0,2 M"],"x":"Asam lemah 20 mmol bereaksi dengan 10 mmol basa kuat: tersisa 10 mmol asam lemah dan terbentuk 10 mmol basa konjugasinya.","d":2,"l":"chem.asambasa.buffer","a":3,"w":{"1":"Keduanya tepat habis, yang tersisa hanya garam."}},
"chem.asambasa.buffer.2":{"t":"mcq","s":"phbuf",
"q":"Larutan mengandung 0,2 mol $\\ce{CH3COOH}$ dan 0,02 mol $\\ce{CH3COONa}$ ($K_a = 10^{-5}$). pH larutan adalah …","o":["3","6","9","5","4"],"x":"$[\\ce{H+}] = 10^{-5}\\times\\dfrac{0{,}2}{0{,}02} = 10^{-4}$, jadi pH = 4.","l":"chem.asambasa.buffer","a":4,"w":{"1":"Perbandingannya terbalik: [H⁺] = Ka × asam ÷ garam."}},
"chem.asambasa.buffer.3":{"t":"short","s":"phbuf",
"q":"Sebanyak 100 mL $\\ce{NH3}$ 0,2 M dicampur dengan 100 mL $\\ce{HCl}$ 0,1 M ($K_b\\ \\ce{NH3} = 10^{-5}$). Berapa pH campuran tersebut?","n":9,"x":"$\\ce{NH3}$ 20 mmol bereaksi dengan 10 mmol $\\ce{HCl}$: tersisa 10 mmol $\\ce{NH3}$ dan terbentuk 10 mmol $\\ce{NH4+}$. $[\\ce{OH-}] = 10^{-5}\\times\\frac{10}{10} = 10^{-5}$, pOH = 5, pH = 9.","tol":0.01,"d":3,"l":"chem.asambasa.buffer"},
"chem.asambasa.buffer.4":{"t":"mcq","s":"hidro",
"q":"Garam yang larutannya bersifat basa adalah …","o":["$\\ce{K2SO4}$","$\\ce{CH3COONa}$","$\\ce{NaCl}$","$\\ce{NH4Cl}$","$\\ce{NH4NO3}$"],"x":"$\\ce{CH3COO-}$ berasal dari asam lemah, bereaksi dengan air menghasilkan $\\ce{OH-}$.","l":"chem.asambasa.buffer","a":1,"w":{"2":"Asam kuat dan basa kuat: netral.","3":"Berasal dari basa lemah dan asam kuat, jadi bersifat asam."}},
"chem.asambasa.buffer.5":{"t":"mcq","s":"hidro",
"q":"pH larutan $\\ce{NH4Cl}$ 0,1 M ($K_b\\ \\ce{NH3} = 10^{-5}$, $K_w = 10^{-14}$) adalah …","o":["1","3","5","7","9"],"x":"$[\\ce{H+}] = \\sqrt{\\dfrac{10^{-14}}{10^{-5}}\\times10^{-1}} = \\sqrt{10^{-10}} = 10^{-5}$, jadi pH = 5.","d":2,"l":"chem.asambasa.buffer","a":2,"w":{"1":"Gunakan Kw/Kb, bukan Kb, untuk ion NH₄⁺.","4":"NH₄Cl bersifat asam, jadi pH di bawah 7."}},
"chem.elektro.redoks.1":{"t":"mcq","s":"biloks",
"q":"Bilangan oksidasi Cr dalam $\\ce{K2Cr2O7}$ adalah …","o":["+7","+6","+12","+3","+5"],"x":"$2(+1) + 2x + 7(-2) = 0 \\Rightarrow 2x = 12 \\Rightarrow x = +6$.","l":"chem.elektro.redoks","a":1,"w":{"2":"Itu jumlah untuk dua atom Cr. Bagi dua."}},
"chem.elektro.redoks.2":{"t":"mcq","s":"redoks",
"q":"Pada reaksi $\\ce{MnO2 + 4HCl -> MnCl2 + Cl2 + 2H2O}$, zat yang bertindak sebagai oksidator adalah …","o":["$\\ce{MnO2}$","$\\ce{H2O}$","$\\ce{Cl2}$","$\\ce{HCl}$","$\\ce{MnCl2}$"],"x":"Biloks Mn turun dari +4 menjadi +2, berarti MnO₂ tereduksi dan merupakan oksidator.","l":"chem.elektro.redoks","a":0,"w":{"3":"Biloks Cl naik dari −1 ke 0, jadi HCl teroksidasi dan merupakan reduktor."}},
"chem.elektro.redoks.3":{"t":"mcq","s":"redoks",
"q":"Reaksi autoredoks (disproporsionasi) terdapat pada …","o":["$\\ce{Cl2 + 2NaOH -> NaCl + NaClO + H2O}$","$\\ce{NaOH + HCl -> NaCl + H2O}$","$\\ce{CuO + H2 -> Cu + H2O}$","$\\ce{2Na + Cl2 -> 2NaCl}$","$\\ce{Zn + 2HCl -> ZnCl2 + H2}$"],"x":"Biloks Cl dalam $\\ce{Cl2}$ (0) berubah menjadi −1 (NaCl) sekaligus +1 (NaClO), jadi zat yang sama teroksidasi dan tereduksi.","d":2,"l":"chem.elektro.redoks","a":0,"w":{}},
"chem.elektro.redoks.4":{"t":"mcq","s":"setara",
"q":"Pada reaksi setara $a\\,\\ce{MnO4-} + b\\,\\ce{Fe^{2+}} + c\\,\\ce{H+} \\rightarrow d\\,\\ce{Mn^{2+}} + e\\,\\ce{Fe^{3+}} + f\\,\\ce{H2O}$, nilai a, b, dan c berturut-turut adalah …","o":["1, 5, 8","1, 5, 4","5, 1, 8","1, 1, 8","2, 5, 16"],"x":"Mn: +7 → +2 (terima 5e⁻), Fe: +2 → +3 (lepas 1e⁻), jadi perbandingan 1 : 5. Empat atom O menjadi 4 $\\ce{H2O}$, memerlukan 8 $\\ce{H+}$. Cek muatan: $-1+10+8 = 2+15$.","d":3,"l":"chem.elektro.redoks","a":0,"w":{"3":"Mn menerima 5 elektron, sedangkan tiap Fe hanya melepas 1."}},
"chem.elektro.volta.1":{"t":"mcq","s":"esel",
"q":"Diketahui $E^\\circ\\ \\ce{Zn^{2+}}/\\ce{Zn} = -0{,}76$ V dan $E^\\circ\\ \\ce{Cu^{2+}}/\\ce{Cu} = +0{,}34$ V. Potensial sel standar sel Volta dari kedua elektrode ini adalah …","o":["$+0{,}55$ V","$-0{,}42$ V","$+1{,}1$ V","$-1{,}1$ V"],"x":"Cu memiliki $E^\\circ$ lebih besar, jadi katode. $E^\\circ_{sel} = 0{,}34 - (-0{,}76) = +1{,}1$ V.","fam":"f14","l":"chem.elektro.volta","a":2,"w":{"0":"E° tidak dikalikan koefisien karena tidak bergantung pada jumlah zat.","1":"Kedua potensial reduksi dikurangkan, bukan dijumlahkan.","3":"Terbalik: katode dikurangi anode, dan sel Volta selalu bernilai positif."}},
"chem.elektro.volta.2":{"t":"mcq","s":"esel",
"q":"Diketahui $E^\\circ\\ \\ce{Mg^{2+}}/\\ce{Mg} = -2{,}37$ V dan $E^\\circ\\ \\ce{Ag+}/\\ce{Ag} = +0{,}8$ V. Potensial sel standar sel Volta dari kedua elektrode ini adalah …","o":["$-1{,}57$ V","$+3{,}97$ V","$-3{,}17$ V","$+3{,}17$ V"],"x":"Ag memiliki $E^\\circ$ lebih besar, jadi katode. $E^\\circ_{sel} = 0{,}8 - (-2{,}37) = +3{,}17$ V.","fam":"f14","l":"chem.elektro.volta","a":3,"w":{"0":"Kedua potensial reduksi dikurangkan, bukan dijumlahkan.","1":"E° tidak dikalikan koefisien karena tidak bergantung pada jumlah zat.","2":"Terbalik: katode dikurangi anode, dan sel Volta selalu bernilai positif."}},
"chem.elektro.volta.3":{"t":"mcq","s":"esel",
"q":"Diketahui $E^\\circ\\ \\ce{Fe^{2+}}/\\ce{Fe} = -0{,}44$ V dan $E^\\circ\\ \\ce{Ag+}/\\ce{Ag} = +0{,}8$ V. Potensial sel standar sel Volta dari kedua elektrode ini adalah …","o":["$+2{,}04$ V","$-1{,}24$ V","$+1{,}24$ V","$+0{,}36$ V"],"x":"Ag memiliki $E^\\circ$ lebih besar, jadi katode. $E^\\circ_{sel} = 0{,}8 - (-0{,}44) = +1{,}24$ V.","fam":"f14","l":"chem.elektro.volta","a":2,"w":{"0":"E° tidak dikalikan koefisien karena tidak bergantung pada jumlah zat.","1":"Terbalik: katode dikurangi anode, dan sel Volta selalu bernilai positif.","3":"Kedua potensial reduksi dikurangkan, bukan dijumlahkan."}},
"chem.elektro.volta.4":{"t":"mcq","s":"esel",
"q":"Pada sel Volta $\\ce{Zn}|\\ce{Zn^{2+}}||\\ce{Cu^{2+}}|\\ce{Cu}$, pernyataan yang benar adalah …","o":["massa elektrode Cu berkurang","Zn merupakan katode","elektron mengalir dari Zn ke Cu melalui kawat","elektron mengalir melalui jembatan garam","reduksi terjadi pada elektrode Zn"],"x":"Zn teroksidasi di anode dan melepas elektron ke kawat menuju Cu (katode). Jembatan garam hanya mengalirkan ion.","l":"chem.elektro.volta","a":2,"w":{}},
"chem.elektro.volta.5":{"t":"short","s":"faraday",
"q":"Berapa gram perak ($A_r = 108$) yang mengendap jika arus 5 A dialirkan ke larutan $\\ce{AgNO3}$ selama 1.930 detik? ($1\\,F = 96.500$ C)","n":10.8,"x":"Mol elektron $= \\dfrac{5\\times1930}{96500} = 0{,}1$. $\\ce{Ag+ + e- -> Ag}$, jadi Ag $= 0{,}1$ mol $= 10{,}8$ gram.","tol":0.05,"unit":"gram","d":2,"l":"chem.elektro.volta"},
"chem.elektro.volta.6":{"t":"mcq","s":"faraday",
"q":"Arus listrik yang sama mengendapkan 10,8 gram Ag ($A_r = 108$) dari larutan $\\ce{Ag+}$. Massa Cu ($A_r = 63{,}5$) yang mengendap dari larutan $\\ce{Cu^{2+}}$ yang disusun seri adalah …","o":["6,35 gram","12,7 gram","1,59 gram","10,8 gram","3,175 gram"],"x":"Mol elektron $= 10{,}8/108 = 0{,}1$. Mol Cu $= 0{,}1/2 = 0{,}05$, massanya $0{,}05\\times63{,}5 = 3{,}175$ gram.","d":2,"l":"chem.elektro.volta","a":4,"w":{"0":"Cu²⁺ memerlukan 2 elektron per atom, jadi molnya setengah dari Ag."}},
"chem.elektro.volta.7":{"t":"mcq","s":"elektrolisis",
"q":"Elektrolisis larutan $\\ce{NaCl}$ pekat dengan elektrode karbon menghasilkan …","o":["gas $\\ce{H2}$ di katode dan gas $\\ce{Cl2}$ di anode","gas $\\ce{Cl2}$ di katode dan gas $\\ce{H2}$ di anode","gas $\\ce{H2}$ di katode dan gas $\\ce{O2}$ di anode","logam Na di katode dan gas Cl₂ di anode","logam Na di katode dan gas $\\ce{O2}$ di anode"],"x":"Katode: $\\ce{2H2O + 2e- -> H2 + 2OH-}$. Anode: $\\ce{2Cl- -> Cl2 + 2e-}$.","d":2,"l":"chem.elektro.volta","a":0,"w":{"3":"Itu untuk lelehan NaCl. Dalam larutan, air lebih mudah tereduksi daripada Na⁺."}},
"chem.koligatif.kolig.1":{"t":"mcq","s":"molal",
"q":"Sebanyak 18 gram glukosa ($M_r = 180$) dilarutkan dalam 500 gram air ($K_b = 0{,}52$ °C/m). Titik didih larutan pada 1 atm adalah …","o":["$0{,}104$ °C","$100{,}052$ °C","$100{,}104$ °C","$99{,}896$ °C"],"x":"$m = \\dfrac{18}{180}\\times\\dfrac{1000}{500} = 0{,}2$ molal. $\\Delta T_b = 0{,}2\\times0{,}52 = 0{,}104$ °C, jadi titik didihnya $100{,}104$ °C.","fam":"f15","l":"chem.koligatif.kolig","a":2,"w":{"0":"Ini baru kenaikannya (ΔTb). Tambahkan ke 100 °C.","1":"Mol belum dibagi dengan massa pelarut dalam kilogram.","3":"Titik didih larutan naik, bukan turun."}},
"chem.koligatif.kolig.2":{"t":"mcq","s":"molal",
"q":"Sebanyak 12 gram urea ($M_r = 60$) dilarutkan dalam 500 gram air ($K_b = 0{,}52$ °C/m). Titik didih larutan pada 1 atm adalah …","o":["$100{,}208$ °C","$99{,}792$ °C","$100{,}104$ °C","$0{,}208$ °C"],"x":"$m = \\dfrac{12}{60}\\times\\dfrac{1000}{500} = 0{,}4$ molal. $\\Delta T_b = 0{,}4\\times0{,}52 = 0{,}208$ °C, jadi titik didihnya $100{,}208$ °C.","fam":"f15","l":"chem.koligatif.kolig","a":0,"w":{"1":"Titik didih larutan naik, bukan turun.","2":"Mol belum dibagi dengan massa pelarut dalam kilogram.","3":"Ini baru kenaikannya (ΔTb). Tambahkan ke 100 °C."}},
"chem.koligatif.kolig.3":{"t":"mcq","s":"molal",
"q":"Sebanyak 36 gram glukosa ($M_r = 180$) dilarutkan dalam 400 gram air ($K_b = 0{,}52$ °C/m). Titik didih larutan pada 1 atm adalah …","o":["$100{,}26$ °C","$99{,}74$ °C","$0{,}26$ °C","$100{,}104$ °C"],"x":"$m = \\dfrac{36}{180}\\times\\dfrac{1000}{400} = 0{,}5$ molal. $\\Delta T_b = 0{,}5\\times0{,}52 = 0{,}26$ °C, jadi titik didihnya $100{,}26$ °C.","fam":"f15","l":"chem.koligatif.kolig","a":0,"w":{"1":"Titik didih larutan naik, bukan turun.","2":"Ini baru kenaikannya (ΔTb). Tambahkan ke 100 °C.","3":"Mol belum dibagi dengan massa pelarut dalam kilogram."}},
"chem.koligatif.kolig.4":{"t":"mcq","s":"vanthoff",
"q":"Larutan berikut dengan konsentrasi 0,1 m yang mempunyai titik beku paling rendah adalah …","o":["urea","$\\ce{CH3COOH}$","$\\ce{CaCl2}$","$\\ce{NaCl}$","glukosa"],"x":"$\\ce{CaCl2}$ terurai menjadi 3 ion ($i = 3$), partikelnya paling banyak sehingga penurunan titik bekunya paling besar.","l":"chem.koligatif.kolig","a":2,"w":{}},
"chem.koligatif.kolig.5":{"t":"short","s":"vanthoff",
"q":"Hitung penurunan titik beku ($\\Delta T_f$, °C) larutan $\\ce{NaCl}$ 0,2 molal yang terionisasi sempurna ($K_f = 1{,}86$ °C/m).","n":0.744,"x":"$i = 2$, sehingga $\\Delta T_f = 0{,}2\\times1{,}86\\times2 = 0{,}744$ °C.","tol":0.006,"unit":"°C","d":2,"l":"chem.koligatif.kolig"},
"chem.koligatif.kolig.6":{"t":"mcq","s":"osmosis",
"q":"Tekanan osmosis larutan glukosa 0,1 M pada 27 °C ($R = 0{,}082$ L·atm/mol·K) adalah …","o":["4,92 atm","0,246 atm","2,46 atm","0,22 atm","24,6 atm"],"x":"$\\pi = 0{,}1\\times0{,}082\\times300 = 2{,}46$ atm.","l":"chem.koligatif.kolig","a":2,"w":{"3":"Suhu harus diubah ke kelvin: 27 + 273 = 300 K."}},
"chem.organik.hidrokarbon.1":{"t":"mcq","s":"nama",
"q":"Nama IUPAC senyawa $\\ce{CH3-CH(CH3)-CH2-CH(CH3)-CH2-CH3}$ adalah …","o":["2,4-dimetilpentana","2,4-dimetilheksana","3,5-dimetilheksana","1,3-dimetilheksana","2-metil-4-etilpentana"],"x":"Rantai terpanjang 6 atom C. Dari kiri cabang metil berada di C-2 dan C-4, lebih kecil daripada 3 dan 5.","l":"chem.organik.hidrokarbon","a":1,"w":{"2":"Penomoran dimulai dari ujung yang lebih dekat dengan cabang."}},
"chem.organik.hidrokarbon.2":{"t":"mcq","s":"nama",
"q":"Nama yang tepat untuk $\\ce{CH3-CH=CH-CH(CH3)-CH3}$ adalah …","o":["2-metil-2-pentena","1,1-dimetil-2-butena","4-metil-3-pentena","4-metil-2-pentena","2-metil-3-pentena"],"x":"Dinomori dari kiri, ikatan rangkap mulai di C-2 dan metil di C-4.","d":2,"l":"chem.organik.hidrokarbon","a":3,"w":{"4":"Pada alkena, ikatan rangkap yang diprioritaskan mendapat nomor terkecil."}},
"chem.organik.hidrokarbon.3":{"t":"mcq","s":"isomer",
"q":"Jumlah isomer struktur dari $\\ce{C5H12}$ adalah …","o":["6","3","2","4","5"],"x":"Yaitu n-pentana, 2-metilbutana (isopentana), dan 2,2-dimetilpropana (neopentana).","l":"chem.organik.hidrokarbon","a":1,"w":{}},
"chem.organik.hidrokarbon.4":{"t":"mcq","s":"isomer",
"q":"Senyawa yang memiliki isomer geometri (cis-trans) adalah …","o":["2-metil-2-butena","2-butena","propena","butana","1-butena"],"x":"Pada 2-butena, setiap C yang berikatan rangkap mengikat dua gugus berbeda (H dan CH₃).","d":2,"l":"chem.organik.hidrokarbon","a":1,"w":{"4":"Salah satu C berikatan rangkap mengikat dua atom H yang sama."}},
"chem.organik.hidrokarbon.5":{"t":"mcq","s":"reaksi",
"q":"Reaksi $\\ce{CH2=CH2 + Br2 -> CH2Br-CH2Br}$ termasuk reaksi …","o":["eliminasi","polimerisasi","substitusi","esterifikasi","adisi"],"x":"Ikatan rangkap terbuka dan kedua atom Br masuk ke molekul, sehingga disebut adisi.","l":"chem.organik.hidrokarbon","a":4,"w":{}},
"chem.organik.gugus.1":{"t":"mcq","s":"kenal",
"q":"Gugus fungsi senyawa $\\ce{CH3-CO-CH2-CH3}$ dan nama IUPAC-nya adalah …","o":["aldehida, butanal","eter, metoksipropana","keton, 2-butanon","alkohol, 2-butanol","ester, metil propanoat"],"x":"Gugus $\\ce{-CO-}$ di tengah rantai adalah keton; letaknya pada C-2 dari rantai 4 C.","l":"chem.organik.gugus","a":2,"w":{"0":"Aldehida memiliki gugus −CHO di ujung rantai."}},
"chem.organik.gugus.2":{"t":"mcq","s":"reaksi",
"q":"Oksidasi 2-propanol menghasilkan …","o":["metil etanoat","propanon","asam propanoat","propanal","propena"],"x":"2-propanol adalah alkohol sekunder, sehingga teroksidasi menjadi keton (propanon/aseton).","l":"chem.organik.gugus","a":1,"w":{"3":"Propanal berasal dari alkohol primer, yaitu 1-propanol."}},
"chem.organik.gugus.3":{"t":"mcq","s":"reaksi",
"q":"Etil etanoat dibuat dengan mereaksikan …","o":["etanal dan etanol","etanol dan metanol","asam etanoat dan etanol","asam etanoat dan metanol","asam metanoat dan etanol"],"x":"Esterifikasi: asam karboksilat + alkohol ⇌ ester + air. Bagian “etil” dari etanol, “etanoat” dari asam etanoat.","l":"chem.organik.gugus","a":2,"w":{"4":"Asam metanoat akan menghasilkan etil metanoat."}},
"chem.organik.gugus.4":{"t":"mcq","s":"kenal",
"q":"Senyawa $\\ce{C3H8O}$ bereaksi dengan logam Na menghasilkan gas $\\ce{H2}$ dan dapat dioksidasi menjadi asam karboksilat. Senyawa itu adalah …","o":["2-propanol","propanal","propanon","1-propanol","metoksietana"],"x":"Bereaksi dengan Na berarti alkohol (bukan eter), dan teroksidasi menjadi asam karboksilat berarti alkohol primer.","d":3,"l":"chem.organik.gugus","a":3,"w":{"0":"Alkohol sekunder hanya teroksidasi sampai keton."}},
"satrw.info.central.1":{"t":"mcq","s":"main",
"q":"For decades, geologists assumed that the pale streaks on desert boulders were left by rain. In 2019, a team studying boulders in Chile's Atacama Desert, where rain is almost unknown, found the same streaks. Chemical tests showed that fog, rolling in from the Pacific most mornings, had slowly dissolved salts in the rock and redeposited them lower down.\n\n**Which choice best states the main idea of the text?**","o":["The Atacama Desert receives more fog than any other desert.","Salts in desert boulders can be dissolved.","Evidence from the Atacama Desert suggests that fog, not only rain, can produce streaks on desert boulders.","Geologists have stopped studying the effects of rain on rock."],"x":"The text sets up an old assumption (rain), then presents a finding that offers another cause (fog).","l":"satrw.info.central","a":2,"w":{"0":"The text never compares the Atacama with other deserts.","1":"True, but this is one step in the explanation and misses the point of the study."}},
"satrw.info.central.2":{"t":"mcq","s":"detail",
"q":"Leafcutter ants do not eat the leaves they carry. Instead, workers chew the fragments into a pulp on which the colony grows a fungus. The fungus feeds the larvae, while the adult ants get most of their energy from plant sap that they drink as they cut.\n\n**According to the text, what is the main energy source for adult leafcutter ants?**","o":["Sap taken from plants during cutting","The leaf fragments themselves","Larvae raised in the colony","The fungus grown on leaf pulp"],"x":"The last sentence says that adults get most of their energy from plant sap.","l":"satrw.info.central","a":0,"w":{"3":"The text says the fungus feeds the larvae."}},
"satrw.info.central.3":{"t":"mcq","s":"main",
"q":"The poet Emily Dickinson is often imagined as a recluse with no audience. Yet she sent hundreds of poems to friends and relatives, enclosing them in letters, pinning them to gifts, and revising them for particular readers. If she avoided print, she did not avoid being read.\n\n**Which choice best states the main idea of the text?**","o":["Although Dickinson stayed away from publication, she actively shared her poems with chosen readers.","Dickinson revised her poems because friends criticised them.","Dickinson was a recluse who wrote only for herself.","Dickinson's letters are more important than her poems."],"x":"The contrast in the final sentence (avoided print, did not avoid being read) is the central claim.","d":2,"l":"satrw.info.central","a":0,"w":{"2":"This is the common image that the text argues against."}},
"satrw.info.central.4":{"t":"mcq","s":"detail",
"q":"When the first commercial greenhouse in the valley opened in 1987, its owner planned to grow roses. A fungal disease destroyed the first crop within months, and she turned to orchids only because a neighbour offered her two hundred unsold plants. By 1995 the business was the region's largest orchid supplier.\n\n**Based on the text, why did the owner begin growing orchids?**","o":["She expected orchids to sell better than roses.","She wanted to become the region's largest supplier.","She was offered unsold plants after her roses failed.","Orchids resist the fungal disease that killed her roses."],"x":"The text gives two linked events: the rose crop failed, and a neighbour offered orchids.","l":"satrw.info.central","a":2,"w":{"3":"The text never says that orchids resist the disease."}},
"satrw.info.inference.1":{"t":"mcq","s":"infer",
"q":"Ecologists noticed that songbirds near a busy highway sang at a higher pitch than birds of the same species in quiet forests. When the highway closed for four months of repairs, the roadside birds' songs dropped to the pitch heard in the forests. This suggests that ______\n\n**Which choice most logically completes the text?**","o":["roadside birds are a different species from forest birds.","the birds adjust the pitch of their songs in response to traffic noise.","birds near highways have fewer offspring than forest birds.","forest birds would leave if a highway were built nearby."],"x":"The pitch changed when the noise stopped, in the same birds, so the pitch responds to noise.","l":"satrw.info.inference","a":1,"w":{"0":"The text says they are the same species."}},
"satrw.info.inference.2":{"t":"mcq","s":"infer",
"q":"A museum holds two letters said to be by the same eighteenth-century merchant. The paper of the first carries a watermark used only after 1790. Parish records show that the merchant died in 1784. Therefore, ______\n\n**Which choice most logically completes the text?**","o":["the parish records must contain an error.","the first letter could not have been written by the merchant himself.","the second letter was written before the first.","both letters must be modern forgeries."],"x":"Paper made after 1790 cannot have been used by someone who died in 1784. That is all the evidence proves.","d":2,"l":"satrw.info.inference","a":1,"w":{"3":"Nothing is said about the second letter, and paper made after 1790 is not necessarily modern."}},
"satrw.info.inference.3":{"t":"mcq","s":"infer",
"q":"In a study, one group of readers was told that a short story was a true account, and another was told that it was invented. Both groups remembered the same number of events. However, the first group recalled more dates and place names, while the second recalled more about characters' feelings. The researchers concluded that readers' beliefs about a text ______\n\n**Which choice most logically completes the text?**","o":["make true stories more enjoyable than invented ones.","determine how much of it they remember overall.","influence which kinds of details they remember.","have no effect on memory."],"x":"The amount recalled was equal but the type of detail differed, so belief affects what is remembered.","d":2,"l":"satrw.info.inference","a":2,"w":{"1":"Both groups remembered the same number of events."}},
"satrw.info.inference.4":{"t":"mcq","s":"infer",
"q":"Copper pipes were expensive in the early twentieth century, so builders used them mainly where cheaper iron pipes would fail quickly, such as in coastal towns with salty air. Historians surveying houses of that period in an inland town were surprised to find copper pipes in nearly every home. The finding implies that ______\n\n**Which choice most logically completes the text?**","o":["copper was cheaper than iron in the early twentieth century.","the town was once located on the coast.","iron pipes were unavailable throughout the country.","some factor other than salty air led the town's builders to choose copper."],"x":"The usual reason (salty air) does not apply inland, so another reason must explain the choice.","d":3,"l":"satrw.info.inference","a":3,"w":{"0":"The text states the opposite."}},
"satrw.info.evidence.1":{"t":"mcq","s":"text",
"q":"A psychologist hypothesises that taking photographs of objects makes people remember those objects less well, because they rely on the camera to remember for them.\n\n**Which finding, if true, would most directly support the psychologist's hypothesis?**","o":["Museum visitors took more photographs of large objects than of small ones.","Museum visitors who enjoyed the exhibition took more photographs.","Museum visitors remembered paintings better than sculptures.","Museum visitors recalled fewer features of the objects they photographed than of the objects they only looked at."],"x":"The hypothesis compares memory for photographed and non-photographed objects, so the evidence must make that comparison.","l":"satrw.info.evidence","a":3,"w":{"0":"This is about which objects were photographed, not how well they were remembered."}},
"satrw.info.evidence.2":{"t":"mcq","s":"quant",
"q":"A student claims that the city's new bus lanes mainly benefited routes that had previously been the slowest.\n\n**Which choice best uses data from the table to support the claim?**","o":["Route 3 was still faster than Route 14 after the change.","Route 8 reached a higher speed than any other route after the change.","Every route in the table became faster.","Route 14, the slowest route before the change, gained 6 km/h, while Route 3, the fastest, gained only 1 km/h."],"x":"The claim links the size of the gain to the starting speed, so the evidence has to compare gains for slow and fast routes.","d":2,"tb":{"cap":"Average bus speed (km/h)","head":["Route","Before","After"],"rows":[["3","22","23"],["8","16","19"],["14","11","17"]]},"l":"satrw.info.evidence","a":3,"w":{"0":"True, but it does not show who gained most.","1":"Read the table again: Route 3 is the fastest after the change."}},
"satrw.info.evidence.3":{"t":"mcq","s":"text",
"q":"In an essay, a student argues that the narrator of a short story is unreliable because she contradicts her own account of events.\n\n**Which quotation from the story most effectively illustrates the claim?**","o":["\"I had never been in that house before. The third stair creaked, as it always did.\"","\"No one believed me then, and I doubt that anyone will now.\"","\"My brother says it rained that evening. He may be right.\"","\"I was tired, and the road was longer than I remembered from the map.\""],"x":"\"Never been in that house\" conflicts with \"as it always did\", a direct self-contradiction.","d":2,"l":"satrw.info.evidence","a":0,"w":{"1":"Others doubt her here, but she does not contradict herself."}},
"satrw.info.evidence.4":{"t":"mcq","s":"quant",
"q":"Researchers tested whether watering seedlings in the morning or evening affected growth. They claimed that watering time mattered only for the plants grown in sandy soil.\n\n**Which choice best describes data in the table that support the claim?**","o":["Morning-watered seedlings in sandy soil reached 14 cm.","In sandy soil, morning-watered seedlings grew 5 cm taller than evening-watered ones, while in clay soil the heights were equal.","Evening watering produced shorter seedlings in both soils.","Seedlings in clay soil grew taller than seedlings in sandy soil at both watering times."],"x":"\"Only\" needs two facts: a difference in sandy soil and no difference in clay soil.","d":3,"tb":{"cap":"Mean seedling height after 4 weeks (cm)","head":["Soil","Morning","Evening"],"rows":[["Sandy","14","9"],["Clay","17","17"]]},"l":"satrw.info.evidence","a":1,"w":{"2":"In clay soil the heights were the same."}},
"satrw.craft.words.1":{"t":"mcq","s":"precise",
"q":"Because the manuscript's ink had faded so badly, scholars could offer only ______ readings of several lines, noting that new imaging techniques might soon prove them wrong.\n\n**Which choice completes the text with the most logical and precise word or phrase?**","o":["definitive","identical","tentative","elaborate"],"x":"\"Might soon prove them wrong\" shows the readings are provisional: tentative.","l":"satrw.craft.words","a":2,"w":{"0":"The scholars expect they might be proved wrong, so the readings are not final."}},
"satrw.craft.words.2":{"t":"mcq","s":"precise",
"q":"Critics expected the composer's second symphony to repeat the bold experiments of the first. Instead, it was strikingly ______, relying on forms that had been familiar for a century.\n\n**Which choice completes the text with the most logical and precise word or phrase?**","o":["unpopular","innovative","ambitious","conventional"],"x":"\"Instead\" signals a contrast with \"bold experiments\", and \"familiar for a century\" confirms conventional.","l":"satrw.craft.words","a":3,"w":{"0":"The text describes its form, not how audiences received it."}},
"satrw.craft.words.3":{"t":"mcq","s":"precise",
"q":"The two species of beetle are so similar in colour and size that even specialists cannot ______ them without examining their antennae under a microscope.\n\n**Which choice completes the text with the most logical and precise word or phrase?**","o":["distinguish","identify with","protect","combine"],"x":"If they look nearly the same, the difficulty lies in telling them apart.","l":"satrw.craft.words","a":0,"w":{"1":"\"Identify with\" means to feel sympathy for."}},
"satrw.craft.words.4":{"t":"mcq","s":"meaning",
"q":"The senator's remarks were characteristically *spare*: three sentences, no anecdotes, and not one adjective that could be cut.\n\n**As used in the text, what does the word \"spare\" most nearly mean?**","o":["Extra","Plain and brief","Merciful","Unprepared"],"x":"The details after the colon describe a style with nothing unnecessary in it.","d":2,"l":"satrw.craft.words","a":1,"w":{"0":"This is a common meaning of \"spare\", but the clue describes how little was said."}},
"satrw.craft.words.5":{"t":"mcq","s":"precise",
"q":"Far from ______ earlier research, the new findings strengthen it: each of the three original conclusions held up when the experiment was repeated with a larger sample.\n\n**Which choice completes the text with the most logical and precise word or phrase?**","o":["anticipating","publicising","corroborating","undermining"],"x":"\"Far from X, the findings strengthen it\" means X is the opposite of strengthening.","d":3,"l":"satrw.craft.words","a":3,"w":{"2":"Watch \"far from\": the blank must be the opposite of \"strengthen\"."}},
"satrw.craft.structure.1":{"t":"mcq","s":"purpose",
"q":"Many guides advise beginning photographers to buy the best camera they can afford. But a costly camera cannot choose a subject, wait for the light to change, or notice a gesture. Those skills, which matter most, are learned just as well with a phone.\n\n**Which choice best states the main purpose of the text?**","o":["To explain how to choose a camera","To compare the image quality of cameras and phones","To challenge common advice about how beginners should start in photography","To describe the history of photography guides"],"x":"The first sentence gives the usual advice and \"But\" introduces the disagreement.","l":"satrw.craft.structure","a":2,"w":{"0":"The text argues that the choice of camera matters less than people think."}},
"satrw.craft.structure.2":{"t":"mcq","s":"purpose",
"q":"The octopus *Octopus vulgaris* can open a screw-top jar. **It can also recognise individual human keepers.** Yet it lives only a year or two and learns almost nothing from its parents. Its intelligence, unlike that of apes or crows, seems to develop without any teaching at all.\n\n**Which choice best describes the function of the sentence in bold in the text as a whole?**","o":["It adds an example of the ability that the text goes on to discuss.","It compares octopuses with apes and crows.","It explains how octopuses learn from their parents.","It presents a claim that the text later rejects."],"x":"\"Also\" adds a second example of intelligence. The rest of the text asks how that intelligence arises.","d":2,"l":"satrw.craft.structure","a":0,"w":{"3":"\"Yet\" introduces a surprising condition; it does not deny the ability."}},
"satrw.craft.structure.3":{"t":"mcq","s":"cross",
"q":"**Text 1:** Reading on screens weakens understanding. In several studies, students who read articles on paper scored higher on comprehension tests than those who read them on tablets.\n\n**Text 2:** Studies comparing paper and screens often give students a few minutes with an unfamiliar device. When readers have used tablets daily for a year or more, the gap in comprehension nearly disappears.\n\n**Based on the texts, how would the author of Text 2 most likely respond to the conclusion in Text 1?**","o":["By claiming that the studies in Text 1 were never carried out","By suggesting that the results may reflect unfamiliarity with devices rather than screens themselves","By arguing that comprehension tests cannot measure understanding","By agreeing that paper is better for all readers"],"x":"Text 2 accepts that a gap was measured but explains it by lack of experience.","d":2,"l":"satrw.craft.structure","a":1,"w":{"3":"Text 2 says that the gap nearly disappears for experienced users."}},
"satrw.craft.structure.4":{"t":"mcq","s":"cross",
"q":"**Text 1:** Historian Lena Ortiz argues that the city's 1890 street plan was designed to move goods: every major avenue leads to the port.\n\n**Text 2:** The wide avenues of the 1890 plan do reach the port, but letters between the planners rarely mention trade. They return again and again to disease, and to the belief that broad streets would let clean air through crowded districts.\n\n**Which choice best describes the relationship between the texts?**","o":["Text 2 provides further evidence for the argument in Text 1.","Text 2 denies the facts presented in Text 1.","Text 2 accepts an observation made in Text 1 but offers a different explanation for it.","Text 2 discusses a different city from the one in Text 1."],"x":"Both agree on the layout. They disagree on the motive: trade or public health.","d":3,"l":"satrw.craft.structure","a":2,"w":{"1":"Text 2 agrees that the avenues reach the port (\"do reach the port\")."}},
"satrw.expression.transitions.1":{"t":"mcq","s":"trans",
"q":"Early electric cars were quiet, clean and easy to start. ______ they accounted for about a third of the cars on American roads in 1900.\n\n**Which choice completes the text with the most logical transition?**","o":["In contrast,","Accordingly,","Nevertheless,","For example,"],"x":"The second sentence is a consequence of the advantages in the first.","l":"satrw.expression.transitions","a":1,"w":{"2":"The popularity is a result of these qualities, not a surprise."}},
"satrw.expression.transitions.2":{"t":"mcq","s":"trans",
"q":"The bridge was designed to carry 20,000 vehicles a day. ______ by 2010 it was carrying more than 60,000.\n\n**Which choice completes the text with the most logical transition?**","o":["However,","In other words,","Therefore,","Similarly,"],"x":"The actual traffic contrasts with the planned traffic.","l":"satrw.expression.transitions","a":0,"w":{"2":"The higher number is not caused by the design; it goes against it."}},
"satrw.expression.transitions.3":{"t":"mcq","s":"trans",
"q":"Some birds use tools to reach food. ______ New Caledonian crows bend twigs into hooks to pull insects out of tree bark.\n\n**Which choice completes the text with the most logical transition?**","o":["Even so,","As a result,","For instance,","Likewise,"],"x":"The crows are a specific example of the general statement.","l":"satrw.expression.transitions","a":2,"w":{"3":"The crows are a case of the first statement, not a separate parallel case."}},
"satrw.expression.transitions.4":{"t":"mcq","s":"trans",
"q":"Marie Tharp was not allowed aboard the research ships that collected data on the ocean floor. ______ she worked on land, turning thousands of depth readings into the first detailed map of the Atlantic seabed.\n\n**Which choice completes the text with the most logical transition?**","o":["Similarly,","Instead,","For this reason alone,","Moreover,"],"x":"She did one thing (worked on land) in place of another (sailing).","d":2,"l":"satrw.expression.transitions","a":1,"w":{"2":"Too strong, and the map is not explained only by the ban."}},
"satrw.expression.transitions.5":{"t":"mcq","s":"trans",
"q":"The new alloy is lighter than steel and resists rust. ______ it can be recycled without losing strength, a property few lightweight metals share.\n\n**Which choice completes the text with the most logical transition?**","o":["By contrast,","Consequently,","Meanwhile,","What is more,"],"x":"A further advantage is being added to the list.","d":2,"l":"satrw.expression.transitions","a":3,"w":{}},
"satrw.expression.synthesis.1":{"t":"mcq","s":"goal",
"q":"While researching a topic, a student has taken the following notes:\n• Quinoa is a seed crop from the Andes.\n• Rice is a grain crop first grown in Asia.\n• Both are staple foods eaten in many countries.\n• Quinoa contains about 14 g of protein per 100 g (dry).\n• White rice contains about 7 g of protein per 100 g (dry).\n\n**The student wants to emphasise a difference between the two foods. Which choice most effectively uses relevant information from the notes to accomplish this goal?**","o":["Quinoa contains roughly twice as much protein as white rice does.","Rice was first grown in Asia and is now eaten in many countries.","Quinoa and rice are both staple foods in many countries.","Quinoa, a seed crop from the Andes, contains about 14 g of protein per 100 g."],"x":"Only this choice mentions both foods and states how they differ.","l":"satrw.expression.synthesis","a":0,"w":{"2":"This states a similarity."}},
"satrw.expression.synthesis.2":{"t":"mcq","s":"goal",
"q":"While researching a topic, a student has taken the following notes:\n• Katherine Johnson was a mathematician at NASA.\n• She calculated the path of Alan Shepard's 1961 space flight.\n• In 1962, John Glenn asked her to check the computer's figures by hand before his flight.\n• She received the Presidential Medal of Freedom in 2015.\n\n**The student wants to introduce Johnson to an audience unfamiliar with her. Which choice most effectively uses relevant information from the notes to accomplish this goal?**","o":["In 2015, she was awarded the Presidential Medal of Freedom.","Johnson checked the figures by hand in 1962, as Glenn had requested.","Katherine Johnson was a NASA mathematician whose calculations supported some of the first American space flights.","Alan Shepard's flight took place in 1961, one year before John Glenn's."],"x":"An unfamiliar audience needs to know who she was and why she matters.","l":"satrw.expression.synthesis","a":2,"w":{"1":"A reader who does not know Johnson or Glenn would be lost."}},
"satrw.expression.synthesis.3":{"t":"mcq","s":"goal",
"q":"While researching a topic, a student has taken the following notes:\n• A 2020 study examined sleep in 90 teenagers.\n• One group stopped using phones one hour before bed for two weeks.\n• The other group kept its usual habits.\n• The first group slept an average of 21 minutes longer per night.\n• The authors note that the study was small.\n\n**The student wants to present the study's finding along with a limitation. Which choice most effectively uses relevant information from the notes to accomplish this goal?**","o":["A 2020 study compared two groups of teenagers for two weeks.","The authors of a 2020 study of teenagers and sleep note that it was small.","Teenagers who put phones away an hour before bed slept 21 minutes longer on average, though the study included only 90 participants.","Teenagers who stopped using phones an hour before bed slept an average of 21 minutes longer per night."],"x":"The goal has two parts, a finding and a limitation. Only one choice includes both.","d":2,"l":"satrw.expression.synthesis","a":2,"w":{"3":"The finding is here but the limitation is missing."}},
"satrw.expression.synthesis.4":{"t":"mcq","s":"goal",
"q":"While researching a topic, a student has taken the following notes:\n• Batik is a wax-resist method of dyeing cloth.\n• In batik tulis, artisans draw patterns by hand with a canting.\n• In batik cap, artisans stamp patterns with a copper block.\n• A batik tulis cloth can take months to finish.\n• A batik cap cloth can be finished in days.\n\n**The student wants to explain why batik tulis takes longer than batik cap. Which choice most effectively uses relevant information from the notes to accomplish this goal?**","o":["Batik tulis and batik cap are both wax-resist methods of dyeing cloth.","Batik tulis can take months because its patterns are drawn by hand, whereas batik cap patterns are stamped with a copper block.","Artisans use a canting for batik tulis and a copper block for batik cap.","Batik tulis can take months to finish, but batik cap can be finished in days."],"x":"An explanation needs the cause (hand-drawn or stamped) as well as the result (months or days).","d":2,"l":"satrw.expression.synthesis","a":1,"w":{"3":"This states the difference without explaining it."}},
"satrw.conventions.boundaries.1":{"t":"mcq","s":"join",
"q":"The volcano had been silent for two ______ scientists continued to monitor it every day.\n\n**Which choice completes the text so that it conforms to the conventions of Standard English?**","o":["centuries nevertheless","centuries, nevertheless,","centuries; nevertheless,","centuries, nevertheless;"],"x":"Both sides are complete sentences. A semicolon joins them, and \"nevertheless\" is followed by a comma.","l":"satrw.conventions.boundaries","a":2,"w":{"1":"A comma cannot join two complete sentences, and \"nevertheless\" is not a conjunction."}},
"satrw.conventions.boundaries.2":{"t":"mcq","s":"join",
"q":"Although the painting was finished in ______ it was not shown in public until 1951.\n\n**Which choice completes the text so that it conforms to the conventions of Standard English?**","o":["1932,","1932 and","1932;","1932."],"x":"A dependent clause at the start is followed by a comma.","l":"satrw.conventions.boundaries","a":0,"w":{"2":"The first part begins with \"Although\" and cannot stand alone, so no semicolon."}},
"satrw.conventions.boundaries.3":{"t":"mcq","s":"extra",
"q":"The architect Zaha ______ designed buildings on four continents.\n\n**Which choice completes the text so that it conforms to the conventions of Standard English?**","o":["Hadid who was born in Baghdad,","Hadid; who was born in Baghdad,","Hadid, who was born in Baghdad","Hadid, who was born in Baghdad,"],"x":"\"Who was born in Baghdad\" is extra information, so it takes a comma on each side.","l":"satrw.conventions.boundaries","a":3,"w":{"2":"The extra information opens with a comma and must also close with one."}},
"satrw.conventions.boundaries.4":{"t":"mcq","s":"extra",
"q":"The expedition carried only three ______ a compass, a sextant and a chronometer.\n\n**Which choice completes the text so that it conforms to the conventions of Standard English?**","o":["instruments;","instruments","instruments:","instruments. Including"],"x":"A colon after a complete sentence introduces the list.","l":"satrw.conventions.boundaries","a":2,"w":{"0":"A semicolon needs a complete sentence after it."}},
"satrw.conventions.boundaries.5":{"t":"mcq","s":"join",
"q":"The researchers had expected the ice to be about 100 meters ______ measured almost 300.\n\n**Which choice completes the text so that it conforms to the conventions of Standard English?**","o":["thick. It","thick, and","thick, it","thick it"],"x":"Two independent clauses need a full stop (or equivalent). \"And measured\" would wrongly make the researchers the ones who measured 300.","d":2,"l":"satrw.conventions.boundaries","a":0,"w":{"2":"This is a comma splice: two complete sentences joined by a comma."}},
"satrw.conventions.form.1":{"t":"mcq","s":"agree",
"q":"The collection of letters written by the three sisters ______ now kept in the national library.\n\n**Which choice completes the text so that it conforms to the conventions of Standard English?**","o":["have been","is","were","are"],"x":"The subject \"collection\" is singular.","l":"satrw.conventions.form","a":1,"w":{"3":"The subject is \"collection\", not \"letters\" or \"sisters\"."}},
"satrw.conventions.form.2":{"t":"mcq","s":"verb",
"q":"By the time the rescue team arrived, the hikers ______ a shelter from branches and snow.\n\n**Which choice completes the text so that it conforms to the conventions of Standard English?**","o":["have built","build","had built","will have built"],"x":"\"By the time … arrived\" marks an earlier past action: had built.","l":"satrw.conventions.form","a":2,"w":{"0":"The shelter came before another past event, so use the past perfect."}},
"satrw.conventions.form.3":{"t":"mcq","s":"modifier",
"q":"Trained as a chemist, ______\n\n**Which choice completes the text so that it conforms to the conventions of Standard English?**","o":["Rosalind Franklin used X-rays to study the structure of DNA.","the structure of DNA was studied by Rosalind Franklin using X-rays.","Rosalind Franklin's X-rays revealed the structure of DNA.","X-rays were used by Rosalind Franklin to study the structure of DNA."],"x":"The phrase \"Trained as a chemist\" must describe the noun that follows it: Rosalind Franklin.","d":2,"l":"satrw.conventions.form","a":0,"w":{"3":"This says that the X-rays were trained as a chemist."}},
"satrw.conventions.form.4":{"t":"mcq","s":"modifier",
"q":"All of the ______ costumes were sewn by hand before the first performance.\n\n**Which choice completes the text so that it conforms to the conventions of Standard English?**","o":["dancers","dancers's","dancers'","dancer's"],"x":"Plural possessive: the costumes belong to several dancers.","l":"satrw.conventions.form","a":2,"w":{"3":"\"All of the\" shows there is more than one dancer."}},
"satrw.conventions.form.5":{"t":"mcq","s":"verb",
"q":"The new telescope, which astronomers hope will detect planets around distant stars, ______ in 2027.\n\n**Which choice completes the text so that it conforms to the conventions of Standard English?**","o":["launching","to launch","will launch","having launched"],"x":"The clause between commas is extra. The subject \"telescope\" still needs a main verb.","d":2,"l":"satrw.conventions.form","a":2,"w":{"0":"\"Launching\" is not a finite verb, so the sentence would have no main verb."}},
"satm.algebra.lineq.1":{"t":"short","s":"solve",
"q":"If $3(x - 2) + 5 = 20$, what is the value of $x$?","n":7,"x":"Subtract 5: $3(x-2) = 15$. Divide by 3: $x - 2 = 5$, so $x = 7$.","fam":"f16","l":"satm.algebra.lineq"},
"satm.algebra.lineq.2":{"t":"short","s":"solve",
"q":"If $4(x - 3) + 2 = 30$, what is the value of $x$?","n":10,"x":"Subtract 2: $4(x-3) = 28$. Divide by 4: $x - 3 = 7$, so $x = 10$.","fam":"f16","l":"satm.algebra.lineq"},
"satm.algebra.lineq.3":{"t":"short","s":"solve",
"q":"If $5(x - 1) + 3 = 43$, what is the value of $x$?","n":9,"x":"Subtract 3: $5(x-1) = 40$. Divide by 5: $x - 1 = 8$, so $x = 9$.","fam":"f16","l":"satm.algebra.lineq"},
"satm.algebra.lineq.4":{"t":"mcq","s":"solve",
"q":"If $\\dfrac{2x+1}{3} = \\dfrac{x+5}{2}$, what is the value of $4x$?","o":["48","52","26","13"],"x":"Cross-multiply: $4x + 2 = 3x + 15$, so $x = 13$ and $4x = 52$.","d":2,"l":"satm.algebra.lineq","a":1,"w":{"3":"That is x. The question asks for 4x."}},
"satm.algebra.lineq.5":{"t":"mcq","s":"count",
"q":"The equation $5(2x - 3) = 10x + k$ has infinitely many solutions. What is the value of $k$?","o":["$-3$","$-15$","$15$","$0$"],"x":"The left side is $10x - 15$. The two sides are identical only when $k = -15$.","l":"satm.algebra.lineq","a":1,"w":{"0":"Multiply −3 by 5 as well.","2":"Distribute the 5 to −3: the sign stays negative."}},
"satm.algebra.lineq.6":{"t":"mcq","s":"count",
"q":"In the equation $ax + 7 = 4x - 2$, $a$ is a constant. If the equation has no solution, what is the value of $a$?","o":["$0$","$\\tfrac{7}{2}$","$4$","$-4$"],"x":"No solution means equal $x$-coefficients with different constants. $7 \\ne -2$, so $a = 4$.","d":2,"l":"satm.algebra.lineq","a":2,"w":{}},
"satm.algebra.lineq.7":{"t":"mcq","s":"model",
"q":"A gym charges a joining fee of \\$45 and \\$28 per month. Sara has paid \\$269 in total. For how many months has she been a member?","o":["8","9.6","6","10"],"x":"$45 + 28m = 269$, so $28m = 224$ and $m = 8$.","l":"satm.algebra.lineq","a":0,"w":{"1":"Subtract the joining fee before dividing by 28."}},
"satm.algebra.linfn.1":{"t":"mcq","s":"slope",
"q":"Line $\\ell$ passes through $(2, 5)$ and $(6, 13)$ in the $xy$-plane. Which equation defines line $\\ell$?","o":["$y = 2x + 5$","$y = -2x + 9$","$y = 2x + 1$","$y = 2x - 3$"],"x":"Slope $= \\dfrac{13 - 5}{6 - 2} = 2$. Using $(2, 5)$: $b = 5 - (2)(2) = 1$.","fam":"f17","l":"satm.algebra.linfn","a":2,"w":{"0":"The slope is right, but b is the value of y when x = 0, not the y of the first point.","1":"Keep the same order of subtraction for y and x when finding the slope."}},
"satm.algebra.linfn.2":{"t":"mcq","s":"slope",
"q":"Line $\\ell$ passes through $(-1, 7)$ and $(3, -1)$ in the $xy$-plane. Which equation defines line $\\ell$?","o":["$y = -2x + 5$","$y = -2x + 9$","$y = -2x + 7$","$y = 2x + 9$"],"x":"Slope $= \\dfrac{-1 - 7}{3 - (-1)} = -2$. Using $(-1, 7)$: $b = 7 - (-2)(-1) = 5$.","fam":"f17","l":"satm.algebra.linfn","a":0,"w":{"2":"The slope is right, but b is the value of y when x = 0, not the y of the first point.","3":"Keep the same order of subtraction for y and x when finding the slope."}},
"satm.algebra.linfn.3":{"t":"mcq","s":"slope",
"q":"Line $\\ell$ passes through $(1, 4)$ and $(5, -4)$ in the $xy$-plane. Which equation defines line $\\ell$?","o":["$y = -2x + 6$","$y = 2x + 2$","$y = -2x + 4$","$y = -2x + 10$"],"x":"Slope $= \\dfrac{-4 - 4}{5 - 1} = -2$. Using $(1, 4)$: $b = 4 - (-2)(1) = 6$.","fam":"f17","l":"satm.algebra.linfn","a":0,"w":{"1":"Keep the same order of subtraction for y and x when finding the slope.","2":"The slope is right, but b is the value of y when x = 0, not the y of the first point."}},
"satm.algebra.linfn.4":{"t":"mcq","s":"slope",
"q":"Line $p$ is defined by $3x + 4y = 12$. Line $q$ is perpendicular to line $p$. What is the slope of line $q$?","o":["$-\\tfrac{3}{4}$","$\\tfrac{4}{3}$","$-\\tfrac{4}{3}$","$\\tfrac{3}{4}$"],"x":"$y = -\\frac34 x + 3$, so the slope of $p$ is $-\\frac34$. The perpendicular slope is $\\frac43$.","d":2,"l":"satm.algebra.linfn","a":1,"w":{"0":"This is the slope of line p itself.","2":"Take the negative reciprocal: both flip and change the sign."}},
"satm.algebra.linfn.5":{"t":"mcq","s":"interpret",
"q":"The function $h(t) = 24 - 1.5t$ gives the height, in centimeters, of a candle $t$ hours after it is lit. What is the best interpretation of 1.5 in this context?","o":["The candle was 1.5 centimeters tall when it was lit.","The candle is 1.5 centimeters tall after 24 hours.","The candle burns out after 1.5 hours.","The candle gets 1.5 centimeters shorter each hour."],"x":"The coefficient of t is the rate of change: the height drops by 1.5 cm per hour.","l":"satm.algebra.linfn","a":3,"w":{"0":"The starting height is the constant term, 24."}},
"satm.algebra.linfn.6":{"t":"mcq","s":"ineq",
"q":"A courier can carry at most 180 kilograms. Her equipment weighs 12 kilograms, and each parcel weighs 8 kilograms. Which inequality represents the number of parcels, $p$, she can carry?","o":["$12 + 8p \\le 180$","$20p \\le 180$","$12 + 8p \\ge 180$","$8 + 12p \\le 180$"],"x":"Equipment (12) plus 8 kg per parcel must not exceed 180.","l":"satm.algebra.linfn","a":0,"w":{"1":"The equipment is carried once, not once per parcel.","2":"\"At most 180\" sets an upper limit, so use ≤."}},
"satm.algebra.linfn.7":{"t":"short","s":"ineq",
"q":"What is the least integer value of $x$ that satisfies $-3x + 5 < -10$?","n":6,"x":"Subtract 5: $-3x < -15$. Dividing by $-3$ flips the sign: $x > 5$. The least integer is 6.","d":2,"l":"satm.algebra.linfn"},
"satm.algebra.system.1":{"t":"short","s":"solve",
"q":"$2x + 3y = 11$\n$x - y = 3$\nIf $(x, y)$ is the solution to the system, what is the value of $x$?","n":4,"x":"From the second equation $y = x - 3$. Substitute: $2x + 3(x - 3) = 11$, so $5x = 20$ and $x = 4$.","fam":"f18","l":"satm.algebra.system"},
"satm.algebra.system.2":{"t":"short","s":"solve",
"q":"$3x + 2y = 23$\n$x - y = 1$\nIf $(x, y)$ is the solution to the system, what is the value of $x$?","n":5,"x":"From the second equation $y = x - 1$. Substitute: $3x + 2(x - 1) = 23$, so $5x = 25$ and $x = 5$.","fam":"f18","l":"satm.algebra.system"},
"satm.algebra.system.3":{"t":"short","s":"solve",
"q":"$x + 4y = 14$\n$x - y = 4$\nIf $(x, y)$ is the solution to the system, what is the value of $x$?","n":6,"x":"From the second equation $y = x - 4$. Substitute: $x + 4(x - 4) = 14$, so $5x = 30$ and $x = 6$.","fam":"f18","l":"satm.algebra.system"},
"satm.algebra.system.4":{"t":"mcq","s":"solve",
"q":"If $5x + 3y = 31$ and $3x + 5y = 25$, what is the value of $x + y$?","o":["3","56","7","6"],"x":"Add the equations: $8x + 8y = 56$, so $x + y = 7$.","d":2,"l":"satm.algebra.system","a":2,"w":{"1":"That is 8x + 8y. Divide by 8."}},
"satm.algebra.system.5":{"t":"mcq","s":"count",
"q":"$2x - 6y = 9$\n$kx + 3y = 4$\nFor what value of $k$ does the system have no solution?","o":["$2$","$-1$","$-4$","$1$"],"x":"Multiply the second equation by $-2$: $-2kx - 6y = -8$. The lines are parallel when $-2k = 2$, so $k = -1$; $9 \\ne -8$ confirms there is no solution.","d":3,"l":"satm.algebra.system","a":1,"w":{"3":"The y-coefficients have opposite signs, so the x-coefficients must too."}},
"satm.algebra.system.6":{"t":"mcq","s":"model",
"q":"A theater sold 210 tickets for \\$2,340. Adult tickets cost \\$14 and student tickets cost \\$9. How many student tickets were sold?","o":["90","120","105","150"],"x":"$a + s = 210$ and $14a + 9s = 2340$. Substituting $a = 210 - s$: $2940 - 5s = 2340$, so $s = 120$.","d":2,"l":"satm.algebra.system","a":1,"w":{"0":"That is the number of adult tickets."}},
"satm.advanced.quad.1":{"t":"mcq","s":"roots",
"q":"What is the positive solution to $x^2 + 5x - 24 = 0$?","o":["$5$","$8$","$24$","$3$"],"x":"Factor: $(x - 3)(x + 8) = 0$, so $x = 3$ or $x = -8$. The positive solution is 3.","fam":"f19","l":"satm.advanced.quad","a":3,"w":{"1":"A factor (x + a) gives the solution x = −a. Check the signs."}},
"satm.advanced.quad.2":{"t":"mcq","s":"roots",
"q":"What is the positive solution to $x^2 - 7x - 18 = 0$?","o":["$18$","$9$","$7$","$2$"],"x":"Factor: $(x - 9)(x + 2) = 0$, so $x = 9$ or $x = -2$. The positive solution is 9.","fam":"f19","l":"satm.advanced.quad","a":1,"w":{"3":"A factor (x + a) gives the solution x = −a. Check the signs."}},
"satm.advanced.quad.3":{"t":"mcq","s":"roots",
"q":"What is the positive solution to $x^2 + 3x - 28 = 0$?","o":["$7$","$4$","$3$","$28$"],"x":"Factor: $(x - 4)(x + 7) = 0$, so $x = 4$ or $x = -7$. The positive solution is 4.","fam":"f19","l":"satm.advanced.quad","a":1,"w":{"0":"A factor (x + a) gives the solution x = −a. Check the signs."}},
"satm.advanced.quad.4":{"t":"short","s":"vertex",
"q":"The function $f(x) = -2x^2 + 12x - 7$ has a maximum value. What is that maximum value?","n":11,"x":"$x = -\\frac{12}{2(-2)} = 3$. $f(3) = -18 + 36 - 7 = 11$.","d":2,"l":"satm.advanced.quad"},
"satm.advanced.quad.5":{"t":"mcq","s":"vertex",
"q":"A parabola has $x$-intercepts at $-3$ and $9$. What is the $x$-coordinate of its vertex?","o":["12","6","3","−3"],"x":"The vertex lies halfway between the zeros: $\\frac{-3+9}{2} = 3$.","l":"satm.advanced.quad","a":2,"w":{"1":"The midpoint is (−3 + 9) ÷ 2. The distance between the intercepts is 12."}},
"satm.advanced.quad.6":{"t":"mcq","s":"disc",
"q":"In the $xy$-plane, the line $y = 6x + c$ intersects the parabola $y = x^2 + 2x + 9$ at exactly one point. What is the value of $c$?","o":["13","9","4","5"],"x":"$x^2 + 2x + 9 = 6x + c$ gives $x^2 - 4x + (9 - c) = 0$. One solution: $16 - 4(9-c) = 0$, so $9 - c = 4$ and $c = 5$.","d":3,"l":"satm.advanced.quad","a":3,"w":{"0":"Check the sign when you move c to the other side."}},
"satm.advanced.quad.7":{"t":"mcq","s":"disc",
"q":"How many distinct real solutions does $3x^2 - 5x + 4 = 0$ have?","o":["Infinitely many","Zero","Exactly two","Exactly one"],"x":"$b^2 - 4ac = 25 - 48 = -23 < 0$, so there are no real solutions.","fixed":0,"l":"satm.advanced.quad","a":1,"w":{"2":"Check b² − 4ac: it is negative here."}},
"satm.advanced.expo.1":{"t":"mcq","s":"growth",
"q":"The population of a town is 800 today and increases by 5% each year. Which function gives its value $t$ years from now?","o":["$f(t) = 800 + 40t$","$f(t) = 800(0.95)^t$","$f(t) = 800(1.05)^t$","$f(t) = 800(1.5)^t$"],"x":"An increase of 5% multiplies the value by $1.05$ each year.","fam":"f20","l":"satm.advanced.expo","a":2,"w":{"0":"This is linear growth: it adds the same amount each year.","1":"A factor below 1 models a decrease.","3":"1.5 is an increase of 50%. Write 5% as 0.05."}},
"satm.advanced.expo.2":{"t":"mcq","s":"growth",
"q":"The value of an investment, in dollars, is 1200 today and increases by 8% each year. Which function gives its value $t$ years from now?","o":["$f(t) = 1200(1.8)^t$","$f(t) = 1200(1.08)^t$","$f(t) = 1200(0.92)^t$","$f(t) = 1200 + 96t$"],"x":"An increase of 8% multiplies the value by $1.08$ each year.","fam":"f20","l":"satm.advanced.expo","a":1,"w":{"0":"1.8 is an increase of 80%. Write 8% as 0.08.","2":"A factor below 1 models a decrease.","3":"This is linear growth: it adds the same amount each year."}},
"satm.advanced.expo.3":{"t":"mcq","s":"growth",
"q":"A sample of 640 milligrams loses half its mass every 6 days. How many milligrams remain after 24 days?","o":["26.7","40","160","80"],"x":"$24 \\div 6 = 4$ half-lives: $640 \\times \\left(\\frac12\\right)^4 = 40$.","l":"satm.advanced.expo","a":1,"w":{"3":"24 days is 4 half-lives, not 3."}},
"satm.advanced.expo.4":{"t":"mcq","s":"rules",
"q":"Which expression is equivalent to $\\left(8x^6\\right)^{\\frac{2}{3}}$, where $x > 0$?","o":["$4x^9$","$\\tfrac{16}{3}x^4$","$4x^4$","$8x^4$"],"x":"$8^{2/3} = (\\sqrt[3]{8})^2 = 4$ and $x^{6\\cdot 2/3} = x^4$.","d":2,"l":"satm.advanced.expo","a":2,"w":{"1":"Raise 8 to the power ⅔; do not multiply it by ⅔."}},
"satm.advanced.expo.5":{"t":"short","s":"rules",
"q":"If $\\dfrac{3^{a}}{3^{b}} = 81$, what is the value of $a - b$?","n":4,"x":"$3^{a-b} = 81 = 3^4$, so $a - b = 4$.","l":"satm.advanced.expo"},
"satm.advanced.expo.6":{"t":"mcq","s":"rules",
"q":"If $2^{x+1} = 4^{x-2}$, what is the value of $x$?","o":["1","5","−3","3"],"x":"$2^{x+1} = 2^{2x-4}$, so $x + 1 = 2x - 4$ and $x = 5$.","d":2,"l":"satm.advanced.expo","a":1,"w":{"2":"Rewrite 4 as 2² first: 4^(x−2) = 2^(2x−4)."}},
"satm.advanced.poly.1":{"t":"mcq","s":"equiv",
"q":"Which expression is equivalent to $(2x - 5)^2 - (x^2 - 3)$?","o":["$4x^2 - 20x + 28$","$3x^2 + 28$","$3x^2 - 20x + 28$","$3x^2 - 20x + 22$"],"x":"$4x^2 - 20x + 25 - x^2 + 3 = 3x^2 - 20x + 28$.","l":"satm.advanced.poly","a":2,"w":{"1":"(2x − 5)² has a middle term, −20x.","3":"Subtracting −3 adds 3."}},
"satm.advanced.poly.2":{"t":"mcq","s":"equiv",
"q":"Which expression is equivalent to $\\dfrac{x^2 - 9}{x^2 + 5x + 6}$ for $x > 0$?","o":["$\\dfrac{x-3}{x+3}$","$-\\dfrac{9}{5x+6}$","$\\dfrac{x+3}{x+2}$","$\\dfrac{x-3}{x+2}$"],"x":"$\\dfrac{(x-3)(x+3)}{(x+2)(x+3)} = \\dfrac{x-3}{x+2}$.","d":2,"l":"satm.advanced.poly","a":3,"w":{"1":"You can cancel factors, not separate terms."}},
"satm.advanced.poly.3":{"t":"mcq","s":"factor",
"q":"The polynomial $p(x)$ satisfies $p(4) = 0$ and $p(-1) = 6$. Which statement must be true?","o":["$x - 4$ is a factor of $p(x)$.","$x - 6$ is a factor of $p(x)$.","$x + 4$ is a factor of $p(x)$.","$x + 1$ is a factor of $p(x)$."],"x":"By the factor theorem, $p(4) = 0$ means $(x-4)$ divides $p(x)$.","l":"satm.advanced.poly","a":0,"w":{"2":"p(4) = 0 gives the factor x − 4."}},
"satm.advanced.poly.4":{"t":"short","s":"factor",
"q":"What is the remainder when $2x^3 - 3x^2 + 4x - 5$ is divided by $x - 2$?","n":7,"x":"The remainder is $p(2) = 16 - 12 + 8 - 5 = 7$.","d":2,"l":"satm.advanced.poly"},
"satm.advanced.poly.5":{"t":"short","s":"func",
"q":"If $f(x) = 3x - 1$ and $g(x) = x^2 + 1$, what is the value of $g(f(2))$?","n":26,"x":"$f(2) = 5$, then $g(5) = 25 + 1 = 26$.","fam":"f21","l":"satm.advanced.poly"},
"satm.advanced.poly.6":{"t":"short","s":"func",
"q":"If $f(x) = 2x - 5$ and $g(x) = x^2 + 1$, what is the value of $g(f(3))$?","n":2,"x":"$f(3) = 1$, then $g(1) = 1 + 1 = 2$.","fam":"f21","l":"satm.advanced.poly"},
"satm.psda.percent.1":{"t":"mcq","s":"percent",
"q":"The price of a jacket is reduced by 20% to \\$68. What was the original price?","o":["\\$81.60","\\$85.00","\\$88.00","\\$54.40"],"x":"$0.8p = 68$, so $p = 85$.","l":"satm.psda.percent","a":1,"w":{"0":"Adding 20% back uses the wrong base. Divide 68 by 0.80."}},
"satm.psda.percent.2":{"t":"mcq","s":"percent",
"q":"A quantity is increased by 25% and the result is then decreased by 20%. What is the overall percent change from the original quantity?","o":["An increase of 5%","No change","A decrease of 10%","An increase of 45%"],"x":"$1.25 \\times 0.8 = 1$, so the quantity returns to its original value.","d":2,"fam":"f22","l":"satm.psda.percent","a":1,"w":{"0":"Percentages of different bases cannot be subtracted. Multiply the factors."}},
"satm.psda.percent.3":{"t":"mcq","s":"percent",
"q":"A quantity is increased by 40% and the result is then decreased by 30%. What is the overall percent change from the original quantity?","o":["A decrease of 15%","An increase of 70%","An increase of 10%","A decrease of 2%"],"x":"$1.4 \\times 0.7 = 0.98$, which is a decrease of 2%.","d":2,"fam":"f22","l":"satm.psda.percent","a":3,"w":{"2":"Percentages of different bases cannot be subtracted. Multiply the factors."}},
"satm.psda.percent.4":{"t":"mcq","s":"percent",
"q":"A quantity is increased by 50% and the result is then decreased by 10%. What is the overall percent change from the original quantity?","o":["An increase of 35%","An increase of 40%","An increase of 60%","A decrease of 5%"],"x":"$1.5 \\times 0.9 = 1.35$, which is an increase of 35%.","d":2,"fam":"f22","l":"satm.psda.percent","a":0,"w":{"1":"Percentages of different bases cannot be subtracted. Multiply the factors."}},
"satm.psda.percent.5":{"t":"short","s":"ratio",
"q":"A machine fills 45 bottles every 2 minutes. At this rate, how many bottles does it fill in 1.5 hours?","n":2025,"x":"1.5 hours is 90 minutes, or 45 two-minute intervals: $45 \\times 45 = 2025$.","l":"satm.psda.percent"},
"satm.psda.percent.6":{"t":"mcq","s":"ratio",
"q":"The ratio of cats to dogs at a shelter is 3 to 5. If there are 18 more dogs than cats, how many animals are at the shelter in total?","o":["48","144","45","72"],"x":"The difference is 2 parts = 18, so one part is 9. The total is 8 parts = 72.","d":2,"l":"satm.psda.percent","a":3,"w":{"2":"That is the number of dogs only."}},
"satm.psda.stats.1":{"t":"short","s":"center",
"q":"The mean of 5 numbers is 18. When a sixth number is added, the mean becomes 20. What is the sixth number?","n":30,"x":"Totals: $5 \\times 18 = 90$ and $6 \\times 20 = 120$. The sixth number is 30.","l":"satm.psda.stats"},
"satm.psda.stats.2":{"t":"mcq","s":"center",
"q":"A data set of 11 house prices has its largest value, \\$900,000, replaced by \\$2,400,000. Which measure must stay the same?","o":["The median","The range","The standard deviation","The mean"],"x":"The largest value stays the largest, so the middle (6th) value does not move. The mean, range and standard deviation all increase.","l":"satm.psda.stats","a":0,"w":{}},
"satm.psda.stats.3":{"t":"mcq","s":"prob",
"q":"The table shows the club choices of students in two grades. If a student is chosen at random from Grade 11, what is the probability that the student chose science club?","o":["$\\tfrac{16}{30}$","$\\tfrac{14}{60}$","$\\tfrac{14}{30}$","$\\tfrac{14}{32}$"],"x":"Grade 11 has 14 + 16 = 30 students and 14 of them chose science.","tb":{"head":["","Science","Debate","Total"],"rows":[["Grade 10",18,12,30],["Grade 11",14,16,30],["Total",32,28,60]]},"fam":"f23","l":"satm.psda.stats","a":2,"w":{"1":"The student is known to be in Grade 11, so divide by the Grade 11 total only.","3":"That is the probability of Grade 11 given science club."}},
"satm.psda.stats.4":{"t":"mcq","s":"prob",
"q":"The table shows the club choices of students in two grades. If a student is chosen at random from Grade 11, what is the probability that the student chose science club?","o":["$\\tfrac{10}{55}$","$\\tfrac{10}{25}$","$\\tfrac{10}{34}$","$\\tfrac{15}{25}$"],"x":"Grade 11 has 10 + 15 = 25 students and 10 of them chose science.","tb":{"head":["","Science","Debate","Total"],"rows":[["Grade 10",24,6,30],["Grade 11",10,15,25],["Total",34,21,55]]},"fam":"f23","l":"satm.psda.stats","a":1,"w":{"0":"The student is known to be in Grade 11, so divide by the Grade 11 total only.","2":"That is the probability of Grade 11 given science club."}},
"satm.psda.stats.5":{"t":"mcq","s":"infer",
"q":"A researcher surveys 300 randomly selected students from one university and finds that 62% prefer online textbooks, with a margin of error of 4%. Which conclusion is best supported?","o":["Exactly 62% of students at that university prefer online textbooks.","Between 58% and 66% of students at that university plausibly prefer online textbooks.","Online textbooks cause students to perform better.","Between 58% and 66% of all university students in the country prefer online textbooks."],"x":"The result applies to the population sampled, within the margin of error.","d":2,"l":"satm.psda.stats","a":1,"w":{"3":"The sample came from one university, so it only represents that university."}},
"satm.geo.area.1":{"t":"mcq","s":"area",
"q":"A right circular cylinder has a radius of 6 centimeters and a height of 10 centimeters. What is its volume, in cubic centimeters?","o":["$60\\pi$","$360\\pi$","$1440\\pi$","$120\\pi$"],"x":"$V = \\pi r^2 h = \\pi(6)^2(10) = 360\\pi$.","fam":"f24","l":"satm.geo.area","a":1,"w":{"0":"Square the radius in V = πr²h.","3":"This is the curved surface area, 2πrh."}},
"satm.geo.area.2":{"t":"mcq","s":"area",
"q":"A right circular cylinder has a radius of 4 centimeters and a height of 9 centimeters. What is its volume, in cubic centimeters?","o":["$36\\pi$","$72\\pi$","$144\\pi$","$576\\pi$"],"x":"$V = \\pi r^2 h = \\pi(4)^2(9) = 144\\pi$.","fam":"f24","l":"satm.geo.area","a":2,"w":{"0":"Square the radius in V = πr²h.","1":"This is the curved surface area, 2πrh."}},
"satm.geo.area.3":{"t":"mcq","s":"area",
"q":"A right circular cylinder has a radius of 3 centimeters and a height of 20 centimeters. What is its volume, in cubic centimeters?","o":["$180\\pi$","$120\\pi$","$720\\pi$","$60\\pi$"],"x":"$V = \\pi r^2 h = \\pi(3)^2(20) = 180\\pi$.","fam":"f24","l":"satm.geo.area","a":0,"w":{"1":"This is the curved surface area, 2πrh.","3":"Square the radius in V = πr²h."}},
"satm.geo.area.4":{"t":"mcq","s":"area",
"q":"Each side of a square is increased by 30%. By what percent does the area increase?","o":["30%","69%","90%","60%"],"x":"$1.3^2 = 1.69$, an increase of 69%.","d":2,"l":"satm.geo.area","a":1,"w":{"3":"Multiply the factor by itself: 1.3 × 1.3."}},
"satm.geo.area.5":{"t":"mcq","s":"tri",
"q":"In triangle $ABC$, point $D$ lies on $\\overline{AB}$ and point $E$ lies on $\\overline{AC}$ so that $\\overline{DE}$ is parallel to $\\overline{BC}$. If $AD = 4$, $DB = 6$ and $DE = 5$, what is the length of $\\overline{BC}$?","o":["10","15","7.5","12.5"],"x":"Triangles $ADE$ and $ABC$ are similar: $\\frac{BC}{5} = \\frac{10}{4}$, so $BC = 12.5$.","d":2,"l":"satm.geo.area","a":3,"w":{"2":"The matching side of AD is the whole side AB = 10, not DB = 6."}},
"satm.geo.area.6":{"t":"short","s":"tri",
"q":"The angles of a triangle measure $x^\\circ$, $(2x + 10)^\\circ$ and $(3x - 16)^\\circ$. What is the value of $x$?","n":31,"x":"$6x - 6 = 180$, so $x = 31$.","l":"satm.geo.area"},
"satm.geo.trig.1":{"t":"mcq","s":"trig",
"q":"In right triangle $ABC$, angle $C$ is the right angle, $BC = 3$ and $AC = 4$. What is the value of $\\cos A$?","o":["$\\tfrac{3}{5}$","$\\tfrac{4}{5}$","$\\tfrac{5}{4}$","$\\tfrac{3}{4}$"],"x":"The hypotenuse is $\\sqrt{3^2 + 4^2} = 5$. $\\cos A = \\frac{\\text{adjacent}}{\\text{hypotenuse}} = \\frac{4}{5}$.","fam":"f25","l":"satm.geo.trig","a":1,"w":{"0":"BC is opposite angle A, so this is sin A.","3":"This is tan A."}},
"satm.geo.trig.2":{"t":"mcq","s":"trig",
"q":"In right triangle $ABC$, angle $C$ is the right angle, $BC = 5$ and $AC = 12$. What is the value of $\\cos A$?","o":["$\\tfrac{13}{12}$","$\\tfrac{5}{12}$","$\\tfrac{5}{13}$","$\\tfrac{12}{13}$"],"x":"The hypotenuse is $\\sqrt{5^2 + 12^2} = 13$. $\\cos A = \\frac{\\text{adjacent}}{\\text{hypotenuse}} = \\frac{12}{13}$.","fam":"f25","l":"satm.geo.trig","a":3,"w":{"1":"This is tan A.","2":"BC is opposite angle A, so this is sin A."}},
"satm.geo.trig.3":{"t":"mcq","s":"trig",
"q":"In right triangle $ABC$, angle $C$ is the right angle, $BC = 8$ and $AC = 15$. What is the value of $\\cos A$?","o":["$\\tfrac{8}{15}$","$\\tfrac{17}{15}$","$\\tfrac{15}{17}$","$\\tfrac{8}{17}$"],"x":"The hypotenuse is $\\sqrt{8^2 + 15^2} = 17$. $\\cos A = \\frac{\\text{adjacent}}{\\text{hypotenuse}} = \\frac{15}{17}$.","fam":"f25","l":"satm.geo.trig","a":2,"w":{"0":"This is tan A.","3":"BC is opposite angle A, so this is sin A."}},
"satm.geo.trig.4":{"t":"mcq","s":"trig",
"q":"In a right triangle, the acute angles measure $a^\\circ$ and $b^\\circ$. If $\\sin a^\\circ = \\frac{7}{25}$, what is $\\cos b^\\circ$?","o":["$\\tfrac{24}{25}$","$\\tfrac{7}{25}$","$\\tfrac{7}{24}$","$\\tfrac{25}{7}$"],"x":"$a + b = 90$, so $\\cos b^\\circ = \\sin a^\\circ = \\frac{7}{25}$.","l":"satm.geo.trig","a":1,"w":{"0":"That is cos a°. The angles are complementary, so cos b° equals sin a°."}},
"satm.geo.trig.5":{"t":"mcq","s":"circle",
"q":"The equation $x^2 + y^2 - 6x + 8y = 11$ defines a circle in the $xy$-plane. What is its radius?","o":["$\\sqrt{11}$","5","36","6"],"x":"Complete the square: $(x-3)^2 + (y+4)^2 = 11 + 9 + 16 = 36$, so $r = 6$.","d":3,"l":"satm.geo.trig","a":3,"w":{"2":"That is r². Take the square root."}},
"satm.geo.trig.6":{"t":"mcq","s":"circle",
"q":"A circle has radius 9. What is the length of an arc with a central angle of $80^\\circ$?","o":["$2\\pi$","$8\\pi$","$4\\pi$","$18\\pi$"],"x":"$\\frac{80}{360}\\times 2\\pi(9) = \\frac29 \\times 18\\pi = 4\\pi$.","d":2,"l":"satm.geo.trig","a":2,"w":{"3":"This is the full circumference. Take 80/360 of it."}},
"eng.grammar.tenses.1":{"t":"mcq","s":"present",
"q":"My sister ______ in Bandung since 2021.","o":["lived","lives","is living","has lived"],"x":"\"Since\" + a starting point takes the present perfect.","l":"eng.grammar.tenses","a":3,"w":{"1":"\"Since 2021\" links the past to now, so use the present perfect."}},
"eng.grammar.tenses.2":{"t":"mcq","s":"past",
"q":"I ______ dinner when the electricity went out.","o":["am cooking","cooked","was cooking","have cooked"],"x":"Past continuous for the longer action, past simple for the interruption.","l":"eng.grammar.tenses","a":2,"w":{"1":"The cooking was in progress when something interrupted it."}},
"eng.grammar.tenses.3":{"t":"mcq","s":"past",
"q":"When we got to the station, the train ______, so we had to wait an hour for the next one.","o":["already leaves","was already leaving","has already left","had already left"],"x":"The train left before we arrived: past perfect.","d":2,"l":"eng.grammar.tenses","a":3,"w":{"2":"Both events are in the past; the earlier one takes the past perfect."}},
"eng.grammar.tenses.4":{"t":"mcq","s":"future",
"q":"\"The phone is ringing.\" \"OK, I ______ it.\"","o":["'m going to answer","answer","answered","'ll answer"],"x":"Use \"will\" for a decision made at the moment of speaking.","l":"eng.grammar.tenses","a":3,"w":{"0":"The speaker decides at this moment; there was no earlier plan."}},
"eng.grammar.tenses.5":{"t":"mcq","s":"future",
"q":"Look at those dark clouds! It ______.","o":["has rained","rains","is going to rain","will have rained"],"x":"We use \"be going to\" when we can see evidence for a prediction.","l":"eng.grammar.tenses","a":2,"w":{"3":"There is visible evidence for something about to happen."}},
"eng.grammar.tenses.6":{"t":"short","s":"past",
"q":"Type the correct form of the verb in brackets: Last night we ______ (see) a brilliant film.","a":["saw"],"x":"\"Last night\" is a finished time, so use the past simple. \"See\" is irregular: see – saw – seen.","l":"eng.grammar.tenses"},
"eng.grammar.cond.1":{"t":"mcq","s":"real",
"q":"If it ______ tomorrow, we will move the party indoors.","o":["will rain","rains","rained","would rain"],"x":"First conditional: if + present simple, will + verb.","l":"eng.grammar.cond","a":1,"w":{"0":"Do not use \"will\" straight after \"if\" in this kind of sentence."}},
"eng.grammar.cond.2":{"t":"mcq","s":"unreal",
"q":"If I ______ you, I would apologise to her.","o":["will be","am","were","had been"],"x":"Second conditional for advice: \"If I were you, I would…\".","l":"eng.grammar.cond","a":2,"w":{"0":"This is imaginary advice, so use the past form."}},
"eng.grammar.cond.3":{"t":"mcq","s":"unreal",
"q":"If they had left earlier, they ______ the flight.","o":["had caught","will catch","would catch","would have caught"],"x":"Third conditional: if + had + V3, would have + V3.","d":2,"l":"eng.grammar.cond","a":3,"w":{"2":"The situation is in the past, so use would have + V3."}},
"eng.grammar.cond.4":{"t":"mcq","s":"unreal",
"q":"I wish I ______ more time to read, but I am always busy.","o":["have","had","had had","would have had"],"x":"For a wish about the present, use the past simple after \"wish\".","d":2,"l":"eng.grammar.cond","a":1,"w":{"2":"That would be a wish about the past. \"I am always busy\" is about now."}},
"eng.grammar.cond.5":{"t":"mcq","s":"real",
"q":"Plants die if they ______ enough water.","o":["won't get","don't get","wouldn't get","didn't get"],"x":"Zero conditional for facts: present simple in both halves.","l":"eng.grammar.cond","a":1,"w":{}},
"eng.grammar.passive.1":{"t":"mcq","s":"passive",
"q":"The school library ______ by hundreds of students every week.","o":["is visited","visits","is visiting","has visited"],"x":"Present simple passive: is + visited.","l":"eng.grammar.passive","a":0,"w":{"1":"The library does not visit anyone. It receives the action."}},
"eng.grammar.passive.2":{"t":"mcq","s":"passive",
"q":"Choose the correct passive form: \"They are repairing the bridge.\"","o":["The bridge was being repaired.","The bridge is repaired.","The bridge has been repaired.","The bridge is being repaired."],"x":"Present continuous passive: is/are + being + V3.","d":2,"l":"eng.grammar.passive","a":3,"w":{"1":"The active verb is continuous, so the passive needs \"being\"."}},
"eng.grammar.passive.3":{"t":"mcq","s":"report",
"q":"\"I am tired,\" Rani said. → Rani said that ______.","o":["she had tired","she was tired","I was tired","she is being tired"],"x":"am → was, I → she.","l":"eng.grammar.passive","a":1,"w":{"2":"Change the pronoun: \"I\" is Rani."}},
"eng.grammar.passive.4":{"t":"mcq","s":"report",
"q":"\"Where do you live?\" the officer asked me. → The officer asked me ______.","o":["where did I live","where do I live","where I lived","where I live in"],"x":"Reported question: question word + subject + verb, with the tense moved back.","d":2,"l":"eng.grammar.passive","a":2,"w":{"0":"Reported questions use statement word order without \"did\"."}},
"eng.grammar.passive.5":{"t":"mcq","s":"report",
"q":"\"Don't touch the wire,\" the technician told us. → The technician told us ______.","o":["not to touch the wire","that we don't touch the wire","to not touching the wire","don't touch the wire"],"x":"Reported commands use (not) to + verb.","l":"eng.grammar.passive","a":0,"w":{"3":"Use not + to + verb to report a negative command."}},
"eng.grammar.sva.1":{"t":"mcq","s":"agree",
"q":"Each of the students ______ a different project.","o":["have","has","are having","were"],"x":"\"Each\" always takes a singular verb.","l":"eng.grammar.sva","a":1,"w":{"0":"The subject is \"each\", which is singular."}},
"eng.grammar.sva.2":{"t":"mcq","s":"agree",
"q":"The news about the scholarships ______ very encouraging.","o":["have been","are","is","were"],"x":"\"News\" takes a singular verb.","l":"eng.grammar.sva","a":2,"w":{"1":"\"News\" ends in -s but is uncountable and singular."}},
"eng.grammar.sva.3":{"t":"mcq","s":"article",
"q":"She wants to be ______ engineer because she loves solving problems.","o":["(no article)","the","a","an"],"x":"Use a/an with jobs; \"engineer\" begins with a vowel sound.","l":"eng.grammar.sva","a":3,"w":{"0":"A singular job needs an article in English."}},
"eng.grammar.sva.4":{"t":"mcq","s":"article",
"q":"______ sun rises in the east.","o":["A","The","(No article)","An"],"x":"There is only one sun in our sky, so it takes \"the\".","l":"eng.grammar.sva","a":1,"w":{}},
"eng.grammar.sva.5":{"t":"mcq","s":"quant",
"q":"We still have ______ time before the exam, so let's review one more chapter.","o":["a few","a little","many","little"],"x":"\"Time\" is uncountable here and the meaning is positive.","d":2,"l":"eng.grammar.sva","a":1,"w":{"3":"\"Little\" means almost none, but the speaker has enough time to review."}},
"eng.grammar.clauses.1":{"t":"mcq","s":"relative",
"q":"The boy ______ bicycle was stolen has reported it to the police.","o":["who","which","whose","whom"],"x":"\"Whose\" shows possession.","l":"eng.grammar.clauses","a":2,"w":{"0":"The bicycle belongs to the boy, so use the possessive."}},
"eng.grammar.clauses.2":{"t":"mcq","s":"relative",
"q":"Yogyakarta, ______ is famous for its art, attracts many visitors.","o":["that","where","which","who"],"x":"A non-defining clause about a place as a thing uses \"which\".","d":2,"l":"eng.grammar.clauses","a":2,"w":{"0":"\"That\" is not used in clauses between commas."}},
"eng.grammar.clauses.3":{"t":"mcq","s":"gerund",
"q":"They avoided ______ about the accident.","o":["talking","talked","to talk","talk"],"x":"\"Avoid\" is followed by -ing.","l":"eng.grammar.clauses","a":0,"w":{}},
"eng.grammar.clauses.4":{"t":"mcq","s":"gerund",
"q":"He decided ______ a gap year before university.","o":["to take","taking","for taking","take"],"x":"\"Decide\" is followed by to + verb.","l":"eng.grammar.clauses","a":0,"w":{}},
"eng.grammar.clauses.5":{"t":"mcq","s":"gerund",
"q":"I am looking forward to ______ you next week.","o":["meet","be meeting","met","meeting"],"x":"\"Look forward to\" + -ing.","d":2,"l":"eng.grammar.clauses","a":3,"w":{"0":"Here \"to\" is a preposition, so it is followed by -ing."}},
"eng.vocab.colloc.1":{"t":"mcq","s":"colloc",
"q":"We need to ______ a decision before Friday.","o":["make","do","create","give"],"x":"The collocation is \"make a decision\".","l":"eng.vocab.colloc","a":0,"w":{"1":"The natural partner of \"decision\" is \"make\"."}},
"eng.vocab.colloc.2":{"t":"mcq","s":"colloc",
"q":"There was ______ rain last night, so the road is flooded.","o":["big","heavy","strong","hard"],"x":"\"Heavy rain\" is the natural collocation.","l":"eng.vocab.colloc","a":1,"w":{"2":"We say strong wind but heavy rain."}},
"eng.vocab.colloc.3":{"t":"mcq","s":"phrasal",
"q":"The match was ______ because of the storm. It will be played next week.","o":["put on","put off","taken off","called off"],"x":"\"Put off\" means postponed.","d":2,"l":"eng.vocab.colloc","a":1,"w":{"3":"That means cancelled, but the match will still be played."}},
"eng.vocab.colloc.4":{"t":"mcq","s":"phrasal",
"q":"She ______ her grandmother; they have the same smile and the same temper.","o":["takes after","looks after","looks for","takes over"],"x":"\"Take after\" means to resemble an older relative.","d":2,"l":"eng.vocab.colloc","a":0,"w":{}},
"eng.vocab.colloc.5":{"t":"mcq","s":"form",
"q":"He explained the rules very ______.","o":["clarity","clearness","clearly","clear"],"x":"An adverb modifies the verb.","l":"eng.vocab.colloc","a":2,"w":{"3":"This word describes the verb \"explained\", so an adverb is needed."}},
"eng.vocab.colloc.6":{"t":"short","s":"form",
"q":"Type the correct form of the word in brackets: Air ______ (pollute) is a serious problem in big cities.","a":["pollution"],"x":"After \"Air\" we need a noun: pollution.","l":"eng.vocab.colloc"},
"eng.vocab.express.1":{"t":"mcq","s":"respond",
"q":"\"Would you mind opening the window?\" — \"______\"","o":["Yes, I would like to.","Not at all.","You're welcome.","Yes, please."],"x":"\"Would you mind\" asks if it is a problem, so \"Not at all\" means you will do it.","d":2,"l":"eng.vocab.express","a":1,"w":{"3":"Literally this means \"Yes, I would mind\". To agree, say \"Not at all\"."}},
"eng.vocab.express.2":{"t":"mcq","s":"respond",
"q":"\"I failed my driving test again.\" — \"______\"","o":["Congratulations!","I'm sorry to hear that. Better luck next time!","It serves you right, please.","Never mind, thank you."],"x":"Bad news calls for sympathy and encouragement.","l":"eng.vocab.express","a":1,"w":{"3":"This is what you say when you no longer need help."}},
"eng.vocab.express.3":{"t":"mcq","s":"register",
"q":"You are writing an email to a teacher you do not know well. Which request is the most suitable?","o":["I want the reading list now.","Send me the reading list, please.","Can you shoot me the reading list?","I was wondering if you could send me the reading list."],"x":"An indirect question is polite and suitable for a formal email.","l":"eng.vocab.express","a":3,"w":{"2":"\"Shoot me\" is informal and suits friends."}},
"eng.vocab.express.4":{"t":"mcq","s":"respond",
"q":"\"How about going to the museum on Saturday?\" — \"______\"","o":["That sounds great. What time?","It is about history.","Yes, I am.","I went there by bus."],"x":"\"How about…\" is a suggestion, so accept or refuse it.","l":"eng.vocab.express","a":0,"w":{}},
"eng.vocab.express.5":{"t":"mcq","s":"respond",
"q":"A: \"I think school uniforms save time in the morning.\"\nB: \"______ They also make everyone feel equal.\"","o":["I don't agree at all.","I couldn't agree more.","I'm afraid not.","I have no idea."],"x":"\"I couldn't agree more\" means complete agreement.","d":2,"l":"eng.vocab.express","a":1,"w":{"0":"B adds another advantage, so B is on the same side."}},
"eng.reading.short.1":{"t":"mcq","s":"gist",
"q":"What is the purpose of the announcement?","o":["To advertise cameras for sale","To invite new members to join the library","To cancel the photography club","To tell students about a change to a club meeting"],"x":"The first sentence gives the change of time and place.","p":"eng-club","l":"eng.reading.short","a":3,"w":{"2":"The meeting has moved; it has not been cancelled."}},
"eng.reading.short.2":{"t":"mcq","s":"detail",
"q":"What should members bring to the meeting?","o":["A permission letter","A camera","Three printed photographs","Thirty thousand rupiah"],"x":"\"Please bring three printed photos.\"","p":"eng-club","l":"eng.reading.short","a":2,"w":{"1":"The notice says that cameras are not needed."}},
"eng.reading.short.3":{"t":"mcq","s":"detail",
"q":"According to the report, why do hornbills matter to the forest?","o":["They warn other animals of danger.","They spread the seeds of the trees whose fruit they eat.","They make holes in dead trees.","They protect trees from insects."],"x":"The text says that they carry seeds far from the parent tree.","p":"eng-hornbill","l":"eng.reading.short","a":1,"w":{"2":"They nest in holes in living trees; this is not described as helpful to the forest."}},
"eng.reading.short.4":{"t":"mcq","s":"infer",
"q":"The word \"vulnerable\" in the last paragraph is closest in meaning to …","o":["well protected","hard to find","very large","easily harmed"],"x":"The text explains that the family can starve if the male is killed, so the word means easily harmed.","p":"eng-hornbill","d":2,"l":"eng.reading.short","a":3,"w":{}},
"eng.reading.short.5":{"t":"mcq","s":"gist",
"q":"What is the report mainly about?","o":["The life of hornbills and their role in the forest","Why forests in Asia are disappearing","How to keep a hornbill as a pet","How hunters catch hornbills"],"x":"It covers appearance, diet, nesting and importance.","p":"eng-hornbill","l":"eng.reading.short","a":0,"w":{"3":"Hunting is mentioned only at the end."}},
"eng.reading.short.6":{"t":"mcq","s":"infer",
"q":"How did Dimas most likely feel at the end of the story?","o":["Frightened of the river","Bored with fishing","Relieved and a little embarrassed","Angry with his grandfather"],"x":"His face is hot (embarrassment), but he laughs once he knows there is no danger (relief).","p":"eng-river","d":2,"l":"eng.reading.short","a":2,"w":{"0":"He was afraid earlier, but by the end he is laughing."}},
"eng.reading.short.7":{"t":"mcq","s":"detail",
"q":"What was the \"crocodile\" that Dimas saw?","o":["A fishing boat","A floating log","A large fish","His grandfather's net"],"x":"Grandfather pushes the log with his paddle.","p":"eng-river","l":"eng.reading.short","a":1,"w":{}},
"ier.types.tfng.1":{"t":"mcq","s":"tfng",
"q":"Do the following statement and the information in the passage agree?\n\n**Planting dates are agreed at meetings held in water temples.**","o":["True","False","Not Given"],"x":"Paragraph B: representatives meet at water temples, \"where priests and farmers together fix the dates\".","fixed":1,"a":0,"p":"ier-subak","d":2,"w":{},"l":"ier.types.tfng"},
"ier.types.tfng.2":{"t":"mcq","s":"tfng",
"q":"Do the following statement and the information in the passage agree?\n\n**Fields that rest at the same time help farmers to control pests.**","o":["True","False","Not Given"],"x":"Paragraph B: when a whole hillside is dry at once, rats and insects have nowhere to go.","fixed":1,"a":0,"p":"ier-subak","d":2,"w":{},"l":"ier.types.tfng"},
"ier.types.tfng.3":{"t":"mcq","s":"tfng",
"q":"Do the following statement and the information in the passage agree?\n\n**The new rice varieties introduced in the 1970s produced smaller harvests from the first season.**","o":["True","False","Not Given"],"x":"Paragraph C: \"At first, harvests rose.\" The trouble came later.","fixed":1,"a":1,"p":"ier-subak","d":2,"w":{"0":"The passage says harvests rose at first, which is the opposite.","2":"The passage does discuss the first harvests: they rose."},"l":"ier.types.tfng"},
"ier.types.tfng.4":{"t":"mcq","s":"tfng",
"q":"Do the following statement and the information in the passage agree?\n\n**Lansing's computer model was paid for by the Indonesian government.**","o":["True","False","Not Given"],"x":"The passage describes the model and its result but says nothing about who paid for it.","fixed":1,"a":2,"p":"ier-subak","d":2,"w":{"1":"Nothing in the passage contradicts this. The funding is simply not mentioned."},"l":"ier.types.tfng"},
"ier.types.tfng.5":{"t":"mcq","s":"tfng",
"q":"Do the following statement and the information in the passage agree?\n\n**Healthy coral reefs are silent places.**","o":["True","False","Not Given"],"x":"Paragraph A calls a healthy reef \"one of the noisiest places in the sea\".","fixed":1,"a":1,"p":"ier-reef","d":2,"w":{},"l":"ier.types.tfng"},
"ier.types.tfng.6":{"t":"mcq","s":"tfng",
"q":"Do the following statement and the information in the passage agree?\n\n**Young fish use sound to help them choose where to settle.**","o":["True","False","Not Given"],"x":"Paragraph B: larvae \"swim towards the crackle of a living reef\".","fixed":1,"a":0,"p":"ier-reef","d":2,"w":{},"l":"ier.types.tfng"},
"ier.types.tfng.7":{"t":"mcq","s":"tfng",
"q":"Do the following statement and the information in the passage agree?\n\n**The loudspeaker experiment was carried out on reefs in Indonesia.**","o":["True","False","Not Given"],"x":"The passage says only that it took place on \"patches of dead coral\". No country is given.","fixed":1,"a":2,"p":"ier-reef","d":3,"w":{"0":"No location is mentioned in the passage.","1":"The passage does not name another country, so you cannot call it false."},"l":"ier.types.tfng"},
"ier.types.tfng.8":{"t":"mcq","s":"ynng",
"q":"Does the following statement agree with the views of the writer?\n\n**Boredom is a sign that a person lacks imagination.**","o":["Yes","No","Not Given"],"x":"The writer calls this old accusation \"unfair\" in paragraph A.","fixed":1,"a":1,"p":"ier-bored","d":2,"w":{"0":"This is a view the writer reports and then rejects."},"l":"ier.types.tfng"},
"ier.types.tfng.9":{"t":"mcq","s":"ynng",
"q":"Does the following statement agree with the views of the writer?\n\n**Giving bored people a phone removes a chance to think.**","o":["Yes","No","Not Given"],"x":"Paragraph C: reaching for a phone \"ends the search before it has begun\".","fixed":1,"a":0,"p":"ier-bored","d":2,"w":{},"l":"ier.types.tfng"},
"ier.types.tfng.10":{"t":"mcq","s":"ynng",
"q":"Does the following statement agree with the views of the writer?\n\n**Adults are bored more often than teenagers are.**","o":["Yes","No","Not Given"],"x":"The writer never compares adults with teenagers.","fixed":1,"a":2,"p":"ier-bored","d":2,"w":{},"l":"ier.types.tfng"},
"ier.types.headings.1":{"t":"mcq","s":"head",
"q":"Choose the correct heading for **Paragraph B**.","o":["A crop that fed a kingdom of temples","Water shared by agreement","The cost of growing more, faster","Old methods, measured by new tools","Why tourists prefer the hills","A disease that ended a tradition"],"x":"The paragraph explains how temples and farmers' groups share water by an agreed calendar.","fixed":1,"a":1,"p":"ier-subak","d":2,"l":"ier.types.headings","w":{}},
"ier.types.headings.2":{"t":"mcq","s":"head",
"q":"Choose the correct heading for **Paragraph C**.","o":["A crop that fed a kingdom of temples","Water shared by agreement","The cost of growing more, faster","Old methods, measured by new tools","Why tourists prefer the hills","A disease that ended a tradition"],"x":"Official pressure to plant continuously led to pests, water shortages and heavy spending on chemicals.","fixed":1,"a":2,"p":"ier-subak","d":2,"l":"ier.types.headings","w":{}},
"ier.types.headings.3":{"t":"mcq","s":"head",
"q":"Choose the correct heading for **Paragraph D**.","o":["A crop that fed a kingdom of temples","Water shared by agreement","The cost of growing more, faster","Old methods, measured by new tools","Why tourists prefer the hills","A disease that ended a tradition"],"x":"A computer model tested the traditional system and showed that it worked nearly as well as possible.","fixed":1,"a":3,"p":"ier-subak","d":2,"l":"ier.types.headings","w":{}},
"ier.types.headings.4":{"t":"mcq","s":"head",
"q":"Choose the correct heading for **Paragraph A**.","o":["Listening without ears","A quiet place that is not quiet","How a recording is made","What damage sounds like","Bringing animals back with sound","The limits of a promising idea","A new law against noise"],"x":"The paragraph overturns the idea that the sea is silent by listing the sounds of a reef.","fixed":1,"a":1,"p":"ier-reef","d":2,"l":"ier.types.headings","w":{}},
"ier.types.headings.5":{"t":"mcq","s":"head",
"q":"Choose the correct heading for **Paragraph C**.","o":["Listening without ears","A quiet place that is not quiet","How a recording is made","What damage sounds like","Bringing animals back with sound","The limits of a promising idea","A new law against noise"],"x":"It describes how the soundscape changes after bleaching: quieter and less varied.","fixed":1,"a":3,"p":"ier-reef","d":2,"l":"ier.types.headings","w":{}},
"ier.types.headings.6":{"t":"mcq","s":"head",
"q":"Choose the correct heading for **Paragraph D**.","o":["Listening without ears","A quiet place that is not quiet","How a recording is made","What damage sounds like","Bringing animals back with sound","The limits of a promising idea","A new law against noise"],"x":"It reports an experiment in which played recordings attracted fish back to dead coral.","fixed":1,"a":4,"p":"ier-reef","d":2,"l":"ier.types.headings","w":{}},
"ier.types.headings.7":{"t":"mcq","s":"head",
"q":"Choose the correct heading for **Paragraph E**.","o":["Listening without ears","A quiet place that is not quiet","How a recording is made","What damage sounds like","Bringing animals back with sound","The limits of a promising idea","A new law against noise"],"x":"It warns that sound cannot fix warming water and works only alongside other measures.","fixed":1,"a":5,"p":"ier-reef","d":2,"l":"ier.types.headings","w":{}},
"ier.types.headings.8":{"t":"mcq","s":"head",
"q":"Choose the correct heading for **Paragraph B**.","o":["Boredom as a modern invention","An experiment with a dull task","Not every empty minute is useful","What the restless mind is doing","Advice for employers and schools","Why children are never bored"],"x":"It describes a study in which people copied phone numbers before a creative task.","fixed":1,"a":1,"p":"ier-bored","d":2,"l":"ier.types.headings","w":{}},
"ier.types.headings.9":{"t":"mcq","s":"head",
"q":"Choose the correct heading for **Paragraph C**.","o":["Boredom as a modern invention","An experiment with a dull task","Not every empty minute is useful","What the restless mind is doing","Advice for employers and schools","Why children are never bored"],"x":"It explains the mental process: attention turns inward and searches for something more interesting.","fixed":1,"a":3,"p":"ier-bored","d":2,"l":"ier.types.headings","w":{}},
"ier.types.headings.10":{"t":"mcq","s":"head",
"q":"Choose the correct heading for **Paragraph D**.","o":["Boredom as a modern invention","An experiment with a dull task","Not every empty minute is useful","What the restless mind is doing","Advice for employers and schools","Why children are never bored"],"x":"It sets limits on the claim: long-lasting boredom is linked to harm.","fixed":1,"a":2,"p":"ier-bored","d":2,"l":"ier.types.headings","w":{}},
"ier.types.complete.1":{"t":"short","s":"gap",
"q":"Complete the sentence with **ONE WORD** from the passage.\n\nA group of Balinese farmers who share one water source is called a ______.","a":["subak"],"x":"Paragraph A defines the term.","p":"ier-subak","l":"ier.types.complete"},
"ier.types.complete.2":{"t":"short","s":"gap",
"q":"Complete the sentence with **ONE WORD** from the passage.\n\nWhen every farmer planted without a break, fields were attacked by brown planthoppers and ______.","a":["rats"],"x":"Paragraph C: \"Brown planthoppers and rats moved from one green field to the next.\"","p":"ier-subak","d":2,"l":"ier.types.complete"},
"ier.types.complete.3":{"t":"short","s":"gap",
"q":"Complete the sentence with **ONE WORD AND/OR A NUMBER** from the passage.\n\nThe computer model included ______ groups of farmers.","a":["172"],"x":"Paragraph D: \"a model of 172 subaks\".","p":"ier-subak","l":"ier.types.complete"},
"ier.types.complete.4":{"t":"short","s":"gap",
"q":"Complete the sentence with **ONE WORD** from the passage.\n\nThe crackling noise on a reef is produced mainly by snapping ______.","a":["shrimp","shrimps"],"x":"Paragraph A: \"Snapping shrimp produce a constant crackle\".","p":"ier-reef","l":"ier.types.complete"},
"ier.types.complete.5":{"t":"short","s":"gap",
"q":"Complete the sentence with **ONE WORD** from the passage.\n\nMicrophones placed under water are known as ______.","a":["hydrophones","hydrophone"],"x":"Paragraph C introduces the term.","p":"ier-reef","l":"ier.types.complete"},
"ier.types.complete.6":{"t":"short","s":"gap",
"q":"Complete the sentence with **NO MORE THAN TWO WORDS** from the passage.\n\nIn the first task, volunteers copied numbers from a ______.","a":["telephone directory","directory"],"x":"Paragraph B: \"copy numbers from a telephone directory\".","p":"ier-bored","l":"ier.types.complete"},
"ier.types.complete.7":{"t":"short","s":"gap",
"q":"Complete the sentence with **ONE WORD** from the passage.\n\nIn the creative task, volunteers had to think of uses for plastic ______.","a":["cups"],"x":"Paragraph B: \"as many uses as possible for a pair of plastic cups\".","p":"ier-bored","l":"ier.types.complete"},
"ier.types.mcq.1":{"t":"mcq","s":"mcq",
"q":"According to the passage, why did harvests fall after the first years of the new farming programme?","o":["Farmers refused to use chemicals.","The new rice varieties needed no water.","Continuous planting allowed pests to spread.","The temples closed the canals as a protest."],"x":"Paragraph C: with no shared resting period, pests moved from field to field.","p":"ier-subak","d":2,"l":"ier.types.mcq","a":2,"w":{"1":"The passage says that water ran short, not that it was unnecessary."}},
"ier.types.mcq.2":{"t":"mcq","s":"mcq",
"q":"What did the computer model show about the temple schedule?","o":["It was less effective than the government programme.","It came close to the best possible balance of water and pests.","It could be improved by planting all year.","It worked only because of heavy rainfall."],"x":"Paragraph D: the schedule \"came close to the best that could be achieved\".","p":"ier-subak","d":2,"l":"ier.types.mcq","a":1,"w":{"3":"Rainfall is not given as the reason."}},
"ier.types.mcq.3":{"t":"mcq","s":"mcq",
"q":"What happened on the patches of dead coral where reef sounds were played?","o":["The coral began to grow again within weeks.","Only one species of fish returned.","Twice as many fish arrived as on silent patches.","Fish arrived but left within a day."],"x":"Paragraph D: \"twice as many fish\" as on patches without sound.","p":"ier-reef","l":"ier.types.mcq","a":2,"w":{"0":"Paragraph E says that sound cannot make coral grow."}},
"ier.types.mcq.4":{"t":"mcq","s":"mcq",
"q":"What is the writer's main point in the final paragraph about reefs?","o":["Sound may help recovery, but only if the causes of damage are also dealt with.","Sound experiments should be stopped.","Reefs will recover without human help.","Loudspeakers are too expensive to use widely."],"x":"Paragraph E: a loudspeaker can invite fish back but cannot cool the water.","p":"ier-reef","d":2,"l":"ier.types.mcq","a":0,"w":{"3":"Cost is never mentioned."}},
"ier.types.mcq.5":{"t":"mcq","s":"info",
"q":"Which paragraph contains **a warning that boredom can be harmful**?","o":["Paragraph A","Paragraph B","Paragraph C","Paragraph D"],"x":"Paragraph D links frequent, long-lasting boredom with overeating and risky behaviour.","p":"ier-bored","fixed":1,"a":3,"l":"ier.types.mcq","w":{}},
"ier.types.mcq.6":{"t":"mcq","s":"info",
"q":"Which paragraph contains **an explanation of how scientists use recordings to judge a reef's health**?","o":["Paragraph A","Paragraph B","Paragraph C","Paragraph D","Paragraph E"],"x":"Paragraph C explains that hydrophones record a reef and that the mix of sounds shows its condition.","p":"ier-reef","fixed":1,"a":2,"l":"ier.types.mcq","w":{}},
"ier.types.mcq.7":{"t":"mcq","s":"mcq",
"q":"What did the reading group in the boredom study show?","o":["Reading numbers aloud is more enjoyable than copying them.","People who read are never bored.","A more passive dull task led to even more ideas.","Reading improves vocabulary more than writing does."],"x":"Paragraph B: the group that only read the numbers did better still, because the task was more passive.","p":"ier-bored","d":3,"l":"ier.types.mcq","a":2,"w":{"3":"Vocabulary was not measured."}},
"iew.skills.t1.1":{"t":"mcq","s":"overview",
"q":"Which sentence is the best overview of the chart?","o":["Overall, smartphone use rose sharply over the period, while landline use fell, and the two lines crossed around 2010.","In 2005, 20% of households had a smartphone and 80% had a landline.","The graph shows the percentage of households with two kinds of phone.","Smartphones are better than landlines, so people changed."],"x":"It names both trends and the turning point, without listing figures.","d":2,"ch":{"type":"line","cap":"Households with each type of phone (%)","x":["2005","2010","2015","2020"],"s":[["Smartphone",[20,50,75,92]],["Landline",[80,50,35,18]]]},"l":"iew.skills.t1","a":0,"w":{"1":"These are details. An overview gives the main patterns without exact figures.","3":"Task 1 reports data. It does not give opinions or invented reasons."}},
"iew.skills.t1.2":{"t":"mcq","s":"data",
"q":"Landline ownership was 80% in 2005 and 35% in 2015. Which sentence is accurate?","o":["Landline ownership fell by 45 percentage points, to 35%, in 2015.","Landline ownership was fallen at 35% in 2015.","Landline ownership fell to 45% in 2015.","Landline ownership fell by 35% in 2015."],"x":"80 − 35 = 45. \"By\" gives the size of the change and \"to\" gives the end point.","l":"iew.skills.t1","a":0,"w":{"2":"\"Fell to\" gives the final value, which is 35%."}},
"iew.skills.t1.3":{"t":"mcq","s":"compare",
"q":"Coffee sales were 40 tonnes in Italy, 20 tonnes in Spain and 19 tonnes in Portugal. Which sentence compares the data best?","o":["Italy sold 40 tonnes. Spain sold 20 tonnes. Portugal sold 19 tonnes.","Italy sold twice more coffee than Spain and Portugal together.","Coffee is very popular in Italy because Italians love espresso.","Italy sold twice as much coffee as Spain, whose figure was almost the same as Portugal's."],"x":"It groups similar figures and shows the relationship between them.","l":"iew.skills.t1","a":3,"w":{"0":"This lists the figures one by one without comparing them."}},
"iew.skills.t1.4":{"t":"mcq","s":"data",
"q":"Choose the most suitable phrase: \"The number of visitors ______ at around 2 million between 2012 and 2016.\"","o":["fluctuated wildly","soared","remained steady","plunged"],"x":"\"Remained steady at\" describes no real change.","l":"iew.skills.t1","a":2,"w":{"0":"\"At around 2 million\" shows that it hardly changed."}},
"iew.skills.t1.5":{"t":"mcq","s":"compare",
"q":"Which sentence introduces a Task 1 chart best? The question reads: \"The chart below shows how many hours teenagers in four countries spent on sport each week.\"","o":["Sport is very important for teenagers nowadays.","The chart below shows how many hours teenagers in four countries spent on sport each week.","I am going to write about a chart of sport.","The bar chart compares the weekly time teenagers in four countries devoted to sport."],"x":"It paraphrases the task with different words and structure.","l":"iew.skills.t1","a":3,"w":{"1":"Copied words are not counted. Paraphrase the question."}},
"iew.skills.t2.1":{"t":"mcq","s":"thesis",
"q":"Question: \"Some people think universities should be free for everyone. To what extent do you agree or disagree?\"\n\nWhich is the strongest thesis statement?","o":["There are many advantages and disadvantages of free universities.","This essay will discuss whether universities should be free.","Nowadays, education is a very important thing in the world.","I largely agree, because free tuition widens access, although students from wealthy families should still contribute."],"x":"It states how far the writer agrees, gives the main reason, and sets a clear limit.","l":"iew.skills.t2","a":3,"w":{"1":"It announces the topic but gives no position."}},
"iew.skills.t2.2":{"t":"mcq","s":"para",
"q":"Which sentence is the best topic sentence for a paragraph about the effect of remote work on city centres?","o":["I will now write about city centres.","Remote work is good and bad.","One major effect of remote work is that businesses in city centres lose their daytime customers.","For example, a café near my office closed last year."],"x":"It states one clear idea that the rest of the paragraph can develop.","l":"iew.skills.t2","a":2,"w":{"3":"This is supporting evidence, so it belongs later in the paragraph."}},
"iew.skills.t2.3":{"t":"mcq","s":"task",
"q":"Question: \"Discuss both views and give your own opinion.\" Which plan answers the question fully?","o":["Explain views A and B and leave the reader to decide","Explain view A, explain view B, and make your own position clear","Explain why view A is right and leave out view B","Give your own opinion with three personal stories"],"x":"The task has three parts: both views and your opinion.","l":"iew.skills.t2","a":1,"w":{"2":"The task asks for both views."}},
"iew.skills.t2.4":{"t":"mcq","s":"para",
"q":"A student writes: \"Public transport should be cheaper. ______ When a family of four pays more for train tickets than for petrol, driving is the obvious choice.\" Which sentence best fills the gap?","o":["Cars are more comfortable than trains.","Everybody knows that this is true.","Trains were invented in the nineteenth century.","High fares push people back into their cars."],"x":"It explains the claim and leads into the example.","d":2,"l":"iew.skills.t2","a":3,"w":{"1":"This adds no reason. The examiner needs an explanation."}},
"iew.skills.t2.5":{"t":"mcq","s":"thesis",
"q":"Which conclusion is the most effective for an essay arguing that schools should teach financial skills?","o":["In conclusion, teaching young people to manage money would protect many of them from debt, and schools are the only place that reaches them all.","In conclusion, governments should also build more sports centres.","In conclusion, it depends on each person.","In conclusion, I have written about financial skills."],"x":"It restates the position and the main reasons without new ideas.","d":2,"l":"iew.skills.t2","a":0,"w":{"1":"A conclusion should not introduce a new topic."}},
"iew.skills.cohesion.1":{"t":"mcq","s":"link",
"q":"Choose the best option: \"Online courses are flexible. ______, they require strong self-discipline, which many students lack.\"","o":["For example","Therefore","Moreover","However"],"x":"An advantage is followed by a drawback: contrast.","l":"iew.skills.cohesion","a":3,"w":{"2":"The second sentence is a drawback, so contrast is needed, not addition."}},
"iew.skills.cohesion.2":{"t":"mcq","s":"ref",
"q":"Choose the best option: \"Many young people are leaving villages for cities. ______ has left farms without workers.\"","o":["This migration","It","They","Which"],"x":"\"This + summary noun\" refers clearly to the whole idea in the sentence before.","d":2,"l":"iew.skills.cohesion","a":0,"w":{"1":"\"It\" is unclear here: there is no single noun for it to refer to."}},
"iew.skills.cohesion.3":{"t":"mcq","s":"link",
"q":"Which sentence uses a linking expression correctly?","o":["Many families choose private schools, despite of the high cost.","Although the high cost, many families choose private schools.","Despite the high cost, many families choose private schools.","Despite the cost is high, many families choose private schools."],"x":"\"Despite\" + noun phrase. \"Although\" + clause.","l":"iew.skills.cohesion","a":2,"w":{"3":"\"Despite\" is followed by a noun or -ing, not a clause."}},
"iew.skills.cohesion.4":{"t":"mcq","s":"link",
"q":"Which version reads most naturally?","o":["Exercise improves sleep and exercise reduces stress and exercise makes concentration easier.","Exercise improves sleep, it reduces stress, concentration is easier.","Firstly, exercise improves sleep. Moreover, it reduces stress. Furthermore, concentration is easier.","Exercise improves sleep. It also reduces stress, which makes concentration easier."],"x":"The ideas are connected through meaning, reference and one relative clause.","d":2,"l":"iew.skills.cohesion","a":3,"w":{"2":"A linker in every sentence sounds mechanical, and examiners notice it."}},
"iew.skills.gra.1":{"t":"mcq","s":"range",
"q":"Which sentence is grammatically correct?","o":["Children grow up with pets tend to be more responsible.","Children who grow up with pets tend to be more responsible.","Children which grow up with pets tends to be more responsible.","Children who grow up with pets they tend to be more responsible."],"x":"The relative clause describes \"children\", and the main verb is \"tend\".","l":"iew.skills.gra","a":1,"w":{"3":"Do not repeat the subject after a relative clause."}},
"iew.skills.gra.2":{"t":"mcq","s":"lexis",
"q":"Which sentence is most suitable for a Task 2 essay?","o":["Air pollution has serious consequences for public health.","Air pollution is super bad for people's health.","Air pollution's got loads of bad effects.","Air pollution is a thing that is not good."],"x":"It is formal and exact.","l":"iew.skills.gra","a":0,"w":{"1":"\"Super bad\" is informal."}},
"iew.skills.gra.3":{"t":"mcq","s":"range",
"q":"Which revision corrects this sentence: \"The government should invest in railways, it would reduce traffic.\"","o":["The government should invest in railways, which would reduce traffic.","The government should invest in railways, this would reduce traffic.","The government should invests in railways because would reduce traffic.","The government should invest in railways it would reduce traffic."],"x":"The original is a comma splice. A relative clause joins the two ideas correctly.","d":2,"l":"iew.skills.gra","a":0,"w":{"1":"This is still two sentences joined only by a comma."}},
"iew.skills.gra.4":{"t":"mcq","s":"lexis",
"q":"Choose the most precise word: \"The new policy will ______ the gap between rich and poor.\"","o":["decrease down","small","cut off","narrow"],"x":"We say \"narrow (or widen) the gap\".","l":"iew.skills.gra","a":3,"w":{"0":"\"Down\" repeats the meaning, and \"decrease\" is not the usual partner of \"gap\"."}},
"iew.tasks.task1.1":{"t":"essay","s":"t1",
"q":"You should spend about 20 minutes on this task.\n\n**The line graph shows the share of electricity produced from three sources in one country between 2000 and 2020.**\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.","x":"","min":150,"task":1,"ch":{"type":"line","cap":"Share of electricity by source (%)","x":["2000","2005","2010","2015","2020"],"s":[["Coal",[62,58,47,33,18]],["Gas",[25,28,33,36,37]],["Renewables",[5,7,13,24,40]]]},"l":"iew.tasks.task1"},
"iew.tasks.task1.2":{"t":"essay","s":"t1",
"q":"You should spend about 20 minutes on this task.\n\n**The bar chart shows the average number of minutes per day that people in three age groups spent on two activities in 2023.**\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.","x":"","min":150,"task":1,"ch":{"type":"bar","cap":"Average minutes per day, 2023","x":["16–24","25–54","55+"],"s":[["Watching TV",[48,95,212]],["Social media",[156,88,31]]]},"l":"iew.tasks.task1"},
"iew.tasks.task1.3":{"t":"essay","s":"t1",
"q":"You should spend about 20 minutes on this task.\n\n**The table shows the number of international visitors to four cities in 2010, 2015 and 2020 (in millions).**\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.","x":"","min":150,"task":1,"tb":{"cap":"International visitors (millions, illustrative data)","head":["City","2010","2015","2020"],"rows":[["City A","8.2","11.5","3.1"],["City B","6.9","7.4","2.2"],["City C","3.0","6.8","1.9"],["City D","1.1","1.3","0.9"]]},"l":"iew.tasks.task1"},
"iew.tasks.task2.1":{"t":"essay","s":"t2",
"q":"You should spend about 40 minutes on this task.\n\n**Some people believe that schools should replace printed textbooks with tablets. Others think that printed books are still the better choice.**\n\n**Discuss both views and give your own opinion.**\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.","x":"","min":250,"task":2,"l":"iew.tasks.task2"},
"iew.tasks.task2.2":{"t":"essay","s":"t2",
"q":"You should spend about 40 minutes on this task.\n\n**In many cities, young people spend less time outdoors than their parents did at the same age.**\n\n**Why is this happening? What can be done to encourage young people to spend more time outside?**\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.","x":"","min":250,"task":2,"l":"iew.tasks.task2"},
"iew.tasks.task2.3":{"t":"essay","s":"t2",
"q":"You should spend about 40 minutes on this task.\n\n**Some people think that the best way to reduce traffic in cities is to make public transport free.**\n\n**To what extent do you agree or disagree?**\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.","x":"","min":250,"task":2,"l":"iew.tasks.task2"},
"iew.tasks.task2.4":{"t":"essay","s":"t2",
"q":"You should spend about 40 minutes on this task.\n\n**More and more people are choosing to work for themselves instead of for a company.**\n\n**Do the advantages of this trend outweigh the disadvantages?**\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.","x":"","min":250,"task":2,"l":"iew.tasks.task2"}}};
