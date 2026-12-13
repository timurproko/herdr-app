// The plugin UI contract (docs/PLUGIN-UI.md): plugins declare their Settings UI, and one
// renderer draws every declaration from the shared kit. So the renderer and the kit know
// no plugin, and no plugin ships Settings UI code of its own.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {GIT_VIEW_FILES,gitViewSource} from './support/git-scroll-modules.mjs';
const project = path.resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const read = rel => fs.readFileSync(path.join(project, rel), 'utf8');
const plugins = fs.readdirSync(path.join(project, 'src/plugins'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
assert.ok(plugins.includes('git') && plugins.includes('crew'), 'Plugin folders were found');
const code = text => text.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, ''); // comments may give examples

// 1. The renderer and the kit name no plugin and use no plugin's wording.
for (const rel of ['src/features/settings/plugins-ui.js', 'src/ui/settings-kit.js', 'src/features/settings/folder-browser.js']) {
  const text = code(read(rel));
  for (const id of plugins) assert.ok(!new RegExp(`['"\`]${id}['"\`]`).test(text), `${rel} names the ${id} plugin`);
  for (const word of [/repositor/i, /\bprojects?\b/i, /github/i, /webhook/i, /\bcrew\b/i])
    assert.ok(!word.test(text), `${rel} uses a plugin's wording (${word}); take it from the declaration`);
}

// 2. Plugins draw no Settings UI: their declarations and their Settings extensions never
// import the UI toolkit. (A plugin's own panels and dialogs, in its mod/, may.)
for (const id of plugins) {
  const dir = path.join(project, 'src/plugins', id);
  const declaration = path.join(dir, 'plugin.js');
  if (fs.existsSync(declaration)) assert.ok(!/from\s+['"]gpui-(kit|base)['"]/.test(read(path.relative(project, declaration))), `${id}/plugin.js draws UI; declare it instead`);
  const panel = path.join(dir, 'panel.json');
  if (!fs.existsSync(panel)) continue;
  const settingsFiles = Object.values(JSON.parse(fs.readFileSync(panel, 'utf8')).extensions?.['custom-settings'] ?? {});
  for (const file of settingsFiles) {
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.ok(!/from\s+['"]gpui-(kit|base)['"]/.test(text) && !/from\s+['"]\.\/(ui|settings-kit)\.js['"]/.test(text), `${id}/${file} draws Settings UI; declare a page instead`);
  }
}

// 3. Every list section declares what the renderer needs, and nothing it no longer reads.
const sections = [];
for (const id of plugins) {
  const text = fs.existsSync(path.join(project, 'src/plugins', id, 'plugin.js')) ? read(`src/plugins/${id}/plugin.js`) : '';
  for (const retired of [/\bfolders\s*:\s*(Object\.freeze\()?\{/, /\bentries\s*:\s*\{/, /\bchecklist\s*:/, /\bsearchable\s*:/, /\bpick\s*:\s*\{/])
    assert.ok(!retired.test(text), `${id} declares a retired section kind (${retired}); use list`);
  if (/\blist\s*:/.test(text)) sections.push(id);
}
assert.deepEqual(sections.sort(), ['crew', 'git', 'trello'], 'Crew Projects, Git Repositories and Trello boards use shared list sections');

// 4. Plugin panels share the panel kit's parts instead of rebuilding them: header tools,
// right-click menus, confirmations, status messages, tags and text dropdowns.
for (const rel of ['src/plugins/files/mod/main.js', 'src/plugins/git/mod/main.js', 'src/plugins/usage/mod/main.js']) {
  // The Git View spans main.js and its extracted modules; check them together.
  const text = code(rel === 'src/plugins/git/mod/main.js' ? gitViewSource() : read(rel));
  assert.match(text, /from\s+['"]\.\/panel-kit\.js['"]/, `${rel} uses the panel kit`);
  for (const [pattern, part] of [[/^\s*tool\(t,/m, 'a header tool'], [/menuSurface\(/, 'a menu or dropdown list'], [/dialogBody\(/, 'a confirmation'],
    [/\.text_size\(12\)\.text_color\(t\.dim\)\.child\(/, 'a status message'], [/rounded_full\(\)\.border_1\(\)/, 'a tag']])
    assert.ok(!pattern.test(text), `${rel} builds ${part} itself; use the panel kit`);
}
for (const id of ['files', 'git', 'usage']) assert.ok(JSON.parse(read(`src/plugins/${id}/panel.json`)).shared['panel-kit.js'], `The ${id} panel ships the panel kit`);

// 5. App-wide: every small icon button is ui.js's iconButton and every popup-menu row its
// menuRow (pane and panel headers, tabs, Spaces, menus, Settings rows). Allowed: the
// definitions, and controls that only look alike (the pin toggle, colour swatches, Git's
// pull-request robot with its own press handling, Agents' whole-row group toggle).
// Height + button role alone cannot distinguish a disclosure from a popup menu.
// Recognise only the group header's root chain, never its entire function/file:
// descendant menu rows and menu rows elsewhere in Agents must still be rejected.
const agentsRel = 'src/features/agents/main.js';
function hasInlineMenuRow(text, rel) {
  const group = rel === agentsRel ? /const header = \(g\) => \{[\s\S]*?\n    \};/.exec(text) : null;
  const root = group && /return h_flex\(\)\s*\.id\(g\.id\)[^;]*?\.h\(U\.row\)/.exec(group[0]);
  const groupHeight = root ? group.index + root.index + root[0].lastIndexOf('h(U.row)') : -1;
  return [...text.matchAll(/\bh\(U\.row\)[^;]{0,300}?role\(['"]button['"]\)/g)]
    .some(match => match.index !== groupHeight);
}
const agentsText = code(read(agentsRel));
assert.ok(!hasInlineMenuRow(agentsText, agentsRel), 'Agents group disclosure is not a popup-menu row');
const listRow = "h_flex().min_h(U.row).role('button').child('File list row')";
assert.ok(!hasInlineMenuRow(listRow, 'src/plugins/files/mod/main.js'), 'Minimum-height list rows are not fixed-height popup menu rows');
const manualMenu = "h_flex().h(U.row).role('button').child('Hand-built menu')";
assert.ok(hasInlineMenuRow(listRow + ';' + manualMenu, 'src/plugins/files/mod/main.js'), 'Actual popup rows alongside a minimum-height list remain rejected');
assert.ok(hasInlineMenuRow(listRow.replace(".child('File list row')", `.child(${manualMenu})`), 'src/plugins/files/mod/main.js'), 'Actual popup rows nested inside a minimum-height list remain rejected');
assert.ok(hasInlineMenuRow(manualMenu, agentsRel), 'Hand-built menu rows in Agents remain rejected');
assert.ok(hasInlineMenuRow(agentsText.replace('.on_click(toggle)', `.on_click(toggle).child(${manualMenu})`), agentsRel),
  'A hand-built menu row inside the group header remains rejected');
assert.ok(hasInlineMenuRow(agentsText, 'src/features/other/main.js'), 'The disclosure exception is restricted to its inventoried caller');
const allowed = new Set(['src/ui/ui.js', 'src/ui/panel-pin.js', 'src/features/menu/space-colors.js', 'src/plugins/git/mod/main.js']);
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const sources = walk(path.join(project, 'src')).filter(f => /\.(m?js|cjs)$/.test(f) && !/\.test\./.test(f) && !/native-patches/.test(f));
for (const file of sources) {
  const rel = path.relative(project, file).replaceAll('\\', '/');
  if (allowed.has(rel)) continue;
  const text = code(fs.readFileSync(file, 'utf8'));
  assert.ok(!/size\(U\.insetControl\)[^;]{0,400}?hover\([^;]{0,120}?subtleActionFill/.test(text), `${rel} builds an icon button itself; use iconButton`);
  assert.ok(!hasInlineMenuRow(text, rel), `${rel} builds a menu row itself; use menuRow`);
}
console.log('PASS: plugin UI contract: one renderer and kit with no plugin knowledge; plugins declare their Settings UI and use only list sections');
