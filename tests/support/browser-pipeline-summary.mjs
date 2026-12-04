import {distribution,profileSummary} from './browser-profile.mjs';
// CPU readback is a sampler, not a presentation API. Retain uncertainty explicitly.
export function visibleSummary(samples) {
  const valid=samples.filter(s=>!s.blank&&!s.invalid&&s.code>=0),updates=[],backwards=[];
  for(let i=1;i<valid.length;i++){
    const delta=(valid[i].code-valid[i-1].code+256)%256;
    if(delta>0&&delta<128)updates.push(valid[i].at);else if(delta>=128)backwards.push(valid[i].at);
  }
  const start=samples[0]?.at,end=samples.at(-1)?.at,windows=[];
  for(let at=start;at+1000<=end;at+=1000)windows.push(updates.filter(t=>t>=at&&t<at+1000).length);
  return {sampleGapMs:distribution(samples.slice(1).map((s,i)=>s.ms-samples[i].ms)),visibleIntervalMs:distribution(updates.slice(1).map((t,i)=>t-updates[i])),oneSecondUpdates:distribution(windows),minOneSecondUpdates:windows.length?Math.min(...windows):null,backwards:backwards.length,invalidSamples:samples.filter(s=>s.invalid).length,blankSamples:samples.filter(s=>s.blank).length,interpretation:'Sampled visible distinct updates; undersampling and readback stalls can miss updates. Not exact presentation FPS.'};
}
export function pipelineSummary(trial,samples) {
  const profile=profileSummary(trial,trial.metrics);
  return {workload:trial.workload,quality:trial.quality,repeat:trial.repeat,...profile,visible:visibleSummary(samples),initialFrameTimings:trial.initialFrame?.timings??null,unavailable:['browserEncodeOnlyMs','hostDecodeOnlyMs','gpuUploadOnlyMs','presentationOnlyMs'],captureAgeMeaning:'Capture timestamp to complete CDP arrival includes browser work and transfer; overlaps pipeReadMs, not encode-only.',pipeReadMeaning:'First observed chunk to complete message includes pipe buffering; single-chunk reads can be near zero.'};
}
