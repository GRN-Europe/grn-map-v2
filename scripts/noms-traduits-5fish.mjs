// Ajoute les noms des langues dans les autres langues de la borne (« Arabe Marocain » pour
// « Arabic, Moroccan »…) à la copie des données 5fish, quand 5fish les connaît.
//
// Utilisation (dans le dossier du projet) :  node scripts/noms-traduits-5fish.mjs
// (lancé aussi automatiquement à la fin de scripts/mettre-a-jour-5fish.mjs)
// Durée : environ 1 h 30 (17 langues × 228 pays, une pause d'une seconde entre chaque page,
// pour ne pas surcharger le serveur de 5fish).
//
// D'où viennent les noms : la page publique de chaque pays sur 5fish, affichée dans une autre
// langue avec le paramètre ?ui= (https://fivefish.org/fr?ui=de : la France, 5fish en allemand).
// 5fish ne traduit pas tous les noms : ceux qu'il laisse en anglais ne sont pas enregistrés,
// et la carte affiche alors le nom anglais.
// Collecte autorisée par GRN (Samuel Bouix, ILT et directeur Europe, 2026-12-02).
//
// Résultat : le nom de chaque langue de src/donnees/5fish.json reçoit ses traductions :
//   "1046": { "nom": { "en": "Arabic, Moroccan", "fr": "Arabe Marocain", "de": "…" }, … }

import { readFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://fivefish.org';
const FICHIER = new URL('../src/donnees/5fish.json', import.meta.url);
const PAUSE = 1000; // millisecondes entre deux pages
// Langues de la borne (l'anglais est déjà là) : code de la carte → code de 5fish (?ui=)
const LANGUES_BORNE = {
  fr: 'fr', de: 'de', es: 'es', it: 'it', pt: 'pt', nl: 'nl', zh: 'zh-Hans', 'zh-Hant': 'zh-Hant',
  ar: 'ar', fa: 'fa', ru: 'ru', hi: 'hi', id: 'id', ko: 'ko', ta: 'ta', th: 'th', vi: 'vi',
};
// node scripts/noms-traduits-5fish.mjs zh  → seulement le chinois
const SEULEMENT = process.argv.slice(2);

// Seuil de sécurité : si le site a changé et qu'une langue ne donne presque aucun nom
// traduit, on garde les noms déjà enregistrés pour cette langue
const NOMS_MINIMUM = 100;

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

// Remplace les caractères codés du HTML (&amp; → &, &#39; → ', …)
function decoder(texte) {
  return texte
    .replace(/&#(\d+);/g, (tout, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (tout, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim();
}

const donnees = JSON.parse(readFileSync(FICHIER, 'utf8'));
const codesPays = Object.keys(donnees.pays);

for (const [ui, codeFivefish] of Object.entries(LANGUES_BORNE)) {
  if (SEULEMENT.length > 0 && !SEULEMENT.includes(ui)) continue;
  const noms = {}; // numéro de langue → nom dans cette langue
  for (const [numero, code] of codesPays.entries()) {
    const html = await lirePage(`${SITE}/${code.toLowerCase()}?ui=${codeFivefish}`);
    // Lien d'une langue : <a class="middleLink" href="/fr/1046?language=Arabe%20Marocain">Arabe Marocain</a>
    for (const [, id, nom] of html.matchAll(/<a class="middleLink" href="\/[a-z]{2}\/(\d+)\?language=[^"]*">([^<]+)<\/a>/g)) {
      const langue = donnees.langues[id];
      const texte = decoder(nom);
      // Nom resté en anglais, vide ou abîmé (« ? ») : ignoré
      if (langue && texte && texte !== langue.nom.en && !/[?�]/.test(texte)) noms[id] = texte;
    }
    if (numero % 20 === 0) console.log(`[${ui}] ${numero + 1}/${codesPays.length} pays…`);
    await attendre(PAUSE);
  }

  const total = Object.keys(noms).length;
  if (total < NOMS_MINIMUM) {
    console.error(`[${ui}] seulement ${total} noms traduits : les noms déjà enregistrés sont gardés.`);
    continue;
  }
  // On remplace les anciens noms de cette langue, et on enregistre tout de suite
  // (si le script s'arrête en route, les langues déjà lues sont gardées)
  Object.entries(donnees.langues).forEach(([id, langue]) => {
    delete langue.nom[ui];
    if (noms[id]) langue.nom[ui] = noms[id];
  });
  writeFileSync(FICHIER, JSON.stringify(donnees));
  console.log(`[${ui}] terminé : ${total} noms traduits sur ${Object.keys(donnees.langues).length} langues.`);
}

console.log('Prochaine étape : envoyer la modification avec GitHub Desktop.');
