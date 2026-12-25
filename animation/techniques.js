// Kihapp, animation/techniques.js (v22, lot T1) : une technique de contenu/techniques.js devient un geste jouable par le moteur,
// sans le modifier. C'est le chemin de l'atelier (essai-3d/techniques/chronologie_techniques.js), réduit à ce que l'app montre :
// le mouvement d'Il Jang de base, seul, ramené de face à l'arrivée, son départ « bras devant ». Module pur : aucun DOM.

import { construireSegments } from './chronologie.js';
import { auBuste } from './geometrie.js';
import { HIP_R, RELACHE_L } from './poses.js';
import { TAEGEUK_IL_JANG as T } from '../contenu/taegeuk_il_jang.js';
import { TECHNIQUES } from '../contenu/techniques.js';

const milieu = (p) => [(p.L.x + p.R.x) / 2, (p.L.z + p.R.z) / 2];
// Un vecteur [x, z] de la salle, tourné de `deg`.
const tourner = ([x, z], deg) => { const [a, , b] = auBuste([x, 0, z], deg); return [a, b]; };
// Une pose tournée de `deg` autour du point `centre`, ce point ramené à l'origine. Les poings, dans le repère du corps, restent.
function tournerPose(pose, deg, [x, z]) {
  const pied = (p) => { const [a, b] = tourner([p.x - x, p.z - z], deg); return { x: a, z: b, a: p.a + deg }; };
  return { ...pose, L: pied(pose.L), R: pied(pose.R), th: pose.th + deg, gaze: pose.gaze + deg };
}

/**
 * La technique sous la forme d'un poomsae à un mouvement, { depart, mouvements }, que lisent aussi les paumes
 * (personnage/paumes.js, chronologieDesPaumes). L'élève regarde devant lui (th = 0), bassin dans l'axe à l'arrivée.
 */
export function techniqueEnPoomsae(id) {
  const technique = TECHNIQUES.find((t) => t.id === id);
  if (technique === undefined) throw new Error(`techniques : « ${id} » est inconnue`);
  const i = T.mouvements.findIndex((m) => m.id === technique.base);
  if (i < 0) throw new Error(`techniques : « ${technique.base} » n'est pas un mouvement d'Il Jang`);
  const base = T.mouvements[i], avant = i > 0 ? T.mouvements[i - 1].to : T.depart, deg = -base.to.th;
  const [, za] = tourner(milieu(avant), deg), [xb] = tourner(milieu(base.to), deg), centre = tourner([xb, za], -deg);
  // Les textes et le numéro du poomsae restent au poomsae. Le départ : bras gauche relâché devant, celui qui va revenir.
  const { txt: _t, verifie: _v, repere: _r, numeroKukkiwon: _n, numerosFftda: _f, ...geste } = base;
  const trajet = geste.trajet && { ...geste.trajet, ...(geste.trajet.detour ? { detour: tourner(geste.trajet.detour, deg) } : {}) };
  const mouvement = { ...geste, ...(trajet ? { trajet } : {}), ...technique.geste, id, technique: id, to: { ...tournerPose(base.to, deg, centre), ...technique.change } };
  return { depart: { ...tournerPose(avant, deg, centre), LH: RELACHE_L, RH: HIP_R }, mouvements: [mouvement] };
}

/** La chronologie d'une technique : un seul mouvement, son id est celui de la technique. */
export function chronologieDeTechnique(id) {
  const { depart, mouvements } = techniqueEnPoomsae(id);
  return construireSegments(mouvements, depart);
}
