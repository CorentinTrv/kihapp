// Kihapp, app.js (lots K1, K13, K6, K9, K10, R7a, D2 et D3) : le routeur par ancre, puis le service worker.
// Montre la section d'écran dont l'id égale l'ancre, masque les autres.
// Une ancre vide ou inconnue ramène à #accueil.
// D3 : l'écran se choisit sur la partie de l'ancre avant « ? » ; ce qui suit (#defis?m=chrono&g=...) est un lien de défi, que
// l'écran des Défis lit lui-même (ecrans/defis.js).
// L'écran #poomsae anime en continu : on le lance quand il s'affiche et on
// l'arrête dès qu'on le quitte (sinon la boucle d'animation tourne pour rien).
// #lecon et #fin n'ont de sens qu'avec une leçon en cours ou qui vient de
// finir : sans elle (adresse tapée, rechargement), retour à l'accueil.
// D2 : #defi (la partie) et #defi-fin n'ont de sens qu'avec une partie lancée ou finie, sinon retour à #defis ; la barre d'onglets y est
// cachée comme sur #lecon et #fin, et quitter #defi, par quelque chemin que ce soit, arrête son horloge (arreterDefi).
// S1 : tout changement d'écran coupe le mot en cours d'écoute (arreterLeMot), avant que la dictée ne prenne la session audio.
// DD2 : #dictee (la dictée debout) s'ouvre toujours sur son écran prêt ; la quitter coupe le son et rend l'écran (arreterDictee).
// E2 : #examen-blanc montre toujours son écran de départ (rien à rouvrir) ; en le quittant, oublierExamenBlanc vide ses réponses ; la barre
// d'onglets et le bandeau de mise à jour y sont cachés comme en leçon.
// P2 : #pret (« Prêt pour l'examen ») s'ouvre depuis le résumé de l'accueil et reste sous l'onglet Apprendre.
// R7a : le corps de la page porte l'écran montré (data-ecran, que styles.css lit pour cacher la barre
// d'onglets pendant une leçon et sur la fin), et la barre marque d'un aria-current l'onglet de cet écran.

import { afficherAccueil } from "./ecrans/accueil.js";
import { afficherFinDefi } from "./ecrans/defi_fin.js";
import { afficherDefi, arreterDefi, defiCourant, defiTermine } from "./ecrans/defi_jeu.js";
import { afficherDefis } from "./ecrans/defis.js";
import { afficherDictee, arreterDictee } from "./ecrans/dictee.js";
import { arreterLeMot } from "./ecrans/ecouter.js";
import { afficherExamen } from "./ecrans/examen.js";
import { afficherExamenBlanc, oublierExamenBlanc } from "./ecrans/examen_blanc.js";
import { afficherFin } from "./ecrans/fin_lecon.js";
import { afficherImages } from "./ecrans/images.js";
import { afficherLecon } from "./ecrans/lecon.js";
import { afficherLexique } from "./ecrans/lexique.js";
import { afficherMoi } from "./ecrans/moi.js";
import { arreterPoomsae, initialiserPoomsae } from "./ecrans/poomsae.js";
import { afficherPret } from "./ecrans/pret.js";
import { afficherReglages } from "./ecrans/reglages.js";
import { leconCourante, leconTerminee } from "./ecrans/session.js";
import { afficherSources } from "./ecrans/sources.js";

const ECRAN_PAR_DEFAUT = "accueil";

// L'onglet de chaque écran de la barre ; #lecon, #fin, #defi et #defi-fin n'en ont pas (la barre y est cachée).
const ONGLET_DE = {
  accueil: "accueil", dictee: "accueil", pret: "accueil",
  poomsae: "poomsae",
  defis: "defis",
  reviser: "reviser", examen: "reviser", "examen-blanc": "reviser", lexique: "reviser", images: "reviser", sources: "reviser",
  moi: "moi", reglages: "moi",
};

// L'écran d'arrivée a souvent sa flèche retour au même endroit (double appui sur celle du « prêt » de la dictée : Poomsae,
// puis l'accueil). Pendant 400 ms après un changement d'écran, une flèche retour ne fait rien.
let ecranChangeA = 0;
document.addEventListener("click", (e) => {
  if (e.target.closest(".lien-retour a") && performance.now() - ecranChangeA < 400) e.preventDefault();
});

