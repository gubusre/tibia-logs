/* Motor de análisis de logs de Tibia.
   Lee Server Log, Local Chat y los textos de los analysers, y calcula
   las métricas de cada sesión. Se usa en la web y en las pruebas (Node). */
(function (G) {
'use strict';

const VOC = {
  EK: { label: 'Elite Knight', short: 'EK', hp: 15 },
  RP: { label: 'Royal Paladin', short: 'RP', hp: 10 },
  ED: { label: 'Elder Druid', short: 'ED', hp: 5 },
  MS: { label: 'Master Sorcerer', short: 'MS', hp: 5 },
  EM: { label: 'Exalted Monk', short: 'EM', hp: 10 }
};

function maxHpFor(voc, level) {
  const v = VOC[voc];
  if (!v || !level) return null;
  return 185 + v.hp * (Math.max(8, level) - 8);
}

/* Spells conocidos: palabras -> nombre, tipo (atk/heal/sup) y vocación */
const SPELLS = {
  'exori': ['Berserk', 'atk', 'EK'], 'exori gran': ['Fierce Berserk', 'atk', 'EK'],
  'exori mas': ['Groundshaker', 'atk', 'EK'], 'exori min': ['Front Sweep', 'atk', 'EK'],
  'exori ico': ['Brutal Strike', 'atk', 'EK'], 'exori gran ico': ['Annihilation', 'atk', 'EK'],
  'exori hur': ['Whirlwind Throw', 'atk', 'EK'], 'exori amp kor': ["Executioner's Throw", 'atk', 'EK'],
  'exori moe ico': ['Physical Strike', 'atk', 'ED'],
  'utito tempo': ['Blood Rage', 'sup', 'EK'], 'utamo tempo': ['Protector', 'sup', 'EK'],
  'exeta res': ['Challenge', 'sup', 'EK'], 'exeta amp res': ['Chivalrous Challenge', 'sup', 'EK'],
  'exura ico': ['Wound Cleansing', 'heal', 'EK'], 'exura med ico': ['Fair Wound Cleansing', 'heal', 'EK'],
  'exura gran ico': ['Intense Wound Cleansing', 'heal', 'EK'],
  'utura': ['Recovery', 'heal', ''], 'utura gran': ['Intense Recovery', 'heal', ''],
  'exori san': ['Divine Missile', 'atk', 'RP'], 'exevo mas san': ['Divine Caldera', 'atk', 'RP'],
  'exori con': ['Ethereal Spear', 'atk', 'RP'], 'exori gran con': ['Strong Ethereal Spear', 'atk', 'RP'],
  'exura san': ['Divine Healing', 'heal', 'RP'], 'exura gran san': ['Salvation', 'heal', 'RP'],
  'utito tempo san': ['Sharpshooter', 'sup', 'RP'], 'utamo tempo san': ['Swift Foot', 'sup', 'RP'],
  'exevo gran frigo hur': ['Strong Ice Wave', 'atk', 'ED'], 'exevo frigo hur': ['Ice Wave', 'atk', 'ED'],
  'exevo tera hur': ['Terra Wave', 'atk', 'ED'], 'exevo gran mas frigo': ['Eternal Winter', 'atk', 'ED'],
  'exevo gran mas tera': ['Wrath of Nature', 'atk', 'ED'],
  'exori frigo': ['Ice Strike', 'atk', 'ED'], 'exori gran frigo': ['Strong Ice Strike', 'atk', 'ED'],
  'exori max frigo': ['Ultimate Ice Strike', 'atk', 'ED'], 'exori tera': ['Terra Strike', 'atk', 'ED'],
  'exori gran tera': ['Strong Terra Strike', 'atk', 'ED'], 'exori max tera': ['Ultimate Terra Strike', 'atk', 'ED'],
  'exura gran mas res': ['Mass Healing', 'heal', 'ED'], 'exura sio': ['Heal Friend', 'heal', 'ED'],
  'exevo gran mas flam': ["Hell's Core", 'atk', 'MS'], 'exevo gran mas vis': ['Rage of the Skies', 'atk', 'MS'],
  'exevo vis hur': ['Energy Wave', 'atk', 'MS'], 'exevo flam hur': ['Fire Wave', 'atk', 'MS'],
  'exevo vis lux': ['Energy Beam', 'atk', 'MS'], 'exevo gran vis lux': ['Great Energy Beam', 'atk', 'MS'],
  'exori flam': ['Flame Strike', 'atk', ''], 'exori vis': ['Energy Strike', 'atk', ''],
  'exori mort': ['Death Strike', 'atk', 'MS'], 'exori gran flam': ['Strong Flame Strike', 'atk', 'MS'],
  'exori gran vis': ['Strong Energy Strike', 'atk', 'MS'], 'exori max flam': ['Ultimate Flame Strike', 'atk', 'MS'],
  'exori max vis': ['Ultimate Energy Strike', 'atk', 'MS'],
  'utori flam': ['Ignite', 'atk', 'MS'], 'utori vis': ['Electrify', 'atk', 'MS'], 'utori mort': ['Curse', 'atk', 'MS'],
  'utori kor': ['Inflict Wound', 'atk', 'EK'], 'utori pox': ['Envenom', 'atk', 'ED'], 'utori san': ['Holy Flash', 'atk', 'RP'],
  'utamo vita': ['Magic Shield', 'sup', ''], 'exana vita': ['Cancel Magic Shield', 'sup', ''],
  'exura': ['Light Healing', 'heal', ''], 'exura gran': ['Intense Healing', 'heal', ''],
  'exura vita': ['Ultimate Healing', 'heal', ''], 'utani hur': ['Haste', 'sup', ''],
  'utani gran hur': ['Strong Haste', 'sup', ''], 'exana pox': ['Cure Poison', 'sup', ''],
  'utevo lux': ['Light', 'other', ''], 'utevo gran lux': ['Great Light', 'other', ''],
  'exevo pan': ['Food', 'other', '']
};

function normWords(text) {
  let w = String(text || '').toLowerCase();
  const q = w.indexOf('"');
  if (q >= 0) w = w.slice(0, q);
  return w.replace(/[^a-z' ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function classify(w) {
  const k = SPELLS[w];
  if (k) return { n: k[0], t: k[1], v: k[2] };
  if (/^(exori|utori)\b/.test(w)) return { n: '', t: 'atk', v: '' };
  if (/^exevo\b/.test(w)) {
    if (/^exevo (pan|con|grav vita|infir)\b/.test(w)) return { n: '', t: 'other', v: '' };
    return { n: '', t: 'atk', v: '' };
  }
  if (/^(exura|utura)\b/.test(w)) return { n: '', t: 'heal', v: '' };
  if (/^(utito|utani|utamo|uteta|exeta|exana|utevo|adeta)\b/.test(w)) return { n: '', t: 'sup', v: '' };
  if (/^(adori|adevo|adito|adana|adura|adeta)\b/.test(w)) return { n: '', t: 'other', v: '' };
  return null;
}

function spellName(w) {
  const k = SPELLS[w];
  return k ? k[0] : w;
}

/* ---------- utilidades ---------- */
const num = s => Number(String(s).replace(/[.,\s]/g, '')) || 0;
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const pad = n => String(n).padStart(2, '0');

function detectDate(text) {
  const head = String(text).slice(0, 600);
  let m = head.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = head.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2}),?\s+(?:\d{1,2}:\d{2}(?::\d{2})?\s+)?(\d{4})/i);
  if (m) return `${m[3]}-${pad(MONTHS[m[1].toLowerCase().slice(0, 3)])}-${pad(m[2])}`;
  m = head.match(/(\d{1,2})[./](\d{1,2})[./](\d{4})/);
  if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  return null;
}

/* Divide un texto en líneas con hora.
   Tibia guarda cada canal con una cabecera "Channel X saved Sat Oct 31 10:17:38 2026" y las
   últimas 1000 líneas, así que un .txt con varios guardados repite líneas y mezcla días.
   Aquí cada línea recibe su fecha (la de su cabecera), se quitan las repetidas entre guardados
   seguidos y se apunta qué tramos de tiempo cubre de verdad el log (cover). */
const HDR = /^\s*Channel (.+?) saved (?:at )?(?:[A-Za-z]{3},? )?([A-Za-z]{3}) (\d{1,2}) (\d{1,2}):(\d{2}):(\d{2}) (\d{4})/;
const TLINE = /^\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s+(.*\S)\s*$/;

function mergeIv(iv, join) {
  const a = iv.filter(x => x && x[1] >= x[0]).map(x => [x[0], x[1]]).sort((x, y) => x[0] - y[0]);
  const out = [];
  for (const x of a) {
    const l = out[out.length - 1];
    if (l && x[0] <= l[1] + (join || 1)) l[1] = Math.max(l[1], x[1]);
    else out.push(x);
  }
  return out;
}

// mayor k con: las últimas k líneas de A == las primeras k de B
function overlapLen(A, B) {
  if (!A.length || !B.length) return 0;
  const key = l => l.t + '|' + l.rest;
  const b0 = key(B[0]);
  for (let j = Math.max(0, A.length - B.length); j < A.length; j++) {
    if (key(A[j]) !== b0) continue;
    let ok = true;
    for (let i = j; i < A.length; i++) if (key(A[i]) !== key(B[i - j])) { ok = false; break; }
    if (ok) return A.length - j;
  }
  return 0;
}

function timedLines(text) {
  const raw = String(text).replace(/\r/g, '').split('\n');
  const segs = [];
  let cur = null, withSec = 0, noSec = 0;
  for (const line of raw) {
    const h = line.match(HDR);
    if (h && MONTHS[h[2].toLowerCase().slice(0, 3)]) {
      cur = { base: Date.UTC(+h[7], MONTHS[h[2].toLowerCase().slice(0, 3)] - 1, +h[3]) / 1000, hs: (+h[4]) * 3600 + (+h[5]) * 60 + (+h[6]), ln: [] };
      segs.push(cur);
      continue;
    }
    const m = line.match(TLINE);
    if (!m) continue;
    if (!cur) { cur = { base: null, hs: null, ln: [] }; segs.push(cur); }
    if (m[3]) withSec++; else noSec++;
    cur.ln.push({ sec: (+m[1]) * 3600 + (+m[2]) * 60 + (m[3] ? +m[3] : 0), rest: m[4] });
  }
  for (const g of segs) {
    if (g.base != null) {
      // una línea con hora posterior a la del guardado es del día anterior
      for (const l of g.ln) l.t = g.base + l.sec - (l.sec > g.hs + 120 ? 86400 : 0);
      g.save = g.base + g.hs;
    } else {
      let day = 0, prev = -1;
      for (const l of g.ln) { if (prev >= 0 && l.sec < prev - 6 * 3600) day++; prev = l.sec; l.t = day * 86400 + l.sec; }
      g.save = g.ln.length ? g.ln[g.ln.length - 1].t : 0;
    }
  }
  const order = segs.filter(g => g.ln.length).map((g, i) => [g, i]).sort((a, b) => a[0].save - b[0].save || a[1] - b[1]).map(x => x[0]);
  const lines = [], cover = [];
  let dup = 0, prev = null;
  for (const g of order) {
    const k = prev ? overlapLen(prev.ln, g.ln) : 0;
    dup += k;
    for (let i = k; i < g.ln.length; i++) lines.push({ t: g.ln[i].t, rest: g.ln[i].rest });
    const last = g.ln[g.ln.length - 1].t;
    cover.push([g.ln[0].t, g.base != null && g.save >= last && g.save - last < 600 ? g.save : last]);
    prev = g;
  }
  lines.sort((a, b) => a.t - b.t);
  return { lines, hasSeconds: withSec >= noSec, total: raw.filter(l => l.trim()).length,
    cover: mergeIv(cover), dup, saves: segs.filter(g => g.base != null).length, dated: segs.some(g => g.base != null) };
}

const RX = {
  out: /^(?:an? |the )?(.+?) loses (\d[\d.,]*) (hitpoints?|mana) due to your (critical )?attack\.?\s*(.*)$/i,
  healSelf: /^You heal(?:ed)? yourself for (\d[\d.,]*) hitpoints?/i,
  healBy: /^You were healed by (.+?) for (\d[\d.,]*) hitpoints?/i,
  healLeech: /^You were healed for (\d[\d.,]*) hitpoints?/i,
  healGive: /^You heal(?:ed)? (.+?) for (\d[\d.,]*) hitpoints?/i,
  inc: /^You lose (\d[\d.,]*) (hitpoints?|mana)(.*)$/i,
  manaGain: /^You gained (\d[\d.,]*) mana/i,
  xp: /^You gained (\d[\d.,]*) experience points?/i,
  xpo: /^(.+?) gained (\d[\d.,]*) experience points?/i,
  loot: /^Loot of (?:an? |the )?(.+?):\s*(.*)$/i,
  potion: /^Using (?:one of (\d[\d.,]*)|the last) (.+?)\.{2,}/i,
  level: /You advanced from Level (\d+) to Level (\d+)/i,
  dead: /^You are dead/i,
  manaBuffer: /mana buffer/i,
  chat: /^(.+?) \[(\d+)\]: (.*)$/,
  xo: /^(.+?) loses (\d[\d.,]*) (hitpoints?|mana) due to an? (critical )?attack by (.+?)\.?\s*(\(.*\))?\s*$/i,
  hoBy: /^(.+?) was healed by (.+?) for (\d[\d.,]*) hitpoints?/i,
  hoSelf: /^(.+?) heal(?:ed|s) (?:himself|herself|itself|themselves) for (\d[\d.,]*) hitpoints?/i,
  hoLeech: /^(.+?) was healed for (\d[\d.,]*) hitpoints?/i,
  xl: /^(.+?) loses (\d[\d.,]*) (hitpoints?|mana)\.?\s*(\(.*\))?\s*$/i
};
const ART = /^(an?|the) /i;
// charms que hacen daño aparte (low blow, savage blow... solo suben un golpe: no cuentan)
const DMG_CHARM = /\b(curse|zap|freeze|wound|enflame|poison|divine|overflux|overpower)\s+charm\b/i;
function tags(suffix) {
  const t = String(suffix || '');
  const c = t.match(DMG_CHARM) || t.match(/charm\s*'([^']+)'/i);
  return { charm: c ? c[1].toLowerCase() : '', refl: /damage reflection/i.test(t), tagged: /\(.*\)/.test(t) };
}
const bare = s => String(s || '').replace(ART, '').replace(/\.$/, '').trim();

