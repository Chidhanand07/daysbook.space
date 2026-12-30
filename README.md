# Daysbook 2027

A personal dashboard for gym, books, learning, goals, food and health. React and TypeScript, with AWS Amplify for sign-in, the database and hosting.

## Run it on this Mac

Docker must be running, and Node 24 installed. Then:

```bash
npm start
```

- App: http://localhost:5173
- Emails the app sends, such as password resets: http://localhost:8025
- Database console: http://localhost:54323

Create an account on the sign-up page. Accounts made here exist only on this computer.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Starts the backend and the app |
| `npm test` | Checks how data is converted and split for saving |
| `npm run test:e2e` | Runs the app in Chrome. Needs `npm start` running |
| `npm run build` | Checks types and makes the production files in `dist` |
| `npm run lint` | Looks for common mistakes |
| `scripts/amplify.sh local reset --yes` | **Erases all local accounts and data**, then applies the migrations again |
| `scripts/remove-deleted-accounts.sh local` | Removes the sign-in of people who deleted their account |

Use `scripts/amplify.sh` instead of `aws amplifygen3` on this Mac. It sets up two things the command needs.

## Where things are

| Folder | Contents |
|---|---|
| `src/pages` | The pages. Learning draws topics, board and calendar from `src/pages/learning` |
| `src/design` | Code and styles the pages share |
| `src/data` | Loading, saving, the copy kept in the browser |
| `src/app` | Sign-in, navigation, account, first-time setup |
| `migrations` | Tables and database functions |
| `tests` | All tests |
| `design` | The original design, and older files |
| `docs` | [How it works](docs/PLAN.md) and [how to launch it](docs/LAUNCH.md) |

## Rules to keep

- All data goes through `src/data/store.ts`. A page never sends its own request.
- Never edit a migration that has been deployed. Add a new file.
- A new table needs `user_id`, row level security and a line in `src/data/rows.ts`.
