# Design

## Context

The scrapers are code, in a registry. What changes from day to day is data: which of them run, and how often.

## Goals / Non-Goals

**Goals:**
- Changing and stopping scraping through the API, so that any page or program can do it.

**Non-Goals:**
- Adding a scraper without code.
- Several processes that scrape. One is enough for one user.

## Decisions

**APScheduler, in the process of the API**, behind an interface of our own. It needs nothing else to run. If it is outgrown, Prefect or a queue can take its place behind the same interface.

**The settings are read before each run**, so a change needs no restart.

**The kill switch is in the database**, and the scheduler keeps a copy of it in memory. It survives a restart.

**A run that is stopped commits or rolls back.** An unfinished write is rolled back, and the run is recorded as aborted.

### Data model

- `sources(id, enabled, interval_minutes, options, updated_at)`: `id` is a key of the registry
- `runs(id, source_id, started_at, ended_at, outcome, counts, error)`
- `system_state(kill_switch, changed_at)`: one row

## Risks / Trade-offs

- [The API restarts during a run] → The run is marked as aborted at the start, and the source runs again at its next time.

## Open Questions

- How long the grace period is when nothing is set. One minute is proposed.
