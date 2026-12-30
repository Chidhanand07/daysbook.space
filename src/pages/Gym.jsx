import { Go } from '../app/Go'
import bodyUrl from '../assets/body/body.json?url'
import {
  themeNow,
  isDark,
  THEMES,
  linear,
  hexIn,
  lookKey,
  nid,
  plural,
  nice,
  num,
  wtText,
  WU,
  wOut,
  r1,
  wIn,
  copyDay,
  wtDiff,
  niceY,
  WD,
  addDays,
  sign,
  PRESETS,
  diff,
  wdIdx,
  blankEx,
  day,
  lookWords,
  capital,
  parse,
  iso,
  MOVES,
  EFFORT,
  goalText,
  big,
} from '../design/core'
import { Shared } from '../design/Shared'
import { Styles } from '../design/Styles'
import styles from './Gym.css?inline'
import late from './Gym.late.css?inline'

const MUSCLES = [
  ['chest', 'Chest', 1, 0],
  ['shoulders', 'Shoulders', 2, 0],
  ['rear', 'Rear shoulders', 3, 1],
  ['biceps', 'Biceps', 4, 0],
  ['triceps', 'Triceps', 5, 1],
  ['forearms', 'Forearms', 6, 0],
  ['abs', 'Abs', 7, 0],
  ['obliques', 'Side abs', 8, 0],
  ['traps', 'Traps', 9, 1],
  ['upback', 'Upper back', 10, 1],
  ['lats', 'Lats', 11, 1],
  ['lowback', 'Lower back', 12, 1],
  ['glutes', 'Glutes', 13, 1],
  ['quads', 'Quads', 14, 0],
  ['hams', 'Hamstrings', 15, 1],
  ['calves', 'Calves', 16, 1],
]
// first match wins: words in the exercise name | main muscles | muscles that help
const HITS = `romanian|rdl|stiff.?leg|good morning;hams glutes;lowback
deadlift;glutes hams lowback;traps quads forearms
leg curl|hamstring|nordic;hams;calves
calf|calves;calves;
leg ext;quads;
split squat|lunge|step.?up|pistol;quads glutes;hams
hip thrust|glute|bridge|abduct;glutes;hams
leg press|squat;quads glutes;hams
back ext|hyperext|superman;lowback;glutes hams
swing;glutes hams;lowback shoulders
twist|oblique|side bend|side plank|wood.?chop;obliques;abs
leg raise|knee raise|crunch|sit.?up|plank|\\babs?\\b|hollow|roll.?out;abs;obliques
face pull|rear|reverse fly;rear upback;traps
lateral raise|side raise|front raise|delt;shoulders;traps
upright row|shrug;traps;shoulders
close.?grip|\\bdips?\\b;triceps chest;shoulders
tricep|pushdown|push.?down|skull|kick.?back|extension;triceps;
overhead|shoulder|military|arnold|\\bohp\\b|landmine|handstand;shoulders;triceps
clean|snatch|thruster|burpee;quads glutes shoulders;traps triceps
wrist|farmer|carry|dead hang;forearms;traps
hammer|reverse curl;biceps forearms;
curl;biceps;forearms
pull.?up|chin.?up|pull.?down|pull.?over|\\blats?\\b;lats;biceps upback
\\brows?\\b|rowing;upback lats;biceps rear
fly|flye|pec|cross.?over;chest;shoulders
bench|chest|push.?up|press.?up|incline|decline|press;chest;triceps shoulders`
  .split('\n')
  .map((l) => {
    const [r, a, b] = l.split(';'),
      w = (x) => (x ? x.split(' ') : [])
    return [new RegExp(r, 'i'), w(a), w(b)]
  })
const CARDIOHITS = {
  Run: 'quads hams calves glutes',
  Walk: 'calves quads',
  Cycle: 'quads glutes calves',
  Row: 'upback lats quads',
  Elliptical: 'quads glutes',
  Stairs: 'glutes quads calves',
  Swim: 'lats shoulders upback',
  'Jump rope': 'calves',
  HIIT: 'quads abs',
}
const BODYCOL = {
  light: [
    [0.27, 0.25, 0.29],
    [0.075, 0.008, 0.06],
    [0.72, 0.19, 0.045],
  ],
  dark: [
    [0.075, 0.066, 0.085],
    [0.74, 0.27, 0.62],
    [0.8, 0.25, 0.06],
  ],
}
const FLATCOL = {
  light: [
    [200, 71, 229],
    [194, 25, 138],
    [205, 63, 78],
  ],
  dark: [
    [88, 222, 240],
    [78, 160, 160],
    [94, 212, 103],
  ],
}
const bodyCol = () => {
  const t = themeNow(),
    d = isDark() ? 'dark' : 'light'
  return t === THEMES[0] ? BODYCOL[d] : [BODYCOL[d][0], linear(t.c[d === 'dark' ? 1 : 0][0]), linear(t.c[d === 'dark' ? 1 : 0][1])]
}
const flatCol = () => {
  const d = isDark() ? 'dark' : 'light',
    c = themeNow().c[d === 'dark' ? 1 : 0].map(hexIn)
  return themeNow() === THEMES[0] ? FLATCOL[d] : [0, 1, 2].map((i) => [FLATCOL[d][i][0], c[0][i], c[1][i]])
}
let [DIM, GOLD, GREEN] = BODYCOL.light // matte skin at rest, a trained muscle, a planned muscle
const FLAT = {
  base: 'M111 6L117 6L125 8L129 12L132 18L134 25L134 31L137 36L136 43L132 48L130 56L131 64L134 73L137 75L152 80L172 85L177 89L181 93L183 100L186 118L188 130L195 149L205 169L209 181L210 189L216 201L218 208L221 223L219 238L218 240L214 233L214 225L211 226L210 224L211 215L209 212L204 208L199 209L197 208L198 204L205 200L205 198L205 196L200 190L193 182L182 169L178 160L176 152L171 142L167 137L162 123L159 123L157 125L151 142L151 151L149 156L149 164L154 182L155 213L158 226L162 233L164 240L167 255L167 278L164 303L164 312L167 328L172 348L175 367L174 424L177 442L180 450L179 454L175 455L160 455L158 454L157 452L157 447L160 443L162 426L160 411L150 375L147 364L145 353L144 332L139 320L121 266L119 255L119 239L118 238L115 238L113 238L112 240L112 255L109 269L92 320L87 332L86 353L84 364L73 403L69 423L71 440L74 447L74 452L73 454L71 455L56 455L53 454L51 452L51 449L54 442L57 424L56 367L59 348L64 328L67 312L67 303L64 278L64 255L67 240L69 233L73 226L76 213L77 182L82 164L82 156L80 151L80 142L74 125L72 123L69 123L64 137L60 142L55 152L53 160L49 169L38 182L31 190L26 196L26 198L26 200L33 204L34 208L32 209L27 208L22 212L20 215L21 224L20 226L17 225L17 233L14 240L13 240L12 238L10 227L13 208L15 201L21 189L22 181L26 169L36 149L43 130L45 118L48 100L49 95L53 90L59 85L79 80L94 75L98 71L100 64L101 56L99 48L95 43L94 35L97 31L98 21L100 14L105 9ZM341 6L347 6L355 8L359 12L362 18L364 25L364 31L367 36L366 43L362 48L360 56L361 64L364 73L367 75L382 80L402 85L407 89L411 93L413 100L416 118L418 130L425 149L435 169L439 181L440 189L446 201L448 208L451 223L449 238L448 240L444 233L444 225L441 226L440 224L441 215L439 212L434 208L429 209L427 208L428 204L435 200L435 198L435 196L430 190L423 182L412 169L408 160L406 152L401 142L397 137L392 123L389 123L387 125L381 142L381 151L379 156L379 164L384 182L385 213L388 226L392 233L394 240L397 255L397 278L394 303L394 312L397 328L402 348L405 367L404 424L407 442L410 450L409 454L405 455L390 455L388 454L387 452L387 447L390 443L392 426L390 411L380 375L377 364L375 353L374 332L369 320L351 266L349 255L349 239L348 238L345 238L343 238L342 240L342 255L339 269L322 320L317 332L316 353L314 364L303 403L299 423L301 440L304 447L304 452L303 454L301 455L286 455L283 454L281 452L281 449L284 442L287 424L286 367L289 348L294 328L297 312L297 303L294 278L294 255L297 240L299 233L303 226L306 213L307 182L312 164L312 156L310 151L310 142L304 125L302 123L299 123L294 137L290 142L285 152L283 160L279 169L268 182L261 190L256 196L256 198L256 200L263 204L264 208L262 209L257 208L252 212L250 215L251 224L250 226L247 225L247 233L244 240L243 240L242 238L240 227L243 208L245 201L251 189L252 181L256 169L266 149L273 130L275 118L278 100L279 95L283 90L289 85L309 80L324 75L328 71L330 64L331 56L329 48L325 43L324 35L327 31L328 21L330 14L335 9Z',
  r: {
    1: 'M104 94L108 94L111 95L112 98L112 103L115 107L119 103L119 98L120 95L126 93L141 97L148 99L154 104L160 110L163 115L163 119L162 121L159 122L154 128L146 134L129 136L123 137L120 136L118 133L118 126L116 124L114 124L113 126L112 134L109 136L104 136L85 134L77 128L72 122L68 120L67 116L71 110L80 101L90 97Z',
    2: 'M60 84L64 85L61 88L61 89L72 88L76 89L81 90L83 93L83 95L80 97L72 99L66 102L63 104L61 109L58 112L53 118L47 126L44 126L44 125L48 100L49 95L54 89ZM167 84L172 85L177 89L181 93L183 100L187 126L186 127L184 126L175 115L170 110L168 104L165 101L159 99L151 98L148 95L148 93L149 92L155 89L159 88L170 88ZM290 84L293 84L295 85L283 93L278 103L278 107L277 106L278 100L281 92L284 89ZM396 85L398 84L402 85L408 90L411 93L413 100L414 107L411 98L408 93Z',
    3: 'M292 89L298 89L306 90L308 93L308 96L307 98L304 99L296 100L290 101L287 106L277 115L276 113L279 103L281 96L284 94L287 91ZM387 90L393 89L400 90L404 91L407 94L410 96L412 103L415 115L413 115L412 112L401 101L395 100L387 99L384 98L383 93Z',
    4: 'M59 112L60 111L62 112L63 113L62 116L59 129L54 145L43 158L41 158L40 155L41 149L42 146L39 148L38 143L43 128L45 127L45 131L45 132L46 132L52 119ZM169 112L170 111L172 112L178 118L186 134L187 133L186 127L187 127L188 128L193 143L192 148L190 147L189 146L189 148L191 155L190 158L188 158L177 145L172 129L169 116L168 113Z',
    5: 'M284 108L285 109L286 112L284 117L285 122L287 122L294 111L297 109L300 109L302 112L299 122L294 134L283 146L278 151L276 151L273 146L273 130L275 123L277 116ZM407 108L412 112L415 119L418 130L418 146L415 151L413 151L408 146L398 134L393 127L389 114L389 112L391 109L394 109L397 111L404 122L406 122L407 117L405 112Z',
    6: 'M37 146L38 147L40 151L40 158L39 166L47 159L52 156L53 156L54 158L52 164L45 175L33 185L29 189L28 189L27 184L26 181L26 177L22 186L21 184L23 178L27 164ZM193 146L195 147L204 164L208 178L210 184L209 186L205 179L203 189L197 184L187 175L182 169L178 162L177 158L178 156L179 156L184 159L192 166L191 158L191 151ZM266 148L265 154L266 157L266 159L257 175L252 185L251 187L251 185L252 181L256 169ZM425 148L433 162L435 169L439 181L440 185L440 187L439 186L434 175L425 159L425 157L426 154ZM283 157L283 160L282 164L279 169L274 175L281 164ZM407 157L410 164L417 175L412 169L409 164L408 160ZM270 163L271 164L272 167L269 175L259 188L255 192L253 191L253 188L259 174L267 164ZM420 163L422 163L424 164L432 174L438 188L438 191L437 192L435 191L432 188L422 175L419 167Z',
    7: 'M101 139L108 139L116 142L120 139L128 139L130 140L132 142L132 146L130 149L127 151L131 153L132 157L132 160L128 165L132 171L133 174L132 177L129 179L119 179L116 177L112 179L109 179L102 179L99 177L98 174L99 171L102 166L106 167L111 166L115 169L120 167L125 167L126 166L121 165L116 162L114 162L113 164L109 165L104 164L101 162L99 159L99 157L100 153L104 151L101 150L99 146L99 142ZM116 148L115 148L108 152L113 153L115 155L118 153L123 152ZM104 182L107 181L110 182L112 184L113 187L114 192L114 217L115 223L115 225L113 227L110 227L106 221L102 205L101 187L102 183ZM122 182L126 181L129 183L130 187L130 202L126 218L122 226L120 227L118 227L116 225L116 223L117 217L117 192L119 184Z',
    8: 'M78 137L87 146L87 147L83 147L83 148L85 154L84 158L85 162L84 175L85 190L86 197L86 201L83 205L80 206L79 204L76 197L77 182L79 175L81 167L82 157L80 148L81 146L78 140ZM152 137L153 140L151 144L151 151L149 155L149 164L153 178L155 197L152 204L150 206L148 205L146 202L145 199L145 196L147 188L147 175L146 164L147 158L146 154L149 146L145 147L144 146ZM310 145L319 175L320 180L318 186L310 199L309 202L307 202L306 196L308 178L312 164L312 156L310 148ZM380 145L381 148L379 156L379 164L383 178L385 196L384 202L382 202L381 199L373 186L371 180L372 175Z',
    9: 'M336 62L340 61L342 63L342 72L339 83L343 86L345 89L344 94L337 99L342 107L345 115L345 139L344 142L341 142L338 140L336 132L332 119L330 114L331 111L329 106L326 104L320 100L310 99L308 97L308 93L306 90L309 86L330 75ZM350 62L351 61L355 62L361 75L382 86L385 90L383 93L383 97L381 99L371 100L363 105L360 110L361 114L357 125L354 137L351 142L348 142L346 139L346 115L349 107L354 100L354 98L347 94L346 90L348 86L352 83L349 72L349 64Z',
    10: 'M312 102L320 102L326 104L329 106L331 111L331 113L329 116L331 122L328 126L326 128L324 129L316 127L310 126L307 123L304 119L301 121L300 121L302 112L300 108L300 105L304 103ZM376 102L387 103L390 105L391 107L389 112L390 121L387 119L383 124L381 126L378 126L369 128L365 128L361 124L360 122L362 117L360 111L363 105L367 103Z',
    11: 'M307 124L310 126L319 128L330 139L333 149L334 155L334 162L333 167L333 171L332 179L330 186L327 186L323 182L319 174L309 137ZM384 124L382 137L372 174L368 182L364 186L361 186L359 180L358 171L358 167L357 162L357 155L358 149L361 139L372 128L381 126Z',
    12: 'M338 144L341 145L343 147L344 160L343 171L344 179L343 182L343 185L342 199L340 203L334 201L332 198L331 188L333 171L333 167L334 162L334 153L336 146ZM352 144L353 144L354 145L356 149L357 162L358 167L358 171L360 185L359 198L352 203L351 203L350 201L348 185L348 182L347 176L348 171L347 167L348 149L349 147Z',
    13: 'M325 190L331 191L332 193L333 199L339 203L341 217L340 228L334 235L327 242L320 245L316 246L314 246L307 237L308 230L307 224L308 220L308 211L310 203L313 198L320 192ZM362 190L366 191L371 192L377 197L381 201L382 206L383 211L383 220L384 224L383 230L385 236L383 239L377 246L374 246L364 242L361 239L357 235L351 228L350 217L351 205L353 203L358 200L359 192Z',
    14: 'M78 222L80 222L82 225L84 234L88 251L88 283L90 284L92 282L97 266L99 265L101 266L102 270L101 284L97 306L92 316L87 322L84 325L81 324L80 322L81 316L80 315L76 315L74 318L72 319L70 319L69 315L64 278L64 255L67 240L69 233L71 231L72 232L70 239L70 242L69 245L69 252L70 253L71 252L75 226ZM152 222L154 222L156 226L161 253L162 252L162 245L161 242L161 239L159 232L160 231L162 233L164 240L167 255L167 278L162 315L161 319L159 319L157 318L155 315L151 315L150 316L150 322L148 325L145 323L141 319L136 310L132 294L130 284L129 270L130 266L132 265L134 266L139 282L141 284L143 283L143 251L147 234L149 225ZM301 231L302 234L300 241L299 248L300 265L298 307L298 309L297 307L294 278L294 255L297 240L299 233ZM390 231L391 231L392 233L394 240L397 255L397 278L394 307L394 309L393 308L391 265L392 248L391 241L389 234Z',
    15: 'M307 239L315 246L325 243L327 243L327 259L328 271L320 322L318 325L316 325L313 315L310 303L301 320L297 324L296 324L295 323L298 308L299 296L300 268L306 242ZM383 239L385 242L391 268L392 296L393 308L396 323L395 324L394 324L390 320L381 303L379 315L375 325L373 325L371 322L363 271L364 259L364 243L366 243L376 246Z',
    16: 'M85 338L86 353L84 364L83 369L82 368L83 361L82 348L83 345ZM145 338L148 345L149 348L148 361L149 367L148 369L147 364L145 353ZM298 324L300 325L301 329L300 343L298 356L297 371L299 373L301 372L304 373L304 372L307 355L307 347L310 330L313 325L315 325L317 326L315 361L311 373L304 384L298 416L297 418L294 418L292 417L293 407L294 402L295 378L294 377L293 378L291 375L289 374L289 370L290 360L288 359L288 357L293 335ZM391 324L393 324L394 325L398 335L403 357L403 359L401 360L402 370L402 374L400 375L398 378L397 377L396 378L397 390L397 395L399 417L397 418L394 418L393 416L387 384L380 374L378 367L376 361L375 353L375 335L374 328L374 326L377 325L379 325L380 327L384 347L384 355L387 372L387 373L390 372L392 373L394 371L393 356L391 343L390 331L390 327Z',
  },
}
export default class Gym extends Shared {
  static stores = { main: null, body: 'bodyOwn' }
  constructor(props) {
    super(props)
    const v = this.common(this.fromStore())
    this.state = {
      ...v,
      draft: null,
      error: '',
      confirmDelete: false,
      adding: false,
      logging: false,
      swapOpen: false,
      cal: null,
      menu: false,
      wkAt: null,
      cf: null,
      cErr: '',
      t: { name: '', kg: '' },
      bwDate: v.today,
      bwKg: '',
      bwCm: v.wk.cm,
      bodyFocus: null,
      bodyWeek: false,
      bodyBack: 0,
      bodyAll: false,
      body3d: false,
      bodyAsk: '',
      saveNote: '',
    }
    const p = this.plan()
    if (p && (v.today < p.start || v.today > this.end(p))) this.state.sel = p.start
  }
  mounted() {
    this._away = (e) => {
      if ((this.state.cal || this.state.menu) && !(e.target.closest && e.target.closest('.dfield'))) this.setState({ cal: null, menu: false })
    }
    document.addEventListener('mousedown', this._away)
    this.updated()
  }
  unmounted() {
    this.dropBody()
    document.removeEventListener('mousedown', this._away)
  }
  updated() {
    const view = this.state.sel + this.state.bodyWeek
    if (this._seenDay && this._seenDay !== this.state.sel && this.state.bodyFocus) {
      this._seenDay = this.state.sel
      this.setState({ bodyFocus: null, bodyAsk: '' })
      return
    }
    this._seenDay = this.state.sel
    if (this._b && view !== this._view) {
      this._view = view
      if (this._side !== this.state.bodyBack) this.turn(this._side)
    }
    const el = document.getElementById('body3d')
    if (el !== this._bodyEl) {
      this.dropBody()
      this._bodyEl = el
      if (el) this.makeBody(el)
    }
    const tone = lookKey
    if (this._b && this._b.tone !== tone) {
      this._b.tone = tone
      this._b.paint()
    }
    const key = JSON.stringify(this._lev)
    if (this._b && this._b.key !== key) {
      this._b.key = key
      this._b.light(this._lev)
    }
  }
  editCardio(c) {
    const f = this.state.cf
    this.setState({ cErr: '', cf: f && f.id === c.id ? null : { ...c, name: c.type === 'Other' ? c.name : '', kcal: c.kcal ?? '', repeat: false } })
  }
  // workouts kept to use again on any day
  saveDay() {
    const s = this.state,
      d = this.dayFor(this.plan(), s.sel)
    const old = s.workouts.find((w) => w.name.toLowerCase() === d.name.toLowerCase()),
      kept = { id: old ? old.id : nid(), name: d.name, exercises: d.exercises.map((e) => ({ ...e })), date: s.today }
    this.setState({
      workouts: old ? s.workouts.map((w) => (w.id === old.id ? kept : w)) : s.workouts.concat([kept]),
      saveNote: d.name + (old ? ' updated in' : ' added to') + ' your saved workouts.',
    })
  }
  savedVals() {
    const s = this.state,
      p = this.plan(),
      d = p && this.dayFor(p, s.sel)
    return {
      saveNote: s.saveNote,
      canSaveDay: !!d && d.exercises.length > 0,
      saveDay: () => this.saveDay(),
      hasSaved: s.workouts.length > 0,
      saved: s.workouts.map((w) => ({
        id: w.id,
        name: w.name,
        about: plural(w.exercises.length, 'exercise') + ', saved ' + nice(w.date),
        use: () => {
          this.setRec({ custom: { id: nid(), name: w.name, exercises: w.exercises.map((e) => ({ ...e, id: nid() })) } })
          this.setState({ swapOpen: false, open: null, saveNote: '' })
        },
        dropAria: 'Delete saved workout ' + w.name,
        drop: () => this.setState((q) => ({ workouts: q.workouts.filter((x) => x.id !== w.id) })),
      })),
    }
  }

