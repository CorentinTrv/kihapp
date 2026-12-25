// Kihapp, personnage/regle.js (v22, P1) : LA règle de la caméra d'un geste. Une fonction pure, sans aucune dépendance : la
// leçon (image et boucle), le Lexique et les petites images de Poomsae s'en servent telle quelle. L'atelier la réexporte.
//
// La caméra miroir est devant l'élève et tourne du côté du bras (ou du pied) qui agit : il se détache du corps et reste
// de son côté de l'image, et deux gestes jumeaux sont le miroir l'un de l'autre. L'écart dépend du TYPE de geste, jamais
// du mouvement (jugement du 24/12/2026, images du personnage, § 1). Montong Maki s'arrête sur l'axe du corps : au-delà
// de 12 degrés, il paraît finir dehors.
export const HAUTEUR = 9;
export const ECARTS = [[/^(ale|eulgoul)-maki$/, 35], [/^montong-an-maki$/, 12], [/-jileugui$/, 50], [/-tchagui$/, 65]];

/** L'écart, en degrés, d'une technique (id de vocabulaire.js). Une technique inconnue lève : elle doit être jugée. */
export function ecartDuGeste(technique) {
  const e = ECARTS.find(([type]) => type.test(technique));
  if (!e) throw new Error(`regle : aucun écart pour « ${technique} »`);
  return e[1];
}

/**
 * La vue d'un geste : { off, el, flip }, au format de CAMERAS (app/animation/rendu.js). off s'ajoute au cap du corps :
 * 180 de face, plus pour un geste de gauche, moins pour un geste de droite.
 */
export const vueDuGeste = (technique, cote) => ({ off: 180 + (cote === 'gauche' ? 1 : -1) * ecartDuGeste(technique), el: HAUTEUR, flip: true });

/** Un mouvement de poomsae : le geste qui l'ouvre (le coup de pied des 14 et 16) décide. Le retour Baro, sans technique : de face. */
export const vueDuMouvement = (m) => (m.technique ? vueDuGeste(m.avant ?? m.technique, m.cote) : { off: 180, el: HAUTEUR, flip: true });

/**
 * La vue d'un mouvement dessiné en bâtons, en leçon : Montong Maki de face. Sans col ni épaisseur, à 12 degrés, le poing
 * paraît s'arrêter devant l'épaule (jugement du 24/12/2026, boucles en bâtons, § 2). L'élève, lui, garde vueDuMouvement.
 */
export const vueDesBatons = (m) => (m.technique === 'montong-an-maki' ? { off: 180, el: HAUTEUR, flip: true } : vueDuMouvement(m));
