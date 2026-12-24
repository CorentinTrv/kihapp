// Kihapp, ecrans/ecran_allume.js (lot DD2) : garder l'écran du téléphone allumé.
// Un module à part pour resservir ailleurs (la lecture d'Il Jang, plus tard). Rien ici ne touche au DOM : on demande le
// « verrou d'écran » du navigateur, on le rend, et on dit si l'écran risque de s'éteindre.
//
// Trois pièges, à la main :
//  - la demande se fait dans un toucher et sa réponse arrive plus tard : si on a rendu entre-temps, le verrou reçu est
//    relâché aussitôt, sinon l'écran resterait allumé pour rien ;
//  - le téléphone peut reprendre le verrou page visible : on le redemande une seule fois ;
//  - la demande peut être refusée (économie d'énergie) : on le retient pour le dire à l'élève.

let jeton = 0; // avance à chaque demande et à chaque rendu : une réponse dont le numéro a vieilli ne compte plus
let verrou = null;
let refuse = false;

/** Vrai si l'écran risque de s'éteindre : le téléphone n'a pas de verrou d'écran, ou il vient d'en refuser un. */
export const ecranPeutSEteindre = () => !navigator.wakeLock || refuse;

/** Demande le verrou d'écran. `auRefus` est appelé si le téléphone dit non, même en retard. */
export function garderLEcranAllume(auRefus = () => {}) {
  rendreLEcran();
  if (navigator.wakeLock) demander(jeton, auRefus, true);
}

/** Rend le verrou d'écran s'il y en a un, et annule une demande en cours. */
export function rendreLEcran() {
  jeton += 1;
  verrou?.release().catch(() => {});
  verrou = null;
}

async function demander(moi, auRefus, peutRedemander) {
  let recu;
  try {
    recu = await navigator.wakeLock.request('screen');
  } catch {
    refuse = true;
    auRefus();
    return;
  }
  if (moi !== jeton) {
    recu.release().catch(() => {});
    return;
  }
  refuse = false;
  verrou = recu;
  recu.addEventListener('release', () => {
    if (moi !== jeton) return; // c'est nous qui l'avons rendu
    verrou = null;
    if (peutRedemander && document.visibilityState === 'visible') demander(moi, auRefus, false);
  });
}
