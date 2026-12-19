// Small DOM helpers shared by the modules (browser only).

import { nicheGroups } from './niches.js';

/** <optgroup> elements with every niche, grouped as in niches.js. */
export function nicheOptions() {
  return nicheGroups().map(({ label, niches }) => {
    const group = document.createElement('optgroup');
    group.label = label;
    group.append(...niches.map((niche) => new Option(niche.label, niche.id)));
    return group;
  });
}
