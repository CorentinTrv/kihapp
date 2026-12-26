// Kihapp, ecrans/images.js (lots I1, I1b, I2a et T1) : l'écran #images, « Lexique en images ».
// Les positions et les gestes de la grille du club, par famille, chaque famille étant un menu déroulant fermé (v9). Chaque fiche : le nom (fftda)
// en titre, la définition (fr) dessous, puis
// - pour une position : deux vues carrées côte à côte, l'image de l'élève (« De face » ou « De trois quarts ») et, de dessus,
//   les pieds en bâtons, immobiles ;
// - pour un geste : l'image fixe de l'élève, et son « Rejouer » qui le fait bouger sous la même vue (ecrans/gestes.js,
//   cadreEnBoucle : l'élève en 3D, ou les bâtons), une seule fiche à la fois ; un mouvement d'Il Jang ou une technique hors poomsae (animation/techniques.js),
//   parfois avec un bouton « De face » ;
// - pour un coup de pied que le moteur n'anime pas (T3) : deux images fixes légendées, puis une phrase.
// Avec le réglage « Bâtons » (v22, P1), les images laissent la place aux dessins en bâtons et les boucles partent seules.
// Rien n'est dessiné et rien ne tourne tant que le menu est fermé : à chaque ouverture ses fiches se dessinent, à chaque fermeture elles
// partent du DOM, ce qui éteint leurs boucles (une boucle ne sait pas qu'un <details> fermé la cache, mais elle s'arrête dès que son
// cadre quitte la page). Les poses, les familles et les textes sont dans contenu/images.js ; index.html ne fournit que le conteneur.
//
// Au-dessus des menus (v24), le panneau « L'épreuve Techniques » : il tire une technique de bras et une de jambes
// (moteur/tirage.js) et « Voir le geste » mène à la fiche, dans le menu de sa famille. Rien n'est gardé.
//
// Les bâtons des positions : le bonhomme est celui de l'onglet Poomsae (animation/rendu.js : makeProj, figureSvg), mais la scène n'est pas celle de
// renderScene, qui dessine aussi les barres du dojang et la flèche du regard : ici ni barres, ni flèche, ni fantôme, ni libellés.
// (Les gestes animés, eux, passent par cadreEnBoucle, comme en leçon ; en bâtons, le CSS masque seulement le pied fantôme.)
// - De face (ou de trois quarts) : le bonhomme entier et ses deux pieds, un trait de sol fin dessous.
// - De dessus : les PIEDS et le trait des épaules, rien d'autre (ni tête, ni torse, ni bras, qui couvriraient les pieds). Le trait des
//   épaules est ce qui fait lire « une largeur d'épaules » contre « un pied d'écart ».

import { f1, footPts, joints } from '../animation/geometrie.js';
import { cameraDe, figureSvg, makeProj } from '../animation/rendu.js';
import { chronologieDeTechnique, techniqueEnPoomsae } from '../animation/techniques.js';
import {
  annonceDuTirage, CAMERA_DE_FACE, CAMERA_TROIS_QUARTS, FAMILLES, imageDeFace, LEGENDE_DESSUS, LEGENDE_FACE, LEGENDE_TROIS_QUARTS, ligneBientot,
  ligneSansTirage, listesDeLEpreuve, MENTION_BRAS, motDeLaFiche, nombreDeFiches, POSES, TIRAGE,
} from '../contenu/images.js';
import { LIBELLE_DE_FACE, TECHNIQUES, VUE_DE_FACE } from '../contenu/techniques.js';
import { creerAlea } from '../moteur/aleatoire.js';
import { tirerEpreuve } from '../moteur/tirage.js';
import { cadreEnBoucle, montreLEleve, poserLImage } from './gestes.js';
import { creer, creerMenu, graineNeuve } from './session.js';

// Le cadrage de chaque vue dans la scène de 600 x 400 (centrée sur le bassin). De face : celui des images fixes de l'onglet Poomsae.
// De dessus : un carré plus serré, pour que les pieds se lisent sur un téléphone.
const CADRAGE_FACE = '116 24 368 356';
const CADRAGE_DESSUS = '190 95 220 220';

