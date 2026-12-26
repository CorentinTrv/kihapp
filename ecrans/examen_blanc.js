// Kihapp, ecrans/examen_blanc.js (lot E2) : l'écran #examen-blanc, l'épreuve de lexique du 30/01 jouée à l'avance.
// L'élève choisit sur quoi il s'examine (« Sur ce que j'ai vu » ou « Comme le jour J »), répond à 5 termes à voix haute sans
// rien voir, puis les réponses s'affichent d'un coup et il se note lui-même : Su 2, Hésité 1, Pas su 0, sur 10 en tout.
//
// Deux règles qui ne se discutent pas :
//   1. Aucune réponse n'est dans la page pendant les questions : la carte ne porte que la question, et la liste de notation se
//      construit seulement quand les réponses arrivent. Les termes vivent dans la variable `examen` du module, jamais dans un attribut.
//   2. Une seule écriture, au toucher de « Valider ma note » (moteur/examen_blanc.js : noterExamen, puis enregistrer). Quitter,
//      recharger ou laisser l'app être tuée en plein examen n'écrit rien. L'examen ne touche pas à la série de jours.
//
// Le tirage et la note sont dans moteur/examen_blanc.js (pur, testé). Ici : le DOM et quelques textes purs (moi_test.js les garde).
// Tout texte venu du vocabulaire passe par textContent, jamais par innerHTML.

import { VOCABULAIRE } from '../contenu/vocabulaire.js';
import { derniersExamens, motsDuLexique, motsVus, NOMBRE_DE_TERMES, noterExamen, tirerExamen } from '../moteur/examen_blanc.js';
import { afficherBandeaux, aujourdhui, creer, enregistrer, etatCourant, graineNeuve, marquerSiLongue } from './session.js';

export const TEXTE_PAS_ASSEZ_DE_MOTS = `Il faut avoir vu au moins ${NOMBRE_DE_TERMES} mots en leçon.`;

const POINTS_MAX = NOMBRE_DE_TERMES * 2;

/** Un « Suivant » touché moins de 300 ms après l'affichage d'une question ne la fait pas sauter (double toucher du doigt) : bien en dessous du temps qu'il faut pour dire un terme à voix haute. */
export const DELAI_ANTI_DOUBLE_TOUCHER_MS = 300;
const NOTES = [
  { valeur: 2, mot: 'Su', nom: 'su, 2 points' },
  { valeur: 1, mot: 'Hésité', nom: 'hésité, 1 point' },
  { valeur: 0, mot: 'Pas su', nom: 'pas su, 0 point' },
];
const CONSIGNES = { 'fr-ko': 'Comment dit-on en coréen ?', 'ko-fr': 'Que veut dire ce mot ?' };

// ---- Les textes purs ---------------------------------------------------------------------------

/** Le compte sous un bouton de départ : « 14 mots », « 1 mot », « 0 mot ». */
export const motsDuCompte = (nombre) => `${nombre} mot${nombre > 1 ? 's' : ''}`;

const SERIES = { vus: 'Sur ce que tu as vu', tout: 'Comme le jour J', avant: 'Avant, sur 45 mots' };

/** La série en toutes lettres, pour l'historique et le sous-titre du résultat ('avant' : les examens d'avant la v24). */
export const typeEnToutesLettres = (serie) => SERIES[serie];

/** « Sur ce que tu as vu : 6, 8 sur 10 » : vide tant qu'il y a moins de deux notes (rien à comparer). */
export const ligneDerniersExamens = (sur, notes) => (notes.length < 2 ? '' : `${typeEnToutesLettres(sur)} : ${notes.join(', ')} sur ${POINTS_MAX}`);

/** Ce que l'examen a fait aux boîtes : `vus` termes sur 5 étaient déjà dans les leçons, les autres n'ont pas bougé. */
export function phraseSurLesBoites(vus) {
  if (vus === 0) return "Aucun de ces mots n'est encore dans tes leçons : rien n'a bougé.";
  if (vus === NOMBRE_DE_TERMES) return 'Tes mots ont suivi ta note.';
  const restants = NOMBRE_DE_TERMES - vus;
  const autres = restants === 1 ? "Le dernier n'est pas encore dans tes leçons, il n'a pas bougé." : `Les ${restants} autres ne sont pas encore dans tes leçons, ils n'ont pas bougé.`;
  return `Tes mots déjà vus ont suivi ta note. ${autres}`;
}

