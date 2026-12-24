// Kihapp, contenu/images.js (lots I1, I1b et I2a) : le lexique en images, les six positions de la grille du club et cinq gestes animés.
// Données pures : les familles, leurs fiches et la pose du bonhomme de chaque fiche. Une fiche ne porte AUCUN texte de mot :
// elle cite un id de vocabulaire.js, et l'écran en tire le nom (fftda) et la définition (fr). Le personnage est celui de
// l'onglet Poomsae (animation/*), jamais une image d'Internet.
//
// Les gestes (I2a) : une fiche de geste cite en plus l'id d'un mouvement de Taegeuk Il Jang (« t1-01 »), que ecrans/gestes.js rejoue
// en boucle, tel quel, avec son « Rejouer ». Les gestes de la grille pas encore animés (comparés à la vidéo du Kukkiwon d'abord) ne
// sont que nommés, dans `bientot` de leur famille, par id de vocabulaire.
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
import { TAEGEUK_IL_JANG } from './taegeuk_il_jang.js';
import { VOCABULAIRE } from './vocabulaire.js';

export const LEGENDE_FACE = 'De face';
export const LEGENDE_TROIS_QUARTS = 'De trois quarts';
export const LEGENDE_DESSUS = 'De dessus';
export const MENTION_BRAS = 'Bras : à faire valider par ton professeur.';
export const MENTION_PAS_COMPRIS = 'Tiré du Taegeuk Il Jang : le pas du poomsae est compris.';
// Sous Montong Maki : l'image montre le mouvement 7 d'Il Jang (bras opposé à la jambe avant), la définition de la feuille du
// club dit « côté jambe avant ». La phrase dit les deux, pour que personne ne change de bras dans Il Jang.
export const MENTION_BRAS_OPPOSE = "Ici, le mouvement 7 d'Il Jang : bras opposé à la jambe avant. Garde-le ainsi dans Il Jang. Pour l'épreuve Techniques, la feuille du club dit : bras du côté de la jambe avant.";

// Sous la vue de dessus de deux fiches : ce que le trait des épaules permet de lire.
const NOTE_JOUNBI = "Un pied d'écart";
const NOTE_NARANHI = 'Pieds sous les épaules';

// Le point de vue « de trois quarts de face » : celui de la caméra miroir (devant le bonhomme, image inversée comme un miroir),
// tourné de 35°, le même écart que la caméra « Trois-quarts » du poomsae (rendu.js, CAMERAS.tq) qui, elle, regarde par derrière.
// Il sert à Kyorugui Jounbi, dont le buste est tourné : de face, le poing arrière se cache derrière le poing avant.
export const CAMERA_TROIS_QUARTS = { camOff: 215, elev: 14, flip: true };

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

// Une fiche de position : { mot, troisQuarts, brasAValider, noteDessus }. `mot` est l'id de vocabulaire.js. `troisQuarts` : la vue « De face » est prise de
// trois quarts (Kyorugui Jounbi seul). `noteDessus` : la ligne sous la légende de la vue de dessus, ou null.
const fiche = (mot, { troisQuarts = false, brasAValider = false, noteDessus = null } = {}) => ({ mot, troisQuarts, brasAValider, noteDessus });

// Une fiche de geste : { mot, geste, pasCompris, brasOppose }. `geste` est l'id du mouvement d'Il Jang (taegeuk_il_jang.js). `pasCompris` :
// le mouvement du poomsae est un geste suivi d'un pas (Montong Jileugui, Ap Tchagui). `brasOppose` : le mouvement d'Il Jang prend
// l'autre bras que la définition (Montong Maki). La fiche le dit en une ligne.
const ficheGeste = (mot, geste, { pasCompris = false, brasOppose = false } = {}) => ({ mot, geste, pasCompris, brasOppose });

// Les quatre familles de la grille, dans l'ordre. `singulier` : le nom d'une fiche seule dans le résumé du menu (« 1 coup de poing »,
// le pluriel est le titre en minuscules). `bientot` : les ids de vocabulaire des gestes de la grille pas encore animés.
export const FAMILLES = [
  {
    id: 'positions',
    titre: 'Positions',
    singulier: 'position',
    bientot: [],
    fiches: [
      fiche('tchaliot-seugui'),
      fiche('jounbi-seugui', { noteDessus: NOTE_JOUNBI }),
      fiche('naranhi-seugui', { noteDessus: NOTE_NARANHI }),
      fiche('kyorugui-jounbi-seugui', { troisQuarts: true, brasAValider: true }),
      fiche('ap-seugui'),
      fiche('ap-koubi-seugui'),
    ],
  },
  {
    id: 'blocages',
    titre: 'Blocages',
    singulier: 'blocage',
    bientot: [],
    fiches: [ficheGeste('ale-maki', 't1-01'), ficheGeste('montong-an-maki', 't1-07', { brasOppose: true }), ficheGeste('eulgoul-maki', 't1-13')],
  },
  {
    id: 'coups-de-poing',
    titre: 'Coups de poing',
    singulier: 'coup de poing',
    bientot: ['ale-jileugui', 'eulgoul-jileugui'],
    fiches: [ficheGeste('montong-jileugui', 't1-02', { pasCompris: true })],
  },
  {
    id: 'coups-de-pied',
    titre: 'Coups de pied',
    singulier: 'coup de pied',
    bientot: ['bandal-tchagui', 'nelyeu-tchagui', 'mireu-tchagui'],
    fiches: [ficheGeste('ap-tchagui', 't1-14', { pasCompris: true })],
  },
];

const motDeLId = (id) => {
  const mot = VOCABULAIRE.find((m) => m.id === id);
  if (mot === undefined) throw new Error(`images : « ${id} » n'est pas un id de vocabulaire`);
  return mot;
};

/** Le mot de vocabulaire d'une fiche : son nom est mot.fftda, sa définition mot.fr. */
export const motDeLaFiche = (f) => motDeLId(f.mot);

/** Le résumé du menu d'une famille : « 6 positions », « 3 blocages », « 1 coup de poing ». */
export const nombreDeFiches = (f) => `${f.fiches.length} ${f.fiches.length > 1 ? f.titre.toLowerCase() : f.singulier}`;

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
