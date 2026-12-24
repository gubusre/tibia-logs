{
'use strict';
const E = window.TibiaEngine;
let LANG = 'es';
try { LANG = localStorage.getItem('tl-lang') === 'en' ? 'en' : 'es'; } catch (e) { /* sin almacenamiento */ }
const L = (es, en) => (LANG === 'en' ? en : es);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d = 0) => (n == null || !isFinite(n)) ? '—' : Number(n).toLocaleString(LANG === 'en' ? 'en-GB' : 'es-ES', { maximumFractionDigits: d, minimumFractionDigits: d });
const fmtM = n => n == null || !isFinite(n) ? '—' : Math.abs(n) >= 1e6 ? fmt(n / 1e6, 1) + 'M' : Math.abs(n) >= 1e4 ? fmt(n / 1e3, 0) + 'k' : fmt(n);
const fmtKK = n => n == null || !isFinite(n) ? '—' : fmt(n, n >= 100 ? 1 : 2) + 'kk';
const pctS = (n, d = 1) => n == null || !isFinite(n) ? '—' : fmt(n, d) + '%';
const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'x';
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const MES_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MES_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MESn = i => (LANG === 'en' ? MES_EN : MES_ES)[i];
const dfmt = iso => { if (!iso) return '—'; const [y, m, d] = String(iso).split('-'); return `${+d} ${MESn(+m - 1)} ${y}`; };
const dshort = iso => { if (!iso) return '—'; const [, m, d] = String(iso).split('-'); return `${+d}-${MESn(+m - 1)}`; };
const dayNum = iso => { const [y, m, d] = String(iso).split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const isoOf = n => { const d = new Date(Math.round(n) * 864e5); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const hm = s => { s = Math.round(s || 0); return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)} h`; };
const dur = s => { s = Math.round(s || 0); if (s >= 3600) return hm(s); if (s >= 60) return `${Math.floor(s / 60)} min${s % 60 ? ' ' + (s % 60) + ' s' : ''}`; return s + ' s'; };
const clock = t => { t = ((t % 86400) + 86400) % 86400; return `${pad(Math.floor(t / 3600))}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`; };
const vocLabel = v => (E.VOC[v] || {}).label || 'Vocación sin poner';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WORLD_ORDER = ['Antica', 'Peloria', 'Vunira', 'Thyria'];
const SK = E.SKILL_KEYS;
const SK_LABEL = { ritmo: 'Ritmo', actividad: 'Actividad', curas: 'Curas útiles', reaccion: 'Reacción', supervivencia: 'Supervivencia', area: 'Área', desperdicio: 'Desperdicio' };
const SK_HELP = {
  ritmo: 'Segundos con ataque ÷ ataques posibles en combate (1 cada 2 s).',
  actividad: '% de segundos de combate en que hace algo (ataque, cura o soporte) ese segundo o el anterior.',
  curas: '100 − % de curas lanzadas con la vida llena.',
  reaccion: '% de segundos con mucha vida perdida en los que se cura, penalizado si tarda más de 1 s. A un druid también le cuenta curar al team (exura sio a otro, curas en área).',
  supervivencia: '100 × e^(−(apuros + 0,25) ÷ (horas de combate + 0,25) ÷ dureza de su vocación) × (1 − % del tiempo con más de media vida perdida). Dos apuros a menos de 30 s son uno; los de un druid curando al team cuentan un cuarto.',
  area: 'Bichos por cast ÷ bichos de sus mejores casts (percentil 90).',
  desperdicio: '100 − 4 × % de ataques que no golpean a nada.'
};
const KIND_LABEL = { server: 'Server Log', chat: 'Local Chat', mixed: 'Server Log + chat', party: 'Party Hunt Analyser', hunt: 'Hunt Analyser', xp: 'XP Analyser', unknown: 'No reconocido' };
// tipo de sesión: solo las cazas cuentan en el ranking
const TYPE_LABEL = { caza: 'Caza', boss: 'Boss', prueba: 'Prueba', archivo: 'Archivo' };
const TYPE_HELP = { caza: 'Cuenta en el ranking.', boss: 'Se guarda, pero no cuenta en el ranking.', prueba: 'Se guarda, pero no cuenta en el ranking.', archivo: 'Datos viejos o repetidos: se guardan, pero no cuentan.' };
const sesType = s => (s && TYPE_LABEL[s.type]) ? s.type : 'caza';
const counts = s => sesType(s) === 'caza';
const typeTag = s => sesType(s) === 'caza' ? '' : ` <span class="tag">${esc(TYPE_LABEL[sesType(s)])}</span>`;
const newUp = hunt => ({ items: [], date: '', hunt: hunt == null ? 'Gloom Pillars' : hunt, owner: '', merge: '', notes: '', type: 'caza', result: null, hunts: [], huntIx: 0 });

const S = {
  db: null, sample: null, dl: null, dbState: 'wait', readOnly: false,
  chars: {}, sessions: {}, creatures: {}, items: {}, snaps: {}, places: {}, teams: {}, settings: null,
  loaded: {}, snapSubs: {},
  role: 'wait', uid: null, pub: {}, links: {}, // role: wait | owner | guest | anon
  up: newUp(),
  rk: { hunt: '', voc: '', from: '', sort: 'total' },
  mk: { item: 'moonsilver-battle-visor', measure: 'mid', rate: null, draft: null },
  tl: {}, view: 'ranking', param: ''
};

function settings() {
  const s = S.settings || {};
  return Object.assign({}, E.DEFAULTS, s, { weights: Object.assign({}, E.DEFAULTS.weights, s.weights || {}), mix: Object.assign({}, E.DEFAULTS.mix, s.mix || {}) });
}
function creatureMap() {
  const o = {};
  for (const c of Object.values(S.creatures)) if (c && c.name) o[c.name.toLowerCase()] = c;
  return o;
}
function scoreSpan(x, big) {
  const c = E.parseColor(x);
  return `<span class="${big ? 'sc ' : ''}p-${c}">${x == null ? '—' : fmt(x, 0)}</span>`;
}

/* ---------- avisos y diálogo ---------- */
let toastT = 0;
function toast(msg) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 4200);
}
function ask(text) {
  return new Promise(res => {
    const d = $('#dlg');
    $('#dlgtext').textContent = text;
    const done = v => { d.close(); $('#dlgyes').onclick = $('#dlgno').onclick = null; res(v); };
    $('#dlgyes').onclick = () => done(true);
    $('#dlgno').onclick = () => done(false);
    try { d.showModal(); } catch (e) { res(false); }
  });
}

/* ---------- base de datos ---------- */
async function put(path, data) {
  if (!S.db) throw new Error('Sin base de datos');
  await S.db.doc(path).set(JSON.parse(JSON.stringify(data)));
}
async function del(path) { if (!S.db) throw new Error('Sin base de datos'); await S.db.doc(path).delete(); }
function writeErr(e) {
  const code = e && e.code;
  if (code === 'permission_denied') { S.readOnly = true; toast('No tienes permiso para guardar aquí, o el dato no es válido.'); }
  else if (code === 'quota_exceeded') toast('La base de datos está llena: borra sesiones viejas para seguir guardando.');
  else toast('No se pudo guardar: ' + ((e && e.message) || 'error desconocido'));
}
function setDb(state, text) {
  S.dbState = state;
  $('#dbdot').className = 'dot ' + (state === 'on' ? 'on' : state === 'off' ? 'off' : '');
  $('#dbtext').textContent = text;
}

function subCol(path, key) {
  S.db.collection(path).onSnapshot(snap => {
    const o = {};
    snap.docs.forEach(d => { o[d.id] = d.data(); });
    S[key] = o;
    if (!snap.metadata.fromCache) S.loaded[key] = true;
    if (key === 'items') for (const id of Object.keys(o)) subSnaps(id);
    if (S.loaded.pub) setDb('on', 'Base de datos conectada');
    if (S.role === 'owner' && ['chars', 'sessions', 'links'].includes(key)) syncSoon();
    vozSoon();
    scheduleRender();
  }, err => { setDb('off', 'La base de datos no responde (' + err.code + ')'); });
}
function subSnaps(id) {
  if (S.snapSubs[id]) return;
  S.snapSubs[id] = S.db.collection('market/' + id + '/snaps').onSnapshot(snap => {
    const o = {};
    snap.docs.forEach(d => { o[d.id] = d.data(); });
    S.snaps[id] = o;
    scheduleRender();
  }, () => {});
}
async function initDb() {
  const C = window.TL_NUBE;
  if (!C || !C.use) { setDb('off', 'Sin base de datos: los análisis no se guardan'); render(); return; }
  const timer = setTimeout(() => { if (S.dbState === 'wait') setDb('off', 'La base de datos tarda en responder; puede que los datos no estén al día'); }, 10000);
  C.use('downloads').then(x => { S.dl = x; }).catch(() => {});
  let db = null, user = null;
  try { [db, user] = await Promise.all([C.use('db').catch(() => null), C.use('user').catch(() => null)]); } catch (e) { db = null; }
  clearTimeout(timer);
  if (!db) { S.role = 'anon'; setDb('off', L('Sin conexión con la base de datos', 'No connection to the database')); route(); return; }
  S.db = db;
  S.uid = user ? await user.id() : null;
  S.role = user && await user.isOwner() ? 'owner' : 'guest';
  const own = S.role === 'owner';
  acctBtn();
  if (window.TL_NUBE.passError) toast(L('El enlace de Voz ha caducado: vuelve a pulsar Tibia Logs en Voz', 'The Voz link has expired: press Tibia Logs in Voz again'));
  subCol('pub', 'pub');
  if (own) {
    subCol('chars', 'chars'); subCol('sessions', 'sessions'); subCol('links', 'links');
    subCol('creatures', 'creatures'); subCol('market', 'items'); subCol('places', 'places'); subCol('teams', 'teams');
  } else if (S.uid) {
    subCol(`people/${S.uid}/chars`, 'chars'); subCol(`people/${S.uid}/ses`, 'sessions');
  } else { S.loaded.chars = S.loaded.sessions = true; }
  db.doc(own ? 'config/settings' : 'pubcfg/settings').onSnapshot(snap => {
    S.settings = snap.exists ? snap.data() : null;
    if (!snap.metadata.fromCache) { S.loaded.settings = true; if (own) { syncSoon(); vozSoon(); } }
    scheduleRender();
  }, () => {});
  db.collection('expmeta').orderBy('updated', 'desc').limit(1).onSnapshot(snap => {
    S.expMeta = snap.docs.length ? snap.docs[0].data() : null;
    if (!snap.metadata.fromCache) S.loaded.expMeta = true;
    if (S.view === 'exp') scheduleRender();
  }, () => { S.loaded.expMeta = true; if (S.view === 'exp') scheduleRender(); });
  if (own) db.collection('exptrack').orderBy('updated', 'desc').limit(1).onSnapshot(snap => {
    S.expTrack = snap.docs.length ? snap.docs[0].data() : null;
    if (S.view === 'exp') scheduleRender();
  }, () => {});
  route();
}

/* ---------- público y privado ----------
   Lo del dueño (chars, sessions, timelines, logs, market, ajustes) solo lo lee él: lo imponen las
   reglas de la base de datos. De ahí salen dos copias:
   - pub/<personaje>: lo que sale en el ranking, solo de quien tiene pub: true.
   - people/<cuenta>/…: lo suyo de cada persona; solo lo leen ella y el dueño.
   La exp de los personajes seguidos va igual: exptrack/<volcado> los tiene todos (solo dueño) y
   expmeta/<volcado>.track, que es público, solo los que tienen pub: true. */
const isOwner = () => S.role === 'owner';
const PRIVATE_VIEWS = ['teams', 't', 'lugares', 'l', 'subir', 'market', 'calculadoras', 'bichos', 'ajustes'];
const mainName = () => {
  if (isOwner()) return settings().main || savedOwner() || '';
  const c = Object.values(S.chars).sort((x, y) => (y.level || 0) - (x.level || 0))[0];
  return c ? c.name : '';
};
const canon = v => Array.isArray(v) ? '[' + v.map(canon).join() + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join() + '}' : JSON.stringify(v);
const plain = v => JSON.parse(JSON.stringify(v));
function pubDocs() {
  const per = rankEntries({}), out = {};
  for (const [cid, c] of Object.entries(S.chars)) {
    if (c.pub !== true || !per[cid]) continue;
    const es = per[cid].map(({ sid, ...e }) => e).sort((x, y) => (x.date + x.created).localeCompare(y.date + y.created));
    out[cid] = plain({ name: c.name, voc: c.voc || '', level: c.level || null, world: c.world || '', es });
  }
  return out;
}
function pubTrack(track) {
  const ok = new Set(Object.values(S.chars).filter(c => c.pub === true && c.rank !== false).map(c => (c.name || '').toLowerCase()));
  return Object.fromEntries(Object.entries(track || {}).filter(([n]) => ok.has(n.toLowerCase())));
}
// lo que ve cada persona: sus personajes y sus cazas, sin los números, notas ni logs de los demás
function personDocs(cids) {
  const chars = {}, ses = {}, tl = new Set();
  for (const cid of cids) {
    const c = S.chars[cid]; if (!c) continue;
    chars[cid] = plain({ name: c.name, voc: c.voc || '', level: c.level || null, world: c.world || '', guild: c.guild || '', maxHp: c.maxHp || null, rank: c.rank !== false, changes: c.changes || [] });
  }
  for (const [sid, s] of Object.entries(S.sessions)) {
    const mine = cids.filter(cid => chars[cid] && s.players && s.players[cid]);
    if (!mine.length) continue;
    const d = {};
    for (const k of ['date', 'hunt', 'type', 'durS', 'realS', 'logS', 'combatS', 'anaDur', 'prior', 'sources', 'party', 'created', 'updated']) if (s[k] !== undefined) d[k] = s[k];
    d.players = {};
    for (const cid of mine) { const { note, ...p } = s.players[cid];
      if (p.heal) { // las curas entre compañeros, sin decir de quién
        const sum = x => { const v = Object.values(x || {}); return v.length ? { team: v.reduce((n, y) => n + y, 0) } : {}; };
        p.heal = Object.assign({}, p.heal, { by: sum(p.heal.by), given: sum(p.heal.given) });
      }
      d.players[cid] = p; tl.add(sid + '--' + cid); }
    ses[sid] = plain(d);
  }
  return { chars, ses, tl };
}
let syncT = 0, syncing = null, syncAgain = false;
function syncSoon() { clearTimeout(syncT); syncT = setTimeout(() => { syncNow().catch(e => { console.error(e); toast(L('No se pudo actualizar lo publicado: ', 'Could not update what is published: ') + (e.message || e.code || '')); }); }, 900); }
// deja las copias iguales que lo guardado; si se corta, la siguiente vez acaba lo que falte
function syncNow() {
  if (syncing) { syncAgain = true; return syncing; }
  syncing = (async () => { do { syncAgain = false; await syncRun(); } while (syncAgain); })().finally(() => { syncing = null; });
  return syncing;
}
async function syncRun() {
  if (!isOwner() || !['chars', 'sessions', 'links', 'settings'].every(k => S.loaded[k])) return;
  const have = async col => {
    const q = await S.db.collection(col).get();
    if (q.metadata.fromCache) throw new Error(L('sin conexión', 'offline'));
    return Object.fromEntries(q.docs.map(d => [d.id, d.data()]));
  };
  const same = async (col, want, before) => {
    const old = await have(col);
    for (const id of Object.keys(old)) if (!want[id]) { await del(`${col}/${id}`); await sleep(60); }
    for (const [id, d] of Object.entries(want)) if (!old[id] || canon(old[id]) !== canon(d)) { if (before) await before(id); await put(`${col}/${id}`, d); await sleep(60); }
  };
  const full = await have('exptrack');
  // el nivel y el mundo de las fichas se ponen al día con los highscores
  const now = Object.values(full).sort((a, b) => String(b.updated).localeCompare(String(a.updated)))[0];
  for (const t of Object.values((now && now.track) || {})) {
    const cid = slug(t.name || ''), c = S.chars[cid];
    if (!t.found || !c || !((t.level > (c.level || 0)) || (!c.world && t.world))) continue;
    const nc = Object.assign({}, c, { level: Math.max(c.level || 0, t.level || 0) || null, world: c.world || t.world || '' });
    await put('chars/' + cid, nc); S.chars = Object.assign({}, S.chars, { [cid]: nc });
  }
  await same('pub', pubDocs());
  const { main, ...cfg } = S.settings || {};
  await same('pubcfg', { settings: cfg });
  for (const [id, m] of Object.entries(await have('expmeta'))) {
    const track = pubTrack((full[id] || m).track);
    if (canon(track) !== canon(m.track || {})) { await put('expmeta/' + id, Object.assign({}, m, { track })); await sleep(60); }
  }
  // quien entra desde Voz trae su main verificado: su cuenta se une sola con esa ficha
  for (const [uid, c] of Object.entries(await have('cuentas'))) {
    const cid = slug(c.main || '');
    if (c.no || S.links[uid] || !S.chars[cid] || Object.values(S.links).some(l => !l.off && (l.chars || []).includes(cid))) continue;
    const l = { chars: [cid], at: new Date().toISOString() };
    await put('links/' + uid, l); S.links = Object.assign({}, S.links, { [uid]: l });
  }
  for (const [uid, l] of Object.entries(S.links)) {
    const w = personDocs(l.off ? [] : l.chars || []), base = `people/${uid}`;
    for (const id of Object.keys(await have(base + '/tl'))) if (!w.tl.has(id)) await del(`${base}/tl/${id}`);
    await same(base + '/ses', w.ses, async sid => {
      for (const key of w.tl) if (key.startsWith(sid + '--')) {
        const t = await S.db.doc('timelines/' + key).get();
        if (t.exists) await put(`${base}/tl/${key}`, t.data());
      }
    });
    await same(base + '/chars', w.chars);
    if (l.off) await del('links/' + uid);
  }
}
async function setPub(cid, on) {
  const c = S.chars[cid]; if (!c) return;
  const nc = Object.assign({}, c, { pub: !!on, updated: new Date().toISOString() });
  try {
    await put('chars/' + cid, nc); S.chars = Object.assign({}, S.chars, { [cid]: nc });
    await syncNow();
    toast(on ? L(`${c.name} ya sale en el ranking público`, `${c.name} is now in the public ranking`) : L(`${c.name} ya no sale en el ranking público`, `${c.name} is no longer in the public ranking`));
  } catch (e) { writeErr(e); }
  render();
}
function pubToggle(cid) {
  const on = (S.chars[cid] || {}).pub === true;
  return `<button type="button" class="tiny${on ? '' : ' ghost'}" data-pub="${esc(cid)}" aria-pressed="${on}">${on ? L('Publicado · ocultar', 'Published · hide') : L('Privado · publicar', 'Private · publish')}</button>`;
}
function bindPub() { $$('[data-pub]').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); b.disabled = true; setPub(b.dataset.pub, S.chars[b.dataset.pub].pub !== true); }); }
function navFor() {
  const own = isOwner(), linked = Object.keys(S.chars).length > 0;
  $$('#navrow a').forEach(x => {
    const v = x.dataset.v;
    x.hidden = !(v === 'ranking' || v === 'exp' || v === 'tu' || own || (v === 'sesiones' && linked));
    if (v === 'tu') x.textContent = mainName() || L('Tu log', 'Your log');
  });
}

/* ---------- navegación ---------- */
let rq = 0, pendingRender = false;
function formDirty() { return !!$('#view [data-dirty="1"]'); }
function scheduleRender(force) {
  if (!force && (S.view === 'subir' || formDirty())) { pendingRender = true; refreshLight(); return; }
  cancelAnimationFrame(rq);
  rq = requestAnimationFrame(render);
}
function refreshLight() {
  if (S.view === 'subir') { const sel = $('#upMerge'); if (sel && document.activeElement !== sel) sel.innerHTML = mergeOptions(); }
}
function route() {
  const h = (location.hash || '#ranking').slice(1);
  let v = h, p = '';
  if (h.startsWith('s-')) { v = 's'; p = h.slice(2); }
  else if (h.startsWith('pj-')) { v = 'pj'; p = h.slice(3); }
  else if (h.startsWith('m-')) { v = 'market'; p = h.slice(2); }
  else if (h.startsWith('t-')) { v = 't'; p = h.slice(2); }
  else if (h.startsWith('l-')) { v = 'l'; p = h.slice(2); }
  if (v === 'personajes') v = 'ranking';
  if (v === 'herramientas') v = 'calculadoras';
  if (!VIEWS[v]) v = 'ranking';
  if (PRIVATE_VIEWS.includes(v) && S.role !== 'owner' && S.role !== 'wait') { v = 'tu'; p = ''; }
  S.view = v; S.param = p;
  if (v === 'market' && p) S.mk.item = p;
  const navV = v === 's' ? 'sesiones' : v === 'l' ? 'lugares' : v === 't' ? 'teams' : v === 'pj' ? (S.role === 'owner' && p !== slug(mainName()) ? 'teams' : 'tu') : ['calculadoras', 'bichos', 'ajustes'].includes(v) ? 'herramientas' : v;
  $$('#navrow a').forEach(a => { if (a.dataset.v === navV) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  render();
  window.scrollTo(0, 0);
}
function render() {
  pendingRender = false;
  navFor();
  if (S.role === 'wait' && S.view !== 'ranking' && S.view !== 'exp') { $('#view').innerHTML = '<div class="empty">Cargando…</div>'; return; }
  const fn = VIEWS[S.view] || VIEWS.ranking;
  try { fn(); } catch (e) { $('#view').innerHTML = `<div class="note">Algo ha fallado al dibujar esta sección: ${esc(e.message)}</div>`; console.error(e); }
}
document.addEventListener('focusout', () => { setTimeout(() => { if (pendingRender && S.view !== 'subir' && !formDirty() && !$('#view :focus')) render(); }, 50); });
document.addEventListener('input', e => { const f = e.target.closest('form[data-track]'); if (f) f.dataset.dirty = '1'; });

/* ---------- gráfica de líneas (SVG) ---------- */
function niceTicks(a, b, n) {
  const span = (b - a) || 1, step0 = span / (n || 5), mag = Math.pow(10, Math.floor(Math.log10(step0))), f = step0 / mag;
  const step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag, out = [];
  for (let v = Math.ceil(a / step) * step; v <= b + step * 1e-6; v += step) out.push(+v.toFixed(10));
  return out;
}
function lineChart(host, cfg) {
  const ser = cfg.series.filter(s => s.vals.some(v => v != null));
  host.classList.add('chart');
  host.innerHTML = (ser.length > 1 ? `<div class="legend">${ser.map(s => `<span><i style="background:var(--${s.c})${s.dash ? ';background:repeating-linear-gradient(90deg,var(--' + s.c + ') 0 4px,transparent 4px 7px)' : ''}"></i>${esc(s.name)}</span>`).join('')}</div>` : '') +
    `<div class="plot"><svg role="img" aria-label="${esc(cfg.label || 'Gráfica')}"></svg><div class="tip" hidden></div></div>`;
  const svg = $('svg', host), tip = $('.tip', host), plot = $('.plot', host);
  const xs = cfg.xs;
  function draw() {
    const W = plot.clientWidth || 600, H = cfg.h || 260;
    const m = { l: 58, r: 14, t: 14, b: 30 };
    const iw = Math.max(50, W - m.l - m.r), ih = H - m.t - m.b;
    let xmin = Infinity, xmax = -Infinity;
    xs.forEach(x => { if (x < xmin) xmin = x; if (x > xmax) xmax = x; });
    if (cfg.xMax != null) xmax = Math.max(xmax, cfg.xMax);
    if (xmax === xmin) xmax = xmin + 1;
    let ymin = Infinity, ymax = -Infinity;
    ser.forEach(s => s.vals.forEach(v => { if (v != null) { if (v < ymin) ymin = v; if (v > ymax) ymax = v; } }));
    if (cfg.y0 !== false) ymin = Math.min(0, ymin);
    if (!isFinite(ymin)) { ymin = 0; ymax = 1; }
    const padY = (ymax - ymin) * 0.08 || 1; ymax += padY; if (cfg.y0 === false) ymin -= padY;
    const X = x => m.l + (x - xmin) / (xmax - xmin) * iw, Y = y => m.t + ih - (y - ymin) / (ymax - ymin) * ih;
    const yt = niceTicks(ymin, ymax, 4), xt = cfg.xTicks ? cfg.xTicks(xmin, xmax) : niceTicks(xmin, xmax, Math.max(2, Math.floor(iw / 110)));
    let g = '';
    yt.forEach(v => { g += `<line x1="${m.l}" x2="${m.l + iw}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-width="1"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="13" fill="var(--mut)">${esc((cfg.yFmt || fmt)(v))}</text>`; });
    xt.forEach(v => { if (v < xmin || v > xmax) return; g += `<text x="${X(v)}" y="${H - 8}" text-anchor="middle" font-size="13" fill="var(--mut)">${esc((cfg.xFmt || fmt)(v))}</text>`; });
    (cfg.marks || []).forEach(mk => { const x = X(mk.x); g += `<line x1="${x}" x2="${x}" y1="${m.t}" y2="${m.t + ih}" stroke="var(--acc)" stroke-width="1.5" stroke-dasharray="3 3"/><text x="${x + 4}" y="${m.t + 12}" font-size="12" fill="var(--acc)">${esc(mk.label || '')}</text>`; });
    ser.forEach(s => {
      let d = '', pen = false;
      s.vals.forEach((v, i) => { if (v == null) { if (!cfg.connect) pen = false; return; } d += (pen ? 'L' : 'M') + X(xs[i]).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; });
      g += `<path d="${d}" fill="none" stroke="var(--${s.c})" stroke-width="2" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="6 4"' : ''}/>`;
      if (cfg.dots && !s.dash) s.vals.forEach((v, i) => { if (v != null) g += `<circle cx="${X(xs[i])}" cy="${Y(v)}" r="4" fill="var(--${s.c})" stroke="var(--panel)" stroke-width="2"/>`; });
    });
    g += `<line class="xh" x1="0" x2="0" y1="${m.t}" y2="${m.t + ih}" stroke="var(--mut)" stroke-width="1" visibility="hidden"/><g class="hd"></g><rect x="${m.l}" y="${m.t}" width="${iw}" height="${ih}" fill="transparent" class="ov"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H);
    svg.innerHTML = g;
    const ov = $('.ov', svg), xh = $('.xh', svg), hd = $('.hd', svg);
    const move = ev => {
      const r = svg.getBoundingClientRect();
      const px = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
      const xv = xmin + (px - m.l) / iw * (xmax - xmin);
      let bi = 0, bd = Infinity;
      xs.forEach((x, i) => { const d = Math.abs(x - xv); if (d < bd) { bd = d; bi = i; } });
      const x = X(xs[bi]);
      xh.setAttribute('x1', x); xh.setAttribute('x2', x); xh.setAttribute('visibility', 'visible');
      let dots = '', rows = [];
      ser.forEach(s => { const v = s.vals[bi]; if (v == null) return; dots += `<circle cx="${x}" cy="${Y(v)}" r="4.5" fill="var(--${s.c})" stroke="var(--panel)" stroke-width="2"/>`; rows.push(esc(s.name) + ': <b>' + esc((cfg.vFmt || cfg.yFmt || fmt)(v)) + '</b>'); });
      hd.innerHTML = dots;
      if (!rows.length) { tip.hidden = true; return; }
      tip.innerHTML = `<div>${esc((cfg.tFmt || cfg.xFmt || fmt)(xs[bi]))}</div>` + rows.join('<br>');
      tip.hidden = false;
      const tw = tip.offsetWidth;
      tip.style.left = Math.min(Math.max(0, x + 12), W - tw) + 'px';
      tip.style.top = (m.t + 4) + 'px';
    };
    const leave = () => { xh.setAttribute('visibility', 'hidden'); hd.innerHTML = ''; tip.hidden = true; };
    ov.addEventListener('mousemove', move); ov.addEventListener('touchstart', move, { passive: true }); ov.addEventListener('touchmove', move, { passive: true }); ov.addEventListener('mouseleave', leave);
  }
  const ro = new ResizeObserver(() => draw());
  ro.observe(plot);
  draw();
}
function barsHtml(rows, opts) {
  opts = opts || {};
  const max = Math.max(1e-9, ...rows.map(r => r.v || 0));
  return `<div class="bars">${rows.map(r => `<div class="bar"><span title="${esc(r.title || '')}">${esc(r.label)}</span><span class="tr"><i style="width:${Math.max(0.5, (r.v || 0) / max * 100)}%;background:var(--${r.c || 'c1'})"></i></span><span class="small">${esc(r.text != null ? r.text : fmt(r.v))}</span></div>`).join('')}</div>`;
}

/* ================= RANKING ================= */
// de dónde sale el daño/h de un jugador en una sesión
function dmgSrcOf(p) { return p.src && p.src.party ? 'party' : p.src && p.src.server ? 'log' : p.hunt ? 'hunt' : 'otro'; }
const SRC_LABEL = { party: 'Party Hunt Analyser', log: 'Server Log', hunt: 'Hunt Analyser', otro: 'otra fuente' };
// segundos de log con métricas de habilidad de un jugador en una sesión
function logSecs(ses, p) {
  const m = p.m || {};
  if (!SK.some(k => m[k] != null)) return 0;
  return p.durS || ses.durS || 0;
}
// todas las cazas (tipo caza) de cada personaje, con los filtros del ranking
function rankEntries(f) {
  f = f || {};
  const per = {};
  for (const [sid, ses] of Object.entries(S.sessions)) {
    if (!counts(ses)) continue;
    if (f.hunt && ses.hunt !== f.hunt) continue;
    if (f.from && ses.date < f.from) continue;
    if (f.not && sid === f.not) continue;
    for (const [cid, p] of Object.entries(ses.players || {})) {
      const ch = S.chars[cid];
      if (ch && ch.rank === false) continue;
      const durS = ses.durS || p.durS || 3600;
      (per[cid] = per[cid] || []).push({ m: p.m || {}, w: Math.max(0.01, durS / 3600), durS, logS: logSecs(ses, p), dmgH: p.dmgH, src: dmgSrcOf(p), level: p.level || (ch && ch.level), sid, hunt: ses.hunt, date: ses.date || '', created: ses.created || '', prior: !!ses.prior });
    }
  }
  return per;
}
const wavg = (xs, val, wt) => { let s = 0, w = 0; for (const x of xs) { const v = val(x); if (v == null) continue; s += v * wt(x); w += wt(x); } return w ? s / w : null; };
// media de métricas ponderada por los segundos de log
function metricAvg(es) {
  const m = {};
  for (const k of SK) m[k] = wavg(es.filter(e => e.logS > 0), e => e.m[k], e => e.logS);
  return m;
}
// daño/h de la mejor fuente que haya (el analyser cubre la caza entera; el log, ratos de ~25 s)
function dmgOf(es) {
  for (const src of ['party', 'hunt', 'log']) {
    const xs = es.filter(e => e.dmgH && e.src === src);
    if (xs.length) return { v: wavg(xs, e => e.dmgH, e => e.w), src, n: xs.length, s: xs.reduce((a, e) => a + e.durS, 0) };
  }
  return { v: null, src: '', n: 0, s: 0 };
}
// Forma: daño/h de su última caza frente a su media en la misma caza y con la misma fuente
function formaOf(es) {
  const ok = es.filter(e => e.dmgH && (e.src !== 'log' || e.durS >= 120)).sort((a, b) => (a.date + a.created).localeCompare(b.date + b.created));
  if (ok.length < 2) return null;
  const last = ok[ok.length - 1];
  const prev = ok.slice(0, -1).filter(e => e.src === last.src && e.hunt === last.hunt);
  if (!prev.length) return null;
  const avg = wavg(prev, e => e.dmgH, e => e.w);
  return avg ? { v: (last.dmgH / avg - 1) * 100, last, n: prev.length, avg } : null;
}
// lo mismo, pero solo con lo que cada uno ha publicado
function pubEntries(f) {
  const per = {};
  for (const [cid, d] of Object.entries(S.pub)) {
    const es = (d.es || []).filter(e => (!f.hunt || e.hunt === f.hunt) && (!f.from || e.date >= f.from));
    if (es.length) per[cid] = es;
  }
  return per;
}
function computeRanking(f, pub) {
  const st = settings();
  const per = pub ? pubEntries(f) : rankEntries(f);
  const rows = [];
  for (const [cid, es] of Object.entries(per)) {
    const ch = (pub ? S.pub : S.chars)[cid] || { name: cid };
    const voc = ch.voc || null;
    if (f.voc && voc !== f.voc) continue;
    const m = metricAvg(es);
    const sk = E.skillScore(m, st.weights);
    const logS = es.reduce((a, e) => a + e.logS, 0);
    const d = dmgOf(es), fo = formaOf(es);
    const r = { cid, ch, voc, m, skill: sk.score, cov: sk.coverage, logS, dmgH: d.v, dmgSrc: d.src, forma: fo ? fo.v : null, formaInfo: fo, n: es.length, hunts: [...new Set(es.map(e => e.hunt))], prior: es.every(e => e.prior) };
    r.why = r.skill == null || r.cov < 50 ? 'metricas' : logS < st.minLogS ? 'poco' : '';
    r.total = r.why ? null : r.skill;
    rows.push(r);
  }
  const key = f.sort || 'total';
  const val = r => key === 'total' ? r.total : key === 'dmgH' ? r.dmgH : key === 'forma' ? r.forma : key === 'logS' ? r.logS : r.m[key];
  rows.sort((a, b) => { const x = val(a), y = val(b); if (x == null && y == null) return (b.skill || 0) - (a.skill || 0) || (b.dmgH || 0) - (a.dmgH || 0); if (x == null) return 1; if (y == null) return -1; return y - x; });
  rows.forEach(r => { r.sortVal = val(r); });
  return rows;
}
const formaSpan = v => v == null ? '<span class="muted">—</span>' : `<span class="${v >= 3 ? 'up' : v <= -3 ? 'down' : ''}">${v >= 0 ? '+' : '−'}${fmt(Math.abs(v), 1)}%</span>`;
function hunts() {
  const h = new Set();
  Object.values(S.sessions).forEach(s => s.hunt && h.add(s.hunt));
  Object.values(S.creatures).forEach(c => c.hunt && h.add(c.hunt));
  return [...h].sort();
}


/* Explicación de la nota, en español o en inglés */
function explainHtml(lang, st) {
  const w = st.weights;
  const tot = SK.reduce((a, k) => a + (w[k] || 0), 0) || 1;
  const maxPct = 100 / st.atkCd, ex = 39, minL = dur(st.minLogS);
  const T = lang === 'en' ? {
    label: { ritmo: 'Rhythm (Ritmo)', actividad: 'Activity (Actividad)', curas: 'Useful heals (Curas útiles)', reaccion: 'Reaction (Reacción)', supervivencia: 'Survival (Supervivencia)', area: 'Area (Área)', desperdicio: 'Waste (Desperdicio)' },
    what: {
      ritmo: `In what % of combat seconds they cast an attack spell, compared with the most possible (with a ${st.atkCd} s cooldown, 1 every ${st.atkCd} seconds, so ${fmt(maxPct, 0)}%). Attacking in ${ex}% of the seconds gives ${fmt(ex / maxPct * 100, 0)}.`,
      actividad: 'Combat seconds in which they do something (attack, heal, potion, support) against the seconds they stand still.',
      curas: 'Of their heals, how many actually heal, and are not cast at full health.',
      reaccion: `When they are missing more than ${st.dangerPct}% of their health, in how many of those seconds they heal, and how fast. For a druid, healing the team (exura sio on someone else, area heals) also counts: keeping the knight alive comes first.`,
      supervivencia: `Few close calls (losing more than ${st.nearPct}% of their health) and little time below half health, judged by vocation: a blocking knight is expected to have more close calls than a mage (base strictness ${fmt(st.survivalK, 1)}, higher is more lenient: knight ×2, monk ×1.5, paladin ×1, sorcerer and druid ×0.8). A druid's close calls while healing the team count a quarter. Two close calls less than 30 s apart count as one, and with little log the score is softened so a single close call cannot sink it.`,
      area: 'How many monsters their area spells hit, compared with their best casts.',
      desperdicio: 'Attacks that hit nothing.'
    },
    html: `<p><b>Grade</b> = Skill: a 0–100 grade of how you play, leaving out how much damage you do. It is the average of 7 metrics, each with its own weight (you change them in Tools › Settings):</p>`,
    rest: `<h4>When there is no grade</h4>
      <p>A player needs at least ${minL} of combat with log, adding up all their hunts, and metrics worth at least half of the weights. With less, they show under "Not enough log yet" with how much they have.</p>
      <h4>Damage per hour and Form</h4>
      <p>Damage depends on vocation, team and hunt, so it is not compared between players and does not count towards the grade. Damage/h comes from the best source there is: the Party Hunt Analyser (it covers the whole hunt), then the Hunt Analyser, then the Server Log (windows of about 25 s). <b>Form</b> compares each player with themselves: damage/h in their last hunt against their average in the same hunt and from the same source.</p>
      <h4>How Reaction and Survival work</h4>
      <p>Both need to know how much health each player is missing, second by second: add up the damage they take and subtract everything that heals them. Your Server Log has that for the whole team: every hit, the heals, leech and potions. Max health is estimated from level and vocation: if you enter the real one on the character page, close calls come out more accurate.</p>
      <h4>Other things</h4>
      <ul><li>Only sessions of type "Hunt" count. Bosses, tests and archived sessions are kept but left out.</li>
      <li>Each session counts according to how much log time it has.</li>
      <li>Colours: below 25 grey, 25–49 green, 50–74 blue, 75–94 purple, 95–98 orange, 99–100 gold.</li></ul>`
  } : {
    label: SK_LABEL,
    what: {
      ritmo: `En qué % de los segundos de combate lanza un spell de ataque, frente al máximo posible (con ${st.atkCd} s de cooldown, 1 de cada ${st.atkCd} segundos: el ${fmt(maxPct, 0)}%). Atacar en el ${ex}% de los segundos da ${fmt(ex / maxPct * 100, 0)}.`,
      actividad: 'Segundos de combate en los que hace algo (atacar, curarse, poción, soporte) frente a los que está parado.',
      curas: 'De sus curas, cuántas curan de verdad y no se tiran con la vida llena.',
      reaccion: `Cuando le falta más del ${st.dangerPct}% de la vida, en cuántos de esos segundos se cura y lo rápido que lo hace. A un druid también le cuenta curar al team (exura sio a otro, curas en área): mantener vivo al knight va primero.`,
      supervivencia: `Pocos apuros (perder más del ${st.nearPct}% de la vida) y poco rato por debajo de la mitad de la vida, según la vocación: a un knight que bloquea se le esperan más apuros que a un mago (dureza base ${fmt(st.survivalK, 1)}, cuanto más alta más permisiva: knight ×2, monk ×1,5, paladin ×1, sorcerer y druid ×0,8). Los apuros de un druid mientras cura al team cuentan un cuarto. Dos apuros a menos de 30 s son uno, y con poco log la nota se suaviza para que un solo apuro no la hunda.`,
      area: 'A cuántos bichos pillan sus spells de área, comparado con sus mejores casts.',
      desperdicio: 'Ataques que no golpean a nada.'
    },
    html: `<p><b>Nota</b> = Habilidad: de 0 a 100, cómo juegas, sin contar cuánto daño haces. Es la media de 7 métricas, cada una con su peso (se cambian en Herramientas › Ajustes):</p>`,
    rest: `<h4>Cuándo no sale nota</h4>
      <p>Hace falta al menos ${minL} de combate con log, sumando todas sus cazas, y métricas que sumen al menos la mitad de los pesos. Con menos, sale en "Todavía con poco log" con lo que tiene.</p>
      <h4>Daño por hora y Forma</h4>
      <p>El daño depende de la vocación, del team y de la caza, así que no se compara entre jugadores ni cuenta en la nota. El daño/h sale de la mejor fuente que haya: el Party Hunt Analyser (cubre la caza entera), luego el Hunt Analyser y luego el Server Log (ratos de unos 25 s). <b>Forma</b> compara a cada uno consigo mismo: el daño/h de su última caza frente a su media en la misma caza y con la misma fuente.</p>
      <h4>Cómo se sacan Reacción y Supervivencia</h4>
      <p>Las dos necesitan saber cuánta vida le falta a cada jugador segundo a segundo: se suma el daño que recibe y se resta todo lo que le cura. Tu Server Log lo trae de todo el team: cada golpe, las curas, el leech y las pociones. La vida máxima se calcula por nivel y vocación: si pones la real en su ficha, las casi muertes salen más exactas.</p>
      <h4>Otras cosas</h4>
      <ul><li>Solo cuentan las sesiones de tipo "Caza". Las de boss, las pruebas y las archivadas se guardan, pero no cuentan.</li>
      <li>Cada sesión pesa según el rato con log que tiene.</li>
      <li>Colores: menos de 25 gris, 25–49 verde, 50–74 azul, 75–94 morado, 95–98 naranja, 99–100 oro.</li></ul>`
  };
  return T.html + `<ul class="mlist">${SK.map(k => `<li><b>${esc(T.label[k])}</b> <span class="muted">· ${fmt((w[k] || 0) / tot * 100, 0)}%</span><br>${esc(T.what[k])}</li>`).join('')}</ul>` + T.rest;
}
// las dos métricas más flojas de un jugador
const weakest = m => SK.filter(k => m[k] != null).sort((a, b) => m[a] - m[b]).slice(0, 2);
const srcShort = src => src === 'party' ? 'analyser' : src === 'hunt' ? 'Hunt Analyser' : src === 'log' ? 'tu log' : '';

