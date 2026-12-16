// Kihapp, contenu/erreurs.js (lot « erreurs A »)
// ====================================================================
// Les 43 erreurs que le jury note dans Taegueug Il Jang, rangées en neuf familles. Une famille porte
// sur un id du vocabulaire (une technique ou une position), pas sur un mouvement : un mouvement reçoit
// les familles de son `avant`, de sa `technique`, de sa `position`, et celle du kihap s'il a
// `kihap: true` (voir famillesDuMouvement). Rien n'est recopié mouvement par mouvement : le jour où
// un mouvement change de position, ses erreurs suivent.
//
// - famille : { id, ids, titre: { en, fr }, repere, erreurs } ; `ids` sont ceux de vocabulaire.js.
// - repere : la bonne position d'après la même page, { en, fr, source, page } (+ `mots` : ids du
//   vocabulaire que le texte fr nomme) ; null quand rien n'est cité (kihap seulement).
// - erreur : { id, en, fr, source, page, retrait } ; `source` est une clé de SOURCES (WT ou WTF),
//   `page` la page imprimée, `retrait` le barème du règlement WT 2024 (Art. 16, p. 25) :
//   0,1 par petite erreur, 0,3 par grosse.
//
// `en` fait foi : c'est la citation ou la légende exacte, jamais retouchée. `fr` est une traduction de
// Kihapp. Attention à la source WTF : c'est une copie de 2014 d'un hébergeur tiers, rien ne prouve qu'elle
// est encore en vigueur en 2024 (la réserve est écrite dans son titre, dans sources.js).
//
// Source des textes : context/import/taekwondo/2026-10-27_kihapp_erreurs-jury_contenu.md.
// Donnée pure : aucun accès à window ni à document.

const w = (id, en, fr, page) => ({ id, en, fr, source: "WTF", page, retrait: 0.1 });

