// Kihapp, moteur/examen_blanc.js (lot E1)
// ====================================================================
// Module PUR : ni window, ni document, ni localStorage, ni horloge, ni Math.random.
// Le hasard vient d'une graine (moteur/aleatoire.js), le jour est passé par l'appelant.
//
// L'examen blanc de lexique : 5 termes tirés parmi les mots de la grille du club,
// dits à voix haute, puis notés par l'élève lui-même : 2 (je savais), 1 (j'ai
// hésité), 0 (je ne savais pas), soit un total sur 10.
//
// Il touche aux boîtes des seuls mots DÉJÀ VUS (par noter, en mode oral). Un terme
// jamais vu n'est pas créé : ça ouvrirait son unité, ferait sauter l'étiquette
// « Nouveau » et le mettrait dans les points faibles, par un simple examen. Sa note
// reste dans l'historique `examens`. L'examen ne marque pas la série de jours
// (comme les Défis) : noterExamen ne touche ni `jours`, ni `record`, ni `defis`.
//
// Lot E2 : l'élève choisit sur quoi il s'examine. « Comme le jour J » tire dans les 28 mots du cadre Lexique de la feuille
// (motsDuLexique, depuis la v24 ; avant, les 45) ; « Sur ce que j'ai vu » tire parmi les mots de la grille déjà présents
// dans `etat.elements` (motsVus). tirerExamen reçoit l'une ou l'autre liste en `parmi`.
// Chaque entrée de l'historique porte `sur` ('vus' ou 'tout') pour que les deux séries de notes ne se mélangent pas. Les
// examens « tout » d'avant la v24, tirés sur 45 mots, restent tels quels : derniersExamens les trie à la lecture.

import { creerAlea, melanger } from "./aleatoire.js";
import { motsDe } from "./defi.js";
import { estUneNote, noter } from "./leitner.js";

export const NOMBRE_DE_TERMES = 5;
/** Combien de termes se disent du français vers le coréen ; les autres, du coréen vers le français. */
export const TERMES_FR_KO = 3;
/** Combien d'examens l'historique garde : le plus ancien sort au suivant. */
export const MAX_EXAMENS = 30;
/** Combien de notes passées la ligne « derniers examens » montre au plus. */
export const NOMBRE_DERNIERS = 5;
/** Les deux types d'examen : sur les mots déjà vus, ou comme le jour J (sur les 28 mots du Lexique). */
export const TYPES_D_EXAMEN = ["vus", "tout"];
/** Les unités que la feuille du club range dans son cadre « Lexique » : 10, 8, 7 et 3 mots, soit 28. */
const UNITES_DU_LEXIQUE = ["compter", "commandements", "salle", "corps"];

/** Les ids des mots de la grille déjà présents dans `etat.elements`, dans l'ordre de la grille. Lecture seule. */
export function motsVus(etat, vocabulaire) {
  return motsDe("tout", vocabulaire).map((mot) => mot.id).filter((id) => Object.hasOwn(etat.elements, id));
}

/** Les ids des mots de « Comme le jour J » : ceux des unités du cadre Lexique, dans l'ordre de la grille. */
export function motsDuLexique(vocabulaire) {
  return UNITES_DU_LEXIQUE.flatMap((unite) => motsDe(unite, vocabulaire)).map((mot) => mot.id);
}

/**
 * Tire un examen : un tableau de NOMBRE_DE_TERMES termes d'ids distincts, de forme
 * { id, sens, question, reponse, hangeul }.
 *   sens 'fr-ko' : question = le français, reponse = la graphie de la grille ;
 *   sens 'ko-fr' : question = la graphie, reponse = le français ;
 *   hangeul : celui du mot (il accompagne la graphie, côté question ou côté réponse).
 * Même graine, même examen. TERMES_FR_KO termes en fr-ko, l'ordre des sens mélangé.
 * `parmi` (facultatif) : une liste d'ids ; les termes sortent alors de son intersection avec les 45 de la grille (un id hors
 * grille ou un doublon n'y change rien). Moins de NOMBRE_DE_TERMES mots dans l'intersection : lève. Sans `parmi`, les 45.
 */