function stripArticle(s) {
  return String(s || '').replace(/^(an? |the )/i, '').replace(/\.$/, '').trim().toLowerCase();
}

/* Lee un texto con hora (Server Log, Local Chat o un canal mezclado) */
function parseTimed(text) {
  const { lines, hasSeconds, total, cover, dup, saves, dated } = timedLines(text);
  const ev = [], casts = [], unknown = [];
  let chatLines = 0;
  for (const { t, rest } of lines) {
    let m;
    if ((m = rest.match(RX.chat))) {
      chatLines++;
      const w = normWords(m[3]);
      const c = classify(w);
      if (c) { const to = (m[3].match(/"([^"]+)"/) || [])[1]; casts.push(to ? { t, who: m[1].trim(), lvl: +m[2], w, k: c.t, to: to.trim() } : { t, who: m[1].trim(), lvl: +m[2], w, k: c.t }); }
      continue;
    }
    if ((m = rest.match(RX.out))) {
      const g = tags(m[5]);
      ev.push({ t, k: 'out', tg: stripArticle(m[1]), v: num(m[2]), mana: /mana/i.test(m[3]), crit: !!m[4], charm: g.charm, refl: g.refl, tagged: g.tagged });
    } else if ((m = rest.match(RX.healSelf))) ev.push({ t, k: 'hs', v: num(m[1]) });
    else if ((m = rest.match(RX.healBy))) ev.push({ t, k: 'hb', v: num(m[2]), tg: m[1].trim() });
    else if ((m = rest.match(RX.healLeech))) ev.push({ t, k: 'hl', v: num(m[1]) });
    else if ((m = rest.match(RX.healGive))) ev.push({ t, k: 'hg', v: num(m[2]), tg: m[1].trim() });
    else if ((m = rest.match(RX.inc))) {
      const by = (m[3] || '').match(/due to an? (?:critical )?attack by (.+?)\.?\s*(?:\(.*\))?\s*$/i);
      const own = /your own attack/i.test(m[3] || '');
      ev.push({ t, k: 'in', v: num(m[1]), mana: /mana/i.test(m[2]), tg: by ? stripArticle(by[1]) : (own ? 'tú mismo' : 'sin fuente') });
    } else if ((m = rest.match(RX.xo))) {
      const g = tags(m[6]);
      ev.push({ t, k: 'xo', tg: bare(m[1]), tgArt: ART.test(m[1]), src: bare(m[5]), srcArt: ART.test(m[5]), v: num(m[2]), mana: /mana/i.test(m[3]), crit: !!m[4], charm: g.charm, refl: g.refl, tagged: g.tagged });
    } else if ((m = rest.match(RX.xl)) && !/due to/i.test(rest)) {
      ev.push({ t, k: 'xo', tg: bare(m[1]), tgArt: ART.test(m[1]), src: '', srcArt: false, v: num(m[2]), mana: /mana/i.test(m[3]), crit: false, charm: '' });
    } else if ((m = rest.match(RX.hoBy))) ev.push({ t, k: 'ho', tg: bare(m[1]), src: bare(m[2]), v: num(m[3]) });
    else if ((m = rest.match(RX.hoSelf))) ev.push({ t, k: 'ho', tg: bare(m[1]), src: bare(m[1]), v: num(m[2]) });
    else if ((m = rest.match(RX.hoLeech))) ev.push({ t, k: 'ho', tg: bare(m[1]), src: null, v: num(m[2]) });
    else if ((m = rest.match(RX.xp))) ev.push({ t, k: 'xp', v: num(m[1]) });
    else if ((m = rest.match(RX.xpo))) ev.push({ t, k: 'gx', who: bare(m[1]), v: num(m[2]) });
    else if ((m = rest.match(RX.manaGain))) ev.push({ t, k: 'mg', v: num(m[1]) });
    else if ((m = rest.match(RX.loot))) ev.push({ t, k: 'loot', tg: stripArticle(m[1]) });
    else if ((m = rest.match(RX.potion))) ev.push({ t, k: 'pot', tg: m[2].trim().toLowerCase(), v: m[1] ? num(m[1]) : 0 });
    else if ((m = rest.match(RX.level))) ev.push({ t, k: 'lvl', v: +m[2] });
    else if (RX.dead.test(rest)) ev.push({ t, k: 'dead' });
    else if (RX.manaBuffer.test(rest)) ev.push({ t, k: 'mb' });
    else if (unknown.length < 400) unknown.push(rest);
  }
  return { ev, casts, unknown, chatLines, timed: lines.length, total, hasSeconds, date: detectDate(text), cover, dup, saves, dated };
}

/* ---------- analysers copiados del cliente ---------- */
function hms(s) {
  const m = String(s).match(/(\d+):(\d{2})(?::(\d{2}))?/);
  if (!m) return 0;
  return (+m[1]) * 3600 + (+m[2]) * 60 + (m[3] ? +m[3] : 0);
}

function parseAnalyser(text) {
  const lines = String(text).replace(/\r/g, '').split('\n').map(l => l.replace(/\s+$/, ''));
  const head = {}, members = [], killed = {}, looted = {};
  let cur = null, section = '';
  const HEADER = /^(Session data|Session|Loot Type|Loot|Supplies|Balance|Raw XP Gain|XP Gain|Raw XP\/h|XP\/h|Damage|Damage\/h|Healing|Healing\/h|Next Level|Progress)$/i;
  for (const raw of lines) {
    const l = raw.trim();
    if (!l) continue;
    if (/^Killed Monsters:?$/i.test(l)) { section = 'k'; continue; }
    if (/^Looted Items:?$/i.test(l)) { section = 'l'; continue; }
    let m;
    if (section && (m = l.match(/^(\d[\d.,]*)x\s+(.+)$/))) {
      (section === 'k' ? killed : looted)[m[2].trim().toLowerCase()] = num(m[1]);
      continue;
    }
    m = l.match(/^([A-Za-z][A-Za-z /]*?):\s*(.*)$/);
    if (m && (HEADER.test(m[1]) || cur)) {
      section = '';
      const key = m[1].toLowerCase();
      if (cur && /^(loot|supplies|balance|damage|healing)$/.test(key)) {
        cur[key] = num(m[2].replace(/^-/, '')) * (/^-/.test(m[2].trim()) ? -1 : 1);
        continue;
      }
      if (!cur) head[key] = m[2];
      continue;
    }
    if (!m && !section && Object.keys(head).length && /^[A-Za-z][A-Za-z' .-]+(\s+\(Leader\))?$/.test(l)) {
      cur = { name: l.replace(/\s*\(Leader\)\s*$/i, '').trim(), leader: /\(Leader\)/i.test(l) };
      members.push(cur);
    }
  }
  const sd = String(head['session data'] || '').match(/From (\d{4}-\d{2}-\d{2}),?\s*(\d{1,2}:\d{2}:\d{2}) to (\d{4}-\d{2}-\d{2}),?\s*(\d{1,2}:\d{2}:\d{2})/);
  const dur = head.session ? hms(head.session) : 0;
  const n = k => (head[k] != null ? num(String(head[k]).replace(/^-/, '')) * (/^\s*-/.test(head[k]) ? -1 : 1) : null);
  const kind = members.filter(x => x.damage != null).length >= 2 ? 'party'
    : (head.loot != null || Object.keys(killed).length) ? 'hunt'
    : (head['xp gain'] != null || head['raw xp gain'] != null) ? 'xp' : null;
  return {
    kind,
    date: sd ? sd[1] : null, start: sd ? sd[2] : null, end: sd ? sd[4] : null,
    dur,
    lootType: head['loot type'] || null,
    loot: n('loot'), supplies: n('supplies'), balance: n('balance'),
    rawXp: n('raw xp gain'), xp: n('xp gain'), rawXpH: n('raw xp/h'), xpH: n('xp/h'),
    damage: n('damage'), damageH: n('damage/h'), healing: n('healing'), healingH: n('healing/h'),
    members, killed, looted
  };
}

function detectKind(text) {
  const s = String(text);
  if (/Loot Type:/i.test(s) || /Killed Monsters:/i.test(s) || /^\s*Session:\s*\d+:\d{2}h/im.test(s) || /Raw XP Gain:/i.test(s)) {
    const a = parseAnalyser(s);
    if (a.kind) return a.kind;
  }
  const p = parseTimed(s);
  const srv = p.ev.length, chat = p.chatLines;
  if (!srv && !chat) return 'unknown';
  if (srv && chat) return srv > chat * 3 ? 'server' : chat > srv * 3 ? 'chat' : 'mixed';
  return srv ? 'server' : 'chat';
}

/* ---------- análisis ---------- */
// cuánto más permisiva es la Supervivencia según la vocación (sobre la dureza base de Ajustes)
const SURV_VOC = { EK: 2, EM: 1.5, RP: 1, MS: 0.8, ED: 0.8 };
const DEFAULTS = {
  atkCd: 2, combatGap: 4, dangerPct: 15, dangerAbs: 1500, critPct: 50, critAbs: 5000,
  nearPct: 70, reflectMax: 100, survivalK: 10, idleGap: 600, walkGap: 120, huntGap: 1800,
  minLogS: 300, pullGap: 6,
  weights: { ritmo: 25, actividad: 15, curas: 15, reaccion: 15, supervivencia: 15, area: 10, desperdicio: 5 },
  mix: { skill: 70, perf: 30 }
};

function median(a) {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
}
function pct(a, p) {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * p)))];
}
const r1 = x => (x == null || !isFinite(x) ? null : Math.round(x * 10) / 10);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* Charms: valores exactos que se repiten mucho más que sus vecinos, o que
   coinciden con el 5% de la vida de un bicho conocido por un % elemental */
