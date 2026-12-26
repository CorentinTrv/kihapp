// Kihapp, ecrans/accueil.js (lot K6, refait au lot R7b d'après E2-Accueil) : l'écran #accueil.
// La barre du haut (la série), la bannière de l'unité en cours, le chemin (un rond par
// unité : coche si finie, étoile si ouverte, cadenas si fermée (étoile en mandarine douce si « Tout ouvrir » l'a rendue
// accessible sans que le parcours l'ait ouverte), Ti à côté de la courante,
// une barre de progression), « Réviser », « Mes points faibles », la série et « J'étais au
// cours ». La barre du haut (la ceinture) et sa mise en page sont du HTML
// fixe (index.html) ; les ronds sont dessinés par le CSS.
//
// P2 : le résumé « prêt pour l'examen » (#acc-pret, un lien vers #pret) est en haut, sous les bandeaux.
// M2 : la mission du jour (#acc-mission) est juste dessous : 1 à 3 cases, composées une fois par jour (moteur/mission.js, une seule
// écriture, etat.mission), dont la coche est recalculée à chaque affichage. Une case à faire est un bouton qui lance ce qu'elle dit ;
// une case faite n'est plus un bouton, elle porte sa coche et « fait » dans son nom.
//
// afficherAccueil(racine) est appelé à chaque affichage de l'écran : les parties
// vivantes sont reconstruites à partir de l'état courant. Les gestes de
// « J'étais au cours » sont branchés une seule fois.

import { CEINTURES, DATE_DU_PASSAGE, UNITES } from '../contenu/parcours.js';
import { ELEMENTS } from '../contenu/elements.js';
import { GUIDES } from '../contenu/guides.js';
import { VOCABULAIRE } from '../contenu/vocabulaire.js';
import { ajouterJours } from '../moteur/dates.js';
import { estDu } from '../moteur/leitner.js';
import { etatUnites, pointsFaibles, uniteEnCours } from '../moteur/parcours_logique.js';
import { tableauPret, texteBarre, texteCompteARebours } from '../moteur/pret_examen.js';
import { avecMissionDuJour, idsRestants, suivreMission, texteCase } from '../moteur/mission.js';
import { marquerJour, peutMarquerCours, serieCourante, texteSerie } from '../moteur/serie.js';
import { demanderStockageProtege } from './reglages.js';
import { ouvrirGuide } from './guide.js';
import { afficherBandeaux, aujourdhui, creer, demarrerLecon, enregistrer, etatCourant, leconTerminee } from './session.js';
import { svgTi } from './ti.js';

const CADENAS = '<svg viewBox="0 0 24 24" width="18" height="18" role="img" aria-label="Fermée"><path fill="currentColor" d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1zm2 0h6V8a3 3 0 0 0-6 0v2z"/></svg>';
// Les deux icônes des ronds (chemins de E2-Accueil), dessinées dans la couleur du texte du rond (currentColor).
const COCHE = '<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false"><path d="M8 16 L14 22 L24 10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ETOILE = '<svg viewBox="0 0 32 32" width="36" height="36" aria-hidden="true" focusable="false"><path d="M16 4 L19.5 12 L28 12.6 L21.5 18 L23.6 26.5 L16 22 L8.4 26.5 L10.5 18 L4 12.6 L12.5 12 Z" fill="currentColor"/></svg>';
// Le livre ouvert des boutons « Guide » (un par étape ; chemin de E2-Accueil).
const LIVRE = '<svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true" focusable="false"><path d="M5 7 Q11 5 16 9 Q21 5 27 7 V25 Q21 23 16 27 Q11 23 5 25 Z M16 9 V27" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>';

// Le chevron des cases à faire (celui du résumé), et la coche des cases faites (dessinée dans la couleur du texte du rond).
const CHEVRON = '<svg viewBox="0 0 32 32" width="18" height="18" aria-hidden="true" focusable="false"><path d="M12 7 L21 16 L12 25" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const COCHE_FAITE = '<svg viewBox="0 0 32 32" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 16 L14 22 L24 10" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CONTEXTE_MISSION = { elements: ELEMENTS, vocabulaire: VOCABULAIRE, unites: UNITES, datePassage: DATE_DU_PASSAGE };

let racineBranchee = null;