export function tirerExamen({ graine, vocabulaire, parmi }) {
  if (parmi !== undefined && !Array.isArray(parmi)) throw new Error("parmi doit être une liste d'ids");
  const grille = motsDe("tout", vocabulaire);
  const permis = parmi === undefined ? grille : grille.filter((mot) => parmi.includes(mot.id));
  if (permis.length < NOMBRE_DE_TERMES) throw new Error(`Il faut au moins ${NOMBRE_DE_TERMES} mots de la grille pour tirer un examen, il y en a ${permis.length}`);
  const alea = creerAlea(graine);
  const mots = melanger(permis, alea).slice(0, NOMBRE_DE_TERMES);
  const sens = melanger(
    Array.from({ length: NOMBRE_DE_TERMES }, (_, i) => (i < TERMES_FR_KO ? "fr-ko" : "ko-fr")),
    alea,
  );
  return mots.map((mot, i) => ({
    id: mot.id,
    sens: sens[i],
    question: sens[i] === "fr-ko" ? mot.fr : mot.fftda,
    reponse: sens[i] === "fr-ko" ? mot.fftda : mot.fr,
    hangeul: mot.hangeul,
  }));
}

/**
 * Note un examen (le tableau rendu par tirerExamen) avec une note par terme, dans
 * l'ordre. Rend { etat, total } : un NOUVEL état (l'ancien reste intact) et la
 * note sur 10. Lève, sans rien changer, si les notes ne sont pas NOMBRE_DE_TERMES
 * valeurs de 0 à 2, ou si `sur` n'est pas 'vus' ou 'tout' (absent : 'tout').
 */
export function noterExamen(etat, termes, notes, jour, sur = "tout") {
  if (!Array.isArray(notes) || notes.length !== termes.length || !notes.every(estUneNote)) {
    throw new Error(`Il faut ${termes.length} notes, chacune de 0 à 2`);
  }
  if (!TYPES_D_EXAMEN.includes(sur)) throw new Error(`Type d'examen inconnu : ${sur}`);
  let suivant = etat;
  termes.forEach((terme, i) => {
    if (Object.hasOwn(etat.elements, terme.id)) suivant = noter(suivant, terme.id, notes[i], jour, { oral: true });
  });
  const examen = { le: jour, mots: termes.map((t) => t.id), notes: [...notes], sur };
  const examens = [...(etat.examens ?? []), examen].slice(-MAX_EXAMENS);
  return { etat: { ...suivant, examens }, total: notes.reduce((somme, n) => somme + n, 0) };
}

/**
 * Les notes sur 10 des derniers examens d'une série, dans l'ordre du temps, NOMBRE_DERNIERS au plus. Trois séries :
 *   'vus'   « Sur ce que j'ai vu » ;
 *   'tout'  « Comme le jour J » : cinq mots, tous parmi les 28 du Lexique (un ancien tirage sur 45 tombé dedans en est) ;
 *   'avant' les autres examens « tout », tirés sur 45 mots avant la v24.
 * Une entrée sans `sur` compte comme « tout ». Le tri se fait sur `mots`, déjà enregistré : rien n'est récrit.
 */
export function derniersExamens(etat, serie, vocabulaire) {
  const lexique = new Set(motsDuLexique(vocabulaire));
  const serieDe = ({ sur = "tout", mots }) => {
    if (sur !== "tout") return sur;
    return mots?.length === NOMBRE_DE_TERMES && mots.every((id) => lexique.has(id)) ? "tout" : "avant";
  };
  return (etat.examens ?? [])
    .filter((examen) => serieDe(examen) === serie)
    .map((examen) => examen.notes.reduce((somme, n) => somme + n, 0))
    .slice(-NOMBRE_DERNIERS);
}
