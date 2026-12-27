# Proposal

> Not accepted yet. The first of six changes, in the order that `AGENTS.md` gives.

## Why

The events I care about are spread over more than twenty websites. Before collecting from all of them, one source has to go the whole way: from a web page to an answer of the API.

## What Changes

- A scraper fetches one source over HTTP and returns what it saw.
- Everything it returns is kept as it came, in a table of raw data.
- The ingestion step turns raw data into events, and stores them in Postgres.
- An API answers `GET /events`, with filters and pages.
- A command runs the scraper by hand and shows what happened, for debugging.

It is done when the events of one real source come out of the API.

## Capabilities

### New Capabilities

- `scraping`: what a scraper does, and what it leaves to others
- `raw-data`: the record of everything that was scraped
- `ingestion`: turning raw data into events
- `events-api`: reading events over HTTP

### Modified Capabilities

None.

## Impact

- The first code: a Python project, with a `Makefile`, tests and CI
- Postgres, with Alembic for the migrations
- New dependencies: Starlette, msgspec, an HTTP client, a Postgres driver
