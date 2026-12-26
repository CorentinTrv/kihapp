// vocabulaire.js, lot K2 de Kihapp
//
// Les éléments du vocabulaire. Depuis le complément 3 du lot « grille du club » (16/12/2026), les unités 1 à 7 ne
// contiennent que les mots de la grille du club (source C), avec ses noms et ses définitions mot pour mot ; les autres
// mots (14, hors grille) sont dans l'unité 8 « plus-loin », ids et définitions inchangés. Les nombres 11 à 18 et les
// mots de famille n'ont pas d'unité. Le nom d'avant (FFTDA) d'un mot renommé est en tête de ses variantes
// (sauf « Montong Maki » : son ancien nom est celui d'un autre blocage, voir plus bas).
// Données pures : aucun accès à window, document ni localStorage.
//
// Un élément : { id, categorie, unite, fftda, variantes, fr, hangeul,
// audioTexte, sources, doute, exercice, illustration }.
// - fftda : la graphie affichée (celle de la grille du club, sinon celle de la FFTDA) ;
// - variantes : autres graphies, jamais affichées comme nom principal ;
// - audioTexte : ce que lit la synthèse vocale, hangeul et espaces seulement
//   (égal à hangeul quand rien n'est précisé) ;
// - exercice : false = affiché ou utilisé par la dictée, jamais interrogé ;
// - illustration : null, ou { poomsae, mouvement } quand une image existe
//   (posée au lot K14 sur cinq éléments, voir ILLUSTRATIONS) ;
// - seuil : présent (et faux) seulement sur les onze mots ajoutés par le lot « grille du club », plus Tchaliot Seugui
//   (devenu interrogeable dans ce lot) : ils comptent dans le total de leur unité, pas dans le 80 % qui ouvre
//   l'unité suivante (voir HORS_SEUIL) ;
// - uniteAvant : présent seulement sur les 14 mots partis en unité 8 « Pour aller plus loin » : l'unité où ils étaient avant le
//   complément 3 du lot grille du club (voir UNITE_AVANT). etatUnites s'en sert pour ne pas refermer une unité déjà franchie.

// Le son de Montong Maki dit « an » (audioTexte), alors que le mot de la feuille ne le porte pas : dit sous le mot au Lexique
// (ecrans/lexique.js) et à la fin du doute n° 10.
export const NOTE_DE_LA_VOIX = {
  "montong-an-maki": "La voix dit «\u00a0momtong an makgi\u00a0», le nom coréen. Sur la feuille du club, le mot est Montong Maki.",
};

// Les textes des doutes, écrits une seule fois et partagés. Un élément porte un seul doute.
const DOUTES = {
  1: "La FFTDA écrit Tchoumbi dans le lexique et Joumbi au n° 23 de la fiche Taegueug Il Jang : même mot, 준비.",
  2: "Le Kukkiwon écrit 품새 ; 품세 est l'ancienne graphie, prononcée presque pareil.",
  3: "La feuille du club décrit Tchaliot Seugui talons joints, pointes ouvertes à 45°. La fiche FFTDA d'Il Jang place le salut pieds joints. Fais comme en cours.",
  4: "La FFTDA ajoute Seugui ; en coréen la position s'appelle 앞굽이 seule.",
  5: "Bandé : le poing du côté de la jambe avant. Baro : le poing du côté opposé. Les noms se lisent facilement à l'envers : regarde l'image.",
  6: "Écrit 1장, se dit il-jang (일장).",
  7: "Composé pour Kihapp : le lexique FFTDA donne Yeul et les unités, pas les nombres de 11 à 19.",
  8: "Kihapp disait « distants d'un pied » jusqu'à la v6. Le club donne cette distance à Jounbi Seugui, et la largeur d'épaules à Naranhi Seugui. Kihapp suit le club.",
  9: "관장님 veut dire mot à mot «\u00a0directeur du club\u00a0». Le club le traduit «\u00a0maître fondateur, grand maître\u00a0» : Kihapp suit le club.",
  10: "Le club et la FFTDA séparent deux blocages : Montong Maki, bras du côté de la jambe avant ; Montong An Maki, bras du côté de la jambe arrière, comme aux mouvements 7 et 9 d'Il Jang. En coréen, «\u00a0an\u00a0» (안) veut dire «\u00a0vers l'intérieur\u00a0» : le Kukkiwon dit «\u00a0anmakgi\u00a0» pour les deux bras. " + NOTE_DE_LA_VOIX["montong-an-maki"],
};

