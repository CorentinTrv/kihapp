// Kihapp, ecrans/gestes.js (lot K19b) : montrer un geste du poomsae dans une leçon.
// Un geste est un mouvement du Taegueug Il Jang (id « t1-05 »). Ce qui bouge est le
// bonhomme en bâtons de l'écran du poomsae : même chronologie, même rendu
// (animation/chronologie.js et animation/rendu.js), jamais redessiné ici.
//
// - une IMAGE FIXE (v22, P1) est l'élève en dobok (app/images/, contenu/images.js) :
//   la fin du mouvement, un coup de pied à l'impact. Les bâtons la remplacent, à la
//   même place et sous la même vue, avec le réglage « Bâtons » ou si l'image est
//   absente ou illisible ;
// - une BOUCLE ANIMÉE rejoue le mouvement de son début à sa pose finale, fait une
//   courte pause, et recommence, sous la vue de personnage/regle.js. Elle s'arrête
//   d'elle-même dès que son cadre quitte la page ou qu'un écran masqué le contient :
//   aucune boucle ne survit à l'exercice. Un bouton « Rejouer » la relance depuis le
//   début, sans jamais en lancer une seconde. Avec « Réduire les animations », il n'y
//   a pas de boucle : le cadre montre l'image fixe, et « Rejouer » joue le mouvement
//   une seule fois, puis y revient.
//
// Le Lexique en images (v22) s'en sert aussi : une autre chronologie, sa vue, son
// image, et une boucle « à la demande » (l'image attend le toucher de « Rejouer »).
//
// Les aides DOM de la fin (boutons, blocs de nom) sont assemblées par lecon.js.

import { construireSegments, frameAt, Q_FRAPPE } from '../animation/chronologie.js';
import { renderScene } from '../animation/rendu.js';
import { ELEMENTS, nomDuGeste } from '../contenu/elements.js';
import { imageDeLecon, positionDansLaTuile } from '../contenu/images.js';
import { TAEGEUK_IL_JANG } from '../contenu/taegeuk_il_jang.js';
import { PERSONNAGE_DISPONIBLE } from '../moteur/figure.js';
import { vueDesBatons } from '../personnage/regle.js';
import { creer, figurePreferee } from './session.js';

export const chronoIlJang = construireSegments(TAEGEUK_IL_JANG.mouvements, TAEGEUK_IL_JANG.depart, TAEGEUK_IL_JANG.arrivee);

// Le cadrage des images fixes de l'écran du poomsae (index.html : viewBox des .still). Changer une pose change la place
// du bonhomme dans le cadre : ecrans/cadrage_test.js vérifie que rien n'en sort.
const CADRAGE = '116 24 368 356';
// Le bonhomme tient la pose tout le « Tiens » : un centième avant t1 est la pose finale.
const AVANT_T1 = 0.01;
// Mêmes vitesse et temps que l'écran du poomsae par défaut (×½), puis une pause d'une
// demi-seconde sur la pose finale avant de recommencer.
const VITESSE = 0.5;
const PAUSE = 0.5;

const elementDe = (id) => {
  const e = ELEMENTS.find((x) => x.id === id && x.categorie === 'mouvement');
  if (e === undefined) throw new Error(`gestes : « ${id} » n'est pas un mouvement`);
  return e;
};

const mouvementDe = (id, c = chronoIlJang) => {
  const m = c.mouvements.find((x) => x.id === id);
  if (m === undefined) throw new Error(`gestes : « ${id} » est absent de la chronologie`);
  return m;
};

/** { fftda, fr } du geste d'id `id`. */
export const nomDuMouvement = (id) => nomDuGeste(elementDe(id));

/**
 * Les morceaux d'un nom FFTDA, à poser dans un élément : le mot de côté final (« gauche » ou « droite »,
 * toujours après la dernière virgule) est enveloppé dans un span coloré, le reste est du texte. Le texte
 * de l'élément reste exactement le nom : seule la couleur change.
 */
export function nomColore(fftda) {
  const m = /^(.*, )(gauche|droite)$/.exec(fftda);
  return m === null ? [fftda] : [m[1], creer('span', `cote-${m[2]}`, m[2])];
}

/** Le bonhomme à l'instant t, en SVG. Sans flèches, sans fantôme, sans libellés : on ne donne pas la réponse. */
function svgA(t, c, cam) {
  const scene = renderScene(frameAt(c, t), cam, { trails: 'none', ghost: false, labels: false, chrono: c });
  return `<svg viewBox="${CADRAGE}" aria-hidden="true" focusable="false">${scene}</svg>`;
}