// La caméra ne suit jamais le buste (follow: false) : les poses sont déjà de face, sauf Kyorugui Jounbi dont les pieds sont rangés sur
// l'axe de la salle, que la vue de dessus doit garder droit.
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

/** Une vue : un cadre carré posé sur le tapis, que `remplir` garnit, et sa légende (puis, s'il y en a une, sa note) dessous. */
function vue(nom, legende, remplir, note = null) {
  const cadre = creer('span', 'img-cadre');
  cadre.setAttribute('role', 'img');
  cadre.setAttribute('aria-label', `${nom}, ${legende.toLowerCase()}`);
  remplir(cadre);
  const legendeVue = creer('figcaption', '', legende);
  if (note !== null) legendeVue.append(creer('span', 'img-note', note));
  const figure = creer('figure', 'img-vue');
  figure.append(cadre, legendeVue);
  return figure;
}

// Le nom (fftda) et la définition (fr) d'une fiche, dans une carte vide.
function carteNommee(mot) {
  const carte = creer('article', 'img-fiche');
  carte.append(creer('h4', 'img-nom', mot.fftda), creer('p', 'img-definition', mot.fr));
  return carte;
}

function carteDePosition(f) {
  const mot = motDeLaFiche(f);
  const frame = POSES[f.mot];
  const vues = creer('div', 'img-vues');
  const dessin = (scene, cadrage) => `<svg viewBox="${cadrage}" aria-hidden="true" focusable="false">${scene}</svg>`;
  const face = sceneDeFace(frame, f.troisQuarts ? CAMERA_TROIS_QUARTS : CAMERA_DE_FACE);
  vues.append(
    // L'élève, et les bâtons à sa place (réglage « Bâtons », image absente).
    vue(mot.fftda, f.troisQuarts ? LEGENDE_TROIS_QUARTS : LEGENDE_FACE, (c) => poserLImage(c, f.image, () => dessin(face, CADRAGE_FACE))),
    vue(mot.fftda, LEGENDE_DESSUS, (c) => { c.innerHTML = dessin(sceneDessus(frame), CADRAGE_DESSUS); }, f.noteDessus),
  );
  const carte = carteNommee(mot);
  carte.append(vues);
  if (f.brasAValider) carte.append(creer('p', 'img-mention', MENTION_BRAS));
  return carte;
}

// Un coup de pied en images fixes (T3). Les bâtons n'ont pas ces gestes : l'image reste avec le réglage « Bâtons » ; absente ou
// illisible, sa vue s'en va, cadre et légende ensemble (une légende seule ne dit rien), la phrase reste.
function imageDeCoup(cadre, fichier) {
  const image = Object.assign(creer('img'), { alt: '', decoding: 'async', width: 480, height: 480 });
  image.addEventListener('error', () => cadre.closest('figure').remove());
  image.src = fichier;
  cadre.append(image);
}

function carteDeCoup(f) {
  const mot = motDeLaFiche(f);
  const vues = creer('div', 'img-vues');
  vues.append(...f.images.map(({ fichier, legende }) => vue(mot.fftda, legende, (c) => imageDeCoup(c, fichier))));
  const carte = carteNommee(mot);
  carte.append(vues, creer('p', 'img-mention', f.phrase));
  return carte;
}

// Les fiches de geste de l'écran et leur cadre ; celle qui joue. Avec l'élève à l'image, une seule bouge à la fois.
const LECTEURS = new WeakMap();
let enLecture = null;

/**
 * Fait jouer le geste d'une fiche depuis le début ; la fiche qui jouait redevient son image. `carte` : un .img-fiche de geste
 * d'un menu ouvert, avec son « Rejouer » (pas un coup de pied en images fixes). Exportée : le tirage de la v24 l'appellera,
 * sans toucher à gestes.js.
 */
