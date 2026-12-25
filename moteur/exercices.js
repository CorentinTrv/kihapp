// Kihapp, moteur/exercices.js (lot K4)
// ====================================================================
// Module PUR : ni window, ni document, ni horloge, ni Math.random. Le hasard
// vient de l'appelant (moteur/aleatoire.js, à graine), le jour aussi.
//
// Quatre types en choix parmi 4, aucune saisie :
//   V1 coréen vers français   (graphie FFTDA affichée, audio si disponible)
//   V2 français vers coréen   (choisir la graphie FFTDA)
//   V3 écoute vers graphie    (audio seul)  DORMANT
//   V4 écoute vers français   (audio seul)  DORMANT
// V3 et V4 sont dormants depuis le lot O1 : typePour ne les propose plus jamais, mais
// genererExercice sait encore les fabriquer et leurs tests restent. À purger, ou à
// rebrancher si le son arrive un jour (idée de la voix de l'iPhone).
// Deux types oraux (lot O1), pour un mot en boîte 3 ou plus : l'élève dit la réponse à
// voix haute, la voit, puis se note lui-même (2 je savais, 1 j'ai hésité, 0 je ne savais
// pas). Ni choix, ni bonne réponse : l'exercice porte sa `reponse` en texte.
//   O2 français vers coréen   (question le français, réponse la graphie et son hangeul)
//   O1 coréen vers français   (question la graphie, réponse le français)
// Quatre types de gestes, pour les éléments de catégorie « mouvement » (lot K19a) :
//   G1 animation vers geste   (4 choix, ids de mouvement)
//   G4 nom vers image         (3 choix)
//   G2 geste suivant          (3 choix : le mouvement d'après et deux autres)
//   G3 remise en ordre        (4 gestes consécutifs à remettre dans l'ordre)
// Leurs questions et leurs choix sont des IDS de mouvement, jamais un texte :
// l'écran des gestes décide comment un geste se montre et se nomme.
// Le type V5 (image) n'existe pas encore : jamais rendu.

import { melanger } from "./aleatoire.js";
import { estUneNote, noter, repondre } from "./leitner.js";
import { UNITES } from "../contenu/parcours.js";

// Ce que montre la question, ce que proposent les choix, selon le type.
const FORMES = {
  V1: { question: "fftda", choix: "fr" },
  V2: { question: "fr", choix: "fftda" },
  V3: { question: null, choix: "fftda" },
  V4: { question: null, choix: "fr" },
};

const AVEC_AUDIO = new Set(["V3", "V4"]);
const TYPES_ORAUX = ["O1", "O2"];

// Le sens de l'oral, en UN seul endroit : une case par vue, lue par modulo. Deux O2 pour un
// O1 = deux fois sur trois en français vers coréen. Quand le professeur aura tranché le
// sens de l'épreuve, c'est cette liste qu'on change (ex. ["O2", "O1"] pour moitié-moitié).
const SENS_ORAL = ["O2", "O2", "O1"];

// Quand le type voulu n'est pas permis : le plus accessible d'abord (V2 avant V1).
const REPLI = ["V2", "V1"];
// Même idée pour les gestes : le plus accessible d'abord, sans audio (l'audio ne change rien aux gestes).
const REPLI_GESTES = ["G4", "G1", "G2", "G3"];
const TYPES_GESTES = ["G1", "G2", "G3", "G4"];
// Combien de gestes un exercice met sur l'écran (le mouvement interrogé compris).
const CHOIX_GESTES = { G1: 4, G2: 3, G4: 3 };
const FENETRE_G3 = 4;

const estMouvement = (element) => element.categorie === "mouvement";

const cle = (texte) => texte.trim().toLowerCase();

/** Somme sans hasard : stable pour un élément et un nombre de vues, change à chaque vue. */
function sommeDeVues(element, etatElement) {
  let somme = etatElement?.v ?? 0;
  for (const c of element.id) somme += c.charCodeAt(0);
  return somme;
}

/** Pile ou face sans hasard (les gestes). */
const pileOuFace = (element, etatElement) => sommeDeVues(element, etatElement) % 2;

/**
 * Le type d'exercice d'un élément, selon sa boîte : nouveau ou boîte 1 V1 ;
 * boîte 2 V2 ; boîte 3 et plus un oral, O2 ou O1 selon SENS_ORAL (la somme des codes
 * de l'id plus le nombre de vues, modulo la taille de la liste : chaque mot passe par les
 * deux sens). V3 et V4 ne sortent plus jamais, avec ou sans son : `audioDisponible` reste
 * dans la signature mais n'a plus d'effet ici. `exclus` : types déjà donnés à cet élément
 * dans la leçon, jamais redonnés ; si l'oral est pris, le repli est V2 puis V1.
 * Rend null s'il ne reste rien.
 * Un mouvement suit son échelle à lui : nouveau ou boîte 1 G1 ; boîte 2 G4 ou G2 ;
 * boîtes 3 et plus G2 ou G3. G2 (le geste suivant) n'existe pas pour le dernier.
 */
