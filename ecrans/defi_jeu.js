// Kihapp, ecrans/defi_jeu.js (lots D2 et D3 des Défis) : l'écran #defi, la partie.
// Un décompte (3, 2, 1, Kihap !), puis des questions de mots à quatre réponses, au toucher, sans bandeau de correction ni
// « Continuer » : la couleur du bouton dit si c'est juste (250 ms) ou faux (1 000 ms, le bon passe au vert), puis la
// question suivante arrive. Le moteur (moteur/defi.js) compte les points et dit quand la partie est finie ; cet écran
// ne tient que l'horloge, la barre de temps et le DOM.
//
// L'horloge est performance.now() : les bancs la pilotent par page.clock de Playwright. Un seul tic (un intervalle de 100 ms)
// appelle tempsEcoule ; une seule minuterie à la fois (le décompte, puis la pause de correction). arreterDefi coupe les
// deux : quitter l'écran (croix, retour du navigateur, autre onglet) ne laisse aucune écoute ni minuterie derrière.
// L'app passée en arrière-plan n'arrête pas le chrono : c'est un défi.
//
// D3, le Défi du jour : 20 questions, la graine vient de la date (graineDuJour, jamais window.__kihappGraine), le jour est fixé au
// lancement et gardé jusqu'à la fin (une partie commencée à 23 h 59 compte pour ce jour-là). Pas de temps qui court : pas de tic, la
// barre se remplit avec les questions et la tête dit « 7 / 20 » à la place du multiplicateur. Les réponses et les pauses sont celles
// du Chrono, et afficher() date chaque question à son apparition : la pause ne mange pas le bonus de rapidité.
//
// Une partie ne s'écrit qu'à sa fin (enregistrerBilan, qui ne touche que la clé `defis` de l'état) ; la quitter par la
// croix n'écrit rien.

import { VOCABULAIRE } from '../contenu/vocabulaire.js';
import {
  DELAI_SANS_FAUTE_MS, DUREE_CHRONO_MS, MODES, QUESTIONS_DU_JOUR, afficher, bilan, enregistrerBilan, graineDuJour, multiplicateur,
  partieNeuve, questionCourante, repondre, tempsEcoule,
} from '../moteur/defi.js';
import { aujourdhui, creer, enregistrer, etatCourant, marquerSiLongue } from './session.js';

/** Le décompte du départ : une seconde par chiffre, une demi-seconde pour « Kihap ! ». */
export const ETAPES_DECOMPTE = [
  { texte: '3', ms: 1000 },
  { texte: '2', ms: 1000 },
  { texte: '1', ms: 1000 },
  { texte: 'Kihap !', ms: 500 },
];
export const PAUSE_JUSTE_MS = 250;
export const PAUSE_FAUTE_MS = 1000;

const INTERVALLE_DU_TIC_MS = 100;
const SEUIL_D_ALERTE_MS = 10000;

// ---- Le temps (pur) ---------------------------------------------------------------------------

// Ce qu'il reste : le Chrono compte depuis le départ de la partie, le Sans-faute depuis l'affichage de la question.
const restantMs = (partie, t) => (partie.mode === 'chrono' ? DUREE_CHRONO_MS - (t - partie.debut) : DELAI_SANS_FAUTE_MS - (t - partie.affiche));

/** La part de temps qui reste, de 1 (plein) à 0 : la largeur de la barre. */
export function fractionRestante(partie, t) {
  const total = partie.mode === 'chrono' ? DUREE_CHRONO_MS : DELAI_SANS_FAUTE_MS;
  return Math.min(1, Math.max(0, restantMs(partie, t) / total));
}

/** Vrai pendant les 10 dernières secondes du Chrono (la barre passe en couleur d'alerte). Jamais en Sans-faute : 5 s en tout. */
export const enAlerte = (partie, t) => partie.mode === 'chrono' && restantMs(partie, t) < SEUIL_D_ALERTE_MS;

/** Le Défi du jour : « 7 / 20 », le numéro de la question à l'écran. */
export const texteProgression = (numero) => `${numero} / ${QUESTIONS_DU_JOUR}`;

/** Le Défi du jour : la part de la barre remplie à la question `numero` (la 20e la remplit). */
export const fractionJour = (numero) => numero / QUESTIONS_DU_JOUR;

// ---- L'état de la session ---------------------------------------------------------------------

let defi = null; // la partie lancée : { mode, selection, graine, jour, aBattre, partie, enPause, tic, minuterie }
// La partie qui vient de finir, pour l'écran de fin : { mode, selection, graine, jour, aBattre, bilan, recordBattu, ancienRecord,
// dejaJoue, compte } ; compte (Défi du jour) est la tentative du jour qui compte (la première), celle-ci ou une plus ancienne.
let fini = null;
let racineBranchee = null;

