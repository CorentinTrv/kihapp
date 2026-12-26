// Kihapp, contenu/il_jang_courts.js (V2-2) : les textes de l'onglet Poomsae allégé.
//
// Recopiés sans changer un signe de la maquette (textes-courts.js et piste-b.js), jugés mot pour mot par le juge du
// geste : le 25/12/2026, puis le 26/12 (revue des textes posés : « Deux » des 1 et 3, et « Tiens » du 13, qui diffère
// de la maquette). Une phrase qui ne tient pas à l'écran se signale, elle ne se raccourcit pas ici.
// - [g:...] : un membre du côté gauche du corps (bleu) ; [d:...] : du côté droit (rouge). L'écran les rend ; une
//   direction (« à gauche ») et un repère (« à l'épaule droite ») restent sans marque.
// - Les trois textes d'un mouvement : « Un », « Deux », « Tiens ». « fin » est le retour Baro.
// - Les textes entiers restent dans taegeuk_il_jang.js.

export const DEPART = "Pieds parallèles, une longueur de pied entre les deux. Poings fermés sous la ceinture, un poing d'écart entre eux. Regarde droit devant.";
export const DEPART_AIDE = "Appuie sur Regarder, ou avance temps par temps avec « Temps → ».";
export const COURTS = {
  't1-01': ["Poids sur la plante du [d:pied droit]. Tête et bras partent ensemble à gauche. Le [g:pied gauche] se place à gauche, au ras du sol. Pendant ce temps, [g:poing gauche] à l'épaule droite, [d:bras droit] allongé vers le bas, en travers devant toi.", "Le [g:pied gauche] se pose : le [g:bras gauche] descend en arc et s'arrête à deux poings de distance de la cuisse gauche, poing aligné avec le genou, coude presque tendu. En même temps, le [d:poing droit] rentre à la hanche.", "Un pas de marche, [g:pied gauche] devant. Quand le blocage finit, le talon est posé."],
  't1-02': ["Le [d:pied droit] avance d'un pas. Pendant ce pas, le [g:bras gauche] remonte devant toi, relâché, à hauteur du plexus. [d:Poing droit] à la hanche.", "Le [d:pied droit] se pose, plante d'abord : le [d:poing droit] part tout droit, à hauteur du plexus, et tourne paume vers le bas juste à l'arrivée. En même temps, le [g:bras gauche] revient à la hanche.", "Le poing qui frappe est du même côté que le pied avant : c'est « Bandé »."],
  't1-03': ["Poids sur la plante du [g:pied gauche]. Tête et bras partent ensemble derrière toi. Demi-tour vers la droite : le [d:pied droit] passe de l'autre côté. Pendant ce temps, [d:poing droit] à l'épaule gauche, [g:bras gauche] tendu vers le bas, en travers devant toi.", "Le [d:pied droit] se pose : le [d:bras droit] balaie vers le bas en arc, jusqu'à deux poings de distance de la cuisse droite, coude presque tendu. En même temps, le [g:poing gauche] revient à la hanche.", "Même position que le 1, en miroir."],
  't1-04': ["Le [g:pied gauche] avance d'un pas. Pendant ce pas, le [d:bras droit] remonte devant toi, relâché, à hauteur du plexus. [g:Poing gauche] à la hanche.", "Le [g:pied gauche] se pose : le [g:poing gauche] part tout droit. En même temps, le [d:bras droit] revient à la hanche.", "C'est le 2 en miroir."],
  't1-05': ["Tête et bras partent ensemble vers l'avant de la salle. Le [g:pied gauche] part vers le centre et loin devant. Pendant ce temps, [g:poing gauche] à l'épaule droite, [d:bras droit] tendu vers le bas, en travers devant toi.", "Le [g:pied gauche] se pose, genou plié : le [g:bras gauche] balaie vers le bas en arc. En même temps, le [d:poing droit] revient à la hanche.", "Un pas et demi de long, une largeur d'épaule de côté. Le genou avant cache les orteils. Jambe arrière tendue, talon posé, pied arrière ouvert d'environ 30°."],
  't1-06': ["Les pieds ne bougent pas. Le [g:bras gauche] monte au centre, relâché, à hauteur du plexus. [d:Poing droit] à la hanche.", "Le [d:poing droit] part tout droit. En même temps, le [g:bras gauche] revient à la hanche.", "Le poing qui frappe est du côté opposé au pied avant : c'est « Baro »."],
  't1-07': ["Poids sur le [g:pied gauche]. Tête et bras tournent ensemble à droite. Le [d:pied droit] quitte l'arrière et vient se placer à droite du pied gauche, à un pas. Pendant ce pas, le [g:poing gauche] s'arme en arrière, à un poing de distance au-dessus de l'épaule. [d:Bras droit] devant toi, au niveau du plexus.", "Le [d:pied droit] se pose : l'[g:avant-bras gauche] balaie de l'extérieur vers le centre. Le poing s'arrête sur la ligne du milieu, poignet à hauteur du plexus. En même temps, le [d:poing droit] revient à la hanche.", "[d:Pied droit] devant, c'est le [g:bras gauche] qui bloque. Garde le coude près du corps."],
  't1-08': ["Le [g:pied gauche] avance d'un pas. Pendant ce pas, le [g:bras gauche] descend devant toi, relâché, à hauteur du plexus. [d:Poing droit] à la hanche.", "Le [g:pied gauche] se pose : le [d:poing droit] part tout droit. En même temps, le [g:bras gauche] revient à la hanche.", "[g:Pied gauche] devant, [d:poing droit] : côtés opposés, c'est « Baro »."],
  't1-09': ["Poids sur la plante du [d:pied droit]. Tête et bras se retournent ensemble. Demi-tour vers la gauche : le [g:pied gauche] fait le tour. Pendant ce temps, [g:bras gauche] allongé dans la nouvelle direction, [d:poing droit] armé en arrière, à hauteur de la tête.", "Le [g:pied gauche] se pose : l'[d:avant-bras droit] balaie de l'extérieur vers le centre et le poing s'arrête sur la ligne du milieu. En même temps, le [g:poing gauche] rentre à la hanche.", "Même position que le 7, bras et jambes échangés."],
  't1-10': ["Le [d:pied droit] avance d'un pas. Pendant ce pas, le [d:bras droit] descend devant toi, relâché, à hauteur du plexus. [g:Poing gauche] à la hanche.", "Le [d:pied droit] se pose : le [g:poing gauche] part tout droit. En même temps, le [d:bras droit] revient à la hanche.", "C'est le 8 en miroir."],
  't1-11': ["Tête et bras partent ensemble vers l'avant de la salle. Le [d:pied droit] part vers le centre et loin devant. Pendant ce temps, [d:poing droit] à l'épaule gauche, [g:bras gauche] tendu vers le bas, en travers devant toi.", "Le [d:pied droit] se pose, genou plié : le [d:bras droit] balaie vers le bas en arc. En même temps, le [g:poing gauche] revient à la hanche.", "C'est le 5 en miroir. Talon arrière bien posé."],
  't1-12': ["Les pieds ne bougent pas. Le [d:bras droit] monte au centre, relâché, à hauteur du plexus. [g:Poing gauche] à la hanche.", "Le [g:poing gauche] part tout droit. En même temps, le [d:bras droit] revient à la hanche.", "[d:Pied droit] devant, [g:poing gauche] : c'est « Baro »."],
  't1-13': ["Tête et bras partent ensemble à gauche. Le [g:pied gauche] quitte l'arrière et vient se placer à gauche du pied droit, à un pas. Pendant ce temps, les bras se croisent devant le plexus : le [g:bras gauche] passe sous le [d:bras droit].", "Le [g:pied gauche] se pose : l'[g:avant-bras gauche] monte au-dessus du front, le poing plus haut que le coude. En même temps, le [d:poing droit] revient à la hanche.", "Un poing d'espace vers l'avant, entre le front et le poignet. Ne monte pas le bras trop haut."],
  't1-14': ["Les deux poings devant la poitrine. Le [d:genou droit] monte, le [d:pied droit] frappe droit devant et revient, genou plié. Pendant que la jambe se replie, le [g:bras gauche] s'allonge devant toi, relâché, à hauteur du plexus, et le [d:poing droit] retourne à la hanche.", "Le [d:pied droit] se pose devant, plante d'abord : le [d:poing droit] part de la hanche. En même temps, le [g:bras gauche] revient à la hanche.", "Tu restes face à la gauche : on ne tourne pas."],
  't1-15': ["Poids sur la plante du [g:pied gauche]. Tête et bras partent ensemble derrière toi. Demi-tour vers la droite : le [d:pied droit] fait le tour. Pendant ce temps, les bras se croisent devant le plexus : le [d:bras droit] passe sous le [g:bras gauche].", "Le [d:pied droit] se pose : l'[d:avant-bras droit] monte au-dessus du front. En même temps, le [g:poing gauche] revient à la hanche.", "Même position que le 13, en miroir."],
  't1-16': ["Les deux poings devant la poitrine. Le [g:genou gauche] monte, le [g:pied gauche] frappe droit devant et revient, genou plié. Pendant que la jambe se replie, le [d:bras droit] s'allonge devant toi, relâché, à hauteur du plexus, et le [g:poing gauche] retourne à la hanche.", "Le [g:pied gauche] se pose devant : le [g:poing gauche] part de la hanche. En même temps, le [d:bras droit] revient à la hanche.", "C'est le 14 en miroir."],
  't1-17': ["Poids sur le [d:pied droit]. Tête et bras partent ensemble vers le départ. Quart de tour à droite, dos à l'avant de la salle. Le [g:pied gauche] part loin devant. Pendant ce temps, [g:poing gauche] à l'épaule droite, [d:bras droit] tendu vers le bas, en travers devant toi.", "Le [g:pied gauche] se pose, genou plié : le [g:bras gauche] balaie vers le bas en arc. En même temps, le [d:poing droit] revient à la hanche.", "Position longue, [g:pied gauche] devant. C'est le dernier blocage."],
  't1-18': ["Le [d:pied droit] avance, toujours en position longue : reste bas. Pendant ce pas, le [g:bras gauche] monte devant toi, relâché, à hauteur du plexus. [d:Poing droit] à la hanche.", "Le [d:pied droit] se pose : le [d:poing droit] part, et tu cries Kihap au moment exact de la frappe. En même temps, le [g:bras gauche] revient à la hanche.", "C'est le seul cri du poomsae."],
  fin: ["Poids sur le [d:pied droit]. Demi-tour vers la gauche : le [g:pied gauche] fait le tour par derrière. Tu finis face à l'avant de la salle.", "Le [g:pied gauche] se pose à une longueur de pied du droit. Poings fermés sous la ceinture.", "Tu es revenu en position de départ. C'est fini quand tu es immobile."],
};

