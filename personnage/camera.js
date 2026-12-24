// Kihapp, app/personnage/camera.js (v19, partie C) : la caméra du personnage. matriceCamera est sortie de
// essai-3d/webgl.js sans changer une valeur (webgl.js la réexporte : une seule source). Module pur : ni DOM, ni WebGL.

import { CAMERAS } from '../animation/rendu.js';
import { D, dot, mul, sub } from '../animation/geometrie.js';

// La caméra : tourne autour de `cible`. yaw 0 = derrière un élève qui regarde l'avant (comme rendu.js) ;
// miroir = image inversée. Le repère de Kihapp est gaucher (x droite, y haut, z devant) : on projette à la main.
export function matriceCamera({ cible, yaw, haut, dist, champ, miroir }, aspect) {
  const h = [Math.sin(yaw), 0, Math.cos(yaw)], cr = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const cu = [h[0] * Math.sin(haut), Math.cos(haut), h[2] * Math.sin(haut)], cd = [h[0] * Math.cos(haut), -Math.sin(haut), h[2] * Math.cos(haut)];
  const oeil = sub(cible, mul(cd, dist)), t = 1 / Math.tan(champ / 2), fx = (miroir ? -1 : 1) * t / aspect, n = 0.1, F = 30;
  const l = (a, k) => [a[0] * k, a[1] * k, a[2] * k, -dot(a, oeil) * k];
  const X = l(cr, fx), Y = l(cu, t), W = l(cd, 1), Z = W.map((v) => v * (F + n) / (F - n)); Z[3] -= 2 * F * n / (F - n);
  return { oeil, vp: new Float32Array([X[0], Y[0], Z[0], W[0], X[1], Y[1], Z[1], W[1], X[2], Y[2], Z[2], W[2], X[3], Y[3], Z[3], W[3]]) };
}

// ---- Les deux caméras de la grande scène (case « La caméra tourne avec toi ») --------------------------------------
// Le lacet et la hauteur sont ceux des bâtons (CAMERAS, même formule que makeProj) : les deux figures regardent
// l'élève du même endroit. Seuls la distance et le point visé sont propres au personnage.
// Case décochée : la caméra est posée dans la salle, comme un téléphone. Ni la cible ni le lacet ne lisent l'image f :
// l'élève avance, tourne, recule, et ça se voit. Distances calculées pour que tout le poomsae tienne dans un carré.
// Cible remontée de 12 cm en Miroir, De dos et De côté (conseil du directeur artistique : la bande pâle sous le tapis
// disparaît presque), la marge reste d'au moins 14 points à 354 de large (personnage_test.js le mesure).
export const CAMERAS_IMMOBILES = {
  miroir: { dist: 6.1, cible: [-0.11, 0.90, 0.42] },
  tq: { dist: 6.3, cible: [-0.15, 0.81, 0.48] },
  dos: { dist: 5.5, cible: [-0.09, 0.88, 0.41] },
  cote: { dist: 5.8, cible: [-0.06, 0.94, 0.35] },
  dessus: { dist: 5.9, cible: [-0.06, 0.80, 0.43] },
};
export const CHAMP = 0.52; // angle de vue, en radians

// Rend la caméra à donner au rendu. vue : une clé de CAMERAS ; suit : la case ; f : l'image de frameAt.
// Case cochée : la caméra suit le bassin et tourne avec lui (le réglage pour détailler un geste).
export function cameraDuPersonnage(vue, suit, f) {
  const c = CAMERAS[vue];
  if (!c) throw new Error(`cameraDuPersonnage : point de vue inconnu « ${vue} »`);
  const dessus = vue === 'dessus';
  const fixe = CAMERAS_IMMOBILES[vue];
  return {
    cible: suit ? [f.pel.x, dessus ? 1.05 : 0.85, f.pel.z] : [...fixe.cible],
    dist: suit ? (dessus ? 4.2 : 4.3) : fixe.dist,
    yaw: ((suit ? f.th : 0) + c.off) * D,
    haut: c.el * D,
    champ: CHAMP,
    miroir: c.flip,
    sol: [f.pel.x, 0, f.pel.z], // le point du sol sous l'élève : il ne place que l'ombre, le tapis ne bouge pas
  };
}
