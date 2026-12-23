// Date comune pentru laboratoarele cu harta Americii (geografie, clasa a VII-a, Unitatea 3). Scris de mână.
// Folosire: import { STATE, ZONE, colorat, fisa } from '../america.js';
// STATE[id] = [nume, capitala, zona (N = America de Nord, C = America Centrală continentală, I = America Centrală insulară, S = America de Sud)]
// id-urile sunt cele din invata-altfel/harti/america-politica.json (făcute de tools/harti.py).
export const STATE = {
  canada: ['Canada', 'Ottawa', 'N'], sua: ['SUA', 'Washington', 'N'], mexic: ['Mexic', 'Ciudad de México', 'N'],
  guatemala: ['Guatemala', 'Ciudad de Guatemala', 'C'], belize: ['Belize', 'Belmopan', 'C'], honduras: ['Honduras', 'Tegucigalpa', 'C'],
  'el-salvador': ['El Salvador', 'San Salvador', 'C'], nicaragua: ['Nicaragua', 'Managua', 'C'], 'costa-rica': ['Costa Rica', 'San José', 'C'],
  panama: ['Panama', 'Ciudad de Panamá', 'C'],
  cuba: ['Cuba', 'Havana', 'I'], haiti: ['Haiti', 'Port-au-Prince', 'I'], 'republica-dominicana': ['Republica Dominicană', 'Santo Domingo', 'I'],
  jamaica: ['Jamaica', 'Kingston', 'I'], bahamas: ['Bahamas', 'Nassau', 'I'], 'antigua-si-barbuda': ['Antigua și Barbuda', "Saint John's", 'I'],
  barbados: ['Barbados', 'Bridgetown', 'I'], dominica: ['Dominica', 'Roseau', 'I'], grenada: ['Grenada', "Saint George's", 'I'],
  'saint-kitts-si-nevis': ['Saint Kitts și Nevis', 'Basseterre', 'I'], 'saint-lucia': ['Saint Lucia', 'Castries', 'I'],
  'saint-vincent-si-grenadine': ['Saint Vincent și Grenadine', 'Kingstown', 'I'], 'trinidad-si-tobago': ['Trinidad și Tobago', 'Port of Spain', 'I'],
  columbia: ['Columbia', 'Bogotá', 'S'], venezuela: ['Venezuela', 'Caracas', 'S'], guyana: ['Guyana', 'Georgetown', 'S'], surinam: ['Surinam', 'Paramaribo', 'S'],
  ecuador: ['Ecuador', 'Quito', 'S'], peru: ['Peru', 'Lima', 'S'], brazilia: ['Brazilia', 'Brasília', 'S'], bolivia: ['Bolivia', 'La Paz (administrativă) și Sucre (constituțională)', 'S'],
  paraguay: ['Paraguay', 'Asunción', 'S'], chile: ['Chile', 'Santiago', 'S'], argentina: ['Argentina', 'Buenos Aires', 'S'], uruguay: ['Uruguay', 'Montevideo', 'S'],
};
export const ZONE = { N: 'America de Nord', C: 'America Centrală continentală', I: 'America Centrală insulară', S: 'America de Sud' };
const TERIT = { groenlanda: 'Groenlanda: teritoriu autonom al Danemarcei, cea mai mare insulă de pe Glob; geografic aparține Americii de Nord.', 'puerto-rico': 'Puerto Rico: teritoriu cu statut special, asociat cu SUA.', falkland: 'Insulele Falkland (Malvine): teritoriu britanic în sudul Atlanticului.' };
export const toate = () => Object.keys(STATE);
// Colorează toate statele cu aceeași cheie de culoare; teritoriile dependente primesc `alt`.
export function colorat(cheie, alt) {
  const c = {};
  for (const id in STATE) c[id] = cheie;
  for (const id in TERIT) c[id] = alt || cheie;
  return c;
}
// Colorează după zonă: { N: 'n', C: 'c', I: 'i', S: 's' }
export function pe_zone(m, alt) {
  const c = {};
  for (const id in STATE) c[id] = m[STATE[id][2]];
  for (const id in TERIT) c[id] = alt || m.N;
  return c;
}
// Textul afișat când atingi un stat (Explorează).
export function fisa(id, extra) {
  if (TERIT[id]) return `<b>${TERIT[id]}</b>`;
  const s = STATE[id];
  if (!s) return null;
  return `<b>${s[0]}</b>: capitala ${s[1]}; ${ZONE[s[2]]}.${extra ? ' ' + extra : ''}`;
}
