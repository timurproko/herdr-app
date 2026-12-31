// Profile popups are short-lived; the mounted tab bar owns their startup jobs.
import { shared, setShared, spaces, machines, exec, readTextFile, appHome, run, notify } from './host.js';

import { pluginTransform, pluginGate, pluginGateReady } from './plugins.js';
import { openSettings } from './settings-dialog.js';
import * as overlays from './host.js';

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

export function startProfileLaunches(owner, cx) {
  if (!cx?.spawn) return;
  owner.profileLaunches ??= new Set();
  const key = 'custom.profile-launches';
  for (const job of shared(key) ?? []) {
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
      let managedDispatch = false;
      try {
        if (!(shared(key) ?? []).some(j => j.token === job.token && j.phase === 'queued' && j.expiresAt>Date.now())) return;
        state('starting');
        if (!machines().some(m => m.name === job.machine && m.layout === 'ready') || job.space && !spaces().some(s => s.id === job.space && (s.machine ?? null) === job.machine))
          throw Error('The target machine or space is no longer available.');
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
        if(e?.obsolete)return;
        notify({ title: coordinator?'Could not start Coordinator':job.role ? `Could not start ${job.name || 'profile'} as crew coordinator` : `Could not open ${job.name || 'profile'}`, body: managedDispatch ? 'Crew startup could not be confirmed. Check the terminal before starting again.' : e?.message || 'Profile startup failed.', level: 'error' });
      } finally { owner.profileLaunches.delete(job.token); }
    });
  }
}
