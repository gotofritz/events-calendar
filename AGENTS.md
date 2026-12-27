# AGENTS.md

Read these first. They apply here, and frip manages them: don't edit them in this
repository.

@.agents/rules/common.md
@.agents/rules/tdd.md
@.agents/rules/openspec.md

## What this is

A calendar of events collected from many websites, for one user. No code yet, only documents:

- `docs/roadmap.md` is the target: scrapers that feed Postgres through a Python service, a
  Starlette API, and a Svelte page.
- `README.md` and `docs/project-plan.md` describe an earlier proof of concept, in Next.js, tRPC
  and Prisma. Its code was in `poc/` and is gone, so do not follow them.

## Only here

- There is no `Makefile`, so no `make qa`, until there is code.
- frip manages `infra/` except `main.tf` and `imports.tf`, and the workflows `pr-title.yml` and
  `terraform.yml`: don't edit them here.
- The repository's settings are in `infra/main.tf` (Terraform): change them there, not on
  GitHub. A PR that touches it gets a plan, and the merge to `main` applies it.
