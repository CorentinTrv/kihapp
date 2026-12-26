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
// ni technique ni numéro) : le titre de la liste compte les mouvements du contenu, un
// mouvement à coup de pied (14 et 16) porte deux techniques dans son nom et montre sa
// frappe à l'image 2.
//
// initialiserPoomsae(racine) : à appeler à chaque affichage de l'écran. Le
// premier appel construit tout ; les suivants relancent seulement la boucle.
// arreterPoomsae() : à appeler quand on quitte l'écran (coupe la boucle
// requestAnimationFrame, la lecture en cours et la voix).

import { construireSegments, frameAt, Q_FRAPPE } from '../animation/chronologie.js';
import { clamp, D } from '../animation/geometrie.js';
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
import { aWebgl2, chargerLaFigure, montreLEleve } from './gestes.js';
import { choisirLaVitesse, figurePreferee, vitessePreferee } from './session.js';

let ecran = null; // l'écran construit (un seul dans l'app)

const MESSAGE_LENT = 'Bonhomme en bâtons pour l\'instant : ton téléphone ralentit ou économise sa batterie. Tu peux garder l\'élève dans Réglages.';

// Un élément du vocabulaire par son id ; échoue tôt s'il manque (un test le garantit).
function voc(id) {
  const e = VOCABULAIRE.find((x) => x.id === id);
  if (!e) throw new Error(`poomsae : « ${id} » est absent du vocabulaire`);
  return e;
}

// Un coup de poing (…jileugui) ou un blocage : le bandeau des temps ne les nomme pas pareil.
// Le retour Baro (m.fin) n'a pas de technique : ni l'un ni l'autre.
const estCoup = (m) => !m.fin && m.technique.endsWith('jileugui');
const NUMERO_DU_TEMPS = { B: 1, C: 2 };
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

// Le libellé d'un temps (sans son numéro) : « Prépare, pendant le pas », « Frappe »...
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