export function typePour(element, etatElement, audioDisponible, exclus = []) {
  const boite = etatElement?.b ?? 1;
  if (estMouvement(element)) return typePourGeste(element, boite, etatElement, exclus);
  const voulus = boite <= 1 ? ["V1"] : boite === 2 ? ["V2"] : TYPES_ORAUX;
  const premier = boite <= 2 ? voulus[0] : SENS_ORAL[sommeDeVues(element, etatElement) % SENS_ORAL.length];
  const ordre = [premier, ...voulus, ...REPLI];
  return ordre.find((t) => !exclus.includes(t)) ?? null;
}

function typePourGeste(element, boite, etatElement, exclus) {
  const voulus = boite <= 1 ? ["G1"] : boite === 2 ? ["G4", "G2"] : ["G2", "G3"];
  const premier = voulus[voulus.length === 1 ? 0 : pileOuFace(element, etatElement)];
  const ordre = [premier, ...voulus, ...REPLI_GESTES];
  const possible = (t) => !exclus.includes(t) && !(t === "G2" && element.suivant === null);
  return ordre.find(possible) ?? null;
}

// Bandé et Baro sont les deux façons de faire Montong Jileugui : proposés face à face avec lui, il y aurait deux bonnes réponses.
const FACONS_DU_COUP = ["montong-bande-jileugui", "montong-baro-jileugui"];
const aussiJuste = (a, b) => a.id === "montong-jileugui" && FACONS_DU_COUP.includes(b.id);

/**
 * Trois distracteurs : même catégorie, puis même unité, puis même ceinture.
 * Jamais un mouvement : il n'a ni graphie ni français à proposer. Jamais une autre bonne réponse.
 */
function choisirDistracteurs(element, elements, alea) {
  const ceinture = (e) => UNITES.find((u) => u.id === e.unite)?.ceinture ?? null;
  const memeCeinture = (e) => ceinture(e) !== null && ceinture(e) === ceinture(element);
  const rangs = [
    (e) => e.categorie === element.categorie,
    (e) => e.unite === element.unite,
    memeCeinture,
  ];
  const candidats = elements.filter((e) => e.exercice && e.id !== element.id && !estMouvement(e));
  const vus = new Set([cle(element.fftda), cle(element.fr)]);
  const pris = [];
  for (const rang of rangs) {
    for (const e of melanger(candidats.filter(rang), alea)) {
      if (pris.length === 3) break;
      // Écarté ici, après le mélange : le hasard consommé reste le même, les autres questions ne changent pas.
      if (aussiJuste(element, e) || aussiJuste(e, element)) continue;
      if (pris.includes(e) || vus.has(cle(e.fftda)) || vus.has(cle(e.fr))) continue;
      pris.push(e);
      vus.add(cle(e.fftda));
      vus.add(cle(e.fr));
    }
  }
  if (pris.length < 3) {
    throw new Error(`Pas assez de distracteurs pour « ${element.id} » : ${pris.length} sur 3`);
  }
  return pris;
}

/** Les autres mouvements du même poomsae, dans l'ordre reçu. */
const autresGestes = (element, elements) =>
  elements.filter((e) => estMouvement(e) && e.poomsae === element.poomsae && e.id !== element.id);

/**
 * Jusqu'à `n` gestes tirés au hasard parmi `candidats`, de signatures toutes
 * différentes entre elles et de celles de `deja`. Peut en rendre moins.
 */
function piocherDistincts(candidats, deja, n, alea) {
  const signatures = new Set(deja.map((m) => m.signature));
  const pris = [];
  for (const e of melanger(candidats, alea)) {
    if (pris.length === n) break;
    if (signatures.has(e.signature)) continue;
    pris.push(e);
    signatures.add(e.signature);
  }
  return pris;
}

function pasAssezDeGestes(element, trouves, attendus) {
  return new Error(`Pas assez de gestes distincts pour « ${element.id} » : ${trouves} sur ${attendus}`);
}

