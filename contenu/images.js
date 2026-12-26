// Kihapp, contenu/images.js (lots I1, I1b, I2a, T1 et T3) : le lexique en images, les six positions de la grille du club, sept gestes animés et
// trois coups de pied en images fixes.
// Données pures : les familles, leurs fiches, leur image et la pose du bonhomme. Une fiche ne porte AUCUN texte de mot :
// elle cite un id de vocabulaire.js, et l'écran en tire le nom (fftda) et la définition (fr). Jamais une image d'Internet.
// Les images fixes (v22, P1) : l'élève en dobok, app/images/, copies de essai-3d/images-v22/ (leurs empreintes sont dans
// sw.js). Ce qui bouge, et ce qui remplace une image (réglage « Bâtons », image absente), est le bonhomme de l'onglet
// Poomsae (animation/*), sous la même vue que l'image.
//
// Les gestes (I2a) : une fiche de geste cite en plus l'id d'un mouvement de Taegeuk Il Jang (« t1-01 »), que ecrans/gestes.js rejoue
// en boucle, tel quel, avec son « Rejouer ». Depuis T1, elle peut citer à la place une technique de contenu/techniques.js (son id
// est celui du mot), pour un geste qu'Il Jang ne montre pas. Les gestes de la grille pas encore animés (comparés à la vidéo du
// Kukkiwon d'abord) ne sont que nommés, dans `bientot` de leur famille, par id de vocabulaire.
//
// Une pose est une frame (pieds, bassin, poings, cap) que animation/geometrie.js sait mettre en articulations. Toutes regardent
// vers l'avant de la vue (th = 0), sauf Kyorugui Jounbi dont le buste est tourné de 40° :
// - jounbi-seugui : P0, le départ d'Il Jang, tel quel ;
// - ap-seugui : la pose finale du mouvement t1-04 d'Il Jang (Ap Seugui, pied GAUCHE devant, comme Ap Koubi), ap-koubi-seugui : celle du
//   mouvement t1-05. Elles sont lues dans la chronologie, aucun nombre n'est recopié, puis ramenées de face (ramenerDeFace) : dans la
//   salle, t1-04 regarde vers la droite et on le verrait de profil ;
// - tchaliot-seugui, naranhi-seugui, kyorugui-jounbi-seugui : poses neuves, bâties sur P0 (frameDePose). Les pieds viennent de la
//   grille du club. Les bras de Tchaliot viennent de la photo du livret du club (page 28). Ceux de Kyorugui Jounbi restent à
//   valider : brasAValider le dit à l'écran.

import { construireSegments, frameAt } from '../animation/chronologie.js';
import { D, footPts, joints } from '../animation/geometrie.js';
import { COTE_L, COTE_R, GARDE_L, GARDE_R, P0 } from '../animation/poses.js';
import { vueDuGeste } from '../personnage/regle.js';
import { TAEGEUK_IL_JANG } from './taegeuk_il_jang.js';
import { VOCABULAIRE } from './vocabulaire.js';

export const LEGENDE_FACE = 'De face';
export const LEGENDE_TROIS_QUARTS = 'De trois quarts';
export const LEGENDE_DESSUS = 'De dessus';
export const MENTION_BRAS = 'Bras : à faire valider par ton professeur.';
export const MENTION_PAS_COMPRIS = "Tiré du Taegeuk Il Jang : le bras part du blocage d'avant, et le pas est compris.";
export const MENTION_APRES_LE_PIED = "Tiré du Taegeuk Il Jang : après le coup de pied, le poomsae ajoute un pas et un coup de poing. Ap Tchagui, c'est le coup de pied seul.";

// Sous la vue de dessus de deux fiches : ce que le trait des épaules permet de lire.
const NOTE_JOUNBI = "Un pied d'écart";
const NOTE_NARANHI = 'Pieds sous les épaules';

// Le point de vue « de trois quarts de face » : celui de la caméra miroir (devant le bonhomme, image inversée comme un miroir),
// tourné de 35°, le même écart que la caméra « Trois-quarts » du poomsae (rendu.js, CAMERAS.tq) qui, elle, regarde par derrière.
// Il sert à Kyorugui Jounbi, dont le buste est tourné : de face, le poing arrière se cache derrière le poing avant.
export const CAMERA_TROIS_QUARTS = { camOff: 215, elev: 14, flip: true };
// La vue « De face » d'une position : la caméra miroir, à la hauteur de l'image (14 degrés).
export const CAMERA_DE_FACE = { camOff: 180, elev: 14, flip: true };

