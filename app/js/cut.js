'use strict';
// Cuts a long lecture recording into short pieces, without changing the sound, so each piece can be sent and turned into words.
// Handles what phones record: MP3, M4A, WhatsApp voice notes (Ogg), WebM, AAC and WAV, plus the sound inside MP4 videos.
{
  const MAX = 6e6, LONG = 1200, WHOLE = 15e6;             // bytes and seconds in one piece, and the biggest file that can go in one go
  const read = (b, a, z) => b.slice(a, Math.min(z, b.size)).arrayBuffer().then(x => new Uint8Array(x)), name4 = (u, a, n = 4) => String.fromCharCode(...u.subarray(a, a + n)), bad = c => Object.assign(new Error(c), { code: c });
  const u16 = (u, a) => u[a] << 8 | u[a + 1], u32 = (u, a) => (u[a] * 16777216) + (u[a + 1] << 16 | u[a + 2] << 8 | u[a + 3]), u64 = (u, a) => u32(u, a) * 4294967296 + u32(u, a + 4), l32 = (u, a) => (u[a] | u[a + 1] << 8 | u[a + 2] << 16) + u[a + 3] * 16777216;

  // ---- formats made of one small frame after another
  const RATES = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] }, HZ = [[11025, 12000, 8000], null, [22050, 24000, 16000], [44100, 48000, 32000]], AHZ = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
  const mp3 = (u, i) => { if (u[i] !== 255 || (u[i + 1] & 0xE0) !== 0xE0) return null; const v = u[i + 1] >> 3 & 3, b = u[i + 2] >> 4, s = u[i + 2] >> 2 & 3; if (v === 1 || (u[i + 1] >> 1 & 3) !== 1 || !b || b === 15 || s === 3) return null; const one = v === 3, hz = HZ[v][s]; return { len: Math.floor((one ? 144 : 72) * RATES[one ? 1 : 2][b] * 1000 / hz) + (u[i + 2] >> 1 & 1), secs: (one ? 1152 : 576) / hz }; };
  const aac = (u, i) => { if (u[i] !== 255 || (u[i + 1] & 0xF6) !== 0xF0) return null; const hz = AHZ[u[i + 2] >> 2 & 15]; return hz ? { len: (u[i + 3] & 3) << 11 | u[i + 4] << 3 | u[i + 5] >> 5, secs: 1024 / hz } : null; };
  const frames = async (blob, start, one, type) => {
    const cuts = [start]; let pos = start, base = 0, buf = new Uint8Array(0), secs = 0, part = 0, n = 0, junk = 0;
    while (pos < blob.size - 7) {
      if (pos < base || pos - base + 8 > buf.length) { base = pos; buf = await read(blob, pos, pos + 1048576); } const f = one(buf, pos - base);
      if (!f || f.len < 8) { pos++; if (++junk > 200000 && n < 20) return null; continue; }
      if (part >= LONG || pos + f.len - cuts[cuts.length - 1] > MAX) { cuts.push(pos); part = 0; } pos += f.len; secs += f.secs; part += f.secs; n++;
    }
    return n < 20 ? null : { type, secs, n: cuts.length, get: async i => blob.slice(cuts[i], cuts[i + 1] || blob.size, type) };
  };

  // ---- M4A, and the sound track of an MP4 video. Each frame gets a small header, which makes a plain AAC file.
  const boxes = (u, a, z) => { const out = []; while (a + 8 <= z) { let n = u32(u, a), h = 8; if (n === 1) { n = u64(u, a + 8); h = 16; } if (!n) n = z - a; if (n < h) break; out.push({ t: name4(u, a + 4), a: a + h, z: Math.min(z, a + n) }); a += n; } return out; };
  const inside = (u, b, path) => { for (const t of path.split('.')) { b = b && boxes(u, b.a, b.z).find(x => x.t === t); } return b; };
  const mp4 = async blob => {
    let pos = 0, moov = null; while (pos < blob.size - 8) { const u = await read(blob, pos, pos + 16); let n = u32(u, 0); if (n === 1) n = u64(u, 8); if (!n) n = blob.size - pos; if (n < 8) return null; if (name4(u, 4) === 'moov') { if (n > 60e6) return null; moov = await read(blob, pos, pos + n); break; } pos += n; }
    if (!moov) return null; const u = moov, trak = boxes(u, 8, u.length).filter(b => b.t === 'trak').find(b => { const h = inside(u, b, 'mdia.hdlr'); return h && name4(u, h.a + 8) === 'soun'; }); if (!trak) return null;
    const stbl = inside(u, trak, 'mdia.minf.stbl'), md = inside(u, trak, 'mdia.mdhd'), box = {}; if (!stbl || !md) return null; for (const b of boxes(u, stbl.a, stbl.z)) box[b.t] = b; const { stsd, stsz, stsc } = box, co = box.stco || box.co64; if (!stsd || !stsz || !stsc || !co) return null;
    const fmt = name4(u, stsd.a + 12); if (/samr|sawb/.test(fmt)) throw bad('sound_old'); if (fmt !== 'mp4a') return null;
    let e = -1; for (let i = stsd.a + 16; i < stsd.z - 4; i++) if (name4(u, i) === 'esds') { e = i + 8; break; } if (e < 0) return null;       // the settings of the sound
    const tag = () => { const t = u[e++]; let n = 0, b; do { b = u[e++]; n = n << 7 | b & 127; } while (b & 128); return t; }; if (tag() === 3) { e += 2; const f = u[e++]; if (f & 128) e += 2; if (f & 64) e += u[e] + 1; if (f & 32) e += 2; if (tag() !== 4) return null; } e += 13; if (tag() !== 5) return null;
    const kind = u[e] >> 3, hz = (u[e] & 7) << 1 | u[e + 1] >> 7, ch = u[e + 1] >> 3 & 15; if (![1, 2, 3, 4, 5, 29].includes(kind) || hz > 12 || !ch || ch > 7) return null; const prof = (kind > 4 ? 2 : kind) - 1;
    const v1 = u[md.a] === 1, scale = u32(u, md.a + (v1 ? 20 : 12)), dur = v1 ? u64(u, md.a + 24) : u32(u, md.a + 16), same = u32(u, stsz.a + 4), count = u32(u, stsz.a + 8), secs = dur / scale; if (!count || !(secs > 0)) return null; const each = secs / count, size = i => same || u32(u, stsz.a + 12 + i * 4);
    const nc = u32(u, co.a + 4), at = c => box.stco ? u32(u, co.a + 8 + c * 4) : u64(u, co.a + 8 + c * 8), ns = u32(u, stsc.a + 4), per = []; for (let i = 0; i < ns; i++) per.push([u32(u, stsc.a + 8 + i * 12) - 1, u32(u, stsc.a + 12 + i * 12)]);
    const parts = [[]]; let s = 0, k = 0, big = 0, time = 0; for (let c = 0; c < nc && s < count; c++) { while (k + 1 < ns && per[k + 1][0] <= c) k++; let o = at(c); for (let j = 0; j < per[k][1] && s < count; j++, s++) { const n = size(s); if (big + n + 7 > MAX || time >= LONG) { parts.push([]); big = time = 0; } parts[parts.length - 1].push(o, n); o += n; big += n + 7; time += each; } }
    const get = async i => {
      const p = parts[i], out = new Uint8Array(p.reduce((t, n, j) => j % 2 ? t + n + 7 : t, 0)); let w = 0;
      for (let j = 0; j < p.length;) { let z = j, end = p[j] + p[j + 1]; while (z + 2 < p.length && p[z + 2] >= end - p[z + 1] && p[z + 2] - end < 65536 && p[z + 2] >= p[j] && p[z + 2] + p[z + 3] - p[j] < 4e6) { z += 2; end = Math.max(end, p[z] + p[z + 1]); } const b = await read(blob, p[j], end), from = p[j]; for (; j <= z; j += 2) { const n = p[j + 1], f = n + 7; out.set([255, 0xF1, prof << 6 | hz << 2 | ch >> 2, (ch & 3) << 6 | f >> 11, f >> 3 & 255, (f & 7) << 5 | 31, 0xFC], w); out.set(b.subarray(p[j] - from, p[j] - from + n), w + 7); w += f; } }
      return new Blob([out], { type: 'audio/aac' });
    };
    return { type: 'audio/aac', secs, n: parts.length, get };
  };

  // ---- Ogg: WhatsApp voice notes and some recorders. Every piece gets the opening pages, and its clock starts from zero.
  const CRC = new Uint32Array(256).map((_, i) => { let r = i << 24; for (let k = 0; k < 8; k++) r = r & 0x80000000 ? r << 1 ^ 0x04c11db7 : r << 1; return r >>> 0; });
  const ogg = async blob => {
    const pages = []; let pos = 0, base = 0, buf = new Uint8Array(0), rate = 48000, heads = 0;
    while (pos < blob.size - 27) {
      if (pos - base + 65400 > buf.length && base + buf.length < blob.size) { base = pos; buf = await read(blob, pos, pos + 2097152); } const i = pos - base; if (name4(buf, i) !== 'OggS') { pos++; if (!pages.length && pos > 4096) return null; continue; }
      const seg = buf[i + 26]; let n = 27 + seg; for (let k = 0; k < seg; k++) n += buf[i + 27 + k]; const g = l32(buf, i + 6) + l32(buf, i + 10) * 4294967296, none = g > 9e18; if (!pages.length && buf[i + 27 + seg] === 1 && name4(buf, i + 28 + seg, 6) === 'vorbis') rate = l32(buf, i + 27 + seg + 12) || 48000;
      pages.push([pos, n, none ? -1 : g]); if (!heads && !none && g > 0) heads = pages.length - 1; pos += n;
    }
    if (!heads) return null; const cuts = [heads]; let since = 0, big = 0, now = 0; for (let k = heads; k < pages.length; k++) { const [, n, g] = pages[k]; if (k > cuts[cuts.length - 1] && (big + n > MAX || (now - since) / rate >= LONG)) { cuts.push(k); since = now; big = 0; } big += n; if (g >= 0) now = g; }
    const get = async i => {
      const a = cuts[i], z = cuts[i + 1] || pages.length, zero = i ? pages.slice(0, a).reduce((m, p) => p[2] > 0 ? p[2] : m, 0) : 0, from = pages[a][0], last = pages[z - 1], h = await read(blob, 0, pages[heads][0]), b = await read(blob, from, last[0] + last[1]); let q = heads;
      if (i) for (let k = a; k < z; k++) { const [at, n, g] = pages[k], o = at - from, d = new DataView(b.buffer, b.byteOffset + o, n); if (g >= 0) { const t = Math.max(0, g - zero); d.setUint32(6, t % 4294967296, true); d.setUint32(10, Math.floor(t / 4294967296), true); } d.setUint32(18, q++, true); d.setUint32(22, 0, true); let c = 0; for (let j = 0; j < n; j++) c = (c << 8 ^ CRC[(c >>> 24) ^ b[o + j]]) >>> 0; d.setUint32(22, c, true); }
      return new Blob([h, b], { type: 'audio/ogg' });
    };
    return { type: 'audio/ogg', secs: now / rate, n: cuts.length, get };
  };

  // ---- WebM: recorded in a browser. It is already in clusters of a few seconds.
  const webm = async blob => {
    const at = []; let prev = null; for (let pos = 0; pos < blob.size; pos += 4194304 - 32) { const u = await read(blob, pos, pos + 4194304); for (let i = u.indexOf(0x1F); i >= 0 && i < u.length - 24; i = u.indexOf(0x1F, i + 1)) if (u[i + 1] === 0x43 && u[i + 2] === 0xB6 && u[i + 3] === 0x75) { const j = i + 4 + Math.clz32(u[i + 4]) - 23; if (u[j] === 0xE7) { let t = 0; const n = u[j + 1] & 127; for (let k = 0; k < n; k++) t = t * 256 + u[j + 2 + k]; if (pos + i !== prev) at.push([prev = pos + i, t / 1000]); } } }
    if (!at.length) return null; const cuts = [0]; for (let k = 1; k < at.length; k++) { const c = at[cuts[cuts.length - 1]]; if ((k + 1 < at.length ? at[k + 1][0] : blob.size) - c[0] > MAX || at[k][1] - c[1] >= LONG) cuts.push(k); }
    return { type: 'audio/webm', secs: at[at.length - 1][1], n: cuts.length, get: async i => new Blob([blob.slice(0, at[0][0]), blob.slice(at[cuts[i]][0], cuts[i + 1] ? at[cuts[i + 1]][0] : blob.size)], { type: 'audio/webm' }) };
  };

  // ---- WAV is huge, so it is made smaller on the phone first: one channel, 16,000 samples a second, which is plenty for speech.
  const wav = async blob => {
    const u = await read(blob, 0, 65536); let p = 12, f = null, d = null; while (p < u.length - 8) { const t = name4(u, p), n = l32(u, p + 4); if (t === 'fmt ') f = p + 8; if (t === 'data') { d = p + 8; break; } p += 8 + n + (n & 1); }
    if (!f || !d) return null; const kind = u[f] | u[f + 1] << 8, ch = u[f + 2], hz = l32(u, f + 4), bits = u[f + 14]; if (![1, 65534].includes(kind) || bits !== 16 || !ch) return null; const step = ch * 2, len = blob.size - d, secs = len / step / hz, out = Math.min(16000, hz), per = Math.min(LONG, Math.floor(MAX / 2 / out));
    const get = async i => {
      const from = Math.floor(i * per * hz) * step, b = await read(blob, d + from, d + from + Math.floor(per * hz) * step), v = new DataView(b.buffer), total = Math.floor(b.length / step), k = hz / out, n = Math.floor(total / k), w = new DataView(new ArrayBuffer(44 + n * 2)), str = (a, s) => { for (let j = 0; j < s.length; j++) w.setUint8(a + j, s.charCodeAt(j)); };
      str(0, 'RIFF'); w.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, out, true); w.setUint32(28, out * 2, true); w.setUint16(32, 2, true); w.setUint16(34, 16, true); str(36, 'data'); w.setUint32(40, n * 2, true);
      for (let j = 0; j < n; j++) { const a = Math.floor(j * k), z = Math.max(a + 1, Math.min(total, Math.floor((j + 1) * k))); let t = 0; for (let q = a; q < z; q++) for (let c = 0; c < ch; c++) t += v.getInt16(q * step + c * 2, true); w.setInt16(44 + j * 2, t / ((z - a) * ch), true); } return new Blob([w.buffer], { type: 'audio/wav' });
    };
    return { type: 'audio/wav', secs, n: Math.max(1, Math.ceil(secs / per)), get };
  };

  // Gives { type, secs, n, get(i) }, where get(i) is piece number i.
  F.cutSound = async (blob, name = '') => {
    const u = await read(blob, 0, 64); if (u.length < 32) throw bad('sound_bad'); if (name4(u, 0, 5) === '#!AMR') throw bad('sound_old'); let r = null;
    if (name4(u, 0, 3) === 'ID3') { const skip = 10 + (u[6] << 21 | u[7] << 14 | u[8] << 7 | u[9]); r = await frames(blob, skip, mp3, 'audio/mp3') || await frames(blob, skip, aac, 'audio/aac'); }
    else if (name4(u, 0) === 'OggS') r = await ogg(blob); else if (name4(u, 4) === 'ftyp') r = await mp4(blob); else if (name4(u, 0) === 'RIFF') r = await wav(blob); else if (u[0] === 0x1A && u[1] === 0x45) r = await webm(blob); else if (aac(u, 0)) r = await frames(blob, 0, aac, 'audio/aac'); else r = await frames(blob, 0, mp3, 'audio/mp3');
    if (r) return r; if (blob.size > WHOLE) throw bad('sound_big'); const ext = (name.split('.').pop() || '').toLowerCase(), t = name4(u, 0) === 'fLaC' ? 'flac' : name4(u, 4) === 'ftyp' ? 'm4a' : { mp3: 'mp3', m4a: 'm4a', ogg: 'ogg', opus: 'ogg', wav: 'wav', aac: 'aac', webm: 'webm' }[ext]; if (!t) throw bad('sound_bad'); return { type: 'audio/' + t, secs: 0, n: 1, get: async () => blob };
  };
}
