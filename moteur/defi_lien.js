// Kihapp, moteur/defi_lien.js (lot D3 des Défis)
// ====================================================================
// Module PUR : fabriquer le lien d'un défi qu'on envoie à un camarade, et le relire à l'arrivée.
// Le lien est l'adresse de l'app suivie d'une ancre avec des paramètres :
//
//   <adresse de l'app>#defis?m=chrono&g=123456&s=compter+salle&p=340
//
//   m  le mode (chrono, sans-faute, jour)
//   g  la graine de la série, un entier de 0 à 2^32 - 1 (absente en jour : la date la fixe)
//   s  la clé de sélection, les ids d'unités triés joints par « + » (absente pour tout le programme et en jour)
//   p  le score à battre, un entier positif ou nul
//   j  en jour seulement, la date du défi 'AAAA-MM-JJ' (le lien du jour d'hier ne rejoue pas celui d'aujourd'hui)
//
// Un lien qui vient d'un message est une entrée douteuse : lireLien rend null pour tout ce qui n'est pas exactement
// cette forme, et ne lève jamais.

import { MODES, cleSelection, selectionJouable } from "./defi.js";

const GRAINE_MAX = 2 ** 32 - 1;
const ENTIER = /^\d+$/;

const grainePermise = (graine) => Number.isInteger(graine) && graine >= 0 && graine <= GRAINE_MAX;

// 'AAAA-MM-JJ' qui existe au calendrier (le 31 février ne passe pas : la date refabriquée ne serait pas la même).
function jourPermis(jour) {
  const morceaux = /^(\d{4})-(\d{2})-(\d{2})$/.exec(jour ?? "");
  if (!morceaux) return false;
  const date = new Date(Date.UTC(Number(morceaux[1]), Number(morceaux[2]) - 1, Number(morceaux[3])));
  return date.toISOString().slice(0, 10) === jour;
}

/**
 * Le lien d'un défi : `adresse` est celle de l'app (origine et chemin), `selection` une liste d'ids d'unités (vide = tout).
 * Échoue en se nommant si le mode, le score, la graine ou le jour ne conviennent pas : un lien qu'on ne saurait pas relire
 * ne doit pas partir.
 */
export function fabriquerLien(adresse, { mode, graine, selection = [], score, jour }) {
  if (!MODES.includes(mode)) throw new Error(`Mode de défi inconnu : ${mode}`);
  if (!Number.isSafeInteger(score) || score < 0) throw new Error(`Score invalide : ${score}`);
  const parties = [`m=${mode}`];
  if (mode === "jour") {
    if (!jourPermis(jour)) throw new Error(`Jour invalide : ${jour}`);
  } else {
    if (!grainePermise(graine)) throw new Error(`Graine invalide : ${graine}`);
    parties.push(`g=${graine}`);
    const cle = cleSelection(selection);
    if (cle !== "tout") parties.push(`s=${cle}`);
  }
  parties.push(`p=${score}`);
  if (mode === "jour") parties.push(`j=${jour}`);
  return `${adresse}#defis?${parties.join("&")}`;
}

// Les paramètres de l'ancre sous forme de table, ou null si elle n'est pas de la forme `defis?cle=valeur&...`
// (un paramètre répété, sans valeur ou avec deux « = » fait un lien invalide).
function lireParametres(ancre) {
  if (typeof ancre !== "string") return null;
  const [ecran, requete, ...reste] = ancre.replace(/^#/, "").split("?");
  if (ecran !== "defis" || requete === undefined || reste.length > 0) return null;
  const parametres = new Map();
  for (const morceau of requete.split("&")) {
    const [cle, valeur, ...extra] = morceau.split("=");
    if (valeur === undefined || extra.length > 0 || parametres.has(cle)) return null;
    try {
      parametres.set(cle, decodeURIComponent(valeur)); // un « + » écrit %2B par une messagerie redevient « + »
    } catch {
      return null; // un pourcentage mal formé
    }
  }
  return parametres;
}

/**
 * Relit une ancre (« #defis?m=... », avec ou sans le dièse). Rend { mode, graine, selection, score, jour }, ou null si le
 * lien est invalide : autre forme, mode inconnu, graine non entière ou hors de 0 à 2^32 - 1, unité inconnue, sélection
 * injouable, score non entier ou négatif, date mal formée. `graine` et `jour` valent null quand ils n'ont pas de sens
 * (jour, ou autre mode) ; `selection` est une liste d'ids (vide = tout le programme).
 * `unitesConnues` : les ids d'unités de l'app. `vocabulaire` : de quoi dire si la sélection se joue (4 mots au moins).
 */
export function lireLien(ancre, unitesConnues, vocabulaire) {
  const p = lireParametres(ancre);
  if (p === null) return null;
  const mode = p.get("m");
  if (!MODES.includes(mode)) return null;
  const score = p.get("p");
  if (!ENTIER.test(score ?? "") || !Number.isSafeInteger(Number(score))) return null;

  if (mode === "jour") {
    if (p.has("g") || p.has("s") || !jourPermis(p.get("j"))) return null;
    return { mode, graine: null, selection: [], score: Number(score), jour: p.get("j") };
  }
  if (p.has("j") || !ENTIER.test(p.get("g") ?? "") || !grainePermise(Number(p.get("g")))) return null;
  let selection = [];
  if (p.has("s")) {
    const ids = p.get("s").split(/[+ ]/);
    if (!Array.isArray(unitesConnues) || !ids.every((id) => unitesConnues.includes(id))) return null;
    const cle = cleSelection(ids);
    selection = cle === "tout" ? [] : cle.split("+");
  }
  if (!selectionJouable(selection, vocabulaire ?? [])) return null;
  return { mode, graine: Number(p.get("g")), selection, score: Number(score), jour: null };
}
