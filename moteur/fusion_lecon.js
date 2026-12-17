// Kihapp, moteur/fusion_lecon.js (lot U1)
// ====================================================================
// Module PUR : ni window, ni document, ni stockage, ni horloge.
//
// Une leçon garde sa propre copie de l'état (`lecon.etat`, prise au départ). Écrire cette copie telle quelle effaçait
// ce qui avait été écrit entre-temps (un examen blanc validé, un record de Défi, un réglage). La leçon n'écrit plus que
// ses propres mots : elle repart de l'état courant et n'y reporte que les éléments qu'elle vient de changer.

// Les entrées d'un élément sont de petits objets plats ({ b, p, v, e, d }, parfois `o`) : la comparaison par le texte suffit.
const memeEntree = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

/**
 * L'état à écrire quand la leçon vient de répondre : `courant` (l'état de l'élève à cet instant) où les éléments dont
 * l'entrée diffère entre `avant` et `apres` (l'état de la leçon juste avant et juste après sa réponse) sont ceux de `apres`.
 * Tout le reste (examens, Défis, réglages, jours, record, éléments que la leçon n'a pas touchés) vient de `courant`.
 * Un mot touché par la leçon ET par une autre écriture entre-temps : la leçon l'emporte sur ce mot, elle écrit en dernier.
 * Rien d'autre d'écrit entre-temps (`courant` égal à `avant`) : le résultat est `apres`, à l'octet. Rien de changé par la
 * leçon : `courant` lui-même. Aucun des trois états n'est modifié.
 */
export function fusionnerLecon(courant, avant, apres) {
  const changes = Object.entries(apres.elements).filter(([id, entree]) => !memeEntree(avant.elements[id], entree));
  if (changes.length === 0) return courant;
  return { ...courant, elements: { ...courant.elements, ...Object.fromEntries(changes) } };
}
