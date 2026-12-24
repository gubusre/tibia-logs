/* Calculadora de daño: cuánto cambia el daño de un personaje al cambiar skill, ataque, crítico,
   armor penetration, pierce o nivel.
   Las fórmulas de cada spell son un ajuste de la calculadora de TibiaPal (MIT, Pawel Kusnierek),
   sacado de Tibia Wheel Optimizer (MIT, Critical31213). Aquí solo se usa cuánto CAMBIA cada golpe:
   el reparto entre spells y el daño de partida salen de los logs del personaje, y cada spell se
   ajusta a su golpe real, así que no hace falta conocer el wheel, el set ni los demás bonus. */
(function (G) {
'use strict';
/* [palabras, nombre, elemento, modelo, constante, nivel, ...]
   w: skill, ataque, skill × ataque · m: magic level · f: no depende del skill de ataque */
const SPELLS = [
    ['exori gran ico', 'Annihilation', 'physical', 'w', 27.7056, 0.9994, 0.0198, 0.0663, 0.1246],
    ['exori', 'Berserk', 'physical', 'w', 14.0941, 0.9994, -0.0263, -0.0593, 0.0445],
    ['exori ico', 'Brutal Strike', 'physical', 'w', 8.1871, 0.9996, 0.0096, 0.0215, 0.0388],
    ['exori amp kor', "Executioner's Throw", 'physical', 'w', 17.5127, 0.9995, -0.0201, -0.044, 0.0603],
    ['exori gran', 'Fierce Berserk', 'physical', 'w', 23.0106, 0.9993, -0.0031, -0.006, 0.0921],
    ['exori min', 'Front Sweep', 'physical', 'w', 19.8819, 0.9998, -0.0039, -0.0062, 0.0801],
    ['exori mas', 'Groundshaker', 'physical', 'w', 11.4841, 0.9992, -0.0271, -0.0629, 0.0325],
    ['', 'Shield Bash', 'physical', 'f', 274, 0.9994],
    ['exori scu', 'Shield Slam', 'physical', 'f', 274, 0.9994],
    ['exori hur', 'Whirlwind Throw', 'physical', 'w', 11.4841, 0.9992, -0.0271, -0.0629, 0.0325],
    ['', 'Divine Barrage', 'holy', 'm', 31.8133, 0.9996, 5.1992],
    ['exevo mas san', 'Divine Caldera', 'holy', 'm', 36.8133, 0.9996, 5.9992],
    ['exevo tempo mas san', 'Divine Grenade', 'holy', 'm', 46.8133, 0.9996, 7.5992],
    ['exori san', 'Divine Missile', 'holy', 'm', 14.8133, 0.9996, 2.3992],
    ['exori dir moe', 'Ethereal Barrage', 'physical', 'w', 8.3841, 0.9996, 2.25, 0, 0],
    ['exori con', 'Ethereal Spear', 'physical', 'w', 4.7448, 0.9996, 0.8333, 0, 0],
    ['exori gran con', 'Strong Ethereal Spear', 'physical', 'w', 5.7448, 0.9996, 1.3, 0, 0],
    ['exevo mort ora', 'Death Echo', 'death', 'm', 26.8342, 1.5001, 4.5001],
    ['exori mort', 'Death Strike', 'death', 'm', 10.9567, 0.9988, 1.8001],
    ['exevo vis lux', 'Energy Beam', 'energy', 'm', 14.9567, 0.9988, 2.4001],
    ['exori vis', 'Energy Strike', 'energy', 'm', 10.9567, 0.9988, 1.8001],
    ['exevo vis hur', 'Energy Wave', 'energy', 'm', 36.9567, 0.9988, 6.0001],
    ['exevo flam hur', 'Fire Wave', 'fire', 'm', 9.9567, 0.9988, 1.6001],
    ['exori flam', 'Flame Strike', 'fire', 'm', 10.9567, 0.9988, 1.8001],
    ['exevo max mort', 'Great Death Beam', 'death', 'm', 37.9567, 0.9988, 6.2001],
    ['exevo gran vis lux', 'Great Energy Beam', 'energy', 'm', 37.9567, 0.9988, 6.2001],
    ['exevo gran flam hur', 'Great Fire Wave', 'fire', 'm', 24.9567, 0.9988, 4.0001],
    ['exevo gran mas flam', "Hell's Core", 'fire', 'm', 61.9567, 0.9988, 10.0001],
    ['exori frigo', 'Ice Strike', 'ice', 'm', 10.9567, 0.9988, 1.8001],
    ['exevo gran mas vis', 'Rage of the Skies', 'energy', 'm', 49.9567, 0.9988, 8.0001],
    ['exori gran vis', 'Strong Energy Strike', 'energy', 'm', 30.9567, 0.9988, 5.0001],
    ['exori gran flam', 'Strong Flame Strike', 'fire', 'm', 30.9567, 0.9988, 5.0001],
    ['exori tera', 'Terra Strike', 'earth', 'm', 10.9567, 0.9988, 1.8001],
    ['exori max vis', 'Ultimate Energy Strike', 'energy', 'm', 51.9567, 0.9988, 8.4001],
    ['exori max flam', 'Ultimate Flame Strike', 'fire', 'm', 51.9567, 0.9988, 8.4001],
    ['exevo gran mas frigo', 'Eternal Winter', 'ice', 'm', 49.9197, 0.999, 8.0001],
    ['exevo fur frigo', 'Forked Glacier', 'ice', 'm', 21.9197, 0.999, 3.6001],
    ['exevo fur tera', 'Forked Thorns', 'earth', 'm', 24.2144, 0.999, 3.8776],
    ['exevo ulus frigo', 'Ice Burst', 'ice', 'm', 27.9197, 0.999, 4.6001],
    ['exevo frigo hur', 'Ice Wave', 'ice', 'm', 7.9197, 0.999, 1.4001],
    ['exori moe ico', 'Physical Strike', 'earth', 'm', 11.9197, 0.999, 2.0001],
    ['exori gran frigo', 'Strong Ice Strike', 'ice', 'm', 27.9197, 0.999, 4.6001],
    ['exevo gran frigo hur', 'Strong Ice Wave', 'ice', 'm', 34.9197, 0.999, 5.6001],
    ['exori gran tera', 'Strong Terra Strike', 'earth', 'm', 27.9197, 0.999, 4.6001],
    ['exevo ulus tera', 'Terra Burst', 'earth', 'm', 27.9197, 0.999, 4.6001],
    ['exevo tera hur', 'Terra Wave', 'earth', 'm', 29.9197, 0.999, 4.8001],
    ['exori max frigo', 'Ultimate Ice Strike', 'ice', 'm', 47.9197, 0.999, 7.8001],
    ['exori max tera', 'Ultimate Terra Strike', 'earth', 'm', 47.9197, 0.999, 7.8001],
    ['exevo gran mas tera', 'Wrath of Nature', 'earth', 'm', 42.9197, 0.999, 7.0001],
    ['', 'Chained Penance', 'physical', 'w', 18.1584, 0.9998, -0.0076, -0.0239, 0.0703],
    ['', 'Devastating Knockout', 'physical', 'w', 31.7381, 1.0714, 0.0066, -0.0169, 0.1278],
    ['', 'Double Jab', 'physical', 'w', 9.3637, 0.9997, 0.0038, 0.0148, 0.0399],
    ['', 'Flurry of Blows', 'physical', 'w', 11.2859, 0.9993, 0.0192, 0.0802, 0.0544],
    ['', 'Forceful Uppercut', 'physical', 'w', 31.2248, 0.9993, 0.0082, 0.0178, 0.1299],
    ['', 'Greater Flurry of Blows', 'physical', 'w', 21.8316, 0.9993, -0.0017, -0.0008, 0.086],
    ['', 'Greater Tiger Clash', 'physical', 'w', 23.1493, 1.0529, -0.0034, -0.0384, 0.091],
    ['', 'Mystic Repulse', 'physical', 'w', 20.5841, 0.9992, 0.0078, 0.0218, 0.0847],
    ['', 'Spiritual Outburst', 'physical', 'w', 21.9399, 1.0509, -0.0037, -0.0227, 0.0868],
    ['', 'Sweeping Takedown', 'physical', 'w', 24.8981, 1.0566, -0.0007, -0.0218, 0.0991],
    ['', 'Thousand Fist Blows', 'physical', 'w', 15.6856, 0.9998, 0.0004, 0.0092, 0.0618],
];
const BY = {};
for (const [w, n, el, k, c, lv, a, b, d] of SPELLS) {
  const s = { n, el, k, c, lv, s: k === 'w' ? a : 0, a: k === 'w' ? b : 0, sa: k === 'w' ? d : 0, m: k === 'm' ? a : 0 };
  if (w) BY[w] = s;
  BY[n.toLowerCase()] = s;
}
BY.scu = BY['exori scu'];
const spellOf = r => BY[String(r.w || '').toLowerCase()] || BY[String(r.n || '').toLowerCase()] || null;

// lo que aporta el nivel al daño: nivel ÷ 5 hasta 500 y cada vez menos después
function levelTerm(L) {
  let g = Math.min(L, 500) / 5;
  for (const [a, b, d] of [[500, 1100, 6], [1100, 1800, 7], [1800, 2600, 8], [2600, 1e9, 9]]) if (L > a) g += (Math.min(L, b) - a) / d;
  return g;
}
// skills típicos por nivel, solo para empezar si la persona no ha puesto los suyos
const LV = [200, 400, 600, 800, 1000, 1250, 1500];
const TYP = { EK: [100, 110, 116, 121, 125, 129, 133], RP: [105, 113, 119, 125, 130, 135, 140], EM: [95, 104, 110, 115, 119, 124, 128], ML: [85, 100, 110, 117, 122, 128, 133], RPML: [22, 26, 29, 32, 34, 37, 39] };
function typical(k, L) {
  const t = TYP[k]; if (!t) return 100;
  if (L <= LV[0]) return t[0];
  for (let i = 1; i < LV.length; i++) if (L <= LV[i]) return Math.round(t[i - 1] + (t[i] - t[i - 1]) * (L - LV[i - 1]) / (LV[i] - LV[i - 1]));
  return t[t.length - 1];
}
/* armas de nivel 400 o más: ataque físico y elemental */
const WEAPONS = {
  EK: [['Soulcutter / Soulbiter', 7, 45, 'death'], ['Soulcrusher', 6, 46, 'ice'], ['Souleater / Soulshredder (2H)', 10, 47, 'ice'], ['Soulmaimer (2H)', 10, 47, 'energy'], ['Crypt Slicer / Splitter / Breaker (2H)', 58, 0, ''],
    ['Sanguine Blade / Hatchet', 8, 46, 'fire'], ['Sanguine Cudgel', 8, 46, 'death'], ['Sanguine Razor (2H)', 8, 50, 'energy'], ['Sanguine Battleaxe (2H)', 8, 50, 'death'], ['Sanguine Bludgeon (2H)', 8, 50, 'earth'],
    ['Moonsilver Epee / Axe / Crusher', 6, 50, 'earth'], ['Moonsilver Claymore (2H)', 6, 54, 'fire'], ['Moonsilver Chopper (2H)', 6, 54, 'energy'], ['Moonsilver Mace (2H)', 6, 54, 'ice']],
  EM: [['Soulkamas', 44, 0, ''], ['Crypt Strike', 45, 0, ''], ['Sanguine Claws', 45, 0, ''], ['Moonsilver Katar', 46, 0, '']]
};
const DEF_ATK = { EK: 52, RP: 89, EM: 45 };

// % de daño que entra con pierce: quita resistencia 1 a 1 hasta el 100% y por encima cuenta la mitad
function pierced(mod, p) {
  if (!p) return mod;
  const up = Math.max(0, Math.min(p, 100 - mod));
  return Math.min(200, mod + up + (p - up) / 2);
}
const modOf = (env, el, st) => env.mods.reduce((a, m) => a + pierced(m[el] == null ? 100 : m[el], st.pel === el ? st.pier : 0), 0) / env.mods.length / 100;
const critOf = st => 1 + Math.min(100, st.cc) / 100 * st.cx / 100;
// cada golpe físico pierde de media ¾ de la armadura
const armorLoss = (env, st) => 0.75 * env.armor * (1 - Math.min(100, st.pen) / 100);

// golpe antes de armadura, elemento y crítico
function rawHit(s, st) {
  const g = s.lv * levelTerm(st.lvl);
  return g + (s.c + s.s * st.skill + s.a * st.atk + s.sa * st.skill * st.atk + s.m * st.ml) * (1 + st.base / 100);
}
function hit(s, st, env, K) {
  let r = rawHit(s, st) * (K || 1);
  if (s.el === 'physical') r = Math.max(r * 0.1, r - armorLoss(env, st));
  return r * modOf(env, s.el, st) * critOf(st);
}
/* Cuánto más pega de verdad que la fórmula (wheel, set, augments). Va antes de la armadura: en los
   logs, la armadura quita casi lo mismo a un golpe grande que a uno pequeño. */
function calib(s, st, env, perHit) {
  if (!perHit) return 1;
  const need = perHit / (modOf(env, s.el, st) * critOf(st)) + (s.el === 'physical' ? armorLoss(env, st) : 0);
  return Math.max(0.5, Math.min(4, need / rawHit(s, st)));
}
// ataque básico; en un mago no depende del magic level
function autoHit(voc, st, env) {
  if (voc === 'MS' || voc === 'ED' || !st.atk) return critOf(st);
  const r = levelTerm(st.lvl) + 0.5 * 0.085 * st.skill * st.atk;
  const ele = st.wel ? Math.min(1, st.wea / st.atk) : 0;
  const ph = r * (1 - ele);
  return (Math.max(ph * 0.1, ph - armorLoss(env, st) * (1 - ele)) * modOf(env, 'physical', st) + (ele ? r * ele * modOf(env, st.wel, st) : 0)) * critOf(st);
}
/* prof: { voc, dmgH, spells: [{ w, n, dmg, hits, perHit }], src: { spells, basic, charms, reflect } }
   Devuelve el daño nuevo ÷ el de ahora, total y por cada parte. */
function compare(prof, a, b, env) {
  const rows = [], known = prof.spells.map(r => [r, spellOf(r)]);
  let sum = 0, up = 0;
  for (const [r, s] of known) if (s) { const K = calib(s, a, env, r.perHit), k = hit(s, b, env, K) / hit(s, a, env, K); sum += r.dmg; up += r.dmg * k; rows.push({ n: s.n, dmg: r.dmg, perHit: r.perHit, k }); }
  const avg = sum ? up / sum : critOf(b) / critOf(a);
  for (const [r, s] of known) if (!s) rows.push({ n: r.n || r.w, dmg: r.dmg, perHit: r.perHit, k: avg });
  rows.sort((x, y) => y.dmg - x.dmg);
  const src = prof.src, tot = src.spells + src.basic + src.charms + src.reflect || 1;
  const kb = autoHit(prof.voc, b, env) / autoHit(prof.voc, a, env);
  const k = (src.spells * avg + src.basic * kb + src.charms + src.reflect) / tot;
  return { k, rows, spells: avg, basic: kb, share: { spells: src.spells / tot, basic: src.basic / tot, fixed: (src.charms + src.reflect) / tot } };
}
G.TibiaCalc = { SPELLS, WEAPONS, DEF_ATK, spellOf, levelTerm, typical, pierced, rawHit, hit, calib, autoHit, compare, armorLoss };
if (typeof module !== 'undefined') module.exports = G.TibiaCalc;
})(typeof window !== 'undefined' ? window : globalThis);
