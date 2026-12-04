# Private action handoff

An explicit Settings action starts one loopback-only, single-use WebSocket bridge.
Its payload stays in memory and reaches the fixed owner worker through stdin.
There is no permanent service, temporary secret file, argv/environment payload or
shared-state rendezvous. Ordinary sessions expire within 60 seconds. Only the
operation-bound public `runtime.install` handoff may last 330 seconds; it rejects
other actions and extra payload fields, so no credential operation gains time.
Sessions reject browser Origin requests, disable compression and cap input at 256 KiB. Closing an authenticated
socket terminates the bridge and any still-running worker; a possibly completed
setup must be reconciled from destination status, never replayed automatically.

The preferred Trello route uses the existing authenticated Core machine connection
and `hc exec -i`. A public preflight verifies captured Core ID/session, normal
execution user/profile/home and runtime revision before a separate secret-bearing
request is sent. The worker rechecks binding and revision before using/committing
input. Core necessarily receives the complete stdin request first: this is **not**
SSH's same-connection READY-before-secret guarantee. The configured Core is trusted;
a compromised Core or same-user process can capture the token or forge evidence.
No credential is placed in argv/environment, a transcript or a handoff file. Core
results are bounded and sanitized, cancellation cannot promise remote rollback,
and uncertain changes require a fresh status before explicit retry, never replay.

Only positively unsupported Core stdin capability permits compatibility SSH;
identity/offline/permission/uncertain Core failures never trigger that fallback.
The legacy SSH route additionally captures a configured direct-SSH Core/session and
execution user/home, verifies READY before stdin payload, and uses only existing
host-key/key-auth trust. The bridge remains local; no listener runs remotely.
Temporary/custom-via/unverifiable/elevated identities refuse rather than falling
back to local setup. Only a fixed owner worker or public Trello-only runtime
installer is reachable, never a caller-supplied command/path/script. Runtime
installation reuses the owned launcher module, refuses conflicts, preserves
private files and keeps a public rollback snapshot. Its soft execution bound is
180 seconds plus 120 seconds of cleanup; Core/SSH transport allows 310 seconds
and its local handoff 330 seconds. Probe/credential workers remain at 55 seconds.
A real uncached direct fresh install measured 57.011 seconds; the final disposable
native selected-Core worker took 117.145 seconds with real output ACLs (including
a fixture-only 2.5-second observation delay). The 180-second soft bound leaves
62.855 seconds of headroom over the slower observed path, about 54 percent.
These are bounded allowances, not a hard real-time performance promise.

A protected pending record binds the rollback journal/digest, execution PID and
exact bin-lock identity to the home/bin before runtime writes. Normal timeout
rolls back under cleanup headroom. A later explicit Install may recover a dead
writer's transaction only while output hashes and lock identity still match;
live/unprovable writers, changed locks, unsafe ACLs and later edits refuse.
Status never replays a transaction or reports a pending installation Ready.
Compatibility SSH sends its compact fixed probe first, then the hash-bound exact
installer source over stdin after READY, within the unchanged 256 KiB limit.
No UI-supplied script or arbitrary command is accepted. Tests inject SSH/identities.

`vendor/ws/` is the unmodified npm `ws@8.23.0` package (MIT):

- npm tarball integrity: `sha512-wCkmX8QMOrKjgO8HW2WyDbTSGeqkocxgDzS9iR79rEAexty6/2qzilx3Ag8Tqf9ykop3irLKle0MtVn5qjVnoQ==`
- npm shasum: `e1af4314ad9d4cfde4684d08a9f09b322830e84e`
- Upstream: https://github.com/websockets/ws
- Full license is retained and shipped as `vendor/ws/LICENSE.txt`.

The fixed entry disables ws's optional native addons before loading it. Review
focus: bounded receive payload, no per-message compression, no caller-controlled
URL/command/path, first-frame session check, consumed-session rejection, sanitized
fixed-worker JSON, hard lifetime and disconnect cleanup. No third-party code is
modified or downloaded at runtime. Tests inject fake workers and transport.
