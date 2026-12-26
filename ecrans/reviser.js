// Kihapp, ecrans/reviser.js (V2) : l'écran #reviser, quatre carrés avec l'élève et sa pancarte, et l'image d'un carré (aussi
// ceux de « Lexique en images »). Les carrés de Réviser sont écrits dans index.html ; leurs images sont posées ici, à
// l'affichage, jamais par un src dans le HTML : le navigateur la demanderait avant que ce code tourne, et un échec passerait
// sans écouteur, avec son icône d'image cassée.

import { creer } from './session.js';

/**
 * Pose l'image d'un carré sous sa planche. Illisible (hors ligne à la première visite) : elle s'en va, le carré garde son
 * fond, son nom et son lien, et l'image se redemande à l'affichage suivant. Arrivée : la zone le dit (`image-prete`).
 */
export function poserLImageDuCarre(zone, fichier) {
  if (zone.querySelector('img')) return;
  const image = Object.assign(creer('img'), { alt: '', decoding: 'async' });
  image.addEventListener('error', () => image.remove());
  image.addEventListener('load', () => zone.classList.add('image-prete'));
  image.src = fichier;
  zone.prepend(image);
}

export function afficherReviser(racine) {
  for (const zone of racine.querySelectorAll('[data-image]')) poserLImageDuCarre(zone, zone.dataset.image);
}
