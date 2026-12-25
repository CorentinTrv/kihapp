// Kihapp, ecrans/ecouter.js (lot S1) : dire un mot coréen, d'une voix fabriquée par ordinateur.
// boutonEcouter(mot) rend le haut-parleur d'un mot et la ligne qui se lit dessous si le son ne part pas ;
// arreterLeMot() coupe le mot en cours (écran quitté, question suivante). La page cachée le coupe d'elle-même.
//
// Un lecteur NEUF à chaque toucher, jamais gardé d'un mot à l'autre (sur iPhone, un lecteur gardé devient muet au bout
// d'un moment), et un seul à la fois. Les fichiers sont ./audio/<id>.mp3 ; sw.js les garde hors ligne et vérifie leur
// contenu, on ne le refait pas ici.

import { creer } from './session.js';

/** À faux : ni bouton, ni mention, ni « La voix » dans Sources, les écrans sont ceux d'avant les sons. */
export const SONS_DISPONIBLES = true;

const PHRASE_SANS_RESEAU = "Ce mot n'est pas encore dans ton téléphone. Réessaie avec Internet.";
const PHRASE_PAS_PARTI = "Le son n'est pas parti. Touche encore.";
const DELAI_MS = 3000; // au bout de ce temps, rien n'est parti : on le dit

// Le haut-parleur : une onde au repos, deux pendant la lecture (styles.css choisit).
const ICONE = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M3.5 9h3.5l5-4.5v15L7 15H3.5z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path class="onde-lecture" d="M18 5.5a9.5 9.5 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';

let enCours = null; // le mot touché : { bouton, ctx, depart, minuterie }
let phrase = null; // la ligne qui porte une phrase d'erreur ; elle se vide au toucher suivant

/** Coupe le mot en cours, ferme son lecteur et rend la session audio. Sans mot en cours, ne fait rien. */
export function arreterLeMot() {
  if (!enCours) return;
  const { bouton, ctx, minuterie } = enCours;
  enCours = null;
  clearTimeout(minuterie);
  bouton.classList.remove('en-lecture');
  if (navigator.audioSession) navigator.audioSession.type = 'auto';
  ctx?.close().catch(() => {});
}

globalThis.document?.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') arreterLeMot();
});

// Le son n'est pas parti : lecteur fermé, et la phrase sous le mot. Un toucher arrivé depuis l'emporte : on se tait.
function echouer(lecture, ligne, texte) {
  if (enCours !== lecture) return;
  arreterLeMot();
  ligne.textContent = texte;
  phrase = ligne;
}

async function dire(mot, bouton, ligne) {
  arreterLeMot();
  if (phrase) phrase.textContent = '';
  const lecture = { bouton, ctx: null, depart: null, minuterie: null };
  enCours = lecture;
  lecture.minuterie = setTimeout(() => {
    // Parti : l'horloge du son a avancé depuis le départ. Sinon (resume() muet, contexte interrompu, horloge figée,
    // serveur muet), rien ne s'entend.
    const { ctx, depart } = lecture;
    if (depart === null || ctx.state !== 'running' || ctx.currentTime <= depart) echouer(lecture, ligne, PHRASE_PAS_PARTI);
  }, DELAI_MS);
  bouton.classList.add('en-lecture');
  try {
    // La session « playback » avant le contexte, sans quoi le bouton silencieux de l'iPhone coupe tout. Tout ceci dans le
    // toucher, avant le premier await ; et rien n'attend resume() ni close() : sur iPhone, la réponse peut ne jamais venir.
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    const ctx = new AudioContext();
    lecture.ctx = ctx;
    ctx.resume().then(() => { if (enCours !== lecture) return ctx.close(); }).catch(() => {});
    const reponse = await fetch(`./audio/${mot.id}.mp3`).catch(() => null);
    if (!reponse) return echouer(lecture, ligne, PHRASE_SANS_RESEAU);
    if (!reponse.ok) return echouer(lecture, ligne, PHRASE_PAS_PARTI);
    const tampon = await ctx.decodeAudioData(await reponse.arrayBuffer());
    if (enCours !== lecture) return; // un autre toucher depuis : cette réponse est jetée
    const source = ctx.createBufferSource();
    source.buffer = tampon;
    source.connect(ctx.destination);
    source.onended = () => { if (enCours === lecture) arreterLeMot(); };
    source.start();
    lecture.depart = ctx.currentTime;
  } catch {
    echouer(lecture, ligne, PHRASE_PAS_PARTI);
  }
}

/** Le haut-parleur d'un mot du vocabulaire : { bouton, ligne } à placer par l'écran, la ligne restant vide sans erreur. */
export function boutonEcouter(mot) {
  const bouton = creer('button', 'ecouter');
  bouton.type = 'button';
  bouton.setAttribute('aria-label', `Écouter ${mot.fftda}`);
  bouton.innerHTML = ICONE;
  const ligne = creer('p', 'ecouter-erreur');
  ligne.setAttribute('role', 'status');
  bouton.addEventListener('click', () => dire(mot, bouton, ligne));
  return { bouton, ligne };
}
