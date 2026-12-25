// Kihapp, essai-3d/personnage/rendu_encre.js
// Le rendu de la direction « L'encre » : deux tons francs, ombre lilas, trait régulier, visage et plis peints par le shader.
// WebGL2 nu, sans bibliothèque ni image. Même usage que creerRendu de webgl.js :
//   const dessiner = creerRenduEncre(canvas);  dessiner([{ maillage, alpha?, teinte?, force?, ombre?, trait?, encre? }], camera, couleurs?)
// Les shaders se compilent sans attendre : dessiner.pret() dit quand le premier dessin ne figera plus l'écran. Un
// shader refusé lève au pret() ou au premier dessin (plus à la création).
// Un maillage sans `fixe` (la traînée, l'ancien corps) est dessiné en deux tons avec ses propres couleurs ; translucide
// (la traînée de scene.js, à couper avec ce personnage), il passe derrière le corps, où qu'il soit dans la liste.
// Le visage reçoit ses 13 réglages de maillageDuPersonnage (x.expression) : aucune expression n'ajoute de triangle.
//
// Une image : 1. le corps vu du soleil (carte d'ombre) ; 2. ciel et tapis, ou le liseré clair et l'ombre des pieds (COMME_LIMAGE) ;
// 3. le corps en deux tons ; 4. le trait fin
// (coque retournée) et les lignes de couture ; 5. le trait épais, dehors seulement, grâce au pochoir.

import { matriceCamera } from './camera.js';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// lumière, ombre. L'ordre des zones est celui du shader.
export const ZONES = ['tissu', 'pan', 'col', 'ceinture', 'peau', 'visage', 'cheveu', 'gauche', 'droite', 'dedans', 'main', 'dedansG', 'dedansD'];
export const JOUR = {
  tissu: ['#FFFFFF', '#BFC6F1'], pan: ['#FFFFFF', '#BFC6F1'], col: ['#F1F3FF', '#A9B1E6'], ceinture: ['#FFFAEE', '#D8C4B4'], peau: ['#F8BE94', '#DB8767'],
  visage: ['#F8BE94', '#DB8767'], cheveu: ['#3A2B52', '#241A38'], gauche: ['#1F6BE0', '#164AA6'], droite: ['#DE2F40', '#A31C34'], dedans: ['#B4BBEC', '#9AA1DD'], dedansG: ['#D9DDF8', '#A9B1E6'], dedansD: ['#D9DDF8', '#A9B1E6'],
  reflet: '#7A62A8', profond: '#A3AAE3', encre: '#231838', ciel: ['#A8D8FF', '#EAF6FF'], tapis: '#FF9A45', bord: '#FFD9A8', marque: '#FFF3DC', ombreTapis: '#D9651F',
  joint: '#DB6F22', depart: '#7A3312',
  decor: 'dalles', // LE réglage du sol : 'dalles', 'quadrillage' ou 'uni'. Changer ce mot suffit, jour et nuit ; ou dessiner(..., { decor: 'uni' }).
};
export const NUIT = { ...JOUR, tissu: ['#F3F1FF', '#9C9FDC'], pan: ['#F3F1FF', '#9C9FDC'], col: ['#E2E3FA', '#888ED0'], ciel: ['#5A4E94', '#8579B8'], tapis: '#EE8636', bord: '#F7BE83', marque: '#FFE3BC', ombreTapis: '#B34C18', joint: '#C25A1A', depart: '#642510' };
// ---- L'élève à la place d'une image fixe (leçon, Lexique) : la recette d'essai-3d/images/images.html, jour et nuit. Les couleurs du jour sans ciel ni tapis, un
// liseré clair d'un point autour de la silhouette, une tache douce sous chaque pied posé. L'image est calculée pour 165 points puis agrandie : `points` fait
// pareil ici, sinon le trait et le liseré changent d'épaisseur au passage. Tout est éteint par défaut. Usage : dessiner(corps, camera, { ...COMME_LIMAGE, ombrePieds: piedsAuSol(f, footPts) }).
export const COMME_LIMAGE = { encreStyle: { ...JOUR, ciel: null }, tapis: false, points: 165, lisere: '#F2F4F7', densite: 3 };
export const OMBRE_PIEDS = { couleur: '#6A5A9A', force: 0.28 };
// Le contour des pieds au sol et la force de leur ombre : entière jusqu'à 2 cm (la limite de l'image), elle s'éteint peu à peu jusqu'à 20 cm. Un pas (7 cm) l'éclaircit sans
// l'éteindre, un coup de pied l'éteint. appui : le pied qui porte un coup ('L' ou 'R'), dont l'ombre reste entière talon levé. contour : footPts (app/animation/geometrie.js).
export const piedsAuSol = (f, contour, appui) => ['L', 'R'].map((c) => { const { x, z, a, lift } = f.feet[c], t = c === appui ? 0 : Math.min(1, Math.max(0, (lift - 0.02) / 0.18)); return { contour: contour(x, z, a, 0), force: 1 - t * t * (3 - 2 * t) }; });
// Du contour d'un pied dans l'image à sa tache : [centre x, centre y, demi-largeur, demi-hauteur], dans l'unité des points donnés.
export const tache = (q) => { const c = [0, 1].map((k) => q.reduce((s, p) => s + p[k] / q.length, 0)), l = (k) => Math.max(...q.map((p) => Math.abs(p[k] - c[k]))); return [...c, l(0) * 1.7, l(1) * 1.25]; };
// La fente du côté de la veste, tirée par la cuisse, dessine un crochet noir que l'image fixe n'a pas. On retourne ces segments à l'opposé de l'oeil : leur trait fin n'est
// plus tracé, le contour reste. À appeler à chaque image, juste avant dessiner : maillageDuPersonnage rend des `pans` neufs, rien ne passe à l'image suivante. id : le
// mouvement, ou 'bandal-tchagui' ; pied : la hauteur du pied qui frappe (f.feet.R.lift), pour Bandal seulement, où le trait s'efface en fondu de 12 à 26 cm. Tout autre id : rien.
// Les numéros ne valent que pour ce corps : s'il est refait, le crochet se dessine, la leçon continue, et c'est le test qui rougit.
const suite = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), DROITE = suite(122, 131), GAUCHE = suite(102, 111), CROCHET = [...suite(72, 80), ...suite(128, 131)];
export const FENTE = { 't1-05': DROITE, 't1-17': DROITE, 't1-11': GAUCHE, 't1-18': GAUCHE, 'bandal-tchagui': CROCHET }, LIGNES_DU_CORPS = 4644;
export function cacherLaFente(id, maillage, camera, pied) {
  if (!FENTE[id] || maillage.lignes?.length !== LIGNES_DU_CORPS || !maillage.pans) return;
  const q = pied === undefined ? 1 : Math.min(1, Math.max(0, (pied - 0.12) / 0.14)); if (!q) return;
  const { oeil } = matriceCamera(camera, 1), v = camera.cible.map((x, i) => oeil[i] - x), l = Math.hypot(...v), h = Math.hypot(v[0], v[2]);
  const c = q < 1 ? 0.4 - 0.25 * q : -1, s = Math.sqrt(1 - c * c), n = [v[0] / l * c + v[2] / h * s, v[1] / l * c, v[2] / l * c - v[0] / h * s];
  for (const i of FENTE[id]) maillage.pans.set(n, i * 3);
}
// ---- Le sol : un tapis posé dans la salle, le même à toutes les images. L'élève avance dessus, rien ne le suit que son ombre.
export const DECORS = ['dalles', 'quadrillage', 'uni'];
// Trois dalles de 1 m sur trois, centrées sur les pieds de tout le poomsae (de -1,11 au retour à 1,48 au 11), et un bord de 10 cm.
export const TAPIS = { x: 0, z: 0.2, champ: 1.5, bord: 0.1 };
// Le tracé du poomsae, celui de floorSvg : trois barres, la ligne du milieu, le point de départ en (0, 0).
export const TRACE = [[-1.05, -0.04, 1.05, -0.04], [-1.05, 0.54, 1.05, 0.54], [-1.05, 1.12, 1.05, 1.12], [0, -0.35, 0, 1.12]];
// Le dessin du sol dépasse le tapis de 10 cm, pour que son bord soit lissé.
const DEMI = TAPIS.champ + TAPIS.bord, DESSIN = DEMI + 0.1;
export const coinsDuSol = () => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [TAPIS.x + a * DESSIN, 0, TAPIS.z + b * DESSIN]);
// Ce qui reste de l'ombre en (x, z), compté du centre du tapis : elle s'éteint sur les 60 derniers centimètres, du seul côté où elle s'en va, direction
// (lx, lz) de longueur 1 (12 : dès qu'elle penche de 5 degrés vers ce côté ; à 4, de trois quarts au 18, elle était coupée net). Une ombre a besoin d'un sol : dans le ciel, c'est une tache. La même ligne sert au shader et au test.
const eteint = (p, l) => `mix(1.0, clamp((${DEMI.toFixed(2)} - ${p}) / 0.60, 0.0, 1.0), clamp(${l} * 12.0, 0.0, 1.0))`;
export const FONDU = `min(min(${eteint('x', 'lx')}, ${eteint('(-x)', '(-lx)')}), min(${eteint('z', 'lz')}, ${eteint('(-z)', '(-lz)')}))`;

