// Draws the kingdoms of myth. Usage: just shapes
//
// No old map shows these lands. A source only says things like "from the Ganges in the east to the Sarasvati in the west", so each
// shape follows the rivers, hills and coasts that its source names. The source itself is in src/realms.js, next to the kingdom.
// Points are [longitude, latitude]. Lines are rounded off, and the coast comes from Natural Earth.
// Output: src/shapes.json
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import mapshaper from 'mapshaper';
import polylabel from 'polylabel';
import { contains } from '../src/geo.js';

// Edges that more than one kingdom shares. A minus sign in front of the name walks it backwards.
const LINES = {
  gangaKuru: [[78.17, 29.95], [78.05, 29.37], [78.07, 29.1], [78.12, 28.78], [78.27, 28.36]],
  gangaPanchala: [[78.27, 28.36], [78.4, 28.19], [78.86, 27.93], [79.6, 27.42], [79.95, 27.06], [80.37, 26.48], [80.75, 26.25]],
  gomti: [[80.11, 28.63], [80.2, 27.95], [80.48, 27.35], [80.94, 26.87]],
  sadanira: [[83.92, 27.43], [84.08, 27.1], [84.35, 26.75], [84.65, 26.3], [85.18, 25.69]],
  gangaVideha: [[85.18, 25.69], [85.7, 25.49], [85.95, 25.42], [86.47, 25.4], [87.25, 25.4]],
  son: [[84.75, 25.75], [84.6, 25.2], [84.1, 24.6]],
  kuruSplit: [[75.3, 29.3], [76.4, 29.25], [77.12, 29.3], [77.6, 29], [78.12, 28.78]],
  argolidNorth: [[22.5, 37.72], [22.72, 37.68], [22.95, 37.75], [23.15, 37.85]],
  laconiaWest: [[22.15, 37.25], [22.25, 37.05], [22.3, 36.9], [22.25, 36.75]],
  gotalandNorth: [[14.4, 58.88], [15.6, 58.85], [16.6, 58.63]],
  vattern: [[14.4, 58.88], [14.45, 58.4], [14.3, 57.95]],
};

const uppland = [[17, 59.45], [16.9, 59.75], [16.75, 60.15], [17.1, 60.4], [17.35, 60.75], [18.7, 60.45], [19.35, 59.9], [19.1, 59.25], [18.3, 59.33], [17.5, 59.38]];
const svealand = [[14.4, 58.88], [14.45, 59.5], [15.3, 60], [16.75, 60.15], [17.1, 60.4], [17.35, 60.75], [18.7, 60.45], [19.35, 59.9], [18.9, 58.8], [17.3, 58.5], '-gotalandNorth'];
const westGeats = [[11.7, 57.75], [11.6, 58.1], [12.2, 58.4], [13, 58.95], [14, 59], 'vattern', [13.4, 57.35], [12.5, 57.45]];
const eastGeats = ['gotalandNorth', [17.2, 58.45], [16.95, 57.9], [15.9, 57.8], '-vattern'];
const denmark = [[7.9, 57.1], [10.4, 57.9], [11.3, 57.5], [12.1, 57.5], [13, 56.6], [14.3, 56.45], [15.95, 56.35], [15.8, 55.8], [15.4, 54.9], [12.6, 54.45], [11, 54.55], [9.9, 54.45], [8.6, 54.3], [7.8, 55.4]];
const danishIslands = [[10.5, 55.95], [11.2, 56.1], [12, 56.3], [12.4, 57.4], [13, 56.6], [14.3, 56.4], [14.5, 55.9], [14.5, 55.2], [12.8, 54.8], [12.4, 54.5], [11, 54.55], [10.2, 54.8], [9.75, 55.3], [9.8, 55.55]];
const jutland = [[7.9, 57.1], [10.4, 57.9], [11.1, 57.3], [10.9, 56.2], [10.4, 55.95], [9.8, 55.55], [9.75, 55.2], [10.1, 54.85], [9.9, 54.45], [8.6, 54.3], [7.8, 55.4]];
const saxony = [[8, 53.9], [9, 54.2], [10.9, 54], [11.6, 53], [11.3, 51.8], [9.2, 51.4], [7.3, 52.2], [7, 53.2]];
const northumbria = [[-0.1, 53.6], [0.3, 53.75], [-1, 55.2], [-1.8, 56.05], [-3.2, 56], [-3.1, 55.05], [-3.8, 54.6], [-3.2, 53.45], [-2.3, 53.45], [-1.2, 53.6]];
const latium = [[12.05, 41.72], [12.32, 41.78], [12.47, 41.89], [12.52, 42.02], [12.8, 41.97], [12.93, 41.82], [12.95, 41.62], [13.08, 41.48], [13.2, 41.3], [13.08, 41.15], [12.8, 41.2], [12.4, 41.45]];
const kuru = ['gangaKuru', [77.5, 28.2], [76.6, 28.3], [75.75, 28.75], [75, 29.45], [76.2, 29.95], [76.7, 30.35], [77, 30.8], [77.6, 30.4]];
const peloponnese = [[23.02, 38.06], [22.4, 38.26], [21.9, 38.33], [21.72, 38.32], [21.3, 38.32], [21.02, 38], [21.1, 37.5], [21.5, 36.7], [22.2, 36.2], [23.1, 36], [23.35, 36.9], [23.75, 37.2], [23.65, 37.45], [23.3, 37.8], [23.06, 37.93]];
const laconia = ['-laconiaWest', [22.45, 37.32], [22.75, 37.3], [23.2, 36.95], [23.4, 36.3], [23, 36.02], [22.3, 36.2]];