function lancer(mode, unite = null, ids = null) {
  demarrerLecon(mode, unite, ids);
  location.hash = '#lecon';
}

// Les unités 1 à 7 ont un guide ; l'unité 8 « Pour aller plus loin » n'en a pas (pas de lien « Guide » sur son étape).
const aUnGuide = (uniteId) => GUIDES.some((g) => g.unite === uniteId);

// Le lien « Guide » (livre + mot) de chaque étape, qui rouvre le guide de l'unité. La feuille a toujours sa croix.
function boutonGuide(unite) {
  const guide = creer('button', 'unite-guide');
  guide.type = 'button';
  guide.setAttribute('aria-label', `Guide de l'unité ${unite.titre}`);
  guide.innerHTML = LIVRE; // le dessin est déjà aria-hidden
  guide.append('Guide');
  guide.addEventListener('click', () => ouvrirGuide(unite.id));
  return guide;
}

// Une unité complète : au moins un élément interrogeable, tous acquis.
const estFinie = (unite) => unite.total > 0 && unite.acquis === unite.total;

// Le rond de l'unité : cadenas si inaccessible, coche si finie, étoile sinon (le CSS donne les couleurs et la taille).
function rondUnite(unite) {
  const rond = creer('span', 'unite-rond');
  if (!unite.accessible) {
    const cadenas = creer('span', 'cadenas');
    cadenas.innerHTML = CADENAS;
    rond.append(cadenas);
  } else {
    rond.innerHTML = estFinie(unite) ? COCHE : ETOILE;
  }
  return rond;
}

// L'étiquette à côté du rond : le titre, la barre de progression et le compte « acquis / total ».
function etiquetteUnite(unite) {
  const barre = creer('span', 'barre');
  barre.setAttribute('role', 'progressbar');
  barre.setAttribute('aria-label', unite.titre);
  barre.setAttribute('aria-valuemin', '0');
  barre.setAttribute('aria-valuemax', String(unite.total));
  barre.setAttribute('aria-valuenow', String(unite.acquis));
  const rempli = creer('span', 'barre-rempli');
  rempli.style.transform = `scaleX(${unite.total === 0 ? 0 : unite.acquis / unite.total})`;
  barre.append(rempli);
  const suivi = creer('span', 'unite-suivi');
  suivi.append(barre, creer('span', 'unite-compte', `${unite.acquis} / ${unite.total}`));
  const etiquette = creer('span', 'unite-etiquette');
  etiquette.append(creer('span', 'unite-titre', unite.titre));
  if (unite.sousTitre) etiquette.append(creer('span', 'unite-sous-titre', unite.sousTitre));
  etiquette.append(suivi);
  return etiquette;
}

// `courante` : la dernière unité ouverte par le parcours, celle où l'élève en est (une seule, avec Ti à côté de son rond).
// `libre` : fermée par le parcours mais accessible parce que « Tout ouvrir » est allumé ; elle se lance comme une ouverte.
function ligneUnite(unite, courante) {
  const classes = ['unite', unite.ouverte ? 'ouverte' : unite.accessible ? 'libre' : 'fermee'];
  if (estFinie(unite)) classes.push('finie');
  if (courante) classes.push('courante');
  const li = creer('li', classes.join(' '));
  // Accessible : toute la ligne (rond et étiquette) est un seul bouton. Fermée : la même ligne, sans bouton.
  let ligne;
  if (unite.accessible) {
    ligne = creer('button', 'unite-ligne unite-bouton');
    ligne.type = 'button';
    ligne.addEventListener('click', () => lancer('unite', unite.id)); // le rond lance la leçon ; le guide a son lien au-dessus
  } else {
    ligne = creer('div', 'unite-ligne');
  }
  ligne.append(rondUnite(unite), etiquetteUnite(unite));
  // Le lien « Guide » est juste au-dessus du rond (le CSS le place dans la grille du li), lisible même sur une étape fermée.
  // Il est frère de la ligne, jamais dedans : pas de bouton dans un bouton.
  if (aUnGuide(unite.id)) li.append(boutonGuide(unite));
  li.append(ligne);
  if (courante) {
    const ti = creer('span', 'unite-ti'); // le dessin est déjà aria-hidden (svgTi)
    ti.innerHTML = svgTi('attente', { taille: 96 });
    li.prepend(ti);
  }
  return li;
}

