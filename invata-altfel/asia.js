// Date comune pentru laboratoarele cu harta Asiei (geografie, clasa a VII-a, Unitatea 1). Scris de mână.
// Folosire: import { STATE, REGIUNI, colorat, pe_regiuni, doar, fisa } from '../asia.js';
// STATE[id] = [nume, capitala, regiune (N, C, E, SE, S, V)]; id-urile sunt cele din invata-altfel/harti/asia-politica.json (tools/harti.py).
// Regiunile urmează împărțirea ONU din tabelul manualului (Iranul și Afganistanul în Asia de Sud).
export const STATE = {
  'federatia-rusa': ['Federația Rusă', 'Moscova', 'N'],
  'kazahstan': ['Kazahstan', 'Astana', 'C'],
  'uzbekistan': ['Uzbekistan', 'Tașkent', 'C'],
  'turkmenistan': ['Turkmenistan', 'Așgabat', 'C'],
  'kargazstan': ['Kârgâzstan', 'Biškek', 'C'],
  'tadjikistan': ['Tadjikistan', 'Dușanbe', 'C'],
  'china': ['China', 'Beijing', 'E'],
  'mongolia': ['Mongolia', 'Ulan Bator', 'E'],
  'japonia': ['Japonia', 'Tōkyō', 'E'],
  'coreea-de-nord': ['Coreea de Nord', 'Phenian', 'E'],
  'coreea-de-sud': ['Coreea de Sud', 'Seul', 'E'],
  'vietnam': ['Vietnam', 'Hanoi', 'SE'],
  'laos': ['Laos', 'Vientiane', 'SE'],
  'cambodgia': ['Cambodgia', 'Phnom Penh', 'SE'],
  'thailanda': ['Thailanda', 'Bangkok', 'SE'],
  'myanmar': ['Myanmar', 'Naypyidaw', 'SE'],
  'malaysia': ['Malaysia', 'Kuala Lumpur', 'SE'],
  'singapore': ['Singapore', 'Singapore', 'SE'],
  'brunei': ['Brunei', 'Bandar Seri Begawan', 'SE'],
  'indonezia': ['Indonezia', 'Jakarta', 'SE'],
  'filipine': ['Filipine', 'Manila', 'SE'],
  'timorul-de-est': ['Timorul de Est', 'Dili', 'SE'],
  'india': ['India', 'New Delhi', 'S'],
  'pakistan': ['Pakistan', 'Islamabad', 'S'],
  'bangladesh': ['Bangladesh', 'Dhaka', 'S'],
  'nepal': ['Nepal', 'Kathmandu', 'S'],
  'bhutan': ['Bhutan', 'Thimphu', 'S'],
  'sri-lanka': ['Sri Lanka', 'Sri Jayawardenepura Kotte', 'S'],
  'maldive': ['Maldive', 'Malé', 'S'],
  'afghanistan': ['Afghanistan', 'Kabul', 'S'],
  'iran': ['Iran', 'Teheran', 'S'],
  'turcia': ['Turcia', 'Ankara', 'V'],
  'georgia': ['Georgia', 'Tbilisi', 'V'],
  'armenia': ['Armenia', 'Erevan', 'V'],
  'azerbaidjan': ['Azerbaidjan', 'Baku', 'V'],
  'siria': ['Siria', 'Damasc', 'V'],
  'liban': ['Liban', 'Beirut', 'V'],
  'israel': ['Israel', 'Ierusalim (după declarația Israelului)', 'V'],
  'iordania': ['Iordania', 'Amman', 'V'],
  'irak': ['Irak', 'Bagdad', 'V'],
  'arabia-saudita': ['Arabia Saudită', 'Riad', 'V'],
  'kuweit': ['Kuweit', 'Kuwait City', 'V'],
  'bahrain': ['Bahrain', 'Manama', 'V'],
  'qatar': ['Qatar', 'Doha', 'V'],
  'emiratele-arabe-unite': ['Emiratele Arabe Unite', 'Abu Dhabi', 'V'],
  'oman': ['Oman', 'Muscat', 'V'],
  'yemen': ['Yemen', 'Sanaa', 'V'],
};
export const REGIUNI = { N: 'Asia de Nord', C: 'Asia Centrală', E: 'Asia de Est', SE: 'Asia de Sud-Est', S: 'Asia de Sud', V: 'Asia de Vest și Sud-Vest' };
const TERIT = { taiwan: 'Taiwan: insulă cu statut special, provincie chineză autoproclamată stat; independența ei nu e recunoscută nici de China, nici de majoritatea statelor lumii.', palestina: 'Teritoriile palestiniene (Cisiordania și Fâșia Gaza): teritorii cu statut politic special.' };
export const toate = () => Object.keys(STATE);
// Colorează toate statele cu aceeași cheie de culoare.
export function colorat(cheie, alt) {
  const c = {};
  for (const id in STATE) c[id] = cheie;
  for (const id in TERIT) c[id] = alt || cheie;
  return c;
}
// Colorează după regiune: { N: 'n', C: 'c', E: 'e', SE: 'se', S: 's', V: 'v' }
export function pe_regiuni(m, alt) {
  const c = {};
  for (const id in STATE) c[id] = m[STATE[id][2]];
  for (const id in TERIT) c[id] = alt || m.E;
  return c;
}
// Colorează doar statele din listă (restul rămân neutre).
export function doar(lista, cheie) {
  const c = {};
  for (const id of lista) c[id] = cheie;
  return c;
}
// Textul afișat când atingi un stat (Explorează).
export function fisa(id, extra) {
  if (TERIT[id]) return `<b>${TERIT[id]}</b>`;
  const s = STATE[id];
  if (!s) return null;
  return `<b>${s[0]}</b>: capitala ${s[1]}; ${REGIUNI[s[2]]}.${extra ? ' ' + extra : ''}`;
}
