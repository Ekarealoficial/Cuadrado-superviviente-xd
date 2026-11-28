const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try {
   const page=await browser.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.argv[2]||'http://localhost:3000/');
   const metrics=await page.evaluate(async()=>{
     const all=[...Object.entries(MUSIC_TRACKS), ...Object.entries(BOSS_MUSIC)];
     const result=[];
     for(const [id,track] of all){
       const sections=id==='frontier'?['theme','chase']:id==='twins'?['positive','negative']:['theme','climax'];
       for(const section of sections){
         const rate=24000;
         const score=musicBar(track,section,2,section==='theme'?2:4,section);
         const audio=new OfflineAudioContext(2,Math.ceil((score.duration+1)*rate),rate);
         const rack=new MusicRack(audio);
         rack.master.gain.value=.8;
         rack.tempo(score.bpm,0);
         const events=score.notes.map(event=>({...event,time:.04+event.at}));
         const schedule=until=>{
           while(events.length&&events[0].time<until){
             const event=events.shift();
             rack.trigger(event,event.time,1);
           }
         };
         schedule(.36);
         const checkpoints=[];
         for(let time=.30;time<score.duration;time+=.30){
           checkpoints.push(audio.suspend(time).then(()=>{
             schedule(time+.36);
             return audio.resume();
           }));
         }
         const [rendered]=await Promise.all([audio.startRendering(),...checkpoints]);
         let peak=0,squares=0,nonFinite=0;
         for(const x of rendered.getChannelData(0)){
           if(!Number.isFinite(x))nonFinite++;
           peak=Math.max(peak,Math.abs(x));squares+=x*x;
         }
         result.push({id,section,peak,rms:Math.sqrt(squares/rendered.length),nonFinite,voices:rack.peakVoices});
       }
     }
     return result;
   });
   if(errors.length||metrics.some(x=>x.nonFinite||x.peak>=.995||!(x.rms>.006)))throw Error(JSON.stringify({errors,invalid:metrics.filter(x=>x.nonFinite||x.peak>=.995||!(x.rms>.006))}));
   console.log(JSON.stringify({mixes:metrics.length,maxPeak:Math.max(...metrics.map(x=>x.peak)),minRms:Math.min(...metrics.map(x=>x.rms)),maxVoices:Math.max(...metrics.map(x=>x.voices))}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
