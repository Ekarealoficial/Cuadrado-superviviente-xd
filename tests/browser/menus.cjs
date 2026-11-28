const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{for(const [w,h,touch] of [[1280,800,false],[390,844,true],[844,390,true]]){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});p.setDefaultTimeout(5000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 await p.goto(process.argv[2]||'http://localhost:3000/');
 await p.locator('#actBoard').waitFor();assert.equal(await p.locator('#actName').textContent(),'VERSIÓN 1.0');assert.equal(await p.locator('#actHeading').textContent(),'LANZAMIENTO INICIAL');assert.match(await p.locator('#actIntro').textContent(),/Singleplayer.*Multijugador.*Extras/);assert.ok((await p.locator('#actIntro').textContent()).split(/\s+/).length>=100,'La introducción del tablón debe explicar el juego con suficiente detalle');assert.equal(await p.locator('#actIntro').evaluate(el=>el.scrollHeight===el.clientHeight),true,'El texto del tablón no debe quedar recortado dentro de su párrafo');
 const click=id=>p.locator('#'+id).click();
 await click('actRead');await click('launchClose');assert.equal(await p.locator('#newAct').isVisible(),false);
 await p.locator('[data-launch="Audio y efectos"]').click();
 await p.waitForFunction(()=>Boolean(GameMusic.player?.active));
 await p.getByLabel('Activar música').uncheck();assert.equal(await p.evaluate(()=>GameMusic.enabled),false);
 await p.getByLabel('Activar música').check();assert.equal(await p.evaluate(()=>GameMusic.enabled),true);
 await click('launchClose');
 await click('solo');await p.locator('#setup > button:not([type])').click();
 await p.locator('[data-launch="Menú de partida"]').click();const a=await p.evaluate(()=>state.time);await p.waitForTimeout(180);assert.equal(await p.evaluate(()=>state.time),a);await click('launchClose');await click('exit');
 await click('extrasButton');
 await click('ostButton');await p.selectOption('#ostCategory','bosses');
 assert.equal(await p.locator('#ostSong option').count(),16);
 await p.selectOption('#ostSong','boss:frontier');await p.selectOption('#ostSection','chase');
 await click('ostPlay');
 await p.waitForFunction(()=>GameMusic.player.active?.track.file==='bosses/frontier/chase.mp3'&&
   GameMusic.player.bins.some(value=>value>25));
 await click('ostPause');assert.equal(await p.evaluate(()=>Boolean(GameMusic.player.saved&&!GameMusic.player.active)),true);
 await click('ostPause');assert.equal(await p.evaluate(()=>Boolean(GameMusic.player.saved&&!GameMusic.player.active)),false);
 await p.locator('#ostProgress').evaluate(slider=>{
   slider.focus();slider.value='4';slider.dispatchEvent(new Event('change',{bubbles:true}));
 });
 assert.ok(await p.evaluate(()=>GameMusic.player.offset()>=3.9));
 const effectsLevel=await p.evaluate(()=>Sfx.master.gain.value);
 await p.locator('#ostVolume').fill('18');
 assert.equal(await p.evaluate(()=>GameMusic.volume),.18);
 assert.equal(await p.evaluate(()=>Sfx.master.gain.value),effectsLevel);
 await click('ostNext');await p.waitForFunction(()=>GameMusic.player.active?.track.file!=='bosses/frontier/chase.mp3');
 await click('ostPrev');await click('ostRestart');await click('ostBack');
 await p.waitForFunction(()=>!GameMusic.preview&&GameMusic.scene?.id==='extras');
 for(const id of ['daily','duel','pursuit','siege','trial','chaos','sandbox']){
   await click(id);await p.locator('#extraSetup > button:not([type])').click();
   await p.waitForFunction(id=>playMode===id&&state.time>.1,id);if(touch){await click('zoomIn');assert(await p.evaluate(()=>localLens.target>1));}
   if(id==='sandbox'){await click('labTool');await click('sandboxClose');}
   else{await p.evaluate(()=>damagePlayer(100));await p.locator('#extraResults').waitFor();await click('retryExtra');await p.waitForFunction(()=>!state.over);}
   await click('exit');
 }
 await click('battleButton');
 const positions=await p.evaluate(()=>{const r=canvas.getBoundingClientRect(),scale=battleScale(state.battle);
   return [-150,150].map(x=>({x:r.left+r.width/2+x*scale*r.width/W,y:r.top+battleCenterY()*r.height/H}));});
 for(const [index,q] of positions.entries()){
   if(index)await p.locator('#battleTeam').selectOption('blue');
   if(touch)await p.touchscreen.tap(q.x,q.y);else await p.mouse.click(q.x,q.y);
 }
 assert.equal(await p.evaluate(()=>state.battle.placements.length),2);
 await click('battleStart');await p.waitForFunction(()=>state.battle.phase==='fight'&&state.time>.1);
 await click('battlePause');const pausedAt=await p.evaluate(()=>state.time);await p.waitForTimeout(150);
 assert.equal(await p.evaluate(()=>state.time),pausedAt);
 await p.locator('#battleSpeed').selectOption('4');
 await click('battlePause');await p.waitForFunction(()=>state.battle.phase==='result');
 await click('battleEdit');await click('battleExit');
 await click('rushButton');await p.locator('#botPlay').check();await p.getByLabel('Nivel de Bot Play').selectOption('Experto');await p.getByLabel('Ver decisiones del bot').check();
 await p.locator('#rushSetup > button:not([type])').click();await p.waitForFunction(()=>state.rush?.bot&&state.bossActive);
 assert.deepEqual(errors,[]);console.log('OK',w,h);await p.close();
}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
