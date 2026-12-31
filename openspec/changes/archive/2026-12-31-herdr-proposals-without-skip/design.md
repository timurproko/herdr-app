# Design

## Context

The publisher suppresses a release identity when its proposal was closed with the repository-local skip label, and it creates that label on activation. Closing without the label also stopped reproposal, so the label was a second suppression path with no effect beyond the first. The captain asked that every new Herdr version reach a proposal and that a closed proposal be proposed again.

## Decisions

- A closed, unmerged proposal is reopened on its existing branch, through the existing reconsideration path, instead of a new branch and pull request. The branch keeps its commits and checklist, and reopening never creates a duplicate.
- A newer App or Core release is not matched by the closed proposal's versions, so it gets its own proposal and the closed one stays closed.
- The manual-override branch existed only to reconsider skipped versions, so it is removed with the label. Exact App and Core workflow inputs still evaluate a chosen version.
- Freeze behavior and the activation proof are unchanged.

## Risks

- A proposal closed by a person comes back once per close until a newer release or a merge ends it. This is the intended behavior and is stated in the spec and documentation.
- A reopened proposal whose branch was deleted fails the run visibly rather than creating a branch, so a person restores the branch first.
