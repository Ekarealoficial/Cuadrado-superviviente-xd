'use strict';
// Original procedural soundtrack. It begins after the first input unlocks Web Audio.
const MUSIC_TRACKS={
  menu:{tempo:108,scale:[0,3,5,7,10],root:196,wave:'triangle'},extras:{tempo:116,scale:[0,2,5,9,11],root:174,wave:'sine'},
  solo:{tempo:132,scale:[0,2,3,7,9],root:110,wave:'sawtooth'},online:{tempo:142,scale:[0,2,5,7,10],root:123,wave:'square'},
  sandbox:{tempo:82,scale:[0,3,5,10],root:147,wave:'sine'},rush:{tempo:158,scale:[0,1,5,7,8],root:98,wave:'sawtooth'},
  siege:{tempo:126,scale:[0,2,5,7,9],root:104,wave:'triangle'},trial:{tempo:158,scale:[0,2,4,7,9],root:123,wave:'square'},
  chaos:{tempo:132,scale:[0,1,5,6,10],root:116,wave:'sawtooth'},daily:{tempo:118,scale:[0,2,5,7,11],root:146,wave:'triangle'},
  duel:{tempo:145,scale:[0,1,3,7,8],root:92,wave:'sawtooth'},pursuit:{tempo:174,scale:[0,2,3,7,10],root:104,wave:'square'},combat:{tempo:138,scale:[0,2,5,7,10],root:98,wave:'triangle'}
};
const BOSS_MUSIC=Object.fromEntries(Object.keys(BOSS_NAMES).map((id,i)=>[id,{tempo:124+(i*17)%51,scale:[[0,2,4,7,9],[0,1,5,7,8],[0,3,5,8,10],[0,2,3,7,11]][i%4],root:82+(i*13)%57,wave:['triangle','square','sawtooth','sine'][i%4]}]));
const GameMusic={gain:null,key:'',step:0,next:0,phase:1,last:0,enabled:true,volume:.3,paused:false,
  unlock(){
    Sfx.init();if(!Sfx.ctx||this.gain)return;
    this.gain=Sfx.ctx.createGain();this.gain.gain.value=0;this.gain.connect(Sfx.ctx.destination);
    if(Sfx.ctx.state==='suspended')Sfx.ctx.resume();
  },
  select(){
    if(playMode==='menu')return document.getElementById('extras')?.hidden?'menu':'extras';
    const bosses=livingBosses();if(bosses.length){const b=bosses[0];return b.state==='final'?'death:'+b.kind:'boss:'+b.kind+':'+(b.phase||1);}
    return state.extra?.id||({online:'online',sandbox:'sandbox'}[playMode]||'solo');
  },
  update(now){
    const key=this.select(),phase=state.bossActive?Math.max(1,...livingBosses().map(b=>b.phase||1)):1;
    const paused=Boolean(launchDialog&&playMode!=='menu');if(paused!==this.paused){this.paused=paused;if(this.gain)this.gain.gain.setTargetAtTime(this.enabled&&!paused?this.volume:0,Sfx.ctx.currentTime,.16);}
    if(key!==this.key||phase!==this.phase){this.key=key;this.phase=phase;this.step=0;this.next=0;if(this.gain){const t=Sfx.ctx.currentTime;this.gain.gain.cancelScheduledValues(t);this.gain.gain.setTargetAtTime(this.enabled?this.volume:0,t,.28);}}
    if(!this.gain||!this.enabled||this.paused||Sfx.ctx.state!=='running')return;
    const track=TRACK(key),clock=Sfx.ctx.currentTime;if(clock<this.next)return;
    const beat=60/track.tempo,bar=this.step%16,index=(bar*3+Math.floor(bar/4)+seedForTrack(key))%track.scale.length;
    const note=track.root*2**(track.scale[index]/12),t=Math.max(clock+.012,this.next);
    this.note(note,t,.11);if(bar%2===0)this.note(track.root/2,t,.19);
    if(bar%4===0)this.drum(t,track.root);
    if(phase>1&&bar%2===1)this.note(note*2,t,.075);
    this.step++;this.next=t+beat/2;
  },
  note(freq,t,duration){
    const c=Sfx.ctx,o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type=(TRACK(this.key).wave);o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*.995,t+duration);
    f.type='lowpass';f.frequency.value=2600;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.25,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(f);f.connect(g);g.connect(this.gain);o.start(t);o.stop(t+duration+.02);
  },
  drum(t,root){const c=Sfx.ctx,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(root,t);o.frequency.exponentialRampToValueAtTime(38,t+.12);g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.0001,t+.13);o.connect(g);g.connect(this.gain);o.start(t);o.stop(t+.14);},
  setVolume(value){this.volume=Math.max(0,Math.min(1,value));this.enabled=this.volume>0;if(this.gain)this.gain.gain.setTargetAtTime(this.enabled&&!this.paused?this.volume:0,Sfx.ctx.currentTime,.12);}
};
function seedForTrack(k){let n=0;for(const c of k)n=(n*31+c.charCodeAt(0))|0;return Math.abs(n);}
function TRACK(key){const id=key.split(':')[1];return BOSS_MUSIC[id]||MUSIC_TRACKS[key.split(':')[0]]||MUSIC_TRACKS.solo;}
