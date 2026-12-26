// Kihapp, ecrans/session.js (lot K6) : la glu partagée des écrans.
// Elle tient ce que les modules purs de moteur/ ne peuvent pas tenir : le magasin
// du téléphone, le jour d'aujourd'hui, l'état courant de l'élève et la leçon en
// cours. Aucun écran ne parle à localStorage ni à l'horloge sans passer ici.
//
// Pour les bancs : window.__kihappMaintenant (une date ISO) remplace l'horloge,
// window.__kihappGraine (un entier) remplace la graine tirée au hasard.

import { creerAlea } from '../moteur/aleatoire.js';
import { jourLocal } from '../moteur/dates.js';
import { cacher, compteurNeuf, montrer, tempsAuPremierPlan } from '../moteur/duree.js';
import { preferenceLue, vitesseLue } from '../moteur/figure.js';
import { fusionnerLecon } from '../moteur/fusion_lecon.js';
import { composerLecon } from '../moteur/lecon_composer.js';
import { pointsFaibles } from '../moteur/parcours_logique.js';
import { marquerJour } from '../moteur/serie.js';
import { CLE, ecrire, lire } from '../moteur/stockage.js';
import { ELEMENTS } from '../contenu/elements.js';

/** Faux jusqu'au lot K8 (le son) : aucune leçon ne propose d'exercice d'écoute. */
const AUDIO_DISPONIBLE = false;

const MESSAGE_NON_ENREGISTRABLE = 'Ta progression ne peut pas être enregistrée sur ce téléphone.';

/** Le jour local d'aujourd'hui, 'AAAA-MM-JJ'. Relu à chaque appel : l'app peut rester ouverte la nuit. */
export function aujourdhui() {
  const simule = window.__kihappMaintenant;
  return jourLocal(simule ? new Date(simule) : new Date());
}

// Un localStorage inaccessible (accès refusé par le navigateur) donne un magasin en mémoire :
// l'app tourne, la progression ne survit pas à la fermeture.
function ouvrirMagasin() {
  try {
    return window.localStorage ?? magasinEnMemoire();
  } catch {
    return magasinEnMemoire();
  }
}

function magasinEnMemoire() {
  const valeurs = new Map();
  return {
    getItem: (cle) => (valeurs.has(cle) ? valeurs.get(cle) : null),
    setItem: (cle, valeur) => { valeurs.set(cle, String(valeur)); },
  };
}

const magasin = ouvrirMagasin();
const lu = lire(magasin, aujourdhui());
let etat = lu.etat;
let enregistrable = true;
let courante = null; // { lecon, avant, debut, pauses } : la leçon en cours, l'état d'avant la première réponse, l'heure de départ (Date.now()), les pauses de l'app cachée (moteur/duree.js)
let derniere = null; // { lecon, avant, duree, jour } : la leçon qui vient de finir, pour l'écran de fin : son temps au premier plan (ms) et le jour qu'elle a fait compter ; le temps ne va jamais dans le stockage

// Une seule écoute pour toute la vie de la page (pas une par leçon), posée au premier départ de leçon : l'app cachée
// (écran verrouillé, autre app) n'est pas du temps passé sur la leçon. Sans leçon en cours, elle ne fait rien.
// Posée à ce moment et non à l'import : ce module se charge aussi dans les tests Deno, qui n'ont pas de document.
let ecouteVisibilite = false;
function ecouterLaVisibilite() {
  if (ecouteVisibilite) return;
  ecouteVisibilite = true;
  document.addEventListener('visibilitychange', () => {
    if (courante === null) return;
    const t = Date.now();
    courante.pauses = document.visibilityState === 'hidden' ? cacher(courante.pauses, t) : montrer(courante.pauses, t);
  });
}

// Deux onglets (v24) : l'onglet resté ouvert ne réécrit pas par-dessus l'autre. `temoin` est le texte brut de kihapp:etat
// tel que cet onglet l'a lu à l'ouverture, puis écrit en dernier. S'il n'est plus celui qui est rangé, un autre onglet a
// écrit : l'app repart de ce qui est rangé. undefined : magasin illisible, on ne sait pas.
function texteRange() {
  try {
    return magasin.getItem(CLE);
  } catch {
    return undefined;
  }
}

let temoin = texteRange(); // lu après lire() : une mise au format faite à l'ouverture est déjà rangée

