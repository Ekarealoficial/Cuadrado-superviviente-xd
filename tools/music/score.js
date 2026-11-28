'use strict';

const RATE=44100;
const SCALES={
  minor:[0,2,3,5,7,8,10], major:[0,2,4,5,7,9,11],
  phrygian:[0,1,3,5,7,8,10], dorian:[0,2,3,5,7,9,10],
  harmonic:[0,2,3,5,7,8,11]
};
// Root degrees (zero based), ordered as phrases, then as the contrasting section.
const HARMONY={
  boss:['dorian','0354','2534'],worm:['phrygian','0531','0641'],
  singular:['phrygian','0150','5361'],fractal:['phrygian','0136','1564'],
  clock:['minor','0546','3154'],crown:['major','0543','1534'],
  beacon:['phrygian','0105','5361'],twins:['dorian','0634','1534'],
  heart:['phrygian','0131','5061'],monolith:['minor','0506','3516'],
  dawn:['harmonic','0534','3154'],prism:['major','0543','1534'],
  sovereign:['phrygian','0106','5310'],channel:['dorian','0354','2534'],
  general:['minor','0534','3154'],frontier:['phrygian','0161','5361'],
  menu:['major','0543','1534'],extras:['dorian','0364','2354'],
  solo:['minor','0536','3546'],online:['dorian','0364','3614'],
  sandbox:['major','0354','1354'],rush:['phrygian','0136','5316'],
  siege:['minor','0563','3154'],trial:['major','0435','1534'],
  chaos:['phrygian','0163','5136'],daily:['major','0543','1354'],
  duel:['minor','0356','1534'],pursuit:['phrygian','0136','5031'],
  battlePrep:['dorian','0534','1364'],combat:['minor','0356','1534'],
  victory:['major','0340','1534'],defeat:['minor','0530','1350'],
  results:['dorian','0350','1354']
};
const GROOVE={
  swing:{kick:[0,5,8,11],snare:[4,12],hat:[0,2.66,4,6.66,8,10.66,12,14.66],riff:[0,2.66,5.33,8,10.66,13.33,14.66]},
  dnb:{kick:[0,6,10,14],snare:[4,12],hat:[0,2,4,5,6,8,10,12,14,15],riff:[0,3,6,8,10,13,14]},
  break:{kick:[0,3,7,10,14,15.5],snare:[4,5.33,5.67,9,12,13.5,15],hat:[0,2,4,6,8,10,12,14,15],riff:[0,3,7,8,10,13,14]},
  half:{kick:[0,6,11],snare:[8,14.5],hat:[0,2,4,6,8,10,12,14,15],riff:[0,3,6,11,14]},
  metal:{kick:[0,1,2,3,6,7,8,9,10,13,14,15],snare:[4,12],hat:[0,2,4,6,8,10,12,14],riff:[0,2,3,6,7,8,10,13,14,15]},
  doom:{kick:[0,7,10],snare:[8,14],hat:[0,4,8,12],riff:[0,5,7,10,14]},
  sacred:{kick:[0,8,14],snare:[6,10,13],hat:[0,4,8,12,15],riff:[0,4,8,10,14]},
  hard:{kick:[0,4,8,12,14,15],snare:[4,12],hat:[2,6,10,14,15],riff:[0,2,4,6,8,10,12,14,15]},
  march:{kick:[0,8,10],snare:[2,3,4,6.66,7.33,8,12,14,15],hat:[0,4,8,12],riff:[0,3,6,8,10,13]},
  ambient:{kick:[],snare:[],hat:[8],riff:[0,5,10,14]}
};
const PHASES=['intro','theme','variation','bridge','climax'];
const PHASE_LABELS={full:'Tema completo',theme:'Fase inicial',variation:'Segunda fase',climax:'Fase avanzada',
  final:'Fase final',death:'Secuencia de muerte',chase:'Persecución',positive:'Positivo sobrevive',negative:'Negativo sobrevive',
  intense:'Amenaza alta',extreme:'Amenaza extrema'};
