// A tiny stand-in for the Google services that Code.gs uses. Used by the tests, the local preview and the demo page.
// It copies two Google Sheets habits on purpose: text starting with "=" becomes a formula, and cells not formatted as text get auto-converted.
(function (g) {
  function Sheet(name, d) { this.name = name; this.d = d; }
  function Range(sh, r, c, nr, nc) { this.sh = sh; this.r = r; this.c = c; this.nr = nr; this.nc = nc; if (r < 1 || c < 1 || nr < 1 || nc < 1) throw new Error('Bad range'); if (r + nr - 1 > sh.d.max) throw new Error('Those rows are out of bounds.'); }
  Range.prototype = {
    setValues: function (v) { if (v.length !== this.nr || v.some(r => r.length !== this.nc)) throw new Error('Size mismatch'); for (var i = 0; i < this.nr; i++) for (var j = 0; j < this.nc; j++) { var R = this.r - 1 + i, C = this.c - 1 + j, x = v[i][j], f = (this.sh.d.fmt[C + ':' + R] || ''); if (typeof x === 'string' && x[0] === '=') x = '#ERROR!'; else if (typeof x === 'string' && f !== '@' && R > 0 && x !== '' && !isNaN(x)) x = Number(x); while (this.sh.d.v.length <= R) this.sh.d.v.push([]); this.sh.d.v[R][C] = x; } g.__changed && g.__changed(); return this; },
    getValues: function () { var o = []; for (var i = 0; i < this.nr; i++) { o.push([]); for (var j = 0; j < this.nc; j++) { var row = this.sh.d.v[this.r - 1 + i] || []; o[i].push(row[this.c - 1 + j] === undefined ? '' : row[this.c - 1 + j]); } } return o; },
    setNumberFormats: function (f) { for (var i = 0; i < this.nr; i++) for (var j = 0; j < this.nc; j++) if (f[i][j] === '@') this.sh.d.fmt[(this.c - 1 + j) + ':' + (this.r - 1 + i)] = '@'; return this; },
    setFontWeight: function () { return this; }
  };
  Sheet.prototype = {
    getRange: function (r, c, nr, nc) { return new Range(this, r, c, nr || 1, nc || 1); },
    getLastRow: function () { return this.d.v.length; }, getMaxRows: function () { return this.d.max; }, insertRowsAfter: function (a, n) { this.d.max += n; },
    getDataRange: function () { return new Range(this, 1, 1, Math.max(1, this.d.v.length), Math.max(1, ...this.d.v.map(r => r.length))); },
    setFrozenRows: function () {}, deleteRows: function (r, n) { if (n >= this.d.max - 1) throw new Error('It is not possible to delete all non-frozen rows.'); for (var i = n - 1; i >= 0; i--) this.deleteRow(r + i); }, deleteRow: function (r) { if (r > this.d.v.length) throw new Error('No row'); this.d.v.splice(r - 1, 1); this.d.max--; var f = {}; Object.keys(this.d.fmt).forEach(k => { var p = k.split(':'), R = +p[1]; if (R === r - 1) return; f[p[0] + ':' + (R > r - 1 ? R - 1 : R)] = '@'; }); this.d.fmt = f; g.__changed && g.__changed(); }
  };
  g.__store = { sheets: {}, props: {} };
  var ss = { getId: () => 'demo', getUrl: () => '', getSheetByName: n => g.__store.sheets[n] ? new Sheet(n, g.__store.sheets[n]) : null, insertSheet: n => { g.__store.sheets[n] = { v: [], fmt: {}, max: 1000 }; return new Sheet(n, g.__store.sheets[n]); } };
  g.SpreadsheetApp = { getActiveSpreadsheet: () => ss, openById: () => ss, flush: () => {}, getUi: () => { throw new Error('no UI'); } };
  g.PropertiesService = { getScriptProperties: () => ({ getProperty: k => g.__store.props[k] || null, setProperty: (k, v) => { g.__store.props[k] = v; } }) };
  g.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) };
  g.Session = { getScriptTimeZone: () => 'Asia/Jakarta', getEffectiveUser: () => ({ getEmail: () => 'tutor@example.com' }) };
  g.__mail = []; g.MailApp = { sendEmail: m => { if (g.__mailError) throw new Error(g.__mailError); g.__mail.push(m); } };
  g.Utilities = { sleep: () => {}, Charset: { UTF_8: 'utf8' }, base64Encode: s => { var b = unescape(encodeURIComponent(s)), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', o = ''; for (var i = 0; i < b.length; i += 3) { var n = b.charCodeAt(i) << 16 | (b.charCodeAt(i + 1) || 0) << 8 | (b.charCodeAt(i + 2) || 0); o += A[n >> 18] + A[n >> 12 & 63] + (i + 1 < b.length ? A[n >> 6 & 63] : '=') + (i + 2 < b.length ? A[n & 63] : '='); } return o; }, getUuid: () => 'xxxxxxxx-xxxx-4xxx-axxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)),
    formatDate: (d) => { var p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); } };
  g.ContentService = { MimeType: { JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType: function () { return this; } }) };
})(typeof globalThis !== 'undefined' ? globalThis : self);
