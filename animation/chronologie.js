// Kihapp, animation/chronologie.js (lots K12, K14 puis K15)
// La chronologie de la page du 14/10 sortie de son IIFE : découper les
// mouvements en segments (B pendant le pas, C à la pose, H tiens), puis
// calculer l'état du bonhomme à n'importe quel instant t.
// Depuis K14, plus de phase A « regarde » : la tête tourne pendant la phase B,
// avec les bras (le regard s'interpole sur B), et la phase B d'un mouvement
// sans pied qui bouge (le 6) est courte (0,25 s, ou celle de son `rythme`).
// Lot K15 : un mouvement qui porte `kick` monte le genou, frappe et repose le
// pied devant (voir piedsEtBassinDuCoup) ; une chronologie peut finir par un
// retour Baro (troisième paramètre de construireSegments).
// Module pur : aucun DOM, aucune horloge.

import { add, auBuste, clamp, D, devantDuGenou, ik, lerp, lerp3, mul, smooth, sub } from './geometrie.js';

// Durée de la position de départ (Tchoumbi) avant le premier mouvement.
const DUREE_DEPART = 0.8;
// Sans `rythme` : durée de la phase B d'un mouvement à coup de pied (0,95 s pour un pas ordinaire).
const DUREE_B_COUP_DE_PIED = 1.6;
// La frappe (phase C) accélère jusqu'aux trois quarts environ puis s'arrête net (mesuré sur la vidéo du Kukkiwon).
const frappe = (u) => smooth(Math.pow(u, 1.7));

// Construit la chronologie. `mouvements` : la liste des mouvements (le tableau
// `mouvements` de contenu/taegeuk_il_jang.js), `depart` : la pose de départ (P0).
// Le nombre de mouvements est la longueur du tableau, rien d'autre.
// On pose des repères de temps sur les mouvements (t0, tm0, tB, tm1, t1, from) :
// on travaille sur des copies, rendues dans `mouvements`, pour ne pas modifier
// l'entrée. Chaque copie porte aussi `num`, le numéro du mouvement
// (numeroKukkiwon), que la carte du sol (carte.js) lit sous ce nom.
// `arrivee` (facultatif) : le retour Baro, { foot, turn, prep, to, txt }. Il
// ajoute ses trois segments B, C, H après le dernier mouvement, calculés comme
// ceux d'un mouvement ordinaire ; sa copie (`num: null`, `fin: true`) est rendue
// à part dans `arrivee`, jamais dans `mouvements` (l'écran et la dictée lisent
// ce tableau).
// Rend { segs, total, bornes, mouvements[, arrivee] } ; `bornes` est la liste
// triée des débuts de segment plus la fin.
export function construireSegments(mouvements, depart, arrivee) {
  const mvs = mouvements.map((m) => ({ ...m, num: m.numeroKukkiwon }));
  const segs = [];
  let T = 0;
  segs.push({ m: null, ph: 'H', t0: 0, t1: (T = DUREE_DEPART), from: depart, to: depart });
  let prev = depart;
  const poser = (m) => {
    m.t0 = T;
    m.from = prev;
    m.tm0 = T;
    // `rythme` (contenu) : les durées de chaque phase, en secondes. Sans lui, les durées fixes, et une tenue qui
    // s'allonge avec la rotation du mouvement.
    const duree = m.rythme || {
      pas: m.kick ? DUREE_B_COUP_DE_PIED : m.foot ? 0.95 : 0.25, frappe: 0.3, tenue: 0.9 + Math.abs(m.to.th - prev.th) / 180 * 0.9,
    };
    segs.push({ m, ph: 'B', t0: T, t1: (T += duree.pas), from: prev, to: m.to });
    m.tB = T;
    segs.push({ m, ph: 'C', t0: T, t1: (T += duree.frappe), from: prev, to: m.to });
    m.tm1 = T;
    segs.push({ m, ph: 'H', t0: T, t1: (T += duree.tenue), from: prev, to: m.to });
    m.t1 = T;
    prev = m.to;
  };
  mvs.forEach(poser);
  const fin = arrivee ? { ...arrivee, num: null, fin: true } : null;
  if (fin) poser(fin);
  const total = T;
  const bornes = [...new Set(segs.map((s) => s.t0).concat([total]))].sort((a, b) => a - b);
  return fin ? { segs, total, bornes, mouvements: mvs, arrivee: fin } : { segs, total, bornes, mouvements: mvs };
}

