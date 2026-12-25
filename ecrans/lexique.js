// Kihapp, ecrans/lexique.js (lot K9) : l'écran #lexique.
// Tous les mots que Kihapp interroge, groupés par unité dans l'ordre du parcours,
// puis les mots de famille (Seugui, Maki...) qui ne sont jamais interrogés. Chaque groupe est un menu déroulant
// fermé (v9) : son titre et son nombre de mots se lisent sans l'ouvrir, plusieurs peuvent l'être ensemble.
// Chaque mot : graphie FFTDA, français, hangeul en petit, la boîte atteinte
// en clair et, à droite, le haut-parleur qui le dit (ecouter.js, lot S1).
//
// afficherLexique(racine) est appelé à chaque affichage : la boîte atteinte
// vient de l'état courant, qui change à chaque leçon.

import { UNITES } from '../contenu/parcours.js';
import { NOTE_DE_LA_VOIX, VOCABULAIRE } from '../contenu/vocabulaire.js';
import { boutonEcouter, SONS_DISPONIBLES } from './ecouter.js';
import { creer, creerMenu, etatCourant } from './session.js';

// Le nom d'une boîte, le même ici et sur l'écran de fin de leçon (qui l'importe) :
// 1 « À revoir » (un mot raté retombe là, il ne peut pas se lire « Bien parti »),
// 2 « Bien parti », 3 et 4 « En bonne voie », 5 « Acquis ».
export function nomDeLaBoite(boite) {
  if (boite >= 5) return 'Acquis';
  if (boite >= 3) return 'En bonne voie';
  return boite === 2 ? 'Bien parti' : 'À revoir';
}

// Une ligne (lot R8, d'après E2-Lexique) : sur la première ligne la graphie FFTDA, le hangeul et, si le mot est
// interrogé, l'étiquette de sa boîte ; dessous le français. Les boîtes 1 et 2 (nomDeLaBoite dit « À revoir » et
// « Bien parti ») portent la classe « fragile » : la couleur se choisit sur la boîte, jamais sur le texte.
function ligneMot(mot, etat) {
  const li = creer('li', 'lex-mot');
  const nom = creer('span', 'lex-nom');
  const ko = creer('span', 'lex-ko', mot.hangeul);
  ko.lang = 'ko';
  nom.append(creer('span', 'lex-fftda', mot.fftda), ko);
  // Un mot de famille n'est jamais interrogé : aucune boîte à lui donner.
  // Jamais répondu : « Pas encore vu ».
  if (mot.exercice) {
    const suivi = etat.elements[mot.id];
    const fragile = suivi && !(suivi.b >= 3);
    nom.append(creer('span', fragile ? 'lex-boite fragile' : 'lex-boite', suivi ? nomDeLaBoite(suivi.b) : 'Pas encore vu'));
  }
  li.append(nom, creer('span', 'lex-fr', mot.fr));
  if (SONS_DISPONIBLES) {
    const { bouton, ligne } = boutonEcouter(mot);
    li.classList.add('avec-son');
    li.append(bouton, ligne);
    if (NOTE_DE_LA_VOIX[mot.id]) li.append(creer('p', 'lex-note', NOTE_DE_LA_VOIX[mot.id]));
  }
  return li;
}

// « 10 mots », « 1 mot » (en français zéro et un restent au singulier).
const nombreDeMots = (n) => `${n} mot${n > 1 ? 's' : ''}`;

function groupe(titre, mots, etat, sousTitre = '') {
  const liste = creer('ul', 'lex-liste');
  liste.append(...mots.map((m) => ligneMot(m, etat)));
  const menu = creerMenu('lex-groupe', titre, nombreDeMots(mots.length), sousTitre);
  menu.append(liste);
  return menu;
}

export function afficherLexique(racine) {
  const etat = etatCourant();
  const interrogeables = VOCABULAIRE.filter((m) => m.exercice);
  const parUnite = UNITES.map((u) => groupe(u.titre, interrogeables.filter((m) => m.unite === u.id), etat, u.sousTitre));
  const familles = groupe('Les familles de mots', VOCABULAIRE.filter((m) => m.categorie === 'famille'), etat);
  racine.querySelector('#lex-voix').hidden = !SONS_DISPONIBLES;
  racine.querySelector('#lex-groupes').replaceChildren(...parUnite, familles);
}
