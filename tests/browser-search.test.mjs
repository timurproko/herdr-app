import assert from 'node:assert/strict';
import {toUrl} from '../src/plugins/browser/mod/input.js';
import {loadMod} from '../tools/plugin-harness.mjs';
const prefixes={google:'https://www.google.com/search?q=',duckduckgo:'https://duckduckgo.com/?q=',bing:'https://www.bing.com/search?q=',brave:'https://search.brave.com/search?q=',startpage:'https://www.startpage.com/sp/search?query='};
const {plugin}=await loadMod({entry:"export {default as plugin} from './plugins/browser/plugin.js';"});
assert.equal(JSON.stringify(plugin.settings.find(s=>s.key==='searchEngine').options.map(([id])=>id)),JSON.stringify(Object.keys(prefixes)));
for(const [engine,prefix] of Object.entries(prefixes)){
 for(const query of ['  ordinary search  ','café 日本語 &x=1+#?/%','singleword']){
  const result=toUrl(query,engine),url=new URL(result);
  assert.equal(result,prefix+encodeURIComponent(query.trim()));
  assert.equal([...url.searchParams].length,1);
  assert.equal([...url.searchParams.values()][0],query.trim());
  assert.equal(url.hash,'');assert.equal(url.protocol,'https:');
 }
 // Golden classifier outputs copied from the pre-change behavior, including its
 // deliberately untouched edge cases; engine selection must not affect them.
 const direct=[['3000','http://localhost:3000'],['1','http://localhost:1'],['65535','http://localhost:65535'],['00080','http://localhost:00080'],
  ['localhost:3000/path?q=1','http://localhost:3000/path?q=1'],['127.0.0.1:8080','http://127.0.0.1:8080'],['0.0.0.0:80','http://0.0.0.0:80'],['[::1]:8080/a','http://[::1]:8080/a'],['localhost/#hash','http://localhost/#hash'],
  ['about:blank','about:blank'],[' https://example.com/a?q=1#h ','https://example.com/a?q=1#h'],['HTTP://example.com','HTTP://example.com'],['example.com:8080/a',null],['example.com','https://example.com']];
 for(const [text,expected]of direct)assert.equal(toUrl(text,engine),expected,`${engine}: ${text}`);
 for(const text of ['',null,undefined,'  ','0','65536','99999','file:///private','data:text/html,test','javascript:alert(1)','mailto:person@example.com','ftp://example.com'])assert.equal(toUrl(text,engine),null,`${engine}: refused ${text}`);
 // Existing six-digit numeric text is a search rather than a numeric-port case.
 assert.equal(toUrl('100000',engine),prefix+'100000');
}
for(const engine of [undefined,null,42,{},[],true,'unknown','constructor','__proto__','toString','https://evil.invalid/?q='])assert.equal(toUrl('query with spaces',engine),prefixes.google+'query%20with%20spaces');
console.log('PASS five search engines, complete query encoding, Google fallback and unchanged URL/localhost/port/scheme classification');
