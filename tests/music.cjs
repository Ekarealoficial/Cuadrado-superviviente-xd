const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');

function music(){
  const world=vm.createContext({});
  for(const id of ['compositions','instruments','sequencer','']) {
    const path='src/music'+(id?'-'+id:'')+'.js';
    vm.runInContext(readFileSync(path,'utf8'),world,{filename:path});
  }
  return expression=>vm.runInContext(expression,world);
}

test('Las 33 composiciones tienen material propio y cinco secciones tocables',()=>{
  const run=music();
  const result=run(`(() => {
    const tracks=[...Object.values(MUSIC_TRACKS),...Object.values(BOSS_MUSIC)];
    return {
      count:tracks.length, motifs:new Set(tracks.map(t=>t.motif.join())).size,
      counters:new Set(tracks.map(t=>t.counter.join())).size,
      different:tracks.every(track=>MUSIC_SECTIONS.every(section=>{
        const score=musicBar(track,section,4,3);
        return score.notes.length>6&&score.notes.every(e=>e.at>=0&&e.at+e.duration<=score.duration+1e-6&&e.name in MUSIC_RACK);
      })),
      arrangements:tracks.every(track=>new Set(MUSIC_SECTIONS.map(section=>JSON.stringify(musicBar(track,section,4,3)))).size===5)
    };
  })()`);
  assert.equal(result.count,33);assert.equal(result.motifs,33);assert.equal(result.counters,33);
  assert.equal(result.different,true);assert.equal(result.arrangements,true);
});

test('Jefes simultáneos y amenaza eligen un tema, con variantes de fase y componentes',()=>{
  const run=music();
  assert.equal(run("musicScene({mode:'solo',pressure:18}).energy"),4);
  assert.equal(run("musicScene({mode:'rush',group:3,bosses:[{kind:'boss'},{kind:'dawn'}]}).id"),'boss:boss');
  assert.equal(run("musicScene({mode:'rush',group:3,bosses:[{kind:'boss'},{kind:'dawn'}]}).energy"),3);
  assert.equal(run("musicScene({mode:'solo',bosses:[{kind:'frontier',phase:2,chasing:true}]}).section"),'chase');
  assert.equal(run("musicScene({mode:'solo',bosses:[{kind:'twins',parts:[{index:0,hp:3},{index:1,hp:0}]}]}).section"),'positive');
  assert.equal(run("musicScene({mode:'solo',bosses:[{kind:'twins',parts:[{index:1,hp:3},{index:0,hp:0}]}]}).section"),'negative');
  assert.equal(run("musicScene({mode:'solo',bosses:[{kind:'heart',parts:[{hp:0},{hp:15}]}]}).variant"),'modules:1');
  assert.equal(run("musicScene({mode:'solo',bosses:[{kind:'general',state:'final'}]}).section"),'death');
  assert.equal(run("musicScene({mode:'duel',over:true,won:true}).id"),'victory');
  assert.equal(run("musicScene({mode:'solo',over:true}).id"),'defeat');
});

test('El reloj de audio conserva los compases y alinea cambios de fase y persecución',()=>{
  const run=music();
  run(`const times=[], stops=[], ctx={currentTime:0,state:'running'};
    const rack={context:ctx,stop:(...a)=>stops.push(a),tempo:(...a)=>times.push(a),trigger(){}};
    const s=new MusicSequencer(rack);
    s.start(BOSS_MUSIC.clock,'theme');
  `);
  assert.ok(Math.abs(run('s.next')-(.10+7*60/148))<1e-8);
  run("ctx.currentTime=1;s.change('variation',3);s.tick()");
  assert.equal(run('s.section'),'theme');
  run('ctx.currentTime=s.next-.08;s.tick()');
  assert.equal(run('s.section'),'variation');
  assert.equal(run('times.length'),2);
  run(`s.start(BOSS_MUSIC.frontier,'theme');ctx.currentTime+=.3;
    s.change('chase',4,'',true);const chaseAt=s.next;
    ctx.currentTime=chaseAt-.06;s.tick();
  `);
  assert.ok(run('s.tempo>=184'));
  assert.ok(run('stops.some(x=>x[0]===chaseAt)'));
  assert.equal(run('s.section'),'chase');
  run('s.setPaused(true);const saved=s.next;ctx.currentTime+=5;s.tick();');
  assert.equal(run('s.next'),run('saved'));
  run('s.setPaused(false);');
  assert.ok(run('s.next>=saved+5'));
});

test('Las 18 muestras PCM son reutilizables, audibles y acotadas',()=>{
  const run=music();
  const sampleMetrics=run(`Object.keys(MUSIC_RACK).map(name=>{
    const context={sampleRate:24000,createBuffer(channels,length){
      const pcm=Array.from({length:channels},()=>new Float32Array(length));
      return {getChannelData:i=>pcm[i]};
    }};
    const {buffer}=buildMusicSample(context,name);
    let positive=0,peak=0;
    for(const x of buffer.getChannelData(0)){
      if(!Number.isFinite(x))return {name,peak:Infinity,positive:0};
      peak=Math.max(Math.abs(x),peak);positive+=x*x;
    }
    return {name,peak,positive};
  })`);
  assert.equal(sampleMetrics.length,18);
  for(const {name,peak,positive} of sampleMetrics){
    assert.ok(peak>0.01&&peak<1,name);
    assert.ok(positive>0.05,name);
  }
});

test('El rack reutiliza el búfer, limita voces y libera los nodos al terminar',()=>{
  const run=music();
  const result=run(`(() => {
    let buffers=0,disconnected=0;
    const param=()=>({setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){}});
    const node=()=>({
      connect(){},disconnect(){disconnected++;},
      gain:param(),frequency:param(),detune:param(),playbackRate:param(),pan:param(),delayTime:param(),
      threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),start(){},stop(){}
    });
    const ctx={currentTime:0,sampleRate:24000};
    for(const name of ['Gain','Convolver','Delay','BiquadFilter','DynamicsCompressor','Analyser','StereoPanner','BufferSource'])ctx['create'+name]=node;
    ctx.createBuffer=(n,length,rate)=>{
      buffers++;
      const pcm=Array.from({length:n},()=>new Float32Array(length));
      return {duration:length/rate,getChannelData:i=>pcm[i]};
    };
    const rack=new MusicRack(ctx);
    for(let i=0;i<100;i++)rack.trigger({name:'strings',note:54,duration:.3,velocity:.2},.05,1);
    const peak=rack.voices.size;
    for(const voice of rack.voices)voice.sample.onended();
    return {buffers,peak,released:rack.voices.size,disconnected};
  })()`);
  assert.equal(result.buffers,2);assert.equal(result.peak,72);
  assert.equal(result.released,0);assert.ok(result.disconnected>=4*72);
});
