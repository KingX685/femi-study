// Femi's brain. It writes lessons from her notes, marks her answers, chats, and turns lecture recordings into words.
// It runs on Supabase, so the key never sits in the app.
// Secret it needs: GEMINI_API_KEY, free from aistudio.google.com/apikey.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

// Google gives every free model its own daily allowance. When one is used up, the next one takes over. Best first.
const BEST = ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.6-flash'], QUICK = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const NEWEST = ['gemini-flash-latest', 'gemini-flash-lite-latest']; // these names always point to the newest one, for the day the others are retired
const EARS = ['gemini-transcribe-1', 'gemini-3.5-transcribe'];
const EACH = { ask: 160, hear: 80 }, ALL = { ask: 1000, hear: 290 }; // requests a day: for one person, and for everyone together

const env = (k: string) => Deno.env.get(k) ?? '';
const key = (many: string, one: string) => { try { return JSON.parse(env(many)).default || env(one); } catch { return env(one); } };
const admin = createClient(env('SUPABASE_URL'), key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false, autoRefreshToken: false } });
const G = (env('GEMINI_URL') || 'https://generativelanguage.googleapis.com') + '/v1beta', brain = () => env('GEMINI_API_KEY').trim();
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info, x-supabase-api-version', 'access-control-max-age': '86400' };
const say = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });
const may = async (what: string, most: number) => { const { data, error } = await admin.rpc('femi_allow', { what, most, secs: 86400 }); if (error) throw error; return data === true; };
const giveBack = (what: string) => admin.rpc('femi_giveback', { what });

type Part = { text?: string; inlineData?: { mimeType: string; data: string } };
type Turn = { role: string; parts: Part[] };
const resting = new Map<string, number>(); // models that have used up today's free allowance, and when to try them again

