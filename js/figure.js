// A faceted front-view figure whose muscle facets fill with the week's sets: the "statue" that grows into a V.

const W = 240;
const mirror = (pts) => pts.map(([x, y]) => [W - x, y]);
const P = (pts) => pts.map(([x, y]) => `${x},${y}`).join(' ');

const SHAPES = {
  ldelt: [[80, 60], [49, 63], [36, 79], [37, 98], [50, 94], [62, 84], [72, 70]],
  rdelt: [[35, 79], [27, 92], [28, 110], [36, 98]],
  chest: [[118, 64], [82, 62], [72, 74], [70, 96], [84, 108], [118, 106]],
  back: [[70, 96], [60, 92], [58, 110], [66, 140], [84, 160], [88, 130], [84, 108]],
  biceps: [[36, 98], [50, 92], [48, 110], [44, 132], [33, 135], [30, 112]],
  triceps: [[28, 110], [30, 112], [33, 135], [23, 133], [21, 114]],
  abs: [[101, 110], [139, 110], [137, 160], [103, 160]],
  glutes: [[84, 162], [156, 162], [164, 190], [76, 190]],
  adductors: [[104, 192], [119, 192], [116, 236]],
  quads: [[76, 192], [102, 192], [114, 238], [106, 264], [87, 264], [74, 228]],
  hams: [[74, 192], [72, 228], [85, 264], [79, 264], [66, 228], [68, 198]],
  calves: [[87, 272], [107, 272], [103, 312], [90, 312], [82, 292]],
};
const NEUTRAL = [
  [[100, 47], [140, 47], [162, 60], [78, 60]],
  [[84, 108], [101, 110], [103, 160], [84, 160], [88, 130]],
  [[33, 135], [44, 132], [40, 170], [27, 172], [23, 133]],
];

const spans = (pts) => Math.min(...pts.map((p) => p[0])) < W / 2 && Math.max(...pts.map((p) => p[0])) > W / 2;
const pair = (pts) => (spans(pts) ? [pts] : [pts, mirror(pts)]);

export function figure(done, plan, active) {
  const facet = (g) => {
    const k = plan[g] > 0 ? Math.min(1, done[g] / plan[g]) : 0;
    const full = k >= 1 ? ' full' : '';
    const on = active === g ? ' on' : '';
    return pair(SHAPES[g]).map((pts, i) => `<polygon class="fc${full}${on}" data-g="${g}" style="--k:${k.toFixed(3)};--d:${(Object.keys(SHAPES).indexOf(g) * 60 + i * 30)}ms" points="${P(pts)}"/>`).join('');
  };
  return `<svg class="fig" viewBox="0 0 ${W} 330" role="img" aria-label="Volumul săptămânii pe grupe musculare">
    <defs>
      <linearGradient id="bz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7D9AC"/><stop offset=".55" stop-color="#E2A86A"/><stop offset="1" stop-color="#9A6238"/></linearGradient>
      <radialGradient id="halo" cx=".5" cy=".38" r=".6"><stop offset="0" stop-color="rgba(226,168,106,.22)"/><stop offset="1" stop-color="rgba(226,168,106,0)"/></radialGradient>
    </defs>
    <ellipse cx="120" cy="140" rx="118" ry="150" fill="url(#halo)"/>
    <path class="vline" d="M30 56 L120 318 L210 56" pathLength="1"/>
    <circle class="nt" cx="120" cy="29" r="16"/>
    ${NEUTRAL.flatMap(pair).map((p) => `<polygon class="nt" points="${P(p)}"/>`).join('')}
    ${Object.keys(SHAPES).map(facet).join('')}
  </svg>`;
}
