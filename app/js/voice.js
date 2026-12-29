'use strict';
// Listening. Starter lessons have recorded audio. Lessons made from her own notes are read by the phone's own voice.
{
  const V = F.voice = { on: false, id: null, i: 0, whole: false, pos: 0, len: 1, loading: false, kind: null };
  const el = new Audio(); el.preload = 'none'; let blobTried = {}, lines = [], at = 0, token = 0;
  const synth = window.speechSynthesis || null;
  const tell = () => F.emit('voice', V);
  V.rate = () => F.me().rate || 1;
  V.canSpeak = () => !!(synth && window.SpeechSynthesisUtterance);
  V.can = id => !!F.meta.cues[id] || V.canSpeak();
  const span = () => { const c = F.meta.cues[V.id]; return [c.cues[V.i], V.whole ? c.dur : (c.cues[V.i + 1] || c.dur)]; };

  // Recorded lessons: jump to the part, stop at the end of it (or run on when she wants the whole chapter).
  const startFile = async () => {
    const mine = ++token, [from] = span(), url = 'audio/' + V.id + '.mp3'; V.loading = true; V.on = true; tell();
    const seekable = () => el.seekable && el.seekable.length && el.seekable.end(el.seekable.length - 1) >= from - .5;
    const ready = () => new Promise((ok, no) => { if (el.readyState >= 1) return ok(); const a = () => { off(); ok(); }, b = () => { off(); no(new Error('audio')); }, off = () => { el.removeEventListener('loadedmetadata', a); el.removeEventListener('error', b); }; el.addEventListener('loadedmetadata', a); el.addEventListener('error', b); });
    try {
      if (el.dataset.id !== V.id) { el.dataset.id = V.id; el.src = blobTried[V.id] || url; el.load(); }
      try { await ready(); } catch (e) { if (blobTried[V.id]) throw e; }
      if (!seekable() && !blobTried[V.id]) { const r = await fetch(url); if (!r.ok) throw new Error('audio ' + r.status); blobTried[V.id] = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'audio/mpeg' })); if (mine !== token) return; el.src = blobTried[V.id]; el.load(); await ready(); }
      if (mine !== token) return;
      el.playbackRate = V.rate(); el.preservesPitch = true; el.currentTime = from + .01; await el.play(); V.loading = false; V.kind = 'file'; session(); tell();
    } catch (e) { if (mine !== token) return; V.on = false; V.loading = false; el.dataset.id = ''; tell(); F.toast(e && e.name === 'NotAllowedError' ? 'Tap play once more' : 'The audio did not load. Check your network.'); }
  };
  el.addEventListener('timeupdate', () => {
    if (!V.on || V.kind !== 'file' || !F.meta.cues[V.id]) return; const [a, b] = span(), c = F.meta.cues[V.id].cues;
    if (V.whole) { let k = c.length - 1; while (k > 0 && c[k] > el.currentTime + .05) k--; V.pos = el.currentTime; V.len = F.meta.cues[V.id].dur; if (k !== V.i) { V.i = k; F.emit('part', k); } }
    else { V.pos = el.currentTime - a; V.len = b - a; if (el.currentTime >= b - .12) { V.stop(); F.emit('heard'); return; } }
    tell();
  });
  el.addEventListener('ended', () => { if (V.on) { V.stop(); F.emit('heard'); } });
  el.addEventListener('pause', () => { if (V.on && V.kind === 'file' && !V.loading && !el.ended) { V.on = false; tell(); } });
  el.addEventListener('play', () => { if (V.kind === 'file' && !V.on) { V.on = true; tell(); } });
  const session = () => { try { const r = F.row(V.id); navigator.mediaSession.metadata = new MediaMetadata({ title: r.title, artist: 'Femi reading buddy' }); navigator.mediaSession.setActionHandler('seekbackward', () => V.back(10)); } catch (e) { /* no lock-screen controls */ } };

  // The phone's own voice, one sentence at a time so long text never cuts off.
  const best = () => { const v = synth.getVoices().filter(x => /^en/i.test(x.lang)); return v.find(x => /NG/i.test(x.lang)) || v.find(x => /GB/i.test(x.lang) && x.localService) || v.find(x => /GB/i.test(x.lang)) || v[0] || null; };
  const speak = () => {
    const mine = token; if (at >= lines.length) { V.stop(); F.emit('heard'); return; }
    const u = new SpeechSynthesisUtterance(lines[at]); const v = best(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB'; u.rate = V.rate() * .95;
    u.onend = () => { if (mine !== token || !V.on) return; at++; V.pos = at; tell(); speak(); }; u.onerror = e => { if (mine === token && V.on && !/interrupt|cancel/.test(e.error || '')) V.stop(); };
    synth.speak(u);
  };
  V.say = text => { if (!V.canSpeak()) return false; V.stop(); token++; lines = String(text).replace(/[*_#`]/g, '').replace(/\s+/g, ' ').match(/[^.!?:;]+[.!?:;]*/g) || []; at = 0; V.kind = 'voice'; V.on = true; V.pos = 0; V.len = lines.length; tell(); speak(); return true; };
  V.play = async (id, i, whole) => {
    V.stop(); V.id = id; V.i = i || 0; V.whole = !!whole;
    if (F.meta.cues[id]) { V.kind = 'file'; return startFile(); }
    const ch = await F.chapter(id), parts = whole ? ch.bites.slice(V.i) : [ch.bites[V.i]]; V.say(parts.map(b => [b.t + '.', ...F.aloud(b), b.a ? 'Think of it this way. ' + b.a : ''].join(' ')).join(' '));
  };
  V.pause = () => { if (V.kind === 'file') { V.on = false; el.pause(); } else if (synth) { token++; V.on = false; synth.cancel(); } tell(); };
  V.resume = () => { if (V.kind === 'file') { V.on = true; el.playbackRate = V.rate(); el.play().catch(() => { V.on = false; tell(); }); } else { token++; V.on = true; speak(); } tell(); };
  V.toggle = () => V.on ? V.pause() : V.resume();
  V.stop = () => { token++; const was = V.on; V.on = false; V.loading = false; try { el.pause(); } catch (e) { /* idle */ } if (synth && V.kind === 'voice') synth.cancel(); if (was) tell(); };
  V.back = s => { if (V.kind === 'file') el.currentTime = Math.max(V.whole ? 0 : span()[0], el.currentTime - s); else { at = Math.max(0, at - 2); token++; synth.cancel(); V.on = true; speak(); } };
  V.setRate = r => { F.me().rate = r; F.save('me'); el.playbackRate = r; if (V.kind === 'voice' && V.on) { token++; synth.cancel(); speak(); } tell(); };

  // The dark strip with play, back, speed. Used in lessons and on chapter pages.
  V.bar = (id, i, whole) => {
    const line = F.h('i'), label = F.h('div.grow'), icon = F.h('button.round', { type: 'button' }), rate = F.h('button.rate', { type: 'button', 'aria-label': 'Reading speed', onclick: () => { const r = [.8, 1, 1.25, 1.5]; V.setRate(r[(r.indexOf(V.rate()) + 1) % r.length] || 1); } });
    const words = F.h('span'); label.append(words, F.h('div.line', line)); const mine = () => V.id === id && (whole || V.i === i) && V.whole === !!whole; let begun = false;
    icon.onclick = () => { if (begun && mine()) V.toggle(); else { begun = true; V.play(id, i, whole); } };
    const draw = () => { const m = mine() && begun; icon.replaceChildren(F.icon(m && V.on ? 'pause' : 'go')); icon.setAttribute('aria-label', m && V.on ? 'Pause' : 'Play'); rate.textContent = V.rate() + '×'; line.style.width = m ? F.clamp(V.pos / V.len * 100, 0, 100) + '%' : '0%'; words.textContent = m && V.loading ? 'Getting the audio…' : m && V.kind === 'file' ? F.clock(V.pos) + ' of ' + F.clock(V.len) : whole ? 'Listen to the chapter' : 'Listen to this part'; };
    draw(); const off = F.on('voice', draw), bar = F.h('div.player', icon, label, F.h('button.round', { type: 'button', 'aria-label': 'Go back 10 seconds', onclick: () => { if (begun && mine()) V.back(10); } }, F.icon('redo')), rate); bar.start = () => icon.onclick(); bar.off = off; return bar;
  };
}
