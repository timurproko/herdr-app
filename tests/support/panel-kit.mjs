// For tests that fake a panel's imports by name: the real panel kit (src/ui/panel-kit.js)
// as a module, so menus, dialogs and messages behave as they ship. The kit's own imports
// (./ui.js, gpui-kit, gpui-base) go through the test's linker; withKitUi fills the ui.js
// names a test's fake leaves out with the real ui.js functions (built on the test's
// element), so shared basics such as iconButton and menuRow are never faked away.
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../../src/ui/panel-kit.js', import.meta.url), 'utf8');
const uiSource = fs.readFileSync(new URL('../../src/ui/ui.js', import.meta.url), 'utf8');
// Non-rendering Files fixtures still link the production header progress helper.
export function loadingLineModule(context) {
  return new vm.SourceTextModule(fs.readFileSync(new URL('../../src/ui/loading-line.js', import.meta.url), 'utf8'), { context, identifier: 'loading-line.js' });
}
export function kitModule(context) {
  return new vm.SourceTextModule(source, { context, identifier: 'panel-kit.js' });
}
// Like GPUI, attachment transfers the builder. Keep the recorded tree readable
// for assertions, but reject reattachment and further builder calls on it.
const attached = new WeakMap();
const slots = new Set(['trigger', 'content', 'image', 'fallback', 'header', 'footer', 'panel', 'editor']);
function assertAvailable(el) {
  if (attached.get(el)) throw Error('element was already added to a parent; elements are single-use values');
}
function attach(el) {
  assertAvailable(el);
  if (attached.has(el)) attached.set(el, true);
}
export function element() {
  const node = { kids: [], attrs: {}, mouse: {}, actions: {} };
  const el = new Proxy(node, { get(n, key) {
    if (key in n) return n[key];
    if (key === 'then') return undefined;
    return (...args) => {
      assertAvailable(el);
      if (key === 'when') return args[0] ? args[1](el) : el;
      if (key === 'child' || key === 'children') {
        for (const child of key === 'child' ? args : args[0]) {
          attach(child);
          n.kids.push(child);
        }
      } else {
        if (slots.has(key)) attach(args[0]);
        if (key === 'on_mouse_down') n.mouse[args[0]] = args[1];
        if (key === 'on_action') n.actions[args[0]] = args[1];
        n.attrs[key] = args;
      }
      return el;
    };
  } });
  attached.set(el, false);
  return el;
}
// The real ui.js, evaluated with the test's element for every native element.
export function realUi(makeElement = element, source = uiSource) {
  const exports = {};
  const body = source.replace(/^import [^\n]*\n/gm, '').replace(/^export (function|const|let|class) (\w+)/gm, (_m, kind, name) => { exports[name] = true; return `${kind} ${name}`; });
  const names = Object.keys(exports);
  const context = { div: makeElement, svg: makeElement, Popover: { new: id => makeElement().id(id) }, Input: { new: makeElement } };
  return vm.runInNewContext(`${body}\n({${names.join(',')}})`, context);
}
export function withKitUi(ui, makeElement = element) {
  const real = realUi(makeElement);
  for (const [name, value] of Object.entries(real)) if (!(name in ui)) ui[name] = value;
  return ui;
}
