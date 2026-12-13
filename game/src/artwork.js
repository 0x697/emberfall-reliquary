// Procedural SVG artwork: every creature, card illustration, relic and
// map glyph is drawn from code shapes with a per-entity hue, so the game
// ships zero image assets and stays fully original.

const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

// Stroke glyphs on a 100x100 grid, shared by cards, relics and map nodes.
const GLYPHS = {
  blade: 'M50 8 L58 55 L50 66 L42 55 Z M32 72 H68 M50 66 V88',
  shield: 'M50 10 L80 20 V48 C80 72 66 84 50 92 C34 84 20 72 20 48 V20 Z M50 24 V78',
  lantern: 'M38 22 H62 M42 22 V14 H58 V22 M36 30 H64 L60 78 H40 Z M50 42 C58 52 58 62 50 70 C42 62 42 52 50 42',
  boot: 'M36 12 V58 L72 70 V86 H32 V70 H36 M36 58 H58',
  fist: 'M30 46 V30 a8 8 0 0 1 16 0 V26 a8 8 0 0 1 16 0 V30 a8 8 0 0 1 14 6 V62 C76 80 64 90 50 90 C34 90 24 78 24 62 V50 a7 7 0 0 1 12-4',
  sparks: 'M50 12 V34 M50 66 V88 M14 50 H36 M64 50 H86 M26 26 L40 40 M74 26 L60 40 M26 74 L40 60 M74 74 L60 60',
  wall: 'M14 30 H86 M14 52 H86 M14 74 H86 M32 30 V52 M62 30 V52 M47 52 V74 M76 52 V74 M24 74 V90 M58 74 V90',
  twig: 'M50 90 C50 60 46 34 30 14 M50 62 C64 54 74 40 76 24 M50 76 C38 70 30 60 28 48',
  dart: 'M18 82 L72 28 M72 28 L56 26 M72 28 L74 44 M30 62 L44 76 M24 70 L38 84',
  smoke: 'M28 78 C14 66 22 46 38 48 C36 30 54 20 66 30 C82 30 88 48 78 58 C90 68 82 86 66 84 H34 C30 84 30 80 28 78',
  bell: 'M50 14 a6 6 0 1 1 0.1 0 M50 22 C66 30 72 46 72 64 L80 78 H20 L28 64 C28 46 34 30 50 22 M42 86 a8 8 0 0 0 16 0',
  wind: 'M12 36 H58 a12 12 0 1 0 -12 -12 M8 56 H72 a12 12 0 1 1 -12 12 M16 74 H44',
  vial: 'M42 12 H58 M46 12 V36 L30 72 a10 10 0 0 0 9 14 H61 a10 10 0 0 0 9 -14 L54 36 V12 M36 62 H64',
  bread: 'M22 62 C12 44 28 26 50 26 C72 26 88 44 78 62 L74 84 H26 Z M38 44 L48 54 M56 42 L66 52',
  wave: 'M6 40 C22 24 34 56 50 40 C66 24 78 56 94 40 M6 66 C22 50 34 82 50 66 C66 50 78 82 94 66',
  lance: 'M20 84 L78 22 M78 22 L62 24 M78 22 L76 38 M34 66 L48 80 M26 74 L40 88',
  book: 'M50 24 C40 14 24 12 14 16 V82 C24 78 40 80 50 90 C60 80 76 78 86 82 V16 C76 12 60 14 50 24 M50 24 V90',
  moth: 'M50 30 V76 M50 44 C30 20 10 24 12 44 C14 62 34 62 50 54 M50 44 C70 20 90 24 88 44 C86 62 66 62 50 54 M42 20 C38 12 32 8 26 8 M58 20 C62 12 68 8 74 8',
  coals: 'M24 78 a14 12 0 0 1 10 -22 a16 14 0 0 1 28 -6 a14 12 0 0 1 16 14 a12 10 0 0 1 -6 14 Z M50 18 C58 30 58 40 50 48 C42 40 42 30 50 18',
  chain: 'M36 64 a14 14 0 1 1 20 -20 a14 14 0 1 1 -20 20 M64 36 a14 14 0 1 1 20 -20',
  veil: 'M28 12 C18 40 18 68 28 90 M50 8 C42 40 42 68 50 92 M72 12 C82 40 82 68 72 90 M20 30 H80',
  drop: 'M50 10 C64 32 76 46 76 62 a26 26 0 1 1 -52 0 C24 46 36 32 50 10',
  sieve: 'M16 30 H84 L62 62 V86 H38 V62 Z M30 44 H70',
  eye: 'M8 50 C24 28 40 20 50 20 C60 20 76 28 92 50 C76 72 60 80 50 80 C40 80 24 72 8 50 M50 38 a12 12 0 1 0 0.1 0',
  drum: 'M22 30 H78 V70 H22 Z M22 30 L50 52 L78 30 M22 70 L50 48 L78 70 M36 14 L48 28 M64 14 L52 28',
  locket: 'M50 38 a24 26 0 1 0 0.1 0 M38 20 C38 8 62 8 62 20 M50 52 a7 8 0 1 0 0.1 0',
  claw: 'M26 14 C30 44 38 66 52 86 M50 10 C52 42 58 64 70 84 M74 16 C72 44 74 64 82 80',
  phoenix: 'M50 88 C34 70 30 48 40 30 C44 40 48 42 50 34 C52 20 62 10 76 8 C70 22 72 32 80 40 C70 44 66 52 68 64 C64 78 58 84 50 88',
  sun: 'M50 34 a16 16 0 1 0 0.1 0 M50 8 V20 M50 80 V92 M8 50 H20 M80 50 H92 M20 20 L28 28 M80 20 L72 28 M20 80 L28 72 M80 80 L72 72',
  heart: 'M50 86 C20 62 14 44 22 30 C30 16 48 18 50 34 C52 18 70 16 78 30 C86 44 80 62 50 86',
  mirror: 'M50 12 a26 32 0 1 0 0.1 0 M50 76 V90 M36 90 H64 M38 34 L56 56',
  choir: 'M30 78 V36 a10 12 0 1 1 0.1 0 M50 84 V28 a11 13 0 1 1 0.1 0 M70 78 V36 a10 12 0 1 1 0.1 0',
  axe: 'M54 10 V90 M54 16 C74 12 88 26 86 46 C72 40 62 42 54 50',
  flame: 'M50 8 C62 26 74 38 74 58 a24 24 0 1 1 -48 0 C26 42 34 30 42 22 C44 32 48 36 52 38 C50 26 48 16 50 8',
  offering: 'M18 52 H82 C80 72 66 84 50 84 C34 84 20 72 18 52 M50 20 C58 30 58 40 50 46 C42 40 42 30 50 20',
  rosary: 'M50 16 a32 32 0 1 0 0.1 0 M50 78 V94 M42 86 H58',
  seal: 'M50 16 a30 30 0 1 0 0.1 0 M50 30 a16 16 0 1 0 0.1 0 M36 78 L28 94 M64 78 L72 94',
  flask: 'M42 10 H58 M46 10 V34 L28 74 a10 10 0 0 0 9 14 H63 a10 10 0 0 0 9 -14 L54 34 V10 M34 64 H66',
  compass: 'M50 12 a38 38 0 1 0 0.1 0 M64 36 L54 54 L36 64 L46 46 Z',
  whistle: 'M20 58 a20 18 0 1 0 36 10 L84 44 V30 H52 a20 18 0 0 0 -32 28 M38 58 a6 6 0 1 0 0.1 0',
  crown: 'M14 76 L20 34 L38 54 L50 26 L62 54 L80 34 L86 76 Z M16 88 H84',
  jar: 'M34 22 H66 M38 22 C30 34 28 48 30 66 C32 82 40 90 50 90 C60 90 68 82 70 66 C72 48 70 34 62 22 M44 54 C38 42 28 44 32 56 C35 64 44 62 46 58 M56 54 C62 42 72 44 68 56 C65 64 56 62 54 58',
  page: 'M28 10 H64 L80 26 V90 H28 Z M64 10 V26 H80 M40 44 H68 M40 58 H68 M40 72 H56',
  sword: 'M24 76 L70 30 M70 30 L62 18 L82 18 L82 38 M30 62 L44 76 M22 84 L36 70',
  horns: 'M28 18 C24 40 34 54 50 56 C66 54 76 40 72 18 C64 34 58 40 50 40 C42 40 36 34 28 18 M50 56 V86',
  coin: 'M50 14 a36 36 0 1 0 0.1 0 M50 30 a20 20 0 1 0 0.1 0',
  chest: 'M16 44 H84 V84 H16 Z M16 44 C16 28 30 20 50 20 C70 20 84 28 84 44 M42 44 H58 V62 H42 Z',
  statue: 'M50 12 a12 12 0 1 0 0.1 0 M34 90 V52 C34 38 42 30 50 30 C58 30 66 38 66 52 V90 M22 90 H78',
  merchant: 'M26 40 L50 16 L74 40 M32 40 V86 H68 V40 M42 86 V62 H58 V86',
  shrine: 'M14 34 L50 14 L86 34 M24 34 V86 M76 34 V86 M14 86 H86 M50 48 C57 57 57 66 50 72 C43 66 43 57 50 48',
};