export function jouerLaFiche(carte) {
  if (enLecture !== carte && montreLEleve()) LECTEURS.get(enLecture)?.arreter();
  enLecture = carte;
  LECTEURS.get(carte).lancer();
}

// Une fiche de geste : un mouvement d'Il Jang, ou une technique hors poomsae. Si la technique a une vue de face, un bouton à
// deux états la montre : le cadre est remplacé par le même geste, image et boucle, sous cette vue.
function carteDeGeste(f) {
  const mot = motDeLaFiche(f);
  const carte = carteNommee(mot);
  const t = TECHNIQUES.find((x) => x.id === f.geste);
  const chrono = t && chronologieDeTechnique(t.id); // sinon la chronologie d'Il Jang, celle de la leçon
  const source = t && techniqueEnPoomsae(t.id); // et ses paumes
  const cadre = (v, image) => {
    const montre = cadreEnBoucle(f.geste, mot.fftda, { chrono, source, vue: v, image, depart: f.depart, aLaDemande: true, auToucher: () => jouerLaFiche(carte) });
    LECTEURS.set(carte, montre);
    return montre;
  };
  const vueDeLaFiche = f.vue ?? t.vue;
  let montre = cadre(vueDeLaFiche, f.image);
  carte.append(montre.tapis);
  if (t?.deFace) {
    const bouton = creer('button', 'bouton img-face', LIBELLE_DE_FACE);
    bouton.type = 'button';
    bouton.setAttribute('aria-pressed', 'false');
    bouton.addEventListener('click', () => {
      const deFace = bouton.getAttribute('aria-pressed') === 'false';
      const jouait = montre.joue();
      montre.arreter();
      const suivant = cadre(deFace ? VUE_DE_FACE : vueDeLaFiche, deFace ? imageDeFace(f) : f.image);
      montre.tapis.replaceWith(suivant.tapis);
      montre = suivant;
      bouton.setAttribute('aria-pressed', String(deFace));
      if (jouait) jouerLaFiche(carte); // la nouvelle vue repart du début d'une boucle
    });
    carte.append(bouton);
  }
  if (t?.phraseDeFace) carte.append(creer('p', 'img-mention', t.phraseDeFace));
  if (t?.phrase) carte.append(creer('p', 'img-mention', t.phrase));
  if (f.mention) carte.append(creer('p', 'img-mention', f.mention));
  return carte;
}

// Un menu de famille : fermé, il ne contient que son résumé. L'événement toggle suit chaque ouverture et chaque fermeture : on vide le menu
// (les boucles de l'ouverture précédente s'éteignent avec leurs cadres), puis, s'il est ouvert, on dessine ses fiches et la ligne « Bientôt ».
function famille(f) {
  const menu = creerMenu('img-famille', f.titre, nombreDeFiches(f));
  const resume = menu.firstElementChild;
  menu.addEventListener('toggle', () => {
    menu.replaceChildren(resume);
    if (!menu.open) return;
    menu.append(...f.fiches.map((x) => (x.images ? carteDeCoup(x) : x.geste === undefined ? carteDePosition(x) : carteDeGeste(x))));
    const bientot = ligneBientot(f);
    if (bientot !== null) menu.append(creer('p', 'img-bientot', bientot));
  });
  return menu;
}

// ---- Le tirage de l'épreuve Techniques (v24) ----------------------------------------------------------------------
// Sa garde du doigt vit ici, pas dans app.js : le tirage doit pouvoir se retirer seul.
const GARDE_MS = 400;
// L'heure du dernier affichage de l'écran ou du dernier tirage, et celle du défilement de « Voir le geste ».
let tirageA = 0, defileA = -Infinity;
// Un toucher à moins de 400 ms est le second d'un double appui. Comme dans app.js, on compare l'heure de l'appui, et un clic
// sans appui (detail 0 : le clavier) passe.
const tropTot = (e, depuis) => e.detail !== 0 && e.timeStamp - depuis < GARDE_MS;

// Après « Voir le geste » la page a défilé sous le doigt : il tomberait sur « Rejouer » ou refermerait le menu.
function ignorerApresLeDefilement(e) {
  if (!tropTot(e, defileA)) return;
  e.preventDefault();
  e.stopPropagation();
}

