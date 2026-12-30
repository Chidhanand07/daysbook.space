export type Section = "task" | "health" | "reading" | "people" | "goal";

export interface Task {
  id: string;
  label: string;
  done: boolean;
  tag?: string;
}

export interface Supplement {
  id: string;
  name: string;
  takenToday: boolean;
  streak: number;
}

export interface PersonContact {
  id: string;
  name: string;
  method: "called" | "texted" | "saw";
  when: string;
}

export interface Goal {
  id: string;
  label: string;
  progress: number;
  target: number;
  unit: string;
}

export interface DashboardState {
  dateLabel: string;
  tasks: Task[];
  workoutDone: boolean;
  workoutLabel: string;
  supplements: Supplement[];
  waterCups: number;
  waterGoal: number;
  foodLog: string[];
  book: { title: string; author: string; page: number; pages: number; quote: string };
  people: PersonContact[];
  goals: Goal[];
}
