// Kihapp, service worker (lot K10)
// ==================================
// Kihapp n'a aucune donnée serveur : tout ce qu'il sert ne change qu'avec une
// version. D'où un CACHE D'ABORD (le réseau n'est qu'un repli), à l'inverse de
// Stovo qui lit un stock vivant. Conséquence : un fichier modifié sans nouveau
// CACHE_NAME resterait figé sur les téléphones pour toujours. L'outil de dépôt
// (outils/deposer-kihapp.mjs) refuse donc un dépôt sans nouvelle version.
//
// L'adresse corentintrv.github.io est PARTAGÉE avec la copie GitHub Pages de
// Stovo : même Cache Storage, même localStorage. Ce fichier n'efface donc que
// les caches « kihapp-vN » et n'intercepte que ce qui est sous sa portée.
//
// Mise à jour : jamais de skipWaiting automatique. Une nouvelle version attend ;
// app.js affiche « Nouvelle version prête », et c'est le toucher de l'élève qui
// envoie le message SKIP_WAITING (patron du lot A6 de Stovo). Sans ce geste, une
// PWA iPhone rarement fermée garderait l'ancienne version des semaines.

// 23/10/2026 : première version, coquille sans audio.
// 26/10/2026 : v2, dépôt intermédiaire avant la refonte (mouvements 7 à 18, Baro, exercices de gestes).
// 27/10/2026 : v3, la refonte façon Duolingo (Ti, leçon et fin, onglets, accueil, écrans de service, poomsae).
// 27/10/2026 : v4, fond bleu piscine en clair, textes plus noirs, plus gros et plus gras (choix N1).
// 27/10/2026 : v5, le guide d'unité (feuille Pour retenir, Phrases clés, Au dojang, bouton « Guide » de la bannière).
// 28/10/2026 : v6, les erreurs notées par le jury (contenu/erreurs.js, quatre sources neuves, bloc « Ce que le jury regarde » du guide Taegueug).
// 16/12/2026 : v8, l'onglet Réviser (Passage ceinture jaune, Lexique, Lexique en images, Sources et doutes) ; Moi ne garde que les réglages.
// 16/12/2026 : v9, le Lexique et le Lexique en images en menus déroulants ; le code du guide ouvert au premier toucher (mort depuis la v7) retiré.
// 16/12/2026 : v10, l'onglet Défis (Chrono 60 secondes et Sans-faute, records et médailles, moteur/defi.js) ; l'état passe au schéma 2.
// 16/12/2026 : v11, le Défi du jour, le partage d'un score et d'un lien qui rejoue la même série (moteur/defi_lien.js) ; « Sur quoi ? » passe au-dessus des cartes.
// 16/12/2026 : v12, l'examen blanc de lexique (deux départs, « Sur ce que j'ai vu » et « Comme le jour J », notation sur 10) ; l'état passe au schéma 3.
// 16/12/2026 : v13, les leçons à voix haute à partir de la boîte 3 (« Voir la réponse », puis « Je savais », « J'ai hésité », « Je ne savais pas »), le réglage « Tout ouvrir », la leçon qui n'écrase plus un examen blanc.
// 17/12/2026 : v15, la case « Redire n mots à voix haute » de la mission du jour (janvier), l'examen blanc de la mission rendu à son intervalle de trois jours.
// 22/12/2026 : v16, Tchaliot Seugui en V de 45° entre les deux pieds (lexique en images), sans la mention « bras à faire valider ».
// 23/12/2026 : v17, une unité ouverte ne se referme plus et Ti ne recule plus, un mot raté revient une fois en fin de leçon, code de sauvegarde vérifié avant d'écrire, genou du bâton remis dans le bon sens.
// 23/12/2026 : v18, le poomsae au rythme et avec les gestes du film (tenues corrigées) ; un second toucher trop rapide ne saute plus la première question ni la correction.
// 24/12/2026 : v19, le personnage dans la grande scène de Poomsae (sol et caméra immobiles, trois vitesses, repli sur les bâtons), la frappe du mouvement 9 corrigée.
// 24/12/2026 : v20, la dictée debout (trois niveaux, claquement, écran allumé) ; un son trop lent n'arrête plus l'installation ; une version n'efface plus le cache de la suivante.
// 24/12/2026 : données du personnage kihapp-corps-2 (pied, pantalon, ceinture et pouce neufs). Un numéro kihapp-corps-N ne se réutilise jamais, même après un retour arrière.
// 24/12/2026 : v21, Il Jang corrigé (pied d'appui, talons, bras, mains, vue de côté aux 17 et 18), les mots coréens dits par une voix de synthèse (cache à part, kihapp-sons-1).
// 25/12/2026 : v22, trois techniques de plus au Lexique en images, l'élève en dobok dans les images fixes (cache à part, kihapp-images-1), Bandal, Nelyeu et Mireu en deux images.
// 25/12/2026 : v23, l'élève bouge à la place des bâtons (leçons, Lexique en images, petites images de Poomsae et leurs flèches), gestes des 14, 16 et 18, Tchaliot et Montong Maki repris (images neuves : kihapp-images-2).
// 25/12/2026 : images fixes kihapp-images-2 (mains des 14 et 16 et d'Ap Tchagui). Un numéro kihapp-images-N ne se réutilise jamais, même après un retour arrière.
// 26/12/2026 : v25, Poomsae allégé et vu en entier téléphone couché, Réviser et Lexique en images en carrés (huit images neuves, même cache kihapp-images-3), « Ratés, à revoir » à part de « Reconnus », la fin de leçon dit ce qu'il reste à faire pour le passage.
const CACHE_NAME = 'kihapp-v25';

