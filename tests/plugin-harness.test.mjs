import assert from 'node:assert/strict';
import {element, loadMod} from '../tools/plugin-harness.mjs';

const {build} = await loadMod({modules:{'gpui-kit':{div:element}}, entry:`
  import {div} from 'gpui-kit';
  export const build = () => div().id('row').child('same text');
`});
const reused = /already added to a parent; elements are single-use values/;
const row = build();
const first = element().child(row);
assert.equal(first.kids[0], row);
assert.throws(() => first.child(row), reused);
assert.throws(() => element().children([row]), reused);
assert.throws(() => row.child('late child'), reused);
assert.throws(() => row.flex_none(), reused);
const fresh = build();
assert.doesNotThrow(() => element().children([fresh, 'same text', 'same text']));
assert.throws(() => element().child(fresh), reused);

const trigger = build(), content = build();
const popup = element().trigger(trigger).content(content);
assert.equal(popup.attrs.trigger[0], trigger);
assert.equal(popup.attrs.content[0], content);
assert.throws(() => element().child(trigger), reused);
assert.throws(() => element().content(content), reused);
assert.throws(() => element().trigger(row), reused);
console.log('PASS shared plugin harness enforces GPUI element ownership');
