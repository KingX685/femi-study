'use strict';
// Shared helpers. Everything lives on one object, F, so each file stays small and easy to change.
const F = window.F = window.F || {};

// Build an element: F.h('button.btn', {onclick: fn}, 'Start'). Strings always become text, never markup.
F.h = function (tag, props, ...kids) {
  const [name, ...cls] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props !== null && props !== undefined && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const k in props || {}) {
    const v = props[k];
    if (v === null || v === undefined) continue;
    if (k.startsWith('aria-')) { el.setAttribute(k, String(v)); continue; }      // true and false both matter here
    if (v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'style' && typeof v === 'object') for (const s in v) el.style.setProperty(s, v[s]);
    else if (k === 'art') el.innerHTML = v;                       // only for drawings written in art.js
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  F.add(el, kids);
  return el;
};
F.add = function (el, kids) {
  for (const k of [].concat(kids)) {
    if (k === null || k === undefined || k === false || k === true) continue;
    if (Array.isArray(k)) F.add(el, k);
    else el.append(k.nodeType ? k : document.createTextNode(String(k)));
  }
  return el;
};
F.fill = (el, ...kids) => { el.replaceChildren(); return F.add(el, kids); };
F.icon = (name, size) => F.h('span.ic', { art: F.icons[name] ? `<svg viewBox="0 0 24 24" width="${size || 24}" height="${size || 24}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${F.icons[name]}</svg>` : '' });
F.draw = (svg, cls) => F.h('div' + (cls ? '.' + cls : ''), { art: svg, 'aria-hidden': 'true' });
F.esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

F.btn = (label, fn, opt = {}) => F.h('button.btn' + (opt.kind ? '.' + opt.kind : ''), { type: 'button', onclick: fn, id: opt.id, disabled: opt.off, 'aria-label': opt.say },
  opt.icon && F.icon(opt.icon, opt.isize || 22), label && F.h('span', label));

F.shuffle = function (a, rnd = Math.random) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
F.pick = (a, n) => F.shuffle(a).slice(0, n);
F.one = a => a[Math.floor(Math.random() * a.length)];
F.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
F.sum = a => a.reduce((x, y) => x + y, 0);
F.avg = a => a.length ? F.sum(a) / a.length : 0;
F.plural = (n, w, ws) => n + ' ' + (n === 1 ? w : (ws || w + 's'));
F.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// Dates in her own time zone. Days are whole numbers so gaps are easy to count.
F.dayNo = (t = Date.now()) => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
F.dayDate = n => { const d = new Date(n * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
F.parseDay = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : null; };
F.showDay = n => F.dayDate(n).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
F.whenDay = n => { const d = n - F.dayNo(); return d <= 0 ? 'today' : d === 1 ? 'tomorrow' : d < 7 ? 'on ' + F.dayDate(n).toLocaleDateString('en-GB', { weekday: 'long' }) : 'on ' + F.showDay(n); };
F.clock = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return (m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };

F.toast = function (msg) {
  let t = document.getElementById('toast');
  if (!t) document.body.append(t = F.h('div', { id: 'toast', role: 'status' }));
  t.textContent = msg; t.classList.add('on'); clearTimeout(F.toastT); F.toastT = setTimeout(() => t.classList.remove('on'), 3200);
};
// Keeps the screen on while Femi listens or writes, because phones pause a page when the screen sleeps.
{ let lock = null, users = 0; const get = async () => { try { if (users && !lock && navigator.wakeLock && !document.hidden) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) { /* not allowed, carry on */ } }; F.awake = on => { users = Math.max(0, users + (on ? 1 : -1)); if (users) get(); else if (lock) lock.release().catch(() => {}); }; document.addEventListener('visibilitychange', get); }
F.size = n => n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB';
F.copy = async function (text) { try { await navigator.clipboard.writeText(text); F.toast('Copied'); return true; } catch (e) { return false; } };

// A panel that slides up from the bottom. Returns a close function.
F.sheet = function (title, body, opt = {}) {
  const last = document.activeElement;
  const close = () => { if (!wrap.isConnected) return; wrap.classList.remove('on'); setTimeout(() => wrap.remove(), 220); removeEventListener('keydown', key); if (last && last.isConnected) last.focus({ preventScroll: true }); if (opt.onClose) opt.onClose(); };
  const key = e => { if (e.key === 'Escape') close(); };
  const box = F.h('section.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: '-1' },
    F.h('header', F.h('h2', title), F.h('button.round', { type: 'button', onclick: close, 'aria-label': 'Close' }, F.icon('x'))), F.h('div.sheetbody', body));
  const wrap = F.h('div.veil' + (opt.tall ? '.tall' : ''), { onclick: e => { if (e.target === wrap) close(); } }, box);
  document.body.append(wrap); addEventListener('keydown', key);
  requestAnimationFrame(() => { wrap.classList.add('on'); box.focus({ preventScroll: true }); });
  F.closeSheet = close;
  return close;
};
F.confirm = (title, text, yes, fn) => { const close = F.sheet(title, [F.h('p', text), F.h('div.row', F.btn('Keep it', () => close(), { kind: 'soft' }), F.btn(yes, () => { close(); fn(); }, { kind: 'warn' }))]); };

// Simple, safe formatting for text that comes from AI: paragraphs, lists, bold and small headings only.
F.rich = function (text) {
  const out = F.h('div.rich'); let list = null;
  const inline = (el, s) => { s.split(/(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`)/).forEach(p => { if (/^(\*\*|__)/.test(p)) el.append(F.h('b', p.slice(2, -2))); else if (/^`/.test(p)) el.append(F.h('b', p.slice(1, -1))); else if (p) el.append(p.replace(/(^|\s)\*(\S[^*]*)\*/g, '$1$2')); }); return el; };
  for (const raw of String(text || '').split('\n')) {
    const s = raw.trim(); if (!s) { list = null; continue; }
    let m;
    if ((m = /^#{1,6}\s+(.*)/.exec(s))) { list = null; out.append(inline(F.h('h3'), m[1])); }
    else if ((m = /^[-*•]\s+(.*)/.exec(s))) { if (!list || list.tagName !== 'UL') out.append(list = F.h('ul')); list.append(inline(F.h('li'), m[1])); }
    else if ((m = /^(\d+)[.)]\s+(.*)/.exec(s))) { if (!list || list.tagName !== 'OL') out.append(list = F.h('ol', { start: m[1] })); list.append(inline(F.h('li'), m[2])); }
    else if (/^[-_*]{3,}$/.test(s)) list = null;
    else { list = null; out.append(inline(F.h('p'), s)); }
  }
  return out;
};

// Small sounds made on the spot, so there is nothing to download. She can switch them off.
F.sound = function (kind) {
  if (F.me && F.me().mute) return;
  try {
    const A = F.actx = F.actx || new (window.AudioContext || window.webkitAudioContext)(); if (A.state === 'suspended') A.resume();
    const notes = { yes: [[660, 0], [880, .08]], no: [[240, 0], [190, .1]], tap: [[520, 0]], win: [[523, 0], [659, .1], [784, .2], [1047, .32]] }[kind] || [[500, 0]];
    for (const [f, at] of notes) { const o = A.createOscillator(), g = A.createGain(), t = A.currentTime + at; o.type = kind === 'no' ? 'triangle' : 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kind === 'tap' ? .04 : .09, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g).connect(A.destination); o.start(t); o.stop(t + .25); }
  } catch (e) { /* no sound here, carry on */ }
};
F.buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not supported */ } };
F.calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