const VIEWS = {};
VIEWS.ranking = function () {
  const f = S.rk, st = settings();
  const all = computeRanking(f, true);
  const pubHunts = [...new Set(Object.values(S.pub).flatMap(d => (d.es || []).map(e => e.hunt)))].filter(Boolean).sort();
  const mine = cid => !!S.chars[cid]; // solo se abre la ficha de lo tuyo
  const rows = all.filter(r => r.total != null), low = all.filter(r => r.total == null);
  const sorts = [['total', 'Nota'], ...SK.map(k => [k, SK_LABEL[k]]), ['dmgH', 'Daño/h'], ['forma', 'Forma'], ['logS', 'Min de log']];
  const loading = !S.loaded.pub && S.role !== 'anon';
  const top = rows[0];
  const filtered = f.hunt || f.voc || f.from;
  const weakTxt = r => weakest(r.m).map(k => `${SK_LABEL[k]} ${fmt(r.m[k], 0)}`).join(' · ');
  $('#view').innerHTML = `
  <h2>Ranking de habilidad</h2>
  <p class="lead">${top && rows.length > 1 && f.sort === 'total' ? `${esc(top.ch.name)} va primero con ${fmt(top.total, 0)}. ` : ''}La nota mide cómo juegas, no cuánto daño haces. Hace falta al menos ${esc(dur(st.minLogS))} de combate con log para tenerla.</p>
  <p class="small muted">${L('Solo sale quien ha decidido publicar sus datos. Lo demás es privado de cada uno.', 'Only players who chose to publish their data show up here. Everything else is private to each person.')}</p>
  <div class="row" style="margin-bottom:14px">
    <label class="f">Caza<select id="rkHunt"><option value="">Todas</option>${pubHunts.map(h => `<option ${h === f.hunt ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></label>
    <label class="f">Vocación<select id="rkVoc"><option value="">Todas</option>${Object.entries(E.VOC).map(([k, v]) => `<option value="${k}" ${k === f.voc ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></label>
    <label class="f">Desde<input type="date" id="rkFrom" value="${esc(f.from)}"></label>
    <label class="f">Ordenar por<select id="rkSort">${sorts.map(([k, l]) => `<option value="${k}" ${k === f.sort ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
  </div>
  ${loading ? '<div class="empty">Cargando…</div>' : !all.length ? `<div class="empty">${S.role === 'anon' ? L('Ahora mismo no se puede leer el ranking. Prueba en un rato.', 'The ranking cannot be read right now. Try again later.') : filtered ? L('No hay cazas publicadas con estos filtros.', 'No published hunts with these filters.') : L('Todavía no hay nadie publicado.', 'Nobody is published yet.')}</div>` : !rows.length ? `<div class="empty">Nadie tiene todavía ${esc(dur(st.minLogS))} de log${filtered ? ' con estos filtros' : ''}.</div>` : `
  <div class="panel scroll rkt" style="padding:4px 6px">
  <table class="rk">
   <thead><tr><th class="n">#</th><th>Personaje</th><th class="n">Nota</th>${SK.map(k => `<th class="n" title="${esc(SK_HELP[k])}">${esc(SK_LABEL[k])}</th>`).join('')}<th class="n">Daño/h</th><th class="n" title="Daño/h de su última caza frente a su media">Forma</th><th class="n">Min de log</th></tr></thead>
   <tbody>${rows.map((r, i) => `<tr${mine(r.cid) ? ' class="click"' : ''} data-cid="${esc(r.cid)}">
     <td class="n muted">${i + 1}</td>
     <td><b>${esc(r.ch.name || r.cid)}</b><div class="small muted">${esc(r.voc || '?')}${r.ch.level ? ' · ' + fmt(r.ch.level) : ''}${r.ch.world ? ' · ' + esc(r.ch.world) : ''}</div></td>
     <td class="n">${scoreSpan(r.total, true)}${r.cov < 100 ? `<div class="small muted">${fmt(r.cov, 0)}% datos</div>` : ''}</td>
     ${SK.map(k => `<td class="n">${scoreSpan(r.m[k])}</td>`).join('')}
     <td class="n">${fmtM(r.dmgH)}${r.dmgSrc ? `<div class="small muted">${esc(srcShort(r.dmgSrc))}</div>` : ''}</td><td class="n">${formaSpan(r.forma)}</td><td class="n">${fmt(r.logS / 60, 0)}</td></tr>`).join('')}
   </tbody></table></div>
  <div class="rkc">${rows.map((r, i) => `<a class="panel rcard"${mine(r.cid) ? ` href="#pj-${esc(r.cid)}"` : ''}>
    <span class="rn muted">${i + 1}</span>
    <span class="rb"><b>${esc(r.ch.name || r.cid)}</b><span class="small muted">${esc(r.voc || '?')}${r.ch.level ? ' · ' + fmt(r.ch.level) : ''} · ${fmt(r.logS / 60, 0)} min de log</span>
      <span class="small">Más flojo: ${esc(weakTxt(r))}</span>
      <span class="small muted">Daño/h ${fmtM(r.dmgH)}${r.dmgSrc ? ' (' + esc(srcShort(r.dmgSrc)) + ')' : ''} · Forma ${formaSpan(r.forma)}</span></span>
    <span class="big">${scoreSpan(r.total)}</span></a>`).join('')}</div>`}
  ${low.length ? `<h3>Todavía con poco log</h3>
  <p class="lead">Sin nota hasta tener ${esc(dur(st.minLogS))} de combate con log y métricas suficientes.</p>
  <div class="grid3">${low.map(r => `<a class="panel"${mine(r.cid) ? ` href="#pj-${esc(r.cid)}"` : ''} style="text-decoration:none;color:inherit;display:block"><b>${esc(r.ch.name || r.cid)}</b><div class="small muted">${esc(vocLabel(r.voc))}${r.ch.level ? ' · nivel ' + fmt(r.ch.level) : ''}</div>
    <div class="small" style="margin-top:6px">${r.why === 'poco' ? `${esc(dur(r.logS))} de ${esc(dur(st.minLogS))}` : r.logS ? `${esc(dur(r.logS))} de log, faltan métricas` : 'Sin log con métricas'}${r.skill != null ? ` · habilidad provisional ${fmt(r.skill, 0)}` : ''}</div>
    <div class="tr lbar"><i style="width:${Math.min(100, r.logS / st.minLogS * 100)}%"></i></div></a>`).join('')}</div>` : ''}
  <details class="panel explain" style="margin-top:12px"><summary>${L('Cómo funciona la nota', 'How the score works')}</summary>${explainHtml(LANG, st)}</details>`;
  const upd = () => { S.rk = { hunt: $('#rkHunt').value, voc: $('#rkVoc').value, from: $('#rkFrom').value, sort: $('#rkSort').value }; render(); };
  ['#rkHunt', '#rkVoc', '#rkFrom', '#rkSort'].forEach(s => { const el = $(s); if (el) el.onchange = upd; });
  $$('tr.click').forEach(tr => tr.onclick = () => { location.hash = 'pj-' + tr.dataset.cid; });
};

/* Qué días cubre de verdad cada periodo: de la descarga más cercana a hace 1, 7 o 30 días hasta la última.
   La misma regla que exp_collector.py, que ya lo manda hecho en meta.win. */
function expWin(meta, p) {
  if (meta && meta.win && meta.win[p]) return meta.win[p];
  const ds = (meta && meta.days) || [], k = { d: 1, w: 7, m: 30 }[p], n = ds.length;
  if (n < 2) return { from: null, days: 0, n: 0 };
  const end = dayNum(ds[n - 1]);
  let i = n - 2;
  if (p !== 'd') for (let j = n - 2; j >= 0; j--) if (Math.abs(end - dayNum(ds[j]) - k) < Math.abs(end - dayNum(ds[i]) - k)) i = j;
  return { from: ds[i], days: end - dayNum(ds[i]), n: n - 1 - i };
}
function expLong(p, w, asOf) {
  if (!w.from || w.days === { d: 1, w: 7, m: 30 }[p]) return EXP_PER_LONG[p];
  return L(`del ${dshort(w.from)} al ${dshort(asOf)} (${w.days} días)`, `from ${dshort(w.from)} to ${dshort(asOf)} (${w.days} days)`);
}
const gainTxt = g => !g ? '—' : g < 0 ? `<span style="color:var(--acc)">−${fmtM(-g)}</span>` : fmtM(g);

/* ================= EXP (ranking diario, semanal y mensual) ================= */
const EXP_PER = { d: 'Ayer', w: '7 días', m: '30 días' };
const EXP_PER_LONG = { d: 'ayer (entre los dos últimos server saves)', w: 'en los últimos 7 días', m: 'en los últimos 30 días' };
const EXP_VOC = { K: 'Elite Knight', P: 'Royal Paladin', D: 'Elder Druid', S: 'Master Sorcerer', M: 'Exalted Monk', N: 'Sin vocación' };
const EXP_VOC_SHORT = { K: 'EK', P: 'RP', D: 'ED', S: 'MS', M: 'EM', N: '—' };
const EXP_LOC = { 'Europe': 'Europa', 'North America': 'Norteamérica', 'South America': 'Sudamérica', 'Oceania': 'Oceanía' };
const EXP_PVP = { 'Open PvP': 'Open PvP', 'Optional PvP': 'Optional PvP (non-PvP)', 'Hardcore PvP': 'Hardcore PvP', 'Retro Open PvP': 'Retro Open PvP', 'Retro Hardcore PvP': 'Retro Hardcore PvP' };
const EXP_BE = { green: 'Verde (BattlEye desde el inicio)', yellow: 'Amarillo (BattlEye añadido después)', none: 'Sin BattlEye' };
const EXP_TYPE = { regular: 'Normal', experimental: 'Experimental' };
function expFilters() {
  if (S.ex) return S.ex.f;
  let f = null;
  try { f = JSON.parse(localStorage.getItem('tl-exp') || 'null'); } catch (e) { f = null; }
  f = Object.assign({ p: 'd', view: 'team', off: { voc: [], loc: [], pvp: [], be: [], type: [] }, worlds: [], q: '', n: 100 }, f || {});
  f.n = 100; f.q = '';
  S.ex = { f, data: {}, loading: {} };
  return f;
}
function expSave() { try { const f = S.ex.f; localStorage.setItem('tl-exp', JSON.stringify({ p: f.p, view: f.view, off: f.off, worlds: f.worlds })); } catch (e) { /* sin almacenamiento */ } }
async function expLoad(p) {
  const meta = S.expMeta;
  if (!S.db || !meta) return;
  const key = p + '|' + meta.run;
  if (S.ex.data[p] && S.ex.data[p].key === key) return;
  if (S.ex.loading[key]) return;
  S.ex.loading[key] = true;
  try {
    const snap = await S.db.collection('exprank').where('run', '==', meta.run).where('p', '==', p).get();
    const rows = [];
    snap.docs.forEach(d => {
      const doc = d.data();
      for (const [world, s] of Object.entries(doc.worlds || {})) {
        if (!s) continue;
        for (const e of String(s).split(';')) {
          const a = e.split('|');
          if (a.length < 4) continue;
          rows.push({ n: a[0], v: a[1], l: +a[2], g: +a[3], a: +a[4] || 0, w: world });
        }
      }
    });
    rows.sort((x, y) => y.g - x.g);
    S.ex.data[p] = { key, rows };
  } catch (e) {
    S.ex.data[p] = { key, rows: [], error: true };
  }
  S.ex.loading[key] = false;
  if (S.view === 'exp') render();
}
function expWorldOk(wm, f) {
  if (!wm) return false;
  const off = f.off;
  if (off.loc.includes(wm.loc) || off.pvp.includes(wm.pvp) || off.be.includes(wm.be) || off.type.includes(wm.type || 'regular')) return false;
  return true;
}
function chipGroup(key, title, opts, off) {
  return `<fieldset class="fs"><legend>${esc(title)} <button type="button" class="ghost tiny" data-all="${key}">Todos</button><button type="button" class="ghost tiny" data-none="${key}">Ninguno</button></legend><div class="chips">${opts.map(([v, l]) => `<label class="chip"><input type="checkbox" data-g="${key}" value="${esc(v)}" ${off.includes(v) ? '' : 'checked'}> ${esc(l)}</label>`).join('')}</div></fieldset>`;
}
// guilds de tus personajes (la del campo Guild de su ficha) y las que trae el volcado
function expGuilds(meta) {
  const g = new Set(Object.keys((meta && meta.guilds) || {}));
  Object.values(S.chars).forEach(c => { if (c.rank !== false && c.guild) g.add(c.guild); });
  return [...g].sort();
}
// tabla de exp para Mi team y para la guild: filas {n, v, l, w, d, w7, m, dA, wA, mA, wr}
function expTeamTable(list, f, opts) {
  opts = opts || {};
  const g = r => r[f.p] || 0, act = r => r[f.p + 'A'], w = expWin(S.expMeta, f.p), daily = w.n === w.days;
  const rows = list.slice().sort((a, b) => g(b) - g(a) || (b.l || 0) - (a.l || 0));
  const max = Math.max(1, ...rows.map(g));
  const mine = new Set(Object.values(S.chars).filter(c => c.rank !== false).map(c => (c.name || '').toLowerCase()));
  return `<div class="panel scroll" style="padding:4px 6px"><table class="exrk">
    <thead><tr><th class="n">#</th><th>Personaje</th><th class="hm">Voc.</th><th class="n hm">Nivel</th><th>Exp ganada</th>${f.p !== 'd' ? `<th class="n">Media por día</th>${daily ? '<th class="n hm">Días jugados</th>' : ''}` : ''}${opts.worldRank ? '<th class="n hm">Puesto en su mundo</th>' : ''}</tr></thead>
    <tbody>${rows.map((r, i) => `<tr${opts.mark && mine.has(r.n.toLowerCase()) ? ' class="mine"' : ''}><td class="n muted">${i + 1}</td>
      <td><b>${esc(r.n)}</b><div class="small muted"><span class="sm">${esc(EXP_VOC_SHORT[r.v] || r.v || '')} ${fmt(r.l)} · </span>${esc(r.world || '')}</div></td>
      <td class="hm">${esc(EXP_VOC_SHORT[r.v] || r.v || '')}</td><td class="n hm">${fmt(r.l)}</td>
      <td style="min-width:150px"><div class="bar" style="grid-template-columns:minmax(0,1fr) auto"><span class="tr"><i style="width:${Math.max(1, g(r) / max * 100)}%"></i></span><span class="small"><b>${gainTxt(g(r))}</b></span></div></td>
      ${f.p !== 'd' ? `<td class="n">${w.days ? gainTxt(g(r) / w.days) : '—'}</td>${daily ? `<td class="n hm">${fmt(act(r) || 0)}</td>` : ''}` : ''}${opts.worldRank ? `<td class="n hm">${r.wr ? fmt(r.wr) : '—'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
}
VIEWS.exp = function () {
  const f = expFilters();
  const meta = S.expMeta;
  const guilds = expGuilds(meta);
  if (f.view !== 'team' && f.view !== 'all' && !guilds.includes(String(f.view).slice(2))) f.view = 'team';
  const views = [['team', isOwner() ? 'Mi team' : L('El team', 'The team')], ...guilds.map(g => ['g:' + g, g]), ['all', 'Todos los mundos']];
  const worldsMeta = (meta && meta.worlds) || {};
  const present = k => [...new Set(Object.values(worldsMeta).map(w => w[k] || (k === 'type' ? 'regular' : '')))].filter(Boolean);
  const order = (vals, map) => vals.sort((a, b) => (Object.keys(map).indexOf(a) + 1 || 99) - (Object.keys(map).indexOf(b) + 1 || 99) || a.localeCompare(b));
  const locs = order(present('loc'), EXP_LOC), pvps = order(present('pvp'), EXP_PVP), bes = order(present('be'), EXP_BE), types = order(present('type'), EXP_TYPE);
  const isAll = f.view === 'all';
  const data = S.ex.data[f.p];
  const win = expWin(meta, f.p), daily = win.n === win.days, long = expLong(f.p, win, meta && meta.asOf);
  const need = { d: 1, w: 7, m: 30 }[f.p];
  if (meta && isAll && (!data || data.key !== f.p + '|' + meta.run)) expLoad(f.p);
  const okWorld = {};
  for (const [w, wm] of Object.entries(worldsMeta)) okWorld[w] = expWorldOk(wm, f) && (!f.worlds.length || f.worlds.includes(w));
  const q = f.q.trim().toLowerCase();
  const rows = data && data.rows ? data.rows.filter(r => okWorld[r.w] && !f.off.voc.includes(r.v) && (!q || r.n.toLowerCase().includes(q))) : [];
  const shown = rows.slice(0, f.n);
  const max = shown.length ? shown[0].g : 1;
  const nWorlds = Object.values(okWorld).filter(Boolean).length;
  const trackSrc = meta && isOwner() && S.expTrack && S.expTrack.run === meta.run ? S.expTrack : meta;
  const trackAll = trackSrc && trackSrc.track ? Object.entries(trackSrc.track).map(([k, t]) => Object.assign({ name: k }, t)) : [];
  const track = trackAll.filter(t => t.found);
  const beDot = b => `<span class="bed be-${esc(b)}" title="${esc(EXP_BE[b] || b)}"></span>`;
  const status = !S.db ? '<div class="note">Sin base de datos: el ranking de exp no se puede cargar aquí.</div>'
    : !meta ? (S.loaded.expMeta ? `<div class="note"><b>Todavía no hay datos.</b> La recogida diaria descarga los highscores de cada mundo después del server save y guarda lo ganado. El primer día solo sirve de punto de partida: el ranking de "ayer" sale al segundo día, el de 7 días se completa en una semana y el de 30 días en un mes.</div>` : '<div class="empty">Cargando…</div>')
    : '';
  let body = '';
  if (meta && f.view === 'team') {
    const list = track.map(t => ({ n: t.name, v: t.voc, l: t.level, world: t.world, d: t.d, w: t.w, m: t.m, dA: t.dAct, wA: t.wAct, mA: t.mAct, wr: t[f.p + 'WorldRank'] }));
    const lost = trackAll.filter(t => !t.found).map(t => t.name).filter(Boolean);
    body = `${isOwner() ? `<h3>Mi team</h3><p class="lead">Tus personajes del ranking de habilidad, con lo que han ganado ${esc(long)}.</p>` : ''}
      ${list.length ? expTeamTable(list, f, { worldRank: true }) : `<div class="empty">${isOwner() ? 'Ninguno de tus personajes sale en el top 1000 de su mundo.' : L('No hay personajes publicados con datos de exp.', 'No published characters with exp data.')}</div>`}
      ${lost.length ? `<p class="small muted">No salen en el top 1000 de su mundo: ${esc(lost.join(', '))}.</p>` : ''}`;
  } else if (meta && f.view.startsWith('g:')) {
    const gname = f.view.slice(2), G = (meta.guilds || {})[gname];
    if (!G) body = `<div class="note">La vista de ${esc(gname)} sale a partir del próximo volcado diario (después del server save).</div>`;
    else {
      const all = (G.rows || []).map(a => ({ n: a[0], v: a[1], l: a[2], d: a[3], w: a[4], m: a[5], dA: a[6], wA: a[7], mA: a[8], world: G.world }));
      const list = all.filter(r => !q || r.n.toLowerCase().includes(q)).sort((a, b) => (b[f.p] || 0) - (a[f.p] || 0) || (b.l || 0) - (a.l || 0));
      const tot = all.reduce((a, r) => a + (r[f.p] || 0), 0);
      body = `<h3>${esc(gname)}</h3><p class="lead">${fmt(all.length)} de ${fmt(G.n)} miembros salen en el top 1000 de ${esc(G.world || 'su mundo')}; el resto no aparece en los highscores. Entre todos han ganado ${esc(fmtM(tot))} ${esc(long)}. Tus personajes van marcados.</p>
        <div class="row" style="margin:12px 0 8px"><label class="f" style="flex:1 1 16em">Buscar en la guild<input id="exQ" value="${esc(f.q)}" placeholder="Nombre"></label></div>
        ${list.length ? expTeamTable(list.slice(0, f.n), f, { mark: true }) : '<div class="empty">Nadie con ese nombre.</div>'}
        ${list.length > f.n ? `<div class="row" style="margin-top:10px"><button id="exMore">Ver 100 más</button></div>` : ''}`;
    }
  }
  $('#view').innerHTML = `
  <h2>Ranking de exp</h2>
  <p class="lead">${meta ? L(`Exp ganada ${esc(long)}. Datos del ${esc(dfmt(meta.asOf))}, tras el server save.`, win.days === need ? `Exp ganada ${esc(long)}. Datos del ${esc(dfmt(meta.asOf))}, tras el server save.` : `Exp gained ${esc(long)}. Data from ${esc(dfmt(meta.asOf))}, after the server save.`) : 'Exp ganada por día, semana y mes por tu team, tu guild y todos los mundos.'}</p>
  ${status}
  <div class="row" style="gap:10px">
  <div class="seg" role="group" aria-label="Vista">${views.map(([k, l]) => `<button type="button" data-ev="${esc(k)}" aria-pressed="${k === f.view}">${esc(l)}</button>`).join('')}</div>
  <div class="seg" role="group" aria-label="Periodo">${Object.entries(EXP_PER).map(([k, l]) => `<button type="button" data-p="${k}" aria-pressed="${k === f.p}">${esc(l)}</button>`).join('')}</div>
  </div>
  ${meta && win.days < need ? `<p class="small muted">${f.p === 'd' ? 'Primer día de datos: el ranking de ayer sale mañana.' : `Por ahora hay ${win.days} de ${need} días de datos: el periodo se irá llenando cada día.`}</p>` : ''}
  ${!isAll ? body : `
  <details class="panel" id="expF" ${S.ex.open ? 'open' : ''} style="margin:12px 0"><summary>Filtros · ${fmt(nWorlds)} mundos${f.off.voc.length ? ' · ' + (6 - f.off.voc.length) + ' vocaciones' : ''}</summary>
    ${chipGroup('voc', 'Vocación', Object.entries(EXP_VOC), f.off.voc)}
    ${locs.length ? chipGroup('loc', 'Región del servidor', locs.map(v => [v, EXP_LOC[v] || v]), f.off.loc) : ''}
    ${pvps.length ? chipGroup('pvp', 'Tipo de PvP', pvps.map(v => [v, EXP_PVP[v] || v]), f.off.pvp) : ''}
    ${bes.length ? chipGroup('be', 'BattlEye', bes.map(v => [v, EXP_BE[v] || v]), f.off.be) : ''}
    ${types.length > 1 ? chipGroup('type', 'Tipo de mundo', types.map(v => [v, EXP_TYPE[v] || v]), f.off.type) : ''}
    <fieldset class="fs"><legend>Solo estos mundos <span class="muted small">(vacío = todos los que cumplan lo de arriba)</span></legend>
      <div class="row"><input id="exW" list="exWl" placeholder="Escribe un mundo, p. ej. Peloria" style="min-width:14em"><datalist id="exWl">${Object.keys(worldsMeta).sort().map(w => `<option value="${esc(w)}">`).join('')}</datalist><button type="button" id="exWadd">Añadir</button></div>
      <div class="chips" style="margin-top:8px">${f.worlds.map(w => `<button type="button" class="chip on" data-wdel="${esc(w)}" aria-label="Quitar ${esc(w)}">${esc(w)} ✕</button>`).join('')}</div>
    </fieldset>
  </details>
  ${meta ? `<div class="row" style="margin:16px 0 8px;justify-content:space-between"><label class="f" style="flex:1 1 16em">Buscar personaje<input id="exQ" value="${esc(f.q)}" placeholder="Nombre"></label><span class="small muted">${data && data.rows ? `${fmt(rows.length)} personajes con exp en este periodo` : ''}</span></div>` : ''}
  ${!meta ? '' : !data || !data.rows ? '<div class="empty">Cargando ranking…</div>' : data.error ? '<div class="note">No se pudo cargar el ranking.</div>' : !rows.length ? '<div class="empty">Nadie cumple estos filtros en este periodo.</div>' : `
  <div class="panel scroll" style="padding:4px 6px"><table class="exrk">
    <thead><tr><th class="n">#</th><th>Personaje</th><th class="hm">Voc.</th><th class="n hm">Nivel</th><th>Exp ganada</th>${f.p !== 'd' ? `<th class="n">Media por día</th>${daily ? '<th class="n hm">Días jugados</th>' : ''}` : ''}</tr></thead>
    <tbody>${shown.map((r, i) => { const wm = worldsMeta[r.w] || {}; const mine = track.some(t => t.name === r.n); return `<tr${mine ? ' class="mine"' : ''}><td class="n muted">${i + 1}</td>
      <td><b>${esc(r.n)}</b><div class="small muted"><span class="sm">${esc(EXP_VOC_SHORT[r.v] || r.v)} ${fmt(r.l)} · </span>${beDot(wm.be)} ${esc(r.w)} · ${esc(EXP_LOC[wm.loc] || wm.loc || '')} · ${esc(wm.pvp || '')}</div></td>
      <td class="hm" title="${esc(EXP_VOC[r.v] || '')}">${esc(EXP_VOC_SHORT[r.v] || r.v)}</td><td class="n hm">${fmt(r.l)}</td>
      <td style="min-width:150px"><div class="bar" style="grid-template-columns:minmax(0,1fr) auto"><span class="tr"><i style="width:${Math.max(1, r.g / max * 100)}%"></i></span><span class="small"><b>${fmtM(r.g)}</b></span></div></td>
      ${f.p !== 'd' ? `<td class="n">${win.days ? fmtM(r.g / win.days) : '—'}</td>${daily ? `<td class="n hm">${fmt(r.a)}</td>` : ''}` : ''}</tr>`; }).join('')}</tbody></table></div>
  ${rows.length > f.n ? `<div class="row" style="margin-top:10px"><button id="exMore">Ver 100 más</button></div>` : ''}`}`}
  <details style="margin-top:20px"><summary>De dónde salen los datos</summary>
    <p class="small">Cada día, después del server save, se descargan de tibia.com (a través de TibiaData) los highscores de experiencia de todos los mundos: el top 1000 general de cada mundo, y la lista de miembros de tu guild. La exp ganada es la diferencia con el día anterior. Quien no esté en el top 1000 de su mundo no sale (GuildStats mira el top 1000 de cada vocación, así que llega a más personajes de nivel bajo); quien muere puede tener días negativos, y en 7 y 30 días cuenta la exp neta. En "Todos los mundos" se guardan los 100 mejores de cada vocación por mundo y periodo.</p>
    ${meta ? `<p class="small muted">Último volcado: ${esc(dfmt(meta.asOf))} · ${fmt(meta.nPlayers)} personajes leídos${meta.nFailed ? ` · ${fmt(meta.nFailed)} listas no se pudieron descargar` : ''}.</p>` : ''}
  </details>`;
  if (!meta && $('#expF')) $('#expF').remove();
  $$('[data-ev]').forEach(b => b.onclick = () => { f.view = b.dataset.ev; f.n = 100; f.q = ''; expSave(); render(); });
  $$('[data-p]').forEach(b => b.onclick = () => { f.p = b.dataset.p; f.n = 100; expSave(); render(); });
  const det = $('#expF'); if (det) det.ontoggle = () => { S.ex.open = det.open; };
  $$('input[data-g]').forEach(c => c.onchange = () => { const g = c.dataset.g, arr = f.off[g]; const i = arr.indexOf(c.value); if (c.checked && i >= 0) arr.splice(i, 1); if (!c.checked && i < 0) arr.push(c.value); f.n = 100; expSave(); render(); });
  $$('[data-all]').forEach(b => b.onclick = () => { f.off[b.dataset.all] = []; expSave(); render(); });
  $$('[data-none]').forEach(b => b.onclick = () => { f.off[b.dataset.none] = $$(`input[data-g="${b.dataset.none}"]`).map(c => c.value); expSave(); render(); });
  const addW = () => { const v = ($('#exW').value || '').trim(); const w = Object.keys(worldsMeta).find(x => x.toLowerCase() === v.toLowerCase()); if (!w) { toast('No conozco ese mundo'); return; } if (!f.worlds.includes(w)) f.worlds.push(w); expSave(); render(); };
  if ($('#exWadd')) { $('#exWadd').onclick = addW; $('#exW').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addW(); } }; }
  $$('[data-wdel]').forEach(b => b.onclick = () => { f.worlds = f.worlds.filter(w => w !== b.dataset.wdel); expSave(); render(); });
  const qi = $('#exQ');
  if (qi) { let t = 0; qi.oninput = () => { clearTimeout(t); t = setTimeout(() => { f.q = qi.value; f.n = 100; render(); const n = $('#exQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); }; }
  if ($('#exMore')) $('#exMore').onclick = () => { f.n += 100; render(); };
};

/* ================= TU LOG ================= */
/* ================= ESTILO DE JUEGO ================= */
const STYLE_TIP = {
  ritmo: ['Lanza el siguiente ataque en cuanto acabe el cooldown: cada hueco de 2 s sin atacar es daño perdido.', 'Cast the next attack as soon as the cooldown ends: every 2 s gap without attacking is lost damage.'],
  actividad: ['Hay segundos parado en combate. Usa los huecos para curarte, tirar poción o soporte.', 'There are idle seconds in combat. Use the gaps to heal, drink a potion or cast support.'],
  curas: ['Hay curas lanzadas con la vida llena. Guárdalas para cuando falte vida.', 'Some heals are cast at full health. Keep them for when health is missing.'],
  reaccion: ['Con mucha vida perdida, algunas curas tardan. Es lo primero que evita sustos.', 'With a lot of health missing, some heals come late. This is what avoids scares first.'],
  supervivencia: ['Hay apuros. Cúrate antes de llegar a media vida o empieza el pull con menos bichos.', 'There are close calls. Heal before half health or start the pull with fewer monsters.'],
  area: ['Tus casts pillan a menos bichos que tus mejores casts. Espera a que se junten antes de tirar los spells grandes.', 'Your casts hit fewer monsters than your best ones. Wait for them to group up before the big spells.'],
  desperdicio: ['Hay ataques que no pegan a nada. Mira la distancia y si queda algo vivo antes de lanzar.', 'Some attacks hit nothing. Check the distance and whether anything is alive before casting.']
};
// resumen de cómo juega, sumando todas sus cazas con log
function playStyle(cid) {
  const hs = logHunts(cid);
  if (!hs.length) return null;
  const w = x => logSecs(x.s, x.p) || 1, raw = k => wavg(hs, x => (x.p.raw || {})[k], w);
  const prof = dmgProfile(cid), v = (S.chars[cid] || {}).voc, m = metricAvg(hs.map(x => ({ m: x.p.m || {}, logS: logSecs(x.s, x.p) })));
  const heal = { self: 0, leech: 0, team: 0, given: 0 }, sum = o => Object.values(o || {}).reduce((a, n) => a + n, 0);
  let taunt = 0, pots = 0, secs = 0, near = 0;
  for (const { s, p } of hs) {
    const h = p.heal || {}; heal.self += h.self || 0; heal.leech += h.leech || 0; heal.team += sum(h.by); heal.given += sum(h.given);
    pots += sum(h.potions); secs += logSecs(s, p); near += (p.near || []).length;
    // el Local Chat puede cubrir más rato que el Server Log: se pasa a su tramo con los ataques
    const cs = p.casts || [], atk = cs.reduce((a, c) => a + (c.k === 'atk' ? c.casts : 0), 0);
    if (atk) taunt += cs.reduce((a, c) => a + (/^exeta (amp )?res$/.test(c.w) ? c.casts : 0), 0) * Math.min(1, ((p.raw || {}).atkCasts || 0) / atk);
  }
  return { v, n: hs.length, secs, prof, m, heal, healT: heal.self + heal.leech + heal.team, near, nearH: secs ? near / (secs / 3600) : null, pots: secs ? pots / (secs / 60) : null, taunt: secs ? taunt / (secs / 60) : 0,
    up: raw('uptimePct'), tg: raw('tgMean'), p90: raw('tgP90'), wasted: raw('wastedPct'), idle: raw('idlePct'), overheal: raw('overhealPct'), dtps: wavg(hs, x => x.p.dtps, w), share: wavg(hs, x => x.p.share, w),
    hp: (S.chars[cid] || {}).maxHp || E.maxHpFor(v, (S.chars[cid] || {}).level) };
}
function styleTags(x) {
  const t = [], maxUp = 100 / settings().atkCd;
  if (x.up != null) t.push(x.up / maxUp >= 0.75 ? L('Ataca casi sin parar', 'Attacks almost nonstop') : x.up / maxUp >= 0.6 ? L('Ritmo de ataque medio', 'Average attack pace') : L('Ataca con pausas', 'Attacks with pauses'));
  if (x.tg != null) t.push(x.tg >= 7 ? L('Pega a grupos grandes', 'Hits big groups') : x.tg >= 4 ? L('Pega a grupos medianos', 'Hits medium groups') : L('Pega a pocos bichos', 'Hits few monsters'));
  if (x.taunt >= 5) t.push(L('Controla mucho a los bichos', 'Controls the monsters a lot'));
  if (x.healT) t.push(x.heal.given > x.healT ? L('Cura al team', 'Heals the team') : x.heal.team / x.healT >= 0.3 ? L('Se apoya en el druid', 'Leans on the druid') : x.heal.self / x.healT >= 0.6 ? L('Se cura solo', 'Heals alone') : L('Cura repartida', 'Mixed healing'));
  if (x.nearH != null && x.secs >= 300) t.push(x.nearH >= 10 ? L('Juega al límite', 'Plays on the edge') : x.nearH >= 3 ? L('Algún apuro', 'Some close calls') : L('Juega seguro', 'Plays safe'));
  return t;
}
function styleHtml(cid, me) {
  const x = playStyle(cid);
  if (!x) return `<h3>${L('Estilo de juego', 'Play style')}</h3><p class="muted">${L('Hace falta una caza con Server Log para describirlo.', 'A hunt with a Server Log is needed to describe it.')}</p>`;
  const P = x.prof, pc = v => fmt(v / P.tot * 100, 0) + '%', hp = v => fmt(v / x.healT * 100, 0) + '%', maxUp = 100 / settings().atkCd;
  const li = [];
  if (x.up != null) li.push([L('Ataque', 'Attack'), L(`Ataques en el ${fmt(x.up, 0)}% de los segundos de combate; el máximo es el ${fmt(maxUp, 0)}%.${x.wasted != null ? ` El ${fmt(x.wasted, 1)}% de los ataques no pega a nada.` : ''}`, `Attacks in ${fmt(x.up, 0)}% of the combat seconds; the maximum is ${fmt(maxUp, 0)}%.${x.wasted != null ? ` ${fmt(x.wasted, 1)}% of the attacks hit nothing.` : ''}`)]);
  if (x.tg != null) li.push([L('Área', 'Area'), L(`${fmt(x.tg, 1)} bichos por cast de media; ${fmt(x.p90, 0)} en los mejores.`, `${fmt(x.tg, 1)} monsters hit per cast on average; ${fmt(x.p90, 0)} in the best ones.`)]);
  li.push([L('De dónde sale el daño', 'Where the damage comes from'), L(`Spells ${pc(P.src.spells)}, charms ${pc(P.src.charms)}, ataque básico ${pc(P.src.basic)}${P.src.reflect ? `, reflejo ${pc(P.src.reflect)}` : ''}.${P.cc != null && P.cx != null ? ` Críticos: ${fmt(P.cc, 1)}% de los golpes, con +${fmt(P.cx, 0)}% de daño.` : ''}`, `Spells ${pc(P.src.spells)}, charms ${pc(P.src.charms)}, basic attack ${pc(P.src.basic)}${P.src.reflect ? `, reflect ${pc(P.src.reflect)}` : ''}.${P.cc != null && P.cx != null ? ` Criticals: ${fmt(P.cc, 1)}% of the hits, with +${fmt(P.cx, 0)}% damage.` : ''}`)]);
  if (x.taunt >= 0.5) li.push([L('Control', 'Control'), L(`Unos ${fmt(x.taunt, 0)} exeta por minuto para que los bichos no se vayan a por los demás.`, `About ${fmt(x.taunt, 0)} exeta per minute to keep the monsters off the others.`)]);
  if (x.healT) li.push([L('Curación', 'Healing'), L(`Spells y pociones propias ${hp(x.heal.self)}, compañeros ${hp(x.heal.team)}, leech ${hp(x.heal.leech)}.${x.pots ? ` ${fmt(x.pots, 0)} pociones por minuto.` : ''}`, `Own spells and potions ${hp(x.heal.self)}, teammates ${hp(x.heal.team)}, leech ${hp(x.heal.leech)}.${x.pots ? ` ${fmt(x.pots, 0)} potions per minute.` : ''}`)]);
  if (x.dtps != null) li.push([L('Riesgo', 'Risk'), L(`${fmt(x.dtps)} de daño recibido por segundo${x.hp ? ` (el ${fmt(x.dtps / x.hp * 100, 0)}% de la vida)` : ''} y ${x.near} ${x.near === 1 ? 'apuro' : 'apuros'} en ${dur(x.secs)} de log.`, `${fmt(x.dtps)} damage taken per second${x.hp ? ` (${fmt(x.dtps / x.hp * 100, 0)}% of max health)` : ''} and ${x.near} ${x.near === 1 ? 'close call' : 'close calls'} in ${dur(x.secs)} of log.`)]);
  const ord = SK.filter(k => x.m[k] != null).sort((a, b) => x.m[b] - x.m[a]), best = ord.slice(0, 2), worst = ord.slice(2).reverse().slice(0, 2).filter(k => x.m[k] < 90);
  const met = k => `<b>${esc(L(SK_LABEL[k], (window.TL_I18N && window.TL_I18N.D[SK_LABEL[k]]) || SK_LABEL[k]))}</b> ${scoreSpan(x.m[k])}`;
  return `<div data-noi18n><h3>${me ? L('Tu estilo de juego', 'Your play style') : L('Estilo de juego', 'Play style')}</h3>
  <p class="tags">${styleTags(x).map(t => `<span class="tag">${esc(t)}</span>`).join(' ')}</p>
  <div class="grid2"><div class="panel"><h4 style="margin-top:0">${me ? L('Cómo juegas', 'How you play') : L('Cómo juega', 'How they play')}</h4><dl class="sty">${li.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div>
  <div class="panel"><h4 style="margin-top:0">${L('Con qué hace el daño', 'What deals the damage')}</h4>${barsHtml(P.spells.slice(0, 6).map(r => ({ label: r.n, v: r.dmg, text: `${fmt(r.dmg / P.tot * 100, 0)}%${r.tgt ? ' · ' + L(`${fmt(r.tgt, 1)} bichos`, `${fmt(r.tgt, 1)} mobs`) : ''}` })))}
    ${best.length ? `<h4>${L('Lo mejor', 'Best at')}</h4><p>${best.map(met).join(' · ')}</p>` : ''}
    ${worst.length ? `<h4>${L('Qué mejorar', 'What to improve')}</h4><ul class="mlist">${worst.map(k => `<li>${met(k)}<br><span class="small">${esc(L(...STYLE_TIP[k]))}</span></li>`).join('')}</ul>` : ''}</div></div>
  <p class="small muted">${L(`Sale de ${x.n} ${x.n === 1 ? 'caza' : 'cazas'} con log (${dur(x.secs)}).${x.secs < 1800 ? ' Con más log, saldrá más fiable.' : ''}`, `From ${x.n} ${x.n === 1 ? 'hunt' : 'hunts'} with log (${dur(x.secs)}).${x.secs < 1800 ? ' More log makes it more reliable.' : ''}`)}</p></div>`;
}

// personajes, quién se publica y quién tiene acceso (solo el dueño, dentro de Teams)
function peopleHtml() {
  const list = Object.entries(S.chars).sort((x, y) => (x[1].name || '').localeCompare(y[1].name || ''));
  const card = ([id, c]) => {
    const n = charSessions(id).length;
    return `<div class="panel"><a href="#pj-${esc(id)}"><b data-noi18n>${esc(c.name)}</b></a><div class="small muted">${esc(vocLabel(c.voc))}${c.level ? ' · nivel ' + fmt(c.level) : ''}${c.world ? ' · ' + esc(c.world) : ''}</div>
      <div class="small muted" style="margin:6px 0">${L(`${n} ${n === 1 ? 'sesión' : 'sesiones'}`, `${n} ${n === 1 ? 'session' : 'sessions'}`)}${c.rank === false ? L(' · fuera del ranking', ' · not ranked') : ''}</div>
      ${isOwner() ? (c.rank === false ? '' : pubToggle(id)) : `<span class="small">${S.pub[id] ? L('Sale en el ranking público', 'Shown in the public ranking') : L('Privado: no sale en el ranking', 'Private: not in the ranking')}</span>`}</div>`;
  };
  const links = Object.entries(S.links).filter(([, l]) => !l.off);
  return `<h3>${L('Personajes y quién sale en el ranking', 'Characters and who is in the ranking')}</h3>
  <p class="lead">${L('Cada persona decide si publica sus datos. Todos empiezan en privado: publica a alguien solo cuando te lo pida, y ocúltalo cuando quiera.', 'Each person decides whether to publish their data. Everyone starts private: publish someone only when they ask, and hide them whenever they want.')}</p>
  <div class="grid3">${list.map(card).join('')}</div>
  <details class="panel" style="margin-top:22px"><summary>Añadir un personaje a mano</summary>
  <p class="small muted">Se crean solos al guardar una sesión; esto es para los que aún no salen en ninguna.</p>
  <form id="newChar" data-track><div class="grid3">
    <label class="f">Nombre<input name="name" required></label>
    <label class="f">Mundo<input name="world" placeholder="Peloria"></label>
    <label class="f">Vocación<select name="voc"><option value="">?</option>${Object.entries(E.VOC).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('')}</select></label>
    <label class="f">Nivel<input name="level" type="number" min="1"></label>
    <label class="f">Guild<input name="guild"></label>
  </div><div class="row" style="margin-top:12px"><button class="primary">Añadir</button></div></form></details>
  <h3>${L('Personas con acceso a lo suyo', 'People with access to their own data')}</h3>
  <p class="lead">${L('Cada persona ve solo sus personajes y sus números. Te manda su código desde Voz, donde su main ya está verificado, y aquí lo unes a su personaje.', 'Each person sees only their own characters and numbers. They send you their code through Voz, where their main is already verified, and you link it to their character here.')}</p>
  ${links.length ? `<div class="panel">${links.map(([uid, l]) => `<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><b data-noi18n>${esc((l.chars || []).map(c => (S.chars[c] || {}).name || c).join(', '))}</b><button class="ghost tiny" data-unlink="${esc(uid)}">${L('Quitar acceso', 'Remove access')}</button></div>`).join('')}</div>` : `<p class="muted">${L('Todavía nadie.', 'Nobody yet.')}</p>`}
  <form class="panel" id="lkForm" data-track style="margin-top:10px"><div class="grid2">
    <label class="f">${L('Código de la persona', "The person's code")}<input name="uid" required autocomplete="off"></label>
    <label class="f">${L('Su personaje', 'Their character')}<select name="cid" required><option value=""></option>${list.map(([id, c]) => `<option value="${esc(id)}">${esc(c.name)}</option>`).join('')}</select></label>
  </div><div class="row" style="margin-top:10px"><button class="primary">${L('Dar acceso', 'Give access')}</button></div></form>`;
}
function bindPeople() {
  bindPub();
  $$('[data-unlink]').forEach(b => b.onclick = async () => {
    const uid = b.dataset.unlink;
    if (!(await ask(L('¿Quitar el acceso? Deja de ver sus cazas aquí; tus datos no se tocan.', 'Remove access? They stop seeing their hunts here; your data is not touched.')))) return;
    const l = Object.assign({}, S.links[uid], { off: true });
    try {
      const c = await S.db.doc('cuentas/' + uid).get();
      if (c.exists) await put('cuentas/' + uid, Object.assign({}, c.data(), { no: true })); // que no se vuelva a unir sola
      await put('links/' + uid, l); S.links = Object.assign({}, S.links, { [uid]: l }); await syncNow(); toast(L('Acceso quitado', 'Access removed')); } catch (e) { writeErr(e); }
    render();
  });
  $('#lkForm').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target), uid = String(fd.get('uid')).trim(), cid = String(fd.get('cid'));
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(uid) || !S.chars[cid]) { toast(L('Ese código no es válido', 'That code is not valid')); return; }
    if (uid === S.uid) { toast(L('Ese código es el tuyo', 'That is your own code')); return; }
    const other = Object.entries(S.links).find(([u, l]) => u !== uid && !l.off && (l.chars || []).includes(cid));
    if (other) { toast(L('Ese personaje ya es de otra persona: quítale antes el acceso', 'That character belongs to someone else: remove their access first')); return; }
    const old = S.links[uid] && !S.links[uid].off ? S.links[uid].chars || [] : [];
    const l = { chars: [...new Set([...old, cid])], at: new Date().toISOString() };
    try { await put('links/' + uid, l); S.links = Object.assign({}, S.links, { [uid]: l }); e.target.dataset.dirty = ''; await syncNow(); toast(L('Acceso dado', 'Access given')); render(); } catch (err) { writeErr(err); }
  };
  $('#newChar').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target), name = String(fd.get('name')).trim();
    if (!name) return;
    const id = slug(name);
    if (S.chars[id]) { toast('Ya existe'); return; }
    try { await put('chars/' + id, { name, world: fd.get('world') || '', voc: fd.get('voc') || '', level: +fd.get('level') || null, guild: fd.get('guild') || '', role: '', notes: '', maxHp: null, rank: true, created: new Date().toISOString() }); e.target.dataset.dirty = ''; toast('Personaje añadido'); location.hash = 'pj-' + id; } catch (err) { writeErr(err); }
  };
};

// mensaje para pedir salir o no en el ranking: lo cambia quien lleva la web
function askPubHtml(id) {
  const on = !!S.pub[id];
  return `<div class="panel" data-noi18n><b>${on ? L('Sales en el ranking público', 'You are in the public ranking') : L('No sales en el ranking: tus datos son privados', 'You are not in the ranking: your data is private')}</b>
    <p class="small muted">${L('Tú decides. Copia el mensaje y mándaselo a quien lleva la web para cambiarlo.', 'It is up to you. Copy the message and send it to the person who runs this site to change it.')}</p>
    <button type="button" class="tiny" id="askPub">${on ? L('Copiar "ya no quiero salir"', 'Copy "take me out"') : L('Copiar "quiero salir en el ranking"', 'Copy "put me in the ranking"')}</button><div id="askPubBox"></div></div>`;
}
function bindAskPub(id) {
  const b = $('#askPub'); if (!b) return;
  b.onclick = async () => {
    const n = S.chars[id].name, m = S.pub[id] ? L(`Quita a ${n} del ranking público de Tibia Logs, por favor.`, `Please take ${n} out of the Tibia Logs public ranking.`) : L(`Quiero que ${n} salga en el ranking público de Tibia Logs.`, `I want ${n} to be in the Tibia Logs public ranking.`);
    try { await navigator.clipboard.writeText(m); toast(L('Mensaje copiado', 'Message copied')); }
    catch (e) { $('#askPubBox').innerHTML = '<input readonly style="width:100%;margin-top:10px">'; const x = $('#askPubBox input'); x.value = m; x.select(); }
  };
}
// entrar y salir (la cuenta la lleva nube.js)
function bindLogin() {
  const f = $('#pwForm'); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(f);
    try { await window.TL_NUBE.login(String(fd.get('email')).trim(), String(fd.get('pw'))); } catch (err) { toast(L('Correo o contraseña incorrectos', 'Wrong email or password')); }
  };
}
function acctBtn() {
  const b = $('#acct'); if (!b || !S.db) return;
  const on = !!S.uid;
  b.hidden = false; b.textContent = on ? L('Salir', 'Sign out') : L('Entrar', 'Sign in');
  b.onclick = () => { if (on) window.TL_NUBE.logout(); else location.hash = 'tu'; };
}
VIEWS.tu = function () {
  const v = $('#view'), title = esc(mainName() || L('Tu log', 'Your log'));
  if (S.role === 'anon') { v.innerHTML = `<h2>${title}</h2><div class="empty">${L('Ahora mismo no se pueden leer tus cazas. Prueba en un rato.', 'Your hunts cannot be read right now. Try again later.')}</div>`; return; }
  if (!S.loaded.chars || !S.loaded.sessions) { v.innerHTML = '<div class="empty">Cargando…</div>'; return; }
  const id = slug(mainName());
  if (S.chars[id]) { pjView(id, true); return; }
  if (isOwner()) { v.innerHTML = `<h2>${title}</h2><div class="empty">${L('Pon tu personaje en <a href="#ajustes">Ajustes</a> y sube una caza: aquí saldrá tu resumen.', 'Set your character in <a href="#ajustes">Settings</a> and upload a hunt: your summary will show here.')}</div>`; return; }
  v.innerHTML = `<h2>${title}</h2><p class="lead">${L('Aquí verás tus cazas y tu evaluación, en privado.', 'Here you will see your hunts and your evaluation, in private.')}${S.uid ? ' ' + L('Falta unir tu cuenta con tu personaje.', 'Your account still has to be linked to your character.') : ''}</p>
      ${S.uid ? `<div class="panel"><p>${L('Copia tu código y mándaselo a quien lleva la web, desde Voz, para que sepa que eres tú.', 'Copy your code and send it to the person who runs this site, through Voz, so they know it is you.')}</p>
        <button id="uidCopy" class="primary">${L('Copiar mi código', 'Copy my code')}</button><div id="uidBox"></div></div>`
        : `<div class="panel"><p>${L('Abre Voz y pulsa <b>Tibia Logs</b>: entras solo, sin contraseña. Solo hace falta para ver lo tuyo: el ranking y la exp los ve cualquiera.', 'Open Voz and press <b>Tibia Logs</b>: you are signed in automatically, with no password. It is only needed to see your own data: anyone can see the ranking and the exp.')}</p>
        <p><a href="https://gubusre.github.io/voz-downloads/" target="_blank" rel="noopener">${L('Descargar Voz', 'Download Voz')}</a></p></div>
        <details><summary>${L('Entrar con contraseña (quien lleva la web)', 'Sign in with a password (site owner)')}</summary><form class="panel" id="pwForm"><div class="row">
          <label class="f">${L('Correo', 'Email')}<input name="email" type="email" autocomplete="username" required></label>
          <label class="f">${L('Contraseña', 'Password')}<input name="pw" type="password" autocomplete="current-password" required></label>
          <button>${L('Entrar', 'Sign in')}</button></div></form></details>`}`;
    bindLogin();
    if ($('#uidCopy')) $('#uidCopy').onclick = async () => {
      try { await navigator.clipboard.writeText(S.uid); toast(L('Código copiado', 'Code copied')); }
      catch (e) { $('#uidBox').innerHTML = '<input readonly style="width:100%;margin-top:10px">'; const x = $('#uidBox input'); x.value = S.uid; x.select(); }
  };
};

/* ================= TEAMS =================
   teams/<id>: { name, members: [personaje], created }. Solo lo lee el dueño: la colección no tiene
   regla propia en la base de datos y nada de aquí se copia a pub ni a people. */
const memberNames = ids => ids.map(c => (S.chars[c] || {}).name || c);
// partys que ya salen en las cazas y todavía no están guardadas
function teamIdeas() {
  const have = new Set(Object.values(S.teams).map(t => (t.members || []).slice().sort().join())), out = {};
  for (const s of Object.values(S.sessions)) {
    if (!counts(s)) continue;
    const ids = Object.keys(s.players || {}).filter(c => S.chars[c]).sort(), k = ids.join();
    if (ids.length < 2 || have.has(k)) continue;
    out[k] = out[k] || { ids, n: 0, date: '' };
    out[k].n++; if ((s.date || '') > out[k].date) out[k].date = s.date;
  }
  return Object.values(out).sort((a, b) => b.n - a.n || b.date.localeCompare(a.date));
}
// las cazas en las que estuvieron todos
function teamHunts(t) {
  const ms = t.members || [];
  return Object.entries(S.sessions).filter(([, s]) => counts(s) && ms.length && ms.every(c => s.players && s.players[c])).map(([id, s]) => ({ id, s, x: sesStats(s), src: ms.some(c => dmgSrcOf(s.players[c]) === 'party') ? 'party' : 'log' })).sort((a, b) => (a.s.date || '').localeCompare(b.s.date || ''));
}
function teamStats(t) {
  const hs = teamHunts(t), w = h => h.s.durS || 1;
  // el daño del log y el del analyser no se mezclan: si hay analyser, manda
  const src = hs.some(h => h.src === 'party') ? 'party' : 'log', use = hs.filter(h => h.src === src);
  const dmg = h => t.members.reduce((a, c) => a + (h.s.players[c].dmgH || 0), 0);
  const rows = t.members.map(cid => {
    const es = hs.map(h => ({ m: h.s.players[cid].m || {}, logS: logSecs(h.s, h.s.players[cid]) })), m = metricAvg(es);
    const g = f => wavg(hs, h => f(h.s.players[cid]), w), sk = E.skillScore(m, settings().weights);
    return { cid, m, skill: sk.coverage >= 50 ? sk.score : null, logS: es.reduce((a, e) => a + e.logS, 0), dmgH: wavg(use, h => h.s.players[cid].dmgH, w), healH: g(p => p.healH), dtps: g(p => p.dtps), near: hs.reduce((a, h) => a + (h.s.players[cid].near || []).length, 0) };
  });
  const tot = rows.reduce((a, r) => a + (r.dmgH || 0), 0);
  rows.forEach(r => { r.share = tot && r.dmgH ? r.dmgH / tot * 100 : null; });
  return { hs, use, src, dmg, rows, team: wavg(use, h => dmg(h) || null, w), profit: wavg(hs, h => h.x.profitH, w), head: wavg(hs, h => h.x.perHead, w), exp: wavg(hs, h => h.x.expH, w), expRaw: hs.some(h => h.x.expRaw), secs: hs.reduce((a, h) => a + (h.s.durS || 0), 0) };
}
function teamForm(id, t) {
  const cs = Object.entries(S.chars).sort((a, b) => (a[1].name || '').localeCompare(b[1].name || ''));
  return `<form id="tmForm" data-id="${esc(id || '')}" data-track data-noi18n><label class="f" style="max-width:420px">${L('Nombre del team', 'Team name')}<input name="name" required maxlength="60" value="${esc(t ? t.name : '')}" placeholder="${L('Mi team de Gloom Pillars', 'My Gloom Pillars team')}"></label>
    <fieldset class="chk"><legend>${L('Quién va', 'Who is in it')}</legend>${cs.map(([c, x]) => `<label><input type="checkbox" name="m" value="${esc(c)}" ${t && (t.members || []).includes(c) ? 'checked' : ''}> ${esc(x.name)}${x.voc ? ` <span class="muted small">${esc(x.voc)}</span>` : ''}</label>`).join('')}</fieldset>
    <button class="primary">${t ? L('Guardar cambios', 'Save changes') : L('Crear team', 'Create team')}</button></form>`;
}
async function saveTeam(id, name, members) {
  const old = id && S.teams[id];
  if (!id) { const b = slug(name); id = b; for (let i = 2; S.teams[id]; i++) id = `${b}-${i}`; }
  const t = Object.assign({}, old, { name, members, created: (old || {}).created || new Date().toISOString(), updated: new Date().toISOString() });
  try { await put('teams/' + id, t); S.teams = Object.assign({}, S.teams, { [id]: t }); toast(L('Team guardado', 'Team saved')); return id; } catch (e) { writeErr(e); return null; }
}
function bindTeamForm() {
  const f = $('#tmForm'); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(f), name = String(fd.get('name')).trim(), ms = fd.getAll('m').map(String);
    if (!name) return;
    if (ms.length < 2) { toast(L('Elige al menos dos personajes', 'Choose at least two characters')); return; }
    const id = await saveTeam(f.dataset.id, name, ms);
    if (id) { f.dataset.dirty = ''; if (location.hash === '#t-' + id) render(); else location.hash = 't-' + id; }
  };
}
VIEWS.teams = function () {
  if (!S.loaded.chars || !S.loaded.sessions || !S.loaded.teams) { $('#view').innerHTML = '<div class="empty">Cargando…</div>'; return; }
  const ts = Object.entries(S.teams).sort((a, b) => (a[1].name || '').localeCompare(b[1].name || '')), ideas = teamIdeas();
  $('#view').innerHTML = `<div data-noi18n><h2>Teams</h2>
  <p class="lead">${L('Tus partys, para analizarlas. Esto es privado: solo lo ves tú y nada de aquí sale en el ranking.', 'Your parties, to analyse them. This is private: only you see it and nothing here goes to the ranking.')}</p>
  ${ts.length ? `<div class="grid3">${ts.map(([id, t]) => { const x = teamStats(t); return `<div class="panel"><a href="#t-${esc(id)}"><b>${esc(t.name)}</b></a><div class="small muted">${esc(memberNames(t.members).join(', '))}</div>
    <div class="small" style="margin-top:8px">${x.hs.length ? `${L(`${x.hs.length} ${x.hs.length === 1 ? 'caza' : 'cazas'} juntos`, `${x.hs.length} ${x.hs.length === 1 ? 'hunt' : 'hunts'} together`)}${x.team ? ` · ${fmtM(x.team)}/h ${L('de daño', 'damage')}` : ''}${x.head != null ? ` · ${fmtSigned(x.head)}/h ${L('de profit por cabeza', 'profit each')}` : ''}` : L('Todavía sin cazas juntos', 'No hunts together yet')}</div></div>`; }).join('')}</div>` : `<div class="empty">${L('Aún no has guardado ningún team.', 'You have not saved any team yet.')}</div>`}
  ${ideas.length ? `<h3>${L('Partys que salen en tus cazas', 'Parties found in your hunts')}</h3><div class="panel">${ideas.slice(0, 8).map((i, n) => `<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div>${esc(memberNames(i.ids).join(', '))}<div class="small muted">${L(`${i.n} ${i.n === 1 ? 'caza' : 'cazas'}, la última el ${dfmt(i.date)}`, `${i.n} ${i.n === 1 ? 'hunt' : 'hunts'}, last one on ${dfmt(i.date)}`)}</div></div><button type="button" class="tiny" data-idea="${n}">${L('Analizar este team', 'Analyse this team')}</button></div>`).join('')}</div>` : ''}
  <details class="panel" style="margin-top:16px"><summary>${L('Crear un team a mano', 'Create a team by hand')}</summary>${teamForm()}</details></div>
  ${peopleHtml()}`;
  $$('[data-idea]').forEach(b => b.onclick = async () => {
    b.disabled = true;
    const i = ideas[+b.dataset.idea], cnt = {};
    Object.values(S.sessions).forEach(s => { if (counts(s) && i.ids.every(c => s.players && s.players[c])) cnt[s.hunt] = (cnt[s.hunt] || 0) + 1; });
    const h = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0], me = slug(mainName()), who = memberNames(i.ids.filter(c => c !== me)).map(n => n.split(' ')[0]);
    const id = await saveTeam('', `${h ? h[0] + ': ' : ''}${who.join(', ')}`.slice(0, 60), i.ids);
    if (id) location.hash = 't-' + id; else b.disabled = false;
  });
  bindTeamForm(); bindPeople();
};
VIEWS.t = function () {
  const id = S.param, t = S.teams[id];
  if (!t || !S.loaded.sessions || !S.loaded.chars) { $('#view').innerHTML = S.loaded.teams && S.loaded.sessions && S.loaded.chars ? `<h2>${L('Team no encontrado', 'Team not found')}</h2><p><a href="#teams">${L('Volver a Teams', 'Back to Teams')}</a></p>` : '<div class="empty">Cargando…</div>'; return; }
  const x = teamStats(t), lab = k => L(SK_LABEL[k], (window.TL_I18N && window.TL_I18N.D[SK_LABEL[k]]) || SK_LABEL[k]);
  const kp = (a, b, c) => `<div class="kpi"><span>${a}</span><b>${b}</b><span>${c || ''}</span></div>`;
  const fix = x.rows.map(r => { const k = weakest(r.m)[0]; return k && r.m[k] < 90 ? { r, k } : null; }).filter(Boolean).sort((a, b) => a.r.m[a.k] - b.r.m[b.k]);
  const nm = c => (S.chars[c] || {}).name || c;
  const ch = x.use.filter(h => x.dmg(h));
  $('#view').innerHTML = `<div data-noi18n><p class="small"><a href="#teams">← Teams</a></p><h2>${esc(t.name)}</h2>
  <p class="lead">${t.members.map(c => S.chars[c] ? `<a href="#pj-${esc(c)}">${esc(nm(c))}</a>` : esc(c)).join(', ')} <span class="tag">${L('Privado', 'Private')}</span></p>
  ${!x.hs.length ? `<div class="empty">${L('Todavía no hay ninguna caza con todos ellos. Cuando subas una, sale aquí sola.', 'There is no hunt with all of them yet. When you upload one, it shows up here by itself.')}</div>` : `
  <div class="kpis">${kp(L('Cazas juntos', 'Hunts together'), x.hs.length, dur(x.secs))}${kp(L('Daño del team', 'Team damage'), fmtM(x.team) + '/h', x.src === 'party' ? 'Party Hunt Analyser' : 'Server Log')}
    ${kp(L('Profit por cabeza', 'Profit each'), x.head == null ? '—' : fmtSigned(x.head) + '/h', x.head == null ? L('falta el analyser', 'analyser missing') : '')}${kp(L('Exp por cabeza', 'Exp each'), x.exp == null ? '—' : fmtM(x.exp) + '/h', x.exp == null ? '' : x.expRaw ? 'raw' : L('con bonus', 'with bonus'))}</div>
  <h3>${L('Cada uno en el team', 'Each one in the team')}</h3>
  <div class="panel scroll" style="padding:4px 6px"><table class="stack"><thead><tr><th>${L('Personaje', 'Character')}</th><th class="n">${L('Daño/h', 'Damage/h')}</th><th class="n">${L('% del team', '% of team')}</th><th class="n">${L('Cura/h', 'Healing/h')}</th><th class="n">${L('Recibe/s', 'Taken/s')}</th><th class="n">${L('Apuros', 'Close calls')}</th><th class="n">${L('Nota', 'Grade')}</th></tr></thead><tbody>
    ${x.rows.slice().sort((a, b) => (b.dmgH || 0) - (a.dmgH || 0)).map(r => `<tr><td><b>${esc(nm(r.cid))}</b> <span class="muted small">${esc((S.chars[r.cid] || {}).voc || '')}</span></td><td class="n">${fmtM(r.dmgH)}</td><td class="n">${pctS(r.share, 0)}</td><td class="n">${fmtM(r.healH)}</td><td class="n">${fmt(r.dtps)}</td><td class="n">${r.logS ? r.near : '—'}</td><td class="n">${scoreSpan(r.skill, true)}</td></tr>`).join('')}</tbody></table></div>
  <div class="grid2" style="margin-top:16px"><div class="panel"><h4 style="margin-top:0">${L('Reparto del daño', 'Damage split')}</h4>${barsHtml(x.rows.slice().sort((a, b) => (b.dmgH || 0) - (a.dmgH || 0)).map(r => ({ label: nm(r.cid), v: r.dmgH || 0, text: pctS(r.share, 0) })))}</div>
  <div class="panel"><h4 style="margin-top:0">${L('Qué mejorar cada uno', 'What each one can improve')}</h4>${fix.length ? `<ul class="mlist">${fix.map(({ r, k }) => `<li><b>${esc(nm(r.cid))}</b>: ${esc(lab(k))} ${scoreSpan(r.m[k])}<br><span class="small">${esc(L(...STYLE_TIP[k]))}</span></li>`).join('')}</ul>` : `<p class="muted">${L('Hace falta una caza con Server Log.', 'A hunt with a Server Log is needed.')}</p>`}</div></div>
  <h3>${L('Métricas de cada uno', 'Metrics of each one')}</h3>
  <div class="panel scroll" style="padding:4px 6px"><table class="stack"><thead><tr><th>${L('Personaje', 'Character')}</th>${SK.map(k => `<th class="n">${esc(lab(k))}</th>`).join('')}</tr></thead><tbody>${x.rows.map(r => `<tr><td><b>${esc(nm(r.cid))}</b></td>${SK.map(k => `<td class="n">${scoreSpan(r.m[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  ${ch.length >= 2 ? `<h3>${L('Evolución del daño del team', 'Team damage over time')}</h3><div id="tmChart"></div>` : ''}
  <h3>${L('Sus cazas', 'Their hunts')}</h3>
  <div class="panel scroll" style="padding:4px 6px"><table class="stack"><thead><tr><th>${L('Fecha', 'Date')}</th><th>${L('Caza', 'Hunt')}</th><th class="n">${L('Duración', 'Length')}</th><th class="n">${L('Daño del team/h', 'Team damage/h')}</th><th class="n">${L('Profit/h por cabeza', 'Profit/h each')}</th></tr></thead><tbody>
    ${x.hs.slice().reverse().map(h => `<tr class="click" data-id="${esc(h.id)}"><td><b>${esc(dfmt(h.s.date))}</b></td><td>${esc(h.s.hunt || '')}</td><td class="n">${h.s.durS ? dur(h.s.durS) : '—'}</td><td class="n">${fmtM(x.dmg(h) || null)} <span class="small muted">${h.src === 'party' ? 'analyser' : 'log'}</span></td><td class="n">${h.x.perHead == null ? '—' : fmtSigned(h.x.perHead)}</td></tr>`).join('')}</tbody></table></div>`}
  <details class="panel" style="margin-top:16px"><summary>${L('Cambiar o borrar este team', 'Edit or delete this team')}</summary>${teamForm(id, t)}<p style="margin-top:12px"><button type="button" class="ghost" id="tmDel">${L('Borrar team', 'Delete team')}</button></p></details></div>`;
  $$('tr.click').forEach(tr => tr.onclick = () => { location.hash = 's-' + tr.dataset.id; });
  if (ch.length >= 2) lineChart($('#tmChart'), { xs: ch.map(h => dayNum(h.s.date || today())), dots: true, label: L('Daño del team por hora', 'Team damage per hour'), series: [{ name: L('Daño/h', 'Damage/h'), c: 'c1', vals: ch.map(h => x.dmg(h)) }], xFmt: v => dshort(isoOf(v)), yFmt: v => fmtM(v), h: 220 });
  bindTeamForm();
  $('#tmDel').onclick = async () => {
    if (!(await ask(L(`¿Borrar el team ${t.name}? Los personajes y las cazas se quedan.`, `Delete the team ${t.name}? The characters and hunts stay.`)))) return;
    try { await del('teams/' + id); const o = Object.assign({}, S.teams); delete o[id]; S.teams = o; toast(L('Team borrado', 'Team deleted')); location.hash = 'teams'; } catch (e) { writeErr(e); }
  };
};

/* ================= SUBIR ================= */
function mergeOptions() {
  const list = Object.entries(S.sessions).sort((a, b) => (b[1].date || '').localeCompare(a[1].date || '')).slice(0, 60);
  return `<option value="">No, sesión nueva</option>` + list.map(([id, s]) => `<option value="${esc(id)}" ${id === S.up.merge ? 'selected' : ''}>${esc(dfmt(s.date))} · ${esc(s.hunt || '')} ${s.title ? '· ' + esc(s.title) : ''}</option>`).join('');
}
// lee un texto subido (log o analyser); no toca el estado de la subida
function makeItem(name, text, parsed, kind) {
  const it = { id: Math.random().toString(36).slice(2, 8), name, text, kind: kind || (parsed ? parsed.kind : E.detectKind(text)), parsed: parsed || null };
  if (!parsed) {
    if (['server', 'chat', 'mixed'].includes(it.kind)) {
      it.p = E.parseTimed(text);
      const days = [...new Set((it.p.cover || []).map(c => new Date(c[0] * 1000).toISOString().slice(0, 10)))];
      it.stats = `${fmt(it.p.timed)} líneas con hora · ${fmt(it.p.ev.length)} del Server Log · ${fmt(it.p.casts.length)} spells · ${fmt(it.p.unknown.length)} sin reconocer${it.p.hasSeconds ? '' : ' · ¡sin segundos!'}${it.p.saves > 1 ? ` · ${it.p.saves} guardados${it.p.dup ? `, ${fmt(it.p.dup)} líneas repetidas quitadas` : ''}` : ''}${it.p.dated && days.length > 1 ? ` · ${days.length} días` : ''}`;
    } else if (['party', 'hunt', 'xp'].includes(it.kind)) {
      it.parsed = E.parseAnalyser(text);
      it.parsed.kind = it.kind;
    }
  }
  if (it.parsed) {
    const a = it.parsed;
    it.stats = `${a.dur ? hm(a.dur) : 'sin duración'}${a.members && a.members.length ? ' · ' + a.members.length + ' miembros' : ''}${a.rawXpH ? ' · ' + fmtM(a.rawXpH) + ' raw/h' : ''}${a.date ? ' · ' + dfmt(a.date) : ''}`;
  }
  return it;
}
function addUpItem(name, text, parsed) {
  const it = makeItem(name, text, parsed);
  if (it.p && it.p.date && !S.up.date) S.up.date = it.p.date;
  if (it.parsed && it.parsed.date && !S.up.date) S.up.date = it.parsed.date;
  S.up.items.push(it);
  S.up.result = null;
}

/* ---------- logs en bruto: se guardan comprimidos con la sesión para poder recalcularla ---------- */
const PART = 200000;
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
async function gz(text) {
  if (typeof CompressionStream === 'undefined') return { enc: 'plain', data: text };
  const buf = await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  return { enc: 'gzip', data: b64(new Uint8Array(buf)) };
}
async function ungz(enc, data) {
  if (enc === 'plain') return data;
  return await new Response(new Blob([unb64(data)]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
// guarda los textos de la subida; devuelve su id o null si no se pudo
async function storeUpload(items) {
  if (!S.db || !items.length) return null;
  const up = today() + '-' + Math.random().toString(36).slice(2, 8);
  const meta = { v: 1, created: new Date().toISOString(), items: [] }, parts = [];
  let total = 0;
  for (const it of items) {
    if (it.text) {
      const z = await gz(it.text), n = Math.max(1, Math.ceil(z.data.length / PART)), i = meta.items.length;
      for (let j = 0; j < n; j++) parts.push({ path: `rawparts/${up}-${i}-${j}`, data: { up, i, j, d: z.data.slice(j * PART, (j + 1) * PART) } });
      meta.items.push({ name: it.name, kind: it.kind, enc: z.enc, parts: n, size: it.text.length });
      total += z.data.length;
    } else if (it.parsed) meta.items.push({ name: it.name, kind: it.kind, parsed: it.parsed, parts: 0 });
  }
  if (total > 8e6) { toast('Los logs son muy grandes para guardarlos: la sesión se guarda sin ellos'); return null; }
  try {
    for (const p of parts) { await put(p.path, p.data); await sleep(60); }
    await put('rawlogs/' + up, Object.assign(meta, { bytes: total, nParts: parts.length }));
    return up;
  } catch (e) { toast('No se pudieron guardar los logs en bruto: la sesión se guarda sin ellos'); return null; }
}
async function loadUpload(up) {
  const snap = await S.db.doc('rawlogs/' + up).get();
  if (!snap.exists) return null;
  const meta = snap.data(), items = [];
  for (let i = 0; i < meta.items.length; i++) {
    const m = meta.items[i];
    if (!m.parts) { items.push(makeItem(m.name, '', Object.assign({}, m.parsed, { kind: m.kind }), m.kind)); continue; }
    let d = '';
    for (let j = 0; j < m.parts; j++) { const ps = await S.db.doc(`rawparts/${up}-${i}-${j}`).get(); if (!ps.exists) return null; d += ps.data().d; }
    items.push(makeItem(m.name, await ungz(m.enc, d), null, m.kind));
  }
  return { meta, items };
}
async function deleteUpload(up) {
  try {
    const snap = await S.db.doc('rawlogs/' + up).get();
    if (!snap.exists) return;
    const meta = snap.data();
    for (let i = 0; i < meta.items.length; i++) for (let j = 0; j < (meta.items[i].parts || 0); j++) { await del(`rawparts/${up}-${i}-${j}`); await sleep(60); }
    await del('rawlogs/' + up);
  } catch (e) { /* se queda guardado */ }
}
function chatNames() {
  const n = new Map();
  for (const it of S.up.items) if (it.p) for (const c of it.p.casts) n.set(c.who, (n.get(c.who) || 0) + 1);
  return [...n.entries()].filter(([, c]) => c >= 5).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
VIEWS.subir = function () {
  const u = S.up;
  if (!u.date) u.date = '';
  $('#view').innerHTML = `
  <h2>Subir una caza</h2>
  <p class="lead">Arrastra los .txt del Server Log y del Local Chat, o pega el texto de los analysers (botón de copiar del cliente). La web detecta qué es cada cosa. Los logs se guardan comprimidos con la sesión, para poder recalcularla si cambia el método o los ajustes.</p>
  <details class="panel" style="margin-bottom:14px"><summary>Cómo sacar los logs de Tibia</summary>
  <ol><li>En el cliente, abre el canal Server Log y el Local Chat (con la hora activada en las opciones del chat, para que salgan los segundos).</li>
  <li>Clic derecho en la pestaña del canal → guardar el canal en un archivo. Cada guardado trae solo las últimas 1000 líneas: en el Server Log, con 4 jugadores pegando, son unos 25 segundos; en el Local Chat, unos 5 minutos. Guarda varias veces durante la caza: el archivo va sumando los guardados y la web quita las líneas repetidas y separa los días.</li>
  <li>Al acabar la caza, copia el Party Hunt Analyser y pégalo aquí: es lo único que cubre la caza entera, así que de él salen el daño/h, la curación/h y el profit. Los logs sirven para las métricas de habilidad y el detalle de spells.</li>
  <li>En los analysers (Party Hunt, Hunt y XP), usa el botón de copiar al portapapeles y pega el texto aquí.</li>
  <li>Si un compañero te pasa su Server Log y su Local Chat, súbelos como otra subida y añádelos a la misma sesión.</li></ol></details>
  <div class="grid2">
    <label class="drop" id="drop" for="upFiles"><b>Arrastra aquí los archivos</b><br><span class="muted small">o toca para elegirlos (.txt)</span><input type="file" id="upFiles" multiple accept=".txt,.log,text/plain" style="display:block;margin:10px auto 0;max-width:100%"></label>
    <div><textarea id="upPaste" placeholder="Pega aquí un log o el texto de un analyser"></textarea><div class="row" style="margin-top:8px"><button id="upAdd">Añadir texto pegado</button></div></div>
  </div>
  <div id="upItems" style="margin-top:14px"></div>
  <h3>Datos de la sesión</h3>
  <div class="panel">
    <div id="upHunts"></div>
    <div class="grid3">
      <label class="f">Fecha<input type="date" id="upDate" value="${esc(u.date)}"></label>
      <label class="f">Caza<input id="upHunt" list="huntList" value="${esc(u.hunt)}"><datalist id="huntList">${hunts().map(h => `<option value="${esc(h)}">`).join('')}</datalist></label>
      <label class="f">Tu personaje (el del Server Log) *<input id="upOwner" list="ownerList" autocomplete="off" placeholder="Ed Snake" aria-describedby="upOwnerHelp"><datalist id="ownerList"></datalist><span class="muted small" id="upOwnerHelp">El log solo dice "You": hace falta para saber de quién es.</span></label>
      <label class="f">Añadir a una sesión que ya existe<select id="upMerge">${mergeOptions()}</select></label>
      <label class="f">Tipo<select id="upType">${Object.entries(TYPE_LABEL).filter(([k]) => k !== 'archivo').map(([k, l]) => `<option value="${k}" ${k === u.type ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><span class="muted small">Boss y pruebas se guardan, pero no cuentan en el ranking.</span></label>
    </div>
    <label class="f" style="margin-top:12px;max-width:420px">Tiempo real de caza (min)<input id="upReal" type="number" inputmode="numeric" min="1" max="1440" step="1" value="${u.realMin || ''}" placeholder="Por ejemplo: 57" aria-describedby="upRealHelp"><span class="muted small" id="upRealHelp">Lo que estuvisteis cazando de verdad, sin el rato antes de empezar ni el de después. Si lo pones, el daño, la curación y la exp por hora de los analysers se calculan con este tiempo.</span></label>
    <label class="f" style="margin-top:12px">Notas<input id="upNotes" value="${esc(u.notes)}" placeholder="Por ejemplo: pull grande, sin Rudi, boost activo"></label>
    <div class="row" style="margin-top:14px"><button class="primary" id="upRun">Analizar</button><button id="upClear" class="ghost">Vaciar</button></div>
  </div>
  <div id="upPrev"></div>`;
  renderUpItems(); renderOwner(); renderHunts();
  if (u.result) renderPreview();
  const drop = $('#drop');
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); readFiles(e.dataTransfer.files); };
  $('#upFiles').onchange = e => readFiles(e.target.files);
  $('#upAdd').onclick = () => { const t = $('#upPaste').value; if (!t.trim()) return; addUpItem('Texto pegado ' + (S.up.items.length + 1), t); $('#upPaste').value = ''; afterItems(); };
  $('#upDate').onchange = e => { u.date = e.target.value; };
  $('#upHunt').oninput = e => { u.hunt = e.target.value; };
  $('#upNotes').oninput = e => { u.notes = e.target.value; };
  $('#upMerge').onchange = e => { u.merge = e.target.value; };
  $('#upType').onchange = e => { u.type = e.target.value; };
  $('#upRun').onclick = runAnalysis;
  $('#upClear').onclick = () => { S.up = newUp(u.hunt); render(); };
};
async function readFiles(list) {
  for (const f of list) {
    try { addUpItem(f.name, await f.text()); } catch (e) { toast('No se pudo leer ' + f.name); }
  }
  afterItems();
}
function afterItems() {
  S.up.upId = null;
  computeHunts();
  renderUpItems(); renderOwner(); renderHunts();
  const d = $('#upDate'); if (d && !d.value && S.up.date) d.value = S.up.date;
  $('#upPrev').innerHTML = '';
}
function savedOwner() { try { return localStorage.getItem('tl-owner') || ''; } catch (e) { return ''; } }
function renderOwner() {
  const inp = $('#upOwner'), dl = $('#ownerList'); if (!inp) return;
  const names = chatNames();
  const charNames = Object.values(S.chars).filter(c => c.rank !== false).map(c => c.name).filter(Boolean);
  dl.innerHTML = [...new Set([...names, ...charNames])].map(n => `<option value="${esc(n)}">`).join('');
  if (!S.up.owner) S.up.owner = savedOwner() || settings().main || '';
  inp.value = S.up.owner;
  inp.oninput = e => { S.up.owner = e.target.value.trim(); S.up.result = null; S.up.fileOwner = undefined; };
}
// con Server Log hace falta saber de quién es: el log solo dice "You"
function needOwner() {
  const u = S.up, inp = $('#upOwner');
  if (inp) u.owner = inp.value.trim();
  const hasServer = u.items.some(it => it.p && ['server', 'mixed'].includes(it.kind) && it.p.ev.length);
  if (hasServer && !u.owner) { toast('Pon tu personaje: el Server Log solo dice "You" y no se sabe de quién es'); if (inp) { inp.focus(); inp.setAttribute('aria-invalid', 'true'); } return false; }
  if (inp) inp.removeAttribute('aria-invalid');
  if (u.owner) { const c = Object.values(S.chars).find(x => x.name && x.name.toLowerCase() === u.owner.toLowerCase()); if (c) u.owner = c.name; try { localStorage.setItem('tl-owner', u.owner); } catch (e) { /* sin almacenamiento */ } }
  return true;
}
function renderUpItems() {
  const box = $('#upItems'); if (!box) return;
  if (!S.up.items.length) { box.innerHTML = '<p class="muted small">Aún no has añadido nada.</p>'; return; }
  const hasSrv = S.up.items.some(it => ['server', 'mixed'].includes(it.kind)), hasParty = S.up.items.some(it => it.kind === 'party');
  box.innerHTML = `${hasSrv && !hasParty ? '<p class="note small">Falta el Party Hunt Analyser de esta caza. Sin él, el daño/h sale de ratos de ~25 s de Server Log y el de tus compañeros puede salir bajo. Si lo tienes, pégalo arriba.</p>' : ''}<div class="panel">${S.up.items.map(it => `<div class="item"><div><b>${esc(it.name)}</b><div class="small muted">${esc(it.stats || '')}</div></div>
    <select data-k="${it.id}" aria-label="Tipo de texto">${Object.entries(KIND_LABEL).map(([k, l]) => `<option value="${k}" ${k === it.kind ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <button class="ghost" data-x="${it.id}" aria-label="Quitar">Quitar</button></div>`).join('')}</div>`;
  $$('[data-k]', box).forEach(s => s.onchange = () => {
    const it = S.up.items.find(i => i.id === s.dataset.k); it.kind = s.value;
    if (['server', 'chat', 'mixed'].includes(it.kind) && !it.p) it.p = E.parseTimed(it.text);
    if (['party', 'hunt', 'xp'].includes(it.kind) && !it.parsed) it.parsed = E.parseAnalyser(it.text);
    if (it.parsed && ['party', 'hunt', 'xp'].includes(it.kind)) it.parsed.kind = it.kind;
    S.up.result = null; S.up.upId = null;
    computeHunts(); renderHunts();
  });
  $$('[data-x]', box).forEach(b => b.onclick = () => { S.up.items = S.up.items.filter(i => i.id !== b.dataset.x); afterItems(); });
}

/* Junta los logs subidos: une coberturas y, si unos traen fecha y otros no, pone a los
   que no la traen en el día de la sesión */
function upLogs(all, date) {
  const items = (all || S.up.items).filter(it => it.p && ['server', 'chat', 'mixed'].includes(it.kind));
  const datedIt = items.find(it => it.p.dated && it.p.cover && it.p.cover.length);
  const day = (date === undefined ? S.up.date : date) || (datedIt ? new Date(datedIt.p.cover[0][0] * 1000).toISOString().slice(0, 10) : '');
  const shiftFor = it => (!datedIt || it.p.dated || !day) ? 0 : Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / 1000;
  let events = [], casts = [], cover = [], chatCover = [], unknown = [];
  const seen = new Set();
  let done = []; // tramos de Server Log que ya ha traído otro archivo: sus golpes no se cuentan dos veces
  for (const it of items) {
    const sh = shiftFor(it);
    const mv = x => (sh ? Object.assign({}, x, { t: x.t + sh }) : x);
    const cv = (it.p.cover || []).map(c => [c[0] + sh, c[1] + sh]);
    if (it.kind !== 'chat') {
      let evs = sh ? it.p.ev.map(mv) : it.p.ev;
      if (done.length) evs = evs.filter(e => !done.some(c => e.t >= c[0] && e.t <= c[1]));
      events = events.concat(evs); cover = cover.concat(cv);
      if (cv.length) done = E.mergeIv(done.concat(cv.map(c => c.slice())));
    }
    if (it.kind !== 'server' || it.p.casts.length) {
      for (const c0 of it.p.casts) { const c = mv(c0); const k = c.t + '|' + c.who + '|' + c.w; if (!seen.has(k)) { seen.add(k); casts.push(c); } }
      chatCover = chatCover.concat(cv);
    }
    unknown = unknown.concat(it.p.unknown.slice(0, 50));
  }
  if (items.filter(it => it.kind !== 'chat').length > 1) events.sort((x, y) => x.t - y.t);
  return { events, casts, cover: E.mergeIv(cover), chatCover: E.mergeIv(chatCover), unknown, dated: !!datedIt };
}
/* A qué partida corresponde cada analyser, por la fecha y la hora que trae.
   ix: índice de la partida · -1: es de otro momento · null: no trae fecha y no se sabe */
const isAna = it => it.parsed && ['party', 'hunt', 'xp'].includes(it.kind);
function anaSpan(p) {
  if (!p.date) return null;
  const at = hms => Date.parse(`${p.date}T${hms.padStart(8, '0')}Z`) / 1000;
  if (!p.start) return [at('00:00:00'), at('23:59:59')];
  const a = at(p.start);
  let b = p.end ? at(p.end) : a + (p.dur || 3600);
  if (b < a) b += 86400;
  return [a, b];
}
function anaMatch(items, H) {
  return (items || []).filter(isAna).map(it => {
    const w = H.some(h => h.date) ? anaSpan(it.parsed) : null;
    if (!w) return { it, ix: null };
    let ix = -1, best = 0;
    H.forEach((h, i) => { const ov = Math.min(h.b, w[1]) - Math.max(h.a, w[0]); if (h.date && ov > best) { best = ov; ix = i; } });
    return { it, ix };
  });
}
// los analysers que van con una partida: los de su hora y, si no traen fecha, todos
const anaFor = (items, H, i) => anaMatch(items, H).filter(x => x.ix === i || x.ix === null).map(x => x.it);
// sesión ya guardada con los logs de esa misma hora
function savedAs(h) {
  if (!h || !h.date) return null;
  const e = Object.entries(S.sessions).find(([, s]) => (s.raws || []).some(rw => rw.a != null && Math.min(rw.b, h.b) - Math.max(rw.a, h.a) > 0.5 * Math.min(rw.b - rw.a, h.b - h.a)));
  return e ? e[0] : null;
}
function computeHunts() {
  const u = S.up, L = upLogs();
  u.hunts = (L.events.length || L.casts.length) ? E.findHunts({ events: L.events, casts: L.casts, cover: L.cover, chatCover: L.chatCover, settings: settings() }) : [];
  u.hunts.forEach(h => { h.date = L.dated ? new Date(h.a * 1000).toISOString().slice(0, 10) : ''; });
  u.fileOwner = undefined;
  let best = 0, bs = -1;
  u.hunts.forEach((h, i) => { const sc = ((h.ownHits + h.teamHits) * 1000 + h.casts) * (savedAs(h) ? 1e-6 : 1); if (sc > bs) { bs = sc; best = i; } });
  // con un analyser con fecha, manda su partida y no la que más golpes trae
  const hit = anaMatch(u.items, u.hunts).filter(x => x.ix >= 0).map(x => x.ix);
  if (hit.length) best = hit[0];
  u.huntIx = best;
  const h = u.hunts[best];
  if (h && h.date && u.hunts.length > 1) u.date = h.date;
  if (h && u.hunts.length > 1) { const g = guessHuntName(h); if (g) u.hunt = g; }
}
// dueño del Server Log del archivo: se saca de una partida con Local Chat y vale para las demás
function fileOwner(L) {
  const u = S.up;
  if (u.fileOwner !== undefined) return u.fileOwner;
  u.fileOwner = null;
  const H = (u.hunts || []).filter(h => h.casts && h.ownHits).sort((a, b) => b.ownHits - a.ownHits).slice(0, 3);
  for (const h of H) {
    const r = analyzeHunt(L, h, { owner: '', analysers: false, noFallback: true });
    if (r.res && r.res.full && r.res.full.name !== 'Desconocido') { u.fileOwner = r.res.full.name; break; }
  }
  return u.fileOwner;
}
const huntOk = h => h.srvS >= 60 && h.ownHits + h.teamHits >= 50;
// la caza según los bichos (los de la pestaña Bichos llevan su caza)
function guessHuntName(h) {
  const cm = creatureMap(), n = {};
  for (const c of (h && h.top) || []) { const x = cm[c]; if (x && x.hunt) n[x.hunt] = (n[x.hunt] || 0) + 1; }
  const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  if (best && best[1] >= Math.ceil(((h.top || []).length || 1) / 2)) return best[0];
  return h && h.top && h.top.length ? 'Otra caza: ' + h.top.slice(0, 2).join(', ') : '';
}
function huntLabel(h) {
  const t = x => new Date(x * 1000).toISOString().slice(11, 16);
  return `${h.date ? dfmt(h.date) + ' · ' : ''}${t(h.a)}–${t(h.b)} · ${h.srvS ? dur(h.srvS) + ' de Server Log' : 'sin Server Log'}${h.chatS ? ' · ' + dur(h.chatS) + ' de Local Chat' : ''}${h.top.length ? ' · ' + h.top.slice(0, 2).join(', ') : ''}`;
}
function renderHunts() {
  const box = $('#upHunts'); if (!box) return;
  const u = S.up, H = u.hunts || [];
  if (H.length < 2) { box.innerHTML = ''; return; }
  const ok = H.filter(huntOk).length, todo = H.filter(h => huntOk(h) && !savedAs(h)).length;
  box.innerHTML = `<p class="note">Los archivos traen <b>${H.length} partidas</b> (guardados de días u horas distintos). Cada una se analiza y se guarda como una sesión aparte. ${ok < H.length ? `${H.length - ok} tienen menos de 1 minuto de Server Log o casi no hay combate: salen, pero valen poco.` : ''}</p>
  <div class="row" style="align-items:flex-end"><label class="f" style="flex:1;min-width:240px">Partida<select id="upHuntIx">${H.map((h, i) => `<option value="${i}" ${i === u.huntIx ? 'selected' : ''}>${esc(huntLabel(h))}${huntOk(h) ? '' : L(' (poco log)', ' (little log)')}${savedAs(h) ? L(' (ya guardada)', ' (already saved)') : ''}</option>`).join('')}</select></label>
  <button id="upAll" ${todo && S.db ? '' : 'disabled'}>${!todo ? L('Todas están guardadas ya', 'All of them are already saved') : todo === 1 ? L('Guardar la partida nueva', 'Save the new session') : L(`Guardar las ${todo} partidas nuevas`, `Save the ${todo} new sessions`)}</button></div>`;
  $('#upHuntIx').onchange = e => {
    u.huntIx = +e.target.value; const h = H[u.huntIx];
    if (h && h.date) { u.date = h.date; const d = $('#upDate'); if (d) d.value = h.date; }
    const g = guessHuntName(h); if (g) { u.hunt = g; const i = $('#upHunt'); if (i) i.value = g; }
    u.result = null; $('#upPrev').innerHTML = '';
  };
  $('#upAll').onclick = saveAllHunts;
}

function analyzeHunt(L, h, o) {
  const events = h ? L.events.filter(e => e.t >= h.a && e.t <= h.b) : L.events;
  const casts = h ? L.casts.filter(c => c.t >= h.a && c.t <= h.b) : L.casts;
  const ana = o.analysers ? (o.items || S.up.items).filter(isAna).map(it => Object.assign({}, it.parsed, { kind: it.kind })) : [];
  const ownerChar = o.owner ? S.chars[slug(o.owner)] : null;
  const known = Object.values(S.chars).map(c => c.name).filter(Boolean);
  ana.forEach(a => (a.members || []).forEach(m => known.push(m.name)));
  if (o.owner) known.push(o.owner);
  const st = settings();
  if (st.main) known.push(st.main);
  // al recalcular vale el nivel que tenía entonces, no el de ahora
  const lvl = c => (o.levels && o.levels[slug(c.name)]) || c.level;
  const playerInfo = {};
  Object.values(S.chars).forEach(c => { if (c.name) playerInfo[c.name.toLowerCase()] = { voc: c.voc, level: lvl(c), maxHp: c.maxHp }; });
  const run = (owner, oc) => E.analyze({ events, casts, owner: owner || null, main: st.main || '', creatures: creatureMap(), settings: st, knownPlayers: known, playerInfo,
    cover: h ? h.cover : (L.cover.length ? L.cover : null), chatCover: h ? h.chatCover : (L.chatCover.length ? L.chatCover : null),
    voc: oc && oc.voc, level: oc && lvl(oc), maxHp: oc && oc.maxHp });
  let res = null;
  if (events.length || casts.length) {
    res = run(o.owner, ownerChar);
    if (res && res.full && !o.owner && res.full.name === 'Desconocido' && !o.noFallback) {
      const fo = fileOwner(L) || st.main;
      if (fo) res = run(fo, S.chars[slug(fo)]);
    } else if (res && res.full && !o.owner) {
      const oc = S.chars[slug(res.full.name)];
      if (oc && (oc.voc || oc.level || oc.maxHp)) res = run(res.full.name, oc);
    }
  }
  // jugadores de la sesión
  const P = {}, tls = {};
  const add = (name, patch) => { const id = slug(name); P[id] = Object.assign(P[id] || { name, src: {} }, patch, { src: Object.assign({}, (P[id] || {}).src, patch.src || {}) }); return P[id]; };
  if (res && res.full) { const f = Object.assign({}, res.full); tls[slug(f.name)] = f.tl; delete f.tl; add(f.name, f); }
  if (res) res.others.forEach(x0 => { const x = Object.assign({}, x0); if (x.tl) { tls[slug(x.name)] = x.tl; delete x.tl; } add(x.name, x); });
  // daño y reparto que se ven en el Server Log: se guardan aparte para compararlos con el analyser
  if (res && res.full) {
    const team = Object.values(P).filter(p => p.src && p.src.server && (p.owner || p.team) && p.dmgOut);
    const tot = team.reduce((a, p) => a + p.dmgOut, 0);
    team.forEach(p => { p.logDmgH = p.dmgH; if (team.length >= 2 && tot) p.logShare = Math.round(p.dmgOut / tot * 1000) / 10; });
  }
  const party = ana.find(a => a.kind === 'party');
  let durS = null;
  if (party) {
    durS = party.dur || null;
    const tot = party.members.reduce((a, m) => a + (m.damage || 0), 0);
    const hh = (party.dur || 3600) / 3600;
    party.members.forEach(m => add(m.name, { src: { party: true }, team: true, dmgH: Math.round((m.damage || 0) / hh), healH: Math.round((m.healing || 0) / hh), share: tot ? Math.round(m.damage / tot * 1000) / 10 : null,
      party: { damage: m.damage, healing: m.healing, loot: m.loot, supplies: m.supplies, balance: m.balance, leader: !!m.leader } }));
  }
  const ownerName = res && res.full ? res.full.name : (o.owner || (party && (party.members.find(m => m.leader) || {}).name) || null);
  const hunt = ana.find(a => a.kind === 'hunt'), xp = ana.find(a => a.kind === 'xp');
  if (ownerName && (hunt || xp)) {
    const ow = P[slug(ownerName)] || add(ownerName, {});
    const src = xp || hunt;
    const hh = (src.dur || 3600) / 3600;
    ow.exp = { raw: src.rawXp, rawH: src.rawXpH || (src.rawXp ? Math.round(src.rawXp / hh) : null), total: src.xp, totalH: src.xpH || (src.xp ? Math.round(src.xp / hh) : null), src: xp ? 'XP Analyser' : 'Hunt Analyser' };
    if (hunt && !ow.dmgH && hunt.damage) ow.dmgH = Math.round(hunt.damage / ((hunt.dur || 3600) / 3600));
    if (hunt) ow.hunt = { loot: hunt.loot, supplies: hunt.supplies, balance: hunt.balance, damage: hunt.damage, healing: hunt.healing };
    if (!durS) durS = (xp && xp.dur) || (hunt && hunt.dur) || null;
  }
  // reparto del daño del team cuando no hay Party Analyser: con lo que se ve en el Server Log
  if (!party) Object.values(P).forEach(p => { if (p.logShare != null) p.share = p.logShare; });
  if (!durS && res) durS = res.activeS;
  if (o.realS) { applyRealTime(P, o.realS); durS = o.realS; }
  const kills = hunt && Object.keys(hunt.killed).length ? hunt.killed : (res && res.full ? res.full.kills : {});
  return { res, P, tls, party, hunt, xp, durS, kills, unknown: L.unknown, ownerName, h: h || null, logS: h ? h.srvS : null, pulls: res ? res.pulls : null, realS: o.realS || null };
}

/* Con el tiempo real de caza, los valores por hora de los analysers se rehacen con sus totales.
   Los que salen de los logs (daño/h del Server Log) usan el rato que cubre el log y no cambian. */
function applyRealTime(players, realS) {
  const hh = realS / 3600;
  for (const p of Object.values(players)) {
    if (p.party) { if (p.party.damage != null) p.dmgH = Math.round(p.party.damage / hh); if (p.party.healing != null) p.healH = Math.round(p.party.healing / hh); }
    else if (p.hunt && p.hunt.damage) { p.dmgH = Math.round(p.hunt.damage / hh); if (p.hunt.healing != null) p.healH = Math.round(p.hunt.healing / hh); }
    if (p.exp && p.exp.src !== 'Server Log') {
      if (p.exp.raw) p.exp.rawH = Math.round(p.exp.raw / hh);
      if (p.exp.total) p.exp.totalH = Math.round(p.exp.total / hh);
    }
  }
}
// los tiempos de una caza y cuál se usa para los valores por hora
function timesHtml(t) {
  const rows = [];
  if (t.realS) rows.push([L('Tiempo real de caza', 'Real hunting time'), dur(t.realS), L('lo has puesto tú', 'entered by you')]);
  if (t.party) rows.push(['Party Hunt Analyser', dur(t.party), L('desde que se abrió el analyser', 'since the analyser was opened')]);
  if (t.hunt) rows.push(['Hunt Analyser', dur(t.hunt), L('desde que se abrió el analyser', 'since the analyser was opened')]);
  if (t.xp) rows.push(['XP Analyser', dur(t.xp), L('desde que se abrió el analyser', 'since the analyser was opened')]);
  if (t.logS) rows.push([L('Con Server Log', 'With Server Log'), dur(t.logS), t.combatS ? L(`${dur(t.combatS)} en combate`, `${dur(t.combatS)} in combat`) : '']);
  if (!rows.length) return '';
  const ana = t.party || t.hunt || t.xp;
  const used = t.realS && ana ? (t.logS ? L('Los valores por hora de los analysers usan el tiempo real de caza; los de los logs, el rato con Server Log.', "The analysers' per-hour values use the real hunting time; the logs' ones use the time with Server Log.") : L('Los valores por hora usan el tiempo real de caza.', 'Per-hour values use the real hunting time.'))
    : ana ? L('Los valores por hora de los analysers usan su propia duración, que incluye el rato antes de empezar y el de después. Pon el tiempo real de caza para que salgan exactos.', "The analysers' per-hour values use their own duration, which includes the time before and after hunting. Enter the real hunting time to make them exact.")
    : L('Los valores por hora usan el rato con Server Log, sin pausas de más de 2 min.', 'Per-hour values use the time with Server Log, without pauses over 2 min.');
  return `<div class="panel times"><table><tbody>${rows.map(r => `<tr><th scope="row">${esc(r[0])}</th><td class="n"><b>${esc(r[1])}</b></td><td class="small muted">${esc(r[2])}</td></tr>`).join('')}</tbody></table><p class="small muted" style="margin:6px 0 0">${esc(used)}</p></div>`;
}

function runAnalysis() {
  const u = S.up;
  u.date = $('#upDate').value || u.date || today();
  u.hunt = $('#upHunt').value.trim();
  u.merge = $('#upMerge').value; u.notes = $('#upNotes').value;
  u.realMin = Math.max(0, Math.round(+($('#upReal') || {}).value || 0)) || null;
  if (!u.items.length) { toast('Añade primero algún log o analyser'); return; }
  if (!needOwner()) return;
  if (!u.hunts || !u.hunts.length) computeHunts();
  const L = upLogs();
  const h = u.hunts && u.hunts.length ? u.hunts[u.huntIx] || u.hunts[0] : null;
  const H = u.hunts || [], ana = h ? anaFor(u.items, H, H.indexOf(h)) : u.items;
  u.result = analyzeHunt(L, h, { owner: u.owner, analysers: true, items: ana, realS: u.realMin ? u.realMin * 60 : null });
  u.result.anaOut = u.items.filter(it => isAna(it) && !ana.includes(it));
  u.result.anaIn = ana.some(isAna);
  u.tls = u.result.tls;
  renderPreview();
}

// a quién se guarda por defecto: el dueño, su team y los del Party Analyser; los de otros teams, no
function keepDefault(id, p) {
  if (p.name === 'Desconocido') return false;
  if (p.owner || (p.src && p.src.party) || p.team === true) return true;
  if (p.team === false) return false;
  return !!S.chars[id] || !!(p.src && p.src.server);
}

function renderPreview() {
  const box = $('#upPrev'); if (!box) return;
  const r = S.up.result;
  if (!r) { box.innerHTML = ''; return; }
  const players = Object.entries(r.P);
  const unk = r.unknown;
  box.innerHTML = `
  <h3>Resultado</h3>
  ${(r.anaOut || []).map(it => `<p class="note">${L(`El analyser del ${esc(dfmt(it.parsed.date))}${it.parsed.start ? ` (${esc(it.parsed.start.slice(0, 5))}–${esc((it.parsed.end || '').slice(0, 5))})` : ''} no es de esta partida y no se ha usado.`, `The analyser from ${esc(dfmt(it.parsed.date))}${it.parsed.start ? ` (${esc(it.parsed.start.slice(0, 5))}–${esc((it.parsed.end || '').slice(0, 5))})` : ''} is not from this session and was not used.`)} ${anaMatch([it], S.up.hunts)[0].ix >= 0 ? L('Elige su partida arriba para juntarlos.', 'Choose its session above to combine them.') : L('Ningún log es de esa hora: quita los logs para guardarlo solo.', 'No log is from that time: remove the logs to save it on its own.')}</p>`).join('')}
  ${savedAs(r.h) && S.up.merge !== savedAs(r.h) ? `<p class="note">${L('Esta partida ya está guardada', 'This session is already saved')}: <a href="#s-${esc(savedAs(r.h))}">${esc(S.sessions[savedAs(r.h)].hunt || '')} · ${esc(dfmt(S.sessions[savedAs(r.h)].date))}</a>. ${L('Si la guardas otra vez como sesión nueva, contará dos veces en el ranking. Para sumarle algo, elígela en "Añadir a una sesión que ya existe".', 'If you save it again as a new session, it will count twice in the ranking. To add something to it, choose it in "Add to an existing session".')}</p>` : ''}
  ${timesHtml({ realS: r.realS, party: r.party && r.party.dur, hunt: r.hunt && r.hunt.dur, xp: r.xp && r.xp.dur, logS: r.logS, combatS: r.res && r.res.combatS })}
  ${r.res && r.res.full && r.res.ownerGuess && r.res.ownerGuess.toLowerCase() !== String(r.res.full.name).toLowerCase() ? `<p class="note">Ojo: has puesto <b>${esc(r.res.full.name)}</b>, pero por el log parece de <b>${esc(r.res.ownerGuess)}</b>: es el único del Local Chat que nunca sale en tercera persona. Si el log es suyo, cambia el nombre arriba y vuelve a analizar.</p>` : ''}
  ${r.res && r.res.full ? `<p class="lead">Server Log de <b>${esc(r.res.full.name)}</b>. ${r.logS != null ? `El Server Log cubre ${dur(r.logS)} de esta partida; ` : ''}${dur(r.res.activeS)} cazando y ${dur(r.res.combatS)} en combate. Daño/h y exp/h se calculan solo con ese rato.</p>
  ${r.logS != null && r.h && r.logS < (r.h.b - r.h.a + 1) * 0.6 ? `<p class="small muted">Cada guardado del Server Log trae solo sus últimas 1000 líneas: con 4 jugadores pegando son ~25 segundos. Lo que pasó entre guardados no está en el archivo y no cuenta. Para tener más caza, guarda el canal varias veces durante la caza: la web junta los guardados y quita lo repetido.</p>` : ''}` : r.res ? '<p class="lead">Solo hay Local Chat: salen los casts de cada jugador, pero no el daño ni las curas.</p>' : ''}
  ${!players.length ? '<div class="empty">No he encontrado jugadores. Revisa que los textos sean del Server Log, del Local Chat o de un analyser.</div>' : `
  <div class="panel scroll" style="padding:4px 6px"><table>
   <thead><tr><th>Guardar</th><th>Jugador</th><th>Fuentes</th><th>Vocación</th><th class="n">Nivel</th>${SK.map(k => `<th class="n">${esc(SK_LABEL[k])}</th>`).join('')}<th class="n">Daño/h</th><th class="n">% team</th></tr></thead>
   <tbody>${players.map(([id, p]) => { const ex = S.chars[id]; return `<tr>
     <td><input type="checkbox" data-save="${esc(id)}" ${keepDefault(id, p) ? 'checked' : ''} aria-label="Guardar ${esc(p.name)}"></td>
     <td><b>${esc(p.name)}</b>${p.owner ? ' <span class="tag">dueño del log</span>' : ''}${p.team === false ? ' <span class="tag">fuera del team</span>' : ''}${ex ? '' : ' <span class="tag">nuevo</span>'}</td>
     <td class="small">${[...new Set([p.src.server ? (p.src.spectator ? 'Server Log (sus líneas en el tuyo)' : 'Server Log') : '', p.src.chat ? 'Local Chat' : '', p.src.party ? 'Party' : '', p.exp ? p.exp.src : ''].filter(Boolean))].join(' · ')}</td>
     <td><select data-voc="${esc(id)}" aria-label="Vocación">${['', ...Object.keys(E.VOC)].map(v => `<option value="${v}" ${(v === ((ex && ex.voc) || p.voc || '')) ? 'selected' : ''}>${v || '?'}</option>`).join('')}</select></td>
     <td class="n">${fmt(p.level || (ex && ex.level))}</td>
     ${SK.map(k => `<td class="n">${scoreSpan(p.m && p.m[k])}</td>`).join('')}
     <td class="n">${fmtM(p.dmgH)}</td><td class="n">${p.share != null ? pctS(p.share) : '—'}</td></tr>`; }).join('')}</tbody></table></div>`}
  ${r.res && r.res.full ? fullSummaryHtml(r.res.full) : ''}
  ${unk.length ? `<details style="margin-top:12px"><summary>${fmt(unk.length)} líneas que no he entendido (muestra)</summary><pre class="small">${esc(unk.slice(0, 40).join('\n'))}</pre><p class="small muted">Si aquí salen líneas de daño o de curas, dímelo y amplío el lector.</p></details>` : ''}
  <div class="row" style="margin-top:16px"><button class="primary" id="upSave" ${players.length ? '' : 'disabled'}>Guardar sesión</button><span class="small muted">${S.db ? (S.up.merge ? 'Se añadirá a la sesión elegida.' : 'Se creará una sesión nueva.') : 'Sin base de datos: no se puede guardar.'}</span></div>`;
  if ($('#upSave')) $('#upSave').onclick = saveSession;
}
function fullSummaryHtml(f) {
  const t = [];
  const k = (label, val, sub) => t.push(`<div class="kpi"><span>${label}</span><b>${val}</b><span>${sub}</span></div>`);
  if (f.dmgH) k('Daño/h', fmtM(f.dmgH), f.dmgCombatH ? fmtM(f.dmgCombatH) + ' en combate' : '');
  if (f.dtps) k('Daño recibido', fmt(f.dtps) + '/s', fmtM(f.dmgIn) + ' en total');
  if (f.crit && f.crit.rate != null) k('Críticos', pctS(f.crit.rate), f.crit.extra != null ? '+' + pctS(f.crit.extra, 0) + ' de daño crítico' : '');
  if (f.heal && f.heal.overhealPct != null) k('Curas con vida llena', pctS(f.heal.overhealPct), `${fmt(f.heal.overheal)} de ${fmt(f.heal.casts)}`);
  if (f.near && (f.near.length || (f.raw && f.raw.nearPerH != null))) k('Casi muertes', fmt(f.near.length), f.raw && f.raw.nearPerH != null ? fmt(f.raw.nearPerH, 1) + ' por hora de combate' : '');
  if (f.exp && f.exp.rawH) k('Exp raw/h', fmtM(f.exp.rawH), esc(f.exp.src || ''));
  else if (f.exp && f.exp.totalH) k('Exp/h con bonus', fmtM(f.exp.totalH), esc(f.exp.src || '') + ' (prey, boosts…)');
  return t.length ? `<div class="kpis">${t.join('')}</div>` : '';
}

// junta el resultado de un análisis con la sesión que había (o con una nueva)
const ownLog = p => !!(p && p.owner && p.src && p.src.server);
function buildSession(old, r, keep, vocs, meta) {
  const ses = Object.assign({}, old, {
    date: old.date || meta.date, hunt: old.hunt || meta.hunt || 'Sin caza', notes: [old.notes, meta.notes].filter(Boolean).join(' · '),
    type: old.type || meta.type || 'caza',
    durS: r.realS || old.realS || old.durS || r.durS || null, realS: r.realS || old.realS || null, logS: old.logS || r.logS || null, combatS: old.combatS || (r.res ? r.res.combatS : null) || null,
    anaDur: Object.assign({}, old.anaDur || {}, r.party && r.party.dur ? { party: r.party.dur } : {}, r.hunt && r.hunt.dur ? { hunt: r.hunt.dur } : {}, r.xp && r.xp.dur ? { xp: r.xp.dur } : {}),
    prior: false, updated: new Date().toISOString(), created: old.created || new Date().toISOString(),
    sources: [...new Set([...(old.sources || []), ...(r.res && r.res.full ? ['Server Log'] : []), ...(r.res && r.res.others.some(o => o.src && o.src.chat) ? ['Local Chat'] : []), ...(r.party ? ['Party Hunt Analyser'] : []), ...(r.hunt ? ['Hunt Analyser'] : []), ...(r.xp ? ['XP Analyser'] : [])])],
    players: Object.assign({}, old.players || {})
  });
  if (meta.raw) ses.raws = [...(old.raws || []), meta.raw];
  if (meta.voz) { ses.voz = [...(old.voz || []), meta.voz]; ses.utc = old.utc || meta.utc; }
  if (r.party) ses.party = { dur: r.party.dur, loot: r.party.loot, supplies: r.party.supplies, balance: r.party.balance, lootType: r.party.lootType, members: r.party.members.length };
  if (r.pulls && (!old.pulls || r.pulls.fightS + r.pulls.downS > old.pulls.fightS + old.pulls.downS)) ses.pulls = r.pulls;
  if (r.kills && Object.keys(r.kills).length) ses.kills = r.kills;
  for (const [id, p] of Object.entries(r.P)) {
    if (!keep.has(id)) continue;
    const prev = ses.players[id] || {};
    if (ownLog(prev) && !ownLog(p)) continue;
    const np = Object.assign({}, prev, p, { src: Object.assign({}, prev.src || {}, p.src || {}) });
    if (prev.m && p.m) np.m = Object.assign({}, prev.m, Object.fromEntries(Object.entries(p.m).filter(([, v]) => v != null)));
    if (ownLog(p)) delete np.src.spectator;
    if (vocs[id]) np.voc = vocs[id];
    ses.players[id] = np;
  }
  return ses;
}
async function saveResult(r, keep, vocs, meta) {
  const sid = meta.merge || `${meta.date}-${slug(meta.hunt || 'caza')}-${Math.random().toString(36).slice(2, 6)}`;
  const old = meta.merge ? (S.sessions[meta.merge] || {}) : {};
  const ses = buildSession(old, r, keep, vocs, meta);
  for (const [cid, tl] of Object.entries(r.tls || {})) if (tl && keep.has(cid)) await put(`timelines/${sid}--${cid}`, { sid, cid, tl });
  await put('sessions/' + sid, ses);
  for (const [id, p] of Object.entries(ses.players)) {
    if (!keep.has(id)) continue;
    const ex = S.chars[id];
    const voc = vocs[id] || (ex && ex.voc) || p.voc || '';
    const lvl = Math.max((ex && ex.level) || 0, p.level || 0) || null;
    if (!ex) { const c = { name: p.name, voc, level: lvl, world: '', guild: '', role: '', notes: '', maxHp: null, rank: true, created: new Date().toISOString() }; await put('chars/' + id, c); S.chars[id] = c; }
    else if ((lvl && lvl !== ex.level) || (voc && voc !== ex.voc)) await put('chars/' + id, Object.assign({}, ex, { level: lvl || ex.level, voc: voc || ex.voc }));
  }
  return sid;
}
// referencia a los logs en bruto de una partida
const rawRef = (up, h, owner, ana) => up ? { up, a: h ? h.a : null, b: h ? h.b : null, owner: owner || '', ana: !!ana } : null;

async function saveSession() {
  const u = S.up, r = u.result;
  if (!S.db) { toast('Sin base de datos: no se puede guardar'); return; }
  const btn = $('#upSave'); btn.disabled = true; btn.textContent = 'Guardando…';
  try {
    const keep = new Set($$('[data-save]').filter(c => c.checked).map(c => c.dataset.save));
    const vocs = {}; $$('[data-voc]').forEach(s => { vocs[s.dataset.voc] = s.value; });
    if (!u.upId) u.upId = await storeUpload(u.items);
    const sid = await saveResult(r, keep, vocs, { date: u.date, hunt: u.hunt, notes: u.notes, merge: u.merge, type: u.type, raw: rawRef(u.upId, r.h, r.ownerName || u.owner, r.anaIn) });
    toast('Sesión guardada');
    // si el archivo tiene más partidas, se queda cargado para guardar otra
    if (u.hunts && u.hunts.length > 1) { u.result = null; u.merge = ''; location.hash = 's-' + sid; return; }
    S.up = newUp(u.hunt);
    location.hash = 's-' + sid;
  } catch (e) { writeErr(e); btn.disabled = false; btn.textContent = 'Guardar sesión'; }
}

async function saveAllHunts() {
  const u = S.up;
  if (!S.db) { toast('Sin base de datos: no se puede guardar'); return; }
  u.hunt = ($('#upHunt') || {}).value || u.hunt; u.notes = ($('#upNotes') || {}).value || '';
  if (!needOwner()) return;
  const all = u.hunts || [], H = all.filter(h => huntOk(h) && !savedAs(h));
  if (!H.length) return;
  if (!(await ask(`¿Guardar ${H.length} sesiones, una por partida? A cada una se guardan el dueño del log y su team; los de otros teams no.`))) return;
  const btn = $('#upAll'); if (btn) { btn.disabled = true; btn.textContent = 'Guardando…'; }
  const L = upLogs();
  let n = 0;
  try {
    if (!u.upId) u.upId = await storeUpload(u.items);
    for (const h of H) {
      const mine = anaMatch(u.items, all).filter(x => x.ix === all.indexOf(h)).map(x => x.it), ana = mine.length > 0;
      const r = analyzeHunt(L, h, { owner: u.owner, analysers: ana, items: mine });
      const keep = new Set(Object.entries(r.P).filter(([id, p]) => keepDefault(id, p)).map(([id]) => id));
      if (!keep.size) continue;
      await saveResult(r, keep, {}, { date: h.date || u.date || today(), hunt: guessHuntName(h) || u.hunt, notes: u.notes, merge: '', type: u.type, raw: rawRef(u.upId, h, r.ownerName || u.owner, ana) });
      n++;
      if (btn) btn.textContent = `Guardando… ${n} de ${H.length}`;
    }
    toast(`${n} sesiones guardadas`);
    S.up = newUp(u.hunt);
    location.hash = 'sesiones';
  } catch (e) { writeErr(e); if (btn) { btn.disabled = false; btn.textContent = 'Guardar todas'; } }
}

/* ---------- recalcular con los logs guardados ---------- */
async function recalcSession(sid) {
  const s = S.sessions[sid];
  if (!s || !s.raws || !s.raws.length) return false;
  const keep = new Set(Object.keys(s.players || {}));
  const vocs = {}; for (const [id, p] of Object.entries(s.players || {})) if (p.voc) vocs[id] = p.voc;
  let ses = { date: s.date, hunt: s.hunt, type: s.type, notes: s.notes, title: s.title, voz: s.voz, utc: s.utc, summary: s.summary, teamNotes: s.teamNotes, ai: s.ai, created: s.created, raws: s.raws, realS: s.realS, players: {} };
  Object.keys(ses).forEach(k => ses[k] === undefined && delete ses[k]);
  const tls = {}, raws = [];
  const levels = {}; for (const [id, p] of Object.entries(s.players || {})) if (p.level) levels[id] = p.level;
  for (const rw of s.raws) {
    const got = await loadUpload(rw.up);
    if (!got) throw new Error('faltan los logs guardados');
    const L = upLogs(got.items, s.date || '');
    let h = null, items = got.items;
    if (rw.a != null) {
      const H = E.findHunts({ events: L.events, casts: L.casts, cover: L.cover, chatCover: L.chatCover, settings: settings() });
      let best = -1;
      for (const x of H) { const ov = Math.min(x.b, rw.b) - Math.max(x.a, rw.a); if (ov > best) { best = ov; h = x; } }
      if (rw.ana) {
        H.forEach(x => { x.date = L.dated ? new Date(x.a * 1000).toISOString().slice(0, 10) : ''; });
        const m = anaMatch(got.items, H), hit = m.find(x => x.ix >= 0);
        if (hit) { h = H[hit.ix]; items = m.filter(x => x.ix === hit.ix || x.ix === null).map(x => x.it); }
      }
    }
    raws.push(h ? Object.assign({}, rw, { a: h.a, b: h.b }) : rw);
    const r = analyzeHunt(L, h, { owner: rw.owner, analysers: rw.ana, items, levels, realS: s.realS || null });
    ses = buildSession(ses, r, keep, vocs, { date: s.date, hunt: s.hunt, type: s.type });
    for (const [cid, tl] of Object.entries(r.tls || {})) if (tl && keep.has(cid) && (!tls[cid] || ownLog(r.P[cid]))) tls[cid] = tl;
  }
  for (const [id, p] of Object.entries(s.players || {})) if (!ses.players[id]) ses.players[id] = p;
  ses.raws = raws; ses.recalc = new Date().toISOString();
  for (const [cid, tl] of Object.entries(tls)) await put(`timelines/${sid}--${cid}`, { sid, cid, tl });
  S.tl = {};
  await put('sessions/' + sid, ses);
  return true;
}

/* ---------- cazas que manda Voz ----------
   La función recibir-caza comprueba la firma y las deja en vozin/<id> (solo las lee el dueño). Aquí se leen
   igual que una subida a mano y se guardan como sesión. Si un compañero ya mandó la misma caza, se juntan. */
async function vozHunt(c) {
  const items = [];
  for (const x of c.sources) {
    const u8 = new Uint8Array(await new Response(new Blob([unb64(x.data)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', u8))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (h !== x.sha256) throw new Error('un log no cuadra con su firma');
    items.push(makeItem(x.name || KIND_LABEL[x.kind] || x.kind, new TextDecoder().decode(u8), null, x.kind));
  }
  const owner = (c.player.char && c.player.char.name) || c.player.main, st = settings(), w = c.window;
  const L0 = upLogs(items, w ? w.from.slice(0, 10) : '');
  const H = L0.events.length || L0.casts.length ? E.findHunts({ events: L0.events, casts: L0.casts, cover: L0.cover, chatCover: L0.chatCover, settings: st }) : [];
  H.forEach(h => { h.date = L0.dated ? new Date(h.a * 1000).toISOString().slice(0, 10) : ''; });
  // la partida de la caza: la que más coincide con su rato
  const sec = t => Date.parse(t + 'Z') / 1000, win = w ? [sec(w.from), sec(w.to)] : null;
  const over = h => win ? Math.min(h.b, win[1]) - Math.max(h.a, win[0]) : h.b - h.a;
  const h = H.filter(x => over(x) > 0).sort((a, b) => over(b) - over(a))[0] || null;
  const r = analyzeHunt(L0, h, { owner, analysers: true, items });
  const all = Object.entries(r.P).filter(([id, p]) => keepDefault(id, p)).map(([id]) => id);
  if (!all.length) return null;
  const span = win || (h ? [h.a, h.b] : null), tz = c.client.tzOffsetMin * 60, utc = span && span.map(t => t - tz);
  const me = slug(owner), hit = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.5 * Math.min(a[1] - a[0], b[1] - b[0]);
  const found = pred => (Object.entries(S.sessions).find(([, s]) => pred(s)) || [])[0] || '';
  // la que sustituye a otra copiada a media caza se rehace en la misma sesión
  const rep = found(s => (s.voz || []).length && s.voz.every(id => (c.replaces || []).includes(id)));
  const merge = rep || (utc && found(s => s.players && s.players[me] && (s.utc ? hit(s.utc, utc) : (s.raws || []).some(rw => rw.a != null && hit([rw.a, rw.b], span))))) || '';
  if (rep) { const o = S.sessions[rep]; for (const rw of o.raws || []) await deleteUpload(rw.up); S.sessions = Object.assign({}, S.sessions, { [rep]: { created: o.created, title: o.title, notes: o.notes, type: o.type } }); }
  const prev = ((S.sessions[merge] || {}).players) || {};
  const keep = new Set(all.filter(id => ownLog(r.P[id]) || !ownLog(prev[id])));
  const g = guessHuntName(h || { top: Object.keys(r.kills || {}).slice(0, 3).map(k => k.toLowerCase()) });
  const hunt = (g && !g.startsWith('Otra caza') ? g : '') || (c.claim && c.claim.respawn) || g;
  const up = await storeUpload(items);
  const sid = await saveResult(r, keep, {}, { date: span ? new Date(span[0] * 1000).toISOString().slice(0, 10) : c.receivedAt.slice(0, 10), hunt, notes: '', merge, type: 'caza', voz: c.id, utc,
    raw: rawRef(up, h, r.ownerName || owner, items.some(isAna)) });
  S.sessions = Object.assign({}, S.sessions, { [sid]: (await S.db.doc('sessions/' + sid).get()).data() });
  const ch = S.chars[me];
  if (ch && !ch.world && !c.player.char) await put('chars/' + me, S.chars[me] = Object.assign({}, ch, { world: c.player.world || '', guild: ch.guild || c.player.guild || '' }));
  return sid;
}
async function vozImport() {
  if (!isOwner() || !['chars', 'sessions', 'settings', 'creatures'].every(k => S.loaded[k])) return;
  let n = 0, bad = 0;
  for (;;) {
    const q = await S.db.collection('vozin').where('pend', '==', 'si').orderBy('at', 'asc').limit(1).get();
    if (!q.docs.length) break;
    const d = q.docs[0], { hunt: c, at } = d.data();
    try { const sid = await vozHunt(c); await put('vozin/' + d.id, { pend: 'no', at, sid: sid || null }); if (sid) n++; }
    catch (e) { console.error(e); bad++; await put('vozin/' + d.id, { pend: 'error', at, error: String(e.message || e), hunt: c }); }
  }
  if (n || bad) toast(L(`Voz: ${n} ${n === 1 ? 'caza guardada' : 'cazas guardadas'}`, `Voz: ${n} ${n === 1 ? 'hunt' : 'hunts'} saved`) + (bad ? L(`, ${bad} con error`, `, ${bad} failed`) : ''));
}
// una sola pestaña a la vez
let vozAt = 0;
function vozSoon() {
  if (!isOwner() || Date.now() - vozAt < 60000 || !['chars', 'sessions', 'settings', 'creatures'].every(k => S.loaded[k])) return;
  vozAt = Date.now();
  const go = () => vozImport().catch(e => { console.error(e); toast(L('No se pudieron leer las cazas de Voz', 'Could not read the hunts from Voz')); });
  if (navigator.locks) navigator.locks.request('tl-voz', { ifAvailable: true }, k => k && go()); else go();
}

/* ================= SESIONES ================= */
// daño del team, profit y exp de una sesión
function sesStats(s) {
  const ps = Object.values(s.players || {});
  const wd = ps.filter(p => p.dmgH);
  const team = s.teamDmgH || (wd.length >= 2 ? wd.reduce((a, p) => a + p.dmgH, 0) : 0);
  let profitH = null, profitSrc = '', perHead = null;
  const pd = s.realS || (s.party && s.party.dur) || s.durS;
  if (s.party && s.party.balance != null && pd) {
    profitH = s.party.balance / (pd / 3600); profitSrc = 'party';
    const n = s.party.members || ps.filter(p => p.src && p.src.party).length || ps.length;
    perHead = n ? profitH / n : null;
  } else {
    const o = ps.find(p => p.hunt && p.hunt.balance != null);
    if (o && s.durS) { profitH = o.hunt.balance / (s.durS / 3600); profitSrc = 'hunt'; perHead = profitH; }
  }
  const ex = ps.map(p => p.exp).filter(Boolean);
  const raw = ex.map(e => e.rawH).filter(Boolean), tot = ex.map(e => e.totalH).filter(Boolean);
  const top = raw.length ? ex.find(e => e.rawH === Math.max(...raw)) : tot.length ? ex.find(e => e.totalH === Math.max(...tot)) : null;
  return { team, profitH, profitSrc, perHead, expH: raw.length ? Math.max(...raw) : tot.length ? Math.max(...tot) : null, expRaw: raw.length > 0, expSrc: top ? top.src : '' };
}
const fmtSigned = n => n == null || !isFinite(n) ? '—' : (n < 0 ? '−' : '') + fmtM(Math.abs(n));

VIEWS.sesiones = function () {
  const list = Object.entries(S.sessions).sort((a, b) => (b[1].date || '').localeCompare(a[1].date || '') || (b[1].created || '').localeCompare(a[1].created || ''));
  const st = list.map(([id, s]) => [id, s, sesStats(s)]);
  const prof = st.filter(([, s, x]) => counts(s) && x.profitH != null).sort((a, b) => (a[1].date || '').localeCompare(b[1].date || ''));
  const nCaza = list.filter(([, s]) => counts(s)).length;
  $('#view').innerHTML = `<h2>Sesiones</h2>
  <p class="lead">${list.length ? `${list.length} sesiones guardadas, ${nCaza} de ellas cazas que cuentan en el ranking. Toca una para ver el informe.` : 'Todavía no hay sesiones.'}</p>
  ${prof.length ? `<div class="panel"><h4 style="margin-top:0">Profit por hora del team</h4>${prof.length >= 2 ? '<div id="profChart"></div>' : ''}<p class="small muted">${prof.length === 1 ? `Solo una caza tiene profit: ${esc(dfmt(prof[0][1].date))}, ${esc(fmtSigned(prof[0][2].profitH))}/h${prof[0][2].perHead != null && prof[0][2].profitSrc === 'party' ? ` (${esc(fmtSigned(prof[0][2].perHead))}/h por persona)` : ''}. ` : ''}Sale del balance del Party Hunt Analyser (o de tu Hunt Analyser) dividido por la duración. Para tener la evolución, pega el analyser al acabar cada caza.</p></div>` : ''}
  ${!list.length ? (S.db && !S.loaded.sessions ? '<div class="empty">Cargando…</div>' : isOwner() ? '<div class="empty">Sube tu primera caza en <a href="#subir">Subir</a>.</div>' : '') : `<div class="panel scroll" style="padding:4px 6px;margin-top:14px"><table class="stack"><thead><tr><th>Fecha</th><th>Caza</th><th>Jugadores</th><th class="n">Duración</th><th class="n">Daño del team/h</th><th class="n">Profit/h</th><th class="n">Exp/h por persona</th></tr></thead><tbody>
  ${st.map(([id, s, x]) => { const ps = Object.values(s.players || {}); return `<tr class="click" data-id="${esc(id)}"><td><b>${esc(dfmt(s.date))}</b>${typeTag(s)}${s.prior ? ' <span class="tag">análisis previo</span>' : ''}</td><td>${esc(s.hunt || '')}${s.title ? `<div class="small muted">${esc(s.title)}</div>` : ''}</td><td class="small">${esc(ps.map(p => p.name).join(', '))}</td><td class="n">${s.durS ? dur(s.durS) : '—'}</td><td class="n">${x.team ? fmtM(x.team) : '—'}</td><td class="n">${x.profitH != null ? fmtSigned(x.profitH) : '—'}</td><td class="n">${x.expH ? fmtM(x.expH) + (x.expRaw ? '' : ' *') : '—'}</td></tr>`; }).join('')}
  </tbody></table></div>
  <p class="small muted">Exp/h: raw, del XP o Hunt Analyser (en party es la misma para todos). * = con bonus (prey, boosts), sacada del Server Log.</p>`}`;
  $$('tr.click').forEach(tr => tr.onclick = () => { location.hash = 's-' + tr.dataset.id; });
  if (prof.length >= 2) {
    const xs = prof.map(([, s]) => dayNum(s.date || today()));
    lineChart($('#profChart'), { xs, dots: true, label: 'Profit por hora del team por caza', series: [{ name: 'Profit/h', c: 'c3', vals: prof.map(([, , x]) => x.profitH) }], xFmt: x => dshort(isoOf(x)), yFmt: v => fmtSigned(v), h: 220, y0: false });
  }
};

// media de cada métrica de un jugador en sus otras cazas
function playerAvg(cid, notSid) {
  const es = (rankEntries({ not: notSid })[cid] || []);
  return { m: metricAvg(es), dmg: dmgOf(es), n: es.filter(e => e.logS > 0).length };
}
// sesiones con el daño del Server Log y el del Party Hunt Analyser a la vez
function dmgChecks() {
  const out = [];
  for (const [sid, s] of Object.entries(S.sessions)) for (const [cid, p] of Object.entries(s.players || {})) {
    if (p.logDmgH && p.src && p.src.party && p.dmgH) out.push({ sid, cid, name: p.name, date: s.date, spectator: !!p.src.spectator, log: p.logDmgH, ana: p.dmgH, r: p.logDmgH / p.dmgH, logShare: p.logShare, share: p.share });
  }
  return out;
}

VIEWS.s = function () {
  const id = S.param, s = S.sessions[id];
  if (!s) { $('#view').innerHTML = S.loaded.sessions || !S.db ? `<h2>Sesión no encontrada</h2><p><a href="#sesiones">Volver a sesiones</a></p>` : '<div class="empty">Cargando…</div>'; return; }
  const st = settings(), x = sesStats(s);
  const ps = Object.entries(s.players || {}).sort((a, b) => (b[1].dmgH || 0) - (a[1].dmgH || 0));
  const fulls = ps.filter(([, p]) => p.src && p.src.server);
  const sel = S.sesPick && S.sesPick.sid === id && s.players[S.sesPick.cid] ? S.sesPick.cid : (ps.find(([, p]) => p.owner && p.src && p.src.server) || fulls[0] || ps[0] || [null])[0];
  S.sesPick = { sid: id, cid: sel }; S.sesSel = sel;
  const checks = ps.filter(([, p]) => p.logDmgH && p.src && p.src.party);
  const kp = (label, val, sub) => `<div class="kpi"><span>${label}</span><b>${val}</b><span>${sub || ''}</span></div>`;
  $('#view').innerHTML = `
  <p class="small"><a href="#sesiones">← Sesiones</a></p>
  <h2>${esc(s.hunt || 'Caza')} · ${esc(dfmt(s.date))}</h2>
  <p class="lead">${[s.durS ? dur(s.durS) + ' de caza' + (s.logS && !s.party ? ' con Server Log' : '') : '', s.combatS ? dur(s.combatS) + ' en combate' : ''].filter(Boolean).join(' · ')}${typeTag(s)}${s.prior ? ' <span class="tag">análisis previo</span>' : ''}<br><span class="small">${esc((s.sources || []).join(' · '))}${s.notes ? ' · ' + esc(s.notes) : ''}</span></p>
  ${s.summary ? `<div class="note">${esc(s.summary)}</div>` : ''}
  <div class="kpis">
    ${x.team ? kp('Daño del team/h', fmtM(x.team), s.party ? 'Party Hunt Analyser' : 'Server Log') : ''}
    ${x.profitH != null ? kp('Profit/h', fmtSigned(x.profitH), x.profitSrc === 'party' ? `del team · ${fmtSigned(x.perHead)}/h por persona` : 'tuyo, del Hunt Analyser') : ''}
    ${x.expH ? kp(x.expRaw ? 'Exp raw/h por persona' : 'Exp/h con bonus', fmtM(x.expH), x.expRaw ? 'XP o Hunt Analyser' : (x.expSrc && x.expSrc !== 'Server Log' ? x.expSrc + ' (prey, boosts…)' : 'del Server Log (prey, boosts…)')) : ''}
  </div>
  <h3>${L('Tiempo', 'Time')}</h3>
  ${timesHtml({ realS: s.realS, party: (s.anaDur && s.anaDur.party) || (s.party && s.party.dur), hunt: s.anaDur && s.anaDur.hunt, xp: s.anaDur && s.anaDur.xp, logS: s.logS, combatS: s.combatS })}
  ${s.prior || !isOwner() ? '' : `<form class="row" id="realForm" style="align-items:flex-end;margin:10px 0 14px"><label class="f" style="max-width:260px">Tiempo real de caza (min)<input id="realMin" type="number" inputmode="numeric" min="1" max="1440" step="1" value="${s.realS ? Math.round(s.realS / 60) : ''}" placeholder="Por ejemplo: 57"></label><button type="submit">${s.realS ? 'Cambiar tiempo real' : 'Poner tiempo real'}</button></form>`}
  ${!isOwner() ? '' : `<div class="row" style="align-items:flex-end;margin-bottom:6px"><label class="f">Tipo de sesión<select id="sesType">${Object.entries(TYPE_LABEL).map(([k, l]) => `<option value="${k}" ${k === sesType(s) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label><span class="small muted" style="padding-bottom:12px">${esc(TYPE_HELP[sesType(s)])}</span></div>`}
  <h3>${isOwner() ? 'El team' : L('Tus números', 'Your numbers')}</h3>
  <div class="panel scroll" style="padding:4px 6px"><table>
    <thead><tr><th>Jugador</th><th class="n">Nota</th>${SK.map(k => `<th class="n">${esc(SK_LABEL[k])}</th>`).join('')}<th class="n">Daño/h</th><th>% del daño</th><th class="n">Curación/h</th></tr></thead>
    <tbody>${ps.map(([cid, p]) => { const sk = E.skillScore(p.m || {}, st.weights); return `<tr class="click" data-cid="${esc(cid)}"><td><b>${esc(p.name)}</b><div class="small muted">${esc(p.voc || (S.chars[cid] || {}).voc || '?')}${p.level ? ' · ' + fmt(p.level) : ''}${p.src && p.src.server ? (p.src.spectator ? ' · desde tu Server Log' : ' · log completo') : p.src && p.src.chat ? ' · Local Chat' : ''}${logSecs(s, p) ? ' · ' + esc(dur(logSecs(s, p))) + ' de log' : ''}</div></td>
      <td class="n">${sk.coverage >= 50 ? scoreSpan(sk.score, true) : '—'}</td>${SK.map(k => `<td class="n">${scoreSpan(p.m && p.m[k])}</td>`).join('')}
      <td class="n">${fmtM(p.dmgH)}</td><td style="min-width:120px">${p.share != null ? `<div class="bar" style="grid-template-columns:minmax(0,1fr) auto"><span class="tr"><i style="width:${p.share}%"></i></span><span class="small">${pctS(p.share)}</span></div>` : '—'}</td><td class="n">${fmtM(p.healH)}</td></tr>`; }).join('')}</tbody></table></div>
  ${s.teamNotes ? `<p class="small muted">${esc(s.teamNotes)}</p>` : ''}
  ${checks.length ? `<h3>Tu Server Log frente al Party Hunt Analyser</h3>
  <p class="lead">El analyser cubre la caza entera; el log, solo los ratos guardados. Si a tus compañeros les sale mucho menos en el log que a ti, es que no todas sus líneas de daño llegan a tu Server Log.</p>
  <div class="panel scroll" style="padding:4px 6px"><table><thead><tr><th>Jugador</th><th class="n">Daño/h en el log</th><th class="n">En el analyser</th><th class="n">Log ÷ analyser</th><th class="n">% del team en el log</th><th class="n">En el analyser</th></tr></thead><tbody>
  ${checks.map(([, p]) => `<tr><td><b>${esc(p.name)}</b><div class="small muted">${p.src.spectator ? 'sus líneas en tu log' : 'tu propio log'}</div></td><td class="n">${fmtM(p.logDmgH)}</td><td class="n">${fmtM(p.dmgH)}</td><td class="n">${pctS(p.logDmgH / p.dmgH * 100, 0)}</td><td class="n">${pctS(p.logShare)}</td><td class="n">${pctS(p.share)}</td></tr>`).join('')}</tbody></table></div>` : ''}
  ${s.kills && Object.keys(s.kills).length ? `<details style="margin-top:10px"><summary>Bichos muertos (${fmt(Object.values(s.kills).reduce((a, b) => a + b, 0))})</summary>${barsHtml(Object.entries(s.kills).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: k, v })))}</details>` : ''}
  <div id="pdetail"></div>
  ${!isOwner() ? '' : `${s.ai ? `<h3>Informe de Claude</h3>
  <div id="aiBox">${aiHtml(s.ai.text)}<p class="small muted">Escrito el ${esc(dfmt((s.ai.at || '').slice(0, 10)))}.</p></div>` : ''}
  <h3>Logs</h3>
  ${s.raws && s.raws.length ? `<p class="small muted">${L(`Los logs de esta sesión están guardados${s.recalc ? ` (recalculada el ${esc(dfmt(s.recalc.slice(0, 10)))})` : ''}. Recalcular la rehace con el método y los ajustes de ahora.`, `This session's logs are stored${s.recalc ? ` (recalculated on ${esc(dfmt(s.recalc.slice(0, 10)))})` : ''}. Recalculating redoes it with the current method and settings.`)}</p><div class="row"><button id="sesRecalc">Recalcular esta sesión</button></div>` : '<p class="small muted">Esta sesión se guardó sin los logs en bruto, así que no se puede recalcular. Si vuelves a subir sus logs, se guardan con ella.</p>'}
  <h3>Borrar</h3><div class="row"><button id="sesDel" class="ghost">Borrar esta sesión</button></div>`}`;
  $$('tr.click').forEach(tr => tr.onclick = () => { S.sesSel = tr.dataset.cid; S.sesPick = { sid: id, cid: tr.dataset.cid }; renderPlayerDetail(id); document.getElementById('pdetail').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  renderPlayerDetail(id);
  if ($('#realForm')) $('#realForm').onsubmit = async ev => {
    ev.preventDefault();
    const min = Math.round(+$('#realMin').value || 0);
    if (!(min >= 1 && min <= 1440)) { toast('Pon los minutos de caza, entre 1 y 1440'); return; }
    const ns = JSON.parse(JSON.stringify(s));
    ns.realS = min * 60; ns.durS = ns.realS; ns.updated = new Date().toISOString();
    applyRealTime(ns.players || {}, ns.realS);
    try { await put('sessions/' + id, ns); toast('Tiempo real guardado: valores por hora recalculados'); } catch (e) { writeErr(e); }
  };
  if (!isOwner()) return;

  $('#sesType').onchange = async e => { try { await put('sessions/' + id, Object.assign({}, s, { type: e.target.value, updated: new Date().toISOString() })); toast('Tipo guardado'); } catch (err) { writeErr(err); } };
  if ($('#sesRecalc')) $('#sesRecalc').onclick = async () => {
    const b = $('#sesRecalc'); b.disabled = true; b.textContent = 'Recalculando…';
    try { await recalcSession(id); toast('Sesión recalculada'); } catch (e) { toast('No se pudo recalcular: ' + (e.message || e)); b.disabled = false; b.textContent = 'Recalcular esta sesión'; }
  };
  $('#sesDel').onclick = async () => {
    if (!(await ask('¿Borrar esta sesión? Los personajes se quedan, pero sus datos de esta caza desaparecen del ranking.'))) return;
    try {
      for (const cid of Object.keys(s.players || {})) await del(`timelines/${id}--${cid}`);
      await del('sessions/' + id);
      const others = Object.entries(S.sessions).filter(([k]) => k !== id);
      for (const rw of s.raws || []) if (!others.some(([, o]) => (o.raws || []).some(x => x.up === rw.up))) await deleteUpload(rw.up);
      toast('Sesión borrada'); location.hash = 'sesiones';
    } catch (e) { writeErr(e); }
  };
};

function renderPlayerDetail(sid) {
  const s = S.sessions[sid], cid = S.sesSel, p = s && s.players && s.players[cid];
  const box = $('#pdetail'); if (!box) return;
  if (!p) { box.innerHTML = ''; return; }
  const src = p.sources || {};
  const srcTot = (src.spells || 0) + (src.basic || 0) + (src.charms || 0) + (src.reflect || 0);
  const st = settings();
  let h = `<h3>${esc(p.name)} en esta caza</h3>`;
  if (p.note) h += `<p class="note">${esc(p.note)}</p>`;
  if (p.src && p.src.spectator) h += `<p class="small muted">Sacado de las líneas de ${esc(p.name)} que salen en el Server Log de otro jugador.${p.m && p.m.reaccion == null && p.m.supervivencia == null ? ' Reacción y Supervivencia no salen: hay muy poco combate o no se ven sus curas o su leech.' : ''}${p.m && p.m.curas == null && p.raw && p.raw.healCasts ? ' Curas útiles no se calcula porque no salen sus mensajes de cura.' : ''}</p>`;
  if (p.src && p.src.server) h += fullSummaryHtml(Object.assign({ crit: {}, heal: {}, raw: {}, near: [] }, p));
  const av = playerAvg(cid, sid);
  const dl = k => { const a = av.m[k], v = p.m && p.m[k]; if (a == null || v == null || !av.n) return ''; const d = Math.round(v - a); return ` · ${d === 0 ? '±0' : (d > 0 ? '+' : '−') + fmt(Math.abs(d), 0)}`; };
  h += `<h4>Métricas de habilidad</h4>${barsHtml(SK.filter(k => p.m && p.m[k] != null).map(k => ({ label: SK_LABEL[k], v: p.m[k], text: fmt(p.m[k], 0) + dl(k), c: 'c1', title: SK_HELP[k] })))}`;
  if (av.n && SK.some(k => p.m && p.m[k] != null)) h += `<p class="small muted">${L(`El número tras el punto es la diferencia con su media en sus otras ${av.n} cazas: más es mejor que de costumbre.`, `The number after the dot is the difference from their average in their other ${av.n} hunts: higher is better than usual.`)}${p.dmgH && av.dmg.v && av.dmg.src === dmgSrcOf(p) ? ' ' + L(`Daño/h: ${fmtM(p.dmgH)} frente a ${fmtM(av.dmg.v)} de media (${formaSpan((p.dmgH / av.dmg.v - 1) * 100)}).`, `Damage/h: ${fmtM(p.dmgH)} against an average of ${fmtM(av.dmg.v)} (${formaSpan((p.dmgH / av.dmg.v - 1) * 100)}).`) : ''}</p>`;
  if (p.raw) h += LANG === 'en'
    ? `<p class="small muted">Attacks in ${pctS(p.raw.uptimePct)} of combat seconds (max ${pctS(100 / st.atkCd, 0)})${p.raw.idlePct != null ? `, idle in ${pctS(p.raw.idlePct)}` : ''}${p.raw.healDangerPct != null ? `; when missing a lot of health, heals in ${pctS(p.raw.healDangerPct)} of the seconds` : ''}${p.raw.tgMean != null ? `; ${fmt(p.raw.tgMean, 1)} monsters per area spell (best casts: ${fmt(p.raw.tgP90)})` : ''}${p.raw.wastedPct != null ? `; ${pctS(p.raw.wastedPct)} of attacks hit nothing` : ''}.</p>`
    : `<p class="small muted">Ataca en el ${pctS(p.raw.uptimePct)} de los segundos de combate (máximo ${pctS(100 / st.atkCd, 0)})${p.raw.idlePct != null ? `, sin hacer nada en el ${pctS(p.raw.idlePct)}` : ''}${p.raw.healDangerPct != null ? `; con mucha vida perdida se cura en el ${pctS(p.raw.healDangerPct)} de los segundos` : ''}${p.raw.tgMean != null ? `; ${fmt(p.raw.tgMean, 1)} bichos por área (sus mejores casts: ${fmt(p.raw.tgP90)})` : ''}${p.raw.wastedPct != null ? `; ${pctS(p.raw.wastedPct)} de ataques al aire` : ''}.</p>`;
  if (p.src && p.src.server) h += `<h4>Línea de tiempo</h4><div id="tlChart"><p class="muted small">Cargando la línea de tiempo…</p></div>`;
  if (srcTot) h += `<h4>De dónde sale el daño</h4>${barsHtml([['Spells', src.spells], ['Ataque básico, runas y flechas', src.basic], ['Charms', src.charms], ['Reflejo', src.reflect]].filter(x => x[1]).map(([l, v]) => ({ label: l, v, text: pctS(v / srcTot * 100) + (p.srcPct ? '' : ' · ' + fmtM(v) + '/h') })))}`;
  if (p.spells && p.spells.length) h += `<h4>Daño por spell</h4><div class="scroll"><table><thead><tr><th>Spell</th><th class="n">% del daño</th><th class="n">Casts</th><th class="n">Bichos por cast</th><th class="n">Daño por cast</th><th class="n">Por golpe</th><th class="n">Críticos</th><th class="n">Al aire</th></tr></thead><tbody>${p.spells.map(r => `<tr><td><b>${esc(r.n || r.w)}</b>${r.n && r.w && r.n !== r.w ? `<div class="small muted">${esc(r.w)}</div>` : ''}</td><td class="n">${pctS(r.share)}</td><td class="n">${fmt(r.casts)}</td><td class="n">${fmt(r.tgt, 1)}</td><td class="n">${fmt(r.perCast)}</td><td class="n">${fmt(r.perHit)}</td><td class="n">${r.crit != null ? pctS(r.crit) : '—'}</td><td class="n">${fmt(r.wasted)}</td></tr>`).join('')}</tbody></table></div>`;
  else if (p.casts && p.casts.length) h += `<h4>Spells lanzados</h4>${barsHtml(p.casts.slice(0, 14).map(c => ({ label: c.n && c.n !== c.w ? c.n : c.w, v: c.casts, c: c.k === 'heal' ? 'c3' : c.k === 'sup' ? 'c4' : 'c1', title: c.w })))}<p class="small muted">Azul: ataque · verde: cura · amarillo: soporte.</p>`;
  if (p.creatures && p.creatures.length) h += `<h4>Por bicho</h4><div class="scroll"><table><thead><tr><th>Bicho</th><th class="n">Daño hecho</th><th class="n">Golpes</th><th class="n">Daño recibido</th>${p.creatures.some(c => c.kills) ? '<th class="n">Loot abierto</th>' : ''}</tr></thead><tbody>${p.creatures.slice(0, 15).map(c => `<tr><td>${esc(c.c)}</td><td class="n">${fmtM(c.dmg)}</td><td class="n">${fmt(c.hits)}</td><td class="n">${fmtM(c.in)}</td>${p.creatures.some(x => x.kills) ? `<td class="n">${fmt(c.kills)}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
  if (p.heal && (p.heal.self || p.heal.leech)) {
    const by = Object.entries(p.heal.by || {});
    const tot = (p.heal.self || 0) + (p.heal.leech || 0) + by.reduce((a, [, v]) => a + v, 0);
    h += `<h4>Curación recibida</h4>${barsHtml([['Sus curas', p.heal.self, 'c3'], ['Leech', p.heal.leech, 'c3'], ...by.map(([n, v]) => ['De ' + n, v, 'c3'])].filter(x => x[1]).map(([l, v, c]) => ({ label: l, v, c, text: pctS(v / tot * 100) + ' · ' + fmtM(v) })))}`;
    const pots = Object.entries(p.heal.potions || {});
    if (pots.length) h += `<p class="small muted">Pociones: ${esc(pots.map(([n, c]) => `${fmt(c)} ${n}`).join(' · '))}</p>`;
    const giv = Object.entries(p.heal.given || {});
    if (giv.length) h += `<p class="small muted">Curas dadas: ${esc(giv.map(([n, v]) => `${n} ${fmtM(v)}`).join(' · '))}</p>`;
  }
  if (p.behav && p.behav.rows) {
    const b = p.behav;
    h += `<h4>Qué hace cada segundo de combate</h4><div class="scroll"><table><thead><tr><th>Situación</th><th class="n">Segundos</th><th class="n">Ataca</th><th class="n">Podía atacar</th><th class="n">Podía y no atacó</th></tr></thead><tbody>${b.rows.map(r => `<tr><td>${esc(r.k)}</td><td class="n">${fmt(r.s)}</td><td class="n">${fmt(r.a)}</td><td class="n">${fmt(r.c)}</td><td class="n">${fmt(r.cn)}</td></tr>`).join('')}</tbody></table></div>
    <p class="small muted">${L(`"Podía atacar" = no atacó el segundo anterior. Con más de ${fmt(b.dangerT)} de vida perdida (${fmt(b.danger)} s) se cura en ${fmt(b.dangerHealed)}; cura y ataque a la vez en ${fmt(b.bothDanger)}. Con el ataque en cooldown y vida perdida se cura en ${fmt(b.cdHealed)} de ${fmt(b.cdDanger)}.`, `"Could attack" = did not attack the second before. Missing more than ${fmt(b.dangerT)} health (${fmt(b.danger)} s), heals in ${fmt(b.dangerHealed)}; heals and attacks at once in ${fmt(b.bothDanger)}. With the attack on cooldown and health missing, heals in ${fmt(b.cdHealed)} of ${fmt(b.cdDanger)}.`)}</p>`;
  }
  if (p.near && p.near.length) {
    h += `<h4>Casi muertes (${p.near.length})</h4>` + p.near.slice(0, 12).map(n => `<details><summary>${n.date ? esc(dshort(n.date)) + ' ' : ''}${esc(clock(n.t))} · ${esc(n.kinds.join(' + '))}</summary>${!(n.win || []).length ? '<p class="small muted">Sin detalle segundo a segundo.</p>' : ''}<div class="scroll" ${(n.win || []).length ? '' : 'hidden'}><table><thead><tr><th class="n">s</th><th class="n">Daño recibido</th><th class="n">Curas</th><th class="n">Vida que falta</th><th>Ataque</th><th>Cura lanzada</th><th>Poción</th></tr></thead><tbody>${(n.win || []).map(w => `<tr ${w.d === 0 ? 'style="font-weight:800"' : ''}><td class="n">${w.d > 0 ? '+' : ''}${w.d}</td><td class="n">${fmt(w.in)}</td><td class="n">${fmt(w.h)}</td><td class="n">${fmt(w.def)}</td><td>${esc(w.a)}</td><td>${esc(w.c)}</td><td>${w.p ? 'sí' : ''}</td></tr>`).join('')}</tbody></table></div></details>`).join('');
    if (p.nearNote) h += `<p class="small muted">${esc(p.nearNote)}</p>`;
  } else if (p.nearNote) h += `<h4>Casi muertes</h4><p>${esc(p.nearNote)}</p>`;
  box.innerHTML = h;
  if (p.src && p.src.server) loadTimeline(sid, cid);
}
async function loadTimeline(sid, cid) {
  const key = sid + '--' + cid, host = $('#tlChart');
  if (!host) return;
  if (!S.tl[key] && S.db) {
    try { const snap = await S.db.doc((isOwner() ? 'timelines/' : `people/${S.uid}/tl/`) + key).get(); S.tl[key] = snap.exists ? snap.data().tl : 'none'; } catch (e) { S.tl[key] = 'none'; }
  }
  const tl = S.tl[key];
  const h2 = $('#tlChart'); if (!h2) return;
  if (!tl || tl === 'none') { h2.innerHTML = '<p class="muted small">No hay línea de tiempo guardada para esta sesión.</p>'; return; }
  const p = S.sessions[sid].players[cid];
  const xs = tl.out.map((_, i) => i * tl.b);
  lineChart(h2, {
    xs, label: 'Daño hecho, daño recibido y vida que falta por segundo',
    series: [{ name: 'Daño hecho por segundo (media de 10 s)', c: 'c1', vals: smooth(tl.out, Math.max(1, Math.round(10 / tl.b))) }, { name: 'Daño recibido por segundo (media de 10 s)', c: 'c2', vals: smooth(tl.in, Math.max(1, Math.round(10 / tl.b))) }, { name: 'Vida que falta', c: 'c3', vals: tl.def }],
    xFmt: x => clock(tl.t0 + x).slice(0, 5), tFmt: x => clock(tl.t0 + x),
    xTicks: (a, b) => { const span = b - a; const step = [60, 120, 300, 600, 900, 1800, 3600, 7200].find(st => span / st <= 6) || 14400; const out = []; for (let v = Math.ceil((tl.t0 + a) / step) * step - tl.t0; v <= b; v += step) out.push(v); return out; }, yFmt: v => fmtM(v), vFmt: v => fmt(v),
    marks: (p.near || []).map(n => ({ x: n.t - tl.t0, label: '!' })), h: 280
  });
}
function smooth(arr, w) {
  if (w <= 1) return arr;
  const out = [], h = Math.floor(w / 2);
  let sum = 0, n = 0;
  for (let i = 0; i < arr.length + h; i++) {
    if (i < arr.length) { sum += arr[i]; n++; }
    if (i - w >= 0) { sum -= arr[i - w]; n--; }
    if (i - h >= 0 && i - h < arr.length) out.push(Math.round(sum / n));
  }
  return out;
}
function aiHtml(text) {
  const lines = String(text || '').split('\n');
  let html = '', inList = false;
  for (const raw of lines) {
    const l = raw.trim();
    if (/^[-*] /.test(l)) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${esc(l.slice(2).replace(/\*\*/g, ''))}</li>`; continue; }
    if (inList) { html += '</ul>'; inList = false; }
    if (!l) continue;
    if (/^#+ /.test(l)) html += `<h4>${esc(l.replace(/^#+ /, '').replace(/\*\*/g, ''))}</h4>`;
    else html += `<p>${esc(l.replace(/\*\*/g, ''))}</p>`;
  }
  if (inList) html += '</ul>';
  return `<div class="panel ai">${html}</div>`;
}
/* ================= PERSONAJES ================= */
function charSessions(cid) {
  return Object.entries(S.sessions).filter(([, s]) => s.players && s.players[cid]).map(([id, s]) => ({ id, s, p: s.players[cid] })).sort((a, b) => (a.s.date || '').localeCompare(b.s.date || ''));
}
// antes y después de un cambio de equipo: daño/h en la misma caza y con la misma fuente
function changeEffect(cid, ch, next) {
  const es = (rankEntries({})[cid] || []).filter(e => e.dmgH && (e.src !== 'log' || e.durS >= 60));
  if (!es.length) return { msg: L('Todavía no hay cazas con daño/h.', 'No hunts with damage/h yet.') };
  const cnt = {}; es.forEach(e => { cnt[e.hunt] = (cnt[e.hunt] || 0) + 1; });
  const hunt = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0];
  for (const src of ['party', 'hunt', 'log']) {
    const xs = es.filter(e => e.src === src && e.hunt === hunt);
    const bef = xs.filter(e => e.date < ch.date), aft = xs.filter(e => e.date >= ch.date && (!next || e.date < next));
    if (bef.length && aft.length) {
      const b = wavg(bef, e => e.dmgH, e => e.w), a = wavg(aft, e => e.dmgH, e => e.w);
      return { hunt, src, b, a, d: (a / b - 1) * 100, nb: bef.length, na: aft.length, sb: bef.reduce((x, e) => x + e.durS, 0), sa: aft.reduce((x, e) => x + e.durS, 0) };
    }
  }
  const any = es.filter(e => e.hunt === hunt);
  return { msg: any.some(e => e.date >= ch.date) ? L('Hay cazas después, pero ninguna con la misma fuente de daño que las de antes (analyser o log).', 'There are hunts after it, but none with the same damage source as the ones before (analyser or log).') : L(`Aún no hay cazas en ${hunt} después del cambio.`, `No hunts in ${hunt} after the change yet.`) };
}
VIEWS.pj = function () { pjView(S.param, false); };
// ficha de un personaje; con me = true es la pestaña de la propia persona
function pjView(id, me) {
  const c = S.chars[id];
  if (!c) { $('#view').innerHTML = S.loaded.chars || !S.db ? '<h2>Personaje no encontrado</h2><p><a href="#ranking">Volver al ranking</a></p>' : '<div class="empty">Cargando…</div>'; return; }
  const st = settings();
  const r = computeRanking({}).find(x => x.cid === id) || { m: {}, logS: 0 };
  const ses = charSessions(id);
  const maxHp = c.maxHp || E.maxHpFor(c.voc, c.level);
  const changes = (c.changes || []).slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const fo = r.formaInfo;
  $('#view').innerHTML = `
  ${me ? '' : `<p class="small"><a href="${isOwner() ? '#teams' : '#tu'}">← ${isOwner() ? 'Teams' : esc(mainName() || L('Tu log', 'Your log'))}</a></p>`}
  <div class="row" style="justify-content:space-between;align-items:flex-end"><div><h2>${esc(c.name)}</h2><p class="lead" style="margin-bottom:0">${esc(vocLabel(c.voc))}${c.level ? ' · nivel ' + fmt(c.level) : ''}${c.world ? ' · ' + esc(c.world) : ''}${c.guild ? ' · ' + esc(c.guild) : ''}${c.role ? ' · ' + esc(c.role) : ''}</p></div>
  <div style="text-align:right"><div class="small muted">Nota</div><div class="big" style="font-size:46px">${scoreSpan(r.total)}</div></div></div>
  ${c.notes ? `<p class="note">${esc(c.notes)}</p>` : ''}
  ${me ? `<p class="lead" data-noi18n>${isOwner() ? L('Tu resumen. Solo lo ves tú; en el ranking salen tu nota, tus métricas y tu daño, y solo si estás publicado.', 'Your summary. Only you see it; the ranking shows your grade, metrics and damage, and only if you are published.') : L('Tu resumen. Solo lo veis tú y quien lleva la web.', 'Your summary. Only you and the person who runs this site see it.')}</p>` : ''}
  ${isOwner() && c.rank !== false ? `<p>${pubToggle(id)}</p>` : ''}
  ${me && !isOwner() ? askPubHtml(id) + (Object.keys(S.chars).length > 1 ? `<p data-noi18n>${L('Tus otros personajes: ', 'Your other characters: ')}${Object.entries(S.chars).filter(([k]) => k !== id).map(([k, x]) => `<a href="#pj-${esc(k)}">${esc(x.name)}</a>`).join(', ')}</p>` : '') : ''}
  <div class="kpis">
    <div class="kpi"><span>Habilidad</span><b>${scoreSpan(r.skill)}</b><span>${r.skill == null ? 'sin datos' : r.why === 'poco' ? `provisional: ${esc(dur(r.logS))} de ${esc(dur(st.minLogS))} de log` : fmt(r.cov, 0) + '% de los pesos con datos'}</span></div>
    <div class="kpi"><span>Min de log</span><b>${fmt(r.logS / 60, 0)}</b><span>de combate con métricas, en cazas</span></div>
    <div class="kpi"><span>Daño/h</span><b>${fmtM(r.dmgH)}</b><span>${r.dmgSrc ? 'de ' + esc(SRC_LABEL[r.dmgSrc]) : '—'}</span></div>
    <div class="kpi"><span>Forma</span><b>${formaSpan(r.forma)}</b><span>${fo ? `${esc(dshort(fo.last.date))} frente a su media de ${fo.n} ${fo.n === 1 ? 'caza' : 'cazas'} antes` : 'hacen falta 2 cazas comparables'}</span></div>
    <div class="kpi"><span>Vida máxima</span><b>${fmt(maxHp)}</b><span>${c.maxHp ? 'puesta a mano' : 'calculada por nivel'}</span></div>
  </div>
  ${styleHtml(id, me)}
  <h3>Métricas (media de sus cazas)</h3>
  ${barsHtml(SK.map(k => ({ label: SK_LABEL[k], v: r.m[k] || 0, text: r.m[k] == null ? 'sin datos' : fmt(r.m[k], 0), title: SK_HELP[k] })))}
  ${ses.filter(x => counts(x.s)).length >= 2 ? `<h3>Evolución</h3><div class="grid2"><div><h4>Nota de habilidad por sesión</h4><div id="chSkill"></div></div><div><h4>Daño/h por sesión</h4><div id="chDmg"></div>${changes.length ? '<p class="small muted">Las líneas rojas son cambios de equipo.</p>' : ''}</div></div>` : ''}
  <h3>Cambios de equipo</h3>
  <p class="lead">Apunta cuándo cambias algo (arma, perk, set) y la web compara el daño/h de antes y de después, en su caza más habitual y con la misma fuente.</p>
  ${changes.length ? `<div class="panel">${changes.map((ch, i) => { const fx = changeEffect(id, ch, (changes[i + 1] || {}).date); return `<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><b data-noi18n>${esc(ch.what)}</b> <span class="muted small">${L(`desde el ${esc(dfmt(ch.date))}${ch.exp != null ? ` · esperado ${ch.exp >= 0 ? '+' : ''}${fmt(ch.exp, 2)}%` : ''}`, `since ${esc(dfmt(ch.date))}${ch.exp != null ? ` · expected ${ch.exp >= 0 ? '+' : ''}${fmt(ch.exp, 2)}%` : ''}`)}</span>
    <div class="small">${fx.msg ? esc(fx.msg) : L(`${esc(fx.hunt)}, ${esc(SRC_LABEL[fx.src])}: antes ${fmtM(fx.b)}/h (${fx.nb} ${fx.nb === 1 ? 'caza' : 'cazas'}, ${esc(dur(fx.sb))}) → después ${fmtM(fx.a)}/h (${fx.na}, ${esc(dur(fx.sa))}) = <b>${formaSpan(fx.d)}</b>${ch.exp != null ? ` frente al ${ch.exp >= 0 ? '+' : ''}${fmt(ch.exp, 2)}% esperado` : ''}.${fx.sa < 600 && fx.src === 'log' ? ' Con menos de 10 min de log después, tómalo con cuidado.' : ''}`, `${esc(fx.hunt)}, ${esc(SRC_LABEL[fx.src])}: before ${fmtM(fx.b)}/h (${fx.nb} ${fx.nb === 1 ? 'hunt' : 'hunts'}, ${esc(dur(fx.sb))}) → after ${fmtM(fx.a)}/h (${fx.na}, ${esc(dur(fx.sa))}) = <b>${formaSpan(fx.d)}</b>${ch.exp != null ? ` against the expected ${ch.exp >= 0 ? '+' : ''}${fmt(ch.exp, 2)}%` : ''}.${fx.sa < 600 && fx.src === 'log' ? ' With less than 10 min of log after, take it with care.' : ''}`)}</div></div>
    ${isOwner() ? `<button class="ghost tiny" data-chdel="${esc(ch.id)}" aria-label="Quitar este cambio">Quitar</button>` : ''}</div>`; }).join('')}</div>` : '<p class="muted">Sin cambios apuntados.</p>'}
  ${!isOwner() ? '' : `<form class="panel" id="chAdd" data-track style="margin-top:10px"><div class="grid3">
    <label class="f">Desde<input type="date" name="date" value="${esc(today())}" required></label>
    <label class="f">Qué cambia<input name="what" required placeholder="Crypt Slicer en vez de Soulcutter"></label>
    <label class="f">Mejora esperada (% del daño, opcional)<input name="exp" type="number" step="0.01" placeholder="2.98"></label>
  </div><div class="row" style="margin-top:10px"><button class="primary">Apuntar cambio</button></div></form>`}
  <h3>Sesiones</h3>
  ${ses.length ? `<div class="panel scroll" style="padding:4px 6px"><table class="stack"><thead><tr><th>Fecha</th><th>Caza</th><th class="n">Nota</th>${SK.map(k => `<th class="n">${esc(SK_LABEL[k])}</th>`).join('')}<th class="n">Daño/h</th><th class="n">Log</th></tr></thead><tbody>
    ${ses.slice().reverse().map(x => { const sk = E.skillScore(x.p.m || {}, st.weights); const ls = logSecs(x.s, x.p); return `<tr class="click" data-id="${esc(x.id)}"><td>${esc(dfmt(x.s.date))}${typeTag(x.s)}</td><td>${esc(x.s.hunt || '')}</td><td class="n">${sk.coverage >= 50 ? scoreSpan(sk.score, true) : '—'}</td>${SK.map(k => `<td class="n">${scoreSpan(x.p.m && x.p.m[k])}</td>`).join('')}<td class="n">${fmtM(x.p.dmgH)}</td><td class="n">${ls ? esc(dur(ls)) : '—'}</td></tr>`; }).join('')}
  </tbody></table></div>` : '<p class="muted">Sin sesiones todavía.</p>'}
  ${!isOwner() ? '' : `<details class="panel" style="margin-top:22px"><summary>Ficha</summary>
  <form id="chForm" data-track style="margin-top:12px"><div class="grid3">
    <label class="f">Nombre<input name="name" value="${esc(c.name)}" readonly></label>
    <label class="f">Mundo<input name="world" value="${esc(c.world || '')}"></label>
    <label class="f">Vocación<select name="voc"><option value="">?</option>${Object.entries(E.VOC).map(([k, v]) => `<option value="${k}" ${k === c.voc ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></label>
    <label class="f">Nivel<input name="level" type="number" min="1" value="${esc(c.level || '')}"></label>
    <label class="f">Vida máxima (vacío = por nivel)<input name="maxHp" type="number" min="1" value="${esc(c.maxHp || '')}"></label>
    <label class="f">Guild<input name="guild" value="${esc(c.guild || '')}"></label>
    <label class="f">Rol en el team<input name="role" value="${esc(c.role || '')}"></label>
    <label class="f">En el ranking<select name="rank"><option value="1" ${c.rank !== false ? 'selected' : ''}>Sí</option><option value="0" ${c.rank === false ? 'selected' : ''}>No (personaje de market, alt…)</option></select></label>
  </div><label class="f" style="margin-top:12px">Notas<textarea name="notes" style="min-height:80px;font-family:inherit;font-size:16px">${esc(c.notes || '')}</textarea></label>
  <div class="row" style="margin-top:12px"><button class="primary">Guardar ficha</button><button type="button" id="chDel" class="ghost">Borrar personaje</button></div></form></details>`}`;
  $$('tr.click').forEach(tr => tr.onclick = () => { S.sesPick = { sid: tr.dataset.id, cid: id }; location.hash = 's-' + tr.dataset.id; });
  const cz = ses.filter(x => counts(x.s));
  if (cz.length >= 2) {
    const ses = cz, xs = ses.map(x => dayNum(x.s.date || today()));
    lineChart($('#chSkill'), { xs, dots: true, label: 'Nota de habilidad por sesión', series: [{ name: 'Habilidad', c: 'c1', vals: ses.map(x => { const sk = E.skillScore(x.p.m || {}, st.weights); return sk.coverage >= 50 ? Math.round(sk.score) : null; }) }], xFmt: x => dshort(isoOf(x)), yFmt: v => fmt(v), h: 200 });
    lineChart($('#chDmg'), { xs, dots: true, label: 'Daño por hora por sesión', series: [{ name: 'Daño/h', c: 'c1', vals: ses.map(x => x.p.dmgH || null) }], xFmt: x => dshort(isoOf(x)), yFmt: v => fmtM(v), h: 200, marks: changes.filter(ch => ch.date && dayNum(ch.date) >= Math.min(...xs)).map(ch => ({ x: dayNum(ch.date), label: '' })), xMax: Math.max(...xs, ...changes.filter(ch => ch.date).map(ch => dayNum(ch.date))) });
  }
  bindPub();
  if (me) bindAskPub(id);
  if (!isOwner()) return;
  const saveChanges = async list => { try { await put('chars/' + id, Object.assign({}, c, { changes: list, updated: new Date().toISOString() })); return true; } catch (err) { writeErr(err); return false; } };
  $('#chAdd').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target), what = String(fd.get('what') || '').trim(), date = String(fd.get('date') || '');
    if (!what || !date) return;
    const ex = String(fd.get('exp') || '').replace(',', '.');
    const ch = { id: Math.random().toString(36).slice(2, 8), date, what, exp: ex !== '' && isFinite(+ex) ? +ex : null };
    if (await saveChanges([...(c.changes || []), ch])) { e.target.dataset.dirty = ''; toast('Cambio apuntado'); }
  };
  $$('[data-chdel]').forEach(b => b.onclick = async () => { if (await saveChanges((c.changes || []).filter(x => x.id !== b.dataset.chdel))) toast('Cambio quitado'); });
  $('#chForm').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const nc = Object.assign({}, c, { world: fd.get('world'), voc: fd.get('voc'), level: +fd.get('level') || null, maxHp: +fd.get('maxHp') || null, guild: fd.get('guild'), role: fd.get('role'), rank: fd.get('rank') === '1', notes: fd.get('notes'), updated: new Date().toISOString() });
    try { await put('chars/' + id, nc); e.target.dataset.dirty = ''; toast('Ficha guardada'); render(); } catch (err) { writeErr(err); }
  };
  $('#chDel').onclick = async () => {
    if (!(await ask(`¿Borrar a ${c.name}? Sus datos dentro de las sesiones se quedan, pero deja de tener ficha.`))) return;
    try { await del('chars/' + id); toast('Personaje borrado'); location.hash = 'teams'; } catch (err) { writeErr(err); }
  };
}

/* ================= MARKET ================= */
function snapsOf(item) { return Object.entries(S.snaps[item] || {}).map(([id, x]) => Object.assign({ id }, x)).filter(x => x.date && x.world); }
function derive(x) {
  const mid = x.sell != null && x.buy != null ? (x.sell + x.buy) / 2 : null;
  let comb = null;
  if (x.txB && x.avgB != null && x.txS && x.avgS != null) comb = (x.txB * x.avgB + x.txS * x.avgS) / (x.txB + x.txS);
  else if (x.comb != null) comb = x.comb;
  return Object.assign({}, x, { mid, comb, tx: (x.txB || 0) + (x.txS || 0) || x.tx || null });
}
function monthly(a, b, days) { return a && b && days > 0 ? (Math.pow(b / a, 30 / days) - 1) * 100 : null; }
const MEAS = { mid: 'Punto medio', comb: 'Media combinada de 30 días', sell: 'Venta más barata', buy: 'Mejor compra' };
VIEWS.market = function () {
  const items = S.items;
  const ids = Object.keys(items);
  if (!ids.length && !S.loaded.items && S.db) { $('#view').innerHTML = '<h2>Market</h2><div class="empty">Cargando…</div>'; return; }
  if (S.mk.item !== '__new' && !items[S.mk.item] && ids.length) S.mk.item = ids[0];
  const it = items[S.mk.item] || null;
  const all = it ? snapsOf(S.mk.item).map(derive).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const worlds = [...new Set(all.map(x => x.world))].sort((a, b) => (WORLD_ORDER.indexOf(a) + 1 || 99) - (WORLD_ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b));
  const colorOf = w => 'c' + ((((WORLD_ORDER.indexOf(w) + 1) || (WORLD_ORDER.length + worlds.indexOf(w) + 1)) - 1) % 4 + 1);
  const ref = it ? (it.refWorld || 'Antica') : 'Antica';
  const refS = all.filter(x => x.world === ref);
  const lastRef = refS[refS.length - 1], prevRef = refS[refS.length - 2];
  const rate = S.mk.rate != null ? S.mk.rate : (it && it.rate != null ? it.rate : -20);
  let verdict = '';
  if (lastRef) {
    const d = prevRef ? dayNum(lastRef.date) - dayNum(prevRef.date) : 0;
    const ch = prevRef && prevRef.mid && lastRef.mid ? (lastRef.mid / prevRef.mid - 1) * 100 : null;
    const cm = prevRef && prevRef.comb && lastRef.comb ? monthly(prevRef.comb, lastRef.comb, d) : null;
    verdict = LANG === 'en' ? `${esc(ref)} on ${esc(dshort(lastRef.date))}: midpoint ${fmtKK(lastRef.mid)}${ch != null ? ` (${ch >= 0 ? '+' : ''}${fmt(ch, 1)}% in ${d} days)` : ''}, combined average ${fmtKK(lastRef.comb)}${cm != null ? ` (${cm >= 0 ? '+' : ''}${fmt(cm, 1)}% a month)` : ''}.`
      : `${esc(ref)} el ${esc(dshort(lastRef.date))}: punto medio ${fmtKK(lastRef.mid)}${ch != null ? ` (${ch >= 0 ? '+' : ''}${fmt(ch, 1)}% en ${d} días)` : ''}, media combinada ${fmtKK(lastRef.comb)}${cm != null ? ` (${cm >= 0 ? '+' : ''}${fmt(cm, 1)}% al mes)` : ''}.`;
  }
  $('#view').innerHTML = `
  <h2>Market${it ? ': ' + esc(it.name) : ''}</h2>
  <p class="lead">${verdict || 'Sigue el precio de un objeto en varios mundos.'}</p>
  <div class="row" style="margin-bottom:12px">
    <label class="f">Objeto<select id="mkItem">${ids.map(i => `<option value="${esc(i)}" ${i === S.mk.item ? 'selected' : ''}>${esc(items[i].name)}</option>`).join('')}<option value="__new">Nuevo objeto…</option></select></label>
    <label class="f">Gráfica<select id="mkMeas">${Object.entries(MEAS).map(([k, l]) => `<option value="${k}" ${k === S.mk.measure ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
    <label class="f">Ritmo de la proyección (% al mes)<input type="number" step="1" id="mkRate" value="${rate}" style="width:9em"></label>
  </div>
  ${!it ? newItemForm() : `
  <div class="kpis">${worlds.map(w => { const xs = all.filter(x => x.world === w); const l = xs[xs.length - 1], p = xs[xs.length - 2]; const ch = p && p.mid && l.mid ? (l.mid / p.mid - 1) * 100 : null; return `<div class="kpi" style="border-top:4px solid var(--${colorOf(w)})"><span>${esc(w)} · ${esc(dshort(l.date))}</span><b>${fmtKK(l.mid != null ? l.mid : l.sell)}</b><span>${l.mid != null ? 'punto medio' : 'venta más barata'}${ch != null ? ` · ${ch >= 0 ? '+' : ''}${fmt(ch, 1)}%` : ''}<br>venta ${fmtKK(l.sell)} · compra ${fmtKK(l.buy)}<br>media 30 d ${fmtKK(l.comb)}</span></div>`; }).join('')}</div>
  <div class="panel"><h4 style="margin-top:0">${esc(MEAS[S.mk.measure])} por mundo, con la proyección de ${esc(ref)} a ${rate}% al mes</h4><div id="mkChart"></div></div>
  ${/battle visor/i.test(it.name || S.mk.item) ? `<h3>¿Vale la pena frente al Spiritthorn Helmet?</h3>
  <div class="panel" data-calc="visor"><div class="row"><label class="f">Daño de spells/h (M)<input name="sp" type="number" step="0.1" value="10.93"></label>
     <label class="f">Lo que suma el visor (% de spells)<input name="vp" type="number" step="0.01" value="0.78"></label>
     <label class="f">Reflejo del Spiritthorn (k/h)<input name="rf" type="number" step="1" value="118"></label></div><p class="out"></p>
     <p class="small muted">Valores iniciales de Ed Snake en Gloom Pillars.</p></div>` : ''}
  <h3>Predicciones</h3>${predHtml(it, refS, rate)}
  <h3>Historial</h3>
  ${worlds.map(w => { const xs = all.filter(x => x.world === w).reverse(); return `<h4>${esc(w)}</h4><div class="panel scroll" style="padding:4px 6px"><table><thead><tr><th>Fecha</th><th class="n">Venta</th><th class="n">Compra</th><th class="n">Punto medio</th><th class="n">Tx 30 d (c + v)</th><th class="n">Media a compra / a venta</th><th class="n">Media combinada</th><th class="n">Ritmo</th><th></th></tr></thead><tbody>${xs.map((x, i) => { const p = xs[i + 1]; const d = p ? dayNum(x.date) - dayNum(p.date) : 0; const rm = p ? monthly(p.comb, x.comb, d) : null; return `<tr><td>${esc(dshort(x.date))}${x.notes ? `<div class="small muted">${esc(x.notes)}</div>` : ''}</td><td class="n">${fmtKK(x.sell)}</td><td class="n">${fmtKK(x.buy)}</td><td class="n">${fmtKK(x.mid)}</td><td class="n">${x.txB != null ? `${x.txB} + ${x.txS} = ${x.txB + x.txS}` : fmt(x.tx)}</td><td class="n">${x.avgB != null ? `${fmtKK(x.avgB)} / ${fmtKK(x.avgS)}` : '—'}</td><td class="n"><b>${fmtKK(x.comb)}</b></td><td class="n">${rm != null ? `${rm >= 0 ? '+' : ''}${fmt(rm, 1)}%/mes` : '—'}</td><td><button class="ghost small" data-del="${esc(x.id)}" aria-label="Borrar captura">Borrar</button></td></tr>`; }).join('')}</tbody></table></div>`; }).join('')}
  <p class="small muted">Punto medio = (venta más barata + mejor compra) ÷ 2. Media combinada = medias de 30 días ponderadas por transacciones. Ritmo = (nuevo ÷ viejo)^(30 ÷ días) − 1, sobre la media combinada.</p>
  <h3>Ofertas de la última captura de cada mundo</h3>${offersHtml(all, worlds)}
  <h3>Añadir una captura</h3>${snapForm(worlds)}
  ${it.notes ? `<h3>Notas</h3><div class="panel small">${esc(it.notes).replace(/\n/g, '<br>')}</div>` : ''}`}`;
  $('#mkItem').onchange = e => { if (e.target.value === '__new') { S.mk.item = '__new'; render(); return; } S.mk.item = e.target.value; render(); };
  $('#mkMeas').onchange = e => { S.mk.measure = e.target.value; render(); };
  $('#mkRate').onchange = e => { S.mk.rate = +e.target.value; render(); };
  if (!it) { bindNewItem(); return; }
  const ms = S.mk.measure;
  const days = [...new Set(all.map(x => dayNum(x.date)))].sort((a, b) => a - b);
  const last = lastRef ? dayNum(lastRef.date) : null;
  const proj = [];
  if (last != null) for (let d = last; d <= last + 50; d += 5) proj.push(d);
  const xsAll = [...new Set([...days, ...proj])].sort((a, b) => a - b);
  const series = worlds.map(w => ({ name: w, c: colorOf(w), vals: xsAll.map(d => { const x = all.find(y => y.world === w && dayNum(y.date) === d); return x ? (x[ms] != null ? x[ms] : null) : null; }) }));
  const filled = series.slice();
  if (lastRef && lastRef[ms] != null) {
    filled.push({ name: `Proyección ${ref} (${rate}%/mes)`, c: colorOf(ref), dash: true, vals: xsAll.map(d => d >= last ? lastRef[ms] * Math.pow(1 + rate / 100, (d - last) / 30) : null) });
  }
  lineChart($('#mkChart'), { xs: xsAll, dots: true, connect: true, y0: false, label: 'Precio por mundo', series: filled, xFmt: x => dshort(isoOf(x)), yFmt: v => fmt(v, 0) + 'kk', vFmt: v => fmtKK(v), h: 300,
    xTicks: (a, b) => niceTicks(a, b, 6) });
  const vc = $('[data-calc="visor"]');
  if (vc) { const go = () => { const v = {}; $$('input', vc).forEach(i => { v[i.name] = +i.value; }); const g = v.sp * 1e6 * v.vp / 100, cross = v.rf * 1e3 / (v.vp / 100); $('.out', vc).innerHTML = `Visor: ${fmt(v.vp, 2)}% × ${fmt(v.sp, 2)}M = <b>${fmt(g / 1e3, 0)}k/h</b>. Spiritthorn: <b>${fmt(v.rf, 0)}k/h</b>. ${g > v.rf * 1e3 ? '<b>Gana el visor.</b>' : '<b>Gana el Spiritthorn.</b>'} El visor empieza a ganar con ${fmt(cross / 1e6, 1)}M/h de daño de spells (${fmt(v.rf, 0)}k ÷ ${fmt(v.vp, 2)}%).`; }; vc.oninput = go; go(); }
  $$('[data-del]').forEach(b => b.onclick = async () => { if (!(await ask('¿Borrar esta captura?'))) return; try { await del(`market/${S.mk.item}/snaps/${b.dataset.del}`); toast('Captura borrada'); } catch (e) { writeErr(e); } });
  bindSnapForm();
};
function predHtml(it, refS, rate) {
  const preds = (it.predictions || []).slice().sort((a, b) => (b.made || '').localeCompare(a.made || ''));
  if (!preds.length) return '<p class="muted">Sin predicciones guardadas.</p>';
  const last = refS[refS.length - 1];
  return `<div class="panel scroll" style="padding:4px 6px"><table><thead><tr><th>Hecha</th><th>Previsto</th><th>Cómo va</th></tr></thead><tbody>${preds.map(p => {
    let status = '';
    if (p.from && p.rate && last && last.mid) {
      const tStar = dayNum(p.made) + 30 * Math.log(last.mid / p.from) / Math.log(1 + p.rate / 100);
      const off = dayNum(last.date) - tStar;
      status = Math.abs(off) < 4 ? 'Va según lo previsto' : off > 0 ? `Va ${fmt(off / 7, 1)} semanas por detrás (precio más alto de lo previsto)` : `Va ${fmt(-off / 7, 1)} semanas por delante (precio más bajo de lo previsto)`;
      status += ` · el camino daba ${fmtKK(p.from * Math.pow(1 + p.rate / 100, (dayNum(last.date) - dayNum(p.made)) / 30))} el ${dshort(last.date)}`;
    }
    const checks = (p.points || []).map(pt => {
      const near = refS.filter(x => Math.abs(dayNum(x.date) - dayNum(pt.date)) <= 5 && x.mid).sort((a, b) => Math.abs(dayNum(a.date) - dayNum(pt.date)) - Math.abs(dayNum(b.date) - dayNum(pt.date)))[0];
      const res = near ? (near.mid > pt.hi ? ` → real ${fmtKK(near.mid)}, por encima` : near.mid < pt.lo ? ` → real ${fmtKK(near.mid)}, por debajo` : ` → real ${fmtKK(near.mid)}, acertada`) : '';
      return `${dshort(pt.date)}: ${fmt(pt.lo, 0)}–${fmt(pt.hi, 0)}kk${res}`;
    }).join('<br>');
    return `<tr><td>${esc(dshort(p.made))}${p.from ? `<div class="small muted">desde ${fmtKK(p.from)}${p.rate ? ', ' + p.rate + '%/mes' : ''}</div>` : ''}</td><td class="small">${checks}</td><td class="small">${esc(status)}${p.note ? `<div class="muted">${esc(p.note)}</div>` : ''}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function offersHtml(all, worlds) {
  const out = [];
  for (const w of worlds) {
    const xs = all.filter(x => x.world === w && ((x.offersSell || []).length || (x.offersBuy || []).length));
    const l = xs[xs.length - 1]; if (!l) continue;
    const ref = l.mid || l.sell;
    const row = (o, side) => { const age = o.posted ? dayNum(l.date) - dayNum(o.posted) : null; const stale = side === 'v' && age != null && age >= 14 && ref && o.p > ref * 1.08; return `<tr><td>${side === 'v' ? 'Venta' : 'Compra'}</td><td class="n">${fmtKK(o.p)}</td><td class="n">${o.q || 1}</td><td>${o.posted ? esc(dshort(o.posted)) : '—'}</td><td class="n">${age != null ? age + ' d' : '—'}</td><td>${stale ? '<span class="tag acc">parado</span>' : ''}</td></tr>`; };
    out.push(`<h4>${esc(w)} · ${esc(dshort(l.date))}</h4><div class="panel scroll" style="padding:4px 6px"><table><thead><tr><th>Lado</th><th class="n">Precio</th><th class="n">Cantidad</th><th>Puesta</th><th class="n">Edad</th><th></th></tr></thead><tbody>${(l.offersSell || []).map(o => row(o, 'v')).join('')}${(l.offersBuy || []).map(o => row(o, 'c')).join('')}</tbody></table></div>`);
  }
  return out.join('') || '<p class="muted">Ninguna captura tiene ofertas apuntadas.</p>';
}
function snapForm(worlds) {
  const d = S.mk.draft || {};
  const st = d.stats || {};
  const kk = v => v == null ? '' : (v > 1e5 ? v / 1e6 : v);
  const offTxt = arr => (arr || []).map(o => `${kk(o.price != null ? o.price : o.p)}${(o.qty || o.q) > 1 ? ' x' + (o.qty || o.q) : ''}${o.ends ? ' ' + String(o.ends).slice(0, 10) : ''}`).join('\n');
  const minSell = (d.sell || []).reduce((a, o) => Math.min(a, kk(o.price)), Infinity), maxBuy = (d.buy || []).reduce((a, o) => Math.max(a, kk(o.price)), -Infinity);
  return `<form class="panel" id="snapForm" data-track>${S.mk.draft ? '<p class="note">Datos leídos por Claude: revísalos antes de guardar. Las fechas de las ofertas son el "Ends At".</p>' : ''}
  <div class="grid3">
    <label class="f">Mundo<input name="world" list="worldList" required value="${esc(d.world || '')}"><datalist id="worldList">${[...new Set([...worlds, ...WORLD_ORDER])].map(w => `<option value="${esc(w)}">`).join('')}</datalist></label>
    <label class="f">Fecha<input name="date" type="date" required value="${today()}"></label>
    <label class="f">Venta más barata (kk)<input name="sell" type="number" step="0.001" value="${isFinite(minSell) ? minSell : ''}"></label>
    <label class="f">Mejor compra (kk)<input name="buy" type="number" step="0.001" value="${isFinite(maxBuy) ? maxBuy : ''}"></label>
    <label class="f">Tx 30 d a compra<input name="txB" type="number" value="${esc(st.buy && st.buy.tx || '')}"></label>
    <label class="f">Media a compra (kk)<input name="avgB" type="number" step="0.01" value="${esc(st.buy && kk(st.buy.avg) || '')}"></label>
    <label class="f">Tx 30 d a venta<input name="txS" type="number" value="${esc(st.sell && st.sell.tx || '')}"></label>
    <label class="f">Media a venta (kk)<input name="avgS" type="number" step="0.01" value="${esc(st.sell && kk(st.sell.avg) || '')}"></label>
  </div>
  <div class="grid2" style="margin-top:12px">
    <label class="f">Ofertas de venta (una por línea: precio en kk, xCantidad, fecha)<textarea name="offS" placeholder="146.75 x2 2026-12-10">${esc(offTxt(d.sell))}</textarea></label>
    <label class="f">Ofertas de compra<textarea name="offB" placeholder="126 2026-12-10">${esc(offTxt(d.buy))}</textarea></label>
  </div>
  <label class="f" style="margin-top:8px;flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="ends" ${S.mk.draft ? 'checked' : ''} style="min-height:auto"> Las fechas son el "Ends At" (resto 30 días para saber cuándo se pusieron)</label>
  <label class="f" style="margin-top:8px">Notas<input name="notes"></label>
  <div class="row" style="margin-top:12px"><button class="primary">Guardar captura</button>${S.mk.draft ? '<button type="button" id="dropDraft" class="ghost">Descartar lo leído</button>' : ''}</div></form>`;
}
function parseOffers(txt, ends) {
  return String(txt || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const m = l.replace(/kk/gi, '').match(/^([\d.,]+)\s*(?:x\s*(\d+))?\s*(\d{4}-\d{2}-\d{2})?/i);
    if (!m) return null;
    const p = parseFloat(m[1].replace(',', '.'));
    let posted = m[3] || null;
    if (posted && ends) posted = isoOf(dayNum(posted) - 30);
    return { p, q: m[2] ? +m[2] : 1, posted };
  }).filter(Boolean);
}
function bindSnapForm() {
  const f = $('#snapForm'); if (!f) return;
  if ($('#dropDraft')) $('#dropDraft').onclick = () => { S.mk.draft = null; f.dataset.dirty = ''; render(); };
  f.onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(f), n = k => fd.get(k) === '' || fd.get(k) == null ? null : +fd.get(k);
    const x = { world: String(fd.get('world')).trim(), date: fd.get('date'), sell: n('sell'), buy: n('buy'), txB: n('txB'), avgB: n('avgB'), txS: n('txS'), avgS: n('avgS'), notes: fd.get('notes') || '',
      offersSell: parseOffers(fd.get('offS'), !!fd.get('ends')), offersBuy: parseOffers(fd.get('offB'), !!fd.get('ends')), created: new Date().toISOString() };
    if (!x.world || !x.date) return;
    try { await put(`market/${S.mk.item}/snaps/${slug(x.world)}-${x.date}`, x); S.mk.draft = null; f.dataset.dirty = ''; toast('Captura guardada'); render(); } catch (err) { writeErr(err); }
  };
}
function newItemForm() {
  return `<form class="panel" id="itemForm" data-track><h4 style="margin-top:0">Nuevo objeto</h4><div class="grid3">
    <label class="f">Nombre<input name="name" required value="${esc(S.mk.draft && S.mk.draft.item || '')}"></label>
    <label class="f">Mundo de referencia<input name="ref" value="Antica"></label>
    <label class="f">Tu mundo<input name="home" value="Peloria"></label>
  </div><div class="row" style="margin-top:12px"><button class="primary">Crear</button></div></form>`;
}
function bindNewItem() {
  const f = $('#itemForm'); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(f), name = String(fd.get('name')).trim(); if (!name) return;
    const id = slug(name);
    try { await put('market/' + id, { name, refWorld: fd.get('ref') || 'Antica', homeWorld: fd.get('home') || '', rate: -20, notes: '', predictions: [], created: new Date().toISOString() }); f.dataset.dirty = ''; S.mk.item = id; toast('Objeto creado'); render(); } catch (err) { writeErr(err); }
  };
}

/* ================= LUGARES =================
   Exp/h, profit/h y bichos por lugar. Es del dueño: `places` no tiene regla propia en la base de
   datos, así que solo la lee y la escribe él. Sale de dos sitios:
   - las sesiones de tipo caza que tienen algún analyser (se leen al vuelo, no se copian);
   - places/<id>: analysers sueltos pegados aquí, suyos o de la guild. No crean personajes ni
     sesiones y no cuentan en el ranking. Del Party Hunt Analyser solo se guarda cuántos eran.
   Una caza es { place, date, who, voc, level, n, expS, balS, raw, xp, balance, killed }, con totales y segundos;
   los valores por hora salen siempre de sumar totales y dividir por las horas. */
S.lg = { n: '', voc: '', sort: 'raw', recs: [] };
const lgStart = a => { if (!a.date || !a.start) return null; const [y, m, d] = a.date.split('-').map(Number); return Date.UTC(y, m - 1, d) / 1000 + E.hms(a.start); };
const lgKey = s => slug(s);
// separa un texto con varios analysers seguidos: cada uno empieza por "Session data:"
function lgSplit(text) {
  return String(text).replace(/\r/g, '').split(/(?=Session data:)/i).filter(x => x.trim()).map(x => E.parseAnalyser(x)).filter(a => a.kind && a.dur);
}
// junta los analysers de una misma caza (se pisan más de la mitad del rato); de cada tipo, uno por caza
function lgGroup(list) {
  const out = [], order = { party: 0, hunt: 1, xp: 2 };
  let extra = 0;
  for (const a of [...list].sort((x, y) => order[x.kind] - order[y.kind])) {
    const t = lgStart(a);
    const over = g => { const b = g.party || g.hunt || g.xp, u = lgStart(b); if (t == null || u == null) return list.length <= 3 && !g[a.kind]; return Math.min(t + a.dur, u + b.dur) - Math.max(t, u) > Math.min(a.dur, b.dur) / 2; };
    const near = out.filter(over), free = near.find(g => !g[a.kind]);
    if (free) free[a.kind] = a;
    else if (a.kind !== 'party' && near.some(g => g.party)) extra++; // otro del mismo team: es la misma caza
    else out.push({ [a.kind]: a });
  }
  return { groups: out, extra };
}
// el lugar según los bichos: primero las cazas ya guardadas y luego la pestaña Bichos
function lgGuess(killed) {
  const top = Object.entries(killed || {}).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]);
  if (!top.length) return '';
  let best = '', bs = 0;
  for (const r of lgAll()) if (r.killed) {
    const n = top.filter(c => r.killed[c]).length / top.length;
    if (n > bs) { bs = n; best = r.place; }
  }
  if (bs >= 0.5) return best;
  const g = guessHuntName({ top });
  return g.startsWith('Otra caza: ') ? '' : g;
}
function lgRecord(g) {
  const { party, hunt, xp } = g, first = party || hunt || xp, ex = xp || hunt;
  const mine = party && hunt && hunt.damage ? party.members.find(m => m.damage === hunt.damage) : null;
  const c = mine ? S.chars[slug(mine.name)] : null;
  const killed = hunt && Object.keys(hunt.killed).length ? hunt.killed : null;
  const bal = party || hunt;
  const sig = [first.date, first.start, party && party.balance, hunt && hunt.balance, hunt && hunt.damage, ex && ex.xp].join('|');
  let h = 5381; for (const ch of sig) h = (h * 33 ^ ch.charCodeAt(0)) >>> 0;
  return {
    id: `${first.date || 'sf'}-${h.toString(36)}`, place: lgGuess(killed), date: first.date || today(), who: mine ? mine.name : '', voc: (c && c.voc) || '', level: (c && c.level) || null,
    n: party ? party.members.length : 1, party: !!party, realS: null, expS: ex ? ex.dur : null, killS: hunt ? hunt.dur : null, balS: bal ? bal.dur : null,
    raw: ex ? ex.rawXp : null, xp: ex ? ex.xp : null, balance: bal ? bal.balance : null, killed,
    src: [party && 'Party Hunt Analyser', hunt && 'Hunt Analyser', xp && 'XP Analyser'].filter(Boolean)
  };
}
// ¿está ya en Sesiones? Mismo día y mismo balance
function lgInSessions(r, g) {
  const e = Object.entries(S.sessions).find(([, s]) => s.date === r.date && counts(s) &&
    ((g.party && s.party && s.party.balance === g.party.balance) || (g.hunt && Object.values(s.players || {}).some(p => p.hunt && p.hunt.balance === g.hunt.balance))));
  return e ? e[0] : null;
}
function lgFromSession(sid, s) {
  const src = (s.sources || []).filter(x => /Analyser$/.test(x));
  if (!counts(s) || !src.length || !s.hunt) return null;
  const ps = Object.values(s.players || {}), T = s.realS || (s.party && s.party.dur) || s.durS;
  if (!T) return null;
  const ex = ps.filter(p => p.exp && p.exp.src !== 'Server Log'), max = k => { const v = ex.map(p => p.exp[k]).filter(Boolean); return v.length ? Math.max(...v) * T / 3600 : null; };
  const o = ps.find(p => p.owner) || ps.find(p => p.hunt) || null, hb = ps.find(p => p.hunt && p.hunt.balance != null);
  return {
    sid, place: s.hunt, date: s.date, who: o ? o.name : '', voc: o ? o.voc || '' : '', level: o ? o.level || null : null,
    n: (s.party && s.party.members) || ps.length || 1, party: !!s.party, expS: T, killS: T, balS: s.party ? s.realS || s.party.dur || T : T,
    raw: max('rawH'), xp: max('totalH'), balance: s.party ? s.party.balance : hb ? hb.hunt.balance : null,
    killed: src.includes('Hunt Analyser') && s.kills && Object.keys(s.kills).length ? s.kills : null, src
  };
}
function lgAll() {
  const a = Object.entries(S.sessions).map(([id, s]) => lgFromSession(id, s)).filter(Boolean);
  for (const [id, r] of Object.entries(S.places || {})) a.push(Object.assign({ id }, r, r.realS ? { expS: r.realS, killS: r.realS, balS: r.realS } : {}));
  return a;
}
// profit de una persona: el del team entre todos; con Hunt Analyser en party no vale, porque el loot lo lleva otro
const lgBal = r => r.balance == null ? null : r.party ? r.balance / r.n : r.n > 1 ? null : r.balance;
const lgKills = r => r.killed ? Object.values(r.killed).reduce((x, y) => x + y, 0) : null;
function lgSum(rs) {
  const per = (val, sec) => { let v = 0, t = 0; for (const r of rs) { const x = val(r); if (x == null || !r[sec]) continue; v += x; t += r[sec]; } return t ? v / (t / 3600) : null; };
  return {
    cnt: rs.length, secs: rs.reduce((x, r) => x + (r.expS || r.balS || 0), 0), last: rs.map(r => r.date || '').sort().pop(),
    raw: per(r => r.raw, 'expS'), xp: per(r => r.xp, 'expS'), profit: per(lgBal, 'balS'), kills: per(lgKills, 'killS'),
    ns: [...new Set(rs.map(r => r.n))].sort((x, y) => x - y)
  };
}
const lgFilter = rs => rs.filter(r => (!S.lg.n || r.n === +S.lg.n) && (!S.lg.voc || r.voc === S.lg.voc));
const lgPeople = ns => ns.length === 1 && ns[0] === 1 ? 'solo' : ns.join(', ');
function lgFilters(all) {
  const f = S.lg, ns = [...new Set(all.map(r => r.n))].sort((a, b) => a - b), vs = [...new Set(all.map(r => r.voc).filter(Boolean))].sort();
  return `<label class="f">${L('Personas', 'People')}<select id="lgN"><option value="">${L('Todas las cazas', 'All hunts')}</option>${ns.map(n => `<option value="${n}" ${String(n) === f.n ? 'selected' : ''}>${n === 1 ? 'Solo' : L(`Team de ${n}`, `Team of ${n}`)}</option>`).join('')}</select></label>
  <label class="f">${L('Vocación', 'Vocation')}<select id="lgV"><option value="">${L('Todas', 'All')}</option>${vs.map(v => `<option value="${esc(v)}" ${v === f.voc ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`;
}
function lgBindFilters() {
  $('#lgN').onchange = e => { S.lg.n = e.target.value; render(); };
  $('#lgV').onchange = e => { S.lg.voc = e.target.value; render(); };
  if ($('#lgS')) $('#lgS').onchange = e => { S.lg.sort = e.target.value; render(); };
}
const lgDraft = v => { try { if (v === undefined) return localStorage.getItem('tl-lug-draft') || ''; if (v) localStorage.setItem('tl-lug-draft', v); else localStorage.removeItem('tl-lug-draft'); } catch (e) { /* sin almacenamiento */ } return ''; };

VIEWS.lugares = function () {
  const all = lgAll(), rs = lgFilter(all), by = {};
  for (const r of rs) (by[lgKey(r.place)] = by[lgKey(r.place)] || []).push(r);
  const k = S.lg.sort, rows = Object.entries(by).map(([id, x]) => [id, x[0].place, lgSum(x)]).sort((a, b) => (b[2][k] == null ? -Infinity : b[2][k]) - (a[2][k] == null ? -Infinity : a[2][k]) || b[2].cnt - a[2].cnt);
  const ready = S.loaded.places && S.loaded.sessions;
  const draft = lgDraft();
  $('#view').innerHTML = `<h2>${L('Lugares de caza', 'Hunting places')}</h2>
  <p class="lead">${L('Exp, profit y bichos por hora en cada lugar, sacados de los analysers. Solo lo ves tú, y no cuenta en el ranking.', 'Exp, profit and creatures per hour in each place, taken from the analysers. Only you can see it, and it does not count in the ranking.')}</p>
  ${!ready ? `<div class="empty">${L('Cargando…', 'Loading…')}</div>` : !all.length ? `<div class="empty">${L('Todavía no hay cazas con analyser. Pega la primera aquí abajo.', 'No hunts with an analyser yet. Paste the first one below.')}</div>` : `
  <div class="row">${lgFilters(all)}<label class="f">${L('Ordenar por', 'Sort by')}<select id="lgS">${[['raw', L('Exp raw/h', 'Raw exp/h')], ['xp', L('Exp/h con bonus', 'Exp/h with bonus')], ['profit', 'Profit/h'], ['kills', L('Bichos/h', 'Creatures/h')]].map(([v, l]) => `<option value="${v}" ${v === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
  ${rows.length ? `<div class="panel scroll" style="padding:4px 6px;margin-top:14px"><table class="stack"><thead><tr><th>${L('Lugar', 'Place')}</th><th class="n">${L('Cazas', 'Hunts')}</th><th class="n">${L('Tiempo', 'Time')}</th><th class="n">${L('Personas', 'People')}</th><th class="n">${L('Exp raw/h', 'Raw exp/h')}</th><th class="n">${L('Exp/h con bonus', 'Exp/h with bonus')}</th><th class="n">${L('Profit/h por persona', 'Profit/h per person')}</th><th class="n">${L('Bichos/h', 'Creatures/h')}</th></tr></thead><tbody>
  ${rows.map(([id, name, x]) => `<tr class="click" data-id="${esc(id)}"><td data-noi18n><a href="#l-${esc(id)}"><b>${esc(name)}</b></a></td><td class="n">${fmt(x.cnt)}</td><td class="n">${dur(x.secs)}</td><td class="n">${esc(lgPeople(x.ns))}</td><td class="n">${fmtM(x.raw)}</td><td class="n">${fmtM(x.xp)}</td><td class="n">${fmtSigned(x.profit)}</td><td class="n">${fmt(x.kills)}</td></tr>`).join('')}
  </tbody></table></div>` : `<div class="empty">${L('Ninguna caza con esos filtros.', 'No hunts with those filters.')}</div>`}
  <p class="small muted">${L('Cada valor es la suma de todas las cazas del lugar dividida por sus horas. La exp es por persona. El profit es el balance del Party Hunt Analyser entre todos, o el de tu Hunt Analyser si ibas solo. Un guion es que ningún analyser trae ese dato.', 'Each value is the sum of all hunts in the place divided by their hours. Exp is per person. Profit is the Party Hunt Analyser balance split between everyone, or your Hunt Analyser balance if you were solo. A dash means no analyser has that figure.')}</p>`}
  <h3>${L('Añadir cazas', 'Add hunts')}</h3>
  <p class="lead">${L('Pega analysers tuyos o de tu guild, uno detrás de otro. El Hunt Analyser da la exp y los bichos; el Party Hunt Analyser, el profit del team. Si son de la misma caza, se juntan solos.', "Paste analysers from you or your guild, one after another. The Hunt Analyser gives exp and creatures; the Party Hunt Analyser, the team's profit. If they are from the same hunt, they are joined automatically.")}</p>
  <form id="lgForm" data-track><textarea id="lgText" aria-label="${L('Texto de los analysers', 'Analyser text')}" placeholder="Session data: From 2026-12-16, 12:59:44 to …">${esc(draft)}</textarea>
  <div class="row" style="margin-top:8px"><button type="submit">${L('Leer', 'Read')}</button></div><div id="lgPrev"></div></form>
  <p class="small muted">${L('Las cazas que ya subes en <a href="#subir">Subir</a> con su analyser salen aquí solas: no hace falta pegarlas otra vez.', 'Hunts you already add in <a href="#subir">Upload</a> with their analyser show up here on their own: no need to paste them again.')}</p>`;
  if (ready && all.length) lgBindFilters();
  $$('#view tr.click').forEach(tr => tr.onclick = () => { location.hash = 'l-' + tr.dataset.id; });
  const form = $('#lgForm');
  $('#lgText').oninput = e => { lgDraft(e.target.value); S.lg.recs = []; $('#lgPrev').innerHTML = ''; };
  form.onsubmit = e => { e.preventDefault(); lgRead(); };
};
function lgRead() {
  const list = lgSplit($('#lgText').value), box = $('#lgPrev');
  if (!list.length) { box.innerHTML = `<p class="note">${L('No he encontrado ningún analyser con duración en ese texto.', 'I found no analyser with a duration in that text.')}</p>`; return; }
  const { groups, extra } = lgGroup(list);
  S.lg.recs = groups.map(g => { const r = lgRecord(g); r.dup = lgInSessions(r, g); return r; });
  $('#lgForm').dataset.dirty = '1';
  const names = [...new Set([...hunts(), ...Object.values(S.places || {}).map(r => r.place)])].sort();
  const good = S.lg.recs.filter(r => !r.dup).length;
  box.innerHTML = `<datalist id="lgNames">${names.map(h => `<option value="${esc(h)}">`).join('')}</datalist>
  ${extra ? `<p class="note">${L(`${extra} analyser de más: son de un compañero en una caza que ya está en la lista, y no se cuentan dos veces.`, `${extra} extra analyser: from a teammate in a hunt already on the list, so not counted twice.`)}</p>` : ''}
  ${S.lg.recs.map((r, i) => {
    const s = lgSum([r]);
    const head = `<b>${esc(dfmt(r.date))}</b> · ${dur(r.balS || r.expS)} · ${esc(r.src.join(' + '))}<div class="small muted">${[r.raw != null ? fmtM(s.raw) + L(' raw/h', ' raw/h') : '', r.xp != null ? fmtM(s.xp) + L(' exp/h con bonus', ' exp/h with bonus') : '', r.balance != null ? `${fmtSigned(r.balance)} ${r.party ? L('de balance del team', 'team balance') : L('de balance', 'balance')}` : '', s.kills != null ? fmt(s.kills) + L(' bichos/h', ' creatures/h') : ''].filter(Boolean).join(' · ')}</div>`;
    if (r.dup) return `<div class="panel" style="margin-top:12px">${head}<p class="small">${L('Ya está en Sesiones, así que ya cuenta aquí.', 'Already in Sessions, so it already counts here.')} <a href="#s-${esc(r.dup)}">${L('Ver la sesión', 'See the session')}</a></p></div>`;
    return `<div class="panel" style="margin-top:12px" data-rec="${i}">${head}${S.places && S.places[r.id] ? `<p class="small">${L('Ya la habías guardado: se corrige con lo que pongas ahora.', 'You had already saved it: it will be corrected with what you enter now.')}</p>` : ''}
    <div class="row" style="margin-top:10px"><label class="f" style="flex:1 1 220px">${L('Lugar', 'Place')}<input name="place" list="lgNames" value="${esc(r.place)}"></label>
    <label class="f" style="flex:0 1 110px">${L('Personas', 'People')}<input name="n" type="number" min="1" max="30" value="${r.n}" ${r.party ? 'disabled' : ''}></label>
    <label class="f" style="flex:0 1 190px">${L('Tiempo real (min), opcional', 'Real time (min), optional')}<input name="real" type="number" min="1" max="1440"></label>
    <label class="f" style="flex:1 1 170px">${L('De quién, opcional', 'Whose, optional')}<input name="who" value="${esc(r.who)}"></label>
    <label class="f" style="flex:0 1 120px">${L('Vocación', 'Vocation')}<select name="voc">${['', ...Object.keys(E.VOC)].map(v => `<option value="${v}" ${v === r.voc ? 'selected' : ''}>${v || '?'}</option>`).join('')}</select></label>
    <label class="f" style="flex:0 1 110px">${L('Nivel', 'Level')}<input name="level" type="number" min="1" value="${r.level || ''}"></label></div></div>`;
  }).join('')}
  ${good ? `<p class="small muted">${L('Con el Hunt Analyser de una caza en team, pon cuántos erais: el profit se deja fuera, porque el loot no está repartido. El tiempo real sirve si el analyser siguió abierto después de cazar.', 'With the Hunt Analyser of a team hunt, enter how many you were: profit is left out, because the loot is not split. Real time helps if the analyser stayed open after hunting.')}</p>
  <div class="row"><button type="button" class="primary" id="lgSave" ${S.db ? '' : 'disabled'}>${good === 1 ? L('Guardar caza', 'Save hunt') : L(`Guardar ${good} cazas`, `Save ${good} hunts`)}</button></div>` : ''}`;
  if ($('#lgSave')) $('#lgSave').onclick = lgSave;
}
async function lgSave() {
  const todo = [];
  for (const el of $$('[data-rec]')) {
    const { id, dup, ...r } = S.lg.recs[+el.dataset.rec], v = n => $(`[name=${n}]`, el).value.trim();
    r.place = v('place');
    if (!r.place) { toast(L('Pon el lugar de cada caza', 'Enter the place of each hunt')); $('[name=place]', el).focus(); return; }
    const same = lgAll().find(x => lgKey(x.place) === lgKey(r.place)); if (same) r.place = same.place;
    if (!r.party) r.n = Math.min(30, Math.max(1, Math.round(+v('n')) || 1));
    const real = Math.round(+v('real')); r.realS = real >= 1 && real <= 1440 ? real * 60 : null;
    r.who = v('who'); r.voc = v('voc'); r.level = Math.round(+v('level')) || null; r.created = new Date().toISOString();
    todo.push([id, r]);
  }
  const b = $('#lgSave'); b.disabled = true;
  try {
    for (const [id, r] of todo) { await put('places/' + id, r); S.places = Object.assign({}, S.places, { [id]: r }); }
    lgDraft(''); S.lg.recs = []; $('#lgForm').dataset.dirty = '';
    toast(todo.length === 1 ? L('Caza guardada', 'Hunt saved') : L(`${todo.length} cazas guardadas`, `${todo.length} hunts saved`));
    render();
  } catch (e) { writeErr(e); b.disabled = false; }
}
VIEWS.l = function () {
  const all = lgAll().filter(r => lgKey(r.place) === S.param), back = `<p class="small"><a href="#lugares">← ${L('Lugares', 'Places')}</a></p>`;
  if (!S.loaded.places || !S.loaded.sessions) { $('#view').innerHTML = `<div class="empty">${L('Cargando…', 'Loading…')}</div>`; return; }
  if (!all.length) { $('#view').innerHTML = `${back}<h2>${L('No hay cazas de este lugar', 'No hunts in this place')}</h2>`; return; }
  const rs = lgFilter(all).sort((a, b) => (b.date || '').localeCompare(a.date || '')), x = lgSum(rs), kh = {};
  let ks = 0;
  for (const r of rs) if (r.killed && r.killS) { ks += r.killS; for (const [c, n] of Object.entries(r.killed)) kh[c] = (kh[c] || 0) + n; }
  const tot = Object.values(kh).reduce((a, b) => a + b, 0), kl = Object.entries(kh).sort((a, b) => b[1] - a[1]);
  const kp = (label, val, sub) => val === '—' ? '' : `<div class="kpi"><span>${label}</span><b>${val}</b><span>${sub}</span></div>`;
  $('#view').innerHTML = `${back}<h2 data-noi18n>${esc(all[0].place)}</h2>
  <p class="lead">${L(`${x.cnt} ${x.cnt === 1 ? 'caza' : 'cazas'} con analyser, ${dur(x.secs)} en total.`, `${x.cnt} ${x.cnt === 1 ? 'hunt' : 'hunts'} with an analyser, ${dur(x.secs)} in total.`)}</p>
  <div class="row">${lgFilters(all)}</div>
  <div class="kpis">${kp(L('Exp raw/h', 'Raw exp/h'), fmtM(x.raw), L('por persona', 'per person'))}${kp(L('Exp/h con bonus', 'Exp/h with bonus'), fmtM(x.xp), L('por persona', 'per person'))}${kp('Profit/h', fmtSigned(x.profit), L('por persona', 'per person'))}${kp(L('Bichos/h', 'Creatures/h'), fmt(x.kills), L('entre todos', 'whole team'))}</div>
  ${kl.length ? `<h3>${L('Bichos por hora', 'Creatures per hour')}</h3><div class="panel" data-noi18n>${barsHtml(kl.slice(0, 25).map(([c, n]) => ({ label: c, title: c, v: n / (ks / 3600), text: `${fmt(n / (ks / 3600))} · ${pctS(n / tot * 100, 0)}` })))}</div>` : ''}
  <h3>${L('Cazas', 'Hunts')}</h3>
  ${rs.length ? `<div class="panel scroll" style="padding:4px 6px"><table class="stack"><thead><tr><th>${L('Fecha', 'Date')}</th><th>${L('De', 'From')}</th><th class="n">${L('Tiempo', 'Time')}</th><th class="n">${L('Personas', 'People')}</th><th class="n">${L('Exp raw/h', 'Raw exp/h')}</th><th class="n">${L('Exp/h con bonus', 'Exp/h with bonus')}</th><th class="n">${L('Profit/h por persona', 'Profit/h per person')}</th><th class="n">${L('Bichos/h', 'Creatures/h')}</th><th></th></tr></thead><tbody>
  ${rs.map(r => { const y = lgSum([r]); return `<tr><td>${r.sid ? `<a href="#s-${esc(r.sid)}">${esc(dfmt(r.date))}</a>` : esc(dfmt(r.date))}</td><td data-noi18n>${esc(r.who || '—')}${r.voc || r.level ? `<div class="small muted">${esc([r.voc, r.level ? fmt(r.level) : ''].filter(Boolean).join(' · '))}</div>` : ''}</td><td class="n">${dur(y.secs)}</td><td class="n">${esc(lgPeople([r.n]))}</td><td class="n">${fmtM(y.raw)}</td><td class="n">${fmtM(y.xp)}</td><td class="n">${fmtSigned(y.profit)}</td><td class="n">${fmt(y.kills)}</td><td class="n">${r.sid ? '' : `<button type="button" class="ghost tiny" data-lgdel="${esc(r.id)}">${L('Borrar', 'Delete')}</button>`}</td></tr>`; }).join('')}
  </tbody></table></div><p class="small muted">${L('Las que tienen enlace vienen de Sesiones y se cambian allí.', 'The linked ones come from Sessions and are changed there.')}</p>` : `<div class="empty">${L('Ninguna caza con esos filtros.', 'No hunts with those filters.')}</div>`}`;
  lgBindFilters();
  $$('[data-lgdel]').forEach(b => b.onclick = async () => {
    if (!(await ask(L('¿Borrar esta caza de Lugares?', 'Delete this hunt from Places?')))) return;
    try { await del('places/' + b.dataset.lgdel); const { [b.dataset.lgdel]: gone, ...rest } = S.places; S.places = rest; toast(L('Caza borrada', 'Hunt deleted')); render(); } catch (e) { writeErr(e); }
  });
};

/* ================= CALCULADORAS ================= */
const C = window.TibiaCalc;
function latestDmgH(cid) {
  const ses = charSessions(cid).filter(x => counts(x.s) && x.p.dmgH);
  return ses.length ? ses[ses.length - 1].p.dmgH : null;
}
// cazas de un personaje con su daño por spell; el mismo log dentro de dos sesiones cuenta una vez
function logHunts(cid, hunt) {
  const seen = new Set();
  return charSessions(cid).reverse().filter(({ s, p }) => {
    if (!counts(s) || !(p.src && p.src.server) || (hunt && s.hunt !== hunt)) return false;
    const sp = (p.spells || []).filter(r => r.dmg);
    if (!sp.length) return false;
    const k = JSON.stringify(sp.map(r => [r.w, r.dmg]));
    return seen.has(k) ? false : seen.add(k);
  });
}
// suma de sus cazas con log: reparto del daño por spell y por fuente, y crítico
function dmgProfile(cid, hunt) {
  const hs = logHunts(cid, hunt), by = {}, src = { spells: 0, basic: 0, charms: 0, reflect: 0 };
  if (!hs.length) return null;
  let secs = 0;
  for (const { s, p } of hs) {
    secs += logSecs(s, p) || p.durS || 0;
    for (const r of p.spells) if (r.dmg) {
      const x = by[r.w] = by[r.w] || { w: r.w, n: (C.spellOf(r) || {}).n || r.n || r.w, dmg: 0, hits: 0, casts: 0 };
      x.dmg += r.dmg; x.hits += r.hits || 0; x.casts += r.casts || 0;
    }
    for (const k of Object.keys(src)) src[k] += (p.sources || {})[k] || 0;
  }
  const spells = Object.values(by).map(x => Object.assign(x, { perHit: x.hits ? x.dmg / x.hits : null, tgt: x.casts ? x.hits / x.casts : null })).sort((a, b) => b.dmg - a.dmg);
  const w = x => (x.p.sources || {}).spells || 1;
  const d = dmgOf((rankEntries({ hunt })[cid] || []));
  return { cid, n: hs.length, secs, spells, src, tot: src.spells + src.basic + src.charms + src.reflect, cc: wavg(hs, x => (x.p.crit || {}).rate, w), cx: wavg(hs, x => (x.p.crit || {}).extra, w), dmgH: d.v || latestDmgH(cid), dmgSrc: d.src };
}
const VOC_SKILL = { EK: ['Sword / axe / club fighting', 'skill'], RP: ['Distance fighting', 'skill'], EM: ['Fist fighting', 'skill'], MS: ['Magic level', 'ml'], ED: ['Magic level', 'ml'] };
// valores de partida: los que la persona guardó o, si no hay, los típicos de su nivel
function calcStart(cid, prof) {
  const c = S.chars[cid] || {}, v = c.voc, sv = c.calc || {}, lvl = c.level || 1000;
  const mage = v === 'MS' || v === 'ED';
  const main = prof.spells.map(r => [C.spellOf(r), r.dmg]).filter(x => x[0]).reduce((o, [s, d]) => { o[s.el] = (o[s.el] || 0) + d; return o; }, {});
  const el = Object.entries(main).sort((a, b) => b[1] - a[1])[0];
  const wp = C.WEAPONS[v] && (C.WEAPONS[v].find(w => w[0] === sv.wpn) || C.WEAPONS[v][0]);
  const o = { lvl, skill: mage ? 0 : C.typical(v, lvl), ml: mage ? C.typical('ML', lvl) : v === 'RP' ? C.typical('RPML', lvl) : 0, wpn: wp ? wp[0] : '', atk: wp ? wp[1] + wp[2] : C.DEF_ATK[v] || 0,
    cc: prof.cc == null ? 10 : +prof.cc.toFixed(1), cx: prof.cx == null ? 50 : +prof.cx.toFixed(0), pen: 0, pier: 0, pel: el ? el[0] : 'physical', base: 0 };
  for (const k of ['skill', 'ml', 'atk', 'pen']) if (sv[k] != null) o[k] = sv[k];
  return o;
}
function calcFull(v, st) {
  const wp = (C.WEAPONS[v] || []).find(w => w[0] === st.wpn);
  return Object.assign({}, st, { wea: wp ? wp[2] : 0, wel: wp ? wp[3] : '' });
}
function calcEnv(hunt) {
  const cs = Object.values(S.creatures).filter(c => c.hunt === hunt), arm = cs.filter(c => c.armor);
  return { mods: cs.length ? cs.map(c => c.mods || {}) : [{}], armor: arm.length ? arm.reduce((a, c) => a + c.armor, 0) / arm.length : 0, n: cs.length };
}
const elName = e => LANG === 'en' ? e[0].toUpperCase() + e.slice(1) : ELS_ES[e];
// cada mejora por separado, sobre los valores de "Ahora"
function upgrades(v, st, pel) {
  const phys = v === 'EK' || v === 'RP' || v === 'EM', mage = v === 'MS' || v === 'ED', sk = mage ? 'magic level' : v === 'RP' ? 'distance' : v === 'EM' ? 'fist' : v === 'EK' ? 'sword' : 'skill';
  const u = [[`+1 ${sk}`, mage ? { ml: st.ml + 1 } : { skill: st.skill + 1 }, 'unit'], [`+5 ${sk}`, mage ? { ml: st.ml + 5 } : { skill: st.skill + 5 }]];
  if (v === 'RP') u.push(['+1 magic level', { ml: st.ml + 1 }]);
  if (phys) u.push([L('+1 de ataque del arma', '+1 weapon attack'), { atk: st.atk + 1 }], [L('+10% de armor penetration', '+10% armor penetration'), { pen: Math.min(100, st.pen + 10) }]);
  u.push([L('+1% de probabilidad de crítico', '+1% critical chance'), { cc: st.cc + 1 }], [L('+10% de daño crítico', '+10% critical damage'), { cx: st.cx + 10 }],
    [L(`+5% de pierce (${elName(pel).toLowerCase()})`, `+5% pierce (${pel})`), { pier: st.pier + 5 }], [L('+5% de daño base a tus spells', '+5% base damage on your spells'), { base: st.base + 5 }], [L('+50 niveles', '+50 levels'), { lvl: st.lvl + 50 }]);
  return { sk, u };
}
// cabecera común de Herramientas
function toolsNav(cur) {
  const T = [['calculadoras', 'Calculadoras'], ['bichos', 'Bichos'], ['ajustes', 'Ajustes']];
  return `<h2>Herramientas</h2><nav class="seg segl" aria-label="Herramientas" style="margin:12px 0 4px">${T.map(([k, l]) => `<a href="#${k}" ${k === cur ? 'aria-current="page"' : ''}>${esc(l)}</a>`).join('')}</nav>`;
}
const sgn = (n, d) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n), d);
function dmgCalcHtml() {
  const ok = Object.entries(S.chars).filter(([id, c]) => c.voc && logHunts(id).length).sort((a, b) => (a[1].name || '').localeCompare(b[1].name || ''));
  if (!ok.length) return `<p class="muted">${L('La calculadora de daño necesita una caza con tu Server Log. Súbela en Subir.', 'The damage calculator needs a hunt with your Server Log. Upload one first.')}</p>`;
  const K = S.calc = S.calc || {};
  if (!ok.some(([id]) => id === K.cid)) { const m = slug(mainName()); K.cid = ok.some(([id]) => id === m) ? m : ok[0][0]; K.a = null; }
  const v = S.chars[K.cid].voc, hs = [...new Set(logHunts(K.cid).map(x => x.s.hunt))];
  if (!hs.includes(K.hunt)) { K.hunt = hs[0]; K.a = null; }
  const prof = dmgProfile(K.cid, K.hunt), saved = !!S.chars[K.cid].calc;
  if (!K.a) { K.a = calcStart(K.cid, prof); K.b = Object.assign({}, K.a, v === 'MS' || v === 'ED' ? { ml: K.a.ml + 5 } : { pen: Math.min(100, K.a.pen + 10) }); }
  const mage = v === 'MS' || v === 'ED', wp = C.WEAPONS[v];
  const F = [['lvl', L('Nivel', 'Level'), 1]];
  if (!mage) F.push(['skill', (VOC_SKILL[v] || ['Skill'])[0], 1]);
  if (mage || v === 'RP') F.push(['ml', 'Magic level', 1]);
  if (!mage) F.push(['atk', v === 'RP' ? L('Ataque (arma + munición)', 'Attack (weapon + ammo)') : L('Ataque del arma', 'Weapon attack'), 1]);
  F.push(['cc', L('Prob. de crítico (%)', 'Critical chance (%)'), 0.1], ['cx', L('Daño crítico extra (%)', 'Extra critical damage (%)'), 1]);
  if (!mage) F.push(['pen', 'Armor penetration (%)', 1]);
  F.push(['pier', L('Pierce del elemento (%)', 'Element pierce (%)'), 0.5], ['base', L('Daño base extra de tus spells (%)', 'Extra base damage on your spells (%)'), 0.5]);
  const inp = (s, k, l, st) => `<input type="number" step="${st}" min="0" data-s="${s}" data-k="${k}" value="${esc(K[s][k])}" aria-label="${esc(l)} · ${s === 'a' ? L('ahora', 'now') : L('cambio', 'change')}">`;
  const wsel = s => `<select data-s="${s}" data-k="wpn" aria-label="${L('Arma', 'Weapon')} · ${s === 'a' ? L('ahora', 'now') : L('cambio', 'change')}">${wp.map(w => `<option value="${esc(w[0])}" ${w[0] === K[s].wpn ? 'selected' : ''}>${esc(w[0])}</option>`).join('')}</select>`;
  return `<div class="panel" id="dc" data-noi18n>
    <h4 style="margin-top:0">${L('Compara tu daño', 'Compare your damage')}</h4>
    <p class="small muted">${L('Pon en "Ahora" lo que llevas y en "Cambio" lo que quieres probar. El reparto y los golpes de partida salen de tus logs.', 'Put what you have in "Now" and what you want to try in "Change". The split and the starting hits come from your logs.')}</p>
    <div class="row"><label class="f">${L('Personaje', 'Character')}<select id="dcC">${ok.map(([id, c]) => `<option value="${esc(id)}" ${id === K.cid ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="f">${L('Caza', 'Hunt')}<select id="dcH">${hs.map(h => `<option ${h === K.hunt ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></label>
      <label class="f">${L('Elemento del pierce', 'Pierce element')}<select id="dcE">${ELS.map(e => `<option value="${e}" ${e === K.a.pel ? 'selected' : ''}>${esc(elName(e))}</option>`).join('')}</select></label></div>
    <div class="dcg"><b></b><b>${L('Ahora', 'Now')}</b><b>${L('Cambio', 'Change')}</b>
      ${wp ? `<span>${L('Arma', 'Weapon')}</span>${wsel('a')}${wsel('b')}` : ''}
      ${F.map(([k, l, st]) => `<span>${esc(l)}</span>${inp('a', k, l, st)}${inp('b', k, l, st)}`).join('')}</div>
    <div class="row" style="margin:12px 0"><button type="button" class="tiny" id="dcCopy">${L('Igualar "Cambio" a "Ahora"', 'Set "Change" to "Now"')}</button><button type="button" class="tiny primary" id="dcSave">${L('Guardar mis valores de "Ahora"', 'Save my "Now" values')}</button></div>
    ${saved ? '' : `<p class="note small">${L(`El skill de partida es el típico de su nivel, no el tuyo. Mira tu ventana de skills en el juego (con todo el equipo puesto), ponlo en "Ahora" y guárdalo.`, 'The starting skill is the typical one for that level, not yours. Check your skills window in game (with all your gear on), put it in "Now" and save it.')}</p>`}
    <div id="dcOut" aria-live="polite"></div></div>`;
}
function dmgCalcOut() {
  const K = S.calc, v = S.chars[K.cid].voc, prof = Object.assign(dmgProfile(K.cid, K.hunt), { voc: v }), env = calcEnv(K.hunt);
  K.b.pel = K.a.pel;
  const A = calcFull(v, K.a), B = calcFull(v, K.b), r = C.compare(prof, A, B, env), d = prof.dmgH || 0;
  const { sk, u } = upgrades(v, A, A.pel);
  const list = u.map(([l, o, t]) => ({ l, t, g: C.compare(prof, A, Object.assign({}, A, o), env).k - 1 })), unit = list.find(x => x.t).g;
  const eq = g => unit > 0 ? L(`${sgn(g / unit, 1)} de ${sk}`, `${sgn(g / unit, 1)} ${sk}`) : '—';
  const g = r.k - 1, same = Math.abs(g) < 1e-6;
  const per = r.rows.filter(x => x.dmg / prof.tot > 0.003);
  $('#dcOut').innerHTML = `<div class="kpis">
      <div class="kpi"><span>${L('Cambio de daño', 'Damage change')}</span><b class="${g > 1e-6 ? 'up' : g < -1e-6 ? 'down' : ''}">${same ? '0%' : sgn(g * 100, 2) + '%'}</b><span>${L('de todo tu daño', 'of all your damage')}</span></div>
      <div class="kpi"><span>${L('En daño por hora', 'In damage per hour')}</span><b>${same ? '0' : (g > 0 ? '+' : '−') + fmtM(Math.abs(g * d))}</b><span>${fmtM(d)} → ${fmtM(d * r.k)}</span></div>
      <div class="kpi"><span>${L('Equivale a', 'Worth the same as')}</span><b>${same ? '—' : sgn(g / unit, 1)}</b><span>${L(`puntos de ${sk}`, `${sk} points`)}</span></div></div>
    <div class="grid2"><div><h4>${L('Golpe de cada spell', 'Hit of each spell')}</h4><div class="scroll"><table><thead><tr><th>Spell</th><th class="n">${L('% de tu daño', '% of your damage')}</th><th class="n">${L('Ahora', 'Now')}</th><th class="n">${L('Cambio', 'Change')}</th></tr></thead><tbody>
      ${per.map(x => `<tr><td>${esc(x.n)}</td><td class="n">${fmt(x.dmg / prof.tot * 100, 1)}%</td><td class="n">${fmt(x.perHit)}</td><td class="n">${fmt(x.perHit * x.k)} <span class="small ${x.k > 1.00001 ? 'up' : x.k < 0.99999 ? 'down' : 'muted'}">${sgn((x.k - 1) * 100, 1)}%</span></td></tr>`).join('')}
      <tr><td>${L('Ataque básico', 'Basic attack')}</td><td class="n">${fmt(r.share.basic * 100, 1)}%</td><td class="n">—</td><td class="n"><span class="small">${sgn((r.basic - 1) * 100, 1)}%</span></td></tr>
      <tr><td>${L('Charms y reflejo', 'Charms and reflect')}</td><td class="n">${fmt(r.share.fixed * 100, 1)}%</td><td class="n">—</td><td class="n small muted">${L('no cambia', 'no change')}</td></tr></tbody></table></div></div>
    <div><h4>${L('Qué te sube más el daño', 'What raises your damage most')}</h4><div class="scroll"><table id="dcUp"><thead><tr><th>${L('Mejora', 'Upgrade')}</th><th class="n">${L('Daño', 'Damage')}</th><th class="n">${L('Por hora', 'Per hour')}</th><th class="n">${L('Equivale a', 'Same as')}</th></tr></thead><tbody>
      ${list.slice().sort((a, b) => b.g - a.g).map(x => `<tr${x.t ? ' class="mine"' : ''}><td>${esc(x.l)}</td><td class="n">${sgn(x.g * 100, 2)}%</td><td class="n">${sgn(x.g * d / 1e3, 0)}k</td><td class="n small">${eq(x.g)}</td></tr>`).join('')}</tbody></table></div></div></div>
    <p class="small muted">${L(`Es una estimación. Sale de ${prof.n} ${prof.n === 1 ? 'caza' : 'cazas'} con log (${dur(prof.secs)}) y ${env.n ? `de los ${env.n} bichos de ${esc(K.hunt)}${env.armor ? ` (armadura media ${fmt(env.armor)})` : ''}` : `sin bichos de ${esc(K.hunt)} en la tabla, así que cuenta un bicho neutro sin armadura`}. Las fórmulas son un ajuste de la calculadora de`, `This is an estimate. It uses ${prof.n} ${prof.n === 1 ? 'hunt' : 'hunts'} with log (${dur(prof.secs)}) and ${env.n ? `the ${env.n} creatures of ${esc(K.hunt)}${env.armor ? ` (average armor ${fmt(env.armor)})` : ''}` : `no creatures of ${esc(K.hunt)} in the table, so it assumes a neutral one without armor`}. The formulas are a fit of the calculator by`)} <a href="https://github.com/PawelKusnierek/TibiaPal" target="_blank" rel="noopener">TibiaPal</a>${L(', sacado de ', ', taken from ')}<a href="https://github.com/Critical31213/tibia-wheel-optimizator" target="_blank" rel="noopener">Tibia Wheel Optimizer</a>${L(', y se ajustan a tus golpes reales. No cuentan los perks propios del arma: ponlos tú (armor penetration, pierce…).', ', adjusted to your real hits. Weapon perks are not included: add them yourself (armor penetration, pierce…).')}</p>`;
}
function bindDmgCalc() {
  const box = $('#dc'); if (!box) return;
  const K = S.calc, redo = () => { VIEWS.calculadoras(); };
  $('#dcC').onchange = e => { K.cid = e.target.value; K.a = null; redo(); };
  $('#dcH').onchange = e => { K.hunt = e.target.value; K.a = null; redo(); };
  $('#dcE').onchange = e => { K.a.pel = e.target.value; dmgCalcOut(); };
  $$('[data-k]', box).forEach(i => { i.oninput = () => {
    const s = i.dataset.s, k = i.dataset.k;
    if (k === 'wpn') {
      const w = C.WEAPONS[S.chars[K.cid].voc].find(x => x[0] === i.value);
      K[s].wpn = i.value; K[s].atk = w[1] + w[2]; $(`[data-s="${s}"][data-k="atk"]`, box).value = K[s].atk;
    } else K[s][k] = i.value === '' ? 0 : Math.max(0, +i.value || 0);
    dmgCalcOut(); armorOut();
  }; });
  $('#dcCopy').onclick = () => { K.b = Object.assign({}, K.a); redo(); };
  $('#dcSave').onclick = async () => {
    const c = S.chars[K.cid], a = K.a;
    const nc = Object.assign({}, c, { calc: { skill: a.skill, ml: a.ml, wpn: a.wpn, atk: a.atk, pen: a.pen }, updated: new Date().toISOString() });
    try { await put('chars/' + K.cid, nc); S.chars = Object.assign({}, S.chars, { [K.cid]: nc }); toast(L('Valores guardados', 'Values saved')); redo(); } catch (e) { writeErr(e); }
  };
  dmgCalcOut();
}
let armorOut = () => {};
VIEWS.calculadoras = function () {
  const chars = Object.entries(S.chars).filter(([, c]) => c.rank !== false).sort((a, b) => (a[1].name || '').localeCompare(b[1].name || ''));
  const def = chars.find(([id]) => id === slug(mainName())) || chars[0];
  $('#view').innerHTML = `${toolsNav('calculadoras')}
  <h3>Calculadoras</h3>
  ${S.loaded.chars && S.loaded.sessions && S.loaded.creatures ? dmgCalcHtml() : '<div class="empty">Cargando…</div>'}
  <h3>${L('Otras cuentas', 'Other sums')}</h3>
  <p class="lead">Las cuentas de los análisis, con tus números. Cada una enseña la fórmula. Los valores iniciales son los de Ed Snake en Gloom Pillars. Lo del visor frente al Spiritthorn está en su página del Market.</p>
  <div class="grid2">
   <div class="panel" data-calc="pct"><h4 style="margin-top:0">Cuánto vale un % de daño</h4>
     <div class="row"><label class="f">Personaje<select name="cid">${chars.map(([id, c]) => `<option value="${esc(id)}" ${def && id === def[0] ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
     <label class="f">Daño/h (M)<input name="dmg" type="number" step="0.1" value="${def ? fmt((latestDmgH(def[0]) || 12.6e6) / 1e6, 1).replace(',', '.') : 12.6}"></label>
     <label class="f">% de daño<input name="p" type="number" step="0.01" value="1"></label></div>
     <p class="out"></p><p class="small muted">Para ver si una mejora se cumple de verdad, apúntala en "Cambios de equipo" de la ficha del personaje: la web compara el daño/h de antes y de después.</p></div>
   <div class="panel" data-calc="gem"><h4 style="margin-top:0">Gema de mitigación o de elemento</h4>
     <div class="row"><label class="f">Mitigación base B (%)<input name="b" type="number" step="0.01" value="4.7"></label>
     <label class="f">Nivel de la gema<select name="t"><option value="0">Básica (20% / 2%)</option><option value="1">22% / 2,2%</option><option value="2">24% / 2,4%</option><option value="3">30% / 3%</option></select></label>
     <label class="f">% del daño recibido de ese elemento<input name="s" type="number" step="0.1" value="30"></label></div><p class="out"></p></div>
   <div class="panel" data-calc="exp"><h4 style="margin-top:0">Exp de un team</h4>
     <div class="row"><label class="f">Daño del team/h (M)<input name="d" type="number" step="0.1" value="60"></label>
     <label class="f">Vida media del bicho<input name="hp" type="number" value="30961"></label>
     <label class="f">Exp media del bicho<input name="xp" type="number" value="21648"></label>
     <label class="f">Personas<input name="n" type="number" value="4"></label>
     <label class="f">Bonus de party (%)<input name="bo" type="number" value="100"></label>
     <label class="f">Daño perdido (overkill, %)<input name="ok" type="number" step="0.5" value="0"></label></div><p class="out"></p></div>
   <div class="panel" data-calc="leech"><h4 style="margin-top:0">Leech en área</h4>
     <div class="row"><label class="f">Daño del ataque<input name="d" type="number" value="12000"></label><label class="f">Leech (%)<input name="l" type="number" step="0.1" value="15"></label><label class="f">Bichos golpeados<input name="n" type="number" value="6"></label></div><p class="out"></p></div>
   <div class="panel" data-calc="mb"><h4 style="margin-top:0">Mana Buffer</h4>
     <div class="row"><label class="f">Daño que sobra (el que te mataría)<input name="o" type="number" value="1500"></label><label class="f">Maná máximo<input name="mm" type="number" value="58000"></label></div><p class="out"></p></div>
   <div class="panel" data-calc="armor"><h4 style="margin-top:0">Armadura y armor penetration</h4>
     <div class="row"><label class="f">Armadura media del bicho<input name="a" type="number" value="113"></label><label class="f">Armor penetration (%)<input name="p" type="number" value="48"></label>
     <label class="f">Bichos por cast<input name="t" type="number" step="0.1" value="6.3"></label><label class="f">Casts físicos por hora<input name="c" type="number" value="1250"></label></div><p class="out"></p></div>
  </div>`;
  // lo que recupera la penetración por golpe, frente a lo que sube el golpe con +1 de skill
  const skillEq = rec => {
    const K = S.calc, c = K && K.a && S.chars[K.cid];
    if (!c || !['EK', 'RP', 'EM'].includes(c.voc)) return '';
    const env = calcEnv(K.hunt), sp = dmgProfile(K.cid, K.hunt).spells.map(x => [C.spellOf(x), x.hits, x.perHit]).filter(x => x[0] && x[0].el === 'physical');
    const up = wavg(sp, x => (C.rawHit(x[0], Object.assign({}, K.a, { skill: K.a.skill + 1 })) - C.rawHit(x[0], K.a)) * C.calib(x[0], K.a, env, x[2]), x => x[1]);
    return up > 0 ? L(` Con los valores de ${esc(c.name)} de arriba, +1 de skill sube cada golpe ${fmt(up, 1)}: esa penetración equivale a unos <b>${fmt(rec / up, 1)} puntos de skill</b>.`, ` With the values of ${esc(c.name)} above, +1 skill raises each hit by ${fmt(up, 1)}: that penetration is worth about <b>${fmt(rec / up, 1)} skill points</b>.`) : '';
  };
  const calc = {
    pct: v => { const d = v.dmg * 1e6; return `${fmt(v.p, 2)}% de ${fmtM(d)}/h = <b>${fmtM(d * v.p / 100)}/h</b>`; },
    gem: v => { const tm = [20, 22, 24, 30][v.t], te = [2, 2.2, 2.4, 3][v.t]; const gm = v.b * tm / 100, ge = v.s * te / 100, be = v.b * tm / te; return `Mitigación: ${fmt(v.b, 2)}% × ${tm}% = <b>${fmt(gm, 2)}%</b> menos de todo el daño. Elemento: ${fmt(v.s, 1)}% × ${fmt(te, 1)}% = <b>${fmt(ge, 2)}%</b>. Empatan cuando ese elemento es el ${fmt(be, 1)}% del daño (10 × B). <b>${gm >= ge ? 'Gana la de mitigación.' : 'Gana la de elemento.'}</b>`; },
    exp: v => { const m = v.d * 1e6 * (1 - v.ok / 100) / v.hp, xp = m * v.xp * (1 + v.bo / 100) / v.n; return `${fmt(v.d, 1)}M ÷ ${fmt(v.hp)} = <b>${fmt(m, 0)} bichos/h</b>. Exp raw por cabeza: ${fmt(m, 0)} × ${fmt(v.xp)} × ${fmt(1 + v.bo / 100, 2)} ÷ ${v.n} = <b>${fmtM(xp)}/h</b>.`; },
    leech: v => { const h = v.d * v.l / 100 * (0.1 * v.n + 0.9) / v.n; return `${fmt(v.d)} × ${fmt(v.l, 1)}% × (0,1 × ${v.n} + 0,9) ÷ ${v.n} = <b>${fmt(h, 0)}</b> de vida (${fmt(h / (v.d * v.l / 100) * 100, 0)}% de lo que daría un solo bicho).`; },
    mb: v => `8 × ${fmt(v.o)} + 25% de ${fmt(v.mm)} = <b>${fmt(8 * v.o + 0.25 * v.mm)}</b> de maná. El 25% del maná máximo se cobra como mucho una vez cada 2 s.`,
    armor: v => { const red = 0.75 * v.a, rec = red * v.p / 100; return `Cada golpe físico pierde de media ~¾ de la armadura: <b>${fmt(red, 0)}</b>. Con ${fmt(v.p)}% de penetración recuperas ${fmt(rec, 0)} por golpe, ${fmt(rec * v.t, 0)} por cast y <b>${fmt(rec * v.t * v.c / 1e3, 0)}k/h</b>.${skillEq(rec)}`; }
  };
  $$('[data-calc]').forEach(el => {
    const go = () => { const v = {}; $$('input,select', el).forEach(i => { v[i.name] = i.name === 'cid' ? i.value : +i.value; }); const r = calc[el.dataset.calc](v, el); if (r != null) el.querySelector('.out').innerHTML = r; };
    el.oninput = go; go();
    if (el.dataset.calc === 'armor') armorOut = go;
    const cs = $('select[name=cid]', el);
    if (cs) cs.onchange = () => { const d = latestDmgH(cs.value); if (d) $('input[name=dmg]', el).value = (d / 1e6).toFixed(1); go(); };
  });
  bindDmgCalc();
};

/* ================= BICHOS ================= */
const ELS = ['physical', 'fire', 'energy', 'earth', 'ice', 'holy', 'death'];
const ELS_ES = { physical: 'Físico', fire: 'Fuego', energy: 'Energía', earth: 'Tierra', ice: 'Hielo', holy: 'Sagrado', death: 'Muerte' };
VIEWS.bichos = function () {
  const list = Object.entries(S.creatures).sort((a, b) => (a[1].hunt || '').localeCompare(b[1].hunt || '') || (b[1].hp || 0) - (a[1].hp || 0));
  const row = (id, c) => `<tr data-id="${esc(id)}"><td><input name="name" value="${esc(c.name || '')}" style="min-width:12em"></td><td><input name="hunt" value="${esc(c.hunt || '')}" style="min-width:9em"></td><td><input name="hp" type="number" value="${esc(c.hp || '')}" style="width:7em"></td><td><input name="exp" type="number" value="${esc(c.exp || '')}" style="width:7em"></td><td><input name="armor" type="number" value="${esc(c.armor || '')}" style="width:5em"></td><td><input name="cls" value="${esc(c.cls || '')}" style="width:8em"></td>${ELS.map(e => `<td><input name="${e}" type="number" value="${esc(c.mods && c.mods[e] != null ? c.mods[e] : 100)}" style="width:5em"></td>`).join('')}<td><button class="ghost" data-save>Guardar</button></td></tr>`;
  $('#view').innerHTML = `${toolsNav('bichos')}<h3>Bichos</h3>
  <p class="lead">Vida, exp, armadura y % de daño que reciben por elemento (100 = normal, 115 = un 15% más). Se usan para detectar charms (5% de la vida por el % del elemento) y en las calculadoras.</p>
  <div class="panel scroll" style="padding:4px 6px"><table><thead><tr><th>Bicho</th><th>Caza</th><th>Vida</th><th>Exp</th><th>Armadura</th><th>Clase</th>${ELS.map(e => `<th>${ELS_ES[e]} %</th>`).join('')}<th></th></tr></thead>
  <tbody>${list.map(([id, c]) => row(id, c)).join('')}${row('', { hunt: S.rk.hunt || 'Gloom Pillars' })}</tbody></table></div>
  <p class="small muted">La última fila es para añadir uno nuevo.</p>`;
  $$('[data-save]').forEach(b => b.onclick = async () => {
    const tr = b.closest('tr'), v = {}; $$('input', tr).forEach(i => { v[i.name] = i.type === 'number' ? (i.value === '' ? null : +i.value) : i.value.trim(); });
    if (!v.name) { toast('Pon el nombre del bicho'); return; }
    const id = tr.dataset.id || slug(v.name);
    const c = { name: v.name.toLowerCase(), hunt: v.hunt, hp: v.hp, exp: v.exp, armor: v.armor, cls: v.cls, mods: Object.fromEntries(ELS.map(e => [e, v[e] == null ? 100 : v[e]])) };
    try { await put('creatures/' + id, c); toast('Bicho guardado'); } catch (e) { writeErr(e); }
  });
};

/* ================= AJUSTES ================= */
VIEWS.ajustes = function () {
  const st = settings();
  const F = [['atkCd', 'Cooldown de los ataques (s)', 'Para calcular el ritmo: con 2 s, el máximo es atacar el 50% de los segundos.'], ['combatGap', 'Hueco máximo dentro de un combate (s)', 'Si pasan más segundos sin daño, se considera que no está en combate.'], ['dangerPct', 'Mucha vida perdida (% de la vida máxima)', 'Para Reacción. Si no se sabe la vida máxima, se usan 1.500.'], ['critPct', 'Vida crítica (% de la vida máxima)', 'Para Supervivencia (tiempo con más de media vida perdida).'], ['nearPct', 'Casi muerte (% de la vida perdida)', 'Cuenta como casi muerte al pasar de este %.'], ['survivalK', 'Dureza de Supervivencia (base)', 'Cuanto más alta, más permisiva. La usa el paladin; el knight la multiplica por 2 (bloquea y es normal que pase apuros), el monk por 1,5 y los magos por 0,8 (casi nunca deberían pasarlos). Los apuros de un druid mientras cura al team cuentan un cuarto.'], ['walkGap', 'Pausa que no cuenta como caza (s)', 'Si el team pasa más de estos segundos sin pegar ni recibir un golpe (ciudad, AFK, depot), ese rato no cuenta para daño/h ni exp/h.'], ['huntGap', 'Hueco que separa partidas (s)', 'Si el log no tiene nada durante más de estos segundos, lo siguiente es otra partida (1800 = 30 min).'], ['reflectMax', 'Golpe máximo de reflejo', 'Golpes iguales y repetidos por debajo de esto se cuentan como reflejo.'], ['minLogS', 'Log mínimo para tener nota (s)', 'Segundos de combate con log, sumando todas sus cazas. Con menos, sale en "Todavía con poco log" (300 = 5 min).']];
  const withRaw = Object.entries(S.sessions).filter(([, x]) => x.raws && x.raws.length);
  const chk = dmgChecks(), own = chk.filter(c => !c.spectator), spec = chk.filter(c => c.spectator);
  const ratio = xs => xs.length ? xs.reduce((a, c) => a + c.r, 0) / xs.length * 100 : null;
  $('#view').innerHTML = `${toolsNav('ajustes')}<h3>Ajustes</h3>
  <p class="lead">Umbrales del análisis. Al guardarlos, las sesiones con logs guardados se pueden recalcular abajo; las demás se quedan como se calcularon.</p>
  <form class="panel" id="stForm" data-track><label class="f" style="max-width:420px;margin-bottom:12px">Tu personaje<span class="muted small">El dueño de tus Server Log. Se usa para reconocerte si la web duda.</span><input name="main" value="${esc(st.main || '')}" placeholder="Ed Snake"></label><div class="grid3">${F.map(([k, l, h]) => `<label class="f">${esc(l)}<span class="muted small">${esc(h)}</span><input name="${k}" type="number" step="any" value="${esc(st[k])}"></label>`).join('')}</div>
  <div class="row" style="margin-top:12px"><button class="primary">Guardar ajustes</button></div></form>
  <h3>Pesos de la nota</h3>
  <p class="lead">Cuánto cuenta cada métrica en la nota. ${S.readOnly ? '' : 'Se guardan para todos los que vean la web.'}</p>
  <form class="panel" id="wForm" data-track>
    <div class="grid3">
      ${SK.map(k => `<label class="f">${esc(SK_LABEL[k])} <span class="muted small">${esc(SK_HELP[k])}</span><input type="range" min="0" max="40" step="1" name="${k}" value="${st.weights[k]}"><output>${st.weights[k]}</output></label>`).join('')}
    </div>
    <div class="row" style="margin-top:12px"><button type="submit" class="primary">Guardar pesos</button><button type="button" id="wReset">Volver a los de siempre</button></div>
  </form>
  <h3>Recalcular sesiones</h3>
  <p class="lead">${withRaw.length ? `${withRaw.length} de ${Object.keys(S.sessions).length} sesiones tienen los logs guardados y se pueden rehacer con el método y los ajustes de ahora.` : 'Ninguna sesión tiene todavía los logs guardados: se guardan con las que subas a partir de ahora.'}</p>
  ${withRaw.length ? '<div class="row"><button id="rcAll">Recalcular todas</button><span class="small muted" id="rcMsg"></span></div>' : ''}
  <h3>Daño de tus compañeros en tu Server Log</h3>
  <p class="lead">${chk.length ? L(`Comparado con el Party Hunt Analyser de la misma caza (${new Set(chk.map(c => c.sid)).size} ${new Set(chk.map(c => c.sid)).size === 1 ? 'caza' : 'cazas'}): tu propio daño sale al ${pctS(ratio(own), 0)} del analyser y el de tus compañeros, al ${pctS(ratio(spec), 0)}.`, `Compared with the Party Hunt Analyser of the same hunt (${new Set(chk.map(c => c.sid)).size} ${new Set(chk.map(c => c.sid)).size === 1 ? 'hunt' : 'hunts'}): your own damage comes out at ${pctS(ratio(own), 0)} of the analyser and your teammates' at ${pctS(ratio(spec), 0)}.`) : 'Todavía no hay ninguna caza con el Server Log y el Party Hunt Analyser a la vez. Cuando subas las dos cosas de la misma caza, aquí sale cuánto del daño de cada uno llega a tu log.'}</p>
  ${chk.length ? `<div class="panel scroll" style="padding:4px 6px"><table><thead><tr><th>Caza</th><th>Jugador</th><th class="n">Log</th><th class="n">Analyser</th><th class="n">Log ÷ analyser</th></tr></thead><tbody>${chk.map(c => `<tr><td><a href="#s-${esc(c.sid)}">${esc(dfmt(c.date))}</a></td><td>${esc(c.name)}${c.spectator ? '' : ' <span class="tag">tú</span>'}</td><td class="n">${fmtM(c.log)}</td><td class="n">${fmtM(c.ana)}</td><td class="n">${pctS(c.r * 100, 0)}</td></tr>`).join('')}</tbody></table></div>` : ''}
  <h3>Copia de seguridad</h3>
  <p class="lead">Todo lo guardado (personajes, sesiones, logs en bruto, bichos, market y ajustes) en un JSON.</p>
  <div class="row"><button id="bkSave">Descargar copia</button><button id="bkCopy">Copiar al portapapeles</button></div>
  <h4>Restaurar</h4><textarea id="bkIn" placeholder="Pega aquí una copia en JSON"></textarea><div class="row" style="margin-top:8px"><input type="file" id="bkFile" accept=".json,application/json" aria-label="Fichero de la copia"><button id="bkLoad">Restaurar copia</button></div>`;
  $('#stForm').onsubmit = async e => {
    e.preventDefault(); const fd = new FormData(e.target), o = Object.assign({}, S.settings || {});
    F.forEach(([k]) => { const v = fd.get(k); if (v !== '' && isFinite(+v)) o[k] = +v; });
    o.main = String(fd.get('main') || '').trim();
    try { await put('config/settings', o); e.target.dataset.dirty = ''; toast('Ajustes guardados'); } catch (err) { writeErr(err); }
  };
  const wf = $('#wForm');
  wf.oninput = e => { const o = e.target.nextElementSibling; if (o && o.tagName === 'OUTPUT') o.textContent = e.target.value; };
  wf.onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(wf), w = {};
    SK.forEach(k => { w[k] = +fd.get(k); });
    try { await put('config/settings', Object.assign({}, S.settings || {}, { weights: w })); wf.dataset.dirty = ''; toast('Pesos guardados'); render(); } catch (err) { writeErr(err); }
  };
  $('#wReset').onclick = async () => { try { const s = Object.assign({}, S.settings || {}); delete s.weights; delete s.mix; await put('config/settings', s); wf.dataset.dirty = ''; toast('Pesos de siempre'); render(); } catch (err) { writeErr(err); } };
  if ($('#rcAll')) $('#rcAll').onclick = async () => {
    const b = $('#rcAll'), msg = $('#rcMsg'); b.disabled = true;
    let ok = 0, bad = 0;
    for (const [sid] of withRaw) { msg.textContent = `Recalculando ${ok + bad + 1} de ${withRaw.length}…`; try { if (await recalcSession(sid)) ok++; } catch (e) { bad++; } }
    msg.textContent = ''; b.disabled = false;
    toast(`${ok} sesiones recalculadas${bad ? `, ${bad} con error` : ''}`);
  };
  const dump = async () => {
    const tls = {};
    if (S.db) { try { const q = await S.db.collection('timelines').get(); q.docs.forEach(d => { tls[d.id] = d.data(); }); } catch (e) { /* sin líneas de tiempo */ } }
    const raw = {};
    if (S.db) { for (const col of ['rawlogs', 'rawparts']) { try { const q = await S.db.collection(col).get(); raw[col] = {}; q.docs.forEach(d => { raw[col][d.id] = d.data(); }); } catch (e) { /* sin logs */ } } }
    return JSON.stringify({ v: 1, at: new Date().toISOString(), chars: S.chars, sessions: S.sessions, creatures: S.creatures, market: S.items, snaps: S.snaps, settings: S.settings, links: S.links, places: S.places, teams: S.teams, timelines: tls, rawlogs: raw.rawlogs || {}, rawparts: raw.rawparts || {} });
  };
  $('#bkSave').onclick = async () => { const data = await dump(); if (!S.dl) { toast('La descarga no está disponible aquí; usa Copiar'); return; } try { await S.dl.save({ filename: `tibia-logs-${today()}.json`, data }); } catch (e) { toast('No se pudo descargar'); } };
  $('#bkCopy').onclick = async () => { try { await navigator.clipboard.writeText(await dump()); toast('Copiado'); } catch (e) { toast('No se pudo copiar'); } };
  $('#bkLoad').onclick = async () => {
    let j; const bf = $('#bkFile').files[0]; try { j = JSON.parse(bf ? await bf.text() : $('#bkIn').value); } catch (e) { toast('El JSON no es válido'); return; }
    if (!(await ask('¿Restaurar la copia? Se sobrescriben los documentos con el mismo nombre.'))) return;
    try {
      const w = async (p, d) => { await put(p, d); await sleep(120); };
      for (const [k, v] of Object.entries(j.chars || {})) await w('chars/' + k, v);
      for (const [k, v] of Object.entries(j.creatures || {})) await w('creatures/' + k, v);
      for (const [k, v] of Object.entries(j.sessions || {})) await w('sessions/' + k, v);
      for (const [k, v] of Object.entries(j.timelines || {})) await w('timelines/' + k, v);
      for (const [k, v] of Object.entries(j.rawparts || {})) await w('rawparts/' + k, v);
      for (const [k, v] of Object.entries(j.rawlogs || {})) await w('rawlogs/' + k, v);
      for (const [k, v] of Object.entries(j.market || {})) await w('market/' + k, v);
      for (const [it, ss] of Object.entries(j.snaps || {})) for (const [k, v] of Object.entries(ss)) await w(`market/${it}/snaps/${k}`, v);
      for (const [k, v] of Object.entries(j.links || {})) await w('links/' + k, v);
      for (const [k, v] of Object.entries(j.places || {})) await w('places/' + k, v);
      for (const [k, v] of Object.entries(j.teams || {})) await w('teams/' + k, v);
      if (j.settings) await w('config/settings', j.settings);
      toast('Copia restaurada');
    } catch (e) { writeErr(e); }
  };
};

/* ---------- idioma ---------- */
function setLang(l) {
  LANG = l === 'en' ? 'en' : 'es';
  try { localStorage.setItem('tl-lang', LANG); } catch (e) { /* sin almacenamiento */ }
  $$('[data-glang]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.glang === LANG)));
  if (window.TL_I18N) window.TL_I18N.set(LANG);
  acctBtn();
  render();
}
$$('[data-glang]').forEach(x => { x.setAttribute('aria-pressed', String(x.dataset.glang === LANG)); x.onclick = () => { if (x.dataset.glang !== LANG) setLang(x.dataset.glang); }; });
if (LANG === 'en' && window.TL_I18N) window.TL_I18N.set('en');

/* ---------- arranque ---------- */
window.addEventListener('hashchange', route);
route();
initDb();
}
