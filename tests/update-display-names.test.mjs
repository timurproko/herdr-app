import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { CUSTOMIZATION_LABEL, CUSTOMIZATION_UPDATE_KEY, customizationRowState } from '../src/shared/customization-update-model.js';
import { pluginUpdateRowState } from '../src/shared/plugins-update-model.js';
import { loadMod } from '../tools/plugin-harness.mjs';

const revision = '8d17794' + 'a'.repeat(33);
assert.equal(CUSTOMIZATION_LABEL, 'herdr-custom');
for (const facts of [{}, { checking: true }, { check: { available: true } }, { job: { state: 'unknown' } }]) {
  assert.equal(customizationRowState({ ...facts, revision }).title, 'herdr-custom 8d17794');
  assert.equal(customizationRowState(facts).title, 'herdr-custom');
}
for (const snapshot of [{}, { scan: { expires: Date.now() + 90000 } }, { batch: { running: true } }]) {
  assert.equal(pluginUpdateRowState(snapshot, { revision }).title, 'herdr-plugins 8d17794');
  assert.equal(pluginUpdateRowState(snapshot).title, 'herdr-plugins');
}
assert.equal(pluginUpdateRowState({}, { revision: 'b'.repeat(64) }).title, 'herdr-plugins bbbbbbb');

// Presentation labels must not become runtime identity or update source names.
assert.equal(CUSTOMIZATION_UPDATE_KEY, 'custom.customization-update');
const api = await loadMod({ modules: { 'plugins/index.js': { default: [] } }, entry: "export {PLUGIN_UPDATES_KEY} from './plugins-updates.js';" });
assert.equal(api.PLUGIN_UPDATES_KEY, 'custom.plugin-updates');
const require = createRequire(import.meta.url);
assert.equal(require('../src/services/updates/update-worker.cjs').REPOSITORY, 'https://github.com/timurproko/herdr-app.git');
assert.equal(JSON.parse(fs.readFileSync('package.json', 'utf8')).name, 'herdr-app');
assert.match(fs.readFileSync('src/services/updates/update-worker.cjs', 'utf8'), /\.local\/share\/herdr-app/);
const operations = fs.readFileSync('src/shared/plugins-operations.js', 'utf8');
for (const key of ['custom.plugin-update-actions', 'custom.plugin-update-reads']) assert.ok(operations.includes(key));

// Literal labels currently live only in the models. Also audit current prose;
// historical OpenSpec archives and technical repository names are not renamed.
const oldLabels = ['custom', 'plugins'].map(name => ['herdr', 'app', name].join('-'));
function files(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(path.join(dir, entry.name)) : [path.join(dir, entry.name)]); }
for (const file of [...files('src'), ...files('docs'), 'README.md'].filter(file => /\.(?:js|cjs|mjs|md|json)$/.test(file))) {
  const text = fs.readFileSync(file, 'utf8');
  for (const label of oldLabels) assert.equal(text.includes(label), false, `old visible label in ${file}`);
}
console.log('PASS: new display names, unchanged verified suffixes, current prose and stable repository/package/storage/update identities');
