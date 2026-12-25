// Kihapp, essai-3d/personnage/personnage.js
// Le personnage sculpté (personnage.json + personnage.bin) posé sur le squelette de corps.js.
// Module pur, sans dépendance : ni DOM, ni WebGL, ni réseau. Repère de geometrie.js : x droite, y haut, z devant.
//
//   const perso = lirePersonnage(json, tampon);                       // une fois
//   const m = maillageDuPersonnage(perso, squelette(f, x), f, p, x);  // à chaque image -> { pos, nor, col, idx }
//
// Trois étages : 1. le squelette devient des os (reperesDe) ; 2. le tissu prend la forme simulée la plus proche
// de la pose (formesDuTissu), les doigts celle de la main demandée ; 3. chaque sommet suit ses quatre os.
// Le module ne décide d'aucun geste : hanche, genou, cheville, coude et poing viennent de squelette().
//
// Options de x, en plus de celles de corps.js (penche, coudeL/R, poignetL/R, cheville, orteils, talon) :
//   mains   : { L: { poing: 1 }, R: { tranchant: 0.5, relachee: 0.5 } }, poing fermé par défaut ; toutes les parts se mélangent sans saut ;
//   expression : 'calme', 'concentre', 'reussi', ou ce que rend creerExpression().a(t) ; clin : 0 à 1, les yeux se ferment ;
//   torsion : degrés dont les épaules tournent par rapport au bassin (> 0 : vers sa gauche), 0 par défaut.
// Le moteur peut aussi donner lui-même les axes des épaules : J.buste = { rt, up, fw }. Il gagne sur torsion.

const D = Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), doux = (u) => u * u * (3 - 2 * u);
const unit = (a) => { const l = len(a); return l < 1e-9 ? [0, 0, 0] : mul(a, 1 / l); };
const perp = (a, axe) => unit(sub(a, mul(axe, dot(a, axe))));
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const tourne = (v, axe, ang) => { const c = Math.cos(ang), s = Math.sin(ang); return add(add(mul(v, c), mul(cross(axe, v), s)), mul(axe, dot(axe, v) * (1 - c))); };
const angleAutour = (de, vers, axe) => Math.atan2(dot(cross(de, vers), axe), dot(de, vers));
// La plus petite rotation qui mène la direction a sur b, appliquée à v.
const bascule = (v, a, b) => { const c = cross(a, b), s = len(c); return s < 1e-6 ? v : tourne(v, mul(c, 1 / s), Math.atan2(s, dot(a, b))); };
// v exprimé dans les axes A (rt, up, fw), et l'inverse.
const dans = (A, v) => [dot(v, A.rt), dot(v, A.up), dot(v, A.fw)], hors = (A, v) => add(add(mul(A.rt, v[0]), mul(A.up, v[1])), mul(A.fw, v[2]));

// Un repère : origine o, axes x, y, z ; e = étirement le long de y (la longueur d'un os peut varier d'un cheveu).
const repere = (o, y, z, e = 1) => { const Y = unit(y), Z = perp(z, Y); return { o, x: cross(Y, Z), y: Y, z: Z, e }; };
const moyen = (o, a, b) => repere(o, mix(a.y, b.y, 0.5), mix(a.z, b.z, 0.5));

// ---- 1. Les os -----------------------------------------------------------------------------------------
export const OS_TRONC = ['bassin', 'buste', 'cou', 'tete'];
export const DOIGTS = ['p', 'i', 'm', 'a', 'o']; // pouce, index, majeur, annulaire, auriculaire ; trois os chacun
export const OS_COTE = ['bras1', 'bras2', 'coude', 'avant1', 'avant2', 'main', ...DOIGTS.flatMap((d) => [1, 2, 3].map((k) => d + k)), 'hanche', 'cuisse1', 'cuisse2', 'genou', 'tibia', 'pied', 'orteils', 'gros'];
export const NB_OS = OS_TRONC.length + 2 * OS_COTE.length;
export const indiceOs = (c, n) => OS_TRONC.length + (c === 'R' ? OS_COTE.length : 0) + OS_COTE.indexOf(n);
const TAILLE = 0.1; // hauteur du pivot entre bassin et buste

