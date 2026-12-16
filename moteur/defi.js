// Kihapp, moteur/defi.js (lot D1 des Défis)
// ====================================================================
// Module PUR : ni window, ni document, ni horloge, ni Math.random. Le hasard vient
// d'une graine (moteur/aleatoire.js), le temps est donné par l'appelant, en
// millisecondes (n'importe quelle origine, seules les différences comptent).
//
// Trois modes, tous en questions de mots à quatre choix (types V1 et V2) :
//   chrono      60 s, 10 points par juste, multiplicateur qui monte avec la suite de justes
//   sans-faute  5 s par question, la première faute ou le temps dépassé met fin à la partie
//   jour        20 questions fixées par la date, 10 points plus un bonus de rapidité
// Un défi ne touche jamais aux boîtes, ni à la série de jours : enregistrerBilan
// n'écrit que la clé `defis` de l'état.
//
// Règle du temps : la limite est comprise. Une réponse donnée pile à la limite
// compte, une milliseconde plus tard non (chrono : 60 000 ms, sans-faute : 5 000 ms).

import { creerAlea, entier, melanger } from "./aleatoire.js";
import { genererExercice } from "./exercices.js";
import { sommeFnv } from "./sauvegarde_code.js";
import { UNITES } from "../contenu/parcours.js";

export const MODES = ["chrono", "sans-faute", "jour"];

export const DUREE_CHRONO_MS = 60000;
export const DELAI_SANS_FAUTE_MS = 5000;
export const QUESTIONS_DU_JOUR = 20;
export const MOTS_MINIMUM = 4;

export const POINTS_PAR_JUSTE = 10;
// Le multiplicateur d'une réponse dépend de la suite de justes AVANT elle : la 4e juste
// de suite est la première à valoir x2. Du plus haut palier au plus bas.
export const PALIERS_MULTIPLICATEUR = [
  { suite: 10, multiplicateur: 4 },
  { suite: 6, multiplicateur: 3 },
  { suite: 3, multiplicateur: 2 },
];
export const BONUS_MAX = 10;
export const PAS_BONUS_MS = 500;
export const SCORE_MAX_JOUR = QUESTIONS_DU_JOUR * (POINTS_PAR_JUSTE + BONUS_MAX);

export const SEUILS_MEDAILLES = {
  chrono: { bronze: 150, argent: 300, or: 450 },
  "sans-faute": { bronze: 10, argent: 20, or: 35 },
  jour: { bronze: 200, argent: 300, or: 360 },
};

/** Les 7 unités de la grille du club (« Pour aller plus loin » est hors grille). */
export const UNITES_DE_LA_GRILLE = UNITES.filter((u) => !u.horsGrille).map((u) => u.id);

// ---- Sélection ---------------------------------------------------------------

// Une sélection est 'tout', un tableau d'ids d'unités (vide = tout), ou une clé déjà
// formée ('compter+salle', celle des records).
function idsDe(selection) {
  if (selection === "tout") return [];
  if (typeof selection === "string") return selection.split("+");
  return [...new Set(selection)];
}

/** 'tout' pour rien ou pour les 7 unités de la grille, sinon les ids triés joints par « + ». */
export function cleSelection(selection) {
  const ids = idsDe(selection).sort();
  const toutLaGrille = ids.length === UNITES_DE_LA_GRILLE.length && UNITES_DE_LA_GRILLE.every((id) => ids.includes(id));
  return ids.length === 0 || toutLaGrille ? "tout" : ids.join("+");
}

/** Les mots interrogeables des unités choisies ; 'tout' = les 7 unités de la grille. */
export function motsDe(selection, vocabulaire) {
  const cle = cleSelection(selection);
  const ids = cle === "tout" ? UNITES_DE_LA_GRILLE : cle.split("+");
  return vocabulaire.filter((e) => e.exercice && e.categorie !== "mouvement" && ids.includes(e.unite));
}

/** Vrai si la sélection donne au moins MOTS_MINIMUM mots (de quoi faire quatre choix). */
export function selectionJouable(selection, vocabulaire) {
  return motsDe(selection, vocabulaire).length >= MOTS_MINIMUM;
}

// ---- Série de questions ------------------------------------------------------

/** Le tirage du Défi du jour : un entier stable tiré de la date 'AAAA-MM-JJ'. */
export function graineDuJour(jour) {
  return parseInt(sommeFnv(jour), 16);
}

/**
 * De quoi tirer les questions d'une sélection. Les questions sont fabriquées dans
 * l'ordre et gardées : question(serie, n) rend toujours la même chose pour une même
 * graine et une même sélection, quel que soit l'ordre où on la demande.
 */
