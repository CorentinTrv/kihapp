// Kihapp, moteur/tirage.js (v24) : le tirage de l'épreuve Techniques, une technique de bras et une de jambes. Module PUR :
// le hasard est l'alea reçu (moteur/aleatoire.js), jamais Math.random.

import { choisir } from './aleatoire.js';

/**
 * Rend { bras, jambes } tirés dans les deux listes. Jamais deux fois de suite la même technique, de chaque côté à part (les
 * autres à chances égales) : chaque toucher change les deux lignes. `precedent` : le tirage d'avant, ou null. Une liste null
 * (famille incomplète) rend null.
 */
export function tirerEpreuve({ bras, jambes, precedent, alea }) {
  const tirer = (liste, avant) => liste && choisir(liste.filter((technique) => technique !== avant), alea);
  return { bras: tirer(bras, precedent?.bras), jambes: tirer(jambes, precedent?.jambes) };
}
