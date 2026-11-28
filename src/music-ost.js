'use strict';

function initializeOST() {
  const el=id=>document.getElementById(id);
  const canvas=el('ostVisualizer'), ctx=canvas.getContext('2d');
  const songs=el('ostSong'), sections=el('ostSection'), categories=el('ostCategory');
  const status=el('ostStatus'), repeat=el('ostRepeat'), volume=el('ostVolume');
  const groups={
    bosses:Object.entries(BOSS_MUSIC).map(([id, song])=>['boss:'+id,song]),
    modes:Object.entries(MUSIC_TRACKS).filter(([id])=>!['menu','extras','victory','defeat','results'].includes(id)),
    menus:['menu','extras'].map(id=>[id,MUSIC_TRACKS[id]]),
    results:['victory','defeat','results'].map(id=>[id,MUSIC_TRACKS[id]])
  };
  let selected='menu', section='full', virtualPause=false, animation=0;
  const current=()=>GameMusic.sequencer;
  function showTracks(){
    songs.replaceChildren(...groups[categories.value].map(([id,track])=>new Option(track.title,id)));
    selected=songs.value;showSections();
  }
  function showSections(){
    selected=songs.value;
    const options=[new Option('Tema completo','full'),...MUSIC_SECTIONS.map(id=>new Option(MUSIC_SECTION_NAMES[id],id))];
    if(selected.startsWith('boss:'))options.push(new Option(MUSIC_SECTION_NAMES.death,'death'));
    if(selected==='boss:frontier')options.push(new Option(MUSIC_SECTION_NAMES.chase,'chase'));
    if(selected==='boss:twins')for(const id of ['positive','negative'])options.push(new Option(MUSIC_SECTION_NAMES[id],id));
    sections.replaceChildren(...options);
    section=sections.value;
    status.textContent=TRACK(selected).genre;
  }
  function play(){
    if(!GameMusic.enabled){
      status.textContent='Activa la música en Audio y efectos para escuchar el tema.';
      return;
    }
    ensureAudio();
    GameMusic.preview=true;
    if(!current()) {status.textContent='El navegador no pudo iniciar Web Audio.';return;}
    virtualPause=false;el('ostPause').textContent='Pausar';
    current().start(TRACK(selected),section==='full'?'intro':section,{
      repeat:repeat.checked,previewSection:section!=='full',
      energy:['chase','death','climax','positive','negative'].includes(section)?4:2,
      variant:section==='positive'||section==='negative'?section:''
    });
    status.textContent='Reproduciendo · '+TRACK(selected).title;
  }
  function pause(){
    if(!GameMusic.preview||!current()?.track)return;
    virtualPause=!virtualPause;
    current().setPaused(virtualPause);
    status.textContent=virtualPause?'En pausa':'Reproduciendo · '+TRACK(selected).title;
    el('ostPause').textContent=virtualPause?'Reanudar':'Pausar';
  }
  function onTrackChange(){
    showSections();
    if(GameMusic.preview)play();
  }
  songs.onchange=onTrackChange;
  categories.onchange=()=>{showTracks();if(GameMusic.preview)play();};
  sections.onchange=()=>{section=sections.value;if(GameMusic.preview)play();};
  repeat.onchange=()=>{if(GameMusic.preview&&current())current().repeat=repeat.checked;};
  volume.oninput=()=>{
    visualPrefs.music=Number(volume.value)/100;
    GameMusic.setVolume(visualPrefs.music);
    writeLocal('preferences',visualPrefs);
  };
  el('ostPlay').onclick=()=>virtualPause&&GameMusic.preview?pause():play();
  el('ostPause').onclick=pause;
  el('ostRestart').onclick=play;
  function draw(){
    const width=canvas.width,height=canvas.height;
    ctx.clearRect(0,0,width,height);
    if(GameMusic.rack&&GameMusic.preview&&!virtualPause)GameMusic.rack.analyser.getByteFrequencyData(GameMusic.rack.bins);
    for(let i=0;i<42;i++){
      const raw=GameMusic.preview&&!virtualPause?GameMusic.rack?.bins[i+1]||0:0;
      const h=Math.max(2,raw/255*(height-9)),x=width*i/42;
      ctx.fillStyle=i%5===0?'#e8aeff':i%2===0?'#5aebf5':'#9b91fc';
      ctx.fillRect(x,height-h,width/42-2,h);
    }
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
      cancelAnimationFrame(animation);animation=0;
      if(GameMusic.preview)GameMusic.stopPreview();
      el('ostPause').textContent='Pausar';
    }
  };
}