function afficherEcran() {
  ecranChangeA = performance.now();
  arreterLeMot();
  const ecrans = [...document.querySelectorAll("main > section[id]")];
  const demande = location.hash.slice(1).split("?")[0];
  let cible = ecrans.some((e) => e.id === demande) ? demande : ECRAN_PAR_DEFAUT;
  if (cible === "lecon" && !leconCourante()) cible = ECRAN_PAR_DEFAUT;
  if (cible === "fin" && !leconTerminee()) cible = ECRAN_PAR_DEFAUT;
  if (cible === "defi" && !defiCourant()) cible = "defis";
  if (cible === "defi-fin" && !defiTermine()) cible = "defis";
  // L'adresse dit la vérité : sinon, retaper la même ancre ne changerait rien (pas de hashchange).
  if (cible !== demande) history.replaceState(null, "", `#${cible}`);
  for (const e of ecrans) e.hidden = e.id !== cible;
  document.body.dataset.ecran = cible;
  const ongletCourant = ONGLET_DE[cible];
  for (const onglet of document.querySelectorAll(".onglets a")) {
    if (onglet.hash.slice(1) === ongletCourant) onglet.setAttribute("aria-current", "page");
    else onglet.removeAttribute("aria-current");
  }
  const racine = document.getElementById(cible);
  if (cible === "accueil") afficherAccueil(racine);
  if (cible === "lecon") afficherLecon(racine);
  if (cible === "fin") afficherFin(racine);
  if (cible === "pret") afficherPret(racine);
  if (cible === "lexique") afficherLexique(racine);
  if (cible === "images") afficherImages(racine);
  if (cible === "moi") afficherMoi(racine);
  if (cible === "sources") afficherSources(racine);
  if (cible === "examen") afficherExamen(racine);
  if (cible === "examen-blanc") afficherExamenBlanc(racine);
  else oublierExamenBlanc();
  if (cible === "reglages") afficherReglages(racine);
  if (cible === "defis") afficherDefis(racine);
  if (cible === "defi-fin") afficherFinDefi(racine);
  if (cible === "poomsae") initialiserPoomsae(racine);
  else arreterPoomsae();
  if (cible === "defi") afficherDefi(racine);
  else arreterDefi();
  if (cible === "dictee") afficherDictee(racine);
  else arreterDictee();
}

addEventListener("hashchange", afficherEcran);
afficherEcran();

// ---- Hors connexion et mise à jour (lot K10) ----------------------------------------
// Le service worker (sw.js) garde l'app en cache. Quand une nouvelle version est
// installée, elle ATTEND : on affiche un bandeau, et c'est le toucher de l'élève qui
// la fait passer devant (message SKIP_WAITING), puis la page se recharge UNE fois.

const bandeauMaj = document.getElementById("maj-bandeau");
const boutonMaj = document.getElementById("maj-bouton");
let versionEnAttente = null;
let majDemandee = false; // seul un toucher sur le bandeau autorise le rechargement
let rechargementFait = false; // garde : jamais deux rechargements

function proposerLaMiseAJour(worker) {
  versionEnAttente = worker;
  bandeauMaj.hidden = false;
}

boutonMaj.addEventListener("click", () => {
  if (!versionEnAttente) return;
  majDemandee = true;
  boutonMaj.disabled = true;
  versionEnAttente.postMessage({ type: "SKIP_WAITING" });
});

async function enregistrerLeServiceWorker() {
  try {
    const enregistrement = await navigator.serviceWorker.register("sw.js", { scope: "./" });
    // Une version déjà installée attendait avant même ce chargement.
    if (enregistrement.waiting) proposerLaMiseAJour(enregistrement.waiting);
    // Ou elle s'installe pendant la session. Sans contrôleur, c'est la toute première
    // installation : rien à mettre à jour.
    enregistrement.addEventListener("updatefound", () => {
      const nouveau = enregistrement.installing;
      nouveau?.addEventListener("statechange", () => {
        if (nouveau.state === "installed" && navigator.serviceWorker.controller) proposerLaMiseAJour(nouveau);
      });
    });
  } catch (erreur) {
    console.error("Kihapp : le service worker n'a pas pu s'enregistrer.", erreur);
  }
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // La toute première installation prend aussi le contrôle (clients.claim) : pas de rechargement alors.
    if (!majDemandee || rechargementFait) return;
    rechargementFait = true;
    location.reload();
  });
  if (document.readyState === "complete") enregistrerLeServiceWorker();
  else addEventListener("load", enregistrerLeServiceWorker);
}
