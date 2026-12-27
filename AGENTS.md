# AGENTS.md

Read these first. They apply here, and frip manages them: don't edit them in this
repository.

@.agents/rules/common.md
@.agents/rules/tdd.md
@.agents/rules/openspec.md

## What this is

A calendar of events collected from many websites, for one user. No code yet: what follows is
the target. It is six changes in `openspec/changes/`, to build in this order. Read only the one
you work on:

1. `collect-first-source`
2. `identify-events`
3. `schedule-sources`
4. `scrape-many-sources`
5. `prune-raw-data`
6. `add-metrics`

`README.md` describes an earlier proof of concept, in Next.js, whose code is gone: do not follow
it.

## Architecture

```
scheduler ─► scrapers ─► raw data ─► ingestion ─► events + history ─► API ─► web page
                         (Postgres)               (Postgres)                 (not specified)
```

Python throughout: APScheduler, Starlette, msgspec, Postgres with Alembic.

- **A scraper only fetches.** Cleaning, checking and matching belong to the ingestion.
- **Raw data is stored first, unchanged.** Events can be made again from it.
- **An event's id never changes**, and events are never split automatically.
- **Two entries for one event are better than one entry for two.** In doubt, do not merge.
- **The kill switch stops scraping only.** Reading, editing and processing go on.
- **Events and their history are never pruned**, only raw data.
- **The API assumes nothing about the page**, which will be in React or HTMX (#7). Do not
  specify it as part of another change.

Later: live updates (#8), more than one process (#9).

## Only here

- There is no `Makefile`, so no `make qa`, until there is code.
- frip manages `infra/` except `main.tf` and `imports.tf`, and the workflows `pr-title.yml` and
  `terraform.yml`: don't edit them here.
- The repository's settings are in `infra/main.tf` (Terraform): change them there, not on
  GitHub. A PR that touches it gets a plan, and the merge to `main` applies it.