// pts : { pel, bas, haut (axes rt, up, fw du bassin et du buste), cou, tete, teteX, teteZ, L, R }, même format au
// repos et en pose. Un côté : S E W épaule, coude, poignet ; A P main (vers les jointures, côté paume) ; H K N
// hanche, genou, cheville ; d n pied (vers les orteils, dessus). repos : les mêmes au repos, null pour le repos.
function reperesDe(pts, repos, Frepos) {
  const F = new Array(NB_OS), mesures = {}, { bas, haut } = pts;
  F[0] = { o: pts.pel, x: bas.rt, y: bas.up, z: bas.fw, e: 1 };
  F[1] = { o: add(pts.pel, mul(haut.up, TAILLE)), x: haut.rt, y: haut.up, z: haut.fw, e: 1 };
  F[3] = { o: pts.tete, x: pts.teteX, y: haut.up, z: pts.teteZ, e: 1 };
  const mi = mix(haut.fw, pts.teteZ, 0.5), zc = len(mi) > 0.05 ? unit(mi) : haut.fw; F[2] = { o: pts.cou, x: unit(cross(haut.up, zc)), y: haut.up, z: zc, e: 1 };
  for (const c of ['L', 'R']) {
    const q = pts[c], r = repos && repos[c], g = (n) => indiceOs(c, n);
    // Un segment sans vrille : il bascule depuis le repos sans tourner sur lui-même.
    const libre = (n, A, a, b, z0) => {
      const y = unit(sub(b, a)); if (!repos) return repere(a, y, z0);
      return repere(a, y, hors(A, bascule(r.l[n].z, r.l[n].y, dans(A, y))));
    };
    // Le bras. Le coude est une charnière : z du bras et de l'avant-bras regardent le côté où il se plie.
    const av = unit(sub(q.W, q.E)), br = unit(sub(q.E, q.S)), plie = Math.acos(clamp(dot(av, br), -1, 1));
    const eB = r ? len(sub(q.E, q.S)) / r.lB : 1, eA = r ? len(sub(q.W, q.E)) / r.lA : 1;
    const zB = perp(sub(q.W, q.E), br), B1 = libre('bras1', haut, q.S, q.E, zB), B2 = repere(q.S, br, zB, eB), A1 = repere(q.E, av, sub(q.S, q.E), eA);
    let tw = 0, A = q.A, Pm = q.P; // la vrille de l'avant-bras, du repos à la paume demandée : elle se répartit sur sa longueur
    if (repos) {
      tw = angleAutour(perp(add(add(mul(A1.x, r.paume[0]), mul(A1.y, r.paume[1])), mul(A1.z, r.paume[2])), av), perp(q.P, av), av);
      const voulue = r.sigma + tw * r.sensSup, tenue = clamp(q.torsion ? voulue + (q.torsion[0] * D - voulue) * q.torsion[1] : voulue, -90 * D, 90 * D), trop = (tenue - voulue) * r.sensSup;
      if (trop) { tw += trop; A = tourne(A, av, trop); Pm = tourne(Pm, av, trop); } // un avant-bras ne tourne pas au-delà : la main s'arrête avec lui
      mesures[c] = { supination: tenue / D, demandee: voulue / D, coude: 180 - plie / D };
    }
    const vrille = (k) => ({ o: q.E, x: tourne(A1.x, av, tw * k), y: av, z: tourne(A1.z, av, tw * k), e: eA });
    F[g('bras1')] = { ...B1, e: eB }; F[g('bras2')] = B2; F[g('coude')] = moyen(q.E, B2, A1);
    F[g('avant1')] = vrille(0.08); F[g('avant2')] = vrille(0.62); F[g('main')] = repere(q.W, A, Pm);
    // La jambe. z de la cuisse et du tibia regardent devant le genou, à l'opposé de la flexion.
    const tib = unit(sub(q.N, q.K)), cu = unit(sub(q.K, q.H)), eC = r ? len(sub(q.K, q.H)) / r.lC : 1, eT = r ? len(sub(q.N, q.K)) / r.lT : 1;
    const zC = perp(sub(q.K, q.N), cu), C2 = repere(q.H, cu, zC, eC), C1 = libre('cuisse1', bas, q.H, q.K, zC), T = repere(q.K, tib, mul(perp(sub(q.H, q.K), tib), -1), eT);
    F[g('cuisse1')] = { ...C1, e: eC }; F[g('cuisse2')] = C2; F[g('tibia')] = T; F[g('genou')] = moyen(q.K, C2, T);
    F[g('hanche')] = repos ? moyen(q.H, { y: hors(bas, r.l.cuisse1.y), z: hors(bas, r.l.cuisse1.z) }, C1) : repere(q.H, cu, C1.z);
    const P = F[g('pied')] = repere(q.N, q.d, q.n), a = (q.orteils || 0) * (dot(tourne(P.y, P.x, 0.1), P.z) > 0 ? 1 : -1); // > 0 : vers le dessus du pied
    const pt = (v) => add(add(add(q.N, mul(P.x, v[0])), mul(P.y, v[1])), mul(P.z, v[2]));
    F[g('orteils')] = { o: repos ? pt(r.orteil) : q.O, x: P.x, y: tourne(P.y, P.x, a), z: tourne(P.z, P.x, a), e: 1 };
    F[g('gros')] = { ...F[g('orteils')], o: repos ? pt(r.gros) : q.G };
    if (repos) mesures[c].genou = 180 - Math.acos(clamp(dot(tib, cu), -1, 1)) / D;
  }
  return { F, mesures };
}

// Matrice 3x4 (trois colonnes puis la translation) qui mène le repère de repos r sur celui de la pose p.
function matrice(p, r, M, k) {
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M[k + j * 3 + i] = p.x[i] * r.x[j] + p.e * p.y[i] * r.y[j] + p.z[i] * r.z[j];
  for (let i = 0; i < 3; i++) M[k + 9 + i] = p.o[i] - (M[k + i] * r.o[0] + M[k + 3 + i] * r.o[1] + M[k + 6 + i] * r.o[2]);
}

// Le repos du fichier (points dans le repère du bassin), et ce qui s'en déduit une fois pour toutes.
export function preparerRepos(R) {
  const axes = { rt: [1, 0, 0], up: [0, 1, 0], fw: [0, 0, 1] };
  const pts = { pel: [0, 0, 0], bas: axes, haut: axes, cou: R.cou, tete: R.tete, teteX: [1, 0, 0], teteZ: [0, 0, 1], L: { ...R.L }, R: { ...R.R } };
  const { F } = reperesDe(pts, null, null);
  for (const c of ['L', 'R']) {
    const q = pts[c], g = (n) => F[indiceOs(c, n)], A = g('avant1'), P = g('pied'), v = sub(q.O, q.N), w = sub(q.G, q.N);
    q.lB = len(sub(q.E, q.S)); q.lA = len(sub(q.W, q.E)); q.lC = len(sub(q.K, q.H)); q.lT = len(sub(q.N, q.K));
    q.l = { bras1: g('bras1'), cuisse1: g('cuisse1') };
    q.paume = [dot(q.P, A.x), dot(q.P, A.y), dot(q.P, A.z)];
    q.orteil = [dot(v, P.x), dot(v, P.y), dot(v, P.z)]; q.gros = [dot(w, P.x), dot(w, P.y), dot(w, P.z)];
    // Supination : 0 = coude plié, pouce en haut ; +90 = paume vers l'épaule ; -90 = paume à l'opposé.
    const med = mul(A.x, dot(A.x, [c === 'L' ? 1 : -1, 0, 0]) > 0 ? 1 : -1), sig = (a) => { const p = perp(tourne(q.P, A.y, a), A.y); return Math.atan2(dot(p, A.z), dot(p, med)); };
    q.sigma = sig(0); q.sensSup = sig(0.05) > sig(-0.05) ? 1 : -1;
  }
  return { pts, F };
}

