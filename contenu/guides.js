// Kihapp, contenu/guides.js (lot « guide d'unité »)
// ====================================================================
// Les sept guides des unités 1 à 7 de parcours.js, dans le même ordre ; l'unité 8 « Pour aller plus loin » n'a pas de guide. Chaque guide a trois
// blocs de texte : « Pour retenir » (1 à 3 astuces, écrites par le Jarvis), « Au dojang »
// (0 à 2 faits sourcés) et « Ce que le jury regarde » (ce que la compétition ou le passage de
// grade note ; seul Taegeuk Il Jang en a, 8 lignes). [] = le bloc n'existe pas à l'écran. Le
// bloc « Phrases clés » ne s'écrit PAS ici : l'écran le tire d'ELEMENTS (tous les éléments de l'unité).
//
// - retenir : { texte, mots } ; `mots` liste les ids du vocabulaire que l'astuce nomme.
// - dojang : { texte, sources, mots? } ; `sources` sont des clés de SOURCES, jamais J.
// - jury : { texte, sources } ; mêmes sources que dojang, et aucune ligne ne nomme un mot du vocabulaire.
// guides_test.js vérifie que chaque mot existe et que son fftda figure tel quel dans le texte.
//
// Source des textes : context/import/taekwondo/2026-10-27_kihapp_guides-unite_contenu.md.
// Donnée pure : aucun accès à window ni à document.

