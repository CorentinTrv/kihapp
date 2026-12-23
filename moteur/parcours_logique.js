// Kihapp, moteur/parcours_logique.js (lot K5)
// ====================================================================
// Module PUR : ni window, ni document, ni horloge. Il dit à l'élève où il en
// est dans son parcours (quelles unités sont ouvertes) et ce qui est fragile.
// Rien ici ne punit : une unité fermée est seulement « pas encore ».

/** Part des éléments d'une unité à avoir franchis (réussis au moins une fois) pour ouvrir la suivante. */
export const SEUIL_OUVERTURE = 0.8;

const BOITE_ACQUISE = 2;
const BOITE_FRAGILE_MAX = 2;
const MAX_POINTS_FAIBLES = 10;

// Franchi : réussi au moins une fois. En boîte 2 en ce moment, ou retombé mais avec plus de vues (v) que d'échecs (e) : il y a eu
// au moins une réponse qui n'était pas une faute. Ça ne s'annule jamais (une faute ajoute 1 à v ET à e), donc une unité ouverte le
// reste et Ti ne recule pas après une révision ratée. Le `e > 0` compte : un mot seulement hésité (examen blanc : b 1, v 1, e 0)
// n'a pas été réussi. Limite acceptée : un mot jamais réussi compte comme franchi dès qu'il a été hésité ET raté, dans un ordre ou
// dans l'autre (hésité puis raté, ou raté en leçon puis hésité en examen blanc).
const estFranchi = (el) => el !== undefined && (el.b >= BOITE_ACQUISE || (el.e > 0 && el.v > el.e));

/**
 * Une ligne par unité, dans l'ordre : { id, titre, total, acquis, ouverte, parcours, accessible }, plus `sousTitre` et `horsGrille`
 * quand l'unité en a (« Hors grille du club » et `horsGrille: true` pour l'unité 8).
 * total : éléments interrogeables (exercice: true) ; acquis : ceux en boîte 2
 * ou plus. La 1re unité est toujours ouverte ; une autre s'ouvre quand la
 * précédente est ouverte ET que 80 % de ses éléments sont franchis (voir estFranchi), OU quand l'élève a déjà vu (v > 0) un de ses
 * éléments interrogeables : une unité commencée ne se referme jamais, même si
 * du contenu neuf fait baisser le pourcentage de la précédente. Le 80 % se
 * mesure toujours sur l'unité d'avant. Une unité sans élément interrogeable
 * n'ouvre rien (0 sur 0 n'est pas une réussite).
 *
 * `ouverte` dit que l'unité est ouverte, jouée en avance comprise (elle ne se referme jamais). `parcours` dit qu'elle est sur le
 * parcours conseillé : la 1re unité, ou une unité dont la précédente est SUR LE PARCOURS et, au choix, franchie (par l'une des
 * deux chaînes ci-dessous) ou commencée. Le parcours ne se propage donc que d'unité sur le parcours en unité sur le parcours.
 * Deux effets voulus : une unité jouée en avance (grâce à « Tout ouvrir ») qui atteint 80 % ouvre la suivante mais ne la met pas
 * sur le parcours (pas de saut de Ti) ; une unité sur le parcours y reste, car une unité franchie le reste (Ti ne recule pas).
 * C'est `parcours` que uniteEnCours lit. `accessible` dit si l'élève peut lancer l'unité : vrai si elle est
 * ouverte, ou pour toutes les unités quand le réglage « Tout ouvrir » est allumé (`etat.reglages.toutOuvrir === true` ; absent
 * ou faux, `accessible` suit `ouverte`). Allumer le réglage ne change jamais l'unité en cours.
 * Limite connue et acceptée : sans mémoire, on ne distingue pas « ouverte par le parcours puis retombée » de « jouée en avance
 * juste après l'unité en cours ». Jouer en avance l'unité qui suit immédiatement l'unité en cours déplace donc Ti d'un cran, et la
 * limite se répète d'unité en unité : plusieurs unités commencées d'affilée juste après l'unité en cours la déplacent d'autant.
 * Jouer plus loin, avec un trou, ne la déplace pas.
 *
 * Deux chaînes de franchissement tournent côte à côte et `ouverte` est vraie si l'une des deux ouvre l'unité (ou si elle est
 * commencée) : celle d'aujourd'hui, et celle de la composition d'AVANT le complément 3 du lot grille du club (un mot compte pour
 * son `uniteAvant` s'il en a un, les mots `seuil: false` n'y sont pas, l'unité 8 n'y est pas). Sans elle, un élève à 10 sur 12 d'avant
 * en commandements (dont dwiro-dora, dora, ann-ja et jesari, partis en unité 8) tomberait à 6 sur 8 = 75 % et verrait La salle se
 * refermer. La chaîne d'avant ne peut qu'ouvrir : un élève neuf n'a que Compter.
 *
 * Les éléments marqués `seuil: false` (les onze mots du lot « grille du club » et Tchaliot Seugui) comptent dans `total` et
 * `acquis`, que l'écran affiche (la boîte du moment), mais pas dans le calcul du 80 % : sinon une unité débloquée, pas encore
 * commencée, se refermerait quand du contenu neuf fait baisser son pourcentage (Salle 7 sur 7 devenue 7 sur 10).
 */
