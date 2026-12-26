// Kihapp, contenu/taegeuk_il_jang.js (lots K14, K15 puis K16)
//
// Le premier poomsae, Taegueug Il Jang, mouvements 1 à 18 et le retour Baro, au
// format du contenu (plan de l'Architecte, §2.3). Les gestes suivent la vidéo du
// Kukkiwon, les noms suivent la FFTDA. Données du Jarvis : 2026-10-23_contenu-K14_mouvements-1-a-6.md
// pour les mouvements 1 à 6, 2026-10-24_contenu-K15-K16_mouvements-7-a-18.md pour
// les mouvements 7 à 18 et le retour Baro.
//
// - avant : seulement aux mouvements 14 et 16, qui portent deux techniques sous un
//   seul numéro. technique est la seconde (le coup de poing), avant la première
//   (le coup de pied, ap-tchagui).
// - kick : les deux positions de la cheville du pied qui frappe (armé, extension)
//   et les poings devant la poitrine pendant le coup de pied (lot K15).
// - arrivee : le retour Baro, qui n'est pas un mouvement numéroté.
// - technique et position sont des ids de vocabulaire.js : le nom affiché, le
//   hangeul et plus tard l'audio viennent de là, jamais recopiés dans un texte.
// - nom : seulement aux mouvements 7 et 9. Leur technique `montong-an-maki` est l'id du mot « Montong Maki » (bras du côté
//   de la jambe avant), trompeur à lire ; ici le bras est celui de la jambe arrière, et ce blocage s'appelle Montong An Maki.
// - rythme (M1) : les secondes du pas, de la frappe et de la tenue, mesurées sur la vidéo du Kukkiwon ; à ×1, 27,7 s du
//   premier geste au dernier coup. Au coup de pied, kick.montee est la durée de la montée de la jambe et kick.pose le
//   temps entre son repli et le pied posé ; les repères de la frappe sont dans chronologie.js (Q_ARME, Q_FRAPPE, Q_RETOUR).
// - to.buste (M0) : de combien les épaules sont tournées de plus que le bassin, en degrés ajoutés au cap th. Positif : l'épaule
//   gauche devant. L'épaule du bras qui agit va devant (25 degrés, 18 aux blocages hauts 13 et 15). Absent : 0.
// - M1, le trajet d'une tenue à la suivante : prep.buste est le buste à la fin du pas (la frappe le ramène à to.buste) ;
//   trajet dit où en est le pied mobile (dep : départ, pose : appui, en parts du pas ; au-delà de 1, le reste se fait pendant
//   la frappe), piv la part de la rotation du bassin faite quand la frappe commence, detour la bosse du pied (x, z en
//   mètres), deroule le pied qui part sur ses orteils (angle de la semelle en degrés, puis quand elle est de nouveau à plat,
//   en part de son trajet), bassin le corps qui monte en passant et arrive après le pied (en mètres) ; arc courbe les poings
//   à la frappe et arc.prep pendant le pas ; prep.coudeBas tire le coude vers le bas à l'armé (voir chronologie.js).
//   Aux blocages hauts, arc.avance pousse les deux poings vers l'avant dès le début de la frappe et arc.coudeBas y tient le
//   coude bas ; au coup de pied, kick.devant fait passer devant le visage le poing qui descend du blocage haut.
// - cote : le bras qui agit. numeroKukkiwon sert à l'animation et à la dictée,
//   numerosFftda à la correspondance avec la fiche du club.
// - La géométrie (to, arc, pieds) est celle de la page du 14/10. Seules les
//   préparations (prep) des mouvements 2, 4 et 6 ont changé : le bras qui a
//   bloqué remonte devant le plexus pendant le pas (RELACHE_L), le poing qui va
//   frapper reste à la hanche.
// - txt : B pendant le pas, C à la pose, H la tenue. Plus de phase A : la tête
//   tourne avec les bras, pendant B.
// - verifie : d'où vient chaque geste (garde-fou 9 : jamais de mouvement sans).
//   Les horodatages sont ceux de la vidéo source K.
// - repere : où la carte du sol dessine le rond du mouvement (lot K15). Un
//   mouvement qui pose un pied en porte un ; un mouvement sans pied s'ajoute au
//   rond du précédent.
// - Le nombre de mouvements est la longueur du tableau, jamais une constante.