const tirerGraine = () => Math.floor(Math.random() * 2 ** 32);

/**
 * Lance une partie et ouvre #defi. `selection` : la liste des unités, vide = tout (ignorée au Défi du jour : toujours tout).
 * `graine` : celle d'un lien de défi, sinon celle des bancs (window.__kihappGraine), sinon tirée ; au Défi du jour elle vient de
 * la date, d'aujourd'hui, fixée ici. `aBattre` : le score d'un lien relevé, pour la ligne de l'écran de fin.
 */
export function lancerDefi(mode, selection, { graine = null, aBattre = null } = {}) {
  if (!MODES.includes(mode)) throw new Error(`Mode de défi inconnu : ${mode}`);
  arreterDefi();
  fini = null;
  const jour = mode === 'jour' ? aujourdhui() : null;
  defi = {
    mode, selection: jour === null ? [...selection] : [], jour, aBattre, partie: null, enPause: false, tic: null, minuterie: null,
    graine: jour === null ? (graine ?? window.__kihappGraine ?? tirerGraine()) : graineDuJour(jour),
  };
  location.hash = '#defi';
}

/** La partie lancée, ou null (le routeur ramène alors à #defis). */
export const defiCourant = () => defi;

/** La partie qui vient de finir, ou null. */
export const defiTermine = () => fini;

/** Coupe le tic et la minuterie et oublie la partie. Sans effet s'il n'y en a pas. */
export function arreterDefi() {
  if (defi === null) return;
  clearInterval(defi.tic);
  clearTimeout(defi.minuterie);
  defi = null;
}

// ---- L'affichage ------------------------------------------------------------------------------

const maintenant = () => performance.now();

function majScore(racine) {
  const { mode, partie } = defi;
  racine.querySelector('#defi-score').textContent = String(partie?.score ?? 0);
  racine.querySelector('#defi-multi').textContent = `x${partie ? multiplicateur(partie.suite) : 1}`;
  racine.querySelector('#defi-multi').hidden = mode !== 'chrono';
}

// Défi du jour : la barre et « 7 / 20 » suivent le numéro de la question à l'écran (jamais « 21 / 20 » pendant la pause de la 20e).
function majProgression(racine, numero) {
  racine.querySelector('#defi-barre').firstElementChild.style.transform = `scaleX(${fractionJour(numero)})`;
  racine.querySelector('#defi-barre').setAttribute('aria-valuenow', String(numero));
  racine.querySelector('#defi-progression').textContent = texteProgression(numero);
}

function majBarre(racine, t) {
  const barre = racine.querySelector('#defi-barre');
  const fraction = fractionRestante(defi.partie, t);
  barre.firstElementChild.style.transform = `scaleX(${fraction})`;
  barre.classList.toggle('alerte', enAlerte(defi.partie, t));
  barre.setAttribute('aria-valuenow', String(Math.ceil(restantMs(defi.partie, t) / 1000)));
}

function afficherQuestion(racine) {
  const question = questionCourante(defi.partie);
  racine.querySelector('#defi-question').textContent = question.question;
  marquerSiLongue(racine.querySelector('#defi-question'), question.question);
  racine.querySelector('#defi-choix').replaceChildren(...question.choix.map((texte, i) => {
    const bouton = creer('button', 'reponse reponse-mot', texte);
    bouton.type = 'button';
    bouton.addEventListener('click', () => toucher(racine, i));
    return bouton;
  }));
  majScore(racine);
  if (defi.mode === 'jour') majProgression(racine, defi.partie.index + 1);
  else majBarre(racine, maintenant());
}

function decompter(racine, rang) {
  const etape = ETAPES_DECOMPTE[rang];
  // Un nœud neuf à chaque étape : l'animation d'échelle du CSS repart (elle est coupée en mouvement réduit).
  racine.querySelector('#defi-decompte').replaceChildren(creer('p', 'defi-decompte-texte', etape.texte));
  defi.minuterie = setTimeout(() => (rang + 1 < ETAPES_DECOMPTE.length ? decompter(racine, rang + 1) : demarrer(racine)), etape.ms);
}

