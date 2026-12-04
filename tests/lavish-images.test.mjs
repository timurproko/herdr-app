import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{prepare,cleanup,pick,CHUNK}=require('../src/services/lavish/files.cjs'),{pageAction}=require('../src/services/lavish/adapter.cjs');
const output=path.resolve(process.env.BROWSER_TEST_OUTPUT??'.artifacts');await fs.mkdir(output,{recursive:true});const root=await fs.mkdtemp(path.join(output,'lavish-images-'));
try{
 assert.deepEqual(pick('win32',()=>JSON.stringify(['C:/picked.png'])),['C:/picked.png']);assert.deepEqual(pick('darwin',()=>JSON.stringify(['/picked.png'])),['/picked.png']);assert.deepEqual(pick('linux',()=>'/picked.png\n'),['/picked.png']);
 assert.deepEqual(pick('darwin',()=>{throw {stderr:'User canceled (-128)'};}),[]);assert.deepEqual(pick('linux',()=>{throw {status:1};}),[]);assert.throws(()=>pick('linux',()=>{throw {code:'ENOENT'};}));
 const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),Buffer.alloc(CHUNK+10)]),file=path.join(root,'selected.png');await fs.writeFile(file,png);
 assert.deepEqual(await prepare(root,[]),{cancelled:true});
 await assert.rejects(prepare(root,[file],{bytes:8}),/size limit/);await assert.rejects(prepare(root,[file],{mimes:['image/jpeg']}),/format/);await assert.rejects(prepare(root,Array(5).fill(file)),/Too many/);
 const invalid=path.join(root,'not-an-image.png');await fs.writeFile(invalid,'invalid');await assert.rejects(prepare(root,[invalid]),/PNG/);
 await assert.rejects(prepare(root,[root]),/regular/);const selected=await prepare(root,[file],{count:1});assert.equal(selected.files[0].chunks,2);
 const joined=[];for(let i=0;i<2;i++){const chunk=JSON.parse(await fs.readFile(path.join(root,'data/lavish/selections',selected.id,`0-${i}.json`),'utf8'));assert.ok(JSON.stringify(chunk).length<30000);joined.push(Buffer.from(chunk.base64,'base64'));}assert.deepEqual(Buffer.concat(joined),png);
 const hidden={hidden:true,textContent:''},chips={children:[],querySelectorAll:()=>[]},added=[];
 const c=vm.createContext({Uint8Array,File:class{constructor(parts,name,options){this.parts=parts;this.name=name;this.type=options.type;}},atob,setTimeout:()=>1,clearTimeout(){},location:{href:'http://127.0.0.1:4387/session/0123456789abcdef'},sessionData:{key:'0123456789abcdef'},sendQueued(){},chatRevision:0,displayedChat:[],queued:[],terminalSubmission:null,
 document:{getElementById:()=>({hasAttribute:()=>true,sandbox:{contains:()=>false}})},ended:false,handoffBanner:hidden,outdatedBanner:hidden,sendHint:hidden,presenceBanner:hidden,getComputedStyle:()=>({display:'none'}),chatInput:{value:''},submitQueuedPromise:null,pendingAcknowledgements:new Set(),agentPresence:'waiting',annotation:false,
 attachmentMaxBytes:10485760,attachmentMaxCount:4,CHAT_ATTACHMENT_MIME:new Set(['image/png']),chatAttachments:chips,chatAttachmentNotice:{textContent:''},chatAttachmentController:{addFiles:files=>added.push(...files)},toggleAnnotationMode(){c.annotation=!c.annotation;}});
 const invoke=(action,data={})=>vm.runInContext(`(${pageAction.toString()})(${JSON.stringify({action,text:JSON.stringify(data),offset:-1,pages:{},url:c.location.href,key:c.sessionData.key})})`,c);
 assert.equal(invoke('annotation',{enabled:true}).annotation,true);assert.equal(invoke('annotation',{enabled:true}).annotation,true,'desired state is idempotent');c.annotation=false;assert.equal(invoke('read').annotation,false,'page/hotkey changes are reflected');
 const info=selected.files[0];invoke('uploadBegin',info);assert.throws(()=>invoke('uploadBegin',info),/active/);assert.throws(()=>invoke('uploadChunk',{id:info.id,offset:1,base64:'YQ=='}),/chunk/);
 let offset=0;for(const bytes of joined){invoke('uploadChunk',{id:info.id,offset,base64:bytes.toString('base64')});offset+=bytes.length;}
 assert.throws(()=>invoke('uploadChunk',{id:info.id,offset,base64:'YQ=='}),/overflow/);invoke('uploadCommit',{id:info.id});assert.equal(added.length,1);assert.deepEqual(Buffer.from(added[0].parts[0]),png);assert.equal(added[0].type,'image/png');
 invoke('uploadBegin',info);invoke('uploadAbort',{id:info.id});assert.equal(c.__herdrLavishUpload,undefined);assert.throws(()=>invoke('uploadCommit',{id:info.id}),/retired/);
 invoke('uploadBegin',{...info,size:3});invoke('uploadChunk',{id:info.id,offset:0,base64:'YWJj'});assert.throws(()=>invoke('uploadCommit',{id:info.id}),/signature/);invoke('uploadAbort',{id:info.id});
 c.ended=true;assert.throws(()=>invoke('annotation',{enabled:true}),/editable/);c.ended=false;c.handoffBanner={hidden:false};assert.throws(()=>invoke('uploadBegin',info),/editable/);
 await cleanup(root,selected.id);await assert.rejects(fs.stat(path.join(root,'data/lavish/selections',selected.id)),/ENOENT/);await assert.rejects(cleanup(root,'../escape'),/Invalid/);
 console.log('PASS GUI-local image validation/caps/cancellation, bounded exact chunks, desired annotation state, transfer identity/overflow/signature checks and private cleanup');
}finally{await fs.rm(root,{recursive:true,force:true});}
