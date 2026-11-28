'use strict';

function renderBattle(){
  const battle=state.battle,arena=state.arena;
  const scale=battleScale(battle),centerY=battleCenterY();
  if(battle.follow&&battleAlive(battle.follow)){
    battle.x=battle.follow.x;battle.y=battle.follow.y;
  }
  ctx.setTransform(1,0,0,1,0,0);
  const background=ctx.createLinearGradient(0,0,W,H);
  background.addColorStop(0,'#201329');background.addColorStop(.52,'#0b0e1c');background.addColorStop(1,'#102538');
  ctx.fillStyle=background;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.translate(W/2,centerY);ctx.scale(scale,scale);ctx.translate(-battle.x,-battle.y);
  ctx.fillStyle='#111526';ctx.fillRect(arena.x,arena.y,arena.w,arena.h);
  if(battle.phase==='editor'){
    ctx.fillStyle=battle.flip?'#1b343f':'#3c1a2f';ctx.fillRect(arena.x,arena.y,arena.w/2,arena.h);
    ctx.fillStyle=battle.flip?'#3c1a2f':'#1b343f';ctx.fillRect(0,arena.y,arena.w/2,arena.h);
  }
  ctx.strokeStyle='#a5a6ec18';ctx.lineWidth=1/scale;ctx.beginPath();
  for(let x=Math.ceil(arena.x/60)*60;x<arena.x+arena.w;x+=60){ctx.moveTo(x,arena.y);ctx.lineTo(x,arena.y+arena.h);}
  for(let y=Math.ceil(arena.y/60)*60;y<arena.y+arena.h;y+=60){ctx.moveTo(arena.x,y);ctx.lineTo(arena.x+arena.w,y);}
  ctx.stroke();
  ctx.strokeStyle='#7c83aa';ctx.lineWidth=2/scale;ctx.strokeRect(arena.x,arena.y,arena.w,arena.h);
  if(battle.phase==='editor'){
    ctx.strokeStyle='#dbc3ff';ctx.setLineDash([12,9]);ctx.beginPath();ctx.moveTo(0,arena.y);ctx.lineTo(0,arena.y+arena.h);ctx.stroke();ctx.setLineDash([]);
  }
  state.cam.x=battle.x;state.cam.y=battle.y;state.cam.zoom=scale;localLens.value=1;
  presentBossCues();drawCosmicWorld();drawBossRemnants();drawExpansionWorld();renderEntities0();renderEntities1();renderEnemyShots();
  for(const p of state.particles){
    ctx.globalAlpha=clamp(p.life/.35,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3);
  }
  ctx.globalAlpha=1;
  for(const unit of battleUnits()){
    const ink=BATTLE_TEAM[unit.team],r=unit.size/2;
    ctx.strokeStyle=ink;ctx.lineWidth=2/scale;
    ctx.beginPath();ctx.arc(unit.x,unit.y,r+7,0,TAU);ctx.stroke();
    if(battle.hitboxes){
      ctx.strokeStyle='#ffffff85';ctx.beginPath();ctx.arc(unit.x,unit.y,r,0,TAU);ctx.stroke();
    }
    if(battle.showHealth){
      const width=Math.max(22,unit.size);
      ctx.fillStyle='#080b14';ctx.fillRect(unit.x-width/2,unit.y-r-15,width,5);
      ctx.fillStyle=ink;ctx.fillRect(unit.x-width/2,unit.y-r-15,width*clamp(unit.hp/unit.maxHp,0,1),5);
    }
  }
  if(battle.phase==='editor')for(const item of battle.selection){
    const q=battlePlacement(item,battle);ctx.strokeStyle='#fff';ctx.lineWidth=2/scale;
    ctx.strokeRect(q.x-17/scale,q.y-17/scale,34/scale,34/scale);
  }
  ctx.restore();
  if(battle.phase==='editor' || battle.phase==='result'){
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 15px system-ui';
    const y=Math.max(17,centerY-battle.height*scale/2-20);
    if(battle.phase==='editor'){
      ctx.fillStyle=BATTLE_TEAM[battle.flip?'blue':'red'];
      ctx.fillText(battle.flip?'EQUIPO AZUL':'EQUIPO ROJO',W*.27,y);
      ctx.fillStyle=BATTLE_TEAM[battle.flip?'red':'blue'];
      ctx.fillText(battle.flip?'EQUIPO ROJO':'EQUIPO AZUL',W*.73,y);
    }else{
      ctx.font='bold '+Math.min(30,W/14)+'px system-ui';
      ctx.fillStyle='#15172be8';ctx.fillRect(0,centerY-29,W,58);
      ctx.fillStyle=BATTLE_TEAM[battle.winner]||'#ededff';
      ctx.fillText(battle.winner==='draw'?'EMPATE':battle.winner==='red'?'VICTORIA DEL EQUIPO ROJO':'VICTORIA DEL EQUIPO AZUL',W/2,centerY);
    }
  }
}
function battleAvailableHeight(){
  return document.getElementById('battlePanel')?.offsetTop||Math.max(120,H-180);
}
function battleCenterY(){return battleAvailableHeight()/2;}
function battleScale(battle){
  return Math.max(.025,Math.min((W-24)/battle.width,Math.max(60,battleAvailableHeight()-64)/battle.height)*battle.zoom);
}
function battlePoint(event){
  const battle=state.battle,box=canvas.getBoundingClientRect(),scale=battleScale(battle);
  const x=rotatedPlay?(event.clientY-box.top)*W/box.height:(event.clientX-box.left)*W/box.width;
  const y=rotatedPlay?(box.right-event.clientX)*H/box.width:(event.clientY-box.top)*H/box.height;
  return {x:battle.x+(x-W/2)/scale,y:battle.y+(y-battleCenterY())/scale};
}

