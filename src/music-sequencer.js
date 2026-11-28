'use strict';

// Entries are sixteenth-note positions. Fractional positions make tuplets possible.
const MUSIC_RHYTHMS={
  swing:{kick:[0,6,10],snare:[4,12,15],hat:[0,2,4,6,8,10,12,14]},
  dnb:{kick:[0,6,10,11],snare:[4,12],hat:[0,2,4,5,6,8,10,12,13,14,15]},
  break:{kick:[0,3,7,10,14,15.5],snare:[4,5.33,5.67,9,12,13.5,15],hat:[0,2,4,6,8,10,12,14,15]},
  half:{kick:[0,6,11],snare:[8,14.5],hat:[0,2,4,6,8,10,12,13,14,15]},
  metal:{kick:[0,1,2,3,6,7,8,9,10,13,14,15],snare:[4,12],hat:[0,2,4,6,8,10,12,14]},
  doom:{kick:[0,7,10],snare:[8,14],hat:[0,4,8,12]},
  sacred:{kick:[0,8,14],snare:[6,10,13],hat:[0,4,8,12,15]},
  hard:{kick:[0,4,8,12,14,15],snare:[4,12],hat:[2,6,10,14,15]},
  march:{kick:[0,8,10],snare:[2,3,4,6.66,7.33,8,12,14,15],hat:[0,4,8,12]},
  ambient:{kick:[0],snare:[],hat:[8]}
};
function musicBar(track, section, index, energy=1, variant=''){
  const chase=section==='chase', death=section==='death';
  const bpm=chase?Math.max(184,track.bpm+42):death?track.bpm*.9:track.bpm;
  const beats=chase?4:track.meters[index%track.meters.length];
  const beat=60/bpm, steps=4*beats, notes=[];
  const opening=section==='intro', bridge=section==='bridge';
  const advanced=['climax','positive','negative','chase','death'].includes(section), variation=section==='variation';
  const rhythm=MUSIC_RHYTHMS[chase||track===BOSS_MUSIC.channel&&advanced?'break':track.kit];
  const harmony=track.harmony;
  const chord=death?[harmony.at(-1),harmony[1],harmony.at(-1),0][index%4]:
    harmony[(index+(variation?1:bridge?2:0))%harmony.length];
  const root=track.root+(advanced&&!death&&index%8>=6?2:0);
  const major=(track.kit==='swing'||track===BOSS_MUSIC.prism)&&index%4!==2;
  const thirds=major?[0,4,7,11]:[0,3,7,10];
  const glyph=variant==='negative'?track.counter:track.motif;
  const [instrument,alternate,bass]=track.instruments;
  const lead=bridge?(instrument==='guitar'?'strings':alternate):
    advanced&&instrument==='guitar'?'solo':variant==='negative'?alternate:instrument;
  const add=(name,at,n,length,velocity,pan=0,art='',color=1)=>{
    if(at>=steps||at<0)return;
    notes.push({at:at*beat/4,name,note:n,duration:Math.min(length,steps-at)*beat/4,velocity,pan,art,color});
  };

  const rhythmGain=opening||bridge?.45:death?.75:1;
  for(const [name,pattern] of Object.entries(rhythm)){
    const rootNote=name==='kick'?57:name==='snare'?55:58;
    for(let cycle=0;cycle<steps;cycle+=16)for(const [j,at] of pattern.entries()){
      if((opening||bridge)&&j%2!==0)continue;
      const swing=track.kit==='swing'&&at%4===2?.45:0;
      const metal=variant?.startsWith('modules:')?Number(variant.slice(8)):4;
      if(track===BOSS_MUSIC.heart&&name==='hat'&&j>=metal+2)continue;
      add(name,at+cycle+swing,rootNote,2,(name==='kick'?.47:name==='snare'?.32:.14)*rhythmGain*(j%3===1?.73:1),name==='hat'?(j%2?.28:-.28):0);
    }
  }
  if(index%4===3&&!opening){
    for(let j=0;j<6;j++)add(j<3?'snare':'tom',steps-4+j*2/3,62-j*2,1,.12+j*.022,j%2?.34:-.34);
  }
  if(advanced||energy>=3){
    add('crash',0,55,5,.17,.27);
    for(let at=3;at<steps;at+=5)add('tom',at,48+(at%7),1.5,.16,at%2?.39:-.39);
  }
  if(track===BOSS_MUSIC.channel&&advanced)add('noise',steps-3,69,3,.25,.35);
  if(death||chase)add('noise',0,53,6,.2);
  if(death){add('tom',0,41,5,.31);add('crash',steps-1,46,1,.22,-.43);}

  const pad=track===BOSS_MUSIC.dawn?'choir':track.kit==='march'?'brass':'strings';
  for(const [j,note] of thirds.entries()){
    if(j===3&&!advanced&&energy<3)continue;
    add(pad,0,root+chord+note+12,steps*.94,.075+energy*.013,(j-1.5)*.40,'',opening?.65:1);
  }
  const bassRhythm=opening||bridge?[0,steps/2]:
    bass==='sub'?[0,6,10,14]:advanced?[0,2,3,6,8,10,11,14]:[0,3,7,8,11,14];
  for(let cycle=0;cycle<steps;cycle+=16)for(const [j,at] of bassRhythm.entries()){
    const fill=j===bassRhythm.length-1&&index%2===1;
    add(bass,at+cycle,root+chord-(root>=48?12:0)+(fill?7:0),bridge?6:fill?1.5:3,
      .23+energy*.027,0,fill?'slide':'',.7+energy*.15);
  }

  const pulse=death||opening||bridge?4:chase||advanced?1.5:track.kit==='swing'?2.66:2;
  for(let j=0,at=0;at<steps;j++,at+=pulse){
    const n=glyph[(j+index*3+(variation?4:0))%glyph.length];
    if(n===null||opening&&j%3===2)continue;
    const guitar=lead==='guitar';
    const pitch=root+chord+n+(guitar?0:lead==='solo'?12:opening&&instrument==='choir'?0:12);
    const len=opening||bridge?5:guitar?1.05:advanced?2:3;
    add(lead,at,pitch,len,(guitar?.23:.18)*(j%3===0?1.15:.9),guitar?-.47:.07,guitar?'mute':variation&&j%4===0?'slide':'');
    if(guitar&&(!opening||j%2===0))add('guitar',at+.10,pitch+(j%4===0?7:0),len,.17,.53,'mute');
    if(advanced&&j%2===0)add(alternate,at+.38,pitch+7,2.4,.085,.44);
  }

  if(!opening&&(variation||advanced||energy>=2||track===BOSS_MUSIC.twins)){
    const counter=variant==='negative'?track.motif:track.counter;
    const counterVolume=variant==='negative'||variant==='positive'?.075:.13;
    for(let at=1,j=0;at<steps;j++,at+=bridge?4:3){
      const n=counter[(j+index*2)%counter.length];
      if(n!==null)add(alternate,at,root+chord+n+(chase?12:0),2.9,counterVolume,variant==='negative'?-.48:.48);
    }
  }
  if(track===BOSS_MUSIC.dawn&&!opening&&!bridge||track===BOSS_MUSIC.general&&advanced){
    for(const at of [0,3,7,10,12,15])add('guitar',at,root+chord-12+(at===12?7:0),2,.25,at%2?.42:-.42,'mute');
  }
  return {notes:notes.sort((a,b)=>a.at-b.at), duration:beat*beats, bpm};
}

