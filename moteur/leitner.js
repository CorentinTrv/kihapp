// Kihapp, moteur/leitner.js (lot K3)
// ====================================================================
// Module PUR : ni window, ni document, ni horloge. Le jour ('AAAA-MM-JJ') est
// toujours passé par l'appelant.
//
// Cinq boîtes. Plus l'élève connaît un élément, plus la boîte est haute et plus
// la revue est lointaine. Un faux renvoie en boîte 1.
//
// La règle « la première réponse de la leçon décide » (et le rattrapage sans
// second mouvement de boîte) vit dans la leçon (lot K4) : ici, repondre()
// applique toujours la réponse qu'on lui donne.
//
// Lot E1 : noter() applique une note en trois niveaux (2 je savais, 1 j'ai hésité,
// 0 je ne savais pas) et peut garder la dernière note orale `o`. repondre() en est
// le cas à deux niveaux (juste = 2, faux = 0).

import { ajouterJours } from "./dates.js";

/** Jours avant la revue, selon la boîte. Un seul endroit. */
export const INTERVALLES = { 1: 0, 2: 1, 3: 3, 4: 7, 5: 21 };

const BOITE_MAX = 5;

/** Vrai pour une note valide : 2 (je savais), 1 (j'ai hésité) ou 0 (je ne savais pas). */
export function estUneNote(note) {
  return note === 0 || note === 1 || note === 2;
}

/**
 * Applique une note et rend un NOUVEL état (l'ancien reste intact). Lève, sans rien
 * changer, si la note n'est pas 0, 1 ou 2.
 * Élément de forme { b, p, v, e, d } et, si le mot a déjà été dit à voix haute, o :
 * boîte, prochaine revue, vues, échecs, dernier jour, dernière note orale. Un élément
 * absent naît en boîte 1 avant la note.
 *   2 : boîte + 1 (5 au plus), revue selon la nouvelle boîte ;
 *   1 : même boîte, revue le lendemain, quelle que soit la boîte (ce n'est pas un échec : e inchangé) ;
 *   0 : boîte 1, revue le jour même, un échec de plus.
 * Toujours : une vue de plus, dernier jour = aujourd'hui. `oral` : o prend la note ;
 * sinon un o existant est gardé tel quel (une réponse en choix multiples ne l'efface pas).
 */
export function noter(etat, id, note, aujourdhui, { oral = false } = {}) {
  if (!estUneNote(note)) throw new Error(`Note inconnue : ${note} (attendu 0, 1 ou 2)`);
  const avant = etat.elements[id] ?? { b: 1, p: aujourdhui, v: 0, e: 0, d: aujourdhui };
  const b = note === 2 ? Math.min(avant.b + 1, BOITE_MAX) : note === 1 ? avant.b : 1;
  const apres = {
    ...avant,
    b,
    p: ajouterJours(aujourdhui, note === 1 ? 1 : INTERVALLES[b]),
    v: avant.v + 1,
    e: avant.e + (note === 0 ? 1 : 0),
    d: aujourdhui,
  };
  if (oral) apres.o = note;
  return { ...etat, elements: { ...etat.elements, [id]: apres } };
}

/** Applique une réponse juste ou fausse : noter 2 ou noter 0. Rend un NOUVEL état. */
export function repondre(etat, id, juste, aujourdhui) {
  return noter(etat, id, juste ? 2 : 0, aujourdhui);
}

/** Vrai si l'élément est à revoir ce jour (les chaînes 'AAAA-MM-JJ' se comparent telles quelles). */
export function estDu(element, aujourdhui) {
  return element.p <= aujourdhui;
}