/** Le temps (secondes de la chronologie) où la boucle en est après `ecoule` secondes d'horloge. */
function instantDeLaBoucle(ecoule, debut, fin) {
  const duree = fin - debut;
  const cycle = duree / VITESSE + PAUSE;
  return debut + Math.min(duree, (ecoule % cycle) * VITESSE);
}

// La pose d'une image fixe en bâtons : la fin du mouvement ; un coup de pied à l'impact (sa pose finale est un coup de
// poing, au centimètre celle du 2 et du 4).
const instantFixe = (m) => (m.kick ? m.tm0 + Q_FRAPPE * (m.tB - m.tm0) : m.t1 - AVANT_T1);

/** La caméra des bâtons pour une vue { off, el } (personnage/regle.js) : en miroir, et elle suit le corps. */
export const cameraDesBatons = ({ off, el }) => ({ camOff: off, elev: el, flip: true, follow: true });

/** Le dessin en bâtons qui remplace l'image d'un mouvement en leçon, sous la vue des bâtons (les 7 et 9 de face). */
export function batonsDuGeste(id) {
  const m = mouvementDe(id);
  return svgA(instantFixe(m), chronoIlJang, cameraDesBatons(vueDesBatons(m)));
}

/** L'élève est-il montré ? Non avec le réglage « Bâtons » (ni si le personnage est retiré de l'app, moteur/figure.js). */
export const montreLEleve = () => PERSONNAGE_DISPONIBLE && figurePreferee() !== 'batons';

/**
 * Pose dans `cadre` l'image `src` de l'élève ou, à sa place, le dessin en bâtons que rend `batons` : réglage « Bâtons »,
 * image absente ou illisible. L'image est muette (alt vide) : le nom du cadre ou du bouton reste celui qu'on entend.
 */
export function poserLImage(cadre, src, batons) {
  if (!montreLEleve()) {
    cadre.innerHTML = batons();
    return;
  }
  const image = creer('img');
  image.alt = '';
  image.decoding = 'async';
  image.width = image.height = src.startsWith('images/positions/') ? 480 : 660; // les pixels des fichiers : la place est gardée
  image.addEventListener('error', () => { if (image.parentNode === cadre) cadre.innerHTML = batons(); });
  image.src = src;
  cadre.replaceChildren(image);
}

/** Un cadre carré avec l'image fixe du geste. */
export function imageDuGeste(id) {
  mouvementDe(id); // un id inconnu échoue ici, pas au chargement de l'image
  const cadre = creer('span', 'geste-image');
  poserLImage(cadre, imageDeLecon(id), () => batonsDuGeste(id));
  return cadre;
}

// Le bouton rond posé dans le coin du cadre : une flèche qui tourne (tracé de type Feather « rotate-cw »).
const ICONE_REJOUER = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M23 4v6h-6M20.49 15a9 9 0 1 1-2.12-9.36L23 10" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function boutonRejouer() {
  const b = creer('button', 'geste-rejouer');
  b.type = 'button';
  b.setAttribute('aria-label', 'Rejouer le geste');
  b.innerHTML = ICONE_REJOUER;
  return b;
}

/**
 * Le geste du cadre de G1 et des fiches du Lexique : un tapis qui porte le cadre et son bouton « Rejouer ».
 * Rend { tapis, arreter, lancer, joue } : `tapis` est à poser dans la page ; `lancer` fait jouer depuis le début ;
 * `arreter` coupe la boucle et rend le repos ; `joue` dit si ça bouge.
 * `nom` est le nom accessible du cadre : en G1 il ne donne pas la réponse, le Lexique en images y met le nom du geste.
 * La boucle ne sait pas qu'un menu <details> fermé la cache : qui la range dans un menu en retire le cadre à la fermeture, et elle s'éteint
 * d'elle-même (cadre hors de la page, voir tick ; ecrans/images.js).
 * `chrono`, `camera`, `image` : un geste hors de la leçon. `aLaDemande` : la boucle ne part qu'au toucher (tant que l'élève est
 * montré). `auToucher` : appelé à la place de `lancer` au toucher de « Rejouer ».
 */
