// Kihapp, ecrans/defis.js (lot D2 des Défis) : la page de l'onglet Défis.
// Deux cartes (Chrono 60 secondes, Sans-faute), chacune avec le record de la sélection en cours, la médaille du mode et
// « Jouer » ; dessous, « Sur quoi ? » : des cases à cocher en pastilles (Tout le programme, les sept unités de la grille,
// Pour aller plus loin) et la ligne qui dit combien de mots on va jouer. La sélection est gardée dans une variable du
// module : elle survit au passage d'un écran à l'autre pendant la session, mais n'est jamais écrite dans l'état.
//
// Les textes et la règle des cases sont des fonctions pures (defis_test.js les garde) ; le DOM est du HTML fixe
// (index.html) rempli ici. Le titre et le texte des cartes sont du HTML fixe, les noms des unités et leurs nombres de mots
// viennent du contenu (parcours.js, vocabulaire.js), rien n'est recopié.

import { UNITES } from '../contenu/parcours.js';
import { VOCABULAIRE } from '../contenu/vocabulaire.js';
import { MOTS_MINIMUM, cleSelection, medailleDe, motsDe, selectionJouable } from '../moteur/defi.js';
import { lancerDefi } from './defi_jeu.js';
import { afficherBandeaux, creer, etatCourant } from './session.js';

const COCHE = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const NOMS_DES_MEDAILLES = { bronze: 'Médaille de bronze', argent: "Médaille d'argent", or: "Médaille d'or" };
const IDS_DES_UNITES = UNITES.map((u) => u.id);

// ---- Les textes (purs) ------------------------------------------------------------------------

/** « 45 mots », « 1 mot » : le singulier va jusqu'à 1, comme en français. */
export const texteMots = (n) => `${n} mot${n > 1 ? 's' : ''}`;

/** Le score d'un mode : « 340 points » (Chrono), « 12 de suite » (Sans-faute, invariable). */
export const texteScore = (mode, score) => (mode === 'chrono' ? `${score} point${score > 1 ? 's' : ''}` : `${score} de suite`);

/** Le record d'une sélection pour une carte : « Record : 340 points », ou « Pas encore joué ». */
export const texteRecord = (mode, record) => (record === undefined ? 'Pas encore joué' : `Record : ${texteScore(mode, record)}`);

/** « Médaille d'argent » ; une chaîne vide sans médaille. */
export const nomMedaille = (medaille) => NOMS_DES_MEDAILLES[medaille] ?? '';

// ---- Les cases à cocher (pures) ---------------------------------------------------------------

// La sélection est la liste des unités cochées ; la liste vide veut dire « Tout le programme » (comme dans moteur/defi.js).

/** Cette case est-elle cochée ? `id` est « tout » ou l'id d'une unité. */
export const cocheeDans = (selection, id) => (id === 'tout' ? selection.length === 0 : selection.includes(id));

/**
 * La sélection après un toucher sur la case `id` (« tout » ou une unité). Cocher une unité décoche « Tout le programme » ;
 * tout décocher le recoche ; cocher les sept unités de la grille y revient aussi (cleSelection fait foi) ; toucher
 * « Tout le programme » décoche les unités. Rend une liste neuve.
 */
export function basculerSelection(selection, id) {
  if (id === 'tout') return [];
  if (!IDS_DES_UNITES.includes(id)) throw new Error(`Unité inconnue : ${id}`);
  const apres = selection.includes(id) ? selection.filter((x) => x !== id) : [...selection, id];
  return cleSelection(apres) === 'tout' ? [] : apres;
}

/** La ligne sous les cases : « 45 mots », ou la phrase qui dit quoi faire si la sélection est injouable. */
export function ligneDeSelection(selection, vocabulaire) {
  const jouable = selectionJouable(selection, vocabulaire);
  return {
    texte: jouable ? texteMots(motsDe(selection, vocabulaire).length) : `Il faut au moins ${MOTS_MINIMUM} mots : ajoute une catégorie.`,
    jouable,
  };
}

// ---- La médaille (DOM, partagée avec l'écran de fin) --------------------------------------------

/** La pastille d'une médaille : son nom en texte, sa couleur par classe (bronze, argent, or). */
export const pastilleMedaille = (medaille) => creer('span', `medaille ${medaille}`, nomMedaille(medaille));

// ---- L'écran ----------------------------------------------------------------------------------

let selection = []; // « Tout le programme » au départ ; vit autant que la page
let racineBranchee = null;

// Une pastille par case : un vrai <input type="checkbox"> (clavier, lecteur d'écran) dans un <label> que le CSS habille.
function dessinerLesPastilles(racine) {
  const cases = [{ id: 'tout', titre: 'Tout le programme' }, ...UNITES.map((u) => ({ id: u.id, titre: u.titre }))];
  racine.querySelector('#defis-pastilles').replaceChildren(...cases.map(({ id, titre }) => {
    const entree = creer('input');
    entree.type = 'checkbox';
    entree.dataset.unite = id;
    entree.addEventListener('change', () => {
      selection = basculerSelection(selection, id);
      majSelection(racine);
    });
    const coche = creer('span', 'defi-coche');
    coche.innerHTML = COCHE;
    const etiquette = creer('label', 'defi-pastille');
    // Une espace entre le nom et le nombre : le flex ne la montre pas, mais le nom accessible de la case se lit « Compter 10 ».
    etiquette.append(entree, coche, creer('span', 'defi-pastille-nom', titre), ' ', creer('span', 'defi-pastille-nombre', String(motsDe(id === 'tout' ? [] : [id], VOCABULAIRE).length)));
    return etiquette;
  }));
}

// Ce qui dépend de la sélection : les cases cochées, la ligne des mots, les boutons Jouer, le record de chaque carte.
function majSelection(racine) {
  for (const entree of racine.querySelectorAll('#defis-pastilles input')) entree.checked = cocheeDans(selection, entree.dataset.unite);
  const ligne = ligneDeSelection(selection, VOCABULAIRE);
  racine.querySelector('#defis-mots').textContent = ligne.texte;
  const etat = etatCourant();
  for (const carte of racine.querySelectorAll('.defi-carte')) {
    const mode = carte.dataset.mode;
    carte.querySelector('.defi-jouer').disabled = !ligne.jouable;
    carte.querySelector('.defi-record').textContent = texteRecord(mode, etat.defis.records[mode]?.[cleSelection(selection)]);
  }
}

function brancher(racine) {
  dessinerLesPastilles(racine);
  for (const carte of racine.querySelectorAll('.defi-carte')) {
    carte.querySelector('.defi-jouer').addEventListener('click', () => lancerDefi(carte.dataset.mode, selection));
  }
}

/** À appeler à chaque affichage de #defis. */
export function afficherDefis(racine) {
  if (racineBranchee !== racine) {
    racineBranchee = racine;
    brancher(racine);
  }
  afficherBandeaux(racine.querySelector('#defis-bandeaux'));
  const etat = etatCourant();
  for (const carte of racine.querySelectorAll('.defi-carte')) {
    const medaille = medailleDe(etat, carte.dataset.mode);
    const place = carte.querySelector('.defi-medaille');
    place.hidden = medaille === null;
    place.replaceChildren(...(medaille === null ? [] : [pastilleMedaille(medaille)]));
  }
  majSelection(racine);
}