// ---- DEBUT bloc pur ----
// Pas d'accès à self ici : sw_test.js extrait ce bloc du texte de ce fichier et
// l'exécute. Un service worker n'est pas importable, on teste donc le code réel.

// La coquille : TOUS les fichiers de app/, écrits à la main, hors *_test.js, hors
// sw.js, hors les sons .mp3 (leur cache, voir CACHE_SONS), hors les images de l'élève (CACHE_IMAGES),
// hors les données du personnage (FICHIERS_CORPS) et hors fichiers cachés. La liste des sons, audio/liste.json, y est :
// elle s'installe avec le code, ou la version ne s'installe pas.
// sw_test.js compare cette liste au disque : un module oublié casse le test.
const FICHIERS_COQUILLE = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './polices/nunito-latin-wght-normal.woff2',
  './polices/OFL.txt',
  './bustes/buste-concentre.webp',
  './bustes/buste-sourire.webp',
  './audio/liste.json',
  './animation/carte.js',
  './animation/chronologie.js',
  './animation/geometrie.js',
  './animation/poses.js',
  './animation/rendu.js',
  './animation/techniques.js',
  './contenu/elements.js',
  './contenu/erreurs.js',
  './contenu/guides.js',
  './contenu/il_jang_courts.js',
  './contenu/images.js',
  './contenu/parcours.js',
  './contenu/sources.js',
  './contenu/taegeuk_il_jang.js',
  './contenu/techniques.js',
  './contenu/vocabulaire.js',
  './ecrans/accueil.js',
  './ecrans/defi_fin.js',
  './ecrans/defi_jeu.js',
  './ecrans/defis.js',
  './ecrans/dictee.js',
  './ecrans/ecouter.js',
  './ecrans/ecran_allume.js',
  './ecrans/examen.js',
  './ecrans/examen_blanc.js',
  './ecrans/figure.js',
  './ecrans/fin_lecon.js',
  './ecrans/gestes.js',
  './ecrans/guide.js',
  './ecrans/images.js',
  './ecrans/lecon.js',
  './ecrans/lexique.js',
  './ecrans/moi.js',
  './ecrans/poomsae.js',
  './ecrans/poomsae_volets.js',
  './ecrans/pret.js',
  './ecrans/reglages.js',
  './ecrans/reviser.js',
  './ecrans/session.js',
  './ecrans/sources.js',
  './ecrans/ti.js',
  './moteur/aleatoire.js',
  './moteur/claquement.js',
  './moteur/dates.js',
  './moteur/defi.js',
  './moteur/defi_lien.js',
  './moteur/dictee_lecteur.js',
  './moteur/dictee_plan.js',
  './moteur/dictee_seance.js',
  './moteur/duree.js',
  './moteur/examen_blanc.js',
  './moteur/exercices.js',
  './moteur/figure.js',
  './moteur/fusion_lecon.js',
  './moteur/lecon_composer.js',
  './moteur/leitner.js',
  './moteur/mission.js',
  './moteur/parcours_logique.js',
  './moteur/pret_examen.js',
  './moteur/sauvegarde_code.js',
  './moteur/serie.js',
  './moteur/stockage.js',
  './moteur/tirage.js',
  './moteur/vue.js',
  './personnage/camera.js',
  './personnage/fleches.js',
  './personnage/paumes.js',
  './personnage/personnage.js',
  './personnage/regle.js',
  './personnage/rendu_encre.js',
  './personnage/squelette.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon-180.png',
];

