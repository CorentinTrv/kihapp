// Kihapp, animation/geometrie.js (lot K12)
// Calculs vectoriels et squelette du bonhomme, sortis à l'identique de la page
// du 14/10 (context/import/taekwondo/page-taegeuk-il-jang-14-10/index.html).
// Le corps de chaque fonction est recopié tel quel, dans le même ordre
// d'opérations : les nombres flottants doivent tomber au même dixième que dans
// la page, c'est ce que vérifieront les empreintes (lot K13). Depuis le 23/12,
// joints() s'en écarte exprès sur le genou (devantDuGenou) et le coude levé.
// Module pur : aucun DOM, aucune horloge.

export const D = Math.PI / 180;
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a) => Math.sqrt(dot(a, a));
export const lerp = (a, b, u) => a + (b - a) * u;
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (u) => u * u * (3 - 2 * u);
export const f1 = (v) => v.toFixed(1);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Cinématique inverse à deux segments : renvoie la position du coude (ou du
// genou) pour une épaule A, une main Tg, des segments l1 et l2, et un pôle qui
// dit de quel côté le coude se plie.
export function ik(A, Tg, l1, l2, pole) {
  const v = sub(Tg, A);
  let d = len(v) || 1e-6;
  const dir = mul(v, 1 / d);
  d = clamp(d, Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let p = sub(pole, mul(dir, dot(pole, dir)));
  const pl = len(p);
  p = pl < 1e-6 ? [0, 0, 1] : mul(p, 1 / pl);
  return add(add(A, mul(dir, a)), mul(p, hh));
}

// Le devant du genou, pour une jambe qui va de `hanche` à `cheville` (rt : la droite du corps). Vers l'avant
// jambe en bas, vers le haut jambe à l'horizontale, vers l'arrière pied au-dessus de la hanche : le genou ne
// plie jamais à l'envers. « Toujours vers l'avant du corps » s'inversait au sommet du coup de pied.
export function devantDuGenou(hanche, cheville, rt) {
  const n = cross(sub(cheville, hanche), rt);
  return mul(n, 1 / (len(n) || 1e-6));
}

// Le coude d'un bras qui monte au-dessus du front s'ouvre sur le côté, sinon il passe devant le visage.
// pole : le pôle du bras bas ; y : la hauteur du poing depuis le bassin ; dehors, up : les axes du buste.
// -0,85 : avec le buste tourné, l'avant-bras du blocage haut reste à 28 degrés (vidéo : 28 à 31).
export function poleDuCoude(pole, y, dehors, up) {
  return lerp3(pole, add(dehors, mul(up, -0.85)), smooth(clamp((y - 0.66) / 0.12, 0, 1)));
}

// À quel point le poing est passé de l'autre côté du corps, à hauteur de poitrine (préparation du blocage bas) ou loin
// devant (le bras de soutien qui se tend en travers) : 0 à 1, plein à 5 cm de l'autre côté. cote : -1 le bras gauche,
// 1 le droit.
function croisement(cote, main) {
  const haut = smooth(clamp((main[1] - 0.25) / 0.2, 0, 1)), loin = smooth(clamp((main[2] - 0.2) / 0.1, 0, 1));
  return smooth(clamp(-cote * main[0] / 0.05, 0, 1)) * Math.max(haut, loin);
}

// L'épaule qui accompagne le bras passé de l'autre côté : elle avance et rentre de quelques centimètres (repère du
// buste). La zone morte de 2 cm laisse les tenues exactement où elles sont.
export function avanceDeLEpaule(cote, mainBassin, dAxe = 0, force = 0) {
  const main = auBuste(mainBassin, -dAxe), k = Math.max(force, croisement(cote, [main[0] + cote * 0.02, main[1], main[2]]));
  return [-cote * 0.06 * k, 0, 0.07 * k];
}

// Le pôle du coude : de quel côté le bras se plie. main : le poing dans le repère du corps ; rtB, fwB : la droite et
// le devant du buste. Poing près du corps : le coude part en arrière. Poing passé de l'autre côté : le coude va devant,
// sinon le bras traverse le buste. Appelée par joints() (les bâtons) et par squelette() (le corps 3D).
export function poleDuBras(cote, mainBassin, up, rtB, fwB, dAxe = 0, versLeBas = 0) {
  const main = auBuste(mainBassin, -dAxe); // le poing dans son cap, celui où les seuils ci-dessous ont un sens
  const w = clamp((0.18 - main[2]) / 0.18, 0, 1), croise = croisement(cote, main);
  const bas = add(add(mul(up, -1 - versLeBas), mul(rtB, cote * (0.5 + croise))), mul(fwB, -0.9 * w * (1 - croise) + 3 * croise));
  // Poing armé loin derrière l'épaule (blocage intérieur) : le coude s'ouvre sur le côté. Le pôle « en bas et en
  // arrière » est alors presque dans l'axe épaule-poing, et le coude basculait à travers le buste.
  const derriere = smooth(clamp((-0.1 - main[2]) / 0.2, 0, 1));
  return poleDuCoude(lerp3(bas, add(mul(rtB, cote), mul(up, -0.5)), derriere), main[1], mul(rtB, cote), up);
}

// Un point du repère du corps (x droite, y haut, z devant) dont le cap tourne de `deg` de plus : c'est le buste,
// tourné autour de l'axe du corps. Positif : ce qui est à gauche passe devant. À 0, le point est rendu tel quel.
export function auBuste([x, y, z], deg) {
  const c = Math.cos(deg * D), s = Math.sin(deg * D);
  return [x * c + z * s, y, z * c - x * s];
}

// Le bassin qui accompagne le buste (f.bassin, chronologie.js, prep.bassin), en degrés, dans le sens de f.buste. Rend la même image
// lue depuis ce bassin tourné : hanches et genoux le suivent, épaules, poings et tête restent où ils sont dans la salle. f.th, le
// cap du corps, ne bouge pas : c'est lui que suivent les caméras. Sans lui, l'image est rendue telle quelle.
export function depuisLeBassin(f) {
  const b = f.bassin;
  if (!b) return f;
  return { ...f, bassin: 0, th: f.th + b, buste: (f.buste || 0) - b, dAxe: (f.dAxe || 0) - b, LH: auBuste(f.LH, -b), RH: auBuste(f.RH, -b) };
}

// Les articulations en 3D, dans la salle.
export function joints(image) {
  const f = depuisLeBassin(image);
  const th = f.th * D, fw = [Math.sin(th), 0, Math.cos(th)], rt = [Math.cos(th), 0, -Math.sin(th)], up = [0, 1, 0];
  const pel = [f.pel.x, f.pel.h, f.pel.z];
  const W = (l) => add(add(add(pel, mul(rt, l[0])), mul(up, l[1])), mul(fw, l[2]));
  // Les épaules tournent autour du cou (f.buste) ; le bassin, la tête et les poings restent dans l'axe du cap. Les
  // coudes suivent les épaules : leur sens de pli se lit dans les axes du buste (rtB, fwB).
  const b = (f.th + (f.buste || 0)) * D, fwB = [Math.sin(b), 0, Math.cos(b)], rtB = [Math.cos(b), 0, -Math.sin(b)];
  const epaule = (cote, main) => W(auBuste(add([cote * 0.19, 0.5, 0], avanceDeLEpaule(cote, main, f.dAxe, f.epauleEnAvant?.[cote < 0 ? 'L' : 'R'])), f.buste || 0));
  const J = { pel, hipL: W([-0.09, 0, 0]), hipR: W([0.09, 0, 0]), neck: W([0, 0.52, 0]), shL: epaule(-1, f.LH), shR: epaule(1, f.RH), head: W([0, 0.68, 0]) };
  J.ankL = [f.feet.L.x, 0.08 + f.feet.L.lift, f.feet.L.z];
  J.ankR = [f.feet.R.x, 0.08 + f.feet.R.lift, f.feet.R.z];
  J.kneeL = ik(J.hipL, J.ankL, 0.42, 0.42, add(devantDuGenou(J.hipL, J.ankL, rt), mul(rt, -0.15)));
  J.kneeR = ik(J.hipR, J.ankR, 0.42, 0.42, add(devantDuGenou(J.hipR, J.ankR, rt), mul(rt, 0.15)));
  J.hL = W(f.LH);
  J.hR = W(f.RH);
  J.elL = ik(J.shL, J.hL, 0.3, 0.29, poleDuBras(-1, f.LH, up, rtB, fwB, f.dAxe, f.coudeBas?.L));
  J.elR = ik(J.shR, J.hR, 0.3, 0.29, poleDuBras(1, f.RH, up, rtB, fwB, f.dAxe, f.coudeBas?.R));
  const gd = [Math.sin(f.gaze * D), 0, Math.cos(f.gaze * D)];
  J.nose = add(J.head, mul(gd, 0.17));
  J.gd = gd;
  return J;
}

// Les sept points du contour d'un pied posé en (x, z), orteils vers l'angle a
// (degrés), à la hauteur y. incline : la semelle dressée de tant de radians sur les orteils (le pied qui part, chronologie.js).
export function footPts(x, z, a, y, incline = 0) {
  const d = [Math.sin(a * D), 0, Math.cos(a * D)], r = [Math.cos(a * D), 0, -Math.sin(a * D)], c = [x, y, z];
  const co = Math.cos(incline), si = Math.sin(incline), bas = (fd) => Math.max(-y, 0.08 * (1 - co) - fd * si);
  const at = (fd, fr) => add(add(c, incline ? add(mul(d, fd * co - 0.08 * si), [0, bas(fd), 0]) : mul(d, fd)), mul(r, fr));
  return [at(-0.07, -0.04), at(-0.08, 0), at(-0.07, 0.04), at(0.15, 0.05), at(0.19, 0.01), at(0.18, -0.03), at(0.15, -0.05)];
}

// Pointe de flèche SVG au bout du segment p1 -> p2.
export function arrowHead(p1, p2, size, cls) {
  const dx = p2[0] - p1[0], dy = p2[1] - p1[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  const b = [p2[0] - ux * size, p2[1] - uy * size], n = [-uy * size * 0.55, ux * size * 0.55];
  return `<polygon class="${cls}" points="${f1(p2[0])},${f1(p2[1])} ${f1(b[0] + n[0])},${f1(b[1] + n[1])} ${f1(b[0] - n[0])},${f1(b[1] - n[1])}"/>`;
}