/** G1, G4 et G2 : l'id du mouvement en question, des ids de gestes en choix, une place pour la bonne. */
function genererGesteSimple(element, type, elements, alea) {
  const autres = autresGestes(element, elements);
  let juste = element;
  let deja = [element];
  if (type === "G2") {
    juste = autres.find((e) => e.id === element.suivant);
    if (juste === undefined) throw new Error(`Type d'exercice G2 impossible pour « ${element.id} » : pas de geste suivant`);
    // Une seule réponse juste : le même geste revient à plusieurs endroits du poomsae, et ce qui suit n'importe lequel de ces
    // endroits est défendable. Ces suites-là (celle de l'élément comprise) sont écartées des mauvaises réponses.
    const jumeaux = [element, ...autres].filter((e) => e.signature === element.signature);
    deja = autres.filter((e) => jumeaux.some((j) => j.suivant === e.id));
  }
  const attendus = CHOIX_GESTES[type];
  const distracteurs = piocherDistincts(autres, deja, attendus - 1, alea);
  if (distracteurs.length < attendus - 1) throw pasAssezDeGestes(element, 1 + distracteurs.length, attendus);
  const tous = melanger([juste, ...distracteurs], alea);
  return { id: element.id, type, question: element.id, choix: tous.map((e) => e.id), bonne: tous.indexOf(juste), audio: false };
}

/**
 * G3 : 4 gestes consécutifs à remettre dans l'ordre. La fenêtre commence à
 * l'élément, ou prend les 4 derniers du poomsae s'il en est trop près. L'exercice
 * garde l'id de l'ÉLÉMENT (c'est lui qu'on révise). `bonne` est le tableau des
 * index des choix dans l'ordre du poomsae ; `signatures` dit ce que vaut chaque
 * choix, pour que deux gestes indiscernables échangés ne soient pas une faute.
 */
function genererRemiseEnOrdre(element, elements, alea) {
  const geste = elements.filter((e) => estMouvement(e) && e.poomsae === element.poomsae).sort((a, b) => a.numero - b.numero);
  const rang = geste.findIndex((e) => e.id === element.id);
  if (rang === -1 || geste.length < FENETRE_G3) throw pasAssezDeGestes(element, geste.length, FENETRE_G3);
  const debut = Math.min(rang, geste.length - FENETRE_G3);
  const fenetre = geste.slice(debut, debut + FENETRE_G3);
  const suite = (liste) => liste.map((e) => e.signature).join("\n");

  // Le mélange n'est jamais l'ordre juste : on décale d'un rang tant qu'il l'égale.
  let tous = melanger(fenetre, alea);
  for (let essai = 0; essai < FENETRE_G3 && suite(tous) === suite(fenetre); essai++) {
    tous = [...tous.slice(1), tous[0]];
  }
  if (suite(tous) === suite(fenetre)) {
    throw pasAssezDeGestes(element, new Set(fenetre.map((e) => e.signature)).size, 2);
  }

  return {
    id: element.id,
    type: "G3",
    question: null,
    choix: tous.map((e) => e.id),
    bonne: fenetre.map((e) => tous.indexOf(e)),
    signatures: tous.map((e) => e.signature),
    audio: false,
  };
}

/** O2 : le français en question, la graphie en réponse. O1 : l'inverse. Le hangeul vient de l'élément. */
function genererOral(element, type) {
  const frVersKo = type === "O2";
  return {
    id: element.id,
    type,
    question: frVersKo ? element.fr : element.fftda,
    reponse: frVersKo ? element.fftda : element.fr,
    hangeul: element.hangeul,
    choix: [],
    audio: false,
  };
}

/**
 * Fabrique un exercice : { id, type, question, choix: [4 textes], bonne: index, audio }.
 * `audio` dit si l'écran doit jouer le son (V1 : seulement si disponible).
 * Un type oral (O1, O2) rend { id, type, question, reponse, hangeul, choix: [], audio: false } :
 * pas de distracteur, pas de `bonne`, le hasard et le son n'y entrent pas.
 * Un type de geste (G1 à G4) ne va qu'à un mouvement, un type V ou O qu'au vocabulaire.
 * Pour un mouvement, question et choix sont des ids de mouvement, `audio` est faux ;
 * G3 rend en plus `signatures` et une `bonne` qui est un tableau.
 */
