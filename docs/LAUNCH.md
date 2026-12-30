# Launch guide

The app is live at https://daysbook.space since 30 December 2026. This guide covers how it was put there and what is left before inviting customers. Steps marked **You** need your account, your money or your decision.

## 1. Put it on a test address

1. **You:** create an AWS account and sign in from the terminal:

   ```bash
   DYLD_LIBRARY_PATH=/opt/homebrew/opt/expat/lib aws login
   ```

2. **You:** choose a region near your customers. It is hard to change later. Backends run in N. Virginia, Ohio, Oregon, Mumbai, Sydney, Tokyo, Ireland, London and Stockholm.
3. Create the app. This command rewrites `amplify.jsonc`, so check afterwards that `spa_fallback` and the `auth` block are still there:

   ```bash
   scripts/amplify.sh create --region <your region>
   ```

4. Deploy. Without `--env` this goes to the preview environment, and applies the migrations:

   ```bash
   scripts/amplify.sh deploy
   ```

## 2. Check the test address

These could not be checked on this Mac:

- [ ] Sign up, sign out, sign in. Then close the browser and open it again: you should still be signed in
- [ ] Ask for a password reset, and check that the email arrives and its link opens the right address
- [ ] Open `/gym` directly, and reload it
- [ ] Use the app on a real phone
- [ ] Delete an account, then run `scripts/remove-deleted-accounts.sh backend --env preview`
- [ ] Repeat the load test on the Amplify database

## 3. Before real customers

- [ ] **You:** paid plan. The free plan has 100 database hours a month and the app stops when they run out. See [PLAN.md](PLAN.md)
- [ ] **You:** a spending limit, and extra usage allowed so the app does not stop
- [ ] Connect `daysbook.space`, registered until 30 December 2027. Sign-in trusts it by itself
- [ ] Own email server, such as Amazon SES. The shared one sends 100 emails a day at most
- [ ] Decide whether people must confirm their email. It is off now, so a mistyped address can't reset its password. Turn it on after the email server works
- [ ] **You:** privacy policy and terms. The app holds health data, so have a qualified person check them
- [ ] Practise one restore from a backup
- [ ] Alerts for errors, slow queries, database hours and storage

Then deploy to production:

```bash
scripts/amplify.sh deploy --env production
```

## 4. After launch

- **Deleted accounts:** a customer's data is erased at once, but their email and sign-in stay until you run this. The app tells them it takes about a week, so run it every week:

  ```bash
  scripts/remove-deleted-accounts.sh backend --env production
  ```

- **Database changes:** add new columns first and remove old ones in a later release. Going back a version does not undo database changes.
