// Kihapp, ecrans/pret.js (lot P2, v14) : l'écran #pret, « Prêt pour l'examen ».
// Les 45 mots de la grille du club rangés par état (dits sans aide, dits avec hésitation, ratés à revoir, reconnus,
// pas encore vus),
// puis les dernières notes d'examen blanc. On y arrive depuis le résumé de l'accueil (#acc-pret) et on y revient.
// Lecture seule : cet écran n'écrit rien dans l'état. Les états viennent de moteur/pret_examen.js (lot P1),
// qui ne lit que etat.elements ; les notes d'examen blanc ne servent qu'à la section du bas, jamais à ranger un mot.
//
// Chaque état est un menu fermé (patron du Lexique) et un menu vide n'est pas affiché. Chaque mot est une ligne
// du Lexique (graphie, hangeul, français), sans l'étiquette de boîte : le menu dit déjà l'état.
//
// afficherPret(racine) est appelé à chaque affichage de l'écran : l'état change à chaque leçon.

import { VOCABULAIRE } from '../contenu/vocabulaire.js';
import { derniersExamens, NOMBRE_DE_TERMES } from '../moteur/examen_blanc.js';
import { ETATS_DU_MOT, tableauPret, texteBarre } from '../moteur/pret_examen.js';
import { motsDuCompte, typeEnToutesLettres } from './examen_blanc.js';
import { creer, creerMenu, etatCourant } from './session.js';

/** Le titre du menu de chaque état. */
export const LIBELLES_DES_ETATS = {
  'sans-aide': 'Dits sans aide',
  hesite: 'Dits avec hésitation',
  rate: 'Ratés, à revoir',
  reconnu: 'Reconnus',
  'pas-vu': 'Pas encore vus',
};

const POINTS_MAX = NOMBRE_DE_TERMES * 2;

/** « Comme le jour J : 3, 6 sur 10 » ; une seule note s'écrit aussi ; rien si aucun examen de cette série. */
export const ligneDesExamens = (sur, notes) => (notes.length === 0 ? '' : `${typeEnToutesLettres(sur)} : ${notes.join(', ')} sur ${POINTS_MAX}`);

function ligneDuMot(mot) {
  const nom = creer('span', 'lex-nom');
  const ko = creer('span', 'lex-ko', mot.hangeul);
  ko.lang = 'ko';
  nom.append(creer('span', 'lex-fftda', mot.fftda), ko);
  const li = creer('li', 'lex-mot');
  li.append(nom, creer('span', 'lex-fr', mot.fr));
  return li;
}

function menuDEtat(etat, mots) {
  const liste = creer('ul', 'lex-liste');
  liste.append(...mots.map(ligneDuMot));
  const menu = creerMenu('pret-groupe', LIBELLES_DES_ETATS[etat], motsDuCompte(mots.length));
  menu.dataset.etat = etat;
  menu.append(liste);
  return menu;
}

function afficherExamens(racine, etat) {
  const lignes = ['tout', 'vus', 'avant'].map((serie) => ligneDesExamens(serie, derniersExamens(etat, serie, VOCABULAIRE))).filter(Boolean);
  racine.querySelector('#pret-examens-liste').replaceChildren(...lignes.map((texte) => creer('li', '', texte)));
  racine.querySelector('#pret-examens-vide').hidden = lignes.length > 0;
  racine.querySelector('#pret-examen-lien').hidden = lignes.length > 0;
}

export function afficherPret(racine) {
  const etat = etatCourant();
  const { total, comptes, mots } = tableauPret(etat, VOCABULAIRE);
  const vocabulaire = new Map(VOCABULAIRE.map((m) => [m.id, m]));
  racine.querySelector('#pret-phrase').textContent = texteBarre(comptes, total);
  const menus = ETATS_DU_MOT
    .filter((e) => comptes[e] > 0)
    .map((e) => menuDEtat(e, mots.filter((m) => m.etat === e).map((m) => vocabulaire.get(m.id))));
  racine.querySelector('#pret-menus').replaceChildren(...menus);
  afficherExamens(racine, etat);
}