  cardioVals(date) {
    const list = this.state.cardio[date] || [],
      patch = (id, p) => this.setCardio(date, (l) => l.map((x) => (x.id === id ? { ...x, ...p } : x)))
    return {
      hasCardio: list.length > 0,
      noCardio: !list.length,
      cardio: list.map((c) => ({
        name: c.name,
        done: c.done,
        sub: [c.min + ' min', num(c.km) && c.km + ' km', c.effort.toLowerCase()].filter(Boolean).join(', '),
        tickCls: c.done ? 'tick on' : 'tick',
        lit: this.isLit('cardio', c),
        show: () => this.focusOn('cardio', c.id, true),
        nameCls: (c.done ? 'exname done' : 'exname') + (this.isLit('cardio', c) ? ' lit' : ''),
        tickAria: 'Mark ' + c.name + ' done',
        kcalAria: c.name + ' calories',
        editAria: 'Edit ' + c.name,
        toggle: () => patch(c.id, { done: !c.done }),
        kcal: c.kcal ?? String(this.estimate(c, date)),
        onKcal: (e) => patch(c.id, { kcal: e.target.value }),
        edit: () => (this.editCardio ? this.editCardio(c) : patch(c.id, { done: !c.done })),
      })),
    }
  }

  workoutVals(hist) {
    const s = this.state,
      p = this.plan()
    if (!p) return { rows: [], hasRows: false }
    const date = s.sel,
      d = this.dayFor(p, date),
      r = this.rec(p, date),
      doneMap = r.done || {},
      kgMap = r.kg || {},
      slot = p.cycle[this.slotIdx(p, date)]
    const n = d.exercises.length,
      k = d.exercises.filter((e) => doneMap[e.id]).length
    return {
      dayName: n ? d.name : 'Rest day',
      dayCount: !n ? '' : k === n ? 'Workout done' : k + ' of ' + n + ' done',
      dayPct: n ? (k / n) * 100 + '%' : '0%',
      hasRows: n > 0,
      dayRest: !n,
      showScope: !r.custom && slot.exercises.length > 0,
      isCustom: !!r.custom,
      scopeAll: s.scope === 'all',
      scopeLabel: 'Change every ' + slot.name + ' day, not just this one',
      toggleScope: () => this.setState({ scope: s.scope === 'all' ? 'day' : 'all' }),
      rows: d.exercises.map((e) => {
        const done = !!doneMap[e.id],
          open = s.open === e.id,
          tr = s.tracked.includes(e.name),
          kg = kgMap[e.id] ?? e.kg
        const prev = Object.keys(hist[e.name] || {})
            .filter((x) => x < date)
            .sort()
            .pop(),
          last = prev ? wtText(hist[e.name][prev]) : ''
        const gap = WU() === 'lb' ? 5 : 2.5,
          setKg = (v) => this.setRec((q) => ({ kg: { ...q.kg, [e.id]: v } }))
        const bump = (by) =>
          this.setRec((q) => ({ kg: { ...q.kg, [e.id]: wOut(String(Math.max(0, r1((num(wIn((q.kg || {})[e.id] ?? e.kg)) || 0) + by)) || '')) } }))
        return {
          name: e.name,
          sub: e.sets + (e.sets === '1' ? ' set of ' : ' sets of ') + e.reps,
          last: last || '–',
          lastInline: last ? 'Last ' + last : '',
          done,
          tickCls: done ? 'tick on' : 'tick',
          lit: this.isLit('ex', e),
          show: () => this.focusOn('ex', e.id, true),
          nameCls: (done ? 'exname done' : 'exname') + (this.isLit('ex', e) ? ' lit' : ''),
          tickAria: 'Mark ' + e.name + ' done',
          toggle: () =>
            this.setRec((q) => ({
              snap: r.custom ? null : copyDay(d),
              done: { ...q.done, [e.id]: !(q.done || {})[e.id] },
              kg: { ...q.kg, [e.id]: (q.kg || {})[e.id] ?? e.kg },
            })),
          kg: wIn(kg),
          kgAria: e.name + ' weight in ' + WU(),
          onKg: (v) => setKg(wOut(v.target.value)),
          less: () => bump(-gap),
          more: () => bump(gap),
          lessAria: e.name + ', ' + gap + ' ' + WU() + ' less',
          moreKgAria: e.name + ', ' + gap + ' ' + WU() + ' more',
          editAria: 'Edit ' + e.name,
          isOpen: open,
          open: () => this.setState({ open: open ? null : e.id, addOpen: false, scope: 'day' }),
          fields: [
            ['Exercise', 'name'],
            ['Sets', 'sets'],
            ['Reps', 'reps'],
            ['Warm-up sets', 'warm'],
            ['RPE', 'rpe'],
            ['Rest', 'rest'],
          ].map(([label, f]) => ({ label, value: e[f], set: (v) => this.setEx(e.id, f, v.target.value) })),
          note: e.note,
          onNote: (v) => this.setEx(e.id, 'note', v.target.value),
          trackLabel: tr ? 'Stop tracking' : 'Track this lift',
          track: () => this.setState({ tracked: tr ? s.tracked.filter((x) => x !== e.name) : s.tracked.concat([e.name]) }),
          remove: () => {
            this.changeDay((q) => ({ ...q, exercises: q.exercises.filter((y) => y.id !== e.id) }))
            this.setState({ open: null })
          },
        }
      }),
    }
  }

  plan() {
    const s = this.state
    return s.plans.find((p) => p.id === s.active) || s.plans[0] || null
  }

