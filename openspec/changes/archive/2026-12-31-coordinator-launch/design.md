# Design

## Context

The launch surfaces currently pass an ordinary profile plus a `firstmate` role into a shared queue. The Crew gate checks the clicked command against a fixed list before consulting the managed plan. A legacy result can create a home and launch literal argv. Meanwhile the model picker groups catalog entries by provider/model and normally uses the first eligible entry. These defaults obscure the actual CLI and make an ordinary profile a prerequisite for an unrelated managed action.

## Goals / Non-Goals

- Keep a single Crew-owned preference and launch authority per machine/home. Keep Settings drafts, installed CLI evidence and launch requests separate.
- Reuse the private mod components and supported host facade. Retain the current supported target platforms, execution limits, account privacy and managed launcher boundary.
- Do not implement harnesses in Herdr, modify Crew itself, run discovery by executing agents, reinterpret worker defaults, edit native files or deploy to a live machine.

## Decisions

### Use two inputs for Profile

Use the existing machine-scoped profile catalog (`src/shared/profiles.js` and terminal discovery) before menu visibility or role filtering. Identify installed agent CLIs by canonical executable identity, including known path and launcher aliases, not user-facing profile names, provider names or argv. Deduplicate multiple detections and exclude shells, unverified commands and unrelated programs. Stop automatic role-copy merging during discovery: a passive read must not mutate legacy profiles. Share the catalog through the existing Settings boundary; expose identities and captions, not commands or arguments, to the model session. Ignore late results after a machine, home, page or enable-generation change.

Normalize the Crew catalog in `models-command.js` into separate views. Crew's additive `coordinatorHarnesses` and `coordinatorModels` extend the original agents' coordinator entries for labels, efforts, model choices and Profile compatibility. Offer all reported coordinator models, use per-model efforts before CLI defaults and explain unsupported choices. If both fields are absent use the prior managed catalog's existing coordinator verdicts for claude/a1/pi. Empty new arrays add nothing; incomplete or malformed additions cannot grant support. Only manual Refresh requests `catalog --refresh` and reports `coordinatorRefresh` failures. Warm installed-profile discovery completes independently of the policy read. Leave `harnesses` and `models` untouched for workers, including Not in use. This fallback is for a managed contract, not legacy profile startup.

Retain all Crew coordinator variants for each exact provider/model behind the single `model-choices.js` result. Never alias Copilot's `github-copilot/claude-opus-5.5` to Claude Code's `claude-opus-5-5` by caption or punctuation. The former uses provider login, the latter a saved Claude account. Match by harness, availability and Crew's coordinator support, never by a list of supported products. Installation alone permits selection, not publication. Failed detection is unknown, not a confirmed empty inventory. Keep the saved label, explain recovery, and allow unrelated worker edits. This avoids both filtering out future CLIs and inferring a route from a worker listing.

### Edit the launch draft, not a second default

In `models.js` and the draft helpers, keep compatible bindings, prefill only a sole match on an explicit model change, or leave Profile awaiting selection. Reconcile login and effort against the chosen variant. Keep an unresolved or unsupported selection visible in the draft and dirty for Apply/Discard, never serialize an incomplete binding. Preserve Auto as From plan and show obsolete saved choices rather than repairing them on read. Worker-only edits do not validate or rewrite the saved launch.

For a launch edit, check the selected combination against authoritative Crew evidence and preview the exact `set-coordinator-launch` value including `preferred.harness` at the captured revision. Explain incompatibility on Apply rather than accepting a fallback as proof of support. Map `unsupported-coordinator` from either preview or apply to a safe profile/model explanation with the supplied reason, not a generic validation error or a retry. Keep the existing narrowly scoped backup-account preview handling, never treat a harness refusal as permission to prune backups. Require one matching successful preview before one write and authoritative reread. No profile, account or display preference is a second source of truth.

### Share layout and navigation