export function creerSerie({ selection, graine, vocabulaire }) {
  const mots = motsDe(selection, vocabulaire);
  if (mots.length < MOTS_MINIMUM) {
    throw new Error(`Sélection « ${cleSelection(selection)} » injouable : ${mots.length} mots, ${MOTS_MINIMUM} au minimum`);
  }
  return {
    cle: cleSelection(selection),
    mots,
    interrogeables: vocabulaire.filter((e) => e.exercice),
    alea: creerAlea(graine),
    paquet: [],
    dernier: null,
    questions: [],
  };
}

// Le mot suivant : le paquet mélangé se vide, puis est remélangé, sans jamais
// redonner le mot qu'on vient de donner.
function motSuivant(serie) {
  if (serie.paquet.length === 0) {
    serie.paquet = melanger(serie.mots, serie.alea);
    if (serie.paquet[0].id === serie.dernier) [serie.paquet[0], serie.paquet[1]] = [serie.paquet[1], serie.paquet[0]];
  }
  const mot = serie.paquet.shift();
  serie.dernier = mot.id;
  return mot;
}

/** La question n (0, 1, 2...) : { id, type, question, choix, bonne, audio }, type V1 ou V2. */
export function question(serie, n) {
  if (!Number.isInteger(n) || n < 0) throw new Error(`Numéro de question invalide : ${n}`);
  while (serie.questions.length <= n) {
    const mot = motSuivant(serie);
    const type = entier(serie.alea, 2) === 0 ? "V1" : "V2";
    serie.questions.push(genererExercice(mot, type, { elements: serie.interrogeables, alea: serie.alea }));
  }
  return serie.questions[n];
}

// ---- Points ------------------------------------------------------------------

/** Le multiplicateur du Chrono pour une réponse donnée après `suite` justes de suite. */
export function multiplicateur(suite) {
  return PALIERS_MULTIPLICATEUR.find((p) => suite >= p.suite)?.multiplicateur ?? 1;
}

/** Le bonus de rapidité du Défi du jour : 10 en dessous de 500 ms, un point de moins par demi-seconde, jamais négatif. */
export function bonusRapidite(ms) {
  return Math.max(0, BONUS_MAX - Math.floor(Math.max(0, ms) / PAS_BONUS_MS));
}

function points(partie, juste, t) {
  if (!juste) return 0;
  if (partie.mode === "chrono") return POINTS_PAR_JUSTE * multiplicateur(partie.suite);
  if (partie.mode === "sans-faute") return 1;
  return POINTS_PAR_JUSTE + bonusRapidite(t - partie.affiche);
}

// ---- Parties -----------------------------------------------------------------

function verifierTemps(t) {
  if (!Number.isFinite(t)) throw new Error(`Temps invalide : ${t}`);
}

// Une partie ne change jamais : chaque fonction en rend une nouvelle, figée.
const nouvelle = (partie, changements) => Object.freeze({ ...partie, ...changements });

/** Le mot est-il déjà dans la liste ? Rend la liste, complétée sans doublon. */
const avec = (ids, id) => (ids.includes(id) ? ids : [...ids, id]);

/**
 * Une partie neuve. Le Défi du jour est toujours sur 'tout' (l'appelant donne
 * graineDuJour(jour)). La première question est affichée à `debut`.
 */
export function partieNeuve({ mode, selection, graine, vocabulaire, debut }) {
  if (!MODES.includes(mode)) throw new Error(`Mode de défi inconnu : ${mode}`);
  verifierTemps(debut);
  const serie = creerSerie({ selection: mode === "jour" ? "tout" : selection, graine, vocabulaire });
  return Object.freeze({
    mode, serie, debut, affiche: debut, index: 0,
    score: 0, justes: 0, fautes: 0, suite: 0, meilleureSuite: 0, rates: Object.freeze([]), finie: false,
  });
}

/** La question à l'écran, ou null si la partie est finie. */
export function questionCourante(partie) {
  return partie.finie ? null : question(partie.serie, partie.index);
}

/** L'heure d'affichage de la question courante, quand elle diffère de la réponse précédente (pause de correction). */
export function afficher(partie, t) {
  verifierTemps(t);
  return nouvelle(partie, { affiche: t });
}

function delaiDepasse(partie, t) {
  if (partie.mode === "chrono") return t - partie.debut > DUREE_CHRONO_MS;
  if (partie.mode === "sans-faute") return t - partie.affiche > DELAI_SANS_FAUTE_MS;
  return false;
}

