// Helpers, themes and constants used by every page. Taken from the design, so numbers and words come out the same
import { store } from '../data/store'
const nid = () => 'x' + Math.random().toString(36).slice(2, 10)
const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
const addDays = (s, n) => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}
const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5)
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const wdIdx = (s) => (parse(s).getDay() + 6) % 7
const nice = (s) => {
  const d = parse(s)
  return d.getDate() + ' ' + MON[d.getMonth()]
}
const niceY = (s) => nice(s) + ' ' + parse(s).getFullYear()
const num = (v) => {
  const n = parseFloat(String(v).replace(',', '.'))
  return isFinite(n) && n > 0 ? n : null
}
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's')
const PALETTE = [
  ['#fffaff', 'var(--p0)'],
  ['var(--evt)', 'var(--p1)'],
  ['#fffaff', 'var(--p2)'],
  ['var(--evt)', 'var(--p3)'],
  ['var(--pt4)', 'var(--p4)'],
  ['#fffaff', 'var(--p5)'],
]
const REST = ['var(--x554c5b)', 'var(--xfcfbfe)']
const ex = (name, sets, reps, kg, rest) => ({ id: nid(), name, sets, reps, kg, rest: rest || '', warm: '', rpe: '', note: '' })
const day = (name, exercises) => ({ id: nid(), name, exercises: exercises || [] })
const copyDay = (d) => ({ ...d, exercises: d.exercises.map((e) => ({ ...e })) })
const blankEx = () => ex('', '3', '10', '')
const PRESETS = {
  ppl: () => [
    day('Push A', [
      ex('Bench press', '4', '5', '80', '3 min'),
      ex('Overhead press', '3', '8', '45', '2 min'),
      ex('Incline dumbbell press', '3', '10', '28', '2 min'),
      ex('Lateral raise', '3', '15', '10', '1 min'),
      ex('Triceps pushdown', '3', '12', '30', '1 min'),
    ]),
    day('Pull A', [
      ex('Barbell row', '4', '6', '70', '2 min'),
      ex('Lat pulldown', '3', '10', '60', '2 min'),
      ex('Face pull', '3', '15', '20', '1 min'),
      ex('Barbell curl', '3', '10', '30', '1 min'),
    ]),
    day('Legs A', [
      ex('Back squat', '4', '5', '100', '3 min'),
      ex('Romanian deadlift', '3', '8', '80', '2 min'),
      ex('Leg press', '3', '12', '150', '2 min'),
      ex('Calf raise', '4', '15', '60', '1 min'),
    ]),
    day('Push B', [
      ex('Overhead press', '4', '5', '50', '3 min'),
      ex('Close-grip bench press', '3', '10', '67.5', '2 min'),
      ex('Cable fly', '3', '12', '15', '1 min'),
      ex('Skull crusher', '3', '10', '25', '1 min'),
    ]),
    day('Pull B', [
      ex('Pull-up', '4', '6', '', '2 min'),
      ex('Seated cable row', '3', '10', '55', '2 min'),
      ex('Rear delt fly', '3', '15', '8', '1 min'),
      ex('Hammer curl', '3', '12', '14', '1 min'),
    ]),
    day('Legs B', [
      ex('Deadlift', '3', '5', '120', '3 min'),
      ex('Bulgarian split squat', '3', '10', '20', '2 min'),
      ex('Leg curl', '3', '12', '40', '1 min'),
      ex('Hanging leg raise', '3', '12', '', '1 min'),
    ]),
    day('Rest'),
  ],
  split3: () => {
    const p = PRESETS.ppl()
    return [{ ...p[0], name: 'Push' }, { ...p[1], name: 'Pull' }, { ...p[2], name: 'Legs' }, day('Rest')]
  },
  full: () => [
    day('Full body', [
      ex('Back squat', '3', '5', '90', '3 min'),
      ex('Bench press', '3', '5', '75', '3 min'),
      ex('Barbell row', '3', '8', '65', '2 min'),
      ex('Plank', '3', '45 s', '', '1 min'),
    ]),
    day('Rest'),
  ],
  blank: () => [day('Workout 1', [blankEx()])],
}
const COVERS = ['#5e2654,#2f0f2a', '#b8622f,#6e3414', '#6d5680,#372844', '#8c4a62,#4a2030', '#4a4560,#24212f', '#a5673f,#5a3218'].map(
  (c) => 'linear-gradient(150deg,' + c + ')',
)
const ART = [
  'radial-gradient(circle at 74% 66%, rgba(44,24,48,.2) 0 27%, transparent 27.6%)',
  'linear-gradient(0deg, rgba(44,24,48,.17) 0 31%, transparent 31.3%)',
  'repeating-linear-gradient(135deg, rgba(44,24,48,.09) 0 6px, transparent 6px 15px)',
  'radial-gradient(circle at 0 100%, rgba(44,24,48,.17) 0 50%, transparent 50.5%)',
  'linear-gradient(58deg, rgba(44,24,48,.16) 0 38%, transparent 38.3%)',
  'radial-gradient(circle at 34% 72%, rgba(44,24,48,.14) 0 23%, transparent 23.5%), radial-gradient(circle at 66% 72%, rgba(44,24,48,.14) 0 23%, transparent 23.5%)',
]
const HUES = ['var(--x47193f)', 'var(--xe58a4e)', 'var(--x8a5a86)', 'var(--xb8622f)', 'var(--xc9a3c4)', 'var(--x685f6e)']
const STEPS = { todo: 'To do', doing: 'In progress', done: 'Completed' }
const hm = (m) => (m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : ''))
const MOVES = [
  ['Run', 9],
  ['Walk', 3.8],
  ['Cycle', 7],
  ['Row', 7],
  ['Elliptical', 5],
  ['Stairs', 8.8],
  ['Swim', 6],
  ['Jump rope', 11],
  ['HIIT', 8],
  ['Other', 6],
]
const EFFORT = [
  ['Easy', 0.8],
  ['Medium', 1],
  ['Hard', 1.2],
]
const big = (n) => Math.round(n).toLocaleString('en-GB')
const r1 = (v) => Math.round(v * 10) / 10
const sign = (v, u) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + u
// profile and settings; weights are always stored in kg and only shown or typed in the chosen unit
const LB = 2.2046226,
  TYPED = {}
