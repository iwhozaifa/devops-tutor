# DevOps Tutor: a gamified learning platform

**Software Construction and Development: semester project report**

| | |
| --- | --- |
| Course | [Course code and name] |
| Instructor | [Instructor name] |
| Team | [Team name] |
| Submitted | [Date] |

| Member | Roll number | Main contributions |
| --- | --- | --- |
| [Name] | [Roll no] | [e.g. service layer, tests] |
| [Name] | [Roll no] | [e.g. repositories, database design] |
| [Name] | [Roll no] | [e.g. UI and accessibility] |
| [Name] | [Roll no] | [e.g. report, diagrams, demo] |

---

## 1. Problem and goals

People who want to learn DevOps usually stitch together videos, blog posts and docs with no plan and no sense of progress. DevOps Tutor gives them a day-by-day course, checks understanding with quizzes, and keeps them coming back with XP, levels, streaks, badges and a leaderboard.

A learner signs up, enrolls in the **DevOps Engineering** subject and works through **14 days in two modules: Linux fundamentals and version control with Git**. Each day has curated resources, a quiz and hands-on tasks. There are two guided projects and a timed Kubernetes (CKA) practice exam as a stretch goal. An admin area shows sign-ups, activity and an audit log.

The goals for the semester were:

1. A working, demonstrable application that runs on any lab machine with no cloud account.
2. A clear **layered design** that applies the construction principles from the course.
3. Automated tests at three levels, with the important business rules tested without a database.
4. Documentation that matches the code.

## 2. Scope

| In scope | Out of scope (and why) |
| --- | --- |
| Sign-up, login, email verification and password reset (emails go to a local inbox) | Paid hosting, a CDN, cloud email |
| Enrolment, day progress, tasks, quizzes, a timed exam, guided projects | More subjects and modules: the content is data, so this is content work rather than construction work |
| XP, levels, streaks, badges, leaderboard | Real-time features (live leaderboard) |
| Admin overview, user search, analytics, audit log | Content editing in the browser (content is edited as JSON) |
| Data export and account deletion | Mobile apps |

**Scope decision.** An earlier version of the project also had production AWS infrastructure: about 2,600 lines of Terraform, deployment scripts and GitHub workflows for EC2, RDS, a load balancer, a firewall, CloudWatch alarms, Amazon SES and a monthly backup-restore drill. None of it could be run or marked on a lab PC, it cost money, and it hid the code this course is about. It was removed from the main branch. The full version is kept in the team's original repository under the tag `v1-production` and is listed under future work.

## 3. Technology

| Tool | What it does here | Why it was chosen |
| --- | --- | --- |
| Next.js 16 (App Router) | Serves the pages and the JSON API from one TypeScript project | One language and one project for front end and back end |
| TypeScript (strict) | Types on every function and every database row | Catches wrong field names and nulls before running |
| PostgreSQL 16 | Stores users, progress, XP | Relational data with real constraints and transactions |
| Prisma 7 | Typed database client and migrations | Generated types match the schema exactly |
| Zod | Validates request bodies and JSON columns | One schema gives both the runtime check and the TypeScript type |
| Auth.js | Sign-in, sessions, GitHub login | Standard, audited session handling |
| Tailwind CSS + shadcn/ui | Styling and base components | Consistent design without a custom CSS framework |
| Docker Compose | Starts Postgres and the Mailpit inbox locally | One command, nothing to install |
| Vitest, Playwright | Unit/integration tests; browser tests | Fast, TypeScript-native |

Versions are pinned exactly for `next` and the lint config. During the project, `npm audit` reported critical Next.js advisories (including remote code execution through image optimisation), so `next` was moved from 16.4.0 to the patched 16.5.3, and Prisma was aligned to 7.10.1.

## 4. Design

### 4.1 Layered architecture

The code is split into three layers. Each layer only calls the layer below it, and an ESLint rule (`no-restricted-imports` in `eslint.config.mjs`) fails the build if a page, component or service imports the database client directly.