export const GUIDES = [
  {
    unite: "compter",
    retenir: [
      {
        texte: "Par paires : Hana, Dul ; Set, Net ; Dosot, Yosot. Set et Net ne changent que d'une lettre, Dosot et Yosot finissent pareil.",
        mots: ["hana", "doul", "set", "net", "dasot", "yosot"],
      },
      {
        texte: "Ilgop, comme « il galope », pour 7 ; Ahop, comme « allez, hop ! », pour 9 ; Yeul, le plus court, ferme la série à 10.",
        mots: ["ilgop", "ahop", "yeul"],
      },
    ],
    dojang: [
      {
        texte: "Le lexique de la FFTDA a une seconde série pour les rangs : Il pour 1er, Yi pour 2e, Sam pour 3e. C'est le Il de Taegeuk Il Jang, le premier poomsae.",
        sources: ["L", "T1"],
        mots: ["taegueug-il-jang"],
      },
    ],
    jury: [],
  },
  {
    unite: "commandements",
    retenir: [
      {
        texte: "Par contraires : Sijak (Commencez) et Keuman (Arrêtez), Tchalyot (Garde à vous) et Chwio (Repos).",
        mots: ["shijak", "keuman", "tchaliot", "chwio"],
      },
    ],
    dojang: [
      // « Ce nom, c'est toi qui l'annonces » vient du livret du club, transcrit dans
      // context/import/taekwondo/2026-12-18_programme-club_grilles-adultes-8e-a-1er-keup.md, et non de la source T1.
      {
        texte: "Avant Taegeuk Il Jang : Tchalyot, Kyongnye, Joumbi, puis le nom du poomsae et Sijak. Ce nom, c'est toi qui l'annonces, à voix haute : le livret du club le demande. À la fin, Baro te ramène en position de départ.",
        sources: ["T1"],
        mots: ["taegueug-il-jang", "tchaliot", "kyongnye", "tchoumbi", "shijak", "baro"],
      },
      {
        texte: "Kihap, le cri, se pousse une seule fois dans Taegeuk Il Jang : au dernier coup de poing.",
        sources: ["T1", "K"],
        mots: ["kihap", "taegueug-il-jang"],
      },
    ],
    jury: [],
  },
  {
    unite: "salle",
    retenir: [
      {
        texte: "Les deux mots en Do vont ensemble : le Dojang, la salle, et le Dobok, la tenue que tu y portes.",
        mots: ["dojang", "dobok"],
      },
    ],
    dojang: [],
    jury: [],
  },
  {
    unite: "corps",
    retenir: [
      {
        texte: "Trois étages, de bas en haut : Alé, Montong, Eulgoul. Montre-les sur toi en les disant.",
        mots: ["ale", "montong", "eulgoul"],
      },
      {
        texte: "Ces trois mots reviennent devant les blocages de l'unité 6 : Ale Maki, Montong Maki, Eulgoul Maki.",
        mots: ["ale-maki", "montong-an-maki", "eulgoul-maki"],
      },
    ],
    dojang: [],
    jury: [],
  },
  {
    unite: "positions",
    retenir: [
      {
        texte: "Toutes finissent par Seugui, la position : retiens le premier mot.",
        mots: ["seugui"],
      },
      {
        texte: "Ap Seugui, un pas entre les pieds ; Ap Koubi Seugui, un pas et demi de long et une largeur d'épaule de côté : le mot en plus, c'est le demi-pas en plus.",
        mots: ["ap-seugui", "ap-koubi-seugui"],
      },
      {
        texte: "Jounbi Seugui, les pieds à un pied d'écart ; Naranhi Seugui, à une largeur d'épaules : le plus large des deux, c'est Naranhi.",
        mots: ["jounbi-seugui", "naranhi-seugui"],
      },
    ],
    dojang: [
      {
        texte: "La feuille du club décrit Tchaliot Seugui talons joints, pointes ouvertes à 45°. La fiche FFTDA de Taegeuk Il Jang place le salut pieds joints. Fais comme en cours.",
        sources: ["C", "T1", "P"],
        mots: ["taegueug-il-jang", "tchaliot-seugui"],
      },
      {
        texte: "Joumbi, la position de départ du poomsae, se prend en Jounbi Seugui.",
        sources: ["T1"],
        mots: ["tchoumbi", "jounbi-seugui"],
      },
    ],
    jury: [],
  },
  {
    unite: "techniques",
    retenir: [
      {
        texte: "Le dernier mot dit le geste : Maki bloque, Jileugui frappe du poing, Tchagui frappe du pied. Le premier dit souvent la hauteur, vue dans Les niveaux.",
        mots: ["maki", "jileugui", "tchagui"],
      },
    ],
    dojang: [],
    jury: [],
  },
  {
    unite: "taegeuk-il-jang",
    retenir: [
      {
        texte: "Trois parties sur le même modèle : quatre gestes en Ap Seugui, blocage puis coup de poing, deux fois ; puis Ale Maki et un coup de poing en Ap Koubi Seugui.",
        mots: ["ap-seugui", "ale-maki", "ap-koubi-seugui"],
      },
      {
        texte: "Le blocage monte d'une partie à l'autre : Ale Maki, puis Montong An Maki, puis Eulgoul Maki.",
        mots: ["ale-maki", "eulgoul-maki"],
      },
      {
        texte: "Dans la troisième partie, Ap Tchagui vient avant les coups de poing ; le Kihap tombe sur le tout dernier, le 18.",
        mots: ["ap-tchagui", "kihap"],
      },
    ],
    dojang: [
      {
        texte: "La fiche de la FFTDA compte 24 numéros, Kihapp en compte 18 comme le Kukkiwon : le salut et Joumbi en ouvrent et en ferment la liste, et le coup de pied et le coup de poing du 14 et du 16 y font deux numéros.",
        sources: ["T1", "K"],
        mots: ["tchoumbi"],
      },
    ],
    jury: [
      {
        texte: "Ta feuille du club note le poomsae sur 20 : le diagramme, donc le tracé au sol, et l'exécution. Tout ce qui suit vient d'ailleurs, pour t'aider à progresser.",
        sources: ["C"],
      },
      {
        texte: "En compétition, le règlement World Taekwondo retire 0,3 point quand on s'arrête trois secondes ou plus parce qu'on a oublié le mouvement suivant.",
        sources: ["WT"],
      },
      {
        texte: "Même retrait, en compétition, quand le regard ne suit pas le côté où part le geste.",
        sources: ["WT"],
      },
      {
        texte: "Même retrait, en compétition, pour une respiration bruyante.",
        sources: ["WT"],
      },
      {
        texte: "En compétition toujours, recommencer le poomsae coûte 0,6 point, quel que soit le nombre de mouvements déjà faits.",
        sources: ["WT"],
      },
      {
        texte: "Pour la ceinture jaune, la fédération (FFTDA) note l'ordre des mouvements sur 10 : 0 si tu ne finis pas le poomsae, 1 à 4 si tu te trompes dans plusieurs mouvements, 5 à 9 avec peu d'erreurs, 10 sans erreur.",
        sources: ["REF"],
      },
      {
        texte: "Elle note aussi sur 10 la ligne cible de tes frappes et de tes blocages : pas du tout, en partie, toujours.",
        sources: ["REF"],
      },
      {
        texte: "Le livret de la fédération ajoute les pas glissés et les pivots, le nœud de la ceinture, la licence et le passeport. Ta feuille du club n'en parle pas : demande en cours si tu veux les travailler.",
        sources: ["LIV"],
      },
    ],
  },
];
