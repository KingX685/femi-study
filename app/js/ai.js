'use strict';
// The thinking part of Femi, asked from the page, and only when she taps something. It runs on the server (cloud.js), or on Claude in a preview.
{
  const A = F.ai = { fn: null, images: 0, off: '', busy: 0 };
  A.connect = async () => {
    if (F.cloud && F.cloud.on) { if (!F.cloud.user) return; A.fn = F.cloud.askFn; A.images = 4; A.off = F.cloud.brainOff() ? 'no_key' : ''; F.emit('ai'); const off = await F.cloud.hello() ? '' : 'no_key'; if (off !== A.off) { A.off = off; F.emit('ai'); } return; }
    if (!window.claude || !window.claude.use) return;
    try { const s = await window.claude.use('sample'); if (!s) return; A.fn = s; const l = await s.limits().catch(() => null); A.images = l && l.images ? Math.min(8, l.images.maxCount || 1) : 0; F.emit('ai'); } catch (e) { /* stays off */ }
  };
  A.ready = () => !!A.fn && !A.off;
  A.words = e => {
    const c = (e && e.code) || '';
    if (c === 'your_limit') return 'You have used all your requests to Femi for today. They come back tomorrow. Lessons, games and audio still work.';
    if (c === 'used_up') return 'Femi has used up his free allowance for today. It comes back by about 9 in the morning. Lessons, games and audio still work.';
    if (c === 'busy') return 'Too many questions at once. Wait a minute and try again.';
    if (c === 'no_key' || c === 'bad_key' || c === 'bad_place') return 'Femi\'s brain is not switched on. Tell the person who gave you this app.';
    if (c === 'signin') return 'You were signed out. Open the Me page and sign in again.';
    if (c === 'offline') return 'You have no network right now. Lessons you have opened before still work.';
    if (c === 'slow') return 'That took too long. Try again, or try fewer pages.';
    if (c === 'sound_big') return 'This recording is too big in this format. Save it as MP3 or M4A, then add it again.';
    if (c === 'sound_old') return 'This recording is in an old phone format. In your recorder\'s settings choose MP3 or M4A for the next one.';
    if (c === 'sound_bad') return 'This recording could not be opened. It may be damaged.';
    if (c === 'no_words') return 'Femi could not hear any words in this recording.';
    if (/not_granted|not_declared|capability/.test(c)) return 'Femi needs your permission to use Claude. Close the app, open it again and tap Allow.';
    if (c === 'sampling_disabled') return 'Claude is not available on this account.';
    if (c === 'rate_limited') return e.reason === 'usage_limit' ? 'You have used up your Claude messages for now. They come back after a few hours. Lessons, games and audio still work.' : 'Too many questions at once. Wait a minute and try again.';
    if (c === 'session_expired') return 'You have been signed out. Sign in to Claude again, then come back.';
    if (c === 'image_rejected') return 'That picture could not be read. Try a clear JPG or PNG photo.';
    if (c === 'images_unavailable') return 'Photos cannot be read here. Type the text instead.';
    if (c === 'refused') return 'Femi would not answer that one. Try asking it another way.';
    if (c === 'prompt_too_large' || c === 'too_big') return 'That was too much at once. Try fewer pages.';
    if (c === 'empty_completion' || c === 'invalid_json' || c === 'short') return 'The answer came back incomplete. Try again.';
    return 'The connection dropped. Check your network and try again.';
  };
  const gone = e => { if (/no_key|bad_key|bad_place|not_granted|sampling_disabled|not_declared|capability/.test((e && e.code) || '')) { A.off = e.code; F.emit('ai'); } };
  A.ask = async (input, opt = {}) => { A.busy++; try { return await A.fn(input, Object.assign({ modelTier: 'default' }, opt)); } catch (e) { gone(e); throw e; } finally { A.busy--; } };
  A.json = async (input, opt = {}) => { A.busy++; try { return await A.fn.json(input, Object.assign({ modelTier: 'default' }, opt)); } catch (e) { gone(e); throw e; } finally { A.busy--; } };
  // Answers written as one JSON object per line, handled as each line arrives. A cut-off answer still keeps every finished line.
  const objects = s => { const out = []; let deep = 0, from = 0, quote = false; for (let i = 0; i < s.length; i++) { const c = s[i]; if (quote) { if (c === '\\') i++; else if (c === '"') quote = false; } else if (c === '"') quote = deep > 0; else if (c === '{') { if (!deep++) from = i; } else if (c === '}' && deep && !--deep) try { out.push(JSON.parse(s.slice(from, i + 1))); } catch (e) { /* not valid, skip it */ } } return out; };
  A.lines = async (input, each, opt = {}) => {
    let rest = '', n = 0; const eat = s => { s = s.trim().replace(/^```\w*|```$/g, '').replace(/,$/, ''); if (!s.startsWith('{')) return; let all; try { all = [JSON.parse(s)]; } catch (e) { all = objects(s); } for (const o of all) if (o && o.type) { n++; each(o); } };      // a stray mark after the last bracket does not lose the line
    const r = await A.ask(input, Object.assign({}, opt, { onText: ({ delta }) => { const l = (rest + delta).split('\n'); rest = l.pop(); l.forEach(eat); } })); eat(rest); if (!n) objects(r.text).forEach(o => each(o)); return r;      // objects spread over several lines are found here
  };
  A.level = () => { const m = F.me(); return 'The student is ' + (m.name ? m.name + ', ' : '') + 'studying nursing at a university in Nigeria' + (m.level ? ', ' + m.level + ' level' : '') + '. Her exams are written theory exams.'; };
  A.voice = 'Write in plain, warm, simple English with short sentences. Never talk down to her. When an example helps, take it from a hospital or from nursing school: doctors, nurses, patients, wards, theatre, pharmacy, laboratory, clinic, lectures, practicals, exams, clinical posting. She finds examples about transport, markets, cooking, sport or music hard to relate to, so do not use those. Keep every medical term correct and explain it the first time. If you are not sure of a fact, say so.';
}
