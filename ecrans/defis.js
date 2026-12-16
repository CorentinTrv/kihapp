// Kihapp, ecrans/defis.js (lots D2 et D3 des Défis) : la page de l'onglet Défis.
// De haut en bas : la carte du Défi du jour (elle ignore « Sur quoi ? », toujours Tout le programme, et dit si le jour est déjà
// joué), puis « Sur quoi ? » : des cases à cocher en pastilles (Tout le programme, les sept unités de la grille, Pour aller plus
// loin) et la ligne qui dit combien de mots on va jouer, puis les cartes Chrono 60 secondes et Sans-faute qu'il commande. Chaque
// carte a son record, la médaille du mode et « Jouer ». La sélection est gardée dans une variable du module : elle survit au
// passage d'un écran à l'autre pendant la session, mais n'est jamais écrite dans l'état.
// D3 : si l'adresse est un lien de défi (#defis?m=...), un encart « On te défie » propose de relever la même série.
//
// Les textes et la règle des cases sont des fonctions pures (defis_test.js les garde) ; le DOM est du HTML fixe
// (index.html) rempli ici. Le titre et le texte des cartes sont du HTML fixe, les noms des unités et leurs nombres de mots
// viennent du contenu (parcours.js, vocabulaire.js), rien n'est recopié.

import { UNITES } from '../contenu/parcours.js';
import { VOCABULAIRE } from '../contenu/vocabulaire.js';
import { MOTS_MINIMUM, QUESTIONS_DU_JOUR, cleSelection, medailleDe, motsDe, selectionJouable } from '../moteur/defi.js';
import { lireLien } from '../moteur/defi_lien.js';
import { lancerDefi } from './defi_jeu.js';
import { afficherBandeaux, aujourdhui, creer, etatCourant } from './session.js';

const COCHE = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const NOMS_DES_MODES = { chrono: 'Chrono 60 secondes', 'sans-faute': 'Sans-faute', jour: 'Défi du jour' };
const TEXTE_DEFI_PASSE = "Ce défi du jour est passé. Joue celui d'aujourd'hui.";
const NOMS_DES_MEDAILLES = { bronze: 'Médaille de bronze', argent: "Médaille d'argent", or: "Médaille d'or" };
const IDS_DES_UNITES = UNITES.map((u) => u.id);

// ---- Les textes (purs) ------------------------------------------------------------------------

/** « 45 mots », « 1 mot » : le singulier va jusqu'à 1, comme en français. */
export const texteMots = (n) => `${n} mot${n > 1 ? 's' : ''}`;

/** Le score d'un mode : « 340 points » (Chrono et Défi du jour), « 12 de suite » (Sans-faute, invariable). */
export const texteScore = (mode, score) => (mode === 'sans-faute' ? `${score} de suite` : `${score} point${score > 1 ? 's' : ''}`);

/** Le nom d'un mode : « Chrono 60 secondes », « Sans-faute », « Défi du jour ». */
export const nomDuMode = (mode) => NOMS_DES_MODES[mode];

/** La sélection nommée : « (Compter, La salle et les gens) », titres dans l'ordre du parcours ; rien pour Tout le programme. */
export function suffixeDeSelection(selection) {
  if (cleSelection(selection) === 'tout') return '';
  return ` (${UNITES.filter((u) => selection.includes(u.id)).map((u) => u.titre).join(', ')})`;
}

/**
 * Ce que dit la carte du Défi du jour. `tentative` : `etat.defis.jour` ({ le, points, justes } ou null). Déjà joué aujourd'hui :
 * la ligne « Aujourd'hui : 340 points, 18 sur 20 » et un bouton secondaire « Rejouer pour le plaisir » ; sinon « Jouer ».
 */
export function carteDuJour(tentative, aujourdhuiJour) {
  const joue = tentative?.le === aujourdhuiJour;
  return {
    ligne: joue ? `Aujourd'hui : ${texteScore('jour', tentative.points)}, ${tentative.justes} sur ${QUESTIONS_DU_JOUR}` : null,
    bouton: joue ? 'Rejouer pour le plaisir' : 'Jouer',
    principal: !joue,
  };
}

