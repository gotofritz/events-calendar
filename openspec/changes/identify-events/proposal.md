# Proposal

> Not accepted yet. The second of six changes. It needs `collect-first-source`.

## Why

The same concert is on the page of the venue, of the promoter and of a listing, each time written a little differently, and many sources give no stable id. Without a way to recognise an event the calendar fills with duplicates, and a wrong match hides an event altogether.

## What Changes

- Each real event has one canonical event, with an id that never changes.
- An event without a known id is matched by its text, date and place. A doubtful match is never made.
- Matches can be corrected by hand, and the correction holds.
- Every change of an event is kept as a version.
- An event can be corrected through the API.

## Capabilities

### New Capabilities

- `event-identity`: when two scraped events are the same one
- `event-history`: the versions of an event, and correcting one

### Modified Capabilities

None.

## Impact

- New tables, and events are made again from the raw data
- New dependency: `rapidfuzz`
