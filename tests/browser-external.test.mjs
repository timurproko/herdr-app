import assert from 'node:assert/strict';import {externalUrl} from '../src/plugins/browser/mod/input.js';import {browserView} from './support/browser-view.mjs';
for(const value of ['file:///private','javascript:alert(1)','data:text/html,test','about:blank','https://user:pass@example.com/','https://user@example.com/','https://example.com\\@evil.com/','https://example.com/\n','https://','https://a.com:65536/'])assert.equal(externalUrl(value),null,value);
for(const value of ['https://example.com/','http://localhost:3000/a?q=b#c','http://[::1]:8080/'])assert.equal(externalUrl(value),value);
const {browser:b}=await browserView();b.pane='pc2/p';b.url='https://example.com/';b.state='error';const calls=[],cx={open_url:url=>calls.push(url)};
assert.equal(b.openExternal(cx),true,'Explicit escape hatch works without a live browser');assert.deepEqual(calls,['https://example.com/']);
assert.equal(b.openExternal(cx,b.url,'other'),false);assert.equal(b.openExternal(cx,b.url,b.pane,b.gen-1),false);
const old=b.url;b.url='https://other.example/';assert.equal(b.openExternal(cx,old),false,'Captured stale URL cannot open a different page');
b.url='https://user:pass@example.com/';assert.equal(b.openExternal(cx),false);await b.close();assert.equal(b.openExternal(cx),false);assert.equal(calls.length,1);
console.log('PASS explicit GUI-local system browser dispatch, failed-session fallback, URL safety and retired/captured guards');