// De corps.js vers nos points. J = squelette(f, x) ; paumes = frameAt(chronologie des paumes).
export function pointsDe(repos, J, f, paumes, x = {}) {
  const R = repos.pts, bas = { rt: J.rt, up: J.up, fw: J.fw }, tors = -(x.torsion || 0) * D;
  const haut = J.buste || (tors ? { rt: tourne(J.rt, J.up, tors), up: J.up, fw: tourne(J.fw, J.up, tors) } : bas);
  const piv = add(J.pel, sub(mul(haut.up, TAILLE), hors(haut, [0, TAILLE, 0]))), B = (l) => add(piv, hors(haut, l)), zz = perp(J.reg, haut.up);
  const pts = { pel: J.pel, bas, haut, cou: B(R.cou), tete: B(R.tete), teteZ: zz, teteX: unit(cross(haut.up, zz)), L: {}, R: {} };
  for (const c of ['L', 'R']) {
    const s = c === 'L' ? -1 : 1, q = pts[c], r = R[c], h = J['h' + c], F = f.feet[c]; let os = J['sh' + c + 'os'];
    q.E = J['el' + c];
    if (tors && !J.buste) { // l'épaule a tourné, le poing non : le coude se replace, sans changer la longueur des os
      os = add(J.pel, tourne(sub(os, J.pel), J.up, tors)); const v = sub(h, os), d = clamp(len(v), 0.02, 0.589), u = unit(v), a = (0.09 - 0.0841 + d * d) / (2 * d);
      q.E = add(add(os, mul(u, a)), mul(perp(sub(q.E, os), u), Math.sqrt(Math.max(0, 0.09 - a * a))));
    }
    // L'épaule descend quand le bras pend et monte quand il se lève ; squelette() la laisse au point haut.
    q.S = mix(B(r.S), os, doux(clamp((dot(unit(sub(q.E, os)), haut.up) + 1) / 1.3, 0, 1)));
    const av = unit(sub(h, q.E)), v = paumes[c + 'H']; q.W = add(h, mul(av, -r.poing));
    let pa = perp(hors(J.cap || bas, v), av); if (len(pa) < 0.5) pa = perp(mul(haut.fw, -1), av);
    const cote = mul(cross(av, pa), -s), a = (x['poignet' + c] || 0) * D * -s; // < 0 : la main se casse vers le dos
    q.A = tourne(av, cote, a); q.P = perp(tourne(pa, cote, a), q.A);
    // Pendant la frappe d'un blocage, l'avant-bras suit sa torsion et non la direction de la paume (paumes.js).
    q.torsion = paumes.s?.ph === 'C' && paumes.m.torsion?.[c]?.(paumes.lt);
    q.H = J['hip' + c]; q.K = J['knee' + c]; q.N = J['ank' + c];
    // Le pied, même règle que corps.js : à plat au sol, cou-de-pied tendu et orteils tirés au bout du coup de pied.
    const hz = [Math.sin(F.a * D), 0, Math.cos(F.a * D)], tib = unit(sub(q.N, q.K)), droit = sub(mul([0, 1, 0], dot(tib, hz)), mul(hz, tib[1]));
    const vol = clamp((F.lift - 0.1) / 0.25, 0, 1), tendu = clamp((dot(sub(q.N, q.H), J.fw0 || J.fw) - 0.35) / 0.3, 0, 1);
    let dir = hz; q.orteils = 0;
    if (vol > 0) {
      const flex = x.cheville === c ? 0 : 0.86 * tendu + 0.25 * (1 - tendu);
      dir = unit(mix(hz, unit(add(mul(unit(droit), 1 - flex), mul(tib, flex))), vol)); q.orteils = (x.orteils === c ? 0 : 1.15) * vol * tendu;
    }
    if (F.incline) { dir = add(mul(hz, Math.cos(F.incline)), [0, -Math.sin(F.incline), 0]); q.orteils = F.orteils ?? F.incline; } // sur la plante : talon levé, orteils à plat
    if (x.talon === c) { dir = unit(add(hz, [0, -0.32, 0])); q.orteils = 0.3; }
    const n = unit(cross(dir, perp(cross([0, 1, 0], hz), dir)));
    q.d = dir; q.n = dot(n, vol > 0.5 ? sub(droit, tib) : [0, 1, 0]) < 0 ? mul(n, -1) : n;
  }
  return pts;
}

// Les matrices des os. mesures : les angles atteints de chaque côté (supination, coude, genou), pour les contrôles.
export function osDe(repos, pts, M = new Float32Array(NB_OS * 12)) {
  const { F, mesures } = reperesDe(pts, repos.pts, repos.F);
  F.forEach((p, i) => p && matrice(p, repos.F[i], M, i * 12)); // les doigts viennent après, avec la forme de la main
  return { M, mesures, F };
}

