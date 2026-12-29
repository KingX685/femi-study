'use strict';
// What Femi knows: the lessons, what she remembers, and how she learns best.
{
  const files = {};                                    // lesson files already loaded
  F.index = []; F.meta = { img: {}, cues: {} }; F.labels = {};
  const getJson = async url => { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); };
  const vers = {}; F.loadContent = async () => { const [ix, meta, lab] = await Promise.all(['content/index.json', 'content/media.json', 'content/labels.json'].map(getJson)); F.index = ix; F.meta = meta; F.labels = lab; for (const r of ix) if (r.v) vers[r.id] = r.v; };
  // ---- what a part holds: paragraphs, step-by-step lists {t, s: [[name, text]]} and comparison tables {t, h: [heads], r: [rows]}. Newer lessons have several questions on each part.
  F.qsOf = b => b.qs && b.qs.length ? b.qs : [b.q];
  F.lines = b => b.x.flatMap(x => typeof x === 'string' ? [x] : x.s ? [x.t + ':', ...x.s.map((s, i) => (i + 1) + '. ' + s[0] + ': ' + s[1])] : [x.t + ':', ...x.r.map(r => '- ' + r[0] + ': ' + r.slice(1).map((c, i) => (x.h.length > 2 ? x.h[i + 1] + ' = ' : '') + c).join('; '))]);
  F.aloud = b => b.x.flatMap(x => typeof x === 'string' ? [x] : x.s ? [x.t + '.', ...x.s.map(s => s[0] + '. ' + s[1])] : [x.t + '.', ...x.r.map(r => r[0] + '. ' + r.slice(1).map((c, i) => (x.h.length > 2 ? x.h[i + 1] + ': ' : '') + c.replace(/\.$/, '') + '.').join(' '))]);
  F.wordsIn = b => (F.lines(b).join(' ') + ' ' + (b.a || '') + ' ' + b.k.join(' ')).split(/\s+/).length;

  // ---- courses: three starter ones, plus every course she adds until she graduates
  F.starter = {
    emb: { id: 'emb', name: 'Embryology', color: 'butter', from: 'Langman, chapters 2 to 9, 1 and 12' },
    ul: { id: 'ul', name: 'Upper limb', color: 'coral', from: 'BD Chaurasia Volume 1, section 1' },
    ll: { id: 'll', name: 'Lower limb', color: 'blue', from: 'BD Chaurasia Volume 2, section 1' }
  };
  F.colors = ['teal', 'plum', 'butter', 'coral', 'blue', 'leaf'];
  F.course = id => { const own = F.store.docs['crs-' + id]; const base = F.starter[id]; if (!base && (!own || own.gone)) return null; return Object.assign({ id }, base, own && !own.gone ? own : {}); };
  F.courses = () => Object.keys(F.starter).filter(id => !(F.store.docs['crs-' + id] || {}).hidden).concat(F.docsLike('crs-').map(k => k.slice(4)).filter(id => !F.starter[id])).map(F.course).filter(Boolean).sort((a, b) => (a.at || 0) - (b.at || 0));
  F.saveCourse = (id, patch) => { const d = F.doc('crs-' + id); Object.assign(d, patch); delete d.gone; F.save('crs-' + id); return F.course(id); };
  F.rows = cid => F.index.filter(r => r.course === cid).concat(F.docsLike('les-').map(k => F.store.docs[k]).filter(d => d.course === cid).sort((a, b) => (a.at || 0) - (b.at || 0)).map(d => ({ id: d.id, course: cid, n: d.n || '', title: d.title, sub: d.sub, bites: d.bites.length, words: F.sum(d.bites.map(F.wordsIn)), qs: F.sum(d.bites.map(b => F.qsOf(b).length)), th: (d.th || []).length, mine: 1, from: d.from })));
  F.row = id => F.index.find(r => r.id === id) || F.rows((F.store.docs['les-' + id] || {}).course).find(r => r.id === id) || null;
  F.chapter = async id => {
    if (F.store.docs['les-' + id] && !F.store.docs['les-' + id].gone) return F.store.docs['les-' + id];
    if (!files[id]) files[id] = getJson('content/' + id + '.json').catch(e => { delete files[id]; throw e; });
    return files[id];
  };

  // ---- memory. s = days until she is likely to start forgetting, d = day to ask again.
  const memDoc = ch => 'mem-' + ((F.row(ch) || {}).course || 'x');
  // A chapter that was rewritten has a version, so what she knew of the short one is never counted for the new text. Theory marks have no version.
  F.key = (ch, i) => ch + (vers[ch] ? '.' + vers[ch] : '') + '_' + i; F.thKey = (ch, i) => ch + '_' + i;
  F.unkey = k => { const j = k.lastIndexOf('_'); return [k.slice(0, j).replace(/\.\d+$/, ''), +k.slice(j + 1)]; };
  const current = k => { const [ch, i] = F.unkey(k), r = F.row(ch); return !!r && i < r.bites && F.key(ch, i) === k; };
  F.wasRead = ch => { const r = F.row(ch), i = (F.store.docs[memDoc(ch)] || {}).i || {}; return !!(r && r.v) && Object.keys(i).some(k => k.startsWith(ch + '_')); };      // she had read the short version of this one
  F.rec = key => ((F.store.docs[memDoc(F.unkey(key)[0])] || {}).i || {})[key] || null;
  F.recall = r => r ? Math.pow(.9, Math.max(0, (Date.now() - r.t) / 864e5) / Math.max(.3, r.s)) : 0;
  F.strength = r => r ? F.recall(r) * Math.min(1, .35 + .65 * Math.log(1 + r.s) / Math.log(22)) * (r.k ? 1 : .5) : 0;
  F.me = () => F.doc('me', { name: '', goal: 10, days: {}, bones: 0, hold: 1, focus: 'emb' });
  F.log = () => F.doc('log', { reads: [], ans: [], th: [] });

  const gapOf = r => r ? (Date.now() - r.t) / 864e5 : 0;
  F.mark = (key, ok, info = {}) => {                      // one answered question, for the numbers about her
    const log = F.log(), day = F.today(); log.ans.push([Date.now(), key, ok ? 1 : 0, Math.round(info.secs || 0), info.kind || 'q', Math.round(F.focus.mins()), +gapOf(F.rec(key)).toFixed(1)]); if (log.ans.length > 700) log.ans.splice(0, log.ans.length - 700);
    day[3]++; if (ok) day[2]++; F.save('log'); F.save('me');
  };
  // What it does to her memory of the part. info.q: which questions were asked and how each went, so a review can go back to the one she missed.
  F.answer = (key, ok, info = {}) => {
    if (!info.marked) F.mark(key, ok, info); const now = Date.now(), id = memDoc(F.unkey(key)[0]), doc = F.doc(id, { i: {}, c: {} }), me = F.me(), log = F.log(); doc.i = doc.i || {};
    const old = doc.i[key], gap = gapOf(old), r = old || { s: 0, n: 0, l: 0, f: now };
    if (!old) r.s = ok ? (info.half ? .7 : 1) : .4;
    else if (ok && info.half) r.s = Math.max(1, r.s * 1.05);
    else if (ok) r.s = Math.min(200, gap < .4 ? r.s * 1.15 + .1 : Math.max(1, r.s) * (1.5 + .9 * (me.hold || 1) * Math.min(1.6, .6 + gap / Math.max(1, r.s) * .5)));
    else { r.s = Math.max(.4, r.s * .3); r.l++; }
    r.n++; r.k = ok ? 1 : 0; r.t = now; r.d = F.dayNo() + (ok ? Math.max(1, Math.round(r.s)) : 1); if (info.mode) r.m = info.mode; for (const [n, right] of info.q || []) (r.q = r.q || [])[n] = right ? 1 : 0;
    doc.i[key] = r; F.save(id); const share = info.share === undefined ? (ok ? 1 : 0) : +info.share.toFixed(2);
    const read = [...log.reads].reverse().find(x => x[1] === key); if (read) { if (read[6] === null) read[6] = share; else if (gap >= .6 && read[7] === null) read[7] = share; } F.save('log'); if (gap >= .6) tune();
    return r;
  };
  // Her own memory setting: if she keeps passing old questions the gaps grow faster, if she keeps failing they shrink.
  const tune = () => { const a = F.log().ans.filter(x => x[6] >= .6).slice(-40); if (a.length < 12) return; const p = F.avg(a.map(x => x[2])); F.me().hold = F.clamp(1 + (p - .85) * 2.4, .5, 1.5); };

  // The question for a review: the one she missed last time, or the next one in turn.
  F.nextQ = (b, r) => { const n = F.qsOf(b).length, bad = ((r && r.q) || []).findIndex(x => x === 0); return bad >= 0 && bad < n ? bad : r ? r.n % n : 0; };

  F.due = () => { const t = F.dayNo(), out = []; for (const c of F.courses()) { const i = (F.store.docs['mem-' + c.id] || {}).i || {}; for (const k in i) if (i[k].d <= t && current(k)) out.push([k, F.recall(i[k])]); } return out.sort((a, b) => a[1] - b[1]).map(x => x[0]); };
  F.dueOn = n => { let c = 0; for (const co of F.courses()) { const i = (F.store.docs['mem-' + co.id] || {}).i || {}; for (const k in i) if (i[k].d === n && current(k)) c++; } return c; };
  F.progress = ch => { const row = F.row(ch); if (!row) return { seen: 0, total: 0, strong: 0, power: 0 }; let seen = 0, strong = 0, power = 0; for (let i = 0; i < row.bites; i++) { const r = F.rec(F.key(ch, i)); if (r) { seen++; const p = F.strength(r); power += p; if (p > .62) strong++; } } return { seen, total: row.bites, strong, power: row.bites ? power / row.bites : 0 }; };
  F.ready = cid => { const rows = F.rows(cid); let a = 0, n = 0, seen = 0; for (const r of rows) { const p = F.progress(r.id); a += p.power * p.total; n += p.total; seen += p.seen; } return { power: n ? a / n : 0, seen, total: n }; };
  F.nextBite = cid => { for (const r of F.rows(cid)) for (let i = 0; i < r.bites; i++) if (!F.rec(F.key(r.id, i))) return { ch: r.id, i }; return null; };
  F.nextAny = () => { const me = F.me(), ids = F.courses().map(c => c.id); for (const id of [me.focus, ...ids.filter(x => x !== me.focus)]) { const b = ids.includes(id) && F.nextBite(id); if (b) return b; } return null; };
  F.weakest = () => { let w = null; for (const c of F.courses()) for (const r of F.rows(c.id)) { const p = F.progress(r.id); if (p.seen >= 2) { const x = p.power * p.total / p.seen; if (!w || x < w.x) w = { x, row: r, p }; } } return w; };

  // ---- days, bones and time
  F.today = () => { const me = F.me(), k = F.dayNo(); return me.days[k] = me.days[k] || [0, 0, 0, 0]; };           // seconds, bones, right, answered
  F.studied = n => { const d = F.me().days[n]; return !!d && (d[0] >= 60 || d[3] > 0); };
  F.streak = () => { let n = F.dayNo(), c = 0, rest = 0; if (!F.studied(n)) n--; for (; c < 999; n--) { if (F.studied(n)) { c++; rest = 0; } else if (++rest > 1) break; if (F.dayNo() - n > 1200) break; } return c; };   // one rest day never breaks it
  F.earn = n => {
    const me = F.me(), before = me.bones % 206, stage = F.boneStage(before); me.bones += n; F.today()[1] += n; F.save('me'); F.emit('bones', n);
    const after = me.bones % 206; if (after < before) setTimeout(() => F.toast('206 bones! You built a whole skeleton.'), 500); else if (F.boneStage(after).key !== stage.key) setTimeout(() => F.toast('You built ' + stage.text + '.'), 500);
  };
  F.focus = {                                             // active minutes in this sitting; a break of 10 minutes starts a new one
    secs: 0, last: Date.now(), touch: Date.now(), mins() { return this.secs / 60; },
    tick() { const now = Date.now(); if (document.visibilityState !== 'visible' || !(now - this.touch < 60000 || (F.voice && F.voice.on))) { if (now - this.last > 600000) this.secs = 0; return; } if (now - this.last > 600000) this.secs = 0; this.last = now; if (!F.studying) return; this.secs += 5; F.today()[0] += 5; if (this.secs % 30 === 0) F.save('me'); }
  };
  for (const e of ['pointerdown', 'keydown', 'scroll', 'touchmove']) addEventListener(e, () => { F.focus.touch = Date.now(); }, { passive: true, capture: true });
  setInterval(() => F.focus.tick(), 5000);

  // ---- which way of opening a lesson works for her: words, picture or everyday example. It tries all, then leans to the winner.
  F.modeName = { words: 'words first', pic: 'picture first', idea: 'example first' };
  F.modeStats = () => { const s = {}; for (const m of ['words', 'pic', 'idea']) { const r = F.log().reads.filter(x => x[3] === m), late = r.filter(x => x[7] !== null); s[m] = { n: late.length, ok: F.sum(late.map(x => x[7])), n0: r.filter(x => x[6] !== null).length, ok0: F.sum(r.map(x => x[6] || 0)) }; } return s; };
  F.pickMode = b => {
    const own = F.me().mode; if (own && own !== 'auto' && (own !== 'pic' || b.img)) return own;
    const arms = ['words', 'idea'].concat(b.img ? ['pic'] : []), s = F.modeStats(), tried = F.log().reads.length;
    if (tried < 9) return arms.slice().sort((x, y) => (s[x].n0) - (s[y].n0) || Math.random() - .5)[0];
    const draw = m => { const ok = 1.5 + s[m].ok + s[m].ok0 * .35, bad = .7 + (s[m].n - s[m].ok) + (s[m].n0 - s[m].ok0) * .35, p = ok / (ok + bad); return p + (Math.random() + Math.random() + Math.random() - 1.5) * 1.6 * Math.sqrt(p * (1 - p) / (ok + bad + 1)); };
    return arms.map(m => [draw(m), m]).sort((a, b2) => b2[0] - a[0])[0][1];
  };
  F.logRead = (key, words, secs, mode, heard) => { if (secs < 4 || secs > 900) return; const log = F.log(); log.reads.push([Date.now(), key, Math.round(words / secs * 60), mode, new Date().getHours(), Math.round(F.focus.mins()), null, null, heard ? 1 : 0, Math.round(secs)]); if (log.reads.length > 400) log.reads.splice(0, log.reads.length - 400); F.save('log'); };
  F.speed = () => { const r = F.log().reads.filter(x => !x[8]).slice(-20).map(x => x[2]).sort((a, b) => a - b); return r.length >= 4 ? F.clamp(r[Math.floor(r.length / 2)], 60, 420) : 170; };

  // ---- what the numbers say about her. Each one appears only when there is enough to go on.
  const AT = { morning: 'in the morning', afternoon: 'in the afternoon', evening: 'in the evening', night: 'at night' };
  F.insights = () => {
    const log = F.log(), out = [], pct = x => Math.round(x * 100), wait = [];
    const s = F.modeStats(), arms = Object.keys(s).filter(m => s[m].n >= 5);
    if (arms.length >= 2) { const v = arms.map(m => [m, s[m].ok / s[m].n]).sort((a, b) => b[1] - a[1]); const gap = v[0][1] - v[v.length - 1][1]; out.push({ id: 'mode', title: gap >= .08 ? 'You remember more with ' + F.modeName[v[0][0]] : 'Every way of explaining works for you', bars: v.map(([m, p]) => [F.modeName[m].replace(' first', ''), pct(p)]), does: gap >= .08 ? 'Femi now opens more lessons that way.' : 'Femi keeps mixing them.' }); }
    else wait.push(['How you like things explained', Math.min(...Object.values(s).map(x => x.n)), 5]);
    const parts = { morning: [], afternoon: [], evening: [], night: [] }; for (const a of log.ans) parts[F.partOfDay(new Date(a[0]).getHours())].push(a[2]);
    const pv = Object.entries(parts).filter(([, a]) => a.length >= 10).map(([k, a]) => [k, F.avg(a)]).sort((a, b) => b[1] - a[1]);
    if (pv.length >= 2) out.push({ id: 'time', title: pv[0][1] - pv[pv.length - 1][1] >= .06 ? 'Your brain is sharpest ' + AT[pv[0][0]] : 'Any time of day works for you', bars: pv.map(([k, p]) => [k, pct(p)]), does: pv[0][1] - pv[pv.length - 1][1] >= .06 ? 'Do the hard topics ' + AT[pv[0][0]] + '. Use other times for games and reviews.' : 'Study when it suits you.' });
    else wait.push(['Your best time of day', Object.values(parts).filter(a => a.length >= 10).length, 2]);
    const cut = F.focusSpan(); if (cut) out.push({ id: 'span', title: 'You stay sharp for about ' + cut.mins + ' minutes', bars: cut.bars, does: 'Femi puts a game around minute ' + cut.mins + ' to wake you up.' });
    else wait.push(['How long you stay sharp', log.ans.length, 60]);
    const rd = log.reads.filter(x => !x[8]); if (rd.length >= 8) {
      const sp = F.speed(), fast = rd.filter(x => x[2] > sp * 1.25 && x[6] !== null), calm = rd.filter(x => x[2] <= sp * 1.25 && x[6] !== null), f = F.avg(fast.map(x => x[6])), c = F.avg(calm.map(x => x[6]));
      const rush = fast.length >= 5 && calm.length >= 5 && c - f >= .1; out.push({ id: 'speed', title: 'You read about ' + sp + ' words a minute', text: rush ? 'When you rush you get ' + pct(f) + '% right. When you slow down you get ' + pct(c) + '%.' : 'A normal pace for textbook English is 150 to 250.', does: rush ? 'Slow down on the first read. It saves you a second read.' : 'Femi uses this to plan your minutes.' });
    } else wait.push(['Your reading speed', rd.length, 8]);
    const old = log.ans.filter(a => a[6] >= .6); if (old.length >= 12) { const p = F.avg(old.slice(-40).map(a => a[2])); out.push({ id: 'hold', title: 'You still knew ' + pct(p) + '% after a day or more', text: 'That is from your last ' + Math.min(40, old.length) + ' reviews.', does: p >= .88 ? 'You hold on well, so Femi leaves longer gaps before asking again.' : p < .78 ? 'Femi is asking again sooner, so it sticks.' : 'The gaps between reviews are about right.' }); }
    else wait.push(['How long you remember', old.length, 12]);
    return { out, wait };
  };
  F.focusSpan = () => { const a = F.log().ans.filter(x => x[5] < 60), b = {}; for (const x of a) { const k = Math.floor(x[5] / 6); (b[k] = b[k] || []).push(x[2]); } const ks = Object.keys(b).map(Number).filter(k => b[k].length >= 10).sort((x, y) => x - y); if (a.length < 60 || ks.length < 3) return null; const top = Math.max(F.avg(b[ks[0]]), ks[1] !== undefined ? F.avg(b[ks[1]]) : 0); const drop = ks.find(k => k > 0 && F.avg(b[k]) < top - .1 && F.avg(ks.filter(x => x >= k).flatMap(x => b[x])) < top - .1); return { mins: drop ? drop * 6 : ks[ks.length - 1] * 6 + 6, bars: ks.slice(0, 5).map(k => [(k * 6) + ' to ' + (k * 6 + 6) + ' min', Math.round(F.avg(b[k]) * 100)]) }; };

  // ---- today's mix: remember, learn, play, write
  F.partSecs = row => row.words / row.bites / F.speed() * 60 + 14 * (row.qs || row.bites) / row.bites + 10;            // reading one part and answering its questions
  F.makePlan = async mins => {
    const steps = [], due = F.due(), nRev = Math.min(due.length, mins <= 5 ? 3 : mins <= 10 ? 5 : 9), rev = due.slice(0, nRev);
    let left = mins * 60 - nRev * 25 - 60 - (mins >= 10 ? 150 : 0), games = 0; const span = (F.focusSpan() || { mins: 12 }).mins * 60;
    if (rev.length) steps.push({ do: 'review', keys: rev.slice(0, 5) });
    const taken = new Set(); let used = nRev * 25, lastCh = rev.length ? F.unkey(rev[0])[0] : null;
    const next = () => { const me = F.me(), ids = F.courses().map(c => c.id); for (const id of [me.focus, ...ids.filter(x => x !== me.focus)]) if (ids.includes(id)) for (const r of F.rows(id)) for (let i = 0; i < r.bites; i++) { const k = F.key(r.id, i); if (!F.rec(k) && !taken.has(k)) { taken.add(k); return { ch: r.id, i, cost: F.partSecs(r) }; } } return null; };
    let n = 0, sinceGame = 0;
    while (left > 45) { const b = next(); if (!b) break; const cost = b.cost; if (n && cost > left + 40) break; steps.push({ do: 'bite', ch: b.ch, i: b.i }); lastCh = b.ch; n++; left -= cost; used += cost; sinceGame += cost; if (sinceGame > Math.min(span, 330) || n === 2) { steps.push({ do: 'game', ch: b.ch }); if (games++) left -= 70; sinceGame = 0; } }
    if (rev.length > 5) steps.splice(Math.max(1, Math.floor(steps.length / 2)), 0, { do: 'review', keys: rev.slice(5) });
    if (!games && lastCh) steps.push({ do: 'game', ch: lastCh });
    if (mins >= 10 && lastCh) steps.push({ do: 'write', ch: F.one([lastCh, ...F.courses().flatMap(c => F.rows(c.id)).filter(r => F.progress(r.id).seen >= Math.max(2, r.bites - 1)).map(r => r.id)]) });
    if (!steps.length || (steps.length === 1 && steps[0].do === 'game')) { const any = F.courses().flatMap(c => F.rows(c.id)).filter(r => F.progress(r.id).seen); if (any.length) { const a = F.one(any); return [{ do: 'game', ch: a.id }, { do: 'write', ch: a.id }]; } }
    return steps;
  };

  // ---- which part each pair, statement, story and exam question comes from, so games and theory only use what she has read
  const homes = new WeakMap(), bag = s => [...new Set((String(s).toLowerCase().match(/[a-z0-9]{4,}/g) || []).map(w => w.slice(0, 6)))];      // the first six letters, so arrested and arrests count as one word
  F.homeOf = d => {
    if (homes.has(d)) return homes.get(d); const parts = d.bites.map(b => new Set(bag([b.t, ...F.lines(b), ...b.k].join(' ')))), tops = d.bites.map(b => new Set(bag(b.t))), seen = {}; for (const p of parts) for (const w of p) seen[w] = (seen[w] || 0) + 1;
    const find = s => { const ws = bag(s); let best = 0, at = -1; parts.forEach((p, i) => { let n = 0; for (const w of ws) if (p.has(w)) n += (tops[i].has(w) ? 1.5 : 1) / seen[w]; if (n > best + 1e-9) { best = n; at = i; } }); return at; };
    const H = { pr: (d.pr || []).map(x => find(x.join(' '))), tf: (d.tf || []).map(x => find(x[0] + ' ' + x[2])), cs: (d.cs || []).map(c => find([c.q, c.o[c.c], c.w, c.s].join(' '))), or: (d.or || []).map(o => find(o.t + ' ' + o.s.join(' '))), th: (d.th || []).map(t => t.p.map(p => find(p[0]))) }; homes.set(d, H); return H;
  };
  const read = (d, i) => i < 0 || !!F.rec(F.key(d.id, i));
  F.ripe = (d, n) => { const p = F.homeOf(d).th[n]; return p.filter(i => read(d, i)).length / p.length; };                 // how much of an exam question she has already read
  // The same lesson, holding only what belongs to the parts she has read. Her own questions come back as true-or-false cards.
  F.known = d => {
    const had = d.bites.map((b, i) => i).filter(i => F.rec(F.key(d.id, i))); if (!had.length) return d; const H = F.homeOf(d), of = k => (d[k] || []).filter((x, n) => read(d, H[k][n])), cards = had.flatMap(i => F.qsOf(d.bites[i]).map(q => { const n = Math.random() < .5 ? q.c : F.one(q.o.map((o, m) => m).filter(m => m !== q.c)); return [[q.s, q.o[n]], n === q.c ? 1 : 0, n === q.c ? q.w : 'The right answer is: ' + q.o[q.c] + '.']; }));
    const tf = of('tf'); return Object.assign({}, d, { had, pr: of('pr'), cs: of('cs'), or: of('or'), tf: tf.concat(F.pick(cards, Math.max(had.length < 6 ? 6 : 4, 12 - tf.length))) });
  };
}