/** Le bouton orange du départ (v24) : « Comme le jour J » quand les 28 mots du Lexique ont tous été vus, sinon « Sur ce que j'ai vu ». */
export const boutonPrincipal = (etat, vocabulaire) => (motsDuLexique(vocabulaire).every((id) => Object.hasOwn(etat.elements, id)) ? 'tout' : 'vus');

/** Vrai si « Suivant » arrive trop tôt après l'affichage de la question (`depuis` : l'heure de l'affichage, null si aucune). Pur. */
export const tropTotPourSuivant = (depuis, maintenant) => depuis != null && maintenant - depuis < DELAI_ANTI_DOUBLE_TOUCHER_MS;

// ---- L'état de la session ----------------------------------------------------------------------

// L'examen en cours : { sur, termes, rang, notes, valide, depuis }, ou null (écran de départ). `rang` : le terme posé pendant les questions ; `depuis` : l'heure (performance.now) où il a été affiché.
let examen = null;
let racineBranchee = null;

/** Oublie l'examen en cours et vide ce qui a été construit : appelé à chaque départ de l'écran, aucune réponse ne reste dans la page. */
export function oublierExamenBlanc() {
  examen = null;
  if (racineBranchee === null) return;
  racineBranchee.querySelector('#eb-termes').replaceChildren();
  racineBranchee.querySelector('#eb-resultat-lignes').replaceChildren();
  racineBranchee.querySelector('#eb-mot').textContent = '';
  racineBranchee.querySelector('#eb-hangeul').textContent = '';
}

// ---- Le DOM ------------------------------------------------------------------------------------

const PANNEAUX = ['eb-depart', 'eb-question', 'eb-notation', 'eb-resultat'];

function montrerPanneau(racine, id) {
  for (const panneau of PANNEAUX) racine.querySelector(`#${panneau}`).hidden = panneau !== id;
  // L'en-tête (la croix, la barre) sert au départ et aux questions ; le résultat a son propre « Retour ».
  racine.querySelector('#eb-tete').hidden = id === 'eb-resultat';
  const enQuestions = id === 'eb-question';
  racine.querySelector('#eb-barre').hidden = !enQuestions;
  racine.querySelector('#eb-compte').hidden = !enQuestions;
  window.scrollTo(0, 0);
}

// Un texte et, à côté, son hangeul (lang="ko") quand le mot en a un.
function faceDuTerme(texte, hangeul) {
  const p = creer('p', 'eb-face', texte);
  if (hangeul) {
    const coreen = creer('span', 'eb-hangeul', hangeul);
    coreen.lang = 'ko';
    p.append(' ', coreen);
  }
  return p;
}

// La question posée et la réponse attendue d'un terme, chacune avec son hangeul de son côté (celui du mot accompagne la graphie).
const questionDuTerme = (t) => faceDuTerme(t.question, t.sens === 'ko-fr' ? t.hangeul : '');
const reponseDuTerme = (t) => faceDuTerme(t.reponse, t.sens === 'fr-ko' ? t.hangeul : '');

function afficherDepart(racine) {
  const vus = motsVus(etatCourant(), VOCABULAIRE);
  const assez = vus.length >= NOMBRE_DE_TERMES;
  const bouton = racine.querySelector('#eb-vus');
  bouton.disabled = !assez;
  // Un seul bouton orange : l'autre est blanc.
  const principal = boutonPrincipal(etatCourant(), VOCABULAIRE);
  bouton.classList.toggle('principal', principal === 'vus');
  racine.querySelector('#eb-tout').classList.toggle('principal', principal === 'tout');
  racine.querySelector('#eb-vus-compte').textContent = motsDuCompte(vus.length);
  racine.querySelector('#eb-vus-manque').hidden = assez;
  racine.querySelector('#eb-vus-manque').textContent = TEXTE_PAS_ASSEZ_DE_MOTS;
  racine.querySelector('#eb-tout-compte').textContent = `Les ${motsDuLexique(VOCABULAIRE).length} mots du Lexique de ta feuille`;
  afficherBandeaux(racine.querySelector('#eb-depart-bandeaux'));
  montrerPanneau(racine, 'eb-depart');
}

