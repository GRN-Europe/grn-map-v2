# Consignes pour Claude Code — GRN map v2

- Répondre et commenter le code en français.
- Garder le code simple : JavaScript sans framework, un fichier par zone de l'application.
- Borne tactile : grandes zones à toucher (≥ 52 px), jamais d'action au survol, pas de zoom de la page.
- Tout ce qui s'affiche doit fonctionner hors ligne (pas de ressources chargées depuis internet),
  sauf la page 5fish ouverte avec « Ouvrir ici ».
- Tout texte visible passe par `texte("cle")` (src/traductions.js) ; les textes sont dans
  src/langues/ (un fichier par langue, l'anglais sert de secours).
- Les liens 5fish pointent vers https://fivefish.org (5fish.mobi y redirige).
- Données : src/donnees/5fish.json (228 pays, 7 113 langues), lien par langue avec « {pays} » à remplacer
  par le code du pays (lienFivefish dans src/pays.js). Pas d'API : pages publiques de fivefish.org,
  collecte autorisée par GRN (directeur Europe).
- Lancer : `npm run dev` (Node.js est dans /usr/local/bin).

## Décisions déjà prises

- Codes d'accès à la carte (demande de GRN Europe) : obligatoires pour tous (bornes et visiteurs),
  un code par église ou personne, valable sur un seul appareil ; création et suivi sur /admin.html
  (FR / EN, exception à la règle des 7 langues : page interne). Serveur : dossier api/, base Redis
  Upstash dans Vercel, mot de passe ADMIN_MOT_DE_PASSE (variable d'environnement Vercel).
- Code des réglages de la borne : GRNMAP par défaut et toujours valable comme code de secours de GRN Europe ;
  chaque église peut définir le sien (empreinte enregistrée, incluse dans le lien de configuration).
- Le lien de configuration contient les réglages simples, pas les images du PDF.
- Diaporama d'origine : public/diaporama/diapo-1…6.jpg (export de la présentation GRN) ;
  la diapositive 5 dit « 6593 languages » (à corriger dans la présentation si besoin).
- Mode borne actif sur l'adresse simple (choix de GRN Europe) : l'application démarre sur
  l'écran d'accueil (diaporama). ?presentation=0 désactive le mode borne (site normal).
- Publication : GitHub GRN-Europe/grn-map-v2 (public), Vercel équipe GRN-Europe (Hobby),
  adresse officielle https://map.grneu.org (CNAME map chez Hostinger vers Vercel ; ancienne adresse
  https://grn-map-v2.vercel.app). Git en ligne de commande n'est pas installé : les envois se font
  avec GitHub Desktop.
- RÈGLE (Samuel, 2027-01-01) : deux versions permanentes et séparées de la map.
  « main » = https://map.grneu.org = toutes les bornes sauf l'Acer. « acer-16 » = uniquement la tablette Acer,
  utilisée en borne publique (https://grn-map-v2-git-acer-16-grn-europe.vercel.app, adresse à ne pas changer).
  Ne JAMAIS fusionner acer-16 dans main (ni dans essais, qui va ensuite dans main), ne JAMAIS supprimer ni
  renommer acer-16. Le sens inverse (essais vers acer-16) reste possible, avec l'accord de Samuel.
- Plein écran (mode borne) : le bouton ⛶ demande le code pour en sortir ; après une sortie par Échap
  ou geste, le plein écran revient au toucher suivant. Un site ne peut pas bloquer totalement la sortie :
  pour un vrai verrouillage, mode kiosque de l'appareil (Accès guidé iPad, Accès attribué Windows).
- Mises à jour : la borne vérifie toutes les heures s'il existe une nouvelle version et recharge
  la page au passage en veille (jamais pendant qu'un visiteur l'utilise).
- Toucher la mer (hors des pays) ferme le panneau du pays sélectionné (demande de GRN Europe).
- Recherche (loupe, comme en v1) : pays (nom dans la langue de la borne ou en anglais) et langues ;
  un pays ouvre son panneau, une langue ouvre directement son QR code.
  Noms alternatifs (2026-11-30, accord de Samuel, ILT et directeur Europe) : liste « autres » de chaque
  langue dans 5fish.json (~41 000 noms), lue sur la page publique https://fivefish.org/search?s=a…z
  (scripts/noms-alternatifs-5fish.mjs, lancé aussi à la fin de mettre-a-jour-5fish.mjs). Trouvée par un
  autre nom, la langue s'affiche « Pulaar (Peul) ». Noms simplifiés préparés une fois (recherche.js).
  Noms traduits (2026-12-02, accord de Samuel) : nom de chaque langue dans fr/de/es/it/pt/nl quand 5fish
  le traduit (page pays avec ?ui=, scripts/noms-traduits-5fish.mjs, lancé aussi par mettre-a-jour-5fish.mjs) ;
  sinon nom anglais. Le panneau d'un pays trie les langues selon le nom affiché (Intl.Collator) ;
  la loupe cherche le nom traduit et le nom anglais.
- Bandeau d'accueil : bande blanche de 120 px en haut (agrandie à la demande de GRN Europe) (bordure orange), logo à gauche de la phrase ;
  la carte, le panneau d'un pays et l'écran de veille se placent dessous.
  Toucher le bandeau (logo ou phrase) ramène à l'écran d'accueil (passerEnVeille, main.js).
  Police de la phrase (2026-11-28, pour Nouvel Impact dont les diapositives sont en Montserrat/Inter) :
  réglage « Police de la phrase » = habituelle (défaut) / Montserrat 800 / Inter 600.
  2026-12-21 (demande de Samuel, choix laissé à Claude) : 30 polices libres OFL (@fontsource), src/polices.js ;
  la liste ne montre que celles de l'écriture de la phrase, reconnue pendant la frappe (phrase vide :
  langue de la borne ; chinois simplifié/traditionnel selon la langue de la borne) ; un grand bouton par
  police, son nom écrit dans la police (comme Word) (latin 10 dont Carlito ≈ Calibri,
  Caladea ≈ Cambria, Arimo ≈ Arial, Tinos ≈ Times ; arabe/persan 4, thaï 3, devanagari 3, tamoul 3,
  coréen 2, chinois 2 + 2) ; aperçu sous la liste. Rien n'est téléchargé d'avance : CSS chargé par import()
  si la police est choisie, morceaux woff2 (unicode-range) gardés à la première utilisation
  (runtimeCaching « polices », vite.config.js). Hors ligne total inchangé (~10,8 Mo), même chose sur l'Acer. « Valeurs par défaut »
  ne touche ni au code de l'église ni au bandeau.

- Ordre d'empilement (fin de styles.css) : carte / panneau / veille < bandeau < écran 5fish < fenêtres
  < « Code d'accès » (le bandeau recouvrait la barre « Retour à la carte »). QR codes inertes au toucher.
- « Ouvrir ici » : la page 5fish s'affiche dans un cadre (iframe) sous une barre sombre avec
  le bouton orange « ↩ Retour à la carte », le nom « Langue (Pays) » et
  « Retour à la carte dans m:ss ». Délai par défaut : 3 minutes, réglable.
  5fish s'y ouvre dans la langue de la borne (paramètre ?ui=fr|en|de|es|it|pt|nl) ; le QR code
  n'impose pas de langue (5fish suit alors la langue du téléphone du visiteur).
- Vidéos de 5fish (film JÉSUS, YouTube…) : elles ouvrent d'autres sites, bloqués dans le cadre
  de la borne (volontairement : le visiteur ne doit pas quitter la borne). Dans la barre sombre,
  « 📱 Vidéos : continuez sur votre téléphone » + petit QR code de la page de la langue (solution A).
- Pendant les 10 dernières secondes : fenêtre « Je suis toujours là » ; la toucher relance le délai.
- Les drapeaux de tous les pays apparaissent dès le premier zoom (comme en v1), au format 20 × 14
  de la v1 ; onglet Amériques cadré comme en v1. Taille (2026-11-19, venue de l'essai) : proportionnelle
  au zoom (7 px × zoom, de 8 à 64 px de large) et jamais plus large que le pays à l'écran (minimum 12 px),
  pour ne pas cacher les petites îles (carte.js, largeurDuDrapeau). Des tailles fixes plus grandes
  (32 × 24, 26 × 18) rendaient la carte brouillon.
- Écran d'accueil (demande de GRN Europe) : bulle « La Bonne Nouvelle dans ta langue ici ! » posée sur le bord
  de la mini-carte (texte veilleBulle, 7 langues) et main animée (index tendu) qui va de pays en pays
  en « cliquant » (onde + pays éclairé) — src/curseur-veille.js.
- Diaporama de veille : chaque image reste 20 secondes par défaut (valeur de la v1), réglable.
- Écran de veille de la v1 : fond en dégradé bleu nuit (plus clair en haut au centre) ; deux
  cartes arrondies côte à côte de même taille — à gauche une carte du monde miniature
  (orange sur bleu nuit), à droite l'image du diaporama (le texte est dans l'image) ;
  logo GRN blanc centré dessous ; bouton plein écran en bas à droite.
- Carte (comme la v1) : plein écran ; en haut à gauche boutons + / − (le titre est en bas à gauche depuis le 2026-11-28) ; au centre pastille blanche avec les onglets et la loupe
  de recherche ; en bas à gauche logo GRN ; en bas à droite plein écran et roue ⚙ des réglages.
- La langue de la borne est choisie par l'église dans les réglages (liste déroulante, pas sur
  la carte). Langues : fr, en, de, es, it, pt (portugais d'Europe), nl. Les traductions de, es,
  it, pt, nl ont été préparées par Claude et doivent être relues par des locuteurs natifs.
  Chinois simplifié ajouté le 2026-12-06 (accord de Samuel, sur essais) : src/langues/zh.js,
  code « zh » dans la map, « zh-Hans » pour 5fish (codeFivefish) et l'attribut lang (langueHtml) ;
  polices chinoises du système (fin de styles.css) ; la loupe cherche dès un seul caractère chinois.
  Textes préparés par Claude, à faire relire. 5fish propose plus de 70 langues d'affichage (?ui=),
  mais ne traduit les noms des langues que dans 17 (vérifié le 2026-12-06).
  10 langues ajoutées le 2026-12-06 (accord de Samuel, sur essais), celles où 5fish traduit les noms :
  ar, fa (droite à gauche : droiteAGauche → <html dir="rtl">), ru, hi, id, ko, ta, th, vi,
  zh-Hant (noms des pays par Intl.DisplayNames, nomsDesPaysDuNavigateur dans pays.js).
  Népalais (ne) ajouté aussi le 2026-12-06 à la demande de Samuel : menus et pays en népalais
  (Intl.DisplayNames), noms des langues en anglais (5fish ne les traduit pas en népalais).
  Tagalog (tl) ajouté le 2026-12-08 à la demande de Samuel, même principe que le népalais
  (pays par Intl.DisplayNames « fil », beaucoup restent en anglais ; noms des langues en anglais).
  Les autres langues de 5fish (polonais, roumain…) : plus tard, à la demande d'une église.
- Nom natif sous le nom d'une langue (2026-12-06, idée de Samuel) : « Arabe » puis « العربية » en
  petit dessous (panneau d'un pays, .nom-natif). Champ « natif » de 5fish.json, calculé sans internet
  par scripts/noms-natifs.mjs depuis la liste CLDR de Node (Intl.DisplayNames) : 464 langues sur 7 157
  (nom anglais identique, ou suivi d'un dialecte « : … » / « , … »). Pas affiché s'il est déjà dans
  le nom. 5fish ne donne pas ces noms ; globalrecordings.net est protégé contre les robots (bunny.net) :
  ne pas contourner. 2026-12-09 : GRN a envoyé ses noms vernaculaires (2 485 langues,
  scripts/noms-vernaculaires-grn.tsv) : utilisés quand CLDR n'a rien (853 de plus, 1 317 au total),
  sauf noms faits des mêmes mots que le nom anglais et ECARTES (Cheyenne, Haisla).
  Tout nouveau texte doit être ajouté dans tous les fichiers de src/langues/. Phrase d'accueil de l'église :
  une seule case (2026-12-21, demande de Samuel : la borne garde la langue choisie à l'installation),
  enregistrée { langue: phrase } ; affichée quelle que soit la langue (phraseDansLaLangue, bandeau.js).
  Logo de l'église : PNG, JPG, SVG ou PDF (2026-12-22 : première page dessinée par pdf.js, marges rognées) ;
  gardé jusqu'à 276 × 1020 px (3 × la taille affichée, net sur un 4K), découpé dans l'original, en WebP.
  Plus de « Autres langues (facultatif) » ; un ancien réglage à plusieurs langues garde celle de la borne.
- Réglages de la v1 (étape 5), fenêtre blanche « Réglages de la borne » / « Ces réglages sont
  enregistrés sur cet appareil. » (en v2, la liste déroulante des langues remplace FR | EN) :
  1. d'abord « Code d'accès » + boutons « Valider » (orange) et « Fermer » ;
  2. puis : « Durée de chaque image du diaporama (secondes) » = 20 ;
     « Retour au diaporama après inactivité (secondes) » = 180 (minimum 10 s, v1 : 240) ;
     « Retour à la carte depuis le site GRN (secondes) » = 180 (v1 : 240, 3 min demandé pour la v2),
     aide « 0 = pas de retour automatique. Actif en mode borne uniquement. » ;
     « Images du diaporama » : « PDF « nom.pdf », 6 images, chargé le jj/mm/aaaa. »,
     « Une page du PDF = une image. Format paysage 16/9 conseillé. »,
     boutons « Charger un PDF » et « Diaporama d'origine » ;
     boutons « Enregistrer » (orange), « Copier le lien de configuration »,
     « Valeurs par défaut », « Fermer ».
  Le bandeau d'accueil de l'église (étape 6) s'ajoutera dans cette même fenêtre.
- Textes : police du système et tailles de la v1 (onglets 17 px, noms de langues 17 px demi-gras #333,
  nom du pays 28 px) — section « alignées sur la v1 » à la fin de styles.css.
- Couleurs de la carte (choix de GRN Europe, 2026-11-28, venu de l'essai « essais-2 ?mer=blanche ») :
  mer blanche #ffffff, pays bleu officiel GRN #005a7e (touché #0a7fae), frontières blanches, pays choisi
  orange clair #f4a24c ; onglet actif orange #ff6a13. Fonds de la veille et barre 5fish restent bleu nuit #0c1a2b.
  Avant (v1) : mer #0c1a2b, pays orange brûlé #c4561a.
  Boutons ⛶ et ⚙ de la carte : icônes bleu nuit sur rond blanc léger (le gris blanc de la v1 serait invisible).
- Panneau d'un pays (rapidité sur tablette modeste, la Chine a 341 langues) : les 30 premières
  langues s'affichent tout de suite (nom seul), la suite par lots de 80 en rendant la main ;
  chaque petit QR code n'est calculé que lorsqu'il arrive à l'écran (IntersectionObserver),
  sa place de 64 × 64 px est réservée (carré pâle) ; QR codes gardés en mémoire (src/qr.js).
  Mesure (CPU ralenti ×6) : ouverture de la Chine 1,7 s → ~120 ms. Ne pas revenir à un calcul
  de tous les QR codes à l'ouverture.
- Outre-mer : world-atlas dessine la Guyane, la Guadeloupe, la Martinique, La Réunion et Mayotte
  dans la France. carte.js (separerLOutreMer) range ces morceaux dans des tracés à part (GF, GP, MQ,
  RE, YT), sans changer une seule coordonnée : chacun a son nom, son drapeau et ses langues 5fish.
  La mini-carte de l'écran de veille n'est pas concernée.
- Réglages, section « Mise à jour » (src/mise-a-jour.js) : « Version du … » = date de la publication
  (__DATE_VERSION__, fixée par vite.config.js à chaque « npm run build », donc à chaque envoi sur
  GitHub). Le bouton « Mettre à jour » lit /version.json sur internet (exclu de la mémoire hors ligne),
  et si la version publiée est plus récente : enregistrement.update() du service worker, attente de
  son activation, message « Mise à jour effectuée », rechargement. Sinon « La map est à jour » ;
  sans réseau « Pas de connexion internet… ». Le hors-ligne ne change pas.
- Carte sans fin (demande de GRN Europe) : en glissant à droite, les Amériques reviennent après l'Asie.
  carte.js : les vrais tracés sont dans <g id="pays-original"> (jamais modifiés), replacé sous le
  milieu de l'écran (tourActuel) ; des copies <use> à ±1 et ±2 tours du monde, affichées seulement
  si visibles (une copie se redessine à chaque mise en valeur). Toucher une copie : geoContains
  retrouve le pays. Les drapeaux vont sur l'exemplaire le plus proche du milieu de l'écran.
  Glissement horizontal sans limite (translateExtent ±Infinity).
- Toucher un pays (carte, drapeau ou recherche) : carte.montrerAGaucheDuPanneau(code) le fait glisser
  au milieu de la partie visible, à gauche du panneau des langues, sans changer le zoom.
- Version d'essai : branche « essais » (GitHub Desktop), publiée par Vercel en « Preview » à une adresse
  à part (…-git-essais-….vercel.app) ; « main » = map.grneu.org = les bornes. Une adresse différente a sa
  propre mémoire hors ligne : les bornes ne voient jamais l'essai. Sur l'essai (VERCEL_ENV=preview,
  __VERSION_ESSAI__, src/essai.js) : étiquette jaune « Version d'essai : pas pour les bornes », pas d'écran
  « Code d'accès » (les codes des Églises ne sont jamais consommés), réglages « Version d'essai du … ».
  Avant de déposer des fichiers chez Samuel, lui faire vérifier la branche active dans GitHub Desktop.
  Passer un essai en officiel : sur main, Branch > Merge into current branch… > essais, puis Push origin.
- Fluidité sur tablette modeste (Acer, 2026-11-13) : pendant un geste ou une animation, la carte n'est
  pas redessinée ; carte.js déplace/agrandit l'image déjà dessinée en CSS (svg et couche des drapeaux,
  will-change: transform) et redessine net à l'événement « end » de d3-zoom. Les gestes sont écoutés
  sur un cadre div (.cadre-carte) ; le svg fait 3 écrans de large (viewBox -largeur…2×largeur).
  Les drapeaux sont placés et chargés dès le démarrage (visibility: hidden) : les ~250 SVG de
  flag-icons préparés au premier zoom bloquaient la tablette > 1 s. Drapeaux hors écran : hidden.
  Largeur du panneau mesurée une fois par taille d'écran (pas au toucher).
- Toucher d'un pays (2026-11-13) : le pays choisi est dessiné dans un calque à part (g.selection,
  copie des tracés, pointer-events: none) au lieu d'une classe sur le tracé : changer une classe sur
  #pays-original forçait le navigateur à recopier toutes les copies <use> du monde. Le panneau ne lit
  ni n'écrit scrollTop à la première ouverture (mise en page forcée) ; les lignes de la liste ont
  content-visibility: auto (Chine : 341 langues mises en page seulement à l'écran).
- Logo GRN Europe en bas à gauche (2026-11-28) : logo en couleurs sans carré noir (léger fond blanc),
  et à côté, en bleu GRN #005a7e, « GRN map » / « + de 6 700 langues » (texte titreCarteLangues, sans point).
  Le toucher affiche le QR code de https://grneu.org dans la fenêtre QR (sans « Ouvrir ici », texte scannezSite) :
  jamais de sortie de la map vers un site (2026-11-13).
- Filet de sécurité hors ligne (2026-11-13) : après plusieurs publications rapprochées, Chrome a
  gardé une mémoire (service worker) qui servait une page pointant vers des fichiers disparus :
  page sans mise en forme, même après Cmd+Maj+R ; réparé par « Clear site data ». Protection : script
  en ligne dans index.html ; main.js pose window.__carteDemarree. Si la carte n'a pas démarré au bout
  de 20 s et que /version.json répond, on désinscrit le service worker, on vide les caches et on
  recharge, une fois par onglet (sessionStorage). Hors ligne : rien n'est effacé.
- Écran vertical (2026-11-24) : réglage « Orientation de l'écran » (horizontal par défaut / vertical),
  mise en page adaptée, pas une rotation. Classe body.ecran-vertical (main.js), section « Écran vertical »
  à la fin de styles.css : panneau des langues en bas (--hauteur-panneau-pays, 2 colonnes), grande
  fenêtre QR, veille : diaporama 2/3 en haut sous le bandeau (images en entier, object-fit: contain), mini-carte 1/3 dessous. carte.js : fitHeight au-dessus du panneau,
  le pays touché se place au milieu de la partie visible. « Valeurs par défaut » garde l'orientation.
  2026-12-22 (55" de Neuchâtel) : rangée du haut sur une ligne (+ / − côte à côte, onglets sans barre de
  défilement) ; carte.js (hautCommandes) place la carte et le pays touché sous cette rangée.
  Panneau fermé : la carte redescend (panneauFerme). Drapeaux réduits selon largeur / hauteur de l'écran
  (facteurDrapeaux, ≈ 0,6), sinon beaucoup trop grands et serrés.
- Mode léger (2026-12-02, pour l'Acer Iconia A16 Android, saccadé sur la vidéo de Samuel) : réglage
  « Type d'appareil » = Ordinateur ou grand écran (défaut) / Tablette modeste ; ?leger=1 l'active aussi.
  Changer ce réglage recharge la page ; « Valeurs par défaut » le garde. body.mode-leger + carte.js (leger) :
  drapeaux SVG redessinés une fois en PNG 100 × 70 (blob) — c'était le plus lourd à chaque zoom ;
  contours simplifiés (topojson-simplify, 50 % des points, petites îles gardées) ; carte débordant
  d'un écran tout autour et pas de redessin après un simple glissement (simpleGlissement) ;
  pas de couleur au toucher (:active), pas d'ombre des drapeaux, shape-rendering optimizeSpeed.
  Mesure (Chrome sans GPU, CPU ×4) : image la plus longue 79 → 22 ms, dessin −85 %, pixellisation −55 %.
  Branche à part « acer-16 » (demande de Samuel : ne pas toucher à la version des iiyama 27"/75" avec NUC),
  adresse https://grn-map-v2-git-acer-16-grn-europe.vercel.app ; sur cette branche, le mode léger est
  le réglage par défaut. essais et main n'ont pas ce mode.
  Dézoom « par étapes » sur l'Acer (2026-12-02) : en mode léger, pas de redessin pendant le dézoom tant que
  l'image (qui déborde d'un écran tout autour) couvre encore l'écran (imageCouvreLEcran) ; de l'Europe au
  monde entier : 1 redessin pendant le geste au lieu d'un toutes les 150 ms.
- Branche acer-16 (2027-01-01) : pas d'étiquette jaune « Version d'essai » (main.js n'appelle plus
  afficherEtiquetteEssai) ; toujours pas d'écran « Code d'accès ». Barre d'outils Vercel coupée par la variable
  VERCEL_PREVIEW_FEEDBACK_ENABLED=0 (Vercel, environnement Preview, branche acer-16 seulement).
