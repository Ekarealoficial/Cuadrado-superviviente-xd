'use strict';

const BATTLE_TEAM = {red:'#ff5276',blue:'#46e6ff'};
const battleGrid = new SpatialGrid(160);

function newBattle(width=1366,height=768){
  return {
    width:Math.round(clamp(Number(width)||1366,640,5000)),
    height:Math.round(clamp(Number(height)||768,400,3600)),
    placements:[], selection:new Set(), phase:'editor', speed:1, friendly:false,
    paused:false, showHealth:true, hitboxes:false, zoom:1, x:0, y:0,
    follow:null, targets:new WeakMap(), owners:new Map(), cooldowns:new WeakMap()
  };
}

function battleOpposes(source,target){
  return Boolean(source?.team&&target?.team&&source!==target&&
    source.battleRoot!==target.battleRoot&&(state.battle.friendly||source.team!==target.team));
}
function battleAlive(unit){
  return unit&&unit.hp>0&&!unit._dying&&unit.state!=='final';
}
function battleUnits(){
  return [...state.enemies,...bossTargets()].filter(battleAlive);
}
function battleTarget(source){
  const battle=state.battle;
  if(!source.team)return null;
  const cached=battle.targets.get(source);
  if(cached&&cached.until>state.time&&battleAlive(cached.unit))return cached.unit;
  let target=null,best=Infinity;
  for(const radius of [400,950,Math.max(battle.width,battle.height)]){
    for(const unit of battleGrid.query(source.x,source.y,radius)){
      if(!battleAlive(unit)||!battleOpposes(source,unit)||unit.team===source.team)continue;
      const distance=(unit.x-source.x)**2+(unit.y-source.y)**2;
      if(distance<best){target=unit;best=distance;}
    }
    if(best<=radius*radius)break;
  }
  if(target)battle.targets.set(source,{unit:target,until:state.time+.28});
  return target;
}
function setBattleTeam(unit,source){
  unit.team=source.team;
  unit.battleRoot=source.battleRoot;
  unit.battleId=++state.battle.nextId;
}
function buildBattle(battle,phase='editor'){
  restart();
  state.battle=battle;
  playMode='battle';
  Object.assign(battle,{phase,paused:false,winner:null,nextId:0,follow:null,targets:new WeakMap(),
    owners:new Map(),cooldowns:new WeakMap(),resultAt:null,stepDebt:0});
  state.arena={x:-battle.width/2,y:-battle.height/2,w:battle.width,h:battle.height};
  layoutCorridor(state.arena);
  currentWalls=state.arena.walls;
  for(const item of battle.placements){
    const position=battlePlacement(item,battle);
    if(BOSS_NAMES[item.type]){
      spawnBoss(position,item.type);
      const boss=livingBosses().at(-1);
      if(boss.entry){Object.assign(boss,position);boss.entry=null;}
      setBattleTeam(boss,{team:item.team,battleRoot:++battle.nextId});
      battle.owners.set(boss.id,boss);
      for(const part of [...(boss.parts||[]),...(boss.pieces||[]).flatMap(p=>p.parts)])setBattleTeam(part,boss);
    }else{
      const unit=createEnemy(item.type,position.x,position.y);
      setBattleTeam(unit,{team:item.team,battleRoot:++battle.nextId});
      state.enemies.push(unit);
    }
  }
  state.flash=state.shake=0;
  state.particles=[];state.floats=[];
}
function battlePlacement(item,battle){
  const radius=(ENEMY_TYPES[item.type]?.size||PATTERN_BOSSES[item.type]?.size||180)/2+4;
  const left=(item.team==='red')!==Boolean(battle.flip);
  return {
    x:clamp(item.x,left?-battle.width/2+radius:radius,left?-radius:battle.width/2-radius),
    y:clamp(item.y,-battle.height/2+radius,battle.height/2-radius)
  };
}
function battleHit(source,target,amount,period=0){
  if(!target||!battleAlive(target)||!battleOpposes(source,target))return false;
  if(period){
    const clocks=state.battle.cooldowns;
    let times=clocks.get(target);
    if(!times)clocks.set(target,times=new Map());
    if((times.get(source.battleRoot)||0)>state.time)return false;
    times.set(source.battleRoot,state.time+period);
  }
  // Player attacks use half-heart units. Bosses need a separate conversion to keep their phases playable.
  const scale=target.kind||target.component||target.wormSegment?12:2;
  hurtTarget(target,amount*scale);
  target.hitFlash=.12;
  if(target.hp<=0){
    const actor=state.battle.actor;
    state.battle.actor=target;
    try{finishTarget(target);}finally{state.battle.actor=actor;}
  }
  return true;
}
function battleArea(shape,radius,amount){
  const source=state.battle.owners.get(shape.source)||state.battle.actor;
  for(const unit of battleGrid.query(shape.x,shape.y,radius+160)){
    if(Math.hypot(unit.x-shape.x,unit.y-shape.y)<=radius+unit.size/2)battleHit(source,unit,amount,.22);
  }
}
function battleOverlaps(shape,radius){
  const source=state.battle.owners.get(shape.source);
  return battleGrid.query(shape.x,shape.y,radius+160).some(unit=>battleAlive(unit)&&battleOpposes(source,unit)&&
    Math.hypot(unit.x-shape.x,unit.y-shape.y)<=radius+unit.size/2);
}
function battleRay(ray){
  const source=state.battle.owners.get(ray.source);
  const length=bossLaserReach(),end=polarPoint(ray,length,ray.angle);
  for(const unit of battleUnits()){
    if(segmentDistance(unit,ray,end)<=ray.width/2+unit.size/2)battleHit(source,unit,1,.42);
  }
}
function removeBattleEnemy(unit,index){
  unit._dying=true;
  state.enemies.splice(index,1);
  spawnParticles(unit.x,unit.y,10,unit.color);
  if(LATE_ENEMIES.has(unit.type))state.remnants.push({kind:unit.type,x:unit.x,y:unit.y,born:state.time,color:unit.color});
  if(unit.type==='kamikaze')battleArea(unit,100,2);
  if(unit.type==='splitter'&&(unit.generation||0)<2){
    for(const sign of [-1,1]){
      const hp=Math.max(1,Math.floor(unit.maxHp/2));
      const child=createEnemy('splitter',unit.x+sign*12,unit.y,{generation:(unit.generation||0)+1,
        hp,maxHp:hp,size:unit.size*.68,speed:unit.speed*1.65});
      setBattleTeam(child,unit);
      state.enemies.push(child);
    }
  }
}
function removeBattleBoss(boss){
  boss._dying=true;
  state.enemies=state.enemies.filter(unit=>unit.master!==boss.id);
  state.cosmicZones=state.cosmicZones.filter(zone=>zone.source!==boss.id);
  spawnParticles(boss.x,boss.y,45,boss.color,1.4);
  state.remnants.push({kind:boss.kind,x:boss.x,y:boss.y,born:state.time,color:boss.color});
  bossCue(boss.kind+'Release',boss);
  if(state.boss===boss)state.boss=state.extraBosses.shift()||null;
  else state.extraBosses=state.extraBosses.filter(unit=>unit!==boss);
  state.bossActive=Boolean(state.boss);
  state.bossLaserActive=livingBosses().some(unit=>unit.kind==='boss'&&unit.phase>=3);
}
function battleAct(actor,step){
  const battle=state.battle,target=battleTarget(actor);
  if(!target&&actor.state!=='final')return;
  const previous=state.player,firstShot=state.enemyBullets.length,firstZone=state.iceZones.length;
  // Legacy attack code uses the current target for geometry. No player inventory or controls run here.
  const previousUnits=state.enemies.length;
  state.player=target||previous;
  battle.actor=actor;
  try{step();}finally{state.player=previous;battle.actor=null;}
  for(const shot of state.enemyBullets.slice(firstShot))shot.battleOwner=actor;
  for(const zone of state.iceZones.slice(firstZone))zone.battleOwner=actor;
  for(const unit of state.enemies.slice(previousUnits)){
    if(!unit.team)setBattleTeam(unit,actor);
  }
  for(const part of [...(actor.parts||[]),...(actor.pieces||[]).flatMap(p=>p.parts)]){
    if(!part.team)setBattleTeam(part,actor);
  }
}
function battleProjectileOwner(shot){
  return shot.battleOwner||shot.owner||state.battle.owners.get(shot.source);
}
function battleShotContact(shot,amount=shot.damage||1){
  const source=battleProjectileOwner(shot);
  if(!source)return false;
  const x=shot.prevX??shot.x,y=shot.prevY??shot.y;
  let best=Infinity,victim;
  for(const unit of battleGrid.query((x+shot.x)/2,(y+shot.y)/2,160+(shot.r||6)+Math.hypot(shot.x-x,shot.y-y)/2)){
    if(!battleAlive(unit)||!battleOpposes(source,unit))continue;
    const t=bulletEntry(shot,unit,unit.size/2+(shot.r||6));
    if(t<best){best=t;victim=unit;}
  }
  if(!victim)return false;
  return battleHit(source,victim,amount);
}
function stepBattle(dt){
  const battle=state.battle;
  state.time+=dt;
  state.particles=state.particles.filter(p=>{
    p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
    return p.life>0;
  });
  state.remnants=state.remnants.filter(p=>state.time-p.born<2);
  state.floats.length=0;
  const units=battleUnits();
  battleGrid.rebuild(units);
  refreshSpatialIndexes();
  for(let i=state.enemies.length-1;i>=0;i--){
    const unit=state.enemies[i];
    if(!battleAlive(unit))continue;
    battleAct(unit,()=>update_enemyAI(dt,unit));
    if(!battleAlive(unit))continue;
    fitPlayerInArena(unit,state.arena);
    if(unit.type!=='kamikaze'&&(unit.type!=='juggernaut'||unit.jState==='dashing')){
      for(const other of battleGrid.query(unit.x,unit.y,180)){
        if(Math.hypot(unit.x-other.x,unit.y-other.y)<(unit.size+other.size)/2)battleHit(unit,other,1,.55);
      }
    }
  }
  update_enemySeparation(dt);
  for(const boss of livingBosses()){
    battleAct(boss,()=>updateBoss(dt,boss));
    if(boss._dying)continue;
    const pattern=PATTERN_BOSSES[boss.kind],shapes=pattern?patternShapes(boss):[];
    for(const layer of !pattern?boss.layers||[]:[])shapes.push(...scoreShapes(layerView(boss,layer)));
    for(const unit of units){
      if(!battleOpposes(boss,unit))continue;
      if(shapes.some(shape=>shape.live&&patternTouches(shape,unit)))battleHit(boss,unit,2,.44);
      else if(boss.charging||boss.state==='dash'||boss.chasing){
        const body=boss.pieces?boss.pieces.flatMap(piece=>piece.parts):[boss];
        if(body.some(q=>Math.hypot(q.x-unit.x,q.y-unit.y)<(q.size+unit.size)/2))battleHit(boss,unit,2,.4);
      }
      for(const ball of boss.balls)if(ball.state==='flying'&&Math.hypot(ball.x-unit.x,ball.y-unit.y)<ball.r+unit.size/2)battleHit(boss,unit,1,.4);
    }
  }
  battleGrid.rebuild(battleUnits());
  updateArenaHazards(dt);
  update_enemyProjectiles(dt);
  state.enemyBullets=state.enemyBullets.filter(shot=>!battleShotContact(shot));
  state.enemyDarts=state.enemyDarts.filter(shot=>{
    if(!battleAlive(shot.owner))return false;
    const target=battleTarget(shot.owner);
    if(target){const angle=angleTo(shot,target);shot.vx+=Math.cos(angle)*400*dt;shot.vy+=Math.sin(angle)*400*dt;}
    const scale=Math.min(1,240/(Math.hypot(shot.vx,shot.vy)||1));
    shot.vx*=scale;shot.vy*=scale;shot.prevX=shot.x;shot.prevY=shot.y;
    shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;shot.angle=Math.atan2(shot.vy,shot.vx);
    return !battleShotContact(shot,1);
  });
  state.iceZones=state.iceZones.filter(zone=>{
    zone.age+=dt;
    if(zone.age>=ICE_FALL&&zone.age<ICE_FALL+.09){
      for(const unit of battleGrid.query(zone.x,zone.y,180)){
        if(Math.hypot(zone.x-unit.x,zone.y-unit.y)<=45+unit.size/2&&battleHit(zone.battleOwner,unit,1,.45))unit.slowUntil=state.time+1.25;
      }
    }
    return zone.age<ICE_FALL+ICE_BURST;
  });
  state.cosmicZones=state.cosmicZones.filter(zone=>{
    zone.age+=dt;
    if(zone.age>=zone.windup&&zone.age<zone.off&&zone.type!=='nova'){
      const source=battle.owners.get(zone.source);
      for(const unit of units)if(cosmicContact(zone,unit))battleHit(source,unit,2,.45);
    }
    return zone.age<zone.duration;
  });
  const live=new Set([...battleUnits(),...livingBosses()].map(unit=>unit.team));
  if(live.size<2){
    battle.resultAt??=state.time+1.35;
    if(state.time>=battle.resultAt){battle.phase='result';battle.winner=live.values().next().value||'draw';}
  }else battle.resultAt=null;
}

function advanceBattle(dt){
  const battle=state.battle;
  if(battle.phase==='fight'&&!battle.paused){
    battle.stepDebt+=dt*battle.speed;
    while(battle.stepDebt>=1/60&&battle.phase==='fight'){
      stepBattle(1/60);
      battle.stepDebt-=1/60;
    }
  }
}
