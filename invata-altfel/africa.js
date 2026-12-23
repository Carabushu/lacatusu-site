// Date comune pentru laboratoarele cu harta Africii (geografie, clasa a VII-a). Scris de mână.
// Folosire: import { STATE, REGIUNI, toate } from '../africa.js';
// STATE[id] = [nume, capitala, regiunea Uniunii Africane (N, V, C, E, S), anul independenței (0 = n-a fost colonie)]
// id-urile sunt cele din invata-altfel/harti/africa-politica.json (făcute de tools/harti.py).
export const STATE = {
  algeria: ['Algeria', 'Alger', 'N', 1962], egipt: ['Egipt', 'Cairo', 'N', 1922], libia: ['Libia', 'Tripoli', 'N', 1951],
  maroc: ['Maroc', 'Rabat', 'N', 1956], tunisia: ['Tunisia', 'Tunis', 'N', 1956], mauritania: ['Mauritania', 'Nouakchott', 'N', 1960],
  benin: ['Benin', 'Porto-Novo', 'V', 1960], 'burkina-faso': ['Burkina Faso', 'Ouagadougou', 'V', 1960],
  'capul-verde': ['Capul Verde', 'Praia', 'V', 1975], 'cote-divoire': ["Côte d'Ivoire (Coasta de Fildeș)", 'Yamoussoukro', 'V', 1960],
  gambia: ['Gambia', 'Banjul', 'V', 1965], ghana: ['Ghana', 'Accra', 'V', 1957], guineea: ['Guineea', 'Conakry', 'V', 1958],
  'guineea-bissau': ['Guineea-Bissau', 'Bissau', 'V', 1974], liberia: ['Liberia', 'Monrovia', 'V', 1847],
  mali: ['Mali', 'Bamako', 'V', 1960], niger: ['Niger', 'Niamey', 'V', 1960], nigeria: ['Nigeria', 'Abuja', 'V', 1960],
  senegal: ['Senegal', 'Dakar', 'V', 1960], 'sierra-leone': ['Sierra Leone', 'Freetown', 'V', 1961], togo: ['Togo', 'Lomé', 'V', 1960],
  burundi: ['Burundi', 'Gitega', 'C', 1962], camerun: ['Camerun', 'Yaoundé', 'C', 1960],
  'republica-centrafricana': ['Republica Centrafricană', 'Bangui', 'C', 1960], ciad: ['Ciad', "N'Djamena", 'C', 1960],
  'republica-congo': ['Republica Congo', 'Brazzaville', 'C', 1960], 'republica-democratica-congo': ['R.D. Congo', 'Kinshasa', 'C', 1960],
  'guineea-ecuatoriala': ['Guineea Ecuatorială', 'Ciudad de la Paz (din 2026; înainte Malabo)', 'C', 1968], gabon: ['Gabon', 'Libreville', 'C', 1960],
  'sao-tome-si-principe': ['São Tomé și Príncipe', 'São Tomé', 'C', 1975],
  comore: ['Comore', 'Moroni', 'E', 1975], djibouti: ['Djibouti', 'Djibouti', 'E', 1977], eritreea: ['Eritreea', 'Asmara', 'E', 1993],
  etiopia: ['Etiopia', 'Addis Abeba', 'E', 0], kenya: ['Kenya', 'Nairobi', 'E', 1963], madagascar: ['Madagascar', 'Antananarivo', 'E', 1960],
  mauritius: ['Mauritius', 'Port Louis', 'E', 1968], rwanda: ['Rwanda', 'Kigali', 'E', 1962], seychelles: ['Seychelles', 'Victoria', 'E', 1976],
  somalia: ['Somalia', 'Mogadiscio', 'E', 1960], 'sudanul-de-sud': ['Sudanul de Sud', 'Juba', 'E', 2011], sudan: ['Sudan', 'Khartoum', 'E', 1956],
  tanzania: ['Tanzania', 'Dodoma', 'E', 1961], uganda: ['Uganda', 'Kampala', 'E', 1962],
  angola: ['Angola', 'Luanda', 'S', 1975], botswana: ['Botswana', 'Gaborone', 'S', 1966], eswatini: ['Eswatini', 'Mbabane', 'S', 1968],
  lesotho: ['Lesotho', 'Maseru', 'S', 1966], malawi: ['Malawi', 'Lilongwe', 'S', 1964], mozambic: ['Mozambic', 'Maputo', 'S', 1975],
  namibia: ['Namibia', 'Windhoek', 'S', 1990], 'africa-de-sud': ['Africa de Sud', 'Pretoria, Cape Town și Bloemfontein', 'S', 1910],
  zambia: ['Zambia', 'Lusaka', 'S', 1964], zimbabwe: ['Zimbabwe', 'Harare', 'S', 1980],
};
export const REGIUNI = { N: 'Africa de Nord', V: 'Africa de Vest', C: 'Africa Centrală', E: 'Africa de Est', S: 'Africa de Sud (Africa Australă)' };
export const toate = () => Object.keys(STATE);
// Colorează toate statele cu aceeași cheie de culoare (Sahara Occidentală, teritoriu disputat, primește `alt`).
export function colorat(cheie, alt) {
  const c = {};
  for (const id in STATE) c[id] = cheie;
  c['sahara-occidentala'] = alt || cheie;
  return c;
}
// Textul afișat când atingi un stat (Explorează).
export function fisa(id, extra) {
  if (id === 'europa' || id === 'asia') return `<b>${id === 'europa' ? 'Europa' : 'Asia'}</b>: nu face parte din Africa.`;
  if (id === 'sahara-occidentala') return '<b>Sahara Occidentală</b>: teritoriu disputat, cea mai mare parte controlată de Maroc; nu e recunoscut ca stat de ONU.';
  const s = STATE[id];
  if (!s) return null;
  return `<b>${s[0]}</b>: capitala ${s[1]}; ${REGIUNI[s[2]]}.${extra ? ' ' + extra : ''}`;
}
