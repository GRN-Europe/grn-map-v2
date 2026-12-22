// Bandeau d'accueil de l'église (nouveauté de la v2).
//
// Un bandeau en haut de l'écran affiche le logo de l'église hôte et une phrase d'accueil,
// par exemple : « L'Église du Phare vous accueille avec l'Évangile dans votre langue de cœur ! »
// - Il se règle dans les réglages ⚙ (afficher/masquer, logo, phrase, police).
// - Il reste visible sur la carte et pendant le diaporama de veille.
// - Il est désactivé par défaut : sans lui, l'écran d'accueil est exactement celui de la v1.

import { langue, quandLaLangueChange } from './traductions.js';
import { appliquerPolice } from './polices.js';

// Taille maximale du logo une fois préparé (en pixels). Le bandeau l'affiche au plus en
// 92 × 340 points (styles.css, .bandeau-logo) ; un grand écran 4K en met 2 à 3 pixels par point :
// on garde donc 3 fois plus de pixels, sinon le logo est flou (55" de Neuchâtel, 2026-12-22 :
// l'ancienne limite de 160 px de haut donnait un logo pixelisé).
const LOGO_HAUTEUR_MAX = 92 * 3;
const LOGO_LARGEUR_MAX = 340 * 3;

export function creerBandeau({ quandHauteurChange }) {
  const element = document.getElementById('bandeau');
  const logo = document.getElementById('bandeau-logo');
  const phrase = document.getElementById('bandeau-phrase');

  let reglagesActuels = null;
  let etaitVisible = false;

  // Affiche ou cache le bandeau selon les réglages
  function afficher(reglages) {
    reglagesActuels = reglages;
    const texte = phraseDansLaLangue(reglages.bandeauPhrases, langue());
    const visible = Boolean(reglages.bandeauActif && (reglages.bandeauLogo || texte));

    element.hidden = !visible;
    logo.hidden = !reglages.bandeauLogo;
    if (reglages.bandeauLogo) logo.src = reglages.bandeauLogo;
    phrase.textContent = texte;
    // Police choisie par l'église (liste dans polices.js, chargée seulement si choisie)
    appliquerPolice(phrase, reglages.bandeauPolice);

    // La classe "avec-bandeau" descend la carte et le diaporama sous le bandeau (voir styles.css)
    document.body.classList.toggle('avec-bandeau', visible);
    if (visible !== etaitVisible) {
      etaitVisible = visible;
      quandHauteurChange(); // la carte doit se redessiner dans sa nouvelle hauteur
    }
  }

  // La phrase suit la langue de l'interface
  quandLaLangueChange(() => {
    if (reglagesActuels) afficher(reglagesActuels);
  });

  return { afficher };
}

// Phrase dans la langue demandée ; sinon en anglais ; sinon la première phrase remplie
export function phraseDansLaLangue(phrases = {}, code) {
  const remplies = Object.values(phrases).filter((p) => p && p.trim());
  return (phrases[code] || phrases.en || remplies[0] || '').trim();
}

// Prépare un logo choisi dans les réglages (PNG, JPG, SVG ou PDF) :
// 1. les marges vides autour du dessin sont rognées (beaucoup de logos en ont de grandes,
//    ce qui les rendrait minuscules dans le bandeau) ;
// 2. il est réduit et converti en image (WebP, sinon PNG), puis renvoyé sous forme de texte (« data URL »)
//    pour être enregistré sur l'appareil et inclus dans le lien de configuration.
export async function preparerLogo(fichier) {
  const estUnPdf = fichier.type === 'application/pdf' || /\.pdf$/i.test(fichier.name);
  return recadrerLogo(estUnPdf ? await premierePageDuPdf(fichier) : await lireImage(fichier));
}

// Image PNG, JPEG ou SVG → dessin prêt à recadrer
function lireImage(fichier) {
  return new Promise((resoudre, rejeter) => {
    const adresse = URL.createObjectURL(fichier);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(adresse);
      const estUnSvg = fichier.type === 'image/svg+xml' || /\.svg$/i.test(fichier.name);
      if (!estUnSvg) {
        resoudre({ dessin: image, largeur: image.naturalWidth, hauteur: image.naturalHeight });
        return;
      }
      // Un SVG est un dessin sans pixels : on le dessine assez grand pour rester net.
      // Certains SVG n'indiquent pas leur taille : on prend alors une taille par défaut.
      const largeurSvg = image.naturalWidth || 300;
      const hauteurSvg = image.naturalHeight || 100;
      const agrandi = Math.max(1, 2400 / Math.max(largeurSvg, hauteurSvg));
      const toile = document.createElement('canvas');
      toile.width = Math.round(largeurSvg * agrandi);
      toile.height = Math.round(hauteurSvg * agrandi);
      toile.getContext('2d').drawImage(image, 0, 0, toile.width, toile.height);
      resoudre({ dessin: toile, largeur: toile.width, hauteur: toile.height });
    };
    image.onerror = () => {
      URL.revokeObjectURL(adresse);
      rejeter(new Error('Image illisible'));
    };
    image.src = adresse;
  });
}

