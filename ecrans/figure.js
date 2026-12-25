// Kihapp, ecrans/figure.js (v19, partie C, puis v23, P2) : la glu du personnage en 3D. UNE figure et UNE toile pour toute
// l'app : un téléphone reprend des contextes graphiques quand il y en a plusieurs. L'écran qui en a besoin appelle image() :
// la toile se déplace dans son cadre (déplacer une toile garde son contexte). rendre() l'enlève.
// Chargé à la demande (import(), jamais avec le réglage « Bâtons »). Il charge les données, prépare, dessine, et renonce
// sans un mot à la moindre panne : l'écran garde alors les bâtons ou l'image.
// Aucune boucle de dessin ici : les écrans appellent image() depuis la leur, et quitter l'écran coupe donc tout dessin.

import { frameAt } from '../animation/chronologie.js';
import { footPts } from '../animation/geometrie.js';
import { jugeDeCadence } from '../moteur/figure.js';
import { chronologieDesPaumes } from '../personnage/paumes.js';
import { clignement, creerExpression, lirePersonnage, maillageDuPersonnage } from '../personnage/personnage.js';
import { cacherLaFente, COMME_LIMAGE, creerRenduEncre, piedsAuSol } from '../personnage/rendu_encre.js';
import { squelette } from '../personnage/squelette.js';

const adresse = (nom) => new URL(`../personnage/${nom}`, import.meta.url);

async function telecharger(nom) {
  const reponse = await fetch(adresse(nom));
  if (!reponse.ok) throw new Error(`figure : ${nom} a répondu ${reponse.status}`);
  return reponse;
}

