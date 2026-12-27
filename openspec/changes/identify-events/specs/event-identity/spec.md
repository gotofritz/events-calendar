# Spec Delta

## Purpose

Recognises the same real event in different scrapes and sources, without ever joining two that are different.

## ADDED Requirements

### Requirement: Permanent id
Each real event SHALL have one canonical event, whose id SHALL never change once it is given. The system SHALL NOT split a canonical event by itself.

#### Scenario: Event changes
- **WHEN** the title, time or venue of an event changes at its source
- **THEN** its id stays the same

### Requirement: Matching events
The system SHALL take a scraped event for a known one when the source's own id says so, or when they are alike enough and agree on the venue, the city and the window of dates.

#### Scenario: Same id at the source
- **WHEN** an event comes with an id that the source used before
- **THEN** it updates the event that had this id, even when its title is different

#### Scenario: Two sources
- **WHEN** two sources show "Nils Frahm live" and "NILS FRAHM", at the same venue, city and time
- **THEN** there is one event, with both sources

#### Scenario: Same title elsewhere
- **WHEN** two events have the same title, on the same day, at different venues
- **THEN** they stay two events

### Requirement: Doubt leaves two events
When a match is not certain the system SHALL keep separate events, and SHALL list the pair as doubtful.

#### Scenario: Doubtful pair
- **WHEN** two events are alike but below the threshold
- **THEN** both are stored, and the list of doubtful pairs has them

### Requirement: Correcting a match
The user SHALL be able to merge two events, or to separate two scraped events that were joined. A correction SHALL be recorded with its time and reason, and SHALL win over the automatic match from then on.

#### Scenario: Merged by hand
- **WHEN** the user merges two events, and both sources are scraped again
- **THEN** there is still one event

#### Scenario: Separated by hand
- **WHEN** the user separates two scraped events that were joined, and all raw data is processed again
- **THEN** they are still two events