// ---- Les questions : une par écran, jamais une réponse ----

function afficherQuestion(racine) {
  const terme = examen.termes[examen.rang];
  const dernier = examen.rang === NOMBRE_DE_TERMES - 1;
  racine.querySelector('#eb-compte').textContent = `Terme ${examen.rang + 1} sur ${NOMBRE_DE_TERMES}`;
  const barre = racine.querySelector('#eb-barre');
  barre.setAttribute('aria-valuenow', String(examen.rang));
  barre.firstElementChild.style.transform = `scaleX(${examen.rang / NOMBRE_DE_TERMES})`;
  racine.querySelector('#eb-consigne').textContent = CONSIGNES[terme.sens];
  const mot = racine.querySelector('#eb-mot');
  mot.textContent = terme.question;
  marquerSiLongue(mot, terme.question); // une longue définition ne pousse pas « Suivant » hors de l'écran
  // Le hangeul n'accompagne la question qu'en coréen vers français : en français vers coréen, c'est la réponse.
  racine.querySelector('#eb-hangeul').textContent = terme.sens === 'ko-fr' ? terme.hangeul : '';
  racine.querySelector('#eb-suivant').textContent = dernier ? 'Voir les réponses' : 'Suivant';
  examen.depuis = performance.now();
}

function commencer(racine, sur) {
  const etat = etatCourant();
  const parmi = sur === 'vus' ? motsVus(etat, VOCABULAIRE) : motsDuLexique(VOCABULAIRE);
  if (sur === 'vus' && parmi.length < NOMBRE_DE_TERMES) return;
  examen = { sur, termes: tirerExamen({ graine: graineNeuve(), vocabulaire: VOCABULAIRE, parmi }), rang: 0, notes: Array(NOMBRE_DE_TERMES).fill(null), valide: false, depuis: null };
  montrerPanneau(racine, 'eb-question');
  afficherQuestion(racine);
  racine.querySelector('#eb-consigne').focus({ preventScroll: true });
}

function suivant(racine) {
  if (examen === null || examen.rang >= NOMBRE_DE_TERMES || tropTotPourSuivant(examen.depuis, performance.now())) return;
  examen.rang += 1;
  if (examen.rang < NOMBRE_DE_TERMES) afficherQuestion(racine);
  else afficherNotation(racine);
}

// ---- La notation : les 5 réponses d'un coup, une note par terme, modifiable jusqu'à la validation ----

const compteNotes = () => examen.notes.filter((n) => n !== null).length;

function majTotal(racine) {
  const faits = compteNotes();
  const complet = faits === NOMBRE_DE_TERMES;
  racine.querySelector('#eb-total').textContent = complet
    ? `${examen.notes.reduce((somme, n) => somme + n, 0)} sur ${POINTS_MAX}`
    : `${faits} terme${faits > 1 ? 's' : ''} noté${faits > 1 ? 's' : ''} sur ${NOMBRE_DE_TERMES}`;
  racine.querySelector('#eb-total').classList.toggle('complet', complet);
  racine.querySelector('#eb-valider').disabled = !complet || examen.valide;
}

function noter(racine, rang, valeur) {
  if (examen === null || examen.valide) return; // la note est figée dès la validation
  examen.notes[rang] = valeur;
  for (const bouton of racine.querySelectorAll(`#eb-termes [data-terme="${rang}"] .eb-note`)) {
    bouton.setAttribute('aria-pressed', String(Number(bouton.dataset.note) === valeur));
  }
  majTotal(racine);
}

