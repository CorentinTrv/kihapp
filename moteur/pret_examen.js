// Kihapp, moteur/pret_examen.js (lot P1, v14)
// ====================================================================
// Module PUR : ni window, ni document, ni localStorage, ni horloge, ni Math.random.
// Le jour et la date du passage viennent de l'appelant.
//
// Le tableau « prêt pour l'examen » : sur les 45 mots de la grille du club (motsDe('tout'),
// la même source que l'examen blanc), dans quel état est chaque mot ? Cinq états, lus
// UNIQUEMENT sur etat.elements[id] (jamais sur l'historique des examens blancs : un mot dit
// juste à l'examen sans avoir été vu en leçon reste « pas encore vu »). Les mots hors grille
// et les mouvements du poomsae ne comptent pas, même vus.
//
// Dans cet ordre, le premier qui convient :
//   pas-vu     le mot n'est pas dans etat.elements
//   hesite     o vaut 1
//   rate       la boîte est 1 : la dernière réponse était fausse (« Ratés, à revoir »)
//   sans-aide  o vaut 2 (dernière restitution orale sans aide)
//   reconnu    tout le reste : pas de o, ou o à 0, au-dessus de la boîte 1
//
// Pourquoi la boîte 1 passe avant o 2 : noter 2 fait toujours monter la boîte. La seule façon de
// revenir en boîte 1 est un échec, et un échec en choix multiples garde o. Sans cet ordre, un mot
// dit juste à l'oral puis raté en choix multiples resterait « dit sans aide ».

import { ecartJours } from "./dates.js";
import { motsDe } from "./defi.js";

/** Les cinq états, dans l'ordre où le tableau les range. */
export const ETATS_DU_MOT = ["sans-aide", "hesite", "rate", "reconnu", "pas-vu"];

/** L'état d'un mot d'après son entrée de etat.elements (undefined si jamais vu). */
export function etatDuMot(entree) {
  if (!entree) return "pas-vu";
  if (entree.o === 1) return "hesite";
  if (entree.b === 1) return "rate";
  if (entree.o === 2) return "sans-aide";
  return "reconnu";
}

/**
 * Le tableau des 45 mots : { total, comptes, mots }. `mots` suit l'ordre de la grille, une
 * entrée { id, etat } par mot. Lecture seule : l'état reçu n'est jamais modifié.
 */
export function tableauPret(etat, vocabulaire) {
  const grille = motsDe("tout", vocabulaire);
  const comptes = Object.fromEntries(ETATS_DU_MOT.map((e) => [e, 0]));
  const mots = grille.map(({ id }) => {
    const entree = Object.hasOwn(etat.elements, id) ? etat.elements[id] : undefined;
    const e = etatDuMot(entree);
    comptes[e] += 1;
    return { id, etat: e };
  });
  return { total: grille.length, comptes, mots };
}

/** Nombre de jours entiers du jour donné à la date du passage (négatif une fois passée). */
export function joursAvantPassage(jour, date) {
  return ecartJours(jour, date);
}

/** La ligne du compte à rebours, ou null une fois le passage derrière nous. */
export function texteCompteARebours(jour, date) {
  const n = joursAvantPassage(jour, date);
  if (n < 0) return null;
  if (n === 0) return "Passage ceinture jaune aujourd'hui";
  if (n === 1) return "Passage ceinture jaune demain";
  return `Passage ceinture jaune dans ${n} jours`;
}

/** La phrase de la barre : « 14 mots sur 45 dits sans aide » (« 1 mot ... dit », « 0 mot ... dit »). */
export function texteBarre(comptes, total) {
  const n = comptes["sans-aide"];
  const pluriel = n > 1;
  return `${n} ${pluriel ? "mots" : "mot"} sur ${total} ${pluriel ? "dits" : "dit"} sans aide`;
}
