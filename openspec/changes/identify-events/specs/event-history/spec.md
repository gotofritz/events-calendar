# Spec Delta

## Purpose

Shows how an event changed and why, and keeps what the user corrected.

## ADDED Requirements

### Requirement: Versions
The system SHALL keep a version of an event each time that it changes, with the time and what caused it.

#### Scenario: Changed event
- **WHEN** a scrape brings a new start for an event
- **THEN** the event has the new start, and its history has the old one

#### Scenario: Nothing changed
- **WHEN** a scrape brings the same event again
- **THEN** no version is added

#### Scenario: Reading the history
- **WHEN** the history of an event is asked of the API
- **THEN** the answer has its versions, the latest first

### Requirement: Correcting an event
The API SHALL let the user change the fields of an event. A corrected field SHALL stay as it is when the event is scraped again.

#### Scenario: Corrected field
- **WHEN** the user corrects the venue, and the source then shows the old venue with a new start
- **THEN** the event has the corrected venue and the new start

#### Scenario: Wrong value
- **WHEN** a correction has an end before the start
- **THEN** the event stays as it is, and the answer names the field
