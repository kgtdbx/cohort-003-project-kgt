# Cadence Exploration Log

A running Q&A log of my explorations on the Cadence course platform, documented as prep for the AI Hero "Claude Code for Real Engineers" cohort (April 2026).

---

## Q001 — What is this codebase?

**Date:** 2026-03-24
**Tags:** #overview #architecture

Cadence is a full-stack course platform (mini-Udemy) built with React Router 7, TypeScript, SQLite, and Drizzle ORM. It has 17 database tables, 13 services, 25+ route components, and supports features like course purchasing, PPP (Purchasing Power Parity) pricing, quizzes, video tracking, team purchases with coupons, and role-based access (Student/Instructor/Admin). Full architecture documented in `docs/architecture.md`.

---

## Q002 — Do the login/signup and "Enroll Now" links actually work?

**Date:** 2026-03-24
**Tags:** #auth #enrollment #ui

Yes, they all work:

- **Sign Up** — Enter any name + email. Creates a new Student account and logs you in.
- **Login** — Enter an existing seeded email (no password). Email-only auth for simplicity.
- **Enroll Now** — Works for free courses (direct enrollment). Paid courses go through a purchase page (simulated, no real payment processor).

Seeded users to test with:

- `alex.rivera@ralph.dev` — Admin (sees everything)
- `sarah.chen@ralph.dev` — Instructor (can create/edit courses)
- `emma.wilson@student.dev` — Student (can browse/enroll)

---

## Q003 — Is there real user data like emails in the repo?

**Date:** 2026-03-24
**Tags:** #seed-data #security

No real data. The `@ralph.dev` and `@student.dev` domains are fictional. The seed script (`scripts/seed.ts`) generates hardcoded fake users every time you run `pnpm db:seed`. The actual database (`data.db`) is in `.gitignore` and never committed. Nothing sensitive in the repo — it's all sample data for development.

---

## Q004 — This is a full working site without real auth?

**Date:** 2026-03-24
**Tags:** #overview #auth #scope

Yes. Cadence is a fully functional course platform with real business logic. What's real: database operations, enrollment/unenrollment, progress tracking, quiz scoring/grading, PPP pricing calculations, team purchases, coupon generation/redemption, video watch tracking, role-based access control, course CRUD with drag-drop reordering. What's simulated/missing: authentication (email only, no passwords or OAuth), payments (no Stripe, just records transactions), email notifications (placeholder, nothing sent), video hosting (YouTube embeds only). It's intentionally built this way as an exercise repo — complex enough for real engineering practice without third-party integration overhead.

---

## Q005 — What is the `pnpm dev` background task showing in the terminal?

**Date:** 2026-03-24
**Tags:** #dev-server #vite #tooling

That's the Vite development server running in the background, keeping the app alive at `http://localhost:5173`. The output messages are normal:

- **"new dependencies optimized"** — Vite pre-bundles libraries (lucide-react, radix-ui, zod, marked, shiki, etc.) the first time they're needed. One-time optimization for faster page loads.
- **"optimized dependencies changed. reloading"** — Browser auto-refreshes after each optimization.
- **"hmr update /app/app.css"** — Hot Module Replacement. Vite detected a CSS file change and pushed it to the browser live without a full page reload.

This is just the dev server doing its job. Leave it running while exploring the app.

---

## Q006 — Where does `pnpm db:seed` / `pnpm db:migrate` write to? How do you know which database?

**Date:** 2026-03-24
**Tags:** #database #sqlite #config

Two files configure the database:

1. **`drizzle.config.ts:8`** — `url: "./data.db"` — used by migrations and seeding.
2. **`app/db/index.ts:5`** — `new Database("data.db")` — used by the running app.

Both point to `data.db`, a single SQLite file in the project root. That's the entire database — no server, no connection string, no credentials. Just a file on disk. It's in `.gitignore` so it's never committed.

## Q007 — Can you use Oracle database with this project?

**Date:** 2026-03-24
**Tags:** #database #oracle #drizzle

