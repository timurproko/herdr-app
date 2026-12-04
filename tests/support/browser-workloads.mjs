// Owned deterministic workloads; no external content, logins or browser identity changes.
export function videoFilters() {
  const filters=['noise=alls=8:allf=t+u:all_seed=30','drawbox=x=0:y=36:w=576:h=72:color=black:t=fill'];
  for(let bit=0;bit<8;bit++)filters.push(`drawbox=x=${bit*72}:y=36:w=72:h=72:color=white:t=fill:enable='mod(floor(t*30/${2**bit}),2)'`);
  return filters.join(',');
}
export function pipelinePage(mode) {
  if(!['static','scroll','video'].includes(mode))throw Error('Unknown workload');
  if(mode==='video')return `<!doctype html><title>Owned 30 Hz H264 video</title><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:white}video{width:100%;height:100%;object-fit:fill}</style><video autoplay muted loop playsinline src="/proof.mp4"></video>`;
  return `<!doctype html><meta charset=utf-8><title>Owned ${mode} text</title><style>html,body{margin:0;background:white;color:#123;font:16px Arial}.counter{position:fixed;left:0;top:5vh;width:45vw;height:10vh;display:flex;z-index:2}.counter i{flex:1;background:black}article{padding:130px 12px 0}p{margin:12px 0}a{color:#057fff}.red{color:#f23050}</style><div class=counter>${'<i></i>'.repeat(8)}</div><article>${Array.from({length:mode==='scroll'?250:12},(_,i)=>`<p>${i}: Small black text 0123456789 | Minimum quality reference. <a>Coloured small text: Browser sharpness</a> <span class=red>Red ffi WWW III 0123456789</span></p>`).join('')}</article><script>function tick(){const code=${mode==='scroll'?'Math.floor(performance.now()*30/1000)%256':'85'};document.querySelectorAll('.counter i').forEach((e,i)=>e.style.background=code&(1<<i)?'white':'black');${mode==='scroll'?'requestAnimationFrame(tick);':''}}tick();</script>`;
}
