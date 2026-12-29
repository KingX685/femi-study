'use strict';
// Opening her files: PDF, PowerPoint, Word, photos and text. Everything is read on this phone, page by page.
{
  const LIB = { pdf: ['lib/pdf-3.11.174.min.js'], zip: ['lib/jszip-3.10.1.min.js'] }, got = {};
  const script = url => new Promise((ok, no) => { const s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('library')); }; document.head.append(s); });
  F.lib = k => got[k] || (got[k] = (async () => {
    for (const url of LIB[k]) try { await script(url); if (k === 'pdf') { window.pdfjsLib.GlobalWorkerOptions.workerSrc = url.replace('.min.js', '.worker.min.js'); return window.pdfjsLib; } return window.JSZip; } catch (e) { /* try the next address */ }
    delete got[k]; throw new Error('offline');
  })());

  // ---- PDF. The file is read in slices, so a 500-page textbook does not fill the phone's memory.
  const open = new Map();
  F.pdf = async (id, blob) => {
    if (open.has(id)) return open.get(id); const L = await F.lib('pdf');
    class Slices extends L.PDFDataRangeTransport { requestDataRange(a, b) { blob.slice(a, b).arrayBuffer().then(x => this.onDataRange(a, new Uint8Array(x))); } abort() { /* nothing to stop */ } }
    const doc = await L.getDocument({ range: new Slices(blob.size, null), rangeChunkSize: 262144, disableAutoFetch: true, disableStream: true, isEvalSupported: false }).promise; open.set(id, doc); return doc;
  };
  const common = new Set('the of and to in is a are for or by with that it on from as be this which at an'.split(' '));
  const lines = tc => { let out = '', y = null; for (const it of tc.items) { if (it.str === undefined) continue; const ny = it.transform[5]; if (y !== null && Math.abs(ny - y) > 2 && !out.endsWith('\n')) out += '\n'; out += it.str; if (it.hasEOL) out += '\n'; y = ny; } return out.replace(/-\n(?=[a-z])/g, '').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim(); };
  const topLine = (c, v) => { const H = v[3] - v[1], up = c.items.filter(i => i.str && i.str.trim() && i.transform[5] - v[1] > H * .93); if (!up.length) return ''; const y = Math.max(...up.map(i => i.transform[5])); return up.filter(i => y - i.transform[5] < H * .012).sort((a, b) => a.transform[4] - b.transform[4]).map(i => i.str.trim()).join(' ').replace(/\s+/g, ' ').slice(0, 140); };
  F.pdfText = async (doc, n) => { const p = await doc.getPage(n), c = await p.getTextContent(), t = lines(c), top = topLine(c, p.view), w = t.split(/\s+/).filter(Boolean), good = w.filter(x => common.has(x.toLowerCase())).length; p.cleanup(); return { n, text: t, top, scan: w.length < 25 || (w.length > 60 && good / w.length < .06) }; };
  F.pdfImage = async (doc, n, side = 1500) => { const p = await doc.getPage(n), v0 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: side / Math.max(v0.width, v0.height) }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); await p.render({ canvasContext: c.getContext('2d'), viewport: v, background: '#fff' }).promise; const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); p.cleanup(); return { blob, w: c.width, h: c.height }; };
  F.pdfHasPic = async (doc, n) => { try { const L = await F.lib('pdf'), p = await doc.getPage(n), o = await p.getOperatorList(), hit = o.fnArray.filter(f => f === L.OPS.paintImageXObject || f === L.OPS.paintInlineImageXObject).length, art = o.fnArray.filter(f => f === L.OPS.constructPath).length; p.cleanup(); return hit > 0 || art > 60; } catch (e) { return false; } };
  F.pdfChapters = async doc => {
    try {
      const out = await doc.getOutline(); if (!out || !out.length) return []; const where = async d => { const x = typeof d === 'string' ? await doc.getDestination(d) : d; return x ? (typeof x[0] === 'object' ? await doc.getPageIndex(x[0]) : x[0]) + 1 : null; };
      let items = out; if (items.length < 4 && items.some(i => i.items && i.items.length > 3)) items = items.flatMap(i => i.items && i.items.length ? i.items : [i]); const list = []; for (const i of items.slice(0, 120)) { const p = await where(i.dest).catch(() => null); if (p) list.push({ title: String(i.title || '').replace(/\s+/g, ' ').trim().slice(0, 90), a: p }); }
      list.sort((x, y) => x.a - y.a); return list.map((x, i) => ({ title: x.title, a: x.a, b: Math.max(x.a, (list[i + 1] ? list[i + 1].a : doc.numPages + 1) - 1) }));
    } catch (e) { return []; }
  };

  // ---- PowerPoint and Word files are zipped XML
  const xml = async (z, p) => { const f = z.file(p); return f ? new DOMParser().parseFromString(await f.async('string'), 'text/xml') : null; };
  const all = (n, tag) => [...n.getElementsByTagName(tag)];
  const rels = async (z, p) => { const x = await xml(z, p), m = {}; if (x) for (const r of all(x, 'Relationship')) m[r.getAttribute('Id')] = r.getAttribute('Target'); return m; };
  const mime = p => ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' }[(p.split('.').pop() || '').toLowerCase()]);
  F.readPptx = async (blob, tick) => {
    const z = await (await F.lib('zip')).loadAsync(blob), pr = await rels(z, 'ppt/_rels/presentation.xml.rels'), px = await xml(z, 'ppt/presentation.xml'); let list = px ? all(px, 'p:sldId').map(s => pr[s.getAttribute('r:id')]).filter(Boolean).map(t => 'ppt/' + t.replace(/^\/?(ppt\/)?/, '')) : []; if (!list.length) list = Object.keys(z.files).filter(f => /^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0]);
    const pages = [], seen = {}; for (let i = 0; i < list.length; i++) {
      const x = await xml(z, list[i]); if (!x) continue; const r = await rels(z, list[i].replace('slides/', 'slides/_rels/') + '.rels'), para = n => all(n, 'a:p').map(p => all(p, 'a:t').map(t => t.textContent).join('')).map(s => s.trim()).filter(Boolean); let title = ''; const text = []; for (const sp of all(x, 'p:sp')) { const ph = all(sp, 'p:ph')[0], ps = para(sp); if (ph && /title/i.test(ph.getAttribute('type') || '') && !title) title = ps.join(' '); else text.push(...ps); } for (const row of all(x, 'a:tr')) text.push(all(row, 'a:tc').map(c => para(c).join(' ')).join(' | '));
      const note = Object.values(r).find(t => /notesSlide/.test(t)); if (note) { const nx = await xml(z, 'ppt/' + note.replace(/^\.\.\//, '')); if (nx) { const n = para(nx).filter(s => !/^\d+$/.test(s)).join(' '); if (n.length > 20) text.push('Speaker notes: ' + n); } }
      const pics = Object.values(r).filter(t => /media\//.test(t) && mime(t)).map(t => 'ppt/' + t.replace(/^\.\.\//, '')); for (const p of new Set(pics)) seen[p] = (seen[p] || 0) + 1; pages.push({ n: i + 1, text: (title ? title + '\n' : '') + text.join('\n'), pics }); if (tick) tick(i + 1, list.length);
    }
    for (const p of pages) { let best = null; for (const f of new Set(p.pics)) { if (seen[f] > Math.max(2, pages.length * .4) || !z.file(f)) continue; const b = await z.file(f).async('uint8array'); if (b.length > 9000 && (!best || b.length > best.length)) { best = b; best.type = mime(f); } } if (best) try { p.img = (await F.shrink(new Blob([best], { type: best.type }), 1200, .82)).blob; } catch (e) { /* not a usable picture */ } delete p.pics; p.scan = !!p.img && p.text.split(/\s+/).length < 12; }
    return pages.filter(p => p.text || p.img);
  };
  F.readDocx = async blob => {
    const z = await (await F.lib('zip')).loadAsync(blob), x = await xml(z, 'word/document.xml'), r = await rels(z, 'word/_rels/document.xml.rels'); if (!x) throw new Error('empty'); const out = [], body = all(x, 'w:body')[0];
    const text = p => all(p, 'w:t').map(t => t.textContent).join(''); for (const n of [...body.children]) { if (n.tagName === 'w:tbl') for (const row of all(n, 'w:tr')) out.push({ t: all(row, 'w:tc').map(c => all(c, 'w:p').map(text).join(' ')).join(' | ') }); else if (n.tagName === 'w:p') { const s = all(n, 'w:pStyle')[0], t = text(n).trim(), b = all(n, 'a:blip')[0], f = b && r[b.getAttribute('r:embed')]; if (t || (f && mime(f))) out.push({ t, h: s && /head|title/i.test(s.getAttribute('w:val') || ''), f: f && mime(f) ? 'word/' + f.replace(/^\/?(word\/)?/, '') : null }); } }
    const pages = F.pagesOf(out); for (const p of pages) if (p.f && z.file(p.f)) { try { p.img = (await F.shrink(new Blob([await z.file(p.f).async('uint8array')], { type: mime(p.f) }), 1200, .82)).blob; } catch (e) { /* skip */ } delete p.f; } return pages;
  };
  // Word files and pasted text have no fixed pages, so they are cut into sections of about 330 words, at headings when possible.
  F.pagesOf = paras => { const pages = []; let cur = { n: 1, text: '', w: 0 }; for (const p of paras) { const w = p.t.split(/\s+/).filter(Boolean).length; if (cur.w > 330 || (p.h && cur.w > 140)) { pages.push(cur); cur = { n: pages.length + 1, text: '', w: 0 }; } cur.text += (cur.text ? '\n' : '') + p.t; cur.w += w; if (p.f && !cur.f) cur.f = p.f; } if (cur.text || cur.f) pages.push(cur); return pages; };
  F.readText = t => { const rows = String(t).replace(/\r/g, '').split(/\n+/).map(s => s.trim()).filter(Boolean), paras = []; for (const r of rows) { const w = r.split(/\s+/); if (w.length > 260) for (const s of r.match(/[^.!?]+[.!?]*\s*/g) || [r]) { const l = paras[paras.length - 1]; if (l && l.j && l.t.split(/\s+/).length < 90) l.t += s; else paras.push({ t: s, j: 1 }); } else paras.push({ t: r, h: w.length <= 9 && /^[A-Z0-9]/.test(r) && !/[.,;]$/.test(r) }); } return F.pagesOf(paras); };

  // ---- cut a set of pages into lessons of a size she can finish in one sitting
  // Lines that repeat at the top or bottom of many pages are running headers, not headings.
  const plain = s => s.toLowerCase().replace(/[^a-z]+/g, '').slice(0, 24);
  const alike = (a, b) => { if (Math.abs(a.length - b.length) > 1 || a.length < 5) return a === b; let same = 0; for (let i = 0; i < a.length; i++) if (a[i] === b[i]) same++; return same / a.length > .74; };      // scanned books misread a letter here and there
  const runners = pages => { const seen = pages.map(p => [...new Set(p.text.split('\n').slice(0, 3).concat(p.text.split('\n').slice(-2)).map(plain).filter(Boolean))]), out = new Set(); for (const k of new Set(seen.flat())) if (pages.length > 3 && seen.filter(s => s.some(x => alike(x, k))).length >= Math.max(3, pages.length * .25)) out.add(k); return out; };
  const followed = (t, s) => { const i = t.indexOf(s), next = t.slice(i + s.length).split('\n').map(x => x.trim()).filter(Boolean)[0] || ''; return i >= 0 && next.split(/\s+/).length >= 6; };
  const headLike = (t, skip, book) => { for (const s of (t || '').slice(0, 900).replace(/([a-z])-\n([a-z])/g, '$1$2').split('\n').map(x => x.trim().replace(/^(table|fig(ure)?s?|box)\.?\s*\d+[.\d]*[a-z]?\s*[:.\-–]?\s*/i, '')).filter(x => x.length > 3 && !/^\W*\d+\W*$/.test(x)).slice(0, 4)) { if (skip && (skip.has(plain(s)) || /^(chapter|part|section|unit|page)\b|^\d+\s+(chapter|part|section)\b/i.test(s) && s.split(/\s+/).length > 1 && /\d/.test(s))) continue; const w = s.split(/\s+/), big = w.filter(x => x.length > 3), caps = big.length && big.every(x => /^[A-Z(]/.test(x)); return w.length <= 9 && s.length < 64 && (caps || (w.length >= 2 && w.length <= 7 && /^[A-Z]/.test(s) && !/\b(is|are|was|were|has|have|the)\b/i.test(s))) && !/[.;,:]$/.test(s) && !/\d\)/.test(s) && (!book || followed(t, s)) ? s : ''; } return ''; };
  // Textbooks print the chapter name along the top of every other page. That gives each page its chapter, and a new chapter starts a new lesson.
  const topic = s => { const t = s.replace(/^[\W\d]+/, '').replace(/^(chapter|unit|module|part|section)\b[\s.]*[\divxl]*\b[\s:.\-–]*/i, '').replace(/[\W\d]+$/, '').trim(); return t === t.toUpperCase() && (t.length > 4 || /^(arm|leg|eye|ear|hip|jaw|rib|gut|back|hand|foot|knee|neck|head|skin|nose|lung|bone)$/i.test(t)) ? t[0] + t.slice(1).toLowerCase() : t; };
  // Scans misread a letter here and there, so every page votes on each letter of the chapter name.
  const named = g => { const n = {}; for (const t of g.t) n[t.length] = (n[t.length] || 0) + 1; const len = +Object.keys(n).sort((a, b) => n[b] - n[a] || b - a)[0], L = g.t.filter(t => t.length === len); return [...L[0]].map((c, i) => { const v = {}; for (const t of L) v[t[i]] = (v[t[i]] || 0) + 1; return Object.keys(v).sort((a, b) => v[b] - v[a])[0]; }).join(''); };
  const chapters = (pages, name) => {
    const gs = [], at = pages.map(p => { const t = topic(p.top || ''), k = plain(t); if (k.length < 3) return null; let g = gs.find(g => alike(g.k, k)); if (!g) gs.push(g = { k, n: 0, t: [], side: [0, 0], ch: 0 }); g.n++; g.t.push(t); g.side[p.n % 2]++; if (/^[\W\d]*chapter\b/i.test(p.top)) g.ch = 1; return g; });
    const real = gs.filter(g => g.n > 1 || g.ch); if (real.length < 2 && !real.some(g => g.ch)) return pages.map(() => null);
    const sides = [0, 1].map(o => real.filter(g => g.side[o] >= g.side[1 - o])), score = L => L.length * 10 + (L.some(g => g.ch) ? 6 : 0) + (L.length && !String(name || '').toLowerCase().includes(named(L[0]).toLowerCase()) ? 3 : 0) + (L.length ? Math.min(2, L[0].k.length / 12) : 0), pick = score(sides[0]) >= score(sides[1]) ? sides[0] : sides[1];
    const out = at.map(g => pick.includes(g) ? g : null), known = out.map((g, i) => g ? i : -1).filter(i => i >= 0); if (!known.length) return out;
    for (let k = 0; k <= known.length; k++) { const a = k ? known[k - 1] : -1, b = k < known.length ? known[k] : pages.length; let start = b; if (b < pages.length && a >= 0 && out[a] !== out[b]) for (let i = b - 1; i > a; i--) if (!pages[i].top) { start = i; break; } if (a < 0) start = 0; for (let i = a + 1; i < b; i++) out[i] = b === pages.length ? (!pages[i].top && /\bchapter\s*\d/i.test(pages[i].text.slice(0, 160)) ? null : i > a + 1 && !out[i - 1] ? null : out[a]) : i >= start ? out[b] : out[a]; }
    return out;
  };
  F.split = (pages, name) => {
    const parts = [], skip = runners(pages), chap = chapters(pages, name), chapOf = new Map(pages.map((p, i) => [p, chap[i]])), book = pages.length > 5 && F.sum(pages.map(p => p.text.split(/\s+/).length)) / pages.length > 220; let cur = []; const words = p => p.text.split(/\s+/).filter(Boolean).length, sum = () => F.sum(cur.map(words)), scans = () => cur.filter(p => p.scan).length, maxPics = F.clamp(F.ai.images || 4, 1, 4), close = () => { if (cur.length) parts.push(cur); cur = []; };
    // Inside a chapter the pages are shared out evenly, so no lesson is a tiny leftover.
    const all = new Map(), done = new Map(), slot = new Map(); pages.forEach((p, i) => { const g = chap[i]; if (g) all.set(g, (all.get(g) || 0) + words(p)); });
    pages.forEach((p, i) => { const g = chap[i]; if (!g) return; const W = all.get(g), n = Math.max(1, Math.ceil(W / 1250)), before = done.get(g) || 0, w = words(p); slot.set(p, W ? Math.min(n - 1, Math.floor((before + w / 2) / (W / n))) : 0); done.set(g, before + w); });
    for (const p of pages) { const w = sum(), g = chapOf.get(p), head = !g && headLike(p.text, skip, book); if (cur.length && ((g && chapOf.get(cur[0]) === g ? slot.get(p) !== slot.get(cur[cur.length - 1]) : w + words(p) > 1400) || (w > 250 && g !== chapOf.get(cur[cur.length - 1])) || cur.length >= 16 || scans() + (p.scan ? 1 : 0) > maxPics || (w > 700 && head))) close(); cur.push(p); } close();
    if (parts.length > 1) { const l = parts[parts.length - 1], k = parts[parts.length - 2]; const lw = F.sum(l.map(words)); if (lw < 260 && chapOf.get(l[0]) === chapOf.get(k[0]) && l.filter(p => p.scan).length <= 1 && F.sum(k.map(words)) + lw < 1700 && k.filter(p => p.scan).length + l.filter(p => p.scan).length <= maxPics) { k.push(...l); parts.pop(); } }
    const tidy = t => t ? (t === t.toUpperCase() && t.length > 6 ? t[0] + t.slice(1).toLowerCase() : t).replace(/^\d+[.)]?\s*/, '') : '', main = ps => { const c = new Map(); for (const p of ps) { const g = chapOf.get(p); if (g) c.set(g, (c.get(g) || 0) + 1); } return [...c].sort((a, b) => b[1] - a[1]).map(x => x[0])[0]; }, of = parts.map(main);
    return parts.map((ps, i) => { const g = of[i], same = g ? of.filter(x => x === g).length : 0, t = g ? named(g).slice(0, 80) + (same > 1 ? ', part ' + of.slice(0, i + 1).filter(x => x === g).length : '') : tidy(ps.slice(0, 2).map(p => headLike(p.text, skip, book)).find(Boolean)); return { a: ps[0].n, b: ps[ps.length - 1].n, title: t, words: F.sum(ps.map(words)), scans: ps.filter(p => p.scan).length }; });
  };
}
