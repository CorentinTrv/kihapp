// Kihapp, ecrans/defi_jeu.js (lot D2 des Défis) : l'écran #defi, la partie.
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
// Une partie ne s'écrit qu'à sa fin (enregistrerBilan, qui ne touche que la clé `defis` de l'état) ; la quitter par la
// croix n'écrit rien.

import { VOCABULAIRE } from '../contenu/vocabulaire.js';
import {
  DELAI_SANS_FAUTE_MS, DUREE_CHRONO_MS, afficher, bilan, enregistrerBilan, multiplicateur, partieNeuve, questionCourante, repondre,
  tempsEcoule,
} from '../moteur/defi.js';
import { creer, enregistrer, etatCourant } from './session.js';

/** Le décompte du départ : une seconde par chiffre, une demi-seconde pour « Kihap ! ». */
export const ETAPES_DECOMPTE = [
  { texte: '3', ms: 1000 },
  { texte: '2', ms: 1000 },
  { texte: '1', ms: 1000 },
  { texte: 'Kihap !', ms: 500 },
];
export const PAUSE_JUSTE_MS = 250;
export const PAUSE_FAUTE_MS = 1000;

const MODES_JOUABLES = ['chrono', 'sans-faute'];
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

// ---- L'état de la session ---------------------------------------------------------------------

let defi = null; // la partie lancée : { mode, selection, graine, partie, enPause, tic, minuterie }
let fini = null; // la partie qui vient de finir : { mode, selection, bilan, recordBattu, ancienRecord }, pour l'écran de fin
let racineBranchee = null;

const tirerGraine = () => Math.floor(Math.random() * 2 ** 32);

/** Lance une partie (graine imposée par les bancs, sinon tirée) et ouvre #defi. `selection` : la liste des unités, vide = tout. */
export function lancerDefi(mode, selection) {
  if (!MODES_JOUABLES.includes(mode)) throw new Error(`Mode de défi absent de l'écran : ${mode}`);
  arreterDefi();
  fini = null;
  defi = { mode, selection: [...selection], graine: window.__kihappGraine ?? tirerGraine(), partie: null, enPause: false, tic: null, minuterie: null };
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
  racine.querySelector('#defi-choix').replaceChildren(...question.choix.map((texte, i) => {
    const bouton = creer('button', 'reponse reponse-mot', texte);
    bouton.type = 'button';
    bouton.addEventListener('click', () => toucher(racine, i));
    return bouton;
  }));
  majScore(racine);
  majBarre(racine, maintenant());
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
  defi.tic = setInterval(() => tic(racine), INTERVALLE_DU_TIC_MS);
}

// Fin de partie : le bilan s'écrit (record et dernière tentative, jamais les boîtes ni la série), puis l'écran de fin.
function terminer(partie) {
  clearInterval(defi.tic);
  clearTimeout(defi.minuterie);
  const { mode, selection } = defi;
  const resume = bilan(partie);
  const inscrit = enregistrerBilan(etatCourant(), { mode, selection, score: resume.score, justes: resume.justes });
  enregistrer(inscrit.etat);
  fini = { mode, selection, bilan: resume, recordBattu: inscrit.recordBattu, ancienRecord: inscrit.ancienRecord };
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
  barre.setAttribute('aria-valuemax', String(defi.mode === 'chrono' ? DUREE_CHRONO_MS / 1000 : DELAI_SANS_FAUTE_MS / 1000));
  barre.setAttribute('aria-valuenow', barre.getAttribute('aria-valuemax'));
  barre.classList.remove('alerte');
  barre.firstElementChild.style.transform = 'scaleX(1)';
  racine.querySelector('#defi-jeu').hidden = true;
  racine.querySelector('#defi-decompte').hidden = false;
  racine.querySelector('#defi-choix').replaceChildren();
  majScore(racine);
  decompter(racine, 0);
}
