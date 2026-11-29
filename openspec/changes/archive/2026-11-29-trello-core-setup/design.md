# Design

## Context

See proposal.md for motivation. Planning starts on main at `c838883c305c8f3da8711a8c9f7a13f3b743f0f6`. The approved investigation is `trello-remote-options/report.md` in the coordinator's task records; its Core 0.1.19 source inspection and canary establish that `hc exec -i` carries input in memory through the existing encrypted machine connection. Its real Windows token queries found normal Core/exec and elevated SSH for the same pc2 SID.

Observed code boundaries:

- `src/plugins/api.js::privateAction` creates the desktop-only, short-lived capability WebSocket bridge; the public native App exec API has no stdin. Keep that bridge.
- `trello-transport.cjs` captures `hc machine ls` identity/session, then starts independent SSH. `trello-bootstrap.cjs` verifies normal execution, Core hello and home, emits READY and only then receives secrets. Core exec instead receives a complete stdin value and returns a completed result.
- `trello-install.cjs` packages a fixed public file list and reuses the owned launcher installer. The remote package deliberately omits the desktop bridge/dispatcher. `owner.cjs`, Store, controller and protected host control already implement setup/grants and conservative authority reset.
- `actions.js` uses the dispatcher for probes/status, runtime fixes, private owner actions and global access. `discovery.js` uses the same dispatcher for host preparation and enable/disable reconciliation. Changing only installation would leave later actions blocked by SSH.
- The CLI reads its execution-host store and contacts Trello directly; no desktop RPC belongs on this data path.

PR #130 is an open plan at `dbf8b3b690fc9758261c0280ed0f31b680d2b945`. It owns stricter Windows private-record predicates and protected installer/launcher outputs, not Core routing. Neither that plan nor #117 is implemented on this branch.

## Goals / Non-Goals

**Goals:** One fixed, bounded Core adapter for all Trello management/preparation; explicit trust semantics; remote stores usable by the normal agent user; no hidden transport retry; isolated real-Core acceptance.

**Non-Goals:** Native App/Core rebuilds, direct custom named-pipe clients, privilege lowering/elevated writers, UAC/account/sshd changes, new authentication or host-key enrollment, permanent listeners, desktop credential forwarding for agent data access, automatic copying of any saved token, broader ACL migrations or generic deployment changes. No real-token or real-board test is authorized by this plan.

## Decisions

### 1. Trust the configured authenticated Core, with public preflight and destination rechecks

**Decision presented for approval:** the selected configured Core is a trusted recipient of stdin secrets. This replaces, for the Core route only, SSH's same-process READY-before-secret property with fresh public preflight followed by a separate credential-bearing exec. Plain `hc exec -i` cannot provide an interactive handshake; do not describe it as one.

Before dispatching secret input:

1. Resolve the exact non-temporary, non-custom-via selected machine from the local Core inventory; capture stable Core ID and session, not just display name/SSH alias. Require connected state and generation/capability evidence for stdin execution (known-working Core 0.1.19 is the starting compatibility evidence, not an exact-version allowlist).
2. Run a fixed **public** probe via that same Core route. Resolve the actual execution principal, canonical OS profile, resolved Herdr home and installed runtime revision; reject root/elevated tokens, unsafe paths and unreadable proof. On Windows, obtain the effective token SID/elevation, match the actual profile/home and user-owned Core metadata, and verify the existing Core server identity/token where accessible. Use local `hc connect` hello to match Core ID/generation/session, with a sanitized environment; do not import #117's direct named-pipe connector. Failure to obtain required identity proof is refusal, not permission to guess from the username.
3. Compare the probe with any captured destination binding and controller membership, preserving existing protected binding semantics rather than silently adopting a different user/home. Re-read current machine routing and UI generation/deadline immediately before sending stdin. A replacement Core/session/user/home requires a fresh check, never implicit retargeting.
4. Include the expected public identity binding and runtime revision in the fixed request. The destination worker repeats identity, token, home and revision checks before using credentials, invoking owner/installer work or committing private changes. Preserve monotonic deadline/before-commit checks. Revalidate the caller's route before publishing an acknowledgement.

The proof is evidence supplied over an already authenticated configured connection, checked against local captured identity; it is **not independent attestation** of a malicious host. Core and both OS user accounts are in the trust boundary. A compromised remote Core, same-user process or administrator can forge public evidence, capture input/token, keep it, contact Trello with the token's full upstream rights, forge results or change local policy. A route/session race can deliver input to the trusted channel before the worker rejects it. No claim that post-receipt checks undo disclosure. Base64 is serialization; encryption comes from the existing machine link. Capability loopback is local and not TLS. Memory dumps/tracing/backups remain outside the confidentiality guarantee.

Alternative rejected: silently claim SSH READY remains intact over `hc exec -i`. An encrypted-envelope/key-exchange or authenticated streaming protocol could provide a different property but is not required for this trusted same-user customization and would be separate scope. Use a separate short-lived remote token, read-only where sufficient, to limit exposure/revoke that machine independently.

### 2. Add a fixed Core adapter, not a generic remote executor

