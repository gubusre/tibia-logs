// Entrar en Tibia Logs desde Voz. Voz abre la web con un pase firmado (Ed25519) que dice cuál es su main
// verificado; aquí se comprueba y se cambia por una sesión. La clave pública de Voz está en docs voz/clave.
// El pase: base64url(JSON {t, v, main, world, exp, n}) + '.' + base64url(firma del primer trozo).
import { createClient } from 'npm:@supabase/supabase-js@2';

const secret = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const sb = createClient(Deno.env.get('SUPABASE_URL')!, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const HEAD = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Content-Type': 'application/json' };
const say = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: HEAD });
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function readTicket(ticket: string) {
  const [body, sig] = ticket.split('.');
  const { data: k } = await sb.from('docs').select('data').eq('col', 'voz').eq('id', 'clave').maybeSingle();
  if (!k) return null;
  const key = await crypto.subtle.importKey('spki', bytes(k.data.pem.replace(/-----[^-]+-----|\s/g, '')), 'Ed25519', false, ['verify']);
  if (!await crypto.subtle.verify('Ed25519', key, bytes(sig), new TextEncoder().encode(body))) return null;
  const p = JSON.parse(new TextDecoder().decode(bytes(body)));
  const ok = p.t === 'tibialogs.login' && p.v === 1 && p.exp > Date.now() && p.exp < Date.now() + 10 * 60e3
    && /^[0-9a-f-]{36}$/.test(p.n) && typeof p.main === 'string' && /^[A-Za-z][A-Za-z' .-]{1,40}$/.test(p.main);
  return ok ? p : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: HEAD });
  let p;
  try { const { ticket } = await req.json(); p = await readTicket(String(ticket).slice(0, 2000)); } catch { p = null; }
  if (!p) return say(401, { error: 'pase' });

  // cada pase vale una vez (los usados de hace más de una hora ya han caducado)
  await sb.from('docs').delete().eq('col', 'voz/usados').lt('updated_at', new Date(Date.now() - 36e5).toISOString());
  if ((await sb.from('docs').insert({ col: 'voz/usados', id: p.n, data: {} })).error) return say(401, { error: 'pase' });

  // una cuenta por main (el nombre es único en Tibia y Voz lo ha comprobado)
  const main = p.main.trim();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(main.toLowerCase())));
  const email = `voz-${[...hash.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('')}@example.com`;
  const make = () => sb.auth.admin.createUser({ email, email_confirm: true, app_metadata: { voz: true } });
  const getLink = () => sb.auth.admin.generateLink({ type: 'magiclink', email });
  const made = await make();
  if (made.error && made.error.code !== 'email_exists') { console.error(made.error); return say(500, { error: 'cuenta' }); }
  let link = await getLink();
  // una cuenta con este correo que no ha creado Voz es de alguien que se ha adelantado: fuera
  if (link.data?.user && !link.data.user.app_metadata?.voz) { await sb.auth.admin.deleteUser(link.data.user.id); await make(); link = await getLink(); }
  if (link.error || !link.data.user.app_metadata?.voz) { console.error(link.error); return say(500, { error: 'cuenta' }); }

  // con esto la web une sola la cuenta con su personaje ("no": el dueño le quitó el acceso)
  const id = link.data.user.id;
  const { data: old } = await sb.from('docs').select('data').eq('col', 'cuentas').eq('id', id).maybeSingle();
  const { error } = await sb.from('docs').upsert({ col: 'cuentas', id, data: { ...old?.data, main, world: String(p.world || '').slice(0, 40), at: new Date().toISOString() } });
  if (error) { console.error(error); return say(500, { error: 'cuenta' }); }
  return say(200, { token_hash: link.data.properties.hashed_token });
});