// Les neuf détails de l'ancienne page, et où chacun s'affiche ('depart', ou des mouvements). Pas étendus aux 7 à 18.
export const CONSEILS = [
  { ou: ['depart'], texte: "<b>Position de départ (Joumbi).</b> Pars pieds joints et ouvre le pied gauche d'une longueur de pied. Les mains montent ouvertes jusqu'au plexus pendant que tu inspires, puis redescendent en poings devant le bas-ventre pendant que tu souffles. Garde un poing d'espace entre les deux, les coudes un peu pliés et les épaules basses." },
  { ou: ['t1-01'], texte: "<b>Le pied du mouvement 1.</b> Mets ton poids sur l'avant du pied droit pour libérer le gauche. Il glisse au ras du sol et se pose par l'avant. Quand le blocage finit, le talon est posé." },
  { ou: ['t1-02', 't1-04'], texte: "<b>Le pas des mouvements 2 et 4.</b> Marche comme d'habitude, sans raideur dans les genoux, mais pose l'avant du pied avant le talon." },
  { ou: ['t1-03'], texte: "<b>Le demi-tour du mouvement 3.</b> Ton pivot, c'est l'avant du pied gauche : tout ton poids est dessus pendant que tu tournes." },
  { ou: ['t1-05'], texte: "<b>La position longue du mouvement 5.</b> Vérifie ton talon arrière : à la fin, il est posé au sol." },
  { ou: ['t1-01', 't1-03', 't1-05'], texte: "<b>Blocage bas (Ale Maki).</b> À la fin, le bras est presque droit et le poing s'arrête à deux poings de distance de la cuisse de la jambe avant, aligné avec le genou. Pour y arriver, il balaie en courbe, en même temps que le buste tourne. L'autre poing rentre juste au-dessus de la ceinture, paume vers le haut, poignet droit." },
  { ou: ['t1-02', 't1-04', 't1-06'], texte: "<b>Coup de poing (Montong Jileugui).</b> Vise la hauteur du plexus. Le poing part de la taille et file droit, coude près du corps, et ne se retourne qu'à la toute fin. L'autre bras rentre à la taille sans entraîner son épaule vers l'arrière." },
  { ou: ['t1-01', 't1-02', 't1-03', 't1-04'], texte: "<b>Ap Seugui.</b> Un pas de marche, buste droit, poids réparti sur les deux pieds. L'intérieur du pied avant et celui du talon arrière suivent une même ligne. Le pied arrière s'ouvre d'environ 30°." },
  { ou: ['t1-05', 't1-06'], texte: "<b>Ap Koubi Seugui.</b> Un pas et demi de long, une largeur d'épaule de côté. Le genou avant plie jusqu'à cacher les orteils, sans aller plus loin. La jambe arrière est tendue, son pied ouvert de 30°." },
];