// Position du bassin pour une pose : milieu des pieds, décalé vers l'avant du
// corps de `shift`.
function pelv(p) {
  const f = [Math.sin(p.th * D), 0, Math.cos(p.th * D)];
  return { x: (p.L.x + p.R.x) / 2 + f[0] * p.shift, z: (p.L.z + p.R.z) / 2 + f[2] * p.shift, h: p.h };
}

// Le segment en cours à l'instant t (le dernier segment au delà de la fin).
export function segAt(chrono, t) {
  for (const s of chrono.segs) if (t < s.t1 - 1e-9) return s;
  return chrono.segs[chrono.segs.length - 1];
}

// Le coup de pied (lot K15), repéré par la fraction q de la phase B :
// 0 à 0,25 le pied monte à l'armé, 0,25 à 0,4 il frappe, 0,4 à 0,55 il revient
// à l'armé ; ensuite (jusqu'à la fin de C) il descend et se pose devant.
export const Q_ARME = 0.27, Q_FRAPPE = 0.45, Q_RETOUR = 0.73;
// Hauteur du bassin pendant le coup de pied (atteinte à Q_ARME, gardée jusqu'à Q_RETOUR).
// 0,88 m est la valeur du fichier de données. Au lot K15 le bassin restait à la place de la pose A,
// la cheville d'appui 0,28 m devant la hanche, et seul 0,87 m était atteignable ; depuis le lot K16b
// le bassin passe au-dessus du pied d'appui. À 0,88 m la jambe d'appui restait pliée (144 degrés) alors que
// le jury la veut tendue (WTF p. 33) : à 0,915 m, hanche-cheville vaut 0,835 m (0,839 m possibles), 167 degrés.
const H_COUP_DE_PIED = 0.915;
// Écart de la hanche au milieu du bassin, sur la droite du corps : celui de hipL et hipR dans joints().
const DEMI_BASSIN = 0.09;

// Courbe lisse de 0 à 1 qui passe par (xk, yk), sans vitesse aux deux bouts et sans jamais reculer : deux
// cubiques d'Hermite dont la pente au passage est la moyenne harmonique des deux pentes (Fritsch-Carlson).
function parLePoint(x, xk, yk) {
  const d1 = yk / xk, d2 = (1 - yk) / (1 - xk), pente = 2 * d1 * d2 / (d1 + d2);
  const [t, h, ya, yb, ma, mb] = x < xk ? [x / xk, xk, 0, yk, 0, pente] : [(x - xk) / (1 - xk), 1 - xk, yk, 1, pente, 0];
  const t2 = t * t, t3 = t2 * t;
  return ya * (2 * t3 - 3 * t2 + 1) + h * ma * (t3 - 2 * t2 + t) + yb * (3 * t2 - 2 * t3) + h * mb * (t3 - t2);
}

// Le trajet d'un pas (mouvement qui porte `trajet`) : part du pied mobile et de la rotation du bassin à l'instant t.
// `dep` et `pose` : départ et pose du pied, en part du pas ; au-delà de 1, le reste est en part de la frappe.
// `piv` : part de la rotation faite quand la frappe commence. `appui` : début et fin du pivot du pied d'appui, comptés
// pareil (le pied reste à plat pendant le pas et tourne pendant la frappe). Sans `trajet`, tout suit `mu`.
function avancement(m, t, mu) {
  const tr = m.trajet;
  if (!tr) return { pied: mu, tour: mu, appui: mu };
  const dB = m.tB - m.tm0, dC = m.tm1 - m.tB, instant = (p) => m.tm0 + (p <= 1 ? p * dB : dB + (p - 1) * dC);
  const part = (de, a) => smooth(clamp((t - instant(de)) / (instant(a) - instant(de)), 0, 1));
  const roule = tr.deroule ? deroulement(m, t, instant(tr.dep), instant(tr.pose)) : null;
  const pied = part(tr.dep, tr.pose), appui = tr.appui ? part(...tr.appui) : mu;
  const tour = parLePoint(clamp((t - m.tm0) / (dB + dC), 0, 1), dB / (dB + dC), tr.piv);
  return { pied, tour, appui, roule };
}