No, not without significant rework. Drizzle ORM supports SQLite, PostgreSQL, and MySQL — no Oracle support. The schema (`app/db/schema.ts`) uses SQLite-specific builders (`sqliteTable`), and the driver (`better-sqlite3`) is SQLite-only. PostgreSQL would be the closest swap if needed, requiring changes to the config, driver, schema (to `pgTable`), and regenerated migrations. For this course, SQLite is the right choice — zero setup, just a file, perfect for local development.

---

## Q008 — Why does `pnpm -v` prompt to download outside the project but not inside?

**Date:** 2026-03-24
**Tags:** #pnpm #corepack #tooling

Corepack is directory-specific. It reads the `packageManager` field in `package.json` to decide which pnpm version to use. This project pins `"pnpm@9.12.3"` in `package.json:69`. So:

- **Inside the project directory** — Corepack uses 9.12.3 (already downloaded), no prompt.
- **Outside the project** (e.g., `~`) — No `package.json`, so Corepack tries to download the latest (10.33.0) and asks for confirmation.

They don't conflict. Corepack switches automatically based on where you are. Confirmed: running `pnpm -v` inside the project returns `9.12.3` silently.

---

## Q009 — What are the `data.db-shm` and `data.db-wal` files?

**Date:** 2026-03-24
**Tags:** #database #sqlite

These are SQLite's Write-Ahead Log files, created when the dev server is running:

- **`data.db`** (139KB) — the main database file
- **`data.db-wal`** — Write-Ahead Log, buffers writes before flushing to the main file
- **`data.db-shm`** — Shared memory file, used for coordinating concurrent access

These are temporary and managed by SQLite automatically. They appear because `app/db/index.ts` sets `journal_mode = WAL` for better performance. They'll be cleaned up when the dev server stops.

---

## Q010 — What is `course.md` in the project root?

**Date:** 2026-03-24
**Tags:** #course #content #structure

It's the **entire course content** (313KB, 387 lines) in XML format — all 8 sections, 56 lessons, with full video transcripts embedded as text. Essentially the full course textbook sitting in the repo. Structure:

| Section | Title                       | Lessons | Focus                                                                   |
| ------- | --------------------------- | ------- | ----------------------------------------------------------------------- |
| 01      | Before We Start             | 7       | Repo setup, model choice (Opus 4.6), subscription, Discord              |
| 02      | Getting to Know Claude Code | 6       | Sessions, prompting, IDE, rewind, bash, permissions                     |
| 03      | Day 1: Fundamentals         | 8       | LLM constraints, subagents, codebase exploration, context management    |
| 04      | Day 2: Steering             | 6       | CLAUDE.md, progressive disclosure, skills, automatic memory             |
| 05      | Day 3: Planning             | 6       | PRDs, multi-phase plans, tracer bullets, executing plans                |
| 06      | Day 4: Feedback Loops       | 7       | Do Work skill, pre-commit hooks, TDD red-green-refactor                 |
| 07      | Day 5: Ralph                | 9       | Autonomous loops, HITL vs AFK, Docker sandboxing, GitHub Issues backlog |
| 08      | Day 6: HITL Patterns        | 10      | Kanban, research, prototyping, designing codebases AI loves             |

Key insights: Model recommendation is Opus 4.6 on 5X Max. Ralph is a shell script (`once.sh` for HITL, `afk.sh` for autonomous) that loops Claude Code against a task backlog. The course builds a skill library: write-a-prd, prd-to-plan, do-work, prd-to-issues, improve-my-codebase, kanban.

---

## Q011 — What is HITL?

**Date:** 2026-03-24
**Tags:** #terminology #ralph #workflow

**HITL = Human In The Loop** — a human is actively involved, reviewing, approving, and guiding decisions. The opposite is **AFK = Away From Keyboard** — the AI runs fully autonomously without human oversight.

In the course context:

- **HITL tasks** — things needing human judgment/taste: research, prototyping, QA, planning
- **AFK tasks** — grunt work AI handles alone: implementing features, fixing bugs, refactoring