  pageVals() {
    const s = this.state,
      editing = !!s.draft,
      p = this.plan(),
      hist = this.history(),
      base = s.bw[0],
      last = s.bw[s.bw.length - 1],
      b = this.bmi(last),
      byWeek = {}
    s.bw.forEach((x) => {
      byWeek[this.monday(x.date)] = x
    })
    const keys = Object.keys(byWeek).sort(),
      thisWeek = this.monday(s.today),
      setT = (k) => (e) => {
        const v = e.target.value
        this.setState((q) => ({ t: { ...q.t, [k]: v } }))
      },
      onT = (e) => {
        if (e.key === 'Enter') this.track(s.t.name, s.t.kg)
      }
    const free = this.planLifts().filter((x) => !s.tracked.includes(x)),
      delta = wtDiff(last.kg, base.kg)
    return {
      ...this.savedVals(),
      editing,
      notEditing: !editing,
      showPlan: !editing && !!p,
      showEmpty: !editing && !p,
      menuOpen: s.menu,
      menuAria: 'Workout plan, ' + (p ? p.name : ''),
      toggleMenu: () => this.setState({ menu: !s.menu }),
      menuKey: (e) => {
        if (e.key === 'Escape') this.setState({ menu: false })
      },
      planTabs: s.plans.map((q) => ({
        name: q.name,
        on: !!p && q.id === p.id,
        mark: p && q.id === p.id ? '✓' : '',
        cls: 'pitem',
        dates: nice(q.start) + ' to ' + niceY(this.end(q)) + (s.today < q.start ? ', upcoming' : s.today > this.end(q) ? ', finished' : ', now'),
        pick: () => {
          this.pickPlan(q)
          this.setState({ menu: false })
        },
      })),
      newPlan: () => {
        this.openEditor(null)
        this.setState({ menu: false })
      },
      weekdays: WD.map((l) => ({ l })),
      ...this.sharedVals(),
      ...this.editorVals(),
      ...this.calVals(
        s.draft && s.draft.start,
        s.draft && s.draft.start && parseInt(s.draft.days, 10) >= 1 ? addDays(s.draft.start, parseInt(s.draft.days, 10) - 1) : '',
      ),
      ...this.workoutVals(hist),
      ...this.calendarVals(),
      ...this.cardioVals(s.sel),
      ...this.cardioForm(),
      ...this.burnVals(),
      ...this.bodyVals(),
      body3dVis: s.body3d ? 'visible' : 'hidden',
      adding: s.adding,
      addLabel: s.adding ? 'Close' : '+ Add lift',
      toggleAdd: () => this.setState({ adding: !s.adding }),
      tName: s.t.name,
      onTName: setT('name'),
      tKg: s.t.kg,
      onTKg: setT('kg'),
      onTKey: onT,
      addTracked: () => this.track(s.t.name, s.t.kg),
      hasSuggest: free.length > 0,
      suggest: free.map((name) => ({ name, pick: () => this.track(name, '') })),
      noTracked: !s.tracked.length,
      tracked: s.tracked.map((name) => {
        const h = Object.keys(hist[name] || {})
            .sort()
            .map((k) => hist[name][k]),
          c = h.length ? wtDiff(h[h.length - 1], h[0]) : 0
        return {
          name,
          last: h.length ? wtText(h[h.length - 1]) : '–',
          pts: this.line(h, 120, 36),
          aria: 'Stop tracking ' + name,
          sub: h.length
            ? plural(h.length, 'session') + (c ? ', ' + (c > 0 ? 'up ' : 'down ') + Math.abs(c) + ' ' + WU() : '')
            : 'Tick it off in a workout to start',
          remove: () => this.setState({ tracked: s.tracked.filter((x) => x !== name) }),
        }
      }),
      logging: s.logging,
      logLabel: s.logging ? 'Close' : '+ Log weight',
      toggleLog: () => this.setState({ logging: !s.logging }),
      todayIso: s.today,
      bwDate: s.bwDate,
      onBwDate: (e) => this.setState({ bwDate: e.target.value }),
      bwKg: s.bwKg,
      onBwKg: (e) => this.setState({ bwKg: e.target.value }),
      bwCm: s.bwCm,
      onBwCm: (e) => this.setState({ bwCm: e.target.value }),
      onBwKey: (e) => {
        if (e.key === 'Enter') this.logBw()
      },
      logBw: () => this.logBw(),
      bwNow: wtText(last.kg),
      bwChange: (delta ? sign(delta, ' ' + WU()) : 'No change') + ' since ' + nice(base.date),
      bmiNow: 'BMI ' + b.toFixed(1),
      bmiNote: b < 18.5 ? 'Underweight' : b < 25 ? 'Healthy range' : b < 30 ? 'Overweight' : 'Obese',
      bwPts: this.line(
        s.bw.map((x) => x.kg),
        400,
        64,
      ),
      weeks: keys
        .map((k, i) => {
          const x = byWeek[k],
            c = i ? wtDiff(x.kg, byWeek[keys[i - 1]].kg) : null
          return {
            label: k === thisWeek ? 'This week' : 'Week of ' + nice(k),
            kg: wtText(x.kg),
            change: c === null ? 'Start' : c ? sign(c, ' ' + WU()) : 'Same',
            bmi: 'BMI ' + this.bmi(x).toFixed(1),
          }
        })
        .reverse()
        .slice(0, 6),
    }
  }

  openEditor(p) {
    const s = this.state
    const last = s.plans.reduce((m, q) => (this.end(q) > m ? this.end(q) : m), addDays(s.today, -1))
    this.setState({
      error: '',
      confirmDelete: false,
      draft: p
        ? { id: p.id, name: p.name, start: p.start, days: String(p.days), cycle: p.cycle.map(copyDay) }
        : { id: null, name: '', start: addDays(last, 1), days: '28', cycle: PRESETS.blank() },
    })
  }

  setDraft(patch) {
    this.setState((s) => ({ draft: { ...s.draft, ...patch }, error: '' }))
  }

  setSlot(i, fn) {
    this.setDraft({ cycle: this.state.draft.cycle.map((d, j) => (j === i ? fn(d) : d)) })
  }

  moveSlot(i, by) {
    const c = this.state.draft.cycle.slice(),
      j = i + by
    if (j < 0 || j >= c.length) return
    ;[c[i], c[j]] = [c[j], c[i]]
    this.setDraft({ cycle: c })
  }

  savePlan() {
    const d = this.state.draft,
      days = parseInt(d.days, 10)
    const cycle = d.cycle.map((x) => ({ ...x, name: x.name.trim() || 'Workout', exercises: x.exercises.filter((e) => e.name.trim()) }))
    let error = ''
    if (!d.name.trim()) error = 'Give the plan a name.'
    else if (!d.start) error = 'Pick a start date.'
    else if (!(days >= 1 && days <= 366)) error = 'Choose a length from 1 to 366 days.'
    else if (!cycle.some((x) => x.exercises.length)) error = 'Add at least one exercise.'
    if (error) {
      this.setState({ error })
      return
    }
    const p = { id: d.id || nid(), name: d.name.trim(), start: d.start, days, cycle }
    const s = this.state,
      end = this.end(p),
      k = p.id + '|' + s.today
    if (s.data[k]) this.setState({ data: { ...s.data, [k]: { ...s.data[k], snap: null } } })
    this.setState({
      plans: d.id ? s.plans.map((q) => (q.id === d.id ? p : q)) : s.plans.concat([p]),
      active: p.id,
      wkAt: null,
      draft: null,
      open: null,
      scope: 'day',
      error: '',
      sel: s.today >= p.start && s.today <= end ? s.today : p.start,
    })
  }

  deletePlan() {
    if (!this.state.confirmDelete) {
      this.setState({ confirmDelete: true })
      return
    }
    const plans = this.state.plans.filter((q) => q.id !== this.state.draft.id)
    this.setState({ plans, draft: null, confirmDelete: false })
    if (plans[0]) this.pickPlan(plans[0])
  }

  planLifts() {
    const p = this.plan(),
      out = []
    if (p)
      p.cycle.forEach((d) =>
        d.exercises.forEach((e) => {
          if (!out.includes(e.name)) out.push(e.name)
        }),
      )
    return out
  }

  track(raw, kgRaw) {
    const typed = raw.trim(),
      s = this.state
    if (!typed) return
    const name = s.tracked.concat(this.planLifts()).find((x) => x.toLowerCase() === typed.toLowerCase()) || typed
    const kg = num(wOut(kgRaw))
    this.setState({
      tracked: s.tracked.includes(name) ? s.tracked : s.tracked.concat([name]),
      t: { name: '', kg: '' },
      manual: kg ? { ...s.manual, [name]: { ...(s.manual[name] || {}), [s.today]: kg } } : s.manual,
    })
  }

  editorVals() {
    const s = this.state,
      d = s.draft
    if (!d) return { dCycle: [], lengths: [], presets: [], dError: '' }
    const days = parseInt(d.days, 10),
      ok = days >= 1 && !!d.start
    const col = this.colours(d.cycle),
      n = d.cycle.length
    return {
      editorTitle: d.id ? 'Edit plan' : 'New workout plan',
      dName: d.name,
      onDName: (e) => this.setDraft({ name: e.target.value }),
      dStart: d.start,
      onDStart: (e) => this.setDraft({ start: e.target.value }),
      dEnd: ok ? addDays(d.start, days - 1) : '',
      onDEnd: (e) => {
        if (e.target.value && d.start) this.setDraft({ weeks: null, days: String(Math.max(1, diff(d.start, e.target.value) + 1)) })
      },
      dDays: d.days,
      onDDays: (e) => this.setDraft({ weeks: null, days: e.target.value }),
      dWeeks: d.weeks ?? (days % 7 === 0 ? String(days / 7) : ''),
      onDWeeks: (e) => {
        const v = e.target.value,
          w = parseInt(v, 10)
        this.setDraft({ weeks: v, days: w >= 1 ? String(w * 7) : '' })
      },
      lengths: [
        ['1 week', 7],
        ['4 weeks', 28],
        ['8 weeks', 56],
        ['12 weeks', 84],
      ].map(([label, v]) => ({ label, cls: days === v ? 'chip on' : 'chip', pick: () => this.setDraft({ weeks: null, days: String(v) }) })),
      presets: [
        ['Push pull legs, 6 days', 'ppl'],
        ['3 day split', 'split3'],
        ['Full body', 'full'],
        ['Blank', 'blank'],
      ].map(([label, k]) => ({ label, pick: () => this.setDraft({ cycle: PRESETS[k]() }) })),
      cycleNote:
        (n === 1 ? 'This workout repeats every day' : n === 7 ? 'This week repeats' : 'These ' + n + ' days repeat in order') +
        (ok ? ' until ' + niceY(addDays(d.start, days - 1)) + '.' : ' until the end date.'),
      dCycle: d.cycle.map((c, i) => ({
        when: n === 7 && d.start ? WD[wdIdx(addDays(d.start, i))] : 'Day ' + (i + 1),
        color: col(c)[0],
        name: c.name,
        hasEx: c.exercises.length > 0,
        isRest: !c.exercises.length,
        onName: (e) => {
          const v = e.target.value
          this.setSlot(i, (x) => ({ ...x, name: v }))
        },
        up: () => this.moveSlot(i, -1),
        down: () => this.moveSlot(i, 1),
        remove: () => {
          if (n > 1) this.setDraft({ cycle: d.cycle.filter((_, j) => j !== i) })
        },
        addEx: () =>
          this.setSlot(i, (x) => ({ ...x, name: x.name === 'Rest' ? 'Workout ' + (i + 1) : x.name, exercises: x.exercises.concat([blankEx()]) })),
        exercises: c.exercises.map((x) => {
          const set = (k) => (e) => {
            const v = e.target.value
            this.setSlot(i, (q) => ({ ...q, exercises: q.exercises.map((y) => (y.id === x.id ? { ...y, [k]: v } : y)) }))
          }
          return {
            name: x.name,
            sets: x.sets,
            reps: x.reps,
            kg: wIn(x.kg),
            onName: set('name'),
            onSets: set('sets'),
            onReps: set('reps'),
            onKg: (e) => set('kg')({ target: { value: wOut(e.target.value) } }),
            remove: () => this.setSlot(i, (q) => ({ ...q, exercises: q.exercises.filter((y) => y.id !== x.id) })),
          }
        }),
      })),
      addWorkoutDay: () => this.setDraft({ cycle: d.cycle.concat([day('Workout ' + (n + 1), [blankEx()])]) }),
      addRestDay: () => this.setDraft({ cycle: d.cycle.concat([day('Rest')]) }),
      savePlan: () => this.savePlan(),
      cancelEdit: () => this.setState({ draft: null, error: '' }),
      dError: s.error,
      canDelete: !!d.id,
      deletePlan: () => this.deletePlan(),
      deleteLabel: s.confirmDelete ? 'Click again to delete this plan' : 'Delete plan',
    }
  }

  hitsOf(name) {
    const own = this.state.bodyOwn[name]
    if (own) return { main: own, help: [], own: true }
    const h = HITS.find((x) => x[0].test(name))
    return h ? { main: h[1], help: h[2] } : null
  }

  worked() {
    const s = this.state,
      week = s.bodyWeek,
      mon = this.monday(s.sel),
      days = week ? WD.map((_, i) => addDays(mon, i)) : [s.sel],
      m = {},
      unknown = []
    MUSCLES.forEach(([k]) => {
      m[k] = { done: 0, todo: 0, help: 0, helpTodo: 0, min: 0 }
    })
    days.forEach((d) => {
      const p = this.plan() && d >= this.plan().start && d <= this.end(this.plan()) ? this.plan() : null
      if (p) {
        const r = this.rec(p, d).done || {}
        this.dayFor(p, d).exercises.forEach((e) => {
          const h = this.hitsOf(e.name),
            n = num(e.sets) || 1,
            done = !!r[e.id]
          if (!h) {
            if (e.name.trim() && !unknown.includes(e.name)) unknown.push(e.name)
            return
          }
          h.main.forEach((k) => {
            m[k][done ? 'done' : 'todo'] += n
          })
          h.help.forEach((k) => {
            m[k][done ? 'help' : 'helpTodo'] += n
          })
        })
      }
      ;(s.cardio[d] || []).forEach((c) =>
        (CARDIOHITS[c.type] || '')
          .split(' ')
          .filter(Boolean)
          .forEach((k) => {
            if (c.done) m[k].min += num(c.min) || 0
            else m[k].helpTodo += 1
          }),
      )
    })
    return { m, unknown }
  }

  // one exercise, cardio item or muscle at a time: { kind: 'ex' | 'cardio' | 'muscle', id }
  focusOn(kind, id, turnBody) {
    const f = this.state.bodyFocus,
      off = !id || (f && f.kind === kind && f.id === id)
    if (off) {
      this.setState({ bodyFocus: null, bodyAsk: '' })
      return
    }
    const x = this.focusHits({ kind, id })
    this.setState({ bodyFocus: { kind, id }, bodyAsk: x && x.unknown ? x.name : '' })
    if (turnBody && x && x.main.length) {
      const back = x.main.filter((k) => MUSCLES.find((q) => q[0] === k)[3]).length
      this.turn(back * 2 > x.main.length ? 1 : 0)
    }
  }

  focusHits(f) {
    if (!f) return null
    const s = this.state,
      p = this.plan(),
      list = p && s.sel >= p.start && s.sel <= this.end(p) ? this.dayFor(p, s.sel).exercises : []
    if (f.kind === 'muscle') {
      const q = MUSCLES.find((x) => x[0] === f.id)
      return q
        ? {
            name: q[1],
            main: [q[0]],
            help: [],
            by: list.filter((e) => {
              const h = this.hitsOf(e.name)
              return h && h.main.concat(h.help).includes(q[0])
            }),
          }
        : null
    }
    if (f.kind === 'cardio') {
      const c = (s.cardio[s.sel] || []).find((x) => x.id === f.id)
      return c
        ? { name: c.type === 'Other' && c.name ? c.name : c.type, main: (CARDIOHITS[c.type] || '').split(' ').filter(Boolean), help: [] }
        : null
    }
    const e = list.find((x) => x.id === f.id),
      h = e && this.hitsOf(e.name)
    return e ? { name: e.name, main: h ? h.main : [], help: h ? h.help : [], unknown: !h } : null
  }

