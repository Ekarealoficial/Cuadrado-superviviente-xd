'use strict';
const ICE_FALL=.65, ICE_BURST=.26;
const iceVictims=new WeakMap();
const LATE_ENEMIES=new Set(['piercer','prismWanderer','spectralCrown','gravityCore']);
function lateSatellite(e,index,count,spread=0){
  return polarPoint(e,e.size*(.53+spread),e.wob+index*TAU/count);
}
function updateLateEnemy(e,p,dt,travel,d){
  if(!LATE_ENEMIES.has(e.type))return false;
  e.hitFlash=Math.max(0,e.hitFlash-dt);e.wob+=dt*2.8;e.shootCd-=dt;
  const aim=Math.atan2(p.y-e.y,p.x-e.x);
  const move=(a,s)=>moveWithWalls(e,Math.cos(a)*s*travel,Math.sin(a)*s*travel,currentWalls);
  const fire=(a,s=270,r=5,origin=e)=>state.enemyBullets.push({...point(origin),vx:Math.cos(a)*s,vy:Math.sin(a)*s,r,tint:e.color,life:4,damage:1,streak:true,triangle:e.type==='prismWanderer'});
  if(e.type==='piercer'){
    if(e.phase==='aim'){
      e.phaseTimer-=dt;
      if(e.phaseTimer<=0){e.phase='dash';e.phaseTimer=.34;spawnParticles(e.x,e.y,12,'#82ffff');}
    }else if(e.phase==='dash'){
      move(e.heading,880);e.phaseTimer-=dt;
      if(state.time>(e.trailAt||0)){spawnParticles(e.x,e.y,2,'#66ffff',.45);e.trailAt=state.time+.035;}
      if(e.phaseTimer<=0){for(let i=0;i<6;i++)fire(i*TAU/6,255,5);e.phase='recover';e.phaseTimer=.48;}
    }else if(e.phase==='recover'){
      e.phaseTimer-=dt;if(e.phaseTimer<=0){e.phase='hunt';e.shootCd=1.25;}
    }else{
      e.heading=aim+Math.sin(e.wob*2)*.22;move(e.heading,e.speed);
      if(d<650&&e.shootCd<=0){e.heading=aim;e.phase='aim';e.phaseTimer=.42;spawnParticles(e.x,e.y,7,'#54fafa');bossCue('piercerWindup',e);}
    }
  }else if(e.type==='prismWanderer'){
    if(e.phase==='split'){
      e.phaseTimer-=dt;
      if(e.phaseTimer<=0){
        for(let i=0;i<3;i++){
          const origin=lateSatellite(e,i,3,.56),angle=e.heading+(i-1)*.46;
          for(let j=-1;j<=1;j++)fire(angle+j*.13,285+20*i,6,origin);
        }
        e.phase='orbit';e.shootCd=2.1;
      }
    }else{
      const tangent=aim+Math.PI/2+Math.sin(e.wob)*.18;
      move(d>410?aim+.82:d<285?aim+2.55:tangent,e.speed);
      if(e.shootCd<=0&&d<720){
        e.volley=(e.volley||0)+1;
        if(e.volley%3){for(let i=-2;i<=2;i++)fire(aim+i*.16,290,6);e.shootCd=1.25;}
        else{e.heading=aim;e.phase='split';e.phaseTimer=.56;spawnParticles(e.x,e.y,8,'#f49cff');bossCue('prismSplit',e);}
      }
    }
  }else if(e.type==='spectralCrown'){
    if(d>330)move(aim,e.speed*.72);
    if(e.phase==='volley'){
      e.phaseTimer-=dt;
      if(e.phaseTimer<=0){
        const ring=e.ring||0,count=14,gap=Math.floor((e.volley||0)%count);
        for(let i=0;i<count;i++)if(i!==gap&&i!==(gap+1)%count){
          const origin=ring===2?lateSatellite(e,i%8,8,.42):e;
          fire(e.heading+i*TAU/count+ring*.24,195+ring*35,5,origin);
        }
        e.ring=ring+1;e.phaseTimer=.23;
        if(e.ring===3){e.volley=(e.volley||0)+1;e.phase='drift';e.shootCd=2.45;}
      }
    }else if(e.shootCd<=0&&d<850){e.heading=aim;e.phase='volley';e.ring=0;e.phaseTimer=.62;bossCue('crownVolley',e);}
  }else{
    if(d>350)move(aim,e.speed);
    const charging=e.phase==='surge',radius=charging?245:164,force=charging?185:38;
    const pull=target=>{
      const dx=e.x-target.x,dy=e.y-target.y,range=Math.hypot(dx,dy);
      if(range<1||range>=radius)return null;
      return {x:dx/range*force*(1-range/radius),y:dy/range*force*(1-range/radius)};
    };
    const pullPlayer=p=>{const v=pull(p);if(v)moveWithWalls(p,v.x*dt,v.y*dt,currentWalls);};
    if(state.battle){
      for(const unit of battleGrid.query(e.x,e.y,radius))if(battleOpposes(e,unit))pullPlayer(unit);
    }else for(const player of roomTargets.length?roomTargets:[p])pullPlayer(player);
    for(const shot of bulletGrid.query(e.x,e.y,radius)){
      const v=pull(shot);if(v){shot.vx+=v.x*dt*3;shot.vy+=v.y*dt*3;}
    }
    if(charging){
      e.phaseTimer-=dt;
      if(e.phaseTimer<=0){
        for(let i=0;i<20;i++)if(i%5>1)fire(e.heading+i*TAU/20,285,6);
        e.phase='drift';e.shootCd=2.6;spawnParticles(e.x,e.y,16,'#ffbb77');bossCue('gravityBurst',e);
      }
    }else if(e.shootCd<=0&&d<780){e.phase='surge';e.phaseTimer=1.8;e.heading=aim-.2;bossCue('gravitySurge',e);}
  }
  if(!state.battle&&d>Math.max(W,H)+1000)state.enemies.splice(state.enemies.indexOf(e),1);
  return true;
}
function updateExpansionEnemy(e,p,dt,travel,d){
  if(updateLateEnemy(e,p,dt,travel,d))return true;
  if(['pulseRing','erratic','twinCannon','rebound'].includes(e.type)){
    updateAdvancedEnemy(e,p,dt,travel,d);
    if(!state.battle&&d>Math.max(W,H)+900)state.enemies.splice(state.enemies.indexOf(e),1);
    return true;
  }
  if(!['cannon','tackler','frostMage'].includes(e.type))return false;
  const a=Math.atan2(p.y-e.y,p.x-e.x);
  function walk(angle,speed){moveWithWalls(e,Math.cos(angle)*speed*travel,Math.sin(angle)*speed*travel,currentWalls);}
  e.hitFlash=Math.max(0,e.hitFlash-dt);
  e.shootCd-=dt;
  if(e.type==='tackler'){
    e.phase ||= 'group';
    if(e.phase==='group'){
      const ally=enemyGrid.query(e.x,e.y,360).find(v=>v!==e && v.type==='tackler' && (!state.battle||e.team===v.team));
      walk(ally?Math.atan2(ally.y-e.y,ally.x-e.x):a,e.speed);
      if(e.shootCd<=0 && d<700){e.remaining=4+Math.floor(gameRandom()*2);e.phase='aim';e.heading=a;e.shootCd=.42;}
    }else if(e.phase==='aim'){
      if(e.shootCd<=0){e.phase='rush';e.shootCd=.19;}
    }else{
      walk(e.heading,880);
      if(e.shootCd<=0){
        if(--e.remaining){e.phase='aim';e.heading=a;e.shootCd=.32;}
        else{e.phase='group';e.shootCd=2.4;}
      }
    }
  }else{
    if(d>420)walk(a,e.speed);
    else if(d<250)walk(a,-e.speed*.65);
    if(e.type==='cannon'){
      if(!e.charging && d<720 && e.shootCd<=0){e.charging=true;e.heading=a;e.shootCd=1.15;}
      if(e.charging && e.shootCd<=0){
        const dx=Math.cos(e.heading),dy=Math.sin(e.heading);
        state.enemyBullets.push({x:e.x+dx*30,y:e.y+dy*30,vx:dx*350,vy:dy*350,r:13,life:3,damage:3});
        spawnParticles(e.x+dx*29,e.y+dy*29,12,e.color);Sfx.play('explode',100);
        e.charging=false;e.shootCd=3.5;
      }
    }else if(e.shootCd<=0 && d<700){
      const start=gameRandom()*TAU;
      for(let i=0;i<4;i++){
        const r=i?gameRand(60,140):0,ang=start+i*TAU/3;
        state.iceZones.push({x:p.x+r*Math.cos(ang),y:p.y+r*Math.sin(ang),age:0});
      }
      e.shootCd=3.6;
    }
  }
  if(!state.battle&&d>Math.max(W,H)+900)state.enemies.splice(state.enemies.indexOf(e),1);
  return true;
}
function inversionVisible(b){
  return Math.abs(b.x-state.cam.x)<=(state.viewWidth||W)/(2*state.cam.zoom) &&
    Math.abs(b.y-state.cam.y)<=(state.viewHeight||H)/(2*state.cam.zoom);
}
function invertProjectiles(){
  const p=state.player;
  const visible=inversionVisible;
  if(p.anchor)p.anchor.held=p.anchor.held.filter(s=>{
    if(!visible(s))return true;
    const angle=Math.atan2(s.y-p.y,s.x-p.x);
    if(s.dart)state.darts.push({type:'explosive',inverted:true,x:s.x,y:s.y,state:'follow',bob:0,angle,target:null});
    else spawnBullet(s.x,s.y,angle,650,{radius:s.r,inverted:true,homing:true,inheritedDamage:s.damage});
    return false;
  });
  for(const b of state.bullets)if(visible(b)){b.homing=true;b.inverted=true;}
  for(const bomb of state.bossBombs.filter(b=>!b.exploded && visible(b))){
    spawnBullet(bomb.x,bomb.y,p.angle,520,{inverted:true,homing:true,radius:12,damage:5});
    state.bossBombs.splice(state.bossBombs.indexOf(bomb),1);
  }
  for(const boss of livingBosses())for(const ball of boss.balls)if(ball.state==='flying' && visible(ball)){
    spawnBullet(ball.x,ball.y,Math.atan2(-ball.vy,-ball.vx),600,{inverted:true,homing:true,radius:16,damage:7});
    ball.state='returning';
  }
  state.enemyBullets=state.enemyBullets.filter(b=>{
    if(!visible(b))return true;
    const {cancelHP,cancelHit,inward,release,curve,source,...converted}=b;
    state.bullets.push({...converted,prevX:b.x,prevY:b.y,vx:-b.vx,vy:-b.vy,inverted:true,homing:true,damage:b.damage||1,bounces:0,dupli:0,venom:p.venom||0});
    return false;
  });
  state.enemyDarts=state.enemyDarts.filter(d=>{
    if(!visible(d))return true;
    state.darts.push({type:'explosive',inverted:true,x:d.x,y:d.y,state:'follow',bob:0,angle:d.angle,target:null});
    return false;
  });
}
function activateExpansion(id){
  const sc=state.specialCards[id],p=state.player;
  if(!sc?.charges)return;
  sc.charges--;if(sc.cooldown<=0)sc.cooldown=sc.cooldownMax;
  const n=sc.totalCards,aim=getWorldMouse(),a=Math.atan2(aim.y-p.y,aim.x-p.x);
  p.cast={id,born:state.time};
  if(GEOMETRY_SPECIALS.some(c=>c[0]===id))castGeometry(id,p,n,aim);
  else if(id==='kame'){
    (p.beam ||= []).push({a,end:state.time+.45});
  }else if(id==='activeHeal'){
    if(state.halfHearts>=state.maxHalfHearts)state.blueHealth+=n+1;
    else state.halfHearts=Math.min(state.maxHalfHearts,state.halfHearts+n+1);
  }else if(id==='reverse')invertProjectiles();
  else if(id==='plasma')p.plasma={r:p.size/2+47+12*(n-1),damage:5+3*(n-1),end:state.time+6};
  else {
    const end=state.time+2+n;
    if(end>state.stopUntil){state.stopStarted=state.time;state.stopUntil=end;}
  }
  spawnParticles(p.x,p.y,22,SPECIAL_CARDS.find(c=>c.id===id).color);
  Sfx.play(id==='kame'?'laser':'blink',80);
}
function expansionHit(e,damage){
  if(e._dying || e.state==='final')return;
  if(e.training)e.training.procs++;
  hurtTarget(e,damage*attackMultiplier(e));e.hitFlash=.14;
  if(e.hp<=0)finishTarget(e);
}
function updateExpansion(dt,worldStep){
  const p=state.player;
  if(p.plasma?.end<=state.time)p.plasma=null;
  if(state.stopUntil>state.time){
    for(const b of p.beam||[])b.end+=dt;
    return;
  }
  updateGeometryCards(p,dt);
  if(p.beam){
    p.beam=p.beam.filter(b=>b.end>state.time);
    for(const beam of p.beam){
      const hit=(e,r)=>laserHits(e.x,e.y,r,p.x,p.y,beam.a,32,1100);
      for(const e of state.enemies.slice())if(hit(e,e.size/2))expansionHit(e,KAME_DPS*dt);
      for(const boss of bossTargets()){
        if(hit(boss,boss.size/2))expansionHit(boss,KAME_DPS*dt);
        else if(boss.balls?.some(ball=>ball.state!=='attached' && hit(ball,ball.r)))
          expansionHit(boss,KAME_DPS*dt*BALANCE.ballDamage);
      }
    }
  }
  if(worldStep){
    for(const z of state.iceZones)z.age+=dt;
    state.iceZones=state.iceZones.filter(z=>z.age<ICE_FALL+ICE_BURST);
  }
  for(const z of state.iceZones){
    if(z.age<ICE_FALL || z.age>=ICE_FALL+.09 || p.plasma || Math.hypot(z.x-p.x,z.y-p.y)>=45+p.size/2)continue;
    const hit=iceVictims.get(z)||new WeakSet();
    if(hit.has(p))continue;
    hit.add(p);iceVictims.set(z,hit);
    p.iceUntil=state.time+1.25;damagePlayer(1);
  }
}
function repelPlasma(){
  const p=state.player,s=p.plasma;if(!s)return;
  for(const e of state.enemies.concat(bossTargets())){
    const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy),r=s.r+e.size/2;
    if(d>=r)continue;
    e.x=p.x+(d?dx/d:1)*r;e.y=p.y+(d?dy/d:0)*r;
    if(!(e.plasmaHit>state.time)){e.plasmaHit=state.time+.35;expansionHit(e,s.damage);}
  }
  for(const b of [...state.enemyBullets,...livingBosses().flatMap(b=>b.balls).filter(ball=>ball.state==='flying')]){
    reflectPlasmaShot(p,s,b);
  }
}
function reflectPlasmaShot(p,s,b){
  const dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy),r=s.r+b.r;
  if(d>=r)return false;
  const nx=d?dx/d:1,ny=d?dy/d:0,dot=nx*b.vx+ny*b.vy;
  if(dot<0){b.vx-=2*dot*nx;b.vy-=2*dot*ny;delete b.inward;}
  b.x=p.x+nx*r;b.y=p.y+ny*r;
  s.flare={a:Math.atan2(ny,nx),end:state.time+.18};
  b.prevX=b.x;b.prevY=b.y;
  return true;
}