The course teaches you to categorize tasks into HITL vs AFK, then let Ralph (the autonomous agent) handle the AFK ones while you focus on the HITL ones. Day 5 and Day 6 are built around this distinction.

---

## Q012 — What does Ralph need installed? Do I have everything?

**Date:** 2026-03-24
**Tags:** #ralph #dependencies #setup

Ralph requires 3 dependencies:

- **Claude Code CLI** — installed (v2.1.76)
- **Docker Desktop** — installed (v28.3.2)
- **jq** (JSON processor) — installed (v1.8.1, via `brew install jq`)

`once.sh` (HITL) only needs Claude CLI. `afk.sh` (AFK) needs all three. Had to fix Homebrew permissions (`sudo chown -R krl /usr/local/Homebrew ...` and `/usr/local/var/homebrew/tmp /usr/local/Cellar`) before jq would install on macOS 13 (Ventura).

---

## Q013 — What exactly is Ralph?

**Date:** 2026-03-24
**Tags:** #ralph #autonomous #day5

Ralph is the autonomous AI coding agent loop from Day 5. It's just 3 files in `ralph/`:

- **`prompt.md`** — Instructions: read PRD/plan, explore repo, implement one task, run tests + typecheck, commit, stop if no tasks remain.
- **`once.sh`** — HITL mode. Runs Claude once with a PRD, you watch and approve. Usage: `./ralph/once.sh "your PRD here"`
- **`afk.sh`** — AFK mode. Runs Claude in a loop inside Docker sandbox for N iterations, fully autonomous. Stops on "NO MORE TASKS" or iteration limit.

It's not a product or library — just two shell scripts that call the Claude CLI in a loop. The name "Ralph" is what Matt Pocock calls this pattern.

---

## Q014 — Does the Docker sandbox need dependencies installed inside it?

**Date:** 2026-03-24
**Tags:** #ralph #docker #sandbox

No. `docker sandbox run claude .` is a special Docker Desktop feature that spins up a pre-built container with Claude Code and common tools (Node.js, etc.) already installed, mounts your project directory into it, and runs Claude inside. You don't manually install anything in the container.

The sandbox exists for **safety** — when Ralph runs AFK, it uses `--dangerously-skip-permissions` so Claude doesn't prompt for approval on every action. The Docker container ensures destructive actions only affect the container, not your real system.

Note: `docker sandbox` may require a newer Docker Desktop version. The current install (v28.3.2) doesn't have it yet — may need to update when Day 5 arrives. The course will walk through setup.

---

## Q015 — Docker Desktop says 4.43.2 is the latest, but sandbox needs 4.58+?

**Date:** 2026-03-24
**Tags:** #docker #sandbox #macos #blocker

`docker sandbox` requires Docker Desktop 4.58+. However, this machine is a **MacBook Pro 2017** (Intel i7, 16GB RAM) running **macOS 13 Ventura** — the maximum OS Apple supports for this hardware. Docker Desktop 4.43.2 is the newest version available for macOS 13. The sandbox feature (microVM isolation, released Jan 2026) likely requires macOS 14+.

---

## Q016 — What are my alternatives for Ralph AFK without Docker sandbox?

**Date:** 2026-03-24
**Tags:** #ralph #docker #workaround #blocker

Four options:

1. **Run without Docker** — Modify `afk.sh` to call `claude` CLI directly instead of `docker sandbox run claude`. Less safe (no isolation) but works. Risk is low on a personal dev machine.
2. **Use a cloud VM** — Spin up a Linux VM (GitHub Codespaces, AWS EC2, etc.) with a newer OS where Docker sandbox works.
3. **Use `once.sh` only (HITL)** — Skip AFK loop, run Ralph one task at a time with human oversight. No sandbox needed. The concepts are the same.
4. **Ask on course Discord** — Other students may have the same issue. Matt Pocock or TAs may have an official workaround.

Options 1 or 3 are the most practical. Won't be blocked from learning — concepts are the same regardless of Docker wrapping.