// ---- Les images de la leçon -----------------------------------------------------------------------------------------
// Le 17 montre exactement la pose du 5 sous la même vue : un seul fichier (essai-3d/images-v22/images.json).
const REPRISES = { 't1-17': 't1-05' };
/** L'image d'un mouvement d'Il Jang, relative à app/. */
export const imageDeLecon = (id) => `images/lecon/${REPRISES[id] ?? id}.webp`;
// « Remets dans l'ordre » : la tuile de 48 sur 64 points perd les côtés de l'image ; aux 14 et 16 le pied serait coupé,
// l'image y est calée d'un côté (object-position, en %, repris d'images.json).
const DANS_LA_TUILE = { 't1-14': 100, 't1-16': 0 };
export const positionDansLaTuile = (id) => DANS_LA_TUILE[id] ?? 50;
/** La seconde image d'une fiche qui a un bouton « De face » : jamais la première montrée, jamais dans un exercice. */
export const imageDeFace = (f) => f.image.replace(/\.webp$/, '-face.webp');

// La chronologie d'Il Jang, la même que celle de ecrans/gestes.js : on n'y lit que les poses finales des mouvements.
const CHRONO = construireSegments(TAEGEUK_IL_JANG.mouvements, TAEGEUK_IL_JANG.depart, TAEGEUK_IL_JANG.arrivee);

// La pose finale d'un mouvement : un centième avant son instant t1, comme ecrans/gestes.js (le bonhomme tient la pose tout le « Tiens »).
const AVANT_T1 = 0.01;
function poseFinale(idMouvement) {
  const m = CHRONO.mouvements.find((x) => x.id === idMouvement);
  if (m === undefined) throw new Error(`images : « ${idMouvement} » est absent de la chronologie`);
  return frameAt(CHRONO, m.t1 - AVANT_T1);
}

/**
 * La même pose, remise de face : la salle tourne autour du bassin pour que le cap du corps (th) devienne 0. Les pieds gardent
 * leur place par rapport au bassin (qui passe en 0, 0), leur angle et le regard se décalent du même cap, les poings sont déjà
 * dans le repère du corps. L'avant du bonhomme est alors le haut de la vue de dessus. La torsion des épaules (buste) reste.
 */
export function ramenerDeFace(frame) {
  const c = Math.cos(frame.th * D), s = Math.sin(frame.th * D);
  const pied = (p) => {
    const dx = p.x - frame.pel.x, dz = p.z - frame.pel.z;
    return { x: dx * c - dz * s, z: dx * s + dz * c, a: p.a - frame.th, lift: p.lift };
  };
  return {
    feet: { L: pied(frame.feet.L), R: pied(frame.feet.R) },
    pel: { x: 0, z: 0, h: frame.pel.h },
    th: 0,
    buste: frame.buste,
    gaze: frame.gaze - frame.th,
    LH: frame.LH,
    RH: frame.RH,
  };
}

// Une pose immobile (au format de P0) en frame : une chronologie sans mouvement, lue à son premier instant.
const frameDePose = (pose) => frameAt(construireSegments([], pose), 0);

const FRAME_P0 = frameDePose(P0);

// La largeur d'épaules du squelette : lue sur ses articulations (geometrie.js, joints), jamais écrite ici.
export const LARGEUR_EPAULES = (() => {
  const J = joints(FRAME_P0);
  return J.shR[0] - J.shL[0];
})();

// Tchaliot Seugui : talons joints, pointes ouvertes à 45°. Les 45° sont l'angle ENTRE les deux pieds, donc 22,5° par pied. Le x des
// pieds est celui qui amène le coin intérieur du talon de chaque pied à l'axe (x = 0) : les deux talons se touchent sur la vue de
// dessus (footPts donne le contour du pied).
const ANGLE_TCHALIOT = 22.5;
const TALON_INTERNE = Math.max(...footPts(0, 0, -ANGLE_TCHALIOT, 0).slice(0, 3).map((p) => p[0]));

