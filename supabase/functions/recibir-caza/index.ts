// Recibe las cazas que manda el servidor de Voz (formato tibialogs.hunt v1, una por petición) y las deja en
// docs vozin/<id>, que solo lee el dueño. La web las convierte en sesiones cuando él la abre (vozImport en app.js).
// No hay contraseña: vale la firma Ed25519 de la caza, con la clave pública de Voz que está en docs voz/clave.
import { createClient } from 'npm:@supabase/supabase-js@2';

const secret = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const sb = createClient(Deno.env.get('SUPABASE_URL')!, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const say = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const MAX = 5e6;

// lo mismo que signingPayload de voz-recogida.js: claves ordenadas, sin signature y sin data en cada fuente
// deno-lint-ignore no-explicit-any
function canon(x: any): string {
  if (Array.isArray(x)) return '[' + x.map(canon).join(',') + ']';
  if (x && typeof x === 'object') return '{' + Object.keys(x).sort().filter((k) => x[k] !== undefined).map((k) => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}';
  return JSON.stringify(x);
}
// deno-lint-ignore no-explicit-any
async function signed(h: any) {
  const { data: k } = await sb.from('docs').select('data').eq('col', 'voz').eq('id', 'clave').maybeSingle();
  if (!k) return false;
  const { signature, ...rest } = h;
  // deno-lint-ignore no-explicit-any
  rest.sources = h.sources.map(({ data: _d, ...s }: any) => s);
  const key = await crypto.subtle.importKey('spki', bytes(k.data.pem.replace(/-----[^-]+-----|\s/g, '')), 'Ed25519', false, ['verify']);
  return await crypto.subtle.verify('Ed25519', key, bytes(signature.value), new TextEncoder().encode(canon(rest)));
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return say(405, { error: 'POST' });
  if (Number(req.headers.get('content-length')) > MAX) return say(413, { error: 'too large' });
  let h, ok = false;
  try {
    const text = await req.text();
    if (text.length > MAX) return say(413, { error: 'too large' });
    h = JSON.parse(text);
    ok = h.format === 'tibialogs.hunt' && h.v === 1 && /^[0-9a-f-]{36}$/.test(h.id) && !!h.player?.main;
  } catch { ok = false; }
  if (!ok) return say(400, { error: 'format' });
  try { ok = await signed(h); } catch { ok = false; }
  if (!ok) return say(401, { error: 'signature' });
  if (h.invalid) return say(200, { ok: true, skipped: h.invalid });
  delete h.voice; // la web no los usa: no se guarda quién estaba en el canal
  if (h.claim) delete h.claim.by;
  const { error } = await sb.from('docs').insert({ col: 'vozin', id: h.id, data: { pend: 'si', at: h.receivedAt, hunt: h } });
  if (error && error.code !== '23505') { console.error(error); return say(500, { error: 'save' }); } // 23505: ya la teníamos
  return say(200, { ok: true });
});
