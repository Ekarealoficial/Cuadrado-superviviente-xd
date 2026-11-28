'use strict';

function nextMusicBar(bars, offset, distance, duration) {
  const target=offset+distance;
  return bars.find(bar=>bar>=target) ?? duration+(bars.find(bar=>bar>=target-duration) ?? duration);
}

class MusicPlayer {
  constructor(context){
    this.context=context;
    this.output=context.createGain();
    this.output.gain.value=0;
    this.analyser=context.createAnalyser();
    this.analyser.fftSize=256;
    this.bins=new Uint8Array(this.analyser.frequencyBinCount);
    this.output.connect(this.analyser);
    this.analyser.connect(context.destination);
    this.cache=new Map();
    this.pending=new Map();
    this.playing=new Set();
    this.serial=0;
    this.loadSerial=0;
    this.maxCacheBytes=64*1024*1024;
  }

  volume(value){
    this.output.gain.setTargetAtTime(value,this.context.currentTime,.07);
  }

  load(track){
    const hit=this.cache.get(track.file);
    if(hit){
      this.cache.delete(track.file);
      this.cache.set(track.file,hit);
      return Promise.resolve(hit);
    }
    if(this.pending.has(track.file))return this.pending.get(track.file).promise;
    const id=this.loadSerial, controller=new AbortController();
    const promise=fetch('assets/music/'+track.file+'?v=1.0.6',{signal:controller.signal})
      .then(response=>{
        if(!response.ok)throw Error('Audio HTTP '+response.status);
        return response.arrayBuffer();
      })
      .then(bytes=>this.context.decodeAudioData(bytes))
      .then(buffer=>{
        if(id!==this.loadSerial||controller.signal.aborted)throw new DOMException('Carga cancelada','AbortError');
        this.cache.set(track.file,buffer);
        const bytes=()=>[...this.cache.values()].reduce((total,b)=>total+4*b.length*b.numberOfChannels,0);
        while(this.cache.size>1&&(this.cache.size>4||bytes()>this.maxCacheBytes)){
          this.cache.delete(this.cache.keys().next().value);
        }
        return buffer;
      }).finally(()=>{
        if(this.pending.get(track.file)?.promise===promise)this.pending.delete(track.file);
      });
    this.pending.set(track.file,{promise,controller});
    return promise;
  }

  preload(track){
    if(track)this.load(track).catch(()=>{});
  }

  cancelLoads(keep){
    for(const [file,request] of this.pending){
      if(file===keep)continue;
      this.pending.delete(file);
      request.controller.abort();
    }
  }

  offset(voice=this.active, time=this.context.currentTime){
    if(!voice)return this.saved?.offset || 0;
    const elapsed=voice.offset+Math.max(0,time-voice.at);
    return voice.loop ? elapsed%voice.duration : Math.min(elapsed,voice.duration);
  }

  duration(){
    return this.active?.duration||this.saved?.buffer.duration||0;
  }

  retire(voice,at,fade){
    if(!voice)return;
    if(voice.at>at){
      voice.source.stop(at);
      return;
    }
    const gain=voice.gain.gain;
    if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(at);
    else{
      const held=gain.value;
      gain.cancelScheduledValues(at);
      gain.setValueAtTime(held,at);
    }
    gain.linearRampToValueAtTime(0,at+fade);
    voice.source.stop(at+fade+.01);
  }

  playBuffer(track,buffer,{at=this.context.currentTime+.025,offset=0,loop=true,fade=.23}={}){
    const source=this.context.createBufferSource(), gain=this.context.createGain();
    source.buffer=buffer;
    source.loop=loop;
    const duration=Math.min(buffer.duration,track.frames/track.rate||buffer.duration);
    source.loopEnd=duration;
    const start=loop?offset%duration:Math.min(offset,Math.max(0,duration-.005));
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(1,at+fade);
    source.connect(gain);
    gain.connect(this.output);
    const voice={source,gain,track,buffer,at,offset:start,loop,duration};
    source.onended=()=>{
      source.disconnect();
      gain.disconnect();
      this.playing.delete(voice);
      if(this.active===voice){
        this.saved={track,buffer,offset:duration,loop:false};
        this.active=null;
      }
    };
    this.playing.add(voice);
    source.start(at,start);
    return voice;
  }

  transition(track,buffer,at,offset,loop){
    const fade=.24;
    for(const voice of this.playing)this.retire(voice,at,fade);
    this.active=this.playBuffer(track,buffer,{at,offset,loop,fade});
    this.saved=null;
  }

  tick(){
    const next=this.queued;
    if(!next||this.context.currentTime+.08<next.at)return;
    this.queued=null;
    this.transition(next.track,next.buffer,Math.max(next.at,this.context.currentTime+.01),next.offset,next.loop);
  }

  async play(track,{loop=true,align=false,preserve=false,seek=0}={}){
    const request=++this.serial;
    this.queued=null;
    this.cancelLoads(track.file);
    const buffer=await this.load(track);
    if(request!==this.serial)return false;
    const now=this.context.currentTime;
    let at=now+.035, offset=seek;
    const old=this.active;
    if(old&&align){
      const position=this.offset(old,now);
      const bars=old.track.barSamples.map(frame=>frame/old.track.rate);
      at=now+nextMusicBar(bars,position,.085,old.duration)-position;
      if(preserve)offset=this.offset(old,at);
    }
    if(old&&at>now+.07)this.queued={track,buffer,at,offset,loop};
    else this.transition(track,buffer,at,offset,loop);
    return true;
  }

  pause(){
    this.tick();
    if(!this.active)return;
    this.serial++;
    this.cancelLoads();
    const {track,buffer,loop}=this.active;
    this.saved={track,buffer,loop,offset:this.offset()};
    for(const voice of this.playing)this.retire(voice,this.context.currentTime,.055);
    this.active=this.queued=null;
  }

  resume(){
    if(!this.saved)return;
    const {track,buffer,loop,offset}=this.saved;
    this.saved=null;
    this.active=this.playBuffer(track,buffer,{loop,offset:offset>=buffer.duration?0:offset});
  }

  seek(offset){
    this.tick();
    if(this.active){
      this.pause();
      this.saved.offset=offset;
      this.resume();
    }else if(this.saved)this.saved.offset=offset;
  }

  repeat(loop){
    if(this.queued)this.queued.loop=loop;
    if(this.active){
      this.active.loop=this.active.source.loop=loop;
    }
    if(this.saved)this.saved.loop=loop;
  }

  stop(){
    this.serial++;
    this.loadSerial++;
    this.cancelLoads();
    for(const voice of this.playing)this.retire(voice,this.context.currentTime,.10);
    this.active=this.queued=this.saved=null;
    this.cache.clear();
  }
}