export function glyphSvg(name, hue, size = 40, stroke = null) {
  const path = GLYPHS[name] || GLYPHS.flame;
  const color = stroke || hsl(hue, 85, 72);
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">`
    + `<path d="${path}" fill="none" stroke="${color}" stroke-width="5.5" `
    + `stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// Card illustration panel: layered sky, distant reliquary spires, a big
// glowing glyph and drifting embers, tinted by the card hue.
export function cardArtSvg(card) {
  const h = card.hue;
  const embers = Array.from({ length: 9 }, (_, i) => {
    const x = 8 + ((i * 37 + h) % 84);
    const y = 14 + ((i * 23 + h * 2) % 66);
    const r = 1 + (i % 3) * 0.7;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${hsl(38, 95, 68, 0.85)}"/>`;
  }).join('');
  const spires = [6, 26, 70, 88].map((x, i) => {
    const height = 34 + (i % 3) * 14;
    return `<path d="M${x} 100 V${100 - height} L${x + 5} ${88 - height} L${x + 10} ${100 - height} V100 Z" `
      + `fill="${hsl(h, 40, 12, 0.75)}"/>`;
  }).join('');
  const gid = `cg${card.id.replace(/[^a-z0-9]/gi, '')}${card.upgraded ? 'u' : ''}`;
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
    + `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0.7" y2="1">`
    + `<stop offset="0" stop-color="${hsl(h, 72, 42)}"/>`
    + `<stop offset="0.55" stop-color="${hsl(h, 64, 22)}"/>`
    + `<stop offset="1" stop-color="${hsl(h, 60, 9)}"/></linearGradient>`
    + `<radialGradient id="${gid}g" cx="0.5" cy="0.46" r="0.55">`
    + `<stop offset="0" stop-color="${hsl(h, 95, 72, 0.55)}"/>`
    + `<stop offset="1" stop-color="${hsl(h, 95, 72, 0)}"/></radialGradient></defs>`
    + `<rect width="100" height="100" fill="url(#${gid})"/>`
    + `<circle cx="78" cy="20" r="11" fill="${hsl(44, 95, 80, 0.95)}"/>`
    + `<circle cx="78" cy="20" r="18" fill="${hsl(44, 95, 66, 0.25)}"/>`
    + `<path d="M0 0 L58 0 L18 100 L0 100 Z" fill="rgba(255,240,200,0.10)"/>`
    + spires + embers
    + `<rect width="100" height="100" fill="url(#${gid}g)"/>`
    + `<path d="M0 100 L0 84 Q30 72 52 84 Q78 96 100 82 L100 100 Z" fill="${hsl(h, 45, 7, 0.85)}"/>`
    + `<g transform="translate(19,14) scale(0.62)">`
    + `<path d="${GLYPHS[card.art] || GLYPHS.flame}" fill="${hsl(h, 85, 62, 0.34)}" `
    + `stroke="${hsl(h, 96, 84)}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/></g>`
    + `<rect x="1.5" y="1.5" width="97" height="97" fill="none" stroke="rgba(255,230,180,0.35)" stroke-width="3"/>`
    + `</svg>`;
}