// Ap Koubi Seugui garde le doute 4, et cette phrase se lit à la suite (un seul doute par élément, donc pas de numéro à elle).
const SUITE_DU_DOUTE_4 = "Kihapp disait « un pas et demi » : c'est la longueur. Le club décrit l'écart sur le côté, une largeur d'épaule.";

// L'image d'un élément : le mouvement du poomsae qui le montre (lot K14).
const ILLUSTRATIONS = {
  "ale-maki": { poomsae: "taegeuk-il-jang", mouvement: "t1-01" },
  "montong-bande-jileugui": { poomsae: "taegeuk-il-jang", mouvement: "t1-02" },
  "montong-baro-jileugui": { poomsae: "taegeuk-il-jang", mouvement: "t1-06" },
  "ap-seugui": { poomsae: "taegeuk-il-jang", mouvement: "t1-01" },
  "ap-koubi-seugui": { poomsae: "taegeuk-il-jang", mouvement: "t1-05" },
  // Le geste neuf de contenu/techniques.js (bras du côté de la jambe avant) : les 7 et 9 d'Il Jang montrent l'autre bras.
  "montong-an-maki": { poomsae: "techniques", mouvement: "montong-an-maki" },
  "eulgoul-maki": { poomsae: "taegeuk-il-jang", mouvement: "t1-13" },
  "ap-tchagui": { poomsae: "taegeuk-il-jang", mouvement: "t1-14" },
};

// Les onze mots ajoutés par la grille du club (dix, puis Montong Jileugui) et Tchaliot Seugui, ancien mot jamais interrogé avant ce lot : l'élève qui avait déjà passé le seuil d'une unité ne la voit pas
// se refermer parce que le total a grossi (moteur/parcours_logique.js, etatUnites).
const HORS_SEUIL = new Set([
  "jounbi-seugui", "kyorugui-jounbi-seugui", "ale-jileugui", "eulgoul-jileugui", "bandal-tchagui",
  "nelyeu-tchagui", "mireu-tchagui", "taekwondo", "kyorugui", "gwan-jang-nim", "montong-jileugui", "tchaliot-seugui",
]);

// Les 14 mots partis en unité 8 et l'unité où ils étaient avant la grille du club : ils comptaient dans le 80 % de cette unité,
// et un élève qui l'avait franchie ne doit pas la voir se refermer parce qu'ils n'y sont plus (moteur/parcours_logique.js).
const UNITE_AVANT = {
  "dwiro-dora": "commandements", "dora": "commandements", "ann-ja": "commandements", "jesari": "commandements",
  "ti": "salle", "keup": "salle", "dan": "salle",
  "joumok": "corps", "bal": "corps", "palmok": "corps", "ap-tchouk": "corps",
  "moa-seugui": "positions",
  "montong-bande-jileugui": "techniques", "montong-baro-jileugui": "techniques",
};

// n : numéro du doute, ou null. suite : phrase lue à la suite du texte du doute.
const doute = (n, suite = "") => (n === null ? null : { n, texte: suite ? `${DOUTES[n]} ${suite}` : DOUTES[n] });

function el(id, categorie, unite, fftda, variantes, fr, hangeul, sources, n, exercice, audioTexte = hangeul, suiteDoute = "") {
  return {
    id,
    categorie,
    unite,
    fftda,
    variantes,
    fr,
    hangeul,
    audioTexte,
    sources,
    doute: doute(n, suiteDoute),
    exercice,
    illustration: ILLUSTRATIONS[id] ?? null,
    ...(HORS_SEUIL.has(id) ? { seuil: false } : {}),
    ...(UNITE_AVANT[id] ? { uniteAvant: UNITE_AVANT[id] } : {}),
  };
}

