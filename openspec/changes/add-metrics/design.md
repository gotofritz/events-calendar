# Design

## Context

`schedule-sources` records each run with its counts, so most numbers are in the database.

## Goals / Non-Goals

**Goals:**
- Knowing that a source is broken without looking for it.

**Non-Goals:**
- A monitoring system to run beside the application. One user does not need one.

## Decisions

**The numbers are computed from the record of runs**, not counted a second time.

**Fewer events is an alert, not only a failure.** A site that changes its pages usually answers well and shows nothing that the scraper knows.

## Risks / Trade-offs

- [Alerts for sources with few events] → The comparison is with the usual number of that source, and a source with few events is left out of it.

## Open Questions

- Where an alert goes. Until that is decided it is in the API and the log.