import {
  AN_L, AN_PREP_L, AN_TENDU_R, ARC_AN_DEMI_TOUR_L, ARC_AN_L, ARC_EULGOUL_L, ARC_L, ARC_R, ARC_SOUTIEN_BAS_17_R, ARC_SOUTIEN_BAS_R, ARC_SOUTIEN_HAUT_R, AVANCE_EULGOUL_L, AVANCE_SOUTIEN_HAUT_R, DEVANT_VISAGE_L, EULGOUL_DESSOUS_L, EULGOUL_DESSUS_R, EULGOUL_L, GARDE_TCHAGUI_APPUI_L, GARDE_TCHAGUI_FRAPPE_R, HIP_L, HIP_R, JUN_L, JUN_R,
  KUBI_FEET, LOW_L, LOW_L_KUBI, mir, P0, PREP_DETOUR_AN_L, PREP_DETOUR_AN_DEMI_TOUR_L, PREP_DETOUR_BAS_11_L, PREP_DETOUR_HAUT_L,
  PREP_DETOUR_SOUTIEN_BAS_11_R, PREP_DETOUR_SOUTIEN_BAS_17_R, PREP_DETOUR_SOUTIEN_HAUT_R, PREP_LOW_L, PUNCH_R, REACH_R_FOR_L, RELACHE_L, TCHAGUI_ARME_R, TCHAGUI_EXTENSION_R,
} from '../animation/poses.js';

// La date de relecture sur la vidéo : le 23/10 pour les mouvements 1 à 6, le 24/10 pour les 7 à 18 et le retour Baro.
const verifie = (debut, fin, le = '2026-10-23') => ({ source: 'K', debut, fin, par: 'Jarvis', le });

