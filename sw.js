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
const CACHE_NAME = 'kihapp-v21';

// ---- DEBUT bloc pur ----
// Pas d'accès à self ici : sw_test.js extrait ce bloc du texte de ce fichier et
// l'exécute. Un service worker n'est pas importable, on teste donc le code réel.

// La coquille : TOUS les fichiers de app/, écrits à la main, hors *_test.js, hors
// sw.js, hors les sons .mp3 (leur cache, voir CACHE_SONS), hors les données du personnage
// (FICHIERS_CORPS) et hors fichiers cachés. La liste des sons, audio/liste.json, y est :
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
  './audio/liste.json',
  './animation/carte.js',
  './animation/chronologie.js',
  './animation/geometrie.js',
  './animation/poses.js',
  './animation/rendu.js',
  './contenu/elements.js',
  './contenu/erreurs.js',
  './contenu/guides.js',
  './contenu/images.js',
  './contenu/parcours.js',
  './contenu/sources.js',
  './contenu/taegeuk_il_jang.js',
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
  './ecrans/pret.js',
  './ecrans/reglages.js',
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
  './moteur/vue.js',
  './personnage/camera.js',
  './personnage/paumes.js',
  './personnage/personnage.js',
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

// Les caches à effacer : dans chaque famille (version, corps, sons), les numéros STRICTEMENT plus petits que celui
// gardé (comparés en nombres : v9 est avant v10). Un numéro plus grand est une version en train de s'installer :
// l'effacer la laisserait vide, et l'app ne s'ouvrirait plus hors ligne. Une famille sans cache gardé, un nom de Stovo
// (stovo-app-v63), un nom mal formé (kihapp-v2-old) ou celui d'un autre outil restent intacts.
function familleEtNumero(nom) {
  const trouve = /^(kihapp-(?:v|corps-|sons-))(\d+)$/.exec(nom);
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

// Les téléchargements facultatifs (le son, le personnage) ne bloquent jamais l'installation : un serveur muet est abandonné au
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

// Les sons absents du téléphone, six à la fois, avec un seul délai pour l'ensemble. Chacun est rangé seul : un échec
// (réseau, contenu faux, place) ne fait perdre que lui, et il se rangera à sa première écoute. Rien ne bloque la version.
const SONS_A_LA_FOIS = 6;

async function precacherLeSon(cacheDeLaVersion) {
  const abandon = new AbortController();
  const minuterie = setTimeout(() => abandon.abort(), DELAI_TELECHARGEMENT_MS);
  try {
    const cache = await caches.open(CACHE_SONS);
    const aPrendre = [];
    for (const son of await lireLesSons(cacheDeLaVersion)) {
      if (!(await cache.match(son.chemin))) aPrendre.push(son);
    }
    const prendre = async () => {
      while (aPrendre.length && !abandon.signal.aborted) {
        const son = aPrendre.shift();
        try {
          const intact = await garderSiIntact(await telecharger(son.chemin, abandon.signal), son.empreinte);
          if (intact) await cache.put(son.chemin, intact);
        } catch (_e) {
          // ce son-là manque pour l'instant
        }
      }
    };
    await Promise.all(Array.from({ length: SONS_A_LA_FOIS }, prendre));
  } catch (_e) {
    // pas de stockage : les sons viendront du réseau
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
    // En parallèle : deux serveurs muets coûtent 20 secondes, pas 40.
    await Promise.all([precacherLeSon(cache), precacherLeCorps()]);
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const noms = await caches.keys();
    await Promise.all(cachesAEffacer(noms, [CACHE_NAME, CACHE_CORPS, CACHE_SONS]).map((nom) => caches.delete(nom)));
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

// Un son : dans son cache, sinon au réseau, vérifié puis rangé. Contenu différent de la liste : 502 et rien de rangé.
// Téléphone plein : le son est rendu quand même.
async function repondreSon(requete, son) {
  const cache = await caches.open(CACHE_SONS);
  const rangee = await cache.match(requete);
  if (rangee) return rangee;
  const reponse = await fetch(requeteNeuve(requete.url));
  if (!reponse.ok) return reponse;
  const intact = await garderSiIntact(reponse, son.empreinte);
  if (!intact) return new Response('Son différent de la liste', { status: 502 });
  await cache.put(requete, intact.clone()).catch(() => {});
  return intact;
}

// Cache d'abord, dans le cache de CETTE version seulement (caches.match chercherait
// dans les caches de Stovo aussi). Une navigation hors ligne retombe sur index.html.
async function repondre(requete) {
  if (estUnFichierDuCorps(requete.url, self.registration.scope)) return repondreCorps(requete);
  const son = await sonDemande(requete.url);
  if (son) return repondreSon(requete, son);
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
