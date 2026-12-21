// Polices proposées pour la phrase du bandeau d'accueil (réglage « Police de la phrase »).
//
// Toutes sont libres (licence SIL OFL, paquets @fontsource). Pour ne jamais ralentir la carte :
// - le fichier CSS d'une police n'est chargé que si l'église l'a choisie (import() ci-dessous) ;
// - le navigateur ne télécharge que les morceaux de la police qui contiennent les caractères
//   de la phrase (unicode-range) : quelques dizaines de Ko, même pour le chinois ;
// - ces morceaux sont gardés sur l'appareil à la première utilisation (cache « polices » du
//   service worker, vite.config.js) : ensuite tout marche hors ligne.
// La liste des réglages ne montre que les polices qui ont l'écriture de la phrase
// (ou, phrase vide, celle de la langue de la borne).

export const POLICES = [
  // Alphabet latin (et souvent vietnamien, cyrillique). Les quatre premières ont les mêmes
  // dimensions que des polices de Word, d'où « ≈ ».
  { id: 'carlito', nom: 'Carlito (≈ Calibri)', famille: 'Carlito', poids: 700, ecritures: ['latin', 'vi', 'cyrillique'], charger: () => import('@fontsource/carlito/700.css') },
  { id: 'caladea', nom: 'Caladea (≈ Cambria)', famille: 'Caladea', poids: 700, ecritures: ['latin'], charger: () => import('@fontsource/caladea/700.css') },
  { id: 'arimo', nom: 'Arimo (≈ Arial)', famille: 'Arimo', poids: 700, ecritures: ['latin', 'vi', 'cyrillique'], charger: () => import('@fontsource/arimo/700.css') },
  { id: 'tinos', nom: 'Tinos (≈ Times New Roman)', famille: 'Tinos', poids: 700, ecritures: ['latin', 'vi', 'cyrillique'], charger: () => import('@fontsource/tinos/700.css') },
  { id: 'montserrat', nom: 'Montserrat', famille: 'Montserrat', poids: 800, ecritures: ['latin', 'vi', 'cyrillique'], charger: () => import('@fontsource/montserrat/800.css') },
  { id: 'inter', nom: 'Inter', famille: 'Inter', poids: 600, ecritures: ['latin', 'vi', 'cyrillique'], charger: () => import('@fontsource/inter/600.css') },
  { id: 'open-sans', nom: 'Open Sans', famille: 'Open Sans', poids: 700, ecritures: ['latin', 'vi', 'cyrillique'], charger: () => import('@fontsource/open-sans/700.css') },
  { id: 'nunito', nom: 'Nunito', famille: 'Nunito', poids: 800, ecritures: ['latin', 'vi', 'cyrillique'], charger: () => import('@fontsource/nunito/800.css') },
  { id: 'merriweather', nom: 'Merriweather', famille: 'Merriweather', poids: 700, ecritures: ['latin', 'vi', 'cyrillique'], charger: () => import('@fontsource/merriweather/700.css') },
  { id: 'playfair', nom: 'Playfair Display', famille: 'Playfair Display', poids: 700, ecritures: ['latin', 'vi', 'cyrillique'], charger: () => import('@fontsource/playfair-display/700.css') },
  { id: 'be-vietnam', nom: 'Be Vietnam Pro', famille: 'Be Vietnam Pro', poids: 700, ecritures: ['vi'], charger: () => import('@fontsource/be-vietnam-pro/700.css') },
  // Arabe et persan
  { id: 'amiri', nom: 'Amiri', famille: 'Amiri', poids: 700, ecritures: ['arabe'], charger: () => import('@fontsource/amiri/700.css') },
  { id: 'noto-naskh', nom: 'Noto Naskh Arabic', famille: 'Noto Naskh Arabic', poids: 700, ecritures: ['arabe'], charger: () => import('@fontsource/noto-naskh-arabic/700.css') },
  { id: 'cairo', nom: 'Cairo', famille: 'Cairo', poids: 700, ecritures: ['arabe'], charger: () => import('@fontsource/cairo/700.css') },
  { id: 'vazirmatn', nom: 'Vazirmatn', famille: 'Vazirmatn', poids: 700, ecritures: ['arabe'], charger: () => import('@fontsource/vazirmatn/700.css') },
  // Thaï
  { id: 'sarabun', nom: 'Sarabun', famille: 'Sarabun', poids: 700, ecritures: ['thai'], charger: () => import('@fontsource/sarabun/700.css') },
  { id: 'prompt', nom: 'Prompt', famille: 'Prompt', poids: 600, ecritures: ['thai'], charger: () => import('@fontsource/prompt/600.css') },
  { id: 'kanit', nom: 'Kanit', famille: 'Kanit', poids: 600, ecritures: ['thai'], charger: () => import('@fontsource/kanit/600.css') },
  // Hindi et népalais (devanagari)
  { id: 'mukta', nom: 'Mukta', famille: 'Mukta', poids: 700, ecritures: ['devanagari'], charger: () => import('@fontsource/mukta/700.css') },
  { id: 'hind', nom: 'Hind', famille: 'Hind', poids: 600, ecritures: ['devanagari'], charger: () => import('@fontsource/hind/600.css') },
  { id: 'tiro-devanagari', nom: 'Tiro Devanagari Hindi', famille: 'Tiro Devanagari Hindi', poids: 400, ecritures: ['devanagari'], charger: () => import('@fontsource/tiro-devanagari-hindi/400.css') },
  // Tamoul
  { id: 'mukta-malar', nom: 'Mukta Malar', famille: 'Mukta Malar', poids: 700, ecritures: ['tamoul'], charger: () => import('@fontsource/mukta-malar/700.css') },
  { id: 'catamaran', nom: 'Catamaran', famille: 'Catamaran', poids: 700, ecritures: ['tamoul'], charger: () => import('@fontsource/catamaran/700.css') },
  { id: 'hind-madurai', nom: 'Hind Madurai', famille: 'Hind Madurai', poids: 600, ecritures: ['tamoul'], charger: () => import('@fontsource/hind-madurai/600.css') },
  // Coréen
  { id: 'noto-sans-kr', nom: 'Noto Sans KR', famille: 'Noto Sans KR', poids: 700, ecritures: ['coreen'], charger: () => import('@fontsource/noto-sans-kr/700.css') },
  { id: 'nanum-myeongjo', nom: 'Nanum Myeongjo', famille: 'Nanum Myeongjo', poids: 700, ecritures: ['coreen'], charger: () => import('@fontsource/nanum-myeongjo/700.css') },
  // Chinois simplifié et traditionnel
  { id: 'noto-sans-sc', nom: 'Noto Sans SC', famille: 'Noto Sans SC', poids: 700, ecritures: ['chinois-simplifie'], charger: () => import('@fontsource/noto-sans-sc/700.css') },
  { id: 'noto-serif-sc', nom: 'Noto Serif SC', famille: 'Noto Serif SC', poids: 700, ecritures: ['chinois-simplifie'], charger: () => import('@fontsource/noto-serif-sc/700.css') },
  { id: 'noto-sans-tc', nom: 'Noto Sans TC', famille: 'Noto Sans TC', poids: 700, ecritures: ['chinois-traditionnel'], charger: () => import('@fontsource/noto-sans-tc/700.css') },
  { id: 'noto-serif-tc', nom: 'Noto Serif TC', famille: 'Noto Serif TC', poids: 700, ecritures: ['chinois-traditionnel'], charger: () => import('@fontsource/noto-serif-tc/700.css') },
];