// name: { rings } is cut to the coast. `sea` keeps the water too. `islands` takes the whole island around a point.
// `middle` is where the name goes, for a realm whose largest part is not its home.
const SHAPES = {
  // The Ramayana
  kosala: { rings: [['gomti', [81.23, 26.22], [81.95, 25.9], [82.75, 25.66], [83.17, 25.51], [83.58, 25.57], [84.15, 25.74], [84.75, 25.75], '-sadanira', [83.4, 27.85], [82.4, 28.05], [81.6, 28.35], [80.9, 28.75], [80.4, 28.9]]] },
  videha: { rings: [[[83.92, 27.43], [84.08, 27.1], [84.35, 26.75], [84.65, 26.3], [85.1, 26.35], [85.5, 26.1], [85.7, 25.49], [85.95, 25.42], [86.47, 25.4], [87.25, 25.4], [86.75, 26], [86.95, 26.53], [87.15, 26.9], [86.2, 27.05], [85.2, 27.35], [84.5, 27.55]]] },
  vishala: { rings: [[[84.65, 26.3], [84.88, 26], [85.18, 25.69], [85.7, 25.49], [85.5, 26.1], [85.1, 26.35]]] },
  lanka: { islands: [[80.7, 7.5]] },
  dandaka: { rings: [[[82.1, 23.6], [81.6, 24.6], [80.9, 25.05], [80, 24.7], [79.2, 23.6], [77.72, 22.76], [75.6, 22.17], [73.9, 21.5], [73.7, 20], [73.9, 18.4], [74.1, 17.4], [75.8, 16.3], [77.35, 16.35], [78.9, 16.1], [80.4, 16.6], [80.9, 17.67], [82.5, 18.7], [83, 20.4], [82.4, 21.8]]] },
  // The Mahabharata
  kuru: { rings: [kuru] },
  hastinapura: { rings: [[[78.17, 29.95], [78.05, 29.37], [78.07, 29.1], '-kuruSplit', [75, 29.45], [76.2, 29.95], [76.7, 30.35], [77, 30.8], [77.6, 30.4]]] },
  indraprastha: { rings: [['kuruSplit', [78.27, 28.36], [77.5, 28.2], [76.6, 28.3], [75.75, 28.75]]] },
  dasharna: { rings: [[[77.3, 24.3], [78.3, 24.9], [79.2, 24.6], [79.2, 23.6], [78.2, 23], [77.3, 23.2]]] },
  kashi: { rings: [['son', [83.2, 24.5], [82.6, 24.7], [82.3, 25.2], [82, 25.6], [81.95, 25.9], [82.75, 25.66], [83.17, 25.51], [83.58, 25.57], [84.15, 25.74]]] },
  chedi: { rings: [[[79.2, 26.4], [79.9, 26], [80.5, 25.77], [81.1, 25.45], [81, 25], [80.3, 24.6], [79.6, 24.7], [79.2, 25.1], [78.9, 25.7], [78.9, 26.3]]] },
  madra: { rings: [[[74.75, 32.95], [74.1, 32.45], [73.5, 32.1], [72.95, 31.75], [72.8, 31.2], [73.3, 31.1], [74.3, 31.65], [74.85, 32], [75.5, 32.35], [75.3, 32.75]]] },
  gandhara: { rings: [[[71.1, 34.3], [71.5, 34.8], [72.3, 34.8], [73, 34.4], [73.4, 33.8], [73.3, 33.1], [72.6, 32.85], [71.9, 33.2], [71.2, 33.7]]] },
  sindhu: { rings: [[[70.4, 29.2], [71, 28.7], [70.5, 27.9], [69.8, 26.9], [69.3, 25.5], [68.9, 24.3], [68.3, 23.4], [67, 24.4], [67.2, 26], [67.5, 27.4], [68.6, 28.4], [69.6, 29.1]]] },
  vidarbha: { rings: [[[76, 21.2], [76.8, 21.45], [77.9, 21.55], [78.9, 21.5], [79.7, 21.3], [79.95, 20.6], [79.8, 19.8], [79.1, 19.6], [78.1, 19.6], [77, 19.9], [76.1, 20.4]]] },
  suhma: { rings: [[[86.9, 23.6], [87.4, 24.2], [88.1, 23.9], [88.4, 23], [88.2, 22.2], [87.4, 21.9], [86.8, 22.6]]] },
  pundra: { rings: [[[88, 25.9], [88.9, 26.2], [89.6, 25.6], [89.6, 24.6], [88.8, 24.2], [88.1, 24.5], [87.9, 25.1]]] },
  empire: { rings: [[[74.4, 34.3], [72, 34.4], [71, 33], [69.6, 30.2], [67.3, 27.3], [66.5, 25], [68, 23], [68.5, 21.5], [72, 18], [74, 13], [76.5, 7.6], [78.5, 7.9], [79.55, 10], [81, 14], [83, 17], [88, 20.9], [90.7, 21.8], [91.3, 24], [93.5, 25.8], [95, 27.5], [92, 27], [88.5, 26.95], [85, 27.4], [81, 29], [78.5, 30.9], [76.5, 32.6]]] },
  kuruTaxila: { rings: [['gangaKuru', [77.5, 28.2], [76.6, 28.3], [75.75, 28.75], [74.6, 29.8], [73.2, 31.2], [72.1, 33], [72.4, 34], [73.3, 34.1], [74.4, 33], [75.8, 31.9], [77, 31], [77.6, 30.4]]] },
  vatsa: { rings: [[[80.2, 26], [80.75, 26.2], [81.4, 25.78], [81.89, 25.45], [82.3, 25.2], [82, 24.8], [81.2, 24.9], [80.4, 25.3]]] },
  panchala: { rings: [['gomti', [80.75, 26.25], [79.9, 26.1], [79.24, 26.49], [78.5, 26.85], [78.35, 27.6], [78.27, 28.36], [78.12, 28.78], [78.07, 29.1], [78.05, 29.37], [78.17, 29.95], [78.7, 29.75], [79.5, 29.15]]] },
  panchalaNorth: { rings: [['gomti', [80.75, 26.25], '-gangaPanchala', [78.12, 28.78], [78.07, 29.1], [78.05, 29.37], [78.17, 29.95], [78.7, 29.75], [79.5, 29.15]]] },
  panchalaSouth: { rings: [['gangaPanchala', [79.9, 26.1], [79.24, 26.49], [78.5, 26.85], [78.35, 27.6]]] },
  surasena: { rings: [[[77.5, 28.2], [78.05, 28], [78.35, 27.6], [78.5, 26.85], [77.9, 26.75], [77.2, 26.95], [77, 27.6]]] },
  matsya: { rings: [[[76.6, 28.3], [77, 27.6], [77.2, 26.95], [76.4, 26.4], [75.4, 26.6], [75.2, 27.6], [75.75, 28.4]]] },
  anarta: { rings: [[[68.3, 22.3], [69, 23], [70.4, 23.05], [71.2, 23.6], [71.7, 24.4], [72.9, 24.4], [73.5, 23.6], [73.2, 22.4], [72.4, 22], [72.5, 21], [70.8, 20.4], [69.2, 21.2]]] },
  magadha: { rings: [['-son', [85.18, 25.69], [85.7, 25.49], [85.95, 25.42], [86.47, 25.4], [86.4, 24.8], [85.7, 24.35], [84.7, 24.3]]] },
  anga: { rings: [[[86.47, 25.4], [87.25, 25.4], [87.84, 25.05], [87.75, 24.5], [87, 24.4], [86.4, 24.8]]] },
  // Greece
  crete: { islands: [[24.9, 35.2]] },
  minosSea: { sea: true, rings: [[[23.2, 34.7], [23, 35.7], [23.9, 36.7], [24.15, 37.7], [24.75, 38.1], [25.4, 37.8], [26.2, 36.9], [26.3, 36], [26.7, 35.3], [26.4, 34.7], [24.8, 34.6]]] },
  mycenae: { rings: [['argolidNorth', [23.13, 37.93], [23.03, 38.06], [22.5, 38.28], [22, 38.34], [21.95, 38.2], [22.1, 38], [22.4, 37.9]]] },
  argos: { rings: [['argolidNorth', [23.4, 37.88], [23.66, 37.8], [23.68, 37.4], [23.4, 37.05], [22.95, 37.15], [22.75, 37.42], [22.55, 37.5]]] },
  argosTemenus: { rings: [[[22.4, 37.9], [22.5, 38.28], [23.03, 38.06], [23.13, 37.93], [23.4, 37.88], [23.66, 37.8], [23.68, 37.4], [23.4, 37.05], [22.95, 37.15], [22.75, 37.42], [22.55, 37.5], [22.5, 37.72]]] },
  laconia: { rings: [laconia] },
  pylos: { rings: [[[21.2, 37.66], [21.6, 37.62], [21.95, 37.5], [21.9, 37.3], [21.95, 37.1], [21.92, 36.95], [22, 36.7], [21.6, 36.55], [21.3, 37]]] },
  messenia: { rings: [[[21.3, 37.4], [21.65, 37.38], [21.95, 37.38], 'laconiaWest', [22.1, 36.5], [21.6, 36.55], [21.3, 37]]] },
  peloponnese: { rings: [peloponnese] },
  attica: { rings: [[[23.42, 37.99], [23.3, 38.14], [23.55, 38.22], [23.82, 38.32], [24.05, 38.18], [24.2, 37.9], [24.15, 37.6], [23.9, 37.55], [23.6, 37.85], [23.6, 37.93]]] },
  boeotia: { rings: [[[22.95, 38.15], [23.3, 38.14], [23.55, 38.22], [23.82, 38.32], [23.6, 38.4], [23.45, 38.52], [23.25, 38.62], [23.1, 38.45], [22.95, 38.35]]] },
  phthia: { rings: [[[21.95, 38.92], [22.4, 38.82], [22.7, 38.86], [22.85, 39], [22.95, 39.17], [22.8, 39.28], [22.45, 39.4], [22.1, 39.3], [21.85, 39.1]]] },
  ithaca: { islands: [[20.64, 38.46], [20.55, 38.2], [20.8, 37.78]] },
  troad: { rings: [[[26.05, 40], [26.17, 40.01], [26.37, 40.12], [26.42, 40.2], [26.7, 40.37], [27, 40.48], [27.3, 40.35], [27.25, 40], [27.1, 39.75], [26.95, 39.55], [26.5, 39.44], [26, 39.43], [25.95, 39.85]]] },
  colchis: { rings: [[[40.2, 43.2], [40.9, 43.4], [42.5, 43.2], [43.4, 42.85], [43.55, 42.3], [43.2, 41.9], [42.4, 41.65], [41.7, 41.35], [41, 41.3], [40.7, 42.2]]] },
  // Rome
  latium: { rings: [latium] },
  romeFirst: { rings: [[[12.38, 41.86], [12.45, 41.95], [12.52, 42.04], [12.63, 42.03], [12.65, 41.93], [12.58, 41.83], [12.46, 41.81]]] },
  romeAlba: { rings: [[[12.38, 41.86], [12.45, 41.95], [12.52, 42.04], [12.63, 42.03], [12.68, 41.93], [12.76, 41.79], [12.74, 41.7], [12.6, 41.7], [12.46, 41.8]]] },
  romeSea: { rings: [[[12.1, 41.8], [12.25, 41.86], [12.38, 41.9], [12.45, 41.95], [12.52, 42.04], [12.63, 42.03], [12.68, 41.93], [12.76, 41.79], [12.74, 41.7], [12.6, 41.68], [12.42, 41.72], [12.25, 41.66]]] },
  romeTarquin: { rings: [[[12.1, 41.8], [12.25, 41.86], [12.38, 41.9], [12.45, 41.95], [12.5, 42.08], [12.62, 42.15], [12.78, 42.1], [12.85, 41.98], [12.78, 41.8], [12.74, 41.7], [12.6, 41.68], [12.42, 41.72], [12.25, 41.66]]] },
  // The sagas
  zealand: { islands: [[11.8, 55.5]] },
  uppland: { rings: [uppland] },
  svealand: { rings: [svealand] },
  geats: { rings: [westGeats, eastGeats] },
  ivar: { middle: [14.3, 58.4], rings: [svealand, westGeats, eastGeats, denmark, saxony, northumbria] },
  swedenRing: { rings: [svealand, westGeats] },
  denmarkHarald: { rings: [denmark, eastGeats] },
  ring: { rings: [svealand, westGeats, eastGeats, denmark] },
  swedenBjorn: { rings: [svealand, westGeats, eastGeats] },
  danishIslands: { rings: [danishIslands] },
  jutland: { rings: [jutland] },
  // Other traditions
  lowerEgypt: { rings: [[[29.7, 30.9], [30, 31.5], [31, 31.8], [32.35, 31.45], [32.35, 30.9], [31.9, 30.4], [31.5, 29.8], [31.45, 29.62], [31.05, 29.62], [30.95, 29.9], [30.6, 30.35]]] },
  upperEgypt: { rings: [along([[31.25, 29.62], [31.1, 29.07], [30.75, 28.1], [30.85, 27.5], [31.2, 27.18], [31.7, 26.55], [32, 26.15], [32.72, 26.17], [32.65, 25.7], [32.55, 25.3], [32.87, 24.98], [32.93, 24.45], [32.9, 24]], 0.2)] },
  yellowEmperor: { rings: [[[111.3, 30.7], [112.5, 29.9], [114.3, 30.6], [116.2, 29.8], [118.7, 32.1], [120.5, 31.95], [122.5, 31.4], [122.5, 35], [123, 37.5], [121, 39], [119.8, 39.9], [115.2, 40.5], [112, 39.5], [107, 37], [106.4, 35.4], [108, 33.5], [110, 32]]] },
  ireland: { islands: [[-7.9, 53.3], [-7, 54.6]] },
  ulster: { rings: [[[-8.6, 54.5], [-8.2, 54.44], [-7.85, 54.2], [-7.3, 54.12], [-7, 53.95], [-6.8, 53.75], [-6.5, 53.7], [-6.1, 53.7], [-5.35, 54.2], [-5.35, 54.75], [-5.95, 55.3], [-7.3, 55.6], [-8.9, 55.2]]] },
  connacht: { rings: [[[-8.6, 54.5], [-8.2, 54.44], [-8.02, 54.1], [-7.95, 53.6], [-8, 53.35], [-8.25, 53.1], [-8.9, 53.13], [-9.6, 53.2], [-10.6, 53.3], [-10.5, 54.4], [-9.4, 54.5]]] },
  izumo: { rings: [[[132.55, 35.2], [132.5, 35.45], [132.8, 35.65], [133.35, 35.68], [133.33, 35.35], [133.25, 35.1], [132.9, 35.05]]] },
  yamato: { rings: [[[135.68, 34.75], [136.05, 34.72], [136.2, 34.45], [136.1, 34.15], [135.95, 33.9], [135.7, 33.9], [135.58, 34.2], [135.65, 34.5]]] },
};