export function cadreEnBoucle(id, nom = 'Le geste à reconnaître', { chrono: c = chronoIlJang, camera = null, image = imageDeLecon(id), aLaDemande = false, auToucher = null } = {}) {
  const m = mouvementDe(id, c);
  const cam = camera ?? cameraDesBatons(vueDesBatons(m));
  const fin = m.t1 - AVANT_T1;
  const fixe = instantFixe(m);
  const duree = fin - m.t0;
  // Lus une fois, à la création du cadre : ni « Réduire les animations » ni le réglage ne changent en pleine question.
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eleve = montreLEleve();
  const cadre = creer('span', 'geste-image geste-cadre');
  cadre.setAttribute('role', 'img');
  const bouton = boutonRejouer();
  const tapis = creer('div', 'geste-tapis');
  tapis.append(cadre, bouton);
  let rafId = null;
  let depart = null;
  let dernier = null; // l'instant dessiné en bâtons ; null : l'image de l'élève
  let unePasse = false; // une seule passe, sans pause : le passage de « Rejouer » en mouvement réduit
  const nommer = (enBoucle) => cadre.setAttribute('aria-label', enBoucle ? `${nom}, en boucle` : nom);
  const dessiner = (t) => {
    if (t === dernier) return;
    cadre.innerHTML = svgA(t, c, cam);
    dernier = t;
  };
  // Le repos : l'image de l'élève, ou à sa place les bâtons à la pose visée (exactement elle, pas « début + durée »).
  const repos = () => {
    nommer(false);
    poserLImage(cadre, image, () => svgA(fixe, c, cam));
    dernier = eleve ? null : fixe;
  };
  const tick = (ts) => {
    rafId = null;
    // Le cadre a quitté la page, ou un écran masqué le contient : la boucle s'éteint.
    if (!cadre.isConnected || cadre.closest('[hidden]')) return;
    depart ??= ts;
    const ecoule = (ts - depart) / 1000;
    // Quand le repos n'est pas la pose finale en bâtons, celle-ci reste une demi-seconde avant de lui rendre la place.
    if (unePasse && ecoule >= duree / VITESSE + (eleve || fixe !== fin ? PAUSE : 0)) {
      repos();
      return;
    }
    dessiner(unePasse ? Math.min(fin, m.t0 + ecoule * VITESSE) : instantDeLaBoucle(ecoule, m.t0, fin));
    rafId = requestAnimationFrame(tick);
  };
  // Relancer coupe d'abord la demande en cours : il n'y a jamais deux boucles.
  const lancer = () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    depart = null;
    unePasse = reduit;
    nommer(!reduit);
    rafId = requestAnimationFrame(tick);
  };
  const arreter = () => {
    if (rafId === null) return;
    cancelAnimationFrame(rafId);
    rafId = null;
    repos();
  };
  bouton.addEventListener('click', () => (auToucher ?? lancer)());
  if (!reduit && !(aLaDemande && eleve)) {
    dessiner(m.t0);
    lancer();
  } else repos();
  return { tapis, arreter, lancer, joue: () => rafId !== null };
}

/** Un bouton-image : l'image fixe du geste, sans nom (son nom accessible ne donne pas la réponse). */
export function boutonImage(id, rang) {
  const b = creer('button', 'reponse reponse-image');
  b.type = 'button';
  b.dataset.geste = id;
  b.setAttribute('aria-label', `Image ${rang}`);
  b.append(imageDuGeste(id));
  return b;
}

/** Un bouton-texte : le nom FFTDA en gras (mot de côté coloré), le français dessous en plus petit. */
export function boutonNom(id) {
  const nom = nomDuMouvement(id);
  const b = creer('button', 'reponse reponse-geste');
  b.type = 'button';
  b.dataset.geste = id;
  const fftda = creer('b', 'geste-fftda');
  fftda.append(...nomColore(nom.fftda));
  b.append(fftda, ' ', creer('span', 'geste-fr', nom.fr));
  return b;
}

/** Le nom d'un geste affiché comme question : fftda en grand (mot de côté coloré), français dessous. */
export function blocNom(id) {
  const nom = nomDuMouvement(id);
  const fftda = creer('p', 'geste-fftda-grand');
  fftda.append(...nomColore(nom.fftda));
  const bloc = creer('div');
  bloc.append(fftda, creer('p', 'geste-fr', nom.fr));
  return bloc;
}

/**
 * Une tuile de G3 : l'image fixe en petit à gauche, le nom FFTDA à côté (mot de côté coloré).
 * Le nom est écrit, donc c'est aussi son nom accessible (question 5, tranchée le 26/10).
 */
export function boutonOrdre(id) {
  const nom = nomDuMouvement(id);
  const b = creer('button', 'reponse reponse-image reponse-ordre');
  b.type = 'button';
  b.dataset.geste = id;
  b.setAttribute('aria-label', nom.fftda);
  const texte = creer('span', 'geste-nom');
  texte.append(...nomColore(nom.fftda));
  const vignette = imageDuGeste(id);
  vignette.firstElementChild.style.objectPosition = `${positionDansLaTuile(id)}% 50%`; // aux 14 et 16, le pied reste entier
  b.append(vignette, texte);
  return b;
}
