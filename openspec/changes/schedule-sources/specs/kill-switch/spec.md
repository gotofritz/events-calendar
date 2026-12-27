# Spec Delta

## Purpose

Stops all scraping at once, without losing data or the use of what was collected.

## ADDED Requirements

### Requirement: Stopping all scraping
The API SHALL show the kill switch and SHALL let the user turn it on and off. While it is on, the system SHALL NOT start any run.

#### Scenario: Turned on
- **WHEN** the kill switch is turned on
- **THEN** no source that is due runs

#### Scenario: Restart
- **WHEN** the system restarts while the kill switch is on
- **THEN** it is still on

#### Scenario: Turned off
- **WHEN** the kill switch is turned off
- **THEN** the sources run again at their intervals

#### Scenario: Run by hand
- **WHEN** a source is run by hand while the kill switch is on
- **THEN** nothing is fetched, and the error says that the kill switch is on

### Requirement: Runs in progress
When the kill switch is turned on, a run in progress SHALL have a grace period, which is a setting, to end. After it the system SHALL stop the run and record it as aborted. An event SHALL be stored whole or not at all.

#### Scenario: Ends in time
- **WHEN** a run ends within the grace period
- **THEN** its events are stored as usual

#### Scenario: Does not end in time
- **WHEN** a run goes on after the grace period
- **THEN** it is stopped and recorded as aborted, and no event is half stored

### Requirement: Everything else goes on
While the kill switch is on, the system SHALL still process raw data that it has, and the API SHALL still read and change events and settings.

#### Scenario: Raw data waiting
- **WHEN** the kill switch is on and there is raw data that was not processed
- **THEN** its events are stored

#### Scenario: Editing
- **WHEN** the user corrects an event or the settings of a source while the kill switch is on
- **THEN** the change is stored
