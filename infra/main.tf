# This repository's settings, as they were on GitHub when frip wrote this file.
# ./modules/repository has the rules every repository shares, and the default of
# each argument left out here.

module "events-calendar" {
  source = "./modules/repository"

  name        = "events-calendar"
  description = ""

  has_projects = true

  # The checks a pull request waits for, by job name. Rename a job here too, or
  # a pull request waits for a check that never reports.
  required_checks = []
}
