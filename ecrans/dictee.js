// Kihapp, ecrans/dictee.js (lot DD2) : l'écran #dictee, la dictée debout.
// Le téléphone est posé à trois mètres : il claque, écrit « 5, Ale Maki, gauche » en très grand, l'élève fait le mouvement de
// mémoire et attend le claquement suivant. Les règles sont dans moteur/dictee_seance.js, le temps dans moteur/dictee_lecteur.js ;
// ici, seulement l'écran, le son et les gestes du doigt.
//
// Les états : pret, decompte, dictee, pause, a-toi (Silence seulement), fin. Trois choses à retenir en lisant :
//  - l'horloge est celle du téléphone (performance.now), le son la suit : sans son, rien ne change à l'écran ;
//  - deux boucles : un tic de 100 ms programme les claquements, requestAnimationFrame dessine le texte ;
//  - tout ce qui coupe la dictée passe par interrompre() : toucher « Pause », page cachée, son perdu, téléphone figé.
//
// afficherDictee(racine) : à chaque affichage, toujours sur l'écran « prêt ». arreterDictee() : en quittant l'écran.

import { TAEGEUK_IL_JANG } from '../contenu/taegeuk_il_jang.js';
import { echantillons, SONS } from '../moteur/claquement.js';
import { avancer, commencer, mettreEnPause, reprendre } from '../moteur/dictee_lecteur.js';
import { affichage, figeDepuisTropLongtemps, lecteurDuNiveau, lignes, rythmeRetenu, sonDe, sonPerdu } from '../moteur/dictee_seance.js';
import { ecranPeutSEteindre, garderLEcranAllume, rendreLEcran } from './ecran_allume.js';
import { creer, enregistrer, etatCourant } from './session.js';

const PHRASES_DES_NIVEAUX = {
  nom: 'Le numéro et le nom. Gauche ou droite : le bras qui agit, pas le côté où tu tournes.',
  numero: 'Le numéro seul. À toi de retrouver le mouvement.',
  silence: "Les commandements, puis plus rien. Tu fais tout Il\u00a0Jang à ton rythme.",
};
const DECOMPTE = 10; // le temps de reculer de trois mètres
const DECOMPTE_DE_REPRISE = 5;
const GARDE_MS = 400; // après un changement d'état, un doigt qui rebondit ne touche pas le bouton arrivé à sa place
const VERROU_EN_SILENCE_MS = 180000; // en Silence, l'écran reste allumé trois minutes puis on le rend
const ESSAI_DU_SON_APRES_PERTE = 3; // secondes : un son perdu aussitôt après « Reprendre » n'est pas revenu, on continue à l'œil
const NOM = { max: 78, min: 52 }; // tailles en points des mots et du chiffre, à trois mètres
const CHIFFRE = { max: 200, min: 100 };

let ecran = null; // la section branchée (une seule dans l'app)
let ou = 'pret';
let niveau = 'nom'; // gardé jusqu'à la fermeture de l'app, jamais enregistré
let lecteur = null;
let depart = 0; // l'instant (s) où le décompte finit
let dernierTic = 0;
let depuisMs = 0; // le dernier changement d'état, en millisecondes
let son = null; // { ctx, sources, tampons, decalage, horlogeVue } ou null : pas de son
let sessionPrise = false; // navigator.audioSession mis sur « playback »
let debutDuSon = 0;
let perteDuSon = false; // la pause vient d'un son perdu
let repriseApresPerte = null;
let tic = null;
let image = null;
let minuterieDuVerrou = null;
let dernierDessin = '';

const maintenant = () => performance.now() / 1000;
const $ = (selecteur) => ecran.querySelector(selecteur);
const silence = () => niveau === 'silence';

/** La phrase de l'écran « En pause » : d'où l'élève repart, d'après l'événement de reprise du lecteur. */
export function phraseDeReprise(lecteurEnPause) {
  const k = lecteurEnPause.reprise;
  if (k === 0) return 'On reprend au début.';
  const evenement = lecteurEnPause.plan[k];
  const { numero, mots } = lignes(evenement, 'numero');
  if (evenement.mouvement === null && !lecteurEnPause.poomsae.apres.includes(evenement.audio)) return `On reprend à ${mots.join(' ')}.`;
  const cible = numero ? `au ${numero}` : `à ${mots.join(' ')}`;
  const position = numero === '1' ? 'en position de départ' : "dans la position d'avant";
  return `On reprend ${cible}. Remets-toi ${position} et attends le bruit.`;
}

// ---- le son ----------------------------------------------------------------------------