const me = () => ({ name: '', photo: '', unit: 'kg', weekly: true, hide: [], ...store.get('me') })
// mode (light, dark, auto) and colour theme; saved with the profile and applied to the whole page
// id | name | main light, dark | second light, dark | middle light, dark | hue and strength of the neutrals | colour names
const THEMES = [
  'aubergine|Aubergine and apricot|47193f|d6a4ce|e58a4e|f0a067|a8435f|e07f93|285|1|Aubergine|Orchid|apricot',
  'ocean|Ocean and sand|0f4c75|93c5ea|cfa468|e2c18d|6c7a78|b3c0b4|210|1.1|Ocean blue|Sky blue|sand',
  'midnight|Midnight and brass|1f2f4f|a9bfe6|c2974a|dcb468|7d6a58|c0b8a4|222|1.1|Midnight blue|Pale blue|brass',
  'cobalt|Cobalt and tangerine|2340a0|a5b8f5|ea7a35|f79a5f|8b5a86|cf9cae|230|1.2|Cobalt|Periwinkle|tangerine',
  'indigo|Indigo and mint|352f7a|b9b3f2|4fae95|74cfb5|42709a|95bfd6|248|1.1|Indigo|Lavender|mint',
  'petrol|Petrol and coral|12474f|8ecad2|e27a62|f29480|7f6468|c8a7a6|188|1|Petrol|Aqua|coral',
  'forest|Forest and clay|1f4434|9fcdb4|cf7a52|e5946d|7c6a48|c2b18f|150|.8|Forest green|Sage|clay',
  'olive|Olive and mauve|454a1c|c8cd92|b8789f|d79cc0|7c5f5e|d0b5a8|70|.7|Olive|Pale olive|mauve',
  'burgundy|Burgundy and rose gold|5f1a2b|e5a3b0|cf917a|e0a892|9a4c4f|e2a5a1|345|.9|Burgundy|Rose|rose gold',
  'slate|Slate and raspberry|2f4254|acc3d8|d25f86|ee82a4|7b4f6c|cfa0bb|208|.9|Slate|Pale slate|raspberry',
  'cocoa|Cocoa and sky|4a2e22|dcb8a5|6a9fc2|8abbdb|7c7480|b3b9c0|22|.8|Cocoa|Latte|sky blue',
  'graphite|Graphite and copper|2e3136|c9ced6|c47a4e|da9065|75564a|d3b09c|220|.4|Graphite|Silver|copper',
].map((r) => {
  const [id, name, a, ad, b, bd, m, md, hue, sat, wa, wad, wb] = r.split('|')
  return {
    id,
    name,
    c: [
      [a, b, m],
      [ad, bd, md],
    ].map((q) => q.map((x) => '#' + x)),
    hue: +hue,
    sat: +sat,
    w: [wa, wad, wb],
  }
})
const NEUTRALS =
  '170f1b:f4f1f5 1c1420:f3f0f4 1e1622:f1eef2 271f2c:eae5ec 2e2634:e4dee7 382f3e:ddd5e0 3e3544:d6cdda 554c5b:beaec3 5e5564:b6a4bc 685f6e:ad99b4 6a6170:ab96b2 706776:a48eab 786f7e:9b82a3 847b8a:8d7196 908796:7f6588 938a99:7c6284 9f97a5:705877 a69eac:695371 afa7b5:614d68 b2abb8:5e4a65 b6aebc:5b4861 c4bdca:4e3e54 c9c2cf:4a3b4f cbc4d1:49394e cfc8d4:46374b d3ccd8:433548 dcd5e2:3c2f40 e2dde6:372b3b e3dde8:362b3a e4dfe8:352a39 e7e3eb:332836 e8e5eb:110c14 e9e5ed:312735 eae7ec:312734 ebe7ee:302633 ede9f0:2e2532 eeeaf1:2d2431 efecf1:2d2330 f0edf2:2c232f f0edf3:2b222e f1eff3:1a141e f2eff4:2a212d f3f1f5:29202c f6f4f8:261e29 f8f6fa:251d27 f9f8fb:231c26 fbf9fc:231b25 fbfafc:221b25 fcfbfe:211a24 fdfdff:201922 fefdff:201922 fffeff:1f1824'
    .split(' ')
    .map((x) => {
      const [k, d] = x.split(':')
      return [k, ['#' + k, '#' + d]]
    })
