# Contributing

## Branching model

- `main` — production. Protected. No direct commits or pushes; only updated via
  approved pull requests from `develop` (or a hotfix branch).
- `develop` — integration branch. All feature work branches from here and merges
  back here via pull request.
- Feature branches — created from `develop`, named `feature/<short-description>`
  (or `fix/<short-description>` for bug fixes, `chore/<short-description>` for
  maintenance work).

Workflow:

```
git checkout develop
git pull
git checkout -b feature/my-change
# ... work, commit ...
git push -u origin feature/my-change
# open a PR into develop
```

Release flow (`develop` → `main`) happens via a pull request once `develop` is
in a releasable state.

## Commit messages

Keep commits focused and describe *why* a change was made, not just what
changed.

## Code organization

Follow the architecture in [app-architecture-design.md](./app-architecture-design.md):

- Business logic lives in `src/domain/`, never inside a React component.
- Storage access goes through repository interfaces (`src/domain/repositories/`),
  implemented in `src/data/local/` or `src/data/supabase/`.
- Every company-owned table/model carries `company_id` directly — see §3 of the
  architecture doc before adding new entities.

## Architecture Decision Records

Significant architectural decisions — the kind that are hard to reverse, or
likely to get questioned later — are recorded as ADRs in
[`docs/adr/`](./docs/adr/README.md). If your PR makes a decision like that,
add an ADR alongside it rather than only explaining it in the PR
description; PR descriptions don't survive the way the repository does.