```mermaid
flowchart TB
  subgraph L1["Layer 1 · Presentation: src/app, src/components"]
    direction LR
    UI["Client components<br/>quiz and exam players, forms"] -->|fetch JSON| Routes["API routes<br/>read input, call a service, return JSON"]
    Pages["Pages<br/>server components"]
  end
  subgraph L2["Layer 2 · Business rules: src/services"]
    direction LR
    W["Write services<br/>progress, assessment"] --> G[gamification]
    RM["Read models<br/>catalog, learner, admin"]
  end
  subgraph L3["Layer 3 · Data access: src/repositories"]
    direction LR
    R["content · progress · gamification · users · stats"]
  end
  DB[(PostgreSQL)]
  Lib["src/lib + src/config<br/>pure helpers, XP rules"]

  L1 ==> L2 ==> L3 ==> DB
  L2 -.-> Lib
```

| Layer | Folder | Responsibility | May import |
| --- | --- | --- | --- |
| Presentation | `src/app`, `src/components` | HTTP and rendering only | services, `lib` |
| Business rules | `src/services` | Enrolment checks, grading flow, XP, streaks, badges, transactions | repositories, `lib`, `config` |
| Data access | `src/repositories` | Every Prisma query, nothing else | the database client |

The effect is easiest to see on one route. Before, `POST /api/progress/day` was **73 lines doing four jobs**: authentication, database queries, XP rules and streak rules. After, it is **10 lines**:

```ts
export const POST = handleRoute("POST /api/progress/day", async (request: NextRequest) => {
  const userId = await requireUser();
  const { dayId, status } = await readBody(request, dayProgressSchema);
  return NextResponse.json(await progressService.updateDay(userId, dayId, status));
});
```

All ten API routes together went from 545 lines to 121.

### 4.2 Database design (ER diagram)

The schema has 28 tables. The two diagrams show the ones the learning flow uses; account, session, token, rate-limit and audit tables are left out for clarity.

**Course content** (loaded from the JSON seed files):

```mermaid
erDiagram
  SUBJECT ||--o{ MODULE : contains
  MODULE ||--o{ DAY : contains
  DAY ||--o{ RESOURCE : lists
  DAY ||--o{ DAILY_TASK : has
  DAY ||--o{ QUIZ : has
  QUIZ ||--o{ QUIZ_QUESTION : has
  SUBJECT ||--o{ CERTIFICATION : prepares
  CERTIFICATION ||--o{ EXAM : has
  EXAM ||--o{ EXAM_QUESTION : has
  SUBJECT ||--o{ PROJECT : has
```

**Learner data** (each row belongs to one user and points at one content item):

```mermaid
erDiagram
  direction LR
  USER ||--o{ ENROLLMENT : "enrolls (one per subject)"
  USER ||--o{ DAY_PROGRESS : "one per day"
  USER ||--o{ TASK_SUBMISSION : "one per task"
  USER ||--o{ QUIZ_ATTEMPT : "many"
  USER ||--o{ EXAM_ATTEMPT : "many"
  USER ||--o{ PROJECT_PROGRESS : "one per project"
  USER ||--o{ XP_LEDGER : "append-only"
  USER ||--o| STREAK : keeps
  USER ||--o{ USER_BADGE : "one per badge"
  BADGE ||--o{ USER_BADGE : "awarded as"
  USER { string id PK
    string email UK
    string passwordHash
    enum role
    int tokenVersion }
  XP_LEDGER { string userId FK
    enum source
    string sourceId
    int amount }
  STREAK { int currentStreak
    int longestStreak
    date lastActiveDate }
```

Key integrity rules are enforced by the database, not only by code:

- **One row per learner per item.** Unique pairs exist on (user, subject), (user, day), (user, task), (user, project) and (user, badge).
- **XP at most once.** `XpLedger` has a unique index on (user, source, sourceId) and is append-only, so total XP is always `SUM(amount)`. A double click, or two tabs submitting at once, cannot award XP twice.
- **No orphans.** Foreign keys cascade on delete, so deleting an account removes all of the learner's data.

### 4.3 Class diagram (services and repositories)

