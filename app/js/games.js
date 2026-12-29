'use strict';
// Seven games built from the same lesson facts. Each takes a pool of lessons, so they work on one chapter, a course, or everything.
{
  const h = F.h, G = {};
  const INFO = { label: ['Label it', 'The names are hidden. Put them back.', 1], match: ['Match pairs', 'Beat your best time', 2], cap: ['Fact or cap', 'Swipe fast. 60 seconds.', 3], ward: ['Ward round', 'Patients need you', 5], order: ['Put in order', 'Steps and stages', 4], boss: ['Beat the lecturer', 'Ten questions, three lives', 6], teach: ['Teach Femi', 'Explain it. He asks the awkward questions.', 7] };
  const pics = d => [...new Set((d.had ? d.had.map(i => d.bites[i]) : d.bites).map(b => b.img).filter(x => typeof x === 'string' && F.labels[x]))];
  F.gamesFor = d => Object.keys(INFO).filter(k => k === 'label' ? pics(d).length : k === 'match' ? (d.pr || []).length >= 4 : k === 'cap' ? (d.tf || []).length >= 4 : k === 'ward' ? (d.cs || []).length : k === 'order' ? (d.or || []).length : true);
  F.tile = (k, scope, wide) => h('a.tile.g' + INFO[k][2] + (wide ? '.wide' : ''), { href: '#game-' + k + (scope ? '-' + scope : ''), style: { 'text-decoration': 'none' } }, F.draw(F.gamePic(k)).firstChild, h('b', INFO[k][0]), h('span', INFO[k][1]));
  F.tiles = (ks, scope, first) => { const t = ks.map((k, i) => F.tile(k, scope, first && !i)); if ((ks.length - (first ? 1 : 0)) % 2) t[t.length - 1].classList.add('last'); return t; };       // no tile sits alone on a phone
  const tally = (ok, kind, secs) => { const l = F.log(), d = F.today(); l.ans.push([Date.now(), 'g', ok ? 1 : 0, Math.round(secs || 0), kind, Math.round(F.focus.mins()), 0]); if (l.ans.length > 700) l.ans.shift(); d[3]++; if (ok) d[2]++; };
  const save = () => { F.save('log'); F.save('me'); };

  // ---- where the questions come from
  F.pool = async (scope, all) => {
    let ids; if (scope && F.row(scope)) ids = [scope]; else { const rows = (scope && F.course(scope) ? [F.course(scope)] : F.courses()).flatMap(c => F.rows(c.id)), seen = rows.filter(r => F.progress(r.id).seen); ids = (seen.length ? seen : rows.slice(0, 1)).map(r => r.id); }
    return (await Promise.all(F.pick(ids, 9).map(F.chapter))).map(d => all ? d : F.known(d));      // only what she has read, once she has started a chapter
  };
  F.screens.play = async () => {
    let scope = ''; const seen = F.courses().filter(c => F.rows(c.id).some(r => F.progress(r.id).seen)), grid = h('div.tiles'), draw = async () => { const ds = await F.pool(scope), ks = Object.keys(INFO).filter(k => (k !== 'teach' || F.ai.ready()) && ds.some(d => F.gamesFor(d).includes(k))); F.fill(grid, F.tiles(ks, scope, true)); };
    const chips = seen.length > 1 && h('div.chips', [{ id: '', name: 'Everything I have learned' }, ...seen].map(c => h('button.chip', { type: 'button', 'aria-pressed': c.id === '', onclick: e => { scope = c.id; for (const x of chips.children) x.setAttribute('aria-pressed', x === e.currentTarget); draw(); } }, c.name)));
    await draw(); F.show([F.top('Play', seen.length ? 'Games use what you have learned so far, so every round is revision.' : 'Games use what you have learned. Until then, here is a taste from your first chapter.'), h('section.sec', { style: { 'padding-top': 0 } }, h('div.wrap.stack', chips, grid))], { tab: 'play' });
  };
  F.screens.game = async rest => {
    const m = /^([a-z]+)(?:-(.*))?$/.exec(rest) || [], kind = INFO[m[1]] ? m[1] : 'match', scope = m[2] || ''; let pool = await F.pool(scope); if (!pool.some(d => F.gamesFor(d).includes(kind))) pool = await F.pool(scope, true); if (!F.live()) return; const S = F.stage({ back: 'play' });
    const over = r => { const me = F.me(), b = me.best = me.best || {}, k = kind + (scope ? '-' + scope : ''), better = r.best !== undefined && (b[k] === undefined || (r.low ? r.best < b[k] : r.best > b[k])); if (better) b[k] = r.best; if (r.bones) F.earn(r.bones); save(); F.party({ mood: r.good ? 'cheer' : 'happy', title: r.title, text: (better && r.best && me.gamesPlayed ? 'That is a new best. ' : '') + (r.text || ''), score: r.score, extra: r.extra, buttons: [['Play again', () => F.render()], ['Another game', () => F.go('play')], scope && F.row(scope) && ['Back to the chapter', () => F.go('ch-' + scope)]].filter(Boolean) }); me.gamesPlayed = (me.gamesPlayed || 0) + 1; };
    await G[kind](S, pool, over, { full: true });
  };
  let lastQuick = '';
  F.quickGame = async (S, ch, next) => {
    const d = F.known(await F.chapter(ch)), ks = F.gamesFor(d).filter(k => !['boss', 'teach'].includes(k)), k = F.one(ks.filter(x => x !== lastQuick).length ? ks.filter(x => x !== lastQuick) : ks); if (!k) return next(); lastQuick = k;
    await G[k](S, [d], r => { if (r.bones) F.earn(r.bones); save(); S.set(h('div.arena', h('div.wrap', { style: { 'justify-content': 'center' } }, F.say(r.good ? 'cheer' : 'happy', r.title, r.text || r.score.map(x => x[0] + ' ' + x[1]).join(', '), r.good ? 'good' : ''))), h('div.wrap', F.btn('Carry on', next))); }, { full: false });
  };
  const head = (t, sub, right) => h('div', { style: { display: 'flex', 'align-items': 'end', gap: '12px', 'padding-block': '6px 14px' } }, h('div', { style: { flex: 1 } }, h('h2', t), sub && h('p.small.soft', { style: { 'margin-top': '4px' } }, sub)), right);

  // ---- match pairs
  G.match = (S, pool, over, o) => {
    const all = F.shuffle(pool.flatMap(d => d.pr || [])), set = [], L = new Set(), R = new Set(); for (const p of all) if (!L.has(p[0]) && !R.has(p[1]) && set.length < (o.full ? 10 : 5)) { set.push(p); L.add(p[0]); R.add(p[1]); }
    const t0 = Date.now(); let miss = 0, round = 0; const clock = h('b', { style: { 'font-size': '20px', 'font-variant-numeric': 'tabular-nums' } }, '0:00'), tick = setInterval(() => { clock.textContent = F.clock((Date.now() - t0) / 1000); }, 500); F.onLeave(() => clearInterval(tick));
    const deal = () => {
      const now = set.slice(round * 5, round * 5 + 5); let a = null, b = null, left = now.length; S.count(Math.ceil(set.length / 5), round);
      const card = (txt, i, side) => h('button.card', { type: 'button', 'data-i': i, onclick: e => tap(e.currentTarget, i, side) }, txt), ca = F.shuffle(now.map((p, i) => [p[0], i])).map(([t, i]) => card(t, i, 0)), cb = F.shuffle(now.map((p, i) => [p[1], i])).map(([t, i]) => card(t, i, 1));
      const tap = (el, i, side) => {
        if (el.classList.contains('gone')) return; for (const x of side ? cb : ca) x.classList.remove('sel'); el.classList.add('sel'); F.sound('tap'); if (side) b = [el, i]; else a = [el, i]; if (!a || !b) return; const [x, y] = [a, b]; a = b = null; x[0].classList.remove('sel'); y[0].classList.remove('sel');
        if (x[1] === y[1]) { F.sound('yes'); tally(1, 'match'); for (const c of [x[0], y[0]]) { c.classList.add('gone'); c.disabled = true; } if (!--left) { round++; if (round * 5 < set.length) setTimeout(deal, 420); else { clearInterval(tick); const s = Math.round((Date.now() - t0) / 1000); setTimeout(() => over({ good: miss < 3, title: 'All matched', best: s, low: true, bones: Math.max(3, set.length - miss), score: [[F.clock(s), 'time'], [set.length, 'pairs'], [miss, miss === 1 ? 'slip' : 'slips']] }), 500); } } }
        else { miss++; F.sound('no'); F.buzz(30); tally(0, 'match'); for (const c of [x[0], y[0]]) { c.classList.add('miss'); setTimeout(() => c.classList.remove('miss'), 420); } }
      };
      S.set(h('div.arena', h('div.wrap', head('Match pairs', 'Tap one on each side', clock), h('div.pairs', h('div', ca), h('div', cb)))));
    };
    deal();
  };

  // ---- put the steps in order
  G.order = (S, pool, over, o) => {
    const sets = F.pick(pool.flatMap(d => (d.or || []).map(x => ({ t: x.t, s: x.s, d }))), o.full ? 3 : 1); let k = 0, miss = 0, total = 0;
    const play = () => {
      const q = sets[k], bank = h('div.stepper'), line = h('ol.stepper'); let at = 0; S.count(sets.length, k); total += q.s.length;
      F.add(bank, F.shuffle(q.s.map((t, i) => [t, i])).map(([t, i]) => h('button.card', { type: 'button', 'data-n': '', onclick: e => {
        const el = e.currentTarget; if (q.s[at] !== t) { miss++; F.sound('no'); F.buzz(30); tally(0, 'order'); el.classList.add('miss'); setTimeout(() => el.classList.remove('miss'), 420); return; }
        at++; F.sound('yes'); tally(1, 'order'); el.remove(); line.append(h('li.card.gone', { 'data-n': at, style: { opacity: 1 } }, t)); if (at === q.s.length) { k++; S.foot.hidden = false; F.fill(S.foot, h('div.wrap', F.btn(k < sets.length ? 'Next one' : 'Finish', () => { if (k < sets.length) play(); else over({ good: miss < 4, title: miss ? 'In order' : 'Perfect order', text: '', bones: Math.max(3, Math.round(total - miss) / 2 | 0), score: [[total, 'steps'], [miss, miss === 1 ? 'slip' : 'slips'], [sets.length, sets.length === 1 ? 'list' : 'lists']] }); }))); }
      } }, t)));
      S.set(h('div.arena', h('div.wrap', { style: { 'padding-bottom': '120px' } }, head(q.t, 'Tap them in the right order, first to last'), line, h('div', { style: { height: '9px' } }), bank)));
    };
    play();
  };

  // ---- label it: the real picture with its names covered
  G.label = (S, pool, over, o) => {
    const names = [...new Set(pool.flatMap(pics))], img = F.one(names), all = F.labels[img], m = F.meta.img[img], uniq = [...new Set(all.map(l => l[4]))], ask = F.pick(uniq, o.full ? 10 : 4); let at = 0, right = 0;
    const im = h('img', { src: 'img/' + img + '.webp', alt: m.c + ' The names are covered.', width: m.w, height: m.h, onerror: () => over({ title: 'This picture is not on your phone yet', text: 'Get some network, or play another game for now.', score: [] }) }), board = h('div.board', im), scroll = h('div.boardscroll', { tabindex: '0', 'aria-label': 'Picture. Scroll to look around.' }, board), opts = h('div.opts', { style: { 'margin-top': '14px' } });
    const boxes = all.map(l => { const e = h('span.m', { style: { left: (l[0] * 100 - .5) + '%', top: 'calc(' + l[1] * 100 + '% - 3px)', width: (l[2] * 100 + 1) + '%', height: 'calc(' + l[3] * 100 + '% + 6px)' } }); board.append(e); return [l[4], e, l]; });
    const small = Math.min(...all.map(l => l[3] * m.h / m.w)), wide = F.clamp(15 / (small * innerWidth), 1, 2.1); board.style.width = Math.round(wide * 100) + '%';
    const turn = () => {
      if (at >= ask.length) return over({ good: right >= ask.length * .7, title: right === ask.length ? 'Every label right' : 'Labels done', text: m.c, best: Math.round(right / ask.length * 100), bones: right, score: [[right + '/' + ask.length, 'right'], [uniq.length, 'names here'], [Math.round(right / ask.length * 100) + '%', 'score']] });
      const want = ask[at], here = boxes.filter(b => b[0] === want), t0 = Date.now(); S.count(ask.length, at); for (const b of boxes) { b[1].classList.remove('now'); if (b[1].textContent === '?') b[1].textContent = ''; } for (const b of here) { b[1].classList.add('now'); b[1].textContent = '?'; }
      const l = here[0][2]; scroll.scrollTo({ left: (l[0] + l[2] / 2) * board.offsetWidth - scroll.clientWidth / 2, top: (l[1] + l[3] / 2) * board.offsetHeight - scroll.clientHeight / 2, behavior: F.calm() ? 'auto' : 'smooth' });
      const choice = F.shuffle([want, ...F.pick(uniq.filter(x => x !== want), 3)]); let done = false;
      F.fill(opts, choice.map(c => h('button.opt', { type: 'button', style: { 'min-height': '52px' }, onclick: e => { if (done) return; done = true; const ok = c === want; if (ok) right++; tally(ok, 'label', (Date.now() - t0) / 1000); F.sound(ok ? 'yes' : 'no'); F.buzz(ok ? 12 : 30); for (const b of here) { b[1].classList.remove('now'); b[1].classList.add('ok'); b[1].textContent = ''; } [...opts.children].forEach(x => { x.disabled = true; if (x.textContent === want) x.classList.add('good'); else if (x === e.currentTarget) x.classList.add('bad'); else x.classList.add('dim'); }); at++; setTimeout(turn, ok ? 800 : 1900); } }, h('span', c))));
    };
    S.set(h('div.arena', h('div.wrap', head('Label it', 'What is the glowing label?'), scroll, opts))); if (im.complete) turn(); else { im.onload = turn; im.onerror = turn; }
  };

  // ---- fact or cap: swipe right for fact, left for cap (a lie)
  G.cap = (S, pool, over, o) => {
    const cards = F.pick(pool.flatMap(d => d.tf || []), o.full ? 24 : 6), secs = o.full ? 60 : 0; let at = 0, right = 0, run = 0, top = 0, busy = false, end = false; const deck = h('div.deck'), note = h('p', { 'aria-live': 'polite', style: { 'min-height': '52px', 'font-size': '16px', 'text-align': 'center' } }), bar = h('i', { style: { width: '100%' } }), streak = h('span', ''), t0 = Date.now();
    const finish = () => { if (end) return; end = true; clearInterval(tick); over({ good: right >= at * .7, title: right >= at * .8 && at ? 'Nobody can fool you' : 'Good round', best: right, bones: Math.round(right / 2), score: [[right + '/' + at, 'right'], [top, 'best run'], [at ? Math.round(right / at * 100) + '%' : '0%', 'score']] }); };
    const tick = setInterval(() => { if (!secs) return; const left = secs - (Date.now() - t0) / 1000; bar.style.width = Math.max(0, left / secs * 100) + '%'; if (left <= 0) finish(); }, 250); F.onLeave(() => clearInterval(tick));
    const judge = say => {
      if (busy || end || at >= cards.length) return; busy = true; const [t, truth, why] = cards[at], ok = say === !!truth, el = deck.lastChild; at++; if (ok) { right++; run++; top = Math.max(top, run); } else run = 0; tally(ok, 'cap'); F.sound(ok ? 'yes' : 'no'); F.buzz(ok ? 12 : 30);
      streak.textContent = run > 1 ? run + ' in a row' : ''; el.style.transform = 'translateX(' + (say ? 120 : -120) + '%) rotate(' + (say ? 14 : -14) + 'deg)'; el.style.opacity = 0; F.fill(note, h('b', { style: { color: ok ? 'var(--leaf-ink)' : 'var(--coral-ink)' } }, ok ? (truth ? 'Fact. ' : 'Cap. ') : (truth ? 'It is a fact. ' : 'That was cap. ')), why || ''); if (!secs) S.count(cards.length, at);
      setTimeout(() => { busy = false; if (at >= cards.length) setTimeout(finish, 900); else deal(); }, ok ? 260 : 700);
    };
    const deal = () => {
      const t = cards[at][0], el = h('div.swipe', Array.isArray(t) ? h('div', h('small', t[0]), t[1]) : t); F.fill(deck, cards[at + 1] && h('div.swipe.behind', { 'aria-hidden': 'true' }), el); let x0 = null, dx = 0;
      el.onpointerdown = e => { x0 = e.clientX; el.classList.add('drag'); try { el.setPointerCapture(e.pointerId); } catch (q) { /* fine */ } }; el.onpointermove = e => { if (x0 === null) return; dx = e.clientX - x0; el.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 18 + 'deg)'; }; el.onpointerup = el.onpointercancel = () => { if (x0 === null) return; x0 = null; el.classList.remove('drag'); if (Math.abs(dx) > 80) judge(dx > 0); else el.style.transform = ''; dx = 0; };
    };
    const key = e => { if (e.key === 'ArrowLeft') judge(false); if (e.key === 'ArrowRight') judge(true); }; addEventListener('keydown', key); F.onLeave(() => removeEventListener('keydown', key)); if (!secs) S.count(cards.length, 0); else F.fill(S.pips);
    S.set(h('div.arena', h('div.wrap', head('Fact or cap', 'Is it true, or is it a lie?', streak), secs > 0 && h('div.meter', h('div.bar', bar)), deck, note, h('div.duo', F.btn('Cap', () => judge(false), { kind: 'warn' }), F.btn('Fact', () => judge(true)))))); deal();
  };

  // ---- ward round
  const bed = (state, i) => { const skin = ['#8A5636', '#6B3F26', '#A8703F', '#7A4A2C', '#5A3420'][i % 5], hair = ['#1B1410', '#2A1C14', '#1B1410', '#E9E4DC', '#1B1410'][i % 5], face = state === 'well' ? '<path d="M25 25q5 6 10 0" stroke="#12302E" stroke-width="2.4" fill="none" stroke-linecap="round"/>' : state === 'ill' ? '<path d="M25 28q5-6 10 0" stroke="#12302E" stroke-width="2.4" fill="none" stroke-linecap="round"/>' : '<path d="M26 27h8" stroke="#12302E" stroke-width="2.4" stroke-linecap="round"/>'; const headArt = `<path d="M17 20a13 13 0 0 1 26 0z" fill="${hair}"/><circle cx="30" cy="21" r="11" fill="${skin}"/><path d="M19 18q11-9 22 0-3-10-11-10t-11 10z" fill="${hair}"/><circle cx="26" cy="21" r="1.6" fill="#12302E"/><circle cx="34" cy="21" r="1.6" fill="#12302E"/>${face}`; if (state === 'empty') return '<svg viewBox="0 0 60 74" aria-hidden="true"><rect x="10" y="10" width="40" height="28" rx="7" fill="#fff"/><rect x="17" y="17" width="26" height="15" rx="6" fill="#DCE9E7"/><path d="M10 38h40v30a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#9DB9F0"/><path d="M10 46h40" stroke="#fff" stroke-width="3"/></svg>';
    return state === 'well' ? `<svg viewBox="0 0 60 74" aria-hidden="true">${headArt}<path d="M16 72V48q0-12 14-12t14 12v24z" fill="#FFD666"/><path d="M16 50L8 34M44 50l8-16" stroke="${skin}" stroke-width="5" stroke-linecap="round"/></svg>` : `<svg viewBox="0 0 60 74" aria-hidden="true"><rect x="10" y="10" width="40" height="28" rx="7" fill="#fff"/>${headArt}<path d="M10 40q20-9 40 0v28a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="${state === 'ill' ? '#F6A08E' : '#2F66D6'}"/><path d="M10 48q20-9 40 0" stroke="#fff" stroke-width="3" fill="none"/></svg>`; };
  G.ward = (S, pool, over, o) => {
    const cs = F.pick(pool.flatMap(d => (d.cs || []).map(c => ({ c, d }))), o.full ? 5 : 2), state = cs.map(() => 'wait'); let at = 0;
    const visit = () => {
      if (at >= cs.length) { const w = state.filter(x => x === 'well').length; return over({ good: w >= cs.length * .6, title: w === cs.length ? 'Everyone went home' : F.plural(w, 'patient') + ' went home', text: w === cs.length ? '' : 'Read the notes on the others and do another round.', best: w, bones: w * 3, score: [[w + '/' + cs.length, 'right calls'], [cs.length, 'patients'], [w * 3, 'bones']] }); }
      const { c, d } = cs[at], beds = h('div.beds', { 'aria-hidden': 'true', style: { 'grid-template-columns': 'repeat(' + Math.max(3, cs.length) + ',minmax(0,1fr))' } }, state.concat(Array(Math.max(0, 3 - cs.length)).fill('empty')).map((s, i) => h('div' + (i === at ? '.now' : ''), { art: bed(s, i) }))), t0 = Date.now(), opts = F.shuffle(c.o.map((t, i) => [t, i === c.c])), after = h('div', { 'aria-live': 'polite' }); let done = false; S.count(cs.length, at);
      const list = h('div.opts', opts.map(([t, ok]) => h('button.opt', { type: 'button', onclick: e => { if (done) return; done = true; state[at] = ok ? 'well' : 'ill'; tally(ok, 'ward', (Date.now() - t0) / 1000); F.sound(ok ? 'yes' : 'no'); [...list.children].forEach((x, i) => { x.disabled = true; x.classList.add(opts[i][1] ? 'good' : x === e.currentTarget ? 'bad' : 'dim'); }); beds.children[at].innerHTML = bed(state[at], at); F.fill(after, F.say(ok ? 'cheer' : 'oops', ok ? 'Good call, nurse.' : 'Look again.', c.w, ok ? 'good' : 'bad')); at++; S.foot.hidden = false; F.fill(S.foot, h('div.wrap', F.btn(at < cs.length ? 'Next patient' : 'Finish the round', visit))); setTimeout(() => after.scrollIntoView({ block: 'nearest', behavior: F.calm() ? 'auto' : 'smooth' }), 60); } }, h('span', t))));
      S.set(h('div.arena', h('div.wrap.ask', { style: { 'padding-bottom': '130px' } }, beds, h('p.small.soft', { style: { 'margin-top': '16px' } }, 'Bed ' + (at + 1) + '. ' + d.title), h('p', { style: { 'font-size': '17.5px', 'line-height': 1.55, margin: '6px 0 14px' } }, c.s), h('h2', c.q), list, after)));
    };
    visit();
  };

  // ---- beat the lecturer
  G.boss = (S, pool, over) => {
    const parts = pool.flatMap(d => (d.had || d.bites.map((b, i) => i)).map(i => ({ part: d.bites[i], key: F.key(d.id, i), d }))), each = Math.ceil(8 / parts.length), qs = F.pick(parts.flatMap(p => F.pick(F.qsOf(p.part).map((q, qn) => Object.assign({ q, qn }, p)), each)), 7).concat(F.pick(pool.flatMap(d => (d.cs || []).map(c => ({ q: { s: c.s + ' ' + c.q, o: c.o, c: c.c, w: c.w }, d }))), 2)); qs.push(...F.pick(pool.flatMap(d => (d.tf || []).filter(t => typeof t[0] === 'string').map(t => ({ q: { s: 'True or false? ' + t[0] + '.', o: ['True', 'False'], c: t[1] ? 0 : 1, w: t[2] }, d }))), 10 - qs.length)); const set = F.shuffle(qs); let at = 0, lives = 3, run = 0, hp = set.length, won = 0;
    const ask = () => {
      if (!lives || at >= set.length) { const beat = lives > 0; return over({ good: beat, title: beat ? 'You beat Professor Patella' : 'He got you this time', text: beat ? 'Even he had to smile.' : 'Read the parts you missed, then come back for him.', best: won, bones: won, extra: F.draw(F.prof(beat ? 'beat' : 'stern', 120)), score: [[won + '/' + at, 'right'], [lives, lives === 1 ? 'life left' : 'lives left'], ['+' + won, 'bones']] }); }
      const it = set[at], known = it.key && F.rec(it.key), duel = h('div.duel', F.draw(F.prof('stern', 72)), h('div', h('p.small', 'Professor Patella'), h('div.bar', { style: { 'margin-top': '6px' } }, h('i', { style: { width: hp / set.length * 100 + '%' } })), h('p.small', { style: { 'margin-top': '6px' } }, run > 1 ? run + ' in a row' : 'Question ' + (at + 1) + ' of ' + set.length)), h('div.lives', { 'aria-label': lives + ' lives left' }, [0, 1, 2].map(i => h('span' + (i < lives ? '' : '.off'), F.icon('heart', 24))))); S.count(set.length, at);
      F.askOne(S, { q: it.q, qn: it.qn, key: known ? it.key : null, kind: 'boss', label: it.d.title, part: it.part, d: it.d }, ask); S.body.querySelector('.wrap').prepend(duel);
      for (const b of S.body.querySelectorAll('.opt')) b.addEventListener('click', () => { if (b.dataset.done) return; for (const x of S.body.querySelectorAll('.opt')) x.dataset.done = 1; const ok = b.classList.contains('good'); if (!known) tally(ok, 'boss'); at++; if (ok) { won++; run++; hp--; } else { lives--; run = 0; } duel.querySelector('.bar i').style.width = hp / set.length * 100 + '%'; [...duel.querySelectorAll('.lives span')].forEach((x, i) => x.classList.toggle('off', i >= lives)); if (ok) duel.firstChild.innerHTML = F.prof('beat', 72); });
    };
    ask();
  };

  // ---- teach Femi: she explains, he asks. Teaching is the hardest and best kind of revision.
  G.teach = (S, pool, over) => {
    if (!F.ai.ready()) return over({ title: 'Femi cannot listen right now', text: F.cloud.on ? F.ai.words({ code: navigator.onLine === false ? 'offline' : 'no_key' }) : 'This game needs Claude. Open the app from your Claude account.', score: [] });
    const all = pool.flatMap(d => d.bites.map((b, i) => ({ b, d, i }))).filter(x => F.rec(F.key(x.d.id, x.i)) || pool.length === 1), it = F.one(all.length ? all : pool.flatMap(d => d.bites.map((b, i) => ({ b, d, i })))), got = new Set(), turns = []; let round = 0;
    const log = h('div.chat', { style: { 'padding-bottom': '220px' } }), box = h('textarea', { id: 'teachbox', rows: 3, placeholder: 'Explain it in your own words', 'aria-label': 'Your explanation' }), send = h('button.btn.round2', { type: 'button', 'aria-label': 'Send', style: { width: '56px', padding: 0 } }, F.icon('next')); box.value = F.draft.get('teach'); box.oninput = () => F.draft.set('teach', box.value);
    const stop = h('button.t', { type: 'button', style: { 'align-self': 'flex-start' }, onclick: () => end() }, 'I have finished teaching'), her = t => { const m = h('div.msg.her', t); log.append(m, stop); m.scrollIntoView({ block: 'end' }); return m; }; F.fill(S.pips); S.count(it.b.k.length, 0);
    const end = wrong => { const n = got.size, all2 = it.b.k; if (F.rec(F.key(it.d.id, it.i)) || n >= all2.length * .6) F.answer(F.key(it.d.id, it.i), n >= all2.length * .6, { kind: 'teach' }); over({ good: n >= all2.length * .6, title: n === all2.length ? 'Femi understands it all' : 'Femi learned ' + n + ' of ' + all2.length, text: n === all2.length ? 'If you can teach it, you can write it.' : '', bones: n * 2, score: [[n + '/' + all2.length, 'points taught'], [round, round === 1 ? 'turn' : 'turns'], ['+' + n * 2, 'bones']], extra: h('div', { style: { 'text-align': 'left', width: '100%', 'max-width': '420px' } }, h('ul.points', all2.map((k, i) => h('li', { style: { 'border-color': 'rgba(255,255,255,.2)' } }, h('span.mk' + (got.has(i) ? '.full' : ''), F.icon(got.has(i) ? 'check' : 'x', 18)), k)))) }); };
    const say = async () => {
      const t = box.value.trim(); if (t.length < 8) return F.toast('Explain it in a sentence or two'); box.value = ''; F.draft.set('teach', ''); log.append(h('div.msg.you', t)); turns.push(t); round++; send.disabled = true; const m = her('Hmm…');
      try {
        const r = await F.ai.json(F.ai.level() + '\nYou are Femi, a cheerful cartoon thigh bone who is a slow first-year learner. She is teaching YOU this topic, so she learns by teaching.\nTopic: ' + it.b.t + ' (' + it.d.title + ')\nKey points she should cover, numbered from 0:\n' + it.b.k.map((k, i) => i + '. ' + k).join('\n') + '\nLesson text for checking facts:\n' + F.lines(it.b).join('\n') + '\n\nEverything she has explained so far, oldest first:\n' + turns.map((x, i) => (i + 1) + ') ' + x).join('\n') + '\n\nReply with only JSON: {"covered":[numbers of key points she has now explained correctly in her own words],"wrong":"one short gentle correction if she said something factually wrong, else empty","reply":"what Femi says, under 45 words"}\nIn reply: show what you understood in a fun, simple way, then ask ONE curious question that leads her towards a point she has not covered, without giving the answer away. If all points are covered, celebrate and ask nothing. ' + F.ai.voice, { kind: 'chat', cache: false });
        (r.covered || []).forEach(n => { if (n >= 0 && n < it.b.k.length) got.add(+n); }); F.fill(m, h('div', r.wrong && h('p', { style: { 'margin-bottom': '8px', 'font-weight': 600 } }, r.wrong), h('p', r.reply || 'Tell me more.'))); m.scrollIntoView({ block: 'end' }); S.count(it.b.k.length, got.size); if (got.size >= it.b.k.length || round >= 5) { send.disabled = true; box.disabled = true; F.fill(row, F.btn('See how you did', () => end(), {})); }
      } catch (e) { F.fill(m, F.ai.words(e)); box.value = t; turns.pop(); round--; } finally { if (!box.disabled) send.disabled = false; }
    };
    send.onclick = say; const row = h('div.wrap', box, send); S.set([h('div.wrap', { style: { flex: 1 } }, log)], null); S.body.append(h('div.composer', row)); her(F.add(h('div'), [h('p', 'Teach me this one: '), h('b', { style: { 'font-size': '19px', display: 'block', margin: '4px 0' } }, it.b.t), h('p', 'Pretend I know nothing, because I do not. You can use the microphone on your keyboard to talk instead of typing.')]));
  };
}
