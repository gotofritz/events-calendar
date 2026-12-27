# Spec Delta

## Purpose

Turns raw data into events that can be trusted, whatever the source looks like.

## ADDED Requirements

### Requirement: Normalised events
The system SHALL turn raw data into an event with a title, a start, and where the source gives them an end, a venue, a city and an address on the web. Times SHALL be stored with their time zone.

#### Scenario: Date in the source's language
- **WHEN** the raw date is "Fr, 14. März, 20 Uhr" and the source is in Berlin
- **THEN** the event starts on 14 March at 20:00 Berlin time

#### Scenario: Unknown field
- **WHEN** the raw data has a field that the system does not know
- **THEN** the event is stored without it

#### Scenario: Required field missing
- **WHEN** the raw data has no title, or a start that cannot be read
- **THEN** no event is stored, and the raw data is marked as failed with the reason

### Requirement: Events are updated, not repeated
The system SHALL store an event that it has already from the same source, with the same id or address there, as an update of the one it has.

#### Scenario: Same event in the next run
- **WHEN** a source is run twice and shows the same event with a new time
- **THEN** there is one event, with the new time