function fail(text) {
  throw new Error(text);
}

// A strip along both banks of a river, `half` degrees to each side.
function along(points, half) {
  const side = (sign) => points.map(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)];
    const [bx, by] = points[Math.min(points.length - 1, i + 1)];
    const long = Math.hypot(bx - ax, by - ay);
    return [x + (sign * half * (by - ay)) / long, y - (sign * half * (bx - ax)) / long];
  });
  return [...side(1), ...side(-1).reverse()];
}

// Cuts the corners of an open line three times. Both ends stay put, so shared edges still meet.
function round(line) {
  let out = line;
  for (let n = 0; n < 3 && out.length > 2; n++)
    out = [out[0], ...out.slice(1).flatMap((b, i) => {
      const a = out[i];
      return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]];
    }), out.at(-1)];
  return out;
}

function ringOf(parts) {
  const line = (name) => (name[0] === '-' ? [...round(LINES[name.slice(1)])].reverse() : round(LINES[name]));
  const out = [];
  let loose = [];
  const start = typeof parts[0] === 'string' ? line(parts[0]) : [parts[0]];
  for (const p of [...parts, null]) {
    if (Array.isArray(p)) {
      loose.push(p);
      continue;
    }
    const next = p ? line(p) : start;
    if (loose.length) out.push(...round([...(out.length ? [out.at(-1)] : []), ...loose, next[0]]));
    loose = [];
    if (p) out.push(...next);
  }
  if (String(out[0]) !== String(out.at(-1))) out.push(out[0]);
  return out;
}

