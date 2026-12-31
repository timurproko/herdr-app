import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { requiredProblems } from './ci-required.mjs';

const successful = () => ({ readiness: { result: 'success', outputs: { ready: 'true' } }, openspec: { result: 'success' }, tests: { result: 'success' } });

test('ready head or main succeeds only with every dependency successful', () => {
  assert.deepEqual(requiredProblems(successful()), []);
});

test('failure, cancellation, unexpected skip and missing dependency fail closed', () => {
  for (const name of ['readiness', 'openspec', 'tests']) {
    for (const result of ['failure', 'cancelled', 'skipped', undefined]) {
      const needs = successful();
      if (result) needs[name].result = result; else delete needs[name];
      assert.ok(requiredProblems(needs).length, `${name}: ${result}`);
    }
  }
});

test('draft or missing readiness output cannot pass', () => {
  for (const ready of ['false', '', undefined]) {
    const needs = successful(); needs.readiness.outputs.ready = ready;
    assert.ok(requiredProblems(needs).includes('candidate is not ready'));
  }
});

test('aggregate command returns nonzero on a skipped suite', () => {
  const needs = successful(); needs.tests.result = 'skipped';
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./ci-required.mjs', import.meta.url))], { env: { ...process.env, NEEDS: JSON.stringify(needs) }, encoding: 'utf8' });
  assert.equal(r.status, 1, r.stderr); assert.match(r.stderr, /tests: expected success, got skipped/);
});

test('workflow ignores metadata-only changes and preserves code/lifecycle triggers and supersession', () => {
  const workflow = readFileSync(new URL('../.github/workflows/tests.yml', import.meta.url), 'utf8');
  const prTrigger = workflow.match(/^  pull_request:\n([\s\S]*?)(?=^  \w)/m)?.[1];
  assert.ok(prTrigger, 'pull_request trigger is present');
  const types = prTrigger.match(/types: \[([^\]]+)\]/)?.[1].split(',').map(type => type.trim());
  assert.deepEqual(types, ['opened', 'synchronize', 'reopened', 'ready_for_review', 'converted_to_draft']);
  for (const action of ['labeled', 'unlabeled', 'edited']) assert.ok(!types.includes(action), action);
  assert.match(workflow, /^  push:\n    branches: \[main\]/m);
  assert.match(workflow, /^  workflow_dispatch:/m);
  // CI consumes code/readiness/head facts, never title/body edits. Delivery owns those.
  assert.doesNotMatch(workflow, /pull_request\.(?:title|body)|GITHUB_EVENT_PATH/);
  // A rerun of a replaced pull request run waits in the branch's group; only a first attempt cancels the run before it.
  assert.ok(workflow.includes('group: ci-${{ github.head_ref || github.run_id }}'));
  assert.ok(workflow.includes("cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == '1' }}"));
});

test('aggregate guard skips cancelled runs without hiding real dependency failures', () => {
  const workflow = readFileSync(new URL('../.github/workflows/tests.yml', import.meta.url), 'utf8');
  const job = workflow.match(/^  required:\n([\s\S]*)/m)?.[1];
  const expression = job?.match(/^    if: \$\{\{ (.+) \}\}$/m)?.[1];
  assert.equal(expression, "!cancelled() && (github.event_name != 'pull_request' || !github.event.pull_request.draft)");
  // This status function also avoids Actions' implicit success() dependency gate.
  assert.ok(expression.includes('cancelled()'));
  assert.match(job, /run: node scripts\/ci-required\.mjs\n        env:\n          NEEDS: \$\{\{ toJSON\(needs\) \}\}/);
  for (const event of ['pull_request', 'push', 'workflow_dispatch']) {
    for (const draft of [false, true]) {
      for (const cancelled of [false, true]) {
        const runs = runInNewContext(expression, {
          cancelled: () => cancelled,
          github: { event_name: event, event: { pull_request: { draft } } },
        });
        assert.equal(runs, !cancelled && (event !== 'pull_request' || !draft), `${event}, draft=${draft}, cancelled=${cancelled}`);
        if (!runs) continue; // Draft-light and superseded jobs never invoke the gate.
        assert.deepEqual(requiredProblems(successful()), []);
        for (const name of ['readiness', 'openspec', 'tests']) {
          for (const result of ['failure', 'cancelled', 'skipped']) {
            const needs = successful(); needs[name].result = result;
            assert.ok(requiredProblems(needs).length, `${event}: ${name}=${result} must block`);
          }
        }
      }
    }
  }
  // Push/dispatch payloads have no PR; their first branch must short-circuit.
  for (const event of ['push', 'workflow_dispatch']) {
    assert.equal(runInNewContext(expression, { cancelled: () => false, github: { event_name: event, event: {} } }), true);
  }
});

test('delivery and CI callers stay free of review and check events', () => {
  const delivery = readFileSync(new URL('../.github/workflows/delivery.yml', import.meta.url), 'utf8');
  const ci = readFileSync(new URL('../.github/workflows/tests.yml', import.meta.url), 'utf8');
  for (const caller of [delivery, ci]) {
    assert.doesNotMatch(caller, /^  (?:pull_request_review|workflow_run|check_run|check_suite|status):/m);
  }
  for (const [caller, name] of [[ci, 'CI'], [delivery, 'Delivery']]) {
    assert.match(caller, new RegExp(`^name: ${name}$`, 'm'), 'workflow_run names match actual producers');
  }
  const types = delivery.match(/types: \[([^\]]+)\]/)?.[1].split(',').map(type => type.trim());
  assert.deepEqual(types, ['opened', 'synchronize', 'ready_for_review', 'converted_to_draft', 'reopened', 'edited', 'closed']);
});

test('protection keeps required checks and the delivery event policy', () => {
  const declarations = JSON.parse(readFileSync(new URL('../.github/protection.json', import.meta.url), 'utf8'));
  assert.deepEqual(declarations, [
    { kind: 'default-branch', checks: ['CI required'], mergeMethods: ['squash'], linearHistory: true },
    { kind: 'workflow-events', workflows: ['.github/workflows/delivery.yml'], events: ['pull_request_target', 'workflow_dispatch', 'pull_request_review', 'workflow_run', 'check_run', 'check_suite', 'status'] },
  ]);
});

test('workflow keeps draft suites and aggregate disabled and checks both platforms', () => {
  const workflow = readFileSync(new URL('../.github/workflows/tests.yml', import.meta.url), 'utf8');
  assert.match(workflow, /if: needs\.readiness\.outputs\.ready == 'true'/);
  assert.match(workflow, /if: \$\{\{ !cancelled\(\) && \(github\.event_name != 'pull_request' \|\| !github\.event\.pull_request\.draft\) \}\}/);
  assert.match(workflow, /os: \[windows-latest, ubuntu-latest\]/);
  assert.match(workflow, /needs: \[readiness, openspec, tests\]/);
  assert.equal((workflow.match(/name: CI required/g) || []).length, 1);
  assert.match(workflow, /uses: timurproko\/MyWorkflows\/actions\/openspec@main/);
});