// ---- Les mains ---------------------------------------------------------------------------------------------
// Trois formes dessinées exprès (fabrique/main_encre.py) : au repos la main est en tranchant ; le poing et la main relâchée
// sont des écarts, ajoutés avant que chaque phalange tourne. Droite dessinée, gauche en miroir exact.
const qmul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + b[0] * a[1] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] + b[0] * a[2] + a[3] * b[1] - a[1] * b[3], a[0] * b[3] + b[0] * a[3] + a[1] * b[2] - a[2] * b[1]];
// Chaque phalange par rapport à la précédente (jamais plus d'un demi-tour) : un doigt se ferme toujours du bon côté.
function rotationsRelatives(formes) {
  const r = {};
  for (const f in formes) { r[f] = {}; for (const d of DOIGTS) { let p = [1, 0, 0, 0]; for (let k = 1; k <= 3; k++) { const q = formes[f][d + k]; let l = qmul([p[0], -p[1], -p[2], -p[3]], q); if (l[0] < 0) l = l.map((v) => -v); r[f][d + k] = l; p = q; } } }
  return r;
}
// Les parts de chaque forme, par groupe : 0 la paume, 1 le pouce, 2 les doigts. En se fermant, les doigts passent d'abord et le
// pouce vient par-dessus ; en s'ouvrant, il s'écarte le premier. Aux deux bouts, la forme exacte.
export function partsDeLaMain(formes, dose) {
  const noms = Object.keys(dose || {}).filter((n) => formes[n] && dose[n] > 0), t = noms.reduce((a, n) => a + dose[n], 0); if (!t) return [0, 1, 2].map(() => ({ poing: 1 }));
  const p = (dose.poing > 0 ? dose.poing : 0) / t, q = [p, doux(clamp(p * 2 - 1, 0, 1)), doux(clamp(p * 2, 0, 1))];
  return q.map((v) => { const r = {}; for (const n of noms) r[n] = n === 'poing' ? v : p < 1 ? dose[n] / t * (1 - v) / (1 - p) : 0; return r; });
}
function poserLesDoigts(perso, c, parts, M) {
  const { rot, repos } = perso, J = repos.pts[c].doigts, k0 = indiceOs(c, 'main') * 12, s = c === 'L' ? -1 : 1;
  for (const d of DOIGTS) {
    const dose = parts[d === 'p' ? 1 : 2]; let tete = J[d + '1'], Q = [1, 0, 0, 0];
    for (let k = 1; k <= 3; k++) {
      const n = d + k; let q = [0, 0, 0, 0]; for (const f in dose) { const b = rot[f][n]; for (let i = 0; i < 4; i++) q[i] += b[i] * dose[f]; }
      const l = Math.hypot(...q) || 1; Q = qmul(Q, q.map((v) => v / l)); const w = Q[0], x = Q[1], y = Q[2] * s, z = Q[3] * s;
      const R = [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y), 2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x), 2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)];
      const ap = (p) => [0, 1, 2].map((i) => R[i] * p[0] + R[3 + i] * p[1] + R[6 + i] * p[2]), t = sub(tete, ap(J[n])), o = indiceOs(c, n) * 12;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const v = j < 3 ? [R[j * 3], R[j * 3 + 1], R[j * 3 + 2]] : t; M[o + j * 3 + i] = M[k0 + i] * v[0] + M[k0 + 3 + i] * v[1] + M[k0 + 6 + i] * v[2] + (j === 3 ? M[k0 + 9 + i] : 0); }
      if (k < 3) tete = add(ap(J[d + (k + 1)]), t);
    }
  }
}
// Les écarts de forme, écrits dans les positions P et les normales N avant que les os ne bougent.
function formerLaMain(perso, c, parts, P, N) {
  const { mains: H, pos, nor0 } = perso, a0 = H.deb[c], n = H.n, m = c === 'L' ? -1 : 1;
  for (const [de, a, g] of H.groupes) {
    const e = H.formes.filter((f) => parts[g][f.nom] > 0).map((f) => [f.ecarts, f.normales, parts[g][f.nom]]), reste = 1 - e.reduce((s, f) => s + f[2], 0);
    for (let i = de; i < a; i++) {
      const k = (a0 + i) * 3; let x = 0, y = 0, z = 0, u = nor0[k] * reste, v = nor0[k + 1] * reste, w = nor0[k + 2] * reste;
      for (const [E, Q, p] of e) { x += E[i] * p; y += E[n + i] * p; z += E[2 * n + i] * p; const q = p / 127; u += Q[i] * q * m; v += Q[n + i] * q; w += Q[2 * n + i] * q; }
      P[k] = pos[k] + x * m; P[k + 1] = pos[k + 1] + y; P[k + 2] = pos[k + 2] + z; const l = 1 / (Math.sqrt(u * u + v * v + w * w) || 1); N[k] = u * l; N[k + 1] = v * l; N[k + 2] = w * l;
    }
  }
}
// Du monde au repère d'une main (x vers le pouce, y vers les jointures, z côté paume), en colonnes ; la quatrième case dit la part du poing.
function repereDeMain(F, c, poing) {
  const x = mul(F.x, c === 'L' ? 1 : -1), A = [x, F.y, F.z]; return [0, 1, 2].flatMap((j) => [x[j], F.y[j], F.z[j], j ? 0 : poing]).concat(A.map((a) => -dot(a, F.o)), 1);
}

// ---- 2. Le tissu ------------------------------------------------------------------------------------------
// Ce qui décrit un membre, ramené au côté gauche : direction du premier segment, puis du second.
export function descripteur(pts, groupe, c) {
  const q = pts[c], A = groupe === 'bras' ? pts.haut : pts.bas, m = c === 'R' ? -1 : 1, [a, b, d] = groupe === 'bras' ? [q.S, q.E, q.W] : [q.H, q.K, q.N];
  const u = dans(A, unit(sub(b, a))), v = dans(A, unit(sub(d, b)));
  return [u[0] * m, u[1], u[2], v[0] * m, v[1], v[2]];
}
// Part de chaque exemple : 1 sur l'exemple exact, un mélange entre les plus proches ailleurs.
export function partsDesExemples(ex, d) {
  let t = 0; const w = ex.cles.map((_, i) => { let s = 0; for (let k = 0; k < 6; k++) s += (d[k] - ex.desc[i * 6 + k]) ** 2; const v = 1 / (s + 2e-4) ** 2; t += v; return v; });
  return w.map((v) => v / t);
}
function formesDuTissu(perso, pts, P) {
  P.set(perso.pos);
  for (const ex of perso.exemples) for (const c of ['L', 'R']) {
    const w = partsDesExemples(ex, descripteur(pts, ex.groupe, c)), ids = c === 'L' ? ex.gauche : ex.droite, m = c === 'L' ? 1 : -1, n = ids.length;
    for (let e = 0; e < w.length; e++) {
      if (w[e] < 0.004) continue;
      for (let i = 0, k = e * n * 3; i < n; i++, k += 3) { const j = ids[i] * 3, s = ex.pas[i] * w[e]; P[j] += ex.ecarts[k] * s * m; P[j + 1] += ex.ecarts[k + 1] * s; P[j + 2] += ex.ecarts[k + 2] * s; }
    }
  }
}

