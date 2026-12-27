'use strict';
// Her account: signing in, saving online, the pictures in her lessons, and asking Femi's brain on the server.
// When the page runs as a preview inside Claude, none of this is used.
{
  const CFG = window.FEMI || {}, S = F.store, W = F.cloud = { on: !(window.claude && window.claude.use) && !!CFG.url, user: null, name: CFG.name || 'Femi', support: CFG.support || '' };
  const mem = {}, disk = { get: k => { try { return localStorage.getItem(k) || mem[k] || null; } catch (e) { return mem[k] || null; } }, set: (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* blocked: this visit only */ } }, del: k => { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* gone */ } } };
  const json = s => { try { return JSON.parse(s); } catch (e) { return null; } }, sleep = ms => new Promise(r => setTimeout(r, ms)), offline = () => navigator.onLine === false;
  let db = null, lib = null, leaving = false, quiet = false;

  // ---- signing in
  const WORDS = {
    invalid_credentials: 'That email and password do not match.', user_already_exists: 'That email already has an account. Sign in instead.', email_exists: 'That email already has an account. Sign in instead.',
    weak_password: 'Pick a longer password, at least 8 characters.', same_password: 'That is already your password. Pick a new one.', over_email_send_rate_limit: 'Too many emails were sent just now. Wait a few minutes and try again.', over_request_rate_limit: 'Too many tries. Wait a few minutes and try again.',
    email_address_invalid: 'That email address does not look right.', validation_failed: 'That email address does not look right.', otp_expired: 'That code is wrong or too old. Check it, or ask for a new one.', session_not_found: 'You were signed out. Sign in again.', user_banned: 'This account is closed.',
    mail_off: 'Password emails are not switched on yet. Ask the person who gave you this app.', mail_failed: 'The email could not be sent. Try again in a few minutes.'
  };
  const fail = e => { const m = String((e && e.message) || ''); throw Object.assign(new Error(WORDS[e && e.code] || (offline() || (e && e.name === 'AuthRetryableFetchError') || /fetch|network|load failed/i.test(m) ? 'No connection. Check your network and try again.' : /password/i.test(m) ? WORDS.weak_password : 'That did not work. Try again in a minute.')), { code: e && e.code }); };
  const auth = async p => { const { data, error } = await p; if (error) fail(error); return data; };
  const load = () => lib || (lib = (async () => {
    const m = await import('../lib/supabase.js'); db = m.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'femi.login' } });
    db.auth.onAuthStateChange((ev, s) => setTimeout(() => { if (quiet || leaving) return; if (ev === 'SIGNED_OUT' && W.user) say('signin'); else if (s && s.user && W.user && s.user.id === W.user.id && S.state === 'signin') { say('waiting'); soon(200); } }, 0)); return db;
  })().catch(e => { lib = null; throw Object.assign(e, { message: 'network' }); }));
  const call = async (name, body) => { let r; try { r = await fetch(CFG.url + '/functions/v1/' + name, { method: 'POST', headers: { apikey: CFG.key, 'content-type': 'application/json' }, body: JSON.stringify(body) }); } catch (e) { throw new Error('network'); } const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error('refused'), { code: j.error }); return j; };
  const enter = u => { W.user = { id: u.id, email: u.email }; disk.set('femi.last', JSON.stringify(W.user)); };
  W.begin = () => { const u = json(disk.get('femi.last')); return W.user = u && u.id ? u : null; };           // opens with no network, as whoever used this phone last
  W.signUp = async (email, password) => { email = email.trim().toLowerCase(); try { await load(); await call('account', { do: 'join', email, password }); } catch (e) { fail(e); } await W.signIn(email, password); };
  W.signIn = async (email, password) => { try { await load(); } catch (e) { fail(e); } const d = await auth(db.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })); const again = W.user; if (again && again.id !== d.user.id) { enter(d.user); location.replace(location.pathname); return new Promise(() => {}); } enter(d.user); if (again) { say('waiting'); soon(100); } };
  W.forgot = async email => { try { await call('account', { do: 'forgot', email: email.trim().toLowerCase() }); } catch (e) { fail(e); } };
  let swapped = null;                                    // the email whose code was already accepted
  W.useCode = async (email, code, password) => {
    email = email.trim().toLowerCase(); quiet = true;
    try { try { await load(); } catch (e) { fail(e); } if (swapped !== email) { await auth(db.auth.verifyOtp({ email, token: code.replace(/\D/g, ''), type: 'recovery' })); swapped = email; } const { data, error } = await db.auth.updateUser({ password }); if (error && error.code !== 'same_password') fail(error); swapped = null; enter((data && data.user) || (await db.auth.getUser()).data.user); } finally { quiet = false; }
  };
  W.newPassword = async password => { try { await load(); } catch (e) { fail(e); } return auth(db.auth.updateUser({ password })); };
  W.signOut = async (wipe, force) => { if (W.waiting()) await W.sync(); const left = W.waiting(); if (left && !force) return left; leaving = true; try { await load(); await db.auth.signOut({ scope: 'local' }); } catch (e) { /* this phone forgets it either way */ } disk.del('femi.last'); disk.del('femi.login'); if (wipe) S.wipe(W.user.id); location.replace(location.pathname); return 0; };
  W.deleteMe = async () => {
    try { await load(); } catch (e) { fail(e); } const id = W.user.id;
    for (const b of ['pics', 'sound']) for (let i = 0; i < 40; i++) { const { data, error } = await db.storage.from(b).list(id, { limit: 100 }); if (error) fail(error); if (!data.length) break; const r = await db.storage.from(b).remove(data.map(f => id + '/' + f.name)); if (r.error) fail(r.error); }
    const { error } = await db.rpc('femi_delete_me'); if (error) fail(error); leaving = true; try { await db.auth.signOut({ scope: 'local' }); } catch (e) { /* the login is already gone */ } disk.del('femi.last'); disk.del('femi.login'); S.wipe(id); location.replace(location.pathname);
  };

  // ---- saving. The phone always has everything first. This sends what changed and fetches what other phones changed.
  let Y = null, timer = 0, busy = null, again = false, slow = 1500, last = 0;
  const say = s => { if (S.state !== s) { S.state = s; F.emit('saved'); } }, keep = () => { clearTimeout(keep.t); keep.t = setTimeout(() => F.putFile('sync', Y), 60); };
  const note = async () => Y || (Y = Object.assign({ at: null, rev: {}, dirty: {}, pics: {} }, await F.getFile('sync')));      // what the server has, as far as this phone knows
  const mark = id => { Y.dirty[id] = (Y.dirty[id] || 0) + 1; };
  const soon = ms => { clearTimeout(timer); timer = setTimeout(W.sync, ms === undefined ? slow : ms); };
  W.waiting = () => Y ? Object.keys(Y.dirty).length + Object.keys(Y.pics).length : 0;
  W.queue = id => { if (!W.user) return; if (!Y) { note().then(() => W.queue(id)); return; } mark(id); keep(); soon(); };
  const ok = ({ data, error, status }) => { if (error) throw Object.assign(new Error(error.message), { code: error.code, status }); return data; };
  const take = r => {                                     // a copy from the account: join it with the one on this phone
    let theirs; try { theirs = JSON.parse(r.j); } catch (e) { Y.rev[r.id] = r.rev; return false; } const mine = S.docs[r.id], best = S.merge(r.id, mine, theirs), b = S.same(best), news = b !== S.same(mine);
    if (news) { S.docs[r.id] = best; S.put(r.id, best); } Y.rev[r.id] = r.rev; if (b === S.same(theirs)) delete Y.dirty[r.id]; else mark(r.id); return news;
  };
  const pull = async () => {
    const first = !Y.at, have = new Set(); let from = Y.at, news = false;
    for (;;) {
      let q = db.from('femi_docs').select('id,rev,at').order('at').order('id').limit(500); if (from) q = q.gt('at', from); const rows = ok(await q), need = rows.filter(r => { have.add(r.id); return Y.rev[r.id] !== r.rev; }).map(r => r.id);      // a light list first, so nothing is downloaded twice
      for (let i = 0; i < need.length; i += 12) { for (const r of ok(await db.from('femi_docs').select('id,t,j,rev').in('id', need.slice(i, i + 12)))) if (take(r)) news = true; keep(); }
      if (rows.length) from = rows[rows.length - 1].at; if (rows.length < 500) break;
    }
    if (first) for (const id of Object.keys(S.docs)) if (S.docs[id].t && !have.has(id)) mark(id); if (from !== Y.at) Y.at = from; keep(); if (news) F.emit('news');
  };
  const push = async () => {
    for (const name of Object.keys(Y.pics)) { const f = await F.getFile('pic-' + name); if (f) { const { error } = await db.storage.from('pics').upload(W.user.id + '/' + name, f.blob, { contentType: f.type, cacheControl: '31536000' }); if (error && !/exists|duplicate/i.test(error.message + error.error)) { if (+(error.statusCode || error.status) !== 403) throw Object.assign(new Error(error.message), { status: +(error.statusCode || error.status) }); } } delete Y.pics[name]; keep(); }
    for (const id of Object.keys(Y.dirty)) for (let n = 0; n < 4 && Y.dirty[id]; n++) {
      const d = S.docs[id], mine = Y.dirty[id]; if (!d) { delete Y.dirty[id]; break; } const j = JSON.stringify(d); if (j.length > 850000) { delete Y.dirty[id]; break; }                     // too big for one record: it stays on the phone
      const r = ok(await db.rpc('femi_put', { p_id: id, p_t: d.t || 0, p_j: j, p_rev: Y.rev[id] === undefined ? null : Y.rev[id] }));
      if (r.j !== undefined) { if (take({ id, rev: r.rev, j: r.j })) F.emit('news'); } else { Y.rev[id] = r.rev; if (Y.dirty[id] === mine) delete Y.dirty[id]; } keep();
    }
  };
  W.sync = async () => {
    if (!W.user || leaving) return; if (busy) { again = true; return busy; } clearTimeout(timer); again = false;
    busy = (async () => {
      try {
        await note(); if (offline()) { say(W.waiting() ? 'waiting' : S.state === 'account' ? 'account' : 'waiting'); return; } await load(); const { data } = await db.auth.getSession(); if (!data.session || data.session.user.id !== W.user.id) { say('signin'); return; }
        await pull(); await push(); last = Date.now(); slow = 1500; say(W.waiting() ? 'waiting' : 'account');
      } catch (e) {
        S.why = (e && (e.code || e.message)) || 'error'; if (e && (e.status === 401 || /^PGRST30[1-3]$/.test(e.code))) say('signin'); else if (e && e.code === '54000') say('full'); else { say('waiting'); slow = Math.min(120000, slow * 3); soon(); }
      }
    })(); await busy; busy = null; if (again) soon(400);
  };
  if (W.on) { addEventListener('online', () => soon(300)); addEventListener('offline', () => F.emit('saved')); document.addEventListener('visibilitychange', () => { if (!W.user) return; if (document.hidden) { if (Y && W.waiting()) W.sync(); } else if (Date.now() - last > 45000) soon(100); }); setInterval(() => { if (W.user && !document.hidden && Date.now() - last > 150000 && !offline()) soon(0); }, 30000); }

  // ---- pictures inside her lessons
  W.savePic = async blob => { const name = F.uid() + '.' + ({ 'image/png': 'png', 'image/webp': 'webp' }[blob.type] || 'jpg'); await note(); await F.putFile('pic-' + name, { blob, type: blob.type || 'image/jpeg' }); Y.pics[name] = 1; keep(); soon(); return { p: name }; };
  W.picUrl = async name => { const id = 'pic-' + name; let r = await F.getFile(id); if (!r) { try { await load(); const { data, error } = await db.storage.from('pics').download(W.user.id + '/' + name); if (error || !data) return null; r = { blob: data, type: data.type }; await F.putFile(id, r); } catch (e) { return null; } } S.files.set(id, r); return r.url || Object.defineProperty(r, 'url', { value: URL.createObjectURL(r.blob), enumerable: false }).url; };

  // ---- Femi's brain. It has the same shape as Claude's version, so the rest of the app does not care which one answers.
  const oops = (code, wait) => Object.assign(new Error(code), { code, wait });
  const post = async (body, signal) => {
    if (offline()) throw oops('offline'); await load(); const { data } = await db.auth.getSession(); if (!data.session) { say('signin'); throw oops('signin'); }
    let r; try { r = await fetch(CFG.url + '/functions/v1/brain?forceFunctionRegion=us-east-1', { method: 'POST', signal, headers: { authorization: 'Bearer ' + data.session.access_token, apikey: CFG.key, 'content-type': 'application/json' }, body: JSON.stringify(body) }); } catch (e) { throw signal && signal.aborted ? oops('cancelled') : oops('network'); }
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw oops(j.error || (r.status === 401 ? 'signin' : 'network'), j.wait); } return r;
  };
  const b64 = blob => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = no; f.readAsDataURL(blob); });
  const ask = async (input, opt = {}) => {
    const turns = (typeof input === 'string' ? [{ role: 'user', content: input }] : input).map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })), pics = [];
    for (const p of opt.images || []) { const s = await F.shrink(p, 1500, .74); pics.push({ image: await b64(s.blob), type: 'image/jpeg' }); } if (pics.length) turns[turns.length - 1].parts.unshift(...pics);
    const r = await post({ do: 'ask', kind: opt.kind || 'write', turns }, opt.signal), rd = r.body.getReader(), dec = new TextDecoder(); let rest = '', text = '', end = null;
    const eat = line => { if (!line.startsWith('data:')) return; const j = json(line.slice(5)); if (!j) return; if (j.error) throw oops(j.error, j.wait); if (j.t) { text += j.t; if (opt.onText) opt.onText({ delta: j.t, text }); } if (j.done) end = j; };
    try { for (;;) { const { done, value } = await rd.read(); if (done) break; rest += dec.decode(value, { stream: true }); const l = rest.split('\n'); rest = l.pop(); l.forEach(eat); } eat(rest); } catch (e) { if (opt.signal && opt.signal.aborted) throw oops('cancelled'); if (e && e.code) throw e; if (!text) throw oops('network'); }
    if (!text.trim()) throw oops('empty_completion'); return { text, end };
  };
  ask.json = async (input, opt) => { for (let n = 0; ; n++) { const { text } = await ask(input, opt), a = text.search(/[{[]/), z = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']')), v = a >= 0 && z > a ? json(text.slice(a, z + 1)) : null; if (v) return v; if (n) throw oops('invalid_json'); } };
  ask.limits = async () => ({ images: { maxCount: 4 } });
  W.askFn = ask;
  W.brainOff = () => disk.get('femi.brain') === '0';
  W.hello = async () => { try { const j = await (await post({ do: 'hello' })).json(); disk.set('femi.brain', j.ready ? '1' : '0'); return j.ready; } catch (e) { return disk.get('femi.brain') !== '0'; } };
  // One piece of a lecture: send it up, have it turned into words, and wait politely when the free allowance needs a minute.
  W.hear = async (blob, type, terms, signal, tell) => {
    await load(); const name = W.user.id + '/' + F.uid() + '.' + type.split('/')[1], box = db.storage.from('sound'), stop = () => { if (signal && signal.aborted) throw oops('cancelled'); };
    const up = async () => { for (let n = 0; ; n++) { stop(); const { error } = await box.upload(name, blob, { contentType: type }); if (!error || /exists|duplicate/i.test(error.message + error.error)) return; if (n > 3 || offline()) throw oops('network'); tell('The network is slow. Trying again…'); await sleep(3000 * (n + 1)); } };
    try {
      await up();
      for (let n = 0; ; n++) { stop(); try { return (await (await post({ do: 'hear', name, type, terms }, signal)).json()).text || ''; } catch (e) { if (e.code === 'no_file' && n < 4) { await up(); continue; } if (n > 7 || !/^(busy|network|slow)$/.test(e.code)) throw e; tell(e.code === 'busy' ? 'Femi needs a short rest. Carrying on in a moment…' : 'The network is slow. Trying again…'); await sleep(Math.max(e.code === 'busy' ? 20 : 4, Math.min(65, e.wait || 0)) * 1000); } }
    } catch (e) { box.remove([name]).catch(() => {}); throw e; }
  };
}
