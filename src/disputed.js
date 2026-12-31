// The disputed parts of Kashmir, and the years that changed them. scripts/disputed.mjs cuts their shapes out of the border data.
// The dates follow the Wikipedia articles named here.
export const DISPUTED = [
  {
    n: 'PoK (Pakistan-occupied Kashmir)', l: 'PoK', w: 'Kashmir conflict', since: 1947,
    note: 'Held by Pakistan since the war that began in October 1947, and claimed by India as part of Jammu and Kashmir. Pakistan runs it as Azad Kashmir and Gilgit-Baltistan, and claims the part of Kashmir that India holds. Many maps call it Pakistan-administered Kashmir.',
  },
  {
    n: 'Aksai Chin', l: 'Aksai Chin', w: 'Aksai Chin', since: 1962,
    note: 'Held by China, and claimed by India as part of Ladakh. China built a road through it in the 1950s and has held it since the war of 1962.',
  },
  {
    n: 'Shaksgam valley', l: 'Shaksgam', w: 'Trans-Karakoram Tract', since: 1963,
    note: 'Held by China since its border agreement with Pakistan in 1963. India does not accept that agreement and claims the valley as part of Jammu and Kashmir.',
  },
];

export const TURNS = [
  { year: 1947, text: 'War over Kashmir. Fighters from Pakistan enter on 22 October, and its ruler joins India on 26 October' },
  { year: 1949, text: 'A ceasefire on 1 January leaves a line between the two sides' },
  { year: 1962, text: 'China fights a war with India and keeps Aksai Chin' },
  { year: 1963, text: 'Pakistan and China agree on a border on 2 March, and the Shaksgam valley goes to China' },
  { year: 1972, text: 'The Simla Agreement turns the ceasefire line into the Line of Control, with small changes' },
  { year: 1984, text: 'India takes the Siachen Glacier in April' },
];

export const disputeOf = (name) => DISPUTED.find((d) => d.n === name);
// The last turning point reached in a year, or -1 before the first.
export const turnAt = (year) => TURNS.findLastIndex((t) => t.year <= year);
