// Kihapp, moteur/lecon_composer.js (lot K4)
// ====================================================================
// Module PUR : ni window, ni document, ni horloge, ni Math.random. Le jour et le
// hasard (à graine) sont passés par l'appelant : même graine, même leçon.
//
// Une leçon, dans l'ordre du plan :
//   1. les DUS (vus, revue arrivée), boîte croissante, puis date, puis id ;
//   2. en mode « unite », AU PLUS 4 nouveaux, dans l'ordre du contenu ;
//   3. s'il manque des exercices pour atteindre 10, le COMPLÉMENT : les vus non
//      dus de plus basse boîte (réviser n'est jamais limité) ;
//   4. un exercice par élément ; puis un second, d'un autre type, pour les
//      nouveaux et la boîte 1 ; puis un troisième s'il manque encore des
//      exercices pour atteindre 10. Jamais plus de 15 au départ. Quand les types
//      possibles sont épuisés (un mot n'a que V1 et V2, le son n'y change rien), la
//      leçon reste courte (court: true) au lieu de répéter à l'infini.
//   Un mot en boîte 3 ou plus a un seul exercice, oral (O1 ou O2, lot O1). Les tours
//   2 et 3 ne donnent jamais d'oral : pour un mot ils jouent la boîte 2 au plus (choix multiples).
//
// Mode « ciblee » (lot M1, v14) : la leçon porte sur les ids donnés, ni plus ni moins (c'est la branche
// des points faibles SANS le complément à 10) ; la case « À voix haute » de la mission du jour s'en sert.
//
// dusDuJour et premiersNouveaux sont exportés pour que la mission du jour (moteur/mission.js) retienne
// EXACTEMENT les ids que la leçon lancée traitera : une seule source pour « dû » et « nouveau ».

import { melanger } from "./aleatoire.js";
import { genererExercice, typePour } from "./exercices.js";
import { estDu } from "./leitner.js";
import { ELEMENTS } from "../contenu/elements.js";

const MIN = 10;
/** Le plafond d'une leçon au départ (la case « Réviser » de la mission ne retient jamais plus d'ids). */
export const MAX = 15;
/** Combien de nouveaux au plus une leçon d'unité présente. */
export const NOUVEAUX_MAX = 4;
const MODES = ["unite", "revision", "points-faibles", "ciblee"];
// Les modes dont la liste d'éléments reçue est une liste d'ids (et non le vocabulaire).
const MODES_SUR_IDS = ["points-faibles", "ciblee"];

const comparer = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// Le tri des éléments vus : boîte croissante, puis prochaine revue, puis id.
const parBoiteDe = (etat) => (a, b) => {
  const ea = etat.elements[a.id];
  const eb = etat.elements[b.id];
  return ea.b - eb.b || comparer(ea.p, eb.p) || comparer(a.id, b.id);
};

/**
 * Les éléments interrogeables vus et dus ce jour (revue arrivée), triés boîte, date, id. `elements` : un vocabulaire (ou
 * déjà un cadre d'unité). Lecture seule.
 */
export function dusDuJour(elements, etat, jour) {
  return elements
    .filter((e) => e.exercice && etat.elements[e.id] !== undefined && estDu(etat.elements[e.id], jour))
    .sort(parBoiteDe(etat));
}

/** Les NOUVEAUX_MAX premiers éléments interrogeables de l'unité jamais vus, dans l'ordre du contenu. Lecture seule. */
export function premiersNouveaux(elements, etat, unite) {
  return elements.filter((e) => e.exercice && e.unite === unite && etat.elements[e.id] === undefined).slice(0, NOUVEAUX_MAX);
}

/**
 * Compose une leçon. `elements` : le vocabulaire (en mode « points-faibles », la
 * liste des ids à retravailler, dans l'ordre voulu ; les éléments sont alors
 * ELEMENTS : le vocabulaire et les mouvements des poomsae). `etat` n'est jamais modifié.
 * `audioDisponible` vaut faux par défaut : sans le dire, pas de bouton d'écoute.
 * Rend { mode, unite, aujourdhui, etat, exercices, rattrapages, decides, court }
 * que noterReponse (exercices.js) fait vivre.
 */
