# Daysbook 2027: how it works

30 December 2026. For up to 1,000 customers. Payments are left out for now. The app is built and runs on this Mac. To put it online, see [LAUNCH.md](LAUNCH.md).

## 1. The short version

- **App:** the React, TypeScript and Vite project already in this folder.
- **Backend:** the new AWS Amplify, which AWS launched in November 2026. Hosting, a Postgres 17 database, sign-in and a data API come in one plan. We run no servers.
- **Speed:** one request opens the whole app. Moving between pages sends nothing. Changes show at once and save in the background.
- **Cost:** $0 while we build and test. **1,000 active customers will not fit the free plan.** Expect about $45 to $65 a month.

### Why the free plan is not enough for 1,000 customers

| | Free (Basic) | Pro, $20 | Pro Plus, $45 | What 1,000 customers need |
|---|---|---|---|---|
| Database hours a month | 100 | 300 | 600 | Up to about 730, if someone is always active |
| Storage | 1 GB per database | 10 GB | 20 GB | 1.8 GB a year, measured, if everyone logs everything daily |
| Restore after a mistake | No | 7 days | 14 days | Needed |
| When the hours run out | **App stops until next month** | Stops, or $0.10 an hour if you allow it | Same as Pro | Must not stop |

The database sleeps after 5 minutes with no visitors, and sleeping is free. The free plan's 100 hours is about 3 hours awake a day. That suits a small test group, not a launch.

Pro is cheaper up to about 550 database hours a month, and Pro Plus is cheaper above that. With the database awake all month at the smallest size, Pro costs about $63 and Pro Plus about $58. Busy periods that need a bigger size cost more, so we set a spending cap.

## 2. Tech stack

| Part | Choice | Why |
|---|---|---|
| Screens | React 19, TypeScript, Vite | Already set up. The app is behind sign-in, so it doesn't need server-made pages |
| Moving between pages | React Router | One small app file per page, loaded when needed |
| Data in the browser | One small store of our own, saved to IndexedDB | Every page reads the same data, so there is nothing to fetch when changing page |
| Database | Amplify Postgres 17 | Your data is full of links and totals, which is what SQL is good at |
| API | Amplify data API plus our own SQL functions | No API code to write, host or pay for separately |
| Sign-in | Amplify auth: email and password. Google is not added yet | Included in the plan |
| Email, before launch | Amazon SES, not set up yet | The built-in sender stops at about 100 emails a day |
| 3D body | three.js, loaded only on Gym | Keeps the other pages light |
| Tests | Vitest, Playwright | Logic, whole screens, and data security |
| Releases, before launch | GitHub, then Amplify, not set up yet | Every change gets a preview address first |

**Looked at and not chosen**

- **DynamoDB:** cheap, but graphs, streaks and "best lift" would need totals kept by hand.
- **Aurora DSQL:** a good database with a free allowance, but we would have to build the API and sign-in ourselves.
- **Next.js:** adds a server that this app has no use for.

## 3. How it fits together

```mermaid
flowchart LR
  U[Browser: React app] -->|first visit| C[Amplify CDN]
  U --> Q[Saved copy: memory + IndexedDB]
  Q -->|only when missing or old| A[Data API]
  U -->|sign in| S[Amplify auth]
  A -->|runs as that user| P[(Postgres 17)]
  S --> P
  S -->|verify and reset emails| E[Amazon SES]
  G[GitHub] -->|preview, then production| C
```

**Opening the app:** the saved copy shows at once. If it is over 5 minutes old, one request brings what changed in the last weeks. The first time on a device, the same request brings everything.

**Changing something:** the screen changes at once. A moment later, all changes made together are sent as one save. Without a connection they wait in the browser and are sent later. If the database refuses a change, it is taken back and the user is told.

**Security:** the database checks the user on every row. Even if our app had a bug, one customer could not read another's data.

## 4. Requests

| Moment | Requests for data | Time in the database | Size sent |
|---|---|---|---|
| First time on a device, a full year | 1, `app_load` | 13 ms | 23 KB compressed |
| Opening again later | 1, `app_load` for recent weeks | 2 ms | 56 KB before compression |
| Opening again within 5 minutes | 0 | | |
| Pictures, first time on a device | 1 for every 8 pictures | Not measured | Up to 0.7 MB each |
| Pictures after that | 0 | | |
| Changing page | 0 | | |
| Any number of quick changes | 1, `save_changes` | Under 1 ms, 5 ms the first time | Only what changed |

Signing in always asks the server once, even if the saved copy is new. The sign-in service adds its own small requests when the app opens. There are no timers that check for updates, because they would keep the database awake, and that costs money.

## 5. Tables

The SQL is in [`migrations`](../migrations). There are 28 tables for customer data:

