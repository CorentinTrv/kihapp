// Kihapp, ecrans/lecon.js (lots K6, K19b, R4, R5 puis S2) : l'écran #lecon.
// Une question à la fois : quatre réponses, correction immédiate dans un bandeau collé en bas
// (un titre, la réponse en entier, « Continuer » ou « Compris »).
// Depuis K19b l'écran montre aussi les exercices de gestes (G1 à G4, voir gestes.js) :
// la boucle animée de G1 (avec son bouton Rejouer), les images fixes de G4 et G2, la
// remise en ordre de G3 (quatre places en colonne, une tuile avec son nom par geste).
// Depuis le lot O2 il montre aussi les exercices oraux (O1, O2 : un mot en boîte 3 ou plus) : la question, un seul bouton
// « Voir la réponse », puis la réponse et trois notes (« Je savais », « J'ai hésité », « Je ne savais pas ») l'une sous
// l'autre. La note suit le même chemin d'écriture que les choix multiples, puis l'exercice suivant s'affiche tout de suite :
// la réponse vient d'être lue, un bandeau de correction n'apprendrait rien. La réponse n'est dans la page qu'après
// « Voir la réponse » ; un toucher arrivé moins de 300 ms après l'affichage de la question ou de la réponse est ignoré.
// Il l'est aussi sur la première question d'une leçon neuve et sur celle qui arrive après « Continuer », « Compris » ou une
// note, quel que soit son type : ses boutons arrivent sous le doigt, et un double toucher ne doit pas y répondre. Même garde
// sur « Continuer » et « Compris » quand la correction s'affiche (le bouton reste actif : le toucher trop tôt est ignoré).
// La page revient en haut à chaque question neuve ; revenir sur la même leçon garde sa place.
// Lot S2 : après la réponse (correction d'un mot, ou « Voir la réponse » d'un oral), le haut-parleur du mot de la question,
// avec « Voix fabriquée par ordinateur » (ecouter.js). Jamais avant, jamais tout seul, pas sur les gestes ; il se tait les
// 400 premières millisecondes, et la question suivante le coupe.
//
// L'ordre est ce qui compte (un banc Chromium le garde) :
//   1. au premier toucher, TOUS les boutons se désactivent (un double toucher ne
//      compte qu'une fois : noterReponse refuse aussi un second appel) ;
//   2. noterReponse met la leçon à jour ;
//   3. enregistrerReponse (session.js) tout de suite : un iPhone peut tuer la PWA sans prévenir. La leçon n'écrit que le
//      mot qu'elle vient de changer, posé sur l'état courant (moteur/fusion_lecon.js) : un examen blanc ou un record écrit
//      pendant qu'elle était laissée ouverte n'est jamais effacé. La dernière réponse marque aussi le jour ;
//   4. la correction s'affiche (le bandeau, Ti, la réserve de place en bas) ; pour un oral, l'exercice suivant.
// Après le dernier exercice (les rattrapages sont ajoutés en fin de leçon par
// noterReponse, donc le total peut grandir), l'écran de fin s'ouvre.
// Un G3 se joue en deux temps : les tuiles se rangent une à une dans les places
// numérotées, puis « Vérifier » envoie la suite touchée à noterReponse, avec le
// même ordre en quatre temps.

import { VOCABULAIRE } from '../contenu/vocabulaire.js';
import { noterReponse } from '../moteur/exercices.js';
import { arreterLeMot, boutonEcouter, SONS_DISPONIBLES } from './ecouter.js';
import { tropTotPourSuivant } from './examen_blanc.js';
import { blocNom, boutonImage, boutonNom, boutonOrdre, cadreEnBoucle, imageDuGeste, nomDuMouvement, preparerLEleve } from './gestes.js';
import { svgTi } from './ti.js';
import { creer, enregistrerReponse, estNouveauDansLaLecon, leconCourante, marquerSiLongue, quitterLecon, terminerLecon } from './session.js';

