// La carte du monde tactile : dessin des pays, zoom, onglets des régions et drapeaux.
//
// Principe :
// - les contours des pays viennent de world-atlas (Natural Earth, domaine public),
//   inclus dans l'application pour fonctionner sans internet ;
// - d3-geo transforme ces contours en dessin SVG (projection Mercator) ;
// - d3-zoom gère le pincement à deux doigts, le double toucher et le glissement ;
// - les drapeaux sont des boutons HTML posés au-dessus de la carte ; ils apparaissent
//   dès le premier zoom et gardent toujours la même taille à l'écran.

import { geoMercator, geoPath, geoArea, geoCentroid, geoContains } from 'd3-geo';
import { zoom, zoomIdentity, zoomTransform } from 'd3-zoom';
import { select, pointer } from 'd3-selection';
import 'd3-transition'; // permet les zooms animés (.transition())
import { feature } from 'topojson-client';
import { presimplify, simplify, quantile } from 'topojson-simplify';
import monde from 'world-atlas/countries-50m.json';
import { codeDuPays, nomDuPays } from './pays.js';
import { langue } from './traductions.js';

// Régions des onglets : [[longitude ouest, latitude sud], [longitude est, latitude nord]]
// "monde" vaut null : on revient à la vue complète.
export const REGIONS = {
  monde: null,
  europe: [[-13, 35], [42, 66]],
  afrique: [[-20, -36], [52, 38]],
  asie: [[26, -11], [150, 56]],
  // Amériques : cadrées comme en v1, du nord des États-Unis au sud du Brésil
  // (le Grand Nord canadien et la Patagonie restent accessibles en faisant glisser la carte)
  ameriques: [[-125, -45], [-35, 55]],
  oceanie: [[110, -48], [180, 0]],
};

// Niveau de zoom à partir duquel les drapeaux s'affichent (1 = carte entière).
// Comme en v1, ils apparaissent dès le premier zoom (y compris avec les onglets).
const ZOOM_DRAPEAUX = 1.05;

// Zoom maximum autorisé
const ZOOM_MAX = 40;

// Taille des drapeaux : proportionnelle au zoom, comme les pays (un drapeau garde la même
// taille par rapport à son pays). Petits au premier zoom pour ne pas couvrir la carte,
// puis ils grandissent avec elle, sans dépasser 64 px de large (ils resteraient sinon
// énormes au zoom maximum). La hauteur suit (format allongé 20 × 14).
// Les petits pays (îles des Caraïbes, du Pacifique…) ont un drapeau à leur mesure : pas plus
// large que le pays lui-même à l'écran, avec un minimum pour rester visible et touchable.
// Ainsi les drapeaux ne se chevauchent pas et ne cachent pas les îles.
const LARGEUR_DRAPEAU_PAR_ZOOM = 7;  // largeur en px pour un zoom de 1 (×1,6 = 11 px au premier zoom)
const LARGEUR_DRAPEAU_MIN = 8;
const LARGEUR_DRAPEAU_PETIT_PAYS = 12; // minimum quand le zoom est fort, pour les tout petits pays
const LARGEUR_DRAPEAU_MAX = 64;

// « facteur » : 1 sur un écran horizontal. Sur un écran vertical, l'écran est étroit : pour voir
// un continent on zoome davantage, et les drapeaux (proportionnels au zoom) devenaient beaucoup
// trop grands et se chevauchaient (55" vertical de Neuchâtel, 2026-12-22). Ils sont réduits
// selon le rapport largeur / hauteur de l'écran.
function largeurDuDrapeau(zoomActuel, tailleDuPays, facteur = 1) {
  const selonLeZoom = LARGEUR_DRAPEAU_PAR_ZOOM * zoomActuel * facteur;
  const selonLePays = Math.max(LARGEUR_DRAPEAU_PETIT_PAYS, tailleDuPays * zoomActuel);
  const largeur = Math.min(selonLeZoom, selonLePays, LARGEUR_DRAPEAU_MAX * facteur);
  return Math.round(Math.max(LARGEUR_DRAPEAU_MIN, largeur));
}

// Durée des zooms animés (en millisecondes)
const DUREE_ANIMATION = 750;

// Territoires d'outre-mer que la carte dessine comme une partie de la France.
// Chaque morceau de la France est rattaché à son territoire selon sa position
// [longitude, latitude] ; tout le reste (métropole, Corse, îles) reste la France.
const OUTRE_MER_DE_LA_FRANCE = [
  { code: 'GF', ouest: -55, est: -51, sud: 1, nord: 6.5 },      // Guyane
  { code: 'GP', ouest: -62, est: -60.9, sud: 15.7, nord: 16.6 }, // Guadeloupe
  { code: 'MQ', ouest: -61.3, est: -60.7, sud: 14.3, nord: 15 }, // Martinique
  { code: 'RE', ouest: 55, est: 56, sud: -21.5, nord: -20.8 },   // La Réunion
  { code: 'YT', ouest: 44.9, est: 45.4, sud: -13.1, nord: -12.5 }, // Mayotte
];

