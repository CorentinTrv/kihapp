// Kihapp, moteur/figure.js (v19, partie C) : qui montre le geste dans la grande scène du poomsae, le personnage ou
// le bonhomme en bâtons, et pourquoi. Module pur : ni DOM, ni stockage, ni horloge. La glu mesure, ce module décide.

// Retour arrière en une ligne : false, puis le numéro de cache suivant. L'app ne demande alors plus rien du personnage ;
// le service worker, lui, télécharge et garde toujours ses deux données.
export const PERSONNAGE_DISPONIBLE = true;
// La case « La caméra tourne avec toi » au départ, pour le personnage. Les bâtons partent toujours case cochée.
export const CAMERA_SUIT_AU_DEPART = false;

const CHOIX_FIGURE = ['auto', 'personnage', 'batons'];

/** Le choix enregistré sur le téléphone ; absent ou inconnu, il vaut « auto ». */
export const preferenceLue = (valeur) => (CHOIX_FIGURE.includes(valeur) ? valeur : 'auto');

// Les vitesses de Poomsae (les boutons ×¼, ×½, ×1), écrites comme dans leur attribut data-speed.
const VITESSES = ['0.25', '0.5', '1'];

/** La vitesse enregistrée sur le téléphone, en nombre ; absente ou inconnue, elle vaut ×½. */
export const vitesseLue = (valeur) => (VITESSES.includes(String(valeur)) ? Number(valeur) : 0.5);

/**
 * Rend { figure: 'personnage' | 'batons', raison }.
 * enPanne : null si tout va ; 'lent' si le téléphone ne suit pas (seul « Automatique » y renonce) ; toute autre
 * valeur (shader refusé, données absentes, exception au dessin, contexte graphique perdu) met les bâtons à tout le
 * monde, tant qu'elle dure.
 */
export function choisirFigure({ disponible = PERSONNAGE_DISPONIBLE, preference, webgl2, mouvementReduit, enPanne }) {
  const batons = (raison) => ({ figure: 'batons', raison });
  const choix = preferenceLue(preference);
  if (!disponible) return batons('indisponible');
  if (choix === 'batons') return batons('choix');
  if (!webgl2) return batons('sans-webgl2');
  if (enPanne && enPanne !== 'lent') return batons('panne');
  if (choix === 'personnage') return { figure: 'personnage', raison: 'choix' };
  if (mouvementReduit) return batons('mouvement-reduit');
  if (enPanne === 'lent') return batons('lent');
  return { figure: 'personnage', raison: 'auto' };
}

/** La case « La caméra tourne avec toi » à la première ouverture de l'onglet, d'après la figure montrée. */
export const suitAuDepart = (figure) => figure !== 'personnage' || CAMERA_SUIT_AU_DEPART;

// ---- Trop lent ? ------------------------------------------------------------------------------------------------
// iOS n'annonce pas l'économie d'énergie à une page : on la reconnaît à ses 30 images par seconde.
const IMAGES_A_JUGER = 90, IMAGES_DE_CHAUFFE = 30, PAUSE_MS = 250, ECART_LENT_MS = 28;

/**
 * ecarts : les millisecondes entre deux images, pendant la lecture seulement, dans l'ordre. Les pauses (plus de
 * 250 ms) ne comptent pas, les 30 premières images non plus. Rend 'attendre' tant qu'il y en a moins de 90, puis
 * 'lent' ou 'fluide' d'après la médiane des 60 dernières.
 */
export function jugeDeCadence(ecarts) {
  const images = ecarts.filter((e) => e <= PAUSE_MS);
  if (images.length < IMAGES_A_JUGER) return 'attendre';
  const tries = images.slice(IMAGES_DE_CHAUFFE - IMAGES_A_JUGER).sort((a, b) => a - b);
  const mediane = (tries[Math.floor((tries.length - 1) / 2)] + tries[Math.floor(tries.length / 2)]) / 2;
  return mediane > ECART_LENT_MS ? 'lent' : 'fluide';
}