// Les exercices d'écoute (V3, V4) n'existent pas sans son : ils n'ont pas de consigne ici.
const CONSIGNES = {
  V1: 'Que veut dire ce mot ?',
  V2: 'Comment dit-on en coréen ?',
  G1: 'Quel est ce geste ?',
  G4: 'Quelle image montre ce geste\u00a0?', // espace insécable : le « ? » ne passe pas seul à la ligne
  G2: 'Après ce geste, lequel ?',
  G3: "Remets ces gestes dans l'ordre",
  O1: 'Dis ce que ça veut dire, à voix haute',
  O2: 'Dis-le en coréen, à voix haute',
};
// Les trois notes d'un oral, dans l'ordre de l'écran : la valeur est celle de noterReponse (2 savais, 1 hésité, 0 pas su).
const NOTES = [
  { note: 2, texte: 'Je savais' },
  { note: 1, texte: "J'ai hésité" },
  { note: 0, texte: 'Je ne savais pas' },
];

let racineBranchee = null;
let affichee = null; // la leçon dont on montre un exercice
let index = 0; // l'exercice montré
let arretBoucle = null; // coupe la boucle animée de l'exercice montré (G1)
let imagesOrdre = []; // G3 : une tuile par choix, dans l'ordre de exercice.choix
let rangees = []; // G3 : les index de exercice.choix rangés dans la ligne, dans l'ordre touché
let depuis = null; // l'heure (performance.now) où s'est affiché ce qu'un double toucher ne doit pas atteindre (première question, question suivante, correction, question orale, sa réponse) ; null sinon

const TAILLE_TI = 72;
const MARGE_FAUTE = 8; // px entre les réponses à revoir et le bandeau (ou le haut de l'écran)
const GARDE_ECOUTE_MS = 400; // un double toucher sur une réponse ne doit pas faire parler

// L'heure du doigt, pas celle du traitement : un écran qui gèle (le premier dessin de l'élève en 3D) traite le second
// toucher d'un double toucher bien après, sa garde doit quand même le voir arriver trop tôt. Un timeStamp en avance ou
// vieux de plus de 5 s ne vient pas de la même horloge : on prend l'heure courante, sinon plus rien ne répondrait.
const heureDe = ({ timeStamp }) => {
  const maintenant = performance.now();
  return timeStamp <= maintenant && maintenant - timeStamp < 5000 ? timeStamp : maintenant;
};

const hangeulDe = (id) => VOCABULAIRE.find((e) => e.id === id).hangeul;
const estGeste = (exercice) => exercice.type.startsWith('G');
const estOral = (exercice) => exercice.type.startsWith('O');
// Les réponses à indexer par exercice.choix (hors G3, dont les images bougent entre la ligne et le bas).
const boutonsDeReponse = (racine) => [...racine.querySelectorAll('#lecon-choix button')];
// « Rejouer » n'est pas une réponse : il reste actif pendant la correction (on peut revoir le geste).
const tousLesBoutons = (racine) => racine.querySelectorAll('#lecon-geste button:not(.geste-rejouer), #lecon-choix button, #lecon-verifier');

// Le haut-parleur du mot de la question (jamais de la réponse touchée à tort) : le bouton, sa mention, sa ligne d'erreur.
function ecouteDuMot(exercice) {
  if (!SONS_DISPONIBLES) return [];
  const { bouton, ligne } = boutonEcouter(VOCABULAIRE.find((e) => e.id === exercice.id));
  return [bouton, creer('span', 'voix-courte', 'Voix fabriquée par ordinateur'), ligne];
}

// La capture passe avant le bouton : arrêté ici, le toucher trop tôt ne l'atteint pas.
function taireTropTot(zone) {
  zone.addEventListener('click', (evenement) => {
    if (depuis !== null && heureDe(evenement) - depuis < GARDE_ECOUTE_MS) evenement.stopPropagation();
  }, true);
}

