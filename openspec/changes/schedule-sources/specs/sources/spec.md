# Spec Delta

## Purpose

Lets the user decide what is scraped, and how often, without changing code.

## ADDED Requirements

### Requirement: Settings of a source
The API SHALL list the sources that have a scraper, and SHALL let the user add, change and delete the settings of each.

#### Scenario: Changed interval
- **WHEN** the user sets a source to run every six hours
- **THEN** the next run follows the new interval, without a restart

#### Scenario: Unknown source
- **WHEN** settings are sent for an id that has no scraper
- **THEN** nothing is stored, and the answer says so

#### Scenario: Wrong setting
- **WHEN** the interval is zero or not a number
- **THEN** the settings stay as they are, and the answer names the field

#### Scenario: Deleted settings
- **WHEN** the user deletes the settings of a source
- **THEN** it no longer runs, and its events stay