const TETE = `#version 300 es
precision highp float; precision highp int;
`;
// Ce qu'on voit par le bas d'une jambe levée vers nous : le tube est creux, on y verrait la ceinture et la veste. 1 : jambe gauche, 2 : droite, 0 : rien.
// Au-delà du tissu de la jambe, le regard doit entrer presque dans l'axe (0,8) : de biais, il bute sur l'envers. Sans cela, une ouverture vue par la tranche teintait l'autre jambe.
const PAR_LA_JAMBE = `
uniform vec3 oeil, bouches[8], ovales[8];
int parLaJambe(vec3 p, float axe){ // axe : le cosinus qu'il faut au moins entre le regard et l'ouverture
  for (int i = 0; i < 2; i++) { vec3 c = bouches[2 * i], n = bouches[2 * i + 1], d = p - oeil; float k = dot(n, d), t = dot(n, c - oeil) / k; vec3 e = oeil + d * t - c; vec2 q = vec2(dot(e, ovales[2 * i]), dot(e, ovales[2 * i + 1])); if (k < -axe * length(n) * length(d) && t > 0.0 && t < 0.95 && dot(q, q) < 0.97) return i + 1; }
  return 0;
}`;
// Coude très plié, le haut de la manche entre dans le bas : par l'ouverture du poignet, son endroit blanc trouait la doublure. Le vrai tissu s'y écrase.
// Vrai si le regard qui arrive en p est passé par l'ouverture de cette manche (i : 2, la gauche ; 3, la droite), en y entrant.
const PAR_LA_MANCHE = `
bool parLaManche(vec3 p, int i){ vec3 c = bouches[2 * i], n = bouches[2 * i + 1], d = p - oeil; float k = dot(n, d), t = dot(n, c - oeil) / k; vec3 e = oeil + d * t - c; vec2 q = vec2(dot(e, ovales[2 * i]), dot(e, ovales[2 * i + 1])); return k < 0.0 && t > 0.0 && t < 1.0 && dot(q, q) < 1.0; }`;
// ---- Le corps -------------------------------------------------------------------------------------------------
const VS_CORPS = TETE + `
layout(location=0) in vec3 pos; layout(location=1) in vec3 nor; layout(location=2) in vec3 col; layout(location=3) in vec3 rep; layout(location=4) in float zone;
uniform mat4 vp; out vec3 vn, vc, vp3; centroid out vec3 vr; flat out int vz; // centroid : au bord d'une forme, on ne peint jamais avec un point pris dehors
void main(){ gl_Position = vp * vec4(pos, 1.0); vn = nor; vc = col; vr = rep; vp3 = pos; vz = int(zone + 0.5) - 1; }`;