function arreterBoucle() {
  arretBoucle?.();
  arretBoucle = null;
}

function majProgression(racine, lecon, exercice) {
  const faits = index + (exercice.repondu ? 1 : 0);
  const total = lecon.exercices.length;
  racine.querySelector('#lecon-compte').textContent = `${index + 1} / ${total}`;
  const barre = racine.querySelector('#lecon-barre');
  barre.setAttribute('aria-valuemax', String(total));
  barre.setAttribute('aria-valuenow', String(faits));
  barre.firstElementChild.style.transform = `scaleX(${faits / total})`;
}

// Vert pour la bonne réponse, rouge pour celle qui a été touchée à tort.
function corrigerChoix(racine, exercice) {
  const boutons = boutonsDeReponse(racine);
  boutons[exercice.bonne].classList.add('juste');
  if (!exercice.juste) boutons[exercice.choisi].classList.add('faux');
}

// G3 : chaque image est verte si elle est à la place qu'elle doit avoir (au sens des
// signatures, comme noterReponse), rouge sinon.
function corrigerOrdre(exercice) {
  const attendu = exercice.bonne.map((i) => exercice.signatures[i]);
  exercice.choisi.forEach((i, rang) => {
    imagesOrdre[i].classList.add(exercice.signatures[i] === attendu[rang] ? 'juste' : 'faux');
  });
}

// La réponse en entier, sous le titre du bandeau. Mots : « Kyongnye : Saluez » si juste, « Bonne réponse : Saluez »
// sinon. Gestes : « Ale Maki, gauche : Blocage bas, bras gauche » si juste, « Bonne réponse : Ale Maki, gauche
// (Blocage bas, bras gauche) » sinon ; G3 : le bon ordre, « 1 Ale Maki, gauche, 2 ... », précédé de « Bon ordre : » si faux.
function detailDe(exercice) {
  if (exercice.type === 'G3') {
    const ordre = exercice.bonne.map((i, rang) => `${rang + 1} ${nomDuMouvement(exercice.choix[i]).fftda}`).join(', ');
    return exercice.juste ? ordre : `Bon ordre : ${ordre}`;
  }
  if (estGeste(exercice)) {
    const { fftda, fr } = nomDuMouvement(exercice.choix[exercice.bonne]);
    return exercice.juste ? `${fftda} : ${fr}` : `Bonne réponse : ${fftda} (${fr})`;
  }
  const bonne = exercice.choix[exercice.bonne];
  return exercice.juste ? `${exercice.question} : ${bonne}` : `Bonne réponse : ${bonne}`;
}

// Tant que le bandeau (collé en bas de l'écran) est visible, la page garde en bas sa hauteur en marge :
// la dernière tuile se défile jusqu'au-dessus de lui. Reprise à chaque changement de sa taille (écran
// plus étroit, texte plus long), car sa hauteur dépend du retour à la ligne.
function reserverLaPlace(racine) {
  const bandeau = racine.querySelector('#lecon-correction');
  racine.style.paddingBottom = bandeau.hidden ? '' : `calc(${bandeau.offsetHeight}px + 16px)`;
}

// Après une faute (hors G3), et après toute réponse à un mot (le haut-parleur grandit le bandeau), la bonne réponse et la réponse
// touchée doivent se voir en entier au-dessus du bandeau : la page défile d'un coup, juste ce qu'il faut. Si les deux ne tiennent
// pas ensemble, le haut de la première se cale en haut de l'écran.
function montrerLesReponses(racine, exercice) {
  const boutons = boutonsDeReponse(racine);
  const vus = [boutons[exercice.bonne], boutons[exercice.choisi]].map((b) => b.getBoundingClientRect());
  const haut = Math.min(...vus.map((r) => r.top));
  const bas = Math.max(...vus.map((r) => r.bottom));
  const limite = window.innerHeight - racine.querySelector('#lecon-correction').offsetHeight - MARGE_FAUTE;
  if (haut >= 0 && bas <= limite) return;
  window.scrollBy(0, Math.min(Math.max(bas - limite, 0), haut - MARGE_FAUTE));
}

