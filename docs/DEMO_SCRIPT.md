# Demo script (5 minutes)

**Before the demo:**
- Run `docker compose up -d` and `npm run db:seed-demo` (this resets the demo accounts).
- Run `npm run build && npm start`, or `npm run dev`.
- Open three tabs: the app at http://localhost:3000, Mailpit at http://localhost:8025, and `src/app/api/progress/day/route.ts` in your editor.
- In the team's original repository, have `git show v1-production:src/app/api/progress/day/route.ts` ready in a terminal (otherwise quote the before/after line counts from report section 4.1).

| Time | Do | Say |
| --- | --- | --- |
| 0:00 | Landing page | "DevOps Tutor teaches the DevOps foundations day by day: two modules, Linux and Git, with quizzes, tasks, projects and an exam, and gamification to keep learners coming back." |
| 0:20 | Log in as `demo@devops-tutor.local` | "This learner has done 5 days. The sidebar shows level, XP and a 5-day streak." |
| 0:40 | Dashboard → **Continue** | "The dashboard always names the next step." |
| 1:00 | Day 6: show resources and a task, then **Mark as Complete** | "Completing a day saves progress, awards 100 XP and extends the streak, all in one database transaction." |
| 1:30 | Take the Day 6 quiz; skip one question and press Submit | "Instead of a disabled button, it says which question is missing." Answer it and submit. |
| 2:00 | Results and XP toast | "Correct answers never reach the browser before you submit; the server grades the quiz. XP is awarded only on the first pass, enforced by a unique index." |
| 2:20 | Profile: badges, attempts | "Badges open on tap or keyboard focus too, not only on hover." |
| 2:40 | Leaderboard | "Total XP is always the sum of an append-only ledger." |
| 3:00 | Log out, **Forgot password**, open Mailpit | "Emails go to a local inbox, so the whole flow works offline." |
| 3:20 | Log in as `admin@devops-tutor.local` → `/admin`, Users, Audit | "Admin is a database role. Looking at learner data is itself written to the audit log." |
| 3:45 | Editor: old route vs new 10-line route | "Before: 73 lines doing HTTP, SQL, XP and streak rules. After: the route only does HTTP and calls a service; the service applies the rules; repositories are the only code that touches the database. ESLint fails the build if a page imports the database." |
| 4:30 | Terminal: `npm run check` | "72 unit tests run in under a second with no database, because services take fake repositories. 75 integration tests and 3 browser tests cover the rest, including one that proves the transaction rolls back." |

## Likely viva questions

- **Why three layers?** Each layer changes for one reason (HTTP, rules, storage). Rules can be tested without a database, and the lint rule makes the boundary checkable.
- **How do you stop double XP?** A unique index on (user, source, item) plus `INSERT ... ON CONFLICT DO NOTHING`, inside the same transaction as the progress write.
- **What if awarding XP fails?** The transaction rolls back the saved progress too. `tests/integration/transactions.test.ts` proves it, and its control case shows what happens without the transaction.
- **How would you add a new subject?** Drop a JSON folder into `prisma/seed/subjects/` and reseed. No code changes (Open/Closed).
- **Where is the Strategy pattern?** The email senders: `mailpit`, `file` and `log` share one interface and are picked by configuration.
- **How is the exam time limit enforced?** The server stores the start time and computes the time spent itself; a late or repeated submission gets 409. Reloading resumes the same clock.
- **What would you do with more time?** Save exam answers on the server, more modules, and redeploy the AWS setup preserved in tag `v1-production`.