Use `model-lists.js` compact controls and column geometry for live, cached and placeholder states. Replace trailing padding with the Profile control spanning Floor, gap and grip; retain Model's pencil allowance and Account/Effort widths. Use the existing narrow breakpoint for the three-line layout. Fix any sizing, focus, selection or dismissal defects in the shared grid or dropdown with regression coverage, not a private picker.

Contribute one standard settings navigation row via the Crew declaration and shared plugin renderer. Route to the existing top-level Intelligence section with the current Settings machine, normal dirty-page handling and plugin checks. Retire the Crew role-page declaration, add link and account control, preserving dormant values across unrelated saves. Reuse this guarded navigation for launch repair with the captured launch machine instead of the last Settings machine.

### Dispatch a dedicated request through Tabs

Use the existing menu and Start rows, outline robot, local focus handlers and popup footprint calculation. Keep Coordinator independent of profile loading and numbering. Use only ordinary visibility for profile rows. Check current plugin availability, active space and pending state at activation, not just at render. An absent active space cannot imply a local launch.

Add a distinct Coordinator request kind to the shared launch queue in `profile-actions.js`. Capture the space, machine, origin, shell and expiring request identity without a profile key or custom argv. Reuse queue limits, pending Start state, per-machine exclusion and Tabs' job ownership; reject obsolete legacy role requests rather than translating them. A synthetic profile would inherit a command, invocation transforms and the wrong launch authority.

Tabs invokes a dedicated Crew gate. Reuse passive home resolution, tool/platform checks, owner checks, scoped PATH, role labels, terminal adoption and fixed `crew coordinator launch --home … --expect … --new --choice …` construction. Only the validated managed result may reach the worker. Never use legacy home initialization, login environment, profile transforms or gate-supplied command text. Keep revision and choice tokens inside the job, not preferences or confirmations.

### Confirm the exact saved route

In `models-command.js`, distinguish an explicit preference from Auto and backups using Crew's plan and, where needed, a same-revision policy read, not just the candidate index. Validate the managed candidate and account shape without the old three-name filter. Accept Crew-confirmed `codex`, `opencode` and `copilot` plans alongside the existing harnesses, even if absent from worker lists. Respect Crew's skipped choices and reasons, never manufacture alternatives. Use safe captions for model, Profile, account and effort. Notify for the unchanged explicit first choice; use the existing one-shot confirmation for Auto, a saved backup or a changed choice. Re-read the plan after presentation and check ownership, home, revision, token and selected candidate before dispatch. A change requires another decision; retain the bounded stop on repeated change. Crew still makes final admission.

A confirmed lost preference with no eligible saved route opens Intelligence on the same machine. Missing setup or incompatible contracts get setup/update guidance. Offline, ambiguous ownership, stale requests and uncertain dispatch stop without guessing or replay. An active owner points to the existing session. No launch or repair path saves policy.

## Risks / Trade-offs

- Crew support can lag installation → fixture both unsupported and newly supported responses for the same CLI. Keep its menu entry either way.
- Shared component changes can disturb worker columns, profile numbers or unrelated Settings actions → exercise real shared helpers in windowless fixture tests at standard and narrow widths, including keyboard, popup and disabled states.
- Two surfaces and asynchronous confirmation can race → exercise duplicate, cancel, expiry, machine switch, plugin disablement, owner and plan-change cases with fake command and terminal transports. Never start a real terminal, app or browser for these checks.

## Migration Plan

Deliver through the existing customization package mappings. Keep saved role flags, order, profile copies, old account values, Auto and backup policy in place. Explain the loss of legacy literal Crew startup and worker-login preference in the user and architecture guides. Older homes need explicit setup or update. Rolling back the customization restores the former UI without a reverse migration; explicit Crew policy edits remain Crew-owned. Before downgrading Crew itself, the person must replace a coordinator-only harness with a supported choice while the newer tool can still read the policy; older tools may reject the entire policy.
