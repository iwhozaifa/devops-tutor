# DevOps Tutor

A gamified learning platform for the DevOps foundations. Learners enroll, work through 14 days of lessons in two modules (Linux fundamentals and Git), complete hands-on tasks, take quizzes and a timed practice exam, and earn XP, levels, streaks and badges on a shared leaderboard. Admins see sign-ups, activity and an audit log.

Built with Next.js 16, TypeScript, PostgreSQL and Prisma, structured in three layers (pages and routes → services → repositories). The design, diagrams and test plan are in **[docs/REPORT.md](docs/REPORT.md)**.

## What you need

| Software | Version | Why |
| --- | --- | --- |
| Git | any | Download the code |
| Node.js | 20.9 or newer (22 recommended) | Runs the app, includes `npm` |
| Docker (with Docker Compose) | any recent | Runs PostgreSQL and the Mailpit email inbox, so nothing else has to be installed |

No cloud account, API key or paid service is needed. Ports 3000 (app), 5432 (database) and 8025 (email inbox) must be free.

### Install the software

**Ubuntu / Debian / WSL2**

```bash
sudo apt update && sudo apt install -y git curl
# Node.js 22 through nvm (no sudo needed for npm afterwards)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.nvm/nvm.sh && nvm install 22
# Docker Engine + Compose plugin
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER     # then log out and back in (or run: newgrp docker)
```

On Windows with WSL2 you can instead install Docker Desktop on Windows and turn on *Settings → Resources → WSL integration*.

**macOS** (with [Homebrew](https://brew.sh))

```bash
brew install git node@22
brew install --cask docker        # then open Docker Desktop once so the engine starts
```

**Windows** (PowerShell)

```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id Docker.DockerDesktop -e   # restart, then start Docker Desktop
```

Check everything is installed:

```bash
git --version && node --version && npm --version && docker compose version
```

## Run it

```bash
git clone https://github.com/iwhozaifa/scd-project.git
cd scd-project
npm install                       # installs packages and generates the Prisma client
cp .env.example .env              # Windows PowerShell: copy .env.example .env
```

Open `.env` and replace the `AUTH_SECRET` value with a random secret. This prints one (works on every OS):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Then start the database and email inbox, create the tables, load the course and the demo accounts, and start the app:

```bash
docker compose up -d              # PostgreSQL on :5432, Mailpit inbox on :8025
npx prisma migrate deploy         # create the database tables
npm run db:seed                   # load the course content
npm run db:seed-demo              # create the demo accounts below
npm run dev                       # open http://localhost:3000
```

Next time, only `docker compose up -d` and `npm run dev` are needed. To stop: press Ctrl+C, then `docker compose down` (the data is kept; `docker compose down -v` deletes it).

Demo accounts (password `demo-password-123` for all of them):

| Email | Role | State |
| --- | --- | --- |
| `demo@devops-tutor.local` | Learner | 5 days done, 4 quizzes passed, a 5-day streak, a project in progress |
| `admin@devops-tutor.local` | Admin | Opens the admin panel at `/admin` |
| `sam@devops-tutor.local`, `alex@devops-tutor.local` | Learners | Fill the leaderboard |

Emails (verification and password reset) arrive in the local inbox at **http://localhost:8025**. To make another account an admin, run `npm run admin:promote -- <email>`.

## Test it

```bash
npm run check                   # lint + typecheck + unit tests (no database needed)

# Integration tests use a separate, disposable database
docker compose exec db psql -U postgres -c "CREATE DATABASE devtutor_test"
TEST_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/devtutor_test" npm run test:integration

# Browser tests: build once, then run against another disposable database
docker compose exec db psql -U postgres -c "CREATE DATABASE devtutor_e2e"
npx playwright install chromium   # Linux may also need: sudo npx playwright install-deps chromium
npm run build
E2E_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/devtutor_e2e" npm run test:e2e
```

| Level | Count | What it covers |
| --- | --- | --- |
| Unit | 72 | Pure rules (grading, streaks, XP), HTTP helpers, every service using in-memory fake repositories |
| Integration | 75 | Every API route, authentication, read models, transaction rollback, the server-side exam clock |
| End to end | 3 | Sign up, log in, enroll → complete a day → pass a quiz → leaderboard |

`npm run test:coverage` runs unit and integration tests together (needs `TEST_DATABASE_URL`) and fails below 82 % line coverage. It is currently 93.9 %.

## Project structure

```
src/
  app/            Layer 1: pages and API routes (HTTP only: read input, call a service, return JSON)
  components/     React components (quiz/exam players, curriculum, profile, layout)
  services/       Layer 2: business rules (progress, assessment, gamification) and page read models
  repositories/   Layer 3: the only code that touches the database (enforced by ESLint)
  config/         xpRules.ts: every XP amount in one place
  lib/            Pure helpers: grading, validation, errors, HTTP wrapper, auth, mail senders
prisma/
  schema.prisma   28 tables
  seed/           Course content as JSON (subjects, days, quizzes, exams, projects, badges)
tests/            Integration tests and helpers
e2e/              Playwright tests
scripts/          seed-demo.ts, promote-admin.ts
docs/             REPORT.md (design, diagrams, testing), DEMO_SCRIPT.md
```

## Adding content

Content is data, not code. Add a folder under `prisma/seed/subjects/` (copy the structure of `devops/`: `subject.json`, `modules/*/day-NN.json`, `exams/`, `projects/`) and run `npm run db:seed`. The new subject appears with no code change.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run check` | Lint, typecheck and unit tests |
| `npm run test:integration` / `test:e2e` / `test:coverage` | See "Test it" |
| `npm run db:migrate` | Create a new migration after changing the schema |
| `npm run db:seed` / `db:seed-demo` | Load the course content / the demo accounts |
| `npm run db:studio` | Browse the database |
| `npm run admin:promote -- <email>` | Make a user an admin (`--demote` to undo) |

## History

The production AWS deployment from earlier in the project (Terraform, CI/CD, monitoring, backup drills) is not part of this repository; it is kept in the team's original repository under the tag `v1-production`. See the report's "Scope" and "Future work" sections.

## License

MIT
