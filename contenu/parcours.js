// parcours.js, lot K2 de Kihapp
//
// Une ceinture et ses huit unités, dans l'ordre où l'élève les rencontre. Les unités 1 à 7 ne
// contiennent que ce que la grille du club demande pour la ceinture jaune ; la 8e, « Pour aller plus
// loin », reçoit les mots hors grille (sous-titre « Hors grille du club »). Les catégories famille et
// nombre-dictee n'ont pas d'unité.

export const CEINTURES = [
  { id: "vers-jaune", titre: "Vers la ceinture jaune" },
];

// Le jour du passage de ceinture au club (donnée du club, en dur, rien de réglable) : le compte à
// rebours du tableau « prêt pour l'examen » (moteur/pret_examen.js) part de cette date.
export const DATE_DU_PASSAGE = "2027-01-30";

export const UNITES = [
  { id: "compter", titre: "Compter", ceinture: "vers-jaune", ordre: 1 },
  { id: "commandements", titre: "Les commandements", ceinture: "vers-jaune", ordre: 2 },
  { id: "salle", titre: "La salle et les gens", ceinture: "vers-jaune", ordre: 3 },
  { id: "corps", titre: "Les niveaux", ceinture: "vers-jaune", ordre: 4 },
  { id: "positions", titre: "Les positions", ceinture: "vers-jaune", ordre: 5 },
  { id: "techniques", titre: "Les techniques", ceinture: "vers-jaune", ordre: 6 },
  { id: "taegeuk-il-jang", titre: "Taegeuk Il Jang", ceinture: "vers-jaune", ordre: 7 },
  { id: "plus-loin", titre: "Pour aller plus loin", sousTitre: "Hors grille du club", horsGrille: true, ceinture: "vers-jaune", ordre: 8 },
];