// Les deux pans de la ceinture : ils pendent devant le tissu ; quand une cuisse se lève, ils glissent vers l'autre
// jambe. Tout est continu (moyennes pondérées, pas de plus proche sommet) : un pan ne saute jamais.
function pansDeCeinture(perso, pts, pos) {
  const { devant } = perso, A = pts.bas, loc = (k) => dans(A, [pos[k] - pts.pel[0], pos[k + 1] - pts.pel[1], pos[k + 2] - pts.pel[2]]);
  const leve = ['L', 'R'].map((c) => doux(clamp((dot(unit(sub(pts[c].K, pts[c].H)), A.fw) - 0.4) / 0.4, 0, 1)));
  const T = Array.from(devant, (i) => { const cote = doux(clamp(perso.pos[i * 3] / 0.06 + 0.5, 0, 1)); return [...loc(i * 3), (1 - leve[0] * (1 - cote)) * (1 - leve[1] * cote)]; });
  for (const [deb, rangs, tour] of perso.pans) {
    const C = [], sommets = Array.from({ length: rangs * tour }, (_, j) => loc((deb + j) * 3));
    for (let r = 0; r < rangs; r++) { const c = [0, 0, 0]; for (let j = 0; j < tour; j++) for (let i = 0; i < 3; i++) c[i] += sommets[r * tour + j][i] / tour; C.push(c); }
    const Q = [C[0]];
    for (let r = 1; r < rangs; r++) {
      const x = C[r][0] + (leve[0] - leve[1]) * 0.085 * r / (rangs - 1), y = Q[r - 1][1] + C[r][1] - C[r - 1][1]; let h = 1e-9 * C[r][2] ** 8, b = 1e-9 * C[r][2] ** 7;
      for (const [u, v, z, p] of T) { const d = ((u - x) ** 2 + (v - y) ** 2) / 0.0007; if (d < 12 && z > 0) { const w = p * Math.exp(-d) * z ** 7; h += w * z; b += w; } }
      Q.push(add(Q[r - 1], mul(unit(sub([x, y, Math.max(C[r][2] - 0.012, h / b + 0.012)], Q[r - 1])), len(sub(C[r], C[r - 1])))));
    }
    for (let r = 0; r < rangs; r++) { // chaque rang suit son centre et tourne avec la pente du pan
      const a = unit(sub(C[Math.min(rangs - 1, r + 1)], C[Math.max(0, r - 1)])), b = unit(sub(Q[Math.min(rangs - 1, r + 1)], Q[Math.max(0, r - 1)]));
      for (let j = 0; j < tour; j++) { const k = (deb + r * tour + j) * 3, v = add(pts.pel, hors(A, add(Q[r], bascule(sub(sommets[r * tour + j], C[r]), a, b)))); pos[k] = v[0]; pos[k + 1] = v[1]; pos[k + 2] = v[2]; }
    }
  }
}

// Ce dont le shader a besoin pour peindre plis et ourlets : coude, genou et plans de coupe au repos, côté droit.
function plisDe(json) {
  const R = json.repos.R, u = unit(sub(R.E, R.S)), v = unit(sub(R.W, R.E)), o = json.ourlets;
  return { mP: o.manche.p, mN: o.manche.n, jP: o.jambe.p, jN: o.jambe.n, E: R.E, eHaut: u, eBas: v, eCreux: unit(sub(v, u)), K: R.K };
}
// Le tissu large pend : part de chaque sommet dans l'affaissement, de 0 au coude ou au genou à 1 au bord.
function pendant(json, pos) {
  const n = json.tissu.sommets, r = new Float32Array(n), R = json.repos.R, { manche, jambe } = json.ourlets;
  for (let i = 0; i < n; i++) {
    const p = [Math.abs(pos[i * 3]), pos[i * 3 + 1], pos[i * 3 + 2]], t = (a, o) => { const v = sub(o.p, a); return clamp(dot(sub(p, a), v) / dot(v, v), 0, 1); };
    r[i] = p[1] > 0 ? (p[0] > 0.26 ? doux(t(R.E, manche)) : 0) : (p[1] < -0.36 ? -doux(t(R.K, jambe)) : 0);
  }
  return r;
}

// Le mollet, caché par le pantalon, est aminci au-dessus de l'ourlet : au passage du 18, jambe penchée, le tissu tombe d'aplomb et la peau le traversait de 8 mm.
// Sous l'ourlet, la cheville bouge d'un ou deux pixels au plus. Pour l'enlever : cette fonction et son appel dans lirePersonnage.
const MOLLET = { bas: -0.760, haut: -0.725, part: 0.32 }; // au repos : où cela commence, où c'est entier, de combien
function affinerLesMollets(json, pos, zone) {
  for (let i = 0; i < zone.length; i++) {
    const a = i * 3, y = pos[a + 1]; if (zone[i] !== 5 || y < MOLLET.bas || y > -0.5) continue;
    const { K, N } = json.repos[pos[a] < 0 ? 'L' : 'R'], u = (y - K[1]) / (N[1] - K[1]), k = MOLLET.part * doux(clamp((y - MOLLET.bas) / (MOLLET.haut - MOLLET.bas), 0, 1));
    for (const j of [0, 2]) pos[a + j] += k * (K[j] + (N[j] - K[j]) * u - pos[a + j]);
  }
}

// Au coup de pied, le bas du pantalon ne reste pas un cerceau autour du pied : le tissu se pose sur le tibia et le reste pend dessous.
// Rien au sol ni genou monté : il faut un pied levé et un tibia qui se couche. Deux axes en travers du tibia, le côté et le haut.
const TOMBE = { cote: 0.52, haut: 0.66, bas: 0.020 }; // au bord : largeur et hauteur gardées, descente en mètres
const enTravers = (u, z) => { const v = [0, 1, 0], h = perp(Math.abs(u[1]) < 0.96 ? v : z, u); return [cross(h, u), h]; };
function poserSurLeTibia(perso, pts, f, pos) {
  ['L', 'R'].forEach((c, i) => {
    const { K, N } = pts[c], u = unit(sub(N, K)), g = doux(clamp((f.feet[c].lift - 0.1) / 0.25, 0, 1)) * doux(clamp((u[1] + 0.70) / 0.60, 0, 1)); if (g === 0) return;
    const [s, h] = enTravers(u, mul(pts.bas.fw, -1));
    for (let j = 0; j < perso.pend.length; j++) {
      const w = -perso.pend[j] * g, a = j * 3; if (w <= 0 || (perso.pos[a] < 0 ? 0 : 1) !== i) continue;
      const v = [pos[a] - K[0], pos[a + 1] - K[1], pos[a + 2] - K[2]], x = dot(v, s) * w * (TOMBE.cote - 1), y = dot(v, h) * w * (TOMBE.haut - 1) - TOMBE.bas * w;
      for (let k = 0; k < 3; k++) pos[a + k] += s[k] * x + h[k] * y;
    }
  });
}