export const FAMILLES_ERREURS = [
  {
    id: "ale-maki",
    ids: ["ale-maki"],
    titre: { en: "Low block (Arae makki)", fr: "Ale Maki" },
    repere: {
      en: "Blocking hand should be two(2) fists away from the leg(thigh)",
      fr: "Le poing qui bloque finit à deux poings de la cuisse.",
      source: "WTF",
      page: 16,
    },
    erreurs: [
      { id: "ale-maki-1", en: "Eolgul Makki is performed instead of Arae Makki", fr: "Eulgoul Maki à la place d'Ale Maki", source: "WT", page: 25, retrait: 0.3 },
      w("ale-maki-2", "too low (less than one fist)", "Trop bas (moins d'un poing)", 16),
      w("ale-maki-3", "too high (more than two fist)", "Trop haut (plus de deux poings)", 16),
      w("ale-maki-4", "arm is bent inward", "Bras plié vers l'intérieur", 16),
      w("ale-maki-5", "arm is bent outward", "Bras plié vers l'extérieur", 16),
    ],
  },
  {
    id: "montong-an-maki",
    ids: ["montong-an-maki"],
    // Le guide nomme ce blocage « Momtong makki » ; sa position finale (la lame du bras vers l'intérieur)
    // est celle de Montong An Maki : rattachement de la recherche, accepté par la décision 8.
    titre: { en: "Middle block (Momtong makki)", fr: "Montong An Maki" },
    repere: {
      en: "Tip of the fist as high as the shoulder; Blocking arm is angled at 90-120 degrees",
      fr: "Le haut du poing à hauteur d'épaule, le bras plié entre 90 et 120 degrés.",
      source: "WTF",
      page: 18,
    },
    erreurs: [
      w("montong-an-maki-1", "angle too big", "Angle trop grand", 18),
      w("montong-an-maki-2", "angle too short", "Angle trop petit", 18),
      w("montong-an-maki-3", "wrist bent backward", "Poignet plié vers l'arrière", 18),
      w("montong-an-maki-4", "too high", "Trop haut", 18),
      w("montong-an-maki-5", "too low", "Trop bas", 18),
      w("montong-an-maki-6", "elbow lifted", "Coude levé", 18),
    ],
  },
  {
    id: "eulgoul-maki",
    ids: ["eulgoul-maki"],
    titre: { en: "High block (Olgul makki)", fr: "Eulgoul Maki" },
    repere: {
      en: "Wrist of the blocking hand should be one(1) fist away from the center of the forehead",
      fr: "Le poignet qui bloque finit à un poing du milieu du front.",
      source: "WTF",
      page: 17,
    },
    erreurs: [
      w("eulgoul-maki-1", "forearm too low", "Avant-bras trop bas", 17),
      w("eulgoul-maki-2", "forearm too high", "Avant-bras trop haut", 17),
      w("eulgoul-maki-3", "arm is located inward", "Bras placé trop vers l'intérieur", 17),
      w("eulgoul-maki-4", "arm is located outward", "Bras placé trop vers l'extérieur", 17),
      w("eulgoul-maki-5", "more than one fist from forehead", "À plus d'un poing du front", 17),
      w("eulgoul-maki-6", "less than one fist from forehead", "À moins d'un poing du front", 17),
    ],
  },
  {
    id: "poing",
    // Le guide WTF traite les deux coups de poing sur une seule page.
    ids: ["montong-bande-jileugui", "montong-baro-jileugui"],
    titre: { en: "Punch (Baro jireugi / Bandae jireugi)", fr: "Montong Bandé Jileugui et Montong Baro Jileugui" },
    repere: {
      en: "hitting solar plexus with the two big knuckles. Wrist should be straight and palm should be facing down",
      fr: "Le poing frappe le plexus solaire avec les deux grosses jointures, poignet droit, paume vers le bas.",
      source: "WTF",
      page: 23,
    },
    erreurs: [
      w("poing-1", "too low", "Trop bas", 23),
      w("poing-2", "too high", "Trop haut", 23),
      w("poing-3", "wrist bent", "Poignet plié", 23),
      w("poing-4", "off center", "Pas au centre", 23),
    ],
  },
  {
    id: "ap-tchagui",
    ids: ["ap-tchagui"],
    titre: { en: "Front kick (Ap chagi)", fr: "Ap Tchagui" },
    repere: {
      en: "The target must be hit by the ball of the foot, instep straight with the toes pulled backward",
      fr: "On touche avec Ap tchouk, le cou-de-pied tendu, les orteils tirés vers l'arrière.",
      mots: ["ap-tchouk"],
      source: "WTF",
      page: 33,
    },
    erreurs: [
      w("ap-tchagui-1", "bent ankle", "Cheville pliée", 33),
      w("ap-tchagui-2", "pointed toes", "Orteils pointés", 33),
      w("ap-tchagui-3", "bent knee of kicking leg", "Genou plié sur la jambe qui frappe", 33),
      w("ap-tchagui-4", "bent knee of supporting leg", "Genou plié sur la jambe d'appui", 33),
    ],
  },
  {
    id: "ap-seugui",
    ids: ["ap-seugui"],
    titre: { en: "Walking Stance (Ap seogi)", fr: "Ap Seugui" },
    // La longueur (« 3 foot-length from origin ») n'est pas reprise : le guide Positions de Kihapp dit
    // déjà « un pas », d'après la FFTDA.
    repere: {
      en: "Back foot 30 degrees; Inner sides of both feet should be on a straight line",
      fr: "Le pied arrière ouvert à 30 degrés, les bords intérieurs des deux pieds sur une même ligne.",
      source: "WTF",
      page: 5,
    },
    erreurs: [
      w("ap-seugui-1", "space in between is too short", "Pieds trop rapprochés", 5),
      w("ap-seugui-2", "space in between is too long", "Pieds trop écartés", 5),
      w("ap-seugui-3", "inner side of both feet not on a straight line", "Bords intérieurs des pieds pas sur une même ligne", 5),
      w("ap-seugui-4", "back foot more than 30°", "Pied arrière ouvert à plus de 30°", 5),
    ],
  },
  {
    id: "ap-koubi-seugui",
    ids: ["ap-koubi-seugui"],
    titre: { en: "Forward stance (Apkubi)", fr: "Ap Koubi Seugui" },
    // La longueur n'est pas reprise, et c'est voulu : le guide WTF dit « 4~4½ foot-length from origin »,
    // la fiche FFTDA « un pas et demi entre les pieds ». Kihapp suit la FFTDA pour la longueur (un pas et demi)
    // et le club pour la largeur (une largeur d'épaule de côté), voir le doute 4.
    repere: {
      en: "Back foot angled at 30 degrees; Weight : 70% in front, 30% at the back; Distance between the inside edges of both feet should be between one(1) to two(2) fists apart",
      fr: "Le pied arrière ouvert à 30 degrés, 70 % du poids devant, un à deux poings d'écart entre les bords intérieurs des pieds.",
      source: "WTF",
      page: 7,
    },
    erreurs: [
      w("ap-koubi-seugui-1", "too long", "Trop longue", 7),
      w("ap-koubi-seugui-2", "too short", "Trop courte", 7),
      w("ap-koubi-seugui-3", "back foot lifted", "Pied arrière décollé", 7),
      // « droit » seul se lirait « pied droit » : d'où la traduction plus longue (l'image montre le pied pointé vers l'avant).
      w("ap-koubi-seugui-4", "back foot straight", "Pied arrière pointé droit devant", 7),
      w("ap-koubi-seugui-5", "back foot more than 30°", "Pied arrière ouvert à plus de 30°", 7),
      w("ap-koubi-seugui-6", "too narrow (less than one fist)", "Trop étroite (moins d'un poing)", 7),
      w("ap-koubi-seugui-7", "too wide", "Trop large", 7),
      w("ap-koubi-seugui-8", "leaning forward", "Penché en avant", 7),
      w("ap-koubi-seugui-9", "leaning backward", "Penché en arrière", 7),
    ],
  },
  {
    id: "naranhi-seugui",
    ids: ["naranhi-seugui"],
    titre: { en: "Parallel stance (Naranhi seogi)", fr: "Naranhi Seugui" },
    repere: {
      en: "Inner edge of both feet should be 1 foot-length apart",
      fr: "Les bords intérieurs des pieds à une longueur de pied l'un de l'autre.",
      source: "WTF",
      page: 4,
    },
    erreurs: [
      w("naranhi-seugui-1", "too narrow", "Trop étroit", 4),
      w("naranhi-seugui-2", "too wide", "Trop large", 4),
      w("naranhi-seugui-3", "feet facing outward", "Pieds tournés vers l'extérieur", 4),
      w("naranhi-seugui-4", "feet facing inward", "Pieds tournés vers l'intérieur", 4),
    ],
  },
  {
    id: "kihap",
    ids: ["kihap"],
    titre: { en: null, fr: "Kihap" },
    repere: null,
    erreurs: [
      { id: "kihap-1", en: "Kihap (yelling) is not made or kihap at wrong moment.", fr: "Kihap oublié, ou poussé au mauvais moment", source: "WT", page: 25, retrait: 0.3 },
    ],
  },
];

/**
 * Les familles d'erreurs qui s'appliquent à un mouvement de Taegueug Il Jang, dans l'ordre : celle de son
 * `avant`, de sa `technique`, de sa `position`, puis le kihap s'il a `kihap: true`. Un id sans famille est ignoré.
 *
 * Deux cas n'ont pas de `position` et se rangent tous deux dans la famille de Naranhi Seugui (repère WTF « 1 foot-length
 * apart ») : le départ (Tchoumbi), que poomsae.js représente par `null` (voir `departTexte`), et l'arrivée `t1-baro`
 * (voir `arrivee.txt.C`). Le texte affiché les nomme Jounbi Seugui, comme le club ; la famille garde son id.
 */
export function famillesDuMouvement(m) {
  if (m === null || m.id === "t1-baro") return [FAMILLES_ERREURS.find((f) => f.id === "naranhi-seugui")];
  const parId = (id) => (id === undefined ? undefined : FAMILLES_ERREURS.find((f) => f.ids.includes(id)));
  const familles = [parId(m.avant), parId(m.technique), parId(m.position)];
  if (m.kihap === true) familles.push(FAMILLES_ERREURS.find((f) => f.id === "kihap"));
  return familles.filter((f) => f !== undefined);
}
