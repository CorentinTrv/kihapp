// Kihapp, ecrans/defi_fin.js (lots D2 et D3 des Défis) : l'écran #defi-fin, la fin d'une partie.
// Ti (jalon si le record est battu, erreur si le score est nul, sinon réussite), « Nouveau record ! » ou « Partie finie »,
// le score en grand, les bonnes réponses (et en Chrono la meilleure suite), la ligne du record, la médaille et la marche
// suivante (sur « Tout le programme » seulement), puis les mots ratés avec leur sens. « Rejouer » relance le même mode sur
// la même sélection, avec une nouvelle graine et le décompte.
//
// La médaille est celle du score de CETTE partie ; le record et sa médaille, eux, sont sur la page des Défis.
// D3 : au Défi du jour, « Bonnes réponses » dit « 18 sur 20 » ; une seconde tentative du jour ne compte pas (« Pour le plaisir »,
// ni record ni médaille ni marche) et « Rejouer » devient « Rejouer pour le plaisir ». Une série relevée par un lien dit si le
// score à battre l'a été. « Partager » envoie le score et un lien qui rejoue la même série (navigator.share, sinon le
// presse-papiers, sinon pas de bouton).
// Les textes sont des fonctions pures (defis_test.js les garde).

import { VOCABULAIRE } from '../contenu/vocabulaire.js';
import { QUESTIONS_DU_JOUR, SEUILS_MEDAILLES, cleSelection, medaille } from '../moteur/defi.js';
import { fabriquerLien } from '../moteur/defi_lien.js';
import { defiTermine, lancerDefi } from './defi_jeu.js';
import { nomDuMode, pastilleMedaille, suffixeDeSelection, texteScore } from './defis.js';
import { afficherBandeaux, creer } from './session.js';
import { svgTi } from './ti.js';

const TAILLE_TI = 120;
const POUR_LA_MEDAILLE = { bronze: 'le bronze', argent: "l'argent", or: "l'or" };

/** L'état de Ti : jalon si le record est battu, erreur si le score est nul, sinon réussite. */
export const etatTiDeFin = (score, recordBattu) => (recordBattu ? 'jalon' : score === 0 ? 'erreur' : 'reussite');

/** Le titre de l'écran. */
export const titreDeFin = (recordBattu) => (recordBattu ? 'Nouveau record !' : 'Partie finie');

/**
 * La ligne du record : « Ancien record : 280 points » quand il vient d'être battu, « Ton record : 340 points » sinon.
 * `ancienRecord` est le record d'avant la partie (0 s'il n'y en avait pas : rien à citer, la ligne est vide).
 */
export function ligneDuRecord(mode, recordBattu, ancienRecord) {
  if (ancienRecord === 0) return '';
  return `${recordBattu ? 'Ancien record' : 'Ton record'} : ${texteScore(mode, ancienRecord)}`;
}

/** Une seconde tentative du Défi du jour : « Pour le plaisir : ton score du jour reste 340 points. » (le score qui compte). */
export const ligneDejaJoue = (pointsDuJour) => `Pour le plaisir : ton score du jour reste ${texteScore('jour', pointsDuJour)}.`;

/** Une série relevée par un lien : « Score à battre : 340 points. Tu l'as battu ! » ; rien sans lien. */
export function ligneABattre(mode, aBattre, score) {
  if (aBattre === null) return '';
  const issue = score > aBattre ? "Tu l'as battu !" : score < aBattre ? 'Pas cette fois.' : 'Égalité !';
  return `Score à battre : ${texteScore(mode, aBattre)}. ${issue}`;
}

/** La médaille gagnée par ce score, sur « Tout le programme » seulement (liste vide ou les sept unités de la grille). */
export const medailleDeLaPartie = (mode, selection, score) => (cleSelection(selection) === 'tout' ? medaille(mode, score) : null);

/** La marche suivante : « Encore 40 points pour le bronze. » ; null à partir de l'or. */
export function marcheSuivante(mode, score) {
  const seuils = SEUILS_MEDAILLES[mode];
  const prochaine = ['bronze', 'argent', 'or'].find((nom) => score < seuils[nom]);
  return prochaine ? `Encore ${texteScore(mode, seuils[prochaine] - score)} pour ${POUR_LA_MEDAILLE[prochaine]}.` : null;
}

/** Les mots ratés, avec le nom du club (fftda) et le sens (fr). Un id inconnu échoue en se nommant. */
export function motsARevoir(ids, vocabulaire) {
  return ids.map((id) => {
    const mot = vocabulaire.find((e) => e.id === id);
    if (!mot) throw new Error(`Mot raté inconnu : ${id}`);
    return { fftda: mot.fftda, fr: mot.fr };
  });
}

// ---- Le partage (texte pur, puis le geste) ---------------------------------------------------

export const TEXTE_COPIE = 'Copié. Colle-le dans un message.';

