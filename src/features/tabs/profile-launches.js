// Profile popups are short-lived; the mounted tab bar owns their startup jobs.
import { shared, setShared, spaces, machines, exec, readTextFile, appHome, run, notify } from './host.js';

import { pluginTransform, pluginGate, pluginGateReady } from './plugins.js';
import { openSettings } from './settings-dialog.js';
import * as overlays from './host.js';
import { requestSpaceStart } from './space-actions.js';
import { creationProgress, rememberLateSpaceTag, clearLateSpaceTags, SPACE_CREATION_LIFETIME } from './space-creation-state.js';
import { spacePreferences } from './space-preferences.js';

// What a role gate may hand to the launch worker: the home as startup cwd, a few
// namespaced labels and a scoped environment (PATH, CREW_* and FM_* only, so the
// coordinator's shell can resolve the crew tool and carry its settings). Argv stays
// the profile's literal command except for the fixed managed launcher below.
export const ROLE_ENV_KEY = /^(?:PATH|(?:CREW|FM)_[A-Z0-9_]{1,60})$/;
export function roleLaunch(value) {
  if (!value || typeof value !== 'object' || typeof value.cwd !== 'string' || !value.cwd.trim() || /[\0\r\n]/.test(value.cwd)) throw Error('The role did not resolve a startup folder.');
  const labels = {};
  for (const [key, text] of Object.entries(value.labels ?? {})) {
    if (!/^custom\.[a-z0-9][a-z0-9.-]{0,60}$/.test(key) || typeof text !== 'string' || text.length > 400 || /[\0\r\n]/.test(text)) throw Error(`The role produced an invalid label: ${String(key).slice(0, 40)}`);
    labels[key] = text;
  }
  const env = {};
  for (const [key, text] of Object.entries(value.env ?? {})) {
    if (!ROLE_ENV_KEY.test(key) || typeof text !== 'string' || text.length > 8192 || /[\0\r\n]/.test(text)) throw Error(`The role produced an invalid environment entry: ${String(key).slice(0, 40)}`);
    env[key] = text;
  }
  return { cwd: value.cwd.trim(), labels, env };
}

// Keep the plan in this launch job, never in shared state or dialog props.
// A dialog can only answer its own one-shot request, not supply a command.
function presentChoice(owner, cx, job, detail, kind) {
  if (kind === 'first') {
    notify({title:'Starting Crew', body:detail, level:'info'});
    return true;
  }
  return new Promise(resolve => {
    const request = `${job.token}-${kind}`;
    const pending = owner.profileDecisions ??= new Map();
    const overlay = overlays.openOverlay({mod:'custom-confirm', kind:'dialog', modal:true, frame:'none', width:440,
      props:{action:'start-crew', request, detail, changed:kind === 'changed', auto:kind === 'auto'}});
    const timeout = cx.timer.after(45000, () => {
      pending.delete(request);
      overlays.closeOverlay(overlay);
      resolve(false);
    });
    pending.set(request, accepted => {
      pending.delete(request);
      timeout.cancel();
      resolve(accepted);
    });
  });
}

function managedCommand(plan, cwd) {
  const {home,revision,choiceToken} = plan;
  if (typeof home !== 'string' || !/^[A-Za-z]:[\\/]/.test(home) || /[\0\r\n]/.test(home) ||
      ![home,`${home}\\coordinator`].some(folder => cwd.toLowerCase() === folder.toLowerCase()) ||
      ![revision,choiceToken].every(value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)))
    throw Error('Crew did not return a valid launch plan.');
  return ['crew','coordinator','launch','--home',home,'--expect',revision,'--new','--choice',choiceToken];
}

const LAUNCHES = 'custom.profile-launches';
const spaceTag = token => `__custom-start-${token}`;
// A Coordinator job that asked for a new space holds a lease until it dispatches the
// launch. A timer renews it through every wait; a reload drops the timer.
const LEASE_MS = 5000, BEAT_MS = 1000, GRACE_MS = 1500;
const patchLaunch = (token, patch) => setShared(LAUNCHES, (shared(LAUNCHES) ?? []).map(j => j.token === token ? { ...j, ...patch } : j));
const released = token => (shared(LAUNCHES) ?? []).some(j => j.token === token && j.released);

function holdLease(cx, token) {
  let timer;
  const beat = () => {
    if (!(shared(LAUNCHES) ?? []).some(j => j.token === token && j.phase === 'starting')) return;
    patchLaunch(token, { lease: Date.now() + LEASE_MS });
    timer = cx.timer.after(BEAT_MS, beat);
  };
  beat();
  return () => { timer?.cancel(); patchLaunch(token, { lease: 0 }); };
}

