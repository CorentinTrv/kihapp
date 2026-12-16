// Kihapp, ecrans/examen.js (lot grille du club) : l'écran #examen, « Ceinture jaune ».
// La grille du club (9e keup adulte) recopiée telle quelle : quatre épreuves et leurs points, puis le seuil
// d'admission. Rien n'y est ajouté (complément 3 : pas de « Dans Kihapp », pas de « Au dojang »). Lecture
// seule : aucun état lu ni écrit, pas de date d'examen. Le texte vit ici, d'un seul bloc, pour que moi_test.js
// le garde mot pour mot ; index.html ne fournit que les conteneurs.

import { creer } from './session.js';

export const TITRE_EXAMEN = 'Ceinture jaune';
export const SOUS_TITRE_EXAMEN = '9e keup (adulte)';

// Une épreuve : nom, points, puis une ou deux lignes de la grille (le contenu, puis le critère).
export const BLOCS_EXAMEN = [
  { nom: 'Poumse', points: '20 points', lignes: ['Taegeuk Il Jang.', 'Diagramme, exécution.'] },
  {
    nom: 'Techniques',
    points: '20 points',
    lignes: [
      '1 enchaînement technique membres supérieurs imposé 6 fois en avançant. 1 enchaînement technique membres inférieurs imposé 6 fois en avançant.',
      'Connaissance, application, kihap.',
    ],
  },
  { nom: 'Face à face', points: '20 points', lignes: ['Kyorugui : 1 round, touches légères.', 'Déplacements, variétés pieds/poings.'] },
  { nom: 'Lexique', points: '10 points', lignes: ['5 terminologies demandées.'] },
];

export const ADMISSION_EXAMEN = 'Admission si total supérieur à 35/70.';
export const SOURCE_EXAMEN = 'Source : grille du club, reçue le 16/12/2026.';

function carte(bloc) {
  const li = creer('li', 'exa-bloc');
  const tete = creer('div', 'exa-tete');
  tete.append(creer('h3', '', bloc.nom), creer('strong', 'exa-points', bloc.points));
  li.append(tete, ...bloc.lignes.map((texte, i) => creer('p', i === 0 ? 'exa-demande' : 'exa-criteres', texte)));
  return li;
}

// Le contenu est fixe : l'écran se remplit une seule fois.
let rempli = false;

export function afficherExamen(racine) {
  if (rempli) return;
  rempli = true;
  racine.querySelector('#exa-titre').textContent = TITRE_EXAMEN;
  racine.querySelector('#exa-sous-titre').textContent = SOUS_TITRE_EXAMEN;
  racine.querySelector('#exa-blocs').replaceChildren(...BLOCS_EXAMEN.map(carte));
  racine.querySelector('#exa-admission').textContent = ADMISSION_EXAMEN;
  racine.querySelector('#exa-source').textContent = SOURCE_EXAMEN;
}
