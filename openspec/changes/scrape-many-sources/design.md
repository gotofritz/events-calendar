# Design

## Context

One scraper and a scheduler exist. What is new is that sources differ, and fail.

## Goals / Non-Goals

**Goals:**
- A broken source costs nothing to the others.

**Non-Goals:**
- Getting around a site that does not want to be scraped.
- Scraping from several machines.

## Decisions

**HTTP first, and a browser only where it is needed.** The scraper of a source says which one it uses. A browser is slow and heavy, so there is no automatic change from one to the other: an empty page is reported, and a person decides.

**Limits, retries and pauses are around the scrapers, not in them.** A scraper stays a small class that reads pages.

**A pause (circuit breaker) is stored with the source**, so that it survives a restart.

## Risks / Trade-offs

- [A browser stays open after a failure] → It is closed when a run ends, however it ends, and a test checks it.

## Open Questions

- The list of sources, and which of them allow scraping.
- The numbers: how many retries, how many failures before a pause, how long it lasts.
