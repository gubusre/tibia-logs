/* Base de datos y cuentas (Supabase). app.js pide db, user y downloads con TL_NUBE.use(). */
(function () {
  const cfg = window.TL_CONFIG || {};
  const sb = cfg.url && cfg.key && window.supabase
    ? window.supabase.createClient(cfg.url, cfg.key, { auth: { detectSessionInUrl: false } }) : null;
  const T = () => sb.from('docs');
  const PAGE = 500;
  const fail = e => Object.assign(new Error(e.message || 'error'), { code: e.code === '42501' ? 'permission_denied' : e.code || 'unavailable' });
  const cut = p => { const i = p.lastIndexOf('/'); return [p.slice(0, i), p.slice(i + 1)]; };
  const docSnap = (id, data) => ({ id, exists: data !== undefined, data: () => data, metadata: { fromCache: false } });

  // suscripciones: se vuelve a leer lo que toca tras cada escritura y al volver a la pestaña
  const subs = new Set();
  let last = Date.now();
  function listen(col, read, ok, bad) {
    const s = { col, t: 0, n: 0, off: false };
    s.run = async () => {
      const n = ++s.n;
      try { const v = await read(); if (!s.off && n === s.n) ok(v); }
      catch (e) { if (!s.off && n === s.n && bad) bad(e); }
    };
    subs.add(s); s.run();
    return () => { s.off = true; subs.delete(s); };
  }
  const touched = col => subs.forEach(s => { if (s.col === col) { clearTimeout(s.t); s.t = setTimeout(s.run, 150); } });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - last < 300000) return;
    last = Date.now(); subs.forEach(s => s.run());
  });

  function query(col, q) {
    const add = o => query(col, Object.assign({}, q, o));
    const get = async () => {
      const rows = [];
      for (let from = 0; ; from += PAGE) {
        const size = q.limit ? Math.min(PAGE, q.limit - from) : PAGE;
        let r = T().select('id,data').eq('col', col);
        for (const [f, v] of q.where) r = r.eq('data->>' + f, v);
        if (q.order) r = r.order('data->>' + q.order[0], { ascending: q.order[1] !== 'desc' });
        const { data, error } = await r.order('id').range(from, from + size - 1);
        if (error) throw fail(error);
        rows.push(...data);
        if (data.length < size || (q.limit && rows.length >= q.limit)) break;
      }
      return { docs: rows.map(x => docSnap(x.id, x.data)), metadata: { fromCache: false } };
    };
    return {
      where: (f, op, v) => { if (op !== '==') throw new Error('Solo se admite =='); return add({ where: [...q.where, [f, v]] }); },
      orderBy: (f, dir) => add({ order: [f, dir] }),
      limit: n => add({ limit: n }),
      get, onSnapshot: (ok, bad) => listen(col, get, ok, bad)
    };
  }
  const db = {
    collection: col => query(col, { where: [] }),
    doc: path => {
      const [col, id] = cut(path);
      const get = async () => {
        const { data, error } = await T().select('data').eq('col', col).eq('id', id).maybeSingle();
        if (error) throw fail(error);
        return docSnap(id, data ? data.data : undefined);
      };
      return {
        get, onSnapshot: (ok, bad) => listen(col, get, ok, bad),
        set: async data => { const { error } = await T().upsert({ col, id, data }); if (error) throw fail(error); touched(col); },
        delete: async () => { const { error } = await T().delete().eq('col', col).eq('id', id); if (error) throw fail(error); touched(col); }
      };
    }
  };

  // Voz abre la web con #voz=<pase>[&ir=<página>]: se cambia por una sesión y se quita de la dirección
  const pass = /^#voz=([\w.-]+)(?:&ir=([\w-]+))?$/.exec(location.hash);
  if (pass) history.replaceState(null, '', '#' + (pass[2] || 'tu'));
  async function enter() {
    // el dueño que ya ha entrado con su contraseña sigue como dueño: el pase le daría la cuenta de un jugador
    if (pass && !((await sb.auth.getSession()).data.session && (await sb.rpc('es_dueno')).data === true)) {
      const { data, error } = await sb.functions.invoke('entrar-voz', { body: { ticket: pass[1] } });
      const r = error ? { error } : await sb.auth.verifyOtp({ type: 'magiclink', token_hash: data.token_hash });
      if (r.error) window.TL_NUBE.passError = true;
    }
    return (await sb.auth.getSession()).data.session;
  }
  const session = sb ? Promise.resolve().then(enter) : Promise.resolve(null);
  const user = {
    id: async () => { const s = await session; return s ? s.user.id : null; },
    isOwner: async () => {
      if (!(await session)) return false;
      const { data, error } = await sb.rpc('es_dueno');
      if (error) throw fail(error);
      return data === true;
    }
  };
  const downloads = { save: async ({ filename, data }) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  } };
  window.TL_NUBE = {
    use: async k => {
      if (k === 'downloads') return downloads;
      if (sb && k === 'db') return db;
      if (sb && k === 'user') return user;
      throw new Error('no disponible: ' + k);
    },
    session,
    login: async (email, password) => {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw fail(error);
      location.reload();
    },
    logout: async () => { await sb.auth.signOut({ scope: 'local' }); location.reload(); }
  };
})();