// `trajet.deroule` : [angle, fin]. Le pied mobile qui part d'une longue position se déroule, comme sur le film (Kukkiwon, 13:56, le
// 18 vu de côté) : le talon monte dès le début du pas, la semelle se dresse jusqu'à `angle` (degrés), le pied quitte le sol par
// les orteils, puis se remet à plat, à `fin` (part du trajet du pied, 1 : à la pose). Sans lui la cheville pliait à 64 degrés.
// DEROULE_HAUT : quand la semelle est le plus dressée, en part du trajet. Rend l'angle de la semelle et le pli des orteils, en radians.
const DEROULE_HAUT = 0.3;
function deroulement(m, t, depart, pose) {
  const s = clamp((t - depart) / (pose - depart), 0, 1), haut = depart + DEROULE_HAUT * (pose - depart);
  const [angle, fin] = m.trajet.deroule, i = angle * D * smooth(clamp((t - m.tm0) / (haut - m.tm0), 0, 1)) * (1 - smooth(clamp((s - DEROULE_HAUT) / (fin - DEROULE_HAUT), 0, 1)));
  return { i, orteils: lerp(Math.min(i, 0.95), 0.3 * i, smooth(clamp(s / 0.35, 0, 1))) };
}

// `trajet.bassin` : { hausse, retard, haut }. Au pas en position longue (le 18), le corps monte en passant sur la jambe d'appui, et le
// bassin arrive après le pied (Kukkiwon, 13:59 à 14:01, vu de côté : la tête monte de 7 cm, la hanche n'est qu'à 28 cm devant la
// cheville d'appui quand l'autre pied est déjà à 70). Resté à 0,70 m, il couchait le tibia d'appui à 58 degrés, pied à plat. En mètres, en
// cloche : nuls quand le pied part et à la fin de la frappe, au plus fort à `haut`, en part de ce temps-là.
function bassinDuPas(m, t, pel, th) {
  const { hausse, retard, haut } = m.trajet.bassin, depart = m.tm0 + m.trajet.dep * (m.tB - m.tm0), s = clamp((t - depart) / (m.tm1 - depart), 0, 1);
  const k = s < haut ? smooth(s / haut) : 1 - smooth((s - haut) / (1 - haut));
  return { x: pel.x - retard * k * Math.sin(th * D), z: pel.z - retard * k * Math.cos(th * D), h: pel.h + hausse * k };
}

// Le pied d'appui pivote sur sa plante (Kukkiwon, 9:03 : le talon se lève et tourne, la plante est l'axe). Mesuré sur le
// maillage du personnage : de la cheville à la tête des métatarses, puis de la cheville au bout du talon, en mètres.
export const PLANTE = 0.147;
const TALON = 0.067, CHEVILLE = 0.08;
export const planteDe = (p) => ({ x: p.x + PLANTE * Math.sin(p.a * D), z: p.z + PLANTE * Math.cos(p.a * D) });
// Le pied qui tourne de la pose `a` à la pose `b` (k : 0 à 1). La plante reste sur place, la cheville tourne autour d'elle ;
// `talon` : la hauteur du talon au milieu du pivot. `incline` : l'angle du pied autour de la plante, en radians.
function surLaPlante(a, b, k, talon) {
  if (k <= 0 || k >= 1) return { ...(k <= 0 ? a : b), lift: 0 };
  const p = planteDe(a), q = planteDe(b), cap = lerp(a.a, b.a, k), i = Math.asin(talon * Math.sin(Math.PI * k) / (PLANTE + TALON));
  const r = PLANTE * Math.cos(i) - CHEVILLE * Math.sin(i), haut = PLANTE * Math.sin(i) + CHEVILLE * Math.cos(i);
  return { x: lerp(p.x, q.x, k) - r * Math.sin(cap * D), z: lerp(p.z, q.z, k) - r * Math.cos(cap * D), a: cap, lift: haut - CHEVILLE, incline: i };
}

