// Ajoute les noms alternatifs des langues (« Peul » pour Pulaar, « Castilian » pour l'espagnol…)
// à la copie des données 5fish, pour que la loupe de la carte les trouve aussi.
//
// Utilisation (dans le dossier du projet) :  node scripts/noms-alternatifs-5fish.mjs
// (lancé aussi automatiquement à la fin de scripts/mettre-a-jour-5fish.mjs)
// Durée : environ 1 minute.
//
// D'où viennent les noms : la page publique de recherche de 5fish
// (https://fivefish.org/search?s=a) liste chaque nom connu d'une langue sous la forme
// « Nom alternatif (Nom principal) », avec un lien vers le numéro de la langue.
// La recherche trouve les noms qui CONTIENNENT le texte : 26 recherches (a à z) suffisent.
// Usage autorisé par GRN (Samuel Bouix, ILT et directeur Europe, 2026-11-30).
//
// Résultat : chaque langue de src/donnees/5fish.json reçoit une liste « autres » :
//   "164": { "nom": { "en": "Fulfulde, Adamawa" }, "autres": ["Adamawa Fulani", "Fula", …], "lien": "…" }

import { readFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://fivefish.org';
const FICHIER = new URL('../src/donnees/5fish.json', import.meta.url);
const PAUSE = 1500; // millisecondes entre deux pages (pages lourdes : jusqu'à 3 Mo)

// Seuil de sécurité : si le site a changé et que le script lit trop peu de noms,
// on ne modifie pas les données existantes (environ 41 000 noms le 2026-11-30)
const NOMS_MINIMUM = 20000;

const attendre = (ms) => new Promise((resoudre) => setTimeout(resoudre, ms));

// Télécharge une page (3 essais en cas de problème de réseau)
async function lirePage(adresse) {
  for (let essai = 1; essai <= 3; essai += 1) {
    try {
      const reponse = await fetch(adresse, { headers: { 'User-Agent': 'GRN-map-v2 (GRN Europe)' } });
      if (reponse.ok) return await reponse.text();
      console.warn(`  ${adresse} → erreur ${reponse.status} (essai ${essai})`);
    } catch (erreur) {
      console.warn(`  ${adresse} → ${erreur.message} (essai ${essai})`);
    }
    await attendre(PAUSE * 3);
  }
  throw new Error(`Page illisible après 3 essais : ${adresse}`);
}

const donnees = JSON.parse(readFileSync(FICHIER, 'utf8'));
const textes = {}; // numéro de langue → ensemble des textes lus (« Ari (Aari) », …)

for (const lettre of 'abcdefghijklmnopqrstuvwxyz') {
  const html = await lirePage(`${SITE}/search?s=${lettre}`);
  let trouves = 0;

  // Chaque résultat : <a class="middleLink" name=3161 href="/3161?language=Ari%20%28Aari%29">
  for (const [, id, code] of html.matchAll(/class="middleLink"\s*name=\d+ href="\/(\d+)\?language=([^"]*)"/g)) {
    const langue = donnees.langues[id];
    if (!langue) continue; // langue absente de la carte (rattachée à aucun pays)
    try {
      (textes[id] ??= new Set()).add(decodeURIComponent(code).trim());
      trouves += 1;
    } catch {
      // lien mal codé : ignoré
    }
  }
  console.log(`Lettre ${lettre} : ${trouves} noms`);
  await attendre(PAUSE);
}

// Chaque texte a la forme « Nom alternatif (Nom de référence) ». Le nom de référence est
// en général notre nom principal (« Ari (Aari) »), mais pas toujours : pour la langue 10,
// la carte dit « Bamako » et 5fish écrit « Bambara (Bamanankan) ». Le nom de référence est
// donc notre nom principal, ou celui qui revient entre parenthèses dans au moins deux textes
// de la langue : on le retire des textes et on le garde lui-même comme nom alternatif.
const autres = {}; // numéro de langue → ensemble de noms
Object.entries(textes).forEach(([id, ensemble]) => {
  const principal = donnees.langues[id].nom.en;
  const compte = {};
  ensemble.forEach((texte) => {
    const fin = texte.match(/ \(([^()]+)\)$/);
    if (fin) compte[fin[1]] = (compte[fin[1]] ?? 0) + 1;
  });
  const references = new Set([principal, ...Object.keys(compte).filter((nom) => compte[nom] >= 2)]);

  const noms = new Set();
  ensemble.forEach((texte) => {
    const fin = texte.match(/^(.*) \(([^()]+)\)$/);
    if (fin && references.has(fin[2])) {
      noms.add(fin[1].trim());
      noms.add(fin[2]);
    } else {
      noms.add(texte);
    }
  });
  // Nom vide, identique au nom principal, ou abîmé chez 5fish (« Ari?nga ») : ignoré
  const garder = [...noms].filter((nom) => nom && nom !== principal && !/[?�]/.test(nom));
  if (garder.length > 0) autres[id] = new Set(garder);
});

const total = Object.values(autres).reduce((n, noms) => n + noms.size, 0);
if (total < NOMS_MINIMUM) {
  console.error(`ARRÊT : seulement ${total} noms alternatifs lus.`);
  console.error('Le site 5fish a peut-être changé. Les données existantes n’ont PAS été modifiées.');
  process.exit(1);
}

// On remplace les anciennes listes par les nouvelles (ordre alphabétique)
Object.entries(donnees.langues).forEach(([id, langue]) => {
  delete langue.autres;
  if (autres[id]) langue.autres = [...autres[id]].sort((a, b) => a.localeCompare(b));
});
writeFileSync(FICHIER, JSON.stringify(donnees));

console.log(`Terminé : ${total} noms alternatifs pour ${Object.keys(autres).length} langues.`);
console.log('Prochaine étape : envoyer la modification avec GitHub Desktop.');