const geo = (items) => JSON.stringify({ type: 'FeatureCollection', features: items.map(([name, coordinates]) => ({ type: 'Feature', properties: { key: name }, geometry: { type: 'MultiPolygon', coordinates } })) });
const run = async (commands, input) => JSON.parse((await mapshaper.applyCommands(commands, input))['out.json']);
const atlas = await fs.readFile(createRequire(import.meta.url).resolve('world-atlas/land-10m.json'), 'utf8');

// A large kingdom gets a plainer coast than a small one, which keeps the file light.
const digits = { fine: 3, plain: 2 };
const land = {};
for (const [size, metres] of [['fine', 300], ['plain', 1800]])
  land[size] = (await run(`-i land.json -explode -simplify interval=${metres} keep-shapes -o out.json format=geojson`, { 'land.json': atlas })).geometries;

const sizeOf = (s) => {
  const xs = s.rings?.flatMap((r) => ringOf(r).map(([x]) => x)) ?? [0];
  return Math.max(...xs) - Math.min(...xs) > 4.5 ? 'plain' : 'fine';
};
const tidy = (points, size) => points.map((p) => p.map((n) => Number(n.toFixed(digits[size]))));
const out = {};
for (const size of ['fine', 'plain']) {
  const cut = Object.entries(SHAPES).filter(([, s]) => s.rings && !s.sea && sizeOf(s) === size);
  // Every ring is a feature of its own, because two that touch may not form one valid shape until they are joined.
  const pieces = cut.flatMap(([name, s]) => s.rings.map((r) => [name, [[ringOf(r)]]]));
  // One layer per kingdom, because kingdoms of different times overlap.
  const layers = await mapshaper.applyCommands(`-i in.json -split key -clip land.json target=* -dissolve key target=* -filter-islands min-area=3km2 target=* -o target=* format=geojson precision=${10 ** -digits[size]}`, {
    'in.json': geo(pieces), 'land.json': JSON.stringify({ type: 'GeometryCollection', geometries: land[size] }),
  });
  for (const [name, text] of Object.entries(layers)) out[name.replace('.json', '')] = JSON.parse(text).features[0].geometry;
}
for (const [name, s] of Object.entries(SHAPES)) {
  if (s.sea) out[name] = { type: 'MultiPolygon', coordinates: s.rings.map((r) => [tidy(ringOf(r), 'plain')]) };
  if (s.islands) {
    const found = s.islands.map((p) => land.fine.find((g) => contains(g, ...p)) ?? fail(`${name}: no island at ${p}`));
    out[name] = { type: 'MultiPolygon', coordinates: [...new Set(found)].map((g) => g.coordinates.map((r) => tidy(r, 'fine'))) };
  }
  if (!out[name]) fail(`${name}: nothing left after cutting it to the coast`);
}
// Otherwise the name goes to the roomiest spot of the land.
const middle = ({ type, coordinates }) => {
  const spots = (type === 'Polygon' ? [coordinates] : coordinates).map((p) => polylabel(p, 0.01));
  return tidy([spots.sort((a, b) => b.distance - a.distance)[0].slice(0, 2)], 'plain')[0];
};
const text = JSON.stringify(Object.fromEntries(Object.keys(SHAPES).map((k) => [k, { ...out[k], middle: SHAPES[k].middle ?? middle(out[k]) }]))).replaceAll('},"', '},\n"');
await fs.writeFile(new URL('../src/shapes.json', import.meta.url), `${text}\n`);
console.log(`${Object.keys(SHAPES).length} shapes, ${Math.round(text.length / 1024)} KB`);