// Les données du personnage en 3D, dans un cache à part : une version neuve de l'app ne les retélécharge pas,
// et leur absence n'empêche rien (les bâtons les remplacent). Elles changent : nouveau numéro ET nouvelles
// empreintes SHA-256 (sw_test.js les compare aux fichiers), sinon les téléphones gardent les anciennes.
const CACHE_CORPS = 'kihapp-corps-2';
const FICHIERS_CORPS = ['./personnage/personnage.json', './personnage/personnage.bin'];
const EMPREINTES_CORPS = [
  '3a07dc48665e5de961fa5a53bfd22da3d23db39e517bb5e9a71718e2d7ee347d',
  '686764d703ee534321a7a2e75bcfca1e745ead0214468390353460f0ce399d0d',
];

// Cette adresse est-elle une des données du personnage, sous notre portée ?
function estUnFichierDuCorps(adresse, portee) {
  return FICHIERS_CORPS.some((chemin) => new URL(chemin, portee).href === adresse);
}

// Les sons des mots (MP3), dans leur cache : une version neuve de l'app ne les retélécharge pas, et leur absence
// n'empêche rien. Remplacer un son : un nouveau numéro (kihapp-sons-2), sinon les téléphones gardent l'ancien
// (sw_test.js garde la table des empreintes publiées).
const CACHE_SONS = 'kihapp-sons-1';