export const TAEGEUK_IL_JANG = {
  id: 'taegeuk-il-jang',
  nom: 'taegueug-il-jang',
  trigramme: '☰',
  ceinture: 'vers-jaune',
  avant: ['tchaliot', 'kyongnye', 'tchoumbi', 'taegueug-il-jang', 'shijak'],
  apres: ['baro'],
  depart: P0,
  departTexte: "<b>Position de départ, Joumbi.</b> Pieds parallèles, écartés d'une longueur de pied (Jounbi Seugui), poings fermés sous la ceinture, un poing d'écart entre eux, regard droit devant. Appuie sur Regarder, ou avance temps par temps avec « Temps → ».",
  mouvements: [
    {
      id: 't1-01', numeroKukkiwon: 1, numerosFftda: [3],
      technique: 'ale-maki', position: 'ap-seugui', cote: 'gauche', precision: 'quart de tour à gauche', kihap: false,
      foot: 'L', turn: true, repere: { x: -0.30, z: 0.30 },
      rythme: { pas: 0.90, frappe: 0.27, tenue: 0.50 },
      trajet: { dep: 0.45, pose: 0.78, piv: 0.5, appui: [1.4, 2], talon: 0.01 },
      prep: { LH: PREP_LOW_L, RH: REACH_R_FOR_L, buste: 45, coudeBas: 2.6 }, arc: { LH: ARC_L, RH: ARC_SOUTIEN_BAS_R },
      to: { L: { x: -0.223, z: -0.027, a: -90 }, R: { x: 0.277, z: 0.073, a: -60 }, shift: 0, h: 0.878, th: -90, gaze: -90, buste: 25, LH: LOW_L, RH: HIP_R },
      txt: {
        B: "<b>Tu charges ton poids sur la plante du pied droit ; la tête et les bras partent ensemble vers la gauche.</b> Le pied gauche gagne sa place en rasant le sol. Pendant ce temps, le poing gauche va s'armer à l'épaule droite, près du cou, et le bras droit s'allonge vers le bas, en travers devant toi.",
        C: "<b>Le pied gauche se pose, plante puis talon : le bras gauche descend en arc</b> et s'arrête à deux poings de distance de la cuisse gauche, poing aligné avec le genou, coude presque tendu. Le buste tourne dans le même temps. Le poing droit rentre à la hanche, dos de la main vers le bas.",
        H: "Tu finis en <b>Ap Seugui</b>, la longueur d'un pas de marche, pied gauche devant. Quand le blocage finit, le talon est posé.",
      },
      verifie: verifie('1:29.9', '1:30.8'),
    },
    {
      id: 't1-02', numeroKukkiwon: 2, numerosFftda: [4],
      technique: 'montong-bande-jileugui', position: 'ap-seugui', cote: 'droite', precision: 'un pas en avant', kihap: false,
      foot: 'R', turn: false, repere: { x: -0.80, z: 0.35 },
      rythme: { pas: 0.58, frappe: 0.28, tenue: 0.80 },
      trajet: { dep: 0.5, pose: 1.6, piv: 1, detour: [0, 0.04], appui: [1, 2] },
      prep: { LH: RELACHE_L, RH: HIP_R, buste: 25 },
      to: { L: { x: -0.243, z: 0.047, a: -120 }, R: { x: -0.743, z: 0.147, a: -90 }, shift: 0, h: 0.878, th: -90, gaze: -90, buste: -25, LH: HIP_L, RH: PUNCH_R },
      txt: {
        B: "<b>Le pied droit avance d'un pas</b>, doucement, genoux souples, en passant près du pied gauche. Pendant le pas, <b>le bras gauche se relâche et remonte devant toi, à hauteur du plexus</b>. Le poing droit attend à la hanche.",
        C: "<b>Le pied droit se pose, plante d'abord : le poing droit part de la hanche</b>, tout droit, en frôlant la ceinture, et tourne paume vers le bas juste à l'arrivée, à hauteur du plexus. En même temps, le bras gauche revient à la hanche en frôlant la taille.",
        H: "<b>Ap Seugui</b>, pied droit devant. Le poing qui frappe est du même côté que le pied avant : c'est le « Bandé » de Montong Bandé Jileugui. L'épaule du bras qui revient ne part pas en arrière.",
      },
      verifie: verifie('1:31.3', '1:32.4'),
    },
    {
      id: 't1-03', numeroKukkiwon: 3, numerosFftda: [5],
      technique: 'ale-maki', position: 'ap-seugui', cote: 'droite', precision: 'demi-tour', kihap: false,
      foot: 'R', turn: true, repere: { x: 0.13, z: 0.30 },
      rythme: { pas: 0.75, frappe: 0.26, tenue: 0.60 },
      trajet: { dep: 0.42, pose: 0.95, piv: 0.54, detour: [0.12, 0.34], appui: [0.85, 1.85], talon: 0.02 },
      prep: { LH: mir(REACH_R_FOR_L), RH: mir(PREP_LOW_L), buste: -45, coudeBas: 2.6 }, arc: { LH: mir(ARC_SOUTIEN_BAS_R), RH: ARC_R },
      to: { L: { x: -0.498, z: -0.1, a: 60 }, R: { x: 0.002, z: -0.2, a: 90 }, shift: 0, h: 0.878, th: 90, gaze: 90, buste: -25, LH: HIP_L, RH: mir(LOW_L) },
      txt: {
        B: "<b>Le poids passe sur la plante du pied gauche, la tête et les bras partent ensemble derrière toi.</b> Le pied droit repart vers l'arrière et passe de l'autre côté : tu fais demi-tour vers la droite. Pendant le pivot, le poing droit monte à l'épaule gauche, le bras gauche se tend vers le bas.",
        C: "<b>Le pied droit se pose : le bras droit balaie vers le bas en arc</b>, jusqu'à deux poings de distance de la cuisse droite, coude presque tendu. Le poing gauche revient à la hanche.",
        H: "Le mouvement 1 en miroir, tourné vers l'autre bout de la ligne.",
      },
      verifie: verifie('1:33.0', '1:34.0'),
    },
    {
      id: 't1-04', numeroKukkiwon: 4, numerosFftda: [6],
      technique: 'montong-bande-jileugui', position: 'ap-seugui', cote: 'gauche', precision: 'un pas en avant', kihap: false,
      foot: 'L', turn: false, repere: { x: 0.52, z: 0.30 },
      rythme: { pas: 0.55, frappe: 0.28, tenue: 0.85 },
      trajet: { dep: 0.3, pose: 1.35, piv: 1, detour: [0, 0.04], appui: [1, 2] },
      prep: { LH: HIP_L, RH: mir(RELACHE_L), buste: -25 },
      to: { L: { x: 0.522, z: -0.027, a: 90 }, R: { x: 0.022, z: -0.127, a: 120 }, shift: 0, h: 0.878, th: 90, gaze: 90, buste: 25, LH: mir(PUNCH_R), RH: HIP_R },
      txt: {
        B: "<b>Le pied gauche avance d'un pas</b>, doucement, genoux souples. Pendant le pas, <b>le bras droit se relâche et remonte devant toi, à hauteur du plexus</b>. Le poing gauche attend à la hanche.",
        C: "<b>Le pied gauche se pose : le poing gauche part</b> de la hanche, tout droit, et le bras droit revient à la hanche en même temps.",
        H: "Le mouvement 2 en miroir. Tu es au bout droit de la première ligne.",
      },
      verifie: verifie('1:34.3', '1:35.4'),
    },
    {
      id: 't1-05', numeroKukkiwon: 5, numerosFftda: [7],
      technique: 'ale-maki', position: 'ap-koubi-seugui', cote: 'gauche', precision: "quart de tour, face à l'avant", kihap: false,
      foot: 'L', turn: true, repere: { x: -0.58, z: 0.60 },
      rythme: { pas: 0.75, frappe: 0.27, tenue: 0.30 },
      trajet: { dep: 0.4, pose: 1.3, piv: 0.7, detour: [-0.17, -0.12], appui: [1.1, 1.7], talon: 0.01 },
      prep: { LH: PREP_LOW_L, RH: REACH_R_FOR_L, buste: 45, coudeBas: 2.6 }, arc: { LH: ARC_L, RH: ARC_SOUTIEN_BAS_R },
      to: { L: KUBI_FEET.L, R: KUBI_FEET.R, shift: 0.1, h: 0.70, th: 0, gaze: 0, buste: 25, LH: LOW_L_KUBI, RH: HIP_R },
      txt: {
        B: "<b>La tête et les bras partent ensemble vers l'avant de la salle.</b> Le pied gauche part loin devant, vers le centre : c'est une position longue. Pendant le trajet, le poing gauche monte à l'épaule droite, le bras droit se tend vers le bas.",
        C: "<b>Le pied gauche se pose, genou plié : le bras gauche balaie vers le bas en arc</b>, le poing droit revient à la hanche. À la fin, le talon du pied droit, derrière, est bien posé.",
        H: "<b>Ap Koubi Seugui</b> : un pas et demi de long, une largeur d'épaule de côté, le genou avant cache les orteils, jambe arrière tendue, pied arrière ouvert d'environ 30°.",
      },
      verifie: verifie('1:36.3', '1:37.2'),
    },
    {
      id: 't1-06', numeroKukkiwon: 6, numerosFftda: [8],
      technique: 'montong-baro-jileugui', position: 'ap-koubi-seugui', cote: 'droite', precision: 'pieds fixes', kihap: false,
      foot: null, turn: false,
      rythme: { pas: 0.20, frappe: 0.25, tenue: 0.60 },
      prep: { LH: RELACHE_L, RH: HIP_R, buste: 25 },
      to: { L: KUBI_FEET.L, R: KUBI_FEET.R, shift: 0.1, h: 0.70, th: 0, gaze: 0, buste: -25, LH: HIP_L, RH: PUNCH_R },
      txt: {
        B: "<b>Les pieds ne bougent pas. Le bras gauche quitte le blocage bas et monte au centre</b>, relâché, à hauteur du plexus. Le poing droit attend à la hanche.",
        C: "<b>Le poing droit part de la hanche</b>, tout droit, pendant que le bras gauche revient à la hanche.",
        H: "Ici le poing qui frappe est du côté opposé au pied avant : c'est le « Baro » de Montong Baro Jileugui. Fin de la première partie.",
      },
      verifie: verifie('1:37.7', '1:38.0'),
    },
    {
      id: 't1-07', numeroKukkiwon: 7, numerosFftda: [9],
      technique: 'montong-an-maki', nom: 'Montong An Maki', position: 'ap-seugui', cote: 'gauche', precision: 'quart de tour à droite', kihap: false,
      foot: 'R', turn: true, repere: { x: 0.18, z: 0.85 },
      rythme: { pas: 0.72, frappe: 0.27, tenue: 0.65 },
      trajet: { dep: 0.2, pose: 0.75, piv: 0.25, appui: [1.35, 2], talon: 0.01, deroule: [50, 1] },
      prep: { LH: AN_PREP_L, RH: AN_TENDU_R, buste: -55 }, arc: { LH: ARC_AN_L, prep: { LH: PREP_DETOUR_AN_L } },
      to: { L: { x: -0.431, z: 0.646, a: 60 }, R: { x: 0.069, z: 0.546, a: 90 }, shift: 0, h: 0.878, th: 90, gaze: 90, buste: 25, LH: AN_L, RH: HIP_R },
      txt: {
        B: "<b>Tu pousses sur le pied droit et passes ton poids à gauche ; la tête et les bras se tournent d'un même élan vers la droite.</b> Le pied droit quitte l'arrière et vient se placer à droite du pied gauche, à un pas. Pendant ce pas, le poing gauche s'arme en arrière, un poing au-dessus de l'épaule, et le bras droit s'avance devant toi, au niveau du plexus.",
        C: "<b>Le pied droit se pose et l'avant-bras gauche balaie de l'extérieur vers le centre</b> : le poing s'arrête sur la ligne du milieu, poignet au niveau du plexus, coude rentré près du corps. Le poing droit revient à la hanche, au ras de la taille.",
        H: "<b>Montong An Maki</b> : le même blocage que Montong Maki, mais avec le bras du côté de la jambe arrière. <b>Ap Seugui</b>, pied droit devant : c'est donc le bras gauche qui bloque. Garde le coude près du corps, la force vient du buste qui tourne.",
      },
      verifie: verifie('1:38.7', '1:39.6', '2026-10-24'),
    },
    {
      id: 't1-08', numeroKukkiwon: 8, numerosFftda: [10],
      technique: 'montong-baro-jileugui', position: 'ap-seugui', cote: 'droite', precision: 'un pas en avant', kihap: false,
      foot: 'L', turn: false, repere: { x: 0.66, z: 0.95 },
      rythme: { pas: 0.50, frappe: 0.28, tenue: 0.70 },
      trajet: { dep: 0.12, pose: 1, piv: 1, detour: [0, 0.04], appui: [1, 2] },
      prep: { LH: RELACHE_L, RH: HIP_R, buste: 25 },
      to: { L: { x: 0.589, z: 0.72, a: 90 }, R: { x: 0.089, z: 0.62, a: 120 }, shift: 0, h: 0.878, th: 90, gaze: 90, buste: -25, LH: HIP_L, RH: PUNCH_R },
      txt: {
        B: "<b>Le pied gauche avance d'un pas</b>, doucement. Pendant le pas, <b>le bras gauche se relâche et descend devant toi, à hauteur du plexus</b>. Le poing droit attend à la hanche.",
        C: "<b>Le pied gauche se pose : le poing droit part</b> de la hanche, tout droit, et le bras gauche revient à la hanche en même temps.",
        H: "Pied gauche devant, poing droit qui frappe : côtés opposés, c'est un « Baro ». Relâche le bras qui vient de bloquer, ne le crispe pas.",
      },
      verifie: verifie('1:39.9', '1:41.0', '2026-10-24'),
    },
    {
      id: 't1-09', numeroKukkiwon: 9, numerosFftda: [11],
      technique: 'montong-an-maki', nom: 'Montong An Maki', position: 'ap-seugui', cote: 'droite', precision: 'demi-tour', kihap: false,
      foot: 'L', turn: true, repere: { x: -0.16, z: 0.85 },
      rythme: { pas: 0.70, frappe: 0.32, tenue: 0.65 },
      trajet: { dep: 0.1, pose: 0.66, piv: 0.5, detour: [-0.1, 0.3], appui: [0.88, 1.6], talon: 0.02 },
      prep: { LH: mir(AN_TENDU_R), RH: mir(AN_PREP_L), buste: 55 }, arc: { RH: mir(ARC_AN_DEMI_TOUR_L), prep: { RH: mir(PREP_DETOUR_AN_DEMI_TOUR_L) } },
      to: { L: { x: -0.156, z: 0.373, a: -90 }, R: { x: 0.344, z: 0.473, a: -60 }, shift: 0, h: 0.878, th: -90, gaze: -90, buste: -25, LH: HIP_L, RH: mir(AN_L) },
      txt: {
        B: "<b>Tu passes ton poids sur la plante du pied droit ; la tête et les bras se retournent ensemble vers l'arrière.</b> Le pied gauche fait le tour : demi-tour vers la gauche. Tant que tu pivotes, le bras gauche s'allonge vers ta nouvelle direction et le poing droit s'arme à hauteur de la tête.",
        C: "<b>Dès que la plante du pied gauche touche le sol, l'avant-bras droit balaie vers le centre.</b> Le poing gauche rentre à la hanche. Quand le blocage finit, le pied est bien posé.",
        H: "La tenue du mouvement 7, bras et jambes échangés, face à l'autre bout de la deuxième ligne.",
      },
      verifie: verifie('1:41.9', '1:42.8', '2026-10-24'),
    },
    {
      id: 't1-10', numeroKukkiwon: 10, numerosFftda: [12],
      technique: 'montong-baro-jileugui', position: 'ap-seugui', cote: 'gauche', precision: 'un pas en avant', kihap: false,
      foot: 'R', turn: false, repere: { x: -0.72, z: 0.88 },
      rythme: { pas: 0.45, frappe: 0.27, tenue: 0.70 },
      trajet: { dep: 0.1, pose: 1.35, piv: 1, detour: [0, 0.04], appui: [1, 2] },
      prep: { LH: HIP_L, RH: mir(RELACHE_L), buste: -25 },
      to: { L: { x: -0.176, z: 0.447, a: -120 }, R: { x: -0.676, z: 0.547, a: -90 }, shift: 0, h: 0.878, th: -90, gaze: -90, buste: 25, LH: mir(PUNCH_R), RH: HIP_R },
      txt: {
        B: "<b>Le pied droit avance d'un pas.</b> Pendant le pas, <b>le bras droit se relâche et descend devant toi, à hauteur du plexus</b>. Le poing gauche attend à la hanche.",
        C: "<b>Le pied droit se pose : le poing gauche part</b> de la hanche, tout droit, et le bras droit revient à la hanche.",
        H: "Le mouvement 8 en miroir. Tu es au bout gauche de la deuxième ligne.",
      },
      verifie: verifie('1:43.1', '1:44.2', '2026-10-24'),
    },
    {
      id: 't1-11', numeroKukkiwon: 11, numerosFftda: [13],
      technique: 'ale-maki', position: 'ap-koubi-seugui', cote: 'droite', precision: "quart de tour, face à l'avant", kihap: false,
      foot: 'R', turn: true, repere: { x: 0.42, z: 1.15 },
      rythme: { pas: 0.85, frappe: 0.23, tenue: 0.40 },
      trajet: { dep: 0.5, pose: 1.25, piv: 0.6, detour: [0.17, -0.12], appui: [1.1, 1.75], talon: 0.01 },
      prep: { LH: mir(REACH_R_FOR_L), RH: mir(PREP_LOW_L), buste: -45, coudeBas: 2.6 }, arc: { LH: mir(ARC_SOUTIEN_BAS_R), RH: ARC_R, prep: { LH: mir(PREP_DETOUR_SOUTIEN_BAS_11_R), RH: mir(PREP_DETOUR_BAS_11_L) } },
      to: { L: { x: -0.23, z: 0.246, a: -30 }, R: { x: 0.15, z: 1.146, a: 0 }, shift: 0.1, h: 0.70, th: 0, gaze: 0, buste: -25, LH: HIP_L, RH: mir(LOW_L_KUBI) },
      txt: {
        B: "<b>La tête et les bras partent ensemble vers l'avant de la salle.</b> Le pied droit part loin devant, vers le centre : c'est une position longue. Pendant le trajet, le poing droit monte à l'épaule gauche, le bras gauche se tend vers le bas, en travers.",
        C: "<b>Le pied droit se pose, genou plié : le bras droit balaie vers le bas en arc</b>, le poing gauche revient à la hanche. À la fin, le talon du pied gauche, derrière, est bien posé.",
        H: "<b>Ap Koubi Seugui</b>, pied droit devant : le mouvement 5 en miroir, une ligne plus loin.",
      },
      verifie: verifie('1:44.8', '1:46.0', '2026-10-24'),
    },
    {
      id: 't1-12', numeroKukkiwon: 12, numerosFftda: [14],
      technique: 'montong-baro-jileugui', position: 'ap-koubi-seugui', cote: 'gauche', precision: 'pieds fixes', kihap: false,
      foot: null, turn: false,
      rythme: { pas: 0.25, frappe: 0.25, tenue: 0.50 },
      prep: { LH: HIP_L, RH: mir(RELACHE_L), buste: -25 },
      to: { L: { x: -0.23, z: 0.246, a: -30 }, R: { x: 0.15, z: 1.146, a: 0 }, shift: 0.1, h: 0.70, th: 0, gaze: 0, buste: 25, LH: mir(PUNCH_R), RH: HIP_R },
      txt: {
        B: "<b>Les pieds ne bougent pas. Le bras droit quitte le blocage bas et monte au centre</b>, relâché, à hauteur du plexus. Le poing gauche attend à la hanche.",
        C: "<b>Le poing gauche part de la hanche</b>, tout droit, pendant que le bras droit revient à la hanche.",
        H: "Pied droit devant, poing gauche : un « Baro ». Fin de la deuxième partie.",
      },
      verifie: verifie('1:46.3', '1:46.7', '2026-10-24'),
    },
    {
      id: 't1-13', numeroKukkiwon: 13, numerosFftda: [15],
      technique: 'eulgoul-maki', position: 'ap-seugui', cote: 'gauche', precision: 'quart de tour à gauche', kihap: false,
      foot: 'L', turn: true, repere: { x: -0.28, z: 1.45 },
      rythme: { pas: 0.50, frappe: 0.24, tenue: 0.75 },
      trajet: { dep: 0.1, pose: 1, piv: 0.7, appui: [1.05, 1.7], talon: 0.01, deroule: [60, 1] },
      prep: { LH: EULGOUL_DESSOUS_L, RH: EULGOUL_DESSUS_R, buste: 45 }, arc: { LH: ARC_EULGOUL_L, RH: ARC_SOUTIEN_HAUT_R, avance: { LH: AVANCE_EULGOUL_L, RH: AVANCE_SOUTIEN_HAUT_R }, coudeBas: 5.2, prep: { LH: PREP_DETOUR_HAUT_L, RH: PREP_DETOUR_SOUTIEN_HAUT_R } },
      to: { L: { x: -0.223, z: 1.119, a: -90 }, R: { x: 0.277, z: 1.219, a: -60 }, shift: 0, h: 0.878, th: -90, gaze: -90, buste: 18, LH: EULGOUL_L, RH: HIP_R },
      txt: {
        B: "<b>La tête et les bras partent ensemble vers la gauche.</b> Le pied gauche quitte l'arrière et vient se placer à gauche du pied droit, à un pas. Pendant le trajet, les bras se croisent devant le plexus, <b>le bras gauche passe sous le bras droit</b>.",
        C: "<b>Le pied gauche se pose : l'avant-bras gauche monte au-dessus du front</b>, incliné, le poing plus haut que le coude, un poing d'espace vers l'avant, entre le front et le poignet. Le poing droit est tiré à la hanche.",
        H: "<b>Ap Seugui</b>, pied gauche devant. Ne monte pas le bras trop haut, et ne laisse pas le coude retomber vers l'arrière.",
      },
      verifie: verifie('1:47.3', '1:48.0', '2026-10-24'),
    },
    {
      id: 't1-14', numeroKukkiwon: 14, numerosFftda: [16, 17],
      technique: 'montong-bande-jileugui', avant: 'ap-tchagui', position: 'ap-seugui', cote: 'droite', precision: 'coup de pied, puis un pas en avant', kihap: false,
      foot: 'R', turn: false, repere: { x: -0.80, z: 1.55 },
      rythme: { pas: 1.20, frappe: 0.22, tenue: 0.85 },
      kick: { arme: TCHAGUI_ARME_R, extension: TCHAGUI_EXTENSION_R, montee: 0.18, pose: 0.35, appui: [0.27, 0.45], bras: { LH: GARDE_TCHAGUI_APPUI_L, RH: GARDE_TCHAGUI_FRAPPE_R }, devant: { LH: DEVANT_VISAGE_L } },
      prep: { LH: RELACHE_L, RH: HIP_R, buste: 25 },
      to: { L: { x: -0.243, z: 1.192, a: -120 }, R: { x: -0.743, z: 1.292, a: -90 }, shift: 0, h: 0.878, th: -90, gaze: -90, buste: -25, LH: HIP_L, RH: PUNCH_R },
      txt: {
        B: "<b>Les deux poings viennent devant la poitrine. Le genou droit monte</b>, la jambe passe au-dessus du genou gauche, <b>puis le pied droit frappe droit devant</b> et revient aussitôt, genou plié. Pendant que la jambe se replie, le bras gauche s'allonge devant toi à hauteur du plexus, relâché ; le poing droit retourne à la hanche.",
        C: "<b>Le pied droit se pose devant, plante d'abord : le poing droit part</b> de la hanche, et le bras gauche revient à la hanche.",
        H: "<b>Ap Seugui</b>, pied droit devant, toujours face à la gauche : on ne tourne pas. Un seul numéro pour deux techniques, la fiche de la FFTDA en compte deux (16 et 17). Le souffle et le geste finissent quand le talon est posé.",
      },
      verifie: verifie('1:48.9', '1:50.3', '2026-10-24'),
    },
    {
      id: 't1-15', numeroKukkiwon: 15, numerosFftda: [18],
      technique: 'eulgoul-maki', position: 'ap-seugui', cote: 'droite', precision: 'demi-tour', kihap: false,
      foot: 'R', turn: true, repere: { x: 0.10, z: 1.45 },
      rythme: { pas: 0.68, frappe: 0.27, tenue: 0.65 },
      trajet: { dep: 0.36, pose: 0.95, piv: 0.54, detour: [0.12, 0.34], appui: [0.85, 1.7], talon: 0.02 },
      prep: { LH: mir(EULGOUL_DESSUS_R), RH: mir(EULGOUL_DESSOUS_L), buste: -45 }, arc: { LH: mir(ARC_SOUTIEN_HAUT_R), RH: mir(ARC_EULGOUL_L), avance: { LH: mir(AVANCE_SOUTIEN_HAUT_R), RH: mir(AVANCE_EULGOUL_L) }, coudeBas: 5.2, prep: { LH: mir(PREP_DETOUR_SOUTIEN_HAUT_R), RH: mir(PREP_DETOUR_HAUT_L) } },
      to: { L: { x: -0.498, z: 1.045, a: 60 }, R: { x: 0.002, z: 0.945, a: 90 }, shift: 0, h: 0.878, th: 90, gaze: 90, buste: -18, LH: HIP_L, RH: mir(EULGOUL_L) },
      txt: {
        B: "<b>Le poids passe sur la plante du pied gauche, la tête et les bras partent ensemble derrière toi.</b> Le pied droit fait le tour : demi-tour vers la droite. Pendant le pivot, les bras se croisent devant le plexus, <b>le bras droit passe sous le bras gauche</b>.",
        C: "<b>Le pied droit se pose : l'avant-bras droit monte au-dessus du front.</b> Le poing gauche est tiré à la hanche.",
        H: "Le mouvement 13 en miroir, tourné vers l'autre bout de la troisième ligne.",
      },
      verifie: verifie('1:51.3', '1:52.2', '2026-10-24'),
    },
    {
      id: 't1-16', numeroKukkiwon: 16, numerosFftda: [19, 20],
      technique: 'montong-bande-jileugui', avant: 'ap-tchagui', position: 'ap-seugui', cote: 'gauche', precision: 'coup de pied, puis un pas en avant', kihap: false,
      foot: 'L', turn: false, repere: { x: 0.56, z: 1.45 },
      rythme: { pas: 1.20, frappe: 0.22, tenue: 0.80 },
      kick: { arme: mir(TCHAGUI_ARME_R), extension: mir(TCHAGUI_EXTENSION_R), montee: 0.18, pose: 0.35, appui: [0.27, 0.45], bras: { LH: mir(GARDE_TCHAGUI_FRAPPE_R), RH: mir(GARDE_TCHAGUI_APPUI_L) }, devant: { RH: mir(DEVANT_VISAGE_L) } },
      prep: { LH: HIP_L, RH: mir(RELACHE_L), buste: -25 },
      to: { L: { x: 0.522, z: 1.119, a: 90 }, R: { x: 0.022, z: 1.019, a: 120 }, shift: 0, h: 0.878, th: 90, gaze: 90, buste: 25, LH: mir(PUNCH_R), RH: HIP_R },
      txt: {
        B: "<b>Les deux poings viennent devant la poitrine. Le genou gauche monte, puis le pied gauche frappe droit devant</b> et revient, genou plié. Pendant que la jambe se replie, le bras droit s'allonge devant toi à hauteur du plexus, relâché ; le poing gauche retourne à la hanche.",
        C: "<b>Le pied gauche se pose devant : le poing gauche part</b>, et le bras droit revient à la hanche.",
        H: "Le mouvement 14 en miroir. Tu es au bout droit de la troisième ligne.",
      },
      verifie: verifie('1:52.8', '1:54.2', '2026-10-24'),
    },
    {
      id: 't1-17', numeroKukkiwon: 17, numerosFftda: [21],
      technique: 'ale-maki', position: 'ap-koubi-seugui', cote: 'gauche', precision: 'quart de tour, vers le départ', kihap: false,
      foot: 'L', turn: true, repere: { x: 0.86, z: 0.10 },
      rythme: { pas: 0.78, frappe: 0.20, tenue: 0.65 },
      trajet: { dep: 0.3, pose: 1, piv: 1, appui: [0.6, 2], talon: 0.02 },
      prep: { LH: PREP_LOW_L, RH: REACH_R_FOR_L, buste: 45, coudeBas: 2.6 }, arc: { LH: ARC_L, RH: ARC_SOUTIEN_BAS_17_R, prep: { RH: PREP_DETOUR_SOUTIEN_BAS_17_R } },
      // th 180 et le pied droit à 210 : jamais -180 ni -150, l'interpolation tournerait dans le mauvais sens
      to: { L: { x: 0.603, z: 0.173, a: 180 }, R: { x: 0.223, z: 1.073, a: 210 }, shift: 0.1, h: 0.70, th: 180, gaze: 180, buste: 25, LH: LOW_L_KUBI, RH: HIP_R },
      txt: {
        B: "<b>Le poids passe sur le pied droit, la tête et les bras partent ensemble vers le point de départ.</b> Tu tournes d'un quart de tour à droite, dos à l'avant de la salle, et le pied gauche part loin devant toi, en restant à gauche du pied droit. Pendant le trajet, le poing gauche monte à l'épaule droite, le bras droit se tend vers le bas.",
        C: "<b>Le pied gauche se pose, genou plié : le bras gauche balaie vers le bas en arc</b>, le poing droit revient à la hanche.",
        H: "<b>Ap Koubi Seugui</b>, pied gauche devant, tourné vers le départ. Le dernier blocage.",
      },
      verifie: verifie('1:54.9', '1:56.0', '2026-10-24'),
    },
    {
      id: 't1-18', numeroKukkiwon: 18, numerosFftda: [22],
      technique: 'montong-bande-jileugui', position: 'ap-koubi-seugui', cote: 'droite', precision: 'un pas en avant, kihap', kihap: true,
      foot: 'R', turn: false, repere: { x: 0.42, z: -0.75 },
      rythme: { pas: 0.50, frappe: 0.27, tenue: 2.40 },
      trajet: { dep: 0.2, pose: 1.6, piv: 1, appui: [0.85, 2], talon: 0.01, deroule: [75, 1], bassin: { hausse: 0.08, retard: 0.10, haut: 0.6 } },
      prep: { LH: RELACHE_L, RH: HIP_R, buste: 25 },
      to: { L: { x: 0.529, z: 0.153, a: 150 }, R: { x: 0.149, z: -0.747, a: 180 }, shift: 0.1, h: 0.70, th: 180, gaze: 180, buste: -25, LH: HIP_L, RH: PUNCH_R },
      txt: {
        B: "<b>Le pied droit avance, toujours en position longue.</b> Reste bas, genou d'appui plié : ton corps remonte à peine en passant, puis revient à la même hauteur. Le bras gauche se relâche et monte devant toi, le poing droit attend à la hanche.",
        C: "<b>Le pied droit se pose : le poing droit part, et tu cries Kihap</b> au moment exact de la frappe. Le bras gauche revient à la hanche.",
        H: "<b>Ap Koubi Seugui</b>, pied droit devant, poing droit : un « Bandé ». C'est le seul cri du poomsae.",
      },
      verifie: verifie('1:56.2', '1:57.4', '2026-10-24'),
    },
  ],
  // Le retour Baro : pas un mouvement numéroté, le dernier segment de la chronologie (3e paramètre de construireSegments).
  arrivee: {
    id: 't1-baro', foot: 'L', turn: true,
    rythme: { pas: 0.70, frappe: 0.20, tenue: 1.00 },
    trajet: { dep: 0.2, pose: 0.9, piv: 0.85, detour: [-0.12, 0.05], appui: [0.5, 2], talon: 0.03, deroule: [50, 0.85] },
    prep: { LH: JUN_L, RH: JUN_R },
    to: { L: { x: -0.151, z: -1.041, a: 0 }, R: { x: 0.149, z: -1.041, a: 0 }, shift: 0, h: 0.912, th: 0, gaze: 0, LH: JUN_L, RH: JUN_R },
    txt: {
      B: "<b>Le poids passe sur le pied droit. Le pied gauche fait le tour par derrière</b> : demi-tour vers la gauche, face à l'avant de la salle.",
      C: "<b>Le pied gauche se pose à une longueur de pied du droit</b> : Jounbi Seugui, poings fermés sous la ceinture.",
      H: "<b>Baro</b> : tu es revenu en position de départ. Le poomsae est fini quand tu es immobile.",
    },
    verifie: verifie('2:00.0', '2:00.8', '2026-10-24'),
  },
};