  isLit(kind, x) {
    const f = this.state.bodyFocus
    if (!f) return false
    if (f.kind === kind) return f.id === x.id
    if (f.kind !== 'muscle') return false
    const h = kind === 'ex' ? this.hitsOf(x.name) : { main: (CARDIOHITS[x.type] || '').split(' '), help: [] }
    return !!h && h.main.concat(h.help).includes(f.id)
  }

  focusVals(rows) {
    const s = this.state,
      x = this.focusHits(s.bodyFocus),
      names = (l) => {
        const n = l.map((k, i) => {
          const v = MUSCLES.find((q) => q[0] === k)[1]
          return i ? v.toLowerCase() : v
        })
        return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0] || ''
      }
    if (!x) return { hasPick: false, pickName: '', pickText: '' }
    if (s.bodyFocus.kind === 'muscle') {
      const r = rows.find((q) => q.k === s.bodyFocus.id),
        by = x.by.map((e) => e.name).join(', ')
      return {
        hasPick: true,
        pickName: x.name,
        pickText: (r ? r.text : s.bodyWeek ? 'Not trained this week' : 'Not in this day’s workout') + (by ? '. Worked by ' + by : '') + '.',
      }
    }
    return {
      hasPick: true,
      pickName: x.name,
      pickText: !x.main.length
        ? x.unknown
          ? 'Choose the muscles it works below.'
          : 'No muscles set for this activity.'
        : 'Works ' + names(x.main).toLowerCase() + '.' + (x.help.length ? ' Also uses ' + names(x.help).toLowerCase() + ', shown lighter.' : ''),
    }
  }

  bodyVals() {
    const s = this.state,
      { m, unknown } = this.worked(),
      lev = {},
      rows = [],
      side = [0, 0]
    MUSCLES.forEach(([k, name, id, back]) => {
      const x = m[k],
        done = x.done || x.help || x.min
      lev[id] = x.done ? (s.bodyWeek ? 0.55 + 0.45 * Math.min(1, x.done / 10) : 1) : x.help || x.min ? 0.6 : x.todo ? -1 : x.helpTodo ? -0.6 : 0
      side[back] += (x.done + x.todo) * 2 + x.help + x.helpTodo
      if (x.done || x.todo || x.help || x.min)
        rows.push({
          k,
          name,
          back,
          sort: (x.done ? 3e4 : done ? 2e4 : x.todo ? 1e4 : 0) + x.done * 100 + x.todo * 10 + x.help,
          dot: x.done ? 'var(--acc)' : done ? 'var(--x94708d)' : 'var(--acc2)',
          lit: !!done,
          text:
            x.done || x.todo
              ? x.todo
                ? x.done + ' of ' + plural(x.done + x.todo, 'set')
                : plural(x.done, 'set')
              : x.help
                ? 'helped'
                : x.min + ' min cardio',
          color: done ? 'var(--x1c1420)' : 'var(--x554c5b)',
          pick: () => this.turn(back),
        })
    })
    const fx = this.focusHits(s.bodyFocus)
    if (fx)
      MUSCLES.forEach(([k, , id]) => {
        lev[id] = fx.main.includes(k) ? 1 : fx.help.includes(k) ? 0.4 : 0
      })
    rows.forEach((r) => {
      r.on = !!fx && fx.main.concat(fx.help).includes(r.k)
      r.cls = r.on ? 'mrow on' : 'mrow'
      r.pick = () => this.focusOn('muscle', r.k, true)
    })
    this._lev = lev
    this._side = side[1] > side[0] ? 1 : 0
    rows.sort((a, b) => b.sort - a.sort)
    const lit = rows.filter((r) => r.lit).map((r) => r.name),
      ask = s.bodyAsk && unknown.concat(Object.keys(s.bodyOwn)).includes(s.bodyAsk) ? s.bodyAsk : '',
      shown = s.bodyAll ? rows : rows.slice(0, 4)
    return {
      bodyTitle: 'Muscles',
      ...this.focusVals(rows),
      clearPick: () => this.focusOn('', ''),
      bodyNote: fx
        ? ''
        : (s.bodyWeek
            ? lookWords()[0] + ' is trained, stronger with more sets. ' + capital(lookWords()[1]) + ' is still planned.'
            : lookWords()[0] + ' is done, ' + lookWords()[1] + ' is still planned.') +
          (s.body3d ? ' Drag to turn.' : '') +
          ' Click an exercise or a muscle to see it alone.',
      bodyTabs: [
        ['Day', false],
        ['Week', true],
      ].map(([name, w]) => ({
        name,
        on: s.bodyWeek === w,
        cls: s.bodyWeek === w ? 'chip on' : 'chip',
        pick: () => this.setState({ bodyWeek: w, bodyFocus: null }),
      })),
      bodySides: [
        ['Front', 0],
        ['Back', 1],
      ].map(([name, b]) => ({ name, on: s.bodyBack === b, cls: s.bodyBack === b ? 'chip on' : 'chip', pick: () => this.turn(b) })),
      bodyRows: shown,
      bodyNone: !rows.length,
      bodyMore: rows.length > 4,
      bodyMoreLabel: s.bodyAll ? 'Show fewer' : 'Show all ' + rows.length,
      toggleBodyAll: () => this.setState({ bodyAll: !s.bodyAll }),
      bodyAria: lit.length ? 'Body with these muscles lit up: ' + lit.join(', ') : 'Body with no muscles trained yet',
      bodyFlat: !s.body3d,
      body3dShow: s.body3d ? 'block' : 'none',
      flatBase: FLAT.base,
      flat: MUSCLES.map(([k, name, id]) => ({
        k,
        name,
        pick: (e) => {
          e.stopPropagation()
          this.focusOn('muscle', k)
        },
        d: FLAT.r[id] || '',
        fill:
          'rgb(' +
          flatCol()
            .map(([a, g, e]) => Math.round(a + ((lev[id] < 0 ? e : g) - a) * Math.abs(lev[id])))
            .join() +
          ')',
      })),
      unknown: unknown.map((name) => ({ name, pick: () => this.setState({ bodyAsk: ask === name ? '' : name }) })),
      hasUnknown: unknown.length > 0 || !!ask,
      askOpen: !!ask,
      askName: ask,
      askList: MUSCLES.map(([k, name]) => {
        const own = s.bodyOwn[ask] || [],
          on = own.includes(k)
        return {
          name,
          on,
          cls: on ? 'chip on' : 'chip',
          pick: () => {
            const next = { ...s.bodyOwn, [ask]: on ? own.filter((x) => x !== k) : own.concat([k]) }
            if (!next[ask].length) delete next[ask]
            this.setState({ bodyOwn: next })
          },
        }
      }),
      askDone: () => this.setState({ bodyAsk: '' }),
    }
  }

  turn(back) {
    this.setState({ bodyBack: back })
    if (this._b) {
      const b = this._b
      b.goal = (back ? Math.PI : 0) + 0.32 + Math.round((b.rot - (back ? Math.PI : 0) - 0.32) / (2 * Math.PI)) * 2 * Math.PI
      b.wake()
    }
  }

  dropBody() {
    const b = this._b
    this._b = null
    if (b) b.end()
  }

  async makeBody(el) {
    const flat = () => {
      if (this.state.body3d) this.setState({ body3d: false })
    }
    try {
      if (!this._data)
        this._data = fetch(bodyUrl).then((r) => {
          if (!r.ok) throw new Error('body')
          return r.json()
        })
      const [d, THREE] = await Promise.all([this._data, import('three')])
      if (el !== document.getElementById('body3d')) return
      const un = (s, T) => {
        const b = atob(s),
          a = new Uint8Array(b.length)
        for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i)
        return new T(a.buffer)
      }
      const raw = un(d.pos, Int16Array),
        reg = un(d.reg, Uint8Array),
        ao = Float32Array.from(un(d.ao, Uint8Array), (v) => v / 255),
        idx = un(d.idx, Uint16Array),
        g = new THREE.BufferGeometry(),
        n = reg.length
      ;[DIM, GOLD, GREEN] = bodyCol()
      g.setAttribute(
        'position',
        new THREE.BufferAttribute(
          Float32Array.from(raw, (v) => v / d.scale),
          3,
        ),
      )
      g.setIndex(new THREE.BufferAttribute(idx, 1))
      g.computeVertexNormals()
      const col = new THREE.BufferAttribute(
        Float32Array.from({ length: n * 3 }, (_, i) => DIM[i % 3] * ao[Math.floor(i / 3)]),
        3,
      )
      g.setAttribute('ao', new THREE.BufferAttribute(ao, 1))
      const glow = new THREE.BufferAttribute(new Float32Array(n), 1)
      g.setAttribute('glow', glow)
      g.setAttribute('color', col)
      const r = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true })
      r.toneMapping = THREE.ACESFilmicToneMapping
      r.setPixelRatio(
        Math.min(2.5, (window.devicePixelRatio || 1) * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1)),
      )
      // a studio drawn as a high-range panorama: softboxes far brighter than white, used as the only light
      const W = 256,
        H = 128,
        sky = new Float32Array(W * H * 4),
        edge = (a, b) => Math.max(0, Math.min(1, (b - Math.abs(a)) / 0.02))
      const boxes = [
        [0.62, 0.68, 0.05, 0.2, 15],
        [0.93, 0.62, 0.03, 0.26, 10],
        [0.32, 0.6, 0.03, 0.28, 9],
        [0.12, 0.7, 0.06, 0.1, 5],
        [0.5, 0.96, 0.5, 0.03, 5],
      ]
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const u = x / W,
            v = y / H
          let L = 0.05 + 0.12 * v
          boxes.forEach(([cu, cv, du, dv, k]) => {
            const q = Math.abs(u - cu)
            L += k * edge(Math.min(q, 1 - q), du) * edge(v - cv, dv)
          })
          sky.set([L, L, L, 1], (y * W + x) * 4)
        }
      const tex = new THREE.DataTexture(sky, W, H, THREE.RGBAFormat, THREE.FloatType)
      tex.mapping = THREE.EquirectangularReflectionMapping
      tex.minFilter = tex.magFilter = THREE.LinearFilter
      tex.needsUpdate = true
      const pm = new THREE.PMREMGenerator(r),
        env = pm.fromEquirectangular(tex)
      tex.dispose()
      pm.dispose()
      const scene = new THREE.Scene(),
        mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 }),
        body = new THREE.Mesh(g, mat),
        cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20)
      // the creases between muscles catch less of the studio light
      mat.onBeforeCompile = (h) => {
        h.vertexShader = h.vertexShader
          .replace('#include <common>', '#include <common>\nattribute float ao; attribute float glow; varying float vAo; varying float vGlow;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo = ao; vGlow = glow;')
        h.fragmentShader = h.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vAo; varying float vGlow;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vGlow * 0.03;')
          .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectSpecular *= vAo * vAo;')
      }
      scene.environment = env.texture
      scene.add(body)
      const still = matchMedia('(prefers-reduced-motion: reduce)')
      let raf = 0,
        cur = new Float32Array(n * 2),
        from = new Float32Array(n * 2),
        to = from,
        share = new Float32Array(n),
        GAP = GOLD.map((v, j) => v - DIM[j]),
        GAPE = GREEN.map((v, j) => v - DIM[j]),
        t0 = 0,
        drag = null,
        vel = 0,
        scroll = 0
      for (let i = 0; i < idx.length; i++) share[idx[i]] += 3
      const face = (this.state.bodyBack ? Math.PI : 0) + 0.32,
        b = { key: '', rot: still.matches ? face : face - 1.4, goal: face }
      const place = () => {
        const q = el.getBoundingClientRect()
        scroll = still.matches ? 0 : Math.max(-0.9, Math.min(0.9, (innerHeight / 2 - q.top - q.height / 2) / innerHeight)) * -0.7
      }
      const size = () => {
        const w = el.clientWidth,
          h = el.clientHeight
        if (!w || !h) return
        r.setSize(w, h, false)
        cam.aspect = w / h
        cam.position.set(0, 0.02, Math.max(4.75, 4.75 * (0.5 / cam.aspect)))
        cam.updateProjectionMatrix()
        b.wake()
      }
      const frame = (now) => {
        raf = 0
        let more = false
        if (t0) {
          const k = still.matches ? 1 : Math.min(1, (now - t0) / 650),
            e = 1 - Math.pow(1 - k, 3)
          const c = col.array
          for (let i = 0, q = 0; i < n; i++, q += 3) {
            const k = i + n,
              v = (cur[i] = from[i] + (to[i] - from[i]) * e),
              w = (cur[k] = from[k] + (to[k] - from[k]) * e),
              o = ao[i]
            c[q] = (DIM[0] + GAP[0] * v + GAPE[0] * w) * o
            c[q + 1] = (DIM[1] + GAP[1] * v + GAPE[1] * w) * o
            c[q + 2] = (DIM[2] + GAP[2] * v + GAPE[2] * w) * o
            glow.array[i] = v + w
          }
          glow.needsUpdate = true
          col.needsUpdate = true
          if (k < 1) more = true
          else t0 = 0
        }
        if (!drag) {
          if (Math.abs(vel) > 0.0005) {
            b.goal += vel
            b.rot += vel
            vel *= 0.94
            more = true
          }
          const gap = b.goal - b.rot
          if (Math.abs(gap) > 0.001) {
            b.rot += still.matches ? gap : gap * 0.075
            more = true
          }
        }
        body.rotation.y = b.rot + scroll
        r.render(scene, cam)
        if (more) b.wake()
      }
      b.wake = () => {
        if (!raf) raf = requestAnimationFrame(frame)
      }
      const soften = (k) => {
        for (let p = 0; p < 4; p++) {
          const a = new Float32Array(n)
          for (let i = 0; i < idx.length; i += 3) {
            const x = idx[i],
              y = idx[i + 1],
              z = idx[i + 2],
              s = k[x] + k[y] + k[z]
            a[x] += s
            a[y] += s
            a[z] += s
          }
          for (let i = 0; i < n; i++) a[i] /= share[i]
          k = a
        }
        return k
      }
      b.paint = () => {
        ;[DIM, GOLD, GREEN] = bodyCol()
        GAP = GOLD.map((v, j) => v - DIM[j])
        GAPE = GREEN.map((v, j) => v - DIM[j])
        if (!t0) {
          from = cur.slice()
          t0 = performance.now()
        }
        b.wake()
      }
      b.light = (lev) => {
        from = cur.slice()
        to = new Float32Array(n * 2)
        to.set(soften(Float32Array.from(reg, (q) => Math.max(0, lev[q] || 0))))
        to.set(soften(Float32Array.from(reg, (q) => Math.max(0, -(lev[q] || 0)))), n)
        t0 = performance.now()
        b.wake()
      }
      const down = (e) => {
          drag = { x: e.clientX, y: e.clientY, at: b.rot }
          vel = 0
          el.setPointerCapture(e.pointerId)
          el.style.cursor = 'grabbing'
        },
        move = (e) => {
          if (!drag) return
          const next = drag.at + (e.clientX - drag.x) * 0.011
          vel = still.matches ? 0 : next - b.rot
          b.rot = b.goal = next
          b.wake()
        }
      const pick = (e) => {
        const q = el.getBoundingClientRect(),
          ray = new THREE.Raycaster()
        ray.setFromCamera(new THREE.Vector2(((e.clientX - q.left) / q.width) * 2 - 1, 1 - ((e.clientY - q.top) / q.height) * 2), cam)
        const hit = ray.intersectObject(body)[0],
          votes = hit ? [hit.face.a, hit.face.b, hit.face.c].map((i) => reg[i]).filter(Boolean) : []
        const m = MUSCLES.find((q) => q[2] === votes[0])
        this.focusOn('muscle', m ? m[0] : '')
      }
      const up = (e) => {
          if (!drag) return
          if (e.type === 'pointerup' && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) pick(e)
          drag = null
          el.style.cursor = 'grab'
          const back = Math.cos(b.rot) < 0 ? 1 : 0
          if (back !== this.state.bodyBack) this.setState({ bodyBack: back })
          b.wake()
        },
        onScroll = () => {
          place()
          b.wake()
        },
        lost = (e) => {
          e.preventDefault()
          this.dropBody()
          flat()
        }
      el.addEventListener('pointerdown', down)
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerup', up)
      el.addEventListener('pointercancel', up)
      el.addEventListener('webglcontextlost', lost)
      window.addEventListener('scroll', onScroll, { passive: true })
      const ro = new ResizeObserver(size)
      ro.observe(el)
      b.end = () => {
        cancelAnimationFrame(raf)
        raf = 1
        ro.disconnect()
        window.removeEventListener('scroll', onScroll)
        el.removeEventListener('webglcontextlost', lost)
        g.dispose()
        mat.dispose()
        env.dispose()
        r.dispose()
      }
      this._b = b
      place()
      this.setState({ body3d: true })
    } catch (e) {
      this._data = null
      flat()
    }
  }

  openCal(field, date) {
    const same = this.state.cal && this.state.cal.field === field
    this.setState({ cal: same ? null : { field, month: (date || this.state.today).slice(0, 8) + '01' } })
  }

  pickDate(date) {
    const f = this.state.cal.field,
      d = this.state.draft
    if (f === 'start') this.setDraft({ start: date })
    if (f === 'end') this.setDraft({ weeks: null, days: String(diff(d.start, date) + 1) })
    if (f === 'bw') this.setState({ bwDate: date })
    this.setState({ cal: null })
  }

  calVals(start, end) {
    const s = this.state,
      c = s.cal,
      text = (v) => (v ? niceY(v) : 'Pick a date'),
      out = { calDays: [] }
    ;[
      ['start', start, 'Start date'],
      ['end', end, 'End date'],
      ['bw', s.bwDate, 'Date'],
    ].forEach(([k, v, label]) => {
      out[k + 'Text'] = text(v)
      out['aria_' + k] = label + ', ' + text(v)
      out['cal_' + k] = !!c && c.field === k
      out['open_' + k] = () => this.openCal(k, v)
    })
    if (!c) return out
    const value = { start, end, bw: s.bwDate }[c.field],
      min = c.field === 'end' ? start : '',
      max = c.field === 'bw' ? s.today : '',
      bad = (d) => (min && d < min) || (max && d > max)
    const m = parse(c.month),
      first = addDays(c.month, -wdIdx(c.month)),
      len = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(),
      cells = Math.ceil((wdIdx(c.month) + len) / 7) * 7
    const move = (by) => () => this.setState({ cal: { ...c, month: iso(new Date(m.getFullYear(), m.getMonth() + by, 1)) } }),
      range = c.field !== 'bw' && start && end
    return {
      ...out,
      calMonth: m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
      calPrev: move(-1),
      calNext: move(1),
      calKey: (e) => {
        if (e.key === 'Escape') this.setState({ cal: null })
      },
      calToday: () => (bad(s.today) ? this.setState({ cal: { ...c, month: s.today.slice(0, 8) + '01' } }) : this.pickDate(s.today)),
      calNote: range ? plural(diff(start, end) + 1, 'day') : '',
      calDays: Array.from({ length: cells }, (_, i) => {
        const d = addDays(first, i),
          on = d === value || (range && (d === start || d === end)),
          off = !!bad(d)
        return {
          n: parse(d).getDate(),
          on: d === value,
          off,
          aria: WD[wdIdx(d)] + ' ' + niceY(d),
          pick: () => this.pickDate(d),
          cls:
            'pd' +
            (on ? ' sel' : range && d > start && d < end ? ' in-range' : '') +
            (d.slice(0, 7) !== c.month.slice(0, 7) ? ' out' : '') +
            (d === s.today && !on ? ' now' : ''),
        }
      }),
    }
  }

  pickPlan(p) {
    const t = this.state.today
    this.setState({
      active: p.id,
      cf: null,
      wkAt: null,
      open: null,
      addOpen: false,
      swapOpen: false,
      scope: 'day',
      sel: t >= p.start && t <= this.end(p) ? t : p.start,
    })
  }

  logBw() {
    const s = this.state,
      date = s.bwDate,
      latest = s.bw[s.bw.length - 1]
    const kg = num(wOut(s.bwKg)) || (latest && latest.kg),
      cm = num(s.bwCm)
    if (!kg || !cm || !date || date > s.today) return
    this.setState({ bw: this.withBody({ date, kg, cm }), bwKg: '', logging: false })
  }

  blankCardio() {
    return { id: '', type: 'Run', name: '', min: '', km: '', effort: 'Medium', kcal: '', repeat: false, series: '' }
  }

  saveCardio() {
    const s = this.state,
      f = s.cf,
      p = this.plan(),
      name = f.type === 'Other' ? f.name.trim() : f.type
    if (!name) {
      this.setState({ cErr: 'Give the activity a name.' })
      return
    }
    if (!num(f.min)) {
      this.setState({ cErr: 'Enter how many minutes.' })
      return
    }
    const item = {
      type: f.type,
      name,
      min: String(num(f.min)),
      km: num(f.km) ? String(num(f.km)) : '',
      effort: f.effort,
      kcal: num(f.kcal) ? String(num(f.kcal)) : null,
    }
    const cardio = { ...s.cardio },
      put = (d, x) => {
        cardio[d] = (cardio[d] || []).concat([x])
      }
    if (f.id) cardio[s.sel] = cardio[s.sel].map((x) => (x.id === f.id ? { ...x, ...item } : x))
    else {
      const series = f.repeat ? nid() : ''
      for (let d = s.sel; d === s.sel || (f.repeat && p && d <= this.end(p)); d = addDays(d, 7))
        put(d, { ...item, id: nid(), series, done: d <= s.today })
    }
    this.setState({ cardio, cf: null, cErr: '' })
  }

  dropCardio(later) {
    const s = this.state,
      f = s.cf,
      cardio = {}
    Object.keys(s.cardio).forEach((d) => {
      cardio[d] = s.cardio[d].filter((x) => !(x.id === f.id || (later && f.series && x.series === f.series && d >= s.sel)))
    })
    this.setState({ cardio, cf: null })
  }

  cardioForm() {
    const s = this.state,
      f = s.cf || this.blankCardio(),
      p = this.plan(),
      set = (k) => (e) => {
        const v = e.target.value
        this.setState((q) => ({ cErr: '', cf: { ...q.cf, [k]: v } }))
      }
    const opts = (list, k) =>
      list.map(([name]) => ({
        name,
        on: f[k] === name,
        cls: f[k] === name ? 'chip on' : 'chip',
        pick: () => this.setState({ cf: { ...f, [k]: name }, cErr: '' }),
      }))
    const more = !f.id && p && s.sel >= p.start && addDays(s.sel, 7) <= this.end(p)
    return {
      cOpen: !!s.cf,
      cLabel: s.cf ? 'Close' : '+ Add cardio',
      toggleCardio: () => this.setState({ cf: s.cf ? null : this.blankCardio(), cErr: '' }),
      cardioDay: s.sel === s.today ? 'Today' : WD[wdIdx(s.sel)] + ' ' + nice(s.sel),
      cMoves: opts(MOVES, 'type'),
      cEfforts: opts(EFFORT, 'effort'),
      cOther: f.type === 'Other',
      cName: f.name,
      onCName: set('name'),
      cMin: f.min,
      onCMin: set('min'),
      cKm: f.km,
      onCKm: set('km'),
      cKcal: f.kcal,
      onCKcal: set('kcal'),
      cEst: num(f.min) ? 'About ' + this.estimate(f, s.sel) : 'Automatic',
      onCKey: (e) => {
        if (e.key === 'Enter') this.saveCardio()
      },
      cCanRepeat: !!more,
      cRepeat: f.repeat,
      onCRepeat: () => this.setState({ cf: { ...f, repeat: !f.repeat } }),
      cRepeatLabel: 'Repeat every ' + parse(s.sel).toLocaleDateString('en-GB', { weekday: 'long' }) + ' until the plan ends',
      cSave: f.id ? 'Save changes' : 'Add cardio',
      saveCardio: () => this.saveCardio(),
      cError: s.cErr,
      cEditing: !!f.id,
      removeCardio: () => this.dropCardio(false),
      cSeries: !!f.id && !!f.series && Object.keys(s.cardio).some((d) => d > s.sel && s.cardio[d].some((x) => x.series === f.series)),
      removeLater: () => this.dropCardio(true),
    }
  }

  burnVals() {
    const s = this.state,
      p = this.plan(),
      mon = this.monday(s.sel),
      days = WD.map((_, i) => addDays(mon, i)),
      b = days.map((d) => this.burned(d)),
      sum = (k) => b.reduce((a, x) => a + x[k], 0)
    const total = sum('lift') + sum('cardio'),
      goal = num(s.burnDay),
      one = this.burned(s.sel),
      day = one.lift + one.cardio,
      hit = goal ? b.filter((x) => x.lift + x.cardio >= goal).length : 0,
      top = Math.max(300, goal || 0, ...b.map((x) => x.lift + x.cardio)),
      week = mon === this.monday(s.today) ? 'this week' : 'week of ' + nice(mon)
    let done = 0,
      all = 0
    if (p)
      days.forEach((d) => {
        if (d < p.start || d > this.end(p)) return
        const x = this.dayFor(p, d)
        if (x.exercises.length) {
          all++
          if (this.isDone(x, this.rec(p, d))) done++
        }
      })
    return {
      burnGoalText: goalText(s.burnDay, 'kcal'),
      burnTotal: big(day) + ' kcal',
      burnPct: goal ? Math.min(100, (day / goal) * 100) + '%' : '0%',
      burnLine: goal ? (goal / top) * 100 + '%' : '0%',
      burnLineShow: goal ? 'block' : 'none',
      burnWeek: big(total) + ' kcal',
      burnHit: goal ? 'Goal met on ' + plural(hit, 'day') : '',
      burnNote:
        (s.sel === s.today ? 'today' : nice(s.sel)) +
        (!goal ? '' : day >= goal ? ', goal reached' : s.sel < s.today ? ', ' + big(goal - day) + ' short' : ', ' + big(goal - day) + ' to go'),
      burnLift: big(sum('lift')) + ' kcal',
      burnCardio: big(sum('cardio')) + ' kcal',
      weekStats: [
        { value: done + ' of ' + all, label: 'workouts ' + week },
        { value: sum('sets'), label: 'sets lifted' },
        { value: sum('min') + ' min', label: 'cardio' },
      ],
      bars: days.map((d, i) => {
        const x = b[i],
          t = x.lift + x.cardio
        return {
          label: WD[i],
          total: t ? big(t) : '',
          lift: (x.lift / top) * 100 + '%',
          cardio: (x.cardio / top) * 100 + '%',
          color: d === s.today ? 'var(--x170f1b)' : 'var(--x554c5b)',
          weight: d === s.today ? 700 : 500,
          aria: WD[i] + ' ' + nice(d) + ': ' + big(t) + ' kcal, weights ' + x.lift + ', cardio ' + x.cardio,
          pick: () => {
            if (p && d >= p.start && d <= this.end(p)) this.setState({ sel: d, open: null, addOpen: false, swapOpen: false, scope: 'day', cf: null })
          },
        }
      }),
    }
  }

  calendarVals() {
    const s = this.state,
      p = this.plan()
    if (!p) return { cells: [], swaps: [] }
    const end = this.end(p),
      col = this.colours(p.cycle)
    const lead = wdIdx(p.start),
      cells = Array.from({ length: lead }, () => ({ on: false }))
    const weeks = Math.ceil((lead + p.days) / 7),
      clamp = (v) => Math.max(0, Math.min(v, weeks - 3)),
      from = clamp(s.wkAt ?? Math.floor((lead + diff(p.start, s.sel)) / 7) - 1),
      to = Math.min(weeks, from + 3)
    const showA = from === 0 ? p.start : addDays(p.start, from * 7 - lead),
      showB = to === weeks ? end : addDays(p.start, to * 7 - lead - 1)
    let doneCount = 0,
      total = 0
    for (let i = 0; i < p.days; i++) {
      const date = addDays(p.start, i),
        d = this.dayFor(p, date),
        r = this.rec(p, date),
        c = col(d),
        done = this.isDone(d, r),
        dt = parse(date)
      if (d.exercises.length) total++
      if (done) doneCount++
      const isToday = date === s.today,
        sel = date === s.sel
      cells.push({
        on: true,
        sel,
        num: dt.getDate() === 1 ? nice(date) : String(dt.getDate()),
        cardio: (s.cardio[date] || []).length ? 'block' : 'none',
        mark: done ? '✓' : '',
        label: d.exercises.length ? d.name : 'Rest',
        color: c[0],
        bg: c[1],
        border: sel ? 'var(--x1c1420)' : isToday ? 'var(--x1e1622)' : 'transparent',
        numColor: isToday ? 'var(--x170f1b)' : 'var(--x382f3e)',
        numWeight: isToday ? 700 : 500,
        aria:
          WD[wdIdx(date)] + ' ' + nice(date) + ', ' + (d.exercises.length ? d.name : 'Rest') + (done ? ', done' : '') + (isToday ? ', today' : ''),
        pick: () => this.setState({ sel: date, cf: null, wkAt: from, open: null, addOpen: false, swapOpen: false, scope: 'day' }),
      })
    }
    const n = diff(p.start, s.today) + 1
    const pos = n < 1 ? 'Starts in ' + plural(1 - n, 'day') : n > p.days ? 'Finished' : 'Day ' + n + ' of ' + p.days

    const date = s.sel,
      d = this.dayFor(p, date),
      slot = p.cycle[this.slotIdx(p, date)]
    const names = []
    const swaps = p.cycle.filter((c) => {
      const k = c.exercises.length ? c.name : 'Rest'
      const here = d.exercises.length ? d.name : 'Rest'
      if (names.includes(k) || k === here) return false
      names.push(k)
      return true
    })
    if (d.exercises.length && !names.includes('Rest')) swaps.push(day('Rest'))
    const go = (by) => () => {
      const x = addDays(date, by)
      if (x >= p.start && x <= end) this.setState({ sel: x, cf: null, wkAt: null, open: null, addOpen: false, swapOpen: false, scope: 'day' })
    }
    return {
      planName: p.name,
      planDates: nice(p.start) + ' to ' + niceY(end),
      planPct: Math.min(100, Math.max(0, (n / p.days) * 100)) + '%',
      planPos: pos,
      planDone: doneCount + ' of ' + plural(total, 'workout') + ' done',
      editPlan: () => this.openEditor(p),
      cells: cells.slice(from * 7, to * 7),
      rangeText: nice(showA) + ' to ' + nice(showB),
      rangeWeeks: weeks > 3 ? 'Weeks ' + (from + 1) + ' to ' + to + ' of ' + weeks : '',
      canPage: weeks > 3,
      atStart: from === 0,
      atEnd: to === weeks,
      earlier: () => this.setState({ wkAt: clamp(from - 3) }),
      later: () => this.setState({ wkAt: clamp(from + 3) }),
      prevDay: go(-1),
      nextDay: go(1),
      dayWhen: (date === s.today ? 'Today, ' : '') + parse(date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
      notToday: date !== s.today && s.today >= p.start && s.today <= end,
      goToday: () => this.setState({ sel: s.today, cf: null, wkAt: null, open: null, addOpen: false, swapOpen: false, scope: 'day' }),
      swapOpen: s.swapOpen,
      toggleSwap: () => this.setState({ swapOpen: !s.swapOpen, addOpen: false, open: null }),
      resetDay: () => {
        this.setRec({ custom: null, snap: null })
        this.setState({ open: null, swapOpen: false })
      },
      swaps: swaps.map((c) => ({
        label: c.exercises.length ? c.name : 'Rest',
        pick: () => {
          this.setRec({ snap: null, custom: c.id === slot.id ? null : copyDay(c) })
          this.setState({ open: null, swapOpen: false })
        },
      })),
    }
  }

  render() {
    const v = this.renderVals()
    return (
      <>
        <Styles page={styles} late={late} />
        <div className="pg-Gym main">
          <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
            <h1 className="h1" style={{ marginRight: '14px' }}>
              {'Gym'}
            </h1>
            {v.showPlan ? (
              <>
                <div className="dfield pmenu" onKeyDown={v.menuKey}>
                  <button className="in dbtn" aria-expanded={v.menuOpen} aria-label={v.menuAria} onClick={v.toggleMenu}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: '600' }}>{v.planName}</span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                  {v.menuOpen ? (
                    <>
                      <div className="pop plist">
                        {v.planTabs.map((p, i) => (
                          <button key={i} className={p.cls} aria-pressed={p.on} onClick={p.pick}>
                            <span style={{ minWidth: '0' }}>
                              <b>{p.name}</b>
                              <span className="muted">{p.dates}</span>
                            </span>
                            <span className="end" style={{ color: 'var(--x1e1622)', fontWeight: '700' }}>
                              {p.mark}
                            </span>
                          </button>
                        ))}
                      </div>
                    </>
                  ) : null}
                </div>
              </>
            ) : null}
            {v.notEditing ? (
              <>
                <button className="btn btn-main end" onClick={v.newPlan}>
                  {'+ New workout plan'}
                </button>
              </>
            ) : null}
          </header>
          {v.editing ? (
            <>
              <div className="glass card" style={{ marginBottom: '20px' }}>
                <h2 className="h2" style={{ fontSize: 'var(--t4)', marginBottom: 'var(--gap)' }}>
                  {v.editorTitle}
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginBottom: '12px' }}>
                  <label style={{ flex: '2 1 240px' }}>
                    <span className="lab">{'Plan name'}</span>
                    <input className="in" type="text" placeholder="e.g. Winter strength" value={v.dName} onChange={v.onDName} />
                  </label>
                  <div className="dfield" style={{ flex: '1 1 150px' }}>
                    <span className="lab">{'Start date'}</span>
                    <button className="in dbtn" aria-haspopup="dialog" aria-expanded={v.cal_start} aria-label={v.aria_start} onClick={v.open_start}>
                      <span>{v.startText}</span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
                        <path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" />
                      </svg>
                    </button>
                    {v.cal_start ? (
                      <>
                        <div className="pop" role="dialog" aria-label="Choose a date" onKeyDown={v.calKey}>
                          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                            <b style={{ fontSize: 'var(--t2)', fontWeight: '600', paddingLeft: '8px' }}>{v.calMonth}</b>
                            <button className="icon end" aria-label="Previous month" onClick={v.calPrev}>
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M15 5l-7 7 7 7" />
                              </svg>
                            </button>
                            <button className="icon" aria-label="Next month" onClick={v.calNext}>
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M9 5l7 7-7 7" />
                              </svg>
                            </button>
                          </div>
                          <div className="pgrid" style={{ marginBottom: '4px' }}>
                            {v.weekdays.map((w, i) => (
                              <span key={i} style={{ textAlign: 'center', fontSize: 'var(--t1)', color: 'var(--x554c5b)' }}>
                                {w.l}
                              </span>
                            ))}
                          </div>
                          <div className="pgrid">
                            {v.calDays.map((c, i) => (
                              <button key={i} className={c.cls} disabled={c.off} aria-label={c.aria} aria-pressed={c.on} onClick={c.pick}>
                                {c.n}
                              </button>
                            ))}
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              marginTop: '8px',
                              padding: '8px 0 0 8px',
                              borderTop: '1px solid var(--o9_3)',
                            }}
                          >
                            <span className="muted">{v.calNote}</span>
                            <button className="link end" onClick={v.calToday}>
                              {'Today'}
                            </button>
                          </div>
                        </div>
                      </>
                    ) : null}
                  </div>
                  <label style={{ flex: '0 1 130px' }}>
                    <span className="lab">{'Number of weeks'}</span>
                    <input className="in" type="number" min="1" max="52" value={v.dWeeks} onChange={v.onDWeeks} />
                  </label>
                  <div className="dfield right" style={{ flex: '1 1 150px' }}>
                    <span className="lab">{'End date'}</span>
                    <button className="in dbtn" aria-haspopup="dialog" aria-expanded={v.cal_end} aria-label={v.aria_end} onClick={v.open_end}>
                      <span>{v.endText}</span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
                        <path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" />
                      </svg>
                    </button>
                    {v.cal_end ? (
                      <>
                        <div className="pop" role="dialog" aria-label="Choose a date" onKeyDown={v.calKey}>
                          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                            <b style={{ fontSize: 'var(--t2)', fontWeight: '600', paddingLeft: '8px' }}>{v.calMonth}</b>
                            <button className="icon end" aria-label="Previous month" onClick={v.calPrev}>
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M15 5l-7 7 7 7" />
                              </svg>
                            </button>
                            <button className="icon" aria-label="Next month" onClick={v.calNext}>
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M9 5l7 7-7 7" />
                              </svg>
                            </button>
                          </div>
                          <div className="pgrid" style={{ marginBottom: '4px' }}>
                            {v.weekdays.map((w, i) => (
                              <span key={i} style={{ textAlign: 'center', fontSize: 'var(--t1)', color: 'var(--x554c5b)' }}>
                                {w.l}
                              </span>
                            ))}
                          </div>
                          <div className="pgrid">
                            {v.calDays.map((c, i) => (
                              <button key={i} className={c.cls} disabled={c.off} aria-label={c.aria} aria-pressed={c.on} onClick={c.pick}>
                                {c.n}
                              </button>
                            ))}
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              marginTop: '8px',
                              padding: '8px 0 0 8px',
                              borderTop: '1px solid var(--o9_3)',
                            }}
                          >
                            <span className="muted">{v.calNote}</span>
                            <button className="link end" onClick={v.calToday}>
                              {'Today'}
                            </button>
                          </div>
                        </div>
                      </>
                    ) : null}
                  </div>
                  <label style={{ flex: '0 1 120px' }}>
                    <span className="lab">{'Or how many days'}</span>
                    <input className="in" type="number" min="1" max="366" value={v.dDays} onChange={v.onDDays} />
                  </label>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px' }}>
                  {v.lengths.map((l, i) => (
                    <button key={i} className={l.cls} onClick={l.pick}>
                      {l.label}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <h3 style={{ fontSize: 'var(--t2)', fontWeight: '600', margin: '0 8px 0 0' }}>{'Workouts'}</h3>
                  <span className="muted">{'Start from'}</span>
                  {v.presets.map((p, i) => (
                    <button key={i} className="chip" onClick={p.pick}>
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="muted" style={{ marginBottom: '14px' }}>
                  {v.cycleNote}
                </div>
                <div
                  style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,400px),1fr))', gap: '14px', alignItems: 'start' }}
                >
                  {v.dCycle.map((d, i) => (
                    <div key={i} style={{ background: 'var(--xefecf1)', borderRadius: '14px', padding: '14px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                        <span style={{ fontSize: 'var(--t1)', fontWeight: '600', color: d.color, whiteSpace: 'nowrap', minWidth: '46px' }}>
                          {d.when}
                        </span>{' '}
                        <input
                          className="in"
                          type="text"
                          aria-label="Workout name"
                          placeholder="Workout name"
                          value={d.name}
                          onChange={d.onName}
                          style={{ fontWeight: '600' }}
                        />{' '}
                        <button className="icon" title="Move earlier" aria-label="Move earlier" onClick={d.up}>
                          {'↑'}
                        </button>{' '}
                        <button className="icon" title="Move later" aria-label="Move later" onClick={d.down}>
                          {'↓'}
                        </button>{' '}
                        <button className="icon" title="Remove this day" aria-label="Remove this day" onClick={d.remove}>
                          {'✕'}
                        </button>
                      </div>
                      {d.hasEx ? (
                        <>
                          <div className="edrow edhead" style={{ marginBottom: '4px', fontSize: 'var(--t1)', color: 'var(--x554c5b)' }}>
                            <span>{'Exercise'}</span>
                            <span>{'Sets'}</span>
                            <span>{'Reps'}</span>
                            <span>{v.wu}</span>
                            <span></span>
                          </div>
                        </>
                      ) : null}
                      {d.exercises.map((x, i) => (
                        <div key={i} className="edrow">
                          <input className="in" type="text" aria-label="Exercise" placeholder="Exercise" value={x.name} onChange={x.onName} />{' '}
                          <input className="in" type="text" aria-label="Sets" placeholder="Sets" value={x.sets} onChange={x.onSets} />{' '}
                          <input className="in" type="text" aria-label="Reps" placeholder="Reps" value={x.reps} onChange={x.onReps} />{' '}
                          <input className="in" type="text" aria-label="Weight" placeholder={v.wu} value={x.kg} onChange={x.onKg} />{' '}
                          <button className="icon" aria-label="Remove exercise" onClick={x.remove}>
                            {'✕'}
                          </button>
                        </div>
                      ))}
                      {d.isRest ? (
                        <>
                          <div className="muted" style={{ marginBottom: '4px' }}>
                            {'No exercises, so this is a rest day.'}
                          </div>
                        </>
                      ) : null}
                      <button className="link" onClick={d.addEx}>
                        {'+ Add exercise'}
                      </button>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', margin: '14px 0 22px' }}>
                  <button className="btn" onClick={v.addWorkoutDay}>
                    {'+ Add workout day'}
                  </button>{' '}
                  <button className="btn" onClick={v.addRestDay}>
                    {'+ Add rest day'}
                  </button>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '10px',
                    borderTop: '1px solid var(--o1_2)',
                    paddingTop: '18px',
                  }}
                >
                  <button className="btn btn-main" onClick={v.savePlan}>
                    {'Save plan'}
                  </button>{' '}
                  <button className="btn" onClick={v.cancelEdit}>
                    {'Cancel'}
                  </button>{' '}
                  <span role="status" style={{ fontSize: 'var(--t1)', color: 'var(--x170f1b)' }}>
                    {v.dError}
                  </span>
                  {v.canDelete ? (
                    <>
                      <button className="link" style={{ marginLeft: 'auto', color: 'var(--x170f1b)' }} onClick={v.deletePlan}>
                        {v.deleteLabel}
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
          {v.showEmpty ? (
            <>
              <div className="glass card" style={{ marginBottom: '18px', padding: '52px 24px', textAlign: 'center' }}>
                <h2 className="h2" style={{ marginBottom: '8px' }}>
                  {'No workout plan yet'}
                </h2>
                <div className="muted" style={{ marginBottom: '18px', fontSize: 'var(--t2)' }}>
                  {'Name it, pick the dates and add your workouts. The calendar fills itself in.'}
                </div>
                <button className="btn btn-main" onClick={v.newPlan}>
                  {'Create a workout plan'}
                </button>
              </div>
            </>
          ) : null}
          {v.askWeek ? (
            <>
              <div className="glass checkin">
                <div style={{ flex: '1 1 240px' }}>
                  <h2 className="h2" style={{ fontSize: 'var(--t3)' }}>
                    {"New week. What's your weight and height?"}
                  </h2>
                  <div className="muted">{v.weekNote}</div>
                </div>
                <label style={{ flex: '0 1 110px' }}>
                  <span className="lab">
                    {'Weight ('}
                    <span>{v.wu}</span>
                    {')'}
                  </span>
                  <input className="in" type="text" inputMode="decimal" value={v.wKg} onChange={v.onWKg} onKeyDown={v.onWKey} />
                </label>{' '}
                <label style={{ flex: '0 1 110px' }}>
                  <span className="lab">{'Height (cm)'}</span>
                  <input className="in" type="text" inputMode="decimal" value={v.wCm} onChange={v.onWCm} onKeyDown={v.onWKey} />
                </label>{' '}
                <button className="btn btn-main" onClick={v.saveWeek}>
                  {'Save'}
                </button>{' '}
                <button className="link" onClick={v.skipWeek}>
                  {'Not now'}
                </button>
              </div>
            </>
          ) : null}
          {v.notEditing ? (
            <>
              <div className="pair">
                <div className="stack">
                  {v.showPlan ? (
                    <>
                      <section className="glass card">
                        <div className="wo">
                          <div className="head top">
                            <div>
                              <div className="muted">{v.dayWhen}</div>
                              <h2 className="h2" style={{ fontSize: 'var(--t4)' }}>
                                {v.dayName}
                              </h2>
                            </div>
                            <span className="end" style={{ fontSize: 'var(--t2)', fontWeight: '600', color: 'var(--x271f2c)' }}>
                              {v.dayCount}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                              {v.notToday ? (
                                <>
                                  <button className="link" onClick={v.goToday}>
                                    {'Today'}
                                  </button>
                                </>
                              ) : null}
                              <button className="icon" aria-label="Previous day" title="Previous day" onClick={v.prevDay}>
                                {'‹'}
                              </button>{' '}
                              <button className="icon" aria-label="Next day" title="Next day" onClick={v.nextDay}>
                                {'›'}
                              </button>
                            </div>
                          </div>
                          {v.dayRest ? (
                            <>
                              <div className="muted" style={{ fontSize: 'var(--t2)', padding: '4px 0 14px' }}>
                                {'Nothing planned. Add an exercise or switch this day to one of your workouts.'}
                              </div>
                            </>
                          ) : null}
                          {v.hasRows ? (
                            <>
                              <div className="track" style={{ marginBottom: '16px' }}>
                                <div style={{ width: v.dayPct }}></div>
                              </div>
                              <div className="exrow exhead">
                                <span></span>
                                <span>{'Exercise'}</span>
                                <span className="lastcol">{'Last time'}</span>
                                <span style={{ textAlign: 'center' }}>
                                  {'Weight ('}
                                  <span>{v.wu}</span>
                                  {')'}
                                </span>
                                <span></span>
                              </div>
                            </>
                          ) : null}
                          {v.rows.map((r, i) => (
                            <div key={i} className="row">
                              <div className="exrow">
                                <button className={r.tickCls} aria-label={r.tickAria} aria-pressed={r.done} onClick={r.toggle}>
                                  <span>{'✓'}</span>
                                </button>{' '}
                                <button className={r.nameCls} onClick={r.show} aria-pressed={r.lit} title="Show the muscles it works">
                                  <b>{r.name}</b>
                                  <span className="muted">
                                    <span>{r.sub}</span>
                                    <span className="lastin">{r.lastInline}</span>
                                  </span>
                                </button>{' '}
                                <span className="muted lastcol" style={{ fontSize: 'var(--t2)' }}>
                                  {r.last}
                                </span>
                                <div className="step">
                                  <button aria-label={r.lessAria} onClick={r.less}>
                                    {'−'}
                                  </button>
                                  <input type="text" inputMode="decimal" placeholder="–" aria-label={r.kgAria} value={r.kg} onChange={r.onKg} />
                                  <button aria-label={r.moreKgAria} onClick={r.more}>
                                    {'+'}
                                  </button>
                                </div>
                                <button className="icon" aria-label={r.editAria} title="Edit exercise" onClick={r.open}>
                                  <svg
                                    width="17"
                                    height="17"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <path d="M4 20h4L19 9l-4-4L4 16z" />
                                  </svg>
                                </button>
                              </div>
                              {r.isOpen ? (
                                <>
                                  <div className="panel" style={{ margin: '0 0 14px' }}>
                                    <div
                                      style={{
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fit,minmax(96px,1fr))',
                                        gap: '10px',
                                        marginBottom: '10px',
                                      }}
                                    >
                                      {r.fields.map((f, i) => (
                                        <label key={i}>
                                          <span className="lab">{f.label}</span>
                                          <input className="in" type="text" value={f.value} onChange={f.set} />
                                        </label>
                                      ))}
                                    </div>
                                    <label>
                                      <span className="lab">{'Note'}</span>
                                      <input className="in" type="text" placeholder="Form cue, machine setting" value={r.note} onChange={r.onNote} />
                                    </label>
                                    {v.showScope ? (
                                      <>
                                        <label
                                          style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '10px',
                                            marginTop: '12px',
                                            fontSize: 'var(--t1)',
                                            cursor: 'pointer',
                                          }}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={v.scopeAll}
                                            onChange={v.toggleScope}
                                            style={{ width: '18px', height: '18px', accentColor: 'var(--x1e1622)' }}
                                          />
                                          <span>{v.scopeLabel}</span>
                                        </label>
                                      </>
                                    ) : null}
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', marginTop: '8px' }}>
                                      <button className="link" onClick={r.track}>
                                        {r.trackLabel}
                                      </button>{' '}
                                      <button className="link danger" onClick={r.remove}>
                                        {'Remove exercise'}
                                      </button>{' '}
                                      <button className="btn end" onClick={r.open}>
                                        {'Done'}
                                      </button>
                                    </div>
                                  </div>
                                </>
                              ) : null}
                            </div>
                          ))}
                          {v.addOpen ? (
                            <>
                              <div className="panel" style={{ marginTop: '6px' }}>
                                <div className="addrow">
                                  <label>
                                    <span className="lab">{'Exercise'}</span>
                                    <input className="in" type="text" value={v.nName} onChange={v.onNName} onKeyDown={v.onNKey} />
                                  </label>{' '}
                                  <label>
                                    <span className="lab">{'Sets'}</span>
                                    <input
                                      className="in"
                                      type="text"
                                      inputMode="numeric"
                                      placeholder="3"
                                      value={v.nSets}
                                      onChange={v.onNSets}
                                      onKeyDown={v.onNKey}
                                    />
                                  </label>{' '}
                                  <label>
                                    <span className="lab">{'Reps'}</span>
                                    <input className="in" type="text" placeholder="10" value={v.nReps} onChange={v.onNReps} onKeyDown={v.onNKey} />
                                  </label>{' '}
                                  <label>
                                    <span className="lab">
                                      {'Weight ('}
                                      <span>{v.wu}</span>
                                      {')'}
                                    </span>
                                    <input className="in" type="text" inputMode="decimal" value={v.nKg} onChange={v.onNKg} onKeyDown={v.onNKey} />
                                  </label>
                                </div>
                                {v.showScope ? (
                                  <>
                                    <label
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '10px',
                                        marginTop: '12px',
                                        fontSize: 'var(--t1)',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={v.scopeAll}
                                        onChange={v.toggleScope}
                                        style={{ width: '18px', height: '18px', accentColor: 'var(--x1e1622)' }}
                                      />
                                      <span>{v.scopeLabel}</span>
                                    </label>
                                  </>
                                ) : null}
                                <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                                  <button className="btn btn-main" onClick={v.addExercise}>
                                    {'Add exercise'}
                                  </button>
                                  <button className="btn" onClick={v.toggleAddEx}>
                                    {'Close'}
                                  </button>
                                </div>
                              </div>
                            </>
                          ) : null}
                          <div className="bottom" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '14px' }}>
                            {v.addClosed ? (
                              <>
                                <button className="btn" onClick={v.toggleAddEx}>
                                  {'+ Add exercise'}
                                </button>
                              </>
                            ) : null}
                            <button className="btn" aria-expanded={v.swapOpen} onClick={v.toggleSwap}>
                              {'Switch workout'}
                            </button>
                            {v.canSaveDay ? (
                              <button className="btn" onClick={v.saveDay}>
                                {'Save workout'}
                              </button>
                            ) : null}
                            {v.isCustom ? (
                              <>
                                <button className="link end" onClick={v.resetDay}>
                                  {'Put the planned workout back'}
                                </button>
                              </>
                            ) : null}
                          </div>
                          {v.swapOpen ? (
                            <>
                              <div className="panel" style={{ marginTop: '12px' }}>
                                <div className="muted" style={{ marginBottom: '10px' }}>
                                  {'Change only this day to'}
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                  {v.swaps.map((s, i) => (
                                    <button key={i} className="chip" onClick={s.pick}>
                                      {s.label}
                                    </button>
                                  ))}
                                </div>
                                {v.hasSaved ? (
                                  <>
                                    <div className="muted" style={{ margin: '16px 0 2px' }}>
                                      {'Your saved workouts'}
                                    </div>
                                    {v.saved.map((s) => (
                                      <div
                                        key={s.id}
                                        className="row"
                                        style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 0' }}
                                      >
                                        <div style={{ flex: '1', minWidth: '0' }}>
                                          <b style={{ fontWeight: '600' }}>{s.name}</b>
                                          <div className="muted">{s.about}</div>
                                        </div>
                                        <button className="btn" onClick={s.use}>
                                          {'Use this day'}
                                        </button>
                                        <button className="icon" aria-label={s.dropAria} title="Delete" onClick={s.drop}>
                                          {'✕'}
                                        </button>
                                      </div>
                                    ))}
                                  </>
                                ) : null}
                              </div>
                            </>
                          ) : null}
                          <div className="muted" role="status" style={v.saveNote ? { marginTop: '10px' } : undefined}>
                            {v.saveNote}
                          </div>
                        </div>
                      </section>
                    </>
                  ) : null}
                  <section className="glass card">
                    <div className="head">
                      <div>
                        <h2 className="h2">{'Cardio'}</h2>
                      </div>
                      <span className="muted">{v.cardioDay}</span>
                      <button className="btn end" aria-expanded={v.cOpen} onClick={v.toggleCardio}>
                        {v.cLabel}
                      </button>
                    </div>
                    {v.cOpen ? (
                      <>
                        <div className="panel" style={{ marginBottom: '14px' }}>
                          <div className="lab" style={{ marginBottom: '8px' }}>
                            {'Activity'}
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginBottom: '14px' }}>
                            {v.cMoves.map((m, i) => (
                              <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                                {m.name}
                              </button>
                            ))}
                          </div>
                          {v.cOther ? (
                            <>
                              <label style={{ display: 'block', marginBottom: '12px' }}>
                                <span className="lab">{'Name'}</span>
                                <input className="in" type="text" placeholder="e.g. Boxing" value={v.cName} onChange={v.onCName} />
                              </label>
                            </>
                          ) : null}
                          <div className="cfields">
                            <label>
                              <span className="lab">{'Minutes'}</span>
                              <input className="in" type="text" inputMode="numeric" value={v.cMin} onChange={v.onCMin} onKeyDown={v.onCKey} />
                            </label>{' '}
                            <label>
                              <span className="lab">{'Distance (km)'}</span>
                              <input
                                className="in"
                                type="text"
                                inputMode="decimal"
                                placeholder="Optional"
                                value={v.cKm}
                                onChange={v.onCKm}
                                onKeyDown={v.onCKey}
                              />
                            </label>{' '}
                            <label>
                              <span className="lab">{'Calories'}</span>
                              <input
                                className="in"
                                type="text"
                                inputMode="numeric"
                                placeholder={v.cEst}
                                value={v.cKcal}
                                onChange={v.onCKcal}
                                onKeyDown={v.onCKey}
                              />
                            </label>
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '7px', marginTop: '14px' }}>
                            <span className="lab" style={{ margin: '0 6px 0 0' }}>
                              {'Effort'}
                            </span>
                            {v.cEfforts.map((m, i) => (
                              <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                                {m.name}
                              </button>
                            ))}
                          </div>
                          {v.cCanRepeat ? (
                            <>
                              <label
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '10px',
                                  marginTop: '14px',
                                  fontSize: 'var(--t1)',
                                  cursor: 'pointer',
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={v.cRepeat}
                                  onChange={v.onCRepeat}
                                  style={{ width: '18px', height: '18px', accentColor: 'var(--x1e1622)' }}
                                />
                                <span>{v.cRepeatLabel}</span>
                              </label>
                            </>
                          ) : null}
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '14px' }}>
                            <button className="btn btn-main" onClick={v.saveCardio}>
                              {v.cSave}
                            </button>
                            <span role="status" style={{ fontSize: 'var(--t1)', color: 'var(--x170f1b)' }}>
                              {v.cError}
                            </span>
                            {v.cEditing ? (
                              <>
                                <button className="link danger end" onClick={v.removeCardio}>
                                  {'Remove'}
                                </button>
                              </>
                            ) : null}
                            {v.cSeries ? (
                              <>
                                <button className="link danger" onClick={v.removeLater}>
                                  {'Remove this and later ones'}
                                </button>
                              </>
                            ) : null}
                          </div>
                        </div>
                      </>
                    ) : null}
                    {v.noCardio ? (
                      <>
                        <div className="muted row" style={{ paddingTop: '14px', fontSize: 'var(--t2)' }}>
                          {'No cardio on this day. Add a run, ride or anything else.'}
                        </div>
                      </>
                    ) : null}
                    {v.cardio.map((c, i) => (
                      <div key={i} className="row crow">
                        <button className={c.tickCls} aria-label={c.tickAria} aria-pressed={c.done} onClick={c.toggle}>
                          <span>{'✓'}</span>
                        </button>{' '}
                        <button className={c.nameCls} onClick={c.show} aria-pressed={c.lit} title="Show the muscles it works">
                          <b>{c.name}</b>
                          <span className="muted">{c.sub}</span>
                        </button>{' '}
                        <label className="kc">
                          <input type="text" inputMode="numeric" aria-label={c.kcalAria} value={c.kcal} onChange={c.onKcal} />
                          <span>{'kcal'}</span>
                        </label>{' '}
                        <button className="icon" aria-label={c.editAria} title="Edit cardio" onClick={c.edit}>
                          <svg
                            width="17"
                            height="17"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M4 20h4L19 9l-4-4L4 16z" />
                          </svg>
                        </button>
                      </div>
                    ))}
                    <div className="muted bottom" style={{ paddingTop: '14px' }}>
                      {'Calories are estimated from your weight, time and effort. Type over any number if your machine shows a different one.'}
                    </div>
                  </section>
                </div>
                <section className="glass card bodycard">
                  <div className="head">
                    <h2 className="h2">{v.bodyTitle}</h2>
                    <div className="end seg">
                      {v.bodyTabs.map((m, i) => (
                        <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                          {m.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="stage">
                    <canvas id="body3d" role="img" aria-label={v.bodyAria} style={{ display: v.body3dShow }}></canvas>
                    {v.bodyFlat ? (
                      <>
                        <svg className="flat" viewBox="0 0 460 460" role="img" aria-label={v.bodyAria} onClick={v.clearPick}>
                          <path d={v.flatBase} fill="var(--xeeeaf1)" />
                          {v.flat.map((f, i) => (
                            <path key={i} data-m={f.k} d={f.d} fill={f.fill} onClick={f.pick}>
                              <title>{f.name}</title>
                            </path>
                          ))}
                        </svg>
                      </>
                    ) : null}
                  </div>
                  <div className="seg sides" style={{ visibility: v.body3dVis }}>
                    {v.bodySides.map((m, i) => (
                      <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                        {m.name}
                      </button>
                    ))}
                  </div>
                  <div role="status" className="mpick">
                    {v.hasPick ? (
                      <>
                        <b>{v.pickName}</b> <span>{v.pickText}</span>
                        <button className="link" onClick={v.clearPick}>
                          {'Show all'}
                        </button>
                      </>
                    ) : null}
                  </div>
                  <div className="muted" style={{ marginBottom: '10px' }}>
                    {v.bodyNote}
                  </div>
                  <div className="mlist">
                    {v.bodyRows.map((m, i) => (
                      <button key={i} className={m.cls} aria-pressed={m.on} onClick={m.pick}>
                        <i style={{ background: m.dot }}></i>
                        <b style={{ color: m.color }}>{m.name}</b>
                        <em>{m.text}</em>
                      </button>
                    ))}
                  </div>
                  {v.bodyMore ? (
                    <>
                      <button className="link" style={{ alignSelf: 'flex-start' }} onClick={v.toggleBodyAll}>
                        {v.bodyMoreLabel}
                      </button>
                    </>
                  ) : null}
                  {v.bodyNone ? (
                    <>
                      <div className="muted">{'Nothing planned here. Add an exercise and the muscles it works will show up.'}</div>
                    </>
                  ) : null}
                  {v.hasUnknown ? (
                    <>
                      <div className="panel" style={{ marginTop: '14px' }}>
                        <div className="muted">{'Which muscles does it work?'}</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
                          {v.unknown.map((u, i) => (
                            <button key={i} className="btn" onClick={u.pick}>
                              {u.name}
                            </button>
                          ))}
                        </div>
                        {v.askOpen ? (
                          <>
                            <div style={{ fontWeight: '600', margin: '14px 0 10px' }}>{v.askName}</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                              {v.askList.map((u, i) => (
                                <button key={i} className={u.cls} aria-pressed={u.on} onClick={u.pick}>
                                  {u.name}
                                </button>
                              ))}
                            </div>
                            <button className="btn btn-main" style={{ marginTop: '14px' }} onClick={v.askDone}>
                              {'Done'}
                            </button>
                          </>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </section>
              </div>
              {v.showPlan ? (
                <>
                  <div className="pair flip">
                    <section className="glass card">
                      <div className="head">
                        <h2 className="h2">{'Calories burned'}</h2>
                        <Go className="aimlink end" href="/profile" title="Change this in Profile">
                          {v.burnGoalText}
                        </Go>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 10px', marginBottom: '10px' }}>
                        <span style={{ fontSize: 'var(--t5)', fontWeight: '600', lineHeight: '1.15' }}>{v.burnTotal}</span>
                        <span className="muted">{v.burnNote}</span>
                      </div>
                      <div className="track" style={{ marginBottom: 'var(--gap)' }}>
                        <div style={{ width: v.burnPct, background: 'var(--acc)' }}></div>
                      </div>
                      <div className="bars">
                        {v.bars.map((b, i) => (
                          <button key={i} className="bar" aria-label={b.aria} title={b.aria} onClick={b.pick}>
                            <span className="bn">{b.total}</span>
                            <span className="bt">
                              <em style={{ bottom: v.burnLine, display: v.burnLineShow }}></em>
                              <i style={{ height: b.cardio, background: 'var(--acc2)' }}></i>
                              <i style={{ height: b.lift, background: 'var(--acc)' }}></i>
                            </span>
                            <span style={{ fontSize: 'var(--t1)', color: b.color, fontWeight: b.weight }}>{b.label}</span>
                          </button>
                        ))}
                      </div>
                      <div
                        className="bottom"
                        style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 22px', paddingTop: '16px', fontSize: 'var(--t1)' }}
                      >
                        <span className="key">
                          <i style={{ background: 'var(--acc)' }}></i>
                          {'Weights '}
                          <b>{v.burnLift}</b>
                        </span>
                        <span className="key">
                          <i style={{ background: 'var(--acc2)' }}></i>
                          {'Cardio '}
                          <b>{v.burnCardio}</b>
                        </span>
                        <span className="end">
                          {'Week '}
                          <b>{v.burnWeek}</b>
                        </span>
                        <span className="muted" style={{ flexBasis: '100%' }}>
                          {v.burnHit}
                        </span>
                      </div>
                    </section>
                    <section className="glass card">
                      <div className="head top">
                        <div style={{ minWidth: '0' }}>
                          <div className="muted">{v.planDates}</div>
                          <h2 className="h2" style={{ fontSize: 'var(--t4)' }}>
                            {v.planName}
                          </h2>
                        </div>
                        <button className="btn end" onClick={v.editPlan}>
                          {'Edit plan'}
                        </button>
                      </div>
                      <div className="track">
                        <div style={{ width: v.planPct, background: 'var(--acc)' }}></div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', fontSize: 'var(--t1)', margin: '9px 0 14px' }}>
                        <span>{v.planPos}</span>
                        <span className="muted">{v.planDone}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '2px', marginBottom: '8px' }}>
                        <span style={{ fontSize: 'var(--t2)', fontWeight: '600' }}>{v.rangeText}</span>
                        <span className="muted" style={{ marginLeft: '10px' }}>
                          {v.rangeWeeks}
                        </span>
                        {v.canPage ? (
                          <>
                            <button className="icon end" aria-label="Earlier weeks" title="Earlier weeks" disabled={v.atStart} onClick={v.earlier}>
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M15 5l-7 7 7 7" />
                              </svg>
                            </button>
                            <button className="icon" aria-label="Later weeks" title="Later weeks" disabled={v.atEnd} onClick={v.later}>
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M9 5l7 7-7 7" />
                              </svg>
                            </button>
                          </>
                        ) : null}
                      </div>
                      <div className="wk" style={{ marginBottom: '6px' }}>
                        {v.weekdays.map((w, i) => (
                          <div key={i} style={{ fontSize: 'var(--t1)', color: 'var(--x554c5b)', paddingLeft: '7px' }}>
                            {w.l}
                          </div>
                        ))}
                      </div>
                      <div>
                        <div className="wk">
                          {v.cells.map((c, i) => (
                            <div key={i}>
                              {c.on ? (
                                <>
                                  <button
                                    className="cell"
                                    onClick={c.pick}
                                    aria-label={c.aria}
                                    aria-pressed={c.sel}
                                    style={{ background: c.bg, borderColor: c.border, color: c.color }}
                                  >
                                    <span
                                      style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        gap: '3px',
                                        fontSize: 'var(--t1)',
                                        fontWeight: c.numWeight,
                                      }}
                                    >
                                      <span style={{ whiteSpace: 'nowrap' }}>{c.num}</span>
                                      <span style={{ fontWeight: '700' }}>{c.mark}</span>
                                    </span>
                                    <span
                                      className="lb"
                                      style={{
                                        display: 'block',
                                        marginTop: '5px',
                                        fontSize: 'var(--t1)',
                                        fontWeight: '600',
                                        color: c.color,
                                        lineHeight: '1.2',
                                        overflowWrap: 'anywhere',
                                      }}
                                    >
                                      {c.label}
                                    </span>
                                    <span className="cbar" style={{ display: c.cardio }}></span>
                                  </button>
                                </>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="bottom" style={{ paddingTop: '16px' }}>
                        <div className="stats row">
                          {v.weekStats.map((w, i) => (
                            <div key={i}>
                              <b>{w.value}</b>
                              <span className="muted">{w.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>
                  </div>
                </>
              ) : null}
              <div className="pair">
                <section className="glass card">
                  <div className="head">
                    <h2 className="h2">{'Body weight'}</h2>
                    <button className="btn end" aria-expanded={v.logging} onClick={v.toggleLog}>
                      {v.logLabel}
                    </button>
                  </div>
                  {v.logging ? (
                    <>
                      <div className="panel" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end', marginBottom: '16px' }}>
                        <div className="dfield" style={{ flex: '1 1 140px' }}>
                          <span className="lab">{'Date'}</span>
                          <button className="in dbtn" aria-haspopup="dialog" aria-expanded={v.cal_bw} aria-label={v.aria_bw} onClick={v.open_bw}>
                            <span>{v.bwText}</span>
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              aria-hidden="true"
                            >
                              <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
                              <path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" />
                            </svg>
                          </button>
                          {v.cal_bw ? (
                            <>
                              <div className="pop" role="dialog" aria-label="Choose a date" onKeyDown={v.calKey}>
                                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                                  <b style={{ fontSize: 'var(--t2)', fontWeight: '600', paddingLeft: '8px' }}>{v.calMonth}</b>
                                  <button className="icon end" aria-label="Previous month" onClick={v.calPrev}>
                                    <svg
                                      width="16"
                                      height="16"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2.2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      aria-hidden="true"
                                    >
                                      <path d="M15 5l-7 7 7 7" />
                                    </svg>
                                  </button>
                                  <button className="icon" aria-label="Next month" onClick={v.calNext}>
                                    <svg
                                      width="16"
                                      height="16"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2.2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      aria-hidden="true"
                                    >
                                      <path d="M9 5l7 7-7 7" />
                                    </svg>
                                  </button>
                                </div>
                                <div className="pgrid" style={{ marginBottom: '4px' }}>
                                  {v.weekdays.map((w, i) => (
                                    <span key={i} style={{ textAlign: 'center', fontSize: 'var(--t1)', color: 'var(--x554c5b)' }}>
                                      {w.l}
                                    </span>
                                  ))}
                                </div>
                                <div className="pgrid">
                                  {v.calDays.map((c, i) => (
                                    <button key={i} className={c.cls} disabled={c.off} aria-label={c.aria} aria-pressed={c.on} onClick={c.pick}>
                                      {c.n}
                                    </button>
                                  ))}
                                </div>
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    marginTop: '8px',
                                    padding: '8px 0 0 8px',
                                    borderTop: '1px solid var(--o9_3)',
                                  }}
                                >
                                  <span className="muted">{v.calNote}</span>
                                  <button className="link end" onClick={v.calToday}>
                                    {'Today'}
                                  </button>
                                </div>
                              </div>
                            </>
                          ) : null}
                        </div>
                        <label style={{ flex: '1 1 76px' }}>
                          <span className="lab">
                            {'Weight ('}
                            <span>{v.wu}</span>
                            {')'}
                          </span>
                          <input className="in" type="text" inputMode="decimal" value={v.bwKg} onChange={v.onBwKg} onKeyDown={v.onBwKey} />
                        </label>{' '}
                        <label style={{ flex: '1 1 76px' }}>
                          <span className="lab">{'Height (cm)'}</span>
                          <input className="in" type="text" inputMode="decimal" value={v.bwCm} onChange={v.onBwCm} onKeyDown={v.onBwKey} />
                        </label>{' '}
                        <button className="btn btn-main" onClick={v.logBw}>
                          {'Save'}
                        </button>
                      </div>
                    </>
                  ) : null}
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px 28px', marginBottom: '14px' }}>
                    <div>
                      <div style={{ fontSize: 'var(--t5)', fontWeight: '600', lineHeight: '1.15', whiteSpace: 'nowrap' }}>{v.bwNow}</div>
                      <div className="muted">{v.bwChange}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 'var(--t3)', fontWeight: '600' }}>{v.bmiNow}</div>
                      <div className="muted">{v.bmiNote}</div>
                    </div>
                    <svg
                      style={{ flex: '1 1 150px', minWidth: '0' }}
                      width="100%"
                      height="60"
                      viewBox="0 0 400 64"
                      preserveAspectRatio="none"
                      fill="none"
                      aria-hidden="true"
                    >
                      <polyline
                        points={v.bwPts}
                        stroke="var(--acc)"
                        strokeWidth="2"
                        vectorEffect="non-scaling-stroke"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                  {v.weeks.map((k, i) => (
                    <div key={i} className="body4 row">
                      <span>{k.label}</span>
                      <span style={{ fontWeight: '600' }}>{k.kg}</span>
                      <span className="muted">{k.change}</span>
                      <span className="muted">{k.bmi}</span>
                    </div>
                  ))}
                </section>
                <section className="glass card">
                  <div className="head">
                    <h2 className="h2">{"Lifts you're tracking"}</h2>
                    <button className="btn end" aria-expanded={v.adding} onClick={v.toggleAdd}>
                      {v.addLabel}
                    </button>
                  </div>
                  {v.adding ? (
                    <>
                      <div className="panel" style={{ marginBottom: '14px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end' }}>
                          <label style={{ flex: '3 1 150px' }}>
                            <span className="lab">{'Exercise'}</span>
                            <input className="in" type="text" value={v.tName} onChange={v.onTName} onKeyDown={v.onTKey} />
                          </label>{' '}
                          <label style={{ flex: '1 1 90px' }}>
                            <span className="lab">
                              {'Today ('}
                              <span>{v.wu}</span>
                              {')'}
                            </span>
                            <input
                              className="in"
                              type="text"
                              inputMode="decimal"
                              placeholder="Optional"
                              value={v.tKg}
                              onChange={v.onTKg}
                              onKeyDown={v.onTKey}
                            />
                          </label>{' '}
                          <button className="btn btn-main" onClick={v.addTracked}>
                            {'Add'}
                          </button>
                        </div>
                        {v.hasSuggest ? (
                          <>
                            <div className="muted" style={{ margin: '14px 0 8px' }}>
                              {'Or pick from your plan'}
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                              {v.suggest.map((g, i) => (
                                <button key={i} className="chip" onClick={g.pick}>
                                  {g.name}
                                </button>
                              ))}
                            </div>
                          </>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                  {v.noTracked ? (
                    <>
                      <div className="muted">{'Add a lift to see how its weight changes over time.'}</div>
                    </>
                  ) : null}
                  {v.tracked.map((t, i) => (
                    <div key={i} className="lift row">
                      <div>
                        <div style={{ fontSize: 'var(--t2)', fontWeight: '600' }}>{t.name}</div>
                        <div className="muted">{t.sub}</div>
                      </div>
                      <svg width="100%" height="36" viewBox="0 0 120 36" preserveAspectRatio="none" fill="none" aria-hidden="true">
                        <polyline
                          points={t.pts}
                          stroke="var(--acc)"
                          strokeWidth="2"
                          vectorEffect="non-scaling-stroke"
                          strokeLinejoin="round"
                          strokeLinecap="round"
                        />
                      </svg>
                      <div style={{ textAlign: 'right', fontSize: 'var(--t3)', fontWeight: '600', whiteSpace: 'nowrap' }}>{t.last}</div>
                      <button className="icon" aria-label={t.aria} onClick={t.remove}>
                        {'✕'}
                      </button>
                    </div>
                  ))}
                </section>
              </div>
            </>
          ) : null}
        </div>
      </>
    )
  }
}
