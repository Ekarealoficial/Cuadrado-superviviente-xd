'use strict';
const {chromium}=require('playwright');
const {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,existsSync,openSync,writeSync,closeSync}=require('node:fs');
const {spawnSync}=require('node:child_process');
const {tmpdir}=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'../..');
const assets=path.join(root,'assets/music');
const manifestPath=path.join(root,'src/music-manifest.js');
const scratch=mkdtempSync(path.join(tmpdir(),'cs-render-'));
const only=process.argv.slice(2);
const existing=existsSync(manifestPath)?JSON.parse(readFileSync(manifestPath,'utf8').split('const MUSIC_MANIFEST = ')[1].trim().slice(0,-1)):{};
function encode(input,output){
  const result=spawnSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-i',input,
    '-map_metadata','-1','-c:a','libmp3lame','-b:a','112k','-write_xing','1',output],{encoding:'utf8'});
  if(result.status!==0)throw Error(result.stderr||result.error);
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage();
    for(const file of ['instruments.js','compositions.js','score.js']){
      await page.addScriptTag({path:path.join(__dirname,file)});
    }
    const catalog=await page.evaluate(()=>{
      return [...Object.entries(BOSS_MUSIC).map(([id,t])=>({id,title:t.title,genre:t.genre,boss:true})),
        ...Object.entries(MUSIC_TRACKS).map(([id,t])=>({id,title:t.title,genre:t.genre}))];
    });
    if(only.some(id=>!catalog.some(item=>item.id===id)))throw Error('Tema desconocido. Usa el identificador del catálogo.');
    await page.evaluate(()=>{
      globalThis.renderSamples=new Map();
      globalThis.renderTrack=async (id, boss, section)=>{
        const track=(boss?BOSS_MUSIC:MUSIC_TRACKS)[id];
        const suite=section==='full'||!boss&&['theme','intense','extreme'].includes(section);
        const sections=suite?PHASES:[section];
        const plan=[];
        let size=0;
        for(const part of sections){
          const phase=PHASES.indexOf(part);
          const bars=suite?track.bars[phase]:part==='death'?4:
            part==='chase'||part==='positive'||part==='negative'||part==='final'?8:track.bars[phase];
          for(let bar=0;bar<bars;bar++){
            const energy=section==='intense'?3:section==='extreme'?4:section==='full'?part==='climax'?4:2:part==='theme'?2:3;
            const score=planMusic(id,track,part,bar,energy);
            plan.push({...score,start:size});
            size+=score.span;
          }
        }
        const isEnding=['victory','defeat','results'].includes(id)||section==='death';
        const tail=isEnding?Math.round(.85*RATE):0;
        const audio=new OfflineAudioContext(2,size+tail,RATE);
        const rack=new MusicRack(audio);
        rack.samples=renderSamples;
        rack.master.gain.value=.83;
        const startBar=bar=>{
          rack.tempo(bar.bpm,bar.start/RATE);
          for(const event of bar.events){
            rack.trigger({...event,duration:event.duration/RATE},(bar.start+event.sample)/RATE,1);
          }
        };
        // Suspend between bars so finished Web Audio nodes can be reclaimed.
        startBar(plan[0]);
        const schedule=plan.slice(1).map(bar=>audio.suspend(Math.max(0,bar.start/RATE-.09)).then(()=>{
          startBar(bar);
          return audio.resume();
        }));
        const [rendered]=await Promise.all([audio.startRendering(),...schedule]);
        const channels=[rendered.getChannelData(0),rendered.getChannelData(1)];
        let rawPeak=0,energy=0;
        for(const pcm of channels)for(const x of pcm){
          if(!Number.isFinite(x))throw Error(id+' contiene una muestra no finita');
          rawPeak=Math.max(rawPeak,Math.abs(x));energy+=x*x;
        }
        const gain=Math.min(.83/rawPeak,.115/Math.sqrt(energy/(2*rendered.length)));
        let peak=0,minWindow=Infinity;
        const starts=plan.map(p=>p.start);
        for(let from=0;from<size-RATE/2;from+=RATE/2){
          let sum=0;
          for(let i=from;i<Math.min(from+RATE/2,size);i++)sum+=(channels[0][i]**2+channels[1][i]**2)*gain*gain;
          minWindow=Math.min(minWindow,Math.sqrt(sum/RATE));
        }
        globalThis.musicPCM=new Int16Array(rendered.length*2);
        for(let lane=0;lane<2;lane++){
          const pcm=channels[lane];
          for(let i=0;i<pcm.length;i++){
            const fade=Math.min(1,i/(RATE*.014),(pcm.length-i-1)/(RATE*(isEnding?.19:.022)));
            const level=pcm[i]*gain*fade;
            peak=Math.max(peak,Math.abs(level));
            musicPCM[2*i+lane]=Math.round(level*32767);
          }
        }
        if(!(minWindow>.006&&peak>.10&&peak<.95))throw Error(id+' · '+section+' nivel inválido: '+minWindow+' / '+peak);
        return {frames:rendered.length,rate:RATE,barSamples:starts,bpm:plan[0].bpm,peak,minWindow,voices:rack.peakVoices};
      };
    });
    for(const item of catalog.filter(entry=>!only.length||only.includes(entry.id))){
      const {id,boss}=item;
      const folder=boss?'bosses':['menu','extras'].includes(id)?'menus':['victory','defeat','results'].includes(id)?'results':'modes';
      const variants=['full',...(boss?['theme','variation','climax','final','death']:[])];
      if(id==='frontier')variants.push('chase');
      if(id==='twins')variants.push('positive','negative');
      if(['solo','rush','siege','chaos','trial'].includes(id))variants.push('theme','intense','extreme');
      const tracks={};
      for(const section of variants){
        const metrics=await page.evaluate(([id,boss,section])=>renderTrack(id,boss,section),[id,boss,section]);
        const wav=path.join(scratch,'track.wav');
        const header=Buffer.alloc(44), length=4*metrics.frames;
        header.write('RIFF');header.writeUInt32LE(36+length,4);header.write('WAVEfmt ',8);
        header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(2,22);
        header.writeUInt32LE(metrics.rate,24);header.writeUInt32LE(metrics.rate*4,28);
        header.writeUInt16LE(4,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(length,40);
        const fd=openSync(wav,'w');
        try{
          writeSync(fd,header);
          for(let from=0;from<length;from+=1048576){
            const chunk=await page.evaluate(([from,length])=>{
              const bytes=new Uint8Array(musicPCM.buffer,from,Math.min(1048576,length-from));
              let raw='';
              for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
              return btoa(raw);
            },[from,length]);
            writeSync(fd,Buffer.from(chunk,'base64'));
          }
        }finally{closeSync(fd);}
        const rel=folder+'/'+id+'/'+section+'.mp3';
        const target=path.join(assets,rel);
        mkdirSync(path.dirname(target),{recursive:true});
        encode(wav,target);
        const {frames,rate,barSamples,bpm,peak,minWindow,voices}=metrics;
        tracks[section]={file:rel,frames,rate,bpm,barSamples};
        console.log(id,section,(frames/rate).toFixed(1)+'s','peak',peak.toFixed(3),'min RMS',minWindow.toFixed(3),'voices',voices);
      }
      existing[boss?'boss:'+id:id]={title:item.title,genre:item.genre,tracks};
      const ordered=Object.fromEntries(Object.entries(existing).sort(([a],[b])=>a.localeCompare(b,'en')));
      writeFileSync(manifestPath,"'use strict';\n// Generated by npm run build:music.\nconst MUSIC_MANIFEST = "+JSON.stringify(ordered,null,2)+';\n');
    }
  }finally{
    await browser.close();rmSync(scratch,{recursive:true,force:true});
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
