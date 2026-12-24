// Kihapp, moteur/dictee_seance.js (lot DD1)
// ====================================================================
// Module PUR : ni window, ni document, ni horloge, ni son. Toutes les règles de
// la dictée debout : quel lecteur fabriquer, ce que l'écran montre à un instant,
// comment un nom se découpe en lignes, quel son jouer, quand se méfier du
// téléphone. L'écran (lot DD2) n'aura qu'à obéir. Le temps lui-même reste dans
// dictee_lecteur.js, qu'on appelle et qu'on ne recopie pas.

import { courant, lecteurNeuf } from './dictee_lecteur.js';
import { ELEMENTS, nomDuGeste } from '../contenu/elements.js';

export const NIVEAUX = ['nom', 'numero', 'silence'];

const PAUSE_APRES_SIJAK = 3; // de quoi lire le nom du 1 avant son claquement
const DUREE_MAINTENANT = 1.5; // plus long que le geste le plus long : l'écran ne change pas pendant qu'on bouge
const DUREE_BARO = 4;
const ECART_SON_MAX = 0.25;
const TROU_MAX = 1;

function verifierNiveau(niveau) {
  if (!NIVEAUX.includes(niveau)) throw new Error(`dictée : niveau inconnu « ${niveau} »`);
}

/** Lent (4 s) seulement pour le nombre 4 ; tout le reste, dont l'ancien « Rapide 1,5 s », se joue en Moyen (2,5 s). */
export function rythmeRetenu(valeur) {
  return valeur === 4 ? 4 : 2.5;
}

/** Le lecteur d'une dictée. Toujours en mode « compte » : un numéro, un claquement. Silence : les commandements seuls. */
export function lecteurDuNiveau(poomsae, niveau, rythme) {
  verifierNiveau(niveau);
  const dicte = niveau === 'silence' ? { ...poomsae, mouvements: [], apres: [] } : poomsae;
  return lecteurNeuf(dicte, {
    mode: 'compte',
    pauseApresCommandements: PAUSE_APRES_SIJAK,
    intervalle: rythmeRetenu(rythme),
  });
}

// ---- ce que l'écran montre ---------------------------------------------------------

// L'événement n du plan, sous la forme du lecteur : d'un lecteur arrêté, courant() rend celui d'avant `reprise`.
const evenementNumero = (lecteur, n) => courant({ ...lecteur, etat: 'arrete', reprise: n + 1 });

const estBaro = (lecteur, evenement) => lecteur.poomsae.apres.includes(evenement.audio);

// On annonce d'avance un mouvement ou Baro, jamais un commandement (Tchalyot à Sijak).
const sAnnonce = (lecteur, evenement) => evenement.mouvement !== null || estBaro(lecteur, evenement);

/**
 * { phase, evenement } à l'instant `maintenant` (même horloge que le lecteur).
 * Phases : 'attente', 'maintenant', 'tenue', 'ensuite', 'fin', 'a-toi' (Silence).
 * En pause ou arrêté, ce que l'écran montre appartient à DD2 : ici, 'attente' et null.
 */
export function affichage(lecteur, maintenant) {
  const attente = { phase: 'attente', evenement: null };
  if (lecteur.etat !== 'joue' && lecteur.etat !== 'fini') return attente;
  const bout = { phase: lecteur.poomsae.mouvements.length === 0 ? 'a-toi' : 'fin', evenement: null };

  // Après une reprise (`reprise` > 0 le dit), tant que l'événement de reprise n'a pas claqué : on montre ce
  // qu'il faut préparer, jamais l'ancien « maintenant », même après une pause très courte.
  const k = lecteur.reprise;
  if (k === lecteur.plan.length) return bout; // pause tombée après le dernier claquement : c'est fini
  if (k > 0 && maintenant < lecteur.quand[k]) {
    const prochain = evenementNumero(lecteur, k);
    return sAnnonce(lecteur, prochain) ? { phase: 'ensuite', evenement: prochain } : attente;
  }

  const dit = courant(lecteur, maintenant);
  if (dit === null) return attente;
  const duree = estBaro(lecteur, dit) ? DUREE_BARO : DUREE_MAINTENANT;
  if (maintenant < dit.quand + duree) return { phase: 'maintenant', evenement: dit };
  if (dit.index + 1 === lecteur.plan.length) return bout;
  const suivant = evenementNumero(lecteur, dit.index + 1);
  return sAnnonce(lecteur, suivant) ? { phase: 'ensuite', evenement: suivant } : { phase: 'tenue', evenement: dit };
}

/**
 * Ce qui s'écrit pour un événement : { numero, mots, cote, francais, kihap }, un mot par ligne.
 * Un mouvement porte son numéro, et son nom au niveau « nom » seulement ; un commandement, son mot et son français.
 */
export function lignes(evenement, niveau) {
  verifierNiveau(niveau);
  const id = evenement.mouvement ?? evenement.audio;
  const element = ELEMENTS.find((e) => e.id === id);
  if (!element) throw new Error(`dictée : élément inconnu « ${id} »`);
  if (evenement.mouvement === null) {
    return { numero: null, mots: element.fftda.split(' '), cote: null, francais: element.fr, kihap: false };
  }
  const rendu = { numero: String(element.numero), mots: [], cote: null, francais: null, kihap: evenement.kihap };
  if (niveau !== 'nom') return rendu;
  // « Ap Tchagui puis Montong Bandé Jileugui, droite » : le côté à part, le coup de pied sur une
  // seule ligne, et « puis » reste collé au mot qui le suit.
  const [nom] = nomDuGeste(element).fftda.split(', ');
  const [premiere, seconde] = nom.split(' puis ');
  const mots = (seconde ?? premiere).split(' ');
  if (seconde) mots.splice(0, 1, premiere, `puis ${mots[0]}`);
  return { ...rendu, mots, cote: element.cote };
}

// ---- le son et le téléphone ----------------------------------------------------------

/** Le nom du claquement (voir claquement.js) pour un événement. */
export function sonDe(evenement) {
  if (evenement.kihap) return 'kihap';
  return evenement.mouvement === null ? 'commandement' : 'mouvement';
}

/**
 * Le son est-il perdu en route ? `decalage` est l'écart entre l'horloge audio et celle
 * du téléphone, noté au départ. Un son jamais démarré n'est pas « perdu ».
 */
export function sonPerdu({ aDemarre, etat, horlogeAudio, maintenant, decalage }) {
  if (!aDemarre) return false;
  return etat !== 'running' || Math.abs(horlogeAudio - maintenant - decalage) > ECART_SON_MAX;
}

/** Plus d'une seconde depuis le dernier tic : le téléphone s'est figé, il faut mettre en pause AVANT d'avancer. */
export function figeDepuisTropLongtemps(dernierTic, maintenant) {
  return typeof dernierTic === 'number' && maintenant - dernierTic > TROU_MAX;
}