function detectCharms(hits, creatures, opt) {
  const flag = new Set();
  const byC = {};
  for (const h of hits) {
    if (h.charm || h.refl) continue;
    (byC[h.tg] = byC[h.tg] || []).push(h);
  }
  for (const [tg, hs] of Object.entries(byC)) {
    const cnt = new Map(), secs = new Map();
    for (const h of hs) {
      const key = h.v;
      if (!secs.has(key)) secs.set(key, new Set());
      secs.get(key).add(h.s);
    }
    for (const [v, ss] of secs) cnt.set(v, ss.size);
    const sorted = [...cnt.keys()].sort((a, b) => a - b);
    const cre = creatures && creatures[tg];
    const expected = new Set();
    if (cre && cre.hp) {
      const mods = cre.mods || {};
      for (const el of ['physical', 'fire', 'energy', 'earth', 'ice', 'holy', 'death']) {
        const base = 0.05 * cre.hp * ((mods[el] != null ? mods[el] : 100) / 100);
        for (const d of [-1, 0, 1]) expected.add(Math.round(base) + d);
      }
    }
    for (const v of sorted) {
      const c = cnt.get(v);
      if (v < 300) continue;
      if (expected.has(v) && c >= 3) { flag.add(tg + '|' + v); continue; }
      if (c < 6) continue;
      const lo = v * 0.97, hi = v * 1.03;
      let around = 0;
      for (const u of sorted) if (u >= lo && u <= hi && u !== v) around += cnt.get(u);
      const width = Math.max(1, hi - lo);
      const density = around / width;
      if (c >= 10 * Math.max(density, 0.1)) flag.add(tg + '|' + v);
    }
  }
  return flag;
}