/**
 * Le texte de l'encart d'un lien de défi, et s'il se relève. Un lien du jour d'un autre jour est passé : on ne le relève pas.
 * `lien` est ce que lireLien rend, `aujourdhuiJour` le jour d'aujourd'hui ('AAAA-MM-JJ').
 */
export function texteDeLEncart(lien, aujourdhuiJour) {
  if (lien.mode === 'jour' && lien.jour !== aujourdhuiJour) return { texte: TEXTE_DEFI_PASSE, relevable: false };
  const nom = nomDuMode(lien.mode) + suffixeDeSelection(lien.selection);
  return { texte: `On te défie : ${nom}, ${texteScore(lien.mode, lien.score)} à battre.`, relevable: true };
}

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
    const duJour = mode === 'jour'; // toujours sur Tout le programme : ni grisée ni suivie par « Sur quoi ? »
    carte.querySelector('.defi-jouer').disabled = !duJour && !ligne.jouable;
    carte.querySelector('.defi-record').textContent = texteRecord(mode, etat.defis.records[mode]?.[duJour ? 'tout' : cleSelection(selection)]);
  }
}

// La carte du jour : déjà jouée aujourd'hui, elle le dit et ne propose plus que de rejouer pour le plaisir.
function majCarteDuJour(racine, etat) {
  const carte = racine.querySelector('.defi-carte[data-mode="jour"]');
  const dit = carteDuJour(etat.defis.jour, aujourdhui());
  const ligne = carte.querySelector('.defi-aujourdhui');
  ligne.hidden = dit.ligne === null;
  ligne.textContent = dit.ligne ?? '';
  const bouton = carte.querySelector('.defi-jouer');
  bouton.textContent = dit.bouton;
  bouton.classList.toggle('principal', dit.principal);
}

// L'encart « On te défie » : il vient de l'adresse, jamais de l'état. Un lien invalide est retiré de l'adresse sans bruit.
let lienOuvert = null;

function majEncart(racine) {
  const encart = racine.querySelector('#defis-defi');
  lienOuvert = lireLien(location.hash, IDS_DES_UNITES, VOCABULAIRE);
  if (lienOuvert === null && location.hash.includes('?')) history.replaceState(null, '', '#defis');
  encart.hidden = lienOuvert === null;
  if (lienOuvert === null) return;
  const { texte, relevable } = texteDeLEncart(lienOuvert, aujourdhui());
  racine.querySelector('#defis-defi-texte').textContent = texte;
  racine.querySelector('#defis-defi-relever').hidden = !relevable;
}

function fermerEncart(racine) {
  history.replaceState(null, '', '#defis');
  lienOuvert = null;
  racine.querySelector('#defis-defi').hidden = true;
}

function brancher(racine) {
  dessinerLesPastilles(racine);
  for (const carte of racine.querySelectorAll('.defi-carte')) {
    carte.querySelector('.defi-jouer').addEventListener('click', () => lancerDefi(carte.dataset.mode, selection));
  }
  racine.querySelector('#defis-defi-relever').addEventListener('click', () => {
    const { mode, graine, selection: celleDuLien, score } = lienOuvert;
    lancerDefi(mode, celleDuLien, { graine, aBattre: score });
  });
  racine.querySelector('#defis-defi-fermer').addEventListener('click', () => fermerEncart(racine));
}

/** À appeler à chaque affichage de #defis. */
export function afficherDefis(racine) {
  if (racineBranchee !== racine) {
    racineBranchee = racine;
    brancher(racine);
  }
  afficherBandeaux(racine.querySelector('#defis-bandeaux'));
  majEncart(racine);
  const etat = etatCourant();
  majCarteDuJour(racine, etat);
  for (const carte of racine.querySelectorAll('.defi-carte')) {
    const medaille = medailleDe(etat, carte.dataset.mode);
    const place = carte.querySelector('.defi-medaille');
    place.hidden = medaille === null;
    place.replaceChildren(...(medaille === null ? [] : [pastilleMedaille(medaille)]));
  }
  majSelection(racine);
}