const POSES_NEUVES = {
  'tchaliot-seugui': {
    ...P0,
    L: { x: -TALON_INTERNE, z: 0, a: -ANGLE_TCHALIOT },
    R: { x: TALON_INTERNE, z: 0, a: ANGLE_TCHALIOT },
    LH: COTE_L,
    RH: COTE_R,
  },
  // Pieds parallèles, les centres des pieds écartés d'une largeur d'épaules ; poings comme P0.
  'naranhi-seugui': {
    ...P0,
    L: { x: -LARGEUR_EPAULES / 2, z: 0, a: 0 },
    R: { x: LARGEUR_EPAULES / 2, z: 0, a: 0 },
  },
  // En garde : pied gauche devant, droit derrière (un pas de 0,70 m), pieds ouverts vers la droite, genoux fléchis (h plus bas que P0 :
  // à 0,88 m les jambes ne rejoindraient pas les chevilles), buste tourné vers le côté du pied arrière (la droite), regard droit devant.
  'kyorugui-jounbi-seugui': {
    ...P0,
    L: { x: -0.12, z: 0.35, a: 30 },
    R: { x: 0.12, z: -0.35, a: 45 },
    h: 0.78,
    th: 40,
    gaze: 0,
    LH: GARDE_L,
    RH: GARDE_R,
  },
};

/** La pose (frame) de chaque position, par id de vocabulaire. */
export const POSES = {
  'tchaliot-seugui': frameDePose(POSES_NEUVES['tchaliot-seugui']),
  'jounbi-seugui': FRAME_P0,
  'naranhi-seugui': frameDePose(POSES_NEUVES['naranhi-seugui']),
  'kyorugui-jounbi-seugui': frameDePose(POSES_NEUVES['kyorugui-jounbi-seugui']),
  'ap-seugui': ramenerDeFace(poseFinale('t1-04')),
  'ap-koubi-seugui': ramenerDeFace(poseFinale('t1-05')),
};

// Une fiche de position : { mot, image, troisQuarts, brasAValider, noteDessus }. `mot` est l'id de vocabulaire.js. `troisQuarts` : la vue « De face » est prise de
// trois quarts (Kyorugui Jounbi, Ap Seugui et Ap Koubi : un pied devant l'autre). `noteDessus` : la ligne sous la légende de la vue de dessus, ou null.
const fiche = (mot, { troisQuarts = false, brasAValider = false, noteDessus = null } = {}) => ({ mot, image: `images/positions/${mot}.webp`, troisQuarts, brasAValider, noteDessus });

// Une fiche de geste : { mot, geste, mention, image, vue }. `image` : sa première vue, à l'écran tant qu'il ne bouge pas.
// `vue` : { off, el } de ses bâtons, la même que l'image ; null pour une technique, qui porte la sienne (techniques.js). `geste` est l'id d'un mouvement d'Il Jang (taegeuk_il_jang.js) ou d'une technique
// (techniques.js, qui porte sa vue et ses textes). `mention` : la ligne sous la fiche quand le mouvement du poomsae montre plus que
// le geste nommé (un pas, ou un coup de poing après le coup de pied), ou null.
const ficheGeste = (mot, geste, { mention = null, image = `images/gestes/${mot}.webp`, vue = null } = {}) => ({ mot, geste, mention, image, vue });
// Ale Maki et Eulgoul Maki : la vue de la règle, et l'image de la leçon (1 et 13). Les autres gestes gardent la vue du juge.
const commeEnLecon = (id, technique) => ({ image: imageDeLecon(id), vue: vueDuGeste(technique, 'gauche') });

// Une fiche de coup de pied en images fixes (T3) : { mot, images: [{ fichier, legende }] (deux, dans l'ordre du geste), phrase }.
// Ces dessins ne se retournent pas (essai-3d/images-v22/coups). Le moteur n'a pas ces gestes, donc pas de bâtons ni de
// « Rejouer ».
const ficheCoup = (mot, legendes, phrase) => ({ mot, images: legendes.map((legende, i) => ({ fichier: `images/coups/${mot}-${i + 1}.webp`, legende })), phrase });