// What Google said when it refused, in one word the app understands.
function reason(status: number, body: string): { why: string; wait?: number } {
  if (status === 429) { const s = /"retryDelay"\s*:\s*"(\d+)/.exec(body); return { why: /PerDay/i.test(body) ? 'used_up' : 'busy', wait: s ? +s[1] : 30 }; }
  if (status === 401 || status === 403 || /API_KEY_INVALID|API key not valid|API key expired/i.test(body)) return { why: 'bad_key' };
  if (/location is not supported/i.test(body)) return { why: 'bad_place' };
  if (status === 404) return { why: 'gone' };
  if (status === 400) return { why: 'bad_request' };
  return { why: 'busy' };
}

/* ---------- asking ---------- */
function clean(turns: unknown): Turn[] | null { // only the shapes we send, and nothing huge
  if (!Array.isArray(turns) || !turns.length || turns.length > 40) return null; const out: Turn[] = []; let chars = 0, pics = 0;
  for (const t of turns) {
    const role = t?.role === 'model' ? 'model' : 'user', parts: Part[] = []; if (!Array.isArray(t?.parts)) return null;
    for (const p of t.parts) {
      if (typeof p?.text === 'string' && p.text) { chars += p.text.length; parts.push({ text: p.text }); }
      else if (typeof p?.image === 'string' && /^image\/(jpeg|png|webp)$/.test(p.type)) { if (++pics > 8 || p.image.length > 5_000_000) return null; parts.push({ inlineData: { mimeType: p.type, data: p.image } }); }
    }
    if (!parts.length) continue; const last = out[out.length - 1]; if (last && last.role === role) last.parts.push(...parts); else out.push({ role, parts });
  }
  return out.length && out[out.length - 1].role === 'user' && chars < 120_000 ? out : null;
}

async function ask(b: Record<string, unknown>, who: string, gone: AbortSignal) {
  const contents = clean(b.turns); if (!contents) return say({ error: 'too_big' }, 400);
  if (!brain()) return say({ error: 'no_key' }, 503);
  if (!await may('ask:' + who, EACH.ask)) return say({ error: 'your_limit' }, 429);
  if (!await may('ask', ALL.ask)) { await giveBack('ask:' + who); return say({ error: 'used_up' }, 429); }
  const quick = b.kind === 'chat', order = quick ? [...QUICK, ...BEST, ...NEWEST] : [...BEST, ...QUICK, ...NEWEST], put = new TextEncoder();

  const stream = new ReadableStream({
    async start(out) {
      let open = true; const send = (o: unknown) => { if (open) try { out.enqueue(put.encode('data: ' + JSON.stringify(o) + '\n\n')); } catch { open = false; } };
      const beat = setInterval(() => { if (open) try { out.enqueue(put.encode(': still thinking\n\n')); } catch { open = false; } }, 8000); // keeps a weak connection open while the model thinks
      const stop = new AbortController(), slow = setTimeout(() => stop.abort(), 135_000), left = () => stop.abort(); gone.addEventListener('abort', left);
      let why = 'busy', wait = 0, said = 0, done = false, tried = 0;
      try {
        for (const model of order) {
          if (stop.signal.aborted) break; if ((resting.get(model) ?? 0) > Date.now()) { why = why === 'busy' ? 'used_up' : why; continue; }
          for (const plain of [false, true]) { // the second try leaves out settings an older or newer model may not know
            const r = await fetch(`${G}/models/${model}:streamGenerateContent?alt=sse`, { method: 'POST', signal: stop.signal, headers: { 'x-goog-api-key': brain(), 'content-type': 'application/json' }, body: JSON.stringify({ contents, generationConfig: { maxOutputTokens: 16000, ...(plain ? {} : { thinkingConfig: { thinkingLevel: quick ? 'low' : 'medium' } }) } }) }); tried++;
            if (!r.ok || !r.body) {
              const text = (await r.text()).slice(0, 4000), x = reason(r.status, text); console.warn(model, r.status, x.why, text.replace(/\s+/g, ' ').slice(0, 300));
              if (x.why === 'used_up') resting.set(model, Date.now() + 1800_000); if (x.why !== 'gone' && x.why !== 'bad_request' || why === 'busy') why = x.why === 'gone' ? why : x.why; if (x.wait) wait = x.wait;
              if (x.why === 'bad_request' && !plain) continue; break;
            }
            let end = '', rest = ''; const dec = new TextDecoder(), eat = (line: string) => {
              if (!line.startsWith('data:')) return; let j; try { j = JSON.parse(line.slice(5)); } catch { return; }
              const c = j.candidates?.[0]; for (const p of c?.content?.parts ?? []) if (typeof p.text === 'string' && !p.thought && p.text) { said += p.text.length; send({ t: p.text }); }
              if (c?.finishReason) end = c.finishReason; if (j.promptFeedback?.blockReason) end = 'BLOCKED';
            };
            for await (const chunk of r.body) { rest += dec.decode(chunk, { stream: true }); const l = rest.split(/\r?\n/); rest = l.pop() ?? ''; l.forEach(eat); } eat(rest);
            if (said) { send({ done: true, end, by: model }); done = true; } else { why = /SAFETY|BLOCK|PROHIBIT|RECITATION|SPII/.test(end) ? 'refused' : 'empty'; console.warn(model, 'said nothing:', end); }
            break;
          }
          if (done || why === 'bad_key' || why === 'bad_place') break;
        }
      } catch (e) { if (!gone.aborted) console.error('ask:', (e as Error).message); why = stop.signal.aborted ? 'slow' : why; if (said) { send({ done: true, end: 'CUT' }); done = true; } }
      finally { clearTimeout(slow); clearInterval(beat); gone.removeEventListener('abort', left); }
      if (!done) { send({ error: why, wait }); if (!gone.aborted) await Promise.all([giveBack('ask:' + who), giveBack('ask')]); }
      if (open) try { out.close(); } catch { /* she closed the page */ }
    }
  });
  return new Response(stream, { headers: { ...cors, 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
}

/* ---------- listening: one piece of a recording at a time ---------- */
function words(j: unknown): string { // the transcript, wherever this version of the API puts it
  const o = j as { output_text?: string; steps?: { type?: string; content?: { text?: string }[] }[]; outputs?: { text?: string }[] };
  if (typeof o?.output_text === 'string') return o.output_text;
  const steps = (o?.steps ?? []).filter(s => s.type === 'model_output').flatMap(s => s.content ?? []).concat(o?.outputs ?? []); return steps.map(c => c.text ?? '').join('');
}
async function hear(b: Record<string, unknown>, who: string) {
  const name = String(b.name ?? ''), type = String(b.type ?? ''); if (!new RegExp(`^${who}/[\\w.-]{1,80}$`).test(name) || !/^audio\/[\w.-]{1,20}$/.test(type)) return say({ error: 'bad_request' }, 400);
  if (!brain()) return say({ error: 'no_key' }, 503);
  if (!await may('hear:' + who, EACH.hear)) return say({ error: 'your_limit' }, 429);
  if (!await may('hear', ALL.hear)) { await giveBack('hear:' + who); return say({ error: 'used_up' }, 429); }
  const terms = (Array.isArray(b.terms) ? b.terms : []).map(t => String(t).slice(0, 60)).filter(Boolean).slice(0, 100), box = admin.storage.from('sound');
  const link = await box.createSignedUrl(name, 900); let x: { why: string; wait?: number } = { why: 'busy' };
  if (link.error || !link.data?.signedUrl) { await Promise.all([giveBack('hear:' + who), giveBack('hear')]); return say({ error: 'no_file' }, 404); }
  let inline = '';
  tries: for (const model of EARS) for (const how of [0, 1, 2]) { // with her course's own terms, then plain, then with the sound inside the request
    if ((resting.get(model) ?? 0) > Date.now()) { x = { why: 'used_up' }; break; } if (how === 0 && !terms.length) continue;
    if (how === 2 && !inline) { const f = await box.download(name); if (f.error) break; inline = base64(new Uint8Array(await f.data.arrayBuffer())); }
    try {
      const r = await fetch(`${G}/interactions`, { method: 'POST', signal: AbortSignal.timeout(130_000), headers: { 'x-goog-api-key': brain(), 'content-type': 'application/json' }, body: JSON.stringify({ model, store: false, input: [{ type: 'audio', mime_type: type, ...(how === 2 ? { data: inline } : { uri: link.data.signedUrl }) }], ...(how === 0 ? { generation_config: { transcription_config: { custom_vocabulary: terms } } } : {}) }) });
      const text = await r.text();
      if (r.ok) { let j; try { j = JSON.parse(text); } catch { j = null; } await box.remove([name]); return say({ text: words(j).trim() }); }
      x = reason(r.status, text); console.warn(model, how, r.status, x.why, text.replace(/\s+/g, ' ').slice(0, 300)); if (x.why === 'used_up') resting.set(model, Date.now() + 1800_000);
      if (x.why === 'bad_key' || x.why === 'bad_place' || x.why === 'busy') break tries; if (x.why !== 'bad_request') break;
    } catch (e) { console.error('hear:', (e as Error).message); x = { why: 'slow' }; break tries; }
  }
  await Promise.all([giveBack('hear:' + who), giveBack('hear')]); return say({ error: x.why, wait: x.wait }, x.why === 'busy' || x.why === 'used_up' ? 429 : 502);
}
function base64(u: Uint8Array) { let s = ''; for (let i = 0; i < u.length; i += 0x8000 - 2) s += btoa(String.fromCharCode(...u.subarray(i, i + 0x8000 - 2))); return s; } // 32,766 bytes at a time, a multiple of three, so the pieces join cleanly

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return say({ error: 'post_only' }, 405);
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''); if (token.split('.').length !== 3) return say({ error: 'signin' }, 401);
  const { data, error } = await admin.auth.getUser(token); if (error || !data.user) return say({ error: 'signin' }, 401);
  let b: Record<string, unknown>; try { b = await req.json(); } catch { return say({ error: 'bad_request' }, 400); }
  try {
    if (b?.do === 'hello') return say({ ready: !!brain() });
    if (b?.do === 'ask') return await ask(b, data.user.id, req.signal);
    if (b?.do === 'hear') return await hear(b, data.user.id);
  } catch (e) { console.error(b?.do, (e as Error).message); return say({ error: 'unexpected' }, 500); }
  return say({ error: 'bad_request' }, 400);
});
