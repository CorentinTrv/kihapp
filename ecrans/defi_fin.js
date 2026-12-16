// Kihapp, ecrans/defi_fin.js (lot D2 des Défis) : l'écran #defi-fin, la fin d'une partie.
// Ti (jalon si le record est battu, erreur si le score est nul, sinon réussite), « Nouveau record ! » ou « Partie finie »,
// le score en grand, les bonnes réponses (et en Chrono la meilleure suite), la ligne du record, la médaille et la marche
// suivante (sur « Tout le programme » seulement), puis les mots ratés avec leur sens. « Rejouer » relance le même mode sur
// la même sélection, avec une nouvelle graine et le décompte.
//
// La médaille est celle du score de CETTE partie ; le record et sa médaille, eux, sont sur la page des Défis.
// Les textes sont des fonctions pures (defis_test.js les garde).

import { VOCABULAIRE } from '../contenu/vocabulaire.js';
import { SEUILS_MEDAILLES, cleSelection, medaille } from '../moteur/defi.js';
import { defiTermine, lancerDefi } from './defi_jeu.js';
import { pastilleMedaille, texteScore } from './defis.js';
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

let racineBranchee = null;

function brancher(racine) {
  racine.querySelector('#defi-rejouer').addEventListener('click', () => {
    const { mode, selection } = defiTermine();
    lancerDefi(mode, selection);
  });
}

/** À appeler à chaque affichage de #defi-fin, une partie finie existant (le routeur le garantit). */
export function afficherFinDefi(racine) {
  if (racineBranchee !== racine) {
    racineBranchee = racine;
    brancher(racine);
  }
  const { mode, selection, bilan, recordBattu, ancienRecord } = defiTermine();
  const chrono = mode === 'chrono';
  afficherBandeaux(racine.querySelector('#defi-fin-bandeaux'));

  racine.querySelector('#defi-fin-ti').innerHTML = svgTi(etatTiDeFin(bilan.score, recordBattu), { taille: TAILLE_TI });
  racine.querySelector('#defi-fin-titre').textContent = titreDeFin(recordBattu);
  racine.querySelector('#defi-fin-score').textContent = texteScore(mode, bilan.score);
  racine.querySelector('#defi-fin-justes').textContent = String(bilan.justes);
  racine.querySelector('#defi-fin-suite-carte').hidden = !chrono;
  racine.querySelector('#defi-fin-suite').textContent = String(bilan.meilleureSuite);
  racine.querySelector('#defi-fin-record').textContent = ligneDuRecord(mode, recordBattu, ancienRecord);

  const gagnee = medailleDeLaPartie(mode, selection, bilan.score);
  const marche = cleSelection(selection) === 'tout' ? marcheSuivante(mode, bilan.score) : null;
  const place = racine.querySelector('#defi-fin-medaille');
  place.hidden = gagnee === null;
  place.replaceChildren(...(gagnee === null ? [] : [pastilleMedaille(gagnee)]));
  racine.querySelector('#defi-fin-marche').textContent = marche ?? '';

  const lignes = motsARevoir(bilan.rates, VOCABULAIRE);
  racine.querySelector('#defi-fin-revoir').hidden = lignes.length === 0;
  racine.querySelector('#defi-fin-liste').replaceChildren(...lignes.map(({ fftda, fr }) => {
    const ligne = creer('li', 'defi-revoir-ligne');
    ligne.append(creer('span', 'defi-revoir-nom', fftda), creer('span', 'defi-revoir-sens', fr));
    return ligne;
  }));
}