/* Analiza a un jugador del que tenemos Server Log (+ Local Chat) */
function analyze(input) {
  const opt = Object.assign({}, DEFAULTS, input.settings || {});
  let ev = input.events || [];
  let casts = input.casts || [];
  // un log con fecha (cabecera "saved") y otro sin ella: el que no la tiene va al mismo día
  const abs = t => t > 1e8;
  if (ev.length && casts.length && abs(ev[0].t) !== abs(casts[0].t)) {
    const base = Math.floor((abs(ev[0].t) ? ev[0].t : casts[0].t) / 86400) * 86400;
    const sh = x => Object.assign({}, x, { t: x.t + base }), shIv = iv => iv && iv.map(c => [c[0] + base, c[1] + base]);
    if (abs(ev[0].t)) { casts = casts.map(sh); input = Object.assign({}, input, { casts, chatCover: shIv(input.chatCover) }); }
    else { ev = ev.map(sh); input = Object.assign({}, input, { events: ev, cover: shIv(input.cover) }); }
  }
  // logs de varios días sin partir: se analiza la partida con más log
  {
    let lo = Infinity, hi = -Infinity;
    for (const e of ev) { if (e.t < lo) lo = e.t; if (e.t > hi) hi = e.t; }
    for (const c of casts) { if (c.t < lo) lo = c.t; if (c.t > hi) hi = c.t; }
    if (hi - lo > 2 * 86400) {
      const H = findHunts(Object.assign({}, input, { events: ev, casts }));
      const h = H.sort((a, b) => (b.ownHits + b.teamHits + b.casts) - (a.ownHits + a.teamHits + a.casts))[0];
      if (!h) return null;
      return analyze(Object.assign({}, input, { events: ev.filter(e => e.t >= h.a && e.t <= h.b), casts: casts.filter(c => c.t >= h.a && c.t <= h.b), cover: h.cover.length ? h.cover : null, chatCover: h.chatCover.length ? h.chatCover : null }));
    }
  }
  const creatures = input.creatures || {};
  let owner = input.owner || null;

  let t0 = Infinity, t1 = -Infinity, nT = 0;
  for (const e of ev) { if (e.t < t0) t0 = e.t; if (e.t > t1) t1 = e.t; nT++; }
  for (const c of casts) { if (c.t < t0) t0 = c.t; if (c.t > t1) t1 = c.t; nT++; }
  if (!nT) return null;
  const N = t1 - t0 + 1;

  // tramos que cubre de verdad cada log (sin datos de cobertura: todo el rato)
  const hasSrv = ev.some(e => e.k !== 'gx');
  const ivArr = (iv, dflt) => {
    const a = new Uint8Array(N);
    if (!iv) { if (dflt) a.fill(1); return a; }
    for (const [p, q] of iv) for (let t = Math.max(p, t0); t <= Math.min(q, t1); t++) a[t - t0] = 1;
    return a;
  };
  const srvCov = ivArr(input.cover, hasSrv), chatCov = ivArr(input.chatCover, casts.length > 0);

  // casts del Local Chat por jugador
  const players = {};
  for (const c of casts) {
    const p = players[c.who] || (players[c.who] = { who: c.who, lvl: c.lvl, atk: [], heal: [], sup: [], all: [] });
    p.lvl = Math.max(p.lvl, c.lvl);
    const s = c.t - t0;
    p.all.push({ s, w: c.w, k: c.k });
    if (c.k === 'atk') p.atk.push({ s, w: c.w });
    else if (c.k === 'heal') p.heal.push({ s, w: c.w, to: c.to });
    else if (c.k === 'sup') p.sup.push({ s, w: c.w });
  }
  const noCasts = who => ({ who, lvl: 0, atk: [], heal: [], sup: [], all: [] });

  // quién es jugador: los que hablan en el Local Chat y los personajes conocidos
  const canon = {};
  for (const n of input.knownPlayers || []) canon[String(n).toLowerCase()] = n;
  for (const n of Object.keys(players)) canon[n.toLowerCase()] = n;
  const isPlayer = (name, art) => !art && !!name && canon[name.toLowerCase()] != null;

  // líneas propias (tu daño, tus curas) y líneas de los demás repartidas por jugador
  const ownEv = [], otherEv = {}, gxEv = [];
  const push = (n, e) => (otherEv[n] = otherEv[n] || []).push(e);
  for (const e of ev) {
    if (e.k === 'xo') {
      const srcP = isPlayer(e.src, e.srcArt), tgP = isPlayer(e.tg, e.tgArt);
      if (srcP && !tgP && !e.mana) push(canon[e.src.toLowerCase()], { t: e.t, k: 'out', tg: e.tg.toLowerCase(), v: e.v, crit: e.crit, charm: e.charm, refl: e.refl, tagged: e.tagged });
      else if (tgP && !srcP) push(canon[e.tg.toLowerCase()], { t: e.t, k: 'in', v: e.v, mana: e.mana, tg: e.src.toLowerCase() });
    } else if (e.k === 'ho') {
      if (!isPlayer(e.tg, false)) continue;
      const tn = canon[e.tg.toLowerCase()];
      if (!e.src) push(tn, { t: e.t, k: 'hl', v: e.v });
      else if (e.src.toLowerCase() === e.tg.toLowerCase()) push(tn, { t: e.t, k: 'hs', v: e.v });
      else push(tn, { t: e.t, k: 'hb', v: e.v, tg: canon[e.src.toLowerCase()] || e.src });
    } else if (e.k === 'gx') gxEv.push(e);
    else ownEv.push(e);
  }

  function mkCombat(hot, gap) {
    const combat = new Uint8Array(N);
    let last = -1e9;
    for (let s = 0; s < N; s++) {
      if (hot[s]) {
        if (s - last <= gap + 1 && last >= 0) for (let k = last + 1; k < s; k++) combat[k] = 1;
        combat[s] = 1; last = s;
      }
    }
    return combat;
  }

  // tiempo de caza: segundos que cubre el log, con el team pegando o andando entre pulls
  // (los ratos de más de opt.walkGap sin un golpe, y lo que el log no cubre, no cuentan)
  const teamHot = new Uint8Array(N);
  let anyHot = false;
  for (const e of ev) { if (e.k === 'out' || e.k === 'in' || e.k === 'xo') { teamHot[e.t - t0] = 1; anyHot = true; } }
  if (!anyHot) for (const p of Object.values(players)) for (const a of p.atk) teamHot[a.s] = 1;
  const huntMask = mkCombat(teamHot, opt.walkGap);
  const baseCov = anyHot ? srvCov : chatCov;
  let activeS = 0;
  for (let s = 0; s < N; s++) if (huntMask[s] && baseCov[s]) activeS++;
  activeS = Math.max(activeS, 1);
  const activeH = activeS / 3600;

  function castMetrics(p, combat) {
    const atkAt = new Map(), healAt = new Map(), anyAt = new Uint8Array(N);
    for (const a of p.atk) if (!atkAt.has(a.s)) atkAt.set(a.s, a.w);
    // exura sio y parecidas curan a otro: no cuentan como cura propia
    for (const a of p.heal) if (!/\bsio\b/.test(a.w) && !healAt.has(a.s)) healAt.set(a.s, a.w);
    for (const a of p.all) anyAt[a.s] = 1;
    let atkSecs = 0, idle = 0, cs = 0;
    for (let s = 0; s < N; s++) {
      if (!combat[s] || !chatCov[s]) continue;
      cs++;
      if (atkAt.has(s)) atkSecs++;
      if (!anyAt[s] && !(s > 0 && anyAt[s - 1])) idle++;
    }
    const spells = {};
    for (const a of p.all) {
      const sp = spells[a.w] || (spells[a.w] = { w: a.w, n: spellName(a.w), k: a.k, casts: 0 });
      sp.casts++;
    }
    const uptime = cs && p.all.length ? (atkSecs / cs) * 100 : null;
    const first = p.all.length ? p.all[0].s : 0, lastS = p.all.length ? p.all[p.all.length - 1].s : 0;
    const vocGuess = guessVoc(p.all.map(a => a.w));
    return {
      name: p.who, level: p.lvl || null, voc: vocGuess,
      atkSecs, combatS: cs, idle,
      uptimePct: r1(uptime), idlePct: cs && p.all.length ? r1(idle / cs * 100) : null,
      ritmo: uptime == null ? null : r1(clamp(uptime * opt.atkCd, 0, 100)),
      actividad: cs && p.all.length ? r1(100 * (1 - idle / cs)) : null,
      castCounts: Object.values(spells).sort((a, b) => b.casts - a.casts),
      healCasts: p.heal.length, atkCasts: p.atk.length,
      seenS: (() => { let n = 0; for (let s = first; s <= lastS; s++) n += chatCov[s]; return n; })(),
      atkAt, healAt, anyAt
    };
  }

  // análisis completo de un jugador a partir de sus líneas del Server Log
  function core(pname, evs, pc, ctx) {
    // per-second arrays
    const outS = new Float64Array(N), inS = new Float64Array(N), inMana = new Float64Array(N);
    const healIn = new Float64Array(N), hsS = new Float64Array(N), potS = new Uint8Array(N);
    const hitsAt = new Map();
    const outHits = [];
    for (const e of evs) {
      const s = e.t - t0;
      if (e.k === 'out' && !e.mana) {
        const h = { s, v: e.v, tg: e.tg, crit: e.crit, charm: e.charm, refl: !!e.refl };
        outHits.push(h);
      } else if (e.k === 'in') { if (e.mana) inMana[s] += e.v; else inS[s] += e.v; }
      else if (e.k === 'hs') { hsS[s] += e.v; healIn[s] += e.v; }
      else if (e.k === 'hb' || e.k === 'hl') healIn[s] += e.v;
    }
    // pociones: el cliente repite "Using one of N..." cada vez que pulsas la tecla;
    // solo es una poción de verdad cuando N baja (o es la última)
    const potUses = {}, lastCnt = {};
    for (const e of evs) {
      if (e.k !== 'pot') continue;
      const p = lastCnt[e.tg];
      if (e.v === 0 || p == null || e.v < p) { potS[e.t - t0] = 1; potUses[e.tg] = (potUses[e.tg] || 0) + 1; }
      lastCnt[e.tg] = e.v;
    }
    // leech: si pegas y no sale "healed for", es que tenías la vida llena
    const leechAt = new Uint8Array(N);
    for (const e of evs) if (e.k === 'hl') leechAt[e.t - t0] = 1;

    // reflejo y charms: si el log trae etiquetas "(... charm)", "(damage reflection)", se usan;
    // si no (logs antiguos), se adivinan por los valores
    const tagged = evs.some(e => e.k === 'out' && e.tagged);
    const smallCount = new Map();
    if (!tagged) {
      for (const h of outHits) if (h.v <= opt.reflectMax) smallCount.set(h.v, (smallCount.get(h.v) || 0) + 1);
      const reflVals = new Set([...smallCount].filter(([, c]) => c >= 10).map(([v]) => v));
      for (const h of outHits) if (reflVals.has(h.v)) h.refl = true;
      const charmSet = detectCharms(outHits, creatures, opt);
      for (const h of outHits) if (!h.charm && charmSet.has(h.tg + '|' + h.v)) h.charm = 'detectado';
    }
    for (const h of outHits) {
      outS[h.s] += h.v;
      if (!hitsAt.has(h.s)) hitsAt.set(h.s, []);
      hitsAt.get(h.s).push(h);
    }


    // segundos de combate de este jugador
    const hot = new Uint8Array(N);
    for (let s = 0; s < N; s++) if (outS[s] > 0 || inS[s] > 0 || inMana[s] > 0) hot[s] = 1;
    const combat = mkCombat(hot, opt.combatGap);
    let combatSrv = 0;
    for (let s = 0; s < N; s++) { if (!srvCov[s]) combat[s] = 0; combatSrv += combat[s]; }
    // segundos en los que se ven a la vez tus spells (chat) y su efecto (server log)
    const both = s => s >= 0 && s < N && srvCov[s] && chatCov[s];

    const cm = castMetrics(pc, combat);
    const level = cm.level || ctx.level || null; // el del chat es el que tenía en esa caza
    const voc = ctx.voc || cm.voc || null;
    const maxHp = ctx.maxHp || maxHpFor(voc, level);
    // líneas de cura propias por segundo ("You healed yourself" / "X healed himself")
    const hsBy = new Map();
    for (const e of evs) if (e.k === 'hs') { const k = e.t - t0; if (!hsBy.has(k)) hsBy.set(k, []); hsBy.get(k).push(e.v); }
    const castAt = k => cm.healAt.get(k) || cm.healAt.get(k - 1) || null;
    // de otro jugador: un RP que se cura ~500 sin spell, o a la vez que su spell, es una poción
    if (!ctx.owner && voc === 'RP') {
      for (const [k, vs] of hsBy) for (const v of vs) if (v >= 350 && v <= 700 && (vs.length >= 2 || !castAt(k))) { potS[k] = 1; potUses['poción de vida (≈500)'] = (potUses['poción de vida (≈500)'] || 0) + 1; }
    }
    // cuánto cura normalmente cada spell: si una cura sale mucho más baja, es que llegó a la vida llena
    const healVals = {};
    for (const [k, vs] of hsBy) { const w = castAt(k); if (w) (healVals[w] = healVals[w] || []).push(Math.max(...vs)); }
    const healMed = {};
    for (const [w, vs] of Object.entries(healVals)) if (vs.length >= 8) healMed[w] = median(vs);
    let capAnchors = 0;
    const dangerT = maxHp ? maxHp * opt.dangerPct / 100 : opt.dangerAbs;
    const critT = maxHp ? maxHp * opt.critPct / 100 : opt.critAbs;
    const nearT = maxHp ? maxHp * opt.nearPct / 100 : opt.critAbs * 1.4;

    // reparto del daño por spell
    const spells = {};
    const sp = w => spells[w] || (spells[w] = { w, n: spellName(w), casts: 0, dmg: 0, hits: 0, crits: 0, wasted: 0, tg: [] });
    const used = new Set();
    let spellDmg = 0, basicDmg = 0, charmDmg = 0, reflDmg = 0, wasted = 0;
    const tgCasts = [];
    const atkSorted = [...cm.atkAt.entries()].filter(([s]) => both(s) && (s + 1 >= N || srvCov[s + 1])).sort((a, b) => a[0] - b[0]);
    for (const [s, w] of atkSorted) {
      const o = sp(w);
      o.casts++;
      let hs = (hitsAt.get(s) || []).filter(h => !h.charm && !h.refl);
      let at = s;
      if (!hs.length && !cm.atkAt.has(s + 1)) {
        const nx = (hitsAt.get(s + 1) || []).filter(h => !h.charm && !h.refl && !h.sp);
        if (nx.length >= 2) { hs = nx; at = s + 1; }
      }
      if (!hs.length) { o.wasted++; wasted++; continue; }
      used.add(at);
      for (const h of hs) { o.dmg += h.v; o.hits++; if (h.crit) o.crits++; h.sp = w; }
      o.tg.push(hs.length);
      spellDmg += hs.reduce((a, h) => a + h.v, 0);
    }
    for (const h of outHits) {
      if (h.refl) reflDmg += h.v;
      else if (h.charm) charmDmg += h.v;
      else if (!h.sp) basicDmg += h.v;
    }
    const total = spellDmg + basicDmg + charmDmg + reflDmg;
    const spellRows = Object.values(spells).map(o => {
      const tg = o.tg;
      const mean = tg.length ? tg.reduce((a, b) => a + b, 0) / tg.length : 0;
      tgCasts.push(...(Math.max(...tg, 0) >= 3 ? tg : []));
      return { w: o.w, n: o.n, casts: o.casts, dmg: o.dmg, share: total ? r1(o.dmg / total * 100) : 0, hits: o.hits,
        tgt: r1(mean), perCast: o.casts - o.wasted ? Math.round(o.dmg / (o.casts - o.wasted)) : 0,
        perHit: o.hits ? Math.round(o.dmg / o.hits) : 0, crit: o.hits ? r1(o.crits / o.hits * 100) : 0, wasted: o.wasted };
    }).sort((a, b) => b.dmg - a.dmg);

    // críticos y daño crítico extra
    let critN = 0, hitN = 0;
    const pair = {};
    for (const h of outHits) {
      if (h.refl || h.charm) continue;
      hitN++; if (h.crit) critN++;
      if (!h.sp) continue;
      const key = h.sp + '|' + h.tg;
      const p = pair[key] || (pair[key] = { c: 0, cs: 0, n: 0, ns: 0 });
      if (h.crit) { p.c++; p.cs += h.v; } else { p.n++; p.ns += h.v; }
    }
    let wx = 0, wsum = 0;
    for (const p of Object.values(pair)) {
      if (p.c >= 3 && p.n >= 3) { const w = Math.min(p.c, p.n); wx += w * ((p.cs / p.c) / (p.ns / p.n) - 1); wsum += w; }
    }

    // bichos
    const cre = {};
    const cr = n => cre[n] || (cre[n] = { c: n, dmg: 0, hits: 0, in: 0, kills: 0 });
    for (const h of outHits) { const o = cr(h.tg); o.dmg += h.v; o.hits++; }
    let dmgIn = 0, manaIn = 0;
    for (const e of evs) {
      if (e.k === 'in') { if (e.mana) manaIn += e.v; else dmgIn += e.v; cr(e.tg).in += e.v; }
      if (e.k === 'loot') cr(e.tg).kills++;
    }

    // curas
    const heal = { self: 0, leech: 0, by: {}, given: {}, mana: 0, potions: {} };
    for (const e of evs) {
      if (e.k === 'hs') heal.self += e.v;
      else if (e.k === 'hl') heal.leech += e.v;
      else if (e.k === 'hb') heal.by[e.tg] = (heal.by[e.tg] || 0) + e.v;
      else if (e.k === 'hg') heal.given[e.tg] = (heal.given[e.tg] || 0) + e.v;
      else if (e.k === 'mg') heal.mana += e.v;
    }
    Object.assign(heal.potions, potUses);

    // vida que falta, segundo a segundo
    const bigHit = new Uint8Array(N);
    for (const h of outHits) if (!h.refl && !h.charm && h.v > opt.reflectMax) bigHit[h.s] = 1;
    let bh = 0, bhl = 0;
    for (let s = 0; s < N - 1; s++) if (bigHit[s] && srvCov[s + 1]) { bh++; if (leechAt[s] || leechAt[s + 1]) bhl++; }
    const leechOK = bh >= 20 && bhl / bh >= 0.8;
    let fullAnchors = 0;
    const def = new Float64Array(N);
    let overheal = 0, healCastsN = 0, quiet = 0;
    const healMsg = s => hsS[s] > 0 || (s + 1 < N && hsS[s + 1] > 0);
    for (let s = 0; s < N; s++) {
      if (!srvCov[s]) { def[s] = 0; quiet = 0; continue; }
      let d = (s ? def[s - 1] : 0) + inS[s] - healIn[s];
      if (cm.healAt.has(s) && both(s) && (s + 1 >= N || srvCov[s + 1])) {
        healCastsN++;
        if (!healMsg(s)) { overheal++; d = 0; }
      }
      if (leechOK && bigHit[s] && s + 1 < N && srvCov[s + 1] && !leechAt[s] && !leechAt[s + 1]) { d = 0; fullAnchors++; }
      else if (hsBy.has(s)) { const w = castAt(s), med = w && healMed[w]; if (med && Math.max(...hsBy.get(s)) < med * 0.55) { d = 0; capAnchors++; } }
      if (!combat[s]) { quiet++; if (quiet >= 8) d = 0; } else quiet = 0;
      def[s] = clamp(d, 0, maxHp || Infinity);
    }

    // curas al team: exura sio a otro jugador o curas en área (exura gran mas res). Un druid que sigue
    // curando al knight mientras sufre hace lo correcto, aunque no se cure a sí mismo
    const teamHealAt = new Uint8Array(N);
    let sioN = 0;
    const me = String(pname || '').toLowerCase();
    for (const a of pc.heal) {
      if (/\bsio\b/.test(a.w) && (!a.to || a.to.toLowerCase() !== me)) { sioN++; teamHealAt[a.s] = 1; }
      else if (/\bmas res\b/.test(a.w)) teamHealAt[a.s] = 1;
    }
    const healer = voc === 'ED' || sioN >= 10;
    const teamNear = s => { for (let k = Math.max(0, s - 5); k <= s; k++) if (teamHealAt[k]) return true; return false; };

    // comportamiento por segundo
    const rows = [
      { k: 'No se cura, vida llena', s: 0, a: 0, c: 0, cn: 0 },
      { k: 'Se cura con la vida llena', s: 0, a: 0, c: 0, cn: 0 },
      { k: 'Se cura, le falta vida', s: 0, a: 0, c: 0, cn: 0 },
      { k: 'No se cura, le falta vida', s: 0, a: 0, c: 0, cn: 0 }
    ];
    let danger = 0, dangerHealed = 0, critTime = 0, bothDanger = 0, cdDanger = 0, cdHealed = 0, dangerTeam = 0;
    const reacts = [];
    let inEp = false, epStart = 0, reacted = false;
    for (let s = 1; s < N; s++) {
      if (!combat[s] || !srvCov[s - 1]) { inEp = false; continue; }
      const healing = cm.healAt.has(s) || hsS[s] > 0;
      const selfAct = healing || potS[s] > 0;
      const missing = def[s - 1] > 0;
      const r = rows[healing ? (missing ? 2 : 1) : (missing ? 3 : 0)];
      const atk = cm.atkAt.has(s), could = !cm.atkAt.has(s - 1);
      r.s++; if (atk) r.a++; if (could) r.c++; if (could && !atk) r.cn++;
      if (def[s - 1] > dangerT) {
        danger++;
        // para un curador, curar al team también es reaccionar bien
        const act = selfAct || (healer && teamHealAt[s] > 0);
        if (act) dangerHealed++;
        if (healer && teamHealAt[s] && !selfAct) dangerTeam++;
        if (act && atk) bothDanger++;
        if (!could) { cdDanger++; if (act) cdHealed++; }
        if (!inEp) { inEp = true; epStart = s; reacted = false; }
        if (act && !reacted) { reacts.push(s - epStart); reacted = true; }
      } else {
        if (inEp && !reacted) reacts.push(Math.min(10, s - epStart));
        inEp = false;
      }
      if (def[s] > critT) critTime += healer && teamNear(s) ? 0.25 : 1;
    }

    // casi muertes
    const nearRaw = [];
    for (const e of evs) {
      if (e.k === 'mb') nearRaw.push({ s: e.t - t0, kind: 'Mana Buffer' });
      if (e.k === 'dead') nearRaw.push({ s: e.t - t0, kind: 'Muerte' });
    }
    for (const a of pc.sup) if (a.w === 'utamo vita' && def[Math.max(0, a.s - 1)] > critT) nearRaw.push({ s: a.s, kind: 'utamo vita de emergencia' });
    for (let s = 1; s < N; s++) if (def[s] > nearT && def[s - 1] <= nearT) nearRaw.push({ s, kind: 'Más del ' + opt.nearPct + '% de la vida perdida' });
    nearRaw.sort((a, b) => a.s - b.s);
    const near = [];
    for (const n of nearRaw) {
      const prev = near[near.length - 1];
      // dentro de 30 s es el mismo apuro
      if (prev && n.s - prev.s <= 30) { if (prev.kinds.indexOf(n.kind) < 0) prev.kinds.push(n.kind); continue; }
      near.push({ s: n.s, kinds: [n.kind] });
    }
    // un curador que llega al apuro curando al team: cuenta un cuarto (hace lo que toca)
    for (const n of near) if (healer && teamNear(n.s) && n.kinds.indexOf('Muerte') < 0) { n.sac = true; n.kinds.push('curando al team'); }
    const nearW = near.reduce((a, n) => a + (n.sac ? 0.25 : 1), 0);
    // el knight bloquea y es normal que pase más apuros; los magos casi nunca deberían
    const survK = opt.survivalK * (SURV_VOC[voc] || 1);
    const nearOut = near.slice(0, 30).map(n => {
      const win = [];
      for (let s = Math.max(0, n.s - 10); s <= Math.min(N - 1, n.s + 3); s++) {
        win.push({ d: s - n.s, in: Math.round(inS[s]), h: Math.round(healIn[s]), def: Math.round(def[s]),
          a: cm.atkAt.get(s) || '', c: cm.healAt.get(s) || '', p: potS[s] ? 1 : 0 });
      }
      return { t: t0 + n.s, kinds: n.kinds, win };
    });

    // área y desperdicio
    const tgMean = tgCasts.length ? tgCasts.reduce((a, b) => a + b, 0) / tgCasts.length : null;
    const tgP90 = pct(tgCasts, 0.9);
    const atkCastsN = atkSorted.length;

    const combatH = Math.max(combatSrv, 1) / 3600;
    const nearPerH = near.length / combatH;
    const healDangerPct = danger ? dangerHealed / danger * 100 : null;
    const reactMed = median(reacts);
    const overhealPct = healCastsN ? overheal / healCastsN * 100 : null;
    const critTimePct = combatSrv ? critTime / combatSrv * 100 : null;
    const wastedPct = atkCastsN ? wasted / atkCastsN * 100 : null;

    // de otro jugador: las curas solo si se ven sus mensajes de cura; reacción y supervivencia solo si se ve su leech
    const selfMsgs = evs.filter(e => e.k === 'hs').length;
    const okHeal = ctx.owner || selfMsgs >= 5;
    const okHp = !!ctx.owner || (okHeal && (leechOK || capAnchors >= 3));
    const m = {
      ritmo: cm.ritmo,
      actividad: cm.actividad,
      curas: healCastsN >= 5 && okHeal ? r1(100 - overhealPct) : null,
      reaccion: danger >= 5 && okHp ? r1(healDangerPct / (1 + Math.max(0, (reactMed || 0) - 1) / 2)) : null,
      // con poco log, un solo apuro no puede hundir la nota: se suma 1 apuro por hora de partida (0,25 en 15 min)
      supervivencia: combatSrv >= 120 && okHp ? r1(100 * Math.exp(-((nearW + 0.25) / (combatH + 0.25)) / survK) * (1 - critTimePct / 100)) : null,
      area: tgP90 ? r1(100 * tgMean / tgP90) : null,
      desperdicio: atkCastsN >= 10 ? r1(clamp(100 - 4 * wastedPct, 0, 100)) : null
    };

    // línea de tiempo (agrupada para que quepa)
    const b = Math.max(1, Math.ceil(N / 1200));
    const tl = { b, t0, out: [], in: [], heal: [], def: [], c: [] };
    for (let i = 0; i < N; i += b) {
      let o = 0, n = 0, h = 0, d = 0, c = 0;
      for (let s = i; s < Math.min(N, i + b); s++) { o += outS[s]; n += inS[s]; h += healIn[s]; d = Math.max(d, def[s]); c += combat[s]; }
      tl.out.push(Math.round(o / b)); tl.in.push(Math.round(n / b)); tl.heal.push(Math.round(h / b)); tl.def.push(Math.round(d)); tl.c.push(c ? 1 : 0);
    }

    const xp = evs.filter(e => e.k === 'xp').reduce((a, e) => a + e.v, 0);
    const kills = {};
    for (const e of ev) if (e.k === 'loot') kills[e.tg] = (kills[e.tg] || 0) + 1;
    const levelUp = evs.filter(e => e.k === 'lvl').map(e => e.v);
    const healTotal = heal.self + heal.leech + Object.values(heal.by).reduce((a, b) => a + b, 0);

    return {
      name: pname || 'Desconocido', owner: !!ctx.owner, level: levelUp.length ? Math.max(level || 0, ...levelUp) : level, voc, maxHp,
      src: { server: true, spectator: !ctx.owner, chat: pc.all.length > 0 },
      durS: activeS, combatS: combatSrv, chatCombatS: cm.combatS,
      dmgOut: total, dmgH: Math.round(total / activeH), dmgCombatH: Math.round(total / combatH),
      dmgIn, manaIn, dtps: Math.round(dmgIn / Math.max(cm.combatS, 1)),
      healIn: healTotal, healH: Math.round(heal.self / activeH),
      sources: { spells: spellDmg, basic: basicDmg, charms: charmDmg, reflect: reflDmg },
      crit: { rate: hitN ? r1(critN / hitN * 100) : null, extra: wsum ? r1(wx / wsum * 100) : null },
      spells: spellRows,
      casts: cm.castCounts.map(c => ({ w: c.w, n: c.n, k: c.k, casts: c.casts })),
      creatures: Object.values(cre).sort((a, b) => b.dmg - a.dmg).slice(0, 40),
      heal: { self: heal.self, leech: heal.leech, by: heal.by, given: heal.given, mana: heal.mana, potions: heal.potions,
        casts: healCastsN, overheal, overhealPct: r1(overhealPct) },
      behav: { rows, danger, dangerHealed, bothDanger, cdDanger, cdHealed, dangerT: Math.round(dangerT), critT: Math.round(critT) },
      raw: {
        uptimePct: cm.uptimePct, idlePct: cm.idlePct, overhealPct: r1(overhealPct), healDangerPct: r1(healDangerPct),
        reactMed, nearPerH: r1(nearPerH), critTimePct: r1(critTimePct), healer, sioN, dangerTeamPct: danger ? r1(dangerTeam / danger * 100) : null, sacrifices: near.filter(n => n.sac).length, survK, tgMean: r1(tgMean), tgP90, wastedPct: r1(wastedPct),
        atkCasts: atkCastsN, healCasts: healCastsN, leechPct: bh ? r1(bhl / bh * 100) : null, fullAnchors, capAnchors
      },
      m,
      near: nearOut,
      // "You gained N experience points" ya lleva prey, boosts y Bakragore: no es raw
      exp: xp && ctx.owner ? { raw: null, rawH: null, total: xp, totalH: Math.round(xp / activeH), src: 'Server Log' } : null,
      kills,
      tl
    };
    }

  // dueño del Server Log. Pista fuerte: nunca sale en tercera persona en su propio log
  // (los demás salen en "X loses N due to an attack by Y", "Y gained N experience"...).
  // Desempate: sus ataques caen en los mismos segundos que "tu" daño.
  const ownHitSecs = new Set(ownEv.filter(e => e.k === 'out' && !e.refl && !e.charm && e.v > opt.reflectMax).map(e => e.t - t0));
  const ownHealSecs = new Set(ownEv.filter(e => e.k === 'hs').map(e => e.t - t0));
  let ownerGuess = null;
  if (ownHitSecs.size) {
    const third = new Set();
    for (const e of ev) {
      if (e.k === 'xo') { if (e.src && !e.srcArt) third.add(e.src.toLowerCase()); if (!e.tgArt) third.add(e.tg.toLowerCase()); }
      else if (e.k === 'ho') third.add(e.tg.toLowerCase());
      else if (e.k === 'gx') third.add(e.who.toLowerCase());
    }
    const inLog = p => p.all.filter(a => srvCov[a.s]).length;
    const frac = (xs, set) => {
      xs = xs.filter(a => srvCov[a.s]);
      if (xs.length < 10) return null;
      let hit = 0;
      for (const a of xs) if (set.has(a.s) || set.has(a.s + 1)) hit++;
      return hit / xs.length;
    };
    // sus ataques caen con "tu" daño y sus curas con "You healed yourself"
    const timing = p => {
      const fa = frac(p.atk, ownHitSecs), fh = frac(p.heal.filter(a => !/\bsio\b/.test(a.w)), ownHealSecs);
      if (fa == null && fh == null) return 0;
      return (fa == null ? 0.8 : fa) * (fh == null ? 0.8 : fh);
    };
    let cands = Object.values(players).filter(p => inLog(p) >= 10 && !third.has(p.who.toLowerCase()));
    if (!cands.length && !third.size) cands = Object.values(players).filter(p => inLog(p) >= 10);
    const main = input.main ? String(input.main).toLowerCase() : '';
    if (cands.length === 1) ownerGuess = cands[0].who;
    else if (cands.length > 1) {
      const m = main && cands.find(c => c.who.toLowerCase() === main);
      if (m) ownerGuess = m.who;
      else {
        const sc = cands.map(c => [c, timing(c)]).sort((x, y) => y[1] - x[1]);
        if (sc[0][1] >= 0.5 && (sc.length < 2 || sc[0][1] - sc[1][1] >= 0.1)) ownerGuess = sc[0][0].who;
      }
    }
  }
  if (!owner && ownerGuess) owner = ownerGuess;
  const ownerKey = owner ? Object.keys(players).find(k => k.toLowerCase() === owner.toLowerCase()) : null;
  const ownerName = ownerKey || owner;
  const hasOwn = ownEv.some(e => e.k === 'out' || e.k === 'in' || e.k === 'hs');

  let full = null;
  if (hasOwn) full = core(ownerName, ownEv, ownerKey ? players[ownerKey] : noCasts(ownerName), { owner: true, voc: input.voc, level: input.level, maxHp: input.maxHp });

  // los demás jugadores que salen en tu Server Log
  const others = [], done = new Set(full ? [String(full.name).toLowerCase()] : []);
  const pInfo = input.playerInfo || {};
  for (const [name, evs] of Object.entries(otherEv)) {
    if (done.has(name.toLowerCase())) continue;
    const outs = evs.filter(e => e.k === 'out').length, ins = evs.filter(e => e.k === 'in').length;
    if (outs < 20 && ins < 20) continue;
    const info = pInfo[name.toLowerCase()] || {};
    const r = core(name, evs, players[name] || noCasts(name), { owner: false, voc: info.voc, level: info.level, maxHp: info.maxHp });
    others.push(r);
    done.add(name.toLowerCase());
  }

  // combate del team para los que solo salen en el Local Chat
  const teamCombat = mkCombat(teamHot, anyHot ? opt.combatGap : Math.max(opt.combatGap, 5));
  let combatS = 0;
  for (let s = 0; s < N; s++) { if (!baseCov[s]) teamCombat[s] = 0; combatS += teamCombat[s]; }

  for (const p of Object.values(players)) {
    if (done.has(p.who.toLowerCase())) continue;
    if (p.atk.length < 10 && p.heal.length < 10) continue;
    const cm = castMetrics(p, teamCombat);
    others.push({
      name: p.who, owner: !full && ownerKey === p.who, level: cm.level, voc: cm.voc,
      src: { server: false, chat: true },
      durS: cm.seenS, combatS: cm.combatS,
      casts: cm.castCounts.map(c => ({ w: c.w, n: c.n, k: c.k, casts: c.casts })),
      raw: { uptimePct: cm.uptimePct, idlePct: cm.idlePct, atkCasts: cm.atkCasts, healCasts: cm.healCasts },
      m: { ritmo: cm.ritmo, actividad: cm.actividad }
    });
  }
  // quién va en el team del dueño: le cura, o gana exp en los mismos segundos (exp compartida)
  if (full) {
    const ownXp = new Set(ownEv.filter(e => e.k === 'xp').map(e => e.t));
    const healers = new Set(ownEv.filter(e => e.k === 'hb').map(e => String(e.tg).toLowerCase()));
    const gx = {};
    for (const e of gxEv) { const k = e.who.toLowerCase(); const g = gx[k] || (gx[k] = { n: 0, sync: 0 }); g.n++; if (ownXp.has(e.t) || ownXp.has(e.t - 1) || ownXp.has(e.t + 1)) g.sync++; }
    for (const o of others) {
      const k = String(o.name).toLowerCase(), g = gx[k];
      o.team = healers.has(k) || (g && g.n >= 5 && g.sync / g.n >= 0.5) ? true : (o.src.server ? false : null);
    }
  }
  others.sort((a, b) => ((b.src.server ? 1e9 : 0) + ((b.raw && b.raw.atkCasts) || 0)) - ((a.src.server ? 1e9 : 0) + ((a.raw && a.raw.atkCasts) || 0)));

  // tiempo muerto entre pulls: huecos sin spells de ataque del team en el Local Chat
  let pulls = null;
  {
    const team = new Set();
    if (full) {
      team.add(String(full.name).toLowerCase());
      for (const o of others) if (o.team === true) team.add(String(o.name).toLowerCase());
    } else for (const p of Object.values(players)) if (p.atk.length >= 10) team.add(p.who.toLowerCase());
    const secs = new Uint8Array(N);
    let any = false;
    for (const p of Object.values(players)) if (team.has(p.who.toLowerCase())) for (const a of p.atk) { if (chatCov[a.s]) { secs[a.s] = 1; any = true; } }
    if (any) pulls = pullStats(secs, chatCov, N, opt);
  }

  return { t0, t1, N, activeS, combatS, owner: full ? full.name : null, ownerGuess, full, others, pulls };
}

