'use strict';
const SHOT_INK={returnShot:'#75fff5',starTide:'#ceacff',omega:'#ff9470',tide:'#62b9ff',anchor:'#9cdcff',army:'#bc91ff',needles:'#ffe68a'};
function drawSinger(c){
  const q=c.performer,t=c.age,active=t>=3&&t<4.5,reach=singerReach();
  const beat=Math.max(0,c.note-1);
  const pulse=1-clamp((t-SINGER_TIMES[beat])/.34,0,1);
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(c.angle);
  if(t>2.5&&t<3){
    ctx.setLineDash([12,8]);ctx.strokeStyle='#ffd273';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(reach,0);ctx.stroke();ctx.setLineDash([]);
  }
  if(active){
    const width=52*(1+.15*(c.n-1)),glow=ctx.createLinearGradient(0,-width/2,0,width/2);
    glow.addColorStop(0,'#bd762500');glow.addColorStop(.25,'#e5a84170');
    glow.addColorStop(.5,'#fff4bcdb');glow.addColorStop(.75,'#e5a84170');glow.addColorStop(1,'#bd762500');
    ctx.fillStyle=glow;ctx.fillRect(0,-width/2,reach,width);
    ctx.strokeStyle='#fff5d8';ctx.lineWidth=2;
    for(let i=0;i<34;i++){
      const x=(i*reach/34+(t-3)*960)%reach,amp=width*(.39+.11*Math.sin(x*.04-t*17));
      ctx.globalAlpha=.25+.55*(1-x/reach);
      ctx.beginPath();ctx.ellipse(x,0,Math.min(24,width*.35),amp,0,0,TAU);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  ctx.translate(-5,-4*Math.sin(t*10));ctx.rotate(-c.angle+Math.sin(t*9)*.13+(t>4.5?.4:0));
  ctx.shadowColor='#ffb55d';ctx.shadowBlur=19;ctx.fillStyle='#64391e';ctx.strokeStyle='#ffd28b';ctx.lineWidth=3;
  ctx.fillRect(-13,-13,26,26);ctx.strokeRect(-13,-13,26,26);ctx.shadowBlur=0;
  ctx.fillStyle='#fff5cf';ctx.fillRect(-8,-6,4,4);ctx.fillRect(4,-6,4,4);
  ctx.fillRect(-5,4,10,2+pulse*4);
  for(let i=0;i<3;i++){
    const phase=(t*1.9+i/3)%1;
    strokeRing(0,0,18+phase*(18+t*5),i===1?'#ffbe60':'#fff2bd',1.7*(1-phase)+.6,-.84,.84);
  }
  ctx.rotate(c.angle);
  for(let i=Math.max(0,beat-2);i<=beat;i++){
    const age=t-SINGER_TIMES[i];
    if(age<0||age>.9)continue;
    ctx.globalAlpha=1-age/.9;ctx.fillStyle=i%2?'#fff5cd':'#ffc674';
    ctx.font='bold 15px system-ui';ctx.fillText(i%2?'♪':'♫',Math.sin(i*2)*24,-19-age*39);
  }
  ctx.restore();
}
function drawGeometryCards(p){
  for(const c of p.actCasts||[])if(c.id==='singer'&&c.performer)drawSinger(c);
  if(p.nearby||p.survivalUntil>state.time){ctx.save();ctx.translate(p.x,p.y);etchedSquare(p.size/2+3,0,p.nearby?'#ffa3b5':'#88ffb1',2);ctx.restore();}
  if(p.survivalUntil>state.time){ctx.save();ctx.strokeStyle='#91f4a4';for(let i=1;i<=3;i++){ctx.globalAlpha=.38/i;
    ctx.strokeRect(p.x-p.vx*i*.035-p.size/2,p.y-p.vy*i*.035-p.size/2,p.size,p.size);}ctx.restore();}
  if(p.capacitor&&p.fireTime)for(let i=0;i<4;i++){const q=polarPoint(p,p.size*.75,state.time*(p.fireTime>=2?7:2)+i*TAU/4);ctx.fillStyle='#ffff9a';ctx.fillRect(q.x-2,q.y-2,4,4);}
  for(const c of p.actCasts||[]){
    if(c.id==='nullArc'){
      if(c.age<.52){
        const swing=c.age<.2?-.35-.55*c.age/.2:-.9+1.9*clamp((c.age-.2)/.22,0,1);
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(c.angle);ctx.rotate(swing);ctx.translate(p.size*.3,0);
        ctx.shadowColor='#75ffff';ctx.shadowBlur=22;ctx.fillStyle='#b9ffff';ctx.strokeStyle='#c19aff';ctx.lineWidth=4;
        ctx.beginPath();ctx.moveTo(-8,-10);ctx.lineTo(91,-4);ctx.lineTo(122,0);ctx.lineTo(91,4);ctx.lineTo(-8,10);ctx.closePath();ctx.fill();ctx.stroke();ctx.shadowBlur=0;
        ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(112,0);ctx.stroke();
        ctx.strokeStyle='#d9aaff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-13,-19);ctx.lineTo(-13,19);ctx.stroke();
        ctx.restore();
      }
      for(const a of c.arcs)for(const [ink,w] of [['#55edea',9],['#fff',3]])strokeRing(a.x,a.y,a.radius,ink,w,c.angle-a.spread,c.angle+a.spread);
      if(c.age>.2&&c.age<.42){ctx.save();ctx.globalAlpha=.35;ctx.strokeStyle='#aaffff';ctx.lineWidth=18*(1-(c.age-.2)/.22);ctx.beginPath();ctx.arc(p.x,p.y,110,c.angle-.65,c.angle+.65);ctx.stroke();ctx.restore();}
    }
    if(c.id==='omega'){
      const r=36*(1+.12*(c.n-1)),q=polarPoint(p,p.size/2+r*.7,c.angle);
      ctx.save();ctx.translate(q.x,q.y);
      for(let i=0;i<3;i++)etchedSquare(r*(.2+.8*c.age)*(1-i*.24),c.age*(3+i*.6),i===2?'#fff':'#ff9e87',5-i);
      for(let i=0;i<8;i++){const a=i*TAU/8+c.age*2,f=(1-(c.age+i*.173)%1)*r*2.4;disk(Math.cos(a)*f,Math.sin(a)*f,2.5,'#ffdbb0');}
      ctx.restore();
    }
    if(c.id==='resNet'&&c.nodes.length){
      ctx.save();
      for(const [ink,width] of [['#ad62ff5e',12],['#c59bff',5],['#fff7ff',2]]){
        ctx.beginPath();ctx.moveTo(c.nodes[0].x,c.nodes[0].y);
        for(const q of c.nodes)ctx.lineTo(q.x,q.y);ctx.closePath();ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke();
      }
      for(let i=0;i<c.nodes.length;i++){
        const q=mixPoint(c.nodes[i],c.nodes[(i+1)%c.nodes.length],(c.age*2+i*.51)%1);
        disk(q.x,q.y,3,'#fff');
      }
      ctx.restore();
    }
    for(const q of c.nodes){strokeRing(q.x,q.y,7+2*Math.sin(c.age*8),'#c9aaff',2);disk(q.x,q.y,3,'#fff');}
  }
  if(p.crush){
    const c=p.crush,t=clamp((c.age-1)/.5,0,1),r=c.r*(1-t*.9);
    ctx.save();ctx.translate(c.x,c.y);ctx.rotate(Math.sin(c.age*55)*t*.08);
    etchedSquare(r,0,'#ff77cf',3+5*t);etchedSquare(r*.91,0,'#ffe0f6',1.5);ctx.restore();
    if(t>0)for(const e of state.enemies.concat(bossTargets())){
      if(Math.max(Math.abs(c.x-e.x),Math.abs(c.y-e.y))<c.r)energyLine(e,c,'#ff8ad28a',1+2*t);
    }
  }
  if(p.kinetic && Math.hypot(p.vx||0,p.vy||0)>15){
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.vy,p.vx));ctx.strokeStyle=p.movingTime>=2?'#baffe3':'#5b9c96';ctx.lineWidth=2;
    for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(-p.size/2-2,i*6);ctx.lineTo(-p.size/2-(p.movingTime>=2?30:12)+5*Math.abs(i),i*6);ctx.stroke();}ctx.restore();
  }
  if(p.army)for(let i=0;i<p.army.n;i++){
    const q=replicaOrbit(p,i,p.army.n);
    ctx.save();ctx.translate(q.x,q.y);const r=p.size/2;ctx.globalAlpha=.47;ctx.fillStyle=p.color||rules.color;ctx.fillRect(-r,-r,r*2,r*2);etchedSquare(r,0,'#da9bff',3);
    if(p.replicaShields||p===state.player&&state.shields.length)strokeRing(0,0,r+9,'#c99eff',2);
    ctx.globalAlpha=.20;ctx.translate(-6,5);etchedSquare(r,0,'#b79cff',2);ctx.restore();
  }
  if(p.army?.kits)for(const kit of p.army.kits){
    ctx.save();ctx.globalAlpha=.6;
    for(const drone of kit.drones){
      ctx.save();ctx.translate(drone.x,drone.y);ctx.rotate(drone.angle||0);
      etchedSquare(6,Math.PI/4,'#d1a3ff',2);ctx.fillStyle='#fff';ctx.fillRect(2,-1,8,2);ctx.restore();
    }
    for(const dart of kit.darts){
      ctx.save();ctx.translate(dart.x,dart.y);ctx.rotate(dart.angle||0);ctx.fillStyle='#e0b8ff';
      ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-7,5);ctx.lineTo(-3,0);ctx.lineTo(-7,-5);ctx.closePath();ctx.fill();ctx.restore();
    }
    ctx.restore();
  }
  if(p.anchor){
    for(let i=0;i<6;i++)for(const dir of [-1,1]){const a=i*TAU/6+state.time*dir;strokeRing(p.x,p.y,p.anchor.r+(dir===1?0:-6),dir===1?'#76acff':'#bdefff',2,a,a+.73);}
    for(const q of p.anchor.held){disk(q.x,q.y,q.r,'#6fa9de');disk(q.x-1,q.y-2,2,'#e6ffff');}
  }
  if(p.needles)for(let i=0;i<p.needles.n;i++){
    const c=p.needles,q=satellite(p,i,c.n,(p.size/2+45)*clamp(c.time/.33,0,1),c.angle);strokeRing(q.x,q.y,6,'#ffda6b',2);disk(q.x,q.y,3,'#fff8d8');
  }
  for(const z of p.geometryFX||[]){
    const t=clamp((state.time-z.born)/.65,0,1);ctx.save();ctx.globalAlpha=1-t;
    const color=GEOMETRY_NORMALS.find(c=>c[0]===z.kind)?.[3]||GEOMETRY_SPECIALS.find(c=>c[0]===z.kind)?.[4]||'#fff';
    if(z.to){
      const dx=z.to.x-z.x,dy=z.to.y-z.y,d=Math.hypot(dx,dy)||1;ctx.strokeStyle=color;ctx.lineWidth=2.7;ctx.beginPath();ctx.moveTo(z.x,z.y);
      for(let k=1;k<=8;k++){const n=k===8?0:Math.sin(k*9+Math.floor(t*5))*9;const x=z.x+dx*k/8+n*dy/d,y=z.y+dy*k/8-n*dx/d;ctx.lineTo(x,y);if(k%3===0){ctx.lineTo(x-dy/d*13,y+dx/d*13);ctx.moveTo(x,y);}}ctx.stroke();
    }else{
      ctx.translate(z.x,z.y);const r=Math.max(.01,z.r*Math.sqrt(t));
      if(z.kind==='crush'||z.kind==='omega')etchedSquare(r,0,color,4);else strokeRing(0,0,r,color,3*(1-t)+1);
      for(let i=0;i<14;i++){ctx.rotate(TAU/14);ctx.fillStyle=color;ctx.fillRect(r+5*t,-2,4,3);}
    }ctx.restore();
  }
}
// Draw each emblem in the destination canvas so inventory, pickups and desktop cards match.
function paintGeometryIcon(g,id,s){
  const path=(points,close=false)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x*s,y*s):g.moveTo(x*s,y*s));if(close)g.closePath();g.stroke();};
  const ring=(x,y,r)=>{g.beginPath();g.arc(x*s,y*s,r*s,0,TAU);g.stroke();};
  const box=(x,y,r)=>g.strokeRect((x-r)*s,(y-r)*s,2*r*s,2*r*s);
  g.lineWidth=Math.max(1.5,s*.13);
  if(id==='refract'){path([[-.9,.68],[0,-.52],[.85,.2]]);path([[-.4,-.65],[.7,-.65]]);}
  else if(id==='compression'){ring(.35,0,.4);path([[-.92,-.3],[-.24,-.13]]);path([[-.92,.3],[-.24,.13]]);}
  else if(id==='capacitor'){box(0,0,.6);path([[-.2,-.4],[.14,-.1],[-.12,.12],[.2,.4]]);}
  else if(id==='saturation'){box(0,0,.29);for(let i=0;i<5;i++){g.rotate(TAU/5);ring(.74,0,.12);}}
  else if(id==='returnShot'){ring(0,0,.58);path([[-.7,-.55],[-.7,0],[-.2,-.08]]);}
  else if(id==='dashPulse'||id==='nullArc'){for(let i=1;i<=3;i++){g.beginPath();g.arc(-s*.45,0,s*i*.44,-.8,.8);g.stroke();}}
  else if(id==='survival'){box(.24,0,.4);for(let i=-1;i<=1;i++)path([[-.9,.28*i],[-.38,.28*i]]);}
  else if(id==='omega'){box(0,0,.7);box(0,0,.4);ring(0,0,.17);}
  else if(id==='resNet'){path([[0,-.7],[.7,.4],[-.7,.4]],true);for(let i=0;i<3;i++){ring(0,-.7,.14);g.rotate(TAU/3);}}
  else if(id==='starTide'){for(let i=0;i<6;i++){g.rotate(TAU/6);ring(.7,0,.12);path([[.2,0],[.47,0]]);}}
  else if(id==='mini'||id==='giant'){
    box(0,0,id==='mini'?.28:.52);
    for(let i=0;i<4;i++){g.rotate(TAU/4);const d=id==='mini'?-.22:.19,k=id==='mini'?.66:.9;path([[k+d,k],[k,k],[k,k+d]]);path([[k-d,k-d],[k,k]]);}
  }else if(id==='resonance'){ring(0,0,.29);ring(0,0,.61);for(let i=0;i<4;i++){g.rotate(TAU/4);box(.88,0,.08);}}
  else if(id==='kinetic'||id==='persist'){for(let i=0;i<3;i++){const x=-.7+i*.46;path([[x,-.53],[x+.4,0],[x,.53]]);}if(id==='persist')ring(.64,0,.22);}
  else if(id==='chain'){path([[-.9,.35],[-.3,-.45],[-.12,.05],[.55,-.6],[.33,-.1],[.9,-.38]]);ring(-.82,.42,.13);ring(.8,-.45,.13);}
  else if(id==='tide'){for(let i=-2;i<=2;i++){const a=-Math.PI/2+i*.33;path([[0,.65],[.86*Math.cos(a),.65+1.2*Math.sin(a)]]);}}
  else if(id==='reaction'){path([[0,-.86],[.71,-.5],[.58,.3],[0,.85],[-.58,.3],[-.71,-.5]],true);path([[-.88,.02],[-.25,.02],[0,-.31],[.2,.29],[.37,0],[.9,0]]);}
  else if(id==='crush'){box(0,0,.85);g.rotate(Math.PI/4);box(0,0,.36);for(let i=0;i<4;i++){g.rotate(TAU/4);path([[.45,0],[.91,0]]);}}
  else if(id==='army'){box(-.4,-.35,.4);box(.35,-.22,.4);box(0,.34,.47);}
  else if(id==='anchor'){ring(0,0,.84);ring(0,0,.14);path([[0,-.62],[0,0],[.39,.23]]);}
  else if(id==='needles'){ring(0,0,.47);for(let i=0;i<8;i++){g.rotate(TAU/8);path([[.5,0],[.91,0]]);ring(.7,0,.075);}}
}
