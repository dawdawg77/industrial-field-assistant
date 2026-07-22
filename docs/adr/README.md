# Architecture Decision Records

This folder holds Architecture Decision Records (ADRs) — short documents
that capture a significant architectural decision, the context that drove
it, and its consequences, at the time it was made.

## Why

Code and even `app-architecture-design.md`/`PRD.md` show *what* was decided.
They don't reliably preserve *why*, or what alternatives were rejected and
why. Six months from now, "why is this a repository interface instead of
calling Supabase directly?" should have an answer that doesn't rely on
someone remembering a conversation.

## When to write one

Write a new ADR when a decision is:

- Hard to reverse, or expensive to reverse once other code depends on it
- Likely to be questioned or re-litigated later ("why don't we just...")
- A deviation from what the obvious/default choice would have been

Don't write one for routine implementation choices that don't meet that bar
— not every function signature needs an ADR.

## Process

1. Copy [`template.md`](./template.md) to `NNNN-short-title.md`, where
   `NNNN` is the next sequential number (zero-padded to 4 digits) —
   check the existing files in this folder for the current highest number.
2. Fill it in. Status starts as `Proposed` if it needs discussion first, or
   `Accepted` if the decision is already made and this is documenting it.
3. **ADRs are not edited to reverse a decision.** If a later decision
   supersedes an earlier one, write a *new* ADR, and update the old one's
   status to `Superseded by ADR-NNNN` (linking to the new one) rather than
   rewriting its content. The old ADR's original reasoning stays intact —
   it was correct given what was known at the time.

## Index

| ADR | Title | Status |
|---|---|---|
| [0001](./0001-core-application-architecture.md) | Core application architecture: Expo React Native, repository pattern, offline-first, isolated business logic | Accepted |
