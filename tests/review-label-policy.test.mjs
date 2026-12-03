import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compareEventPolicies, declaredEvents, diagnose, githubGet, main, readPolicies, workflowEvents, workflowPath } from '../scripts/check-review-label-policy.mjs';

const yaml = readFileSync(new URL('../.github/workflows/review-labels.yml', import.meta.url), 'utf8');
const declarations = JSON.parse(readFileSync(new URL('../.github/protection.json', import.meta.url), 'utf8'));
const fixture = JSON.parse(readFileSync(new URL('./fixtures/review-label-policy-blocked.json', import.meta.url), 'utf8'));
const events = workflowEvents(yaml);
const repaired = () => {
  const policy = structuredClone(fixture);
  policy.rules[0].parameters.allowed_events = declaredEvents(declarations);
  return policy;
};
const compare = policies => compareEventPolicies({ events, policies });
const base = 'repos/timurproko/herdr-app/actions/policies';
function api(policies) {
  return path => {
    if (path === `${base}?page=1`) return { total_count: policies.length, policies: policies.map(({ id }) => ({ id })) };
    const policy = policies.find(item => path === `${base}/${item.id}`);
    assert.ok(policy, `unexpected API read: ${path}`);
    return policy;
  };
}

test('current caller events and desired policy are derived, not a second hard-coded allowlist', () => {
  assert.deepEqual(events, ['pull_request_target', 'pull_request_review', 'workflow_run', 'check_run', 'check_suite', 'status']);
  assert.deepEqual(workflowEvents(yaml.replaceAll('\n', '\r\n')), events);
  for (const invalid of ['on: [push]', 'on:\n', 'on:\n  status: {}', 'on:\n  status:\non:\n  push:', 'on:\n  status:\n  status:', 'on:\n status:']) {
    assert.throws(() => workflowEvents(invalid));
  }
  assert.throws(() => declaredEvents([]));
  const missingPath = structuredClone(declarations);
  missingPath[1].workflows = ['.github/workflows/delivery.yml'];
  assert.throws(() => declaredEvents(missingPath));
});

test('observed startup-blocked policy identifies policy and all five denied events', () => {
  assert.deepEqual(compare([fixture]), {
    status: 'blocked', applicablePolicyIds: [16750],
    denials: [{ id: 16750, name: 'allow-delivery-events', missingEvents: events.filter(event => event !== 'pull_request_target') }],
  });
  const before = JSON.stringify(fixture);
  compare([fixture]);
  assert.equal(JSON.stringify(fixture), before, 'comparison never mutates its input');
});

test('repaired authorization, unmatched xrbuild scope, and empty MyConfigs policies stay distinct', () => {
  assert.deepEqual(compare([repaired()]), { status: 'allowed', denials: [], applicablePolicyIds: [16750] });
  const unrelated = structuredClone(fixture);
  unrelated.conditions.workflow_path.include = ['.github/workflows/delivery.yml'];
  assert.deepEqual(compare([unrelated]), { status: 'allowed', denials: [], applicablePolicyIds: [] });
  assert.deepEqual(compare([]), { status: 'allowed', denials: [], applicablePolicyIds: [] });
});

test('exclusions and non-enforcing policies are honored; one allowing policy cannot mask a denial', () => {
  const excluded = structuredClone(fixture);
  excluded.conditions.workflow_path.exclude = [workflowPath];
  assert.equal(compare([excluded]).status, 'allowed');
  for (const enforcement of ['disabled', 'evaluate']) {
    assert.equal(compare([{ ...fixture, enforcement }]).status, 'allowed');
  }
  const other = { ...fixture, id: 16675 };
  assert.equal(compare([repaired(), other]).status, 'blocked');
  assert.deepEqual(compare([repaired(), other]).denials.map(item => item.id), [16675]);
});

test('missing or unsupported policy evidence never grants allowed', () => {
  for (const alter of [
    policy => { delete policy.conditions; },
    policy => { policy.conditions.ref_name = { include: ['main'] }; },
    policy => { policy.conditions.workflow_path.include = ['.github/workflows/*']; },
    policy => { policy.conditions.workflow_path.exclude = ['**']; },
    policy => { policy.conditions.workflow_path.include = []; },
    policy => { delete policy.conditions.workflow_path.exclude; },
    policy => { policy.enforcement = 'surprise'; },
    policy => { delete policy.rules; },
    policy => { delete policy.rules[0].parameters.allowed_events; },
    policy => { policy.rules[0].parameters.allowed_events = 'workflow_run'; },
    policy => { policy.rules[0].type = 'unknown_rule'; },
    policy => { delete policy.target; },
  ]) {
    const policy = structuredClone(fixture); alter(policy);
    assert.equal(compare([policy]).status, 'unknown', JSON.stringify(policy));
  }
  assert.equal(compare([fixture, fixture]).status, 'unknown');
  assert.equal(compare(undefined).status, 'unknown');
  assert.equal(compareEventPolicies({ events: [], policies: [] }).status, 'unknown');
});

