// Kihapp, ecrans/poomsae.js (lots K13, K14 puis K16) : l'écran #poomsae, la page
// animée du 14/10 (Taegueug Il Jang) dans l'app. Mêmes contrôles et mêmes
// vitesses. Les dessins viennent de animation/rendu.js et animation/carte.js
// (qui rendent des chaînes SVG), la caméra est un objet passé en paramètre, et
// la boucle d'animation s'arrête quand on quitte l'écran.
// Depuis la v19, la grande scène montre le personnage en 3D quand il est choisi (moteur/figure.js). Les bâtons
// sont toujours affichés d'abord ; ecrans/figure.js, chargé à la demande, pose par-dessus la seule toile de l'app, et la
// rend quand on quitte l'écran. Depuis la v23, les trois petites images montrent aussi l'élève (une toile 2D chacune,
// recopiée depuis la toile 3D, et ses flèches : personnage/fleches.js). La carte reste en bâtons.
// Depuis K14, le contenu vient de contenu/taegeuk_il_jang.js (au format du
// contenu) : les noms des mouvements sont ceux du vocabulaire, en graphie
// FFTDA, et un mouvement a deux temps comptés, 1 (pendant le pas) et 2 (la
// pose), puis « Tiens ».
// Depuis K16, tout le poomsae : ses mouvements et le retour Baro (TAEGEUK_IL_JANG.arrivee, qui n'a
// ni technique ni numéro) : l'entrée de la liste compte les mouvements du contenu, un
// mouvement à coup de pied (14 et 16) porte deux techniques dans son nom et montre sa
// frappe à l'image 2.
// Depuis la V2-2, l'écran suit le mouvement en cours : la scène et ses commandes, une bande de mouvements à toucher,
// puis la carte de ce mouvement (les trois temps en textes courts, contenu/il_jang_courts.js ; les textes entiers et les
// détails sous « Tous les détails »). La bande, la grille, le tracé au sol et le mode d'emploi s'ouvrent en feuilles
// (poomsae_volets.js).
//
// initialiserPoomsae(racine) : à appeler à chaque affichage de l'écran. Le
// premier appel construit tout ; les suivants relancent seulement la boucle.
// arreterPoomsae() : à appeler quand on quitte l'écran (coupe la boucle
// requestAnimationFrame, la lecture en cours et la voix).

import { construireSegments, frameAt, Q_FRAPPE } from '../animation/chronologie.js';
import { D } from '../animation/geometrie.js';
import { cameraDe, renderScene } from '../animation/rendu.js';
import { cameraDuPersonnage, matriceCamera } from '../personnage/camera.js';
import { flechesDuPersonnage } from '../personnage/fleches.js';
import { chronologieDesPaumes } from '../personnage/paumes.js';
import { vueDuMouvement } from '../personnage/regle.js';
import { renderMap } from '../animation/carte.js';
import { TAEGEUK_IL_JANG } from '../contenu/taegeuk_il_jang.js';
import { VOCABULAIRE } from '../contenu/vocabulaire.js';
import { choisirFigure, suitAuDepart } from '../moteur/figure.js';
import { vueMontree } from '../moteur/vue.js';
import { aLEcran, CONSEILS, COURTS, DEPART, DEPART_AIDE } from '../contenu/il_jang_courts.js';
import { aWebgl2, chargerLaFigure, imageDuGeste, montreLEleve, poserLImage } from './gestes.js';
import { htmlDeLaGrille, htmlDeLAide, installerLesFeuilles } from './poomsae_volets.js';
import { choisirLaVitesse, creer, figurePreferee, vitessePreferee } from './session.js';

let ecran = null; // l'écran construit (un seul dans l'app)

const MESSAGE_LENT = 'Bonhomme en bâtons pour l\'instant : ton téléphone ralentit ou économise sa batterie. Tu peux garder l\'élève dans Réglages.';

// Un élément du vocabulaire par son id ; échoue tôt s'il manque (un test le garantit).
function voc(id) {
  const e = VOCABULAIRE.find((x) => x.id === id);
  if (!e) throw new Error(`poomsae : « ${id} » est absent du vocabulaire`);
  return e;
}

