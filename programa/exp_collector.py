#!/usr/bin/env python3
"""Recolector diario de experiencia para Tibia Logs.

Descarga de TibiaData la lista de mundos y los highscores de experiencia
(top 1000 general de cada mundo), los compara con el
estado guardado y calcula lo ganado ayer, en 7 días y en 30 días.

Uso:
  exp_collector.py plan --state DIR
      Dice qué ficheros de estado hay que leer (en tandas de menos de 4 MB).
  exp_collector.py run --state DIR --out DIR [--date YYYY-MM-DD] [--track "A,B"] [--pub "A"] [--guild "G1,G2"]
      Descarga, calcula y deja en OUT los ficheros a publicar y a escribir
      en la base de datos, con un manifest.json que dice qué hacer con ellos.
      --track son los personajes seguidos: van todos a exptrack (solo la lee el dueño).
      --pub son los que están publicados: solo esos van a expmeta, que es pública.

Solo usa la biblioteca estándar de Python.
"""
import argparse
import concurrent.futures as cf
import datetime as dt
import json
import os
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = os.environ.get('TIBIADATA_BASE', 'https://api.tibiadata.com')
# TibiaData está en modo restringido y solo sirve la lista 'all' (top 1000 general de cada mundo).
# Si vuelve a dar listas por vocación, se pueden añadir con EXP_LISTS=all,knights,...
LISTS = [v for v in os.environ.get('EXP_LISTS', 'all').split(',') if v]
WORKERS = int(os.environ.get('EXP_WORKERS', '4'))
KEEP_DAYS = 31
FILE_MAX = int(os.environ.get('EXP_FILE_MAX', '1000000'))  # bytes por trozo de estado
DOC_MAX = 230_000             # bytes por documento de la base de datos
BATCH_MAX = 900_000           # bytes por llamada a db_write_files
PER_VOC = 100                 # mejores de cada vocación por mundo y periodo
UNIT = 1000                   # el historial guarda la exp ganada en miles
VOC_CODE = {'elite knight': 'K', 'knight': 'K', 'royal paladin': 'P', 'paladin': 'P',
            'elder druid': 'D', 'druid': 'D', 'master sorcerer': 'S', 'sorcerer': 'S',
            'exalted monk': 'M', 'monk': 'M', 'none': 'N'}
B36 = '0123456789abcdefghijklmnopqrstuvwxyz'


def b36(n):
    if n == 0:
        return ''
    neg = n < 0
    n = abs(n)
    s = ''
    while n:
        n, r = divmod(n, 36)
        s = B36[r] + s
    return ('-' if neg else '') + s


def unb36(s):
    if not s:
        return 0
    neg = s.startswith('-')
    v = int(s.lstrip('-'), 36)
    return -v if neg else v


def voc_code(v):
    return VOC_CODE.get(str(v or '').strip().lower(), 'N')


def be_kind(w):
    if not w.get('battleye_protected'):
        return 'none'
    d = str(w.get('battleye_date') or '').lower()
    return 'green' if (not d or 'release' in d) else 'yellow'


# ---------------------------------------------------------------- red
def ssl_ctx():
    ca = os.environ.get('SSL_CERT_FILE')
    if not ca and os.path.exists('/root/.ccr/ca-bundle.crt'):
        ca = '/root/.ccr/ca-bundle.crt'
    try:
        return ssl.create_default_context(cafile=ca) if ca else ssl.create_default_context()
    except Exception:
        return ssl.create_default_context()


CTX = ssl_ctx()


