const assert=require('node:assert/strict');
const {readFileSync,statSync}=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');

function music(...files){
  const world=vm.createContext({});
  for(const file of files)vm.runInContext(readFileSync(file,'utf8'),world,{filename:file});
  return expression=>vm.runInContext(expression,world);
}

test('La partitura valida las notas y comparte la armonía y el reloj de muestras',()=>{
  const run=music('tools/music/compositions.js','tools/music/instruments.js','tools/music/score.js');
  const result=run(`(() => {
    const tracks=[...Object.entries(MUSIC_TRACKS),...Object.entries(BOSS_MUSIC)];
    const motifs=new Set(tracks.map(([,t])=>t.motif.join())).size;
    const progressions=new Set(tracks.map(([id])=>HARMONY[id].join())).size;
    let eligible=0,notes=0;
    for(const [id,track] of tracks)for(const phase of [...PHASES,'final','death','chase','positive','negative']){
      let cursor=0;
      for(let bar=0;bar<12;bar++){
        const music=planMusic(id,track,phase,bar,3);
        if(!Number.isInteger(music.span)||music.span!==Math.round(RATE*60/music.bpm*music.beats))throw Error(id);
        const chord=music.chord.map(pitchClass);
        for(const event of music.events){
          if(event.duration<=0||event.sample+event.duration>music.span||
            !Number.isFinite(440*2**((event.note-69)/12)))throw Error(id);
          if(['sub','reese'].includes(event.name)&&!chord.includes(pitchClass(event.note)))throw Error('Bajo fuera del acorde: '+id);
          notes++;
        }
        cursor+=music.span;
      }
      if(cursor>RATE)eligible++;
    }
    return {tracks:tracks.length,motifs,progressions,eligible,notes};
  })()`);
  assert.equal(result.tracks,33);assert.equal(result.motifs,33);
  assert.ok(result.progressions>=25);assert.equal(result.eligible,330);assert.ok(result.notes>90000);
});

test('La arena solicita el archivo adecuado para persecución, gemelos y dificultad',()=>{
  const run=music('src/music-manifest.js','src/music.js');
  assert.equal(run("musicScene({mode:'solo',pressure:18}).section"),'extreme');
  assert.equal(run("musicScene({mode:'rush',group:3}).section"),'intense');
  assert.equal(run("musicScene({mode:'rush',group:3,bosses:[{kind:'boss'},{kind:'dawn'}]}).id"),'boss:boss');
  assert.equal(run("musicScene({mode:'solo',bosses:[{kind:'frontier',phase:2,chasing:true}]}).section"),'chase');
  assert.equal(run("musicScene({mode:'solo',bosses:[{kind:'twins',parts:[{index:0,hp:3},{index:1,hp:0}]}]}).section"),'positive');
  assert.equal(run("musicScene({mode:'solo',bosses:[{kind:'twins',parts:[{index:1,hp:3},{index:0,hp:0}]}]}).section"),'negative');
  assert.equal(run("musicScene({mode:'solo',bosses:[{kind:'general',state:'final'}]}).section"),'death');
  assert.equal(run("musicScene({mode:'duel',over:true,won:true}).id"),'victory');
  assert.equal(run("musicScene({mode:'solo',over:true}).id"),'defeat');
});

test('Todas las mezclas están en disco y las variantes de amenaza comparten compases exactos',()=>{
  const run=music('src/music-manifest.js');
  const catalog=JSON.parse(run('JSON.stringify(MUSIC_MANIFEST)'));
  assert.equal(Object.keys(catalog).length,33);
  const tracks=Object.values(catalog).flatMap(song=>Object.values(song.tracks));
  assert.equal(tracks.length,131);
  for(const track of tracks){
    assert.match(track.file,/\.mp3$/);
    assert.ok(statSync('assets/music/'+track.file).size>4096,track.file);
    assert.equal(track.rate,44100);
    assert.equal(track.barSamples[0],0);
    assert.ok(track.barSamples.every((sample,i,a)=>Number.isInteger(sample)&&sample<track.frames&&(i===0||sample>a[i-1])));
  }
  for(const {tracks} of Object.values(catalog).filter(entry=>entry.tracks.intense)){
    for(const version of [tracks.intense,tracks.extreme]){
      assert.equal(version.frames,tracks.theme.frames);
      assert.deepEqual(version.barSamples,tracks.theme.barSamples);
    }
  }
});

test('La transición alinea el compás siguiente incluso al cruzar el bucle',()=>{
  const run=music('src/music-player.js');
  assert.equal(run('nextMusicBar([0,2,4,6],3.5,.1,8)'),4);
  assert.equal(run('nextMusicBar([0,2,4,6],7.5,.1,8)'),8);
  assert.equal(run('nextMusicBar([0,2,4,6],7.96,.1,8)'),10);
  assert.equal(run("new MusicPlayer({createGain:()=>({connect(){},gain:{}}),createAnalyser:()=>({connect(){}})}).playing.size"),0);
});

test('El reproductor mantiene la posición al cambiar intensidad y libera las fuentes antiguas',async()=>{
  const run=music('src/music-player.js');
  run(`const parameter=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},cancelAndHoldAtTime(){}});
    const sources=[];
    const ctx={currentTime:0,destination:{},createAnalyser:()=>({connect(){}}),
      createGain:()=>({gain:parameter(),connect(){},disconnect(){}}),
      createBufferSource(){
        const source={connect(){},disconnect(){},start(at,offset){this.from=[at,offset];},stop(at){this.until=at;}};
        sources.push(source);return source;
      }};
    const player=new MusicPlayer(ctx);
    player.load=async()=>({duration:8});
    const track=file=>({file,rate:44100,barSamples:[0,88200,176400,264600]});
  `);
  await run("player.play(track('base'))");
  run('ctx.currentTime=3.1;');
  await run("player.play(track('intense'),{align:true,preserve:true})");
  assert.equal(run("player.active.track.file"),'base');
  assert.equal(run("player.queued.offset"),4);
  run('ctx.currentTime=player.queued.at-.04;player.tick();');
  assert.equal(run("player.active.track.file"),'intense');
  assert.equal(run('sources[1].from[1]'),4);
  assert.ok(run('sources[0].until>sources[1].from[0]'));
  run('sources[0].onended();ctx.currentTime=5;player.pause();');
  assert.equal(run('player.playing.size'),1);
  assert.ok(run('player.saved.offset>4.8'));
  run('player.resume();player.stop();for(const source of sources.slice(1))source.onended();');
  assert.equal(run('player.playing.size'),0);
  assert.equal(run('player.duration()'),0);
});