/* Pulls y tiempo muerto: dentro de cada tramo con Local Chat, los ataques del team separados
   por menos de opt.pullGap segundos son el mismo pull; los huecos de hasta opt.walkGap son tiempo
   muerto (andar, juntar bichos, lootear) y los más largos, pausas que no cuentan. */
function pullStats(secs, cov, N, opt) {
  const gapMax = opt.pullGap || 6, walk = opt.walkGap || 120;
  let fightS = 0, downS = 0, blocks = 0, pauses = 0;
  const gaps = [];
  let s = 0;
  while (s < N) {
    if (!cov[s]) { s++; continue; }
    let e = s;
    while (e + 1 < N && cov[e + 1]) e++;
    let start = -1, last = -1;
    for (let t = s; t <= e; t++) {
      if (!secs[t]) continue;
      if (start < 0) { start = last = t; continue; }
      const g = t - last;
      if (g <= gapMax) { last = t; continue; }
      fightS += last - start + 1; blocks++;
      if (g <= walk) { downS += g - 1; gaps.push(g - 1); } else pauses++;
      start = last = t;
    }
    if (start >= 0) { fightS += last - start + 1; blocks++; }
    s = e + 1;
  }
  if (fightS + downS < 60 || !blocks) return null;
  const mean = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null;
  return { pulls: blocks, fightS, downS, pauses, downPct: r1(downS / (fightS + downS) * 100),
    avgDown: r1(mean), medDown: gaps.length ? median(gaps) : null, avgFight: r1(fightS / blocks), gaps: gaps.length };
}

