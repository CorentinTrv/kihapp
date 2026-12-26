// Kihapp, app/personnage/paumes.js
// Ce que le bonhomme en bâtons ne montrait pas : où regarde la paume. Un vecteur par pose de poing, pour
// la main GAUCHE, dans le repère du corps (x droite, y haut, z devant) ; la droite est le miroir.
//
// L'astuce : on fabrique une seconde chronologie où les poses de poing sont remplacées par leurs paumes,
// et on la lit avec frameAt au même instant. Les durées viennent des pieds et des angles, donc les deux
// restent calées. Le moteur validé n'est pas touché.
//
// source : 'K' (film ou texte du Kukkiwon), 'WTF' (guide de World Taekwondo), 'FFTDA', 'V1' (notre relevé sur
// vidéo), quand une source du dossier la tranche (faits établis B10 à B12) ; 'ouvert' quand rien ne la tranche :
// le vecteur reste tel quel, à revoir sur une meilleure source. Il n'y a plus de paume seulement déduite.

import { construireSegments } from '../animation/chronologie.js';
import { clamp, smooth } from '../animation/geometrie.js';
import * as P from '../animation/poses.js';

const g = (pose, paume, source, dit) => ({ pose, paume, source, dit });
export const PAUMES = [
  g(P.HIP_L, [0.3, 0.95, 0], 'K', 'dos de la main vers le bas, à la hanche'),
  g(P.mir(P.PUNCH_R), [0.3, -0.95, 0], 'WTF', 'paume vers le bas, poignet droit'),
  g(P.mir(P.EULGOUL_POING_R), [0.3, -0.95, 0], 'WTF', 'coup de poing haut : la même paume que le moyen'),
  g(P.mir(P.ALE_POING_R), [0.3, -0.95, 0], 'WTF', 'coup de poing bas : la même paume que le moyen'),
  g(P.RELACHE_L, [0.3, -0.95, 0], 'FFTDA', 'bras relâché, paume face au sol'),
  g(P.JUN_L, [0.15, 0, -1], 'K', 'poings sous la ceinture, paumes vers soi'),
  g(P.PREP_LOW_L, [0.1, 0.1, -1], 'V1', "poing à l'épaule opposée, paume vers soi"),
  g(P.mir(P.REACH_R_FOR_L), [0.1, -0.95, -0.3], 'WTF', 'bras tendu en travers, paume vers le bas'),
  g(P.LOW_L, [0.1, -0.6, -0.8], 'V1', 'le bord extérieur du poignet bloque, paume vers la cuisse'),
  g(P.LOW_L_KUBI, [0.1, -0.6, -0.8], 'V1', 'le même blocage en Ap Koubi'),
  g(P.AN_PREP_L, [-0.35, 0, 0.95], 'K', "poing levé sur le côté, paume vers l'extérieur"),
  g(P.mir(P.AN_TENDU_R), [0.3, -0.95, 0], 'K', 'bras tendu devant, paume vers le bas'),
  g(P.AN_L, [0.1, 0, -1], 'WTF', 'le bord extérieur du poignet arrive au centre, paume vers soi'),
  g(P.EULGOUL_DESSOUS_L, [0.1, 0.35, -0.95], 'ouvert', 'bras du dessous, paume vers soi : le texte (WTF p. 17) la veut vers le haut, le film montre la nôtre'),
  g(P.mir(P.EULGOUL_DESSUS_R), [0.1, -0.95, -0.3], 'WTF', 'bras du dessus, paume vers le bas'),
  g(P.EULGOUL_L, [0, 0.15, 1], 'K', "bord extérieur vers le haut, paume vers l'avant"),
  g(P.POITRINE_L, [1, 0, -0.2], 'ouvert', 'poings devant la poitrine, paumes face à face : illisible sur la vidéo, gardée'),
  // Tchaliot : « Les poings sont fermés (non serrés) avec un léger contact entre les pouces et les cuisses » (fiche FFTDA de Taegueug Il
  // Jang, ligne « Tchaliot Seugui Kyongnye » ; vu sur les films Pyeongwon 55,3 s et Taegeuk 3 à 74,1 s ; faits établis, C10).
  g(P.COTE_L, [1, 0, 0], 'FFTDA', 'garde à vous, poing fermé au bord de la cuisse, paume vers la cuisse'),
  // La garde : deux poings à des endroits différents, donc deux lignes. Les paumes de ses images fixes, celles des poings devant la poitrine.
  g(P.GARDE_L, [1, 0, -0.2], 'ouvert', 'poing avant de la garde, paumes face à face : aucune source, à valider par le professeur'),
  g(P.mir(P.GARDE_R), [1, 0, -0.2], 'ouvert', 'poing arrière de la garde, paumes face à face : aucune source, à valider par le professeur'),
  g(P.GARDE_TCHAGUI_APPUI_L, [1, 0, -0.2], 'ouvert', 'la garde des 14 et 16, poing du côté de la jambe d\'appui : la même paume'),
  g(P.mir(P.GARDE_TCHAGUI_FRAPPE_R), [1, 0, -0.2], 'ouvert', 'la garde des 14 et 16, poing du côté qui frappe : la même paume'),
];

const pres = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-6;
export function paumeDe(pose, cote) {
  const v = cote === 'L' ? pose : P.mir(pose), t = PAUMES.find((x) => pres(x.pose, v));
  if (!t) throw new Error(`paumeDe : aucune paume pour la pose [${pose}] (${cote})`);
  return cote === 'L' ? t.paume : P.mir(t.paume);
}
const mains = (o) => ({ ...o, LH: paumeDe(o.LH, 'L'), RH: paumeDe(o.RH, 'R') });

// La paume du coup de poing ne tourne que dans le dernier quart de la frappe : avant, elle garde celle de l'armé.
const tourne = (lt) => smooth(clamp((lt - 0.75) / 0.25, 0, 1));
const courbe = (m) => (m.technique?.endsWith('jileugui') ? { [m.cote === 'gauche' ? 'LH' : 'RH']: tourne } : undefined);

// Aux blocages intérieur et haut, la paume part et arrive presque à l'opposé. La moyenne des deux directions passe par zéro,
// et la main se retournait d'un coup (175 degrés en une image). Pendant la frappe, c'est donc la torsion de l'avant-bras
// qui passe de l'une à l'autre : supination en degrés à la préparation, puis à la tenue (celles que donnent les
// directions ci-dessus, vérifiées par passages_test.js).
// Rendu : [supination, part], part à 0 aux deux bouts, où la direction de la pose reprend la main sans écart.
export const TORSIONS = { 'montong-an-maki': [30, 61], 'eulgoul-maki': [22, -58] };
const torsion = (m) => {
  const v = TORSIONS[m.technique]; if (!v) return undefined;
  const k = (a, b, lt) => smooth(clamp((lt - a) / (b - a), 0, 1));
  return { [m.cote === 'gauche' ? 'L' : 'R']: (lt) => [v[0] + (v[1] - v[0]) * k(0.5, 1, lt), Math.min(k(0, 0.15, lt), 1 - k(0.94, 1, lt))] };
};

export function chronologieDesPaumes(poomsae) {
  const f = (m) => ({ ...m, arc: undefined, courbe: courbe(m), torsion: torsion(m), prep: mains(m.prep), to: mains(m.to), ...(m.kick ? { kick: { ...m.kick, devant: undefined, bras: mains(m.kick.bras) } } : {}) });
  return construireSegments(poomsae.mouvements.map(f), mains(poomsae.depart), poomsae.arrivee && f(poomsae.arrivee));
}
