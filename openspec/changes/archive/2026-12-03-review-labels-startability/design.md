# Design

## Context

See proposal.md for motivation. Read-only investigation on 2026-12-03 found:

- Herdr-app's caller, xrbuild's caller and MyWorkflows' template are identical. Their workflow_run names CI and Delivery match the actual producer names.
- Herdr-app run 47184765731 and suite 127610211346 report startup_failure with zero jobs/check runs and no referenced reusable workflows. The public run summary exposes the decisive annotation: `Event 'workflow_run' is not allowed to trigger Actions workflows. Workflow file: '.github/workflows/review-labels.yml'.`
- Live Actions policy 16750 is active and includes both delivery.yml and review-labels.yml, but allows only pull_request_target and workflow_dispatch. The local .github/protection.json already includes all seven intended events. This is live policy drift, not an incorrect caller or missing token grant.
- Xrbuild policy 16063 covers delivery.yml only, leaving review-labels.yml unrestricted; its workflow_run runs succeed. Crew policy 16675 has the same restrictive path/event combination as herdr-app; older run 47136131678 exposes the identical annotation. MyConfigs has no Actions policies and successful older workflow_run runs, such as 47132028151. Both repositories have zero total Actions activity since 18:30 UTC, so recent absence alone proves nothing; crew independently has the defect, MyConfigs has no observed equivalent failure.
- General Actions settings in all four repositories allow all actions/workflows. Herdr-app and xrbuild default tokens are read-only, review approval is disabled and fork approvals require first-time contributors. The public-repository private-fork setting endpoint is inapplicable. The reusable workflow declares no elevated GITHUB_TOKEN permissions; both required secrets are explicitly mapped, and the repository exposes the expected App ID variable/key secret names. No secrets: inherit is required. Existing pull_request_target success also rules out a general reusable-workflow/secret startup failure.

## Goals / Non-Goals

**Goals:** Catch the observed startup-blocking policy state with a read-only diagnostic and offline contract regression; specify the narrow live repair without authorizing it implicitly.

**Non-Goals:** Changing caller event topology, bypassing policy, altering shared MyWorkflows code, changing App grants or branch protection, dispatching/rerunning workflows, sweeping labels, or editing other repositories' files. The separately authorized crew policy 16675 event-only repair is the sole companion live-setting exception. Static tests must not claim they certify live GitHub settings.

## Decisions

### Keep the correct caller; diagnose effective policy separately

Add a focused script with an importable pure comparison and an opt-in CLI using GET requests via gh-axi. Read the local advisory caller/declaration, list repository Actions policies with pagination and fetch matching policy details, because listing omits rules/conditions. Compare caller events with every active applicable restrict_action_events policy, honoring path scope/exclusions; unsupported or unreadable applicability fails closed as unknown, never healthy. Name the blocking policy, caller and missing events. No-policy/unmatched-policy cases remain distinct from a policy that denies events. Do not fetch secret values or write settings. Scope the CLI to herdr-app; avoid a general protection manager duplicate.

Extend scripts/ci-required.test.mjs to derive the advisory subscriptions and ensure the declared policy covers them, alongside fixture-backed tests of the pure live-policy comparator. Reproduce policy 16750 as a denied fixture; allow the repaired fixture, xrbuild's nonmatching path and MyConfigs' empty policy list; reject incomplete/failed reads and cover multiple policies/exclusions. Preserve all existing advisory-only and producer-name assertions. Tests run without GitHub access. A separate read-only diagnostic invocation checks live state and is expected to fail until repair.

Rejected: merely changing the static expected YAML (already correct), removing review-labels.yml from the policy to evade restrictions, adding events to delivery/CI, or widening GITHUB_TOKEN permissions. None addresses the actual event-policy drift safely.

### Repair only the live event allowlist after separate authorization

Required consent: timurproko/herdr-app, Actions policy 16750, add pull_request_review, workflow_run, check_run, check_suite and status to allowed_events; retain pull_request_target and workflow_dispatch, active enforcement, the two included paths, empty exclusions and all other policy fields. Re-read the full policy immediately before any authorized PUT and stop on unexpected drift. Update only this policy's rules through the policy API, preserving the writable policy payload. Do not use a broad delivery protect apply that could also mutate independent branch-rule drift.

The original task permitted settings reads only; plan approval alone did not authorize writes. The person subsequently explicitly authorized exactly the five event additions in herdr-app policy 16750 and crew policy 16675. Both prepared guarded commands were executed once on 2026-12-03, preserving every other policy field except the server's update timestamp. Herdr-app's GET-only diagnostic returned allowed, and workflow_run run 47197709683 created advisory jobs after repair. Crew had no post-repair activity to observe. No exact change is needed in MyWorkflows: its template, reusable permissions and rollout instructions are already correct.

### Document no-push recovery without performing it

After approved repair, the maintainer can re-run an existing Review labels pull_request_target run for the affected open PR from a body edit (edited) or an externally authored labeled/unlabeled event, with jobs and suitable current-head evidence. In the Actions list, select Review labels, filter by pull_request_target and locate the PR title/link; use the actor filter for the external label author, then confirm the original action/author and reconciliation summary before Re-run all jobs (or gh-axi run rerun with its selected run ID and explicit repository). Exclude delivery-App-authored labeled/unlabeled runs and summaries saying `Managed readiness: own label write; no new review evidence.` They return own-write before readiness evaluation, even when a human requests the rerun, so green completion alone proves no recomputation. Avoid synchronize or stale approval events. Zero-job startup_failure suites may not be rerunnable. An eligible event identifies the PR and readiness rereads fresh head/check facts without a push; historic labels alone cannot invent head-bound approval. No rerun or PR mutation is performed by this task.

## Risks / Trade-offs

- Live settings can change after any diagnostic snapshot -> report policy IDs and unknown states; never describe static tests as scheduler proof.
- Repository API access can be unavailable -> nonzero unknown verdict with actionable feedback, no default allow.
- Other applicable inherited policies could differ -> inspect the returned policies and fail closed for unsupported scope rather than ignoring them.
- The defect remains live while authorization is pending -> explicitly retain this blocker and do not replace it with a YAML workaround.
- The shared delivery bot may promote completed outcomes -> keep plan outcomes open until actual implementation and authorization-dependent repair are complete.

## Migration Plan

Publish planning artifacts only, then stop for approval. Implement the diagnostic/tests/docs after approval and run only targeted tests. Obtain separate live-policy consent before applying the exact event-only repair. Re-read once to establish the allowed events; maintainer-triggered reconciliation supplies hosted behavior proof. Do not merge or mark the PR ready. No application deployment or server is involved. There is no automatic rollback: reverting to the old allowlist knowingly restores the startup failure and would need explicit authorization.
