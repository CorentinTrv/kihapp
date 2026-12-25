// Kihapp, app/personnage/squelette.js (v19, partie C) : le squelette du personnage, sorti de essai-3d/corps.js
// sans changer une valeur. Il complète les points de joints() (geometrie.js) pour un vrai buste : épaules
// habillées, poings poussés hors de la poitrine, genoux qui suivent la pointe du pied. Aucune pose n'est décidée
// ici. corps.js (l'ancien corps de l'atelier) le réexporte : une seule source. Module pur.

import { add, auBuste, avanceDeLEpaule, clamp, cross, D, depuisLeBassin, devantDuGenou, dot, ik, len, lerp, lerp3, mul, poleDuBras, smooth, sub } from '../animation/geometrie.js';

const HAUT = [0, 1, 0];

// Les trois petites fonctions de essai-3d/maillage.js dont le squelette a besoin (l'atelier n'est pas servi).
const unit = (a) => { const l = len(a); return l < 1e-9 ? [0, 0, 0] : mul(a, 1 / l); };
// Tourne `v` autour de `axe` (unitaire) de `ang` radians (Rodrigues).
const tourne = (v, axe, ang) => {
  const c = Math.cos(ang), s = Math.sin(ang);
  return add(add(mul(v, c), mul(cross(axe, v), s)), mul(axe, dot(axe, v) * (1 - c)));
};
// Un point combiné : o + x*i + y*j + z*k
const point = (o, i, x, j, y, k, z) => [
  o[0] + i[0] * x + j[0] * y + k[0] * z, o[1] + i[1] * x + j[1] * y + k[1] * z, o[2] + i[2] * x + j[2] * y + k[2] * z];

// Le squelette complet : les points de joints(), plus ce que l'erreur peut changer (buste penché).
// x : { penche, torsion, poignetL, poignetR (degrés), chevilleK, orteilsK, talonArriere } ; tout est facultatif.
// torsion s'ajoute au buste de la pose, dans le sens de personnage.js : > 0, les épaules vont vers sa gauche.
export function squelette(image, x = {}) {
  const f = depuisLeBassin(image);
  const th = f.th * D, fw0 = [Math.sin(th), 0, Math.cos(th)], rt = [Math.cos(th), 0, -Math.sin(th)];
  const inc = (x.penche || 0) * D; // > 0 : vers l'avant
  const up = add(mul(HAUT, Math.cos(inc)), mul(fw0, Math.sin(inc))), fw = add(mul(fw0, Math.cos(inc)), mul(HAUT, -Math.sin(inc)));
  const pel = [f.pel.x, f.pel.h, f.pel.z];
  const W = (l) => point(pel, rt, l[0], up, l[1], fw, l[2]);
  // La torsion monte de la ceinture (rien) aux épaules (tout), même angle que joints() : B(l) place un point du buste.
  const buste = (f.buste || 0) - (x.torsion || 0);
  const part = (y) => smooth(clamp((y - CEINTURE_Y) / (EPAULE_Y - CEINTURE_Y), 0, 1));
  const B = (l) => W(auBuste(l, buste * part(l[1])));
  // Les axes où se lisent les paumes : le cap du corps, que le bassin l'ait quitté ou non (personnage.js, pointsDe).
  const c0 = image.th * D, cap = f === image ? { rt, up, fw } : { rt: [Math.cos(c0), 0, -Math.sin(c0)], up: HAUT, fw: [Math.sin(c0), 0, Math.cos(c0)] };
  const J = { pel, rt, up, fw, fw0, cap, W, B, hipL: W([-0.09, 0, 0]), hipR: W([0.09, 0, 0]) };
  for (const [c, s] of [['L', -1], ['R', 1]]) { // l'épaule habillée, puis l'attache du bras (la même que le bâton)
    const av = avanceDeLEpaule(s, c === 'L' ? f.LH : f.RH, f.dAxe, f.epauleEnAvant?.[c]);
    J['sh' + c] = B(add([s * 0.172, EPAULE_Y, 0], av)); J['sh' + c + 'os'] = B(add([s * 0.19, 0.5, 0], av));
  }
  J.head = W([0, 0.68, 0.01]);
  // Les axes du buste à la hauteur y : [droite, devant]. J.buste : ceux des épaules, que personnage.js lit aussi.
  J.axes = (y) => { const o = B([0, y, 0]); return [sub(B([1, y, 0]), o), sub(B([0, y, 1]), o)]; };
  const [rtE, fwE] = J.axes(EPAULE_Y); J.buste = { rt: rtE, up, fw: fwE };
  for (const c of ['L', 'R']) {
    const s = c === 'L' ? -1 : 1, F = f.feet[c];
    const leve = (x.talon === c) ? 0.05 : 0;
    J['ank' + c] = [F.x, 0.08 + F.lift + leve, F.z];
    // Pied au sol, le genou suit à la fois le corps et la pointe du pied (le moteur en bâtons ne regarde que le
    // corps). Pied levé, il suit la jambe (devantDuGenou) : il ne plie jamais à l'envers. On passe de l'un à l'autre
    // en fondu pendant que le pied monte : un basculement net faisait sauter le genou de 4 cm au coup de pied.
    const pointe = [Math.sin(F.a * D), 0, Math.cos(F.a * D)];
    const devant = lerp3(add(mul(fw0, 0.5), mul(pointe, 0.5)), devantDuGenou(J['hip' + c], J['ank' + c], rt), smooth(clamp((F.lift - 0.07) / 0.13, 0, 1)));
    J['knee' + c] = ik(J['hip' + c], J['ank' + c], 0.42, 0.42, unit(add(devant, mul(rt, s * 0.1))));
    // Le poing sort du buste tel que la pose le tourne (x.torsion ne le déplace pas).
    const main = c === 'L' ? f.LH : f.RH, a = (f.buste || 0) * part(main[1]);
    const h = auBuste(horsDuTorse(auBuste(main, -a)), a);
    J['h' + c] = W(h);
    J['el' + c] = ik(J['sh' + c + 'os'], J['h' + c], 0.3, 0.29, poleDuBras(s, h, up, J.buste.rt, J.buste.fw, f.dAxe, f.coudeBas?.[c]));
    if (x['coude' + c]) { // coude levé : on fait tourner le coude autour de la ligne épaule-poing
      const axe = unit(sub(J['h' + c], J['sh' + c + 'os'])), o = J['sh' + c + 'os'];
      J['el' + c] = add(o, tourne(sub(J['el' + c], o), axe, x['coude' + c] * D * s));
    }
  }
  const g = f.gaze * D;
  J.reg = [Math.sin(g), 0, Math.cos(g)];
  return J;
}