function territoireDuMorceau(polygone) {
  const [longitude, latitude] = geoCentroid({ type: 'Polygon', coordinates: polygone });
  const territoire = OUTRE_MER_DE_LA_FRANCE.find((t) =>
    longitude >= t.ouest && longitude <= t.est && latitude >= t.sud && latitude <= t.nord);
  return territoire?.code ?? 'FR';
}

// Sépare la France en France + territoires d'outre-mer, pour que chacun soit touchable
// à part (avec son nom et ses langues). Les coordonnées ne changent pas : chaque morceau
// garde exactement son tracé d'origine, dans le même ordre, il est juste rangé à part.
function separerLOutreMer(entite) {
  if (entite.properties.name !== 'France' || entite.geometry.type !== 'MultiPolygon') {
    return [{ entite, code: codeDuPays(entite) }];
  }
  const morceauxParCode = new Map();
  entite.geometry.coordinates.forEach((polygone) => {
    const code = territoireDuMorceau(polygone);
    if (!morceauxParCode.has(code)) morceauxParCode.set(code, []);
    morceauxParCode.get(code).push(polygone);
  });
  return [...morceauxParCode].map(([code, polygones]) => ({
    code,
    entite: {
      ...entite,
      properties: { ...entite.properties, territoire: code },
      geometry: { type: 'MultiPolygon', coordinates: polygones },
    },
  }));
}

// Liste des pays de la carte (sans l'Antarctique, inutile ici)
function listeDesPays(topologie) {
  return feature(topologie, topologie.objects.countries).features
    .filter((entite) => entite.properties.name !== 'Antarctica')
    .flatMap(separerLOutreMer);
}
const PAYS_COMPLETS = listeDesPays(monde);

// Codes à 2 lettres de tous les pays de la carte (utilisés par la recherche)
export const CODES_PAYS = PAYS_COMPLETS.map((p) => p.code).filter(Boolean);

// MODE LÉGER (tablette modeste) : contours des pays simplifiés, avec beaucoup moins de points
// à dessiner. On garde les points les plus importants de chaque contour (algorithme de
// Visvalingam, topojson-simplify) ; chaque morceau de contour garde au moins deux points en
// plus de ses extrémités, pour que les petites îles restent visibles et touchables.
const PART_DES_POINTS_GARDES = 0.5; // 0,3 rendait les côtes anguleuses au zoom maximum
function paysSimplifies() {
  const topologie = presimplify(structuredClone(monde));
  topologie.arcs.forEach((arc) => {
    const interieurs = arc.slice(1, -1).sort((a, b) => b[2] - a[2]).slice(0, 2);
    interieurs.forEach((point) => { point[2] = Infinity; });
  });
  // (quantile : poids minimum pour ne garder que cette part des points ; 80 000 → ~45 000 points)
  return listeDesPays(simplify(topologie, quantile(topologie, PART_DES_POINTS_GARDES)));
}

