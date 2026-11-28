const assert=require('node:assert/strict');
const {chromium}=require('playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const page=await browser.newPage();
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(process.argv[2]||'http://localhost:3000/');
    const requests=[];
    page.on('request',request=>{if(request.url().includes('/assets/music/'))requests.push(request.url());});
    assert.equal(requests.length,0);
    await page.click('#extrasButton');
    await page.waitForFunction(()=>GameMusic.player?.active?.track.file==='menus/extras/full.mp3');
    assert.equal(requests.length,1,'Sólo se solicita el tema actualmente seleccionado');
    await page.evaluate(()=>{
      // Drive the music state without altering a real encounter or its patterns.
      globalThis.testMusicScene={mode:'solo',bosses:[{kind:'frontier',phase:1}]};
      GameMusic.select=()=>musicScene(testMusicScene);
    });
    await page.waitForFunction(()=>GameMusic.player.active?.track.file==='bosses/frontier/theme.mp3');
    await page.evaluate(()=>{testMusicScene.bosses[0].phase=2;testMusicScene.bosses[0].chasing=true;});
    await page.waitForFunction(()=>GameMusic.player.active?.track.file==='bosses/frontier/chase.mp3');
    const elapsed=await page.evaluate(async()=>{
      // Sample the source position while animation frames are deliberately idle.
      const before=GameMusic.player.offset();
      const frame=window.requestAnimationFrame;
      window.requestAnimationFrame=()=>-1;
      await new Promise(resolve=>setTimeout(resolve,620));
      window.requestAnimationFrame=frame;
      return GameMusic.player.offset()-before;
    });
    assert.ok(elapsed>.35&&elapsed<1.2,'Playback uses AudioContext time independently of animation frames');
    await page.evaluate(()=>{testMusicScene.bosses=[{kind:'twins',parts:[{index:0,hp:5},{index:1,hp:0}]}];});
    // Restore the game's animation loop stopped by the preceding measurement.
    await page.evaluate(()=>requestAnimationFrame(loop));
    await page.waitForFunction(()=>GameMusic.player.active?.track.file==='bosses/twins/positive.mp3');
    await page.evaluate(()=>{testMusicScene.bosses[0].parts=[{index:0,hp:0},{index:1,hp:5}];});
    await page.waitForFunction(()=>GameMusic.player.active?.track.file==='bosses/twins/negative.mp3');
    await page.evaluate(()=>{testMusicScene={mode:'solo',pressure:1};});
    await page.waitForFunction(()=>GameMusic.player.active?.track.file==='modes/solo/theme.mp3');
    await page.evaluate(()=>{testMusicScene.pressure=18;});
    await page.waitForFunction(()=>GameMusic.player.active?.track.file==='modes/solo/extreme.mp3');
    assert.ok(await page.evaluate(()=>GameMusic.player.active.offset>0),'La dificultad conserva el compás');
    await page.evaluate(()=>{GameMusic.setEnabled(false);});
    await page.waitForFunction(()=>GameMusic.player.playing.size===0&&GameMusic.player.cache.size===0);
    const results=await page.evaluate(async()=>{
      const context=new OfflineAudioContext(2,1,44100);
      const metrics=[];
      for(const song of Object.values(MUSIC_MANIFEST))for(const track of Object.values(song.tracks)){
        const response=await fetch('assets/music/'+track.file);
        if(!response.ok)throw Error(track.file+' · '+response.status);
        const decoded=await context.decodeAudioData(await response.arrayBuffer());
        if(Math.abs(decoded.length-track.frames)>64||decoded.numberOfChannels!==2)throw Error('Duración o canales incorrectos: '+track.file);
        let peak=0,weakest=Infinity;
        for(let start=0;start+22050<decoded.length-44100;start+=22050){
          let sum=0;
          for(let lane=0;lane<2;lane++){
            const pcm=decoded.getChannelData(lane);
            for(let i=start;i<start+22050;i++){
              const sample=pcm[i];
              if(!Number.isFinite(sample))throw Error('Muestra no finita: '+track.file);
              peak=Math.max(peak,Math.abs(sample));sum+=sample*sample;
            }
            if(Math.abs(pcm[0]-pcm[Math.min(track.frames,pcm.length)-1])>.03)throw Error('Corte en el límite del bucle: '+track.file);
          }
          weakest=Math.min(weakest,Math.sqrt(sum/44100));
        }
        if(peak>=.98||weakest<.004)throw Error('Pico o silencio inválido: '+track.file);
        metrics.push({peak,weakest});
      }
      return {count:metrics.length,peak:Math.max(...metrics.map(m=>m.peak)),minRms:Math.min(...metrics.map(m=>m.weakest))};
    });
    assert.deepEqual(errors,[]);
    assert.equal(results.count,131);
    console.log('MP3 decodificados y medidos:',results);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