const FS_CORPS = TETE + PAR_LA_JAMBE + PAR_LA_MANCHE + `
precision highp sampler2DShadow;
in vec3 vn, vc, vp3; centroid in vec3 vr; flat in int vz;
uniform vec3 soleil, teinte, encre, reflet, profond, teteO, teteX, teteY, teteZ; uniform float force, alpha, sens, teteK, clin, finesse; uniform mat4 ombreVP; uniform sampler2DShadow carte; uniform int avecOmbre;
uniform vec3 clair[13], sombre[13]; uniform vec3 mP, mN, jP, jN; // plans des ourlets, côté droit au repos
uniform vec3 E, eHaut, eBas, eCreux, K; // coude et genou au repos, côté droit
uniform mat4 mains[2]; // du monde au repère de chaque main (gauche, droite), en mètres : x vers le pouce, y vers les jointures, z côté paume ; w de la dernière ligne : part du poing
uniform vec4 flexG, flexD; // coude, genou, hanche, épaule, en radians, à gauche et à droite
out vec4 o;
float doux(float a, float b, float x){ return smoothstep(a, b, x); }
float couvre(float d){ return clamp(0.5 - d / max(fwidth(d), 1e-6), 0.0, 1.0); } // d < 0 dedans ; bord lissé sur un pixel
void pose(inout vec3 c, vec3 a, float m){ c = mix(c, a, clamp(m, 0.0, 1.0)); }

// ---- Les plis, dessinés comme à la main : des virgules d'ombre qui partent d'un creux (large) et s'éteignent (pointe).
// Tout se calcule sur la position au repos, en mètres : les plis suivent le tissu et grandissent quand l'articulation se ferme.
float virgule(vec2 p, float ang, float L, float W, float c){ // p : autour du creux ; c : courbure ; rend une distance, négative dedans
  vec2 d = vec2(cos(ang), sin(ang)); float x = dot(p, d), s = clamp(x / L, 0.0, 1.0), y = dot(p, vec2(-d.y, d.x)) - c * x * s;
  return max(abs(y) - W * 1.9 * sqrt(s) * (1.0 - s) + 0.0006, max(-x, x - L));
}
float vers(vec2 p, vec2 a, vec2 b, float W, float c){ vec2 d = b - a; return virgule(p - a, atan(d.y, d.x), length(d), W, c); }
float plis(vec3 r, int z){
  float s = r.x < 0.0 ? -1.0 : 1.0, m = 1.0; vec4 F = s < 0.0 ? flexG : flexD; vec3 R = vec3(abs(r.x), r.yz);
  if (z == 0 && R.x > 0.215) { // la manche, depuis le creux du coude
    vec3 q = R - E, u = normalize(eHaut + eBas), e = q - u * dot(q, u), lat = normalize(cross(eHaut, eBas)); float f = smoothstep(0.5, 1.7, F.x), k = 0.70 + 0.45 * f, w = 0.55 + 0.65 * f;
    vec2 p = vec2(atan(dot(e, lat), dot(e, eCreux)) * 0.066, dot(q, u) * 1.1); float c = p.x < 0.0 ? 1.0 : 0.0; p.x = abs(p.x) - 0.004;
    // Un grand pli, un moyen, un petit : jamais une étoile.
    if (c > 0.5) { m = min(m, virgule(p - vec2(0.006, 0.010), 0.62, 0.080 * k, 0.0080 * w, 0.20)); m = min(m, virgule(p - vec2(-0.004, -0.016), -0.50, 0.135 * k, 0.0125 * w, -0.24)); }
    else { m = min(m, virgule(p - vec2(-0.004, 0.004), 0.22, 0.125 * k, 0.0120 * w, 0.22)); m = min(m, virgule(p - vec2(0.010, -0.030), -0.85, 0.075 * k, 0.0075 * w, -0.2)); }
  } else if (z == 0) { // le buste : depuis l'aisselle, et depuis la ceinture
    float l = smoothstep(0.3, 1.8, F.w); vec2 p = vec2(0.172 - R.x, R.y - 0.330 - 0.05 * l);
    m = min(m, virgule(p, 0.62 + 0.1 * s, 0.085 + 0.045 * l, 0.0075 + 0.004 * l, 0.15)); m = min(m, virgule(p + vec2(0.0, 0.018), -0.25, 0.075 + 0.03 * l, 0.0070 + 0.003 * l, -0.15)); m = min(m, virgule(p + vec2(0.0, 0.035), -1.0 - 0.1 * s, 0.10, 0.0070, 0.12));
    vec2 t = r.xy;
    if (r.z > 0.0) { m = min(m, vers(t, vec2(-0.098, 0.074), vec2(-0.052, 0.215), 0.0085, 0.12)); m = min(m, vers(t, vec2(0.106, 0.074), vec2(0.088, 0.245), 0.0090, -0.10)); m = min(m, vers(t, vec2(-0.036, 0.074), vec2(-0.012, 0.150), 0.0060, 0.1)); m = min(m, vers(t, vec2(0.082, 0.074), vec2(0.050, 0.155), 0.0062, 0.1)); }
    else { m = min(m, vers(t, vec2(-0.085, 0.074), vec2(-0.105, 0.265), 0.0090, 0.10)); m = min(m, vers(t, vec2(0.092, 0.074), vec2(0.070, 0.240), 0.0090, 0.10)); m = min(m, vers(t, vec2(0.010, 0.074), vec2(-0.020, 0.185), 0.0070, -0.1)); }
  } else if (z == 1) { // le bas de la veste, sous la ceinture
    vec2 t = vec2(R.x, r.y); float h = smoothstep(0.3, 1.2, F.z);
    m = min(m, vers(t, vec2(0.118, 0.040), vec2(0.150, -0.085 - 0.03 * s), 0.0080 + 0.003 * h, 0.12)); m = min(m, vers(t, vec2(0.075 + 0.02 * s, 0.040), vec2(0.100 + 0.02 * s, -0.045), 0.0060, -0.1)); m = min(m, vers(t, vec2(0.095, -0.176), vec2(0.085 + 0.02 * s, -0.095), 0.0060, 0.1));
  } else { // le pantalon : creux du genou, entrejambe, cassure au-dessus du pied
    vec3 q = R - K; float g = atan(q.x, -q.z) * 0.088, f = smoothstep(0.25, 1.4, F.y), k = 0.60 + 0.50 * f, w = 0.45 + 0.70 * f, c = g < 0.0 ? 1.0 : 0.0; vec2 p = vec2(abs(g) - 0.010, q.y);
    if (c > 0.5) { m = min(m, virgule(p - vec2(0.0, 0.020), 0.55, 0.165 * k, 0.0150 * w, 0.20)); m = min(m, virgule(p - vec2(0.012, -0.010), -0.18, 0.100 * k, 0.0090 * w, -0.18)); m = min(m, virgule(p - vec2(0.0, -0.045), -0.90, 0.150 * k, 0.0110 * w, -0.16)); }
    else { m = min(m, virgule(p - vec2(0.004, 0.006), 0.16, 0.140 * k, 0.0125 * w, 0.20)); m = min(m, virgule(p - vec2(0.0, 0.050), 0.95, 0.120 * k, 0.0090 * w, 0.14)); m = min(m, virgule(p - vec2(0.0, -0.026), -0.60, 0.180 * k, 0.0145 * w, -0.20)); }
    float h = smoothstep(0.35, 1.5, F.z); vec2 e = vec2(R.x - 0.030, r.y + 0.165);
    m = min(m, virgule(e, 0.55, 0.085 + 0.05 * h, 0.0060 + 0.006 * h, 0.15)); m = min(m, virgule(e + vec2(0.0, 0.02), -0.10, 0.080 + 0.05 * h, 0.0065 + 0.006 * h, -0.15)); m = min(m, virgule(e + vec2(0.0, 0.035), -0.95, 0.11, 0.0070 + 0.003 * h, 0.12));
    vec2 b = vec2(atan(q.x, q.z) * 0.112, dot(R - jP, jN) + 0.036);
    m = min(m, vers(b, vec2(-0.070, 0.0), vec2(-0.040, -0.130), 0.0085, 0.12)); m = min(m, vers(b, vec2(0.075, 0.0), vec2(0.030, -0.095), 0.0075, 0.14)); m = min(m, vers(b, vec2(0.190, 0.0), vec2(0.150, -0.150), 0.0090, 0.12)); m = min(m, vers(b, vec2(-0.210, 0.0), vec2(-0.180, -0.110), 0.0080, 0.12));
    if (dot(R - jP, jN) > -0.034) m = 1.0;
  }
  return m;
}

// ---- Le visage, peint à plat dans le repère de la tête (mètres) : x droite, y haut. Aucun triangle, net à toute distance.
// Ce qui ne change jamais : la place et la taille des yeux, le nez. C'est ce qui fait que c'est toujours la même personne.
const float EX = 0.0375, EY = -0.0145, EW = 0.0205, EH = 0.0180, IW = 0.0122, IH = 0.0160, BX = 0.0385, BW = 0.0245, BC = 0.0062, NY = -0.0485;
// Ce que l'expression règle, dans l'ordre de REGLAGES (personnage.js).
uniform float V[13]; uniform float PX; // PX : un pixel, dans le repère de la tête
#define PAUP V[0]   // hauteur du bord de la paupière du haut
#define BASO V[1]   // profondeur de l'oeil sous son centre ; plus petit : la joue remonte et l'oeil sourit
#define COIN V[2]   // coin extérieur de l'oeil relevé
#define SH V[3]     // sourcil : hauteur, pente, épaisseur, écart entre les deux
#define SP V[4]
#define SE V[5]
#define SD V[6]
#define BY V[7]     // bouche : hauteur, demi-largeur, courbe, coin relevé d'un seul côté, trait, ouverture
#define BL V[8]
#define BCO V[9]
#define BCR V[10]
#define BT V[11]
#define BO V[12]
float ov(vec2 p, vec2 c, vec2 r){ vec2 d = (p - c) / r; return (length(d) - 1.0) * min(r.x, r.y); }
float doucemin(float a, float b){ float k = 0.0045, h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float couvreV(float d){ return clamp(0.5 - d / clamp(fwidth(d), 1e-6, max(0.00025, 1.6 * PX)), 0.0, 1.0); } // bord d'un pixel, jamais étalé là où la peau fuit
const vec3 CIL = vec3(0.114, 0.078, 0.188);
void visage(inout vec3 c, vec3 q, float jour){
  float avant = smoothstep(0.015, 0.03, q.z); if (avant <= 0.0) return;
  float X = abs(q.x), y = q.y, s = q.x < 0.0 ? -1.0 : 1.0; vec3 fond = c; vec2 P = vec2(X, y);
  vec3 trP = mix(vec3(0.66, 0.36, 0.30), vec3(0.72, 0.40, 0.31), jour); // le trait doux, sur la peau
  float cote = smoothstep(0.72, 0.97, abs(dot(teteX, normalize(oeil - vp3)))); // 1 de profil
  // l'oeil : deux paupières, fonctions de u (-1 vers le nez, +1 vers la tempe)
  float u = (X - EX) / EW, uu = clamp(u, -1.0, 1.0), a = abs(uu);
  float bas = EY - BASO + BASO * 1.015 * pow(a, 2.6) + COIN * uu;
  float haut = mix(doucemin(EY + EH - EH * (uu > 0.0 ? 0.62 : 0.80) * pow(a, 2.3) + COIN * uu, EY + PAUP + COIN * 1.6 * uu), bas + 0.0012, clin);
  float oeil_ = max(max(y - haut, bas - y), (abs(u) - 1.0) * EW);
  vec3 b = mix(vec3(0.80, 0.79, 0.93), vec3(1.0), jour);
  pose(b, mix(vec3(0.62, 0.62, 0.84), vec3(0.80, 0.80, 0.945), jour), couvreV(-(y - haut + 0.0054)));
  vec2 ci = vec2(EX - 0.0012 + 0.0070 * cote, EY + 0.0008); float ir = ov(P, ci, vec2(IW, IH));
  vec3 i = vec3(0.45, 0.215, 0.125); // de profil, l'iris recule vers la tempe : sinon on ne verrait que du blanc
  pose(i, vec3(0.700, 0.380, 0.180), couvreV(ov(P, ci - vec2(0.0, IH * 0.52), vec2(IW * 0.86, IH * 0.61)))); // le bas de l'iris prend la lumière
  pose(i, vec3(0.235, 0.105, 0.110), couvreV(-(y - ci.y - IH * 0.35 - 0.0025 * pow((X - ci.x) / IW, 2.0)))); // l'ombre des cils
  pose(i, vec3(0.235, 0.105, 0.110), couvreV(-ir - 0.0013));                                            // le cerne de l'iris
  pose(i, vec3(0.095, 0.055, 0.125), couvreV(ov(P, ci + vec2(0.0, 0.0006), vec2(IW * 0.45, IH * 0.48))));
  i *= mix(0.86, 1.0, jour); pose(b, i, couvreV(ir));
  vec2 L = vec2(q.x - s * ci.x, y - ci.y);
  pose(b, vec3(1.0), couvreV(ov(L, vec2(IW * 0.38, IH * 0.44), vec2(IW, IH * 0.86) * 0.374))); pose(b, vec3(1.0, 0.90, 0.78), couvreV(ov(L, vec2(-IW * 0.39, -IH * 0.49), vec2(IW * 0.187, IH * 0.154))));
  pose(c, b, couvreV(oeil_) * (1.0 - smoothstep(0.90, 1.0, clin)));
  // cils : un trait plein qui s'ouvre vers la tempe et finit en pointe ; il épouse la paupière
  float uc = clamp(u, -1.05, 1.24), v = max(uc - 1.0, 0.0), ac = min(abs(uc), 1.0), um = min(uc, 1.0);
  float lig = mix(doucemin(EY + EH - EH * (uc > 0.0 ? 0.62 : 0.80) * pow(ac, 2.3) + COIN * um, EY + PAUP + COIN * 1.6 * um) + v * 0.0040 - 0.0030 * v * v, bas + 0.0012 + v * 0.004, clin);
  float pente = 1.0 + 1.6 * pow(ac, 2.6) * (1.0 - smoothstep(0.80, 1.12, uc)), w = 0.0030 * smoothstep(-1.02, 0.1, uc) * (1.0 - smoothstep(0.72, 1.24, uc));
  pose(c, CIL, couvreV(max(abs(y - lig - 0.0006) / sqrt(pente) - w, max(-1.0 - u, u - 1.24) * EW)) * step(2e-4, w));
  // sous l'oeil, puis le pli de la paupière
  float wb = 0.00085 * smoothstep(-0.35, 0.35, u) * (1.0 - smoothstep(0.55, 1.0, u));
  pose(c, vec3(0.44, 0.20, 0.215), couvreV(max(abs(y - bas + 0.0003) - wb, (abs(u - 0.3) - 0.7) * EW)) * step(1e-5, wb));
  float wp = 0.00070 * (1.0 - smoothstep(0.35, 0.95, abs(u - 0.12)));
  pose(c, trP, couvreV(abs(y - (EY + min(EH, PAUP + 0.001) + 0.0070 - 0.0058 * (u - 0.12) * (u - 0.12) + COIN * u)) - wp) * step(1e-5, wp) * (1.0 - clin));
  // sourcils : francs vers le nez, effilés vers la tempe ; celui de sa droite monte, l'autre descend un peu. Vus de haut, ils se redressent : sinon il a l'air fâché
  float t = (X - BX) / BW, ys = EY + SH + (s > 0.0 ? SD : -0.35 * SD) - BC * t * t + (SP - 0.0070 * clamp(dot(teteY, normalize(oeil - vp3)), 0.0, 0.7)) * t - 0.0030 * clin, ws = SE * pow(clamp((1.0 - t) / 1.45, 0.0, 1.0), 0.62);
  pose(c, CIL, couvreV(max(abs(y - ys) / sqrt(1.0 + 0.40 * t * t) - ws, max(-1.0 - t - (y - ys) * 38.0, t - 1.0) * BW)));
  // l'oeil éloigné : quand il n'en reste qu'un éclat au bord du visage (tête tournée de plus de 50 à 56 degrés), rien plutôt qu'un bout
  float da = dot(teteX, normalize(oeil - vp3)); c = mix(c, fond, (s * da < 0.0 ? 1.0 : 0.0) * smoothstep(0.77, 0.83, abs(da)));
  // nez : une virgule. Le trait garde environ deux pixels, même quand le personnage est petit.
  float dh = dot(teteY, normalize(oeil - vp3)), vue = 1.0 - smoothstep(0.56, 0.58, dh); // vu de haut, ni nez ni bouche
  float px = min(fwidth(y), 1.6 * PX), n = q.x + 0.0002, wn = max(0.0013, 0.8 * px) * (1.0 - smoothstep(0.0008, 0.0046, abs(n)));
  pose(c, vec3(0.63, 0.30, 0.235), couvreV(abs(y - NY - 55.0 * n * n) - wn) * step(1e-5, wn) * vue);
  // bouche : une ligne, qui s'ouvre vers le bas ; de profil, son coin tourne sur la joue. Vue de haut, elle remonte un peu,
  // sinon elle tombe sur le menton ; au-delà de 38 degrés le nez la cache.
  y -= 0.0130 * clamp(dh - 0.20, 0.0, 0.6);
  float bl = mix(BL, 0.0300, cote);
  float m = (q.x + 0.0008 - 0.10 * BCR) / bl, am = min(abs(m), 1.0), ym = BY + BCO * m * m + BCR * m * (0.35 + 0.65 * max(m, 0.0));
  float ouvert = BO * sqrt(max(1.0 - pow(am, 2.4), 0.0)), d = max(max(y - ym, ym - ouvert - y), (abs(m) - 1.0) * bl), la = smoothstep(0.0, 0.0030, BO), lv = la * vue;
  pose(c, vec3(0.42, 0.125, 0.165), couvreV(d) * lv);
  pose(c, vec3(0.90, 0.47, 0.44), couvreV(max(d + 0.0006, ov(q.xy, vec2(0.001, BY - BO * 1.05), vec2(bl * 0.55, max(BO, 1e-4) * 0.50)))) * lv); // la langue
  pose(c, vec3(1.0, 0.99, 0.97), couvreV(d + 0.0005) * couvreV(ym - max(BO * 0.30, min(2.2 * PX, BO * 0.55)) - y) * lv); // les dents : de loin, un croissant blanc de deux pixels, pas un pointillé ; PX, exact, là où px varie par blocs de deux
  float wm = max(BT, 0.95 * px * (1.0 - 0.6 * la)) * pow(max(1.0 - m * m, 0.0), 0.55);
  pose(c, vec3(0.455, 0.155, 0.190), couvreV(abs(y - ym) - wm) * step(1e-5, wm) * vue);
  float wl = 0.0007 * (1.0 - smoothstep(0.0015, 0.0055, abs(q.x))); pose(c, mix(vec3(0.76, 0.44, 0.34), vec3(0.85, 0.53, 0.41), jour), couvreV(abs(y - BY + BO + 0.0080) - wl) * step(1e-5, wl) * vue);
  c = mix(fond, c, avant);
}

// La main est éclairée comme un seul volume simple, une boîte ronde (le poing) ou une palette (la main ouverte) : une ombre franche
// au lieu d'une par phalange. Ce sont les traits qui séparent les doigts.
vec3 galbe(vec3 n){
  mat4 M = mains[vr.x < 0.0 ? 0 : 1]; float f = M[0].w; M[0].w = 0.0; vec3 q = (M * vec4(vp3, 1.0)).xyz;
  mat3 R = mat3(M); vec3 m = R * n, r = vec3(0.060, 0.070, 0.040), d = (q - vec3(-0.005, 0.078, mix(0.002, 0.022, smoothstep(0.030, 0.105, q.y)))) / r; d.y = max(d.y, 0.0); d.x *= mix(1.0, 0.72, smoothstep(-0.6, 0.6, d.z)); d = normalize(d * abs(d) / r);
  float x = clamp((q.x + 0.004) / 0.052, -1.0, 1.0); m = normalize(vec3(mix(x * abs(x) * 0.9, m.x, smoothstep(0.042, 0.050, q.x)), m.yz + vec2(0.0, 1e-3))); // main ouverte : la courbe des doigts compte, pas leur rondeur
  return normalize(mix(n, transpose(R) * normalize(mix(m, d, f)), smoothstep(-0.010, 0.040, q.y)));
}
float ombre(vec3 p){
  if (avecOmbre == 0) return 1.0;
  vec4 q = ombreVP * vec4(p, 1.0); vec3 k = q.xyz * 0.5 + 0.5; if (any(lessThan(k.xy, vec2(0.0))) || any(greaterThan(k.xy, vec2(1.0)))) return 1.0;
  float s = 0.0, t = 1.6 / 2048.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(carte, vec3(k.xy + vec2(i, j) * t, k.z)); return s / 9.0;
}
// L'ombre des autres (manche, buste) se lit au coeur de la main, un peu vers le soleil : elle la coupe droit, jamais en peigne entre les doigts.
float ombreDeMain(vec3 p){
  mat4 M = mains[vr.x < 0.0 ? 0 : 1]; M[0].w = 0.0; vec3 q = (M * vec4(p, 1.0)).xyz, k = vec3(-0.004, clamp(q.y, -0.02, 0.11), 0.018); float w = smoothstep(-0.010, 0.040, q.y);
  float s = ombre(transpose(mat3(M)) * (k - M[3].xyz) + soleil * 0.100); return w < 1.0 ? mix(ombre(p), s, w) : s;
}
void main(){
  vec3 n = normalize(vn); bool dehors = vz > 3 || (gl_FrontFacing ? 1.0 : -1.0) * sens > 0.0; vec3 v = normalize(oeil - vp3); float ink = 0.0;
  if (vz < 0) { // un maillage sans zones : deux tons, avec sa couleur
    if (dot(n, v) < 0.0) n = -n; float l = dot(n, soleil), a = smoothstep(0.10, 0.10 + max(fwidth(l), 0.02), l); vec3 c = mix(vc * mix(vec3(0.62, 0.62, 0.86), vec3(1.0), a), teinte * (0.78 + 0.22 * a), force); o = vec4(c * alpha, alpha); return;
  }
  // Seul le tissu a un envers, et il ne se voit qu'aux ouvertures : ailleurs, un éclat d'envers ferait un pointillé dans un pli.
  if (vz == 0 && vr.y > 0.1 && vr.y < 0.45 && abs(vr.x) < 0.22) dehors = true; else if (!dehors) n = -n;
  int z = vz; vec3 q = (vr - teteO) / teteK;
  float l, seuil = 0.18;
  if (z == 5) { vec3 e = normalize(q * vec3(1.0 / 0.0072, 1.0 / 0.0150, 1.0 / 0.0100)); l = dot(e.x * teteX + e.y * teteY + e.z * teteZ, soleil); seuil = -0.16; } // le visage est éclairé comme un oeuf : une seule ombre, franche
  else l = dot(z == 10 ? galbe(n) : n, soleil);
  float jour = smoothstep(-0.7, 0.7, (l - seuil) / clamp(fwidth(l), 1e-4, z == 5 ? 0.02 : 1e3));
  float vis = z == 10 ? ombreDeMain(vp3 + n * 0.007) : ombre(vp3 + n * 0.007), av = smoothstep(-0.7, 0.7, (vis - 0.5) / clamp(fwidth(vis), 0.06, 0.5)); if (l < seuil - 0.12) av = 1.0;
  if (z == 5) { // l'ombre de la frange s'arrête au sourcil, et ne descend pas sur la tempe
    float X = abs(q.x), t = (X - BX) / BW, y = EY + V[3] - BC * t * t; av = mix(1.0, av, couvre(-(q.y - y)));
    av = mix(av, 1.0, couvre(-(X - 0.0585 - 0.35 * max(q.y - EY - V[3], 0.0))) * step(0.0, q.z) * step(q.y, 0.060));
  }
  jour *= av;
  vec3 c; float creux = z <= 1 && dehors ? couvre(plis(vr, z == 0 && vr.y < -0.02 ? 2 : z)) : 0.0;
  if (z == 0 || z == 1) {
    vec3 R = vec3(abs(vr.x), vr.yz); int g = vr.x < 0.0 ? 7 : 8, e = z == 1 || (R.x < 0.215 && vr.y > -0.02) ? 9 : g + 4; // l'envers d'une manche ou d'une jambe prend un ton doux de son côté ; au milieu du corps, un seul ton
    c = dehors ? mix(mix(sombre[0], profond, creux), mix(clair[0], sombre[0], creux), jour) : mix(sombre[e], clair[e], jour);
    if (z == 0) {
      bool pant = vr.y < -0.02; float d = pant ? -dot(R - jP, jN) - 0.034 : -dot(R - mP, mN) - 0.030; // distance à l'ourlet
      if (dehors && (pant ? vr.y < -0.5 : R.x > 0.3)) pose(c, mix(sombre[g], clair[g], jour), couvre(d));
      if (dehors && !pant && R.x > 0.215 && d > 0.030 && parLaManche(vp3, g - 5)) c = mix(sombre[e], clair[e], jour); // le haut de la manche, vu par le poignet : il prend le ton de la doublure
    } else if (dehors && vr.z > 0.0) { float x = vr.x - 0.070 - 0.055 * (0.05 - vr.y) - 0.10 * (0.05 - vr.y) * (0.05 - vr.y); ink = couvre(abs(x) - 0.0011 * finesse) * step(-0.19, vr.y); } // le bord du pan qui ferme la veste
  } else c = dehors ? mix(sombre[z], clair[z], jour) : sombre[z];
  if (z < 4) { // l'envers de la jambe : clair au bord, plus foncé au fond, et tout de suite en haut, où le tissu fait de l'ombre
    int i = z == 0 && dehors && vr.y < -0.45 ? 0 : parLaJambe(vp3, z == 0 && !dehors && vr.y < -0.02 ? 0.0 : 0.8);
    if (i > 0) { vec3 e = vp3 - bouches[2 * i - 2]; float fond = -dot(e, normalize(bouches[2 * i - 1])) - 0.050 + 0.035 * dot(e, ovales[2 * i - 1]); c = sombre[10 + i]; c = mix(c, sombre[6 + i], 0.45 * couvre(-fond)); ink = 0.0; }
  }
  if (z == 5) visage(c, q, jour);
  if (z == 4 && abs(q.x) > 0.074 && q.y > -0.06) { vec2 e = vec2(q.z + 0.0105, q.y + 0.0095); pose(c, sombre[4], couvre(max(ov(e, vec2(0.0), vec2(0.0105, 0.0165)), -ov(e, vec2(0.0045, -0.0040), vec2(0.0075, 0.0115))))); } // le creux de l'oreille
  if (z == 6) { // un reflet en vague sur la masse des cheveux
    vec3 k = q - vec3(0.0, 0.03, -0.02); float a = atan(k.x, k.z), e = k.y / length(k) - 0.66 - 0.022 * sin(a * 17.0) - 0.012 * sin(a * 31.0 + 1.0);
    pose(c, reflet, couvre((abs(e) - 0.050 - 0.02 * sin(a * 9.0)) * 0.1) * jour * smoothstep(0.30, 0.36, dot(n, v)));
  }
  c = mix(c, encre, ink); c = mix(c, teinte * (0.78 + 0.22 * jour), force); o = vec4(c * alpha, alpha);
}`;

