import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
const f=await loadMod({host:{},modules:{'pulls.js':'src/plugins/git/mod/pulls.js'},entry:'export * from "./pulls.js";'});
export const incident='gh: Something went wrong while executing your query on 2026-11-29T07:50:03Z. Please include `D878:2B671B:14B16B3C:1F474793:6B0BD92A` when reporting this issue.';
const failures=[{code:1,stderr:incident},...[500,502,503,504].map(code=>({code:1,stderr:`HTTP ${code}: gateway failure`})),
 {code:1,stdout:'HTTP/2.0 502 Bad Gateway\r\n\r\n{}'},
 {code:0,stdout:JSON.stringify({errors:[{message:incident}]})},
 {code:1,stderr:'gh: Post https://api.github.com/graphql: unexpected EOF'},
 ...['ECONNRESET','ENOTFOUND','EAI_AGAIN','ENETUNREACH','EHOSTUNREACH','ETIMEDOUT'].map(code=>({code,message:code})),
 {code:1,timed_out:true},new Error('connection reset by peer'),new Error('GitHub command timed out')];
for(const result of failures){
 assert.ok(f.readFailureKind(result),JSON.stringify(result));
 for(const thrown of [false,true]){
  const reads=new f.GitReads({now:()=>0,random:()=>1,log(){}});
  await assert.rejects(reads.read('target','owner/repo',{},()=>{if(thrown)throw result;return result;}),e=>e.quiet&&e.retryAt===2000);
 }
}
for(const result of [{code:1,stderr:'HTTP 401: Bad credentials'},{code:1,stderr:'not logged in; run gh auth login'},
 {code:1,stderr:'HTTP 403: Resource not accessible by integration'},{code:1,stderr:'HTTP 404: Not Found'},
 {code:'ENOENT',message:'spawn gh ENOENT'},{code:-1073741502,stderr:''},new SyntaxError('unexpected EOF'),
 {code:0,stdout:JSON.stringify({title:incident,body:'HTTP 502: timeout'})}])assert.equal(f.readFailureKind(result),null);
let now=0,calls=0;const reads=new f.GitReads({now:()=>now,random:()=>1,log(){}});
for(const delay of [2000,4000,8000,16000,32000,60000,60000]){
 let error;try{await reads.read('page','owner/repo',{},()=>{calls++;return failures[0];});}catch(e){error=e;}
 assert.equal(error.retryAt-now,delay);assert.equal(error.since,0);
 await assert.rejects(reads.read('count','owner/repo',{},()=>assert.fail('Shared repository cooldown blocks fan-out')),e=>e.retryAt===error.retryAt);
 now=error.retryAt;
 await reads.read('healthy-sibling','owner/repo',{},()=>({code:0}));
}
assert.equal(calls,7);await reads.read('page','owner/repo',{},()=>({code:0}));
await assert.rejects(reads.read('page','owner/repo',{},()=>failures[0]),e=>e.retryAt-now===2000&&e.since===now);
const jitter=new f.GitReads({now:()=>0,random:()=>0,log(){}});
await assert.rejects(jitter.read('x','owner/repo',{},()=>failures[0]),e=>e.retryAt===1000);
for(const [result,deadline]of [
 [{code:1,stderr:'HTTP 502',headers:{'Retry-After':'120'}},120000],
 [{code:1,stderr:'HTTP 503',headers:{'retry-after':new Date(180000).toUTCString()}},180000],
 [{code:1,stderr:'secondary rate limit',headers:{'Retry-After':'1200'}},1200000],
 [{code:1,stdout:'HTTP/2.0 403 Forbidden\r\nX-RateLimit-Remaining: 0\r\nX-RateLimit-Reset: 1800\r\n\r\n{}'},1800000],
 [{code:1,stderr:'API rate limit exceeded',stdout:JSON.stringify({data:{rateLimit:{resetAt:new Date(2400000).toISOString()}}})},2400000],
 ]){
 const reader=new f.GitReads({now:()=>0,random:()=>1,log(){}});
 await assert.rejects(reader.read('x','owner/repo',{},()=>result),e=>e.quiet&&e.retryAt===deadline);
}
// GitHub quota does not pause local Git/Core identity reads on that machine.
{
 const reader=new f.GitReads({now:()=>0,log(){},debug(){}});
 await assert.rejects(reader.read('page','owner/repo',{},()=>({code:1,stderr:'secondary rate limit'})));
 assert.equal((await reader.read('footer',null,{cwd:'/repo',local:true},()=>({code:0,stdout:'local identity'}))).stdout,'local identity');
}
// Current guards stop a retry without dispatch; different machines remain independent.
await reads.read('page','owner/repo',{on:'peer'},()=>({code:0}));
await assert.rejects(reads.read('page','owner/repo',{current:()=>false},()=>assert.fail()),e=>e.quietCause==='obsolete');
console.log('PASS exact GraphQL incident, 5xx, EOF/DNS/reset/timeouts, actionable exclusions, shared backoff/jitter/cap, sibling success isolation, Retry-After/reset and lifecycle guards');
