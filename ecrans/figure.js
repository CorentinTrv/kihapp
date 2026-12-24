// Kihapp, ecrans/figure.js (v19, partie C) : la glu du personnage dans la grande scène du poomsae.
// poomsae.js ne le charge (import()) que si le personnage est choisi. Il charge les données, dessine dans une toile
// posée sur les bâtons, et renonce sans un mot à la moindre panne : l'écran garde alors les bâtons.
// Aucune boucle ici : poomsae.js appelle image() depuis la sienne, et quitter l'écran coupe donc tout dessin.

import { frameAt } from '../animation/chronologie.js';
import { TAEGEUK_IL_JANG } from '../contenu/taegeuk_il_jang.js';
import { jugeDeCadence } from '../moteur/figure.js';
import { cameraDuPersonnage } from '../personnage/camera.js';
import { chronologieDesPaumes } from '../personnage/paumes.js';
import { clignement, creerExpression, lirePersonnage, maillageDuPersonnage } from '../personnage/personnage.js';
import { creerRenduEncre } from '../personnage/rendu_encre.js';
import { squelette } from '../personnage/squelette.js';

const adresse = (nom) => new URL(`../personnage/${nom}`, import.meta.url);

async function telecharger(nom) {
  const reponse = await fetch(adresse(nom));
  if (!reponse.ok) throw new Error(`figure : ${nom} a répondu ${reponse.status}`);
  return reponse;
}

/**
 * cadre : le conteneur de la scène, où la toile se pose. libelle : son nom pour les lecteurs d'écran (celui des
 * bâtons). redessiner : à appeler quand quelque chose a changé hors de la boucle (données arrivées, contexte, thème).
 */
export function creerFigure(cadre, { libelle, redessiner }) {
  let donnees = null; // { perso, paumes }, une fois lues : quitter puis revenir ne recharge rien
  let chargement = false;
  let toile = null, dessiner = null;
  let panne = null; // null, 'panne' (jusqu'à la fermeture de l'app) ou 'lent' (idem, « Automatique » seulement)
  let perdu = false; // contexte graphique repris par le téléphone : bâtons jusqu'à son retour
  let aSuivre = false; // à redessiner même à l'arrêt : préparation en cours, ou visage qui change
  const visage = creerExpression();
  let ecarts = [], avant = null; // la cadence, pendant la lecture seulement
  const sombre = matchMedia('(prefers-color-scheme: dark)');
  sombre.addEventListener('change', redessiner);

  function preparer() {
    if (donnees || chargement) return;
    chargement = true;
    Promise.all([telecharger('personnage.json').then((r) => r.json()), telecharger('personnage.bin').then((r) => r.arrayBuffer())])
      .then(([json, tampon]) => {
        donnees = { perso: lirePersonnage(json, tampon), paumes: chronologieDesPaumes(TAEGEUK_IL_JANG) };
        redessiner();
      })
      // Hors ligne, fichier absent ou illisible : les bâtons restent ; on réessaie à la prochaine ouverture de l'onglet.
      .catch(() => {})
      .finally(() => { chargement = false; });
  }

  function creerToile() {
    toile = document.createElement('canvas');
    toile.setAttribute('role', 'img');
    toile.setAttribute('aria-label', libelle);
    toile.style.visibility = 'hidden';
    // Sans preventDefault, le navigateur ne rend jamais le contexte.
    toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdu = true; redessiner(); });
    toile.addEventListener('webglcontextrestored', () => { perdu = false; dessiner = null; redessiner(); });
    cadre.append(toile);
  }

  const contexteParti = () => toile?.getContext('webgl2')?.isContextLost() === true;

  function mesurerLaCadence(lecture) {
    if (!lecture) { avant = null; return; }
    const ms = performance.now();
    if (avant !== null) ecarts = [...ecarts.slice(-199), ms - avant];
    avant = ms;
    if (panne === null && jugeDeCadence(ecarts) === 'lent') panne = 'lent';
  }

  /**
   * Dessine l'instant t du poomsae. Rend vrai si la toile montre le personnage (les bâtons se retirent), faux s'il
   * faut montrer les bâtons : données pas encore là, préparation en cours, ou panne.
   */
  function image(chrono, t, { vue, suit, lecture, reduit }) {
    aSuivre = false;
    if (!donnees || perdu || panne === 'panne') return false;
    try {
      if (!toile) creerToile();
      dessiner ||= creerRenduEncre(toile);
      if (!dessiner) { panne = 'panne'; return false; }
      // La préparation des shaders ne fige pas l'écran : on repasse à l'image suivante, les bâtons restent.
      if (!dessiner.pret()) { aSuivre = true; return false; }
      const f = frameAt(chrono, t), maintenant = performance.now() / 1000;
      visage.demander(f.m && f.s.ph !== 'H' ? 'concentre' : f.m?.fin ? 'reussi' : 'calme', maintenant);
      // « Réduire les animations » : ni fondu d'expression, ni clignement.
      aSuivre = !reduit && visage.bouge(maintenant);
      const maillage = maillageDuPersonnage(donnees.perso, squelette(f), f, frameAt(donnees.paumes, t), {
        expression: reduit ? visage.actuelle() : visage.a(maintenant),
        clin: lecture && !reduit ? clignement(t) : 0,
      });
      dessiner([{ maillage }], cameraDuPersonnage(vue, suit, f), { nuit: sombre.matches });
      if (contexteParti()) return false;
    } catch (_e) {
      // Un contexte parti pendant la préparation n'est pas un shader refusé : on attend son retour.
      if (!contexteParti()) panne = 'panne';
      return false;
    }
    toile.style.visibility = '';
    mesurerLaCadence(lecture);
    return true;
  }

  return {
    preparer,
    image,
    cacher() {
      aSuivre = false;
      avant = null;
      if (toile) toile.style.visibility = 'hidden';
    },
    aRedessiner: () => aSuivre,
    // Pour choisirFigure : un contexte perdu met les bâtons à tout le monde, tant qu'il l'est.
    enPanne: () => (perdu ? 'contexte' : panne),
  };
}
