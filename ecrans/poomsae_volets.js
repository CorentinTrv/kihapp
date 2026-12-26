// Kihapp, ecrans/poomsae_volets.js (V2-2) : les quatre feuilles de Poomsae, des <dialog> montants sur le modèle de
// ecrans/guide.js. Ici : ouvrir, fermer (« Fermer », le voile, Échap, le changement d'écran), rendre le focus, placer
// « Vue et voix » sous la scène, et écrire la grille et le mode d'emploi. Les images, la carte vivante et ce que fait un
// toucher restent à ecrans/poomsae.js, qui tient la figure et l'instant.

import { aLEcran, EMPLOI, PRONONCIATION, SCHEMA, SOURCE_KUKKIWON } from '../contenu/il_jang_courts.js';

const PAR_PARTIE = 6;
// La place gardée sous la scène pour « Vue et voix » : sous ce seuil, la scène rétrécit, élève entier.
const PLACE_DE_LA_FEUILLE = 200;
// La durée des gardes de app.js : un second appui arrivé avant n'a pas été visé.
const GARDE_MS = 400;

// « quart de tour » et « pas en avant » ne se coupent pas en bout de ligne.
const insecables = (tour) => tour.replace(/quart de tour|pas en avant/g, (bout) => bout.replaceAll(' ', '\u00a0'));

const tuile = (donnee, num, nom, tour) => `<button type="button" class="tuile" ${donnee} aria-current="false"><span class="photo"><span class="num">${num}</span></span><span>${nom}<small>${tour}</small></span></button>`;

/** La grille des mouvements, par parties de six, puis « Baro » ; `nomDe` rend le nom d'un mouvement. */
export function htmlDeLaGrille(mouvements, nomDe) {
  const tuiles = mouvements.map((m, i) => tuile(`data-i="${i}"`, m.numeroKukkiwon, nomDe(m), insecables(m.precision)));
  tuiles.push(tuile('data-bout="fin"', 'Fin', 'Baro', 'demi-tour, retour à la position de départ'));
  let html = '';
  for (let debut = 0; debut < mouvements.length; debut += PAR_PARTIE) {
    const fin = Math.min(debut + PAR_PARTIE, mouvements.length);
    const de = tuiles.slice(debut, fin === mouvements.length ? tuiles.length : fin);
    html += `<h4>Partie ${debut / PAR_PARTIE + 1} <small>du ${debut + 1} au ${fin}</small></h4><div class="grille">${de.join('')}</div>`;
  }
  return html;
}

/** Le mode d'emploi : les textes de contenu/il_jang_courts.js, et la place des trois images du premier mouvement. */
export function htmlDeLAide() {
  const p = (texte) => `<p>${aLEcran(texte)}</p>`;
  const bloc = (titre, etapes) => `<h4>${aLEcran(titre)}</h4><ol class="etapes">${etapes.join('')}</ol>`;
  const sansPieds = EMPLOI.sansPieds.etapes.map((e, i) => {
    const points = e.points.map((x) => `<li>${aLEcran(x)}</li>`).join('');
    return `<li><span class="photo" data-aide="${i}" aria-hidden="true"></span>${p(e.texte)}${points && `<ul>${points}</ul>`}</li>`;
  });
  const larges = (etapes) => etapes.map((texte) => `<li class="large">${p(texte)}</li>`);
  const { titre, paragraphes } = EMPLOI.aPropos;
  return bloc(EMPLOI.sansPieds.titre, sansPieds)
    + bloc(EMPLOI.avecPieds.titre, larges(EMPLOI.avecPieds.etapes))
    + bloc(EMPLOI.retenir.titre, larges(EMPLOI.retenir.etapes))
    + `<details class="plus"><summary>${aLEcran(titre)}</summary>${paragraphes.map(p).join('')}`
    + `<p><span lang="ko">태극 1장</span>. ${aLEcran(PRONONCIATION)}</p>${p(SCHEMA)}${p(SOURCE_KUKKIWON)}</details>`;
}

// La page remonte pour poser la scène en haut, la feuille commence dessous. Peu de place : la scène rétrécit dans les
// deux sens (ses proportions ne changent pas) le temps de la feuille.
function placerSousLaScene(feuille, scene) {
  scene.style.width = scene.style.marginInline = '';
  scene.scrollIntoView({ block: 'start', behavior: 'instant' });
  const { top, width, height } = scene.getBoundingClientRect();
  const hauteur = innerHeight - PLACE_DE_LA_FEUILLE - top;
  if (height > hauteur) {
    scene.style.width = `${width * hauteur / height}px`;
    scene.style.marginInline = 'auto';
  }
  feuille.style.maxHeight = `${innerHeight - scene.getBoundingClientRect().bottom}px`;
}

/**
 * Branche les feuilles de l'écran. `scene` : le cadre de l'élève, que « Vue et voix » ne cache jamais ; `redessiner` :
 * à appeler dès que la scène change de taille ou qu'une feuille s'ouvre. Rend `ouvrir(feuille, bouton)`.
 */
export function installerLesFeuilles(racine, { scene, redessiner }) {
  const vue = racine.querySelector('#vue-feuille');
  let declencheur = null;
  let ouverteA = -Infinity;
  // Le second appui d'un double appui tombe sur la feuille qui monte : il la refermerait, ou lancerait un mouvement.
  // Le clavier passe (click sans detail).
  const tropTot = (e) => {
    if (e.timeStamp - ouverteA >= GARDE_MS || (e.type === 'click' && e.detail === 0)) return;
    e.preventDefault();
    e.stopImmediatePropagation(); // le voile écoute sur la feuille elle-même
  };
  const fermerTout = () => racine.querySelectorAll('dialog[open]').forEach((f) => f.close());

  racine.querySelectorAll('dialog.feuille').forEach((feuille) => {
    for (const type of ['touchstart', 'mousedown', 'click']) feuille.addEventListener(type, tropTot, { capture: true, passive: false });
    feuille.querySelector('.feuille-fermer').addEventListener('click', () => feuille.close());
    // Le voile : un appui qui arrive sur la feuille elle-même, hors de sa boîte.
    feuille.addEventListener('click', (e) => {
      if (e.target !== feuille) return;
      const b = feuille.getBoundingClientRect();
      if (e.clientY < b.top || e.clientX < b.left || e.clientX > b.right) feuille.close();
    });
    feuille.addEventListener('close', () => {
      if (feuille.open) return; // rouverte avant que la fermeture ne s'annonce
      removeEventListener('hashchange', fermerTout);
      scene.style.width = scene.style.marginInline = feuille.style.maxHeight = '';
      declencheur?.focus({ preventScroll: true }); // le focus revient là où la feuille a été ouverte
      redessiner();
    });
  });
  // Téléphone couché ou redressé, « Vue et voix » ouverte : replacée.
  addEventListener('resize', () => { if (vue.open) { placerSousLaScene(vue, scene); redessiner(); } });

  return {
    ouvrir(feuille, bouton) {
      if (feuille.open) return;
      declencheur = bouton;
      if (feuille === vue) placerSousLaScene(vue, scene);
      // Le geste « retour » du téléphone change d'écran : une feuille cachée laisserait tout le reste de la page inerte.
      addEventListener('hashchange', fermerTout);
      feuille.showModal();
      ouverteA = performance.now();
      feuille.querySelector('.feuille-corps').scrollTop = 0;
      redessiner();
    },
  };
}