// End a job whose lease lapsed. Its request tag, if only the job knew it, goes to the late-tag cleanup.
function releaseInterrupted(owner, cx) {
  const lapsed = () => (shared(LAUNCHES) ?? []).filter(j => j.phase === 'starting' && j.lease > 0 && j.lease <= Date.now());
  if (owner.releasingLaunches || !lapsed().length) return;
  owner.releasingLaunches = true;
  cx.spawn(async cx => {
    try {
      await cx.sleep(0);
      const seen = lapsed();
      // After a sleep or a stalled UI a running job's overdue timer fires before this one.
      await cx.sleep(GRACE_MS);
      const lost = lapsed().filter(j => seen.some(s => s.token === j.token && s.lease === j.lease));
      if (!lost.length) return;
      const tokens = new Set(lost.map(j => j.token));
      setShared(LAUNCHES, (shared(LAUNCHES) ?? []).map(j => tokens.has(j.token) ? { ...j, phase: 'failed', released: true, expiresAt: Date.now() + 1000 } : j));
      for (const j of lost) if (j.sent) rememberLateSpaceTag(j.machine, spaceTag(j.token));
      notify({ title: 'Could not start Coordinator', body: 'Starting it was interrupted, so Coordinator was not started.', level: 'error' });
      clearLateSpaceTags(cx);
    } finally { owner.releasingLaunches = false; }
  });
}

// A Coordinator request made with no open space: ask for one as New space does, then bind the
// job to that request's own space, never to whatever else is open or selected.
async function openJobSpace(job, cx, live) {
  const tag = spaceTag(job.token), startPage = spacePreferences().showStartPage;
  if (!requestSpaceStart({ machine: job.machine ?? '' }, tag)) return null; // It reported why.
  const until = Date.now() + SPACE_CREATION_LIFETIME + 5000; // Within the job's own lifetime.
  patchLaunch(job.token, { sent: !startPage }); // With the Start page on, its request keeps the tag.
  let id = null, finished = !startPage, away = 0;
  while (live() && Date.now() < until) {
    if (startPage) {
      const request = creationProgress().requests.find(r => r.token === tag);
      if (request?.phase === 'failed') break; // A half-made space is never used.
      id = request?.space ?? id;
      finished ||= request?.phase === 'done';
    } else if (!id) {
      const opened = spaces().find(s => (s.machine ?? null) === job.machine && s.tabs.some(t => t.name === tag));
      if (opened) {
        id = opened.id;
        run('tab.rename', { id: opened.tabs.find(t => t.name === tag).id, name: '' });
        patchLaunch(job.token, { sent: false });
      }
    }
    const space = finished && id && spaces().find(s => s.id === id && (s.machine ?? null) === job.machine);
    const tab = space && space.active && space.tabs.find(t => t.active);
    if (tab) return { space: id, originTab: tab.id };
    // The space opened but another one stays selected. A second covers the host still selecting it.
    away = space && !space.active && spaces().some(s => s.active) ? away + 1 : 0;
    if (away > 10) throw Error('Another space was selected, so Coordinator was not started.');
    await cx.sleep(100);
  }
  if (!startPage && !id) rememberLateSpaceTag(job.machine, tag); // With the Start page on, its own request does this.
  throw Error('The new space did not open, so Coordinator was not started.');
}

