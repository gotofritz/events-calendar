# Design

## Context

The table of raw data is not divided into partitions, so old data cannot be dropped a partition at a time.

## Goals / Non-Goals

**Goals:**
- Storage that stops growing, and nothing deleted that is still needed.

**Non-Goals:**
- Partitions. A job is enough for this amount of data.

## Decisions

**A job deletes in small batches**, so that no long lock holds up a scrape.

**The limits are settings**: 30 days for processed data, and 90 for failed data. The roadmap had 14 to 30 days, and longer for failed data without a number.

**A link from an event to its raw data becomes empty when the raw data goes.** The event and its versions hold everything that is shown.

## Risks / Trade-offs

- [The corrections of `identify-events` name raw data that is gone] → They name the source and its key, not the raw row.
