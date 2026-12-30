import type { DashboardState } from "../types";

export const initialState: DashboardState = {
  dateLabel: "Wednesday, December 30, 2027",
  tasks: [
    { id: "t1", label: "Finish quarterly deck", done: true, tag: "Work" },
    { id: "t2", label: "Gym — push day", done: true, tag: "Health" },
    { id: "t3", label: "Cook dinner", done: false, tag: "Home" },
    { id: "t4", label: "Pack for Denver trip", done: false, tag: "Home" },
  ],
  workoutDone: true,
  workoutLabel: "Push day · 48 min",
  supplements: [
    { id: "s1", name: "Zinc", takenToday: true, streak: 14 },
    { id: "s2", name: "Vitamin D3", takenToday: true, streak: 31 },
    { id: "s3", name: "Magnesium", takenToday: false, streak: 6 },
    { id: "s4", name: "Omega-3", takenToday: false, streak: 2 },
  ],
  waterCups: 5,
  waterGoal: 8,
  foodLog: ["Oats + blueberries", "Grilled chicken bowl"],
  book: {
    title: "Atomic Habits",
    author: "James Clear",
    page: 211,
    pages: 320,
    quote: "You do not rise to the level of your goals. You fall to the level of your systems.",
  },
  people: [
    { id: "p1", name: "Mom", method: "called", when: "9:14 AM" },
    { id: "p2", name: "Alex", method: "texted", when: "12:40 PM" },
    { id: "p3", name: "Priya", method: "saw", when: "Yesterday" },
  ],
  goals: [
    { id: "g1", label: "Run a half marathon", progress: 13.2, target: 13.1, unit: "mi long run" },
    { id: "g2", label: "Read 24 books", progress: 17, target: 24, unit: "books" },
    { id: "g3", label: "Save for Japan trip", progress: 3400, target: 6000, unit: "$" },
  ],
};