def get_json(path, tries=4):
    url = BASE.rstrip('/') + path
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'tibia-logs-exp/1.0 (personal ranking)'})
            ctx = CTX if url.startswith('https') else None
            with urllib.request.urlopen(req, timeout=40, context=ctx) as r:
                return json.loads(r.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            last = e
            if e.code in (400, 404):
                break
            time.sleep(2 + i * 4 if e.code in (429, 503) else 1 + i * 2)
        except Exception as e:  # red, tiempo de espera
            last = e
            time.sleep(1 + i * 2)
    raise RuntimeError(f'{path}: {last}')


def fetch_worlds():
    j = get_json('/v4/worlds')
    out = {}
    for w in (j.get('worlds') or {}).get('regular_worlds') or []:
        out[w['name']] = {
            'loc': w.get('location') or '',
            'pvp': w.get('pvp_type') or '',
            'be': be_kind(w),
            'type': w.get('game_world_type') or 'regular',
            'online': w.get('players_online') or 0,
        }
    return out


def fetch_list(world, voc):
    q = urllib.parse.quote(world)
    first = get_json(f'/v4/highscores/{q}/experience/{voc}/1')
    hs = first.get('highscores') or {}
    pages = int(((hs.get('highscore_page') or {}).get('total_pages')) or 1)
    rows = list(hs.get('highscore_list') or [])
    for p in range(2, min(pages, 20) + 1):
        j = get_json(f'/v4/highscores/{q}/experience/{voc}/{p}')
        rows += (j.get('highscores') or {}).get('highscore_list') or []
    return rows


def fetch_all(worlds, log):
    jobs = [(w, v) for w in worlds for v in LISTS]
    res, failed = {}, []
    with cf.ThreadPoolExecutor(max_workers=WORKERS) as ex:
        fut = {ex.submit(fetch_list, w, v): (w, v) for w, v in jobs}
        done = 0
        for f in cf.as_completed(fut):
            w, v = fut[f]
            done += 1
            try:
                for r in f.result():
                    name = r.get('name')
                    if not name:
                        continue
                    res[name] = {'world': r.get('world') or w, 'voc': voc_code(r.get('vocation')),
                                 'level': int(r.get('level') or 0), 'exp': int(r.get('value') or 0)}
            except Exception as e:
                failed.append(f'{w}/{v}')
                log(f'falló {w}/{v}: {e}')
            if done % 20 == 0:
                log(f'{done}/{len(jobs)} listas')
    return res, failed


# ---------------------------------------------------------------- estado
def read_state(sdir):
    meta_p = os.path.join(sdir, 'state', 'meta.json')
    meta = json.load(open(meta_p, encoding='utf-8')) if os.path.exists(meta_p) else {}
    players = {}
    for f in meta.get('files', []):
        p = os.path.join(sdir, f['path'])
        if not os.path.exists(p):
            raise SystemExit(f'Falta el fichero de estado {f["path"]}: léelo antes de seguir.')
        with open(p, encoding='utf-8') as fh:
            for line in fh:
                line = line.rstrip('\n')
                if not line:
                    continue
                name, world, voc, level, exp, ring = (line.split('\t') + [''] * 6)[:6]
                players[name] = {'world': world, 'voc': voc, 'level': int(level or 0), 'exp': int(exp or 0),
                                 'ring': ring.split(',') if ring else []}
    return meta, players


def write_state(odir, meta, players, days):
    n = len(days)
    lines = []
    for name in sorted(players):
        p = players[name]
        ring = list(p['ring'][-n:])
        while ring and ring[0] == '':
            ring.pop(0)
        lines.append(f"{name}\t{p['world']}\t{p['voc']}\t{p['level']}\t{p['exp']}\t{','.join(ring)}\n")
    files, cur, size, k = [], [], 0, 0
    os.makedirs(os.path.join(odir, 'publish', 'state'), exist_ok=True)

    def flush():
        nonlocal cur, size, k
        if not cur:
            return
        rel = f'state/p-{k}.tsv'
        with open(os.path.join(odir, 'publish', rel), 'w', encoding='utf-8') as fh:
            fh.writelines(cur)
        files.append({'path': rel, 'size': size})
        cur, size, k = [], 0, k + 1

    for ln in lines:
        b = len(ln.encode('utf-8'))
        if size + b > FILE_MAX:
            flush()
        cur.append(ln)
        size += b
    flush()
    meta['files'] = files
    with open(os.path.join(odir, 'publish', 'state', 'meta.json'), 'w', encoding='utf-8') as fh:
        json.dump(meta, fh, ensure_ascii=False)
    return files


def ring_gain(p, days, since):
    """Suma de lo ganado en los días posteriores a 'since' (fecha ISO)."""
    total, act = 0, 0
    ring = p['ring']
    off = len(days) - len(ring)
    for i, v in enumerate(ring):
        d = days[i + off] if i + off < len(days) else None
        if d and d > since and v:
            g = unb36(v) * UNIT
            total += g
            if g > 0:
                act += 1
    return total, act


def window(days, k):
    """Descarga de partida de un periodo de k días: la más cercana a hace k días (si falta alguna,
    no siempre hay una de ese día justo). La web usa la misma regla (expWin en app.js).
    Devuelve la fecha de partida, los días reales que cubre y cuántas descargas hay dentro."""
    if len(days) < 2:
        return {'from': None, 'days': 0, 'n': 0}
    dd = [dt.date.fromisoformat(d) for d in days]
    i = len(days) - 2
    if k > 1:
        for j in range(len(days) - 2, -1, -1):
            if abs((dd[-1] - dd[j]).days - k) < abs((dd[-1] - dd[i]).days - k):
                i = j
    return {'from': days[i], 'days': (dd[-1] - dd[i]).days, 'n': len(days) - 1 - i}


# ---------------------------------------------------------------- comandos
def cmd_plan(a):
    meta_p = os.path.join(a.state, 'state', 'meta.json')
    if not os.path.exists(meta_p):
        print(json.dumps({'first_run': True, 'read_batches': []}))
        return
    meta = json.load(open(meta_p, encoding='utf-8'))
    batches, cur, size = [], [], 0
    for f in meta.get('files', []):
        if cur and (size + f['size'] > 3_900_000 or len(cur) >= 30):
            batches.append(cur)
            cur, size = [], 0
        cur.append(f['path'])
        size += f['size']
    if cur:
        batches.append(cur)
    print(json.dumps({'first_run': False, 'last_run': meta.get('lastRun'), 'read_batches': batches}))


def cmd_run(a):
    t0 = time.time()
    log = lambda m: print(f'[{time.time() - t0:5.0f}s] {m}', file=sys.stderr, flush=True)
    today = a.date or dt.date.today().isoformat()
    meta, players = read_state(a.state)
    days = list(meta.get('days', []))
    if days and days[-1] >= today:
        raise SystemExit(f'Ya hay datos del {days[-1]}: no hay nada que hacer hoy.')
    worlds = fetch_worlds()
    log(f'{len(worlds)} mundos')
    if a.worlds:
        keep = set(a.worlds.split(','))
        worlds = {k: v for k, v in worlds.items() if k in keep}
    snap, failed = fetch_all(sorted(worlds), log)
    log(f'{len(snap)} personajes descargados, {len(failed)} listas fallidas')
    if not snap:
        raise SystemExit('No se ha descargado ningún personaje: no guardo nada.')
    failed_worlds = {f.split('/')[0] for f in failed}

    first = not days
    n_old = len(days)
    days.append(today)
    drop = max(0, len(days) - KEEP_DAYS)
    days = days[drop:]
    seen = set()

    def shifted(ring):
        full = [''] * max(0, n_old - len(ring)) + list(ring[-n_old:] if n_old else [])
        return full[drop:]
    for name, cur in snap.items():
        seen.add(name)
        p = players.get(name)
        if p is None:
            players[name] = {'world': cur['world'], 'voc': cur['voc'], 'level': cur['level'], 'exp': cur['exp'], 'ring': []}
            continue
        ring = shifted(p['ring'])
        gain = cur['exp'] - p['exp'] if p['exp'] else 0
        ring.append(b36(round(gain / UNIT)) if not first else '')
        players[name] = {'world': cur['world'], 'voc': cur['voc'], 'level': cur['level'], 'exp': cur['exp'], 'ring': ring}
    for name in list(players):
        if name in seen:
            continue
        p = players[name]
        ring = shifted(p['ring'])
        ring.append('')
        p['ring'] = ring
        # fuera del top y sin nada en 30 días (o mundo caído hoy no cuenta): se olvida
        if not any(ring) and p['world'] not in failed_worlds:
            del players[name]

    meta['firstDay'] = meta.get('firstDay') or days[0]
    win = {'d': window(days, 1), 'w': window(days, 7), 'm': window(days, 30)}
    cover = {per: x['days'] for per, x in win.items()}

    # ranking por periodo, mundo y vocación
    periods = {per: x['from'] or today for per, x in win.items()}
    rank = {p: {} for p in periods}
    gains = {p: {} for p in periods}   # solo lo ganado: es lo que ordena los puestos
    net = {p: {} for p in periods}     # también lo perdido: para los seguidos y la guild
    for name, p in players.items():
        if p['world'] not in worlds:
            continue
        for per, s in periods.items():
            if per == 'd':
                g = unb36(p['ring'][-1]) * UNIT if p['ring'] else 0
                act = 1 if g > 0 else 0
            else:
                g, act = ring_gain(p, days, s)
            if g:
                net[per][name] = (g, act)
            if g > 0:
                gains[per][name] = (g, act)
                rank[per].setdefault(p['world'], {}).setdefault(p['voc'], []).append((g, name, p['level'], act))
    os.makedirs(os.path.join(a.out, 'db'), exist_ok=True)
    run_id = today + '-' + os.urandom(3).hex()
    db = []
    for per in periods:
        chunks, cur, size, k = [], {}, 0, 0
        for world in sorted(rank[per]):
            parts = []
            for voc, lst in rank[per][world].items():
                lst.sort(reverse=True)
                for g, name, level, act in lst[:PER_VOC]:
                    parts.append((g, f'{name}|{voc}|{level}|{g}|{act}'))
            parts.sort(reverse=True)
            s = ';'.join(x[1] for x in parts)
            b = len(s.encode('utf-8')) + len(world) + 8
            if cur and size + b > DOC_MAX:
                chunks.append(cur)
                cur, size = {}, 0
            cur[world] = s
            size += b
        if cur:
            chunks.append(cur)
        for k, ch in enumerate(chunks):
            doc = {'run': run_id, 'p': per, 'k': k, 'asOf': today, 'n': len(chunks), 'worlds': ch}
            fp = os.path.join(a.out, 'db', f'exprank-{per}-{k}.json')
            json.dump(doc, open(fp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
            db.append({'path': f'exprank/{run_id}-{per}-{k}', 'file_path': os.path.abspath(fp), 'size': os.path.getsize(fp)})

    # tus personajes
    track = [t.strip() for t in (a.track or '').split(',') if t.strip()]
    tr = {}
    if track:
        order = {per: sorted(gains[per].items(), key=lambda x: -x[1][0]) for per in periods}
        pos = {per: {nm: i + 1 for i, (nm, _) in enumerate(order[per])} for per in periods}
        low = {nm.lower(): nm for nm in players}
        for t in track:
            nm = low.get(t.lower())
            if not nm:
                tr[t] = {'found': False, 'name': t}
                continue
            p = players[nm]
            row = {'found': True, 'name': nm, 'world': p['world'], 'voc': p['voc'], 'level': p['level']}
            for per in periods:
                g = net[per].get(nm, (0, 0))
                row[per] = g[0]
                row[per + 'Act'] = g[1]
                row[per + 'Rank'] = pos[per].get(nm)
                same = [x for x in order[per] if players[x[0]]['world'] == p['world']]
                row[per + 'WorldRank'] = next((i + 1 for i, x in enumerate(same) if x[0] == nm), None)
            tr[t] = row
    # guilds de tus personajes: miembros que salen en el top 1000 de su mundo, con lo ganado
    guilds = {}
    low_all = {nm.lower(): nm for nm in players}
    for gname in [g.strip() for g in (a.guild or '').split(',') if g.strip()]:
        try:
            gj = (get_json('/v4/guild/' + urllib.parse.quote(gname)).get('guild') or {})
        except Exception as e:
            log(f'falló la guild {gname}: {e}')
            continue
        members = gj.get('members') or []
        rows = []
        for m in members:
            nm = low_all.get(str(m.get('name') or '').lower())
            if not nm:
                continue
            p = players[nm]
            g = {per: net[per].get(nm, (0, 0)) for per in periods}
            rows.append([nm, p['voc'], p['level'], g['d'][0], g['w'][0], g['m'][0], g['d'][1], g['w'][1], g['m'][1]])
        rows.sort(key=lambda r: (-r[3], -r[2]))
        guilds[gj.get('name') or gname] = {'world': gj.get('world') or '', 'n': len(members), 'rows': rows}
        log(f'guild {gname}: {len(rows)} de {len(members)} miembros en el top')
    pub = {t.strip().lower() for t in (a.pub or '').split(',') if t.strip()}
    pub_tr = {t: row for t, row in tr.items() if t.lower() in pub}
    updated = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    info = {'run': run_id, 'asOf': today, 'updated': updated,
            'days': days, 'cover': cover, 'win': win, 'first': first, 'perVoc': PER_VOC,
            'tracked': 'Top 1000 general de experiencia de cada mundo (highscores de tibia.com vía TibiaData).',
            'failed': failed[:40], 'nFailed': len(failed), 'nPlayers': len(snap),
            'worlds': worlds, 'track': pub_tr, 'guilds': guilds}
    fp = os.path.join(a.out, 'db', 'exptrack-info.json')
    json.dump({'run': run_id, 'asOf': today, 'updated': updated, 'track': tr},
              open(fp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    db.append({'path': f'exptrack/{run_id}', 'file_path': os.path.abspath(fp), 'size': os.path.getsize(fp)})
    log(f'{len(tr)} personajes seguidos, {len(pub_tr)} publicados')
    fp = os.path.join(a.out, 'db', 'expmeta-info.json')
    json.dump(info, open(fp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    db.append({'path': f'expmeta/{run_id}', 'file_path': os.path.abspath(fp), 'size': os.path.getsize(fp)})

    # documentos de la base de datos: se crean nuevos cada día y se borran los de hace dos volcados
    runs = list(meta.get('dbRuns', []))
    runs.append({'run': run_id, 'paths': [d['path'] for d in db]})
    old = runs[:-2]
    meta['dbRuns'] = runs[-2:]
    db_delete = [p for r in old for p in r['paths']]

    meta.update({'days': days, 'lastRun': today})
    old_files = [f['path'] for f in meta.get('files', [])]
    files = write_state(a.out, meta, players, days)
    batches, cur, size = [], [], 0
    for d in db:
        if cur and (size + d['size'] > BATCH_MAX or len(cur) >= 45):
            batches.append(cur)
            cur, size = [], 0
        cur.append({'op': 'set', 'path': d['path'], 'file_path': d['file_path']})
        size += d['size']
    if cur:
        batches.append(cur)
    new_paths = {f['path'] for f in files}
    manifest = {
        'publish': [{'as': f['path'], 'path': os.path.abspath(os.path.join(a.out, 'publish', f['path']))} for f in files]
                   + [{'as': 'state/meta.json', 'path': os.path.abspath(os.path.join(a.out, 'publish', 'state', 'meta.json'))}],
        'remove': [p for p in old_files if p not in new_paths],
        'db_batches': batches,
        'db_delete': db_delete,
        'summary': {'date': today, 'players': len(snap), 'tracked_state': len(players), 'worlds': len(worlds),
                    'failed_lists': len(failed), 'cover': cover, 'seconds': round(time.time() - t0)}
    }
    json.dump(manifest, open(os.path.join(a.out, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(manifest['summary'], ensure_ascii=False))


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('plan')
    p.add_argument('--state', required=True)
    r = sub.add_parser('run')
    r.add_argument('--state', required=True)
    r.add_argument('--out', required=True)
    r.add_argument('--date')
    r.add_argument('--track', default='')
    r.add_argument('--pub', default='')
    r.add_argument('--worlds', default='')
    r.add_argument('--guild', default='')
    a = ap.parse_args()
    (cmd_plan if a.cmd == 'plan' else cmd_run)(a)


if __name__ == '__main__':
    main()
