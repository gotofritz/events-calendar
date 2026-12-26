# What the repository already had on GitHub, adopted into Terraform's state by
# the first apply. After that, these blocks do nothing and can go.

import {
  to = module.events-calendar.github_repository.this
  id = "events-calendar"
}

import {
  to = module.events-calendar.github_branch_default.this
  id = "events-calendar"
}
