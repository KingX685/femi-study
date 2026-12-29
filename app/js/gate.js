'use strict';
// The front door: making an account, signing in, a forgotten password, putting the app on her phone, and the privacy page.
{
  const h = F.h, W = F.cloud;

  // ---- putting it on the home screen
  let offer = null; const inApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; F.emit('install'); }); addEventListener('appinstalled', () => { offer = null; F.emit('install'); F.toast('Femi is on your home screen'); });
  F.canInstall = () => W.on && !inApp();
  F.install = async () => {
    if (offer) { const o = offer; offer = null; o.prompt(); const r = await o.userChoice.catch(() => null); if (r && r.outcome !== 'accepted') offer = o; F.emit('install'); return; }
    const steps = apple() ? ['Open this page in Safari, if you are not there already.', 'Tap the share button, the square with an arrow pointing up.', 'Scroll down and tap Add to Home Screen, then Add.', 'Open Femi from your home screen and sign in once more.'] : ['Open this page in Chrome, if you are not there already.', 'Tap the three dots at the top right.', 'Tap Add to Home screen, then Install.'];
    F.sheet('Put Femi on your home screen', [h('div.sayrow', F.appIcon(64), h('p', 'It opens like any other app and works without network.')), h('ol.rich', { style: { 'list-style': 'decimal', 'padding-left': '22px' } }, steps.map(s => h('li', { style: { padding: '5px 0' } }, s)))]);
  };
  F.installBand = () => { let later = false; try { later = !!localStorage.getItem('femi.later'); } catch (e) { /* blocked */ } const box = h('div'), draw = () => F.fill(box, F.canInstall() && !later && h('section.bandy', h('div.wrap', F.appIcon(60), h('div', h('b', 'Keep Femi on your home screen'), h('p.small', 'Opens in one tap, even with no network.'), h('div', { style: { display: 'flex', gap: '20px' } }, h('button.t', { type: 'button', onclick: F.install }, 'Get the app'), h('button.t', { type: 'button', style: { 'font-weight': 500 }, onclick: () => { later = true; try { localStorage.setItem('femi.later', '1'); } catch (e) { /* asks again next time */ } draw(); } }, 'Not now')))))); draw(); F.onLeave(F.on('install', draw)); return box; };

  // ---- the forms
  const field = (id, label, o) => { const i = h('input', Object.assign({ id, required: true }, o)); return [h('label.f', { for: id }, label, i), i]; };
  const secret = (id, label, o) => { const [l, i] = field(id, label, Object.assign({ type: 'password', minlength: 8 }, o)), eye = h('button.t', { type: 'button', 'aria-pressed': 'false', onclick: () => { const on = i.type === 'password'; i.type = on ? 'text' : 'password'; eye.setAttribute('aria-pressed', on); eye.textContent = on ? 'Hide password' : 'Show password'; } }, 'Show password'); return [h('div', l, eye), i]; };
  const form = (title, text, fields, label, go, extra) => {
    const err = h('p.note.warn', { role: 'alert', hidden: true }), b = h('button.btn.wide', { type: 'submit' }, label), f = h('form.stack', { novalidate: true, onsubmit: async e => {
      e.preventDefault(); err.hidden = true; for (const i of f.querySelectorAll('input')) if (!i.checkValidity()) { err.hidden = false; err.textContent = i.type === 'email' ? 'Type your email address.' : i.autocomplete === 'one-time-code' ? 'Type the code from the email.' : 'The password needs at least 8 characters.'; i.focus(); return; }
      b.disabled = true; b.textContent = 'One moment…'; try { await go(); } catch (x) { console.warn(x.code || x.message); err.hidden = false; err.textContent = x.message; } b.disabled = false; b.textContent = label;
    } }, h('h2', title), text && h('p.soft', text), fields, err, b, extra); return f;
  };
  const link = (t, fn) => h('button.t', { type: 'button', onclick: fn }, t);
  F.gate = (done, opt = {}) => {
    const box = h('div.wrap'), mail = { v: opt.email || '' }, fine = h('p.small.soft', h('a', { href: '#privacy' }, 'What happens to my notes and my data?')), swap = n => { F.fill(box, n); const i = box.querySelector('input'); if (i && F.moved) i.focus({ preventScroll: true }); F.moved = true; };
    const email = () => { const [l, i] = field('ga-e', 'Email', { type: 'email', autocomplete: 'email', inputmode: 'email', autocapitalize: 'none', spellcheck: 'false', value: mail.v }); i.oninput = () => { mail.v = i.value; }; return l; };
    const join = () => { const [l, i] = secret('ga-p', 'Make a password', { autocomplete: 'new-password' }); swap(form('Create your account', 'It is free. It keeps your lessons and progress safe if you change phones.', [email(), l], 'Create my account', async () => { await W.signUp(mail.v, i.value); await done(true); }, [link('I already have an account', enter), fine])); };
    const enter = () => { const [l, i] = secret('ga-p', 'Password', { autocomplete: 'current-password', minlength: 1 }); swap(form('Welcome back', '', [email(), l], 'Sign in', async () => { await W.signIn(mail.v, i.value); await done(); }, [h('div.links', link('I forgot my password', lost), !opt.email && link('Create a new account', join)), fine])); };
    const lost = () => swap(form('Forgot your password?', 'Femi will email you a code. Type it here to pick a new password.', [email()], 'Send me the code', async () => { await W.forgot(mail.v); code(); }, link('Back to sign in', enter)));
    const code = () => { const [cl, c] = field('ga-c', 'The code from the email', { type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code' }), [l, i] = secret('ga-p', 'New password', { autocomplete: 'new-password' }); swap(form('Check your email', 'If ' + mail.v.trim() + ' has an account, a code is on its way. Look in spam too.', [cl, l], 'Save and sign in', async () => { await W.useCode(mail.v, c.value, i.value); await done(); }, link('Send it again', lost))); };
    (opt.email || opt.back ? enter : join)(); return box;
  };
  F.frontDoor = done => F.show([h('section.hero', h('div.wrap', h('h1.brand', { art: F.logo() }), h('p', 'Heavy nursing notes, turned into clear lessons, ward examples, games and exam practice.')), F.draw(F.scene({ leaves: 5, mood: 'happy', books: ['Embryology', 'Upper limb', 'Lower limb'] }))), h('section.sec', F.gate(done, { back: location.hash === '#signin' }))], { tab: '' });
  F.signInAgain = () => { const close = F.sheet('Sign in again', F.gate(async () => { close(); F.toast('You are signed in'); F.ai.connect(); F.render(); }, { email: W.user && W.user.email })); };

  // ---- her account, on the Me page
  const err = e => F.toast(e.message);
  F.accountBox = () => {
    if (!W.on || !W.user) return null; const line = h('p.small.soft'), bar = h('i'), prog = h('div.prog', { hidden: true }, bar), list = h('ul.list'); let stop = false, busy = false; F.onLeave(() => { stop = true; });
    // Pictures and recordings are saved one course at a time, because all of them together are a big download.
    const packs = Object.values(F.starter).map(c => { const rows = F.index.filter(r => r.course === c.id), pics = [...new Set(rows.flatMap(r => r.img || []))], said = rows.filter(r => F.meta.cues[r.id]); return { c, files: pics.map(k => 'img/' + k + '.webp').concat(said.map(r => 'audio/' + r.id + '.mp3')), mb: Math.max(1, Math.round((F.sum(said.map(r => F.meta.cues[r.id].kb || 0)) + pics.length * 60) / 1000)) }; });
    const have = async () => { try { return new Set((await (await caches.open('femi-media')).keys()).map(r => (/\/((?:img|audio)\/[^?]+)/.exec(r.url) || [])[1])); } catch (e) { return new Set(); } };
    const save = async p => {
      if (busy) return; busy = true; prog.hidden = false; let n = 0, bad = 0; const got = await have(), todo = p.files.filter(f => !got.has(f));
      for (const f of todo) { if (stop) return; try { const r = await fetch(f); if (!r.ok) throw 0; await r.blob(); } catch (e) { if (++bad > 3) break; } n++; bar.style.width = n / todo.length * 100 + '%'; line.textContent = 'Saving ' + p.c.name + ', ' + n + ' of ' + todo.length + '. Keep this page open.'; }
      for (let t = 0; bad <= 3 && t < 40; t++) { const now = await have(); if (p.files.every(f => now.has(f))) break; await new Promise(r => setTimeout(r, 250)); }      // the last few are still being put away
      busy = false; prog.hidden = true; const left = await draw(p); if (bad > 3) F.toast('The network dropped. Tap again to carry on.'); else if (left) F.toast('Some files did not fit. Your phone may be low on space.');
    };
    const draw = async p => { const now = await have(), can = navigator.serviceWorker && navigator.serviceWorker.controller, left = q => q.files.filter(f => !now.has(f)).length; line.textContent = packs.every(q => !left(q)) ? 'Every starter lesson, picture and recording is saved on this phone. You can study with no data.' : 'Femi already works offline for lessons you have opened. You can also save every picture and recording in a course. Use Wi-Fi if you can.'; F.fill(list, packs.map(q => h('li', { style: { display: 'flex', gap: '12px', 'align-items': 'center', padding: '8px 0', 'min-height': '60px' } }, h('span', { style: { flex: 1, 'font-weight': 500 } }, q.c.name), left(q) ? can && F.btn('Save, ' + q.mb + ' MB', () => save(q), { kind: 'soft sm', icon: 'down', say: 'Save ' + q.c.name + ' on this phone, ' + q.mb + ' megabytes' }) : h('span.row', { style: { color: 'var(--leaf-ink)', 'font-weight': 600, 'align-items': 'center', gap: '6px' } }, F.icon('check', 20), 'Saved')))); return p ? left(p) : 0; }; draw();
    const out = () => { let wipe = false; const sw = h('button.sw', { type: 'button', role: 'switch', 'aria-checked': 'false', onclick: () => { wipe = !wipe; sw.setAttribute('aria-checked', wipe); } }, 'Also remove my files from this phone'), close = F.sheet('Sign out?', [h('p', 'Your lessons and progress stay in your account. The files and recordings you added are only on this phone.'), sw, F.btn('Sign out', async e => { const b = e.currentTarget; b.disabled = true; const left = await W.signOut(wipe); if (left) { close(); F.confirm('Not saved yet', F.plural(left, 'change') + ' could not be sent to your account. Get some network first, or sign out and lose anything you removed from this phone.', 'Sign out anyway', () => W.signOut(wipe, true)); } }, { kind: 'warn wide' })]); };
    const pass = () => { const [l, i] = secret('ac-p', 'New password', { autocomplete: 'new-password' }), close = F.sheet('Change your password', form('', '', [l], 'Save', async () => { await W.newPassword(i.value); close(); F.toast('Your password is changed'); })); };
    const bye = () => F.confirm('Delete your account?', 'This removes your login, lessons and progress from everywhere, for good. It cannot be undone.', 'Delete everything', () => { F.toast('Deleting…'); W.deleteMe().catch(err); });
    return h('section.sec', h('div.wrap.stack', h('h2', 'Your account'), h('p', 'Signed in as ', h('b', { style: { 'overflow-wrap': 'anywhere' } }, W.user.email), '.'), F.canInstall() && F.btn('Get the app', F.install, { kind: 'soft wide', icon: 'down' }), h('h3', { style: { 'margin-top': '20px' } }, 'Study with no data'), line, prog, list, h('div.row', { style: { 'justify-content': 'flex-start', 'column-gap': '20px' } }, [link('Change password', pass), link('Sign out', out), link('Delete my account', bye)].map(b => { b.style.flex = 'none'; return b; })), h('p.small', h('a', { href: '#privacy' }, 'What happens to my notes and my data?'))));
  };

  // ---- plain words about data
  F.privacy = () => {
    const p = t => h('p', t), li = (b, t) => h('li', { style: { padding: '12px 0' } }, h('b', b), h('p.soft', t));
    return [F.top('Your notes and your data', 'What this app keeps, and who can see it.', W.on && !W.user ? 'today' : 'me'), h('section.sec', { style: { 'padding-top': 0 } }, h('div.wrap.stack', h('ul.list',
      li('Files you add stay on your phone', 'PDFs, slides, photos and recordings are kept in this browser. If you change phones, add them again. Lessons already built from them move with your account.'),
      li('Your account keeps your progress', 'Your email, lessons, answers, scores and settings are saved online with Supabase, so they follow you. Other students cannot see them. The person who runs this app could open the database.'),
      li('Femi thinks with Google Gemini', 'When you build a lesson, get an answer marked, chat, or have a lecture turned into words, that text, photo or recording is sent to Google. On the free plan Google may use it to improve its products, and people there may read it.'),
      li('Never add patient details', 'Leave out names, hospital numbers and faces. This is good nursing practice anyway.'),
      li('Recordings are not kept online', 'Pieces of a lecture go up only while Femi listens, then they are deleted. Ask your lecturer before you record a class.'),
      li('You can leave at any time', 'Delete my account, on the Me page, removes everything online and on this phone.')), W.support && h('p', 'Questions: ', h('a', { href: 'mailto:' + W.support }, W.support))))];
  };
  F.screens.privacy = async () => F.show(F.privacy(), { tab: W.user ? 'me' : '' });
}