// Les images fixes de l'élève (v22), et les illustrations des carrés (V2), dans leur cache : comme les sons, une version neuve ne les retélécharge pas, leur
// absence n'empêche rien (les bâtons les remplacent ; pour les coups de pied, la légende et la phrase restent), chacune est rangée seule, vérifiée à son empreinte, et une image
// manquée se range à sa première demande. Une image qui change : nouveau numéro (kihapp-images-2) ET nouvelle empreinte
// (sw_test.js les compare aux fichiers). Un numéro ne se réutilise jamais, même après un retour arrière.
const CACHE_IMAGES = 'kihapp-images-3';
const IMAGES = [
  ['./images/carres/blocages-pancarte.webp', '2b4d8ac337cf8952f4bbefe7056b7276c222af7315e995ad736e86e555003bbd'],
  ['./images/carres/coups-de-pied-pancarte.webp', '99bd3efe6d7a8310ec336b71d3b896851c6632a3ce5da00050a672bbb865037a'],
  ['./images/carres/coups-de-poing-pancarte.webp', '30fb83af195228a76027a242539a4b27d5d7339a08368126216ea98a0d37e40f'],
  ['./images/carres/examen.webp', '7e4c5ceeb1121fb5f2c6059e541a2f2237d3a909c165ce4289d4a8b69dac9e4d'],
  ['./images/carres/images.webp', 'd8996136f0d930bb28759b94a8b3b3b2f1850048f4ca3d3e9a9d55a4e59657e2'],
  ['./images/carres/lexique.webp', 'f1bde4d55b682af5a9314b0806eb09908b44d62fef259bd58c16266b89b728ef'],
  ['./images/carres/passage.webp', '325cd55536a807afd46cd3519267c74df12bc7498eadb2be5807fde6810c5cc2'],
  ['./images/carres/positions-pancarte.webp', '7340aa2117c11a8cabf0df2b7cb5153a16343c35387c52c052b6a6bb33ca1c47'],
  ['./images/coups/bandal-tchagui-1.webp', '624ae329d8b38daaf757132e9fc3ec92a94587d062a91bfb37c59b85a9bf6b0a'],
  ['./images/coups/bandal-tchagui-2.webp', '9ed86a1325e35675d95608a8632783985442bc01c07fdb2eb803ce2b0dbec6c5'],
  ['./images/coups/mireu-tchagui-1.webp', '3a3ed12f5a94c29532aa0595e5ec9bbf750559bd1d7aade097c78323ea830ef2'],
  ['./images/coups/mireu-tchagui-2.webp', '3deb683cd5b2a391d7ba3ef52b3dc5b254234facea918d0d9fc801c4d453ddba'],
  ['./images/coups/nelyeu-tchagui-1.webp', 'b0cdbd77763d4384edb26ea56e65b63af09a856ebd29e9b6e8207944ebd8eb4c'],
  ['./images/coups/nelyeu-tchagui-2.webp', '2c925abdb42a686f17df023d0eb8c1506c947577807e575cd07b12d2b9233d3b'],
  ['./images/gestes/ale-jileugui-face.webp', '96de57f7e70ccdf590e8e18f52f954c5f6b1fd0777491824615e8ea4f59bf619'],
  ['./images/gestes/ale-jileugui.webp', '5d0d0ee576d5eb5c42be1e0fb6616069bd08fce63654945f1a592411dc3e02ee'],
  ['./images/gestes/ap-tchagui.webp', '55bcdeb1d2c675bcd81c2dff3503d6be0c2d03e20bb5f24f498165e56e7d3bab'],
  ['./images/gestes/eulgoul-jileugui.webp', '81d73adaad2ed52eb41436087308857f0168153a1b1383bc835aa68c9be4a8d5'],
  ['./images/gestes/montong-an-maki-face.webp', '4e2297ed08aba38a5f40f959923e07cb30e1c8b0121c81149859956ba86f977c'],
  ['./images/gestes/montong-an-maki.webp', '8166485d57bf5bb9a2cc8eff5c33985d68a459ff0f88adb99788c3bbb9eb8cc6'],
  ['./images/gestes/montong-jileugui.webp', '3cc3039300d11378ca6e762272c07bb7172c6e0da20c796d63b8f0b6e12f86f4'],
  ['./images/lecon/t1-01.webp', 'cfbd97e23d77d33cf0fc37efca5024b2998c2c0db8291c3fb440d2d3ce00acc4'],
  ['./images/lecon/t1-02.webp', '2b8d7005eb4e5f257923db6a2de55f14762109e0ae2ba3b1147d55f8894e746d'],
  ['./images/lecon/t1-03.webp', '0b24931eb3d30c397d0e60d86db6b36fc04081fac28b8ae71d2e05c156785dcd'],
  ['./images/lecon/t1-04.webp', 'f2134d53fd8f4ade71b190b430c7846a061cf796f10df3e8116f9fd0f4d03c40'],
  ['./images/lecon/t1-05.webp', '25767e70b60d33bea58b0c1a7d14a3c66d5c71a313df7c596ae862a489be66fe'],
  ['./images/lecon/t1-06.webp', 'f293a18158e4a52841ab0912106492bb19de7560cc4e7e4f096c304aeb801385'],
  ['./images/lecon/t1-07.webp', 'f38a5411771aabbc4d0af9b6b6d59fbe49d2287512ff3c68219972f9d8a5f74d'],
  ['./images/lecon/t1-08.webp', '0c5043f4273923b678893637f4fba1cb03e2433c1580da80fd8968340179b663'],
  ['./images/lecon/t1-09.webp', '89a745321a97bcae944c4c9acf11c77850f47ce617495e4db443483949d4a0a0'],
  ['./images/lecon/t1-10.webp', 'd0427273e7cd198d34ab2ab0b34f33ae9113f179a6e463b944a73cd1cbb7f4e9'],
  ['./images/lecon/t1-11.webp', '2090767bc753314ec2495a3daa8d3813bf54754f4a527e225eea59b7b34ad410'],
  ['./images/lecon/t1-12.webp', '73726af6150d6fc441e91f19bfb64c29deaf5fe017f96d231ec7836608b2910e'],
  ['./images/lecon/t1-13.webp', 'c469121ba028e1b2957de66b03afc6f3659a03c731b40e78d4d2df501f6b92b9'],
  ['./images/lecon/t1-14.webp', '1443a900317c5a6f9e97fe2dd1e43cfd5c5d17129f0a9943e807b934c077f1a9'],
  ['./images/lecon/t1-15.webp', 'c4d1a36089e91ffd11fabdaf85ec51916da54cfc7243c97ee10ce2f01d71d9a4'],
  ['./images/lecon/t1-16.webp', '07c52ce4f80a37fdf4c40e0cff828e63aee691a73c5116e42018ac0226d49bc4'],
  ['./images/lecon/t1-18.webp', '00d4ceeba3b10003cceb01348aca2c61d9fdcf1827bdd71171489fdcabfa1705'],
  ['./images/positions/ap-koubi-seugui.webp', '75a3bcd7293b9eaec63a1fd3a855c77d2aa326f0d55c68c225f27006d65fe2e5'],
  ['./images/positions/ap-seugui.webp', 'baeba28ab8adb64fc0bd00e1cd1e202a64e029d84ac8d19f680ce004851e6428'],
  ['./images/positions/jounbi-seugui.webp', 'b2d2b781c9ae7f901bc40ee40fe4c11fa1f77f224c7baeeeed79f34586f0e4c4'],
  ['./images/positions/kyorugui-jounbi-seugui.webp', '083951e23e2457ebc3cd4cb8407376d6ce004277e4d40098d7fe0bd99228f519'],
  ['./images/positions/naranhi-seugui.webp', '781ff041e125ee99adba4c24e5def716c8cc948197f7b748c0d546989b474858'],
  ['./images/positions/tchaliot-seugui.webp', '914d768f72a92431635547e2cc3e7dd39bb229b34f3028b630675134b3a1389f'],
].map(([chemin, empreinte]) => ({ chemin, empreinte }));