// Les quatre familles de la grille, dans l'ordre. `bientot` : les ids de vocabulaire des gestes de la grille pas encore animés.
export const FAMILLES = [
  {
    id: 'positions',
    titre: 'Positions',
    bientot: [],
    fiches: [
      fiche('tchaliot-seugui'),
      fiche('jounbi-seugui', { noteDessus: NOTE_JOUNBI }),
      fiche('naranhi-seugui', { noteDessus: NOTE_NARANHI }),
      fiche('kyorugui-jounbi-seugui', { troisQuarts: true, brasAValider: true }),
      fiche('ap-seugui', { troisQuarts: true }),
      fiche('ap-koubi-seugui', { troisQuarts: true }),
    ],
  },
  {
    id: 'blocages',
    titre: 'Blocages',
    bientot: [],
    fiches: [
      ficheGeste('ale-maki', 't1-01', commeEnLecon('t1-01', 'ale-maki')),
      ficheGeste('montong-an-maki', 'montong-an-maki'),
      ficheGeste('eulgoul-maki', 't1-13', commeEnLecon('t1-13', 'eulgoul-maki')),
    ],
  },
  {
    id: 'coups-de-poing',
    titre: 'Coups de poing',
    bientot: [],
    fiches: [
      ficheGeste('ale-jileugui', 'ale-jileugui'),
      ficheGeste('montong-jileugui', 't1-02', { mention: MENTION_PAS_COMPRIS, vue: { off: 100, el: 6 } }),
      ficheGeste('eulgoul-jileugui', 'eulgoul-jileugui'),
    ],
  },
  {
    id: 'coups-de-pied',
    titre: 'Coups de pied',
    bientot: [],
    fiches: [
      // La boucle part 0,32 s plus tard à l'écran (0,16 s de chronologie) : le bras gauche de la fin du 13 n'est plus au-dessus
      // du front, le poing est devant la bouche, et le pied droit, encore à 1 cm du sol, part aussitôt.
      { ...ficheGeste('ap-tchagui', 't1-14', { mention: MENTION_APRES_LE_PIED, vue: { off: 90, el: 5 } }), depart: 0.16 },
      ficheCoup('bandal-tchagui', ['Le genou est monté, de dos', 'La frappe, de dos'],
        "Ici, on touche avec le bol du pied, l'avant de la plante. On peut aussi toucher avec le dessus du pied. Le pied d'appui tourne de 45°. Sur la feuille du club : Bandal (ou Pit) Tchagui."),
      ficheCoup('nelyeu-tchagui', ['En haut, avant de descendre', 'La frappe, en descendant'],
        'Le genou monte plié et la jambe se tend vers le haut. Puis elle redescend, tendue, de haut en bas. On touche avec le talon ou le dessous du pied.'),
      ficheCoup('mireu-tchagui', ['Le genou est monté', 'La poussée'],
        'Pousse avec tout le dessous du pied. Ici, on vise le haut du ventre. On peut aussi pousser à la poitrine.'),
    ],
  },
];

const motDeLId = (id) => {
  const mot = VOCABULAIRE.find((m) => m.id === id);
  if (mot === undefined) throw new Error(`images : « ${id} » n'est pas un id de vocabulaire`);
  return mot;
};

/** Le mot de vocabulaire d'une fiche : son nom est mot.fftda, sa définition mot.fr. */
export const motDeLaFiche = (f) => motDeLId(f.mot);

// ---- Les carrés et l'écran d'une famille (V2) --------------------------------------------------------------------------
// « Lexique en images » montre un carré par famille, sous le nom de la ceinture ; chaque famille est son propre écran,
// à l'adresse #images?f=<id>.
export const TITRE_DES_IMAGES = 'Lexique en images';
export const CEINTURE_DES_FAMILLES = 'Ceinture jaune';

export const adresseDeFamille = (f) => `#images?f=${f.id}`;
/** La famille d'une ancre, ou null (les carrés) si elle n'en nomme pas, ou en nomme une inconnue. */
export function familleDeLAdresse(ancre) {
  const id = new URLSearchParams(ancre.split('?')[1] ?? '').get('f');
  return FAMILLES.find((f) => f.id === id) ?? null;
}

/** Le carré d'une famille : l'élève dans son geste, sous une banderole dont le nom est écrit par l'app. */
export const imageDuCarre = (id) => `images/carres/${id}-pancarte.webp`;

