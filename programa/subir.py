#!/usr/bin/env python3
"""Volcado diario de exp: baja los highscores, calcula y lo guarda en Supabase. Sin Claude.

Necesita SUPABASE_URL y SUPABASE_SECRET (la clave secreta, solo en los secretos de GitHub).
El historial de 31 días vive en la colección privada expstate; la primera vez sale de semilla/.
Solo usa la biblioteca estándar de Python.
"""
import datetime as dt
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
SEMILLA = os.path.join(AQUI, '..', 'semilla')
URL = os.environ['SUPABASE_URL'].rstrip('/') + os.environ.get('REST_PATH', '/rest/v1')
KEY = os.environ['SUPABASE_SECRET']
MAX_FALLOS = 5                                   # listas fallidas que se aceptan sin repetir
ESPERA = int(os.environ.get('EXP_ESPERA', '600'))  # segundos antes de repetir la descarga


def api(method, query, body=None, tries=4):
    h = {'apikey': KEY, 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal'}
    if not KEY.startswith('sb_'):  # las claves antiguas son un JWT y van también aquí
        h['Authorization'] = 'Bearer ' + KEY
    data = None if body is None else json.dumps(body, ensure_ascii=False).encode('utf-8')
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(f'{URL}/docs?{query}', data=data, headers=h, method=method), timeout=120) as r:
                t = r.read()
                return json.loads(t) if t else None
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf-8', 'replace')[:300]
            if e.code < 500 and e.code != 429 or i == tries - 1:
                raise SystemExit(f'Supabase respondió {e.code}: {msg}')
        except OSError as e:
            if i == tries - 1:
                raise SystemExit(f'No se pudo hablar con Supabase: {e}')
        time.sleep(3 * (i + 1))


def quote(v):
    return urllib.parse.quote(v, safe='')


def read(col, id_=None):
    q = f'select=id,data&col=eq.{quote(col)}' + (f'&id=eq.{quote(id_)}' if id_ else '') + '&order=id'
    return {r['id']: r['data'] for r in api('GET', q)}


def write(col, id_, data):
    api('POST', 'on_conflict=col,id', [{'col': col, 'id': id_, 'data': data}])


def delete(col, id_):
    api('DELETE', f'col=eq.{quote(col)}&id=eq.{quote(id_)}')


def load_state(sdir):
    """Deja el estado en disco como lo espera exp_collector.py. Devuelve los trozos guardados."""
    os.makedirs(os.path.join(sdir, 'state'))
    meta = read('expstate', 'meta').get('meta')
    if not meta:
        for f in os.listdir(SEMILLA) if os.path.isdir(SEMILLA) else []:
            shutil.copy(os.path.join(SEMILLA, f), os.path.join(sdir, 'state', f))
        return []
    for f in meta['files']:
        part = read('expstate', f['doc']).get(f['doc'])
        if part is None:
            raise SystemExit(f'Falta el trozo {f["doc"]} del historial')
        with open(os.path.join(sdir, f['path']), 'w', encoding='utf-8') as fh:
            fh.write(part['tsv'])
    with open(os.path.join(sdir, 'state', 'meta.json'), 'w', encoding='utf-8') as fh:
        json.dump(meta, fh)
    return [f['doc'] for f in meta['files']]


def main():
    chars = [c for c in read('chars').values() if c.get('name') and c.get('rank') is not False]
    track = ','.join(c['name'] for c in chars)
    pub = ','.join(c['name'] for c in chars if c.get('pub') is True)
    guild = ','.join(sorted({c['guild'] for c in chars if c.get('guild')}))
    with tempfile.TemporaryDirectory() as tmp:
        sdir = os.path.join(tmp, 'estado')
        old_parts = load_state(sdir)
        meta_p = os.path.join(sdir, 'state', 'meta.json')
        if os.path.exists(meta_p):
            days = json.load(open(meta_p, encoding='utf-8')).get('days') or ['']
            if days[-1] >= dt.date.today().isoformat():
                print(f'Ya hay datos del {days[-1]}: no hay nada que hacer.')
                return
        for i in range(3):
            out = os.path.join(tmp, f'salida-{i}')
            subprocess.run([sys.executable, os.path.join(AQUI, 'exp_collector.py'), 'run', '--state', sdir, '--out', out,
                            '--track', track, '--pub', pub, '--guild', guild], check=True)
            man = json.load(open(os.path.join(out, 'manifest.json'), encoding='utf-8'))
            if man['summary']['failed_lists'] <= MAX_FALLOS or i == 2:
                break
            print(f"{man['summary']['failed_lists']} mundos sin respuesta: repito en {ESPERA} s", flush=True)
            time.sleep(ESPERA)
        # expmeta va la última: es la que la web mira para saber qué volcado enseñar
        ops = [op for b in man['db_batches'] for op in b]
        for op in sorted(ops, key=lambda o: o['path'].startswith('expmeta/')):
            col, id_ = op['path'].rsplit('/', 1)
            write(col, id_, json.load(open(op['file_path'], encoding='utf-8')))
        # el historial: trozos con nombre nuevo y meta al final; si se corta, vale el de ayer
        run = man['summary']['date']
        meta = json.load(open(os.path.join(out, 'publish', 'state', 'meta.json'), encoding='utf-8'))
        for k, f in enumerate(meta['files']):
            f['doc'] = f'{run}-p-{k}'
            write('expstate', f['doc'], {'tsv': open(os.path.join(out, 'publish', f['path']), encoding='utf-8').read()})
        write('expstate', 'meta', meta)
        for d in set(old_parts) - {f['doc'] for f in meta['files']}:
            delete('expstate', d)
        for p in man['db_delete']:
            delete(*p.rsplit('/', 1))
        print(json.dumps(man['summary'], ensure_ascii=False))


if __name__ == '__main__':
    main()