// ---- Le trait : le corps gonflé de quelques pixels, vu de dos ; et les lignes de couture, un rectangle par segment. ----------
const VS_TRAIT = TETE + PAR_LA_JAMBE + PAR_LA_MANCHE + `
layout(location=0) in vec3 pos; layout(location=1) in vec3 nor; layout(location=3) in vec3 rep; layout(location=4) in float zone; uniform mat4 vp; uniform vec3 mP, mN; uniform vec2 ecran; uniform float trait, recul; uniform int partout; out float cache;
void main(){ // sur la main, une normale entre 0,72 et 1 dit de combien la coque recule (jusqu'à 27 mm) : plus elle recule, moins la main se trace sur elle-même, et le bord reste devant le dobok ; à 0,6, « pas de trait ici » : la coque n'y est pas dessinée ; dehors, on la rallonge : le contour est toujours fermé
  bool pied = zone > 4.5 && zone < 5.5 && dot(nor, nor) < 0.5, sans = partout == 0 && ((dot(nor, nor) < 0.5 && !pied) || (zone > 0.5 && zone < 4.5 && parLaJambe(pos, 0.8) > 0) || (zone > 0.5 && zone < 1.5 && rep.y > 0.1 && abs(rep.x) > 0.215 && dot(vec3(abs(rep.x), rep.yz) - mP, mN) < -0.060 && parLaManche(pos, rep.x < 0.0 ? 2 : 3))); vec4 q = vp * vec4(pos, 1.0), n = vp * vec4(pos + normalize(nor) * 0.01, 1.0); vec2 d = (n.xy / n.w - q.xy / q.w) * ecran; float l = length(d); cache = sans ? 1.0 : 0.0;
  if (l > 0.02 && !sans) q.xy += d / l * trait / ecran * 2.0 * q.w; q.z += (partout == 1 ? recul : zone > 10.5 ? (sans ? 0.0020 : 0.0020 + 0.09 * max(0.999 - length(nor), 0.0)) : zone > 6.5 || zone < 4.5 ? recul : zone > 5.5 ? 0.018 : pied ? (dot(nor, nor) < 0.3 ? 0.005 : 0.060) : 0.006) * 0.2 / q.w; gl_Position = q; // recul en mètres : la coque passe derrière la surface, les lignes devant ; plus loin sur la peau, pour qu'un simple pli n'y laisse pas d'éclat noir
 }`;
