# Tasks

## 1. Project

- [ ] 1.1 Choose the first source, and save a few of its pages as fixtures
- [ ] 1.2 Make the Python project with its `Makefile` and CI, so that `make qa` passes. `copier-python-template` can start it
- [ ] 1.3 Add the first migration, with a test on a real Postgres

## 2. From page to event

- [ ] 2.1 The registry, and the scraper of the first source, tested on the fixtures
- [ ] 2.2 Store raw data
- [ ] 2.3 Normalise, and store events
- [ ] 2.4 The command that runs one source

## 3. API

- [ ] 3.1 `GET /events` and `GET /events/{id}`
- [ ] 3.2 Filters, pages and errors

## 4. Finish

- [ ] 4.1 Replace `README.md`, which describes the proof of concept
- [ ] 4.2 Update `AGENTS.md`
- [ ] 4.3 Run `make qa`
