'use strict';

function initializeOST(){
  const el=id=>document.getElementById(id);
  const canvas=el('ostVisualizer'),ctx=canvas.getContext('2d');
  const songs=el('ostSong'),sections=el('ostSection'),categories=el('ostCategory');
  const status=el('ostStatus'),repeat=el('ostRepeat'),volume=el('ostVolume'),progress=el('ostProgress');
  const groups={bosses:[],modes:[],menus:[],results:[]};
  const sectionNames={full:'Tema completo',theme:'Fase inicial',variation:'Segunda fase',climax:'Fase avanzada',
    final:'Fase final',death:'Secuencia de muerte',chase:'Persecución',positive:'Positivo sobrevive',
    negative:'Negativo sobrevive',intense:'Amenaza alta',extreme:'Amenaza extrema'};
  for(const id of Object.keys(MUSIC_MANIFEST)){
    const category=id.startsWith('boss:')?'bosses':['menu','extras'].includes(id)?'menus':
      ['victory','defeat','results'].includes(id)?'results':'modes';
    groups[category].push(id);
  }
  let animation=0,serial=0,paused=false;
  const selection=()=>MUSIC_MANIFEST[songs.value];
  function showTracks(){
    songs.replaceChildren(...groups[categories.value].map(id=>new Option(MUSIC_MANIFEST[id].title,id)));
    showSections();
  }
  function showSections(){
    const song=selection();
    sections.replaceChildren(...Object.keys(song?.tracks||{}).map(id=>new Option(id==='theme'&&!songs.value.startsWith('boss:')?'Amenaza normal':sectionNames[id],id)));
    status.textContent=song?.genre||'Sin temas disponibles';
  }
  async function play(){
    if(!GameMusic.enabled){status.textContent='Activa la música en Audio y efectos.';return;}
    const song=selection(),track=song?.tracks[sections.value];
    if(!track)return;
    ensureAudio();
    const player=GameMusic.player;
    if(!player){status.textContent='El navegador no pudo iniciar el audio.';return;}
    if(!GameMusic.preview)player.stop();
    GameMusic.preview=true;
    paused=false;
    el('ostPause').textContent='Pausar';
    const request=++serial;
    status.textContent='Cargando · '+song.title;
    try{
      if(await player.play(track,{loop:repeat.checked})&&request===serial)status.textContent='Reproduciendo · '+song.title;
    }catch(error){
      if(request===serial&&error.name!=='AbortError')status.textContent='No se pudo cargar el tema.';
    }
  }
  function pause(){
    const player=GameMusic.player;
    if(!GameMusic.preview||!player?.duration())return;
    paused=!paused;
    if(paused)player.pause();else player.resume();
    status.textContent=paused?'En pausa':'Reproduciendo · '+selection().title;
    el('ostPause').textContent=paused?'Reanudar':'Pausar';
  }
  function adjacent(direction){
    const options=groups[categories.value];
    if(!options.length)return;
    songs.selectedIndex=(songs.selectedIndex+direction+options.length)%options.length;
    onTrackChange();
  }
  function onTrackChange(){
    showSections();
    if(GameMusic.preview)play();
  }
  songs.onchange=onTrackChange;
  categories.onchange=()=>{showTracks();if(GameMusic.preview)play();};
  sections.onchange=()=>{if(GameMusic.preview)play();};
  repeat.onchange=()=>{if(GameMusic.preview)GameMusic.player.repeat(repeat.checked);};
  progress.onchange=()=>{if(GameMusic.preview)GameMusic.player.seek(Number(progress.value));};
  volume.oninput=()=>{
    visualPrefs.music=Number(volume.value)/100;
    GameMusic.setVolume(visualPrefs.music);
    writeLocal('preferences',visualPrefs);
  };
  el('ostPlay').onclick=()=>paused?pause():play();
  el('ostPause').onclick=pause;
  el('ostRestart').onclick=play;
  el('ostPrev').onclick=()=>adjacent(-1);
  el('ostNext').onclick=()=>adjacent(1);
  const timeText=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
  function draw(){
    const width=canvas.width,height=canvas.height;
    const player=GameMusic.preview?GameMusic.player:null;
    if(player&&!paused)player.analyser.getByteFrequencyData(player.bins);
    ctx.clearRect(0,0,width,height);
    for(let i=0;i<42;i++){
      const raw=!paused?player?.bins[i+1]||0:0;
      const h=Math.max(2,raw/255*(height-9)),x=width*i/42;
      ctx.fillStyle=i%5===0?'#e8aeff':i%2===0?'#5aebf5':'#9b91fc';
      ctx.fillRect(x,height-h,width/42-2,h);
    }
    const duration=player?.duration()||0,offset=player?.offset()||0;
    progress.disabled=!duration;
    progress.max=duration||1;
    if(document.activeElement!==progress)progress.value=Math.min(offset,duration);
    const time=timeText(offset)+' / '+timeText(duration);
    if(el('ostTime').textContent!==time)el('ostTime').textContent=time;
    animation=requestAnimationFrame(draw);
  }
  return {
    open(){
      volume.value=Math.round(100*GameMusic.volume);
      categories.value='menus';showTracks();
      if(!animation)draw();
      el('ostPlay').focus();
    },
    close(){
      serial++;
      cancelAnimationFrame(animation);animation=0;paused=false;
      if(GameMusic.preview)GameMusic.stopPreview();
      el('ostPause').textContent='Pausar';
    }
  };
}
