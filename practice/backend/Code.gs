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
  Pictures: ['id', 'part', 'data', 'created'],
  Difficulty: ['when', 'id', 'question', 'lesson', 'from', 'to', 'decision', 'answers', 'right']
};
var NUM = { minutes: 1, right: 1, total: 1, percent: 1, band: 1, no: 1, seconds: 1, answers: 1 };

/* ---------- Setup and menu ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu(APP).addItem('Set up / repair tabs', 'setup').addItem('Show my teacher passcode', 'showPasscode').addItem('Turn on email alerts', 'turnOnEmails').addToUi();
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

// Run this once. Google asks if the script may send email as you, and a test email arrives.
function turnOnEmails() {
  var to = setting_('Email alerts to') || Session.getEffectiveUser().getEmail();
  putSetting_('Email alerts to', to, 'Where email alerts go. You can change it on the tutor page: Tests > Email alerts.');
  testEmail_(to);
  putSetting_('Email alerts', 'on', 'on = you get an email each time a student sends a test.');
  var msg = 'Email alerts are on. A test email is on its way to ' + to + '. Now choose Deploy > Manage deployments, and deploy a new version.';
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
var TEACHER = { login: function () { return {}; }, bank: function () { return { bank: BANK, own: true, pictures: true, levels: true }; }, load: load_, createTest: createTest_, updateTest: updateTest_, attempt: teacherAttempt_, stats: stats_, difficulty: difficulty_, setLevel: setLevel_,
  renameStudent: rename_, mergeStudents: merge_, splitStudent: split_, setStudentStatus: studentStatus_, deleteStudent: deleteStudent_, setAlerts: setAlerts_, testAlert: function () { testEmail_(alerts_().to); return { alerts: alerts_() }; }, removeClass: removeClass_, restoreClass: restoreClass_, deleteClass: deleteClass_, setAttemptStatus: attemptStatus_, gradeEssay: gradeEssay_, saveQuestion: saveQuestion_, setQuestionStatus: questionStatus_, pictures: function (req) { return { pictures: pictures_((req.ids || []).slice(0, 40).map(function (i) { return '[[pic:' + i; }).join()) }; }, savePicture: savePicture_, setShortLink: shortLink_ };
var POOL = { test: 1, submit: 1, result: 1, bank: 1, createTest: 1, attempt: 1, stats: 1, gradeEssay: 1, saveQuestion: 1, setQuestionStatus: 1, difficulty: 1, setLevel: 1 };   // requests that need the question pool
var READS = { pictures: 1, login: 1, bank: 1, load: 1, attempt: 1, stats: 1, difficulty: 1 };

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
function remove_(tab, rowNumbers) {                              // from the bottom up, neighbouring rows together
  var sh = ss_().getSheetByName(tab), r = rowNumbers.slice().sort(function (a, b) { return b - a; });
  if (r.length && sh.getMaxRows() - r.length < 3) sh.insertRowsAfter(sh.getMaxRows(), 20);   // Google refuses to delete the last empty row
  for (var i = 0, n; i < r.length; i += n) { for (n = 1; r[i + n] === r[i] - n; n++); sh.deleteRows(r[i] - n + 1, n); }
}
function find_(list, key, val, what) { for (var i = 0; i < list.length; i++) if (list[i][key] === val) return list[i]; fail_('Could not find that ' + what + '.', 'missing'); }
function setting_(key) { var r = rows_('Settings').filter(function (x) { return x.key === key; })[0]; return r ? r.value.trim() : ''; }
function putSetting_(key, value, note) {
  var r = rows_('Settings').filter(function (x) { return x.key === key; })[0];
  if (!r) append_('Settings', [{ key: key, value: value, note: note }]); else if (r.value !== value) { r.value = value; save_('Settings', r); }
}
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
  var o = parse_(t.options, {}), off = hidden_(), gs = parse_(t.groups, []).filter(function (g) { return off.indexOf(g) < 0; });
  var closed = t.status !== 'open' || !gs.length || (o.closes && new Date(o.closes).getTime() < Date.now());
  return { code: t.code, title: t.title, groups: gs, options: o, closed: !!closed };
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
  var sent = null, out = locked_(function () {
    var before = rows_('Attempts').filter(function (a) { return a.id === id; })[0];
    if (before) return { result: resultView_(before, false) };              // the same attempt sent twice is stored once
    var t = find_(rows_('Tests'), 'code', String(req.code || '').toUpperCase(), 'test'), all = parse_(t.groups, []), off = hidden_(), groups = all.filter(function (g) { return off.indexOf(g) < 0; }), opt = parse_(t.options, {});
    if (t.status !== 'open' || !groups.length || (all.indexOf(req.group) > -1 && off.indexOf(req.group) > -1)) fail_('This test is closed. Please tell your tutor.', 'closed');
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
    sent = { at: at, toMark: items.filter(function (i) { return i.ok === null && i.a; }).length };
    return { result: resultView_(at, false) };
  });
  if (sent) alertTutor_(sent.at, sent.toMark);                                // the result is already saved, so a problem here changes nothing for the student
  return out;
}

/* ---------- Email alerts for the tutor ---------- */
function alerts_() { return { on: setting_('Email alerts') === 'on', to: setting_('Email alerts to'), site: setting_('Tutor page'), problem: PropertiesService.getScriptProperties().getProperty('ALERT_PROBLEM') || '' }; }
function setAlerts_(req) {
  var to = String(req.to || '').trim(), site = String(req.site || '');
  if (to ? !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(to) || to.length > 200 : req.on) fail_('Type one email address, such as name@gmail.com.');
  putSetting_('Email alerts to', to, 'Where email alerts go. You can change it on the tutor page: Tests > Email alerts.');
  putSetting_('Email alerts', req.on ? 'on' : 'off', 'on = you get an email each time a student sends a test.');
  if (/^https:\/\/[^\s"<>]{4,200}$/.test(site)) putSetting_('Tutor page', site, 'The link at the end of each email alert.');
  return { alerts: alerts_() };
}
function email_(to, subject, lines) {
  var props = PropertiesService.getScriptProperties();
  try { MailApp.sendEmail({ to: to, subject: subject, body: lines.join('\n'), name: APP }); if (props.getProperty('ALERT_PROBLEM')) props.setProperty('ALERT_PROBLEM', ''); return ''; }
  catch (e) {
    var m = String(e && e.message || e), p = /too many times|limit|quota/i.test(m) ? "Google's daily email limit was reached. Alerts start again within a day. Results are still saved." : /permission|authori[sz]/i.test(m) ? 'Google has not allowed this script to send email yet. In Apps Script, choose turnOnEmails and press Run, then deploy a new version.' : 'The last email could not be sent. Results are still saved.';
    try { props.setProperty('ALERT_PROBLEM', p); } catch (x) { /* nothing more to do */ }
    return p;
  }
}
function testEmail_(to) {
  if (!to) fail_('Save an email address first.');
  var p = email_(to, 'Email alerts work', ['This is a test from ' + APP + '.', '', 'You will get an email like this each time a student sends a test. You can turn it off on your tutor page: Tests > Email alerts.']);
  if (p) fail_(p);
}
// One subject for each test and class, so that Gmail can keep a whole class in one conversation.
function alertTutor_(a, toMark) {
  try {
    var s = alerts_(); if (!s.on || !s.to) return;
    var score = a.total ? a.percent + '% (' + a.right + ' of ' + a.total + ' correct)' : '', mark = toMark ? toMark + (toMark === 1 ? ' essay' : ' essays') + ' to mark' : '';
    email_(s.to, 'Finished: ' + a.title + ' (' + a.group + ')', [a.student + ': ' + ([score, mark].filter(String).join(', ') || 'sent') + '.', '', 'Test: ' + a.title, 'Class: ' + a.group, 'Sent: ' + a.submitted + ', after ' + Math.max(1, Math.round(a.minutes)) + ' min']
      .concat(a.goodAt ? ['Did well: ' + a.goodAt] : [], a.toImprove ? ['Room for improvement: ' + a.toImprove] : [], ['', s.site ? 'See the answers: ' + s.site : 'See the answers on your tutor page.', 'Turn these emails off there: Tests > Email alerts.']));
  } catch (e) { /* never let an email problem reach the student */ }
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
    if (full && q.note) r.note = q.note;   // marking notes are for the tutor only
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
  s = String(s).replace(/\[\[tag:[^\]]*\]\]\s*/g, '').replace(/\[\[pic:[a-z0-9]+(?:\|([^\]]*))?\]\]/g, function (m, d) { return d && d !== 'picture' ? '[picture: ' + d + ']' : '[picture]'; }).replace(/\\\$/g, '\u0001').replace(/\$/g, '').replace(/\{,\}/g, ',').replace(/\*\*|\*/g, '');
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
  var sent = {}; rows_('Attempts').forEach(function (a) { sent[a.code] = 1; });
  return {
    // Deleted tests that students already sent: the tutor page still marks their questions as given.
    past: rows_('Tests').filter(function (t) { return t.status === 'deleted' && sent[t.code]; }).map(function (t) { return { code: t.code, title: t.title, created: t.created, groups: parse_(t.groups, []), questions: parse_(t.questions, []) }; }),
    tests: rows_('Tests').filter(function (t) { return t.status !== 'deleted'; }).map(function (t) { var v = testView_(t); v.status = t.status; v.created = t.created; v.off = parse_(t.groups, []).filter(function (g) { return v.groups.indexOf(g) < 0; }); v.lessons = parse_(t.lessons, []); v.questions = parse_(t.questions, []); return v; }).reverse(),
    students: rows_('Students').map(function (s) { return { id: s.id, name: s.name, group: s.group, aliases: parse_(s.aliases, []), status: s.status, created: s.created }; }),
    attempts: rows_('Attempts').map(function (a) {
      var toMark = parse_(a.detail, { items: [] }).items.filter(function (i) { return i.ok === null && i.a && !i.mark; }).length;
      return { id: a.id, code: a.code, title: a.title, studentId: a.studentId, typed: a.typedName, group: a.group, submitted: a.submitted, minutes: a.minutes, right: a.right, total: a.total, percent: a.percent, band: a.band, goodAt: a.goodAt, toImprove: a.toImprove, status: a.status, toMark: toMark };
    }).reverse(),
    hidden: hidden_(),
    short: setting_('Short link'),
    alerts: alerts_(),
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
  append_('Tests', [t]); unhide_(groups);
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
  if (req.groups) {
    var off = hidden_(), gs = canonicalGroups_(groups_(req.groups));
    unhide_(gs);
    t.groups = JSON.stringify(gs.concat(parse_(t.groups, []).filter(function (g) { return off.indexOf(g) > -1 && gs.indexOf(g) < 0; })));   // a removed class keeps its place, in case it comes back
  }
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

/* ---------- Difficulty tags ----------
   A changed tag is a row in the Difficulty tab. The newest row for a question wins; deleting its rows brings the first tag back. */
var LEVELS = ['', 'Easier', 'Medium', 'Harder'];
function levelRows_() { return ss_().getSheetByName('Difficulty') ? rows_('Difficulty') : []; }   // a student's request never makes the tab
function logLevel_(id, q, from, to, s) { tab_('Difficulty'); append_('Difficulty', [{ when: now_(), id: id, question: plain_(q.q).slice(0, 300), lesson: (lesson_(q.l) || {}).name, from: LEVELS[from], to: LEVELS[to], decision: from === to ? 'kept' : 'changed', answers: s ? s.n : '', right: s ? s.right : '' }]); }
// How each question in the pool went: every student's first answer to it. Removed students and classes do not count, nor questions a student never opened.
function levelStats_() {
  var S = {}, seen = {}, off = hidden_();
  rows_('Attempts').filter(function (a) { return a.status === 'active' && off.indexOf(a.group) < 0; }).forEach(function (a) {
    parse_(a.detail, { items: [] }).items.forEach(function (i) {
      var k = a.studentId + '|' + i.id; if (seen[k] || !has_(BANK.q, i.id) || BANK.q[i.id].t === 'essay' || (i.a === null && !i.s)) return; seen[k] = 1;
      var s = S[i.id] = S[i.id] || { id: i.id, n: 0, right: 0, blank: 0, secs: 0, timed: 0 }; s.n++; if (i.ok) s.right++; if (i.a === null) s.blank++; if (i.s > 0) { s.secs += i.s; s.timed++; }
    });
  });
  return S;
}
function difficulty_() {
  var S = levelStats_(), items = [];
  BANK.subjects.forEach(function (s) { s.topics.forEach(function (t) { t.lessons.forEach(function (l) { l.q.forEach(function (id) { var x = has_(S, id) && S[id]; if (x) items.push({ id: id, n: x.n, right: x.right, blank: x.blank, secs: x.timed ? Math.round(x.secs / x.timed) : 0 }); }); }); }); });
  return { items: items, log: levelRows_().map(function (r) { return { when: r.when, id: r.id, question: r.question, from: r.from, to: r.to, decision: r.decision, answers: r.answers, right: r.right }; }) };
}
function setLevel_(req) {
  var id = String(req.id || ''), to = Number(req.level); if (!has_(BANK.q, id)) fail_('Could not find that question.', 'missing'); if ([1, 2, 3].indexOf(to) < 0) fail_('Choose Easier, Medium or Harder.');
  var q = BANK.q[id], from = q.d || 1, s = levelStats_()[id];
  if (from !== to || req.keep === true) logLevel_(id, q, from, to, s);
  q.d = to;
  return difficulty_();
}

/* ---------- The tutor's own questions ----------
   Built-in questions live in BANK below. The tutor's own are rows in the Questions tab and are mixed in on every request.
   A question that a test already uses is never rewritten when its answer changes: the new version gets its own id,
   so results that were already sent keep showing exactly what the student saw. */
var BUILT_IN_;
// The same code as site/js/sign.js: it recognises a question that the tutor imported and that is also in the built-in pool.
function sign_(q) {
  var flat = function (s) { return String(s || '').replace(/\[\[(tag|pic):[^\]]*\]\]/g, '').replace(/\s+/g, ' ').trim(); };
  var s = [q.l, flat(q.q)].concat((q.o || []).map(flat).sort()).join('\u0001'), h = 7;
  for (var i = 0; i < s.length; i++) h = (h * 131 + s.charCodeAt(i)) % 9007199254;
  return h.toString(36);
}
function addOwn_() {
  if (BUILT_IN_) BANK = JSON.parse(BUILT_IN_); else BUILT_IN_ = JSON.stringify(BANK);
  LES_ = null;
  rows_('Passages').forEach(function (p) { BANK.passages[p.id] = { title: p.title, text: p.text.trim(), own: p.subject }; });
  var replaced = {}, live = [], src = {};
  Object.keys(BANK.q).forEach(function (id) { if (BANK.q[id].src) src[BANK.q[id].src] = id; });
  rows_('Questions').forEach(function (r) {
    var d = parse_(r.data, null), q = d && d.q; if (!q || !q.l || !q.t || !q.q) return;       // a row that was edited by hand and broke is skipped
    var L = place_(q.l, d.lesson); if (!L) return;
    if (!L.skills[q.s]) L.skills[q.s] = d.skill || [L.name, ''];
    q.own = r.status; BANK.q[r.id] = q;
    if (r.status === 'active') { live.push([L, r.id]); if (q.from) replaced[q.from] = 1; var twin = src[q.src || sign_(q)]; if (twin) { replaced[twin] = 1; q.src = BANK.q[twin].src; if (BANK.q[twin].note && !q.note) q.note = BANK.q[twin].note; } }
  });
  Object.keys(replaced).forEach(function (id) { var L = has_(BANK.q, id) && lesson_(BANK.q[id].l); if (L) L.q = L.q.filter(function (x) { return x !== id; }); });
  live.forEach(function (x) { x[0].q.push(x[1]); });
  levelRows_().forEach(function (r) { var d = LEVELS.indexOf(r.to); if (d > 0 && has_(BANK.q, r.id)) BANK.q[r.id].d = d; });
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
  if (base && base.src) q.src = base.src;   // still the same question after an edit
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
    if (base && base.note) q.note = base.note;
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
  if (base && (base.d || 1) !== q.d) logLevel_(id, q, base.d || 1, q.d);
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
  // graphs that come with the question bank are drawn from FIGS, at the end of this file
  Object.keys(want).forEach(function (id) { if (has_(FIGS, id)) { out[id] = 'data:image/svg+xml;base64,' + Utilities.base64Encode(FIGS[id], Utilities.Charset.UTF_8); delete want[id]; } });
  if (!Object.keys(want).length) return out;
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

/* Classes. Removing one only hides it: tests, students and results stay in the Sheet until the tutor deletes it for good. */
function hidden_() { return parse_(setting_('Removed classes'), []); }
function setHidden_(list) { putSetting_('Removed classes', JSON.stringify(list), 'Classes you removed on the tutor page. You can put them back there.'); }
function unhide_(gs) { var off = hidden_(), left = off.filter(function (g) { return gs.indexOf(g) < 0; }); if (left.length !== off.length) setHidden_(left); }
function removeClass_(req) {
  var g = String(req.group || ''), off = hidden_();
  if (!rows_('Tests').some(function (t) { return t.status !== 'deleted' && parse_(t.groups, []).indexOf(g) > -1; }) && !rows_('Students').some(function (s) { return s.group === g; })) fail_('Could not find that class.', 'missing');
  if (off.indexOf(g) < 0) setHidden_(off.concat(g));
  return {};
}
function restoreClass_(req) { unhide_([String(req.group || '')]); return {}; }
function deleteClass_(req) {
  var g = String(req.group || ''), its = function (r) { return r.group === g; }, row = function (r) { return r._row; };
  if (hidden_().indexOf(g) < 0) fail_('Remove the class first.');
  ['Responses', 'Attempts', 'Students'].forEach(function (tab) { remove_(tab, rows_(tab).filter(its).map(row)); });
  rows_('Tests').forEach(function (t) {
    var gs = parse_(t.groups, []); if (gs.indexOf(g) < 0) return;
    gs = gs.filter(function (x) { return x !== g; }); t.groups = JSON.stringify(gs); if (!gs.length) t.status = 'deleted';
    save_('Tests', t);
  });
  unhide_([g]);                                                    // last, so a deletion that was cut short can be run again
  return {};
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