// « Comment m'entraîner ». Les trois étapes « sans les pieds » vont avec les trois images du mouvement 1.
export const EMPLOI = {
  sansPieds: {
    titre: "D'abord, sans les pieds",
    etapes: [
      { texte: "<b>Avant</b><br>Prends la position de l'image « Avant ». Devant un miroir, si tu en as un.", points: [] },
      {
        texte: "<b>Un</b><br>Prends la position de l'image « Un », sans bouger les pieds. Pour un blocage, tiens-la deux secondes.",
        points: [
          "<b>Ale Maki</b> : le poing qui va bloquer est à l'épaule opposée.",
          "<b>Montong An Maki</b> : il est en arrière, au-dessus de l'épaule du même côté.",
          "<b>Eulgoul Maki</b> : il est en bas, sous l'autre bras.",
          "<b>Coup de poing</b> : le bras qui a bloqué vient devant toi, relâché. L'autre poing attend à la hanche.",
          "<b>14 et 16</b> : l'image « Un » montre le coup de pied. Lève la jambe.",
        ],
      },
      {
        texte: "<b>Deux</b><br>Passe à l'image « Deux », pieds immobiles. Les deux bras partent ensemble. Suis les flèches, quand il y en a.",
        points: [
          "<b>14 et 16</b> : repose le pied devant et frappe quand il touche le sol.",
          "Refais la préparation puis le geste <b>cinq fois</b>, en disant « un… deux ».",
        ],
      },
    ],
  },
  avecPieds: {
    titre: "Puis, avec les pieds",
    etapes: [
      "<b>Ajoute le pied</b><br>« Un » : il voyage. « Deux » : il se pose. Lance l'élève en « Très lent » et bouge avec lui.",
      "<b>Et le suivant</b><br>Ça sort sans réfléchir ? Passe au suivant, puis enchaîne les deux.",
    ],
  },
  retenir: {
    titre: "À retenir",
    etapes: [
      "<b>Jamais le coup avant le pied.</b> Les bras se préparent pendant tout le trajet du pied. Le blocage ou le coup finit toujours après que le pied s'est posé.",
      "<b>Les deux bras bougent ensemble.</b> Un bras bloque ou frappe, l'autre revient à la hanche, paume vers le haut. Si un bras reste immobile, il manque la moitié du geste.",
    ],
  },
  aPropos: {
    titre: "À propos de cette page",
    paragraphes: [
      "Au départ, l'élève est face à toi, comme dans un miroir : son bras gauche est à ta gauche.",
      "Les petites images sont parfois vues de l'autre côté : c'est le même geste. La flèche montre le chemin du poing ou du pied. Avec les bâtons, les pointillés au sol montrent là où le pied va se poser.",
      "« Temps → » avance d'un temps, « ← Temps » revient en arrière.",
    ],
  },
};