export function composerLecon({
  elements,
  etat,
  aujourdhui,
  alea,
  mode,
  unite = null,
  audioDisponible = false,
}) {
  if (!MODES.includes(mode)) throw new Error(`Mode de leçon inconnu : ${mode}`);
  if (mode === "unite" && unite === null) throw new Error("Le mode unité demande une unité");

  const surIds = MODES_SUR_IDS.includes(mode);
  const voc = surIds ? ELEMENTS : elements;
  const cadre = voc.filter((e) => e.exercice && (unite === null || e.unite === unite));
  const vu = (e) => etat.elements[e.id] !== undefined;
  const parBoite = parBoiteDe(etat);

  const demandes = surIds ? choisirDemandes(elements, voc, mode) : [];
  if (mode === "ciblee" && demandes.length === 0) throw new Error("Une leçon ciblée demande au moins un élément");
  const dus = dusDuJour(cadre, etat, aujourdhui);
  const nouveaux = mode === "unite" ? premiersNouveaux(cadre, etat, unite) : [];
  const base = (surIds ? demandes : [...dus, ...nouveaux]).slice(0, MAX);

  // La leçon ciblée fait exactement les ids demandés : pas de complément.
  if (mode !== "ciblee" && base.length < MIN) {
    const complement = cadre.filter((e) => vu(e) && !base.includes(e)).sort(parBoite);
    base.push(...complement.slice(0, MIN - base.length));
  }

  const options = { elements: voc, alea, audioDisponible };
  const boiteDe = (e) => etat.elements[e.id]?.b ?? 1;
  const vuesDe = (e) => etat.elements[e.id]?.v ?? 0;
  const types = {};
  const exercices = [];
  const ajouter = (e, type) => {
    (types[e.id] ??= []).push(type);
    return genererExercice(e, type, options);
  };

  // Premier tour : un exercice par élément, dans l'ordre de priorité.
  for (const e of base) exercices.push(ajouter(e, typePour(e, etat.elements[e.id], audioDisponible)));

  // Tours suivants : second (puis troisième) exercice pour les nouveaux et la boîte 1.
  // Pour un mot, la boîte passée à typePour ne dépasse pas 2 : sans ça le troisième tour
  // donnerait un oral à un mot vu pour la première fois il y a deux questions. Un geste n'a
  // jamais d'oral : il garde son échelle d'avant (G2 ou G3 au troisième tour).
  const boiteDuTour = (e, numero) => (e.categorie === "mouvement" ? numero : Math.min(numero, 2));
  const fragiles = [...nouveaux, ...base.filter((e) => !nouveaux.includes(e) && boiteDe(e) === 1)];
  const tour = (numero) => {
    const lot = [];
    for (const e of fragiles.slice(0, MAX - exercices.length)) {
      const type = typePour(e, { b: boiteDuTour(e, numero), v: vuesDe(e) }, audioDisponible, types[e.id]);
      if (type !== null) lot.push(ajouter(e, type));
    }
    exercices.push(...melanger(lot, alea));
  };
  tour(2);
  if (exercices.length < MIN) tour(3);

  // Un rattrapage prêt pour chaque élément : un type encore jamais vu si possible.
  const rattrapages = {};
  for (const e of base) {
    const type = typePour(e, { b: 2, v: vuesDe(e) }, audioDisponible, types[e.id]) ?? (e.categorie === "mouvement" ? "G1" : "V1");
    rattrapages[e.id] = { ...genererExercice(e, type, options), rattrapage: true, repondu: false };
  }

  return { mode, unite, aujourdhui, etat, exercices, rattrapages, decides: {}, court: exercices.length < MIN };
}

/** Les éléments demandés par leurs ids, sans doublon ni exercice faux. */
function choisirDemandes(ids, voc, mode) {
  if (!Array.isArray(ids)) throw new Error(`Le mode ${mode} demande une liste d'ids`);
  const trouves = ids.map((id) => {
    const e = voc.find((v) => v.id === id);
    if (e === undefined) throw new Error(`Élément inconnu pour le mode ${mode} : ${id}`);
    return e;
  });
  return [...new Set(trouves)].filter((e) => e.exercice);
}
