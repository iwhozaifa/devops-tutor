# DevOps Tutor

A gamified learning platform for the DevOps foundations. Learners enroll, work through 14 days of lessons in two modules (Linux fundamentals and Git), complete hands-on tasks, take quizzes and a timed practice exam, and earn XP, levels, streaks and badges on a shared leaderboard. Admins see sign-ups, activity and an audit log.

Built with Next.js 16, TypeScript, PostgreSQL and Prisma, structured in three layers (pages and routes → services → repositories). The design, diagrams and test plan are in **[docs/REPORT.md](docs/REPORT.md)**.

## What you need

| Software | Version | Why |
| --- | --- | --- |
| Git | any | Download the code |
| Node.js | 20.9 or newer (22 recommended) | Runs the app, includes `npm` |
| Docker (with Docker Compose) | any recent | Runs PostgreSQL and the Mailpit email inbox, so nothing else has to be installed |
| *or, on Windows without Docker:* PostgreSQL | 16 | The database, installed directly (see [Windows without WSL](#windows-without-wsl)) |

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

**Windows (native, no WSL)**: see [Windows without WSL](#windows-without-wsl) below; it has its own install and run steps.

Check everything is installed:

```bash
git --version && node --version && npm --version && docker compose version
```

## Run it (Linux, macOS, WSL)

```bash
git clone https://github.com/iwhozaifa/scd-project.git
cd scd-project
npm install                       # installs packages and generates the Prisma client
cp .env.example .env
```

Open `.env` and replace the `AUTH_SECRET` value with a random secret. This prints one:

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

## Windows without WSL

Everything below runs in **PowerShell** (Start menu → "PowerShell"). You never open a Linux terminal. Run each line on its own: older PowerShell does not understand `&&`.

### 1. Install Git and Node.js

```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
```

Close and reopen PowerShell so the new commands are found. If `npm` then says *"running scripts is disabled on this system"*, allow it once for your user:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

### 2. Install the database: choose A or B

**A. Docker Desktop (recommended: also gives the Mailpit email inbox)**

```powershell
winget install --id Docker.DockerDesktop -e
```

Restart the PC, open Docker Desktop once and wait until it says the engine is running. Docker Desktop needs a virtualisation backend, which it sets up itself: on Windows 10/11 **Pro, Enterprise or Education** you can choose Hyper-V instead of WSL 2 in *Settings → General* (untick "Use the WSL 2 based engine"). On Windows **Home**, Docker Desktop always uses WSL 2 in the background, so if WSL is not allowed on your PC, use option B. Virtualisation must be enabled in the BIOS either way.

**B. PostgreSQL installed directly (no Docker, no WSL)**

```powershell
winget install --id PostgreSQL.PostgreSQL.16 -e --override "--mode unattended --superpassword postgres --serverport 5432"
$env:PGPASSWORD = "postgres"
& "C:\Program Files\PostgreSQL\16\bin\createdb.exe" -U postgres devtutor
```

This installs PostgreSQL 16 as a Windows service that starts automatically, with user `postgres` and password `postgres` (what `.env.example` expects), and creates the `devtutor` database. If you installed PostgreSQL before with a different password, change it in `DATABASE_URL` in `.env` instead. Option B has no Mailpit inbox, so emails are printed in the terminal (step 3).

### 3. Get the code and configure it

```powershell
git clone https://github.com/iwhozaifa/scd-project.git
cd scd-project
npm install
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Open `.env` in Notepad (`notepad .env`) and paste the printed value as `AUTH_SECRET="..."`.
**Option B only:** in the same file change `MAIL_TRANSPORT=mailpit` to `MAIL_TRANSPORT=log`. Verification and password-reset emails, with their links, are then printed in the terminal where `npm run dev` runs.

### 4. Create the tables, load the data and start the app

```powershell
docker compose up -d          # option A only: starts PostgreSQL and Mailpit
npx prisma migrate deploy
npm run db:seed
npm run db:seed-demo
npm run dev
```

Open http://localhost:3000. Next time only `npm run dev` is needed (with option A, start Docker Desktop and run `docker compose up -d` first).

### Tests on Windows

```powershell
npm run check
```

For integration tests, create a separate test database and point the tests at it:

```powershell
docker compose exec db psql -U postgres -c "CREATE DATABASE devtutor_test"      # option A
& "C:\Program Files\PostgreSQL\16\bin\createdb.exe" -U postgres devtutor_test  # option B (after $env:PGPASSWORD = "postgres")
$env:TEST_DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/devtutor_test"
npm run test:integration
```

The browser (end-to-end) tests are written for Linux and macOS: their setup uses `bash`, so on Windows run them in WSL, Linux or macOS. The app and all other tests work on native Windows.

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