// La bannière de l'unité en cours, une ligne : « Unité n » et son titre (v24 : le « Guide » est sur le chemin, un par unité).
function banniere(unites, rang) {
  return [creer('p', 'acc-banniere-rang', `Unité ${rang + 1}`), creer('p', 'acc-banniere-titre', unites[rang].titre)];
}

// Éléments vus et à revoir aujourd'hui (la boîte 1 est due le jour même).
function nombreARevoir(etat) {
  return ELEMENTS.filter((e) => e.exercice && etat.elements[e.id] && estDu(etat.elements[e.id], aujourdhui())).length;
}

function bouton(id, texte, mode) {
  const b = creer('button', 'bouton', texte);
  b.type = 'button';
  b.id = id;
  b.addEventListener('click', () => lancer(mode));
  return b;
}

function actions(etat) {
  const gestes = [];
  const aRevoir = nombreARevoir(etat);
  if (aRevoir > 0) gestes.push(bouton('acc-reviser', `Réviser (${aRevoir} à revoir)`, 'revision'));
  if (pointsFaibles(etat, ELEMENTS).length > 0) gestes.push(bouton('acc-faibles', 'Mes points faibles', 'points-faibles'));
  else {
    const rien = creer('p', 'rien-fragile', "Rien de fragile pour l'instant.");
    rien.id = 'acc-rien-fragile';
    gestes.push(rien);
  }
  return gestes;
}

// Le résumé « prêt pour l'examen » (lot P2) : une carte qui est un seul lien vers #pret. La ligne du compte à rebours (cachée une fois
// le passage derrière), la barre des mots dits sans aide et sa phrase. Lecture seule. Le nom du lien dit le compte à rebours puis la phrase.
function remplirPret(racine, etat) {
  const { total, comptes } = tableauPret(etat, VOCABULAIRE);
  const dits = comptes['sans-aide'];
  const passage = texteCompteARebours(aujourdhui(), DATE_DU_PASSAGE);
  const phrase = texteBarre(comptes, total);
  const ligne = racine.querySelector('#acc-pret-passage');
  ligne.hidden = passage === null;
  ligne.textContent = passage ?? '';
  racine.querySelector('#acc-pret-phrase').textContent = phrase;
  const barre = racine.querySelector('#acc-pret-barre');
  barre.setAttribute('aria-valuemax', String(total));
  barre.setAttribute('aria-valuenow', String(dits));
  barre.firstElementChild.style.transform = `scaleX(${total === 0 ? 0 : dits / total})`;
  racine.querySelector('#acc-pret').setAttribute('aria-label', [passage, phrase].filter(Boolean).join('. '));
}

// Ce que lance une case à faire : Réviser et Découvrir les leçons qui existent déjà, À voix haute et Redire la leçon ciblée sur
// leurs mots restants, l'examen blanc son écran.
function lancerCase(c, restants) {
  if (c.type === 'reviser') lancer('revision');
  else if (c.type === 'nouveaux') lancer('unite', c.unite);
  else if (c.type === 'voix' || c.type === 'redire') lancer('ciblee', null, restants);
  else location.hash = '#examen-blanc';
}

// Une case de la mission. Faite : une ligne qui garde son texte d'origine, sa coche, et dont le nom accessible dit « fait ».
// À faire : un bouton pleine largeur ; « À voix haute » et « Redire » à moitié faites comptent les mots qui restent.
function caseDeMission(c, etat) {
  const titreUnite = UNITES.find((u) => u.id === c.unite)?.titre;
  const li = creer('li', c.faite ? 'acc-case faite' : 'acc-case');
  li.dataset.case = c.type;
  const rond = creer('span', 'acc-case-rond');
  rond.setAttribute('aria-hidden', 'true');
  if (c.faite) {
    const texte = texteCase(c, titreUnite);
    const ligne = creer('span', 'acc-case-ligne');
    ligne.setAttribute('role', 'img');
    ligne.setAttribute('aria-label', `${texte}, fait`);
    rond.innerHTML = COCHE_FAITE;
    ligne.append(rond, creer('span', 'acc-case-texte', texte));
    li.append(ligne);
    return li;
  }
  const restants = idsRestants(c, etat, etat.mission.le);
  const avecRestants = c.type === 'voix' || c.type === 'redire';
  const bouton = creer('button', 'acc-case-bouton');
  bouton.type = 'button';
  bouton.append(rond, creer('span', 'acc-case-texte', texteCase(avecRestants ? { ...c, mots: restants } : c, titreUnite)));
  bouton.insertAdjacentHTML('beforeend', CHEVRON);
  bouton.addEventListener('click', () => lancerCase(c, restants));
  li.append(bouton);
  return li;
}