const lookGet = (k, d) => me()[k] || d
const lookPick = () => lookGet('theme', 'light')
const themeNow = () => THEMES.find((t) => t.id === lookGet('palette', 'aubergine')) || THEMES[0]
const lookSys = () => (window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null)
const isDark = () => {
  const v = lookPick(),
    q = lookSys()
  return v === 'dark' || (v === 'auto' && !!q && q.matches)
}
const hexIn = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  hexOut = (c) =>
    '#' +
    c
      .map((v) =>
        Math.round(Math.max(0, Math.min(255, v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
const blend = (a, b, k) => {
  const p = hexIn(a),
    q = hexIn(b)
  return hexOut(p.map((v, i) => v + (q[i] - v) * k))
}
const shade = (hex, t) => {
  const c = hexIn(hex).map((v) => v / 255),
    hi = Math.max(...c),
    lo = Math.min(...c),
    l = (hi + lo) / 2,
    s = Math.min(1, (hi === lo ? 0 : (hi - lo) / (1 - Math.abs(2 * l - 1))) * t.sat),
    a = s * Math.min(l, 1 - l)
  return hexOut(
    [0, 8, 4].map((n) => {
      const k = (n + t.hue / 30) % 12
      return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255
    }),
  )
}
const themeVars = (t, dk) => {
  const [a, b, m] = t.c[dk],
    [al, bl, ml] = t.c[0],
    W = '#ffffff',
    K = '#000000',
    hov = blend(a, W, dk ? 0.35 : 0.22),
    v = {}
  NEUTRALS.forEach(([k, q]) => {
    v['x' + k] = shade(q[dk], t)
  })
  return {
    ...v,
    x47193f: a,
    x876a82: hov,
    x64305f: hov,
    x41193a: blend(a, K, 0.08),
    xfffaff: dk ? blend(a, K, 0.86) : 'var(--xfdfdff)',
    xe58a4e: b,
    xa8435f: m,
    x8a5a86: blend(a, dk ? K : W, dk ? 0.28 : 0.36),
    xb8622f: blend(b, K, 0.22),
    xc9a3c4: blend(a, dk ? K : W, dk ? 0.48 : 0.65),
    x94708d: blend(a, dk ? K : W, dk ? 0.24 : 0.4),
    ev: blend(bl, W, 0.6),
    evt: blend(bl, K, 0.8),
    p0: dk ? blend(al, W, 0.18) : al,
    p1: blend(bl, W, 0.52),
    p2: blend(al, W, 0.2),
    p3: blend(bl, W, 0.14),
    p4: blend(al, W, 0.8),
    p5: blend(al, ml, 0.4),
    pt4: blend(al, K, 0.5),
  }
}
let lookKey = ''
const look = () => {
  const el = document.documentElement,
    dk = isDark() ? 1 : 0,
    t = themeNow(),
    key = t.id + dk
  if (key === lookKey) return
  lookKey = key
  el.dataset.look = dk ? 'dark' : 'light'
  const v = themeVars(t, dk)
  Object.keys(v).forEach((k) => {
    if (t === THEMES[0]) el.style.removeProperty('--' + k)
    else el.style.setProperty('--' + k, v[k])
  })
}
const lookWords = () => {
    const w = themeNow().w
    return [w[isDark() ? 1 : 0], w[2]]
  },
  capital = (s) => s[0].toUpperCase() + s.slice(1)
const linear = (h) =>
  hexIn(h).map((v) => {
    v /= 255
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  })
const WU = () => (me().unit === 'lb' ? 'lb' : 'kg')
const wt = (kg) => (WU() === 'lb' ? r1(kg * LB) : Math.round(kg * 100) / 100)
const wtText = (kg) => wt(kg) + ' ' + WU()
const wtDiff = (a, b) => r1(wt(a) - wt(b))
const wIn = (v) => {
  const n = num(v)
  return !n ? v : WU() === 'lb' ? (TYPED[v] ?? String(r1(n * LB))) : /\.\d{3,}/.test(v) ? String(wt(n)) : v
}
const wOut = (v) => {
  const n = num(v)
  if (!n || WU() === 'kg') return v
  const k = String(Math.round((n / LB) * 1e4) / 1e4)
  TYPED[k] = v
  return k
}
// light that follows the pointer, and the depth of the background layers
;(() => {
  const root = document.documentElement,
    still = matchMedia('(prefers-reduced-motion: reduce)')
  if (root.dataset.live) return
  root.dataset.live = '1'
  let lit = null,
    ev = null
  const draw = () => {
    const e = ev,
      card = e.target.closest && e.target.closest('.glass')
    ev = null
    if (lit && lit !== card) lit.classList.remove('lit')
    lit = card
    if (card) {
      const b = card.getBoundingClientRect()
      const z = parseFloat(getComputedStyle(root).getPropertyValue('--z')) || 1
      card.style.setProperty('--mx', (e.clientX - b.left) / z + 'px')
      card.style.setProperty('--my', (e.clientY - b.top) / z + 'px')
      card.classList.add('lit')
    }
    root.style.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3))
    root.style.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3))
  }
  document.addEventListener(
    'pointermove',
    (e) => {
      if (still.matches || e.pointerType === 'touch') return
      if (!ev) requestAnimationFrame(draw)
      ev = e
    },
    { passive: true },
  )
})()
const goalText = (v, unit) => (num(v) ? 'Daily goal ' + num(v).toLocaleString('en-US') + ' ' + unit : 'Set a daily goal in Profile')
const GYM = { href: '/gym', link: 'Open Gym to log more' },
  READ = { href: '/books', link: 'Open Books to log more' }
