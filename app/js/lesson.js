'use strict';
// Reading a part, being asked about it, reviews, and a full sitting that mixes everything.
{
  const h = F.h;
  // The full-screen frame used by lessons, games and writing.
  F.stage = opt => {
    const pips = h('div.pips', { 'aria-hidden': 'true' }), body = h('div', { style: { flex: 1, display: 'flex', 'flex-direction': 'column' } }), foot = h('div.foot', { hidden: true });
    const S = { body, foot, pips,
      count(n, at) { F.fill(pips, Array.from({ length: n }, (_, i) => h('i' + (i < at ? '.on' : i === at ? '.now' : '')))); },
      set(nodes, footNodes) { F.fill(body, nodes); foot.hidden = !footNodes; F.fill(foot, footNodes || []); scrollTo(0, 0); } };
    F.show([h('div.stagebar', h('button.round', { type: 'button', 'aria-label': 'Close', onclick: () => opt.close ? opt.close() : F.back(opt.back) }, F.icon('x')), pips, opt.right), body, foot], { stage: true, study: true });
    return S;
  };
  const wordsIn = b => (b.x.join(' ') + ' ' + (b.a || '') + ' ' + b.k.join(' ')).split(/\s+/).length;

  // ---- one part: read it, then answer from memory with the text hidden
  F.runPart = async (S, id, i, done) => {
    const d = await F.chapter(id); if (!F.live()) return; const b = d.bites[i], key = F.key(id, i), mode = F.pickMode(b); let secs = 0, heard = false, bar = null;
    const count = setInterval(() => { if (document.visibilityState === 'visible' && (Date.now() - F.focus.touch < 45000 || F.voice.on)) secs++; if (F.voice.on) heard = true; }, 1000); F.onLeave(() => { clearInterval(count); if (bar) bar.off(); });
    const pic = b.img && F.shot(b, d), txt = h('div.txt', b.x.map(t => h('p', t))), idea = b.a && h('div.idea', F.icon('bulb', 28), h('h3', 'Think of it like this'), h('p', b.a)), keys = h('div', h('h3', 'Write these in the exam'), h('ul.keys', b.k.map(k => h('li', k))));
    const order = { words: [txt, pic, idea, keys], pic: [pic, txt, idea, keys], idea: [idea, txt, pic, keys] }[mode];
    const book = b.pdf && F.course(d.course) && !d.made, mine = F.doc('pics', { i: {} }).i[key];
    const own = h('figure.shot', { hidden: true }); if (mine) F.picUrl(mine).then(u => { if (u) { own.hidden = false; F.fill(own, h('button', { type: 'button', onclick: () => F.zoom(u, 'Your picture') }, h('img', { src: u, alt: 'The picture you added' }), h('span.round', F.icon('zoom'))), h('figcaption', 'The picture you added.')); } });
    const tools = h('div.tools', F.ai.ready() && F.btn('Explain another way', () => F.explain(d, b), { kind: 'soft', icon: 'bulb' }), F.ai.ready() && F.btn('Ask Femi', () => F.go('talk-' + id + '-p' + i), { kind: 'soft', icon: 'chat' }), book && F.btn('My book, page ' + b.pg, () => F.openBook(d, b), { kind: 'line', icon: 'book' }), d.made && b.pg && F.btn('My notes, ' + (d.unit || 'page') + ' ' + b.pg, () => F.openNotes(d, b), { kind: 'line', icon: 'file' }), F.btn(mine ? 'Change my picture' : 'Add my picture', () => F.addPicture(key, () => F.render()), { kind: 'line', icon: 'pic' }));
    const go = F.btn('I have got it. Test me', () => { clearInterval(count); if (bar) bar.off(); F.voice.stop(); if (!F.rec(key)) F.logRead(key, wordsIn(b), secs, mode, heard); F.askOne(S, { key, q: b.q, title: b.t, part: b, d, mode, first: !F.rec(key) }, done); }, {});
    const row = h('div.wrap', go), listen = F.voice.can(id) && h('button.btn.round2.butter', { type: 'button', 'aria-label': 'Listen to this part', onclick: () => { bar = F.voice.bar(id, i, false); row2.replaceChildren(bar); row2.hidden = false; listen.remove(); bar.start(); } }, F.icon('listen')); if (listen) row.prepend(listen); const row2 = h('div.wrap', { hidden: true, style: { 'margin-bottom': '10px' } });
    S.set(h('article.read', h('div.wrap', h('p.where', d.title + ', part ' + (i + 1) + ' of ' + d.bites.length), h('h1', b.t), order, own, tools)), [row2, row]);
  };

  // ---- one question. The options are mixed every time so she learns the answer, not its place.
  F.askOne = (S, it, done) => {
    const t0 = Date.now(), q = it.q, opts = F.shuffle(q.o.map((o, i) => [o, i === q.c])); let answered = false;
    const list = h('div.opts', { role: 'group' }, opts.map(([o, right]) => h('button.opt', { type: 'button', onclick: e => { if (answered) return; answered = true; mark(e.currentTarget, right); } }, h('span', o))));
    const after = h('div', { 'aria-live': 'polite' }), wrap = h('div.wrap', { style: { 'padding-block': '8px 130px' } }, h('p.where', { style: { color: 'var(--accent)', 'font-weight': 600 } }, it.label || (it.first ? 'From memory, no peeping' : 'Do you still remember?')), h('h2', { style: { 'margin-top': '6px' } }, q.s), list, after);
    const mark = (el, right) => {
      [...list.children].forEach((x, i) => { x.disabled = true; if (opts[i][1]) { x.classList.add('good'); x.append(F.icon('check')); } else if (x === el) { x.classList.add('bad'); x.append(F.icon('x')); } else x.classList.add('dim'); });
      F.sound(right ? 'yes' : 'no'); F.buzz(right ? 12 : [20, 40, 20]); if (right) el.classList.add('pop');
      if (it.key) F.answer(it.key, right, { secs: (Date.now() - t0) / 1000, mode: it.first ? it.mode : undefined, kind: it.kind || 'q' }); if (right) F.earn(it.first ? 3 : 2);
      const keys = it.part && !right && h('ul.keys', { style: { 'margin-top': '10px' } }, it.part.k.map(k => h('li', k)));
      F.fill(after, F.say(right ? F.one(['cheer', 'happy']) : 'oops', right ? F.one(['Correct.', 'Yes!', 'You got it.', 'That is right.']) : 'Not this time.', q.w || (right ? '' : 'The right answer is marked in green.'), right ? 'good' : 'bad'), keys);
      S.foot.hidden = false; F.fill(S.foot, h('div.wrap', !right && it.part && F.ai.ready() && F.btn('Explain', () => F.explain(it.d, it.part), { kind: 'soft' }), F.btn('Next', () => done(right), { id: 'nextbtn' })));
      const nb = document.getElementById('nextbtn'); nb.focus({ preventScroll: true }); setTimeout(() => after.scrollIntoView({ block: 'nearest', behavior: F.calm() ? 'auto' : 'smooth' }), 60);
    };
    S.set(h('div.ask', wrap), null);
  };

  // ---- say it before you see it: closer to a theory exam than picking an option
  F.recallOne = (S, it, done) => {
    const t0 = Date.now(), b = it.part, wrap = h('div.wrap', { style: { 'padding-block': '8px 140px' } }, h('p.where', { style: { color: 'var(--accent)', 'font-weight': 600 } }, 'Say it before you see it'), h('h2', { style: { 'margin-top': '6px' } }, 'What do you remember about this?'), h('div.idea', { style: { 'margin-top': '18px', 'grid-template-columns': '1fr' } }, h('p', { style: { 'font-size': '23px', 'font-weight': 600, 'line-height': 1.3, margin: 0 } }, b.t)), h('p.soft', { style: { 'margin-top': '16px' } }, 'Say the main points out loud or scribble them on paper. Then check yourself.'), it.d && h('p.small.soft', { style: { 'margin-top': '6px' } }, it.d.title));
    const rate = (ok, half) => { F.answer(it.key, ok, { secs: (Date.now() - t0) / 1000, kind: 'say', half }); if (ok) F.earn(half ? 1 : 3); F.sound(ok ? 'yes' : 'tap'); done(ok && !half); };
    S.set(h('div.ask', wrap), h('div.wrap', F.btn('Show me the points', () => { wrap.append(h('ul.keys', { style: { 'margin-top': '18px' } }, b.k.map(k => h('li', k))), h('h3', { style: { 'margin-top': '18px' } }, 'How much did you have?')); F.fill(S.foot, h('div.wrap', F.btn('Blank', () => rate(false), { kind: 'soft' }), F.btn('Some', () => rate(true, true), { kind: 'butter' }), F.btn('All of it', () => rate(true)))); })));
  };
  F.reviewOne = async (S, key, done) => { const [ch, i] = F.unkey(key), d = await F.chapter(ch); if (!F.live()) return; const b = d.bites[i], r = F.rec(key), it = { key, q: b.q, part: b, d, title: b.t }; if (!b) return done(true); if (r && r.k && r.n >= 2 && (r.n + i) % 2 === 0) F.recallOne(S, it, done); else F.askOne(S, it, done); };

  // ---- a single part opened from a chapter
  F.screens.part = async rest => {
    const j = rest.lastIndexOf('-'), id = rest.slice(0, j), i = +rest.slice(j + 1), row = F.row(id); if (!row || !(i < row.bites)) return F.go('learn');
    const S = F.stage({ back: 'ch-' + id, close: () => F.go('ch-' + id) }); S.count(row.bites, i);
    const next = () => { if (i + 1 < row.bites) F.go('part-' + id + '-' + (i + 1)); else F.chapterEnd(id); }; await F.runPart(S, id, i, next);
  };
  F.party = (o) => {                                       // the end of a chapter, a game or a sitting
    F.sound('win'); F.show(h('div.party', h('div.wrap', F.draw(F.femi(o.mood || 'cheer', 170), 'pop'), h('h1', o.title), o.text && h('p', { style: { 'font-size': '17px', 'max-width': '30em' } }, o.text), o.score && h('div.score', o.score.map(([n, t]) => h('div', h('b', n), t))), o.extra, ...o.buttons.map(([t, fn, kind], k) => F.btn(t, fn, { kind: kind || (k ? 'line' : 'butter') })))), { stage: true });
    for (const b of document.querySelectorAll('.party .btn.line')) { b.style.color = 'inherit'; b.style.boxShadow = 'inset 0 0 0 2px rgba(255,255,255,.4)'; }
  };
  F.chapterEnd = async id => {
    const d = await F.chapter(id), rows = F.rows(d.course), at = rows.findIndex(r => r.id === id), next = rows[at + 1], p = F.progress(id), keys = d.bites.map((b, i) => F.rec(F.key(id, i))).filter(Boolean), days = keys.map(r => r.d); F.earn(5);
    const g = F.one(F.gamesFor(d).filter(x => x !== 'teach')); F.party({ title: 'Chapter done', text: d.title + ' is in your head now. Femi will ask you again ' + (days.length ? F.whenDay(Math.min(...days)) : 'tomorrow') + ', just before it fades.', score: [[keys.filter(r => r.k).length + '/' + p.total, 'right'], [Math.max(1, Math.round(F.focus.mins())), Math.round(F.focus.mins()) > 1 ? 'minutes' : 'minute'], [F.me().bones, 'bones']],
      buttons: [['Play a game with it', () => F.go('game-' + g + '-' + id)], (d.th || []).length && ['Try a theory question', () => F.go('write-' + id + '-0')], next && ['Next: ' + next.title, () => F.go('ch-' + next.id)], ['Stop here', () => F.go('today')]].filter(Boolean) });
  };

  // ---- a sitting: remember, learn, play, write
  F.screens.go = async rest => {
    const mins = F.clamp(+rest || 10, 3, 60), plan = await F.makePlan(mins); if (!F.live()) return; if (!plan.length) return F.go('add');
    const steps = plan.flatMap(s => s.do === 'review' ? s.keys.map(k => ({ do: 'review', key: k })) : [s]), missed = [], b0 = F.me().bones, t0 = F.focus.secs; let at = 0, right = 0, asked = 0;
    const leave = () => at === 0 ? F.go('today') : end(true), S = F.stage({ close: () => leave() });
    const end = async early => { F.voice.stop(); const n = F.dueOn(F.dayNo() + 1), got = F.me().bones - b0, st = F.boneStage(F.me().bones % 206); F.party({ mood: early ? 'happy' : 'cheer', title: early ? 'Good stopping point' : F.one(['That is today done', 'Well done', 'You showed up']), text: (n ? 'Tomorrow Femi will check ' + F.plural(n, 'thing') + '. ' : '') + 'You are building ' + st.text + '. ' + st.have + ' of ' + st.need + ' so far.', score: [[asked ? Math.round(right / asked * 100) + '%' : '0', 'right'], [Math.max(1, Math.round((F.focus.secs - t0) / 60)), Math.round((F.focus.secs - t0) / 60) > 1 ? 'minutes' : 'minute'], ['+' + got, 'bones']], buttons: [['Done for now', () => F.go('today')], ['5 more minutes', () => { F.go('go-5'); }]] }); };
    const step = async () => {
      if (!F.live()) return; if (at >= steps.length) { if (missed.length) { const again = missed.splice(0, 4); steps.push(...again.map(k => ({ do: 'review', key: k, again: 1 }))); } else return end(); }
      const s = steps[at]; S.count(steps.length, at); const next = ok => { at++; step(); }, marked = k => ok => { asked++; if (ok) right++; else if (!s.again) missed.push(k); next(); };
      if (s.do === 'bite') await F.runPart(S, s.ch, s.i, marked(F.key(s.ch, s.i))); else if (s.do === 'review') await F.reviewOne(S, s.key, marked(s.key)); else if (s.do === 'game') await F.quickGame(S, s.ch, next); else await F.quickWrite(S, s.ch, next);
    };
    await step();
  };

  // ---- explain it another way
  const WAYS = [['simpler', 'Simpler', 'Explain it again much more simply, as if to a friend who has never studied biology.'], ['example', 'New example', 'Explain it with one fresh everyday example, different from the one in the lesson, and say which part of the example stands for which part of the topic.'], ['pidgin', 'In Pidgin', 'Explain it in natural Nigerian Pidgin, but keep every medical term in English and spelled correctly, because she will write the exam in English.'], ['story', 'As a story', 'Explain it as a very short story with a nurse and a patient, so that the facts are needed to solve the problem.'], ['steps', 'Step by step', 'Break it into numbered steps, one small idea in each.'], ['exam', 'What can come out', 'Say which theory questions a lecturer in Nigeria is likely to set from this part, and the points that earn the marks.']];
  F.partText = (d, b) => 'Course: ' + ((F.course(d.course) || {}).name || '') + '. Chapter: ' + d.title + '.\nPart: ' + b.t + '\n' + b.x.join('\n') + '\nExample used: ' + (b.a || '') + '\nKey points:\n- ' + b.k.join('\n- ');
  F.explain = (d, b) => {
    const used = F.me().help || {}, ways = WAYS.slice().sort((x, y) => (used[y[0]] || 0) - (used[x[0]] || 0)), out = h('div', { 'aria-live': 'polite' }), acts = h('div.row', { hidden: true }); let ctl = null, text = '';
    const ask = async (w, el) => {
      for (const c of chips.children) c.setAttribute('aria-pressed', c === el); if (ctl) ctl.abort(); ctl = new AbortController(); const my = ctl; acts.hidden = true; F.fill(out, h('p.soft', 'Femi is thinking…')); const me = F.me(); me.help = me.help || {}; me.help[w[0]] = (me.help[w[0]] || 0) + 1; F.save('me');
      try { const r = await F.ai.ask(F.ai.level() + '\n' + F.ai.voice + '\n\nHere is a lesson part she has just read:\n"""\n' + F.partText(d, b) + '\n"""\n\n' + w[2] + ' Stay true to the lesson. Keep it under 170 words. Start straight away, with no greeting.', { kind: 'chat', signal: my.signal, onText: ({ text: t }) => { if (my === ctl) F.fill(out, F.rich(t)); } }); if (my !== ctl) return; text = r.text; F.fill(out, F.rich(text)); acts.hidden = !F.voice.canSpeak(); }
      catch (e) { if (my === ctl && e.code !== 'cancelled') F.fill(out, h('p.note.warn', F.ai.words(e))); }
    };
    const chips = h('div.chips', { style: { 'margin-inline': '-20px', 'padding-inline': '20px' } }, ways.map(w => h('button.chip', { type: 'button', 'aria-pressed': 'false', onclick: e => ask(w, e.currentTarget) }, w[1]))); F.add(acts, F.btn('Read it to me', () => F.voice.on ? F.voice.stop() : F.voice.say(text), { kind: 'soft sm', icon: 'listen' }));
    F.fill(out, h('p.soft', 'How would you like it?')); F.sheet(b.t, [chips, out, acts], { onClose: () => { if (ctl) ctl.abort(); F.voice.stop(); } });
  };

  F.addPicture = (key, then) => {
    const inp = h('input', { type: 'file', accept: 'image/*', id: 'mypic', hidden: true }); inp.onchange = async () => { const f = inp.files[0]; inp.remove(); if (!f) return; try { const im = await F.shrink(f, 1400, .82); const ref = await F.savePic(im.blob); ref.w = im.w; ref.h = im.h; F.doc('pics', { i: {} }).i[key] = ref; F.save('pics'); F.toast('Picture added to this part'); then(); } catch (e) { F.toast('That picture could not be opened. Try a JPG or PNG.'); } }; document.body.append(inp); inp.click();
  };
}
