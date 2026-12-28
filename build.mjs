// node build.mjs : writes app/sw.js with the list of files and a version made from their contents, so phones swap to a new version all at once.
// Vercel runs this by itself every time something changes on GitHub.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const root = new URL('./app/', import.meta.url).pathname, files = [], hash = f => createHash('sha256').update(fs.readFileSync(root + f)).digest('hex');
(function walk(d) { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : files.push(path.relative(root, p)); } })(root);
const E = process.env, host = E.SITE_URL || E.VERCEL_PROJECT_PRODUCTION_URL; // your web address, given by the host while it builds
if (host) { const f = root + 'index.html', site = (/^https?:/.test(host) ? host : 'https://' + host).replace(/\/$/, ''); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/(property="og:image" content=")[^"]*/, `$1${site}/og.png`)); } // WhatsApp only shows the picture from a full address
const media = files.filter(f => /^(img|audio|lib\/(pdf|jszip)|fonts\/lexend-)/.test(f)), skip = /^(sw\.js|og\.png|favicon\.ico|icons\/(?:shot|go|mask|mono|touch)-.*|icons\/app-512\.png|icons\/logo-email\.png|.*LICENSES?\.txt)$/, shell = files.filter(f => !skip.test(f) && !media.includes(f));
const v = createHash('sha256').update(shell.map(f => f + hash(f)).join()).digest('hex').slice(0, 12), big = Object.fromEntries(media.map(f => [f, hash(f).slice(0, 8)]));
fs.writeFileSync(root + 'sw.js', `// Made by build.mjs. Keeps the app on the phone, so it opens with no network.
const V = 'femi-app-${v}', SHELL = ${JSON.stringify(['./', ...shell.filter(f => f !== 'index.html')])};
const BIG = ${JSON.stringify(big)}; // pictures, recordings and file readers: kept once they have been used, or when she saves them all
const MEDIA = 'femi-media', base = new URL('./', location).pathname, keyOf = p => new URL('./' + p + '?h=' + BIG[p], location).href;
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('femi-app-') && k !== V) await caches.delete(k);
  const m = await caches.open(MEDIA), good = new Set(Object.keys(BIG).map(keyOf)); for (const r of await m.keys()) if (!good.has(r.url)) await m.delete(r); await self.clients.claim();
})()));
// Players ask for a slice of a recording. A saved recording is whole, so the slice is cut here.
const slice = async (res, range) => { const b = await res.blob(), m = /bytes=(\\d*)-(\\d*)/.exec(range), a = m[1] ? +m[1] : Math.max(0, b.size - +m[2]), z = m[1] && m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1; return new Response(b.slice(a, z + 1, b.type), { status: 206, headers: { 'content-type': res.headers.get('content-type') || 'audio/mpeg', 'accept-ranges': 'bytes', 'content-range': 'bytes ' + a + '-' + z + '/' + b.size, 'content-length': String(z - a + 1) } }); };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname === base + 'share') { // a file sent to Femi from WhatsApp or another app, on Android
    e.respondWith((async () => { const f = await e.request.formData(), c = await caches.open('femi-shared'); for (const k of await c.keys()) await c.delete(k); let n = 0; for (const x of f.getAll('files')) if (x.size) await c.put('./shared-' + n++, new Response(x, { headers: { 'x-name': encodeURIComponent(x.name), 'content-type': x.type || 'application/octet-stream' } })); const t = ['title', 'text', 'url'].map(k => f.get(k)).filter(Boolean).join('\\n'); if (!n && t) await c.put('./shared-text', new Response(t)); return Response.redirect('./#shared', 303); })()); return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // her account never goes through here
  const p = decodeURIComponent(u.pathname.slice(base.length)), range = e.request.headers.get('range');
  if (BIG[p]) { e.respondWith((async () => { const c = await caches.open(MEDIA), had = await c.match(keyOf(p)); if (had) return range ? slice(had, range) : had; const r = await fetch(e.request); if (r.status === 200) { const copy = r.clone(); e.waitUntil(c.put(keyOf(p), copy).catch(() => {})); } return r; })()); return; }
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
`);
const kb = l => Math.round(l.reduce((n, f) => n + fs.statSync(root + f).size, 0) / 1024); console.log('version', v, '-', shell.length, 'files in the app,', kb(shell), 'KB -', media.length, 'kept when used,', kb(media), 'KB');