// ---- 3. Lecture et pose -----------------------------------------------------------------------------------
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// json : personnage.json ; tampon : l'ArrayBuffer de personnage.bin ; palette : des couleurs de remplacement, par nom.
export function lirePersonnage(json, tampon, { palette = {} } = {}) {
  const T = { i8: Int8Array, u8: Uint8Array, u16: Uint16Array, i16: Int16Array }, lire = ([type, o, n]) => new T[type](tampon, o, n), s = json.sections;
  const q = lire(s.pos), nq = lire(s.nor), n = json.sommets, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), ic = lire(s.couleur);
  for (let i = 0; i < n * 3; i++) pos[i] = q[i] * json.pasPosition;
  for (let i = 0; i < n; i++) { const l = Math.hypot(nq[i * 3], nq[i * 3 + 1], nq[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) nor[i * 3 + k] = nq[i * 3 + k] / l; }
  const C = json.palette.map(([nom, h]) => hex(palette[nom] || h)); for (let i = 0; i < n; i++) col.set(C[ic[i]], i * 3);
  const pq = lire(s.poids), oq = lire(s.os), poids = new Float32Array(n * 4), os = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { poids[i * 4 + k] = pq[k * n + i] / 255; os[i * 4 + k] = oq[k * n + i]; } // rangés colonne par colonne
  const idx = Uint32Array.from(lire(s.idx)); for (let i = 1; i < idx.length; i++) idx[i] = (idx[i] + idx[i - 1]) & 65535; // écarts d'un indice au suivant
  const attBar = lire(s.attBar);
  const exemples = json.exemples.map((e) => ({ groupe: e.groupe, cles: e.cles, desc: e.desc, gauche: lire(e.gauche), droite: lire(e.droite), pas: Float32Array.from(lire(e.pas), (v) => v * e.unite), ecarts: lire(e.ecarts) }));
  const noms = json.palette.map(([nom]) => nom), ZONE = { dobok: 1, gauche: 1, droite: 1, pan: 2, col: 3, ceinture: 4, peau: 5, visage: 6, cheveu: 7, main: 11 }, zone = new Float32Array(n);
  for (let i = 0; i < n; i++) zone[i] = ZONE[noms[ic[i]]] || 0;
  affinerLesMollets(json, pos, zone);
  const H = json.mains, mains = { ...H, formes: Object.entries(H.formes).map(([nom, f]) => ({ nom, ecarts: Float32Array.from(lire(f.ecarts), (v) => v * json.pasPosition), normales: lire(f.normales) })) };
  return { mains, rot: rotationsRelatives(json.formes), nor0: Float32Array.from(nor), fixe: { rep: pos, zone, tete: json.tete, plis: plisDe(json) }, traits: s.traits ? lire(s.traits) : new Uint16Array(0), pend: pendant(json, pos),
    pos, nor, col, poids, os, idx, sansTrait: lire(s.sansTrait), attTri: lire(s.attTri), attBar: Float32Array.from(attBar, (v, i) => v / (attBar[i - i % 3] + attBar[i - i % 3 + 1] + attBar[i - i % 3 + 2])), attH: Float32Array.from(lire(s.attH), (v) => v * 1e-4), n, tissu: json.tissu, formes: json.formes, pans: json.pans, devant: lire(s.devant), exemples, repos: preparerRepos(json.repos), forme: new Float32Array(n * 3) };
}

// ---- 4. Le visage ------------------------------------------------------------------------------------------
// Une expression, ce sont treize nombres donnés au shader : aucun triangle, et le même élève du début à la fin.
export const REGLAGES = ['paupiere', 'dessous', 'coin', 'sourcil', 'pente', 'epaisseur', 'ecart', 'bouche', 'largeur', 'courbe', 'releve', 'trait', 'ouverture'];
export const EXPRESSIONS = { // en mètres, dans le repère de la tête
  calme:     [0.0160, 0.0142, 0.0030, 0.0342, 0.0010, 0.0047, 0.0048, -0.0660, 0.0165, 0.0036, 0.0046, 0.0016, 0],
  concentre: [0.0135, 0.0125, 0.0036, 0.0295, 0.0020, 0.0050, 0.0010, -0.0665, 0.0128, 0.0006, 0, 0.0019, 0], // pente au plus 0,0020 : à 0,0034 il est fâché
  reussi:    [0.0162, 0.0106, 0.0022, 0.0374, -0.0004, 0.0046, 0.0030, -0.0630, 0.0218, 0.0062, 0.0008, 0.0014, 0.0132],
};
// e : un nom, ou des parts ({ calme: 0.3, reussi: 0.7 }). Rend les treize nombres, 'calme' par défaut.
export function reglagesDuVisage(e) {
  const p = typeof e === 'string' ? { [e]: 1 } : e || {}, noms = Object.keys(p).filter((n) => EXPRESSIONS[n] && p[n] > 0), t = noms.reduce((a, n) => a + p[n], 0), r = new Float32Array(REGLAGES.length);
  if (!t) return r.set(EXPRESSIONS.calme), r;
  for (const n of noms) EXPRESSIONS[n].forEach((v, i) => { r[i] += v * p[n] / t; });
  return r;
}
// L'appel de l'app :  const visage = creerExpression();  visage.demander('reussi', t);  x.expression = visage.a(t);
// t en secondes, d'une horloge qui avance toujours (pas le temps du poomsae). Redemander en pleine transition repart
// d'où en est le visage. visage.bouge(t) : vrai tant qu'il faut redessiner ; au repos, rien à faire.
export function creerExpression(depart = 'calme', duree = 0.2) {
  let de = { [depart]: 1 }, vers = depart, t0 = -Infinity;
  const a = (t) => { const k = doux(clamp((t - t0) / duree, 0, 1)), r = { [vers]: k }; if (k < 1) for (const n in de) r[n] = (r[n] || 0) + de[n] * (1 - k); return r; };
  return { a, bouge: (t) => t - t0 < duree, actuelle: () => vers, demander(nom, t) { if (!EXPRESSIONS[nom] || nom === vers) return; de = a(t); vers = nom; t0 = t; } };
}

