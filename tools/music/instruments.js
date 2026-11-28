'use strict';

const MUSIC_HARMONICS={
  lead:[1,.43,.24,.15,.1,.07], strings:[1,.72,.4,.26,.19,.1,.08,.06],
  brass:[1,.24,.55,.24,.25,.14,.11], organ:[1,.34,.54,.12,.28,.09,.07],
  piano:[1,.52,.28,.13,.09,.04], pluck:[1,.62,.24,.17,.1,.05], sub:[1,.12,.04]
};
const MUSIC_DRUMS=new Set(['kick','snare','hat','crash','tom','noise']);
const MUSIC_RACK={
  guitar:[.012,.11,1.1,.5,4300], solo:[.055,.18,2,1,5800],
  piano:[.009,.21,2.25,.9,8500], pluck:[.009,.13,1.1,.65,6800],
  strings:[.25,.34,2.6,1.3,4600], choir:[.28,.35,2.6,1.4,5600],
  brass:[.14,.25,1.7,1.3,4800], organ:[.075,.26,1.8,.85,4900],
  lead:[.026,.18,1.8,1.4,8000], reese:[.034,.12,1.6,.9,2450],
  fm:[.017,.14,1.3,1.4,3200], sub:[.018,.12,1.5,.8,640],
  kick:[.002,.05,.58,.65,4000], snare:[.003,.055,.44,1,9500],
  hat:[.002,.025,.18,.6,11000], crash:[.004,.1,1.18,.85,13000],
  tom:[.003,.052,.58,.9,5500], noise:[.02,.13,.75,.6,7500]
};

