## Context

The + menu is a short-lived popup. The mounted tab bar owns startup jobs and stays mounted with no space open. Coordinator requires an active space: the Crew gate, the job and the launcher all name one.

## Goals / Non-Goals

**Goals:** one action from an empty window to a starting Coordinator, reusing the New space request and the Coordinator job.

**Non-Goals:** changing the Start page, the Crew gate, the launch plan, or New space itself.

## Decisions

- The popup queues the usual Coordinator job, marked as needing a new space on the menu's machine. The popup cannot wait: it closes when the row is chosen.
- The tab bar's job runner calls the existing New space request, so the Start page preference, folder choice and refusals behave as for New space.
- The runner waits until the new space is the active one and its creation has finished (with the Start page on: the Start tab has replaced the initial terminal), binds the job to that space and tab, and continues through the unchanged Coordinator path.

Alternative rejected: a separate space creation or launcher for this case, which would duplicate both paths.

## Risks / Trade-offs

- The space can open but Coordinator can still refuse (no Crew home, for example). The empty space stays, and the usual Coordinator notice or Settings repair appears.
- If the new space never becomes active, the job ends with a notice and is not retried.