// Ne pas dessiner vaut mieux qu'enfoncer : une marche de profondeur entre deux sommets voisins fait percer l'encre par points.
const FS_TRAIT = TETE + `in float cache; uniform vec3 encre; uniform float alpha; out vec4 o; void main(){ if (cache > 0.5) discard; o = vec4(encre * alpha, alpha); }`;
const VS_LIGNE = TETE + PAR_LA_JAMBE + `
layout(location=0) in vec2 coin; layout(location=1) in vec3 a; layout(location=2) in vec3 b; layout(location=3) in vec3 pan; uniform mat4 vp; uniform vec2 ecran; uniform float trait, recul; uniform int dehors;
void main(){
  vec4 p = vp * vec4(a, 1.0), q = vp * vec4(b, 1.0); vec2 d = (q.xy / q.w - p.xy / p.w) * ecran; float l = length(d); d = l > 1e-4 ? d / l : vec2(1.0, 0.0);
  // La fente du pan : vue par la tranche ou par l'envers, son bord rejoint le contour et la cuisse, et quatre traits côte à côte font une tache.
  float vu = dehors == 1 || dot(pan, pan) < 0.1 ? 1.0 : smoothstep(0.15, 0.40, dot(normalize(pan), normalize(oeil - a)));
  if (dehors == 0 && parLaJambe(0.5 * (a + b), 0.8) > 0) vu = 0.0;
  vec4 r = coin.x < 0.5 ? p : q; vec2 e = (vec2(-d.y, d.x) * coin.y + d * (coin.x * 2.0 - 1.0) * 0.6) * trait * vu; r.xy += e / ecran * 2.0 * r.w; r.z += recul * 0.2 / r.w; gl_Position = r; }`;
const FS_UNI = TETE + `uniform vec3 encre; uniform float alpha; out vec4 o; void main(){ o = vec4(encre * alpha, alpha); }`;
const VS_CARTE = TETE + `layout(location=0) in vec3 pos; uniform mat4 vp; void main(){ gl_Position = vp * vec4(pos, 1.0); }`;
const FS_CARTE = TETE + `void main(){}`;