function guessVoc(words) {
  const c = { EK: 0, RP: 0, ED: 0, MS: 0, EM: 0 };
  for (const w of words) {
    const k = SPELLS[w];
    if (k && k[2] && c[k[2]] != null) c[k[2]]++;
    else if (/ (pug|nia|virtu)\b/.test(w)) c.EM++;
    else if (/ ico\b|^exori (gran|min|mas|hur)?$|^exori amp kor/.test(w)) c.EK++;
    else if (/ san\b| con\b/.test(w)) c.RP++;
    else if (/frigo|tera|pox/.test(w)) c.ED++;
    else if (/flam|vis|mort/.test(w)) c.MS++;
  }
  let best = null, bv = 0;
  for (const [k, v] of Object.entries(c)) if (v > bv) { bv = v; best = k; }
  return bv >= 5 ? best : null;
}

/* ---------- ranking ---------- */
const SKILL_KEYS = ['ritmo', 'actividad', 'curas', 'reaccion', 'supervivencia', 'area', 'desperdicio'];

/* Parte los logs en partidas: tramos con log separados por más de opt.huntGap (30 min).
   Devuelve cada partida con lo que cubre cada log y lo que pasó en ella. */
function findHunts(input) {
  const opt = Object.assign({}, DEFAULTS, input.settings || {});
  const ev = input.events || [], casts = input.casts || [];
  let iv = (input.cover || []).concat(input.chatCover || []);
  if (!iv.length) {
    const ts = ev.map(e => e.t).concat(casts.map(c => c.t));
    if (!ts.length) return [];
    iv = ts.map(t => [t, t]);
  }
  const groups = mergeIv(iv, opt.huntGap);
  const clip = (list, a, b) => mergeIv((list || []).filter(x => x[1] >= a && x[0] <= b).map(x => [Math.max(a, x[0]), Math.min(b, x[1])]));
  const len = list => list.reduce((n, x) => n + x[1] - x[0] + 1, 0);
  return groups.map(([a, b]) => {
    const cov = clip(input.cover, a, b), ccov = clip(input.chatCover, a, b);
    const h = { a, b, cover: cov, chatCover: ccov, srvS: len(cov), chatS: len(ccov), ownHits: 0, ownDmg: 0, teamHits: 0, casts: 0, tg: {}, who: {} };
    for (const e of ev) {
      if (e.t < a || e.t > b) continue;
      if (e.k === 'out' && !e.mana) { h.ownHits++; h.ownDmg += e.v; h.tg[e.tg] = (h.tg[e.tg] || 0) + 1; }
      else if (e.k === 'xo' && e.tgArt && !e.mana) { h.teamHits++; h.tg[e.tg.toLowerCase()] = (h.tg[e.tg.toLowerCase()] || 0) + 1; }
    }
    for (const c of casts) if (c.t >= a && c.t <= b) { h.casts++; h.who[c.who] = (h.who[c.who] || 0) + 1; }
    h.top = Object.entries(h.tg).sort((x, y) => y[1] - x[1]).slice(0, 4).map(x => x[0]);
    h.players = Object.entries(h.who).filter(x => x[1] >= 10).sort((x, y) => y[1] - x[1]).map(x => x[0]);
    delete h.tg; delete h.who;
    return h;
  });
}