// Le pied mobile `F`, à plat, dressé sur sa plante : elle garde son trajet, la cheville tourne autour, et le tout monte de ce que
// les orteils prennent sous elle : leur bout ne traverse jamais le sol. ORTEILS : de la plante au bout ; PLI et PULPE : ce que
// leur pli fait descendre sous la semelle, mesuré sur le maillage.
const ORTEILS = 0.065, PLI = 0.026, PULPE = 0.007;
function surLesOrteils(F, { i, orteils }) {
  const p = planteDe(F), r = PLANTE * Math.cos(i) - CHEVILLE * Math.sin(i), haut = PLANTE * Math.sin(i) + CHEVILLE * Math.cos(i);
  const sol = ORTEILS * Math.sin(i - orteils) + PLI * (1 - Math.cos(orteils)) + PULPE * Math.sin(orteils);
  return { ...F, x: p.x - r * Math.sin(F.a * D), z: p.z - r * Math.cos(F.a * D), lift: 0.4 * F.lift + sol + haut - CHEVILLE, incline: i, orteils };
}

// Écart de la cheville à la hanche, à plat : [x, z] du monde. `cote` : -1 la gauche, 1 la droite.
function aPlat(pied, pel, th, cote) {
  return [pied.x - pel.x - cote * DEMI_BASSIN * Math.cos(th * D), pied.z - pel.z + cote * DEMI_BASSIN * Math.sin(th * D)];
}
// La longueur de jambe d'une pose tenue, hanche à cheville (bassin et pieds de la pose).
function jambeDe(pose, cote) {
  return Math.hypot(...aPlat(pose[cote < 0 ? 'L' : 'R'], pelv(pose), pose.th, cote), pose.h - 0.08);
}
// Aucune jambe trop longue pendant le pas : le pied se pose avant le poids, donc le bassin glisse vers le pied trop
// loin, puis descend de ce qui manque encore. La portée admise n'est jamais plus courte que celle des deux tenues.
// Les jambes sont corrigées l'une après l'autre : un geste en miroir (m.miroir, posé par l'atelier) commence par la droite.
const PORTEE = 0.838;
function aPortee(feet, pel, th, A, B, miroir) {
  const jambes = [['L', -1], ['R', 1]].map(([k, c]) => ({ k, c, max: Math.max(PORTEE, jambeDe(A, c), jambeDe(B, c)) }));
  if (miroir) jambes.reverse();
  for (let n = 0; n < 8; n++) for (const { k, c, max } of jambes) {
    const v = aPlat(feet[k], pel, th, c), d = Math.hypot(...v), plat = Math.sqrt(max * max - (pel.h - 0.08 - feet[k].lift) ** 2);
    if (d > plat) { const q = 0.5 * (d - plat) / d; pel.x += v[0] * q; pel.z += v[1] * q; }
  }
  for (const { k, c, max } of jambes) {
    const d = Math.hypot(...aPlat(feet[k], pel, th, c));
    pel.h = Math.min(pel.h, 0.08 + feet[k].lift + Math.sqrt(Math.max(0, max * max - d * d)));
  }
}