// Trois phrases de l'ancienne page, reprises sous « À propos de cette page ».
export const PRONONCIATION = "Écrit 1<span lang=\"ko\">장</span>, se dit il-jang (<span lang=\"ko\">일장</span>).";
export const SCHEMA = "L'ordre des mouvements, la place des poings et le bras qui vient devant avant un coup de poing sont relus image par image sur la vidéo du Kukkiwon, et recoupés avec la fiche de la FFTDA. Le bonhomme ne montre ni le poids du corps ni la rotation des hanches : ça, c'est le cours. Le personnage tourne sur la plante du pied, talon à peine levé : fais comme lui. Il finit environ un mètre derrière son point de départ. Dans la vidéo du Kukkiwon, c'est environ 1,20 m.";
export const SOURCE_KUKKIWON = "Avec nos mots, d'après la vidéo « TAEGEUK 1JANG » du Kukkiwon (15 mars 2021). Le lien est dans Sources. Si ton professeur dit autre chose, c'est lui qui a raison.";

// Ce que l'écran montre d'un de ces textes, ou d'un texte long : les marques [g:...] et [d:...] en mots de couleur, une
// espace insécable avant « : ? ! ; » et dans les guillemets (le signe ne tombe jamais seul en début de ligne), et trois
// expressions qui ne se coupent pas. Les données jugées, elles, ne changent pas d'un signe.
export const aLEcran = (texte) => texte
  .replace(/\[([gd]):([^\]]+)\]/g, (_, c, mot) => `<b class="cote-${c === 'g' ? 'gauche' : 'droite'}">${mot}</b>`)
  .replace(/ (?=[:?!;»])|(?<=«) /g, '\u00a0')
  .replace(/au-dessus|avant-bras|presque tendu/gi, '<span class="insecable">$&</span>');
