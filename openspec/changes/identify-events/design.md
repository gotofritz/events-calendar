# Design

## Context

`collect-first-source` knows an event by its source and the id there. That fails between sources, and for a source without ids.

## Goals / Non-Goals

**Goals:**
- No false merge. Two entries for one event are an annoyance; one entry for two events hides one of them.

**Non-Goals:**
- Splitting events automatically.

## Decisions

**The stable id first, then a soft match.** A known id of the source decides. Otherwise the title and venue are compared as text, among the events of the same dates and city only, so that the comparison stays small.

**The score needs to pass a threshold and the protected fields must agree.** They are the venue, the city and the window of dates. The threshold is a setting, tuned on real raw data, and the tests hold pairs that must match and pairs that must not.

**Corrections are data**, in a table of their own, and are applied whenever raw data is processed. So processing everything again gives the same result.

**A version is written when something changed**, in the same transaction as the event.

**A field corrected by hand is kept when the source is scraped again.** The roadmap allowed editing events but did not say what the next scrape does to them. Without this rule it would undo each correction.

### Data model

- `events` loses `source_id` and `source_key`, which move to `event_sources(event_id, source_id, source_key, raw_event_id)`
- `event_versions(id, event_id, changed_at, origin, data)`: `origin` is a raw event or a correction
- `canonical_identity_overrides(id, kind, left, right, reason, created_at)`: `kind` is merge or separate

## Risks / Trade-offs

- [Titles are too different to match] → The duplicate stays and is listed as doubtful, and a correction merges it.

## Open Questions

- The threshold, and how wide the window of dates is. To answer with real data.