function corriger(racine, lecon, exercice) {
  for (const b of tousLesBoutons(racine)) b.disabled = true;
  racine.querySelector('#lecon-verifier').hidden = true;
  if (exercice.type === 'G3') corrigerOrdre(exercice);
  else corrigerChoix(racine, exercice);
  const bandeau = racine.querySelector('#lecon-correction');
  bandeau.classList.add(exercice.juste ? 'juste' : 'faux');
  racine.querySelector('#lecon-retour').textContent = exercice.juste ? 'Bien joué !' : 'Pas tout à fait';
  racine.querySelector('#lecon-retour-detail').textContent = detailDe(exercice);
  if (!estGeste(exercice)) racine.querySelector('#lecon-ecoute').replaceChildren(...ecouteDuMot(exercice));
  if (!estGeste(exercice)) racine.querySelector('#lecon-ti').innerHTML = svgTi(exercice.juste ? 'reussite' : 'erreur', { taille: TAILLE_TI });
  const suite = racine.querySelector('#lecon-continuer');
  suite.textContent = exercice.juste ? 'Continuer' : 'Compris';
  bandeau.hidden = false;
  suite.hidden = false; // les bancs lisent aussi l'état du bouton lui-même
  depuis = performance.now(); // le bouton arrive parfois sous le doigt : un double toucher ne saute pas la correction
  reserverLaPlace(racine);
  suite.focus();
  if (!estGeste(exercice) || (!exercice.juste && exercice.type !== 'G3')) montrerLesReponses(racine, exercice);
  majProgression(racine, lecon, exercice);
}

// `choix` : l'index touché (ou la suite d'un G3), ou la note d'un oral (2, 1, 0).
function toucher(racine, choix, evenement) {
  const lecon = leconCourante();
  const exercice = lecon?.exercices[index];
  if (!exercice || exercice.repondu || tropTotPourSuivant(depuis, heureDe(evenement))) return;
  for (const b of tousLesBoutons(racine)) b.disabled = true;
  const avantReponse = lecon.etat;
  noterReponse(lecon, index, choix);
  exercice.choisi = choix;
  enregistrerReponse(avantReponse);
  if (estOral(exercice)) avancer(racine, lecon);
  else corriger(racine, lecon, exercice);
}

// G3 : les quatre places numérotées en colonne, puis la réserve en grille 2 x 2. Chaque tuile a sa place dans la
// réserve et la garde : rangée, elle laisse sa place vide (des pointillés), et revenue, elle la retrouve.
function dessinerOrdre(racine) {
  const ligne = creer('ol', 'geste-rang');
  ligne.setAttribute('aria-label', 'Ton ordre');
  imagesOrdre.forEach((_, place) => {
    const li = creer('li', 'geste-place');
    const emplacement = creer('div', 'geste-case');
    if (rangees[place] !== undefined) emplacement.append(imagesOrdre[rangees[place]]);
    li.append(creer('span', 'geste-numero', String(place + 1)), emplacement);
    ligne.append(li);
  });
  racine.querySelector('#lecon-geste').replaceChildren(ligne);
  racine.querySelector('#lecon-choix').replaceChildren(...imagesOrdre.map((tuile, i) => {
    const place = creer('div', 'geste-case');
    if (!rangees.includes(i)) place.append(tuile);
    return place;
  }));
  racine.querySelector('#lecon-verifier').disabled = rangees.length < imagesOrdre.length;
}

// Toucher une tuile la range ; toucher une tuile rangée la remet dans la réserve (tant que la réponse n'est pas vérifiée).
function deplacerImage(racine, i, evenement) {
  const exercice = leconCourante()?.exercices[index];
  if (!exercice || exercice.repondu || tropTotPourSuivant(depuis, heureDe(evenement))) return;
  rangees = rangees.includes(i) ? rangees.filter((x) => x !== i) : [...rangees, i];
  dessinerOrdre(racine);
  imagesOrdre[i].focus(); // la tuile a changé de place dans la page : le clavier ne la perd pas
}