const KINDS = {
  hand: {
    name: 'By hand',
    mode: 'sum',
    unit: '',
    base: true,
    one: 'entry',
    from: 'You log this one',
    help: 'You add the numbers yourself. Good for savings, hours or lessons.',
    hint: 'e.g. Save for a trip',
  },
  steps: {
    name: 'Steps to tick off',
    mode: 'sum',
    unit: 'steps',
    one: 'step',
    from: 'Steps to tick off',
    help: 'Break it into steps and tick them off. You add the steps after saving.',
    hint: 'e.g. Launch my website',
  },
  books: {
    name: 'Books finished',
    mode: 'sum',
    unit: 'books',
    one: 'book',
    from: 'Updates from Books',
    help: 'Counts every book you finish in Books that year.',
    hint: 'e.g. Read 24 books',
    ...READ,
  },
  pages: {
    name: 'Pages read',
    mode: 'sum',
    unit: 'pages',
    base: true,
    one: 'reading',
    from: 'Updates from Books',
    help: 'Adds up the pages you log in Books from the start date.',
    hint: 'e.g. Read 5,000 pages',
    ...READ,
  },
  workouts: {
    name: 'Workouts done',
    mode: 'sum',
    unit: 'workouts',
    base: true,
    one: 'workout',
    from: 'Updates from Gym',
    help: 'Counts workouts you complete in Gym from the start date.',
    hint: 'e.g. Train 150 times',
    ...GYM,
  },
  lift: {
    name: 'A lift',
    mode: 'max',
    unit: 'wt',
    one: 'lift',
    from: 'Updates from Gym',
    help: 'Follows your heaviest completed weight for one lift.',
    hint: 'e.g. Bench 100 kg',
    ...GYM,
  },
  run: {
    name: 'Longest run',
    mode: 'max',
    unit: 'km',
    base: true,
    one: 'run',
    from: 'Updates from your runs in Gym',
    help: 'Follows the longest run in your Gym cardio.',
    hint: 'e.g. Run a 10K',
    ...GYM,
  },
  km: {
    name: 'Cardio distance',
    mode: 'sum',
    unit: 'km',
    base: true,
    one: 'session',
    from: 'Updates from Gym cardio',
    help: 'Adds up the distance of all your cardio from the start date.',
    hint: 'e.g. Cover 1,000 km',
    ...GYM,
  },
  min: {
    name: 'Cardio minutes',
    mode: 'sum',
    unit: 'min',
    base: true,
    one: 'session',
    from: 'Updates from Gym cardio',
    help: 'Adds up your cardio minutes from the start date.',
    hint: 'e.g. 3,000 minutes of cardio',
    ...GYM,
  },
  kcal: {
    name: 'Calories burned',
    mode: 'sum',
    unit: 'kcal',
    base: true,
    one: 'session',
    from: 'Updates from Gym',
    help: 'Adds up the calories you burn in Gym from the start date.',
    hint: 'e.g. Burn 50,000 kcal',
    ...GYM,
  },
  weight: {
    name: 'Body weight',
    mode: 'last',
    unit: 'wt',
    one: 'weigh-in',
    from: 'Updates from your weigh-ins',
    help: 'Starts from your latest weigh-in and follows the ones you log.',
    hint: 'e.g. Get to 75 kg',
    ...GYM,
  },
}
const GROUPS = [
  { name: 'Count something', sub: 'Money, hours, anything', kinds: ['hand'] },
  { name: 'Finish a project', sub: 'Tick off steps', kinds: ['steps'] },
  { name: 'Get fitter', sub: 'Updates from Gym', kinds: ['workouts', 'lift', 'run', 'km', 'min', 'kcal', 'weight'] },
  { name: 'Read more', sub: 'Updates from Books', kinds: ['books', 'pages'] },
]
const UNITS = [
  [
    'Money',
    [
      ['$', '$ Dollars'],
      ['€', '€ Euros'],
      ['£', '£ Pounds'],
      ['₹', '₹ Rupees'],
    ],
  ],
  [
    'Time',
    [
      ['hours', 'Hours'],
      ['minutes', 'Minutes'],
    ],
  ],
  [
    'Distance',
    [
      ['km', 'Kilometres'],
      ['miles', 'Miles'],
    ],
  ],
]
const unitName = (u) => (UNITS.flatMap((g) => g[1]).find((x) => x[0] === u) || [])[1] || ''
const MEALS = [
  ['b', 'Breakfast'],
  ['l', 'Lunch'],
  ['d', 'Dinner'],
  ['s', 'Snacks'],
]
const MACROS = [
  ['Calories', 'kcal'],
  ['Protein', 'g'],
  ['Carbs', 'g'],
  ['Fat', 'g'],
]
const MINERALS = [
  ['Calcium', 'mg'],
  ['Iron', 'mg'],
  ['Magnesium', 'mg'],
  ['Potassium', 'mg'],
  ['Zinc', 'mg'],
  ['Vitamin D', 'µg'],
]
const AIMS = ['2200', '140', '240', '75', '1000', '14', '380', '3000', '10', '15']
// name | serving | kcal, protein, carbs, fat, calcium, iron, magnesium, potassium, zinc, vitamin D (rough values per serving)