Keep `trello-transport.cjs::dispatch` as the single lifecycle entry. Factor the Core transport/bootstrap into narrowly packaged modules if needed to avoid coupling Core's one-request protocol to SSH's interactive parser. Share canonical public identity/validation code where possible, but retain the SSH pre-secret readiness and elevation guard unchanged in meaning. Do not copy storage logic into a bootstrap.

The desktop Node bridge spawns the installed `hc` with fixed `exec --on <captured target> -i` arguments and a public fixed bootstrap. Write the bounded request to the child's stdin, never argv/env; `hc` serializes it in Core RPC memory and Core feeds a noninteractive worker pipe. Node 20+ remains required. Use the correct captured local Core session for dispatch and the destination session for remote hello; unsupported session/routing evidence fails closed. No automatic Core start/restart.

Enforce existing or tighter limits: one authenticated bridge use, at most 256 KiB action/package input (and below Core's 8 MiB input maximum), 2 MiB bounded output, fixed action allowlist, finite child/Core/request deadlines within the bridge's 60 seconds, sanitized result schema and no stderr/exception forwarding. Check encoded package bounds before any install dispatch; do not split secrets into files. Preserve the Windows public-command budget with compression/short fixed bootstrap where necessary. No caller-supplied command, module path, arbitrary environment or production provider URL/test hook.

Treat stdin closure as normal complete input for Core, not the SSH bootstrap's disconnect signal. Cancel/timeout terminates local owned children, prevents follow-ups and stale publication, but cannot promise cancellation of remote native work. Results are projected to safe codes and account/board hints; fake-secret echo guards cover output and error envelopes. No request logging, raw hc stdout/stderr dumping, secret environment variables, terminal input or handoff file.

**Compatibility:** prefer Core whenever suitable capability/identity proof exists. Retain strict direct SSH only when a public capability response positively establishes lack of Core stdin support, before any action dispatch; each fallback still needs its own valid READY and normal identity. Offline Core, generic errors, malformed/ambiguous identity, changed routes, ACL failure or possible Core dispatch never mean "try SSH." In particular pc2's elevated SSH is not needed when its normal Core succeeds, and is never made eligible itself.

### 3. Route the entire lifecycle, preserving #130's storage ownership

Use the adapter for runtime probe/install/update; owner status/save/verified replacement/removal/verify/discover/board policy; controller global apply/status and acknowledgements; discovery preparation and enable/disable cleanup. Rotation remains existing explicit remove-then-save in Settings or explicit headless rotate; it never inherits the old account's grants. Maintain status-local-versus-explicit-provider-verification behavior.

The public installer carries only fixed runtime/help/launcher files, never desktop private actions or secrets. Runtime installation/update is explicit, preserves credentials/control/policy and ownership journals, refuses unknown/modified output and uses existing rollback/later-edit safeguards. Initial save starts a new host read-only; write permission still needs explicit global Access application and host gates. Access failures stay Pending with explicit Retry; offline hosts retain their last acknowledged rights, including prior writes.

Coordinate with #130 without duplicating it: keep this branch on main, reserve credentials ACL predicates/output writers/launcher locks and protected replacements to that PR, and consume their APIs when landed. If #130 is still in flight, implement routing against main's current interfaces, keep shared-file changes confined to transport integration, and reconcile changed installer signature/package dependencies with its owner before final publication. Include its landed storage regressions when available; never weaken them to make Core pass. No dependency or cherry-pick from #117, including its pipe/elevated writer or two-token storage changes. Its independent hardening belongs to #130. Do not edit/close #117 in this task; the coordinator can supersede it after this lands.

### 4. Settings and launch behavior

No transport picker, new wizard or credential-copy action. The person selects pc2, enables Trello, sees Requirements **Not installed → Install → Ready**, enters masked API key/token and presses **Save → Saving**, then sees the saved account-name row with Ready/hover Remove. Existing Boards Active/Inactive picker explicitly adds named boards. Access stays one global Read-only/Read-write choice with named Pending/Retry hosts. Preserve current selected-host confirmations, input retirement and stale-generation guards.

Add a short visible note near account setup: **"Agents running as your user on this machine can read its token. Use a separate token for this machine."** Full trust/exposure details live in docs/offline help, not repeated row errors.

| Failure | What Settings does |
| --- | --- |
| Core offline before dispatch | One short selected-machine unavailable message with Check/reconnect guidance; no local data, false Ready or automatic SSH attempt. |
| Wrong/elevated/unverifiable identity | One unavailable explanation; hide unsafe Install/Save/board actions; Check can obtain fresh evidence. Normal Core success is not blocked by the separate SSH token. |
| Runtime missing/outdated | Existing explicit Install/Update action, no secret submission until compatible runtime is verified. |
| Ownership/ACL conflict | Keep the specific safe storage/runtime refusal; do not offer Save as repair or change existing files/ACLs automatically. |
| Disconnect/cancel/timeout after install or private change may start | "Setup outcome unknown. Check this machine before retrying." Retire inputs, invalidate write-ready context, require fresh destination status/runtime probe and a new explicit action; do not claim rollback or replay. |
| Global access host fails | Existing named Pending and Retry; do not claim disconnected-host revocation. |
| Late old-target reply | Discard publication into the new selection; preserve attribution of possible effects to the captured host. |

Optional agent preparation uses the same Core adapter to reconcile owned announcements and validated bin/PATH data; it never silently installs, blocks ordinary/coordinator startup or weakens required role/account gates. No session restart, persistent PATH edit or input injection. Ordinary agent data operations remain direct remote CLI-to-Trello and never call this setup bridge.

## Targeted validation after approval

Run only relevant transport, Settings, global-access, discovery/launch, installed CLI and packaging regressions, extending existing fixtures rather than inventing a second owner model. Use fake secret sentinels and injected provider responses. Add Core-specific identity/capability/session/normal-token proof and worker/exec protocol tests, fallback-only-on-positive-unsupported tests, pre-dispatch no-secret assertions, changed route/runtime/user/home, cancellation, lost-reply and unknown-outcome recovery. Existing SSH READY and elevated-refusal tests must stay meaningful, not be bypassed by default Core mocks. Reuse #130's ACL/output regressions when landed.

Real proof is opt-in and recorded separately from routine regressions:

- Use this machine's **actual normal-user Core** for fixed public stdin/token/identity probes and an installed lifecycle in a disposable home/bin outside the checkout. Exercise pc2 through its actual configured Core connection when available. Record exact Core version/session, effective token context and whether transport is local or truly remote; no injected machine response may be called remote proof.
- Send only fake key/token sentinels through the actual bridge/stdin route. For successful save/rotation/board/access lifecycle, use a fixture-only injected provider in the disposable worker harness with no network fallback, never an arbitrary-provider override in shipped setup. Separate this from production provider authentication: a fake token cannot prove successful real Trello login.
- Exercise public Install/Update, protected fake-store ACL/ownership, status/verify/remove, rotation/grant reset, board add/remove, read-only new host/global access Pending/Retry, launch preparation and installed CLI by-name reachability. Demonstrate direct CLI reads with an injected fake Trello provider after closing the disposable desktop/bridge, with no source checkout dependency or desktop RPC. Do not switch off the real desktop or stop existing Core to simulate independence.
- Cover real stdin delivery and identity with production adapter/bootstrap where possible, and distinguish every fixture-only seam. Inject disconnect/lost acknowledgement at the test boundary instead of disrupting the production machine connection. Capture native Settings states in a disposable terminal-free app with the packaged card and fake account/provider data, outside-checkout pictures and stop receipts.
- Keep all output/scratch under `C:/Users/tprokopiev/.crew/tasks/trello-core-setup`; use explicit disposable target roots, never read/change the real store or production bin. Stop every disposable app/Core/server/worker started, but not the pre-existing Core. If real remote connectivity or OS inspection prevents required proof, report that gap explicitly rather than replacing it with mocked success.

Proposed focused commands include `node tests/trello-core-transport.test.mjs` (new), `node tests/trello-remote.test.mjs`, `node tests/trello-global-access.test.mjs`, `node tests/trello-remote-settings.test.mjs`, `node tests/trello-unavailable.test.mjs`, `node tests/trello-agent-launch.test.mjs`, `node tests/private-actions.test.mjs` and `node tests/trello-contract.test.mjs`, plus only the affected installed/native fixtures. Do not run the full local suite or wait for hosted CI before handoff.

## Risks / Trade-offs

- [Compromised trusted Core can steal a token] → Explicit trust approval and disclosure, preflight against accidental misrouting, worker rechecks, separate short-lived least-privilege token; no false attestation claim.
- [Core offline mid-setup or acknowledgement lost] → Conservative unknown outcome, fresh read before explicit retry, no automatic replay/fallback or rollback claim.
- [Core exec survives caller cancellation] → Bound child/worker deadlines and commit guards; unknown-result semantics rather than a false remote cancellation guarantee.
- [#130 changes shared installer/package dependencies] → Coordinate API/packaging changes and retain its verifier/output checks; no storage reimplementation or elevated shortcut.
- [Legacy output fails stricter #130 ACL checks] → Preserve refusal and bytes; no hidden recursive ACL repair or migration.
- [Normal-token and SSH fallback diverge] → Shared validation/owner contracts with distinct tested transport state machines; keep elevated SSH denied.
- [Fake credentials cannot prove live Trello access] → Real Core channel/OS/store evidence plus clearly labeled injected-provider lifecycle; real token use remains separately authorized.

## Migration Plan

Publish this plan as a draft and stop for approval. After approval, implement transport, lifecycle and Settings/launch integration in that outcome order. Consume #130 when landed without re-importing its scope, update transport/security/offline help and register new runtime dependencies. No credential migration or auto-provisioning: each remote host is explicitly installed/configured by its owner. Existing SSH-only suitable hosts keep their safe compatibility path. Existing per-host policy remains local and unchanged until explicit actions.

Rollback through normal owned deployment/runtime recovery preserves private stores and later edits; an older SSH-only desktop may again refuse pc2 setup, but an already configured pc2 CLI remains independent. Revocation is a Trello-side action, not a claim of rollback or disconnected-host deletion.