---

## Q017 — Modified `afk.sh` to remove Docker sandbox dependency

**Date:** 2026-03-24
**Tags:** #ralph #docker #workaround #modification

Created backup at `ralph/afk.sh.bak` (original with Docker sandbox). Modified `ralph/afk.sh` to call `claude` CLI directly instead of `docker sandbox run claude .`. Added `--dangerously-skip-permissions` flag since that's what the sandbox was providing (no approval prompts during autonomous runs). Original Docker command preserved as comments in the file so it can be swapped back if Docker sandbox becomes available later.

Key change: `docker sandbox run claude . --` replaced with `claude --dangerously-skip-permissions`. Everything else (jq parsing, iteration loop, "NO MORE TASKS" exit condition) stays the same.

---

## Q018 — Glossary: What are all these technology components?

**Date:** 2026-03-25
**Tags:** #glossary #beginner #tooling #fundamentals

**TypeScript** — A programming language built on top of JavaScript. It adds "types" — labels that tell you what kind of data a variable holds (string, number, etc.). This catches bugs before your code runs. Browsers can't run TypeScript directly, so it must be converted (transpiled) to plain JavaScript first. Files end in `.ts` (logic) or `.tsx` (UI with HTML-like syntax). Site: https://www.typescriptlang.org

**JavaScript** — The language browsers natively understand. All web interactivity runs on JavaScript. TypeScript is essentially JavaScript with safety guardrails added on top. Site: https://developer.mozilla.org/en-US/docs/Web/JavaScript

**React** — A library for building user interfaces. Instead of writing raw HTML, you write "components" — reusable building blocks (a button, a card, a sidebar) that React assembles into a page. Created by Facebook/Meta. Site: https://react.dev

**React Router** — A framework built on top of React that handles navigation (going from `/courses` to `/courses/intro-to-python`) and server-side rendering. In this project it also handles the server — loading data, processing form submissions, etc. Think of it as the glue between the browser and the server. Site: https://reactrouter.com

**SSR (Server-Side Rendering)** — Instead of sending an empty page and letting JavaScript build it in the browser, the server builds the full HTML first and sends it ready-made. Faster initial load, better for search engines.

**Node.js** — A runtime that lets you run JavaScript/TypeScript outside of a browser (on your computer, on a server). The dev server, build tools, and database access all run on Node.js. Site: https://nodejs.org