/** Faut-il recharger ? Vrai si les deux textes sont connus et différents (null : rien de rangé). */
export const fautRecharger = (connu, range) => connu !== undefined && range !== undefined && connu !== range;

/** Vrai si un autre onglet a écrit : il faut alors recharger, et surtout ne rien écrire d'abord. */
export const unAutreOngletAEcrit = () => fautRecharger(temoin, texteRange());

function suivreLesAutresOnglets() {
  if (unAutreOngletAEcrit()) location.reload();
}
// Posées à l'import (un vieil onglet ne lance pas forcément de leçon) ; les tests Deno n'ont pas toujours de fenêtre complète.
window.addEventListener?.('storage', suivreLesAutresOnglets);
window.addEventListener?.('pageshow', suivreLesAutresOnglets);
globalThis.document?.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') suivreLesAutresOnglets();
});

/** L'état courant de l'élève. */
export const etatCourant = () => etat;

/**
 * Adopte cet état comme état courant et l'écrit tout de suite (un iPhone peut
 * tuer la PWA sans prévenir). En lecture seule (un schéma plus récent que le
 * code), l'état vit en mémoire et rien n'est écrit.
 */
export function enregistrer(nouvelEtat) {
  etat = nouvelEtat;
  if (lu.lectureSeule) return;
  enregistrable = ecrire(magasin, nouvelEtat).enregistrable;
  if (enregistrable) temoin = texteRange(); // une écriture refusée ne change rien de rangé : le témoin reste
}

// La figure du poomsae (personnage ou bâtons) : un choix de téléphone, rangé à part. Il n'entre ni dans l'état ni
// dans le code de sauvegarde, et s'écrit même si l'état est en lecture seule.
const CLE_FIGURE = 'kihapp:figure';
let figure = null; // le choix fait pendant cette ouverture : il vaut même si le téléphone refuse l'écriture

/** 'auto', 'personnage' ou 'batons'. */
export function figurePreferee() {
  if (figure !== null) return figure;
  try {
    return preferenceLue(magasin.getItem(CLE_FIGURE));
  } catch {
    return 'auto';
  }
}

export function choisirLaFigure(choix) {
  figure = preferenceLue(choix);
  try {
    magasin.setItem(CLE_FIGURE, figure);
  } catch {
    // écriture refusée : le choix ne survivra pas à la fermeture
  }
}

// La vitesse de Poomsae : rangée comme la figure, sur ce téléphone et nulle part ailleurs.
const CLE_VITESSE = 'kihapp:vitesse';
let vitesse = null; // la dernière vitesse touchée pendant cette ouverture

/** 0.25, 0.5 ou 1. */
export function vitessePreferee() {
  if (vitesse !== null) return vitesse;
  try {
    return vitesseLue(magasin.getItem(CLE_VITESSE));
  } catch {
    return vitesseLue(null);
  }
}

export function choisirLaVitesse(choix) {
  vitesse = vitesseLue(choix);
  try {
    magasin.setItem(CLE_VITESSE, String(vitesse));
  } catch {
    // écriture refusée : le choix ne survivra pas à la fermeture
  }
}

/** Les messages à montrer en bandeau : lecture, puis écriture refusée. */
function messagesSession() {
  return [lu.message, enregistrable ? null : MESSAGE_NON_ENREGISTRABLE].filter(Boolean);
}

/** Un élément DOM avec sa classe et son texte : le petit outil que les trois écrans se partagent. */
export function creer(balise, classe, texte = '') {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  e.textContent = texte;
  return e;
}

/**
 * Un menu déroulant fermé (Lexique et Lexique en images) : un <details> natif, donc clavier, VoiceOver et état ouvert ou fermé
 * viennent du navigateur. Le <summary> porte le titre (h3), le nombre d'éléments (« 10 mots », ou rien) et un sous-titre éventuel ;
 * le chevron est dessiné par le CSS. L'appelant ajoute le contenu au menu retourné. `classe` : le nom de la catégorie (lex-groupe...).
 */
export function creerMenu(classe, titre, nombre = '', sousTitre = '') {
  const texte = creer('span', 'menu-texte');
  texte.append(creer('h3', '', titre));
  if (nombre) texte.append(creer('span', 'menu-nombre', nombre));
  if (sousTitre) texte.append(creer('span', 'lex-sous-titre', sousTitre));
  const resume = creer('summary', 'menu-resume');
  resume.append(texte);
  const menu = creer('details', `menu ${classe}`);
  menu.append(resume);
  return menu;
}

