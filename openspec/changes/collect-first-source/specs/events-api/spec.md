# Spec Delta

## Purpose

Gives any program the events, over HTTP.

## ADDED Requirements

### Requirement: List of events
The API SHALL answer `GET /events` with events as JSON, in the order of their start, in pages.

#### Scenario: Events in order
- **WHEN** `GET /events` is asked
- **THEN** the answer has the events, the earliest first, and says how to ask for the next page

#### Scenario: Filters
- **WHEN** the question names a range of dates, a source or a city
- **THEN** the answer has only the events that fit all of them

#### Scenario: Wrong filter
- **WHEN** a date in the question cannot be read
- **THEN** the answer is an error that names the parameter

### Requirement: One event
The API SHALL answer `GET /events/{id}` with that event.

#### Scenario: Known event
- **WHEN** the id of a stored event is asked
- **THEN** the answer is that event

#### Scenario: Unknown event
- **WHEN** the id does not exist
- **THEN** the answer is 404