// Un coup de poing (…jileugui) ou un blocage : le titre d'un temps ne les nomme pas pareil.
// Le retour Baro (m.fin) n'a pas de technique : ni l'un ni l'autre.
const estCoup = (m) => !m.fin && m.technique.endsWith('jileugui');
// Les mots des trois temps.
const MOTS = { B: 'Un', C: 'Deux', H: 'Tiens' };
// Au début d'un temps, à l'arrêt : celui qui vient de finir dans ce mouvement (null : aucun).
const FINI_A_LA_BORNE = { B: null, C: 'B', H: 'C' };
// Une petite image avec l'élève : sa toile en pixels, et le cadre de ses flèches (fleches.js dessine dans 368). Si un
// téléphone ralentit, 285 avant toute autre coupe.
const COTE_VIGNETTE = 342, CADRE_FLECHES = 368;
// Le bonhomme tient la pose tout le « Tiens » : un centième avant t1 est la pose finale (à t1 pile, c'est déjà le mouvement
// suivant). Même valeur que dans gestes.js.
const AVANT_T1 = 0.01;
// Le bouton orange : « Regarder », « Pause » ou « Revoir », son icône dessinée (dans un carré de 20). textContent ne porte que le mot.
const BOUTON = {
  regarder: { mot: 'Regarder', trace: '<path d="M4 2.6 V17.4 L17.5 10 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' },
  pause: { mot: 'Pause', trace: '<path d="M6 3 V17 M14 3 V17" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>' },
  revoir: { mot: 'Revoir', trace: '<path d="M4.2 6.2 A7.2 7.2 0 1 1 2.8 11.4 M3.6 1.8 V6.8 H8.6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' },
};

// Le libellé d'un temps (sans son mot) : « Prépare, pendant le pas », « Frappe »...
function libelleDuTemps(m, ph) {
  if (m.fin) return ph === 'B' ? 'Demi-tour, le pied gauche fait le tour' : 'Le pied se pose, poings sous la ceinture';
  if (ph === 'B') {
    if (m.kick) return 'Coup de pied, puis le bras se relâche';
    if (!estCoup(m)) return 'Prépare, pendant le pas';
    return m.foot ? 'Le pas, le bras se relâche devant' : `Le bras ${AUTRE_BRAS[m.cote]} monte au centre`;
  }
  return (estCoup(m) ? 'Frappe' : 'Bloque') + (m.foot ? ', à la pose du pied' : '');
}

// Le bras qui monte devant n'est pas celui qui frappe (cote : « gauche » ou « droite », comme le côté) : « bras » est masculin.
const AUTRE_BRAS = { gauche: 'droit', droite: 'gauche' };

// Les noms d'un mouvement : { fftda, hangeul } de sa technique ; un mouvement à deux techniques
// (le 14 et le 16 : coup de pied, puis coup de poing) les nomme dans l'ordre, séparées par une virgule. `m.nom` (les 7 et 9)
// prime sur la graphie du mot.
function techniqueAffichee(m) {
  const t = voc(m.technique);
  if (!m.avant) return { fftda: m.nom ?? t.fftda, hangeul: t.hangeul };
  const a = voc(m.avant);
  return { fftda: `${a.fftda}, puis ${t.fftda}`, hangeul: `${a.hangeul}, ${t.hangeul}` };
}

export function initialiserPoomsae(racine) {
  if (!ecran || ecran.racine !== racine) ecran = creerEcran(racine);
  ecran.reprendre();
}

export function arreterPoomsae() {
  if (ecran) ecran.arreter();
}