export function startProfileLaunches(owner, cx) {
  if (!cx?.spawn) return;
  releaseInterrupted(owner, cx);
  clearLateSpaceTags(cx);
  owner.profileLaunches ??= new Set();
  const key = LAUNCHES;
  for (let job of shared(key) ?? []) {
    if (job.phase !== 'queued' || job.expiresAt <= Date.now() || owner.profileLaunches.has(job.token)) continue;
    owner.profileLaunches.add(job.token);
    cx.spawn(async cx => {
      await cx.sleep(0);
      const coordinator=job.kind==='coordinator';
      const current = () => (shared(key) ?? []).some(j => j.token === job.token && j.phase === 'starting' && j.expiresAt > Date.now()) &&
        (!coordinator || (pluginGateReady('crew.coordinator') && spaces().some(s=>s.id===job.space&&s.active&&(s.machine??null)===job.machine&&
          (s.tabs.find(t=>t.active)?.id??null)===job.originTab)));
      const state = phase => {
        const jobs = shared(key) ?? [];
        if (!jobs.some(j => j.token === job.token && j.phase !== phase)) return;
        setShared(key, jobs.map(j => j.token === job.token ? { ...j, phase, expiresAt: Date.now() + (phase === 'starting' ? 60000 : 1000) } : j));
      };
      let managedDispatch = false, endLease = null;
      try {
        if (!(shared(key) ?? []).some(j => j.token === job.token && j.phase === 'queued' && j.expiresAt>Date.now())) return;
        state('starting');
        if (!machines().some(m => m.name === job.machine && m.layout === 'ready') || job.space && !spaces().some(s => s.id === job.space && (s.machine ?? null) === job.machine))
          throw Error('The target machine or space is no longer available.');
        if (job.newSpace) {
          endLease = holdLease(cx, job.token);
          const opened = await openJobSpace(job, cx, () => (shared(key) ?? []).some(j => j.token === job.token && j.phase === 'starting' && j.expiresAt > Date.now()));
          if (!opened) { state('failed'); return; }
          job = { ...job, ...opened, newSpace: false };
          // The launch gets its full time again; opening the space used part of it.
          setShared(key, (shared(key) ?? []).map(j => j.token === job.token ? { ...j, ...opened, newSpace: false, expiresAt: Date.now() + 60000 } : j));
        }
        // A role-marked profile must be prepared by its plugin gate first. Any refusal ends
        // the job here: a coordinator profile is never started as an ordinary agent.
        let role = null, managed = null;
        if(coordinator){
          if(!current())throw Error('Coordinator is unavailable. Check Crew and the active space.');
          const gate=await pluginGate('crew.coordinator',{machine:job.machine,space:job.space,token:job.token,
            isCurrent:current,presentChoice:(detail,kind)=>current()&&presentChoice(owner,cx,job,detail,kind)});
          if(!gate.ok)throw Error(gate.reason);
          if(gate.plugin!=='crew'||!gate.value.managed||!current())throw Error('The Crew launch request expired or is invalid.');
          const plan=gate.value.managed;
          if(plan.cancelled){state('cancelled');return;}
          if(plan.repair){
            openSettings({section:'intelligence',intelligenceMachine:job.machine},{height:620});
            throw Error(plan.repair);
          }
          role=roleLaunch(gate.value);
          managed=managedCommand(plan,role.cwd);
          role.env={PATH:role.env.PATH};
        }else if(job.role){
          if(job.role==='firstmate')throw Error('Use Coordinator in + or Start instead.');
          const gate=await pluginGate(`profile.role.${job.role}`,{...job,isCurrent:current});
          if(!gate.ok)throw Error(gate.reason);
          if(gate.value.managed)throw Error('Unexpected managed launch.');
          role=roleLaunch(gate.value);
        }
        const source = await readTextFile(`${appHome()}/mods/custom-new-menu/profile-launch.cjs`);
        if (!source) throw Error('Profile startup is unavailable.');
        // Plugins may adjust how the agent starts (A1 colors adds its space's color).
        const argv=managed ?? await pluginTransform('profile.launch',job.argv,{space:job.space,machine:job.machine,profile:job.profile,role:job.role??null});
        if (managed && !current()) throw Error('The Crew launch request expired. Review the current choice.');
        if(!machines().some(m=>m.name===job.machine && m.layout==='ready') || job.space && !spaces().some(s=>s.id===job.space && (s.machine??null)===job.machine))throw Error('The target machine or space is no longer available.');
        // From here the launch may exist, so an interruption can no longer say it did not start.
        endLease?.(); endLease = null;
        const local = id => job.machine && id?.startsWith(`${job.machine}/`) ? id.slice(job.machine.length + 1) : id;
        managedDispatch = Boolean(managed);
        const result = await exec('node', ['--input-type=commonjs', '-e', source, '--', JSON.stringify({
          stage: 'launch-profile', profile: coordinator?undefined:job.profile, space: local(job.space), shell: job.shell, argv, cwd: role ? role.cwd : job.cwd,
          ...(role ? { role: coordinator?'firstmate':job.role, labels: role.labels, env: role.env } : {}),
        })], { on: job.machine, timeout: 45000 });
        const reply = result.code === 0 ? JSON.parse(result.stdout) : null;
        if (!reply?.ok) throw Error(reply?.error || 'Profile startup could not be confirmed. Check the new tab before trying again.');
        managedDispatch = false;
        const tab = job.machine ? `${job.machine}/${reply.tab}` : reply.tab;
        const space = job.machine ? `${job.machine}/${reply.space}` : reply.space;
        let shown = false;
        for (let i = 0; i < 60; i++) {
          shown = spaces().some(s => s.id === space && s.tabs.some(t => t.id === tab));
          if (shown) break;
          await cx.sleep(100);
        }
        if (!shown) throw Error('The profile started, but its tab has not appeared yet. Do not launch it again.');
        const active = spaces().find(s => s.active), activeTab = active?.tabs.find(t => t.active)?.id;
        if (job.space ? active?.id === job.space && [job.originTab, tab].includes(activeTab) : !active || active.id === space)
          run('tab.select', { id: tab });
        state('done');
      } catch (e) {
        state('failed');
        if(e?.obsolete || released(job.token))return; // A release has reported it already.
        notify({ title: coordinator?'Could not start Coordinator':job.role ? `Could not start ${job.name || 'profile'} as crew coordinator` : `Could not open ${job.name || 'profile'}`, body: managedDispatch ? 'Crew startup could not be confirmed. Check the terminal before starting again.' : e?.message || 'Profile startup failed.', level: 'error' });
      } finally { endLease?.(); owner.profileLaunches.delete(job.token); }
    });
  }
}
