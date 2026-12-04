import { WebSocket } from 'websocket';
import {readTextFile,appHome} from './host.js';
// A restricted observer/control socket for a page already owned by Browser. Never acquire a page.
export class ReviewConnection {
  constructor(record,cx,current){this.record=record;this.cx=cx;this.current=current;this.seq=0;}
  async request(action='read',text='',offset=-1,pages={}){
    if(this.closed||!this.current()||this.busy)throw Error('Review unavailable');this.busy=true;
    try{
      if(!this.socket){
        const raw=await readTextFile(`${appHome()}/data/browser/service.json`);
        if(typeof raw!=='string'||raw.length>16384)throw Error('Browser unavailable');
        const info=JSON.parse(raw);
        if(info.protocol!==3||!Number.isInteger(info.port)||info.port<1||info.port>65535||!/^[a-f0-9]{64}$/.test(info.capability))throw Error('Browser unavailable');
        const socket=await WebSocket.connect(`ws://127.0.0.1:${info.port}/`);
        if(this.closed||!this.current()){await socket.close();throw Error('Review retired');}
        this.socket=socket;await socket.write(JSON.stringify({auth:info.capability,reviewPane:this.record.pane,reviewNonce:this.record.nonce,epoch:this.record.epoch}));
        const timer=this.cx.timer.after(5000,()=>socket.close());
        try{const reply=JSON.parse(await socket.read());if(!reply.authenticated||reply.protocol!==3||!/^[a-f0-9]{64}$/.test(reply.reviewToken))throw Error('Review unavailable');this.token=reply.reviewToken;}finally{timer.cancel();}
      }
      if(this.closed||!this.current())throw Error('Review retired');
      const socket=this.socket,id=++this.seq;
      const timer=this.cx.timer.after(action==='publish'?55000:action==='exportBegin'?22000:7000,()=>socket.close());
      try{
        await socket.write(JSON.stringify({id,op:'lavish',args:{token:this.token,action,text,offset,pages}}));
        const raw=await socket.read();if(typeof raw!=='string'||raw.length>8*1024*1024)throw Error('Review response too large');
        const reply=JSON.parse(raw);
        if(this.closed||!this.current()||reply.id!==id||reply.error||!reply.result)throw Error('Review operation did not finish');
        return reply.result;
      }finally{timer.cancel();}
    }catch(error){await this.close();throw error;}
    finally{this.busy=false;}
  }
  async close(){this.closed=true;this.token=null;const socket=this.socket;this.socket=null;if(socket)await socket.close().catch(()=>{});}
}