export function etatUnites(etat, vocabulaire, unites) {
  const toutOuvrir = etat.reglages?.toutOuvrir === true;
  const franchie = (ouverte, ids) => ouverte && ids.length > 0 && ids.filter((id) => estFranchi(etat.elements[id])).length / ids.length >= SEUIL_OUVERTURE;
  let precedenteFranchie = true; // chaîne d'aujourd'hui ; sert de « ouverte » à la 1re unité
  let precedenteFranchieAvant = true; // chaîne d'avant le complément 3 du lot grille du club
  let precedenteParcours = true; // l'unité d'avant est-elle sur le parcours (la 1re unité l'est toujours)
  return unites.map((unite) => {
    const ids = vocabulaire.filter((e) => e.unite === unite.id && e.exercice).map((e) => e.id);
    const acquis = ids.filter((id) => (etat.elements[id]?.b ?? 0) >= BOITE_ACQUISE).length;
    const pourLeSeuil = vocabulaire.filter((e) => e.unite === unite.id && e.exercice && e.seuil !== false).map((e) => e.id);
    // Composition d'avant : un mot compte pour `uniteAvant ?? unite`, interrogeable d'avant (donc hors `seuil: false`).
    const pourLeSeuilAvant = vocabulaire.filter((e) => (e.uniteAvant ?? e.unite) === unite.id && e.exercice && e.seuil !== false).map((e) => e.id);
    const commencee = ids.some((id) => (etat.elements[id]?.v ?? 0) > 0);
    const ouverteAujourdhui = precedenteFranchie || commencee;
    // Une unité sans mot d'avant (l'unité 8) ne s'ouvre jamais par la chaîne d'avant : elle s'ouvre par la chaîne d'aujourd'hui ou si commencée.
    const aUneComposition = pourLeSeuilAvant.length > 0;
    const ouverteAvant = aUneComposition && (precedenteFranchieAvant || commencee);
    const ouverte = ouverteAujourdhui || ouverteAvant;
    // Sur le parcours : la 1re unité, ou une unité dont la précédente est sur le parcours ET (franchie, par l'une des deux chaînes, ou
    // celle-ci est commencée). Le parcours part donc de `parcours`, jamais de `ouverte`.
    const parcours = precedenteParcours && (precedenteFranchie || (aUneComposition && precedenteFranchieAvant) || commencee);
    precedenteParcours = parcours;
    precedenteFranchie = franchie(ouverteAujourdhui, pourLeSeuil);
    precedenteFranchieAvant = franchie(ouverteAvant, pourLeSeuilAvant);
    return { id: unite.id, titre: unite.titre, ...(unite.sousTitre ? { sousTitre: unite.sousTitre } : {}), ...(unite.horsGrille ? { horsGrille: true } : {}), total: ids.length, acquis, ouverte, parcours, accessible: ouverte || toutOuvrir };
  });
}

/**
 * L'index (à partir de 0) de l'unité en cours : la dernière unité ouverte PAR LE PARCOURS (`parcours`, pas `ouverte` : une unité
 * jouée en avance ne la déplace pas) et DE LA GRILLE, c'est-à-dire sans
 * `horsGrille: true` (l'unité 8 « Pour aller plus loin », hors grille du club, ne compte jamais comme « en cours » ; un sous-titre seul n'exclut rien).
 * -1 si aucune. `lignes` est le résultat de etatUnites.
 */
export function uniteEnCours(lignes) {
  return lignes.findLastIndex((u) => u.parcours && !u.horsGrille);
}

/**
 * Les ids des éléments vus et encore en boîte 1 ou 2, du plus raté au moins
 * raté (échecs décroissants, puis dernier jour le plus ancien, puis id), dix au
 * plus. Seuls les éléments interrogeables du vocabulaire comptent.
 */
export function pointsFaibles(etat, vocabulaire) {
  const interrogeables = new Set(vocabulaire.filter((e) => e.exercice).map((e) => e.id));
  return Object.entries(etat.elements)
    .filter(([id, el]) => interrogeables.has(id) && el.v > 0 && el.b <= BOITE_FRAGILE_MAX)
    .sort(([idA, a], [idB, b]) =>
      b.e - a.e || (a.d < b.d ? -1 : a.d > b.d ? 1 : 0) || (idA < idB ? -1 : idA > idB ? 1 : 0)
    )
    .slice(0, MAX_POINTS_FAIBLES)
    .map(([id]) => id);
}