// L'ouverture de chaque manche (gauche, droite), sur le bord du tissu posé : l'ellipse qui passe au plus près de ses points. Même format que les jambes :
// bouches, le centre puis la direction qui en sort ; ovales, de quoi ramener l'ellipse à un cercle de rayon 1. m : ce que rend maillageDuPersonnage.
const bordsDeManche = new WeakMap();
export function bouchesDesManches(m, bouches = new Float32Array(12), ovales = new Float32Array(12)) {
  const { rep, zone, plis: { mP, mN } } = m.fixe, cx = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let bords = bordsDeManche.get(m.fixe);
  if (!bords) bordsDeManche.set(m.fixe, bords = [-1, 1].map((s) => { // les points du bord, et leur place autour de l'ouverture au repos
    const l = [], u = cx([0, 1, 0], mN), v = cx(mN, u); for (let a = 0; a < zone.length * 3; a += 3) { const d = [rep[a] * s - mP[0], rep[a + 1] - mP[1], rep[a + 2] - mP[2]]; if (zone[a / 3] === 1 && rep[a] * s > 0.3 && rep[a + 1] > 0 && Math.abs(d[0] * mN[0] + d[1] * mN[1] + d[2] * mN[2]) < 0.006) l.push([a, d]); }
    const o = [0, 1, 2].map((k) => l.reduce((t, p) => t + p[1][k], 0) / l.length); return l.map(([a, d]) => { const e = d.map((x, k) => x - o[k]); return [a, s * Math.atan2(e[0] * v[0] + e[1] * v[1] + e[2] * v[2], e[0] * u[0] + e[1] * u[1] + e[2] * u[2])]; }).sort((a, b) => a[1] - b[1]).map(([a], i, t) => [a, Math.cos(i / t.length * 2 * Math.PI) * 2 / t.length, Math.sin(i / t.length * 2 * Math.PI) * 2 / t.length]);
  }));
  bords.forEach((l, i) => {
    const o = [0, 0, 0], A = [0, 0, 0], B = [0, 0, 0]; for (const [a, c, s] of l) for (let k = 0; k < 3; k++) { const x = m.pos[a + k]; o[k] += x / l.length; A[k] += x * c; B[k] += x * s; }
    const n = cx(A, B), f = 1 / (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]), a = cx(B, n), b = cx(n, A), r = Math.sqrt(Math.sqrt(f)); for (let k = 0; k < 3; k++) { bouches[i * 6 + k] = o[k]; bouches[i * 6 + 3 + k] = n[k] * r; ovales[i * 6 + k] = a[k] * f; ovales[i * 6 + 3 + k] = b[k] * f; }
  });
  return { bouches, ovales };
}

// ---- Le ciel et le tapis ------------------------------------------------------------------------------------
const VS_PLEIN = TETE + `layout(location=0) in vec2 pos; out vec2 e; void main(){ e = pos; gl_Position = vec4(pos, 0.0, 1.0); }`;
const FS_CIEL = TETE + `in vec2 e; uniform vec3 hautC, basC; out vec4 o; void main(){ o = vec4(mix(basC, hautC, clamp(e.y * 0.5 + 0.5, 0.0, 1.0)), 1.0); }`;
const m3 = (v) => v.toFixed(3), v2 = (x, z) => `vec2(${m3(x)}, ${m3(z)})`; // un nombre, un point du sol, écrits dans le shader
const VS_SOL = TETE + `layout(location=0) in vec2 pos; uniform mat4 vp; uniform vec3 coins[4]; out vec2 w; void main(){ vec3 c = coins[int(pos.x > 0.0) + 2 * int(pos.y > 0.0)]; w = c.xz; gl_Position = vp * vec4(c, 1.0); }`;
const FS_SOL = TETE + `
precision highp sampler2DShadow;
in vec2 w; uniform vec3 tapis, bord, marque, joint, depart, ombreT; uniform vec2 loin; uniform int decor; uniform mat4 ombreVP; uniform sampler2DShadow carte; out vec4 o;
// La part du pixel couverte par un trait de demi-largeur e, à la distance d : f est la taille du pixel au sol. Jamais plus fin que mini pixels, donc
// ni pointillé ni scintillement au loin.
float trait(float d, float e, float f, float mini){ e = max(e, mini * 0.5 * f); return clamp((min(d + 0.5 * f, e) - max(d - 0.5 * f, -e)) / f, 0.0, 1.0); }
float rond(vec2 v, float e, vec2 px, float mini){ float d = length(v); return trait(d, e, max(length((d > 1e-5 ? v / d : vec2(0.7071)) * px), 1e-5), mini); }
float barre(vec2 a, vec2 b, vec2 px){ vec2 d = b - a; return rond(w - a - d * clamp(dot(w - a, d) / dot(d, d), 0.0, 1.0), 0.022, px, 2.4); }
float fondu(float x, float z, float lx, float lz){ return ${FONDU}; }
float carre(vec2 p, float d, vec2 px){ vec2 k = clamp(0.5 - (abs(p) - d) / px, 0.0, 1.0); return k.x * k.y; }
void main(){
  vec2 px = max(vec2(length(vec2(dFdx(w.x), dFdy(w.x))), length(vec2(dFdx(w.y), dFdy(w.y)))), vec2(1e-5)), p = w - ${v2(TAPIS.x, TAPIS.z)};
  float dans = carre(p, ${m3(TAPIS.champ + TAPIS.bord)}, px), l = 0.0; vec3 c = tapis;
  if (dans > 0.0) {
    if (decor == 0) { vec2 d = abs(abs(p) - 0.5); l = max(trait(d.x, 0.007, px.x, 1.5), trait(d.y, 0.007, px.y, 1.5)); } // une dalle au milieu, une de chaque côté
    else if (decor == 1) { vec2 d = abs(w - floor(w * 2.0 + 0.5) * 0.5); l = max(trait(d.x, 0.004, px.x, 1.2), trait(d.y, 0.004, px.y, 1.2)); } // les lignes des bâtons, tous les 50 cm
    c = mix(bord, mix(c, joint, l), carre(p, ${m3(TAPIS.champ)}, px));
    float z = p.y < ${m3((TRACE[0][1] + TRACE[1][1]) / 2 - TAPIS.z)} ? ${m3(TRACE[0][1])} : p.y < ${m3((TRACE[1][1] + TRACE[2][1]) / 2 - TAPIS.z)} ? ${m3(TRACE[1][1])} : ${m3(TRACE[2][1])}; // la barre la plus proche
    c = mix(c, marque, max(barre(vec2(${m3(TRACE[0][0])}, z), vec2(${m3(TRACE[0][2])}, z), px), barre(${v2(...TRACE[3])}, ${v2(...TRACE[3].slice(2))}, px)));
    if (dot(w, w) < 0.25) c = mix(mix(c, marque, rond(w, 0.105, px, 6.0)), depart, rond(w, 0.072, px, 3.6));
  }
  vec3 k = (ombreVP * vec4(w.x, 0.0, w.y, 1.0)).xyz * 0.5 + 0.5; vec2 kx = dFdx(k.xy), ky = dFdy(k.xy); float s = 1.0;
  kx *= max(0.36, 1.6 / 2048.0 / max(length(kx), 1e-6)); ky *= max(0.36, 1.6 / 2048.0 / max(length(ky), 1e-6)); // neuf points répartis sur le pixel : au ras du sol, sans cela, l'ombre a des crans
  if (all(greaterThan(k.xy, vec2(0.0))) && all(lessThan(k.xy, vec2(1.0)))) {
    s = 0.0; for (int i = -1; i <= 1; i += 2) for (int j = -1; j <= 1; j += 2) s += texture(carte, vec3(k.xy + float(i) * kx + float(j) * ky, k.z)) / 4.0; // les quatre coins, qui suffisent loin du contour
    if (s > 0.0 && s < 1.0) { s *= 4.0; for (int i = -1; i <= 1; i++) s += texture(carte, vec3(k.xy + float(i) * kx, k.z)) + (i == 0 ? 0.0 : texture(carte, vec3(k.xy + float(i) * ky, k.z))); s /= 9.0; }
  }
  float om = (1.0 - smoothstep(0.15, 0.85, s)) * fondu(p.x, p.y, loin.x, loin.y);
  c *= mix(vec3(1.0), ombreT / tapis, om); // le tracé se lit encore dans l'ombre
  o = vec4(c * dans, dans);
}`;

// L'ombre de contact : une ou deux ellipses. Là où elles se recouvrent, une seule teinte.
const FS_PIEDS = TETE + `in vec2 e; uniform vec4 taches[2]; uniform float forces[2]; uniform vec3 teinte; out vec4 o;
void main(){ float a = 0.0; for (int i = 0; i < 2; i++) { float d = length((e - taches[i].xy) / taches[i].zw); a = max(a, forces[i] * clamp(0.5 - (d - 1.0) / max(fwidth(d), 1e-5), 0.0, 1.0)); } o = vec4(teinte * a, a); }`;

// Un programme se prépare en deux temps : on le lance sans rien demander au pilote, puis on lit le résultat.
// Demander l'état d'un shader bloque jusqu'à la fin de sa compilation : lire les sept après les avoir tous lancés
// évite de les faire attendre un par un (1,7 s à froid mesurées sur l'iPhone, écran figé).
function lancer(gl, v, f) {
  const p = gl.createProgram(), shaders = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; });
  gl.linkProgram(p);
  return { p, shaders };
}
// Lève si un shader est refusé, avec son message.
function finir(gl, { p, shaders }) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(shaders.map((h) => gl.getShaderInfoLog(h)).find(Boolean) || gl.getProgramInfoLog(p) || 'shader refusé');
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}

