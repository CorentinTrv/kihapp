// Kihapp, ecrans/images.js (lots I1, I1b, I2a et T1) : l'écran #images, « Lexique en images ».
// Les positions et les gestes de la grille du club, par famille (V2). L'écran montre un carré par famille, l'élève sous sa banderole, puis le
// panneau de l'épreuve. Une famille est un écran à part, à l'adresse #images?f=<id> : son titre, une flèche vers les carrés, ses fiches. Chaque
// fiche : le nom (fftda) en titre, la définition (fr) dessous, puis
// - pour une position : deux vues carrées côte à côte, l'image de l'élève (« De face » ou « De trois quarts ») et, de dessus,
//   les pieds en bâtons, immobiles ;
// - pour un geste : l'image fixe de l'élève, et son « Rejouer » qui le fait bouger sous la même vue (ecrans/gestes.js,
//   cadreEnBoucle : l'élève en 3D, ou les bâtons), une seule fiche à la fois ; un mouvement d'Il Jang ou une technique hors poomsae (animation/techniques.js),
//   parfois avec un bouton « De face » ;
// - pour un coup de pied que le moteur n'anime pas (T3) : deux images fixes légendées, puis une phrase.
// Avec le réglage « Bâtons » (v22, P1), les images laissent la place aux dessins en bâtons et les boucles partent seules.
// Rien n'est dessiné et rien ne tourne hors de la famille ouverte : ses fiches se dessinent à son affichage et partent du DOM quand on la
// quitte, ce qui éteint leurs boucles. Les poses, les familles et les textes sont dans contenu/images.js ; index.html ne fournit que les conteneurs.
//
// Sous les carrés (v24), le panneau « L'épreuve Techniques » : il tire une technique de bras et une de jambes
// (moteur/tirage.js) et « Voir le geste » ouvre la famille et mène à la fiche. Rien n'est gardé au-delà de l'écran : en revenant des
// carrés d'une famille, le tirage est encore là ; en passant par un autre écran, il s'oublie.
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
  adresseDeFamille, annonceDuTirage, CAMERA_DE_FACE, CAMERA_TROIS_QUARTS, CEINTURE_DES_FAMILLES, FAMILLES, familleDeLAdresse, imageDeFace,
  imageDuCarre, LEGENDE_DESSUS, LEGENDE_FACE, LEGENDE_TROIS_QUARTS, ligneBientot, ligneSansTirage, listesDeLEpreuve, MENTION_BRAS, motDeLaFiche,
  POSES, TIRAGE, TITRE_DES_IMAGES,
} from '../contenu/images.js';
import { LIBELLE_DE_FACE, TECHNIQUES, VUE_DE_FACE } from '../contenu/techniques.js';
import { creerAlea } from '../moteur/aleatoire.js';
import { tirerEpreuve } from '../moteur/tirage.js';
import { cadreEnBoucle, montreLEleve, poserLImage } from './gestes.js';
import { poserLImageDuCarre } from './reviser.js';
import { creer, graineNeuve } from './session.js';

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
  carte.append(creer('h3', 'img-nom', mot.fftda), creer('p', 'img-definition', mot.fr));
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
 * de la famille ouverte, avec son « Rejouer » (pas un coup de pied en images fixes). Exportée : le tirage de la v24 l'appelle,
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

// Les fiches de la famille ouverte, puis sa ligne « Bientôt » s'il lui manque des gestes.
function fichesDeLaFamille(f) {
  const cartes = f.fiches.map((x) => (x.images ? carteDeCoup(x) : x.geste === undefined ? carteDePosition(x) : carteDeGeste(x)));
  const bientot = ligneBientot(f);
  if (bientot !== null) cartes.push(creer('p', 'img-bientot', bientot));
  return cartes;
}

// ---- Le tirage de l'épreuve Techniques (v24) ----------------------------------------------------------------------
// Ses deux gardes du doigt vivent ici : un second « Tirer » trop tôt, et le clic d'après le défilement de « Voir le geste ».
// Celle de l'arrivée sur l'écran est dans app.js.
const GARDE_MS = 400;
// L'heure du dernier tirage, et celle du défilement de « Voir le geste ».
let tirageA = 0, defileA = -Infinity;
// Un toucher à moins de 400 ms est le second d'un double appui. Comme dans app.js, on compare l'heure de l'appui, et un clic
// sans appui (detail 0 : le clavier) passe.
const tropTot = (e, depuis) => e.detail !== 0 && e.timeStamp - depuis < GARDE_MS;

// Après « Voir le geste » la page a défilé sous le doigt : il tomberait sur « Rejouer » ou sur la fiche.
function ignorerApresLeDefilement(e) {
  if (!tropTot(e, defileA)) return;
  e.preventDefault();
  e.stopPropagation();
}

// ---- Les carrés et l'écran d'une famille (V2) ---------------------------------------------------------------------
// Pour revenir des carrés d'une famille : la hauteur des carrés et ce qui l'a ouverte (un carré, ou « Voir le geste »).
// `ouvreur` et `aMontrer` portent « Voir le geste » d'un écran à l'autre.
let retour = null, ouvreur = null, aMontrer = null;

function voirLeGeste(bouton, famille, rang) {
  ouvreur = bouton;
  aMontrer = rang;
  location.hash = adresseDeFamille(famille);
}

// La fiche amenée en haut, puis jouée comme par « Rejouer ».
function montrerLaFiche(racine, rang) {
  const carte = racine.querySelectorAll('#img-fiches .img-fiche')[rang];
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
}