function carteDeNotation(racine, terme, rang) {
  const boutons = NOTES.map(({ valeur, mot, nom }) => {
    const bouton = creer('button', 'eb-note', `${mot} · ${valeur}`);
    bouton.type = 'button';
    bouton.dataset.note = String(valeur);
    bouton.setAttribute('aria-pressed', 'false');
    bouton.setAttribute('aria-label', `Terme ${rang + 1} : ${nom}`);
    bouton.addEventListener('click', () => noter(racine, rang, valeur));
    return bouton;
  });
  const groupe = creer('div', 'eb-notes');
  groupe.setAttribute('role', 'group');
  groupe.setAttribute('aria-label', `Note du terme ${rang + 1}`);
  groupe.append(...boutons);
  const carte = creer('li', 'eb-terme');
  carte.dataset.terme = String(rang);
  const reponse = reponseDuTerme(terme);
  reponse.classList.add('eb-reponse');
  carte.append(creer('p', 'eb-terme-numero', `Terme ${rang + 1}`), questionDuTerme(terme), reponse, groupe);
  return carte;
}

function afficherNotation(racine) {
  racine.querySelector('#eb-termes').replaceChildren(...examen.termes.map((terme, rang) => carteDeNotation(racine, terme, rang)));
  majTotal(racine);
  montrerPanneau(racine, 'eb-notation');
  racine.querySelector('#eb-notation-titre').focus({ preventScroll: true });
}

// ---- La validation : l'unique écriture ----

function valider(racine) {
  if (examen === null || examen.valide || compteNotes() < NOMBRE_DE_TERMES) return;
  examen.valide = true; // avant tout : un second toucher n'écrit rien
  racine.querySelector('#eb-valider').disabled = true;
  const etat = etatCourant();
  const dejaVus = examen.termes.filter((t) => Object.hasOwn(etat.elements, t.id)).length;
  const { etat: suivantEtat, total } = noterExamen(etat, examen.termes, examen.notes, aujourdhui(), examen.sur);
  enregistrer(suivantEtat);
  afficherBandeaux(racine.querySelector('#eb-resultat-bandeaux')); // après enregistrer : une écriture refusée ne se sait qu'une fois tentée
  afficherResultat(racine, total, dejaVus);
}

function ligneDeResultat(terme, note) {
  const textes = creer('div', 'eb-ligne-textes');
  textes.append(questionDuTerme(terme), reponseDuTerme(terme));
  textes.lastChild.classList.add('eb-reponse');
  const points = creer('p', 'eb-ligne-points', `${note} / 2`);
  const ligne = creer('li', `eb-ligne eb-ligne-${note}`);
  ligne.append(textes, points);
  return ligne;
}

function afficherResultat(racine, total, dejaVus) {
  racine.querySelector('#eb-resultat-score').textContent = `${total} sur ${POINTS_MAX}`;
  racine.querySelector('#eb-resultat-type').textContent = typeEnToutesLettres(examen.sur);
  racine.querySelector('#eb-resultat-lignes').replaceChildren(...examen.termes.map((terme, rang) => ligneDeResultat(terme, examen.notes[rang])));
  racine.querySelector('#eb-resultat-boites').textContent = phraseSurLesBoites(dejaVus);
  const historique = ligneDerniersExamens(examen.sur, derniersExamens(etatCourant(), examen.sur, VOCABULAIRE));
  racine.querySelector('#eb-historique').hidden = historique === '';
  racine.querySelector('#eb-historique-ligne').textContent = historique;
  montrerPanneau(racine, 'eb-resultat');
  racine.querySelector('#eb-resultat-titre').focus({ preventScroll: true });
}

// ---- L'écran ----------------------------------------------------------------------------------

function brancher(racine) {
  racine.querySelector('#eb-quitter').addEventListener('click', () => { location.hash = '#reviser'; });
  racine.querySelector('#eb-vus').addEventListener('click', () => commencer(racine, 'vus'));
  racine.querySelector('#eb-tout').addEventListener('click', () => commencer(racine, 'tout'));
  racine.querySelector('#eb-suivant').addEventListener('click', () => suivant(racine));
  racine.querySelector('#eb-valider').addEventListener('click', () => valider(racine));
  racine.querySelector('#eb-refaire').addEventListener('click', () => {
    oublierExamenBlanc();
    afficherDepart(racine);
  });
}

/** À appeler à chaque affichage de #examen-blanc : toujours l'écran de départ, un examen laissé en route ne se reprend pas. */
export function afficherExamenBlanc(racine) {
  if (racineBranchee !== racine) {
    racineBranchee = racine;
    brancher(racine);
  }
  oublierExamenBlanc();
  afficherDepart(racine);
}
