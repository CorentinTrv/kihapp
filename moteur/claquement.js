// Kihapp, moteur/claquement.js (lot DD1)
// ====================================================================
// Module PUR : ni window, ni AudioContext, ni réseau, ni Math.random. Il calcule
// les échantillons des trois claquements de la dictée debout, des nombres entre
// -1 et 1 que l'écran n'aura plus qu'à donner au haut-parleur. Aucun fichier son.
//
// AUCUN import, exprès : la page d'essai du son recopie ce texte tel quel.
//
// Un claquement = un choc de bruit de 8 ms, puis deux notes qui s'éteignent.
// Fréquences hautes parce qu'un haut-parleur de téléphone perd vite sous 1 kHz.
// - mouvement : sec (2,1 et 3,3 kHz) ;
// - commandement : le même, plus grave (1,3 et 2,04 kHz) ;
// - kihap : deux claquements de mouvement à 110 ms d'écart.

export const SONS = ['mouvement', 'commandement', 'kihap'];

const CRETE = 0.9; // le plus fort échantillon, sous 1 pour ne jamais saturer
const DUREE = 0.09;
const ECART_KIHAP = 0.11; // du début du premier claquement au début du second
const CHOC = 0.008;
// Les notes restent pleines jusqu'à TENUE puis s'éteignent : le son porte plus loin à crête égale.
// Allonger l'une ou l'autre le fait porter davantage, mais tourner au bip.
const TENUE = 0.02;
const EXTINCTION = 0.035;
const MONTEE = 0.0005; // part de zéro : pas de « clic » au démarrage
const FONDU = 0.012; // les dernières millisecondes descendent jusqu'à zéro
const NOTES = { mouvement: [2100, 3300], commandement: [1300, 2040] };

function claquement([basse, haute], frequence) {
  const n = Math.round(DUREE * frequence);
  const son = new Float32Array(n);
  // Le bruit est adouci autour de la note basse : un commandement reste grave jusque dans son choc.
  const lissage = 1 - Math.exp((-2 * Math.PI * basse) / frequence);
  // Bruit à graine fixe (suite de Park et Miller) : les mêmes échantillons à chaque appel.
  let graine = 12345;
  let bruit = 0;
  for (let i = 0; i < n; i++) {
    const t = i / frequence;
    graine = (graine * 48271) % 2147483647;
    bruit += lissage * ((graine / 2147483647) * 2 - 1 - bruit);
    const choc = t < CHOC ? 2 * bruit * (1 - t / CHOC) : 0;
    const notes = Math.sin(2 * Math.PI * basse * t) + 0.6 * Math.sin(2 * Math.PI * haute * t);
    const enveloppeDesNotes = Math.min(1, t / CHOC) * Math.exp(-Math.max(0, t - TENUE) / EXTINCTION);
    const bords = Math.min(1, t / MONTEE, (n - 1 - i) / (FONDU * frequence));
    son[i] = bords * (choc + enveloppeDesNotes * notes);
  }
  const max = son.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  return son.map((x) => (x * CRETE) / max);
}

/** Les échantillons d'un des trois SONS à cette fréquence (celle de l'AudioContext), dans un Float32Array neuf. */
export function echantillons(son, frequence) {
  if (!SONS.includes(son)) throw new Error(`claquement : son inconnu « ${son} »`);
  if (!Number.isFinite(frequence) || frequence < 8000 || frequence > 192000) {
    throw new Error(`claquement : fréquence d'échantillonnage absurde « ${frequence} »`);
  }
  if (son !== 'kihap') return claquement(NOTES[son], frequence);
  const coup = claquement(NOTES.mouvement, frequence);
  const depart = Math.round(ECART_KIHAP * frequence);
  const double = new Float32Array(depart + coup.length);
  double.set(coup);
  double.set(coup, depart);
  return double;
}