```mermaid
classDiagram
  direction LR
  class ProgressService {
    +enroll(userId, subjectId)
    +updateDay(userId, dayId, status)
    +submitTask(userId, taskId, status, notes)
    +completeProjectStep(userId, projectId, step)
  }
  class AssessmentService {
    +startExam(userId, examId) secondsLeft
    +examSecondsLeft(userId, examId)
    +submit(userId, Submission) SubmissionResult
  }
  class Gamification {
    +awardXp(userId, source, sourceId, amount, description) int
    +recordActivity(userId, now)
    +evaluateBadges(userId) Badge[]
    +afterPass(userId, xpAwarded) GamificationResult
  }
  class Repositories {
    +content: ContentRepository
    +progress: ProgressRepository
    +gamification: GamificationRepository
    +users: UserRepository
    +stats: StatsRepository
  }
  class UnitOfWork {
    <<function>>
    +inTransaction(work: Repositories => T) T
  }
  class XP_RULES {
    <<config>>
    dayComplete = 100
    projectStep = 50
    examPass = 1000
    +quizPassXp(score, passingScore)
  }
  class AppError {
    +status: number
    +message: string
  }
  ProgressService --> Repositories
  ProgressService --> UnitOfWork
  AssessmentService --> Repositories
  AssessmentService --> UnitOfWork
  ProgressService ..> Gamification : creates per transaction
  AssessmentService ..> Gamification : creates per transaction
  Gamification --> Repositories
  ProgressService ..> XP_RULES
  AssessmentService ..> XP_RULES
  ProgressService ..> AppError : throws
  AssessmentService ..> AppError : throws
```

Services are created by factory functions such as `createProgressService({ repos, inTransaction })`. The app passes the real repositories; the unit tests pass in-memory fakes. This is **dependency injection** without a framework.

### 4.4 Sequence diagram: submitting a quiz

```mermaid
sequenceDiagram
  actor L as Learner
  participant P as QuizPlayer (browser)
  participant R as POST /api/quizzes/:id/submit
  participant A as assessmentService
  participant C as contentRepository
  participant T as inTransaction
  participant G as gamification(tx)
  participant DB as PostgreSQL

  L->>P: answers the questions, clicks Submit Quiz
  P->>R: { answers }
  R->>R: requireUser() then readBody(quizSubmitSchema)
  R->>A: submit(userId, { kind: "quiz", id, answers })
  A->>C: findPublishedQuiz(id)
  C->>DB: SELECT quiz + questions
  A->>A: assertEnrolled, gradeAnswers (pure)
  A->>T: run in one transaction
  T->>DB: BEGIN
  A->>DB: INSERT QuizAttempt
  alt passed
    A->>G: awardXp(QUIZ_PASS, quizPassXp(score))
    G->>DB: INSERT XpLedger ... ON CONFLICT DO NOTHING
    A->>G: afterPass() evaluates badges, totals
    G->>DB: INSERT UserBadge / badge XP
  end
  T->>DB: COMMIT (or ROLLBACK if anything threw)
  A-->>R: { score, passed, results, gamification }
  R-->>P: 200 JSON (or { error } with 401/403/404)
  P-->>L: results, explanations, XP toast
```

### 4.5 Design principles used

| Principle or pattern | Where it is applied |
| --- | --- |
| **Layered architecture / separation of concerns** | `app` → `services` → `repositories`, enforced by ESLint (section 4.1) |
| **Single Responsibility (SRP)** | A route only does HTTP. A service only applies rules. A repository only queries. The profile page was split into `ProfileHeader`, `StatCard` and `AttemptTable` |
| **DRY** | Quiz and exam submission share one `assessmentService.submit`. One `requireUser()` replaces 19 copied login checks. One `handleRoute()` gives every route the same error handling. One `totalXp()` replaces four separate sums. One question grid in the exam player replaces a mobile and a desktop copy |
| **Open/Closed** | New subjects, days, quizzes, badges and projects are JSON files under `prisma/seed/`, added with no code change. A new badge type is one entry in `badgeTriggerSchema` and one case in `statFor` |
| **Dependency Inversion / Injection** | Services receive their repositories and unit of work as parameters, so tests replace them with fakes |
| **Repository pattern** | `src/repositories/*`: the rest of the code never sees SQL or Prisma |
| **Unit of Work** | `inTransaction(work)`: every write inside `work` commits together or rolls back together |
| **Strategy pattern** | Email senders (`mailpit`, `file`, `log`) share one `MailTransport` interface in `src/lib/mail/transports.ts`, chosen by configuration |
| **Pure functions** | `gradeAnswers`, `nextStreak`, `calculateLevel`, `quizPassXp` take plain values and return plain values, so they are easy to test |
| **Fail fast at boundaries** | Zod validates every request body and every JSON column, and environment variables are checked at start-up |
| **Single source of truth for rules** | Every XP number lives in `src/config/xpRules.ts` |

