// Kihapp, animation/poses.js (lots K12 puis K14)
// Les constantes de poings et de pieds de la page du 14/10, recopiées telles
// quelles (valeurs, noms, ordre des calculs), plus RELACHE_L ajoutée au lot K14
// pour le bras qui a bloqué et remonte devant le plexus pendant le pas. Le 23/12,
// les fins de blocage et l'extension du coup de pied ont été corrigées contre les
// règles écrites (juge géométrique, essai-3d/mesures.js), puis les tenues mesurées
// sur la vidéo du Kukkiwon (M0, comparaison-video_il-jang du 23/12) : le club fait
// foi pour ce qu'il écrit.

// Miroir gauche/droite : x change de signe.
export const mir = (v) => [-v[0], v[1], v[2]];

/* Positions des poings, dans le repère du corps : x vers la droite, y vers le haut depuis le bassin, z vers l'avant (mètres). */
export const HIP_L = [-0.17, 0.14, -0.03], HIP_R = mir(HIP_L); // juste au-dessus de la ceinture
// Poings entiers sous la ceinture (vidéo 199 à 205 s), un poing de jour entre eux : à 0,095, il en restait 1,3 cm (v22).
export const JUN_L = [-0.12, 0.0, 0.18], JUN_R = mir(JUN_L);
export const PREP_LOW_L = [0.17, 0.53, 0.03]; // poing gauche à l'épaule droite, hauteur de l'oreille
export const REACH_R_FOR_L = [-0.07, 0.10, 0.33]; // bras droit en travers devant, poing à la ceinture (film)
// Coude presque tendu, poing à deux poings au-dessus de la cuisse (WTF p. 16 et le texte du mouvement 1, pas l'athlète
// de la vidéo, qui est plus haut). En position longue la cuisse avant est presque à l'horizontale : le poing va plus loin
// devant et un peu plus haut.
export const LOW_L = [-0.13, -0.03, 0.32];
export const LOW_L_KUBI = [-0.13, 0.08, 0.49];
export const PUNCH_R = [0.0, 0.34, 0.617]; // bras tendu vers le plexus, épaule en avant (buste) ; le centre du poing, pas le poignet
// Les deux autres hauteurs du coup de poing (Lexique, v22), valeurs jugées de l'atelier (essai-3d/techniques/techniques.js).
export const EULGOUL_POING_R = [0, 0.63, 0.627]; // à hauteur de la bouche de notre personnage
export const ALE_POING_R = [0, 0.03, 0.389]; // au bas-ventre, sous la ceinture
// Bras qui a bloqué, relâché devant le plexus pendant le pas (Kukkiwon, R-poing ; FFTDA :
// « l'autre bras semi fléchi au niveau du plexus, le bras est relâché, paume face au sol »).
// Moins loin que le coup de poing (PUNCH_R), du côté du bras, à peu près à sa hauteur. Son miroir : mir(RELACHE_L).
export const RELACHE_L = [-0.06, 0.30, 0.58];

/* Les détours du poing entre deux poses, ajoutés en cloche (nuls au départ et à l'arrivée) : « prep » pendant le pas, les
   autres pendant la frappe. Valeurs pour le bras gauche qui bloque, miroir à droite. Trouvées par essais sur le corps 3D
   (essai-3d/traversees_test.js : ni bras dans le buste, ni avant-bras l'un dans l'autre), aucune source ne les donne. */
