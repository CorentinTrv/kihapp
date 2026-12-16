// Kihapp, ecrans/images.js (lots I1 et I1b) : l'écran #images, « Lexique en images ».
// Les positions de la grille du club, par famille. Chaque fiche : le nom (fftda) en titre, la définition (fr) dessous, puis deux
// vues carrées côte à côte, de face et de dessus. Rien ne bouge : chaque dessin est fait une fois, à l'ouverture de l'écran
// (aucune boucle, aucun minuteur). Les poses, les familles et les textes sont dans contenu/images.js ; index.html ne fournit que le conteneur.
//
// Le bonhomme est celui de l'onglet Poomsae (animation/rendu.js : makeProj, figureSvg), mais la scène n'est pas celle de renderScene,
// qui dessine aussi les barres du dojang et la flèche du regard : ici ni barres, ni flèche, ni fantôme, ni libellés.
// - De face : le bonhomme entier et ses deux pieds, un trait de sol fin dessous.
// - De dessus : les PIEDS et le trait des épaules, rien d'autre (ni tête, ni torse, ni bras, qui couvriraient les pieds). Le trait des
//   épaules est ce qui fait lire « une largeur d'épaules » contre « un pied d'écart ».

import { f1, footPts, joints } from '../animation/geometrie.js';
import { cameraDe, figureSvg, makeProj } from '../animation/rendu.js';
import {
  CAMERA_TROIS_QUARTS, FAMILLES, LEGENDE_DESSUS, LEGENDE_FACE, LEGENDE_TROIS_QUARTS, MENTION_BIENTOT, MENTION_BRAS, motDeLaFiche, POSES,
} from '../contenu/images.js';
import { creer } from './session.js';

// Le cadrage de chaque vue dans la scène de 600 x 400 (centrée sur le bassin). De face : celui des images fixes de l'onglet Poomsae.
// De dessus : un carré plus serré, pour que les pieds se lisent sur un téléphone.
const CADRAGE_FACE = '130 50 340 330';
const CADRAGE_DESSUS = '190 95 220 220';

// La caméra ne suit jamais le buste (follow: false) : les poses sont déjà de face, sauf Kyorugui Jounbi dont les pieds sont rangés sur
// l'axe de la salle, que la vue de dessus doit garder droit.
const MIROIR = cameraDe('miroir', false);
const DESSUS = cameraDe('dessus', false);

const pointsSvg = (P, pts) => pts.map((p) => { const q = P(p); return `${f1(q[0])},${f1(q[1])}`; }).join(' ');

const piedSvg = (P, pied, cote) => `<polygon class="foot${cote}" points="${pointsSvg(P, footPts(pied.x, pied.z, pied.a, pied.lift))}"/>`;
const piedsSvg = (P, frame) => piedSvg(P, frame.feet.L, 'l') + piedSvg(P, frame.feet.R, 'r');

/** La vue de face : un trait de sol, les deux pieds, le bonhomme. Rend le contenu d'un <svg>. */
export function sceneDeFace(frame, camera) {
  const pr = makeProj(frame, { ...camera, follow: false });
  const [x, , z] = pr.anchor;
  const a = pr.P([x - 0.55, 0, z]), b = pr.P([x + 0.55, 0, z]);
  const sol = `<line class="sol" x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}"/>`;
  return `<g>${sol}${piedsSvg(pr.P, frame)}</g><g>${figureSvg(joints(frame), pr)}</g>`;
}

/** La vue de dessus : les deux pieds et le trait entre les deux épaules, projeté au sol. Rend le contenu d'un <svg>. */
export function sceneDessus(frame) {
  const pr = makeProj(frame, DESSUS);
  const J = joints(frame);
  const g = pr.P([J.shL[0], 0, J.shL[2]]), d = pr.P([J.shR[0], 0, J.shR[2]]);
  const epaules = `<line class="epaules" x1="${f1(g[0])}" y1="${f1(g[1])}" x2="${f1(d[0])}" y2="${f1(d[1])}"/>`;
  return `<g>${piedsSvg(pr.P, frame)}${epaules}</g>`;
}

/** Une vue : le dessin dans un cadre carré posé sur le tapis, et sa légende (puis, s'il y en a une, sa note) dessous. */
function vue(nom, scene, cadrage, legende, note = null) {
  const cadre = creer('span', 'img-cadre');
  cadre.setAttribute('role', 'img');
  cadre.setAttribute('aria-label', `${nom}, ${legende.toLowerCase()}`);
  cadre.innerHTML = `<svg viewBox="${cadrage}" aria-hidden="true" focusable="false">${scene}</svg>`;
  const legendeVue = creer('figcaption', '', legende);
  if (note !== null) legendeVue.append(creer('span', 'img-note', note));
  const figure = creer('figure', 'img-vue');
  figure.append(cadre, legendeVue);
  return figure;
}

function carteDeFiche(f) {
  const mot = motDeLaFiche(f);
  const frame = POSES[f.mot];
  const vues = creer('div', 'img-vues');
  vues.append(
    vue(mot.fftda, sceneDeFace(frame, f.troisQuarts ? CAMERA_TROIS_QUARTS : MIROIR), CADRAGE_FACE, f.troisQuarts ? LEGENDE_TROIS_QUARTS : LEGENDE_FACE),
    vue(mot.fftda, sceneDessus(frame), CADRAGE_DESSUS, LEGENDE_DESSUS, f.noteDessus),
  );
  const carte = creer('article', 'img-fiche');
  carte.append(creer('h4', 'img-nom', mot.fftda), creer('p', 'img-definition', mot.fr), vues);
  if (f.brasAValider) carte.append(creer('p', 'img-mention', MENTION_BRAS));
  return carte;
}

function famille(f) {
  const section = creer('section', 'img-famille');
  section.append(creer('h3', '', f.titre));
  if (f.fiches.length === 0) section.append(creer('p', 'img-bientot', MENTION_BIENTOT));
  else section.append(...f.fiches.map(carteDeFiche));
  return section;
}

export function afficherImages(racine) {
  racine.querySelector('#img-familles').replaceChildren(...FAMILLES.map(famille));
}