test('listing is paginated and every policy detail is fetched (list summaries have no rules)', async () => {
  const calls = [];
  const other = { ...repaired(), id: 16675 };
  const policies = await readPolicies(path => {
    calls.push(path);
    if (path === `${base}?page=1`) return { total_count: 2, policies: [{ id: fixture.id }] };
    if (path === `${base}?page=2`) return { total_count: 2, policies: [{ id: other.id }] };
    return api([fixture, other])(path);
  });
  assert.deepEqual(calls, [`${base}?page=1`, `${base}/16750`, `${base}?page=2`, `${base}/16675`]);
  assert.equal(compare(policies).status, 'blocked');
});

test('failed, incomplete, duplicate, unstable and malformed policy reads report unknown', async () => {
  const cases = [
    () => { throw Error('403 access denied'); },
    () => ({ policies: [] }),
    () => ({ total_count: 1, policies: [] }),
    () => ({ total_count: 0, policies: [{ id: 16750 }] }),
    path => path.includes('?') ? { total_count: 1, policies: [{ id: 16750 }] } : {},
    path => path.includes('?') ? { total_count: 1, policies: [{ id: 16750 }, { id: 16750 }] } : fixture,
    path => path.endsWith('page=1') ? { total_count: 2, policies: [{ id: 16750 }] } : path.includes('?') ? { total_count: 3, policies: [] } : fixture,
    path => path.includes('?') ? { total_count: 1, policies: [{ id: 16750 }] } : { id: 16750 },
  ];
  for (const get of cases) assert.equal((await diagnose({ yaml, declarations, get })).status, 'unknown');
  const incompleteDeclaration = structuredClone(declarations);
  incompleteDeclaration[1].events = ['pull_request_target'];
  assert.equal((await diagnose({ yaml, declarations: incompleteDeclaration, get: () => assert.fail('must not fetch') })).status, 'unknown');
});

test('CLI returns 0 allowed, 1 blocked, 2 unknown; imports/help/invalid arguments perform no API reads', async () => {
  const output = [];
  for (const [get, expected] of [[api([repaired()]), 0], [api([fixture]), 1], [() => { throw Error('offline'); }, 2]]) {
    assert.equal(await main([], { get, log: text => output.push(JSON.parse(text)) }), expected);
  }
  assert.deepEqual(output.map(item => item.status), ['allowed', 'blocked', 'unknown']);
  const noRead = () => assert.fail('unexpected read');
  assert.equal(await main(['--help'], { get: noRead, read: noRead, log: () => {} }), 0);
  for (const args of [['--apply'], ['--repo', 'timurproko/crew'], ['PUT']]) {
    assert.equal(await main(args, { get: noRead, read: noRead, log: () => {} }), 2);
  }
});

test('gh-axi transport is GET-only, bounded, and decodes lossless machine output on both platforms', () => {
  for (const platform of ['linux', 'win32']) {
    const result = githubGet(`${base}?page=2`, { platform, spawn(command, args, options) {
      assert.equal(command, platform === 'win32' ? 'cmd.exe' : 'gh-axi');
      assert.deepEqual(args, platform === 'win32'
        ? ['/d', '/s', '/c', `gh-axi.cmd api GET ${base}?page=2 --full --jq @base64`]
        : ['api', 'GET', `${base}?page=2`, '--full', '--jq', '@base64']);
      assert.equal(options.windowsVerbatimArguments, platform === 'win32');
      assert.equal(options.shell, undefined);
      assert.equal(options.timeout, 30000);
      return { status: 0, stdout: Buffer.from(JSON.stringify(fixture)).toString('base64') + '\n' };
    } });
    assert.deepEqual(result, fixture);
  }
  for (const path of ['repos/timurproko/crew/actions/policies', `${base}?page=1&x=y`, `${base};echo`, `${base}/nope`]) {
    assert.throws(() => githubGet(path, { spawn: () => assert.fail('unsafe path reached spawn') }));
  }
  for (const response of [{ status: 1, stderr: '403' }, { error: Error('timeout') }, { status: 0, stdout: 'total_count: 1' }, { status: 0, stdout: '' }]) {
    assert.throws(() => githubGet(base, { spawn: () => response }));
  }
});