// Écriture de chaque langue de la borne (les autres langues : alphabet latin)
const ECRITURE_DE_LA_LANGUE = {
  vi: 'vi', ru: 'cyrillique', ar: 'arabe', fa: 'arabe', th: 'thai', hi: 'devanagari', ne: 'devanagari',
  ta: 'tamoul', ko: 'coreen', zh: 'chinois-simplifie', 'zh-Hant': 'chinois-traditionnel',
};

// Caractères propres à chaque écriture (pour reconnaître celle de la phrase de l'église)
const CARACTERES = {
  'chinois': /\p{Script=Han}/gu,
  coreen: /\p{Script=Hangul}/gu,
  arabe: /\p{Script=Arabic}/gu,
  thai: /\p{Script=Thai}/gu,
  devanagari: /\p{Script=Devanagari}/gu,
  tamoul: /\p{Script=Tamil}/gu,
  cyrillique: /\p{Script=Cyrillic}/gu,
  latin: /\p{Script=Latin}/gu,
};
// Lettres que seul le vietnamien utilise (ơ, ư, đ, ạ, ả, ấ, ầ…)
const VIETNAMIEN = /[ơưđƠƯĐ\u1EA0-\u1EF9]/u;

// Écriture de la phrase : celle qui a le plus de caractères ; phrase vide : langue de la borne.
// Les caractères chinois sont les mêmes en simplifié et traditionnel : la langue de la borne décide.
function ecritureDeLaPhrase(phrase, codeLangue) {
  const ecritureLangue = ECRITURE_DE_LA_LANGUE[codeLangue] ?? 'latin';
  let meilleure = null;
  let plus = 0;
  Object.entries(CARACTERES).forEach(([ecriture, motif]) => {
    const nombre = (phrase.match(motif) ?? []).length;
    if (nombre > plus) { meilleure = ecriture; plus = nombre; }
  });
  if (!meilleure) return ecritureLangue;
  if (meilleure === 'chinois') return codeLangue === 'zh-Hant' ? 'chinois-traditionnel' : 'chinois-simplifie';
  if (meilleure === 'latin' && VIETNAMIEN.test(phrase)) return 'vi';
  return meilleure;
}

// Polices qui conviennent à la phrase (ou, phrase vide, à la langue de la borne)
export function policesPourLaPhrase(phrase, codeLangue) {
  const ecriture = ecritureDeLaPhrase(phrase, codeLangue);
  return POLICES.filter((police) => police.ecritures.includes(ecriture));
}

// Applique une police à un élément (« systeme » ou police inconnue : police habituelle)
export function appliquerPolice(element, id) {
  const police = POLICES.find((p) => p.id === id);
  if (!police) {
    element.style.fontFamily = '';
    element.style.fontWeight = '';
    return;
  }
  police.charger().catch(() => {}); // sans internet et jamais chargée : police habituelle
  element.style.fontFamily = `'${police.famille}', sans-serif`;
  element.style.fontWeight = police.poids;
}
