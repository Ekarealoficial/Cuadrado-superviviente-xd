'use strict';

function musicScene({mode, menu, battle, bosses=[], over=false, won=false, pressure=1, group=1, wave=0}){
  if(mode==='menu')return {id:menu,section:'full'};
  if(over)return {id:battle==='result'?'results':won?'victory':'defeat',section:'full'};
  const boss=mode==='battle'?null:
    bosses.find(entry=>entry.kind==='frontier'&&entry.chasing&&MUSIC_MANIFEST['boss:frontier'])||
    bosses.find(entry=>MUSIC_MANIFEST['boss:'+entry.kind]);
  if(boss){
    let section=boss.phase>=4?'final':boss.phase===3?'climax':boss.phase===2?'variation':'theme';
    if(boss.kind==='twins'){
      const active=boss.parts?.filter(part=>part.hp>0&&!part._dying);
      if(active?.length===1)section=active[0].index===0?'positive':'negative';
    }
    if(boss.kind==='frontier'&&boss.chasing)section='chase';
    if(boss.state==='final')section='death';
    return {id:'boss:'+boss.kind,section};
  }
  const id=mode==='battle'?(battle==='editor'?'battlePrep':'combat'):mode;
  const energy=Math.min(4,Math.max(1,1+Math.floor((pressure-1)/3),1+Math.floor(wave/7),group));
  const phases=MUSIC_MANIFEST[id]?.tracks;
  const section=phases?.theme?energy>=4?'extreme':energy>=2?'intense':'theme':'full';
  return {id,section};
}

const GameMusic={
  player:null,enabled:true,volume:.30,scene:null,preview:false,paused:false,
  unlock(){
    Sfx.init();
    const context=Sfx.ctx;
    if(!context)return;
    if(context.state==='suspended')context.resume().catch(()=>{});
    this.player ||= new MusicPlayer(context);
    this.level();
  },
  select(){
    return musicScene({
      mode:playMode,menu:['extras','extraSetup','rushSetup','ost'].some(id=>document.getElementById(id)?.hidden===false)?'extras':'menu',
      battle:state.battle?.phase,bosses:livingBosses(),over:state.over||state.battle?.phase==='result',
      won:state.extra?.won,pressure:Math.max(state.threat||1,state.extra?.modifier?6:1),group:state.groupSize||1,wave:state.extra?.wave||0
    });
  },
  level(){
    if(this.player)this.player.volume(this.enabled&&!document.hidden?visualPrefs.volume*this.volume*(this.paused?.25:1):0);
  },
  update(){
    if(!this.player)return;
    this.player.tick();
    const paused=!this.preview&&playMode!=='menu'&&Boolean(launchDialog||state.inventoryOpen||state.cardChoices||state.waiting||state.battle?.paused);
    const hidden=Boolean(document.hidden);
    if(paused!==this.paused||hidden!==this.hidden){this.paused=paused;this.hidden=hidden;this.level();}
    if(performance.now()<(this.retryAt||0)||this.preview||!this.enabled||hidden||this.player.context.state!=='running')return;
    const scene=this.select();
    const song=MUSIC_MANIFEST[scene.id];
    if(!song||scene.id===this.scene?.id&&scene.section===this.scene.section)return;
    const track=song.tracks[scene.section]||song.tracks.full;
    const urgent=['chase','death'].includes(scene.section);
    const sameSong=scene.id===this.scene?.id;
    const previous=this.scene;
    this.scene=scene;
    this.player.play(track,{
      loop:!['victory','defeat'].includes(scene.id)&&scene.section!=='death',
      align:sameSong&&!urgent,
      preserve:sameSong&&!scene.id.startsWith('boss:')
    }).then(started=>{
      if(started&&scene===this.scene&&scene.id.startsWith('boss:')){
        const next=scene.id==='boss:frontier'&&scene.section==='theme'?'chase':
          {theme:'variation',variation:'climax',climax:'final',final:'death'}[scene.section];
        this.player.preload(song.tracks[next]);
      }
    }).catch(error=>{
      if(scene===this.scene&&error.name!=='AbortError'){
        this.scene=previous;
        this.retryAt=performance.now()+2000;
        console.warn('No se pudo cargar la pista musical:',track.file);
      }
    });
  },
  stopPreview(){
    this.player?.stop();
    this.preview=false;this.scene=null;this.level();
  },
  setVolume(value){this.volume=clamp(value,0,1);this.level();},
  setEnabled(value){
    this.enabled=Boolean(value);this.level();
    if(!this.enabled){this.player?.stop();this.scene=null;}
  }
};