// Un contexte audio NEUF à chaque toucher de « Tester le son », « Commencer » et « Reprendre », l'ancien fermé avant.
// Rien n'attend resume() ni close() : sur iPhone, leur réponse peut ne jamais venir, et la dictée part quand même.
// La session « playback » doit être posée avant le contexte : sans elle, le bouton silencieux de l'iPhone coupe tout.
function ouvrirLeSon() {
  fermerLeSon();
  const s = { ctx: null, sources: new Set(), tampons: new Map(), decalage: null, horlogeVue: null };
  try {
    if (navigator.audioSession) {
      navigator.audioSession.type = 'playback';
      sessionPrise = true;
    }
    s.ctx = new AudioContext();
    // Si la réponse arrive après qu'on a fermé ou remplacé ce contexte, on le referme.
    s.ctx.resume().then(() => { if (son !== s) return s.ctx.close(); }).catch(() => {});
  } catch {
    return null;
  }
  return s;
}

function fermerLeSon() {
  if (sessionPrise) {
    sessionPrise = false;
    navigator.audioSession.type = 'auto';
  }
  if (!son) return;
  for (const source of son.sources) {
    source.stop();
    source.disconnect();
  }
  son.ctx.close().catch(() => {});
  son = null;
}

// Joue le claquement `nom` à l'instant `quand` de l'horloge audio. Un son qui échoue ne gêne pas la dictée.
function jouer(nom, quand) {
  try {
    let tampon = son.tampons.get(nom);
    if (!tampon) {
      const valeurs = echantillons(nom, son.ctx.sampleRate);
      tampon = son.ctx.createBuffer(1, valeurs.length, son.ctx.sampleRate);
      tampon.getChannelData(0).set(valeurs);
      son.tampons.set(nom, tampon);
    }
    const source = son.ctx.createBufferSource();
    source.buffer = tampon;
    source.connect(son.ctx.destination);
    source.start(quand);
    son.sources.add(source);
  } catch {
    fermerLeSon();
  }
}

// `quand` est un instant du lecteur (horloge du téléphone) ; le décalage le porte sur l'horloge audio.
function claquer(nom, quand) {
  if (son && son.decalage !== null) jouer(nom, quand + son.decalage);
}

// Accroche le son dès que son horloge avance (un contexte « running » à l'horloge figée ne l'est pas), puis le surveille.
// Vrai s'il faut mettre en pause.
function suivreLeSon(t) {
  if (!son) return false;
  const { ctx } = son;
  if (son.decalage === null) {
    if (ctx.state !== 'running') return false;
    if (son.horlogeVue === null || ctx.currentTime <= son.horlogeVue) {
      son.horlogeVue = ctx.currentTime;
      return false;
    }
    son.decalage = ctx.currentTime - t;
    for (const avant of [3, 2, 1]) if (depart - avant > t) claquer('commandement', depart - avant);
    return false;
  }
  if (!sonPerdu({ aDemarre: true, etat: ctx.state, horlogeAudio: ctx.currentTime, maintenant: t, decalage: son.decalage })) return false;
  if (repriseApresPerte !== null && t - repriseApresPerte < ESSAI_DU_SON_APRES_PERTE) {
    fermerLeSon(); // il n'est pas revenu : la dictée continue à l'œil, sans nouvelle pause
    return false;
  }
  return true;
}

function testerLeSon() {
  $('#dic-son-aide').hidden = false;
  son = ouvrirLeSon();
  // jouer() remet son à null si un son échoue : on le revérifie à chaque fois.
  SONS.forEach((nom, i) => { if (son) jouer(nom, son.ctx.currentTime + 0.05 + i * 0.7); });
}

// ---- les états ---------------------------------------------------------------------------

function montrer(nouveau) {
  ou = nouveau;
  depuisMs = performance.now();
  $('#dic-pret').hidden = ou !== 'pret';
  $('#dic-zone').hidden = ou !== 'decompte' && ou !== 'dictee' && ou !== 'a-toi';
  $('#dic-pause').hidden = ou !== 'pause';
  $('#dic-fin').hidden = ou !== 'fin';
  $('#dic-pause-bouton').hidden = ou === 'a-toi';
  $('#dic-fini').hidden = ou !== 'a-toi';
  majEcranQuiSEteint();
  window.scrollTo(0, 0);
  // Le focus va au titre de la page qui s'ouvre (VoiceOver le lit) : le bouton qu'on vient de toucher est caché.
  $(`#dic-${ou} h2`)?.focus({ preventScroll: true });
}

function majEcranQuiSEteint() {
  for (const p of ecran.querySelectorAll('.dic-eteint')) p.hidden = !ecranPeutSEteindre();
}

