'use strict';

// Original arrangements. Notes are semitone offsets from the tonic, '-' holds a rest.
function musicTrack(tempo, root, lead, bass, chord, wave, kit){
  return {tempo,root,lead:lead.split(' ').map(n=>n==='-'?null:Number(n)),bass,chord,wave,kit,
    scale:chord};
}
const MUSIC_TRACKS={
  menu:musicTrack(105,50,'12 - 19 17 15 - 10 12 - 15 - 19 22 19 17 -',[0,0,-3,-5],[0,3,7],'triangle','soft'),
  extras:musicTrack(112,50,'12 7 - 15 19 - 14 - 10 - 17 15 9 - 12 -',[0,-3,2,-5],[0,3,7,10],'sine','light'),
  solo:musicTrack(128,47,'12 19 - 17 14 - 15 17 19 - 22 - 24 22 19 -',[0,-4,-2,-5],[0,3,7],'triangle','drive'),
  online:musicTrack(139,47,'12 - 12 19 17 - 14 17 24 22 19 - 17 19 14 -',[0,-2,-4,-5],[0,3,7],'square','drive'),
  sandbox:musicTrack(80,45,'19 - - 24 26 - - 28 24 - - 22 19 - 17 -',[0,-5,-2,-3],[0,3,7,10],'sine','soft'),
  rush:musicTrack(156,42,'12 13 17 20 17 13 15 12 24 20 17 15 13 17 15 12',[0,0,-2,-5],[0,3,7],'sawtooth','drive'),
  siege:musicTrack(123,45,'12 - 12 - 15 17 19 - 24 - 22 19 17 - 19 -',[0,-3,-5,-2],[0,3,7],'triangle','heavy'),
  trial:musicTrack(154,50,'12 14 19 21 - 19 14 16 24 21 19 16 - 14 16 19',[0,-5,-2,-7],[0,4,7],'square','drive'),
  chaos:musicTrack(132,46,'12 18 - 13 24 11 - 23 10 - 16 22 15 - 19 13',[0,1,-5,-6],[0,3,6],'sawtooth','broken'),
  daily:musicTrack(114,52,'12 - 17 19 23 - 21 19 - 17 14 - 19 14 12 -',[0,-3,-5,-2],[0,4,7],'triangle','light'),
  duel:musicTrack(142,43,'12 - 19 - 20 19 15 13 12 - 24 - 22 20 19 -',[0,-2,-5,-1],[0,3,7],'sawtooth','heavy'),
  pursuit:musicTrack(172,43,'12 12 15 12 19 15 22 19 24 22 19 17 15 17 14 12',[0,-2,-5,-7],[0,3,7],'square','drive'),
  battlePrep:musicTrack(91,44,'12 - - 15 - - 22 - 19 - 17 - 12 - 10 -',[0,0,-3,-5],[0,3,7,10],'sine','soft'),
  combat:musicTrack(135,44,'12 - 19 12 15 - 24 22 20 17 15 17 19 - 17 12',[0,-3,-5,0],[0,3,7],'triangle','heavy'),
  combatEnd:musicTrack(104,44,'19 - 15 - 12 - - - 7 - - - - - - -',[0],[0,3,7],'sine','soft')
};
const BOSS_MUSIC={
  boss:musicTrack(147,48,'12 19 16 24 - 23 19 22 17 21 16 19 14 12 11 -',[0,5,7,2],[0,4,7],'triangle','broken'),
  worm:musicTrack(165,40,'12 12 15 19 12 17 12 22 12 24 22 19 17 15 14 12',[0,0,-2,-5],[0,3,7],'square','drive'),
  singular:musicTrack(98,38,'24 - - 25 - 19 - - 22 - 18 - - 15 13 -',[0,-1,-6,-5],[0,1,7],'sine','heavy'),
  fractal:musicTrack(151,44,'12 24 - 15 27 - 17 29 12 - 24 23 - 18 30 -',[0,3,-2,-6],[0,3,6],'square','broken'),
  clock:musicTrack(119,49,'19 - 19 - 18 - 18 15 14 - 16 - 13 - 12 -',[0,-1,-3,-5],[0,3,7],'triangle','clock'),
  crown:musicTrack(153,45,'12 16 19 23 24 23 19 16 14 17 21 24 26 24 21 17',[0,-3,2,-5],[0,4,7,11],'triangle','light'),
  beacon:musicTrack(140,36,'12 - 13 - 18 19 - 25 24 - 22 - 18 - 13 12',[0,1,-6,-5],[0,1,6],'sawtooth','heavy'),
  twins:musicTrack(133,50,'12 16 19 - 24 - 21 19 17 14 22 - 26 - 22 14',[0,4,-3,-5],[0,4,7],'triangle','duet'),
  heart:musicTrack(129,39,'12 - 12 13 18 - 17 - 24 - 18 13 15 - 12 -',[0,-1,2,-5],[0,3,6],'square','industrial'),
  monolith:musicTrack(87,35,'12 - - - 19 - 17 - 15 - - - 24 22 - 12',[0,0,-5,-2],[0,3,7],'sine','heavy'),
  dawn:musicTrack(120,51,'19 - 24 - 26 28 31 - 29 - 26 24 22 24 19 -',[0,5,-3,-5],[0,4,7,11],'sine','light'),
  prism:musicTrack(167,52,'12 19 24 28 26 24 19 22 17 21 24 29 31 29 24 21',[0,-2,-5,-7],[0,4,7],'triangle','drive'),
  sovereign:musicTrack(125,41,'12 - 13 16 19 - 22 20 19 - 16 - 25 24 19 -',[0,-1,-5,-6],[0,3,7],'triangle','industrial'),
  channel:musicTrack(143,55,'12 18 - 16 23 24 21 - 10 16 17 15 - 13 19 12',[0,6,5,-5],[0,4,7,10],'square','broken'),
  general:musicTrack(113,42,'12 - 12 15 19 - 20 19 17 - 15 - 14 15 12 -',[0,-3,-5,-2],[0,3,7],'triangle','march'),
  frontier:musicTrack(159,37,'12 12 18 - 13 19 25 19 24 18 13 12 20 19 13 12',[0,-1,-5,-6],[0,1,7],'sawtooth','industrial')
};
function TRACK(key){
  const [mode,id]=key.split(':');
  return BOSS_MUSIC[id]||MUSIC_TRACKS[mode]||MUSIC_TRACKS.solo;
}
const pitch=midi=>440*2**((midi-69)/12);
const GameMusic={
  gain:null,channel:null,key:'',step:0,next:0,enabled:true,volume:.30,paused:false,
  unlock(){
    Sfx.init();
    const audio=Sfx.ctx;
    if(!audio)return;
    if(!this.gain){
      this.gain=audio.createGain();this.gain.gain.value=0;this.gain.connect(audio.destination);
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  },
  select(){
    if(playMode==='menu')return ['extras','extraSetup','rushSetup'].some(id=>!document.getElementById(id)?.hidden)?'extras':'menu';
    if(state.battle)return {editor:'battlePrep',fight:'combat',result:'combatEnd'}[state.battle.phase];
    const boss=livingBosses()[0];
    if(boss)return 'boss:'+boss.kind;
    return state.extra?.id||MUSIC_TRACKS[playMode]&&playMode||'solo';
  },
  intensity(){
    if(state.battle){
      if(state.battle.phase==='result')return 0;
      const remaining=battleUnits().reduce((sum,unit)=>sum+unit.hp,0);
      const initial=Object.values(state.battle.initialHealth||{}).reduce((sum,hp)=>sum+hp,0);
      return initial&&remaining<initial*.35?3:state.battle.phase==='fight'?2:1;
    }
    const boss=livingBosses()[0];
    if(boss)return boss.state==='final'?4:boss.chasing?3:Math.min(3,boss.phase||1);
    if(state.extra?.id==='trial'&&state.time>=state.extra.duration*.9)return 3;
    if(state.extra?.id==='chaos'&&state.extra.modifier)return 3;
    if(playMode==='menu'||playMode==='sandbox')return 1;
    return Math.min(3,1+Math.floor(Math.max((state.threat||1)-1,(state.extra?.wave||1)/5)/3));
  },
  level(){
    if(this.gain)this.gain.gain.setTargetAtTime(this.enabled?visualPrefs.volume*this.volume*(this.paused?.19:1):0,Sfx.ctx.currentTime,.13);
  },
  transition(key,clock){
    if(this.channel){
      const previous=this.channel;
      previous.gain.cancelScheduledValues(clock);
      previous.gain.setTargetAtTime(0,clock,.13);
      setTimeout(()=>previous.disconnect(),850);
    }
    this.channel=Sfx.ctx.createGain();this.channel.gain.value=0;
    this.channel.connect(this.gain);this.channel.gain.setTargetAtTime(1,clock,.23);
    this.key=key;this.step=0;this.next=clock+.025;
  },
  update(){
    if(!this.gain||Sfx.ctx.state!=='running')return;
    const paused=Boolean(document.hidden||playMode!=='menu'&&(launchDialog||state.inventoryOpen||state.cardChoices||state.waiting||state.battle?.paused));
    if(paused!==this.paused){this.paused=paused;this.level();}
    const key=this.select(),clock=Sfx.ctx.currentTime;
    if(key!==this.key){this.transition(key,clock);this.level();}
    if(!this.enabled||document.hidden||key==='combatEnd'&&this.step>=16)return;
    const track=TRACK(key),intensity=this.intensity();
    if(this.next<clock-.18)this.next=clock+.02;
    while(this.next<clock+.085){
      this.playStep(track,this.next,intensity);
      this.next+=60/track.tempo/(intensity===4?2.12:2);
    }
  },
  playStep(track,when,intensity){
    const step=this.step++,beat=step%8,bar=Math.floor(step/8),chord=track.bass[Math.floor(bar/2)%track.bass.length];
    const note=track.lead[step%track.lead.length];
    const slow=track.kit==='soft',phrase=Math.floor(step/16)%4;
    const lift=phrase===2&&beat>=4?12:0;
    if(note!==null)this.voice(track.root+note+lift,when,slow?.4:.16,track.wave,.10,slow?1100:2200);
    if(beat===0||!slow&&beat===4||intensity>=3&&beat===6)this.voice(track.root+chord-12,when,slow?.85:.26,'triangle',.21,650);
    if(beat===0)for(const offset of track.chord)this.voice(track.root+chord+offset+12,when,1.2,'sine',.028,1150);
    if(!intensity)return;
    if(beat===0||track.kit==='heavy'&&beat===5||intensity>=3&&beat===4)this.kick(when,track.kit==='heavy'?.24:.15);
    if(!slow&&(beat%2===1||intensity>=3&&beat%2===0))this.tick(when,track.kit==='clock'?1900:track.kit==='industrial'?1200:3400,beat===3?.065:.035);
    if(['duet','march'].includes(track.kit)&&beat%2===1)this.voice(track.root+chord+track.chord[beat%track.chord.length]+(track.kit==='duet'?24:0),when,.22,'sine',.09,1800);
    if(intensity>=2&&note!==null&&beat%2===1)this.voice(track.root+note+12,when,.12,'triangle',.052,2450);
    if(intensity===4&&beat===6)this.voice(track.root+6,when,.34,'sawtooth',.15,720);
  },
  voice(midi,time,duration,wave,level,cutoff){
    const audio=Sfx.ctx,osc=audio.createOscillator(),filter=audio.createBiquadFilter(),envelope=audio.createGain();
    osc.type=wave;osc.frequency.value=pitch(midi);
    filter.type='lowpass';filter.frequency.value=cutoff;
    envelope.gain.setValueAtTime(.0001,time);envelope.gain.exponentialRampToValueAtTime(level,time+.018);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+duration);
    osc.connect(filter);filter.connect(envelope);envelope.connect(this.channel);
    osc.start(time);osc.stop(time+duration+.02);
  },
  kick(time,level){
    const audio=Sfx.ctx,osc=audio.createOscillator(),envelope=audio.createGain();
    osc.frequency.setValueAtTime(135,time);osc.frequency.exponentialRampToValueAtTime(39,time+.12);
    envelope.gain.setValueAtTime(level,time);envelope.gain.exponentialRampToValueAtTime(.0001,time+.14);
    osc.connect(envelope);envelope.connect(this.channel);osc.start(time);osc.stop(time+.15);
  },
  tick(time,frequency,level){
    const audio=Sfx.ctx,osc=audio.createOscillator(),envelope=audio.createGain();
    osc.type='triangle';osc.frequency.setValueAtTime(frequency,time);
    osc.frequency.exponentialRampToValueAtTime(frequency*.56,time+.04);
    envelope.gain.setValueAtTime(level,time);envelope.gain.exponentialRampToValueAtTime(.0001,time+.055);
    osc.connect(envelope);envelope.connect(this.channel);osc.start(time);osc.stop(time+.06);
  },
  setVolume(value){this.volume=clamp(value,0,1);this.level();},
  setEnabled(value){this.enabled=Boolean(value);this.level();}
};