export const VOCABULAIRE = [
  // Compter (10)
  el("hana", "compter", "compter", "Hana", [], "1", "하나", ["L", "C"], null, true),
  el("doul", "compter", "compter", "Dul", ["Doul"], "2", "둘", ["L", "C"], null, true),
  el("set", "compter", "compter", "Set", [], "3", "셋", ["L", "C"], null, true),
  el("net", "compter", "compter", "Net", [], "4", "넷", ["L", "C"], null, true),
  el("dasot", "compter", "compter", "Dosot", ["Dasot", "Daseot"], "5", "다섯", ["L", "C"], null, true),
  el("yosot", "compter", "compter", "Yosot", ["Yeoseot"], "6", "여섯", ["L", "C"], null, true),
  el("ilgop", "compter", "compter", "Ilgop", [], "7", "일곱", ["L", "C"], null, true),
  el("yeudol", "compter", "compter", "Yodol", ["Yeudol", "Yeodeol"], "8", "여덟", ["L", "C"], null, true),
  el("ahop", "compter", "compter", "Ahop", [], "9", "아홉", ["L", "C"], null, true),
  el("yeul", "compter", "compter", "Yeul", ["Yeol"], "10", "열", ["L", "C"], null, true),

  // Commandements (8)
  el("tchaliot", "commandement", "commandements", "Tchalyot", ["Tchaliot", "Charyeot"], "Garde à vous", "차렷", ["L", "C"], null, true),
  el("kyongnye", "commandement", "commandements", "Kyongnye", ["Kyeongnye", "Gyeongnye"], "Saluez", "경례", ["L", "C"], null, true),
  el("tchoumbi", "commandement", "commandements", "Joumbi", ["Tchoumbi", "Junbi"], "Préparation", "준비", ["L", "T1", "C"], 1, true),
  el("shijak", "commandement", "commandements", "Sijak", ["Shijak"], "Commencez", "시작", ["L", "C"], null, true),
  el("keuman", "commandement", "commandements", "Keuman", ["Geuman"], "Arrêtez", "그만", ["L", "C"], null, true),
  el("baro", "commandement", "commandements", "Baro", [], "Revenez", "바로", ["L", "C"], null, true),
  el("chwio", "commandement", "commandements", "Chwio", ["Swieo"], "Repos", "쉬어", ["L", "C"], null, true),
  el("kihap", "commandement", "commandements", "Kihap", ["Kiap", "Gihap"], "Cri venant du ventre (abdos contractés)", "기합", ["L", "T1", "C"], null, true),

  // La salle et les gens (7)
  el("taekwondo", "salle", "salle", "Taekwondo", [], "La voie des pieds et des poings", "태권도", ["C"], null, true),
  el("dojang", "salle", "salle", "Dojang", [], "La salle d'entraînement", "도장", ["L", "C"], null, true),
  el("kyorugui", "salle", "salle", "Kyorugui", [], "Combat", "겨루기", ["C"], null, true),
  el("gwan-jang-nim", "salle", "salle", "Gwan Jang Nim", [], "Maître fondateur, grand maître", "관장님", ["C"], 9, true),
  el("dobok", "salle", "salle", "Dobok", [], "Tenue", "도복", ["L", "C"], null, true),
  el("poumse", "salle", "salle", "Poumse", ["Poomsae", "Poumsae"], "Forme, combat imaginaire", "품새", ["L", "C"], 2, true),
  el("sa-beum-nim", "salle", "salle", "Sa beum nim", ["Sabeomnim", "Sabomnim"], "Maître", "사범님", ["L", "C"], null, true),

  // Les niveaux (3)
  el("ale", "niveau", "corps", "Alé", ["Ale", "Arae"], "Niveau bas", "아래", ["T1", "C"], null, true),
  el("montong", "niveau", "corps", "Montong", ["Momtong"], "Niveau moyen (plexus)", "몸통", ["T1", "C"], null, true),
  el("eulgoul", "niveau", "corps", "Eulgoul", ["Eolgul", "Olgul"], "Niveau haut (bouche)", "얼굴", ["T1", "C"], null, true),

  // Positions (6)
  el("tchaliot-seugui", "position", "positions", "Tchaliot Seugui", ["Charyeot Seogi"], "Talons joints, pointes de pieds ouvertes à 45°", "차렷서기", ["P", "C"], 3, true),
  el("jounbi-seugui", "position", "positions", "Jounbi Seugui", [], "Position de préparation, pieds parallèles, distance d'un pied", "준비서기", ["C"], null, true),
  el("naranhi-seugui", "position", "positions", "Naranhi Seugui", ["Naranhi Seogi", "Naranhi Seugi"], "Pieds parallèles, une largeur d'épaules", "나란히서기", ["P", "T1", "C"], 8, true),
  el("kyorugui-jounbi-seugui", "position", "positions", "Kyorugui Jounbi Seugui", [], "Préparez-vous au combat (en garde)", "겨루기준비서기", ["C"], null, true),
  el("ap-seugui", "position", "positions", "Ap Seugui", ["Ap Seogi", "Ap Seugi"], "Position de marche, un pas entre les pieds, intérieur des talons sur la même ligne, pied arrière désaxé à 30°", "앞서기", ["P", "T1", "C"], null, true),
  el("ap-koubi-seugui", "position", "positions", "Ap Koubi Seugui", ["Ap Koubi", "Ap Kubi", "Ap Gubi"], "Position longue, une largeur d'épaule, jambe avant fléchie (le genou cache les orteils), jambe arrière tendue, pied arrière ouvert à 30°", "앞굽이", ["P", "T1", "C"], 4, true, "앞굽이", SUITE_DU_DOUTE_4),

  // Techniques (10)
  el("ale-maki", "technique", "techniques", "Ale Maki", ["Arae Makgi", "Ale Makki"], "Blocage circulaire niveau bas, côté jambe avant", "아래막기", ["T1", "C"], null, true),
  // Id trompeur : « an maki » est le nom du blocage du côté de la jambe arrière (mouvements 7 et 9), pas de celui-ci. Il ne change
  // pas, les sauvegardes le portent. D'où aucune variante « An Maki » : ce serait un autre blocage.
  el("montong-an-maki", "technique", "techniques", "Montong Maki", [], "Blocage circulaire niveau moyen vers l'intérieur, côté jambe avant", "몸통안막기", ["T1", "C"], 10, true),
  el("eulgoul-maki", "technique", "techniques", "Eulgoul Maki", ["Eolgul Makgi", "Olgul Makgi", "Eulgoul Makki"], "Blocage ascendant niveau haut, côté jambe avant", "얼굴막기", ["T1", "C"], null, true),
  el("ale-jileugui", "technique", "techniques", "Ale Jileugui", [], "Attaque directe niveau bas (en dessous de la ceinture)", "아래지르기", ["C"], null, true),
  el("montong-jileugui", "technique", "techniques", "Montong Jileugui", [], "Attaque directe niveau moyen (plexus)", "몸통지르기", ["C"], null, true),
  el("eulgoul-jileugui", "technique", "techniques", "Eulgoul Jileugui", [], "Attaque directe niveau haut (bouche)", "얼굴지르기", ["C"], null, true),
  el("ap-tchagui", "technique", "techniques", "Ap Tchagui", ["Aptchagui", "Ap Tchagi", "Ap Chagi"], "Coup de pied avant avec le bol du pied", "앞차기", ["T1", "C"], null, true),
  el("bandal-tchagui", "technique", "techniques", "Bandal Tchagui", ["Pit Tchagui"], "Coup de pied semi-circulaire, pivot du pied 45°", "반달차기", ["C"], null, true),
  el("nelyeu-tchagui", "technique", "techniques", "Nelyeu Tchagui", [], "Coup de pied marteau direct", "내려차기", ["C"], null, true),
  el("mireu-tchagui", "technique", "techniques", "Mireu Tchagui", [], "Coup de pied de face en poussant, plat du pied", "밀어차기", ["C"], null, true),

  // Le poomsae (1)
  el("taegueug-il-jang", "poomsae", "taegeuk-il-jang", "Taegeuk Il Jang", ["Taegueug Il Jang", "Taeguk Il Jang"], "Premier poomsae", "태극 1장", ["T1", "K", "C"], 6, true, "태극 일장"),

  // Pour aller plus loin (14) : hors grille du club, ids et définitions d'avant le complément 3
  el("moa-seugui", "position", "plus-loin", "Moa Seugui", ["Moa Seogi", "Moa Seugi"], "Pieds joints, jambes tendues", "모아서기", ["P", "T1"], null, true),
  el("montong-bande-jileugui", "technique", "plus-loin", "Montong Bandé Jileugui", ["Momtong Bandae Jireugi", "Montong Bande Jileugi"], "Coup de poing au milieu, du côté de la jambe avant", "몸통반대지르기", ["T1", "K"], 5, true),
  el("montong-baro-jileugui", "technique", "plus-loin", "Montong Baro Jileugui", ["Momtong Baro Jireugi", "Montong Baro Jileugi"], "Coup de poing au milieu, du côté opposé à la jambe avant", "몸통바로지르기", ["T1", "K"], 5, true),
  el("dwiro-dora", "commandement", "plus-loin", "Dwiro Dora", ["Dwiro Dola"], "Demi-tour", "뒤로 돌아", ["L"], null, true),
  el("dora", "commandement", "plus-loin", "Dora", ["Dola"], "Tournez", "돌아", ["L"], null, true),
  el("ann-ja", "commandement", "plus-loin", "Ann ja", ["Anja"], "Assis", "앉아", ["L"], null, true),
  el("jesari", "commandement", "plus-loin", "Jésari", ["Jejari"], "Sur place", "제자리", ["L"], null, true),
  el("keup", "salle", "plus-loin", "Keup", ["Geup", "Kup"], "Niveau avant la ceinture noire", "급", ["L"], null, true),
  el("dan", "salle", "plus-loin", "Dan", [], "Niveau à partir de la ceinture noire", "단", ["L"], null, true),
  el("ti", "salle", "plus-loin", "Ti", ["Tti"], "Ceinture", "띠", ["L"], null, true),
  el("joumok", "corps", "plus-loin", "Joumok", ["Jumeok"], "Le poing", "주먹", ["L"], null, true),
  el("bal", "corps", "plus-loin", "Bal", [], "Le pied", "발", ["L"], null, true),
  el("palmok", "corps", "plus-loin", "Palmok", [], "L'avant-bras (côté radius)", "팔목", ["L"], null, true),
  el("ap-tchouk", "corps", "plus-loin", "Ap tchouk", ["Apchuk"], "Le bol du pied (dessous des métatarsiens)", "앞축", ["L"], null, true),

  // Mots de famille (4), jamais interrogés
  el("seugui", "famille", null, "Seugui", ["Seugi", "Seogi"], "Position", "서기", ["P"], null, false),
  el("maki", "famille", null, "Maki", ["Makki", "Makgi"], "Blocage", "막기", ["T1"], null, false),
  el("jileugui", "famille", null, "Jileugui", ["Jileugi", "Jireugi"], "Coup de poing", "지르기", ["T1"], null, false),
  el("tchagui", "famille", null, "Tchagui", ["Tchagi", "Chagi"], "Coup de pied", "차기", ["T1"], null, false),

  // Nombres de la dictée, 11 à 18 (8), jamais interrogés
  el("yeul-hana", "nombre-dictee", null, "Yeul Hana", ["Yeolhana"], "11", "열하나", ["L", "J"], 7, false),
  el("yeul-doul", "nombre-dictee", null, "Yeul Doul", ["Yeoldul"], "12", "열둘", ["L", "J"], 7, false),
  el("yeul-set", "nombre-dictee", null, "Yeul Set", ["Yeolset"], "13", "열셋", ["L", "J"], 7, false),
  el("yeul-net", "nombre-dictee", null, "Yeul Net", ["Yeolnet"], "14", "열넷", ["L", "J"], 7, false),
  el("yeul-dasot", "nombre-dictee", null, "Yeul Dasot", ["Yeoldaseot"], "15", "열다섯", ["L", "J"], 7, false),
  el("yeul-yosot", "nombre-dictee", null, "Yeul Yosot", ["Yeolyeoseot"], "16", "열여섯", ["L", "J"], 7, false),
  el("yeul-ilgop", "nombre-dictee", null, "Yeul Ilgop", ["Yeorilgop"], "17", "열일곱", ["L", "J"], 7, false),
  el("yeul-yeudol", "nombre-dictee", null, "Yeul Yeudol", ["Yeoryeodeol"], "18", "열여덟", ["L", "J"], 7, false),
];