/** Remplit le conteneur avec un bandeau par message de la session (et le vide s'il n'y en a pas). */
export function afficherBandeaux(conteneur) {
  conteneur.replaceChildren(...messagesSession().map((m) => {
    const bandeau = creer('p', 'bandeau', m);
    bandeau.setAttribute('role', 'status');
    return bandeau;
  }));
}

// Sans graine imposée, un entier tiré une fois par leçon.
const tirerGraine = () => Math.floor(Math.random() * 2 ** 32);

/** Une graine neuve pour un tirage au sort (une leçon, un examen blanc) : celle des bancs si elle est posée, sinon tirée. */
export const graineNeuve = () => window.__kihappGraine ?? tirerGraine();

/**
 * v24 : une question ou une réponse de plus de 40 caractères s'écrit plus petit (styles.css, .longue) : sans cela elle pousse
 * les boutons sous l'écran. La classe s'en va quand le texte suivant est court.
 */
export const marquerSiLongue = (element, texte) => element.classList.toggle('longue', texte.length > 40);

/**
 * Compose et range la leçon en cours. mode : 'unite' (avec `unite`), 'revision',
 * 'points-faibles' ou 'ciblee' (avec `ids` : les éléments à faire dire, ni plus ni moins).
 */
export function demarrerLecon(mode, unite = null, ids = null) {
  const elements = mode === 'points-faibles' ? pointsFaibles(etat, ELEMENTS) : mode === 'ciblee' ? ids : ELEMENTS;
  const lecon = composerLecon({
    elements,
    etat,
    aujourdhui: aujourdhui(),
    alea: creerAlea(graineNeuve()),
    mode,
    unite,
    audioDisponible: AUDIO_DISPONIBLE,
  });
  ecouterLaVisibilite();
  courante = { lecon, avant: etat, debut: Date.now(), pauses: compteurNeuf() };
}

/** La leçon en cours, ou null. */
export const leconCourante = () => courante?.lecon ?? null;

/**
 * Vrai si cet élément n'existait pas dans l'état d'avant la leçon en cours (c'est ce qui fait
 * « Nouveau » sur son premier exercice). Faux sans leçon en cours. Une lecture : rien n'est écrit.
 */
export const estNouveauDansLaLecon = (id) => courante !== null && !Object.hasOwn(courante.avant.elements, id);

/**
 * Écrit la réponse que la leçon en cours vient de noter (`avantReponse` : l'état de la leçon juste avant). À la dernière
 * (aucun exercice sans réponse, rattrapages compris), le jour du départ est marqué dans la même écriture : l'app fermée sur
 * la correction ne perd pas le jour. « Continuer » le marque à nouveau, sans rien changer.
 */
export function enregistrerReponse(avantReponse) {
  const { lecon } = courante;
  const suivant = fusionnerLecon(etat, avantReponse, lecon.etat);
  enregistrer(lecon.exercices.every((e) => e.repondu) ? marquerJour(suivant, lecon.aujourdhui, 'l') : suivant);
}

/** Laisse la leçon : ce qui a été répondu est déjà enregistré. */
export function quitterLecon() {
  courante = null;
}

/**
 * Fin de la leçon : le jour compte, puis la leçon passe à l'écran de fin. Le jour qui compte est celui du DÉPART (v24),
 * le même que celui qui date les mots : une leçon commencée avant minuit et finie après garde la série. L'écran de fin,
 * rouvert plus tard, parle toujours de ce jour.
 * Le jour se pose sur l'état courant, qui porte déjà chaque mot de la leçon (écrit réponse par réponse, voir
 * moteur/fusion_lecon.js) : relire `lecon.etat` ici effacerait ce qui a été écrit pendant que la leçon était laissée ouverte.
 */
export function terminerLecon() {
  const { lecon, avant, debut, pauses } = courante;
  const jour = lecon.aujourdhui;
  derniere = { lecon, avant, duree: tempsAuPremierPlan(debut, Date.now(), pauses), jour };
  courante = null;
  enregistrer(marquerJour(etat, jour, 'l'));
}

/** La leçon qui vient de finir : { lecon, avant, duree, jour }, ou null. */
export const leconTerminee = () => derniere;
