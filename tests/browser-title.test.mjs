import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {BrowserTitles,browserTabTitle,cleanTitle,pageHostname} from '../src/ui/browser-title-model.js';
let now=100,record;const store=new BrowserTitles(()=>record,value=>record=value,()=>now),tab={id:'pc2/t',named:false},panes=[{tab:tab.id,pane:'pc2/p',mod:'custom-browser'}];
assert.equal(browserTabTitle(tab,panes,record,now),'Browser');
store.update('pc2/p',tab.id,'session',{title:'News\u202e\u0000 page',hostname:'example.com',loading:false});assert.equal(browserTabTitle(tab,panes,record,now),'News page');
assert.equal(browserTabTitle(tab,panes,record,now,now+1),'Browser','New tab-strip instances reject persisted facts from before their own lifetime');
assert.equal(browserTabTitle({...tab,named:true,name:'Browser'},panes,record,now),null,'Literal Browser and any manual native name win');
assert.equal(browserTabTitle(tab,[...panes,{tab:tab.id,pane:'other',mod:'terminal'}],record,now),null,'Mixed panes cannot claim a tab');
store.update('pc2/p',tab.id,'replacement',{title:'',hostname:'example.com',loading:false});assert.equal(browserTabTitle(tab,panes,record,now),'example.com');store.remove('pc2/p','session');assert.ok(record.entries['pc2/p'],'Old instance cannot erase the new title');
store.update('pc2/p',tab.id,'replacement',{title:'Old title',loading:true});assert.equal(browserTabTitle(tab,panes,record,now),'Old title');now+=45001;assert.equal(browserTabTitle(tab,panes,record,now),'Browser','Stale facts cannot survive session expiry');
{
 const publish=(token,hostname,loading)=>store.update('pc2/p',tab.id,token,{title:'',hostname,loading});
 publish('fallback','old.example',false);publish('fallback','pending.example',true);
 assert.equal(browserTabTitle(tab,panes,record,now),'old.example','Pending URL cannot replace the committed hostname label');
 publish('fallback','committed.example',false);assert.equal(browserTabTitle(tab,panes,record,now),'committed.example');
 publish('different-instance','new.example',true);assert.equal(browserTabTitle(tab,panes,record,now),'new.example','Another instance cannot inherit a fallback');
 now+=45001;publish('different-instance','after-expiry.example',true);assert.equal(browserTabTitle(tab,panes,record,now),'after-expiry.example','Expired facts cannot authorize retention');
 publish('different-instance','',true);assert.equal(browserTabTitle(tab,panes,record,now),'Browser','Empty tabs clear the retained hostname');
}
assert.equal(Array.from(cleanTitle('🙂'.repeat(500))).length,256);assert.equal(cleanTitle('<b>literal</b>'),'<b>literal</b>','Only plain text is returned, never a markup element');
assert.equal(pageHostname('https://example.com:444/a?q=x'),'example.com');assert.equal(pageHostname('https://[::1]:444/'),'[::1]');assert.equal(pageHostname('https://user:pass@example.com/'),'');
record={version:99,entries:{}};store.update('pc2/p',tab.id,'new',{});assert.equal(record.version,99);
const {BrowserService}=createRequire(import.meta.url)('../src/services/browser/service.cjs'),events=[],owned={target:'main',closed:false};
const fake={tabs:new Map([['p',owned]]),emit:(_t,msg)=>events.push(msg)};
for(const targetInfo of [{targetId:'child',type:'iframe',title:'Wrong'},{targetId:'main',type:'page',title:'Dynamic'}])BrowserService.prototype.event.call(fake,{method:'Target.targetInfoChanged',params:{targetInfo}});
assert.equal(events.length,1);assert.equal(events[0].event,'title');assert.equal(owned.title,undefined,'Unqualified target metadata is only an invalidation, never document.title');
const socket={},page={pane:'p',socket,session:'s',loadEpoch:2};socket.tab=page;const context={tabs:new Map([['p',page]]),cdp:{async send(method,args){assert.equal(method,'Runtime.evaluate');assert.equal(args.expression,'String(document.title)');assert.equal(args.timeout,200);return {result:{value:'Actual document title'}}}}};
assert.deepEqual(await BrowserService.prototype.operation.call(context,socket,'title',{}),{title:'Actual document title',epoch:2});
console.log('PASS sanitized automatic labels, explicit/legacy names, remote/mixed/expired facts, ownership and title-change routing');