// Un carré : la banderole est le nom, elle se lit ; l'image est muette.
function carreDeFamille(f) {
  const lien = creer('a', `carre carre-banderole carre-${f.id}`);
  lien.href = adresseDeFamille(f);
  const zone = creer('span', 'carre-image');
  zone.append(creer('span', 'carre-planche', f.titre));
  poserLImageDuCarre(zone, imageDuCarre(f.id));
  lien.append(zone);
  const li = creer('li');
  li.append(lien);
  return li;
}

// Les carrés et le panneau, neufs à chaque arrivée sur l'écran.
function composerLesCarres(racine) {
  const titre = creer('h3', 'img-ceinture', CEINTURE_DES_FAMILLES);
  titre.id = 'img-ceinture';
  const carres = creer('ul', 'carres');
  carres.setAttribute('aria-labelledby', titre.id);
  carres.append(...FAMILLES.map(carreDeFamille));
  racine.querySelector('#img-familles').replaceChildren(titre, carres);
  racine.querySelector('#img-tirage').replaceChildren(...panneauDuTirage());
}

// Une famille, ou les carrés (null) : le titre, la flèche, et ce qui se voit dessous.
function montrer(racine, famille) {
  racine.querySelector('h2').textContent = famille ? famille.titre : TITRE_DES_IMAGES;
  racine.querySelector('.lien-retour a').setAttribute('href', famille ? '#images' : '#reviser');
  for (const id of ['#img-familles', '#img-tirage']) racine.querySelector(id).hidden = famille !== null;
  racine.querySelector('#img-fiches').replaceChildren(...(famille ? fichesDeLaFamille(famille) : []));
  enLecture = null;
}

/** En quittant l'écran : les fiches partent de la page, leurs boucles s'éteignent. */
export const quitterImages = (racine) => racine.querySelector('#img-fiches').replaceChildren();

function boutonSimple(classe, texte, auClic) {
  const bouton = creer('button', classe, texte);
  bouton.type = 'button';
  bouton.addEventListener('click', auClic);
  return bouton;
}

// Le bloc d'un membre tiré, avec son « Voir le geste » ; sa famille incomplète : la phrase qui le dit, sans bouton.
function blocTire(membre, fiche, manquants) {
  const bloc = creer('div', 'img-tire');
  if (!fiche) {
    bloc.append(creer('p', 'img-definition', ligneSansTirage(membre, manquants)));
    return bloc;
  }
  const nom = motDeLaFiche(fiche).fftda;
  const famille = FAMILLES.find((f) => f.fiches.includes(fiche));
  const voir = boutonSimple('bouton', TIRAGE.voir, (e) => voirLeGeste(e.currentTarget, famille, famille.fiches.indexOf(fiche)));
  voir.setAttribute('aria-label', `${TIRAGE.voir} : ${nom}`);
  bloc.append(creer('p', 'img-nom', `${TIRAGE[membre]} : ${nom}`), creer('p', 'img-definition', TIRAGE.repetitions), voir);
  return bloc;
}

// Le panneau, neuf à chaque arrivée sur l'écran : son hasard et le tirage d'avant ne vivent pas plus longtemps.
function panneauDuTirage() {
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
      ...['bras', 'jambes'].map((membre) => blocTire(membre, precedent[membre], listes[membre].manquants)),
      creer('p', 'img-mention', TIRAGE.fiche),
    );
    annonce.textContent = annonceDuTirage(precedent, listes);
  });
  return [creer('h3', '', TIRAGE.titre), creer('p', 'reglage-aide', TIRAGE.explication), creer('p', 'reglage-aide', TIRAGE.prudence), tirer, annonce, resultat];
}

/**
 * L'écran #images, selon l'adresse. `dejaLa` : on y était (des carrés à une famille, ou retour) : le tirage et la hauteur
 * sont gardés. Une famille s'ouvre en haut, le focus sur son titre ; le retour aux carrés rend la hauteur et le focus à ce qui l'a
 * ouverte.
 */
export function afficherImages(racine, dejaLa = false) {
  const famille = familleDeLAdresse(location.hash);
  if (!dejaLa) {
    retour = null;
    composerLesCarres(racine);
    racine.addEventListener('click', ignorerApresLeDefilement, true); // le même écouteur à chaque fois : posé une seule fois
  }
  if (famille) {
    // La hauteur se prend avant de cacher les carrés ; ouverte par son adresse, on reviendra en haut, sur son carré.
    retour = {
      hauteur: retour?.hauteur ?? (dejaLa ? window.scrollY : 0),
      cible: ouvreur ?? racine.querySelector(`.carre-${famille.id}`),
    };
    montrer(racine, famille);
    window.scrollTo({ top: 0, behavior: 'instant' });
    // Le clavier et le lecteur d'écran reprennent au titre de la famille ; « Voir le geste » les mène à sa fiche.
    if (aMontrer !== null) montrerLaFiche(racine, aMontrer);
    else {
      const titre = racine.querySelector('h2');
      titre.tabIndex = -1;
      titre.focus({ preventScroll: true });
    }
  } else {
    montrer(racine, null);
    if (retour) {
      retour.cible.focus({ preventScroll: true });
      window.scrollTo({ top: retour.hauteur, behavior: 'instant' });
      retour = null;
    }
  }
  ouvreur = aMontrer = null;
}