/** creerRendu : le rendu WebGL, remplaçable par les tests. */
export function creerFigure({ creerRendu = creerRenduEncre } = {}) {
  let perso = null; // les données, une fois lues : quitter puis revenir ne recharge rien
  let chargement = false;
  let toile = null, dessiner = null;
  let panne = null; // null, 'panne' (jusqu'à la fermeture de l'app) ou 'lent' (idem, « Automatique » seulement)
  let perdu = false; // contexte graphique repris par le téléphone : bâtons jusqu'à son retour
  let aSuivre = false; // à redessiner même à l'arrêt : préparation en cours, cadre sans taille, ou visage qui change
  let attendue = false; // une petite image demandée pendant la préparation
  const visage = creerExpression();
  let ecarts = [], avant = null, ecran = null; // la cadence, pendant la lecture seulement, et l'écran qu'elle mesure
  const ecoutes = new Set();
  const prevenir = () => ecoutes.forEach((f) => f());
  const sombre = matchMedia('(prefers-color-scheme: dark)');
  sombre.addEventListener('change', prevenir);

  function creerToile() {
    toile = document.createElement('canvas');
    // Sans preventDefault, le navigateur ne rend jamais le contexte.
    toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdu = true; prevenir(); });
    toile.addEventListener('webglcontextrestored', () => { perdu = false; dessiner = null; prevenir(); });
  }

  const contexteParti = () => toile?.getContext('webgl2')?.isContextLost() === true;

  // Vrai quand un dessin peut partir. La préparation des shaders ne fige pas l'écran : on demande une fois par image, et
  // la toile n'a pas besoin d'être dans la page.
  function prete() {
    if (!perso || perdu || panne === 'panne') return false;
    try {
      if (!toile) creerToile();
      dessiner ||= creerRendu(toile);
      if (!dessiner) { panne = 'panne'; return false; }
      return dessiner.pret();
    } catch (_e) {
      // Un contexte parti pendant la préparation n'est pas un shader refusé : on attend son retour.
      if (!contexteParti()) panne = 'panne';
      return false;
    }
  }

  // Préparer avant d'en avoir besoin (une leçon qui montrera un geste) : sans cela, le premier dessin attendrait.
  function sonder() {
    if (!prete() && !perdu && panne !== 'panne') globalThis.requestAnimationFrame?.(sonder);
  }

  function preparer() {
    if (perso || chargement) return;
    chargement = true;
    Promise.all([telecharger('personnage.json').then((r) => r.json()), telecharger('personnage.bin').then((r) => r.arrayBuffer())])
      .then(([json, tampon]) => {
        perso = lirePersonnage(json, tampon);
        sonder();
        prevenir();
      })
      // Hors ligne, fichier absent ou illisible : les bâtons restent ; on réessaie à la prochaine demande.
      .catch(() => {})
      .finally(() => { chargement = false; });
  }

  // La toile passe dans ce cadre, cachée jusqu'à son premier dessin : ce qu'il montrait reste visible dessous.
  function prendre(cadre, libelle) {
    if (toile.parentNode === cadre) return;
    toile.style.visibility = 'hidden';
    if (libelle) {
      toile.setAttribute('role', 'img');
      toile.setAttribute('aria-label', libelle);
      toile.removeAttribute('aria-hidden');
    } else { // le cadre porte déjà son nom
      toile.removeAttribute('role');
      toile.removeAttribute('aria-label');
      toile.setAttribute('aria-hidden', 'true');
    }
    cadre.append(toile);
    avant = null;
    // Le juge de cadence ne mélange pas deux écrans : les mesures repartent de zéro quand la toile en change.
    const nouveau = cadre.closest('section[id]') ?? cadre;
    if (nouveau !== ecran) { ecran = nouveau; ecarts = []; }
  }

  function mesurerLaCadence(lecture) {
    if (!lecture) { avant = null; return; }
    const ms = performance.now();
    if (avant !== null) ecarts = [...ecarts.slice(-199), ms - avant];
    avant = ms;
    if (panne === null && jugeDeCadence(ecarts) === 'lent') panne = 'lent';
  }

  // Le dessin d'un instant. commeLImage (leçon, Lexique) : l'allure et le visage de l'image fixe, jour et nuit ; `fente` :
  // l'id du mouvement, pour le crochet de la veste. Sinon la grande scène de Poomsae : visage vivant, ciel et tapis.
  function peindre(chrono, t, { paumes, camera, commeLImage = false, fente, lecture = false, reduit = false }) {
    const f = frameAt(chrono, t), p = frameAt(paumes, t), vue = camera(f);
    if (commeLImage) {
      const maillage = maillageDuPersonnage(perso, squelette(f), f, p, { expression: 'calme', clin: 0 });
      if (fente) cacherLaFente(fente, maillage, vue);
      dessiner([{ maillage }], vue, { ...COMME_LIMAGE, ombrePieds: piedsAuSol(f, footPts) });
      return;
    }
    const maintenant = performance.now() / 1000;
    visage.demander(f.m && f.s.ph !== 'H' ? 'concentre' : f.m?.fin ? 'reussi' : 'calme', maintenant);
    // « Réduire les animations » : ni fondu d'expression, ni clignement.
    aSuivre = !reduit && visage.bouge(maintenant);
    const maillage = maillageDuPersonnage(perso, squelette(f), f, p, {
      expression: reduit ? visage.actuelle() : visage.a(maintenant),
      clin: lecture && !reduit ? clignement(t) : 0,
    });
    dessiner([{ maillage }], vue, { nuit: sombre.matches });
  }

  /**
   * Dessine l'instant t de `chrono` dans `cadre`, avec ses `paumes` (personnage/paumes.js) et la caméra que rend camera(f).
   * Rend vrai si le cadre montre le personnage ; faux s'il faut montrer autre chose : données pas encore là, préparation
   * en cours, cadre sans taille, ou panne. libelle : le nom de la toile pour les lecteurs d'écran, si le cadre n'en a pas.
   */
  function image(cadre, chrono, t, options) {
    aSuivre = false;
    const renoncer = () => {
      if (toile?.parentNode === cadre) toile.style.visibility = 'hidden';
      return false;
    };
    if (!prete()) {
      aSuivre = !!perso && !perdu && panne !== 'panne';
      return renoncer();
    }
    try {
      prendre(cadre, options.libelle);
      // Le rendu ne peint rien dans un cadre sans taille : ne pas le dire affiché, et redemander.
      if (!toile.clientWidth || !toile.clientHeight) { aSuivre = true; return renoncer(); }
      peindre(chrono, t, options);
      if (contexteParti()) return renoncer();
    } catch (_e) {
      if (!contexteParti()) panne = 'panne';
      return renoncer();
    }
    toile.style.visibility = '';
    mesurerLaCadence(options.lecture);
    return true;
  }

  /**
   * Une petite image de Poomsae : l'instant t dessiné dans un coin de la toile, recopié dans `cible` (une toile 2D carrée).
   * La toile ne change pas de cadre ; la grande scène doit la repeindre ensuite, dans la même image de l'écran. Rend la
   * caméra, ou null s'il faut montrer les bâtons : pas prête (on redemande) ou panne.
   */
  function vignette(cible, chrono, t, { paumes, camera }) {
    attendue = false;
    if (!prete()) {
      attendue = !!perso && !perdu && panne !== 'panne';
      return null;
    }
    try {
      const f = frameAt(chrono, t), vue = camera(f), cote = cible.width;
      const maillage = maillageDuPersonnage(perso, squelette(f), f, frameAt(paumes, t), { expression: 'calme', clin: 0 });
      dessiner([{ maillage }], vue, { nuit: sombre.matches, decor: 'uni', cote });
      if (contexteParti()) return null;
      const x = cible.getContext('2d');
      x.clearRect(0, 0, cote, cote);
      x.drawImage(toile, 0, toile.height - cote, cote, cote, 0, 0, cote, cote);
      return vue;
    } catch (_e) {
      return null;
    }
  }

  return {
    preparer,
    prete,
    image,
    vignette,
    /** Vrai si le thème est sombre : une petite image dessinée de jour se refait la nuit. */
    nuit: () => sombre.matches,
    /** Enlève la toile de ce cadre, si elle y est encore. */
    rendre(cadre) {
      attendue = false;
      if (toile?.parentNode !== cadre) return;
      toile.remove();
      avant = null;
    },
    /** La cache sans la déplacer (la grande scène repasse aux bâtons). */
    cacher(cadre) {
      if (toile?.parentNode !== cadre) return;
      aSuivre = false;
      avant = null;
      toile.style.visibility = 'hidden';
    },
    /** f est appelée quand quelque chose change hors d'une boucle : données arrivées, contexte, thème. */
    auChangement(f) { ecoutes.add(f); },
    aRedessiner: () => aSuivre || attendue,
    // Pour choisirFigure : un contexte perdu met les bâtons à tout le monde, tant qu'il l'est.
    enPanne: () => (perdu ? 'contexte' : panne),
  };
}

let unique = null;
/** La figure de l'app. */
export const laFigure = () => (unique ||= creerFigure());
