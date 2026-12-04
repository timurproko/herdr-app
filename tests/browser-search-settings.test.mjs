// Real plugin declaration, registry and Settings renderer; no browser/network/host IO.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {formsHarness,find,words} from './support/plugin-forms.mjs';
const h=await formsHarness(),{registry:r,ui,view,cx,render,click,shared}=h;
const plugin=r.pluginById('browser'),key='searchEngine',id='st-plugin-browser-searchEngine';
shared['custom.plugins']={browser:{enabled:true,settings:{retained:'keep'}},other:{enabled:true,settings:{keep:42}}};
shared['custom.browser.display']={version:2,defaultQuality:'high'};
const unrelated=JSON.stringify(shared['custom.plugins'].other),display=JSON.stringify(shared['custom.browser.display']);
assert.equal(r.pluginSetting(plugin,key),'google');
r.setPluginSetting(plugin,key,'bing');
assert.equal(shared['custom.plugins'].browser.settings.searchEngine,'bing');
// A separately loaded mod graph reads the same durable shared backing, not a local cache.
const reload=()=>loadMod({host:{shared:k=>shared[k]},entry:"export * as registry from './plugins.js';"});
let restored=(await reload()).registry;
assert.equal(restored.pluginSetting(restored.pluginById('browser'),key),'bing');
r.setPluginEnabled(plugin,false);r.setPluginEnabled(plugin,true);
assert.equal(r.pluginSetting(plugin,key),'bing');
ui.initPlugins(view,cx,'browser');
assert.equal(view.pluginOpen['browser-settings'],false,'Standard Settings disclosure starts collapsed');
assert.ok(words(render()).includes('Settings'));
click('st-plugin-browser-settings-toggle');
assert.equal(view.pluginOpen['browser-settings'],true);
assert.ok(words(render()).includes('Default search engine'));
assert.ok(words(find(render(),id)).includes('Bing'));
const open=()=>find(render(),id+'-popup').attrs.on_open_change[0](true,cx);
open();
const labels=['Google','DuckDuckGo','Bing','Brave','Startpage'];
for(let i=0;i<labels.length;i++)assert.ok(words(find(render(),id+'-option-'+i)).includes(labels[i]));
click(id+'-option-3');
assert.equal(r.pluginSetting(plugin,key),'brave');
assert.equal(view.pluginOpen['browser-searchEngine-select'],false);
// Standard select sizing and field-row structure; generic settings-trailing-column tests
// exercise this same kit's geometry at narrow widths and 100/130% app zoom.
const tree=render(),field=find(tree,id);
assert.equal(field.attrs.w[0],Math.round(Math.max(140,'DuckDuckGo'.length*7.4+46)));
assert.equal(field.attrs.accessibility_label[0],'Default search engine');
function parent(n,target){if(n?.kids?.includes(target))return n;for(const c of n?.kids??[]){const p=parent(c,target);if(p)return p;}}
const popup=parent(tree,field),slot=parent(tree,popup),row=parent(tree,slot);
assert.equal(row.kids.at(-1),slot,'The select uses the trailing shared fieldRow control slot');
assert.ok(row.kids[0].attrs.flex_1,'Label uses remaining space before the standard right-aligned control');
view.settingsMachine='pc2';ui.followSettingsMachine(view);
assert.ok(words(find(render(),id)).includes('Brave'),'Header machine does not scope the preference');
ui.initPlugins(view,cx,'browser');click('st-plugin-browser-settings-toggle');
assert.ok(words(find(render(),id)).includes('Brave'),'Reopening Settings restores selection');
restored=(await reload()).registry;
assert.equal(restored.pluginSetting(restored.pluginById('browser'),key),'brave');
assert.equal(shared['custom.plugins'].browser.settings.retained,'keep');
assert.equal(JSON.stringify(shared['custom.plugins'].other),unrelated);
assert.equal(JSON.stringify(shared['custom.browser.display']),display);
for(const bad of [null,{},[],42,'bad\nvalue']){shared['custom.plugins'].browser.settings.searchEngine=bad;assert.equal(r.pluginSetting(plugin,key),'google');}
delete shared['custom.plugins'].browser.settings.searchEngine;
assert.equal(r.pluginSetting(plugin,key),'google');
console.log('PASS Browser engine declaration, shared persistence/reload, disclosure, dropdown selection, machine independence and standard trailing field');
