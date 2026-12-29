'use strict';
// Screens, moving between them, and the Today page.
{
  const h = F.h, view = () => document.getElementById('view');
  F.screens = {}; const trail = []; let undo = [], turn = 0;
  F.onLeave = fn => undo.push(fn);
  F.go = to => { if ('#' + to === location.hash) F.render(); else location.hash = to; };
  F.back = other => { trail.pop(); const p = trail.pop(); F.go(p || other || 'today'); };
  const TABS = [['today', 'Today'], ['learn', 'Learn'], ['play', 'Play'], ['theory', 'Theory'], ['me', 'Me']];

  // F.show puts a screen up. stage: full screen, no tabs. tab: which tab to light.
  F.show = (nodes, opt = {}) => {
    const app = document.getElementById('app'); app.classList.toggle('stage', !!opt.stage); F.studying = !!opt.study;
    F.fill(view(), nodes); if (!opt.keep) scrollTo(0, 0); if (F.moved) view().focus({ preventScroll: true });
    for (const a of document.querySelectorAll('#tabs a')) if (a.dataset.t === (opt.tab || '')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  };
  F.render = async () => {
    const hash = decodeURIComponent(location.hash.slice(1)) || 'today', m = /^([a-z]+)(?:-(.*))?$/.exec(hash) || [0, 'today'], mine = ++turn;
    if (trail[trail.length - 1] !== hash) trail.push(hash); if (trail.length > 60) trail.splice(0, 20);
    if (F.closeSheet) F.closeSheet(); undo.forEach(f => { try { f(); } catch (e) { console.error(e); } }); undo = []; if (F.voice) F.voice.stop();
    document.getElementById('app').classList.toggle('nightfall', F.partOfDay() === 'night');
    const fn = F.screens[m[1]] || F.screens.today, slow = setTimeout(() => { if (mine === turn) F.show(h('div.empty', F.draw(F.femi('think', 120)), h('p', 'One moment…'))); }, 350);
    F.live = () => mine === turn;
    try { await fn(m[2] || ''); } catch (e) { console.error(e); if (mine === turn) F.show(h('div.empty', F.draw(F.femi('oops', 130)), h('h2', 'That page did not load'), h('p.soft', 'Check your network, then try again.'), F.btn('Try again', () => F.render()))); }
    clearTimeout(slow); F.moved = true; F.tabs();
  };
  F.tabs = () => { const n = F.due().length; const t = document.querySelector('#tabs a[data-t=today]'); if (!t) return; let i = t.querySelector('i'); if (!n) { if (i) i.remove(); return; } if (!i) t.append(i = h('i')); i.textContent = n > 99 ? '99' : n; i.setAttribute('aria-label', n + ' to review'); };

  // ---- shared pieces
  F.cloth = (color, k = 'cloth') => { const c = { butter: ['#F2B84B', '#FF5A4E', '#FFF6DF', '#8E1F3A'], coral: ['#B9302A', '#FFD666', '#FFF6DF', '#7A1A2E'], blue: ['#1E4B9E', '#FFD666', '#FFF6DF', '#12306B'], teal: ['#075F5A', '#FFD666', '#FFF6DF', '#04403D'], plum: ['#6E1530', '#FF5A4E', '#FFF6DF', '#470C1E'], leaf: ['#1B5E38', '#FFD666', '#FFF6DF', '#0F3F24'] }[color] || ['#075F5A', '#FFD666', '#FFF6DF', '#04403D'], id = 'cl' + F.uid(); return `<svg class="${k}" preserveAspectRatio="xMidYMin slice" viewBox="0 0 120 56" aria-hidden="true"><defs>${F.wax(id, c[0], c[1], c[2], c[3], .42)}</defs><rect width="120" height="56" fill="url(#${id})"/></svg>`; };
  // Long course names get a tidy place to break on a small cover: Pharma-cology, Micro-biology.
  F.soft = s => s.replace(/[A-Za-z]{11,}/g, w => { const m = /^(.{4,}?)(cology|biology|siology|chology|tology|ology|graphy|metrics|iatrics|tetrics|chemistry|istry|management|sciences?|ation|ition|logical|tional|matics|dynamics|kinetics|ments?|ness|ship)$/i.exec(w); return m ? m[1] + '\u00AD' + m[2] : w.slice(0, Math.ceil(w.length / 2)) + '\u00AD' + w.slice(Math.ceil(w.length / 2)); });
  F.book = c => { const r = F.ready(c.id); return h('a.bk.k-' + (c.color || 'teal'), { href: '#course-' + c.id, 'aria-label': c.name + ', ' + (r.total ? Math.round(r.seen / r.total * 100) + '% learned' : 'no lessons yet') }, h('strong' + (c.name.split(/\s+/).some(w => w.length > 8) ? '.long' : ''), F.soft(c.name)), h('em', r.total ? Math.round(r.seen / r.total * 100) + '%' : 'Empty'), F.draw(F.cloth(c.color), '')); };
  F.ringOf = (p, label) => h('span.ring' + (p >= 1 ? '.done' : ''), { style: { '--p': Math.round(p * 100) } }, p >= 1 ? F.icon('check', 22) : label);
  F.say = (mood, title, text, kind) => h('div.say' + (kind ? '.' + kind : ''), F.draw(F.femi(mood, 96)), h('div.bub', title && h('b', title), text));
  F.top = (title, sub, back, extra) => h('div.top', h('div.wrap', back && h('button.round', { type: 'button', 'aria-label': 'Back', onclick: () => F.back(back) }, F.icon('back', 26)), h('h1', title), sub && h('p.soft', sub), extra));
  F.examLeft = c => { const d = F.parseDay(c.exam); return d === null ? null : d - F.dayNo(); };
  F.nextExam = () => F.courses().map(c => ({ c, d: F.examLeft(c) })).filter(x => x.d !== null && x.d >= 0).sort((a, b) => a.d - b.d)[0] || null;

  // ---- Today
  const hello = () => { const n = F.me().name, h0 = new Date().getHours(); return (h0 >= 5 && h0 < 12 ? 'Good morning' : h0 >= 12 && h0 < 16 ? 'Good afternoon' : h0 >= 16 && h0 < 22 ? 'Good evening' : 'Still up') + (n ? ', ' + n : '') + (h0 >= 22 || h0 < 5 ? '?' : '.'); };
  const nudge = () => {
    const due = F.due().length, ex = F.nextExam(), s = F.streak(), nx = F.nextAny(), row = nx && F.row(nx.ch), done = F.today()[0] >= F.me().goal * 60;
    if (done) return 'You have done your ' + F.me().goal + ' minutes. Anything more today is a bonus.';
    if (ex && ex.d <= 14) return ex.c.name + ' is ' + (ex.d === 0 ? 'today. Quick reviews only, then trust yourself.' : 'in ' + F.plural(ex.d, 'day') + '. Let us lock in what you know.');
    if (due >= 4) return due + ' things are about to slip from your memory. Two minutes will save them.';
    if (row && nx.i) return 'You stopped inside ' + row.title + '. Part ' + (nx.i + 1) + ' is next.';
    if (s >= 3) return s + ' days in a row. Your plant is growing.';
    return row ? 'Next up is ' + row.title + '.' : 'Every lesson is done. Time to keep them fresh.';
  };
  const stepRow = (kind, icon, title, sub, mins) => h('li', h('span.disc.c-' + kind, F.icon(icon)), h('div', h('b', title), sub && h('span.small', sub)), mins && h('time', mins + ' min'));
  F.planRows = plan => {
    const out = []; let last = null;
    for (const s of plan) {
      if (s.do === 'bite' && last && last.do === 'bite' && last.ch === s.ch) { last.to = s.i; continue; }
      last = Object.assign({ to: s.i }, s); out.push(last);
    }
    return out.map(s => {
      const row = s.ch && F.row(s.ch);
      if (s.do === 'review') return stepRow('review', 'redo', 'Remember ' + F.plural(s.keys.length, 'thing'), 'From earlier lessons, before they fade', Math.max(1, Math.round(s.keys.length * .4)));
      if (s.do === 'bite') { const n = s.to - s.i + 1; return stepRow('bite', 'learn', row.title, (n > 1 ? 'Parts ' + (s.i + 1) + ' to ' + (s.to + 1) : 'Part ' + (s.i + 1)) + ' of ' + row.bites, Math.max(1, Math.round(F.partSecs(row) * n / 60))); }
      if (s.do === 'game') return stepRow('game', 'play', 'Play a quick game', 'To make it stick', 1);
      return stepRow('write', 'theory', 'Write like it is the exam', 'One short theory question', 3);
    });
  };

  const setup = done => {
    const me = F.me(), name = h('input', { type: 'text', id: 'su-name', autocomplete: 'given-name', maxlength: 30, value: me.name || '' });
    const level = h('select', { id: 'su-level' }, ['', '100', '200', '300', '400', '500'].map(l => h('option', { value: l, selected: me.level === l }, l ? l + ' level' : 'Choose')));
    let goal = me.goal || 10; const seg = h('div.seg', { role: 'group', 'aria-label': 'Minutes a day' }, [5, 10, 20, 30].map(m => h('button', { type: 'button', 'aria-pressed': m === goal, onclick: e => { goal = m; for (const b of seg.children) b.setAttribute('aria-pressed', b === e.currentTarget); } }, m + ' min')));
    let start = me.focus; const pick = h('div.seg', { role: 'group', 'aria-label': 'Start with' }, Object.values(F.starter).map(c => h('button', { type: 'button', 'aria-pressed': c.id === start, onclick: e => { start = c.id; for (const b of pick.children) b.setAttribute('aria-pressed', b === e.currentTarget); } }, c.name)));
    const save = () => { Object.assign(me, { name: name.value.trim(), level: level.value, goal, focus: start, set: 1 }); F.save('me'); done(); };
    return h('form.stack', { onsubmit: e => { e.preventDefault(); save(); } }, h('h2', 'First, a little about you'),
      h('div.row', h('label.f', { for: 'su-name' }, 'What should Femi call you?', name), h('label.f', { for: 'su-level' }, 'Your level', level)),
      h('div', h('p.f', { style: { 'font-weight': 500 } }, 'How long can you study on a normal day?'), seg), h('div', h('p.f', { style: { 'font-weight': 500 } }, 'Start with'), pick), h('button.btn.wide', { type: 'submit' }, 'Show me my first lesson'));
  };

  F.screens.today = async () => {
    const me = F.me(), fresh = !me.set, cs = F.courses(), done = F.today()[0] >= me.goal * 60;
    const hero = h('section.hero', h('div.wrap', !fresh && h('div.nameline', { art: F.logo('word') }), h('h1', fresh ? 'Hello, I am Femi.' : hello()), h('p', fresh ? 'Your reading buddy. I turn heavy notes into clear lessons, ward examples, games and exam practice.' : nudge())), F.draw(F.scene({ leaves: F.streak(), mood: done ? 'cheer' : 'happy', books: cs.slice(0, 3).map(c => c.name.length > 13 ? c.name.slice(0, 12) + '…' : c.name) })));
    if (fresh) { F.show([hero, h('section.sec', h('div.wrap', setup(() => { const b = F.nextAny(); F.go(b ? 'part-' + b.ch + '-' + b.i : 'learn'); })))], { tab: 'today' }); return; }

    let mins = [5, 10, 20].includes(me.mins) ? me.mins : me.goal <= 5 ? 5 : me.goal <= 10 ? 10 : 20; const list = h('ol.route'), start = F.btn('Start', () => F.go('go-' + mins), { icon: 'go', kind: 'wide', id: 'start' });
    const draw = async () => { const p = await F.makePlan(mins); F.fill(list, F.planRows(p)); if (!p.length) F.fill(list, h('li', h('span.disc.c-bite', F.icon('plus')), h('div', h('b', 'Add your next notes'), h('span.small', 'You have finished everything here')))); start.onclick = null; };
    const seg = h('div.seg', { role: 'group', 'aria-label': 'Minutes' }, [5, 10, 20].map(m => h('button', { type: 'button', 'aria-pressed': m === mins, onclick: e => { mins = me.mins = m; F.save('me'); for (const b of seg.children) b.setAttribute('aria-pressed', b === e.currentTarget); draw(); } }, m + ' min')));
    await draw();
    const t = F.dayNo(), wd = (new Date().getDay() + 6) % 7, st = F.streak(), ex = F.nextExam(), weak = F.weakest(), r = ex && F.ready(ex.c.id), left = r ? r.total - r.seen : 0;
    const band = ex ? h('section.bandy', h('div.wrap', h('span.big', ex.d), h('div', h('b', (ex.d === 1 ? 'day to ' : 'days to ') + ex.c.name), h('p.small', !r.total ? 'No notes in this course yet. Add them now, so there is time to learn them.' : left ? left + ' parts left. ' + (ex.d > 1 ? Math.max(1, Math.ceil(left / Math.max(1, ex.d - 2))) + ' a day gets you there with time to revise.' : 'Do the ones your lecturer stressed.') : 'You have seen every part. Keep reviewing and write past questions.'), h('a', { href: '#course-' + ex.c.id }, 'Open the course')))) : h('section.bandy', h('div.wrap', F.icon('flag', 40), h('div', h('b', 'When is your next exam?'), h('p.small', 'Give Femi the date and he will pace you to be ready in time.'), h('button.t', { type: 'button', onclick: () => F.examSheet() }, 'Set the date'))));
    // Told to somebody who was already using the app, each time a good number of chapters has been rewritten.
    const redone = F.index.filter(r => r.v), fresh2 = redone.length - (me.news || 0), news = F.sum(Object.values(me.days).map(d => d[3])) > 0 && fresh2 > 0 && (!me.news || fresh2 > 6 || redone.length === F.index.length) && h('section.sec', h('div.wrap', h('div.note.stack', h('b', { style: { 'font-size': '18px' } }, 'You asked, Femi listened'), h('ul.keys', ['Lessons now go through the textbook section by section and explain each process step by step.', 'Each part has about three questions, all on the main points.', 'Examples come from the hospital and from school.', 'Lessons made from your own notes work the same way.'].map(t => h('li', t))), h('p', redone.length === F.index.length ? 'Every starter chapter has been rewritten.' : 'Rewritten so far: ' + redone.map(r => r.title).join(', ') + '. The rest are on the way.'), h('p.small.soft', 'A rewritten chapter starts again from part 1. Your bones, run and theory marks are safe.'), F.btn('Got it', e => { me.news = redone.length; F.save('me'); e.currentTarget.closest('section').remove(); }, { kind: 'sm' }))));
    F.show([hero, news, F.cloud.on && F.installBand(),
      h('section.sec', h('div.wrap', h('div.planhead', h('h2', done ? 'Want a little more?' : 'Your plan for now'), seg), list, h('div', { style: { 'margin-top': '14px' } }, start))), band,
      h('section.sec', h('div.wrap', h('h2', st ? F.plural(st, 'day') + ' in a row' : 'This week'), h('div.week', ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => { const n = t - wd + i, on = F.studied(n), d = me.days[n]; return h('div' + (n === t ? '.now' : ''), h('span.d' + (on ? '.on' : ''), { 'aria-label': F.showDay(n) + (on ? ', studied' : '') }, on ? F.icon('check', 20) : ''), l, on && d[0] >= 60 && h('div.small', Math.round(d[0] / 60) + 'm')); })), h('p.small.soft', { style: { 'margin-top': '12px' } }, 'One rest day never breaks your run.'))),
      weak && weak.x < .5 && h('section.sec', h('div.wrap', h('h2', 'Worth fixing next'), h('a.item', { href: '#ch-' + weak.row.id }, F.ringOf(weak.p.power, Math.round(weak.p.power * 100)), h('span', h('b', weak.row.title), h('span.small', 'This is your shakiest chapter so far')), F.icon('next')))),
      h('section.sec', h('div.wrap', h('h2', 'Your courses'), h('div.shelf', cs.slice(0, 5).map(F.book), h('a.bk.new', { href: '#add' }, F.icon('plus', 30), 'Add notes'))))], { tab: 'today' });
  };

  F.examSheet = cid => {
    const cs = F.courses(), sel = h('select', { id: 'ex-c' }, cs.map(c => h('option', { value: c.id, selected: c.id === (cid || F.me().focus) }, c.name))), date = h('input', { type: 'date', id: 'ex-d' });
    const sync = () => { date.value = (F.course(sel.value) || {}).exam || ''; }; sel.onchange = sync; sync();
    const close = F.sheet('Exam date', [h('label.f', { for: 'ex-c' }, 'Course', sel), h('label.f', { for: 'ex-d' }, 'Date of the exam', date), F.btn('Save', () => { F.saveCourse(sel.value, { exam: date.value }); if (date.value) { F.me().focus = sel.value; F.save('me'); } close(); F.toast(date.value ? 'Femi will pace you to that date' : 'Date removed'); F.render(); }, { kind: 'wide' })]);
  };

  // ---- start up
  // A thin strip at the top, only when there is something she should know.
  const strip = () => { const b = document.getElementById('bar'), s = F.store.state; if (!b || !F.cloud.on) return; const out = F.cloud.user && s === 'signin', off = navigator.onLine === false; b.hidden = !out && !off; F.fill(b, h('span', out ? 'You were signed out. Nothing is lost.' : 'No network. You can still study.'), out && h('button', { type: 'button', onclick: F.signInAgain }, 'Sign in')); };
  F.start = async () => {
    const W = F.cloud, app = document.getElementById('app'); F.fill(document.getElementById('tabs'), TABS.map(([t, n]) => h('a', { href: '#' + t, 'data-t': t }, F.icon(t), n)), h('a.railmark', { href: '#today', tabindex: -1, 'aria-hidden': 'true' }, F.appIcon(56)));
    if (!W.on || W.begin()) return open();
    app.classList.add('out'); app.classList.toggle('nightfall', F.partOfDay() === 'night'); const door = () => location.hash === '#privacy' ? F.show(F.privacy()) : F.frontDoor(async fresh => { removeEventListener('hashchange', door); if (location.hash !== '#shared') history.replaceState(null, '', location.pathname); app.classList.remove('out'); scrollTo(0, 0); await open(fresh); }); addEventListener('hashchange', door); door();
  };
  const open = async fresh => {
    const W = F.cloud; for (const n of ['saved']) F.on(n, strip); addEventListener('online', strip); addEventListener('offline', strip); strip();
    try { await F.store.open(W.on ? W.user.id : ''); } catch (e) { console.error(e); }
    try { await F.loadContent(); } catch (e) { console.error(e); F.show(h('div.empty', F.draw(F.femi('oops', 130)), h('h2', 'The lessons did not load'), h('p.soft', 'Check your network, then try again.'), F.btn('Try again', () => location.reload()))); return; }
    addEventListener('hashchange', F.render);
    if (W.on && !fresh && !Object.keys(F.store.docs).length && navigator.onLine !== false) { F.show(h('div.empty', F.draw(F.femi('think', 130)), h('h2', 'Getting your things'), h('p.soft', 'Your lessons and progress are on their way to this phone.'))); await Promise.race([W.sync(), new Promise(r => setTimeout(r, 12000))]); }
    await F.render();
    F.on('news', () => { const a = document.activeElement; if (!document.getElementById('app').classList.contains('stage') && !document.querySelector('.veil') && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) F.render(); });
    F.store.connect(); F.ai.connect();
  };
}