function initializeBattleUI(openExtras){
  const byId=id=>document.getElementById(id);
  const panel=byId('battlePanel'),tools=byId('battleEditor'),observer=byId('battleObserver');
  const unitType=byId('battleType'),team=byId('battleTeam'),status=byId('battleStatus');
  const units=document.createElement('optgroup'),bosses=document.createElement('optgroup');
  units.label='Enemigos';bosses.label='Jefes';
  for(const [id,name] of Object.entries(ENEMY_NAMES)) (BOSS_NAMES[id]?bosses:units).append(new Option(name,id));
  unitType.append(units,bosses);unitType.value='normal';
  let battle,notice='',drag=null;
  function saveArmy(){
    writeLocal('combat.armies',{width:battle.width,height:battle.height,flip:battle.flip,
      friendly:battle.friendly,placements:battle.placements});
    notice='Ejércitos guardados.';sync();
  }
  function loadArmy(){
    const saved=readLocal('combat.armies',null);
    if(!saved||!Array.isArray(saved.placements)){notice='Todavía no hay ejércitos guardados.';sync();return;}
    const next=newBattle(saved.width,saved.height);
    next.flip=Boolean(saved.flip);next.friendly=Boolean(saved.friendly);
    next.placements=saved.placements.slice(0,320).filter(item=>item&&Object.hasOwn(ENEMY_NAMES,item.type)&&
      Object.hasOwn(BATTLE_TEAM,item.team)&&Number.isFinite(item.x)&&Number.isFinite(item.y));
    battle=next;redrawEditor();notice='Ejércitos cargados.';sync();
  }
  function redrawEditor(){
    byId('battleW').value=battle.width;byId('battleH').value=battle.height;
    byId('battleFlip').checked=Boolean(battle.flip);byId('battleFriendly').checked=battle.friendly;
    buildBattle(battle);sync();
  }
  function sync(){
    const editing=battle.phase==='editor';
    tools.hidden=!editing;observer.hidden=editing;
    const counts={red:0,blue:0},health={red:0,blue:0},capacity={red:0,blue:0};
    if(editing)for(const item of battle.placements)counts[item.team]++;
    else for(const unit of [...state.enemies,...bossTargets()]){
      if(!unit.team)continue;
      counts[unit.team]+=Number(battleAlive(unit));
      health[unit.team]+=Math.max(0,unit.hp);capacity[unit.team]+=unit.maxHp;
    }
    byId('battleRed').textContent='ROJO · '+counts.red;
    byId('battleBlue').textContent='AZUL · '+counts.blue;
    for(const side of ['red','blue']){
      const bar=byId('battleHP'+side);bar.hidden=editing;
      bar.value=health[side]/Math.max(1,battle.initialHealth?.[side]||capacity[side]);
    }
    byId('battleStart').disabled=!counts.red||!counts.blue;
    byId('battlePause').textContent=battle.paused?'Reanudar':'Pausar';
    byId('battlePause').disabled=battle.phase==='result';
    const outcomes={red:'VICTORIA DEL EQUIPO ROJO',blue:'VICTORIA DEL EQUIPO AZUL',draw:'EMPATE'};
    status.textContent=editing?(notice||'Elige una unidad y toca su mitad de la arena. '+battle.selection.size+' seleccionadas.'):
      (outcomes[battle.winner]||'EN COMBATE')+' · '+clockText(state.time);
  }
  function start(){
    buildBattle(battle,'fight');
    byId('battleBars').checked=battle.showHealth;byId('battleBoxes').checked=battle.hitboxes;
    battle.initialHealth={red:0,blue:0};
    for(const unit of battleUnits())battle.initialHealth[unit.team]+=unit.maxHp;
    byId('battleSpeed').value=battle.speed;sync();
  }
  function chosen(q){
    let found=null,distance=Infinity;
    for(const item of battle.placements){
      const p=battlePlacement(item,battle),distanceTo=Math.hypot(q.x-p.x,q.y-p.y);
      const radius=(ENEMY_TYPES[item.type]?.size||PATTERN_BOSSES[item.type]?.size||180)/2;
      if(distanceTo<Math.max(radius,18/battleScale(battle))&&distanceTo<distance){found=item;distance=distanceTo;}
    }
    return found;
  }
  function add(item){
    if(battle.placements.length>=320){notice='La arena admite hasta 320 unidades iniciales.';return false;}
    const budget=Number(byId('battleBudget').value)||0;
    const cost=type=>BOSS_NAMES[type]?Math.round(28+12*BOSS_DIFFICULTY[type]):Math.max(1,ENEMY_TYPES[type].hp);
    const used=battle.placements.reduce((sum,other)=>sum+(other.team===item.team?cost(other.type):0),0);
    if(budget>0&&used+cost(item.type)>budget){notice='Ese equipo alcanzó el presupuesto.';return false;}
    Object.assign(item,battlePlacement(item,battle));
    battle.placements.push(item);return true;
  }
  canvas.addEventListener('pointerdown',event=>{
    if(playMode!=='battle'||event.button>0)return;
    ensureAudio();
    canvas.setPointerCapture?.(event.pointerId);
    drag={q:battlePoint(event),clientX:event.clientX,clientY:event.clientY,moved:false};
    if(battle.phase==='editor'&&byId('battleTool').value==='Seleccionar')drag.unit=chosen(drag.q);
  });
  canvas.addEventListener('pointermove',event=>{
    if(playMode!=='battle'||!drag)return;
    if(Math.hypot(event.clientX-drag.clientX,event.clientY-drag.clientY)>5)drag.moved=true;
    if(drag.moved&&(battle.phase!=='editor'||byId('battleTool').value==='Cámara')){
      const q=battlePoint(event);battle.follow=null;battle.x+=drag.q.x-q.x;battle.y+=drag.q.y-q.y;
    }
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;});
  canvas.addEventListener('pointerup',event=>{
    if(playMode!=='battle'||!drag)return;
    const q=battlePoint(event),tool=byId('battleTool').value,gesture=drag;drag=null;notice='';
    if(battle.phase!=='editor'){
      if(!gesture.moved)battle.follow=battleUnits().filter(unit=>Math.hypot(q.x-unit.x,q.y-unit.y)<unit.size/2+12)
        .sort((a,b)=>Math.hypot(q.x-a.x,q.y-a.y)-Math.hypot(q.x-b.x,q.y-b.y))[0]||null;
      return;
    }
    if(tool==='Cámara')return;
    const item=chosen(q);
    if(tool==='Colocar'){
      if(Math.abs(q.x)>battle.width/2||Math.abs(q.y)>battle.height/2){notice='Toca dentro de la arena.';sync();return;}
      if((q.x<0)!==((team.value==='red')!==Boolean(battle.flip))){notice='Coloca la unidad en la mitad de su equipo.';sync();return;}
      add({type:unitType.value,team:team.value,...q});
    }else if(tool==='Eliminar'&&item){
      battle.placements=battle.placements.filter(unit=>unit!==item);battle.selection.delete(item);
    }else if(gesture.moved&&gesture.unit){
      if(!battle.selection.has(gesture.unit)){battle.selection.clear();battle.selection.add(gesture.unit);}
      for(const unit of battle.selection)Object.assign(unit,battlePlacement({...unit,x:unit.x+q.x-gesture.q.x,y:unit.y+q.y-gesture.q.y},battle));
    }else if(gesture.moved){
      for(const unit of battle.placements)if(unit.x>=Math.min(q.x,gesture.q.x)&&unit.x<=Math.max(q.x,gesture.q.x)&&
        unit.y>=Math.min(q.y,gesture.q.y)&&unit.y<=Math.max(q.y,gesture.q.y))battle.selection.add(unit);
    }else if(item){
      if(battle.selection.has(item))battle.selection.delete(item);else battle.selection.add(item);
    }else battle.selection.clear();
    redrawEditor();
  });
  function resize(){
    const dimensions=newBattle(byId('battleW').value,byId('battleH').value);
    Object.assign(battle,{width:dimensions.width,height:dimensions.height,x:0,y:0,zoom:1});
    for(const item of battle.placements)Object.assign(item,battlePlacement(item,battle));
    redrawEditor();
  }
  byId('battlePreset').onchange=event=>{
    if(!event.target.value)return;
    const [width,height]=event.target.value.split('x');
    byId('battleW').value=width;byId('battleH').value=height;resize();
  };
  byId('battleResize').onclick=resize;
  byId('battleFlip').onchange=event=>{
    battle.flip=event.target.checked;for(const item of battle.placements)item.x*=-1;redrawEditor();
  };
  byId('battleFriendly').onchange=event=>{battle.friendly=event.target.checked;};
  byId('battleClear').onclick=()=>{
    battle.placements=battle.placements.filter(item=>item.team!==team.value);
    for(const item of battle.selection)if(item.team===team.value)battle.selection.delete(item);
    redrawEditor();
  };
  byId('battleCopy').onclick=()=>{
    const copies=new Set();
    for(const item of battle.selection){
      const copy={...item,y:item.y+42};if(add(copy))copies.add(copy);
    }
    battle.selection=copies;redrawEditor();
  };
  byId('battleRandom').onclick=()=>{
    const count=Number(byId('battleRandomSize').value),pool=Object.keys(ENEMY_TYPES);
    const side=(team.value==='red')!==Boolean(battle.flip)?-1:1;
    for(let i=0;i<count;i++){
      const type=pool[Math.floor(Math.random()*pool.length)];
      if(!add({team:team.value,type,x:side*battle.width*(.15+Math.random()*.23),y:(Math.random()-.5)*battle.height*.76}))break;
    }
    redrawEditor();
  };
  byId('battleSave').onclick=saveArmy;byId('battleLoad').onclick=loadArmy;
  byId('battleStart').onclick=start;byId('battleRestart').onclick=start;
  byId('battleEdit').onclick=()=>{battle.follow=null;battle.x=battle.y=0;battle.zoom=1;redrawEditor();};
  byId('battlePause').onclick=()=>{battle.paused=!battle.paused;sync();};
  byId('battleSpeed').onchange=e=>{battle.speed=Number(e.target.value);};
  byId('battleBars').onchange=e=>{battle.showHealth=e.target.checked;};
  byId('battleBoxes').onchange=e=>{battle.hitboxes=e.target.checked;};
  function zoom(factor){battle.zoom=clamp(battle.zoom*factor,.65,5);}
  byId('battleZoomIn').onclick=()=>zoom(1.25);
  byId('battleZoomOut').onclick=()=>zoom(.8);
  byId('battleFrame').onclick=()=>{battle.follow=null;battle.x=battle.y=0;battle.zoom=1;};
  canvas.addEventListener('wheel',event=>{
    if(playMode==='battle'){event.preventDefault();zoom(event.deltaY<0?1.2:1/1.2);}
  },{passive:false});
  byId('battleExit').onclick=()=>{
    panel.hidden=true;canvas.classList.remove('battleCanvas');openExtras();
  };
  byId('battleButton').onclick=()=>{
    rules={difficulty:1,xp:1,disabled:[],color:'#4df3ff'};
    battle=newBattle();notice='';byId('menu').hidden=true;panel.hidden=false;
    canvas.classList.add('battleCanvas');redrawEditor();
  };
  syncBattleUI=()=>{
    if(!battle||battle.phase==='editor')return;
    const now=performance.now();
    if(battle.phase!==battle.lastPhase||now-(battle.lastSync||0)>160){
      battle.lastSync=now;battle.lastPhase=battle.phase;sync();
    }
  };
}
let syncBattleUI=()=>{};