function marquerLePret() {
  for (const b of ecran.querySelectorAll('[data-niveau]')) b.setAttribute('aria-pressed', String(b.dataset.niveau === niveau));
  const rythme = rythmeRetenu(etatCourant().reglages?.rythme);
  for (const b of ecran.querySelectorAll('[data-dic-rythme]')) b.setAttribute('aria-pressed', String(Number(b.dataset.dicRythme) === rythme));
  $('#dic-niveau-phrase').textContent = PHRASES_DES_NIVEAUX[niveau];
  for (const e of ecran.querySelectorAll('.dic-sauf-silence')) e.hidden = silence();
  for (const e of ecran.querySelectorAll('.dic-silence-seul')) e.hidden = !silence();
  // L'encadré garde sa place : seul le texte du niveau y est visible, les boutons de niveau ne bougent pas sous le doigt.
  $('#dic-regle').classList.toggle('dic-muet', silence());
}

// Seule écriture de l'écran : le rythme, comme dans Réglages.
function choisirLeRythme(rythme) {
  const etat = etatCourant();
  enregistrer({ ...etat, reglages: { ...etat.reglages, rythme } });
  marquerLePret();
}

function arreterLesBoucles() {
  clearInterval(tic);
  cancelAnimationFrame(image);
  tic = image = null;
}

// Commencer (reprise : faux) ou Reprendre : tout part du toucher, le son et le verrou d'écran le demandent.
function lancer(reprise) {
  arreterLesBoucles();
  son = ouvrirLeSon();
  garderLEcranAllume(majEcranQuiSEteint);
  const t = maintenant();
  depart = t + (reprise ? DECOMPTE_DE_REPRISE : DECOMPTE);
  lecteur = reprise
    ? reprendre(lecteur, depart)
    : commencer(lecteurDuNiveau(TAEGEUK_IL_JANG, niveau, etatCourant().reglages?.rythme), depart);
  repriseApresPerte = reprise && perteDuSon ? t : null;
  perteDuSon = false;
  dernierTic = debutDuSon = t;
  dernierDessin = '';
  montrer('decompte');
  tic = setInterval(tourner, 100);
  dessiner();
}

// Programme les claquements qui tombent dans la demi-seconde à venir.
function tourner() {
  const t = maintenant();
  if (figeDepuisTropLongtemps(dernierTic, t)) return interrompre();
  if (suivreLeSon(t)) {
    perteDuSon = true;
    return interrompre();
  }
  dernierTic = t;
  const { lecteur: apres, aProgrammer } = avancer(lecteur, t);
  lecteur = apres;
  for (const e of aProgrammer) claquer(sonDe(e), e.quand);
}

function interrompre() {
  if (ou !== 'decompte' && ou !== 'dictee') return;
  const t = maintenant();
  // Téléphone figé : la pause date du dernier tic, sinon les claquements en retard passeraient tous d'un coup à la reprise.
  if (lecteur.etat === 'joue') lecteur = mettreEnPause(lecteur, figeDepuisTropLongtemps(dernierTic, t) ? dernierTic : t).lecteur;
  if (lecteur.etat !== 'pause' || lecteur.reprise === lecteur.plan.length) return terminer(); // plus rien à reprendre
  arreterLesBoucles();
  fermerLeSon();
  rendreLEcran();
  $('#dic-reprise').textContent = phraseDeReprise(lecteur);
  montrer('pause');
}

function terminer() {
  return silence() ? aToi() : finir();
}

function aToi() {
  arreterLesBoucles();
  fermerLeSon();
  montrer('a-toi');
  peindre({ mots: ['À toi'], atoi: true });
  minuterieDuVerrou = setTimeout(rendreLEcran, VERROU_EN_SILENCE_MS);
}

function finir() {
  arreterLesBoucles();
  fermerLeSon();
  clearTimeout(minuterieDuVerrou);
  rendreLEcran();
  montrer('fin');
}

// ---- le dessin ------------------------------------------------------------------------------

function dessiner() {
  image = requestAnimationFrame(dessiner);
  const t = maintenant();
  // Si le dessin passe avant le tic après un trou, il ne doit rien montrer du plan en retard.
  if (figeDepuisTropLongtemps(dernierTic, t)) return interrompre();
  const muet = !son || (son.decalage === null && t - debutDuSon > 1);
  if (ou === 'decompte') {
    const reste = Math.ceil(depart - t - 0.001); // sans la marge, 10,000000000000007 s'afficherait « 11 »
    if (reste > 0) return peindre({ ensuite: 'Mets-toi en place', chiffre: String(reste), muet });
    montrer('dictee');
  }
  if (ou !== 'dictee') return;
  const { phase, evenement } = affichage(lecteur, t);
  if (phase === 'fin') return finir();
  if (phase === 'a-toi') return aToi();
  if (!evenement) return peindre({ muet });
  const l = lignes(evenement, niveau);
  // En Silence, dès Sijak le moteur a tout dit : plus rien à mettre en pause.
  const sansPause = silence() && phase === 'maintenant' && evenement.index === lecteur.plan.length - 1;
  peindre({
    ensuite: phase === 'ensuite' ? 'Ensuite' : '',
    chiffre: l.numero,
    mots: l.numero || l.mots.length < 3 ? l.mots : [l.mots[0], l.mots.slice(1).join(' ')], // « Taegeuk », puis « Il Jang »
    cote: l.cote,
    francais: l.francais,
    kihap: l.kihap,
    inverse: phase === 'maintenant',
    sansPause,
    muet,
  });
}