function creerEcran(racine) {
  const $ = (id) => racine.querySelector('#' + id);
  const chrono = construireSegments(TAEGEUK_IL_JANG.mouvements, TAEGEUK_IL_JANG.depart, TAEGEUK_IL_JANG.arrivee);
  const { total: TOTAL, bornes: BOUNDS, mouvements } = chrono;

  const cadre = $('scene');
  let vue = 'miroir', alaMain = false; // alaMain : un bouton de vue touché depuis l'ouverture de l'écran
  // Le choix de la figure : le réglage et « Réduire les animations », relus à chaque ouverture de l'onglet.
  let preference, reduit, eleve, figure = null, lentDit = false;
  const paumes = chronologieDesPaumes(TAEGEUK_IL_JANG);
  const choix = () => choisirFigure({ preference, webgl2: aWebgl2(), mouvementReduit: reduit, enPanne: figure?.enPanne() ?? null });
  const redessiner = () => { dirty = true; };
  function chargerFigure() {
    chargerLaFigure().then((f) => { // échec : les bâtons restent
      if (!f) return;
      figure = f;
      figure.auChangement(redessiner);
      figure.preparer();
      redessiner();
    });
  }
  function lireLeChoix() {
    preference = figurePreferee();
    reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
    eleve = montreLEleve();
    const c = choix();
    // Carré dès l'ouverture : la page ne saute pas quand le personnage arrive. Carré aussi si le message « trop lent »
    // reste à dire : il se lit dans la bande du haut.
    cadre.classList.toggle('carre', c.figure === 'personnage' || (c.raison === 'lent' && !lentDit));
    // Aussi quand la grande scène reste en bâtons : les petites images ne bougent pas, elles gardent l'élève.
    if (eleve && aWebgl2()) chargerFigure();
  }
  // La case « La caméra tourne avec toi » est posée ici, une fois : ensuite, seul l'élève la change.
  lireLeChoix();
  let camera = cameraDe(vue, suitAuDepart(choix().figure));
  $('follow').checked = camera.follow;
  let repeat = false, voice = false;
  let t = 0, playing = false, speed = vitessePreferee(), stopAt = null, last = null, dirty = true;
  let lastSeg = null, lastPh, lastMv, stillsFor, boutonPeint = null;
  let actif = false, rafId = null;

  /* Images fixes, carte du mouvement, bande, voix */
  const canSpeak = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  if (!canSpeak) $('voiceLab').hidden = true;
  function say(txt) {
    if (!voice || !canSpeak) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'fr-FR'; u.rate = 1.05; speechSynthesis.speak(u); } catch (_e) { /* la voix est un confort, jamais bloquante */ }
  }
  const bande = $('bande'), stillsEl = $('stills'), grille = $('liste-corps');
  const courtDe = (m, ph) => COURTS[m.fin ? 'fin' : m.id]['BCH'.indexOf(ph)];
  // Les trois instants des images fixes : le début, la fin du pas (un cheveu avant la pose) et la fin du coup.
  // Pour un coup de pied, l'image 2 est l'instant de la frappe (Q_FRAPPE, en part de la phase B) : à la fin du pas le pied serait déjà redescendu.
  const stillTimes = (m) => [m.t0, m.kick ? m.tm0 + Q_FRAPPE * (m.tB - m.tm0) : m.tB - 0.02, m.tm1];

  function renderStills(m) {
    // render() fait les petites images avant que renderUI() n'apprenne le nouveau mouvement : sans ce second dessin, à
    // l'arrêt, elles restaient celles du mouvement d'avant.
    if (m !== stillsFor) dirty = true;
    stillsFor = m;
    if (!m) { stillsEl.hidden = true; return; }
    stillsEl.hidden = false;
    for (let i = 0; i < 3; i++) $('still' + i).querySelector('svg').innerHTML = batonsDeLImage(m, i);
  }
  // L'image i (Avant, Un, Deux) du mouvement m en bâtons, avec la vue choisie.
  const batonsDeLImage = (m, i) => renderScene(frameAt(chrono, stillTimes(m)[i]), camera, { trails: ['none', 'B', 'C'][i], ghost: false, labels: false, chrono });

  // La carte du mouvement (m null : le départ). Écrite au changement de mouvement seulement.
  function rendreCarte(m) {
    // Le retour Baro n'a ni technique ni numéro : son nom est celui du commandement « Baro ».
    const technique = m && (m.fin ? voc('baro') : techniqueAffichee(m));
    const numero = m && !m.fin ? `<span class="n">${m.numeroKukkiwon}</span>` : '';
    $('mvTitle').innerHTML = m ? `${numero}${technique.fftda} <span class="ko" lang="ko">${technique.hangeul}</span>` : 'Départ';
    $('mvSub').textContent = !m ? `${voc('tchoumbi').fftda}, position prête`
      : m.fin ? `${voc('jounbi-seugui').fftda}, retour à la position de départ`
        : `${voc(m.position).fftda}\n${m.precision[0].toUpperCase()}${m.precision.slice(1)}`;
    $('depart').hidden = !!m;
    $('temps').innerHTML = !m ? '' : ['B', 'C', 'H'].map((ph) => `<li data-ph="${ph}"><span class="mot${ph === 'H' ? ' creux' : ''}">${MOTS[ph]}</span>${ph === 'H' ? '' : `<p class="quoi">${libelleDuTemps(m, ph)}</p>`}<p>${aLEcran(courtDe(m, ph))}</p></li>`).join('');
    const longs = m ? ['B', 'C', 'H'].map((ph) => m.txt[ph]) : [TAEGEUK_IL_JANG.departTexte];
    const conseils = CONSEILS.filter((c) => c.ou.includes(m ? m.id : 'depart')).map((c) => c.texte);
    $('details').innerHTML = [...longs, ...conseils].map((x) => `<p>${aLEcran(x)}</p>`).join('');
    $('plus').open = false;
  }

  function renderUI(f) {
    const s = f.s, m = f.m;
    if (m !== lastMv) {
      lastMv = m;
      rendreCarte(m);
      // « false » ou « true » partout : les lecteurs d'écran prennent « null » pour « vrai »
      aCentrer = marquerLeCourant(bande, m);
      renderStills(m);
    }
    // Le temps à allumer. À l'arrêt sur une borne, frameAt rend déjà le temps suivant alors que l'image encadrée est celle
    // du temps qui vient de finir : c'est lui qu'on allume (au début d'un mouvement, image « Avant », aucun).
    const ph = m && !playing && t - s.t0 < 1e-6 ? FINI_A_LA_BORNE[s.ph] : s.ph;
    if (s !== lastSeg || ph !== lastPh) {
      const aCompter = playing && lastSeg !== null && s !== lastSeg;
      lastSeg = s;
      lastPh = ph;
      $('temps').querySelectorAll('li').forEach((li) => li.classList.toggle('on', li.dataset.ph === ph));
      // Hors de l'écran, lu par le lecteur d'écran au même moment que le temps affiché.
      $('caption').innerHTML = !m ? `Départ. ${aLEcran(DEPART)}` : ph ? `${MOTS[ph]}. ${aLEcran(courtDe(m, ph))}` : 'Avant.';
      if (aCompter && m) { if (s.ph === 'B') say('un'); else if (s.ph === 'C') say('deux'); }
    }
    if (m) { const ts = stillTimes(m); for (let i = 0; i < 3; i++) $('still' + i).setAttribute('aria-current', String(Math.abs(t - ts[i]) < 0.03)); }
    $('scrub').value = Math.round(t / TOTAL * 1000);
    peindreBouton(playing ? 'pause' : (t >= TOTAL - 1e-6 ? 'revoir' : 'regarder'));
  }

  // Dans la bande ou la grille : la touche du mouvement m (null : le départ, que la grille n'a pas) est la seule marquée.
  // « false » ou « true » partout : les lecteurs d'écran prennent « null » pour « vrai ».
  function marquerLeCourant(liste, m) {
    const courant = liste.querySelector(!m ? '[data-bout="depart"]' : m.fin ? '[data-bout="fin"]' : `[data-i="${mouvements.indexOf(m)}"]`);
    liste.querySelectorAll('.pas, .tuile').forEach((b) => b.setAttribute('aria-current', String(b === courant)));
    return courant;
  }

  // Écrit seulement quand l'état change : renderUI passe à chaque image, et une icône refaite sous le doigt perd l'appui.
  function peindreBouton(etat) {
    if (etat === boutonPeint) return;
    boutonPeint = etat;
    const { mot, trace } = BOUTON[etat];
    $('play').innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">${trace}</svg><span>${mot}</span>`;
  }

  // La grande scène : le personnage s'il peut se montrer, sinon les bâtons. Une seule des deux est visible.
  // Aux 17 et 18, la vue peut passer de côté d'elle-même (moteur/vue.js) : le bouton choisi reste allumé.
  function renderGrandeScene(f) {
    const c = choix(), montree = vueMontree(vue, camera.follow, f.m, alaMain);
    const personnage = figure !== null && c.figure === 'personnage' && figure.image(cadre, chrono, t, {
      paumes, camera: (x) => cameraDuPersonnage(montree, camera.follow, x), lecture: playing, reduit, libelle: $('stage').getAttribute('aria-label'),
    });
    if (c.figure !== 'personnage') figure?.cacher(cadre);
    if (c.raison === 'lent' && !lentDit) { lentDit = true; $('figMessage').textContent = MESSAGE_LENT; }
    // L'étiquette se tait tant que le message parle : ils sont au même endroit.
    $('vueNote').hidden = montree === vue || !!$('figMessage').textContent;
    $('stage').style.visibility = personnage ? 'hidden' : '';
    if (!personnage) $('stage').innerHTML = renderScene(f, cameraDe(montree, camera.follow), { trails: 'auto', ghost: true, labels: true, chrono });
  }

  // Une petite image avec l'élève : une toile 2D et ses flèches, posées sur les bâtons (un svg). Une seule des deux paires
  // se voit. La même pour les trois de la carte, les cinq vues et les trois du mode d'emploi.
  function petiteImage(boite, batons) {
    const toile = document.createElement('canvas'), fleches = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    toile.width = toile.height = COTE_VIGNETTE;
    fleches.setAttribute('viewBox', `0 0 ${CADRE_FLECHES} ${CADRE_FLECHES}`);
    fleches.setAttribute('aria-hidden', 'true');
    fleches.setAttribute('class', 'fleches');
    boite.append(toile, fleches);
    const montrer = (oui) => {
      toile.style.display = fleches.style.display = oui ? '' : 'none';
      batons.style.display = oui ? 'none' : '';
    };
    montrer(false);
    return { toile, fleches, batons, montrer };
  }
  const vignettes = [0, 1, 2].map((i) => petiteImage($('still' + i), $('still' + i).querySelector('svg')));
  // Celles des feuilles, avec leurs bâtons au cadrage de la carte.
  const imagesDeFeuille = (selecteur) => [...racine.querySelectorAll(selecteur)].map((boite) => {
    const batons = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    batons.setAttribute('viewBox', $('still0').querySelector('svg').getAttribute('viewBox'));
    batons.setAttribute('aria-hidden', 'true');
    boite.append(batons);
    return petiteImage(boite, batons);
  });
  // Leurs toiles naissent à la première ouverture : tant qu'aucune feuille n'est ouverte, l'écran n'en a pas plus qu'avant.
  let imagesDesVues = null, imagesDeLAide = null;
  $('aide-corps').innerHTML = htmlDeLAide();
  // Le mouvement et le thème dessinés, et combien d'images sont faites : une seule par image à l'écran.
  let faites = { m: null, nuit: null, n: 0 };
  // Les images de la feuille ouverte encore à faire, chacune un dessin qui rend vrai quand l'élève y est.
  let aFaire = [];
  function oublierVignettes() {
    faites = { m: null, nuit: null, n: 0 };
    vignettes.forEach((image) => image.montrer(false));
  }
  // Un point du monde vers le cadre des flèches, avec la caméra de la petite image : [x, y, profondeur].
  function projection(camera) {
    const { vp } = matriceCamera(camera, 1), demi = CADRE_FLECHES / 2;
    return (w) => {
      const r = (k) => vp[k] * w[0] + vp[4 + k] * w[1] + vp[8 + k] * w[2] + vp[12 + k];
      return [demi + demi * r(0) / r(3), demi - demi * r(1) / r(3), r(3)];
    };
  }
  // L'image i (Avant, Un, Deux) du mouvement m, vue comme en leçon (personnage/regle.js) sur la direction finale du
  // mouvement, la même pour les trois : les boutons de vue et la case n'y changent rien. Faux : les bâtons restent.
  function dessinerLecon(image, m, i) {
    const ti = stillTimes(m)[i], v = vueDuMouvement(m), cap = frameAt(chrono, m.tm1).th;
    const camera = figure.vignette(image.toile, chrono, ti, {
      paumes, camera: (x) => ({ ...cameraDuPersonnage('miroir', true, x), yaw: (cap + v.off) * D, haut: v.el * D, miroir: v.flip }),
    });
    if (!camera) { image.montrer(false); return false; } // jamais l'image du mouvement d'avant
    image.fleches.innerHTML = flechesDuPersonnage(chrono, m, i, projection(camera), ti);
    image.montrer(true);
    return true;
  }
  // Un point de vue, à l'instant montré : le cadre serré de la caméra qui suit, la direction de la caméra immobile.
  function dessinerVue(image, k, ti) {
    const camera = (x) => ({ ...cameraDuPersonnage(k, true, x), yaw: cameraDuPersonnage(k, false, x).yaw });
    const oui = !!figure.vignette(image.toile, chrono, ti, { paumes, camera });
    image.montrer(oui);
    return oui;
  }
  function dessinerVignettes() {
    const m = stillsFor;
    // Une image fixe, comme en leçon : « Réduire les animations » et un téléphone lent ne l'enlèvent pas. Une panne, si.
    const panne = figure?.enPanne() ?? null;
    if (!figure || !eleve || (panne && panne !== 'lent')) {
      if (faites.n) oublierVignettes();
      return;
    }
    // La carte d'abord, puis la feuille ouverte : une seule image par image d'écran.
    if (m && (faites.m !== m || faites.nuit !== figure.nuit())) faites = { m, nuit: figure.nuit(), n: 0 };
    if (m && faites.n < 3) {
      if (!dessinerLecon(vignettes[faites.n], m, faites.n)) return;
      faites.n += 1;
      stillsEl.dataset.vignettes = `${m.id} ${faites.n}`; // pour le photographe et les bancs
    } else if (aFaire.length) {
      if (!aFaire[0]()) return;
      aFaire.shift();
    } else return;
    if ((m && faites.n < 3) || aFaire.length) dirty = true;
  }

  function render() {
    const f = frameAt(chrono, t);
    dessinerVignettes(); // avant la grande scène, qui repeint la même toile 3D
    renderGrandeScene(f);
    const sol = renderMap(f, chrono);
    $('map').innerHTML = sol;
    if ($('sol-feuille').open) $('map-feuille').innerHTML = sol; // deux cartes vivantes, jamais une carte déplacée
    renderUI(f);
  }
  const refreshStills = () => { if (stillsFor) renderStills(stillsFor); };

  // Le nombre vient du contenu, jamais écrit en dur.
  $('mvCount').textContent = $('liste-titre').textContent = `Les ${mouvements.length} mouvements`;
  grille.innerHTML = htmlDeLaGrille(mouvements, (m) => techniqueAffichee(m).fftda);
  $('depart').innerHTML = [DEPART, DEPART_AIDE].map((x) => `<p>${aLEcran(x)}</p>`).join('');

  /* La bande : le départ (0), chaque mouvement, le retour (Fin). Le numéro est au-dessus de l'image, jamais dessus. */
  const pas = (nom, num, donnee, classe = 'pas') => `<button type="button" class="${classe}" ${donnee} aria-current="false" aria-label="${nom}"><span class="num">${num}</span></button>`;
  bande.innerHTML = [
    pas('0, Départ', 0, 'data-bout="depart"'),
    ...mouvements.map((m, i) => pas(`${m.numeroKukkiwon}, ${techniqueAffichee(m).fftda}`, m.numeroKukkiwon, `data-i="${i}"`, 'pas mvbtn')),
    pas('Fin, Baro', 'Fin', 'data-bout="fin"'),
  ].join('');

  // La position de départ (et de retour), dessinée en bâtons avec le cadrage d'une petite image de leçon.
  function imageDeDepart() {
    const cadreImage = creer('span', 'geste-image');
    poserLImage(cadreImage, 'images/positions/jounbi-seugui.webp', () => `<svg viewBox="${$('still0').querySelector('svg').getAttribute('viewBox')}" aria-hidden="true">${renderScene(frameAt(chrono, 0), cameraDe('miroir', true), { trails: 'none', ghost: false, labels: false, chrono })}</svg>`);
    return cadreImage;
  }
  // Les images de la bande, de la grille et des entrées : l'élève, ou les bâtons avec le réglage « Bâtons ». Refaites
  // seulement quand ce réglage change.
  let imagesPosees = null;
  function poserLesImages() {
    if (imagesPosees === eleve) return;
    imagesPosees = eleve;
    for (const b of [...bande.querySelectorAll('.pas'), ...grille.querySelectorAll('.tuile')]) {
      const boite = b.querySelector('.photo') ?? b;
      boite.querySelector('.geste-image')?.remove();
      boite.prepend(b.dataset.bout ? imageDeDepart() : imageDuGeste(mouvements[+b.dataset.i].id));
    }
    $('ouvrirListe').querySelector('.dessin').replaceChildren(imageDuGeste('t1-13'), imageDuGeste('t1-05'));
    $('ouvrirAide').querySelector('.dessin').replaceChildren(imageDeDepart(), imageDuGeste('t1-01'));
  }

  // La bande glisse pour garder le mouvement en cours au centre : jamais sous un doigt, ni dans les 2 s après son départ.
  // Elle ne fait jamais défiler la page (scrollTo sur la bande, pas scrollIntoView). Doux, sauf « Réduire les animations ».
  let doigt = false, leveA = -Infinity, aCentrer = null;
  const poser = () => { doigt = true; };
  const lever = () => { if (doigt) { doigt = false; leveA = performance.now(); } };
  bande.addEventListener('touchstart', poser, { passive: true });
  bande.addEventListener('mousedown', poser);
  bande.addEventListener('touchend', lever);
  bande.addEventListener('touchcancel', lever);
  addEventListener('mouseup', lever);
  function centrer() {
    if (!aCentrer || doigt || performance.now() - leveA < 2000) return;
    bande.scrollTo({ left: aCentrer.offsetLeft - (bande.clientWidth - aCentrer.offsetWidth) / 2, behavior: reduit ? 'auto' : 'smooth' });
    aCentrer = null;
  }

  // La part de la scène qu'on voit entre le haut de l'écran et la barre d'onglets (1 : entière).
  function partEnVue() {
    const s = cadre.getBoundingClientRect(), bas = document.querySelector('.onglets').getBoundingClientRect().top;
    return (Math.min(s.bottom, bas) - Math.max(s.top, 0)) / s.height;
  }
  // La largeur du dernier « resize », et si la scène était en vue (au moins à moitié) avant lui.
  let largeur = innerWidth, sceneEnVue = false;

  function tick(ts) {
    if (innerWidth === largeur) sceneEnVue = partEnVue() >= 0.5;
    if (last === null) last = ts;
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    if (playing) {
      // Écart voulu avec la page : le mouvement joué est cherché à bornes exactes (début compris, fin
      // exclue), pas par segAt. La page cherchait à `t` avec segAt, dont la tolérance d'un milliardième
      // répond « le mouvement suivant » quand une image tombe juste avant la fin (durées multiples de
      // 1/60 s, fréquent à 60 ou 120 Hz) : « Répéter le mouvement » ne rebouclait pas (vu au banc, une
      // fois sur dix). La correction d'alors cherchait un millionième avant `t`, mais au début d'un
      // mouvement (clic dans la liste, ou après un rebouclage) c'était alors le précédent : la
      // répétition d'un mouvement autre que le premier rejouait le précédent, puis le premier (vu au
      // banc au lot K16, mouvement 3 et retour Baro).
      const before = t, mBefore = [...mouvements, chrono.arrivee].find((mv) => mv && before >= mv.t0 && before < mv.t1);
      t += dt * speed;
      if (stopAt !== null && t >= stopAt) { t = stopAt; stopAt = null; playing = false; }
      else if (repeat && mBefore && t >= mBefore.t1) { t = mBefore.t0; }
      if (t >= TOTAL) { t = TOTAL; playing = false; }
      dirty = true;
    }
    if (dirty || figure?.aRedessiner()) { dirty = false; render(); }
    centrer();
    rafId = requestAnimationFrame(tick);
  }

  function play() { if (t >= TOTAL - 1e-6) t = 0; playing = !playing; stopAt = null; dirty = true; }
  // Toucher un mouvement le joue une fois, par cette seule fonction. Le retour Baro va jusqu'au bout.
  function jouer(m) { t = m.t0; stopAt = repeat ? null : m.fin ? TOTAL : m.t1 - AVANT_T1; playing = true; dirty = true; }
  // La marge passe AVANT_T1 : arrêté par la bande un centième avant la fin, « Temps → » doit jouer le temps suivant.
  function next() { const nb = BOUNDS.find((b) => b > t + AVANT_T1 + 1e-4); if (nb !== undefined) { stopAt = nb; playing = true; dirty = true; } }
  function prevT() { const pb = [...BOUNDS].reverse().find((b) => b < t - 0.05); t = pb === undefined ? 0 : pb; playing = false; stopAt = null; dirty = true; }
  function goTo(tt) { t = tt; playing = false; stopAt = null; dirty = true; }

  // La première ouverture peut figer l'écran une seconde ou deux, et le bouton est visible : deux appuis impatients
  // s'annuleraient. Un appui resté en attente plus de 400 ms n'arrête jamais une lecture.
  $('play').addEventListener('click', (e) => { if (!(playing && performance.now() - e.timeStamp > 400)) play(); });
  $('next').addEventListener('click', next);
  $('prev').addEventListener('click', prevT);
  // La vitesse retenue : Poomsae s'ouvre à la dernière touchée, et le bouton allumé la dit.
  const boutonsDeVitesse = racine.querySelectorAll('[data-speed]');
  const allumerLaVitesse = () => boutonsDeVitesse.forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.speed === speed)));
  allumerLaVitesse();
  boutonsDeVitesse.forEach((b) => b.addEventListener('click', () => {
    speed = +b.dataset.speed;
    choisirLaVitesse(speed);
    allumerLaVitesse();
  }));
  const VUES = [...racine.querySelectorAll('[data-cam]')].map((b) => b.dataset.cam);
  racine.querySelectorAll('[data-cam]').forEach((b) => b.addEventListener('click', () => {
    vue = b.dataset.cam;
    alaMain = true;
    camera = cameraDe(vue, camera.follow);
    racine.querySelectorAll('[data-cam]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    dirty = true; refreshStills();
  }));
  $('follow').addEventListener('change', (e) => { camera = { ...camera, follow: e.target.checked }; dirty = true; refreshStills(); });
  $('repeat').addEventListener('click', () => { repeat = !repeat; $('repeat').setAttribute('aria-pressed', String(repeat)); });
  $('voice').addEventListener('change', (e) => { voice = e.target.checked; if (voice) say('un, deux'); });
  $('scrub').addEventListener('input', (e) => { goTo(e.target.value / 1000 * TOTAL); });
  // Une touche de la bande ou une tuile de la grille.
  function choisir(b) {
    if (b.dataset.bout === 'depart') goTo(0);
    else jouer(b.dataset.bout ? chrono.arrivee : mouvements[+b.dataset.i]);
    // La page ne remonte que si plus de 80 px du haut de la scène sont sortis de l'écran.
    if (cadre.getBoundingClientRect().top < -80) cadre.closest('.panel').scrollIntoView({ block: 'start' });
  }
  bande.addEventListener('click', (e) => { const b = e.target.closest('.pas'); if (b) choisir(b); });
  grille.addEventListener('click', (e) => {
    const b = e.target.closest('.tuile');
    if (!b) return;
    $('liste-feuille').close();
    choisir(b);
  });

  const feuilles = installerLesFeuilles(racine, { scene: cadre, redessiner });
  const ouvre = (bouton, id, preparer) => $(bouton).addEventListener('click', () => {
    preparer?.();
    feuilles.ouvrir($(id), $(bouton));
  });
  ouvre('ouvrirVue', 'vue-feuille', () => {
    const ti = t, f = frameAt(chrono, ti);
    imagesDesVues ??= imagesDeFeuille('[data-cam] .photo');
    imagesDesVues.forEach((image, i) => {
      image.montrer(false);
      image.batons.innerHTML = renderScene(f, cameraDe(VUES[i], false), { trails: 'none', ghost: false, labels: false, chrono });
    });
    aFaire = imagesDesVues.map((image, i) => () => dessinerVue(image, VUES[i], ti));
  });
  ouvre('ouvrirListe', 'liste-feuille', () => marquerLeCourant(grille, lastMv ?? null));
  ouvre('ouvrirSol', 'sol-feuille');
  ouvre('ouvrirAide', 'aide-feuille', () => {
    const m = mouvements[0];
    imagesDeLAide ??= imagesDeFeuille('[data-aide]');
    imagesDeLAide.forEach((image, i) => {
      image.montrer(false);
      image.batons.innerHTML = batonsDeLImage(m, i);
    });
    aFaire = imagesDeLAide.map((image, i) => () => dessinerLecon(image, m, i));
  });
  for (let i = 0; i < 3; i++) $('still' + i).addEventListener('click', () => { if (stillsFor) goTo(stillTimes(stillsFor)[i]); });
  document.addEventListener('keydown', (e) => {
    if (!actif || racine.querySelector('dialog[open]')) return; // les flèches et l'espace : sur cet écran, aucune feuille ouverte
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input') return;
    if (e.key === ' ' && tag !== 'button' && tag !== 'summary') { e.preventDefault(); play(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prevT(); }
  });
  // À la rotation, le navigateur peut faire glisser la page sous la scène (il garde à l'écran ce qu'il voyait au
  // milieu) : si elle était en vue, elle y revient entière. Seule la rotation change la largeur : la barre de Safari qui
  // se replie ne change que la hauteur, et la page ne bouge pas.
  addEventListener('resize', () => {
    dirty = true;
    if (innerWidth === largeur) return;
    largeur = innerWidth;
    if (actif && sceneEnVue && partEnVue() < 0.99) cadre.scrollIntoView({ block: 'start', behavior: 'instant' });
  });

  return {
    racine,
    // Relance la boucle (écran affiché). Une seule boucle à la fois.
    reprendre() {
      if (actif) return;
      actif = true; last = null; dirty = true; alaMain = false;
      lireLeChoix();
      poserLesImages();
      aCentrer = bande.querySelector('[aria-current="true"]'); // un écran caché perd le défilement de sa bande
      rafId = requestAnimationFrame(tick);
    },
    // Coupe la boucle, la lecture en cours et la voix (écran quitté).
    arreter() {
      actif = false; playing = false; stopAt = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      figure?.rendre(cadre); // la toile est à toute l'app : elle ne reste pas dans un écran quitté
      $('figMessage').textContent = '';
      if (canSpeak) { try { speechSynthesis.cancel(); } catch (_e) { /* rien à couper */ } }
    },
  };
}