// Un clignement de temps en temps, à donner à x.clin pendant la lecture (0 : yeux ouverts). Rien au repos.
export function clignement(t) { const k = Math.floor(t / 3.1), u = (t - k * 3.1 - 0.4 - 1.9 * ((k * 0.618) % 1)) / 0.17; return u > 0 && u < 1 ? Math.sin(u * Math.PI) ** 0.7 : 0; }

// L'ouverture du bas de chaque jambe, au bord du tissu posé (gauche, droite). bouches : son centre, puis la direction qui en sort,
// longue comme son rayon moyen. ovales : ses deux axes, le côté et le haut, chacun long comme l'inverse de son demi-diamètre.
// Vu par là, le pantalon est un tube creux : rendu_encre.js y peint l'envers à la place de la ceinture et de la veste.
function bouchesDesJambes(perso, M, pos) {
  const bouches = new Float32Array(12), ovales = new Float32Array(12), { jP, jN } = perso.fixe.plis, rep = perso.fixe.rep;
  const bords = perso.bouches || (perso.bouches = [-1, 1].map((s) => { const l = []; for (let i = 0; i < perso.tissu.sommets; i++) { const a = i * 3; if (rep[a] * s > 0 && rep[a + 1] < -0.5 && perso.fixe.zone[i] === 1 && Math.abs((rep[a] * s - jP[0]) * jN[0] + (rep[a + 1] - jP[1]) * jN[1] + (rep[a + 2] - jP[2]) * jN[2]) < 0.006) l.push(a); } return l; }));
  ['L', 'R'].forEach((c, i) => {
    const m = indiceOs(c, 'tibia') * 12, s = i ? 1 : -1, l = bords[i], col = (k) => [M[m + k * 3], M[m + k * 3 + 1], M[m + k * 3 + 2]];
    const n = unit(add(add(mul(col(0), jN[0] * s), mul(col(1), jN[1])), mul(col(2), jN[2]))), axes = enTravers(n, col(2)), o = [0, 0, 0], r = [];
    for (const A of [n, ...axes]) {
      let bas = Infinity, haut = -Infinity, t = 0; for (const a of l) { const d = pos[a] * A[0] + pos[a + 1] * A[1] + pos[a + 2] * A[2]; bas = Math.min(bas, d); haut = Math.max(haut, d); t += d / l.length; }
      if (A !== n) { r.push((haut - bas) / 2); t = (haut + bas) / 2; } for (let k = 0; k < 3; k++) o[k] += A[k] * t;
    }
    for (let k = 0; k < 3; k++) { bouches[i * 6 + k] = o[k]; bouches[i * 6 + 3 + k] = n[k] * (r[0] + r[1]) / 2; ovales[i * 6 + k] = axes[0][k] / r[0]; ovales[i * 6 + 3 + k] = axes[1][k] / r[1]; }
  });
  return { bouches, ovales };
}