// Le soleil suit la caméra : toujours en haut à gauche de l'image, un peu devant. Le visage garde sa belle ombre dans toutes les vues.
export function soleilEncre(yaw) {
  const h = [Math.sin(yaw), 0, Math.cos(yaw)], d = [Math.cos(yaw), 0, -Math.sin(yaw)], s = [0, 1, 2].map((i) => -0.62 * d[i] - 0.55 * h[i] + (i === 1 ? 0.72 : 0)), l = Math.hypot(...s);
  return s.map((v) => v / l);
}
// La direction, au sol, où part l'ombre.
export const loinDuSoleil = (s) => { const l = Math.hypot(s[0], s[2]); return [-s[0] / l, -s[2] / l]; };
const COTE = 2048, PORTEE = 1.35;
const SANS_BOUCHE = new Float32Array(12); // un maillage sans jambes : aucune ouverture
function matriceOmbre(c, s) { // projection parallèle le long du soleil, centrée sur l'élève
  const l0 = Math.hypot(s[0], s[2]), r = [s[2] / l0, 0, -s[0] / l0], u = [s[1] * r[2] - s[2] * r[1], s[2] * r[0] - s[0] * r[2], s[0] * r[1] - s[1] * r[0]];
  const m = (a, k) => [a[0] * k, a[1] * k, a[2] * k, -(a[0] * c[0] + a[1] * c[1] + a[2] * c[2]) * k], X = m(r, 1 / PORTEE), Y = m(u, 1 / PORTEE), Z = m(s, -1 / 3);
  return new Float32Array([X[0], Y[0], Z[0], 0, X[1], Y[1], Z[1], 0, X[2], Y[2], Z[2], 0, X[3], Y[3], Z[3], 1]);
}

