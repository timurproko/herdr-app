// Opt-in, GET-only diagnostic. This checks event-policy admission, not scheduler health.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const repository = 'timurproko/herdr-app';
export const workflowPath = '.github/workflows/review-labels.yml';
const policyPath = `repos/${repository}/actions/policies`;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const strings = value => Array.isArray(value) && value.every(item => typeof item === 'string' && item.length > 0);
const unknown = error => ({ status: 'unknown', reason: error.message, denials: [], applicablePolicyIds: [] });

// Deliberately limited to this caller's unquoted block-mapping syntax. A format
// change must fail closed instead of silently checking an empty event list.
export function workflowEvents(yaml) {
  const lines = yaml.replaceAll('\r\n', '\n').split('\n');
  const starts = lines.flatMap((line, index) => line === 'on:' ? [index] : []);
  if (starts.length !== 1) throw Error('Expected one unquoted on: block mapping');
  const events = [];
  for (const line of lines.slice(starts[0] + 1)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    if (/^\S/.test(line)) break;
    if (/^  \S/.test(line)) {
      const match = line.match(/^  ([a-z_]+):\s*(?:#.*)?$/);
      if (!match || events.includes(match[1])) throw Error('Unsupported or duplicate caller event syntax');
      events.push(match[1]);
    } else if (!line.startsWith('    ') || !events.length) {
      throw Error('Unsupported caller event indentation');
    }
  }
  if (!events.length) throw Error('Caller has no supported events');
  return events;
}

export function declaredEvents(declarations) {
  if (!Array.isArray(declarations)) throw Error('Invalid protection declarations');
  const entries = declarations.filter(entry => entry.kind === 'workflow-events');
  if (entries.length !== 1 || !strings(entries[0].workflows) || !entries[0].workflows.includes(workflowPath) || !strings(entries[0].events)) {
    throw Error('Missing advisory workflow event declaration');
  }
  return entries[0].events;
}

function applicable(policy, path) {
  if (!object(policy) || !Number.isSafeInteger(policy.id) || typeof policy.name !== 'string' || policy.target !== 'actions') {
    throw Error('Invalid Actions policy detail');
  }
  if (['disabled', 'evaluate'].includes(policy.enforcement)) return false;
  if (policy.enforcement !== 'active') throw Error(`Policy ${policy.id}: unknown enforcement`);
  const conditions = policy.conditions;
  if (!object(conditions) || Object.keys(conditions).length !== 1 || !object(conditions.workflow_path)) {
    throw Error(`Policy ${policy.id}: unsupported scope`);
  }
  const selector = conditions.workflow_path;
  // Do not guess GitHub glob semantics. Exact paths are the observed contract;
  // any new selector syntax reports unknown, even when it might be unrelated.
  const exactPaths = paths => strings(paths) && paths.every(value => /^\.github\/workflows\/[a-zA-Z0-9_.-]+\.ya?ml$/.test(value));
  if (Object.keys(selector).some(key => !['include', 'exclude'].includes(key)) ||
      !exactPaths(selector.include) || !selector.include.length || !exactPaths(selector.exclude)) {
    throw Error(`Policy ${policy.id}: unsupported workflow path selector`);
  }
  return selector.include.includes(path) && !selector.exclude.includes(path);
}

export function compareEventPolicies({ events, policies, path = workflowPath }) {
  try {
    if (!strings(events) || !events.length || !Array.isArray(policies)) throw Error('Missing event or policy evidence');
    const denials = [], applicablePolicyIds = [], seen = new Set();
    for (const policy of policies) {
      if (seen.has(policy?.id)) throw Error('Duplicate policy evidence');
      seen.add(policy?.id);
      if (!applicable(policy, path)) continue;
      applicablePolicyIds.push(policy.id);
      if (!Array.isArray(policy.rules)) throw Error(`Policy ${policy.id}: missing rules`);
      for (const rule of policy.rules) {
        if (rule?.type !== 'restrict_action_events' || !strings(rule.parameters?.allowed_events)) {
          throw Error(`Policy ${policy.id}: unsupported or incomplete rule`);
        }
        const missingEvents = events.filter(event => !rule.parameters.allowed_events.includes(event));
        if (missingEvents.length) denials.push({ id: policy.id, name: policy.name, missingEvents });
      }
    }
    return { status: denials.length ? 'blocked' : 'allowed', denials, applicablePolicyIds };
  } catch (error) { return unknown(error); }
}

// @base64 preserves complete JSON through gh-axi's human-output formatter and
// needs no shell quoting. All arguments below are constants or validated paths.
export function githubGet(path, { spawn = spawnSync, platform = process.platform } = {}) {
  if (!/^repos\/timurproko\/herdr-app\/actions\/policies(?:\/\d+|\?page=\d+)?$/.test(path)) throw Error('Unexpected policy GET path');
  const args = ['api', 'GET', path, '--full', '--jq', '@base64'];
  // npm's Windows launcher is a .cmd. The fixed grammar above excludes shell
  // operators, whitespace and substitutions; user input never reaches it.
  const result = spawn(platform === 'win32' ? 'cmd.exe' : 'gh-axi', platform === 'win32'
    ? ['/d', '/s', '/c', `gh-axi.cmd ${args.join(' ')}`] : args, {
    encoding: 'utf8', timeout: 30000, maxBuffer: 2 * 1024 * 1024,
    windowsVerbatimArguments: platform === 'win32', windowsHide: true,
  });
  if (result.error || result.status !== 0) throw Error(`Policy GET failed: ${result.error?.message ?? result.stderr ?? result.status}`);
  const encoded = result.stdout.trim();
  if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) throw Error('Policy GET did not return encoded JSON');
  return JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'));
}

export async function readPolicies(get = githubGet) {
  const policies = [], ids = new Set();
  let total;
  for (let page = 1; page <= 100; page++) {
    const response = await get(`${policyPath}?page=${page}`);
    if (!object(response) || !Number.isSafeInteger(response.total_count) || response.total_count < 0 || !Array.isArray(response.policies)) {
      throw Error('Invalid policy listing');
    }
    total ??= response.total_count;
    if (total !== response.total_count) throw Error('Policy listing changed during pagination');
    for (const entry of response.policies) {
      if (!Number.isSafeInteger(entry?.id) || entry.id <= 0 || ids.has(entry.id)) throw Error('Invalid or duplicate listed policy');
      ids.add(entry.id);
      const policy = await get(`${policyPath}/${entry.id}`);
      if (policy?.id !== entry.id) throw Error('Policy detail identity mismatch');
      policies.push(policy);
    }
    if (policies.length === total) return policies;
    if (policies.length > total || !response.policies.length) throw Error('Incomplete policy listing');
  }
  throw Error('Policy pagination limit exceeded');
}

export async function diagnose({ yaml, declarations, get = githubGet }) {
  try {
    const events = workflowEvents(yaml);
    const declared = declaredEvents(declarations);
    if (events.some(event => !declared.includes(event))) throw Error('Declared policy omits caller events');
    return { repository, workflowPath, events, ...compareEventPolicies({ events, policies: await readPolicies(get) }) };
  } catch (error) { return { repository, workflowPath, ...unknown(error) }; }
}

export async function main(args, { read = readFileSync, get = githubGet, log = console.log } = {}) {
  if (args.length === 1 && args[0] === '--help') {
    log('Usage: node scripts/check-review-label-policy.mjs\nGET-only herdr-app event-policy diagnostic; exits 0 allowed, 1 blocked, 2 unknown. No apply mode.');
    return 0;
  }
  let result;
  try {
    if (args.length) throw Error('No arguments supported; this diagnostic has no apply mode');
    result = await diagnose({
      yaml: read(new URL(`../${workflowPath}`, import.meta.url), 'utf8'),
      declarations: JSON.parse(read(new URL('../.github/protection.json', import.meta.url), 'utf8')),
      get,
    });
  } catch (error) { result = { repository, workflowPath, ...unknown(error) }; }
  log(JSON.stringify(result, null, 2));
  return { allowed: 0, blocked: 1, unknown: 2 }[result.status];
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await main(process.argv.slice(2));
}