export const ARC_L = [-0.05, 0.17, 0.18], ARC_R = mir(ARC_L); // le blocage bas descend en arc (Kukkiwon), par-dessus l'autre bras
export const ARC_SOUTIEN_BAS_R = [0.01, 0.03, -0.02]; // le bras de soutien, qui rentre à la hanche (1, 3, 5 et 11)
// Le 11 pendant son pas, et le bras de soutien du 17 (de face à la fin du pas) : des détours à eux. Le poing gauche du 17 suit ARC_L, comme au 5.
export const PREP_DETOUR_BAS_11_L = [0.01, 0.0, 0.21], PREP_DETOUR_SOUTIEN_BAS_11_R = [0.04, -0.01, -0.05];
export const ARC_SOUTIEN_BAS_17_R = [0.14, 0.07, 0.02], PREP_DETOUR_SOUTIEN_BAS_17_R = [0.09, 0.03, 0.03];
export const PREP_DETOUR_AN_L = [-0.08, 0.0, 0.05];
// Le 9 refait le geste du 7 en demi-tour : ses détours sont les siens. Pendant le pas, le poing passe au large de
// l'épaule, sans quoi le coude bascule d'une image à l'autre. Pendant la frappe aussi il balaie par le large : plus près,
// le coude reculait, se pliait à 15 degrés puis fouettait (30,6 cm en une image). Valeur trouvée par balayage ; depuis que
// l'armé est plus dehors, réglée pour que le milieu du trajet, donc la frappe, reste au même endroit.
export const ARC_AN_DEMI_TOUR_L = [-0.22, -0.11, 0.025], PREP_DETOUR_AN_DEMI_TOUR_L = [-0.12, 0.18, 0.12];
export const ARC_EULGOUL_L = [-0.029, -0.192, 0.12]; // le blocage haut monte devant l'autre avant-bras ; suit EULGOUL_L, pour que le début du trajet reste le même
// Le bras qui bloque passe devant l'autre avant de monter (écran 5:53, avant-bras à plat devant la poitrine), et le poing
// de soutien se dégage de l'épaule d'en face avant de descendre à la hanche : un second détour, qui agit dès le début de
// la frappe. Sans lui, chaque poing traversait la manche de l'autre bras jusqu'aux deux tiers de la frappe.
export const AVANCE_EULGOUL_L = [-0.012, -0.005, 0.154], AVANCE_SOUTIEN_HAUT_R = [0.045, 0.03, 0.152];
export const ARC_SOUTIEN_HAUT_R = [-0.04, 0.02, -0.02];
export const PREP_DETOUR_HAUT_L = [-0.07, 0.0, -0.03], PREP_DETOUR_SOUTIEN_HAUT_R = [-0.04, 0.14, 0.25];

/* Pieds dans la salle : x vers la droite, z vers l'avant (le jury). a = direction des orteils, 0 = vers l'avant, -90 = vers la gauche. */
export const P0 = { L: { x: -0.15, z: 0, a: 0 }, R: { x: 0.15, z: 0, a: 0 }, shift: 0, h: 0.912, th: 0, gaze: 0, LH: JUN_L, RH: JUN_R };
export const KUBI_FEET = { L: { x: -0.304, z: 0.572, a: 0 }, R: { x: 0.076, z: -0.328, a: 30 } };

/* Lot K15 : les poses des mouvements 7 à 18 (blocage intérieur, blocage haut, coup de pied de face).
   Fichier de données : context/import/taekwondo/2026-10-24_contenu-K15-K16_mouvements-7-a-18.md, §2. */

// Montong An Maki (blocage intérieur), Kukkiwon 5:03 à 5:43.
// Préparation : le poing qui va bloquer part en arrière de son côté, environ un poing au-dessus de l'épaule
// (écran 5:25 « a fist's length above the shoulder »), coude écarté. Vu de face, il est dehors et visible, à 0,30 à 0,34 m
// de l'axe (Kukkiwon 5:25 à 5:28, Taegeuk 4 11:50 et 11:52) : à 0,16 m, il disparaissait derrière la tête.
export const AN_PREP_L = [-0.32, 0.68, -0.33];
// L'autre bras, tendu devant, légèrement fléchi, à hauteur du plexus (écran 5:21).
export const AN_TENDU_R = [0.06, 0.31, 0.68];
// Fin : avant-bras devant, poing sur l'axe central, poignet extérieur au niveau du plexus,
// coude ramené vers le corps (écrans 5:09, 5:17, 5:33).
export const AN_L = [-0.02, 0.45, 0.50];
// Le poing balaie de l'extérieur vers le centre, en avançant : arc ajouté pendant la phase C.
export const ARC_AN_L = [-0.12, -0.10, 0.02];

