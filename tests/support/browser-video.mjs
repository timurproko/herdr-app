import fs from 'node:fs';
// Disposable fixture only: bounded streaming/ranges, no production route.
export function serveVideo(req,res,file) {
  const size=fs.statSync(file).size,range=req.headers.range;
  let start=0,end=size-1,status=200;
  if(range){const match=/^bytes=(\d+)-(\d*)$/.exec(range);if(!match){res.writeHead(416);res.end();return;}
    start=Number(match[1]);end=match[2]?Math.min(Number(match[2]),size-1):end;
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=size){res.writeHead(416,{'content-range':`bytes */${size}`});res.end();return;}status=206;
  }
  res.writeHead(status,{'content-type':'video/mp4','accept-ranges':'bytes','content-length':end-start+1,...(status===206?{'content-range':`bytes ${start}-${end}/${size}`}:{})});
  const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.once('close',()=>stream.destroy());stream.pipe(res);
}