// Au coup de pied, le passage des bras (et des épaules) de la poitrine à la préparation du coup de poing, pendant que
// la jambe revient : 0 jusqu'à 0,08 après la jambe tendue, 1 au bout de 0,22 de plus (q, en part de la phase B).
const versLePoing = (q) => smooth(clamp((q - Q_FRAPPE - 0.08) / 0.22, 0, 1));
// Les poings pendant la phase B d'un coup de pied : devant la poitrine (kick.bras), puis vers la préparation.
function poingsDuCoup(m, A, q) {
  const bras = m.kick.bras;
  // kick.devant : le poing qui descend d'un blocage haut passe devant le visage au lieu de le traverser (nul aux deux bouts).
  // La cloche monte vite (0,6) : le poing est collé à la mèche du front au départ, il faut avancer avant de descendre.
  if (q < Q_ARME) {
    const k = smooth(q / Q_ARME), b = Math.sin(Math.PI * Math.pow(k, 0.6)), dv = m.kick.devant || {};
    const v = (n) => { const p = lerp3(A[n], bras[n], k); return dv[n] ? add(p, mul(dv[n], b)) : p; };
    return [v('LH'), v('RH')];
  }
  const k = versLePoing(q);
  return [lerp3(bras.LH, m.prep.LH, k), lerp3(bras.RH, m.prep.RH, k)];
}

// La cheville entre l'armé (e = 0) et l'extension (e = 1), dans le repère du corps depuis le bassin : la cuisse et le
// tibia tournent chacun d'une direction à l'autre. Le genou monte alors d'un trait ; sur la ligne droite d'un point à
// l'autre, il montait puis redescendait avant la fin de la frappe. cote : -1 la jambe gauche, 1 la droite.
function fouet(arme, extension, cote, e) {
  const hanche = [cote * DEMI_BASSIN, 0, 0];
  const os = (cheville) => {
    const genou = ik(hanche, cheville, 0.42, 0.42, add(devantDuGenou(hanche, cheville, [1, 0, 0]), [cote * 0.15, 0, 0]));
    return [sub(genou, hanche), sub(cheville, genou)];
  };
  const [a, b] = [os(arme), os(extension)];
  const entre = (i) => { const v = lerp3(a[i], b[i], e); return mul(v, 0.42 / Math.hypot(...v)); };
  return add(hanche, add(entre(0), entre(1)));
}