function eyes(x1, x2, y, hue, r = 3.4) {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="${hsl(hue, 100, 72)}"/>`
    + `<circle cx="${x2}" cy="${y}" r="${r}" fill="${hsl(hue, 100, 72)}"/>`
    + `<circle cx="${x1}" cy="${y}" r="${r * 2.1}" fill="${hsl(hue, 100, 60, 0.22)}"/>`
    + `<circle cx="${x2}" cy="${y}" r="${r * 2.1}" fill="${hsl(hue, 100, 60, 0.22)}"/>`;
}

// Creature portraits on a 200x220 stage. Each silhouette is distinct:
// horns, candle heads, wings, mitres, shrine doors, teeth.
export function enemyArtSvg(enemy) {
  const h = enemy.hue;
  const body = hsl(h, 48, 31);
  const dark = hsl(h, 50, 17);
  const cloth = hsl(h, 60, 41);
  const accent = hsl(h, 90, 64);
  const parts = {
    imp: `<path d="M62 70 C40 44 30 22 36 6 C52 22 64 34 76 40 Z" fill="${dark}"/>`
      + `<path d="M138 70 C160 44 170 22 164 6 C148 22 136 34 124 40 Z" fill="${dark}"/>`
      + `<ellipse cx="100" cy="128" rx="52" ry="66" fill="${body}"/>`
      + `<circle cx="100" cy="66" r="40" fill="${cloth}"/>`
      + `<path d="M64 96 Q100 122 136 96 L128 116 Q100 132 72 116 Z" fill="${dark}"/>`
      + eyes(84, 116, 62, 42)
      + `<path d="M52 150 Q22 168 30 196 M148 150 Q178 168 170 196" stroke="${body}" stroke-width="17" fill="none" stroke-linecap="round"/>`
      + `<path d="M78 190 L70 212 M122 190 L130 212" stroke="${dark}" stroke-width="15" stroke-linecap="round"/>`,
    acolyte: `<ellipse cx="100" cy="150" rx="54" ry="62" fill="${cloth}"/>`
      + `<path d="M58 118 Q100 96 142 118 L148 212 H52 Z" fill="${body}"/>`
      + `<rect x="78" y="34" width="44" height="66" rx="12" fill="${hsl(44, 70, 82)}"/>`
      + `<path d="M84 52 q4 16 -2 26 M116 48 q-4 18 2 30" stroke="${hsl(40, 60, 66)}" stroke-width="6" fill="none" stroke-linecap="round"/>`
      + `<path d="M100 6 C110 20 110 30 100 36 C90 30 90 20 100 6" fill="${hsl(36, 100, 62)}"/>`
      + eyes(90, 110, 66, 20, 3)
      + `<path d="M56 140 Q30 160 40 190 M144 140 Q170 160 160 190" stroke="${body}" stroke-width="16" fill="none" stroke-linecap="round"/>`,
    hound: `<ellipse cx="104" cy="140" rx="66" ry="44" fill="${body}"/>`
      + `<path d="M44 118 L8 140 L40 158 Q58 146 60 130 Z" fill="${cloth}"/>`
      + `<path d="M52 108 L38 74 L70 96 Z M76 104 L74 68 L94 96 Z" fill="${dark}"/>`
      + eyes(46, 66, 124, 36, 3.2)
      + `<path d="M14 142 l10 8 M28 148 l8 8" stroke="${hsl(44, 80, 84)}" stroke-width="4" stroke-linecap="round"/>`
      + `<path d="M166 122 Q196 100 192 66" stroke="${dark}" stroke-width="13" fill="none" stroke-linecap="round"/>`
      + `<path d="M70 176 V210 M132 176 V210" stroke="${dark}" stroke-width="15" stroke-linecap="round"/>`
      + `<path d="M84 104 q8 -16 2 -28 M112 100 q10 -14 6 -28" stroke="${accent}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    wraith: `<path d="M100 22 C138 22 156 58 152 104 L164 196 L136 172 L118 202 L100 174 L82 202 L64 172 L36 196 L48 104 C44 58 62 22 100 22" fill="${body}" opacity="0.94"/>`
      + `<ellipse cx="100" cy="76" rx="34" ry="40" fill="${dark}"/>`
      + eyes(86, 114, 72, 46, 4)
      + `<ellipse cx="100" cy="100" rx="9" ry="15" fill="${hsl(h, 70, 8)}"/>`
      + `<path d="M52 118 Q22 136 30 168 M148 118 Q178 136 170 168" stroke="${body}" stroke-width="15" fill="none" stroke-linecap="round"/>`
      + `<g transform="translate(158,150) scale(0.34)"><path d="${GLYPHS.bell}" fill="none" stroke="${accent}" stroke-width="7" stroke-linecap="round"/></g>`,
    scribe: `<ellipse cx="100" cy="150" rx="50" ry="60" fill="${body}"/>`
      + `<circle cx="100" cy="72" r="38" fill="${cloth}"/>`
      + `<path d="M62 64 Q100 30 138 64 L132 40 Q100 16 68 40 Z" fill="${dark}"/>`
      + eyes(86, 114, 70, 190, 3.2)
      + `<rect x="58" y="122" width="84" height="58" rx="6" fill="${hsl(42, 55, 80)}" transform="rotate(-4 100 150)"/>`
      + `<path d="M70 140 H130 M70 154 H124 M70 168 H112" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>`
      + `<path d="M150 96 L182 40 L168 104 Z" fill="${hsl(210, 30, 88)}"/>`,
    golem: `<rect x="46" y="66" width="108" height="128" rx="18" fill="${body}"/>`
      + `<path d="M40 70 L100 22 L160 70 Z" fill="${dark}"/>`
      + `<rect x="76" y="104" width="48" height="72" rx="22" fill="${dark}"/>`
      + `<path d="M100 116 C112 132 112 146 100 156 C88 146 88 132 100 116" fill="${hsl(36, 100, 62)}"/>`
      + eyes(78, 122, 88, 42, 4)
      + `<rect x="14" y="88" width="30" height="92" rx="14" fill="${cloth}"/>`
      + `<rect x="156" y="88" width="30" height="92" rx="14" fill="${cloth}"/>`
      + `<path d="M64 194 V214 M136 194 V214" stroke="${dark}" stroke-width="20" stroke-linecap="round"/>`,
    priestess: `<path d="M92 96 C46 40 8 44 14 96 C18 138 58 140 94 122 Z" fill="${cloth}" opacity="0.92"/>`
      + `<path d="M108 96 C154 40 192 44 186 96 C182 138 142 140 106 122 Z" fill="${cloth}" opacity="0.92"/>`
      + `<circle cx="52" cy="92" r="12" fill="${dark}"/><circle cx="148" cy="92" r="12" fill="${dark}"/>`
      + `<ellipse cx="100" cy="148" rx="36" ry="62" fill="${body}"/>`
      + `<circle cx="100" cy="72" r="30" fill="${hsl(36, 45, 76)}"/>`
      + `<path d="M88 46 C80 30 68 22 56 22 M112 46 C120 30 132 22 144 22" stroke="${dark}" stroke-width="5" fill="none" stroke-linecap="round"/>`
      + eyes(90, 110, 70, 300, 3)
      + `<path d="M100 104 L88 176 H112 Z" fill="${accent}" opacity="0.55"/>`,
    knight: `<ellipse cx="100" cy="152" rx="56" ry="60" fill="${body}"/>`
      + `<path d="M62 96 H138 L146 212 H54 Z" fill="${cloth}"/>`
      + `<path d="M66 70 a34 38 0 0 1 68 0 V104 H66 Z" fill="${hsl(h, 30, 44)}"/>`
      + `<rect x="78" y="76" width="44" height="8" rx="4" fill="${dark}"/>`
      + eyes(88, 112, 80, 30, 2.8)
      + `<path d="M100 34 C112 12 130 4 148 8 C136 22 128 34 126 48 C114 40 106 38 100 34" fill="${accent}"/>`
      + `<path d="M150 120 L188 52 M188 52 L176 78 M188 52 L164 62" stroke="${hsl(40, 25, 82)}" stroke-width="8" fill="none" stroke-linecap="round"/>`
      + `<path d="M34 118 h40 v44 c0 26 -18 40 -20 40 c-2 0 -20 -14 -20 -40 Z" fill="${dark}"/>`
      + `<path d="M54 132 C62 144 62 154 54 162 C46 154 46 144 54 132" fill="${hsl(36, 100, 62)}"/>`,
    choir: `<ellipse cx="100" cy="140" rx="72" ry="72" fill="${body}"/>`
      + [58, 100, 142].map((x, i) => {
        const y = i === 1 ? 92 : 112;
        const teeth = Array.from({ length: 5 }, (_, t) =>
          `<path d="M${x - 18 + t * 9} ${y + 12} l4 12 l4 -12" fill="${hsl(48, 70, 88)}"/>`).join('');
        return `<ellipse cx="${x}" cy="${y + 14}" rx="24" ry="20" fill="${hsl(h, 60, 10)}"/>${teeth}`
          + eyes(x - 10, x + 10, y - 18, 90, 3);
      }).join('')
      + `<path d="M40 186 Q100 214 160 186" stroke="${dark}" stroke-width="14" fill="none" stroke-linecap="round"/>`,
    warden: `<rect x="48" y="78" width="104" height="118" rx="14" fill="${body}"/>`
      + `<circle cx="100" cy="58" r="34" fill="${cloth}"/>`
      + `<path d="M66 52 H134" stroke="${dark}" stroke-width="10" stroke-linecap="round"/>`
      + eyes(86, 114, 56, 190, 3.4)
      + `<rect x="72" y="108" width="56" height="66" rx="6" fill="${hsl(42, 50, 78)}"/>`
      + `<path d="M82 126 H118 M82 142 H112 M82 158 H118" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>`
      + `<circle cx="158" cy="130" r="17" fill="none" stroke="${accent}" stroke-width="7"/>`
      + `<path d="M158 147 V178 M158 164 h12 M158 178 h12" stroke="${accent}" stroke-width="7" stroke-linecap="round"/>`
      + `<path d="M66 196 V216 M134 196 V216" stroke="${dark}" stroke-width="18" stroke-linecap="round"/>`,
    abbot: `<path d="M46 212 L66 104 H134 L154 212 Z" fill="${body}"/>`
      + `<path d="M66 104 L100 212 L134 104 L118 96 H82 Z" fill="${cloth}"/>`
      + `<circle cx="100" cy="80" r="30" fill="${hsl(30, 42, 70)}"/>`
      + `<path d="M72 66 L100 4 L128 66 Q100 50 72 66" fill="${dark}"/>`
      + `<path d="M100 22 C108 34 108 44 100 50 C92 44 92 34 100 22" fill="${hsl(36, 100, 62)}"/>`
      + eyes(90, 110, 80, 24, 3.2)
      + `<path d="M84 96 Q100 138 116 96 Q108 150 100 158 Q92 150 84 96" fill="${hsl(28, 30, 84)}"/>`
      + `<path d="M60 128 Q26 142 34 176 M140 128 Q174 142 166 176" stroke="${body}" stroke-width="17" fill="none" stroke-linecap="round"/>`
      + `<path d="M166 176 v26" stroke="${accent}" stroke-width="4"/>`
      + `<g transform="translate(146,198) scale(0.4)"><path d="${GLYPHS.lantern}" fill="none" stroke="${accent}" stroke-width="7" stroke-linecap="round"/></g>`
      + `<circle cx="100" cy="132" r="13" fill="${hsl(36, 100, 60)}"/>`
      + `<circle cx="100" cy="132" r="22" fill="${hsl(36, 100, 58, 0.24)}"/>`,
  };
  const inner = parts[enemy.art] || parts.imp;
  const haloId = `halo${enemy.art}${h}`;
  return `<svg viewBox="0 0 200 220" aria-hidden="true">`
    + `<defs><radialGradient id="${haloId}" cx="0.5" cy="0.44" r="0.52">`
    + `<stop offset="0" stop-color="${hsl(h, 85, 58, 0.42)}"/>`
    + `<stop offset="0.62" stop-color="${hsl(h, 80, 48, 0.16)}"/>`
    + `<stop offset="1" stop-color="${hsl(h, 80, 48, 0)}"/></radialGradient></defs>`
    + `<circle cx="100" cy="104" r="94" fill="url(#${haloId})"/>`
    + `<ellipse cx="100" cy="208" rx="72" ry="11" fill="rgba(0,0,0,0.55)"/>`
    + `<ellipse cx="100" cy="206" rx="52" ry="7" fill="${hsl(h, 90, 55, 0.20)}"/>`
    + inner + `</svg>`;
}