// Le maillage posé, au format de creerMaillage (tableaux typés). Les tableaux pos et nor sont neufs à chaque appel.
export function maillageDuPersonnage(perso, J, f, paumes, x = {}) {
  const pts = pointsDe(perso.repos, J, f, paumes, x), { M, mesures, F } = osDe(perso.repos, pts), { n, poids, os, idx, forme: P, nor: N0 } = perso;
  formesDuTissu(perso, pts, P);
  const doses = ['L', 'R'].map((c) => partsDeLaMain(perso.formes, x.mains && x.mains[c])), H = perso.mains;
  ['L', 'R'].forEach((c, i) => { poserLesDoigts(perso, c, doses[i], M); formerLaMain(perso, c, doses[i], P, N0); });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = i * 3, x0 = P[a], y0 = P[a + 1], z0 = P[a + 2], u = N0[a], v = N0[a + 1], w = N0[a + 2]; let X = 0, Y = 0, Z = 0, U = 0, V = 0, W = 0;
    for (let k = i * 4; k < i * 4 + 4; k++) {
      const p = poids[k]; if (p === 0) continue; const m = os[k] * 12;
      X += p * (M[m] * x0 + M[m + 3] * y0 + M[m + 6] * z0 + M[m + 9]); Y += p * (M[m + 1] * x0 + M[m + 4] * y0 + M[m + 7] * z0 + M[m + 10]); Z += p * (M[m + 2] * x0 + M[m + 5] * y0 + M[m + 8] * z0 + M[m + 11]);
      U += p * (M[m] * u + M[m + 3] * v + M[m + 6] * w); V += p * (M[m + 1] * u + M[m + 4] * v + M[m + 7] * w); W += p * (M[m + 2] * u + M[m + 5] * v + M[m + 8] * w);
    }
    pos[a] = X; pos[a + 1] = Y; pos[a + 2] = Z; nor[a] = U; nor[a + 1] = V; nor[a + 2] = W;
  }
  // Une manche ou une jambe à l'horizontale pend sous le membre.
  const chute = (a, b) => { const u = unit(sub(b, a)); return Math.sqrt(Math.max(0, 1 - u[1] * u[1])); };
  { const m = ['L', 'R'].map((c) => 0.016 * chute(pts[c].E, pts[c].W)), j = ['L', 'R'].map((c) => 0.026 * Math.max(0, chute(pts[c].K, pts[c].N) - 0.45) / 0.55);
    for (let i = 0; i < perso.pend.length; i++) { const w = perso.pend[i]; if (w !== 0) { const c = perso.pos[i * 3] < 0 ? 0 : 1; pos[i * 3 + 1] -= w > 0 ? w * m[c] : -w * j[c]; } } }
  // Le bas d'une jambe penchée tombe d'aplomb : l'ourlet reste presque à plat au lieu de pendre en goutte sur le pied.
  // Il redevient libre quand la jambe se lève, au coup de pied.
  { const B = ['L', 'R'].map((c) => { const u = unit(sub(pts[c].N, pts[c].K)); return [pts[c].K, u, 0.80 * doux(clamp((-u[1] - 0.35) / 0.30, 0, 1))]; });
    for (let i = 0; i < perso.pend.length; i++) { const w = -perso.pend[i]; if (w <= 0) continue; const [K, u, k] = B[perso.pos[i * 3] < 0 ? 0 : 1], a = i * 3, d = (pos[a] - K[0]) * u[0] + (pos[a + 1] - K[1]) * u[1] + (pos[a + 2] - K[2]) * u[2]; pos[a + 1] -= w * k * (pos[a + 1] - K[1] - u[1] * d); } }
  poserSurLeTibia(perso, pts, f, pos);
  // Le tissu change de forme : ses normales se recalculent sur ses triangles (les premiers du fichier). Le col et les
  // liserés sont cousus dessus : chaque point garde sa place sur un triangle du tissu et sa hauteur au-dessus de lui.
  const { sommets: nt, triangles: tt, avecAccessoires: [na, ta] } = perso.tissu, { attTri, attBar, attH } = perso;
  const normales = (de, a) => {
    for (let t = de * 3; t < a * 3; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, e = pos[b] - pos[a], g = pos[b + 1] - pos[a + 1], h = pos[b + 2] - pos[a + 2], i = pos[c] - pos[a], j = pos[c + 1] - pos[a + 1], k = pos[c + 2] - pos[a + 2];
      const X = g * k - h * j, Y = h * i - e * k, Z = e * j - g * i;
      nor[a] += X; nor[a + 1] += Y; nor[a + 2] += Z; nor[b] += X; nor[b + 1] += Y; nor[b + 2] += Z; nor[c] += X; nor[c + 1] += Y; nor[c + 2] += Z;
    }
  };
  nor.fill(0, 0, na * 3); normales(0, tt);
  // Deux lissages des normales : l'ombre franche suit la forme du tissu, pas ses triangles.
  for (let q = 0; q < 2; q++) { const l = perso.lisse || (perso.lisse = new Float32Array(nt * 3)); l.set(nor.subarray(0, nt * 3));
    for (let t = 0; t < tt * 3; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3; for (let k = 0; k < 3; k++) { const s = (l[a + k] + l[b + k] + l[c + k]) * 0.3; nor[a + k] += s; nor[b + k] += s; nor[c + k] += s; } } }
  for (let i = 0; i < nt; i++) { const a = i * 3, l = 1 / (Math.hypot(nor[a], nor[a + 1], nor[a + 2]) || 1); nor[a] *= l; nor[a + 1] *= l; nor[a + 2] *= l; }
  for (let i = nt, j = 0; i < na; i++, j += 3) {
    const p = [0, 0, 0], q = [0, 0, 0];
    for (let k = 0; k < 3; k++) { const v = attTri[j + k] * 3, w = attBar[j + k]; for (let m = 0; m < 3; m++) { p[m] += pos[v + m] * w; q[m] += nor[v + m] * w; } }
    const h = attH[i - nt] / (Math.hypot(q[0], q[1], q[2]) || 1); for (let m = 0; m < 3; m++) pos[i * 3 + m] = p[m] + q[m] * h;
  }
  normales(tt, ta); pansDeCeinture(perso, pts, pos);
  // Longueur 1, sauf là où le trait ferait une tache (orteils, nez, creux de l'aisselle) : une normale de 0,6 garde sa
  // direction pour la lumière, et le shader du trait fin n'y trace rien.
  // sansTrait : 1, pas de trait ; mais sur une main, un trait devant ce qui est loin derrière (le dobok), et 3 plus loin encore (la racine du pouce).
  // 5, un orteil (fabrique/pied.py) : une normale de 0,5, et son contour se trace aussi sur l'orteil voisin.
  // Dans le poing seulement : 2, pas de trait (la face cachée des doigts pliés) ; 4, comme 1 (la paume).
  const poingG = (doses[0][2].poing || 0) > 0.5, poingD = (doses[1][2].poing || 0) > 0.5;
  for (let i = 0; i < n; i++) { const a = i * 3, st = perso.sansTrait[i], l = (st === 0 ? 1 : st === 5 ? 0.5 : i < H.deb.R || i >= H.deb.L + H.n ? 0.6 : st === 1 ? 0.85 : st === 3 ? 0.72 : (i >= H.deb.L ? poingG : poingD) ? (st === 4 ? 0.85 : 0.6) : 1) / (Math.hypot(nor[a], nor[a + 1], nor[a + 2]) || 1); nor[a] *= l; nor[a + 1] *= l; nor[a + 2] *= l; }
  // Les lignes d'encre des coutures : deux points par segment.
  const S = perso.traits, lignes = new Float32Array(S.length * 3); for (let i = 0; i < S.length; i++) { const a = S[i] * 3; lignes[i * 3] = pos[a]; lignes[i * 3 + 1] = pos[a + 1]; lignes[i * 3 + 2] = pos[a + 2]; }
  // Sur les pans de la veste, de quel côté regarde le tissu le long de chaque segment (nul ailleurs) : vue par la tranche, la fente du côté n'est pas tracée.
  const pans = new Float32Array(S.length * 1.5), Z = perso.fixe.zone; for (let i = 0; i < S.length; i += 2) { const a = S[i], b = S[i + 1]; if (Z[a] === 2 && Z[b] === 2) for (let k = 0; k < 3; k++) pans[i * 1.5 + k] = nor[a * 3 + k] + nor[b * 3 + k]; }
  const T = F[3], flex = (c) => { const q = pts[c], g = (a, b, A) => Math.acos(clamp(-dot(unit(sub(b, a)), A.up), -1, 1)); return [Math.PI - mesures[c].coude * D, Math.PI - mesures[c].genou * D, g(q.H, q.K, pts.bas), g(q.S, q.E, pts.haut)]; };
  return { pos, nor, col: perso.col, idx, mesures, fixe: perso.fixe, lignes, pans, anime: { teteX: T.x, teteY: T.y, teteZ: T.z, flexG: flex('L'), flexD: flex('R'), clin: x.clin || 0, ...bouchesDesJambes(perso, M, pos), mains: new Float32Array(['L', 'R'].flatMap((c, i) => repereDeMain(F[indiceOs(c, 'main')], c, doses[i][2].poing || 0))), visage: reglagesDuVisage(x.expression) } };
}