// Les caches à effacer : dans chaque famille (version, corps, sons, images), les numéros STRICTEMENT plus petits que celui
// gardé (comparés en nombres : v9 est avant v10). Un numéro plus grand est une version en train de s'installer :
// l'effacer la laisserait vide, et l'app ne s'ouvrirait plus hors ligne. Une famille sans cache gardé, un nom de Stovo
// (stovo-app-v63), un nom mal formé (kihapp-v2-old) ou celui d'un autre outil restent intacts.
function familleEtNumero(nom) {
  const trouve = /^(kihapp-(?:v|corps-|sons-|images-))(\d+)$/.exec(nom);
  return trouve ? { famille: trouve[1], numero: Number(trouve[2]) } : null;
}

function cachesAEffacer(noms, aGarder) {
  const gardes = aGarder.map(familleEtNumero).filter(Boolean);
  return (noms || []).filter((nom) => {
    const cache = familleEtNumero(nom);
    return gardes.some((garde) => garde.famille === cache?.famille && cache.numero < garde.numero);
  });
}

// Les sons listés par audio/liste.json (écrite par outils/liste-sons.mjs) : [{ id, fichier, empreinte }]. Une entrée
// dont le nom n'est pas « minuscules, chiffres, tirets, .mp3 » ou dont l'empreinte n'a pas 64 caractères
// hexadécimaux est ignorée, jamais une erreur : l'installation doit réussir.
function fichiersAudio(liste) {
  if (!Array.isArray(liste)) return [];
  const sons = new Map();
  for (const entree of liste) {
    if (!/^[a-z0-9-]+\.mp3$/.test(entree?.fichier) || !/^[0-9a-f]{64}$/.test(entree.empreinte)) continue;
    const chemin = './audio/' + entree.fichier;
    if (!sons.has(chemin)) sons.set(chemin, { chemin, empreinte: entree.empreinte });
  }
  return [...sons.values()];
}

// Une requête est-elle sous la portée de Kihapp (même origine ET même dossier) ?
// L'adresse de Stovo (/stovo/...) vit sur la même origine et ne doit pas être touchée.
function sousLaPortee(adresse, portee) {
  try {
    return new URL(adresse).href.startsWith(portee);
  } catch (_e) {
    return false;
  }
}
// ---- FIN bloc pur ----

// cache: 'reload' : le précache va chercher la version du SERVEUR, pas celle que le
// cache HTTP du navigateur garde (GitHub Pages en laisse dix minutes). Sans cela, une
// version neuve installée juste après un dépôt pourrait se remplir d'anciens fichiers,
// et le cache d'abord les figerait.
const requeteNeuve = (chemin) => new Request(chemin, { cache: 'reload' });

