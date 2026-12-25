// Kihapp, moteur/vue.js (v21) : la vue montrée dans la grande scène du poomsae. Module pur : ni DOM, ni horloge.
//
// En Miroir, caméra posée dans la salle, l'élève s'éloigne de nous aux 17 et 18 : ses poings sont cachés. La vue
// « De côté », qui existe déjà, les montre et garde le point de départ dans l'image. La salle ne tourne pas : on change
// de place, une fois à l'aller, une fois au retour. La règle ne lit que le mouvement montré : pause, curseur, « Temps »
// et « Répéter » donnent toujours la même vue.
const DE_COTE = [17, 18];

// vue : le bouton choisi ; suit : la case ; m : le mouvement de l'image (frameAt(...).m, null au départ) ;
// alaMain : l'élève a touché un bouton de vue depuis l'ouverture de l'écran, son choix gagne. Rend la vue à donner au
// personnage et aux bâtons de la grande scène (les trois petites images sous la scène gardent le bouton choisi).
export function vueMontree(vue, suit, m, alaMain = false) {
  return vue === 'miroir' && !suit && !alaMain && !!m && DE_COTE.includes(m.numeroKukkiwon) ? 'cote' : vue;
}
