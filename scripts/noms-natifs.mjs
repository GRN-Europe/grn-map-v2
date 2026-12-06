// Ajoute à la copie des données 5fish le nom de chaque langue écrit dans cette langue
// (« العربية » pour l'arabe, « አማርኛ » pour l'amharique…), affiché sous le nom de la langue
// dans le panneau d'un pays (demande de GRN Europe, 2026-12-06).
//
// Utilisation (dans le dossier du projet) :  node scripts/noms-natifs.mjs
// (lancé aussi automatiquement à la fin de scripts/mettre-a-jour-5fish.mjs)
// Durée : quelques secondes. Rien n'est lu sur internet.
//
// D'où viennent les noms : ni 5fish ni le site de GRN ne les donnent. On utilise la liste
// internationale CLDR fournie avec Node.js (Intl.DisplayNames) : environ 220 langues y ont
// leur nom dans leur propre langue. Une langue de 5fish la reçoit quand son nom anglais est
// celui de la liste (« Amharic »), ou commence par lui suivi d'un dialecte (« Nepali: Darjeeling »,
// « Arabic, Algerian »).
// Les autres langues (petits peuples) n'ont pas de nom natif : rien ne s'affiche dessous.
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

const donnees = JSON.parse(readFileSync(FICHIER, 'utf8'));
let total = 0;
Object.values(donnees.langues).forEach((langue) => {
  delete langue.natif;
  // « Nepali: Darjeeling » (dialecte) → nepali ; « Tamazight, Central Atlas » → central atlas
  // tamazight (nom inversé de la liste), sinon tamazight ; « Arabic, Algerian » → arabic
  const nom = langue.nom.en.toLowerCase().split(':')[0].trim();
  const [debut, fin] = nom.split(', ');
  const natif = natifs[nom] ?? (fin && (natifs[`${fin} ${debut}`] ?? natifs[debut]));
  if (natif) {
    langue.natif = natif;
    total += 1;
  }
});
writeFileSync(FICHIER, JSON.stringify(donnees));
console.log(`Terminé : ${total} langues avec leur nom natif (${Object.keys(natifs).length} noms dans la liste CLDR).`);