// The Keeper: hooded, lantern raised, ember cloak.
export function heroArtSvg() {
  return `<svg viewBox="0 0 200 220" aria-hidden="true">`
    + `<defs><radialGradient id="heroHalo" cx="0.56" cy="0.4" r="0.55">`
    + `<stop offset="0" stop-color="rgba(255,176,66,0.40)"/>`
    + `<stop offset="0.6" stop-color="rgba(255,150,60,0.14)"/>`
    + `<stop offset="1" stop-color="rgba(255,150,60,0)"/></radialGradient></defs>`
    + `<circle cx="104" cy="98" r="96" fill="url(#heroHalo)"/>`
    + `<ellipse cx="100" cy="208" rx="64" ry="11" fill="rgba(0,0,0,0.55)"/>`
    + `<ellipse cx="100" cy="206" rx="46" ry="7" fill="rgba(255,170,70,0.22)"/>`
    + `<path d="M52 212 L70 108 Q100 88 130 108 L148 212 Q100 196 52 212" fill="#4a3766"/>`
    + `<path d="M70 108 L100 212 L130 108 L114 98 H86 Z" fill="#6a5290"/>`
    + `<path d="M100 30 C128 30 140 56 136 88 Q100 104 64 88 C60 56 72 30 100 30" fill="#382a52"/>`
    + `<path d="M64 88 C60 56 72 30 100 30" fill="none" stroke="rgba(255,200,120,0.55)" stroke-width="4" stroke-linecap="round"/>`
    + `<ellipse cx="100" cy="72" rx="25" ry="29" fill="#120d1e"/>`
    + eyes(90, 110, 70, 42, 3.2)
    + `<path d="M64 88 Q100 108 136 88 L130 108 Q100 122 70 108 Z" fill="#c75b2a"/>`
    + `<path d="M132 118 Q166 104 172 76" stroke="#54406e" stroke-width="16" fill="none" stroke-linecap="round"/>`
    + `<path d="M68 122 Q42 140 48 172" stroke="#54406e" stroke-width="16" fill="none" stroke-linecap="round"/>`
    + `<g transform="translate(150,28) scale(0.46)"><path d="${GLYPHS.lantern}" fill="rgba(255,176,66,0.24)" stroke="#ffb042" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>`
    + `<circle cx="173" cy="58" r="26" fill="rgba(255,176,66,0.18)"/>`
    + `<path d="M84 150 h32 M88 168 h24" stroke="#ffb042" stroke-width="4" stroke-linecap="round" opacity="0.7"/>`
    + `</svg>`;
}