// Le sous-titre d'un mouvement : graphie FFTDA de la technique, puis de la position. Ni le côté ni la précision.
// Dans la liste, la ligne 2 ne porte que la position et la précision a sa propre ligne, en petit.
const nomDuMouvement = (m) => (m.fin ? `${voc('jounbi-seugui').fftda}, retour à la position de départ` : `${techniqueAffichee(m).fftda} · ${voc(m.position).fftda}`);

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
  const { segs, total: TOTAL, bornes: BOUNDS, mouvements } = chrono;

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
  let lastSeg = null, lastMv, stillsFor, boutonPeint = null;
  let actif = false, rafId = null;

  /* Bandeau des temps, images fixes, textes, voix */
  function cellLabel(m, ph) {
    if (!m) return 'Départ';
    if (ph === 'H') return 'Tiens';
    return `<b>${NUMERO_DU_TEMPS[ph]}</b>${libelleDuTemps(m, ph)}`;
  }
  function phName(s) {
    if (!s.m) return 'Départ';
    if (s.ph === 'H') return 'Tiens';
    return `${NUMERO_DU_TEMPS[s.ph]} · ${libelleDuTemps(s.m, s.ph)}`;
  }
  const canSpeak = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  if (!canSpeak) $('voiceLab').hidden = true;
  function say(txt) {
    if (!voice || !canSpeak) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'fr-FR'; u.rate = 1.05; speechSynthesis.speak(u); } catch (_e) { /* la voix est un confort, jamais bloquante */ }
  }
  const strip = $('strip'), stillsEl = $('stills');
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
    const ts = stillTimes(m), modes = ['none', 'B', 'C'];
    // Le libellé de l'image 2 dit ce que fait le bras (le pied, au coup de pied ; le demi-tour, au retour Baro).
    const bras = m.fin ? 'Le demi-tour' : m.kick ? 'Le coup de pied' : !estCoup(m) ? 'Bras préparés' : m.foot ? 'Le bras se relâche devant' : 'Le bras monte au centre';
    const coup = m.fin ? 'Baro' : 'le coup';
    const caps = ['<b>1 · Avant</b>', `<b>2 · ${bras}</b>`, m.foot ? `<b>3 · Pied posé</b>, ${coup}` : '<b>3 · Le coup</b>'];
    for (let i = 0; i < 3; i++) {
      const f = frameAt(chrono, ts[i]);
      $('still' + i).querySelector('svg').innerHTML = renderScene(f, camera, { trails: modes[i], ghost: false, labels: false, chrono });
      $('stillc' + i).innerHTML = caps[i];
    }
  }

  function renderUI(f) {
    const s = f.s, m = f.m;
    if (m !== lastMv) {
      lastMv = m;
      // Le retour Baro n'a ni technique ni numéro : son nom est celui du commandement « Baro », numéro 0 comme le départ.
      const technique = m && (m.fin ? voc('baro') : techniqueAffichee(m));
      $('mvTitle').innerHTML = m ? `<span class="n">${m.fin ? 0 : m.numeroKukkiwon}</span>${technique.fftda} <span style="font-weight:500;color:var(--k-texte2)">${technique.hangeul}</span>` : '<span class="n">0</span>Départ';
      $('mvSub').textContent = m ? nomDuMouvement(m) : `${voc('tchoumbi').fftda}, position prête`;
      const cells = segs.filter((x) => x.m === m);
      strip.innerHTML = cells.map((c) => `<div class="cell ${c.ph}" data-i="${segs.indexOf(c)}" style="flex-grow:${(c.t1 - c.t0).toFixed(2)}">${cellLabel(m, c.ph)}</div>`).join('') + '<div class="head" id="head"></div>';
      // « false » au départ (la page écrivait « null », que les lecteurs d'écran prennent pour « vrai »)
      racine.querySelectorAll('.mvbtn').forEach((b) => b.setAttribute('aria-current', String(!!m && +b.dataset.i === mouvements.indexOf(m))));
      renderStills(m);
    }
    if (s !== lastSeg) {
      const wasPlaying = playing && lastSeg !== null;
      lastSeg = s;
      const chip = $('chip');
      chip.textContent = phName(s);
      chip.className = 'chip ' + s.ph;
      $('caption').innerHTML = m ? m.txt[s.ph] : TAEGEUK_IL_JANG.departTexte;
      strip.querySelectorAll('.cell').forEach((c) => c.classList.toggle('on', +c.dataset.i === segs.indexOf(s)));
      if (wasPlaying && m) { if (s.ph === 'B') say('un'); else if (s.ph === 'C') say('deux'); }
    }
    if (m) { const ts = stillTimes(m); for (let i = 0; i < 3; i++) $('still' + i).setAttribute('aria-current', String(Math.abs(t - ts[i]) < 0.03)); }
    const cells = segs.filter((x) => x.m === m), a = cells[0].t0, b = cells[cells.length - 1].t1;
    const head = $('head');
    if (head) { const w = strip.clientWidth - 32; head.style.left = (16 + clamp((t - a) / (b - a), 0, 1) * w - 1) + 'px'; }
    $('scrub').value = Math.round(t / TOTAL * 1000);
    peindreBouton(playing ? 'pause' : (t >= TOTAL - 1e-6 ? 'revoir' : 'regarder'));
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

  // Les trois petites images avec l'élève : dans chaque bouton, une toile 2D et ses flèches, à la place des bâtons. La
  // vue est celle de la leçon (personnage/regle.js) sur la direction finale du mouvement, la même pour les trois : les
  // boutons de vue et la case n'y changent rien.
  const vignettes = [0, 1, 2].map((i) => {
    const toile = document.createElement('canvas'), fleches = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    toile.width = toile.height = COTE_VIGNETTE;
    fleches.setAttribute('viewBox', `0 0 ${CADRE_FLECHES} ${CADRE_FLECHES}`);
    fleches.setAttribute('aria-hidden', 'true');
    fleches.setAttribute('class', 'fleches');
    const bouton = $('still' + i), batons = bouton.querySelector('svg');
    bouton.append(toile, fleches);
    return { toile, fleches, batons };
  });
  function montrerVignette(i, oui) {
    const { toile, fleches, batons } = vignettes[i];
    toile.style.display = fleches.style.display = oui ? '' : 'none';
    batons.style.display = oui ? 'none' : '';
  }
  // Le mouvement et le thème dessinés, et combien d'images sont faites : une seule par image à l'écran.
  let faites = { m: null, nuit: null, n: 0 };
  function oublierVignettes() {
    faites = { m: null, nuit: null, n: 0 };
    vignettes.forEach((_, i) => montrerVignette(i, false));
  }
  oublierVignettes();
  // Un point du monde vers le cadre des flèches, avec la caméra de la petite image : [x, y, profondeur].
  function projection(camera) {
    const { vp } = matriceCamera(camera, 1), demi = CADRE_FLECHES / 2;
    return (w) => {
      const r = (k) => vp[k] * w[0] + vp[4 + k] * w[1] + vp[8 + k] * w[2] + vp[12 + k];
      return [demi + demi * r(0) / r(3), demi - demi * r(1) / r(3), r(3)];
    };
  }
  function dessinerVignettes() {
    const m = stillsFor;
    if (!m) return;
    // Une image fixe, comme en leçon : « Réduire les animations » et un téléphone lent ne l'enlèvent pas. Une panne, si.
    const panne = figure?.enPanne() ?? null;
    if (!figure || !eleve || (panne && panne !== 'lent')) {
      if (faites.n) oublierVignettes();
      return;
    }
    if (faites.m !== m || faites.nuit !== figure.nuit()) faites = { m, nuit: figure.nuit(), n: 0 };
    const i = faites.n;
    if (i === 3) return;
    const ti = stillTimes(m)[i], v = vueDuMouvement(m), cap = frameAt(chrono, m.tm1).th;
    const camera = figure.vignette(vignettes[i].toile, chrono, ti, {
      paumes, camera: (x) => ({ ...cameraDuPersonnage('miroir', true, x), yaw: (cap + v.off) * D, haut: v.el * D, miroir: v.flip }),
    });
    if (!camera) { montrerVignette(i, false); return; } // les bâtons, jamais l'image du mouvement d'avant
    vignettes[i].fleches.innerHTML = flechesDuPersonnage(chrono, m, i, projection(camera), ti);
    montrerVignette(i, true);
    faites.n += 1;
    stillsEl.dataset.vignettes = `${m.id} ${faites.n}`; // pour le photographe et les bancs
    if (faites.n < 3) dirty = true;
  }

  function render() {
    const f = frameAt(chrono, t);
    dessinerVignettes(); // avant la grande scène, qui repeint la même toile 3D
    renderGrandeScene(f);
    $('map').innerHTML = renderMap(f, chrono);
    renderUI(f);
  }
  const refreshStills = () => { if (stillsFor) renderStills(stillsFor); };

  $('mvCount').textContent = `Les ${mouvements.length} mouvements`; // le nombre vient du contenu, jamais écrit en dur
  $('mvList').innerHTML = mouvements.map((m, i) => {
    const technique = techniqueAffichee(m);
    return `<li><button class="mvbtn" data-i="${i}" aria-current="false"><span class="n">${m.numeroKukkiwon}</span><span class="t"><b>${technique.fftda}</b><span class="ko">${technique.hangeul}</span><br><span class="fr">${voc(m.position).fftda}</span><br><small class="fr">${m.precision}</small></span></button></li>`;
  }).join('');

  function tick(ts) {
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
    rafId = requestAnimationFrame(tick);
  }

  function play() { if (t >= TOTAL - 1e-6) t = 0; playing = !playing; stopAt = null; dirty = true; }
  // La marge passe AVANT_T1 : arrêté par la liste un centième avant la fin, « Temps → » doit jouer le temps suivant.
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
  racine.querySelectorAll('[data-cam]').forEach((b) => b.addEventListener('click', () => {
    vue = b.dataset.cam;
    alaMain = true;
    camera = cameraDe(vue, camera.follow);
    racine.querySelectorAll('[data-cam]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    dirty = true; refreshStills();
  }));
  $('follow').addEventListener('change', (e) => { camera = { ...camera, follow: e.target.checked }; dirty = true; refreshStills(); });
  $('repeat').addEventListener('change', (e) => { repeat = e.target.checked; });
  $('voice').addEventListener('change', (e) => { voice = e.target.checked; if (voice) say('un, deux'); });
  $('scrub').addEventListener('input', (e) => { goTo(e.target.value / 1000 * TOTAL); });
  $('mvList').addEventListener('click', (e) => {
    const b = e.target.closest('.mvbtn');
    if (!b) return;
    const m = mouvements[+b.dataset.i];
    t = m.t0; stopAt = repeat ? null : m.t1 - AVANT_T1; playing = true; dirty = true;
    cadre.closest('.panel').scrollIntoView({ block: 'start' }); // la carte entière en haut : les vues, la scène, le bouton
  });
  for (let i = 0; i < 3; i++) $('still' + i).addEventListener('click', () => { if (stillsFor) goTo(stillTimes(stillsFor)[i]); });
  document.addEventListener('keydown', (e) => {
    if (!actif) return; // les flèches et l'espace ne servent qu'à cet écran
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input') return;
    if (e.key === ' ' && tag !== 'button') { e.preventDefault(); play(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prevT(); }
  });
  addEventListener('resize', () => { dirty = true; });

  return {
    racine,
    // Relance la boucle (écran affiché). Une seule boucle à la fois.
    reprendre() {
      if (actif) return;
      actif = true; last = null; dirty = true; alaMain = false;
      lireLeChoix();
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