function brancherChoix(racine, boutons) {
  boutons.forEach((b, i) => b.addEventListener('click', (evenement) => toucher(racine, i, evenement)));
  return boutons;
}

// Ce que montre la question d'un exercice de geste, et les choix qui vont avec.
function afficherGeste(racine, exercice) {
  const zone = racine.querySelector('#lecon-geste');
  const choix = racine.querySelector('#lecon-choix');
  zone.hidden = false;
  if (exercice.question !== null) zone.dataset.geste = exercice.question; // l'id du geste interrogé : le banc Chromium s'en sert
  if (exercice.type === 'G1') {
    const boucle = cadreEnBoucle(exercice.question);
    arretBoucle = boucle.arreter;
    zone.replaceChildren(boucle.tapis);
    choix.replaceChildren(...brancherChoix(racine, exercice.choix.map(boutonNom)));
    return;
  }
  const images = (ids) => brancherChoix(racine, ids.map((id, i) => boutonImage(id, i + 1)));
  choix.className = 'choix choix-images';
  if (exercice.type === 'G4') {
    zone.replaceChildren(blocNom(exercice.question));
    choix.replaceChildren(...images(exercice.choix));
  } else if (exercice.type === 'G2') {
    const image = imageDuGeste(exercice.question);
    image.classList.add('geste-cadre');
    image.setAttribute('role', 'img');
    image.setAttribute('aria-label', 'Le geste');
    zone.replaceChildren(image, blocNom(exercice.question));
    choix.replaceChildren(...images(exercice.choix));
  } else {
    afficherOrdre(racine, exercice);
  }
}

function afficherOrdre(racine, exercice) {
  rangees = exercice.repondu ? [...exercice.choisi] : [];
  imagesOrdre = exercice.choix.map((id, i) => {
    const b = boutonOrdre(id);
    b.addEventListener('click', (evenement) => deplacerImage(racine, i, evenement));
    return b;
  });
  racine.querySelector('#lecon-choix').className = 'choix choix-ordre';
  racine.querySelector('#lecon-verifier').hidden = false;
  dessinerOrdre(racine);
}

function afficherMot(racine, exercice) {
  racine.querySelector('#lecon-question').textContent = exercice.question;
  marquerSiLongue(racine.querySelector('#lecon-question'), exercice.question);
  racine.querySelector('#lecon-hangeul').textContent = exercice.type === 'V1' ? hangeulDe(exercice.id) : '';
  racine.querySelector('#lecon-choix').replaceChildren(...brancherChoix(racine, exercice.choix.map((texte) => {
    const b = creer('button', 'reponse reponse-mot', texte);
    b.type = 'button';
    return b;
  })));
}

