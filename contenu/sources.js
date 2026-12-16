// sources.js, lot K2 de Kihapp
//
// Les sources du contenu. Chaque élément de vocabulaire cite ses clés
// (L, T1, P, K, C, J...). C et J n'ont pas d'adresse : C est la grille du club
// (reçue le 16/12/2026), J du texte composé pour Kihapp. Une source sans adresse porte une
// `mention`, le texte que l'écran Sources met devant sa date (« Reçue le 16/12/2026 »).

export const SOURCES = {
  L: {
    titre: "Lexique officiel FFTDA",
    date: "27/09/2005",
    url: "https://www.fftda.fr/files/file/Grades/Position%20de%20Base/Lexique%20Officiel.pdf",
  },
  T1: {
    titre: "Poumse Taegueug Il Jang, fiche FFTDA",
    date: "12/09/2005",
    url: "https://www.fftda.fr/files/file/Grades/Vid%C3%A9o/Taegueug%20Il%20Jang.pdf",
  },
  P: {
    titre: "Les positions de base, FFTDA",
    date: "05/01/2011",
    url: "https://www.fftda.fr/files/file/DS_DANS/PROG_DAN_POST_OFF.pdf",
  },
  K: {
    titre: "TAEGEUK 1JANG, chaîne Kukkiwon World Taekwondo Headquarters",
    date: "15/03/2021",
    url: "https://www.youtube.com/watch?v=WhkjRruCBTo",
  },
  WT: {
    titre: "Poomsae Competition Rules & Interpretation, World Taekwondo",
    date: "30/09/2024",
    url: "https://www.worldtaekwondo.org/att_file/documents/Poomsae%20Competition%20Rules%20and%20Interpretation%20(In%20force%20as%20of%20September%2030%202024).pdf",
  },
  WTF: {
    titre: "Poomsae Scoring Guidelines for International Referees, WTF (copie d'un hébergeur tiers, rien ne prouve qu'elle est encore en vigueur)",
    date: "21/01/2014",
    url: "https://d17nlwiklbtu7t.cloudfront.net/983/document/Poomsae_scoring_guidelines.pdf",
  },
  REF: {
    titre: "Référentiel de notation des keups, FFTDA",
    date: "31/07/2020",
    url: "https://www.fftda.fr/files/file/DS_DANS/2020/Referantiel%20de%20Notation.pdf",
  },
  LIV: {
    titre: "Progression française des keups, livret ados/adultes, FFTDA",
    date: "21/01/2019",
    url: "https://www.fftda.fr/files/file/DS_DANS/2020/18-012_LivretA4_v1.pdf",
  },
  C: {
    titre: "Grille de passage ceinture jaune (9e keup adulte), club",
    date: "16/12/2026",
    url: null,
    mention: "Reçue le",
  },
  J: {
    titre: "Composé pour Kihapp à partir du lexique FFTDA",
    date: "23/10/2026",
    url: null,
    mention: "Composé pour Kihapp,",
  },
};
