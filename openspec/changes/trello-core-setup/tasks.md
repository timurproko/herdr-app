# Tasks

## 1. Authenticated Core stdin transport binds secrets to a verified normal-user destination

- [x] 1.1 Add fixed public capability/preflight and destination checks for captured machine/Core ID/session, effective normal token, OS principal/profile/home and runtime revision; verify mismatches, unsafe evidence and pre-dispatch expiry send no fake secret in new focused Core transport tests.
- [x] 1.2 Add bounded one-request Core stdin dispatch behind the existing capability bridge, with destination rechecks, sanitized projections, cancellation/deadlines and unknown-outcome handling; verify fake sentinels never enter argv/env/logs/files and lost replies never cause replay.
- [x] 1.3 Keep strict SSH READY and elevation guards and select that route only on positive unsupported Core capability before action dispatch; verify unavailable/changed/uncertain Core never falls back and existing SSH refusal tests remain effective.
- [x] 1.4 Register self-contained Core adapter/bootstrap dependencies and document the preflight-versus-READY trust change in private-actions guidance; verify installed imports/public-command and input budgets without source-checkout access.
- [x] 1.5 Add and run opt-in actual normal-user Core stdin/identity canary proof in an outside-checkout disposable target, recording Core/session/token context and any remote pc2 connectivity limitation; verify no production setup or existing Core was changed.

## 2. Complete Trello management uses Core while preserving protected host-local authority

- [ ] 2.1 Connect public runtime probe/Install/Update to the Core adapter and existing installer; verify owned output conflict/update/rollback checks and unchanged private bytes using disposable installed-runtime regressions, consuming PR #130 APIs without copying its storage writers.
- [ ] 2.2 Route status/save/verify/explicit rotation/removal and board discovery/add/remove through the same captured Core binding; verify owner CAS, fake-provider lifecycle, grants cleared on replacement/removal, local-store isolation and new-host read-only defaults.
- [ ] 2.3 Route controller access application/receipts and enable/disable reconciliation through Core; verify named Pending/Retry, offline retained authority, changed-identity rejection and no implicit grant replay in global-access regressions.
- [ ] 2.4 Cover the installed lifecycle through real Core into disposable normal-user homes/bins with fake credentials and fixture-only provider responses; verify ACL/ownership readback, successful removal/rotation and changed/lost acknowledgements while documenting real-versus-injected seams.
- [ ] 2.5 Document remote-local storage, direct Trello data access, rotation/update and offline authority in Trello/offline-help guidance; demonstrate installed CLI enforcement and fake-provider reads after the disposable desktop/bridge stops, without a source checkout or desktop RPC dependency.

## 3. Settings and optional launch preparation expose the Core lifecycle with safe recovery guidance

- [ ] 3.1 Preserve selected-machine Install, masked Save/Saving, account/board rows and global Access controls while adding one concise same-user token warning and separate-machine-token suggestion; verify native-card and declaration/renderer regressions.
- [ ] 3.2 Present honest Core-offline, identity/elevation, permission and unknown-outcome states, retire obsolete inputs and require fresh status before explicit retry; verify unsafe controls stay absent and old-target replies never replace the current selection.
- [ ] 3.3 Route optional launch preparation/owned announcements and validated bin/PATH through Core; verify supported tool-shell reachability, no auto-install, no persistent PATH/input changes and no ordinary/coordinator launch veto from optional failure.
- [ ] 3.4 Extend disposable native Settings proof for remote Install/save/boards/access, unknown-outcome recovery and the warning copy; capture outside-checkout pictures and stop every disposable app/Core/server/worker before handoff without stopping the existing Core.
- [ ] 3.5 Update README, Trello security/help and testing guidance to distinguish real Core evidence, injected providers, compatibility SSH and compromised-Core limits; verify focused contract/packaging tests and reconcile shared installer/docs with PR #130 without importing PR #117.