// Logo en PDF (demande de Samuel, 2026-12-22) : la première page est dessinée par pdf.js
// (le même outil que pour le diaporama, téléchargé seulement à ce moment-là), puis recadrée
// comme une image : les marges blanches de la page disparaissent.
async function premierePageDuPdf(fichier) {
  const pdfjs = await import('pdfjs-dist');
  const { default: adresseTravailleur } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = adresseTravailleur;
  const document = await pdfjs.getDocument({ data: await fichier.arrayBuffer() }).promise;
  const page = await document.getPage(1);
  // Assez grand pour que le logo reste net une fois les marges de la page enlevées
  const echelle = 4000 / Math.max(page.getViewport({ scale: 1 }).width, page.getViewport({ scale: 1 }).height);
  const vue = page.getViewport({ scale: echelle });
  const toile = window.document.createElement('canvas');
  toile.width = Math.round(vue.width);
  toile.height = Math.round(vue.height);
  await page.render({ canvas: toile, viewport: vue }).promise;
  return { dessin: toile, largeur: toile.width, hauteur: toile.height };
}

// Enlève les marges autour du dessin et le réduit à la taille du bandeau
function recadrerLogo({ dessin, largeur, hauteur }) {
  // Dessin à taille raisonnable (au plus 1200 px de large) pour chercher les marges
  const echelleTravail = Math.min(1, 1200 / largeur);
  const travail = document.createElement('canvas');
  travail.width = Math.round(largeur * echelleTravail);
  travail.height = Math.round(hauteur * echelleTravail);
  const contexte = travail.getContext('2d', { willReadFrequently: true });
  contexte.drawImage(dessin, 0, 0, travail.width, travail.height);

  const reduit = cadreDuDessin(contexte, travail.width, travail.height);
  // Le cadre est cherché sur le dessin réduit, mais le logo est découpé dans le dessin d'origine,
  // en pleine résolution (sinon un petit logo au milieu d'une page de PDF devenait flou)
  const marge = 1 / echelleTravail;
  const cadre = {
    x: Math.max(0, Math.floor(reduit.x * marge)),
    y: Math.max(0, Math.floor(reduit.y * marge)),
    largeur: Math.min(largeur, Math.ceil(reduit.largeur * marge)),
    hauteur: Math.min(hauteur, Math.ceil(reduit.hauteur * marge)),
  };

  // Réduction finale à la taille du bandeau (jamais agrandi : ce serait flou de toute façon)
  const echelle = Math.min(1, LOGO_HAUTEUR_MAX / cadre.hauteur, LOGO_LARGEUR_MAX / cadre.largeur);
  const toile = document.createElement('canvas');
  toile.width = Math.max(1, Math.round(cadre.largeur * echelle));
  toile.height = Math.max(1, Math.round(cadre.hauteur * echelle));
  const final = toile.getContext('2d');
  final.imageSmoothingQuality = 'high';
  final.drawImage(dessin, cadre.x, cadre.y, cadre.largeur, cadre.hauteur, 0, 0, toile.width, toile.height);
  // WebP : bien plus léger que le PNG (le logo va dans le lien de configuration), transparence
  // gardée. Un navigateur qui ne sait pas l'écrire renvoie du PNG à la place.
  return toile.toDataURL('image/webp', 0.92);
}

// Trouve le rectangle qui contient le dessin, en ignorant les marges du fond.
// Le fond est la couleur du coin en haut à gauche (souvent blanc ou transparent).
function cadreDuDessin(contexte, largeur, hauteur) {
  const pixels = contexte.getImageData(0, 0, largeur, hauteur).data;
  const [fondR, fondG, fondB, fondA] = pixels;
  const TOLERANCE = 40; // écart de couleur au-delà duquel un pixel fait partie du dessin

  let gauche = largeur;
  let droite = -1;
  let haut = hauteur;
  let bas = -1;

  for (let y = 0; y < hauteur; y += 1) {
    for (let x = 0; x < largeur; x += 1) {
      const i = (y * largeur + x) * 4;
      const alpha = pixels[i + 3];
      const different = fondA < 16
        ? alpha > 16 // fond transparent : tout pixel visible compte
        : alpha > 16 && (Math.abs(pixels[i] - fondR) + Math.abs(pixels[i + 1] - fondG)
          + Math.abs(pixels[i + 2] - fondB)) > TOLERANCE;
      if (different) {
        if (x < gauche) gauche = x;
        if (x > droite) droite = x;
        if (y < haut) haut = y;
        if (y > bas) bas = y;
      }
    }
  }

  // Image vide ou d'une seule couleur : on garde tout
  if (droite < 0) return { x: 0, y: 0, largeur, hauteur };

  // Petite marge de respiration autour du dessin (2 % de sa taille)
  const marge = Math.round(Math.max(droite - gauche, bas - haut) * 0.02);
  const x = Math.max(0, gauche - marge);
  const y = Math.max(0, haut - marge);
  return {
    x,
    y,
    largeur: Math.min(largeur, droite + marge + 1) - x,
    hauteur: Math.min(hauteur, bas + marge + 1) - y,
  };
}
