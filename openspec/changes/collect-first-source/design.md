# Design

## Context

There is no code yet. The architecture is in `AGENTS.md`. An earlier proof of concept, in Next.js, is gone and is not a model for this.

## Goals / Non-Goals

**Goals:**
- One source working from end to end, with the boundaries that twenty will need.

**Non-Goals:**
- A web page. Which kind it will be is not decided, so the API must not assume one.
- Running on a schedule (`schedule-sources`), and matching events that have no stable id (`identify-events`).

## Decisions

**Python from scraper to API.** Normalising and matching are text work, for which Python has good libraries, such as `rapidfuzz`. A function from a raw event to an event is easier to test than a transformation in SQL (dbt was considered), and an event is ready as soon as it is scraped, with no batch to wait for.

**Scrapers are in a static registry**, a map from the id of a source to its class. A type checker can read it, and nothing is loaded by a name from the database.

**Raw data is written first, in its own transaction.** A mistake in the ingestion then loses nothing: the raw data can be processed again.

**msgspec for the models**, both for normalising and for the answers of the API.

**Until `identify-events`, an event is known by its source and the id or address that the source gives it.** That needs a unique constraint and no more.

### Data model

- `raw_events(id, source_id, scraper_version, scraped_at, payload, diagnostics, processed_at, error)`: `payload` is JSONB
- `events(id, source_id, source_key, title, starts_at, ends_at, venue, city, url, created_at, updated_at)`: `(source_id, source_key)` is unique

## Risks / Trade-offs

- [A site changes its pages] → The scraper reports what it could not read, and the raw data shows what it saw.
- [The first source is not like the others] → Choose one with ordinary HTML and an address for each event.

## Open Questions

- Which source is first.
- Where it runs, and whether the API needs a login there. Until that is decided it answers on `127.0.0.1` only.
