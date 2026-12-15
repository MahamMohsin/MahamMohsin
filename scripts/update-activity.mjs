import { mkdir, readFile, writeFile } from 'node:fs/promises';

const assets = new URL('../assets/', import.meta.url);
const calendarUrl = 'https://github.com/users/MahamMohsin/contributions';
const rect = (x, y, w, h, fill) =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"/>';
const polygon = (points, fill) =>
  '<polygon points="' + points.map(point => point.join(',')).join(' ') + '" fill="' + fill + '"/>';
const svg = (width, height, art) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '">' + art + '</svg>\n';

const sourceFile = process.argv[2];
let html;
if (sourceFile) {
  html = await readFile(sourceFile, 'utf8');
} else {
  const response = await fetch(calendarUrl, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error('GitHub calendar returned HTTP ' + response.status);
  html = await response.text();
}
const days = [...html.matchAll(/<td\b[^>]*data-date="(\d{4}-\d\d-\d\d)"[^>]*data-level="([0-4])"/g)]
  .map(([, date, level]) => ({ date, level: Number(level) }))
  .sort((a, b) => a.date.localeCompare(b.date));
if (days.length < 350 || days.length > 373 || new Set(days.map(day => day.date)).size !== days.length) {
  throw new Error('The public contribution calendar could not be read.');
}

const firstDay = new Date(days[0].date + 'T00:00:00Z');
for (const day of days) {
  const offset = (Date.parse(day.date) - firstDay.getTime()) / 86400000 + firstDay.getUTCDay();
  day.week = Math.floor(offset / 7);
  day.weekday = offset % 7;
}

let city = rect(0, 0, 800, 194, '#151021');
for (const { week, weekday, level } of days) {
  const x = 18 + week * 13.4 + weekday * 9;
  const y = 60 + week * 1.11 + weekday * 8;
  const top = y - level * 9;
  const diamond = centerY => [[x, centerY], [x + 5, centerY - 3], [x + 10, centerY], [x + 5, centerY + 3]];
  city += polygon(diamond(y), '#302541');
  if (level === 0) continue;
  city += polygon([[x, top], [x + 5, top + 3], [x + 5, y + 3], [x, y]], '#745391');
  city += polygon([[x + 5, top + 3], [x + 10, top], [x + 10, y], [x + 5, y + 3]], '#4f386d');
  city += polygon(diamond(top), level >= 3 ? '#f5c280' : '#ab81d3');
  if (level >= 2) city += rect(x + 2, top + 8, 1.5, 2, '#ffcf89');
}
city += '<text x="19" y="178" fill="#c3afd5" font-family="monospace" font-size="12">' +
  days[0].date + ' — ' + days.at(-1).date + '</text>';

const aquariumColors = ['#302945', '#476680', '#607c98', '#6ea4a1', '#9cd2bf'];
let tank = rect(0, 0, 800, 144, '#17172a');
for (const { week, weekday, level } of days) {
  tank += rect(24 + week * 14, 21 + weekday * 13, 10, 9, aquariumColors[level]);
  if (weekday !== 3 || level !== 0 || week % 3 !== 0 || week < 6 || week > 48) continue;
  const foodX = 28 + week * 14;
  const reached = ((foodX - 58) / 688).toFixed(4);
  tank += '<rect x="' + foodX + '" y="63" width="3" height="3" fill="#f1b775">' +
    '<animate attributeName="opacity" values="1;0" keyTimes="0;' + reached +
    '" calcMode="discrete" dur="14s" repeatCount="indefinite"/></rect>';
}
tank += '<path d="M0 130h75v-5h87v5h170v-5h81v5h163v-5h108v5h116v14H0z" fill="#392a47"/>';
tank += '<g transform="translate(12 54)"><animateTransform attributeName="transform" type="translate" ' +
  'from="12 54" to="700 54" dur="14s" repeatCount="indefinite"/>' +
  '<path d="M0 2h5v4h7V2h6v-3h13v3h6v4h5v10h-5v4h-6v3H18v-3h-6v-5H5v4H0z" fill="#ffbc73"/>' +
  '<path d="M14 9h6v-5h9v15h-9v-4h-6z" fill="#e98d72"/>' +
  rect(33, 6, 4, 4, '#2a1d33') + rect(43, 9, 4, 3, '#ffe4ac') + '</g>';

await mkdir(assets, { recursive: true });
await Promise.all([
  writeFile(new URL('contribution-city.svg', assets), svg(800, 194, city)),
  writeFile(new URL('contribution-tank.svg', assets), svg(800, 144, tank))
]);
console.log('Rendered ' + days.length + ' contribution days.');