## 5. Implementation highlights

**Consistent errors.** Services throw `AppError(status, message)` (`src/lib/errors.ts`), for example `notFound("Quiz")` or `notEnrolled()`. `handleRoute` turns that into `{ "error": "Quiz not found" }` with status 404. An unexpected error is logged and returned as a generic 500, so internal details never reach the browser. The browser components show these messages inline next to the action.

**Transactions.** "Save progress, award XP, update streak" used to be three separate writes: if the second failed, the first stayed. Now it runs inside `inTransaction`. Because repositories are created *from* a client, the transaction passes its own client down, and every write joins it. The integration test `tests/integration/transactions.test.ts` makes the XP write fail on purpose and checks that the saved progress was rolled back. A control case shows that without the transaction the same failure leaves half-saved data.

**Type-safe JSON columns.** Quiz options, badge triggers, task hints and project steps are JSON columns. Before, they were forced into shape with `as unknown as` casts, so bad data failed silently. Now they are parsed with Zod schemas (`src/lib/content-schemas.ts`), and bad data fails with a clear message naming the badge or project. The same module strips correct answers (`publicOptions`) before questions are sent to the browser.

**Server-side exam clock.** Pressing "Start exam" stores the start time in an `ExamSession` row (one per learner and exam). On submit, the server works out the time spent from that row; the browser never reports it. A submission more than 60 seconds past the limit is refused with 409. The session is deleted in the same transaction as the attempt is saved, so a double click cannot save two attempts. Reloading the page shows "Continue exam" with the true time left, and the answers come back from the tab's `sessionStorage`. The browser timer counts down from the server's figure, so a wrong computer clock does not matter.

**Local email.** Verification and password-reset emails are delivered to a local **Mailpit** inbox (`docker compose up` starts it at `http://localhost:8025`). The sender posts to Mailpit's HTTP API with the built-in `fetch`, so no extra package was needed.

## 6. User experience and accessibility

A UX audit against WCAG 2.2 and common usability rules led to these fixes:

- **Contrast.** The delete-account button showed red text on red (a missing colour token). Rank and "you" highlights on the leaderboard were below 4.5:1.
- **Mobile.** The leaderboard and attempt history no longer cut off columns. Resource titles wrap instead of truncating to one letter. Inputs are 44 px tall with 16 px text, so phones don't zoom into them.
- **Clear next step.** The subject page now has "Continue with Day N", Projects and Practice exam; before, projects and exams could not be reached from it. The dashboard names the next day.
- **Feedback.** Every action shows server errors inline. Previously some failed silently or used `alert()`. The quiz no longer keeps Submit disabled; it says which questions are unanswered.
- **Keyboard and screen readers.** A skip link and `main` landmarks were added. Toggles have `aria-expanded`. Question grids are labelled ("Question 3, answered, flagged"). The exam confirmation is a native `<dialog>`, which traps focus and closes on Escape. Badges open on focus or tap, not only on hover. Passwords have a show/hide toggle.
- **Reduced motion.** The operating system's "reduce motion" setting turns off animations.

## 7. Security

- Passwords are hashed with bcrypt (cost 12). Login and registration are rate limited per IP and per email.
- Sessions are signed JWTs, and a password reset ends every older session.
- The user id always comes from the server session, never from the request body. Progress requires enrolment (403 otherwise).
- Every request body is validated with Zod, and Prisma parameterises all queries.
- A Content Security Policy with a per-request nonce blocks injected scripts.
- Admin is a database role, checked on every admin page, and admin actions are written to an audit log.
- Learners can export or delete their data.