// Oral : la réponse (en role="status", elle prend le focus : un lecteur d'écran la lit), puis les trois notes l'une sous l'autre.
// Un oral déjà noté (garde défensive : la note fait passer à l'exercice suivant, aucun chemin de l'app n'y ramène aujourd'hui)
// les montre désactivées, la note choisie en aria-pressed, et « Continuer » : jamais corrigerChoix, qui chercherait un `bonne` absent.
function montrerNotes(racine, exercice) {
  const reponse = creer('p', 'oral-reponse');
  reponse.setAttribute('role', 'status');
  reponse.tabIndex = -1;
  reponse.append(exercice.reponse);
  marquerSiLongue(reponse, exercice.reponse);
  if (exercice.type === 'O2') {
    const hangeul = creer('span', 'oral-hangeul', exercice.hangeul);
    hangeul.lang = 'ko';
    reponse.append(' ', hangeul);
  }
  const notes = NOTES.map(({ note, texte }) => {
    const b = creer('button', 'reponse reponse-note', texte);
    b.type = 'button';
    b.addEventListener('click', (evenement) => toucher(racine, note, evenement));
    if (exercice.repondu) {
      b.disabled = true;
      b.setAttribute('aria-pressed', String(exercice.note === note));
    }
    return b;
  });
  const ecoute = creer('div', 'lecon-ecoute');
  ecoute.append(...ecouteDuMot(exercice));
  taireTropTot(ecoute);
  // La réponse et son haut-parleur à part : #lecon-choix ne contient que des boutons de réponse.
  racine.querySelector('#lecon-reponse').replaceChildren(reponse, ecoute);
  const choix = racine.querySelector('#lecon-choix');
  choix.replaceChildren(...notes);
  depuis = performance.now();
  if (!exercice.repondu) {
    reponse.focus({ preventScroll: true });
    return;
  }
  const suite = creer('button', 'bouton principal', 'Continuer');
  suite.type = 'button';
  suite.addEventListener('click', (evenement) => continuer(racine, evenement));
  choix.append(suite);
  suite.focus({ preventScroll: true });
}

function afficherOral(racine, exercice) {
  racine.querySelector('#lecon-question').textContent = exercice.question;
  marquerSiLongue(racine.querySelector('#lecon-question'), exercice.question);
  racine.querySelector('#lecon-hangeul').textContent = exercice.type === 'O1' ? exercice.hangeul : ''; // en O2 le hangeul est la réponse
  if (exercice.repondu) {
    montrerNotes(racine, exercice);
    return;
  }
  const voir = creer('button', 'bouton principal', 'Voir la réponse');
  voir.type = 'button';
  voir.addEventListener('click', (evenement) => {
    if (!tropTotPourSuivant(depuis, heureDe(evenement))) montrerNotes(racine, exercice); // sinon : un double toucher
  });
  racine.querySelector('#lecon-choix').replaceChildren(voir);
  depuis = performance.now();
  voir.focus({ preventScroll: true });
}

function afficherExercice(racine, lecon) {
  arreterBoucle(); // une seule boucle à la fois, et aucune pour un exercice de mots
  arreterLeMot();
  racine.querySelector('#lecon-ecoute').replaceChildren();
  racine.querySelector('#lecon-reponse').replaceChildren();
  depuis = null;
  const exercice = lecon.exercices[index];
  const consigne = CONSIGNES[exercice.type];
  if (!consigne) throw new Error(`L'exercice ${exercice.type} demande le son, indisponible dans ce lot`);

  racine.querySelector('#lecon-rattrapage').hidden = !exercice.rattrapage;
  // « Nouveau » : le premier exercice d'un élément absent de l'état d'avant la leçon. Un rattrapage ne l'est
  // jamais : il vient après l'exercice raté du même élément, donc après sa première occurrence.
  const premier = lecon.exercices.findIndex((e) => e.id === exercice.id) === index;
  racine.querySelector('#lecon-nouveau').hidden = !premier || !estNouveauDansLaLecon(exercice.id);
  racine.querySelector('#lecon-consigne').textContent = consigne;
  // Un exercice de geste n'a ni texte de question ni hangeul ni Ti : la zone des gestes les remplace.
  const geste = estGeste(exercice);
  racine.querySelector('#lecon-mot').hidden = geste;
  racine.querySelector('#lecon-ti').innerHTML = geste ? '' : svgTi('attente', { taille: TAILLE_TI });
  racine.querySelector('#lecon-question').hidden = geste;
  racine.querySelector('#lecon-hangeul').hidden = geste;
  racine.querySelector('#lecon-geste').hidden = !geste;
  racine.querySelector('#lecon-geste').replaceChildren();
  delete racine.querySelector('#lecon-geste').dataset.geste;
  racine.querySelector('#lecon-choix').className = 'choix';
  racine.querySelector('#lecon-verifier').hidden = true;
  if (geste) afficherGeste(racine, exercice);
  else if (estOral(exercice)) afficherOral(racine, exercice);
  else afficherMot(racine, exercice);
  const bandeau = racine.querySelector('#lecon-correction');
  bandeau.hidden = true;
  bandeau.classList.remove('juste', 'faux');
  racine.querySelector('#lecon-retour').textContent = '';
  racine.querySelector('#lecon-retour-detail').textContent = '';
  racine.querySelector('#lecon-continuer').hidden = true;
  reserverLaPlace(racine);
  majProgression(racine, lecon, exercice);
  if (exercice.repondu && !estOral(exercice)) corriger(racine, lecon, exercice); // retour sur l'écran par la flèche arrière
}