// Les téléchargements facultatifs (le son, le personnage, les images) ne bloquent jamais l'installation : un serveur muet est abandonné au
// bout du même délai. cache.add n'a pas de délai, d'où le fetch écrit ici, qui lit le corps en entier avant de le rendre : le
// délai le couvre, et un fichier coupé à moitié n'est jamais rangé.
const DELAI_TELECHARGEMENT_MS = 20000;

async function telecharger(chemin, signal) {
  const reponse = await fetch(requeteNeuve(chemin), { signal });
  if (!reponse.ok) throw new Error(`${chemin} : ${reponse.status}`);
  return new Response(await reponse.arrayBuffer(), reponse);
}

// La liste des sons, lue dans le cache de la version (elle s'y installe avec le code) ; vide si elle est illisible.
async function lireLesSons(cacheDeLaVersion) {
  const rangee = await cacheDeLaVersion.match('./audio/liste.json');
  return rangee ? fichiersAudio(await rangee.json().catch(() => null)) : [];
}

// La réponse, seulement si son contenu a l'empreinte annoncée par la liste ; null sinon.
async function garderSiIntact(reponse, empreinte) {
  const octets = await reponse.arrayBuffer();
  const somme = new Uint8Array(await crypto.subtle.digest('SHA-256', octets));
  const hexa = [...somme].map((o) => o.toString(16).padStart(2, '0')).join('');
  return hexa === empreinte ? new Response(octets, reponse) : null;
}

// Les fichiers d'une liste (les sons, les images) absents du téléphone, six à la fois, avec un seul délai pour l'ensemble.
// Chacun est rangé seul : un échec (réseau, contenu faux, place) ne fait perdre que lui, et il se rangera à sa première
// demande. Rien ne bloque la version.
const FICHIERS_A_LA_FOIS = 6;

async function precacherUnParUn(nomDuCache, listeAttendue) {
  const abandon = new AbortController();
  const minuterie = setTimeout(() => abandon.abort(), DELAI_TELECHARGEMENT_MS);
  try {
    const cache = await caches.open(nomDuCache);
    const aPrendre = [];
    for (const fichier of await listeAttendue) {
      if (!(await cache.match(fichier.chemin))) aPrendre.push(fichier);
    }
    const prendre = async () => {
      while (aPrendre.length && !abandon.signal.aborted) {
        const { chemin, empreinte } = aPrendre.shift();
        try {
          const intact = await garderSiIntact(await telecharger(chemin, abandon.signal), empreinte);
          if (intact) await cache.put(chemin, intact);
        } catch (_e) {
          // ce fichier-là manque pour l'instant
        }
      }
    };
    await Promise.all(Array.from({ length: FICHIERS_A_LA_FOIS }, prendre));
  } catch (_e) {
    // pas de stockage : ils viendront du réseau
  } finally {
    clearTimeout(minuterie);
  }
}

// Les données du personnage, les deux ensemble ou aucune, et rien à retélécharger si elles sont là.
// Un échec (réseau, place) n'empêche jamais la version de s'installer.
async function precacherLeCorps() {
  const abandon = new AbortController();
  const minuterie = setTimeout(() => abandon.abort(), DELAI_TELECHARGEMENT_MS);
  try {
    const cache = await caches.open(CACHE_CORPS);
    const rangees = await Promise.all(FICHIERS_CORPS.map((chemin) => cache.match(chemin)));
    if (rangees.every(Boolean)) return;
    const recues = await Promise.all(FICHIERS_CORPS.map((chemin) => telecharger(chemin, abandon.signal)));
    try {
      await Promise.all(recues.map((reponse, i) => cache.put(FICHIERS_CORPS[i], reponse)));
    } catch (erreur) {
      // Plus de place pour le second : on ne garde pas le premier seul.
      await Promise.all(FICHIERS_CORPS.map((chemin) => cache.delete(chemin)));
      throw erreur;
    }
  } catch (_e) {
    // pas de personnage hors ligne pour l'instant : la première demande en ligne le rangera
  } finally {
    clearTimeout(minuterie);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(FICHIERS_COQUILLE.map(requeteNeuve));
    // En parallèle : des serveurs muets coûtent 20 secondes en tout, pas 60.
    await Promise.all([precacherUnParUn(CACHE_SONS, lireLesSons(cache)), precacherLeCorps(), precacherUnParUn(CACHE_IMAGES, IMAGES)]);
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const noms = await caches.keys();
    await Promise.all(cachesAEffacer(noms, [CACHE_NAME, CACHE_CORPS, CACHE_SONS, CACHE_IMAGES]).map((nom) => caches.delete(nom)));
    // Sans risque : l'activation n'arrive jamais toute seule (pas de skipWaiting
    // automatique), seulement au prochain lancement à froid ou après le toucher de
    // l'élève sur le bandeau, et app.js recharge alors la page lui-même.
    await self.clients.claim();
  })());
});