function musicNoise(seed=85){
  let value=seed;
  return ()=>{value=(Math.imul(1664525,value)+1013904223)>>>0;return value/2147483648-1;};
}
function buildMusicSample(context, name){
  const rate=context.sampleRate, frequency=name==='guitar'||name==='solo'?110:220;
  const duration=MUSIC_RACK[name][2], drum=MUSIC_DRUMS.has(name);
  const buffer=context.createBuffer(2,Math.ceil(duration*rate),rate);
  const omega=Math.PI*2, noise=musicNoise();
  const formants=Array.from({length:15},(_,i)=>{
    const f=frequency*(i+1);
    return (.5*Math.exp(-(((f-680)/280)**2))+.32*Math.exp(-(((f-1120)/330)**2))+
      .18*Math.exp(-(((f-2450)/480)**2)))/(1+.15*(i+1));
  });
  for(let lane=0;lane<2;lane++){
    const pcm=buffer.getChannelData(lane), detune=lane?1.0024:.9976;
    const period=rate/(frequency*detune)-.47;
    const delay=new Float32Array(Math.floor(period));
    const fraction=period-delay.length;
    const allpass=(1-fraction)/(1+fraction);
    for(let i=0;i<delay.length;i++)delay[i]=noise()*.7;
    let previous=0, filtered=0, cabinet=0, phase=0, reflected=0, lastString=0;
    for(let i=0;i<pcm.length;i++){
      const t=i/rate, x=omega*frequency*t, n=noise();
      let value=0;
      if(drum){
        filtered+=(n-filtered)*.16;
        const airy=n-filtered;
        if(name==='kick')value=.93*Math.sin(omega*(44*t+3.4*(1-Math.exp(-t*38))))*Math.exp(-10*t)+.16*airy*Math.exp(-75*t);
        if(name==='snare')value=(filtered*.8+airy*.47)*Math.exp(-13*t)+.34*Math.sin(omega*(173*t+1.1*(1-Math.exp(-t*45))))*Math.exp(-26*t);
        if(name==='hat'||name==='crash'){
          const metal=Math.sin(omega*3478*t)*Math.sin(omega*4217*t)+Math.sin(omega*5791*t)*.3;
          value=(airy*.34+metal*.21)*Math.exp(-t*(name==='hat'?27:4));
        }
        if(name==='tom')value=Math.sin(omega*(83*t+2*(1-Math.exp(-t*27))))*Math.exp(-9*t)+filtered*.28*Math.exp(-20*t);
        if(name==='noise')value=(airy*.24+Math.sin(omega*(70*t+180*t*t))*filtered)*Math.sin(Math.PI*t/duration)**2;
      }else if(name==='guitar'||name==='solo'){
        const j=i%delay.length, string=delay[j];
        const damped=.53*string+.47*(i?delay[(j+delay.length-1)%delay.length]:string);
        reflected=allpass*(damped-reflected)+lastString;
        lastString=damped;
        delay[j]=reflected*(name==='solo'?.997:.992);
        const drive=Math.tanh(5*(string+Math.sin(x*detune)*.15*Math.exp(-t*3)));
        filtered+=(drive-filtered)*.16;
        cabinet+=(filtered-cabinet)*.024;
        value=.75*(filtered-cabinet)+.10*string;
      }else if(name==='fm'){
        value=.55*Math.sin(x+3.8*Math.exp(-t*2.2)*Math.sin(x*1.997)+.55*Math.sin(x*3.01));
      }else if(name==='reese'){
        phase+=omega*frequency/rate;
        for(let h=1;h<=7;h++)value+=(Math.sin(phase*h*detune)+Math.sin(phase*h*(lane?1.009:.990)))*.25/h;
        value=Math.tanh(value*1.8)*.65;
      }else if(name==='choir'){
        // Three overlapping formant bands, mixed with gently detuned glottal pulses.
        for(let h=1;h<=15;h++){
          value+=formants[h-1]*Math.sin(x*h*detune+.25*Math.sin(omega*4.8*t+h*.3));
        }
        value*=.48;
      }else{
        const harmonics=MUSIC_HARMONICS[name];
        for(let h=1;h<=harmonics.length;h++){
          const stretch=name==='piano'?1+h*h*.0007:1;
          const decay=name==='piano'||name==='pluck'?Math.exp(-t*(1.5+h*.52)):1;
          const spread=name==='strings'||name==='lead'?.44*Math.sin(x*h*(2-detune)+h*.32):0;
          value+=harmonics[h-1]*decay*(Math.sin(x*h*stretch*detune+h*.18)+spread);
        }
        if(name==='piano')value+=n*.09*Math.exp(-125*t);
        value*=.42;
      }
      // The DC blocker and tail taper make samples safe to retrigger.
      const high=value-previous;previous=value;
      pcm[i]=Math.tanh(value*.8+high*.07)*Math.min(1,i/56,(pcm.length-i)/180);
    }
  }
  return {buffer,root:frequency===110?45:57};
}

class MusicRack {
  constructor(context) {
    this.context=context;
    this.samples=new Map();
    this.voices=new Set();
    this.peakVoices=0;
    const node=()=>context.createGain();
    this.dry=node();this.wet=node();this.echo=node();this.master=node();
    this.bass=node();this.bass.connect(this.dry);
    this.room=context.createConvolver();
    const impulse=context.createBuffer(2,Math.floor(context.sampleRate*1.25),context.sampleRate);
    const noise=musicNoise(382);
    for(let lane=0;lane<2;lane++){
      const values=impulse.getChannelData(lane);
      for(let i=0;i<values.length;i++)values[i]=noise()*.28*(1-i/values.length)**3;
    }
    this.room.buffer=impulse;
    this.wet.gain.value=.25;this.wet.connect(this.room);this.room.connect(this.dry);
    this.delay=context.createDelay(.8);
    const feedback=node();feedback.gain.value=.29;
    this.echo.gain.value=.2;this.echo.connect(this.delay);this.delay.connect(feedback);feedback.connect(this.delay);this.delay.connect(this.dry);
    const eq=context.createBiquadFilter();eq.type='highpass';eq.frequency.value=29;
    const limiter=context.createDynamicsCompressor();
    limiter.threshold.value=-11;limiter.knee.value=8;limiter.ratio.value=12;limiter.attack.value=.004;limiter.release.value=.19;
    this.analyser=context.createAnalyser();this.analyser.fftSize=256;
    this.bins=new Uint8Array(this.analyser.frequencyBinCount);
    this.master.gain.value=0;
    this.dry.connect(eq);eq.connect(limiter);limiter.connect(this.analyser);this.analyser.connect(this.master);this.master.connect(context.destination);
  }

