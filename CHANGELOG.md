# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- `PRD.md` — product requirements document (vision, principles, personas,
  target users, problems solved, non-goals, MVP feature list, user journeys,
  screen list, navigation map, Asset Timeline, release roadmap, success
  criteria, future ideas).
- **Phase 0 — development environment:**
  - Expo React Native app (SDK 57, TypeScript), targeting Android, iOS, and
    Expo Web, with the app entry wired to `src/app/App.tsx` per the
    architecture doc's folder structure (not a generated root `App.tsx`).
  - TypeScript strict mode with `@app/*`, `@domain/*`, `@data/*`,
    `@features/*`, `@components/*`, `@hooks/*`, `@lib/*`, `@types/*` path
    aliases (via `babel-plugin-module-resolver` + `tsconfig.json`).
  - ESLint (`eslint-config-expo` flat config) and Prettier, with
    `eslint-config-prettier` to avoid rule conflicts.
  - `.env.example` and a typed `src/lib/env.ts` accessor for
    `EXPO_PUBLIC_*` environment variables.
  - Jest (`jest-expo` preset) with a smoke test for the App shell and a unit
    test for the logger.
  - `src/lib/logger.ts` — scoped, leveled logging (`debug`/`info`/`warn`/`error`).
  - `src/components/layout/ErrorBoundary.tsx` — wraps the app root, logs
    caught errors via the logger.
  - npm scripts: `start`, `android`, `ios`, `web`, `lint`, `lint:fix`,
    `format`, `format:check`, `typecheck`, `test`, `test:watch`.
  - GitHub Actions CI (`.github/workflows/ci.yml`): type check, lint +
    format check, and test jobs on push/PR to `main`/`develop`.
  - `CODE_STANDARDS.md` — naming, folder, repository pattern, error
    handling, logging, testing, and commit message conventions.
- Initial project scaffolding: folder structure per `app-architecture-design.md` §2.
- `main` (protected) and `develop` branches.
- `.gitignore`, `README.md`, `CONTRIBUTING.md`, `CLAUDE.md`, `LICENSE`.