function demarrer(racine) {
  const t = maintenant();
  defi.partie = partieNeuve({ mode: defi.mode, selection: defi.selection, graine: defi.graine, vocabulaire: VOCABULAIRE, debut: t });
  racine.querySelector('#defi-decompte').hidden = true;
  racine.querySelector('#defi-jeu').hidden = false;
  afficherQuestion(racine);
  if (defi.mode !== 'jour') defi.tic = setInterval(() => tic(racine), INTERVALLE_DU_TIC_MS); // le jour n'a pas de temps qui court
}

// Fin de partie : le bilan s'écrit (record et dernière tentative, jamais les boîtes ni la série), puis l'écran de fin.
// Le Défi du jour est inscrit au jour du LANCEMENT ; une seconde tentative du même jour n'écrit rien (dejaJoue).
function terminer(partie) {
  clearInterval(defi.tic);
  clearTimeout(defi.minuterie);
  const { mode, selection, graine, jour, aBattre } = defi;
  const resume = bilan(partie);
  const inscrit = enregistrerBilan(etatCourant(), { mode, selection, score: resume.score, justes: resume.justes, jour });
  if (!inscrit.dejaJoue) enregistrer(inscrit.etat);
  fini = {
    mode, selection, graine, jour, aBattre, bilan: resume, recordBattu: inscrit.recordBattu, ancienRecord: inscrit.ancienRecord,
    dejaJoue: inscrit.dejaJoue === true, compte: mode === 'jour' ? inscrit.etat.defis.jour : null,
  };
  defi = null;
  location.hash = '#defi-fin';
}

// Pendant la pause de correction du Sans-faute le temps est suspendu (la question suivante repart à 5 s) ; en Chrono il court.
function tic(racine) {
  const t = maintenant();
  if (defi.enPause && defi.mode === 'sans-faute') return;
  const partie = tempsEcoule(defi.partie, t);
  if (partie.finie) terminer(partie);
  else majBarre(racine, t);
}

// La question suivante apparaît : en Sans-faute son délai de 5 s part d'ici (la pause n'est pas comptée), en Chrono le
// temps a continué de courir pendant la pause, c'est la pénalité.
function suite(racine) {
  defi.enPause = false;
  if (defi.partie.finie) {
    terminer(defi.partie);
    return;
  }
  const t = maintenant();
  const partie = tempsEcoule(afficher(defi.partie, t), t);
  if (partie.finie) {
    terminer(partie);
    return;
  }
  defi.partie = partie;
  afficherQuestion(racine);
}

function toucher(racine, choix) {
  if (defi === null || defi.partie === null || defi.enPause) return; // un second toucher pendant la pause ne compte pas
  const avant = defi.partie;
  const apres = repondre(avant, choix, maintenant());
  if (apres.index === avant.index) { // le temps était dépassé : la réponse ne compte pas
    terminer(apres);
    return;
  }
  const juste = apres.justes > avant.justes;
  defi.partie = apres;
  defi.enPause = true;
  const boutons = [...racine.querySelectorAll('#defi-choix button')];
  for (const bouton of boutons) bouton.disabled = true;
  boutons[questionCourante(avant).bonne].classList.add('juste');
  if (!juste) boutons[choix].classList.add('faux');
  majScore(racine);
  defi.minuterie = setTimeout(() => suite(racine), juste ? PAUSE_JUSTE_MS : PAUSE_FAUTE_MS);
}

function brancher(racine) {
  racine.querySelector('#defi-quitter').addEventListener('click', () => {
    arreterDefi();
    location.hash = '#defis';
  });
}

/** À appeler à chaque affichage de #defi, une partie lancée existant (le routeur le garantit) : le décompte part. */
export function afficherDefi(racine) {
  if (racineBranchee !== racine) {
    racineBranchee = racine;
    brancher(racine);
  }
  const barre = racine.querySelector('#defi-barre');
  const duJour = defi.mode === 'jour';
  barre.setAttribute('aria-label', duJour ? 'Progression, en questions' : 'Temps restant, en secondes');
  barre.setAttribute('aria-valuemax', String(duJour ? QUESTIONS_DU_JOUR : defi.mode === 'chrono' ? DUREE_CHRONO_MS / 1000 : DELAI_SANS_FAUTE_MS / 1000));
  barre.classList.remove('alerte');
  racine.querySelector('#defi-progression').hidden = !duJour;
  if (duJour) majProgression(racine, 1);
  else {
    barre.setAttribute('aria-valuenow', barre.getAttribute('aria-valuemax'));
    barre.firstElementChild.style.transform = 'scaleX(1)';
  }
  racine.querySelector('#defi-jeu').hidden = true;
  racine.querySelector('#defi-decompte').hidden = false;
  racine.querySelector('#defi-choix').replaceChildren();
  majScore(racine);
  decompter(racine, 0);
}
