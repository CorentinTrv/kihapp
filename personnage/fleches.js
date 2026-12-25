// Kihapp, app/personnage/fleches.js (v23, P3) : les flèches des trois petites images de Poomsae, posées sur le personnage. Module pur.
// Une flèche épaisse, cernée de blanc, par membre qui agit ; elle suit toute la courbe réelle (jamais une ligne droite du
// départ à l'arrivée), s'arrête avant la main et reste entière dans l'image. Aucune règle n'est écrite pour un mouvement
// précis, sauf les retraits demandés par les juges (fleches_test.js les garde).

import { frameAt, Q_FRAPPE } from '../animation/chronologie.js';
import { footPts } from '../animation/geometrie.js';
import { squelette } from './squelette.js';

// Dans le cadre de 368, posé sur un bouton de 105 à 110 points. BORD : le demi-trait et le contour.
const CADRE = 368, TRAIT = 6, CONTOUR = 2.5, BORD = TRAIT / 2 + CONTOUR + 0.5;
const POINTE = 20, ARRET = 14, PRES = 30, COURTE = 40, TETE = 34, CROCHET = 1.5;
const PAS = 48;
const long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const entre = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const n = (v) => v.toFixed(1);

// Les membres montrés à l'image i (1 : pendant le pas, 2 : la frappe) : [articulation, début, fin]. t : l'instant de l'image,
// donc la fin du trajet. Le bras est celui que nomme la légende : pendant le pas d'un coup de poing, c'est l'autre qui se
// relâche devant. Au coup de pied, le pied seul.
export function trajets(m, i, t) {
  if (i === 0 || (i === 2 && m.fin)) return [];
  const agit = m.cote === 'gauche' ? 'hL' : 'hR', autre = agit === 'hL' ? 'hR' : 'hL', pied = m.foot === 'L' ? 'ankL' : 'ankR';
  // La frappe de Montong Maki (7 et 9) n'a pas de flèche : l'élève pivote en bloquant, le pivot emporte d'abord le poing
  // dehors, et le trajet montrerait le blocage inverse. L'image suffit (juge du geste, 24/12).
  // Celle d'Eulgoul Maki (13 et 15) non plus : elle passe sur l'oeil (directeur artistique, 24/12).
  if (i === 2) return ['montong-an-maki', 'eulgoul-maki'].includes(m.technique) ? [] : [[agit, m.tB, t]];
  if (m.kick) return [[pied, m.tm0, t]];
  return [...(m.foot ? [[pied, m.tm0, t]] : []), ...(m.fin ? [] : [[m.technique.endsWith('jileugui') ? autre : agit, m.tm0, t]])];
}

const longueur = (p) => p.reduce((s, q, i) => (i ? s + long(p[i - 1], q) : 0), 0);

// Raccourcit une ligne par sa fin tant que son bout est `trop` près.
function couper(points, trop) {
  const p = [...points];
  while (p.length > 2 && trop(p.at(-2))) p.pop();
  const [a, b] = p.slice(-2); let k = 1;
  for (let j = 0; j < 20 && trop(entre(a, b, k)); j++) k -= 0.05;
  p[p.length - 1] = entre(a, b, k);
  return p;
}
const pres = (fin, reste) => (q) => long(q, fin) < reste; // à moins de `reste` unités de `fin`, à vol d'oiseau

// Sur le pied posé, contour de la flèche compris : il va plus loin que la cheville (Baro, vu de face, y perdait ses orteils).
function surLePied({ x, z, a: cap, lift }, P) {
  if (lift > 0.1) return () => false; // en l'air (coup de pied), l'arrêt avant la cheville suffit
  const contours = [0, 0.04].map((y) => footPts(x, z, cap, lift + y).map(P));
  return (q) => contours.some((L) => {
    let dans = false, d = Infinity;
    for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
      const [u, v] = [L[i], L[j]], l = long(u, v) || 1, k = Math.max(0, Math.min(1, ((q[0] - u[0]) * (v[0] - u[0]) + (q[1] - u[1]) * (v[1] - u[1])) / (l * l)));
      d = Math.min(d, long(q, entre(u, v, k)));
      if ((u[1] > q[1]) !== (v[1] > q[1]) && q[0] < (v[0] - u[0]) * (q[1] - u[1]) / (v[1] - u[1]) + u[0]) dans = !dans;
    }
    return dans || d < 2 * CONTOUR;
  });
}