function aggregate(entries) {
  // entries: [{m:{...}, w, dmgH, level, ...}]
  const out = { m: {}, w: 0 };
  for (const k of SKILL_KEYS) {
    let s = 0, w = 0;
    for (const e of entries) if (e.m && e.m[k] != null) { s += e.m[k] * e.w; w += e.w; }
    out.m[k] = w ? s / w : null;
  }
  let pw = 0, ps = 0;
  for (const e of entries) if (e.dmgH && e.level) { ps += (e.dmgH / e.level) * e.w; pw += e.w; }
  out.perfVal = pw ? ps / pw : null;
  out.w = entries.reduce((a, e) => a + e.w, 0);
  return out;
}

function skillScore(m, weights) {
  let s = 0, w = 0, tot = 0;
  for (const k of SKILL_KEYS) {
    const wk = weights[k] || 0;
    tot += wk;
    if (m[k] != null) { s += m[k] * wk; w += wk; }
  }
  return { score: w ? s / w : null, coverage: tot ? w / tot * 100 : 0 };
}

function parseColor(x) {
  if (x == null) return 'na';
  if (x >= 99) return 'gold';
  if (x >= 95) return 'orange';
  if (x >= 75) return 'purple';
  if (x >= 50) return 'blue';
  if (x >= 25) return 'green';
  return 'grey';
}

G.TibiaEngine = {
  VOC, SPELLS, DEFAULTS, SKILL_KEYS, maxHpFor, classify, normWords, spellName, parseTimed, parseAnalyser,
  detectKind, detectDate, analyze, SURV_VOC, findHunts, mergeIv, aggregate, skillScore, parseColor, guessVoc, median, hms, pullStats
};
})(typeof window !== 'undefined' ? window : globalThis);