export function genererExercice(element, type, { elements, alea, audioDisponible = false }) {
  const geste = TYPES_GESTES.includes(type);
  const oral = TYPES_ORAUX.includes(type);
  const forme = FORMES[type];
  if (!forme && !geste && !oral) throw new Error(`Type d'exercice inconnu ou pas encore disponible : ${type}`);
  if (!element.exercice) throw new Error(`« ${element.id} » n'est jamais interrogé (exercice faux)`);
  if (geste !== estMouvement(element)) {
    throw new Error(`Type d'exercice ${type} impossible pour « ${element.id} »`);
  }
  if (oral) return genererOral(element, type);
  if (type === "G3") return genererRemiseEnOrdre(element, elements, alea);
  if (geste) return genererGesteSimple(element, type, elements, alea);
  if (AVEC_AUDIO.has(type) && !audioDisponible) {
    throw new Error(`${type} demande l'audio, indisponible pour « ${element.id} »`);
  }
  const tous = melanger([element, ...choisirDistracteurs(element, elements, alea)], alea);
  return {
    id: element.id,
    type,
    question: forme.question === null ? null : element[forme.question],
    choix: tous.map((e) => e[forme.choix]),
    bonne: tous.indexOf(element),
    audio: type === "V1" ? audioDisponible : AVEC_AUDIO.has(type),
  };
}

const indexValide = (i, n) => Number.isInteger(i) && i >= 0 && i < n;

/** Un tableau de n index, tous différents, de 0 à n - 1. */
const estPermutation = (choix, n) =>
  Array.isArray(choix) && choix.length === n && choix.every((i) => indexValide(i, n)) && new Set(choix).size === n;

/** Vrai si les deux ordres donnent la même suite de signatures. */
const memeSuite = (a, b, signatures) => a.every((i, k) => signatures[i] === signatures[b[k]]);

/**
 * Note la réponse `choix` (index) à l'exercice `index` de la leçon. Rend
 * { juste, bonne } et marque l'exercice comme répondu (un second toucher ne
 * compte pas). La PREMIÈRE réponse de la leçon sur un élément décide de sa
 * boîte, une seule fois. La première FAUTE sur un élément, à quelque passage
 * qu'elle tombe, le fait revenir une fois en fin de leçon (rattrapage: true) ;
 * une faute au rattrapage n'ajoute rien, et aucune ne bouge plus la boîte.
 * La leçon est modifiée (exercices, etat, decides) ; l'état de l'appelant, non.
 * Pour un G3, `choix` est le tableau des index touchés, dans l'ordre : une
 * permutation de 0 à 3, juste si la suite des signatures touchées est celle du
 * poomsae (deux gestes indiscernables échangés ne sont pas une faute).
 * Pour un oral (O1, O2), `choix` est la NOTE : 2 je savais, 1 j'ai hésité, 0 je ne savais
 * pas, sinon l'appel lève. Rend { juste, note } (juste = note 2), l'état garde le dernier
 * oral `o`, et seule la note 0 envoie le rattrapage (V2 : « j'ai hésité » n'en a pas, le
 * mot revient le lendemain).
 */
export function noterReponse(lecon, index, choix) {
  const exercice = lecon.exercices[index];
  if (!exercice) throw new Error(`Pas d'exercice ${index} dans cette leçon`);
  if (TYPES_ORAUX.includes(exercice.type)) return noterOral(lecon, exercice, index, choix);
  const ordre = exercice.type === "G3";
  if (ordre ? !estPermutation(choix, exercice.choix.length) : !indexValide(choix, exercice.choix.length)) {
    throw new Error(`Choix ${choix} hors limites pour l'exercice ${index}`);
  }
  if (exercice.repondu) return { juste: exercice.juste, bonne: exercice.bonne };

  const juste = ordre ? memeSuite(choix, exercice.bonne, exercice.signatures) : choix === exercice.bonne;
  exercice.repondu = true;
  exercice.juste = juste;
  if (!lecon.decides[exercice.id]) {
    lecon.decides[exercice.id] = true;
    lecon.etat = repondre(lecon.etat, exercice.id, juste, lecon.aujourdhui);
  }
  // Le rattrapage déjà dans la liste : la première faute a déjà eu lieu (ou c'est lui qu'on est en train de rater).
  if (!juste && !lecon.exercices.includes(lecon.rattrapages[exercice.id])) lecon.exercices.push(lecon.rattrapages[exercice.id]);
  return { juste, bonne: exercice.bonne };
}

/** La note d'un oral : même règle que les choix multiples (la première réponse décide), trois niveaux. */
function noterOral(lecon, exercice, index, note) {
  if (!estUneNote(note)) throw new Error(`Note ${note} hors limites pour l'exercice ${index} (attendu 0, 1 ou 2)`);
  if (exercice.repondu) return { juste: exercice.juste, note: exercice.note };

  exercice.repondu = true;
  exercice.juste = note === 2;
  exercice.note = note;
  if (!lecon.decides[exercice.id]) {
    lecon.decides[exercice.id] = true;
    lecon.etat = noter(lecon.etat, exercice.id, note, lecon.aujourdhui, { oral: true });
    if (note === 0) lecon.exercices.push(lecon.rattrapages[exercice.id]);
  }
  return { juste: exercice.juste, note };
}