// Eulgoul Maki (blocage haut), Kukkiwon 5:44 à 6:15 et 12:22 à 13:00.
// Préparation : bras croisés devant le plexus, le bras qui bloque passe DESSOUS
// (écran 12:24 « crossing your defending arm from under your supporting arm »).
export const EULGOUL_DESSOUS_L = [0.12, 0.24, 0.12];
export const EULGOUL_DESSUS_R = [-0.13, 0.46, 0.22];
// Fin : avant-bras incliné, poing plus haut que le coude, un poing d'espace entre le dos du poignet et le front, compté vers
// l'avant (écrans 6:02 à 6:06 et 12:49 à 12:56, de profil : environ 4 cm à 1,5 près, et un jour net jusqu'à la mèche). Le poignet est sur l'axe.
// Jusqu'à la v24, ce poing était compté vers le haut : la main touchait les cheveux. Gardé par corrections/blocage-haut_test.js.
export const EULGOUL_L = [0.045, 0.86, 0.185];

// Ap Tchagui (coup de pied de face) : les deux poings devant la poitrine pendant le coup de pied
// (vu 1:49.1 à 1:49.6 ; FFTDA : « les bras se positionnent naturellement devant la poitrine »).
export const POITRINE_L = [-0.07, 0.40, 0.18];
// Son miroir : mir(POITRINE_L), comme pour toutes les poses ci-dessus.
// La garde des 14 et 16, un poing devant l'autre (Kukkiwon, 6:30 de côté : le poing du côté qui frappe est environ 4 cm plus loin et
// 5 plus bas ; 6:45 de face : deux poings distincts devant le sternum). À la même place, écartés de 14 cm d'axe en axe, les deux
// mains entraient l'une dans l'autre pendant tout le coup de pied. Valeurs du 14 (pied droit) ; le 16 est le miroir.
export const GARDE_TCHAGUI_APPUI_L = [-0.10, 0.42, 0.17], GARDE_TCHAGUI_FRAPPE_R = [0.10, 0.38, 0.22];
// Le poing qui descend du blocage haut à la garde passe 8 cm devant ce trajet : il coupait le front, le nez et la mèche.
export const DEVANT_VISAGE_L = [0, 0, 0.08];

// Le coup de pied : deux positions de la cheville du pied qui frappe, dans le repère du corps,
// depuis le bassin (y négatif = sous le bassin), pour le pied droit ; le gauche est le miroir en x.
// Armé : genou monté devant, cuisse à peu près horizontale, la jambe part au-dessus du genou
// de la jambe d'appui (écran 6:24). Cheville à 0,545 m du sol pour un bassin à 0,915 m.
export const TCHAGUI_ARME_R = [0.09, -0.37, 0.33];
// Extension : jambe tendue vers l'avant (WTF p. 33), cheville à hauteur de poitrine (1,215 m).
// La vidéo monte plus haut (au-dessus de la tête à 1:49.4) ; c'est un schéma, la hauteur du coup
// de pied n'est pas une règle du Taegueug.
export const TCHAGUI_EXTENSION_R = [0.05, 0.30, 0.78];

/* Lot I1 (lexique en images) : les bras des deux positions qui ne viennent pas d'Il Jang. Ils ne sortent pas de la grille du club,
   qui ne décrit que les pieds : l'écran le dit (« à faire valider par ton professeur »). Même repère que les poings ci-dessus. */
// Tchaliot Seugui : les poings fermés le long des cuisses, bras presque tendus (l'épaule est à 0,19 m de l'axe, à 0,5 m au-dessus du bassin).
// À 0,21 de l'axe, la main entrait dans la veste du personnage (v22).
export const COTE_L = [-0.28, -0.08, 0.03];
export const COTE_R = mir(COTE_L);
// Kyorugui Jounbi Seugui : la garde (Kukkiwon, glossaire p. 26, 겨루기준비). Bras avant (le gauche) plié à 90° environ, à hauteur d'épaule ;
// poing arrière à un poing devant le plexus. Mesuré : coude 91° ; à 0,1 poing de l'épaule, à 0,2 du plexus. De gauche à droite, aucune source :
// face au partenaire, le poing avant est resté à sa place d'avant.
export const GARDE_L = [-0.18, 0.49, 0.42];
export const GARDE_R = [0.03, 0.32, 0.28];
