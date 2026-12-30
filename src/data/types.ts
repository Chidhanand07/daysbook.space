// The shapes the pages work with. They match the design, so the pages never see database rows.
export type Exercise = { id: string; name: string; sets: string; reps: string; kg: string; rest: string; warm: string; rpe: string; note: string }
export type Day = { id: string; name: string; exercises: Exercise[] }
export type Plan = { id: string; name: string; start: string; days: number; cycle: Day[] }
/** what the user did on one day of one plan */
export type DayRecord = { kg?: Record<string, string>; done?: Record<string, boolean>; snap?: Day | null; custom?: Day | null }
export type Cardio = { id: string; type: string; name: string; min: string; km: string; effort: string; kcal: string | null; done: boolean; series: string }
export type Quote = { id: string; text: string; page: string; thought: string; date: string }
export type Book = {
  id: string; title: string; author: string; pages: string; chapters: string; base: number; baseUnit: string; status: string
  finished: string; forced: boolean; rating: number; quotes: Quote[]; notes: string; cover: number; img?: string
}
export type Reading = { id: string; book: string; date: string; unit: string; n: number; note: string }
export type SavedWorkout = { id: string; name: string; exercises: Exercise[]; date: string }
export type Main = {
  plans: Plan[]; active: string; data: Record<string, DayRecord>; cardio: Record<string, Cardio[]>; burnDay: string
  bw: { date: string; kg: number; cm: number }[]; tracked: string[]; manual: Record<string, Record<string, number>>; skipped: string
  tasks: { id: string; label: string; done: boolean }[]; workouts: SavedWorkout[]
  log: { pages: Record<string, number>; water: Record<string, number>; protein: Record<string, number>; took: Record<string, string[]> }
  books: Book[]; sessions: Reading[]; readBook: string; readGoal: { day: string; year: string; yr: string; before: number }
}
export type Topic = {
  id: string; title: string; source: string; why?: string; week?: string; code: string; seq: number; total: string; base: number
  status: string; finished: string; forced: boolean; notes: string; links: { id: string; name: string; url: string }[]
  sections?: Section[]
}
/** s: how far, from 0 not started to 3 confident. at: the day that last changed */
export type Lesson = { id: string; name: string; about?: string; s: number; at: string }
export type Section = { title: string; links: { n: string; u: string }[]; topics: Lesson[] }
export type Ticket = {
  id: string; n: number; topic: string; title: string; note: string; due: string; plan?: unknown; status: string; log: { to: string; at: number }[]
  type?: string; lesson?: string; ask?: string; who?: string; steps?: { t: string; d: boolean }[]; sprint?: string
}
export type Sprint = { id: string; name: string; goal: string; from: string; to: string; topics: string[]; state: string }
export type Target = { id: string; sub: string; name: string; date: string; at: number | null; mods: number[] }
export type Busy = { id: string; name: string; kind: string; days: number[]; at: number; len: number }
export type Study = { id: string; topic: string; ticket: string; date: string; min: number; lessons: number; note: string }
export type Learn = {
  learnGoal: string; topics: Topic[]; tickets: Ticket[]; studied: Study[]; timer: unknown; planView?: unknown; planRail?: unknown; planSeed?: number
  sprints?: Sprint[]; targets?: Target[]; busy?: Busy[]
  /** busy times skipped once, as "id|day", and the most minutes to plan on one day */
  off?: Record<string, 1>; cap?: number
}
/** n name, s serving, v ten nutrients, q quantity, e eaten */
export type Food = { id: string; n: string; s: string; v: number[]; q: number; e?: boolean }
export type Meals = { b: Food[]; l: Food[]; d: Food[]; s: Food[] }
export type FoodStore = {
  aims: string[]; custom: { id: string; n: string; s: string; v: number[] }[]; days: Record<string, Partial<Meals>>; base: Record<string, number>
  saved: { id: string; slot: string; name: string; items: { n: string; s: string; v: number[]; q: number }[] }[]
}
export type Health = {
  water?: string; waterL?: string; aimKg: string
  supps: { id: string; name: string; dose: string; when: string; days: number[]; since: string }[]
}
export type Goal = {
  id: string; name: string; kind: string; shelf: string; target: string; unit: string; base: string; from: number; lift: string; start: string
  due: string; entries: { id: string; date: string; n: number }[]; steps: { id: string; text: string; done: string }[]; photo: string; parent: string; year?: number
}
export type Goals = { goals: Goal[]; places: { id: string; name: string; when: string; photo: string; been: boolean }[] }
export type Me = { name?: string; photo?: string; unit?: string; weekly?: boolean; hide?: string[]; theme?: string; palette?: string }

export type Stores = { main: Main; learn: Learn; food: FoodStore; health: Health; goals: Goals; body: Record<string, string[]>; me: Me }
export type StoreName = keyof Stores
