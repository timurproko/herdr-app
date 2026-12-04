import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {EventEmitter} from 'node:events';import {PassThrough} from 'node:stream';
const require=createRequire(import.meta.url),{Pipe}=require('../src/services/browser/transport.cjs');
function fixture(){const child=new EventEmitter();child.stdio=[null,null,null,new PassThrough(),new PassThrough()];return {child,pipe:new Pipe(child,100)};}
{
 const {child,pipe}=fixture(),events=[];pipe.on('event',e=>events.push(e));
 const value='😀'.repeat(40000)+'x'.repeat(1024*1024),wire=Buffer.from(JSON.stringify({method:'frame',params:{value}})+'\0'+JSON.stringify({method:'next',params:{ok:true}})+'\0');
 for(let at=0;at<wire.length;at+=1021){child.stdio[4].write(wire.subarray(at,at+1021));assert.ok(pipe.parts.length<=192);assert.ok(pipe.block.length<65536);}
 assert.equal(events.length,2);assert.equal(events[0].params.value,value);assert.equal(events[1].params.ok,true);assert.equal(pipe.length,0);assert.equal(pipe.parts.length,0);pipe.close();
}
{
 const {child,pipe}=fixture();let event;pipe.on('event',e=>event=e);
 const wire=Buffer.from(JSON.stringify({method:'tiny',params:{value:'x'.repeat(90000)+'😀'}})+'\0');
 for(const byte of wire)child.stdio[4].write(Buffer.from([byte]));
 assert.equal(event.params.value,'x'.repeat(90000)+'😀');pipe.close();
}
{
 const {child,pipe}=fixture(),pending=pipe.send('held');
 child.stdio[4].write('x'.repeat(12*1024*1024+1));await assert.rejects(pending,/closed/);
 assert.equal(pipe.closed,true);assert.equal(pipe.length,0);assert.equal(pipe.parts.length,0);assert.equal(pipe.block,'');
}
{
 const {child,pipe}=fixture(),pending=pipe.send('held');child.stdio[4].write('{bad}\0');await assert.rejects(pending,/closed/);assert.equal(pipe.closed,true);
}
console.log('PASS linear CDP framing, UTF-8 fragments, bounded tiny-chunk bookkeeping, message limit and close cleanup');