// Une donnée du personnage : dans son cache, sinon au réseau puis rangée (jamais une réponse en erreur).
async function repondreCorps(requete) {
  const cache = await caches.open(CACHE_CORPS);
  const rangee = await cache.match(requete);
  if (rangee) return rangee;
  const reponse = await fetch(requeteNeuve(requete.url));
  if (reponse.ok) await cache.put(requete, reponse.clone()).catch(() => {});
  return reponse;
}

// Le son de la liste que demande cette adresse, ou undefined (la liste n'est lue que pour une adresse de audio/).
async function sonDemande(adresse) {
  const portee = self.registration.scope;
  if (!adresse.startsWith(new URL('./audio/', portee).href)) return undefined;
  const sons = await lireLesSons(await caches.open(CACHE_NAME));
  return sons.find((son) => new URL(son.chemin, portee).href === adresse);
}

// Une image attendue en leçon : un serveur qui ne répond pas laisserait son cadre vide. La demande est abandonnée, elle
// échoue, et les bâtons prennent le relais. Le son garde l'attente du navigateur.
const DELAI_IMAGE_MS = 4000;

// Un son ou une image : dans son cache, sinon au réseau, vérifié puis rangé. Contenu différent de la liste : 502 et rien
// de rangé. Téléphone plein : le fichier est rendu quand même. `delai` (ms) couvre la réponse et son corps ; sans lui, rien.
async function repondreVerifie(requete, nomDuCache, empreinte, delai) {
  const cache = await caches.open(nomDuCache);
  const rangee = await cache.match(requete);
  if (rangee) return rangee;
  const abandon = new AbortController();
  const minuterie = delai && setTimeout(() => abandon.abort(), delai);
  try {
    const reponse = await fetch(requeteNeuve(requete.url), { signal: abandon.signal });
    if (!reponse.ok) return reponse;
    const intact = await garderSiIntact(reponse, empreinte);
    if (!intact) return new Response('Fichier différent de la liste', { status: 502 });
    await cache.put(requete, intact.clone()).catch(() => {});
    return intact;
  } finally {
    clearTimeout(minuterie);
  }
}

// Cache d'abord, dans le cache de CETTE version seulement (caches.match chercherait
// dans les caches de Stovo aussi). Une navigation hors ligne retombe sur index.html.
async function repondre(requete) {
  if (estUnFichierDuCorps(requete.url, self.registration.scope)) return repondreCorps(requete);
  const image = IMAGES.find((i) => new URL(i.chemin, self.registration.scope).href === requete.url);
  if (image) return repondreVerifie(requete, CACHE_IMAGES, image.empreinte, DELAI_IMAGE_MS);
  const son = await sonDemande(requete.url);
  if (son) return repondreVerifie(requete, CACHE_SONS, son.empreinte);
  const cache = await caches.open(CACHE_NAME);
  const navigation = requete.mode === 'navigate';
  const rangee = await cache.match(requete);
  if (rangee) return rangee;
  try {
    return await fetch(requete);
  } catch (erreur) {
    const accueil = navigation ? await cache.match('./index.html') : undefined;
    if (accueil) return accueil;
    throw erreur;
  }
}

self.addEventListener('fetch', (event) => {
  const requete = event.request;
  // Autre origine, autre dossier (/stovo/), autre méthode : on ne s'en mêle pas.
  if (requete.method !== 'GET' || !sousLaPortee(requete.url, self.registration.scope)) return;
  event.respondWith(repondre(requete));
});

// Le SEUL déclencheur de self.skipWaiting() de ce fichier : le message envoyé par
// app.js quand l'élève touche « Mettre à jour ». Jamais tout seul.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