// N'écrit que ce qui a changé : le texte ne bouge pas tant que rien ne change.
function peindre(vue) {
  const cle = JSON.stringify(vue);
  if (cle === dernierDessin) return;
  dernierDessin = cle;
  const poser = (selecteur, texte) => {
    $(selecteur).textContent = texte ?? '';
    $(selecteur).hidden = !texte;
  };
  $('#dic-ensuite').textContent = vue.ensuite ?? ''; // jamais caché : sa place est gardée, le reste ne saute pas
  poser('#dic-chiffre', vue.chiffre);
  $('#dic-mots').replaceChildren(...(vue.mots ?? []).map((mot) => creer('span', 'dic-mot', mot)));
  poser('#dic-cote', vue.cote);
  $('#dic-cote').className = `dic-mot dic-cote${vue.cote ? ` cote-${vue.cote}` : ''}`;
  poser('#dic-francais', vue.francais);
  $('#dic-kihap').hidden = !vue.kihap;
  $('#dic-sans-son').hidden = !vue.muet;
  $('#dic-zone').classList.toggle('dic-inverse', vue.inverse === true);
  $('#dic-zone').classList.toggle('dic-atoi', vue.atoi === true);
  $('#dic-pause-bouton').style.visibility = vue.sansPause ? 'hidden' : '';
  ajuster();
}

// Les plus grandes tailles qui tiennent, sans rien couper ni faire défiler : on part du maximum et on réduit jusqu'aux planchers.
function ajuster() {
  const zone = $('.dic-texte');
  const bloc = $('.dic-bloc');
  let nom = NOM.max;
  let chiffre = CHIFFRE.max;
  const poser = () => {
    zone.style.setProperty('--dic-nom', `${nom}px`);
    zone.style.setProperty('--dic-chiffre', `${chiffre}px`);
  };
  const deborde = () => bloc.offsetHeight > zone.clientHeight
    || [...zone.querySelectorAll('.dic-mot')].some((mot) => mot.scrollWidth > mot.clientWidth);
  poser();
  while ((nom > NOM.min || chiffre > CHIFFRE.min) && deborde()) {
    if (nom > NOM.min && (chiffre <= CHIFFRE.min || nom / NOM.max >= chiffre / CHIFFRE.max)) nom -= 2;
    else chiffre -= 4;
    poser();
  }
}

// ---- le branchement -------------------------------------------------------------------------

const GESTES = {
  'dic-tester': testerLeSon,
  'dic-commencer': () => lancer(false),
  'dic-pause-bouton': interrompre,
  'dic-reprendre': () => lancer(true),
  'dic-arreter': () => { fermerLeSon(); lecteur = null; montrer('pret'); },
  'dic-fini': finir,
  'dic-recommencer': () => montrer('pret'),
};

function brancher(racine) {
  ecran = racine;
  racine.addEventListener('click', (evenement) => {
    const cible = evenement.target.closest('button, a.bouton, summary');
    if (!cible) return;
    if (performance.now() - depuisMs < GARDE_MS) return evenement.preventDefault();
    if (cible.dataset.niveau) { niveau = cible.dataset.niveau; marquerLePret(); }
    else if (cible.dataset.dicRythme) choisirLeRythme(Number(cible.dataset.dicRythme));
    else GESTES[cible.id]?.();
  });
  // Écran verrouillé, autre app : on met en pause, et rien ne repart seul. Le contexte audio est fermé dans tous les états
  // (même après « Tester le son ») : le toucher suivant en crée un neuf.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      interrompre();
      fermerLeSon();
    } else if (ou === 'a-toi' && performance.now() - depuisMs < VERROU_EN_SILENCE_MS) {
      // En cachant la page, le téléphone a repris le verrou : on le redemande tant que les trois minutes d'« À toi » courent.
      garderLEcranAllume(majEcranQuiSEteint);
    }
  });
  // Téléphone tourné : ni l'instant, ni le son ne changent, seules les tailles se recalculent.
  addEventListener('resize', () => { if (!$('#dic-zone').hidden) ajuster(); });
}

export function afficherDictee(racine) {
  if (ecran !== racine) brancher(racine);
  arreterDictee();
  $('#dic-son-aide').hidden = true;
  marquerLePret();
  montrer('pret');
}

export function arreterDictee() {
  arreterLesBoucles();
  clearTimeout(minuterieDuVerrou);
  fermerLeSon();
  rendreLEcran();
  lecteur = null;
  ou = 'pret';
}
