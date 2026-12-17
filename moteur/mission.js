// Kihapp, moteur/mission.js (lot M1, v14)
// ====================================================================
// Module PUR : ni window, ni document, ni localStorage, ni horloge, ni Math.random.
// Le jour et la date du passage viennent de l'appelant.
//
// La mission du jour : 2 ou 3 cases, composées UNE fois par jour depuis l'état et gardées dans
// etat.mission (un champ de tête, sans schéma neuf). La composition est figée pour la journée ;
// la coche de chaque case est, elle, RECALCULÉE depuis l'état à chaque affichage (suivreMission),
// jamais stockée : elle dit ce que l'état prouve.
//
//   etat.mission = { le: 'AAAA-MM-JJ', cases: [ { type, ... }, ... ] }
//
// Les quatre sortes de cases, dans l'ordre de priorité :
//   reviser   { type, mots }          les éléments (mots et gestes) vus, dus et pas encore touchés ce jour,
//                                     dans l'ordre de la leçon de révision, 15 au plus (le plafond d'une leçon)
//   nouveaux  { type, unite, mots }   la première unité de la grille accessible qui a des nouveautés, et les
//                                     NOUVEAUX_MAX premiers jamais vus que la leçon d'unité présentera
//   examen    { type }                un examen blanc (au moins 5 mots de la grille vus, pas d'examen récent)
//   voix      { type, mots }          3 mots de la grille en boîte 3 ou plus, jamais dits (pas de `o`), pas dus
// On garde les 3 premières. S'il en reste moins de 2 et que l'examen n'y est pas, on l'ajoute (dès 5 mots vus).
// Une case « mots » porte des ids de ELEMENTS ; ce sont exactement ceux que la leçon lancée traitera
// (dusDuJour et premiersNouveaux viennent du compositeur de leçons, qui s'en sert aussi).

import { ecartJours } from "./dates.js";
import { motsDe } from "./defi.js";
import { NOMBRE_DE_TERMES, motsVus } from "./examen_blanc.js";
import { MAX, dusDuJour, premiersNouveaux } from "./lecon_composer.js";
import { estDu } from "./leitner.js";
import { etatUnites } from "./parcours_logique.js";

export const MAX_CASES = 3;
export const MIN_CASES = 2;
/** Combien de mots la case « À voix haute » fait dire. */
export const VOIX_PAR_JOUR = 3;
/** Jours entre deux examens blancs proposés. */
export const EXAMEN_TOUS_LES = 3;
/** À partir de ce nombre de jours avant le passage (inclus), un examen blanc est proposé chaque jour. */
export const EXAMEN_CHAQUE_JOUR_DES = 7;
/** Les types de cases, dans l'ordre de priorité (et d'affichage). */
export const TYPES_DE_CASE = ["reviser", "nouveaux", "examen", "voix"];

// Depuis la boîte 3, un mot reçoit un exercice oral (typePour) : la case « À voix haute » ne vise qu'eux.
const BOITE_ORALE = 3;
const FORME_JOUR = /^\d{4}-\d{2}-\d{2}$/;

// ---------------------------------------------------------------- composition

function caseReviser(etat, jour, elements) {
  const mots = dusDuJour(elements, etat, jour)
    .filter((e) => etat.elements[e.id].d < jour)
    .slice(0, MAX)
    .map((e) => e.id);
  return mots.length > 0 ? { type: "reviser", mots } : null;
}

function caseNouveaux(etat, elements, unites) {
  for (const ligne of etatUnites(etat, elements, unites)) {
    if (ligne.horsGrille || !ligne.accessible) continue;
    const mots = premiersNouveaux(elements, etat, ligne.id).map((e) => e.id);
    if (mots.length > 0) return { type: "nouveaux", unite: ligne.id, mots };
  }
  return null;
}

function caseVoix(etat, jour, vocabulaire) {
  const mots = motsDe("tout", vocabulaire)
    .map((m) => m.id)
    .filter((id) => {
      const el = etat.elements[id];
      return el !== undefined && el.b >= BOITE_ORALE && el.o === undefined && !estDu(el, jour);
    })
    .slice(0, VOIX_PAR_JOUR);
  return mots.length > 0 ? { type: "voix", mots } : null;
}

/** Le jour du dernier examen blanc de l'historique, ou null. */
function dernierExamen(etat) {
  return (etat.examens ?? []).reduce((plus, x) => (typeof x?.le === "string" && (plus === null || x.le > plus) ? x.le : plus), null);
}

/** Vrai si l'intervalle depuis le dernier examen est écoulé (chaque jour dans les derniers jours avant le passage). */
function examenAttendu(etat, jour, datePassage) {
  const dernier = dernierExamen(etat);
  if (dernier === null) return true;
  const avantPassage = ecartJours(jour, datePassage);
  const delai = avantPassage >= 0 && avantPassage <= EXAMEN_CHAQUE_JOUR_DES ? 1 : EXAMEN_TOUS_LES;
  return ecartJours(dernier, jour) >= delai;
}

/**
 * Compose la mission du jour : { le, cases }, 1 à 3 cases (2 ou 3 sauf en tout début, ou un seul « Découvrir »). `elements` :
 * ELEMENTS (mots et gestes), `vocabulaire` : le VOCABULAIRE (la grille), `unites` : UNITES, `datePassage` : 'AAAA-MM-JJ'.
 * Lecture seule : l'état reçu n'est jamais modifié.
 */
