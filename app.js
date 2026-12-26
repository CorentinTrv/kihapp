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
// v24 : #poomsae et #examen-blanc ignorent tout appui, glissière comprise, pendant 400 ms après qu'on y arrive (le second appui
// d'un double appui sur l'écran d'avant). L'accueil et la barre d'onglets aussi, quand on arrive de l'examen blanc.
// V2 : #lexique et #images aussi ; sur #images, également entre les carrés et une famille.
// v24 : un écran neuf s'ouvre en haut de page, sauf la leçon, qui garde sa place.
// v24 : au retour dans l'app un autre jour, l'écran qui parle du jour ou de la série se redessine.

import { afficherAccueil } from "./ecrans/accueil.js";
import { afficherFinDefi } from "./ecrans/defi_fin.js";
import { afficherDefi, arreterDefi, defiCourant, defiTermine } from "./ecrans/defi_jeu.js";
import { afficherDefis } from "./ecrans/defis.js";
import { afficherDictee, arreterDictee } from "./ecrans/dictee.js";
import { arreterLeMot } from "./ecrans/ecouter.js";
import { afficherExamen } from "./ecrans/examen.js";
import { afficherExamenBlanc, oublierExamenBlanc } from "./ecrans/examen_blanc.js";
import { afficherFin } from "./ecrans/fin_lecon.js";
import { afficherImages, quitterImages } from "./ecrans/images.js";
import { afficherLecon } from "./ecrans/lecon.js";
import { afficherLexique } from "./ecrans/lexique.js";
import { afficherMoi } from "./ecrans/moi.js";
import { arreterPoomsae, initialiserPoomsae } from "./ecrans/poomsae.js";
import { afficherPret } from "./ecrans/pret.js";
import { afficherReglages } from "./ecrans/reglages.js";
import { afficherReviser } from "./ecrans/reviser.js";
import { aujourdhui, leconCourante, leconTerminee, unAutreOngletAEcrit } from "./ecrans/session.js";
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

// Un double appui sur un bouton qui change d'écran : le second tombe sur ce que l'écran d'arrivée met au même endroit.
// Pendant 400 ms après le changement, on ne l'écoute pas. On compare l'heure de l'appui (e.timeStamp), pas celle où le
// navigateur le traite : la première ouverture de Poomsae fige l'écran, et un appui normal en attente serait avalé.
const GARDE_ARRIVEE_MS = 400;
let ecranChangeA = 0;
// Partout : une flèche retour au même endroit que celle d'avant (le « prêt » de la dictée, puis Poomsae).
document.addEventListener("click", (e) => {
  if (e.target.closest(".lien-retour a") && e.timeStamp - ecranChangeA < GARDE_ARRIVEE_MS) e.preventDefault();
});
// La fermeture d'une feuille de Poomsae compte comme une arrivée : le second appui d'un double appui tombe sur la page
// ou sur la barre d'onglets, qu'elle cachait. « close » ne remonte pas, d'où la capture.
let feuilleFermeeA = -Infinity;
document.getElementById("poomsae").addEventListener("close", (e) => { feuilleFermeeA = e.timeStamp; }, true);
// Sur Poomsae, l'examen blanc et les deux Lexiques : tout appui. La glissière bouge dès que le doigt se pose, d'où touchstart et mousedown.
// Un clic sans appui (detail 0 : le clavier) passe.
function avalerLAppuiTropTot(e, depuis) {
  if (e.type === "click" && e.detail === 0) return;
  if (e.timeStamp - depuis < GARDE_ARRIVEE_MS) {
    e.preventDefault();
    e.stopPropagation();
  }
}
const ignorerLAppuiDArrivee = (e) => avalerLAppuiTropTot(e, Math.max(ecranChangeA, feuilleFermeeA));
const apresUneFeuille = (e) => avalerLAppuiTropTot(e, feuilleFermeeA);
// « Retour » du résultat de l'examen blanc mène à l'accueil : le second appui d'un double appui tombe sur la barre d'onglets
// (« Défis » est à la même place que le bouton).
let venuDeLExamen = false;
const apresLExamen = (e) => { if (venuDeLExamen) ignorerLAppuiDArrivee(e); };
for (const type of ["touchstart", "mousedown", "click"]) {
  const options = { capture: true, passive: false };
  for (const id of ["poomsae", "examen-blanc", "images", "lexique"]) document.getElementById(id).addEventListener(type, ignorerLAppuiDArrivee, options);
  for (const zone of [document.getElementById("accueil"), document.querySelector(".onglets")]) zone.addEventListener(type, apresLExamen, options);
  document.querySelector(".onglets").addEventListener(type, apresUneFeuille, options);
}

let jourDuDessin; // le jour du dernier changement d'écran ou redessin

function afficherEcran() {
  ecranChangeA = performance.now();
  jourDuDessin = aujourdhui();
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
  const precedent = document.body.dataset.ecran; // l'écran qu'on quitte (absent au premier affichage)
  for (const e of ecrans) e.hidden = e.id !== cible;
  document.body.dataset.ecran = cible;
  // La page est la même pour tous les écrans : sans cela, on arrive sur le suivant aussi bas qu'on était sur l'autre. Et au
  // « retour » du navigateur, celui-ci remettrait l'ancienne hauteur après nous : réglage propre à chaque entrée de l'historique.
  history.scrollRestoration = cible === "lecon" ? "auto" : "manual";
  if (cible !== precedent && cible !== "lecon") window.scrollTo(0, 0);
  venuDeLExamen = cible === "accueil" && precedent === "examen-blanc";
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
  if (cible === "reviser") afficherReviser(racine);
  if (cible === "images") afficherImages(racine, precedent === "images");
  else if (precedent === "images") quitterImages(document.getElementById("images"));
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

// ---- L'app restée ouverte la nuit (v24) ---------------------------------------------
// Au retour au premier plan, on ne redessine que l'écran : ni la hauteur de page ni la garde du double appui ne bougent.
// Jamais une leçon, un défi, un examen, la dictée, Poomsae ni la fin. Et rien si un autre onglet a écrit : session.js
// recharge, et l'accueil dessiné d'abord écrirait sa mission par-dessus.
const ECRANS_DU_JOUR = { accueil: afficherAccueil, moi: afficherMoi, defis: afficherDefis, pret: afficherPret };

function redessinerSiLeJourAChange() {
  const ecran = document.body.dataset.ecran;
  if (document.visibilityState !== "visible" || !Object.hasOwn(ECRANS_DU_JOUR, ecran)) return;
  if (jourDuDessin === aujourdhui() || unAutreOngletAEcrit()) return;
  jourDuDessin = aujourdhui();
  ECRANS_DU_JOUR[ecran](document.getElementById(ecran));
}
document.addEventListener("visibilitychange", redessinerSiLeJourAChange);
addEventListener("pageshow", redessinerSiLeJourAChange);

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