## 8. Testing

### 8.1 Test plan

| Level | Tool | What is tested | Needs a database | Count |
| --- | --- | --- | --- | --- |
| Unit | Vitest | Pure helpers (grading, streaks, levels, XP rules, validation, env, CSP, mail senders), the HTTP helpers, and **every write service with in-memory fake repositories** (with a controllable clock for exam timing) | No | 72 |
| Integration | Vitest + Postgres | Every API route end to end, auth flows, rate limits, audit log, read models for every page, **transaction rollback**, the exam clock | Yes (Docker) | 75 |
| End to end | Playwright (Chromium) | Sign up; log in (wrong then right password); enroll, complete day 1, pass its quiz at 100 %, appear on the leaderboard | Yes | 3 |

Selected service test cases:

| Case | Expected | Test |
| --- | --- | --- |
| Complete a day | Progress saved, 100 XP, streak 1 | `progressService.test.ts` |
| Complete the same day twice | XP awarded once | `progressService.test.ts` |
| Not enrolled | 403 "Not enrolled", nothing saved | `progressService.test.ts`, `enrollment.test.ts` |
| Pass a quiz | Quiz XP = 50 + 2 per point above the pass mark (max +60) | `assessmentService.test.ts` |
| Fail a quiz | Attempt saved, no XP | `assessmentService.test.ts` |
| Exam submitted 754 s after starting | Attempt records 754 s, whatever the browser sends | `assessmentService.test.ts`, `api-routes.test.ts` |
| Exam submitted after limit + 60 s, never started, or twice | 409, nothing saved | `assessmentService.test.ts`, `api-routes.test.ts` |
| Page reloaded during an exam | Same clock resumes; an expired exam restarts fresh | `assessmentService.test.ts` |
| Badge trigger met | Badge and its XP awarded once | `gamificationService.test.ts` |
| Malformed badge JSON | Clear error naming the badge | `gamificationService.test.ts` |
| XP write fails mid-transaction | Progress rolled back | `transactions.test.ts` |
| Quiz page data | No correct answers sent to the browser | `read-models.test.ts` |

### 8.2 Results

All 150 automated tests pass. Coverage over `src/lib`, `src/services`, `src/repositories` and `src/config` is **93.9 % of lines and 92.8 % of functions**, above the project's minimum of 82 %.

### 8.3 Manual test checklist (demo rehearsal)

| # | Step | Expected |
| --- | --- | --- |
| 1 | Register a new account | Lands on dashboard; a verification email appears in Mailpit |
| 2 | Open the link from Mailpit | "Email confirmed"; banner disappears |
| 3 | Enroll in DevOps Engineering | Subject page shows "Start Day 1" |
| 4 | Mark Day 1 complete | "Day Completed"; sidebar XP +100, streak 1 |
| 5 | Take the Day 1 quiz with one question unanswered | Message names the missing question |
| 6 | Answer all and submit | Score, explanations, XP toast |
| 7 | Open the leaderboard | Learner listed with their XP |
| 8 | Forgot password → open email in Mailpit → set new password | Old password stops working |
| 9 | Log in as admin | Overview, users, analytics and audit log load |
| 10 | Repeat 3–6 on a phone-sized window | Nothing cut off; all buttons reachable |
| 11 | Start the practice exam, answer one question, reload | "Continue exam" with the time still running; the answer is still there |

## 9. Limitations

- **Content.** Only two modules (14 days), one practice exam and two projects exist. The practice exam covers Kubernetes, which the current days do not teach yet.
- **Exam answers on another device.** The clock is on the server, but answers in progress are kept only in the browser tab, so continuing on a different device starts with empty answers.
- **Admin analytics page** still shapes some data inside the page instead of in `adminService`.
- **Authentication code** (`src/lib/auth-actions.ts`, `tokens.ts`, `rate-limit.ts`, `audit.ts`) still queries the database directly. Auth.js needs a Prisma adapter, so these stay in `lib` as infrastructure; the layering rule applies to pages, components and services.
- **Dev tooling advisory.** `npm audit` still reports one advisory in `effect`, a dependency of the Prisma command-line tool. It never handles user input, and the suggested fix would downgrade Prisma by a major version.
- **E2E on Linux** needs the browser's system libraries (`sudo npx playwright install-deps chromium`).

