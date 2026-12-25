// Kihapp, contenu/techniques.js (v22, lot T1) : les gestes du Lexique en images qu'Il Jang ne montre pas.
// Données pures. Les valeurs viennent de l'atelier (essai-3d/techniques/techniques.js), jugé contre les films : les changer
// d'abord là-bas. animation/techniques.js en fait un geste jouable ; techniques_test.js compare au millimètre.
//
// Une technique part d'un mouvement d'Il Jang (`base`) : mêmes pieds, même pas, même rythme, seul change ce qu'elle dit.
// - change : les champs de l'arrivée remplacés ; geste : les champs du mouvement remplacés (rythme, préparation, arc) ;
// - vue : { off, el } de la caméra miroir (off 180 : de face), la première ; deFace : un second bouton « De face » ;
// - phrase : sous le geste ; phraseDeFace : près du bouton « De face ».

import { ALE_POING_R, AN_L, AN_TENDU_R, EULGOUL_POING_R, HIP_L, mir, PREP_DETOUR_AN_L } from '../animation/poses.js';

export const LIBELLE_DE_FACE = 'De face';
export const VUE_DE_FACE = { off: 180, el: 6 };

export const TECHNIQUES = [
  {
    id: 'ale-jileugui', base: 't1-02', change: { RH: ALE_POING_R },
    vue: { off: 100, el: 6 }, deFace: true,
    phrase: 'Vise le bas-ventre, juste sous la ceinture.',
    phraseDeFace: "De face, regarde : le poing s'arrête au milieu du corps, sous la ceinture.",
  },
  {
    // L'id est celui du mot « Montong Maki » (bras du côté de la jambe avant), malgré son « an ». L'armé est le sien,
    // le poing dehors de la tête vu de face ; ses nombres sont ceux de l'atelier, pas une dérivée de l'armé des 7 et 9.
    // bassin : il suit le buste à l'armé (film, Taegeuk 4, 11:15,4 : 10 à 20 degrés), et revient droit pendant la frappe.
    id: 'montong-an-maki', base: 't1-02', change: { RH: mir(AN_L), LH: HIP_L, buste: -25 },
    geste: { rythme: { pas: 0.72, frappe: 0.27, tenue: 0.65 }, prep: { RH: [0.32, 0.68, -0.33], LH: mir(AN_TENDU_R), buste: 55, bassin: 12 }, arc: { RH: [0.12, -0.10, 0.02], prep: { RH: mir(PREP_DETOUR_AN_L) } } },
    vue: { off: 220, el: 6 }, deFace: true,
    phrase: "Ici, le bras qui bloque est du côté de la jambe avant. Aux mouvements 7 et 9 de Taegeuk Il Jang, c'est le bras du côté de la jambe arrière qui bloque : ce blocage s'appelle Montong An Maki.",
    phraseDeFace: "De face, regarde : le poing s'arrête au milieu du corps.",
  },
  {
    // Pas de vue de face : la manche paraît trouée et le poing cache la bouche (jugement du 24/12).
    id: 'eulgoul-jileugui', base: 't1-02', change: { RH: EULGOUL_POING_R },
    vue: { off: 100, el: 6 }, deFace: false,
  },
];
