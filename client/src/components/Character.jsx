// An original cartoon character built from a few parts, drawn as SVG.
// Students choose each part on the profile page; the choice is stored as
// small numbers, so it costs nothing to keep and looks the same everywhere.
// The eyes blink now and then (switched off for reduced motion).

export const PARTS = {
  skin: ['#f6d7b8', '#eac09a', '#d7a37a', '#b9825b', '#8f5e3c', '#68412a'],
  hair: ['Short', 'Side part', 'Long', 'Bun', 'Curly', 'Ponytail', 'Buzz cut'],
  hairColor: ['#1d1a1a', '#4a2f22', '#7b4b2a', '#b5762f', '#8a8f99', '#2d3f8f'],
  eyes: ['Round', 'Smiling', 'Wink'],
  accessory: ['None', 'Round glasses', 'Square glasses', 'Headphones'],
  shirt: ['#2756c5', '#15803d', '#c2410c', '#7c3aed', '#0f766e', '#1e2a4a'],
  bg: ['#e8eefb', '#fff5c7', '#e7f5ec', '#fdeee6', '#efe8fb', '#e3f4f4'],
}
export const PART_LABELS = { skin: 'Skin tone', hair: 'Hair', hairColor: 'Hair colour', eyes: 'Eyes', accessory: 'Accessory', shirt: 'Top', bg: 'Background' }
export const DEFAULT_CHARACTER = { skin: 1, hair: 0, hairColor: 0, eyes: 1, accessory: 0, shirt: 0, bg: 0 }

const at = (list, i) => list[Math.max(0, Math.min(list.length - 1, Number(i) || 0))]

// Hair drawn behind the head (long styles) and on top of it.
function HairBack({ style, color }) {
  if (style === 2) return <path d="M26 46 C24 76 30 92 36 96 L84 96 C90 92 96 76 94 46 Z" fill={color} />
  if (style === 5) return <path d="M84 40 C100 46 102 70 94 84 C90 74 88 62 84 56 Z" fill={color} />
  return null
}
function HairFront({ style, color }) {
  switch (style) {
    case 0: return <path d="M32 48 C30 26 48 18 60 18 C76 18 92 26 88 48 C82 38 70 34 60 34 C50 34 38 38 32 48 Z" fill={color} />
    case 1: return <path d="M31 50 C28 26 46 17 62 18 C80 19 93 30 89 50 C84 40 76 34 66 33 C62 41 50 44 38 43 C35 45 33 47 31 50 Z" fill={color} />
    case 2: return <path d="M30 52 C26 26 46 16 60 16 C76 16 95 26 90 52 C86 40 74 33 60 33 C48 33 36 40 30 52 Z" fill={color} />
    case 3: return <g fill={color}><circle cx="60" cy="13" r="10" /><path d="M32 48 C30 26 46 20 60 20 C76 20 91 26 88 48 C82 38 70 34 60 34 C50 34 38 38 32 48 Z" /></g>
    case 4: return <g fill={color}>{[[34, 38], [42, 26], [54, 20], [66, 20], [78, 26], [86, 38], [38, 30], [82, 30]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="9" />)}</g>
    case 5: return <path d="M32 50 C29 25 46 17 60 17 C76 17 92 26 88 50 C82 38 70 33 60 33 C50 33 38 38 32 50 Z" fill={color} />
    default: return <path d="M34 42 C36 28 48 23 60 23 C72 23 84 28 86 42 C78 37 70 35 60 35 C50 35 42 37 34 42 Z" fill={color} opacity="0.85" />
  }
}

function Eyes({ kind }) {
  if (kind === 1) return <g className="ch-eyes" stroke="#1e2a4a" strokeWidth="2.6" fill="none" strokeLinecap="round"><path d="M45 56 q4 -4 8 0" /><path d="M67 56 q4 -4 8 0" /></g>
  if (kind === 2) return <g className="ch-eyes" fill="#1e2a4a"><circle cx="49" cy="56" r="3.2" /><path d="M67 56 q4 -3 8 0" stroke="#1e2a4a" strokeWidth="2.6" fill="none" strokeLinecap="round" /></g>
  return <g className="ch-eyes" fill="#1e2a4a"><circle cx="49" cy="56" r="3.4" /><circle cx="71" cy="56" r="3.4" /></g>
}

function Accessory({ kind }) {
  if (kind === 1) return <g stroke="#1e2a4a" strokeWidth="2" fill="rgba(255,255,255,0.25)"><circle cx="49" cy="56" r="8" /><circle cx="71" cy="56" r="8" /><path d="M57 56 h6" /></g>
  if (kind === 2) return <g stroke="#1e2a4a" strokeWidth="2" fill="rgba(255,255,255,0.25)"><rect x="40" y="49" width="17" height="13" rx="3" /><rect x="63" y="49" width="17" height="13" rx="3" /><path d="M57 55 h6" /></g>
  if (kind === 3) return <g fill="#1e2a4a"><path d="M28 56 C26 26 94 26 92 56" stroke="#1e2a4a" strokeWidth="4" fill="none" /><rect x="22" y="50" width="10" height="16" rx="4" /><rect x="88" y="50" width="10" height="16" rx="4" /></g>
  return null
}

export default function Character({ c = DEFAULT_CHARACTER, size = 40, animate = true, title }) {
  const skin = at(PARTS.skin, c.skin)
  const hairColor = at(PARTS.hairColor, c.hairColor)
  const style = Math.max(0, Math.min(PARTS.hair.length - 1, Number(c.hair) || 0))
  return (
    <svg className={`character${animate ? ' animated' : ''}`} width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={title || 'Profile character'}>
      <circle cx="60" cy="60" r="60" fill={at(PARTS.bg, c.bg)} />
      <HairBack style={style} color={hairColor} />
      <path d="M22 120 C24 96 40 88 60 88 C80 88 96 96 98 120 Z" fill={at(PARTS.shirt, c.shirt)} />
      <rect x="53" y="76" width="14" height="14" rx="5" fill={skin} />
      <ellipse cx="60" cy="54" rx="28" ry="30" fill={skin} />
      <HairFront style={style} color={hairColor} />
      <Eyes kind={Number(c.eyes) || 0} />
      <path d="M52 70 q8 6 16 0" stroke="#9a3b2f" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="42" cy="66" r="4" fill="#f08a7a" opacity="0.35" /><circle cx="78" cy="66" r="4" fill="#f08a7a" opacity="0.35" />
      <Accessory kind={Number(c.accessory) || 0} />
    </svg>
  )
}