export function composerMission({ etat, jour, elements, vocabulaire, unites, datePassage }) {
  const peutExaminer = motsVus(etat, vocabulaire).length >= NOMBRE_DE_TERMES;
  const candidates = [
    caseReviser(etat, jour, elements),
    caseNouveaux(etat, elements, unites),
    peutExaminer && examenAttendu(etat, jour, datePassage) ? { type: "examen" } : null,
    caseVoix(etat, jour, vocabulaire),
  ].filter((c) => c !== null);

  let cases = candidates.slice(0, MAX_CASES);
  if (cases.length < MIN_CASES && peutExaminer && !cases.some((c) => c.type === "examen")) {
    const parType = new Map([...cases, { type: "examen" }].map((c) => [c.type, c]));
    cases = TYPES_DE_CASE.filter((t) => parType.has(t)).map((t) => parType.get(t));
  }
  return { le: jour, cases };
}

// ---------------------------------------------------------------- garde de la journée

const estUneListeDIds = (mots, connus) => Array.isArray(mots) && mots.length > 0 && mots.every((id) => connus.has(id));

function caseValide(c, connus, unites) {
  if (c === null || typeof c !== "object" || !TYPES_DE_CASE.includes(c.type)) return false;
  if (c.type === "examen") return true;
  if (c.type === "nouveaux" && !unites.some((u) => u.id === c.unite)) return false;
  return estUneListeDIds(c.mots, connus);
}

/** Vrai si la mission stockée a la forme que composerMission rend (un jour, 0 à 3 cases connues, un type une seule fois). */
function missionValide(m, elements, unites) {
  if (m === null || typeof m !== "object" || typeof m.le !== "string" || !FORME_JOUR.test(m.le)) return false;
  if (!Array.isArray(m.cases) || m.cases.length > MAX_CASES) return false;
  const connus = new Set(elements.map((e) => e.id));
  const typesVus = new Set(m.cases.map((c) => c?.type));
  return typesVus.size === m.cases.length && m.cases.every((c) => caseValide(c, connus, unites));
}

/**
 * Garde la mission stable dans la journée. Rend { etat, ecrire } : l'état tel quel et `ecrire: false` si etat.mission est celle
 * de `jour` et de forme valide (même si l'état a bougé depuis : la composition est figée) ; sinon un NOUVEL état, avec la mission
 * composée à la place (celle de la veille n'est pas reportée) et `ecrire: true`. Seul `mission` change.
 * `contexte` : { elements, vocabulaire, unites, datePassage }.
 */
export function avecMissionDuJour(etat, jour, contexte) {
  if (etat.mission?.le === jour && missionValide(etat.mission, contexte.elements, contexte.unites)) return { etat, ecrire: false };
  return { etat: { ...etat, mission: composerMission({ etat, jour, ...contexte }) }, ecrire: true };
}

// ---------------------------------------------------------------- la coche

/** Combien d'éléments de la case sont faits, sur combien. */
function avancement(c, etat, le) {
  switch (c.type) {
    case "reviser": // touché ce jour ou plus tard : un échec compte, le mot a été revu
      return { faits: c.mots.filter((id) => etat.elements[id]?.d >= le).length, total: c.mots.length };
    case "nouveaux": // le mot existe désormais dans l'état
      return { faits: c.mots.filter((id) => etat.elements[id] !== undefined).length, total: c.mots.length };
    case "voix": // seul un oral écrit `o` (il était absent à la composition)
      return { faits: c.mots.filter((id) => etat.elements[id]?.o !== undefined).length, total: c.mots.length };
    case "examen":
      return { faits: (etat.examens ?? []).some((x) => x?.le === le) ? 1 : 0, total: 1 };
    default:
      throw new Error(`Type de case inconnu : ${c.type}`);
  }
}

/**
 * Ce que l'état prouve de la mission : { cases: [{ ...case, faite, faits, total }], remplie }. Recalculé à chaque appel,
 * jamais stocké. Une mission sans case n'est pas « remplie ». Lecture seule.
 */
export function suivreMission(etat, mission) {
  const cases = mission.cases.map((c) => {
    const { faits, total } = avancement(c, etat, mission.le);
    return { ...c, faite: faits === total, faits, total };
  });
  return { cases, remplie: cases.length > 0 && cases.every((c) => c.faite) };
}

/**
 * Les ids d'une case « À voix haute » pas encore dits (sans `o`) : ce que la leçon ciblée doit encore faire dire quand la
 * case est à moitié faite. Pour les autres types : liste vide (leur lancement ne dépend pas d'une liste d'ids).
 */
export function idsRestants(c, etat) {
  if (c.type !== "voix") return [];
  return c.mots.filter((id) => etat.elements[id]?.o === undefined);
}

// ---------------------------------------------------------------- les textes

/** Le texte d'une case. `titreUnite` : le titre de l'unité d'une case « Découvrir » (UNITES), à fournir par l'appelant. */
export function texteCase(c, titreUnite) {
  switch (c.type) {
    case "reviser":
      return `Réviser : ${c.mots.length} à revoir`;
    case "nouveaux":
      return `Découvrir : ${titreUnite ?? "de nouveaux mots"}`;
    case "examen":
      return "Un examen blanc";
    case "voix":
      return `Dire ${c.mots.length} ${c.mots.length > 1 ? "mots" : "mot"} à voix haute`;
    default:
      throw new Error(`Type de case inconnu : ${c.type}`);
  }
}
