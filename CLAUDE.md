# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Local development

anhlingo is an English-learning system with a shared Express API, a React web client, and a native Android client. The root npm package does not orchestrate them. Use Node 22.12+ (Vite 8 also supports Node 20.19+ on the 20.x line) and Docker Compose for the local infrastructure.

From the repository root, on a fresh local database:

```sh
docker compose up -d                          # PostgreSQL 15 and Redis
docker compose -f docker-compose.kafka.yml up -d # Kafka KRaft brokers :9092–9094; Kafka UI :8085
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
npm --prefix backend ci
npm --prefix frontend ci
docker exec -i my_postgres psql -v ON_ERROR_STOP=1 -U postgres -d els_db < docs/backend/database/schema.sql
docker exec -i my_postgres psql -v ON_ERROR_STOP=1 -U postgres -d els_db < docs/backend/database/seed_permissions.sql
npm --prefix backend run test:conn             # PostgreSQL and Redis connectivity
npm --prefix backend run init:settings
npm --prefix backend run seed:topics            # topics, difficulty, order, and goal priorities
npm --prefix backend run seed:policy
npm --prefix backend run seed:admin
npm --prefix backend run seed:placement
npm --prefix backend run import:dict
```

Align `DATABASE_URL`, `REDIS_URL`, `KAFKA_BROKERS`, `JWT_SECRET`, and `FRONTEND_URL` with the local stack. `import:dict` loads the local StarDict English–Vietnamese export (ignored by Git; obtain it separately) but does not assign topics. Run `backend/src/scripts/classify_topics.py` with the Python environment described in `README.md`, then run `npm --prefix backend run gen:exams`. Without `GROQ_API_KEY`, exam generation requires enough classified words per topic. `seed:all` is not a fresh-database bootstrap: it does not apply schema/permissions, import the dictionary, or classify words, and may generate exams before prerequisites are ready. The checked-in baseline schema includes `word_questions` and dictionary senses; use it only on a new database. `README.md` has Windows setup equivalents and seeded admin login details.

Run these in separate terminals from the repository root:

```sh
npm --prefix backend run dev                  # API at http://localhost:5000; use npm start without reload
npm --prefix backend run kafka:worker         # separate event consumer process
npm --prefix frontend run dev             # Vite at http://localhost:5173
```

## Build, lint, and tests

- **Web** (from `frontend/`): `npm run build`, `npm run preview`, `npm run lint`; lint one file with `npx eslint src/routes/AppRoutes.jsx`. No web test runner is configured.
- **Backend** (from `backend/`): no transpile/build, lint, or general unit-test script. `npm run test:conn` is a live connectivity check, not a unit test. Kafka smoke producers are run directly: `node src/kafka/test-produce.js` (exam), `node src/kafka/test-produce-activity.js`, or `node src/kafka/test-produce-vocab.js`. These publish sample events to the configured brokers; use the local stack and run the worker to observe downstream effects. The README's `kafka:test*` npm scripts are not currently defined.
- **Android** (from `mobile/`): provision Android SDK 36.1 and the Gradle daemon's JDK 21 toolchain (`gradle/gradle-daemon-jvm.properties`); app source/target compatibility is Java 17. Use `bash gradlew :app:assembleDebug`, `bash gradlew :app:installDebug` (connected emulator/device), or `bash gradlew :app:lintDebug`. Use `gradlew.bat` on Windows; the tracked Unix wrapper is not executable by default.
- `.github/workflows/stack.yml` is a stack inventory scan, not a build/test gate.

## Architecture

- **API and state:** `backend/src/index.js` mounts `/api/v1` and `/health`. Follow `routes` → `controllers` → `services` → `repositories` for HTTP contracts, business rules, and PostgreSQL queries. PostgreSQL owns learning records; Redis holds revocable JWT sessions, caches, temporary lesson quizzes, AI feedback, XP, and weekly rankings. Both clients use the HttpOnly session cookie; login returns `result.user`, whereas `/auth/me` returns the user directly in `result`. The shared response envelope is `{code, message, result}` (success code `"1000"`). Backend routes and controllers are authoritative when README endpoint examples disagree.
- **Learning path:** onboarding goals prioritize topics, placement assigns a tier, and `backend/src/services/learning-path.service.js` computes mastery and unlocks on read from vocabulary, best exam score, and best lesson score. Weights and the previous-topic unlock threshold come from system settings (`backend/src/scripts/init-settings.js` seeds defaults); do not copy fixed values from the README into a client.
- **Event processing:** exam submission persists results and returns the score synchronously; Kafka publications are best-effort. `backend/src/kafka/worker.js` starts six consumer groups across three topics: `exam.submissions` for cached AI feedback, `learning.activity.completed` for streaks, XP, and lesson pre-generation, and `vocab.learning.events` for smart flashcards and weak-word analytics. The feedback consumer uses a configured AI provider; missing credentials or incomplete explanations produce FAILED feedback with retry support. `frontend/src/components/ExamAiFeedback.jsx` polls for the result independently of submission.
- **Web:** `frontend/src/main.jsx` installs Redux and theme providers; `App.jsx` restores the session and sets up React Router. `routes/AppRoutes.jsx` gates learner and admin layouts from the auth slice, and screens call the shared Axios client in `api/api.js`. Development requests use `/api/v1` through the Vite proxy (`API_PROXY_TARGET`, default `http://localhost:5000`). Production uses `VITE_API_URL` (default `/api/v1`) and sends credentials. Pronunciation practice uses browser speech APIs.
- **Android:** Java activities and XML layouts under `mobile/app` implement the learner and admin clients. Under `app/src/main/java/com/els/app/`, `network/RetrofitClient.java` builds Retrofit/OkHttp with `PersistentCookieJar`; API interfaces and JSON DTOs are in `data/remote/`. Room in `data/local/` stores local records, not the server's learning state. `BuildConfig.BASE_URL` is defined per build type in `app/build.gradle.kts`: debug targets `http://10.0.2.2:5000/api/v1/` for the emulator; a physical device needs the development host's LAN address.

Project workflow and service/repository conventions: follow `.cursor/rules/backend-architecture-workflow.mdc`.

Documentation is centralized under `docs/`; use `docs/README.md` as the index and `docs/shared/SETUP.md` for setup. Do not create nested docs directories in backend, frontend, or mobile.