// L'exercice suivant, ou la fin : après « Continuer » (choix, gestes), ou tout de suite après la note d'un oral.
// L'exercice suivant, de tout type, ignore un toucher trop tôt (le second d'un double toucher) et s'ouvre en haut de page :
// la correction, ou les notes d'un oral, ont pu la laisser défilée.
function avancer(racine, lecon) {
  if (index + 1 < lecon.exercices.length) {
    index += 1;
    afficherExercice(racine, lecon);
    depuis = performance.now();
    window.scrollTo(0, 0);
    return;
  }
  arreterBoucle();
  terminerLecon();
  location.hash = '#fin';
}

function continuer(racine, evenement) {
  const lecon = leconCourante();
  // Double toucher : sur « Continuer » (plus rien à passer), ou sur une réponse dont la correction vient de s'afficher.
  if (!lecon || !lecon.exercices[index].repondu || tropTotPourSuivant(depuis, heureDe(evenement))) return;
  avancer(racine, lecon);
  window.scrollTo(0, 0); // après la dernière correction aussi : l'écran de fin s'ouvre en haut
}

function brancher(racine) {
  // Boîte de BORDURE : la réserve est l'offsetHeight du bandeau, padding compris. La boîte de contenu (le défaut) ne
  // bouge pas quand le padding change (zone sûre de l'iPhone à la rotation), le rappel ne partirait pas.
  new ResizeObserver(() => {
    reserverLaPlace(racine);
    // La phrase d'erreur du son grandit le bandeau après coup : les réponses se remettent en vue. Sans elle, rien ne défile.
    const exercice = leconCourante()?.exercices[index]; // absent : leçon quittée ou finie
    if (exercice?.repondu && racine.querySelector('#lecon-ecoute .ecouter-erreur:not(:empty)')) montrerLesReponses(racine, exercice);
  }).observe(racine.querySelector('#lecon-correction'), { box: 'border-box' });
  racine.querySelector('#lecon-continuer').addEventListener('click', (evenement) => continuer(racine, evenement));
  taireTropTot(racine.querySelector('#lecon-ecoute'));
  racine.querySelector('#lecon-verifier').addEventListener('click', (evenement) => toucher(racine, [...rangees], evenement));
  racine.querySelector('#lecon-quitter').addEventListener('click', () => {
    arreterBoucle();
    quitterLecon();
    location.hash = '#accueil';
  });
}

/** À appeler à chaque affichage de #lecon, avec une leçon en cours (le routeur le garantit). */
export function afficherLecon(racine) {
  if (racineBranchee !== racine) {
    racineBranchee = racine;
    brancher(racine);
  }
  const lecon = leconCourante();
  const neuve = lecon !== affichee;
  if (neuve) {
    affichee = lecon;
    index = 0;
    window.scrollTo(0, 0); // l'écran d'avant a pu laisser la page défilée, la consigne serait hors de l'écran
  }
  // La 3D d'un « Quel est ce geste ? » se prépare dès le premier écran de la leçon, pour ne pas faire attendre.
  if (lecon.exercices.some((e) => e.type === 'G1')) preparerLEleve();
  afficherExercice(racine, lecon);
  if (neuve) depuis = performance.now(); // ouverte d'un toucher (rond, « Réviser ») : le double n'atteint pas la première question
}