// Une fois près de la main, la flèche s'arrête dès qu'elle ne s'en rapproche plus : au-delà, elle la contourne, la dépasse et
// sa pointe se plie (le 9, image 2). S'il n'en reste presque rien, elle n'existe pas (le 13, image 2 : juge du geste, 24/12).
function sansContourner(p, main) {
  const k = p.findIndex((q, i) => i > 0 && i < p.length - 1 && long(q, main) < PRES && long(p[i + 1], main) >= long(q, main));
  if (k < 0) return p;
  const court = couper(p.slice(0, k + 1), pres(main, ARRET));
  return longueur(court) < COURTE ? [] : court;
}

// La fin de la ligne, à partir du dernier endroit où elle entre dans l'image, contour compris.
const dedans = ([x, y]) => Math.min(x, y, CADRE - x, CADRE - y) >= BORD;
function dansLImage(p) {
  const k = p.findLastIndex((q) => !dedans(q));
  if (k < 0 || k === p.length - 1) return k < 0 ? p : [];
  let a = 0, b = 1; for (let j = 0; j < 12; j++) { const c = (a + b) / 2; if (dedans(entre(p[k], p[k + 1], c))) b = c; else a = c; }
  return [entre(p[k], p[k + 1], b), ...p.slice(k + 1)];
}

/** Les points de la flèche, ou null si elle est trop courte ou finit derrière la tête. P : un point du monde vers l'image, [x, y, profondeur]. */
export function ligneDeFleche(chrono, [membre, debut, fin], P) {
  let p = Array.from({ length: PAS + 1 }, (_, i) => P(squelette(frameAt(chrono, debut + (fin - debut) * i / PAS))[membre]));
  // Une main cachée derrière la tête ne se dessine pas sur le visage : la flèche en repart, et n'existe pas si elle y finit.
  const main = p.at(-1), tete = P(squelette(frameAt(chrono, fin)).head), cache = (q) => q[2] > tete[2] && long(q, tete) < TETE;
  if (cache(main)) return null;
  p = dansLImage(p.filter((q) => !cache(q)));
  if (p.length < 2) return null;
  p = sansContourner(couper(p, pres(main, ARRET)), main);
  if (p.length < 2) return null;
  if (membre.startsWith('ank')) p = couper(p, surLePied(frameAt(chrono, fin).feet[membre.at(-1)], P));
  // Un pied qui tourne presque sur place (le 9) dessine un crochet, qui ne se lit pas comme un pas.
  const crochet = membre.startsWith('ank') && longueur(p) > CROCHET * long(p[0], p.at(-1));
  return crochet || longueur(p) < COURTE ? null : p;
}

/** Les flèches de l'image i, en SVG. t : l'instant de l'image, celui du personnage dessiné (stillTimes, ecrans/poomsae.js). */
export function flechesDuPersonnage(chrono, m, i, P, t) {
  const L = trajets(m, i, t).map((x) => [x[0].endsWith('L') ? 'l' : 'r', ligneDeFleche(chrono, x, P)]).filter(([, p]) => p);
  const dessin = ([c, p], contour) => {
    const bout = p.at(-1), tige = couper(p, pres(bout, POINTE - 3)), z = tige.at(-1), l = long(z, bout) || 1, u = [(bout[0] - z[0]) / l, (bout[1] - z[1]) / l];
    const b = [bout[0] - u[0] * POINTE, bout[1] - u[1] * POINTE], w = POINTE * 0.5;
    const tete = `M${n(bout[0])} ${n(bout[1])}L${n(b[0] - u[1] * w)} ${n(b[1] + u[0] * w)}L${n(b[0] + u[1] * w)} ${n(b[1] - u[0] * w)}Z`;
    const d = tige.map((q, k) => `${k ? 'L' : 'M'}${n(q[0])} ${n(q[1])}`).join('');
    return contour
      ? `<path d="${d}" fill="none" stroke="#fff" stroke-width="${TRAIT + 2 * CONTOUR}" stroke-linecap="round" stroke-linejoin="round"/><path d="${tete}" fill="#fff" stroke="#fff" stroke-width="${2 * CONTOUR}" stroke-linejoin="round"/>`
      : `<path class="fleche-${c}" d="${d}" fill="none" stroke-width="${TRAIT}" stroke-linecap="round" stroke-linejoin="round"/><path class="pointe-${c}" d="${tete}"/>`;
  };
  return L.map((x) => dessin(x, true) + dessin(x, false)).join('');
}