// Le bâton avait des poings sans épaisseur : posés sur la poitrine, ils rentrent dans un vrai buste. On les
// pousse juste dehors (au plus quelques centimètres), sans changer leur hauteur.
export function horsDuTorse(h) {
  if (h[1] > 0.6 || h[1] < -0.12) return h;
  const [rx, rz] = tailleTorse(h[1]), a = rx + 0.042, b = rz + 0.05, d = Math.hypot(h[0] / a, h[2] / b);
  if (d >= 1 || d < 1e-6) return h;
  return [h[0] / d, h[1], h[2] / d];
}

// Hauteurs, depuis le bassin, entre lesquelles le buste tourne : le milieu de la ceinture et l'épaule habillée.
const CEINTURE_Y = 0.055, EPAULE_Y = 0.462;

// Demi-largeur et demi-épaisseur du buste habillé à la hauteur y (depuis le bassin).
const PROFIL = [[-0.2, 0.185, 0.145], [-0.06, 0.168, 0.128], [0.06, 0.142, 0.108], [0.2, 0.152, 0.11], [0.34, 0.176, 0.12], [0.43, 0.184, 0.112], [0.485, 0.166, 0.094], [0.515, 0.125, 0.078], [0.545, 0.078, 0.064], [0.575, 0.05, 0.052]];
export function tailleTorse(y) {
  if (y <= PROFIL[0][0]) return [PROFIL[0][1], PROFIL[0][2]];
  for (let i = 1; i < PROFIL.length; i++) if (y <= PROFIL[i][0]) {
    const a = PROFIL[i - 1], b = PROFIL[i], k = smooth((y - a[0]) / (b[0] - a[0]));
    return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  }
  const z = PROFIL[PROFIL.length - 1]; return [z[1], z[2]];
}