/**
 * La ligne « Bientôt : … » sous les fiches d'une famille incomplète, ou null si elle est complète. Les noms viennent du vocabulaire.
 * À trois noms ou plus qui finissent par le même mot (les trois Tchagui), ce mot n'est dit qu'une fois, à la fin :
 * « Bandal, Nelyeu et Mireu Tchagui ». Sinon les noms entiers se suivent : « Ale Jileugui, Eulgoul Jileugui ».
 */
export function ligneBientot(f) {
  if (f.bientot.length === 0) return null;
  const noms = f.bientot.map((id) => motDeLId(id).fftda);
  const mots = noms.map((n) => n.split(' '));
  const fin = mots[0].at(-1);
  if (noms.length >= 3 && mots.every((m) => m.length === 2 && m[1] === fin)) {
    const debuts = mots.map((m) => m[0]);
    return `Bientôt : ${debuts.slice(0, -1).join(', ')} et ${debuts.at(-1)} ${fin}.`;
  }
  return `Bientôt : ${noms.join(', ')}.`;
}

// ---- Le tirage de l'épreuve Techniques (v24) -------------------------------------------------------------------------
// Les textes du panneau, en haut de « Lexique en images ». La feuille du club n'écrit ni position, ni côté des attaques, ni
// moment du kihap pour ces répétitions : on ne complète pas.
export const TIRAGE = {
  titre: "L'épreuve Techniques",
  explication: "Le jour du passage, le jury choisit une technique de bras et une technique de jambes. Tu répètes chacune 6 fois en avançant. Le jury note la connaissance, l'application et le kihap.",
  prudence: "Fais seulement ce que ton professeur t'a déjà montré. Sinon, demande-lui de te le montrer au prochain cours, et tire une autre épreuve.",
  tirer: 'Tirer une épreuve',
  bras: 'Bras',
  jambes: 'Jambes',
  repetitions: '6 fois en avançant',
  voir: 'Voir le geste',
  fiche: "La fiche montre le geste une seule fois, d'un seul côté. Certaines viennent du Taegeuk Il Jang et commencent par un quart de tour : ici, avance tout droit. Pour la position, le pas et le changement de côté, fais comme en cours.",
};

// Les familles où chaque membre se tire.
const MEMBRES = { bras: ['blocages', 'coups-de-poing'], jambes: ['coups-de-pied'] };

/**
 * { bras, jambes }, chacun { fiches, manquants }. Une famille qui a encore des gestes dans `bientot` ne se tire pas : `fiches`
 * vaut null et `manquants` porte leurs ids (une liste incomplète donnerait une fausse idée de l'épreuve).
 */
export function listesDeLEpreuve(familles = FAMILLES) {
  return Object.fromEntries(Object.entries(MEMBRES).map(([membre, ids]) => {
    const choisies = ids.map((id) => familles.find((f) => f.id === id));
    const manquants = choisies.flatMap((f) => f.bientot);
    return [membre, { fiches: manquants.length ? null : choisies.flatMap((f) => f.fiches), manquants }];
  }));
}

/** « Jambes : pas de tirage, l'app ne montre pas encore Bandal Tchagui. » `membre` : 'bras' ou 'jambes'. */
export const ligneSansTirage = (membre, manquants) =>
  `${TIRAGE[membre]} : pas de tirage, l'app ne montre pas encore ${manquants.map((id) => motDeLId(id).fftda).join(', ')}.`;

/** La ligne que dit VoiceOver après un tirage. `epreuve` : { bras, jambes } (fiches ou null) ; `listes` : listesDeLEpreuve(). */
export function annonceDuTirage(epreuve, listes) {
  const nom = (membre) => `${TIRAGE[membre]} : ${motDeLaFiche(epreuve[membre]).fftda}`;
  if (epreuve.bras && epreuve.jambes) return `${nom('bras')}. ${nom('jambes')}. 6 fois chacune, en avançant.`;
  return Object.keys(MEMBRES)
    .map((membre) => (epreuve[membre] ? `${nom(membre)}, ${TIRAGE.repetitions}.` : ligneSansTirage(membre, listes[membre].manquants)))
    .join(' ');
}