  tempo(bpm,time) {
    this.delay.delayTime.setTargetAtTime(45/bpm,time,.04);
  }

  volume(value) {
    this.master.gain.setTargetAtTime(value,this.context.currentTime,.065);
  }

  sample(name) {
    if(!this.samples.has(name))this.samples.set(name,buildMusicSample(this.context,name));
    return this.samples.get(name);
  }

  trigger(event,when,tag) {
    if(this.voices.size>=240)throw Error('Demasiadas voces simultáneas en el render musical');
    const {name,note,duration,velocity,pan=0,art='',color=1}=event;
    const c=this.context, {buffer,root}=this.sample(name), profile=MUSIC_RACK[name];
    const [attack,release,,room,cutoff]=profile;
    const sample=c.createBufferSource(), envelope=c.createGain();
    const filter=c.createBiquadFilter();
    const stereo=typeof c.createStereoPanner==='function'?c.createStereoPanner():c.createGain();
    if(stereo.pan)stereo.pan.value=pan;
    sample.buffer=buffer;
    const rate=2**((note-root)/12);

    sample.playbackRate.setValueAtTime(art==='slide'?rate*.89:rate,when);
    if(art==='slide')sample.playbackRate.exponentialRampToValueAtTime(rate,when+.08);
    if(name==='solo'||name==='choir'){
      for(let i=1;i<=8;i++)sample.detune.setValueAtTime(Math.sin(i*1.4)*11,when+i*.034);
    }
    filter.type='lowpass';
    const end=when+Math.min(buffer.duration/rate-.006,Math.max(.036,duration)+release);
    if(end<=when+.015)return;
    filter.frequency.setValueAtTime(Math.min(17000,cutoff*(.45+.55*color)),when);
    filter.frequency.exponentialRampToValueAtTime(Math.max(100,cutoff*(art==='mute'?.24:.63)),end);
    const peak=velocity;
    const hold=when+Math.max(.012,Math.min(duration,(end-when)*.76));
    envelope.gain.setValueAtTime(.0001,when);
    envelope.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),Math.min(hold,when+attack));
    envelope.gain.exponentialRampToValueAtTime(Math.max(.0002,peak*.68),hold+.001);
    envelope.gain.exponentialRampToValueAtTime(.0001,end);
    sample.connect(filter);filter.connect(envelope);envelope.connect(stereo);
    const bass=['sub','fm','reese'].includes(name);
    stereo.connect(bass?this.bass:this.dry);
    let send;
    if(!bass&&room>.95){send=c.createGain();send.gain.value=room*.21;stereo.connect(send);send.connect(this.wet);}
    if(name==='pluck'||name==='lead')stereo.connect(this.echo);
    if(name==='kick'){
      this.bass.gain.setValueAtTime(.62,when);
      this.bass.gain.setTargetAtTime(1,when+.035,.066);
    }
    const voice={sample,envelope,end,when,tag};
    this.voices.add(voice);this.peakVoices=Math.max(this.peakVoices,this.voices.size);
    sample.onended=()=>{this.voices.delete(voice);sample.disconnect();filter.disconnect();envelope.disconnect();stereo.disconnect();send?.disconnect();};
    sample.start(when);sample.stop(end+.004);
  }

  stop(when=this.context.currentTime,tag=null) {
    for(const voice of this.voices){
      if(voice.end<=when||tag!==null&&voice.tag!==tag)continue;
      const gain=voice.envelope.gain;
      if(voice.when>=when){voice.sample.stop(when);continue;}
      if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(when);else gain.cancelScheduledValues(when);
      gain.setTargetAtTime(.0001,when,.025);
      voice.sample.stop(when+.13);
    }
  }
}