export function creerCarte({
  svgElement, coucheDrapeaux, donnees, quandPaysTouche, quandMerTouchee, leger = false,
}) {
  const svg = select(svgElement);
  const PAYS = leger ? paysSimplifies() : PAYS_COMPLETS;

  // Fluidité sur les tablettes modestes : pendant un geste (glisser, zoomer) ou une animation,
  // on ne redessine pas la carte à chaque image. On déplace et on agrandit l'image déjà dessinée
  // (transformation CSS, faite par la carte graphique), puis on redessine la carte nette une seule
  // fois à la fin du geste. Pour cela :
  // - les gestes sont écoutés sur un cadre (div) qui contient la carte et les drapeaux ;
  // - la carte (svg) est trois fois plus large que l'écran (un écran de plus à gauche et à droite),
  //   pour qu'en glissant on voie déjà la suite de la carte et pas un bord vide.
  const cadreElement = document.createElement('div');
  cadreElement.className = 'cadre-carte';
  svgElement.parentNode.insertBefore(cadreElement, svgElement);
  cadreElement.append(svgElement, coucheDrapeaux);
  const zoneGestes = select(cadreElement);
  const projection = geoMercator();
  const chemin = geoPath(projection);

  // Carte « sans fin » : en glissant vers la droite, on retrouve les Amériques après l'Asie,
  // comme sur un globe. Le groupe des pays (les vrais tracés, jamais modifiés) est affiché
  // plusieurs fois côte à côte : l'original, toujours placé là où l'on regarde, et des copies
  // (<use>, simples reflets de l'original) à sa gauche et à sa droite.
  // Le groupe « zoom » est celui qu'on agrandit et déplace quand on zoome ou glisse.
  const groupeZoom = svg.append('g').attr('class', 'zoom-carte');
  const groupePays = groupeZoom.append('g').attr('class', 'pays').attr('id', 'pays-original');
  const DECALAGES_COPIES = [-2, -1, 1, 2]; // en « tours du monde » par rapport à l'original
  const copies = groupeZoom.selectAll('use')
    .data(DECALAGES_COPIES)
    .join('use')
    .attr('class', 'pays-copie'); // le lien vers l'original est posé quand la copie est visible
  // Calque de mise en valeur du pays choisi, au-dessus de tout (voir selectionnerPays)
  const calqueSelection = groupeZoom.append('g').attr('class', 'selection');
  let paysSelectionne = null;
  let largeurMonde = 0;  // largeur d'un tour du monde, en pixels (zoom 1)
  let tourActuel = 0;    // n° du tour du monde où se trouve l'original (0 = position de départ)

  // Un <path> par pays
  const formes = groupePays.selectAll('path')
    .data(PAYS)
    .join('path')
    .attr('class', (p) => {
      if (!p.code) return 'sans-code'; // territoire sans code : pas touchable
      return donnees.pays[p.code] ? 'avec-langues' : '';
    })
    .on('click', (evenement, p) => {
      if (p.code) quandPaysTouche(p.code);
    });

  // Un bouton-drapeau par pays (la classe "fi fi-xx" vient de la bibliothèque flag-icons)
  const drapeaux = PAYS.filter((p) => p.code).map((p) => {
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'drapeau';
    bouton.innerHTML = `<span class="fi fi-${p.code.toLowerCase()}"></span>`;
    bouton.addEventListener('click', () => quandPaysTouche(p.code));
    coucheDrapeaux.appendChild(bouton);
    // Point d'ancrage du drapeau : centre de la plus grande partie du pays
    // (pour la France, la métropole plutôt que la moyenne avec la Guyane)
    return { ...p, bouton, centre: centreDeLaPlusGrandePartie(p.entite), position: [0, 0], taille: 0, largeur: 0 };
  });

  // Mode léger : les drapeaux deviennent de petites images toutes prêtes (voir plus bas)
  if (leger) drapeauxEnImages(drapeaux);

  // Gestion du zoom et du déplacement au doigt
  let transformationDessinee = null; // zoom de la carte telle qu'elle est dessinée (null = jamais)
  let drapeauxAJour = true;          // drapeaux placés pour le zoom dessiné ?
  let dernierRedessinEnCours = 0;    // heure du dernier redessin pendant un dézoom

  // Redessine la carte nette pour un zoom donné (tracés, copies, drapeaux)
  function dessiner(transformation) {
    dessinerLaCarte(transformation);
    placerDrapeaux(transformation);
    drapeauxAJour = true;
    coucheDrapeaux.style.transform = '';
    coucheDrapeaux.style.opacity = '';
  }

  // Redessine seulement les pays (pas les drapeaux, qui restent cachés jusqu'à la fin du geste)
  function dessinerLaCarte(transformation) {
    transformationDessinee = transformation;
    groupeZoom.attr('transform', transformation);
    placerOriginal(transformation);
    svgElement.style.transform = '';
  }

  // Pendant un dézoom, l'image déjà dessinée rapetisse et laisse des vides autour d'elle.
  // Plutôt que d'attendre la fin du geste (jusqu'à 2-3 s avec l'élan d'un pavé tactile),
  // on redessine les pays de temps en temps (au plus tous les 150 ms) : les vides se
  // remplissent aussitôt, sans redessiner à chaque image (trop lourd pour la tablette).
  const ECHELLE_AVANT_REDESSIN = 0.92;
  const DELAI_ENTRE_REDESSINS = 150; // ms
  function redessinerSiVides(transformation) {
    const echelle = transformation.k / transformationDessinee.k;
    if (echelle >= ECHELLE_AVANT_REDESSIN) return false;
    // Mode léger : l'image déborde d'un écran tout autour ; tant qu'elle couvre encore l'écran,
    // on ne redessine pas. Sur l'Acer, ces redessins en cours de geste faisaient avancer le
    // dézoom « par étapes » (vidéo de Samuel, 2026-12-02) : il se fait maintenant d'un seul
    // mouvement, et la carte n'est redessinée qu'à la fin (ou si un vide allait apparaître).
    if (leger && imageCouvreLEcran(transformation)) return false;
    const maintenant = performance.now();
    if (maintenant - dernierRedessinEnCours < DELAI_ENTRE_REDESSINS) return false;
    dernierRedessinEnCours = maintenant;
    dessinerLaCarte(transformation);
    drapeauxAJour = false;
    coucheDrapeaux.style.opacity = '0';
    return true;
  }

  // Mode léger : l'image dessinée (de -1 à +2 écrans en largeur et en hauteur), une fois
  // déplacée et réduite, couvre-t-elle encore tout l'écran ?
  function imageCouvreLEcran(transformation) {
    const { echelle, dx, dy } = ecartAvecLImage(transformation);
    return -largeur * echelle + dx <= 0 && 2 * largeur * echelle + dx >= largeur
      && -hauteur * echelle + dy <= 0 && 2 * hauteur * echelle + dy >= hauteur;
  }

  // Décalage et agrandissement d'une transformation par rapport à l'image dessinée
  function ecartAvecLImage(transformation) {
    const t0 = transformationDessinee;
    const echelle = transformation.k / t0.k;
    return { echelle, dx: transformation.x - t0.x * echelle, dy: transformation.y - t0.y * echelle };
  }

  // Vrai si la carte a seulement glissé (même zoom), d'au plus 3/4 d'écran depuis le dernier
  // dessin : l'image dessinée (qui déborde d'un écran tout autour en mode léger) couvre encore
  // tout l'écran, et les drapeaux, déplacés avec elle, sont à leur place.
  function simpleGlissement(transformation) {
    if (!transformationDessinee || !drapeauxAJour) return false;
    const { echelle, dx, dy } = ecartAvecLImage(transformation);
    return Math.abs(echelle - 1) < 0.001
      && Math.abs(dx) < 0.75 * largeur && Math.abs(dy) < 0.75 * hauteur;
  }

  // Pendant un geste : on déplace et agrandit l'image déjà dessinée, sans la redessiner
  function deplacerLImage(transformation) {
    const { echelle, dx, dy } = ecartAvecLImage(transformation);
    const css = `translate(${dx}px, ${dy}px) scale(${echelle})`;
    svgElement.style.transform = css;
    coucheDrapeaux.style.transform = css;
    // Les drapeaux ne doivent pas grossir avec la carte : cachés le temps d'un zoom
    // (et tant qu'ils n'ont pas été replacés après un redessin pendant un dézoom)
    coucheDrapeaux.style.opacity = !drapeauxAJour || Math.abs(echelle - 1) > 0.001 ? '0' : '';
  }

  const comportementZoom = zoom()
    .scaleExtent([1, ZOOM_MAX])
    .clickDistance(12) // un toucher qui bouge un peu compte encore comme un toucher
    // (d3-zoom annonce toujours « start », puis les « zoom », puis « end », même sans animation)
    .on('zoom', (evenement) => {
      if (!transformationDessinee) dessiner(evenement.transform); // tout premier affichage
      else if (!redessinerSiVides(evenement.transform)) deplacerLImage(evenement.transform);
    })
    .on('end', (evenement) => {
      // Mode léger : après un simple glissement (sans zoom), l'image déplacée est déjà nette
      // et couvre encore l'écran : on ne la redessine pas (c'est le plus long pour la tablette)
      if (leger && simpleGlissement(evenement.transform)) return;
      dessiner(evenement.transform); // fin du geste ou de l'animation : carte nette
    });
  zoneGestes.call(comportementZoom);


  // Toucher la mer (le fond de la carte, hors des pays) : par exemple pour fermer le panneau
  // d'un pays. Après un glissement de la carte, d3-zoom annule ce « clic » : seul un toucher
  // bref compte.
  svg.on('click', (evenement) => {
    if (evenement.target === svgElement) quandMerTouchee();
  });

  // Toucher une copie : on retrouve le point touché sur la carte d'origine,
  // puis le pays qui contient ce point (ou la mer)
  copies.on('click', (evenement, n) => {
    const [x, y] = pointer(evenement, groupeZoom.node());
    const xOriginal = x - (tourActuel + n) * largeurMonde;
    let [longitude, latitude] = projection.invert([xOriginal, y]);
    longitude = ((((longitude + 180) % 360) + 360) % 360) - 180;
    const touche = PAYS.find((p) => p.code && geoContains(p.entite, [longitude, latitude]));
    if (touche) quandPaysTouche(touche.code);
    else quandMerTouchee();
  });

  // Tour du monde le plus proche d'un point x de l'écran, pour un point x0 de la carte d'origine
  function tourLePlusProche(transformation, x0, xEcran) {
    return Math.round((xEcran - transformation.applyX(x0)) / (largeurMonde * transformation.k));
  }

  // Place l'original sous le milieu de l'écran, et les copies de part et d'autre
  function placerOriginal(transformation) {
    if (!largeurMonde) return;
    const centreCarte = projection.translate()[0];
    const tour = tourLePlusProche(transformation, centreCarte, largeur / 2);
    if (tour !== tourActuel || !groupePays.attr('transform')) {
      tourActuel = tour;
      groupePays.attr('transform', `translate(${tour * largeurMonde},0)`);
      copies.attr('x', (n) => n * largeurMonde);
    }
    // Seules les copies visibles à l'écran sont affichées : une copie coûte cher à
    // redessiner (par exemple quand un pays est mis en valeur)
    copies.each(function afficherSiVisible(n) {
      const gauche = transformation.applyX(centreCarte + (tourActuel + n - 0.5) * largeurMonde);
      const droite = transformation.applyX(centreCarte + (tourActuel + n + 0.5) * largeurMonde);
      const visible = droite > -largeur && gauche < 2 * largeur; // la carte fait 3 écrans de large
      if (visible !== (this.getAttribute('href') !== null)) {
        if (visible) this.setAttribute('href', '#pays-original');
        else this.removeAttribute('href');
      }
    });
  }

  // Largeur du panneau d'un pays (variable CSS --largeur-panneau-pays, par ex. 400 px).
  // Mesurée une fois par taille d'écran (dans ajusterTaille) : la mesurer au moment du toucher
  // forçait la tablette à recalculer toute la page.
  // Écran vertical : le panneau est en bas ; sa hauteur est --hauteur-panneau-pays
  // (et sa « largeur » à droite vaut 0). Sur un écran horizontal, c'est l'inverse.
  let largeurPanneauMesuree = 0;
  let hauteurPanneauMesuree = 0;
  // Écran vertical : bas de la rangée du haut (zoom et onglets), pour que la carte et le pays
  // touché se placent dessous et non derrière elle (0 sur un écran horizontal)
  let hautCommandes = 0;
  const largeurPanneau = () => largeurPanneauMesuree;
  function mesurerPanneau() {
    const essai = document.createElement('div');
    essai.style.cssText = 'position:absolute;visibility:hidden;'
      + 'width:var(--largeur-panneau-pays);height:var(--hauteur-panneau-pays)';
    document.body.appendChild(essai);
    const { width, height } = essai.getBoundingClientRect();
    essai.remove();
    largeurPanneauMesuree = width;
    hauteurPanneauMesuree = height;
    const rangeeDuHaut = document.querySelector('.haut');
    hautCommandes = height > 0 && rangeeDuHaut ? rangeeDuHaut.offsetTop + rangeeDuHaut.offsetHeight : 0;
  }

  let largeur = 0;
  let hauteur = 0;
  let facteurDrapeaux = 1; // voir largeurDuDrapeau

  // Limites du glissement : sans limite à gauche ni à droite (la carte fait le tour du monde) ;
  // en haut et en bas, la carte entière, et au minimum l'écran. Écran vertical : le haut de la
  // carte peut descendre sous la rangée du haut, et, tant que le panneau des langues est ouvert,
  // le bas de la carte peut monter au-dessus de lui (pour y amener un pays du sud).
  let hautDuMonde = 0;
  let basDuMonde = 0;
  let panneauOuvert = false;
  function limiterGlissement() {
    comportementZoom.translateExtent([
      [-Infinity, Math.min(0, hautDuMonde - hautCommandes)],
      [Infinity, Math.max(hauteur, basDuMonde + (panneauOuvert ? hauteurPanneauMesuree : 0))],
    ]);
  }
  let regionActuelle = 'monde';

  // Calcule la taille de la carte pour remplir la zone disponible
  function ajusterTaille() {
    largeur = cadreElement.clientWidth;
    hauteur = cadreElement.clientHeight;
    mesurerPanneau();
    // La carte déborde d'un écran à gauche et à droite (voir plus haut) : mêmes coordonnées,
    // de -largeur à 2 × largeur
    // Mode léger : elle déborde aussi d'un écran en haut et en bas (styles.css), pour pouvoir
    // glisser dans tous les sens sans redessiner (voir simpleGlissement)
    const margeHaut = leger ? hauteur : 0;
    svg.attr('viewBox', `${-largeur} ${-margeHaut} ${3 * largeur} ${hauteur + 2 * margeHaut}`);
    svgElement.style.transformOrigin = `${largeur}px ${margeHaut}px`; // le coin de l'écran, dans la carte

    const toutLeMonde = { type: 'FeatureCollection', features: PAYS.map((p) => p.entite) };

    // D'abord, on fait tenir le monde entier dans l'écran
    projection.fitSize([largeur, hauteur], toutLeMonde);

    // Sur un écran en paysage, il reste des bandes vides à gauche et à droite :
    // comme en v1, on agrandit alors la carte pour remplir toute la largeur,
    // quitte à couper un peu le haut et le bas (on peut y glisser au doigt).
    const [[gauche], [droite]] = chemin.bounds(toutLeMonde);
    if (hauteurPanneauMesuree === 0 && droite - gauche < largeur) {
      projection.fitWidth(largeur, toutLeMonde);
      const [[, haut], [, bas]] = chemin.bounds(toutLeMonde);
      const [tx, ty] = projection.translate();
      projection.translate([tx, ty - (bas - haut - hauteur) / 2]); // centre verticalement
    } else if (hauteurPanneauMesuree > 0) {
      // Écran vertical : le monde entier serait une petite bande au milieu. On l'agrandit pour
      // qu'il occupe la hauteur laissée libre par le panneau des langues (on glisse au doigt
      // pour voir le reste : la carte fait le tour du monde), centré sur l'écran.
      projection.fitHeight(hauteur - hauteurPanneauMesuree - hautCommandes, toutLeMonde);
      const [[g, h], [d, b]] = chemin.bounds(toutLeMonde);
      const [tx, ty] = projection.translate();
      projection.translate([tx + largeur / 2 - (g + d) / 2, ty + (hautCommandes + hauteur) / 2 - (h + b) / 2]);
    }

    formes.attr('d', (p) => chemin(p.entite));
    drapeaux.forEach((d) => {
      d.position = projection(d.centre);
      // Taille du pays sur la carte entière (zoom 1), en px : côté moyen du rectangle qui l'entoure
      const [[x0, y0], [x1, y1]] = chemin.bounds(d.entite);
      d.taille = Math.sqrt(Math.max(0, x1 - x0) * Math.max(0, y1 - y0));
    });

    // Largeur d'un tour du monde (projection de Mercator : 2π × l'échelle)
    largeurMonde = 2 * Math.PI * projection.scale();
    // Écran vertical : drapeaux à la mesure de la largeur de l'écran (environ 0,6 ; voir largeurDuDrapeau)
    facteurDrapeaux = hauteurPanneauMesuree > 0
      ? Math.max(0.5, Math.min(1, largeur / Math.max(largeur, hauteur))) : 1;
    groupePays.attr('transform', null); // l'original et les copies seront replacés par placerOriginal

    const [[, y0], [, y1]] = chemin.bounds(toutLeMonde);
    hautDuMonde = y0;
    basDuMonde = y1;
    limiterGlissement();
    allerA(regionActuelle, false);
    if (paysSelectionne) selectionnerPays(paysSelectionne); // tracés recalculés : calque aussi
  }

  // Place les drapeaux selon le zoom actuel, et les cache si on n'a pas encore zoomé
  function placerDrapeaux(transformation) {
    // Avant le premier zoom, les drapeaux sont invisibles mais déjà placés et chargés : les ~250
    // petites images SVG sont ainsi préparées dès le démarrage, et non au premier zoom (ce qui
    // bloquait une tablette modeste plus d'une seconde).
    coucheDrapeaux.classList.toggle('visible', transformation.k >= ZOOM_DRAPEAUX);
    drapeaux.forEach((d) => {
      // Le drapeau va sur l'exemplaire du pays le plus proche du milieu de l'écran
      const tour = tourLePlusProche(transformation, d.position[0], largeur / 2);
      const [x, y] = transformation.apply([d.position[0] + tour * largeurMonde, d.position[1]]);
      // Seuls les drapeaux à l'écran (ou juste à côté) sont affichés : moins de travail pour la tablette
      const aLEcran = x > -largeur && x < 2 * largeur && y > -hauteur && y < 2 * hauteur;
      d.bouton.hidden = !aLEcran;
      if (!aLEcran) return;
      // Taille selon le zoom et la taille du pays (changée seulement à la fin d'un geste, comme la place)
      const largeurDrapeau = largeurDuDrapeau(transformation.k, d.taille, facteurDrapeaux);
      if (largeurDrapeau !== d.largeur) {
        d.largeur = largeurDrapeau;
        d.bouton.style.setProperty('--largeur-drapeau', `${largeurDrapeau}px`);
      }
      d.bouton.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    });
  }

  // Zoome sur une région des onglets ("monde", "europe", etc.)
  function allerA(nomRegion, animer = true) {
    regionActuelle = nomRegion;
    const cadre = REGIONS[nomRegion];
    let transformation = zoomIdentity;

    if (cadre) {
      // Coins de la région en pixels : [ouest, nord] en haut à gauche, [est, sud] en bas à droite
      const [x0, y0] = projection([cadre[0][0], cadre[1][1]]);
      const [x1, y1] = projection([cadre[1][0], cadre[0][1]]);
      const echelle = Math.min(largeur / (x1 - x0), hauteur / (y1 - y0));
      transformation = zoomIdentity
        .translate(largeur / 2, hauteur / 2)
        .scale(echelle)
        .translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    }

    // On reste dans le tour du monde actuel (pas de long voyage vers la position de départ)
    if (largeurMonde) transformation = transformation.translate(-tourActuel * largeurMonde, 0);

    if (animer) {
      zoneGestes.transition().duration(DUREE_ANIMATION).call(comportementZoom.transform, transformation);
    } else {
      zoneGestes.call(comportementZoom.transform, transformation);
    }
  }

  // Met un pays en valeur (orange clair, contour blanc), ou aucun si code = null.
  // Tous les morceaux du pays sont éclairés (pour la France : aussi la Guyane, etc.).
  // Les tracés d'origine ne sont pas touchés : on dessine par-dessus une copie exacte du tracé
  // du pays (même attribut « d »), en orange clair avec un contour blanc. Modifier les tracés
  // d'origine obligeait la tablette à refaire toutes les copies de la carte (carte sans fin).
  // Le calque est posé sur l'exemplaire du pays qui sera amené au milieu de l'écran,
  // et sur ses voisins de gauche et de droite.
  function selectionnerPays(code) {
    paysSelectionne = code;
    calqueSelection.selectAll('*').remove();
    const pays = drapeaux.find((d) => d.code === code);
    if (!pays || !largeurMonde) return;
    const traces = formes.filter((p) => p.code === code).nodes().map((n) => n.getAttribute('d'));
    const transformation = zoomTransform(cadreElement);
    const tour = tourLePlusProche(transformation, pays.position[0], (largeur - largeurPanneau()) / 2);
    [tour - 1, tour, tour + 1].forEach((t) => {
      const groupe = calqueSelection.append('g').attr('transform', `translate(${t * largeurMonde},0)`);
      traces.forEach((d) => groupe.append('path').attr('d', d));
    });
  }

  // Quand on touche un pays, la carte glisse pour l'amener au milieu de la partie visible,
  // à gauche du panneau des langues, ou au-dessus sur un écran vertical
  // (sur l'exemplaire du pays le plus proche). Le zoom ne change pas.
  function montrerAGaucheDuPanneau(code) {
    const pays = drapeaux.find((d) => d.code === code);
    if (!pays) return;
    panneauOuvert = true;
    limiterGlissement();
    const transformation = zoomTransform(cadreElement);
    const centreVisible = [
      (largeur - largeurPanneau()) / 2,
      (hautCommandes + hauteur - hauteurPanneauMesuree) / 2, // entre la rangée du haut et le panneau
    ];
    const tour = tourLePlusProche(transformation, pays.position[0], centreVisible[0]);
    const [x, y] = transformation.apply([pays.position[0] + tour * largeurMonde, pays.position[1]]);
    // (en haut et en bas, la carte ne dépasse pas ses bords : le pays s'en approche au mieux)
    zoneGestes.transition().duration(DUREE_ANIMATION).call(
      comportementZoom.translateBy,
      (centreVisible[0] - x) / transformation.k,
      (centreVisible[1] - y) / transformation.k,
    );
  }

  // Panneau d'un pays fermé : sur un écran vertical, la carte avait pu monter au-dessus du
  // panneau ; elle redescend pour ne pas laisser une grande bande vide en bas de l'écran
  // (vidéo de la borne de Neuchâtel, 2026-12-22). translateBy(0, 0) applique les nouvelles limites.
  function panneauFerme() {
    if (!panneauOuvert) return;
    panneauOuvert = false;
    limiterGlissement();
    if (hauteurPanneauMesuree > 0) {
      zoneGestes.transition().duration(DUREE_ANIMATION).call(comportementZoom.translateBy, 0, 0);
    }
  }

  // Boutons + et − : zoome ou dézoome autour du centre de l'écran
  function zoomer(facteur) {
    zoneGestes.transition().duration(300).call(comportementZoom.scaleBy, facteur);
  }

  // Met à jour le nom des pays (utilisé par les lecteurs d'écran) quand la langue change
  function traduire() {
    formes.attr('aria-label', (p) => (p.code ? nomDuPays(p.code, langue()) : null));
    drapeaux.forEach((d) => d.bouton.setAttribute('aria-label', nomDuPays(d.code, langue())));
  }

  // Redessine la carte quand la fenêtre change de taille (rotation de tablette, etc.)
  let minuterie;
  window.addEventListener('resize', () => {
    clearTimeout(minuterie);
    minuterie = setTimeout(ajusterTaille, 200);
  });

  ajusterTaille();
  traduire();

  // « redimensionner » : à appeler quand la zone de la carte change de taille
  // sans que la fenêtre change (par exemple quand le bandeau d'accueil apparaît)
  return {
    allerA, zoomer, selectionnerPays, montrerAGaucheDuPanneau, panneauFerme, traduire, redimensionner: ajusterTaille,
  };
}

