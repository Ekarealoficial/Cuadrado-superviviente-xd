'use strict';

function musicScene({mode, menu, battle, bosses=[], over=false, won=false, pressure=1, group=1, wave=0}){
  if(mode==='menu')return {id:menu,energy:1};
  if(over)return {id:battle==='result'?'results':won?'victory':'defeat',energy:1};
  const boss=mode==='battle'?null:bosses.find(entry=>BOSS_MUSIC[entry.kind]);
  const energy=Math.min(4,Math.max(1,1+Math.floor((pressure-1)/3),1+Math.floor(wave/7),group,(boss?.phase||1)));
  if(boss){
    let section=boss.phase>=3?'climax':boss.phase===2?'variation':'theme';
    let variant='';
    if(boss.kind==='twins'){
      const active=boss.parts?.filter(part=>part.hp>0&&!part._dying);
      if(active?.length===1){
        variant=active[0].index===0?'positive':'negative';
        section=variant;
      }
    }
    if(boss.kind==='heart')variant='modules:'+(boss.parts?.filter(part=>part.hp>0).length??4);
    if(boss.kind==='frontier'&&boss.chasing)section='chase';
    if(boss.state==='final')section='death';
    return {id:'boss:'+boss.kind,section,energy,variant};
  }
  return {id:mode==='battle'?(battle==='editor'?'battlePrep':'combat'):mode,energy};
}

function TRACK(key){
  return key.startsWith('boss:')||key.startsWith('death:')?BOSS_MUSIC[key.split(':')[1]]:MUSIC_TRACKS[key];
}

const GameMusic={
  rack:null,sequencer:null,enabled:true,volume:.30,scene:null,preview:false,paused:false,
  unlock(){
    Sfx.init();
    const context=Sfx.ctx;
    if(!context)return;
    if(context.state==='suspended')context.resume().catch(()=>{});
    if(this.rack)return;
    this.rack=new MusicRack(context);
    this.sequencer=new MusicSequencer(this.rack);
    this.timer=setInterval(()=>{
      if(!document.hidden&&this.enabled)this.sequencer.tick();
    },45);
    this.level();
    // Warm the cache in idle slices so entering a boss rarely compiles a sample during a frame.
    const instruments=Object.keys(MUSIC_RACK);
    const warm=deadline=>{
      if(!this.enabled)return;
      do {this.rack.sample(instruments.shift());}
      while(instruments.length&&deadline.timeRemaining()>14);
      if(instruments.length)requestIdleCallback(warm);
    };
    if(typeof requestIdleCallback==='function')requestIdleCallback(warm);
  },
  select(){
    return musicScene({
      mode:playMode,menu:['extras','extraSetup','rushSetup','ost'].some(id=>document.getElementById(id)?.hidden===false)?'extras':'menu',
      battle:state.battle?.phase,bosses:livingBosses(),over:state.over||state.battle?.phase==='result',
      won:state.extra?.won,pressure:Math.max(state.threat||1,state.extra?.modifier?6:1),group:state.groupSize||1,wave:state.extra?.wave||0
    });
  },
  level(){
    if(this.rack)this.rack.volume(this.enabled&&!document.hidden?visualPrefs.volume*this.volume*(this.paused?.25:1):0);
  },
  update(){
    if(!this.sequencer)return;
    const paused=!this.preview&&playMode!=='menu'&&Boolean(launchDialog||state.inventoryOpen||state.cardChoices||state.waiting||state.battle?.paused);
    const hidden=Boolean(document.hidden);
    if(paused!==this.paused||hidden!==this.hidden){this.paused=paused;this.hidden=hidden;this.level();}
    if(this.preview||!this.enabled||hidden)return;
    const scene=this.select(),tag=TRACK(scene.id);
    if(!tag)return;
    if(scene.id!==this.scene?.id){
      this.scene=scene;
      this.sequencer.start(tag,scene.section||'intro',{energy:scene.energy,
        variant:scene.variant,repeat:!['victory','defeat'].includes(scene.id)});
    }else if(scene.section!==this.scene.section||scene.variant!==this.scene.variant||scene.energy!==this.scene.energy){
      const urgent=['chase','death'].includes(scene.section)&&this.scene.section!==scene.section;
      if(scene.section!==this.scene.section||scene.variant!==this.scene.variant){
        this.sequencer.change(scene.section,scene.energy,scene.variant,urgent);
      }else this.sequencer.energy=scene.energy;
      this.scene=scene;
    }
  },
  stopPreview(){
    this.sequencer?.stop();
    this.preview=false;this.scene=null;this.level();
  },
  setVolume(value){this.volume=clamp(value,0,1);this.level();},
  setEnabled(value){
    this.enabled=Boolean(value);this.level();
    if(!this.enabled&&!this.preview){this.sequencer?.stop();this.scene=null;}
  }
};