/** Le buste de l'élève dans le bloc de la mission (v24) : concentré tant qu'il reste une case, grand sourire quand elle est remplie. */
export const busteDeLaMission = (remplie) => `bustes/buste-${remplie ? 'sourire' : 'concentre'}.webp`;

// La mission du jour : ses cases, cochées d'après l'état, et la phrase de fin quand tout est fait. Lecture seule : la composition
// du jour a été écrite (ou gardée en mémoire) par afficherAccueil avant d'arriver ici.
function remplirMission(racine, etat) {
  const { cases, remplie } = suivreMission(etat, etat.mission);
  racine.querySelector('#acc-mission').hidden = cases.length === 0;
  racine.querySelector('#acc-mission-cases').replaceChildren(...cases.map((c) => caseDeMission(c, etat)));
  racine.querySelector('#acc-mission-remplie').hidden = !remplie;
  const buste = racine.querySelector('#acc-mission-buste');
  if (buste.getAttribute('src') !== busteDeLaMission(remplie)) buste.setAttribute('src', busteDeLaMission(remplie));
}

function marquerCours(quand) {
  const jour = quand === 'hier' ? ajouterJours(aujourdhui(), -1) : aujourdhui();
  if (!peutMarquerCours(jour, aujourdhui())) return;
  enregistrer(marquerJour(etatCourant(), jour, 'c'));
  afficherAccueil(racineBranchee);
}

function brancherCours(racine) {
  const choix = racine.querySelector('#acc-cours-choix');
  racine.querySelector('#acc-cours').addEventListener('click', () => { choix.hidden = !choix.hidden; });
  for (const b of choix.querySelectorAll('button')) b.addEventListener('click', () => marquerCours(b.dataset.jour));
}

export function afficherAccueil(racine) {
  if (racineBranchee !== racine) {
    racineBranchee = racine;
    brancherCours(racine);
  }
  // La mission du jour se compose avant tout le reste : une seule écriture par jour (`ecrire`), et le bandeau d'une écriture refusée
  // vient après. En lecture seule (schéma plus récent), enregistrer garde la mission en mémoire sans rien écrire.
  const mission = avecMissionDuJour(etatCourant(), aujourdhui(), CONTEXTE_MISSION);
  if (mission.ecrire) enregistrer(mission.etat);
  const etat = etatCourant();
  afficherBandeaux(racine.querySelector('#acc-bandeaux'));
  remplirPret(racine, etat);
  remplirMission(racine, etat);
  racine.querySelector('#acc-ceinture').textContent = CEINTURES[0].titre;
  const unites = etatUnites(etat, ELEMENTS, UNITES);
  const courante = uniteEnCours(unites); // la première unité est toujours ouverte : jamais -1 ; l'unité hors grille n'est jamais la courante
  racine.querySelector('#acc-banniere').replaceChildren(...banniere(unites, courante));
  racine.querySelector('#acc-unites').replaceChildren(...unites.map((u, i) => ligneUnite(u, i === courante)));
  racine.querySelector('#acc-actions').replaceChildren(...actions(etat));
  const phrase = texteSerie(etat, aujourdhui());
  racine.querySelector('#acc-serie').textContent = phrase;
  racine.querySelector('#acc-haut-nombre').textContent = String(serieCourante(etat, aujourdhui()));
  racine.querySelector('#acc-haut-serie').setAttribute('aria-label', phrase);
  racine.querySelector('#acc-cours-choix').hidden = true;
  // Au retour d'une leçon finie, une progression d'au moins un jour vaut d'être protégée (une seule demande).
  if (leconTerminee() && Object.keys(etat.jours).length > 0) demanderStockageProtege();
}