// Ouvre le menu (les fiches se posent à son « toggle », en différé), amène la fiche en haut et la fait jouer comme « Rejouer ».
function voirLeGeste(menu, rang) {
  const montrer = () => {
    const carte = menu.querySelectorAll('.img-fiche')[rang];
    carte.scrollIntoView({ behavior: 'instant', block: 'start' });
    defileA = performance.now();
    const nom = carte.querySelector('.img-nom');
    nom.tabIndex = -1;
    nom.focus({ preventScroll: true });
    // Avec « Bâtons » les fiches bougent seules : on ne lance rien de plus. Une image fixe (Bandal, Nelyeu, Mireu) ou « Réduire
    // les animations » : rien ne part, et la fiche qui jouait redevient image.
    if (!montreLEleve()) return;
    if (LECTEURS.has(carte) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) jouerLaFiche(carte);
    else LECTEURS.get(enLecture)?.arreter();
  };
  if (menu.open && menu.querySelector('.img-fiche')) montrer();
  else {
    menu.addEventListener('toggle', montrer, { once: true });
    menu.open = true;
  }
}

function boutonSimple(classe, texte, auClic) {
  const bouton = creer('button', classe, texte);
  bouton.type = 'button';
  bouton.addEventListener('click', auClic);
  return bouton;
}

// Le bloc d'un membre tiré, avec son « Voir le geste » ; sa famille incomplète : la phrase qui le dit, sans bouton.
function blocTire(membre, fiche, manquants, menus) {
  const bloc = creer('div', 'img-tire');
  if (!fiche) {
    bloc.append(creer('p', 'img-definition', ligneSansTirage(membre, manquants)));
    return bloc;
  }
  const nom = motDeLaFiche(fiche).fftda;
  const famille = FAMILLES.findIndex((f) => f.fiches.includes(fiche));
  const voir = boutonSimple('bouton', TIRAGE.voir, () => voirLeGeste(menus[famille], FAMILLES[famille].fiches.indexOf(fiche)));
  voir.setAttribute('aria-label', `${TIRAGE.voir} : ${nom}`);
  bloc.append(creer('p', 'img-nom', `${TIRAGE[membre]} : ${nom}`), creer('p', 'img-definition', TIRAGE.repetitions), voir);
  return bloc;
}

// Le panneau, neuf à chaque affichage de l'écran : son hasard et le tirage d'avant ne vivent pas plus longtemps.
function panneauDuTirage(menus) {
  const alea = creerAlea(graineNeuve());
  const listes = listesDeLEpreuve();
  let precedent = null;
  const annonce = creer('p', 'img-annonce');
  annonce.setAttribute('role', 'status');
  const resultat = creer('div');
  const tirer = boutonSimple('bouton principal', TIRAGE.tirer, (e) => {
    if (tropTot(e, tirageA)) return;
    tirageA = e.timeStamp;
    precedent = tirerEpreuve({ bras: listes.bras.fiches, jambes: listes.jambes.fiches, precedent, alea });
    resultat.replaceChildren(
      ...['bras', 'jambes'].map((membre) => blocTire(membre, precedent[membre], listes[membre].manquants, menus)),
      creer('p', 'img-mention', TIRAGE.fiche),
    );
    annonce.textContent = annonceDuTirage(precedent, listes);
  });
  return [creer('h3', '', TIRAGE.titre), creer('p', 'reglage-aide', TIRAGE.explication), creer('p', 'reglage-aide', TIRAGE.prudence), tirer, annonce, resultat];
}

export function afficherImages(racine) {
  tirageA = performance.now();
  const menus = FAMILLES.map(famille);
  racine.querySelector('#img-familles').replaceChildren(...menus);
  racine.querySelector('#img-tirage').replaceChildren(...panneauDuTirage(menus));
  racine.addEventListener('click', ignorerApresLeDefilement, true); // le même écouteur à chaque fois : posé une seule fois
}