/**
 * Constate que le temps est écoulé : rend la partie terminée si c'est le cas, la
 * même sinon. En Sans-faute, la question restée sans réponse compte comme une faute.
 */
export function tempsEcoule(partie, t) {
  verifierTemps(t);
  if (partie.finie || !delaiDepasse(partie, t)) return partie;
  if (partie.mode !== "sans-faute") return nouvelle(partie, { finie: true });
  return nouvelle(partie, {
    finie: true,
    fautes: partie.fautes + 1,
    rates: Object.freeze(avec(partie.rates, questionCourante(partie).id)),
  });
}

/** La partie est-elle finie ? Sans `t`, seul l'état enregistré compte (pas le temps qui passe). */
export function estFinie(partie, t) {
  return partie.finie || (t !== undefined && tempsEcoule(partie, t).finie);
}

/**
 * Note la réponse `choix` (index de 0 à 3) donnée à l'instant `t`. Une réponse
 * donnée après la limite ne compte pas : la partie est rendue terminée.
 */
export function repondre(partie, choix, t) {
  verifierTemps(t);
  if (partie.finie) return partie;
  const q = questionCourante(partie);
  if (!Number.isInteger(choix) || choix < 0 || choix >= q.choix.length) {
    throw new Error(`Choix ${choix} hors limites pour la question ${partie.index}`);
  }
  const arret = tempsEcoule(partie, t);
  if (arret.finie) return arret;

  const juste = choix === q.bonne;
  const suite = juste ? partie.suite + 1 : 0;
  const index = partie.index + 1;
  return nouvelle(partie, {
    index,
    affiche: t,
    score: partie.score + points(partie, juste, t),
    justes: partie.justes + (juste ? 1 : 0),
    fautes: partie.fautes + (juste ? 0 : 1),
    suite,
    meilleureSuite: Math.max(partie.meilleureSuite, suite),
    rates: juste ? partie.rates : Object.freeze(avec(partie.rates, q.id)),
    finie: (partie.mode === "sans-faute" && !juste) || (partie.mode === "jour" && index === QUESTIONS_DU_JOUR),
  });
}

/** Ce que l'écran de fin affiche. `rates` : les ids des mots ratés, sans doublon. */
export function bilan(partie) {
  const { score, justes, fautes, meilleureSuite, rates } = partie;
  return { score, justes, fautes, meilleureSuite, rates: [...rates] };
}

// ---- Records et médailles ----------------------------------------------------

/**
 * Inscrit le score d'une partie finie dans l'état. Rend { etat, recordBattu, ancienRecord }.
 * Le record monte, jamais il ne baisse. Défi du jour : seule la première tentative
 * d'une date compte, la suivante rend l'état tel quel avec `dejaJoue: true`.
 * Seule la clé `defis` change : elements, jours et record gardent leur référence.
 */
export function enregistrerBilan(etat, { mode, selection, score, justes, jour }) {
  if (!MODES.includes(mode)) throw new Error(`Mode de défi inconnu : ${mode}`);
  if (!Number.isFinite(score) || score < 0) throw new Error(`Score invalide : ${score}`);
  const cle = mode === "jour" ? "tout" : cleSelection(selection);
  const ancienRecord = etat.defis.records[mode]?.[cle] ?? 0;

  if (mode === "jour" && etat.defis.jour?.le === jour) {
    return { etat, recordBattu: false, ancienRecord, dejaJoue: true };
  }
  const recordBattu = score > ancienRecord;
  const records = recordBattu
    ? { ...etat.defis.records, [mode]: { ...etat.defis.records[mode], [cle]: score } }
    : etat.defis.records;
  const tentative = mode === "jour" ? { le: jour, points: score, justes } : etat.defis.jour;
  return { etat: { ...etat, defis: { records, jour: tentative } }, recordBattu, ancienRecord };
}

/** 'bronze', 'argent', 'or' ou null pour ce score dans ce mode. */
export function medaille(mode, score) {
  const seuils = SEUILS_MEDAILLES[mode];
  if (!seuils) throw new Error(`Mode de défi inconnu : ${mode}`);
  return ["or", "argent", "bronze"].find((nom) => score >= seuils[nom]) ?? null;
}

/** La médaille du record de ce mode sur « Tout le programme » (les autres sélections n'en donnent pas). */
export function medailleDe(etat, mode) {
  const record = etat.defis.records[mode]?.tout;
  return record === undefined ? null : medaille(mode, record);
}
