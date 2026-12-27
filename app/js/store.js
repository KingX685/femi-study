'use strict';
// Saving. Every document is kept on this phone first, then copied to her own private space online when that is allowed.
{
  let LSK = 'femi.v1.', DB = 'femi';                     // each account has its own drawer on this phone
  const S = F.store = { docs: {}, cloud: null, uid: null, state: 'phone', why: '', idb: null, files: new Map() };
  const clone = x => JSON.parse(JSON.stringify(x));

  // ---- this phone: IndexedDB, or localStorage, or memory only
  const openDb = () => new Promise(res => {
    let done = false; const end = v => { if (!done) { done = true; res(v); } };
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('docs')) d.createObjectStore('docs'); if (!d.objectStoreNames.contains('files')) d.createObjectStore('files'); };
      r.onsuccess = () => end(r.result); r.onerror = r.onblocked = () => end(null); setTimeout(() => end(null), 2500);
    } catch (e) { end(null); }
  });
  const run = (store, mode, fn) => new Promise((res, rej) => { try { const t = S.idb.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); } catch (e) { rej(e); } });
  const localPut = (id, data) => {
    if (S.idb) return run('docs', 'readwrite', s => s.put(data, id)).catch(() => {});
    try { localStorage.setItem(LSK + id, JSON.stringify(data)); } catch (e) { /* full or blocked: memory only */ }
    return Promise.resolve();
  };
  const localAll = async () => {
    const out = {};
    if (S.idb) { try { const [ks, vs] = await Promise.all([run('docs', 'readonly', s => s.getAllKeys()), run('docs', 'readonly', s => s.getAll())]); ks.forEach((k, i) => { out[k] = vs[i]; }); } catch (e) { /* unreadable */ } }
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(LSK) && !k.startsWith(LSK + 'draft.')) { const id = k.slice(LSK.length); if (!out[id]) out[id] = JSON.parse(localStorage.getItem(k)); } } } catch (e) { /* blocked */ }
    return out;
  };

  // ---- one document at a time. F.doc gives the live object, F.save stamps it and queues the copies.
  F.doc = (id, start) => S.docs[id] || (S.docs[id] = Object.assign({ t: 0 }, clone(start || {})));
  F.docsLike = pre => Object.keys(S.docs).filter(k => k.startsWith(pre) && !S.docs[k].gone);
  F.save = id => { const d = S.docs[id]; if (!d) return; d.t = Date.now(); localPut(id, clone(d)); queue(id); };
  F.drop = id => { S.docs[id] = { gone: 1, t: Date.now() }; localPut(id, S.docs[id]); queue(id); };

  // The online copy. One write at a time for each document, and only when it changed.
  const waiting = new Set(), busy = new Set(); let timer = null, slow = 1500;
  const queue = id => { if (F.cloud && F.cloud.on) return F.cloud.queue(id); waiting.add(id); clearTimeout(timer); timer = setTimeout(flush, slow); };
  const flush = () => { if (!S.cloud || !S.uid || S.state === 'refused') return; for (const id of [...waiting]) send(id); };
  const say = state => { if (S.state !== state) { S.state = state; F.emit('saved'); } };
  const send = async id => {
    if (busy.has(id)) return; waiting.delete(id); const body = JSON.stringify(S.docs[id]); if (new Blob([body]).size > 245000) return;      // too big for one online record: it stays on the phone
    busy.add(id);
    try { await S.cloud.doc('data/users/' + S.uid + '/' + id).set({ t: S.docs[id].t || 0, j: body }); slow = 1500; say('account'); }
    catch (e) {
      const c = S.why = (e && e.code) || 'error';
      if (c === 'quota_exceeded') say('full'); else if (/invalid_argument|not_granted|revoked|capability/.test(c)) { if (S.state !== 'account') say('refused'); } else { waiting.add(id); slow = Math.min(120000, slow * 3); say('waiting'); clearTimeout(timer); timer = setTimeout(flush, slow); }
    } finally { busy.delete(id); if (waiting.has(id) && S.state === 'account') queue(id); }
  };
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { clearTimeout(timer); flush(); } });
  addEventListener('pagehide', flush);

  // Two copies of the same document (phone and account): keep the best of both, never throw progress away.
  const merge = (id, a, b) => {
    if (!a) return b; if (!b) return a;
    const [n, o] = (a.t || 0) >= (b.t || 0) ? [a, b] : [b, a];
    if (id === 'me') { const d = clone(n); d.days = d.days || {}; for (const k in o.days || {}) { const x = d.days[k], y = o.days[k]; d.days[k] = x ? x.map((v, i) => Math.max(v, y[i] || 0)) : y; } d.bones = Math.max(n.bones || 0, o.bones || 0); return d; }
    if (id.startsWith('mem-')) { const d = clone(n); d.i = d.i || {}; for (const k in o.i || {}) if (!d.i[k] || (o.i[k].t || 0) > (d.i[k].t || 0)) d.i[k] = o.i[k]; return d; }
    if (id === 'log') { const d = clone(n); for (const f of ['reads', 'ans', 'th']) { const seen = new Set((d[f] || []).map(r => r[0] + '|' + r[1])); d[f] = (d[f] || []).concat((o[f] || []).filter(r => !seen.has(r[0] + '|' + r[1]))).sort((x, y) => x[0] - y[0]); } return d; }
    return n;
  };
  S.merge = merge;

  // ---- start: phone copy first so the page appears at once, account copy when it answers
  S.open = async who => { if (who) { LSK = 'femi.v1.' + who + '.'; DB = 'femi-' + who; } S.idb = await openDb(); const all = await localAll(); for (const k in all) if (all[k] && typeof all[k] === 'object') S.docs[k] = all[k]; };
  S.wipe = who => { try { if (S.idb) S.idb.close(); indexedDB.deleteDatabase('femi-' + who); } catch (e) { /* nothing to remove */ } try { for (const k of Object.keys(localStorage)) if (k.startsWith('femi.v1.' + who + '.')) localStorage.removeItem(k); } catch (e) { /* blocked */ } };
  // Same content, whatever order the keys are in. Without this two phones could keep correcting each other for ever.
  const same = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, q) => { o[q] = v[q]; return o; }, {}) : v);
  S.same = same; S.put = (id, d) => localPut(id, clone(d));
  S.connect = async () => {
    if (F.cloud && F.cloud.on) return F.cloud.sync(); if (!window.claude || !window.claude.use) return;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return; const uid = await user.id(); if (!uid) return; S.uid = uid;
      const take = (docs, sure) => {
        let news = false; const have = new Set();
        for (const d of docs) { if (!d.exists && d.exists !== undefined) continue; let theirs; try { theirs = JSON.parse(d.data().j); } catch (e) { continue; } const id = d.id, mine = S.docs[id], best = merge(id, mine, theirs), b = same(best); have.add(id); if (b !== same(mine)) { S.docs[id] = best; localPut(id, clone(best)); news = true; } if (sure && b !== same(theirs)) queue(id); }
        if (sure === 'first') for (const id of Object.keys(S.docs)) if (!have.has(id) && S.docs[id].t) queue(id); if (news) F.emit('news'); return have.size;
      };
      // Listens once. A copy remembered from an earlier visit only fills the screen. Writing starts after the real answer arrives.
      db.collection('data/users/' + uid).onSnapshot(snap => { if (snap.metadata && snap.metadata.fromCache) { if (!S.cloud) take(snap.docs, false); return; } if (!S.cloud) { S.cloud = db; if (take(snap.docs, 'first')) say('account'); } else take(snap.docs.filter(d => !(d.metadata && d.metadata.hasPendingWrites)), true); }, e => { S.why = (e && e.code) || 'error'; S.cloud = null; F.emit('saved'); });
    } catch (e) { S.why = (e && e.code) || 'error'; F.emit('saved'); }
  };

  // ---- files she adds stay on this phone (they can be large). Lessons made from them go to her account.
  F.putFile = async (id, rec) => { S.files.set(id, rec); if (!S.idb) return false; try { await run('files', 'readwrite', s => s.put(rec, id)); return true; } catch (e) { return false; } };
  F.getFile = async id => { if (S.files.has(id)) return S.files.get(id); if (!S.idb) return null; try { return (await run('files', 'readonly', s => s.get(id))) || null; } catch (e) { return null; } };
  F.dropFile = async id => { S.files.delete(id); if (S.idb) try { await run('files', 'readwrite', s => s.delete(id)); } catch (e) { /* gone already */ } };
  F.keepFiles = async () => { try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { /* fine */ } };

  // ---- pictures used inside lessons: saved with the app when that is allowed, so they follow her to a new phone
  F.savePic = async blob => { if (F.cloud && F.cloud.on) return F.cloud.savePic(blob); try { if (window.claude && window.claude.use) { S.assets = S.assets === undefined ? await window.claude.use('assets') : S.assets; if (S.assets) { const r = await S.assets.upload(blob); if (r && r.id) return { a: r.id }; } } } catch (e) { /* keep it on the phone instead */ } const id = 'pic-' + F.uid(); await F.putFile(id, { blob, type: blob.type }); return { f: id }; };
  F.picUrl = async ref => { if (!ref) return null; if (ref.p) return F.cloud.picUrl(ref.p); if (ref.a) return '/_blob/' + encodeURIComponent(ref.a); const r = await F.getFile(ref.f); if (!r || !r.blob) return null; return r.url || (r.url = URL.createObjectURL(r.blob)); };

  // ---- unsent typing
  F.draft = { get: k => { try { return localStorage.getItem(LSK + 'draft.' + k) || (S.dr || {})[k] || ''; } catch (e) { return (S.dr || {})[k] || ''; } }, set: (k, v) => { (S.dr = S.dr || {})[k] = v; try { if (v) localStorage.setItem(LSK + 'draft.' + k, v); else localStorage.removeItem(LSK + 'draft.' + k); } catch (e) { /* memory only */ } } };

  // ---- a tiny notice board so screens can react
  const subs = {};
  F.on = (n, fn) => { (subs[n] = subs[n] || new Set()).add(fn); return () => subs[n].delete(fn); };
  F.emit = (n, x) => { for (const fn of [...(subs[n] || [])]) try { fn(x); } catch (e) { console.error(e); } };

  // ---- backup she can paste anywhere
  F.backup = () => { const d = {}; for (const k in S.docs) if (!k.startsWith('les-') && !S.docs[k].gone) d[k] = S.docs[k]; return 'FEMI1.' + btoa(unescape(encodeURIComponent(JSON.stringify(d)))); };
  F.restore = code => {
    const m = /FEMI1\.([A-Za-z0-9+/=\s]+)/.exec(code || ''); if (!m) return false;
    let d; try { d = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/\s/g, ''))))); } catch (e) { return false; }
    for (const k in d) if (/^(me|log|mem-[\w-]+|crs-[\w-]+)$/.test(k) && d[k] && typeof d[k] === 'object') { S.docs[k] = merge(k, S.docs[k], d[k]); F.save(k); }
    F.emit('news'); return true;
  };
}