// MODE LÉGER : les drapeaux de flag-icons sont des dessins (SVG). À chaque zoom, leur taille
// change et la tablette doit redessiner les ~250 drapeaux, certains très détaillés (armoiries) :
// c'était de loin le plus long (mesure : 260 ms de dessin pour quelques zooms, 13 ms sans eux).
// Ici, chaque drapeau est dessiné une seule fois en petite image PNG de 100 × 70 px, que la
// tablette se contente ensuite d'agrandir ou de réduire. Fait après le démarrage, par lots,
// sans bloquer la carte. (Des <canvas> posés dans la page coûtaient cher autrement : un calque
// par drapeau à recomposer à chaque image du geste.)
const IMAGE_DRAPEAU = { largeur: 100, hauteur: 70 }; // format 20 × 14 de la v1

async function drapeauxEnImages(drapeaux) {
  // Adresses des dessins, toutes lues d'abord (les lire entre deux changements
  // obligerait le navigateur à recalculer les styles de la page à chaque drapeau)
  const aConvertir = drapeaux.map(({ bouton }) => {
    const dessin = bouton.firstElementChild;
    // url("…") : l'adresse peut contenir des parenthèses (petits drapeaux inclus en « data: »)
    const adresse = getComputedStyle(dessin).backgroundImage.match(/^url\("(.*)"\)$/s)?.[1];
    return { dessin, adresse: adresse?.replace(/\\(.)/g, '$1') };
  });
  // Par lots de 30 : les images d'un lot sont préparées ensemble, puis posées en une fois
  for (let debut = 0; debut < aConvertir.length; debut += 30) {
    const lot = aConvertir.slice(debut, debut + 30);
    const images = await Promise.all(lot.map(({ adresse }) => imageDuDrapeau(adresse)));
    lot.forEach(({ dessin }, i) => {
      if (images[i]) dessin.style.backgroundImage = `url("${images[i]}")`;
    });
  }
}