const pitchClass=note=>(note%12+12)%12;
const degree=(scale,n)=>scale[(n%7+7)%7]+12*Math.floor(n/7);
const nearestNote=(target, classes)=>{
  for(let delta=0;delta<=6;delta++)for(const note of [target-delta,target+delta]){
    if(classes.includes(pitchClass(note)))return note;
  }
  throw Error('Acorde sin notas');
};
function planMusic(id, track, section, index, energy=2){
  const [key, main, alternate]=HARMONY[id];
  const scale=SCALES[key], tonic=track.root;
  const contrast=section==='variation'||section==='bridge'||section==='negative';
  const open=section==='intro', bridge=section==='bridge', ambient=track.kit==='ambient';
  const death=section==='death', chase=section==='chase';
  const heavy=['climax','final','chase','positive','negative'].includes(section);
  const meters=track.meters, beats=chase?4:meters[index%meters.length], steps=beats*4;
  const bpm=chase?184:track.bpm;
  const span=Math.round(RATE*60/bpm*beats);
  const progression=contrast||section==='final'&&index%8>=4?alternate:main;
  const harmonicDegree=death?[0,5,4,0][index%4]:Number(progression[index%progression.length]);
  const chord=[0,2,4].map(i=>tonic+degree(scale,harmonicDegree+i));
  const chordSet=chord.map(pitchClass), keySet=scale.map(n=>pitchClass(tonic+n));
  const [lead,answer,bass]=track.instruments;
  const kit=chase||id==='channel'&&heavy||id==='boss'&&section==='final'?'break':track.kit;
  const groove=GROOVE[kit], events=[];
  const repeat=positions=>Array.from({length:Math.ceil(steps/16)},(_,i)=>positions.map(n=>16*i+n)).flat().filter(n=>n<steps);
  function add(name, at, midi, length, velocity, options={}){
    if(at>=steps)return;
    const sample=Math.round(at*span/steps);
    const duration=Math.min(span-sample,Math.round(length*span/steps));
    if(duration<.019*RATE)return;
    events.push({name,note:midi,sample,duration,velocity,...options});
  }
  function pad(name, volume){
    for(const [i,note] of chord.entries()){
      const high=note+12;
      add(name,0,high,steps-.38,volume,{pan:(i-1)*.46});
      if(ambient&&bpm<90){
        for(let at=5;at<steps;at+=5)add(name,at,high,6,volume*.76,{pan:(i-1)*.46});
      }else if(bpm<95&&steps>=16)add(name,steps*.50,high,steps*.47,volume*.84,{pan:(i-1)*.46});
    }
  }
  const riff=repeat(groove.riff);
  const kick=repeat(groove.kick);
  const pulse=open||bridge||ambient?[0,steps/2]:['metal','doom','sacred'].includes(kit)?riff:kick;
  if(!open||index>=2)for(const [i,at] of kick.entries()){
    if((open||bridge||death)&&i%2)continue;
    add('kick',at,57,1.65,.39+(i%3===0?.075:0));
  }
  if(!open||index>=2)for(const [i,at] of repeat(groove.snare).entries()){
    const backbeat=at%4===0;
    if((bridge||death)&&!backbeat)continue;
    add('snare',at,57,1.35,backbeat?.31:.125,{pan:i%2?.11:-.08});
  }
  for(const [i,at] of repeat(groove.hat).entries()){
    if((open||bridge)&&i%2)continue;
    add('hat',at,57,1,.12+(i%2?.03:0),{pan:i%2?.35:-.32});
  }
  if(!open&&!ambient&&index%4===3){
    for(const [i,at] of [steps-2,steps-1.33,steps-.66].entries())add('tom',at,58-i*2,.6,.20+i*.035,{pan:(i-1)*.4});
  }
  if(heavy||energy>=3){
    if(index%2===0)add('crash',0,57,6,.18,{pan:.47});
    for(const at of repeat([2,7,10,15]))add('hat',at,62,.45,.10,{pan:-.5});
  }
  if(id==='channel'&&heavy||chase&&index%4===0)add('noise',steps-2,57,1.8,.17);
  if(id==='heart'&&section==='bridge')add('tom',steps-3,51,2,.27);
  if(section==='final'&&index%2===1){
    for(const at of repeat([1,5,9,13]))add('tom',at,52,1.1,.195,{pan:.42});
  }

  const padName=id==='dawn'||id==='sovereign'||id==='singular'?'choir':id==='general'||id==='monolith'?'brass':'strings';
  if(open||bridge||ambient||padName!=='strings'||heavy&&index%2===0)pad(padName,padName==='choir'?.19:.12);
  for(const [i,at] of pulse.entries()){
    if((open||bridge)&&i>1)continue;
    const bassRoot=nearestNote(Math.max(32,Math.min(45,chord[0]-6)),[chordSet[0]]);
    const fifth=i===pulse.length-1&&index%4===1?chord[2]-chord[0]:0;
    add(bass,at,bassRoot+fifth,ambient||open?steps*.42:kit==='half'?Math.min(5,(pulse[i+1]??steps)-at-.16):1.62,
      bass==='sub'?.30:.23,{color:heavy?1.25:.86});
  }

  const riffed=lead==='guitar'&&!open&&!bridge&&!chase||id==='dawn'&&(heavy||section==='variation')||id==='general'&&heavy;
  if(riffed){
    for(const [i,at] of riff.entries()){
      if(death&&i%2)continue;
      const base=nearestNote(chord[0]-7,[chordSet[0]]);
      const tone=i%4===3?nearestNote(base+4,chordSet):base;
      add('guitar',at,tone,1.15,.215,{pan:-.64,art:'mute'});
      if(i%3!==2||heavy)add('guitar',at,tone+(i%4===0?chord[2]-chord[0]:0),1.15,.175,{pan:.64,art:'mute'});
    }
  }

  // Keep the contour of each written motif. Strong or sustained notes resolve to the
  // current chord. Weak passing notes are allowed only between chord anchors.
  const offset=section==='negative'?track.counter:track.motif;
  const melodyInstrument=open?(lead==='guitar'?'pluck':lead):bridge?(id==='dawn'?'organ':answer):riffed?(heavy?'solo':answer):section==='negative'?answer:lead;
  const rhythm=open||bridge||death?[0,4,9,13]:
    kit==='swing'?[0,2.66,5.33,8,10.66,13.33]:heavy?[0,2,4,6,8,10,12,14,15]:[0,3,6,8,11,14];
  const phrase=repeat(rhythm);
  for(const [i,at] of phrase.entries()){
    const shape=offset[(i+index*3+(contrast?2:0))%offset.length];
    if(shape===null||open&&i%4===3)continue;
    const target=tonic+(melodyInstrument==='guitar'?0:12)+shape;
    const next=phrase[i+1]??steps;
    const strong=at%4===0||next-at>2;
    const passing=keySet.filter(pc=>chordSet.every(anchor=>![1,11].includes(pitchClass(pc-anchor))));
    const pitch=nearestNote(target,strong||!passing.length?chordSet:passing);
    const length=Math.max(.38,Math.min(next-at-.15,strong?3.65:1.23));
    add(melodyInstrument,at,pitch,length,melodyInstrument==='choir'?.27:.24,
      {pan:-.12,art:riffed&&i%3===1?'slide':''});
  }
  if(!open&&(contrast||heavy||id==='twins'||id==='dawn'||energy>=3)){
    const contrary=section==='negative'?track.motif:track.counter;
    const response=id==='dawn'?'strings':answer;
    for(const [i,at] of repeat([2,6,10,14]).entries()){
      const note=contrary[(i+index*2)%contrary.length];
      if(note===null)continue;
      const pitch=nearestNote(tonic+7+note,chordSet);
      add(response,at,pitch,1.55,id==='twins'&&heavy?.12:.135,{pan:.43});
    }
  }
  if(energy>=4&&!open&&!bridge&&['solo','rush','siege','chaos','trial'].includes(id)){
    for(const [i,at] of repeat([1,5,7.5,9,13,15]).entries()){
      const accent=chord[i%chord.length]+12;
      const layer=ambient?'strings':kit==='metal'?'guitar':'pluck';
      add(layer,at,accent,.78,.113,{pan:i%2?.57:-.56,art:'mute'});
    }
  }
  for(const e of events){
    if(!Number.isInteger(e.sample)||!Number.isInteger(e.duration)||e.sample+e.duration>span||e.sample<0||
      e.note<24||e.note>106||!(e.velocity>0)||!(e.name in MUSIC_RACK)||
      !MUSIC_DRUMS.has(e.name)&&!keySet.includes(pitchClass(e.note)))throw Error(id+' · nota inválida '+JSON.stringify(e));
  }
  return {events,span,bpm,chord,beats,key};
}