// Pieds, bassin et orientation du corps d'un mouvement à coup de pied, en phases
// B et C (la tenue H est celle de tout mouvement). Le pied qui frappe (m.foot)
// suit sa cheville : sol, armé, extension, armé, puis sol à to ; le pied d'appui
// ne bouge qu'à partir de Q_RETOUR, sauf avec kick.appui (début et fin, en parts q) : il pivote alors sur sa plante, à plat,
// et le bassin reste au-dessus de sa cheville. Le bassin glisse (jusqu'à Q_ARME, même courbe que la montée) au
// point d'appui, où la hanche d'appui est à la verticale de la cheville d'appui : la jambe d'appui
// reste droite de l'armé au retour. Il monte en même temps à H_COUP_DE_PIED, garde ce point et cette
// hauteur jusqu'à Q_RETOUR, puis rejoint sa place finale avec le même `u` que le pied d'appui. Les points
// d'armé et d'extension sont dans le repère du corps depuis le bassin (comme les
// poings), transformés comme `W` dans joints() avec le bassin et le th de l'instant.
// La hauteur de la cheville passe par `lift` (joints() la lit à 0,08 + lift).
function piedsEtBassinDuCoup(m, A, B, t) {
  const dB = m.tB - m.tm0, q = (t - m.tm0) / dB;
  const tRetour = m.tm0 + Q_RETOUR * dB;
  // kick.pose (s) : le pied est au sol tant de secondes après le repli ; sans lui, à la fin de la frappe.
  const tPose = m.kick.pose ? tRetour + m.kick.pose : m.tm1;
  const u = smooth(clamp((t - tRetour) / (tPose - tRetour), 0, 1));
  // kick.montee (s) : le pied ne part qu'à ce délai avant l'armé (le regard et les poings d'abord) ; sans lui, dès le début.
  const qDepart = m.kick.montee ? Q_ARME - m.kick.montee / dB : 0, leve = smooth(clamp((q - qDepart) / (Q_ARME - qDepart), 0, 1));
  const pa = pelv(A), pb = pelv(B);
  // Le point d'appui : hipL = bassin - DEMI_BASSIN x rt, hipR = bassin + DEMI_BASSIN x rt (rt de A).
  const rtA = [Math.cos(A.th * D), 0, -Math.sin(A.th * D)], sens = m.foot === 'R' ? 1 : -1, n = m.foot === 'R' ? 'L' : 'R', piv = m.kick.appui;
  const tourne = piv && surLaPlante(A[n], B[n], smooth(clamp((q - piv[0]) / (piv[1] - piv[0]), 0, 1)), 0), cA = tourne || A[n];
  const app = { x: cA.x + sens * DEMI_BASSIN * rtA[0], z: cA.z + sens * DEMI_BASSIN * rtA[2] };
  const monte = { x: lerp(pa.x, app.x, leve), z: lerp(pa.z, app.z, leve), h: lerp(A.h, H_COUP_DE_PIED, leve) };
  const pel = { x: lerp(monte.x, pb.x, u), z: lerp(monte.z, pb.z, u), h: lerp(monte.h, pb.h, u) };
  const th = lerp(A.th, B.th, u);
  const fw = [Math.sin(th * D), 0, Math.cos(th * D)], rt = [Math.cos(th * D), 0, -Math.sin(th * D)];
  // Un point du corps -> [x, lift, z] dans la salle (lift = hauteur de la cheville au dessus de sa pose au sol).
  const W = (l) => {
    const p = add(add(add([pel.x, pel.h, pel.z], mul(rt, l[0])), mul([0, 1, 0], l[1])), mul(fw, l[2]));
    return [p[0], p[1] - 0.08, p[2]];
  };
  const k = m.foot;
  const arme = W(m.kick.arme), extension = W(m.kick.extension);
  let c, a;
  if (q < Q_ARME) { c = lerp3([A[k].x, 0, A[k].z], arme, leve); a = lerp(A[k].a, th, leve); }
  else if (q < Q_RETOUR) {
    const e = q < Q_FRAPPE ? smooth((q - Q_ARME) / (Q_FRAPPE - Q_ARME)) : 1 - smooth((q - Q_FRAPPE) / (Q_RETOUR - Q_FRAPPE));
    c = W(fouet(m.kick.arme, m.kick.extension, k === 'L' ? -1 : 1, e)); a = th;
  }
  else { c = lerp3(arme, [B[k].x, 0, B[k].z], u); a = lerp(th, B[k].a, u); }
  const feet = {};
  for (const n of ['L', 'R']) {
    feet[n] = n === k
      ? { x: c[0], z: c[2], a, lift: c[1] }
      : tourne || { x: lerp(A[n].x, B[n].x, u), z: lerp(A[n].z, B[n].z, u), a: lerp(A[n].a, B[n].a, u), lift: 0 };
  }
  return { feet, pel, th };
}