class MusicSequencer {
  constructor(rack) {
    this.rack=rack;
    this.context=rack.context;
    this.tag=0;
    this.events=[];
    this.energy=1;
    this.request=null;
  }

  start(track, section='intro', {repeat=true, previewSection=false, energy=1, variant=''}={}) {
    this.stop();
    this.track=track;this.section=section;this.bar=0;this.energy=energy;
    this.variant=variant;this.repeat=repeat;this.previewSection=previewSection;
    this.next=this.context.currentTime+.10;
    this.done=false;this.paused=false;this.lastSection=null;this.lastBar=this.next;this.tempo=track.bpm;
    this.tick();
  }

  change(section, energy, variant='', immediate=false) {
    if(!this.track)return;
    this.energy=energy;
    if(this.request?.section===section&&this.request.variant===variant)return;
    if(this.section===section&&this.variant===variant){this.request=null;return;}
    this.request={section,variant};
    if(immediate){
      const now=this.context.currentTime;
      const beat=60/(this.tempo||this.track.bpm);
      const mark=Math.max(now+.055,Math.min(now+beat, this.lastBar+Math.ceil((now+.055-this.lastBar)/beat)*beat));
      this.events=this.events.filter(event=>event.time<mark);
      this.rack.stop(mark,this.tag);this.next=mark;
    }
  }

  stop() {
    this.rack.stop();
    this.tag++;
    this.track=null;this.events.length=0;this.submitted=[];this.request=null;this.done=true;
  }

  nextBar() {
    if(this.request){
      Object.assign(this,this.request);this.request=null;this.bar=0;
    }else if(this.bar>0){
      const index=MUSIC_SECTIONS.indexOf(this.section);
      const limit=this.track.bars[index]||(this.section==='death'?4:8);
      if(this.bar>=limit){
        if(this.previewSection||index<0){
          if(!this.repeat){this.done=true;return;}
          this.bar=0;
        }else if(index===MUSIC_SECTIONS.length-1){
          if(!this.repeat){this.done=true;return;}
          this.section='theme';this.bar=0;
        }else{
          this.section=MUSIC_SECTIONS[index+1];this.bar=0;
        }
      }
    }
    const score=musicBar(this.track,this.section,this.bar++,this.energy,this.variant);
    if(this.bar===1&&this.lastSection&&this.lastSection!==this.section){
      score.notes.unshift({name:'crash',at:0,note:52,duration:.6,velocity:.15,pan:-.3});
    }
    this.lastSection=this.section;
    this.lastBar=this.next;this.tempo=score.bpm;
    this.rack.tempo(score.bpm,this.next);
    this.events.push(...score.notes.map(event=>({...event,time:this.next+event.at})));
    this.events.sort((a,b)=>a.time-b.time);
    this.next+=score.duration;
  }

  setPaused(paused) {
    if(this.paused===paused)return;
    const now=this.context.currentTime;
    this.paused=paused;
    if(paused){
      this.pausedAt=now;
      this.rack.stop();
      // Restore events submitted for the next few milliseconds after the audio fades out.
      this.events.unshift(...(this.submitted||[]).filter(event=>event.time>now));
    }else{
      const elapsed=now-this.pausedAt+.05;
      this.next+=elapsed;this.lastBar+=elapsed;
      for(const event of this.events)event.time+=elapsed;
      this.submitted=[];
    }
  }

  tick() {
    if(!this.track||this.paused||this.context.state!=='running')return;
    const now=this.context.currentTime;
    if(!this.done&&this.next<now-.20){this.next=now+.06;this.events.length=0;}
    this.submitted=this.submitted.filter(event=>event.time>now);
    const horizon=now+.21;
    if(!this.done&&this.next<horizon)this.nextBar();
    while(this.events.length&&this.events[0].time<horizon){
      const event=this.events.shift();
      if(event.time>=now-.10){
        this.rack.trigger(event,Math.max(now+.008,event.time),this.tag);
        this.submitted.push(event);
      }
    }
  }
}