// Layered chapel backdrop shared by combat screens: lit stained arches,
// rose window with god rays, censers, mist, perspective floor, foreground
// pillars and a vignette. Pure shapes, tinted per room kind.
export function backdropSvg(kind) {
  const h = kind === 'boss' ? 6 : kind === 'elite' ? 350 : 262;
  // Lit stained panes inside each arch, brighter toward the rose window.
  const arches = [90, 320, 550, 780, 1010].map((x, i) => {
    const glow = [0.16, 0.30, 0.42, 0.30, 0.16][i];
    return `<path d="M${x + 22} 560 V262 Q${x + 70} 182 ${x + 118} 262 V560 Z" fill="url(#pane${kind})" opacity="${glow + 0.34}"/>`
      + `<path d="M${x + 70} 196 V560 M${x + 22} 340 H${x + 118} M${x + 22} 440 H${x + 118}" stroke="hsla(${h},40%,10%,0.55)" stroke-width="5"/>`
      + `<path d="M${x} 560 V250 Q${x + 70} 150 ${x + 140} 250 V560" fill="none" `
      + `stroke="hsla(${h},48%,46%,0.5)" stroke-width="16"/>`
      + `<path d="M${x + 8} 560 V254 Q${x + 70} 162 ${x + 132} 254 V560" fill="none" `
      + `stroke="hsla(42,85%,66%,0.28)" stroke-width="3"/>`;
  }).join('');
  const censers = [210, 640, 1070].map((x, i) =>
    `<path d="M${x} 0 V${86 + i * 22}" stroke="rgba(255,190,110,0.45)" stroke-width="2"/>`
    + `<circle cx="${x}" cy="${102 + i * 22}" r="13" fill="hsla(36,95%,60%,0.9)"/>`
    + `<circle cx="${x}" cy="${102 + i * 22}" r="34" fill="hsla(36,95%,58%,0.18)"/>`).join('');
  const embers = Array.from({ length: 64 }, (_, i) => {
    const x = (i * 173 + 41) % 1280;
    const y = 80 + ((i * 97) % 540);
    return `<circle cx="${x}" cy="${y}" r="${1 + (i % 3)}" fill="hsla(38,95%,68%,${0.3 + (i % 4) * 0.16})"/>`;
  }).join('');
  // Stained segments of the rose window.
  const petals = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    const cx = 640 + Math.cos(a) * 72;
    const cy = 178 + Math.sin(a) * 72;
    const hue = [36, 350, 262, 190][i % 4];
    return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="27" fill="hsla(${hue},80%,56%,0.34)" stroke="hsla(42,85%,66%,0.4)" stroke-width="3"/>`;
  }).join('');
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    return `<path d="M640 178 L${(640 + Math.cos(a) * 112).toFixed(1)} ${(178 + Math.sin(a) * 112).toFixed(1)}" stroke="hsla(42,85%,66%,0.42)" stroke-width="5"/>`;
  }).join('');
  // God rays fanning down from the rose window.
  const rays = [-0.62, -0.34, -0.1, 0.16, 0.42, 0.7].map((a) => {
    const x2 = 640 + Math.sin(a) * 720;
    return `<path d="M640 178 L${(x2 - 52).toFixed(0)} 640 L${(x2 + 52).toFixed(0)} 640 Z" fill="hsla(40,95%,64%,0.055)"/>`;
  }).join('');
  // Perspective floor tiles converging under the fighters.
  const floorLines = Array.from({ length: 11 }, (_, i) => {
    const x = i * 128;
    return `<path d="M${x} 720 L${640 + (x - 640) * 0.42} 548" stroke="hsla(36,70%,52%,0.16)" stroke-width="3"/>`;
  }).join('') + [576, 616, 668].map((y) =>
    `<path d="M0 ${y} H1280" stroke="hsla(36,70%,52%,0.13)" stroke-width="3"/>`).join('');
  // Foreground silhouette pillars at both edges for depth.
  const pillars = [0, 1216].map((x) =>
    `<path d="M${x} 720 V150 Q${x + 32} 96 ${x + 64} 150 V720 Z" fill="hsla(${h},45%,6%,0.82)"/>`
    + `<path d="M${x + (x ? 4 : 60)} 720 V158" stroke="hsla(42,85%,64%,0.30)" stroke-width="4"/>`).join('');
  const mist = [468, 522].map((y, i) =>
    `<ellipse cx="${420 + i * 420}" cy="${y}" rx="430" ry="26" fill="hsla(${h},60%,70%,0.07)"/>`).join('');
  return `<svg class="backdrop" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
    + `<defs><linearGradient id="bg${kind}" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="hsl(${h},52,19)"/>`
    + `<stop offset="0.58" stop-color="hsl(${h},48,12)"/>`
    + `<stop offset="1" stop-color="hsl(24,55,8)"/></linearGradient>`
    + `<linearGradient id="pane${kind}" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="hsla(40,92%,62%,0.85)"/>`
    + `<stop offset="0.55" stop-color="hsla(${h},70%,42%,0.55)"/>`
    + `<stop offset="1" stop-color="hsla(${h},60%,18%,0.25)"/></linearGradient>`
    + `<radialGradient id="rose${kind}" cx="0.5" cy="0.5" r="0.5">`
    + `<stop offset="0" stop-color="hsla(44,98%,74%,0.95)"/>`
    + `<stop offset="0.45" stop-color="hsla(34,95%,58%,0.55)"/>`
    + `<stop offset="1" stop-color="hsla(30,90%,52%,0)"/></radialGradient>`
    + `<radialGradient id="floor${kind}" cx="0.5" cy="0.86" r="0.75">`
    + `<stop offset="0" stop-color="hsla(30,92%,54%,0.40)"/>`
    + `<stop offset="1" stop-color="hsla(30,92%,54%,0)"/></radialGradient>`
    + `<radialGradient id="vig${kind}" cx="0.5" cy="0.46" r="0.78">`
    + `<stop offset="0.62" stop-color="rgba(0,0,0,0)"/>`
    + `<stop offset="1" stop-color="rgba(4,2,8,0.62)"/></radialGradient></defs>`
    + `<rect width="1280" height="720" fill="url(#bg${kind})"/>`
    + arches
    + `<circle cx="640" cy="178" r="150" fill="url(#rose${kind})"/>`
    + petals + spokes
    + `<circle cx="640" cy="178" r="112" fill="none" stroke="hsla(42,88%,68%,0.55)" stroke-width="8"/>`
    + `<circle cx="640" cy="178" r="34" fill="hsla(44,98%,76%,0.9)"/>`
    + `<circle cx="640" cy="178" r="34" fill="none" stroke="hsla(42,88%,68%,0.6)" stroke-width="5"/>`
    + rays + censers + mist + embers
    + `<rect y="548" width="1280" height="172" fill="hsl(24,42,7)"/>`
    + floorLines
    + `<rect width="1280" height="720" fill="url(#floor${kind})"/>`
    + `<path d="M0 548 H1280" stroke="hsla(36,85%,58%,0.5)" stroke-width="3"/>`
    + pillars
    + `<rect width="1280" height="720" fill="url(#vig${kind})"/>`
    + `</svg>`;
}