// L'état du bonhomme à l'instant t : pieds, bassin, poings, buste, regard, fantôme du
// pied qui va se poser.
export function frameAt(chrono, t) {
  const s = segAt(chrono, t), m = s.m, A = s.from, B = s.to;
  const lt = clamp((t - s.t0) / (s.t1 - s.t0), 0, 1);
  let u = 0, pied = 0, tour = 0, appui = 0, roule = null, bassin, LH = A.LH, RH = A.RH, gaze = A.gaze, cam = A.th, buste = A.buste || 0;
  if (m) {
    const mu = smooth(clamp((t - m.tm0) / (m.tm1 - m.tm0), 0, 1));
    ({ pied, tour, appui, roule } = avancement(m, t, mu));
    // Le buste suit les poings : de la tenue d'avant à l'angle de la préparation (prep.buste), puis à la tenue. Au
    // coup de pied, il est de face dès l'armé et ne tourne vers la préparation du poing qu'avec les bras.
    // Pendant le pas, la tête tourne avec les bras (même courbe qu'eux).
    if (s.ph === 'B') {
      u = mu; const k = smooth(lt), bp = m.prep.buste || 0;
      gaze = lerp(A.gaze, B.gaze, k);
      if (m.prep.bassin) bassin = m.prep.bassin * k;
      buste = m.kick ? lerp(lerp(buste, 0, smooth(clamp(lt / Q_ARME, 0, 1))), bp, versLePoing(lt)) : lerp(buste, bp, k);
      LH = lerp3(A.LH, m.prep.LH, k); RH = lerp3(A.RH, m.prep.RH, k);
      const detour = m.arc?.prep, b = Math.sin(Math.PI * k);
      if (detour?.LH) LH = add(LH, mul(detour.LH, b));
      if (detour?.RH) RH = add(RH, mul(detour.RH, b));
      if (m.kick) [LH, RH] = poingsDuCoup(m, A, lt);
    }
    else if (s.ph === 'C') {
      u = mu; gaze = B.gaze; const k = frappe(lt), b = Math.sin(Math.PI * k);
      // Le buste est lié à l'avancement du poing, en avance sur lui : à un même endroit de son trajet, les épaules ont
      // toujours le même angle, quelle que soit la courbe de la frappe (sinon le bras tendu n'atteint pas sa cible).
      buste = lerp(m.prep.buste || 0, B.buste || 0, 1 - Math.pow(1 - k, 0.8));
      // prep.bassin : à l'armé, le bassin a suivi le buste de tant de degrés. Il revient droit un peu avant les épaules (déduit).
      if (m.prep.bassin) bassin = m.prep.bassin * (1 - smooth(lt));
      // `courbe` : une main qui suit sa propre courbe (la paume du coup de poing, voir essai-3d/paumes.js).
      LH = lerp3(m.prep.LH, B.LH, m.courbe?.LH ? m.courbe.LH(lt) : k); RH = lerp3(m.prep.RH, B.RH, m.courbe?.RH ? m.courbe.RH(lt) : k);
      if (m.arc) { if (m.arc.LH) LH = add(LH, mul(m.arc.LH, b)); if (m.arc.RH) RH = add(RH, mul(m.arc.RH, b)); }
      // arc.avance (blocages hauts) : un second détour, compté en temps et non en avancement du poing. Il agit donc plus tôt,
      // et le poing qui bloque passe devant l'autre avant-bras avant de monter, comme sur le film (5:53).
      const av = m.arc?.avance, tot = Math.sin(Math.PI * smooth(lt));
      if (av?.LH) LH = add(LH, mul(av.LH, tot)); if (av?.RH) RH = add(RH, mul(av.RH, tot));
    }
    else { u = pied = tour = appui = 1; gaze = B.gaze; LH = B.LH; RH = B.RH; buste = B.buste || 0; cam = lerp(A.th, B.th, smooth(lt)); }
  }
  let feet = {}, pel, th;
  if (m && m.kick && s.ph !== 'H') ({ feet, pel, th } = piedsEtBassinDuCoup(m, A, B, t));
  else {
    // Le pied mobile suit son propre avancement et son détour en cloche (nul au départ et à l'arrivée) ; le pied
    // d'appui pivote sur sa plante quand le trajet le dit (surPlante).
    const d = (m && m.trajet?.detour) || [0, 0], surPlante = m?.trajet?.appui && s.ph !== 'H';
    for (const k of ['L', 'R']) {
      const mobile = m && m.foot === k, w = mobile ? pied : u, cloche = mobile ? Math.sin(Math.PI * w) : 0;
      if (surPlante && !mobile) { feet[k] = surLaPlante(A[k], B[k], appui, m.trajet.talon || 0); continue; }
      // La pointe du pied mobile tourne avec le bassin, pas avec son trajet : posé avant que le corps ait tourné, un
      // pied déjà à sa direction finale pointait à l'opposé du corps et le genou partait sur le côté.
      // Lui aussi se pose et tourne sur sa plante : c'est elle qui suit le trajet, la cheville tourne autour.
      const a = lerp(A[k].a, B[k].a, mobile ? tour : w), r = surPlante ? PLANTE : 0, p = r ? planteDe(A[k]) : A[k], q = r ? planteDe(B[k]) : B[k];
      feet[k] = { x: lerp(p.x, q.x, w) + d[0] * cloche - r * Math.sin(a * D), z: lerp(p.z, q.z, w) + d[1] * cloche - r * Math.cos(a * D), a, lift: 0.07 * cloche };
    }
    const pa = pelv(A), pb = pelv(B);
    // Le bassin ne descend qu'à mesure que le pied se pose (u au carré) : descendu trop tôt, il écrasait le genou d'appui.
    pel = { x: lerp(pa.x, pb.x, u), z: lerp(pa.z, pb.z, u), h: lerp(pa.h, pb.h, pb.h < pa.h ? u * u : u) };
    th = lerp(A.th, B.th, tour);
    // Le bassin reste entre les deux pieds, comme aux tenues : ils ne suivent plus `u`, et la jambe trop longue le tirait d'un coup.
    if (surPlante) pel = { ...pelv({ ...feet, th, shift: lerp(A.shift, B.shift, u) }), h: pel.h };
    if (m?.trajet?.bassin && s.ph !== 'H') pel = bassinDuPas(m, t, pel, th);
    if (s.ph === 'B' || s.ph === 'C') aPortee(feet, pel, th + (bassin || 0), A, B, m.miroir);
    // Après le bassin, qui ne bouge donc pas : seule la jambe qui part change.
    if (roule?.i) feet[m.foot] = surLesOrteils(feet[m.foot], roule);
  }
  // Les poings et les épaules se lisent dans leur propre cap, celui de la cible : il part du cap d'avant avec les bras
  // et l'atteint à la fin du pas, sans attendre le bassin. Lus dans le cap du bassin encore en route, le bras tendu
  // visait le jury et la tête tournait à 150 degrés des épaules. dAxe : de combien ce cap diffère de celui du bassin.
  let dAxe = 0;
  if (m) {
    dAxe = (s.ph === 'B' ? lerp(A.th, B.th, smooth(lt)) : B.th) - th;
    LH = auBuste(LH, dAxe); RH = auBuste(RH, dAxe); buste += dAxe;
  }
  // prep.coudeBas (blocages bas) : à l'armé, le coude du bras qui bloque est tiré vers le bas, d'autant plus que le nombre
  // est grand, et l'épaule du bras de soutien s'avance (sans quoi son poing est hors de portée). Les deux effets montent
  // avec la préparation et s'effacent avec la frappe.
  let coudeBas, epauleEnAvant;
  if (m?.prep.coudeBas && s.ph !== 'H') {
    const k = s.ph === 'B' ? smooth(lt) : 1 - frappe(lt), agit = m.cote === 'gauche' ? 'L' : 'R';
    coudeBas = { [agit]: m.prep.coudeBas * k };
    epauleEnAvant = { [agit === 'L' ? 'R' : 'L']: k };
  }
  // arc.coudeBas (blocages hauts) : pareil au début de la frappe seulement, pour que l'avant-bras monte à plat, comme sur le
  // film. Sans lui, le coude partait devant le premier, vingt centimètres plus haut que le poing.
  if (m?.arc?.coudeBas && s.ph === 'C') coudeBas = { [m.cote === 'gauche' ? 'L' : 'R']: m.arc.coudeBas * Math.sin(Math.PI * smooth(clamp(lt / 0.8, 0, 1))) };
  const ghost = (m && m.foot && s.ph === 'B') ? { k: m.foot, x: B[m.foot].x, z: B[m.foot].z, a: B[m.foot].a } : null;
  return { s, m, lt, feet, pel, th, bassin, buste, dAxe, coudeBas, epauleEnAvant, gaze, LH, RH, cam, ghost };
}