export function creerRenduEncre(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, stencil: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const parallele = gl.getExtension('KHR_parallel_shader_compile');
  const lances = [[VS_CORPS, FS_CORPS], [VS_TRAIT, FS_TRAIT], [VS_LIGNE, FS_UNI], [VS_CARTE, FS_CARTE], [VS_PLEIN, FS_CIEL], [VS_SOL, FS_SOL], [VS_PLEIN, FS_PIEDS]].map(([v, f]) => lancer(gl, v, f));
  let programmes = null;
  const preparer = () => (programmes ||= lances.map((l) => finir(gl, l)));
  const quad = (d) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return v; };
  const vPlein = quad([-1, -1, 1, -1, -1, 1, 1, 1]);
  const carte = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, carte); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, COTE, COTE);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, carte, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const objets = [], fixes = new WeakMap();
  const tampon = (b, d, cible = gl.ARRAY_BUFFER, usage = gl.DYNAMIC_DRAW) => { gl.bindBuffer(cible, b); gl.bufferData(cible, d, usage); };
  // Ce qui ne change jamais (couleur, position au repos, zone, triangles) est envoyé une seule fois.
  const fixesDe = (m) => {
    let f = fixes.get(m.fixe); if (f) return f; f = { col: gl.createBuffer(), rep: gl.createBuffer(), zone: gl.createBuffer(), idx: gl.createBuffer(), n: m.idx.length };
    gl.bindVertexArray(null); tampon(f.col, m.col, gl.ARRAY_BUFFER, gl.STATIC_DRAW); tampon(f.rep, m.fixe.rep, gl.ARRAY_BUFFER, gl.STATIC_DRAW); tampon(f.zone, m.fixe.zone, gl.ARRAY_BUFFER, gl.STATIC_DRAW); tampon(f.idx, m.idx, gl.ELEMENT_ARRAY_BUFFER, gl.STATIC_DRAW); fixes.set(m.fixe, f); return f;
  };
  const charger = (i, m) => {
    const o = objets[i] ||= { vao: gl.createVertexArray(), pos: gl.createBuffer(), nor: gl.createBuffer(), col: gl.createBuffer(), idx: gl.createBuffer(), lig: gl.createBuffer(), pan: gl.createBuffer(), vl: null }, f = m.fixe && fixesDe(m), F = (a) => (a instanceof Float32Array ? a : new Float32Array(a));
    gl.bindVertexArray(o.vao); const att = (k, b, n = 3) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 0, 0); };
    tampon(o.pos, F(m.pos)); att(0, o.pos); tampon(o.nor, F(m.nor)); att(1, o.nor);
    if (f) { att(2, f.col); att(3, f.rep); att(4, f.zone, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, f.idx); o.n = f.n; }
    else { tampon(o.col, F(m.col)); att(2, o.col); for (const k of [3, 4]) { gl.disableVertexAttribArray(k); gl.vertexAttrib4f(k, 0, 0, 0, 0); } tampon(o.idx, m.idx instanceof Uint32Array ? m.idx : new Uint32Array(m.idx), gl.ELEMENT_ARRAY_BUFFER); o.n = m.idx.length; }
    o.nl = 0; o.bouches ||= new Float32Array(24); o.ovales ||= new Float32Array(24); o.bouches.set(m.anime?.bouches || SANS_BOUCHE); o.ovales.set(m.anime?.ovales || SANS_BOUCHE); // les jambes, puis les manches
    if (m.fixe) bouchesDesManches(m, o.bouches.subarray(12), o.ovales.subarray(12));
    if (m.lignes) {
      if (!o.vl) { o.vl = quad([0, -1, 1, -1, 0, 1, 1, 1]); gl.bindBuffer(gl.ARRAY_BUFFER, o.lig); for (const k of [1, 2]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 24, (k - 1) * 12); gl.vertexAttribDivisor(k, 1); } gl.bindBuffer(gl.ARRAY_BUFFER, o.pan); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(3, 1); }
      gl.bindVertexArray(o.vl); if (m.pans) { tampon(o.pan, m.pans); gl.enableVertexAttribArray(3); } else gl.disableVertexAttribArray(3); tampon(o.lig, m.lignes); o.nl = m.lignes.length / 6;
    }
    return o;
  };
  const cache = new Map(), plat = (p) => { if (!cache.has(p)) cache.set(p, { clair: new Float32Array(ZONES.flatMap((z) => rgb((p[z] || p.peau)[0]))), sombre: new Float32Array(ZONES.flatMap((z) => rgb((p[z] || p.peau)[1]))), ...Object.fromEntries(['reflet', 'profond', 'encre', 'tapis', 'bord', 'marque', 'joint', 'depart', 'ombreTapis'].map((k) => [k, rgb(p[k] || JOUR[k])])), decor: p.decor || JOUR.decor, ciel: p.ciel && p.ciel.map(rgb) }); return cache.get(p); };

  // Une traînée (un maillage sans `fixe`, translucide) passe toujours derrière le corps, où qu'elle soit dans la liste :
  // devant, elle tachait l'avant-bras comme un bleu.
  // corps : du fond vers l'avant. camera : celle de scene.js (son soleil est ignoré, voir soleilEncre).
  // camera.sol : le point du sol sous l'élève. Il ne place que l'ombre ; le tapis, lui, ne bouge pas.
  // couleurs : { nuit, decor, encreStyle } ; decor : un des DECORS, celui de la palette sinon ; encreStyle remplace la palette (ciel: null laisse voir la page derrière).
  // tapis (false : aucun), points, lisere (une couleur), ombrePieds (ce que rend piedsAuSol) : voir COMME_LIMAGE.
  // cote : dessine un carré de ce côté, en pixels, dans le coin bas gauche de la toile (les petites images de Poomsae, qui
  // recopient ce coin). La toile ne rétrécit pas pour lui.
  const dessiner = function dessiner(corps, camera, couleurs = {}) {
    const r = Math.min(couleurs.densite || 2, window.devicePixelRatio || 1), w = couleurs.cote || Math.round(canvas.clientWidth * r), h = couleurs.cote || Math.round(canvas.clientHeight * r);
    if (!w || !h || (!programmes && gl.isContextLost())) return; // contexte perdu : rien à préparer, ce n'est pas un refus
    const [C, T, Li, O, Ci, S, Pi] = preparer();
    if (couleurs.cote ? canvas.width < w || canvas.height < h : canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const { vp, oeil } = matriceCamera(camera, w / h), soleil = soleilEncre(camera.yaw), P = plat(couleurs.encreStyle || (couleurs.nuit ? NUIT : JOUR));
    const obs = corps.map((c, i) => charger(i, c.maillage)), sens = camera.miroir ? 1 : -1;
    const tracer = (o) => { gl.bindVertexArray(o.vao); gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_INT, 0); };
    // 1. Le corps vu du soleil.
    const oVP = matriceOmbre([camera.sol[0], 0.85, camera.sol[2]], soleil);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, COTE, COTE); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 4); gl.useProgram(O.p); gl.uniformMatrix4fv(O.u.vp, false, oVP); corps.forEach((c, i) => { if (c.ombre !== false) tracer(obs[i]); }); gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. Le ciel, le tapis.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.stencilMask(255); gl.colorMask(true, true, true, true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, carte); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(vPlein);
    if (P.ciel) { gl.useProgram(Ci.p); gl.uniform3fv(Ci.u.hautC, P.ciel[0]); gl.uniform3fv(Ci.u.basC, P.ciel[1]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (couleurs.tapis !== false) {
      gl.useProgram(S.p); gl.uniformMatrix4fv(S.u.vp, false, vp); gl.uniformMatrix4fv(S.u.ombreVP, false, oVP); gl.uniform1i(S.u.carte, 0); gl.uniform3fv(S.u.coins, coinsDuSol().flat()); gl.uniform2fv(S.u.loin, loinDuSoleil(soleil)); gl.uniform1i(S.u.decor, Math.max(0, DECORS.indexOf(couleurs.decor || P.decor)));
      gl.uniform3fv(S.u.tapis, P.tapis); gl.uniform3fv(S.u.bord, P.bord); gl.uniform3fv(S.u.marque, P.marque); gl.uniform3fv(S.u.joint, P.joint); gl.uniform3fv(S.u.depart, P.depart); gl.uniform3fv(S.u.ombreT, P.ombreTapis);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // Largeur du trait : elle grandit avec le personnage, moins vite que lui. grand = points par mètre ; unite = pixels par point, ceux de l'image agrandie si `points` est donné.
    const unite = couleurs.points ? h / couleurs.points : r, grand = h / unite / (2 * camera.dist * Math.tan(camera.champ / 2)), fin = Math.min(2.4, 1.0 * (grand / 210) ** 0.45) * unite, gros = Math.min(5.6, 2.5 * (grand / 210) ** 0.55) * unite;
    const ligne = (o, ep, encre, al, dehors = 0) => { if (!o.nl) return; gl.useProgram(Li.p); gl.uniformMatrix4fv(Li.u.vp, false, vp); gl.uniform2f(Li.u.ecran, w, h); gl.uniform1f(Li.u.trait, ep / 2); gl.uniform1f(Li.u.recul, -0.0028); gl.uniform3fv(Li.u.oeil, oeil); gl.uniform1i(Li.u.dehors, dehors); gl.uniform3fv(Li.u.bouches, o.bouches); gl.uniform3fv(Li.u.ovales, o.ovales); gl.uniform3fv(Li.u.encre, encre); gl.uniform1f(Li.u.alpha, al); gl.bindVertexArray(o.vl); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.nl); };
    // Le liseré puis l'ombre des pieds, sous le corps, comme sur l'image. Le liseré : la coque du trait épais et ses lignes, un point plus larges (1,12 : l'image empile 48 copies, son liseré déborde un peu ; 0,85 pour les lignes : le coin de leurs rectangles faisait une bosse au bas du pantalon). Le corps repasse dessus : ni trou, ni filet gris.
    if (couleurs.lisere) corps.forEach((c, i) => {
      const k = Math.min(1.4, c.trait ?? 1); if (!c.maillage.fixe || !(k > 0)) return;
      const o = obs[i], e = gros * k, teinte = rgb(couleurs.lisere);
      gl.useProgram(T.p); gl.uniformMatrix4fv(T.u.vp, false, vp); gl.uniform2f(T.u.ecran, w, h); gl.uniform3fv(T.u.encre, teinte); gl.uniform1f(T.u.alpha, 1); gl.uniform1f(T.u.recul, 0); gl.uniform1i(T.u.partout, 1); gl.uniform1f(T.u.trait, e + 1.12 * unite); tracer(o); ligne(o, 2 * (e + 0.85 * unite), teinte, 1, 1);
    });
    const poses = (couleurs.ombrePieds || []).filter((q) => q.force > 0).slice(0, 2);
    if (poses.length) {
      const plan = (p) => { const [x, y, v] = [0, 1, 3].map((i) => vp[i] * p[0] + vp[4 + i] * p[1] + vp[8 + i] * p[2] + vp[12 + i]); return [x / v, y / v]; };
      gl.useProgram(Pi.p); gl.uniform4fv(Pi.u.taches, [...poses.flatMap((q) => tache(q.contour.map(plan))), 0, 0, 1, 1].slice(0, 8)); gl.uniform1fv(Pi.u.forces, [...poses.map((q) => q.force * OMBRE_PIEDS.force), 0].slice(0, 2)); gl.uniform3fv(Pi.u.teinte, rgb(OMBRE_PIEDS.couleur)); gl.bindVertexArray(vPlein); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.enable(gl.DEPTH_TEST);
    const derriere = (c) => !c.maillage.fixe && (c.alpha ?? 1) < 1, ordre = corps.map((_, i) => i).sort((a, b) => derriere(corps[b]) - derriere(corps[a]) || a - b);
    ordre.forEach((i) => {
      const c = corps[i], al = c.alpha ?? 1, m = c.maillage, X = m.fixe, u = C.u, o = obs[i], encre = c.encre || P.encre, e = c.trait ?? 1, k = e > 0 ? Math.min(1.4, e) : 0;
      gl.useProgram(C.p); gl.uniformMatrix4fv(u.vp, false, vp);
      if (al < 1) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false); tracer(o); gl.colorMask(true, true, true, true); }
      gl.uniformMatrix4fv(u.ombreVP, false, oVP); gl.uniform1i(u.carte, 0); gl.uniform1i(u.avecOmbre, c.ombre === false ? 0 : 1); gl.uniform3fv(u.oeil, oeil); gl.uniform3fv(u.soleil, soleil); gl.uniform1f(u.sens, sens); gl.uniform1f(u.alpha, al);
      gl.uniform3fv(u.teinte, c.teinte || [0, 0, 0]); gl.uniform1f(u.force, c.force || 0); gl.uniform3fv(u.encre, encre); gl.uniform3fv(u.reflet, P.reflet); gl.uniform3fv(u.profond, P.profond); gl.uniform3fv(u.clair, P.clair); gl.uniform3fv(u.sombre, P.sombre); gl.uniform1f(u.finesse, fin / unite * 210 / grand * 2.0);
      if (X) {
        gl.uniform3fv(u.teteO, X.tete.o); gl.uniform1f(u.teteK, X.tete.k); for (const [n, v] of Object.entries(X.plis)) gl.uniform3fv(u[n], v);
        const a = m.anime; gl.uniform3fv(u.teteX, a.teteX); gl.uniform3fv(u.teteY, a.teteY); gl.uniform3fv(u.teteZ, a.teteZ); if (a.mains) gl.uniformMatrix4fv(u.mains, false, a.mains); gl.uniform4fv(u.flexG, a.flexG); gl.uniform4fv(u.flexD, a.flexD); gl.uniform1f(u.clin, a.clin); gl.uniform3fv(u.bouches, o.bouches); gl.uniform3fv(u.ovales, o.ovales); gl.uniform1fv(u.V, a.visage); gl.uniform1f(u.PX, 1 / (grand * unite * X.tete.k));
      }
      if (derriere(c)) { tracer(o); gl.clear(gl.DEPTH_BUFFER_BIT); return; }
      gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); tracer(o); gl.disable(gl.STENCIL_TEST);
      if (k > 0) {
        gl.enable(gl.CULL_FACE); gl.cullFace(camera.miroir ? gl.FRONT : gl.BACK); gl.useProgram(T.p); gl.uniformMatrix4fv(T.u.vp, false, vp); gl.uniform2f(T.u.ecran, w, h); gl.uniform3fv(T.u.encre, encre); gl.uniform1f(T.u.alpha, al); gl.uniform3fv(T.u.oeil, oeil); gl.uniform3fv(T.u.bouches, o.bouches); gl.uniform3fv(T.u.ovales, o.ovales);
        if (X) { gl.uniform3fv(T.u.mP, X.plis.mP); gl.uniform3fv(T.u.mN, X.plis.mN); } gl.uniform1f(T.u.recul, 0.0050); gl.uniform1i(T.u.partout, 0); gl.uniform1f(T.u.trait, fin * k); tracer(o);
        if (al === 1) { gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.uniform1i(T.u.partout, 1); gl.uniform1f(T.u.trait, gros * k); tracer(o); gl.disable(gl.CULL_FACE); ligne(o, 2 * gros * k, encre, al, 1); gl.disable(gl.STENCIL_TEST); }
        gl.disable(gl.CULL_FACE); ligne(o, fin * k * 1.15, encre, al);
      }
      if (al < 1) gl.clear(gl.DEPTH_BUFFER_BIT);
    });
    gl.bindVertexArray(null);
  };
  // Vrai quand les sept programmes sont prêts : l'appelant interroge une fois par image et l'écran reste libre. Sans
  // l'extension KHR_parallel_shader_compile, on ne peut pas savoir : la lecture attend. Lève si un shader est refusé.
  dessiner.pret = () => {
    if (!programmes && (gl.isContextLost() || (parallele && !lances.every((l) => gl.getProgramParameter(l.p, parallele.COMPLETION_STATUS_KHR))))) return false;
    return !!preparer();
  };
  return dessiner;
}