## 10. Future work

- Restore the production deployment from tag `v1-production` (Terraform for EC2/RDS/ALB/WAF, SES email, CloudWatch alarms, restore drills) once there is a budget and a need.
- Add the Docker, Kubernetes, CI/CD and cloud modules the platform was designed for (JSON content only).
- Save exam answers on the server as they are given, so an exam can be continued on another device.
- Browser-based content editing for admins.

---

## Appendix A: Decisions and justifications

| Decision | Justification |
| --- | --- |
| Remove AWS infrastructure (kept in the original repository, tag `v1-production`) | Cannot be run or marked on a lab PC, costs money, and is not software construction. Keeping it in Git preserves the work |
| Keep Next.js, Prisma, Auth.js, Tailwind | The app is built on them; replacing any of them is a rewrite with no learning gain |
| Three layers with a lint rule | Layering is a core course topic, and a rule makes it verifiable instead of a convention |
| Repositories built from a client (`createRepositories(client)`) | One shape works both outside and inside a transaction, so transactions need no special code |
| Factories for write services, plain functions for read models | Write services hold the rules and need fakes in tests; read models only shape data and are tested against a real database |
| Merge quiz and exam submission | About 80 % identical; a fix in one copy would have been missed in the other |
| All XP numbers in `xpRules.ts` | One file to explain, change and test. Content-owned rewards (task, project, badge XP) stay in the content |
| `AppError` + `handleRoute` | Before, only 3 of 10 routes had error handling and response shapes differed |
| Zod for JSON columns | Replaces unsafe casts; bad seed data fails loudly at the boundary |
| Mailpit for email (instead of Resend or Supabase) | Works offline with one container. Resend needs an account, API key and internet; the Supabase CLI would add a whole extra stack just for its bundled Mailpit |
| Mailpit sender uses `fetch`, not an SMTP library | No new dependency for about 10 lines |
| Keep email verification, password reset, export, deletion | Working, tested features. With a local inbox they demo well and show security thinking |
| Delete `/api/health/ready`, keep `/api/health` | The `ready` path only served the AWS load balancer; Playwright still waits on `/api/health` |
| Exam clock on the server (`ExamSession` table) | A browser-reported time can be faked and reloading reset the exam. One small table fixes both and also blocks double submission |
| "Start exam" screen before the clock runs | Otherwise just opening the page would start the clock |
| Split `ExamPlayer` into intro, question grid, confirm dialog and timer | Each file has one job; the player went from about 370 lines to 330, with the rest in four focused components |
| `allowScripts` in `package.json` | npm 11 blocks dependency install scripts until approved; approving the four the project needs (Prisma engines, esbuild, the lint resolver) removes the warning on a fresh install |
| Upgrade Next.js 16.4.0 → 16.5.3 despite pinning | Critical published advisories (remote code execution, denial of service) affect features the app uses |
| Trim end-to-end tests to 3 flows | They are slow and need a browser. Their other cases are covered by integration tests, and the 3 flows prove the core journey |
| Raise the coverage scope to services and repositories | Moving code out of pages made it measurable; the floor stays at 82 % and is exceeded |
| Demo seed through the real services | XP, streaks and badges in the demo follow the real rules, so the demo never shows impossible data |
| Honest subject description | The site promised Kubernetes and cloud; the description now says what exists |
| Untrack `.claude/settings.local.json` but keep the file | Personal tool settings do not belong in a shared repository, and deleting the file would lose the owner's settings |

## Appendix B: Running the project

See `README.md`. In short: `npm install`, `cp .env.example .env` (set `AUTH_SECRET`), `docker compose up -d`, `npx prisma migrate deploy`, `npm run db:seed && npm run db:seed-demo`, `npm run dev`.