/** La phrase partagée. `jour` ('AAAA-MM-JJ') et `justes` ne servent qu'au Défi du jour. */
export function phraseDePartage({ mode, selection, score, justes, jour }) {
  const invitation = 'À toi de faire mieux !';
  if (mode === 'jour') {
    const [, mois, jj] = jour.split('-');
    return `Kihapp, ${nomDuMode(mode)} du ${jj}/${mois} : ${texteScore(mode, score)}, ${justes} sur ${QUESTIONS_DU_JOUR}. ${invitation}`;
  }
  return `Kihapp, ${nomDuMode(mode)}${suffixeDeSelection(selection)} : ${texteScore(mode, score)}. ${invitation}`;
}

/** Comment partager avec ce navigateur : 'partage' (la feuille du téléphone), 'copie' (le presse-papiers) ou null (pas de bouton). */
export function moyenDePartage(nav) {
  if (typeof nav?.share === 'function') return 'partage';
  return typeof nav?.clipboard?.writeText === 'function' ? 'copie' : null;
}

// La phrase puis, sur une ligne à part, le lien qui rejoue la même série. Au Défi du jour, c'est la tentative qui COMPTE qu'on partage.
function messageDePartage(termine) {
  const { mode, selection, graine, jour, bilan, compte } = termine;
  const score = mode === 'jour' ? compte.points : bilan.score;
  const justes = mode === 'jour' ? compte.justes : bilan.justes;
  const lien = fabriquerLien(location.origin + location.pathname, { mode, graine, selection, score, jour });
  return `${phraseDePartage({ mode, selection, score, justes, jour })}\n${lien}`;
}

// Un refus ou une annulation de l'élève (la feuille fermée) n'est pas une erreur : rien à montrer.
async function partager(racine) {
  const message = messageDePartage(defiTermine());
  if (moyenDePartage(navigator) === 'partage') {
    try {
      await navigator.share({ text: message });
    } catch { /* annulé ou refusé */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(message);
    racine.querySelector('#defi-fin-copie').textContent = TEXTE_COPIE;
  } catch { /* le navigateur a refusé : pas de « Copié » */ }
}

let racineBranchee = null;

function brancher(racine) {
  racine.querySelector('#defi-rejouer').addEventListener('click', () => {
    const { mode, selection } = defiTermine();
    lancerDefi(mode, selection);
  });
  racine.querySelector('#defi-partager').addEventListener('click', () => partager(racine));
}

/** À appeler à chaque affichage de #defi-fin, une partie finie existant (le routeur le garantit). */
export function afficherFinDefi(racine) {
  if (racineBranchee !== racine) {
    racineBranchee = racine;
    brancher(racine);
  }
  const { mode, selection, bilan, recordBattu, ancienRecord, dejaJoue, compte, aBattre } = defiTermine();
  const chrono = mode === 'chrono';
  const duJour = mode === 'jour';
  afficherBandeaux(racine.querySelector('#defi-fin-bandeaux'));

  racine.querySelector('#defi-fin-ti').innerHTML = svgTi(etatTiDeFin(bilan.score, recordBattu), { taille: TAILLE_TI });
  racine.querySelector('#defi-fin-titre').textContent = titreDeFin(recordBattu);
  racine.querySelector('#defi-fin-score').textContent = texteScore(mode, bilan.score);
  racine.querySelector('#defi-fin-justes').textContent = duJour ? `${bilan.justes} sur ${QUESTIONS_DU_JOUR}` : String(bilan.justes);
  racine.querySelector('#defi-fin-suite-carte').hidden = !chrono;
  racine.querySelector('#defi-fin-suite').textContent = String(bilan.meilleureSuite);
  racine.querySelector('#defi-fin-record').textContent = dejaJoue ? ligneDejaJoue(compte.points) : ligneDuRecord(mode, recordBattu, ancienRecord);
  racine.querySelector('#defi-fin-abattre').textContent = ligneABattre(mode, aBattre, bilan.score);

  // Une tentative du jour qui ne compte pas ne gagne ni médaille ni marche : elle ne change rien au score du jour.
  const gagnee = dejaJoue ? null : medailleDeLaPartie(mode, selection, bilan.score);
  const marche = !dejaJoue && cleSelection(selection) === 'tout' ? marcheSuivante(mode, bilan.score) : null;
  const place = racine.querySelector('#defi-fin-medaille');
  place.hidden = gagnee === null;
  place.replaceChildren(...(gagnee === null ? [] : [pastilleMedaille(gagnee)]));
  racine.querySelector('#defi-fin-marche').textContent = marche ?? '';

  racine.querySelector('#defi-rejouer').textContent = duJour ? 'Rejouer pour le plaisir' : 'Rejouer';
  racine.querySelector('#defi-partager').hidden = moyenDePartage(navigator) === null;
  racine.querySelector('#defi-fin-copie').textContent = '';

  const lignes = motsARevoir(bilan.rates, VOCABULAIRE);
  racine.querySelector('#defi-fin-revoir').hidden = lignes.length === 0;
  racine.querySelector('#defi-fin-liste').replaceChildren(...lignes.map(({ fftda, fr }) => {
    const ligne = creer('li', 'defi-revoir-ligne');
    ligne.append(creer('span', 'defi-revoir-nom', fftda), creer('span', 'defi-revoir-sens', fr));
    return ligne;
  }));
}