const CUP = 250
const litres = (cups) => Math.round((cups * CUP) / 10) / 100 // water is stored in 250 ml cups and shown in litres
const WHEN = [
  ['b', 'With breakfast'],
  ['l', 'With lunch'],
  ['d', 'With dinner'],
  ['n', 'Before bed'],
]
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()
export {
  nid,
  pad,
  iso,
  parse,
  addDays,
  diff,
  MON,
  WD,
  wdIdx,
  nice,
  niceY,
  num,
  plural,
  PALETTE,
  REST,
  ex,
  day,
  copyDay,
  blankEx,
  PRESETS,
  COVERS,
  ART,
  HUES,
  STEPS,
  hm,
  MOVES,
  EFFORT,
  big,
  r1,
  sign,
  LB,
  TYPED,
  me,
  THEMES,
  NEUTRALS,
  lookGet,
  lookPick,
  themeNow,
  lookSys,
  isDark,
  hexIn,
  hexOut,
  blend,
  shade,
  themeVars,
  lookKey,
  look,
  lookWords,
  capital,
  linear,
  WU,
  wt,
  wtText,
  wtDiff,
  wIn,
  wOut,
  goalText,
  GYM,
  READ,
  KINDS,
  GROUPS,
  UNITS,
  unitName,
  MEALS,
  MACROS,
  MINERALS,
  AIMS,
  CUP,
  litres,
  WHEN,
  same,
}