| Area | Table | One row is |
|---|---|---|
| **You** | `profiles` | A person's settings, theme and daily goals |
| | `photos` | One small picture |
| | `tasks` | One to-do |
| **Gym** | `workout_plans` | A plan with its repeating days |
| | `workout_days` | A day the user started or changed |
| | `workout_exercises` | One exercise on that day: sets, reps, weight, done |
| | `cardio` | One run, ride or walk |
| | `saved_workouts` | A workout to reuse on another day |
| | `exercise_muscles` | The muscles chosen for a custom exercise |
| **Books** | `books` | One book |
| | `reading_sessions` | One time they read |
| | `book_quotes` | One favourite line, with its page and their thought |
| **Learning** | `topics` | One topic, such as Spanish, with its sections and lessons |
| | `sprints` | A named stretch of time with chosen topics |
| | `tickets` | One piece of work, with notes, calendar time, and its sprint or the backlog |
| | `target_dates` | A date to be ready for, such as an exam or an interview |
| | `busy_times` | Hours taken every week, such as work or classes |
| | `study_sessions` | One time they studied |
| **Goals** | `goals` | A short, yearly or long goal. It can sit under a bigger one |
| | `goal_entries`, `goal_steps` | Progress, and steps to tick |
| | `places` | A place they want to visit |
| **Food** | `meal_items` | One food in one meal |
| | `custom_foods`, `saved_meals` | Their own foods, and meals to reuse |
| **Health** | `day_log` | One day: water, supplements taken |
| | `supplements` | One supplement and its schedule |
| | `body_entries` | Weight and height on one day |

One more table, `deletion_requests`, notes who deleted their account.

**Choices that matter**

- **Every key starts with the user.** The database goes straight to one person's rows, however many customers there are.
- **Past workouts are copies.** Changing a plan never changes what someone already did.
- **Future workouts are not stored.** They are worked out from the plan, so a year-long plan is one row.
- **Food numbers are copied onto each meal**, for the same reason.
- **Days are the user's own calendar date**, so streaks don't break when they travel.
- **Weight is always stored in kg and water in ml.** Pounds and litres are only for display.
- **Photos are shrunk and kept in the database for now.** That avoids a separate upload service. Move them to Amazon S3 if they pass about 3 GB.

## 6. Queries: no N+1

An N+1 problem is one query for a list, then one more for every item in it. Here there are only two calls, both in [the functions migration](../migrations/20261230190100_functions.sql):

- `app_load` reads each table once for one user and returns everything as one answer.
- `save_changes` writes any number of changed rows, one statement per table, all or nothing. Sending the same save twice changes nothing.

Totals, graphs and streaks are worked out in the browser from data it already has.

## 7. What was tested

**Speed**, on Postgres 17 on this Mac, with 1,000 people and a year of data each: 5 million rows, 916 MB.

| Check | Result |
|---|---|
| 60 requests a second for 20 seconds, mixed | No failures |
| Opening the app, under that load | 13 ms on average |
| Saving, under that load | 6 ms on average |
| Loading a full year, under that load | 178 ms on average, partly reading from disk |

**The production build**, in Chrome: sign-up, every page, sign-out and password reset.

**The whole app**, in Chrome against the local Amplify backend: a second device, two tabs, no connection, a refused change, password reset, clearing everything, account deletion, another person's data, every page on a phone, and every page with a new account.

**The design:** each page was compared with the original as pictures, in light, dark and phone size. Gym differs by the added "Save workout" button and the 3D body, and Profile by the added Account card. The other seven differ by 0.33% at most.

**Not tested:** the real Amplify service. This Mac is faster than the smallest Amplify database.

## 8. Steps to production

See [LAUNCH.md](LAUNCH.md).

## 9. Risks

| Risk | What we do |
|---|---|
| The new Amplify is about a month old | Everything is standard Postgres and React, so we can export the data and move |
| How it counts hours below the smallest size isn't clear from AWS's pages | Measure it with the test group before choosing a plan |
| The same thing is edited on two devices | The last save of the same item wins. Different items never overwrite each other |
| An active user's browser copy is cleared | Only changes not yet sent are lost. Everything else is in the database |

## Sources

- [Amplify pricing and limits](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html), [prices for extra usage](https://aws.amazon.com/amplify/pricing/), [quotas](https://docs.aws.amazon.com/amplify/latest/userguide/quotas-chapter.html)
- [How the backend works](https://docs.aws.amazon.com/amplify/latest/userguide/backend-how-it-works.html), [capacity and sleep](https://docs.aws.amazon.com/amplify/latest/userguide/backend-capacity.html), [security rules](https://docs.aws.amazon.com/amplify/latest/userguide/backend-rls.html), [database functions](https://docs.aws.amazon.com/amplify/latest/userguide/backend-data-api-rpc.html)
- [Aurora DSQL pricing](https://aws.amazon.com/rds/aurora/dsql/pricing/)
