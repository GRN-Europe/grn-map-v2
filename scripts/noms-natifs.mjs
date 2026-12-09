// Ajoute à la copie des données 5fish le nom de chaque langue écrit dans cette langue
// (« العربية » pour l'arabe, « አማርኛ » pour l'amharique…), affiché sous le nom de la langue
// dans le panneau d'un pays (demande de GRN Europe, 2026-12-06).
//
// Utilisation (dans le dossier du projet) :  node scripts/noms-natifs.mjs
// (lancé aussi automatiquement à la fin de scripts/mettre-a-jour-5fish.mjs)
// Durée : quelques secondes. Rien n'est lu sur internet.
//
// D'où viennent les noms (5fish ne les donne pas) :
// 1. la liste internationale CLDR fournie avec Node.js (Intl.DisplayNames) : environ 220 langues
//    y ont leur nom dans leur propre langue. Une langue de 5fish la reçoit quand son nom anglais
//    est celui de la liste (« Amharic »), ou commence par lui suivi d'un dialecte
//    (« Nepali: Darjeeling », « Arabic, Algerian »). Prioritaire : noms vérifiés.
// 2. sinon, la liste envoyée par GRN le 2026-12-09 (scripts/noms-vernaculaires-grn.tsv,
//    2 485 langues, numéro de langue GRN = numéro 5fish). Le fichier reçu (UTF-16, fins de ligne
//    abîmées) a été converti en UTF-8. Noms manifestement faux écartés : voir ECARTES.
// Les autres langues n'ont pas de nom natif : rien ne s'affiche dessous.
//
// Résultat : "3": { "nom": { "en": "Arabic", … }, "natif": "العربية", … }

import { readFileSync, writeFileSync } from 'node:fs';

const FICHIER = new URL('../src/donnees/5fish.json', import.meta.url);
const LETTRES = 'abcdefghijklmnopqrstuvwxyz';

// Nom anglais (en minuscules) → nom de la langue dans cette langue, pour tous les codes
// de langue (2 ou 3 lettres) dont la liste CLDR connaît le nom natif
const anglais = new Intl.DisplayNames(['en'], { type: 'language', fallback: 'none' });
const natifs = {};
for (const a of LETTRES) {
  for (const b of LETTRES) {
    for (const code of [a + b, ...[...LETTRES].map((c) => a + b + c)]) {
      if (Intl.DisplayNames.supportedLocalesOf([code]).length === 0) continue; // pas de données
      const nomAnglais = anglais.of(code);
      const natif = new Intl.DisplayNames([code], { type: 'language', fallback: 'none' }).of(code);
      if (!nomAnglais || !natif || natif.toLowerCase() === nomAnglais.toLowerCase()) continue;
      // Majuscule au début (« français » → « Français ») selon les règles de la langue
      natifs[nomAnglais.toLowerCase()] ??= natif.charAt(0).toLocaleUpperCase(code) + natif.slice(1);
    }
  }
}

// Liste de GRN : numéro de langue → nom vernaculaire (colonnes séparées par des tabulations)
// Écartés : 387 Cheyenne (nom chinois « 夏延语 »), 2649 Haisla (caractères perdus « X?a"islak?ala »)
const ECARTES = new Set(['387', '2649']);
const grn = {};
readFileSync(new URL('./noms-vernaculaires-grn.tsv', import.meta.url), 'utf8')
  .split('\n')
  .slice(1) // ligne des titres
  .forEach((ligne) => {
    const [numero, , , vernaculaire] = ligne.split('\t');
    if (numero && vernaculaire?.trim() && !ECARTES.has(numero)) grn[numero] = vernaculaire.trim();
  });

// Vrai si tous les mots du nom de GRN sont déjà dans le nom anglais (sans accents ni ponctuation)
function mots(texte) {
  return texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}
function memesMots(nomGrn, nomAnglais) {
  const anglais = new Set(mots(nomAnglais));
  return mots(nomGrn).every((mot) => anglais.has(mot));
}

const donnees = JSON.parse(readFileSync(FICHIER, 'utf8'));
let total = 0;
let depuisGrn = 0;
Object.entries(donnees.langues).forEach(([numero, langue]) => {
  delete langue.natif;
  // « Nepali: Darjeeling » (dialecte) → nepali ; « Tamazight, Central Atlas » → central atlas
  // tamazight (nom inversé de la liste), sinon tamazight ; « Arabic, Algerian » → arabic
  const nom = langue.nom.en.toLowerCase().split(':')[0].trim();
  const [debut, fin] = nom.split(', ');
  let natif = natifs[nom] ?? (fin && (natifs[`${fin} ${debut}`] ?? natifs[debut]));
  // Sinon le nom donné par GRN, s'il n'est pas fait des mêmes mots que le nom anglais
  // (« Makerupu » pour « Keapara: Makerupu », « Casiguran Agta » pour « Agta, Casiguran »)
  if (!natif && grn[numero] && !memesMots(grn[numero], langue.nom.en)) {
    natif = grn[numero];
    depuisGrn += 1;
  }
  if (natif) {
    langue.natif = natif;
    total += 1;
  }
});
writeFileSync(FICHIER, JSON.stringify(donnees));
console.log(`Terminé : ${total} langues avec leur nom natif, dont ${depuisGrn} venus de la liste de GRN.`);