**npm / pnpm** — Package managers. They download libraries (other people's code) from the internet and put them in `node_modules/`. `pnpm` is a faster, more disk-efficient alternative to `npm`. Both read `package.json` to know what to install. Sites: https://www.npmjs.com / https://pnpm.io

**package.json** — The project's manifest. Lists every dependency (library) the project needs, plus scripts you can run (`pnpm dev`, `pnpm db:seed`, etc.). Think of it as the project's recipe card.

**node_modules/** — The folder where all downloaded dependencies live. It can be huge (hundreds of MB). Never committed to git — regenerated from `package.json` by running `pnpm install`.

**Vite** — A development server and build tool. When you run `pnpm dev`, Vite starts a local web server, watches your files for changes, and instantly updates the browser (HMR). For production builds, it bundles everything into optimized files. Pronounced "veet" (French for "fast"). Site: https://vite.dev

**HMR (Hot Module Replacement)** — When you save a file, Vite pushes just the changed code to the browser without a full page reload. You see your changes instantly — no refresh, no losing page state.

**esbuild** — An extremely fast code transformer written in Go. Vite uses it to convert TypeScript to JavaScript during development. It's ~100x faster than the official TypeScript compiler because it skips type checking — it just strips the type annotations away. Site: https://esbuild.github.io

**tsc** — The official TypeScript compiler. Slower than esbuild because it actually checks your types for correctness. In this project it's used separately (`tsc --noEmit`) to find type errors without producing output files. Your editor (VS Code) also runs it in the background for red-squiggly error highlighting. (Part of TypeScript: https://www.typescriptlang.org/docs/handbook/compiler-options.html)

**tsconfig.json** — Configuration for the TypeScript compiler. Tells it things like: how strict to be, where to find files, what path shortcuts exist (`~/` means `app/`). Docs: https://www.typescriptlang.org/tsconfig

**Transpile** — Converting code from one language to another at roughly the same level. TypeScript to JavaScript is transpiling (not compiling to machine code, just converting to a different syntax).

**SQLite** — A database that lives in a single file on disk (`data.db`). No separate database server to install or run. Perfect for local development and small-to-medium apps. Site: https://www.sqlite.org

**Drizzle ORM** — A library that lets you talk to the database using TypeScript instead of raw SQL. You define tables as TypeScript objects (`schema.ts`), and Drizzle translates your queries to SQL. ORM = Object-Relational Mapping. Site: https://orm.drizzle.team

**Tailwind CSS** — A CSS framework where you style elements by adding utility classes directly in HTML/JSX (e.g., `className="text-sm font-bold text-red-500"` instead of writing separate CSS files). Keeps styling co-located with components. Site: https://tailwindcss.com

**Zod** — A validation library. You define a "schema" (shape) for expected data, and Zod checks at runtime that incoming data matches. Used for validating form submissions and API requests. Site: https://zod.dev

**Lucide** — An icon library. Provides SVG icons as React components (e.g., `<Star />`, `<BookOpen />`, `<Clock />`). Site: https://lucide.dev

**shadcn/ui** — A component library (buttons, cards, tabs, inputs, etc.) built on Radix UI primitives. Unlike most UI libraries, the component code is copied directly into your project (`app/components/ui/`) so you own and can customize it. Site: https://ui.shadcn.com

---

## Q019 — How does TypeScript pre-configuration work in this project?

**Date:** 2026-03-25
**Tags:** #typescript #tooling #vite #internals

TypeScript is a dependency in `package.json` — `pnpm install` downloads it into `node_modules/`. No separate install needed. Three config files wire it together:

```
┌─────────────────────────────────────────────────────────────┐
│  package.json                                               │
│  ├── "typescript": "5.9.2"      ← TS compiler (dependency) │
│  ├── "vite": "7.1.7"           ← build tool               │
│  └── "react-router": "7.12.0" ← framework                 │
│                                                             │
│  pnpm install                                               │
│  └── downloads everything into node_modules/               │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │ tsconfig.json │  │vite.config.ts│  │react-router      │  │
│  │              │  │              │  │ .config.ts       │  │
│  │ - target     │  │ - uses       │  │ - SSR mode       │  │
│  │ - paths ~/   │  │   esbuild to │  │ - file-based     │  │
│  │ - strict     │  │   transpile  │  │   routing        │  │
│  │ - module     │  │   .ts → .js  │  │                  │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────────────┘  │
│         │                 │                                  │
│         ▼                 ▼                                  │
│  ┌───────────────────────────────────────┐                  │
│  │         Development Flow              │                  │
│  │                                       │                  │
│  │  you write .ts/.tsx files             │                  │
│  │         │                             │                  │
│  │         ▼                             │                  │
│  │  Vite dev server (pnpm dev)           │                  │
│  │  ├── esbuild: .ts → .js (fast!)      │                  │
│  │  │   (strips types, NO type check)    │                  │
│  │  └── serves to browser via HMR        │                  │
│  │                                       │                  │
│  │  tsc --noEmit (separate step)         │                  │
│  │  └── type checking only               │                  │
│  │      (catches type errors)            │                  │
│  └───────────────────────────────────────┘                  │
│                                                             │
│  KEY INSIGHT: Vite does NOT use tsc to compile.            │
│  It uses esbuild (100x faster) which just strips           │
│  types away. Type checking is a separate concern           │
│  (editor + tsc --noEmit).                                  │
└─────────────────────────────────────────────────────────────┘
```

---

## Q020 — Does TypeScript get compiled? Why is it converted to JavaScript?

**Date:** 2026-03-25
**Tags:** #typescript #javascript #transpile #beginner

Browsers only understand JavaScript — they have no idea what TypeScript is. So TypeScript must be converted to JavaScript before the browser can run it. This conversion is called **transpiling**.

What actually happens? Mostly just **deleting type annotations**. The logic stays the same:

```typescript
// What YOU write (TypeScript)
function upsertRating(userId: number, courseId: number, rating: number) {
  const existing = getUserRating(userId, courseId);
  if (existing) {
    return updateRating(existing.id, rating);
  }
  return createRating(userId, courseId, rating);
}
```

```javascript
// What the BROWSER receives (JavaScript)
function upsertRating(userId, courseId, rating) {
  const existing = getUserRating(userId, courseId);
  if (existing) {
    return updateRating(existing.id, rating);
  }
  return createRating(userId, courseId, rating);
}
```

The only difference: `: number` was removed. That's it.

This is NOT like traditional compilation (Java/C to machine code). It's converting between two similar languages:

```
Traditional (Java/C)                Web (TypeScript)
─────────────────────               ─────────────────────
source code                         source code
    │                                   │
    ▼                                   ▼
compiler (javac/gcc)                esbuild or tsc
    │                                   │
    ▼                                   ▼
machine code / bytecode             plain JavaScript
(CPU runs directly)                 (browser runs it)
```

TypeScript's type annotations (`: number`, `: string`, `interface`, `type`) are **development-time safety nets only**. They help you and your editor catch mistakes while coding. At runtime, they're completely gone. This is why esbuild is so fast — "transpiling" is mostly just deleting type annotations.

---

## Q021 — Is this app MVC (Model-View-Controller) like Ember.js?

**Date:** 2026-03-25
**Tags:** #architecture #mvc #patterns #react-router

Not exactly. It's close but the boundaries are drawn differently.

```
Classic MVC (Ember.js)              This App (React Router)
══════════════════════              ═══════════════════════

Model                               Services
├── Ember Data models               ├── app/services/*.ts
├── API adapters                     ├── app/db/schema.ts
└── serializers                      └── Drizzle ORM queries
    ↕                                    ↕
Controller                          Loaders / Actions
├── Ember controllers               ├── loader() in route files
├── handle user actions              ├── action() in route files
└── manage state                     └── no persistent state
    ↕                                    ↕
View                                 Components
├── Handlebars templates             ├── React TSX components
├── Ember components                 └── app/components/*.tsx
└── two-way data binding                 (one-way data flow)
```

**Key differences from MVC:**

- **No controllers** — React Router replaces controllers with `loader()` (fetch data) and `action()` (handle form submissions) functions that live right in the route file. There's no long-lived controller object managing state.
- **No two-way binding** — Ember had two-way data binding (change the UI, model updates automatically). React uses one-way data flow: loader sends data down, forms/fetches send actions up.
- **No client-side models** — Ember Data had rich model objects with relationships. Here the services just return plain objects from the database. No client-side ORM.

The pattern this app follows is closer to **"request-response"** — more like a traditional server app than a client-side MVC framework:

```
Browser request
    → Route matched
        → loader() runs on server
            → service queries DB
            → returns data
        → Component renders with data
    → User submits form
        → action() runs on server
            → service writes to DB
            → redirects or returns
```

---

## Q022 — How should git commits be organized? One big commit or multiple?

**Date:** 2026-03-28
**Tags:** #git #workflow #best-practices

Each commit should be **one logical unit of work** — something that makes sense on its own. The rule of thumb: "If I need to revert this, what would I want to undo as a single piece?"

For example, after building a star rating feature, setting up Docker for Ralph, and writing documentation, the commits should be split like:

```
Commit 1: Add course star rating feature
  - schema, service, API route, components, UI changes, migration
  - WHY together: the feature doesn't work without all these pieces

Commit 2: Add Docker setup for Ralph AFK
  - Dockerfile, updated afk.sh
  - WHY together: infrastructure change, independent from the feature

Commit 3: Add documentation and QA entries
  - exploration-log-qa.md, docker-dev-setup.md
  - WHY together: docs don't affect code behavior
```

**The reasoning:**

- If you need to revert the rating feature → revert commit 1, Docker and docs untouched
- If Docker setup breaks something → revert commit 2, feature and docs untouched
- Each commit stands on its own and can be understood in isolation

**Anti-patterns to avoid:**

- One giant commit with everything ("updated stuff") — impossible to revert partially
- One commit per file — too granular, a feature spread across 10 commits is hard to follow
- Mixing unrelated changes — a bug fix and a new feature in the same commit

---

## Q023 — What does ai-hero-cli do under the hood? Does it run git commands?

**Date:** 2026-03-31
**Tags:** #ai-hero-cli #git #tooling #course

Yes. `ai-hero-cli` (installed as a project dependency at `node_modules/.bin/ai-hero-cli`) runs git commands under the hood. It's the course's tool for navigating lesson checkpoints. Three commands are defined in `package.json`:

### `pnpm cherry-pick <lesson>` (e.g., `pnpm cherry-pick 03.04.01`)

Applies a specific lesson's solution commit onto your current branch:

```
git remote add upstream <course-repo>     (if not exists)
git fetch upstream <branch>
git cherry-pick <commit-sha>
```

### `pnpm pull`

Pulls latest updates from the upstream course repo into your branch:

```
git fetch upstream main
git merge upstream/main --allow-unrelated-histories
```

### `pnpm reset <lesson>` (e.g., `pnpm reset 03.04.01`)

Resets your branch to a lesson's starting point (destructive!):

```
git reset --hard <sha>
```

### Supporting operations

The CLI also manages:

- An `upstream` remote pointing to `https://github.com/ai-hero-dev/cohort-003-project.git`
- Branch creation/switching (`git checkout -b <branch>`)
- Uncommitted change detection (`git status --porcelain`)
- Force pushing after reset (`git push --force-with-lease`)

All three commands reference `--branch=live-run-through` — that's the branch on the upstream repo where the course instructor's lesson commits live. The CLI maps lesson IDs (like `03.04.01`) to specific commit SHAs on that branch.

---

## Q024 — What is progressive disclosure in this course?

**Date:** 2026-05-01
**Tags:** #progressive-disclosure #skills #claude-md #steering

Progressive disclosure means: don't dump all instructions on the AI at once. Give it a map and let it navigate to what it needs. The concept comes from UI/UX design (a clean menu with expandable categories vs. 100 flat options).

**Applied to CLAUDE.md and skills:**

```
BAD: One giant CLAUDE.md with every rule
┌──────────────────────────────────┐
│ React Router rules               │
│ Database rules                   │  All visible at once.
│ Frontend rules                   │  Competing for attention.
│ Import rules                     │  Most are irrelevant to
│ Testing rules                    │  any given task.
└──────────────────────────────────┘

GOOD: CLAUDE.md links to separate skill files
┌──────────────────────────────────┐
│ CLAUDE.md (small, just links)    │
│ ├── React Router skill →         │  Agent only loads
│ ├── Database skill →             │  what it needs for
│ ├── Frontend skill →             │  the current task.
│ └── Testing skill →              │
└──────────────────────────────────┘
```

**Skills** (folders in `.claude/skills/`) are the mechanism for progressive disclosure. Each skill has a name + description visible to the agent, but the full instructions are only loaded when the agent decides it needs them.

**Two types of skills:**

- **LLM-invoked** — has a `description` in front matter telling the agent when to use it (e.g., "Use when seeing better-sqlite3 errors"). The agent discovers and invokes it on its own.
- **User-invoked** — no description in front matter. Only runs when you explicitly call it (e.g., typing `zod to valibot`). Useful for steering without adding to the agent's context window.

**You can nest progressive disclosure further** — a skill file can link to reference docs, examples, or scripts inside the skill folder. The agent only reads them if needed.

This concept recurs throughout the course: in CLAUDE.md organization, skills, planning, and codebase architecture.

---
