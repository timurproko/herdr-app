import assert from 'node:assert/strict';

// Model the host boundary: event/init/timer cx expires when its call returns.
// Only spawn's distinct async cx can be used throughout that Task's continuations.
export function callbackContexts() {
  const jobs = [], timers = [], violations = [], uses = [];
  function context(alive, kind) {
    const check = operation => {
      if (!alive()) {
        const error = Error(`cx is no longer valid: ${kind}.${operation} was captured during an earlier call`);
        violations.push(error.message); throw error;
      }
      uses.push([kind, operation]);
    };
    return {
      notify() { check('notify'); },
      async sleep() { check('sleep'); await Promise.resolve(); check('sleep continuation'); },
      spawn(fn) {
        check('spawn');
        const task = { done: false, is_done() { return this.done; } };
        const cx = context(() => !task.done, 'task');
        jobs.push(Promise.resolve().then(() => fn(cx)).finally(() => { task.done = true; }));
        return task;
      },
      timer: { after(ms, fn) { check('timer.after'); timers.push({ ms, fire: () => call(fn, 'timer') }); } },
    };
  }
  function call(fn, kind = 'call') {
    let active = true;
    try { return fn(context(() => active, kind)); } finally { active = false; }
  }
  async function drain() {
    const errors = [];
    while (jobs.length) for (const result of await Promise.allSettled(jobs.splice(0)))
      if (result.status === 'rejected') errors.push(result.reason);
    // Even an exception swallowed into a provider's error result fails the test.
    assert.deepEqual(violations, [], 'no expired callback context may be used');
    assert.deepEqual(errors, [], 'spawned tasks must settle without errors');
  }
  return { call, drain, timers, uses };
}