// Dessine un drapeau (SVG) en petite image PNG et renvoie son adresse (blob:…) ;
// null s'il est illisible (le dessin d'origine reste alors en place)
async function imageDuDrapeau(adresse) {
  if (!adresse) return null;
  const image = new Image();
  image.src = adresse;
  try {
    // (au plus 3 s : une image qui ne se prépare jamais ne doit pas bloquer les suivantes)
    await Promise.race([image.decode(), new Promise((_, refuser) => { setTimeout(refuser, 3000); })]);
  } catch {
    return null;
  }
  // Les drapeaux de flag-icons sont au format 4 × 3 : on les dessine sur toute la largeur,
  // un peu rognés en haut et en bas (comme « background-size: cover »). On donne seulement la
  // place d'arrivée : ces dessins n'ont pas toujours de taille propre (naturalWidth = 0).
  const toile = document.createElement('canvas');
  toile.width = IMAGE_DRAPEAU.largeur;
  toile.height = IMAGE_DRAPEAU.hauteur;
  const hauteurDessin = IMAGE_DRAPEAU.largeur * 0.75;
  toile.getContext('2d').drawImage(
    image, 0, (IMAGE_DRAPEAU.hauteur - hauteurDessin) / 2, IMAGE_DRAPEAU.largeur, hauteurDessin,
  );
  const png = await new Promise((resoudre) => { toile.toBlob(resoudre, 'image/png'); });
  return png ? URL.createObjectURL(png) : null;
}

// Pour un pays en plusieurs morceaux (îles, territoires d'outre-mer),
// renvoie le centre du plus grand morceau.
export function centreDeLaPlusGrandePartie(entite) {
  if (entite.geometry.type !== 'MultiPolygon') return geoCentroid(entite);
  const morceaux = entite.geometry.coordinates.map((coordonnees) => ({
    type: 'Polygon',
    coordinates: coordonnees,
  }));
  const plusGrand = morceaux.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a));
  return geoCentroid(plusGrand);
}
