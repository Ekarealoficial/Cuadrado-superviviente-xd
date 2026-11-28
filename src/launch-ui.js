'use strict';
function actNumeral(number){
  let result='';
  for(const [unit,glyph] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]){
    while(number>=unit){result+=glyph;number-=unit;}
  }
  return result;
}
const ACTS=[{version:'1.0',label:'Lanzamiento inicial',summary:'Primera versión pública de Cuadrado Superviviente XD.',description:'Cuadrado Superviviente XD es un juego de supervivencia y acción construido con formas geométricas. Tu cuadrado se mueve por una arena abierta mientras los enemigos se acercan, disparan o preparan ataques; apunta y dispara para abrirte paso, recoge experiencia y escoge mejoras para crear una combinación propia. Las cartas normales transforman tus disparos, defensa y movimiento, y las cartas especiales ofrecen habilidades activas que puedes asignar a cinco ranuras. Los jefes anuncian sus patrones y cambian de estrategia durante sus combates: aprende sus señales, busca espacios seguros y mantente en movimiento.\n\nElige Singleplayer para comenzar una partida individual, o Multijugador para compartir una sala con otras personas. En Extras puedes probar cartas y ataques en Sandbox, encadenar jefes con Bot Play en Boss Rush, sobrevivir a oleadas en Asedio Infinito, competir contra el reloj, afrontar modificadores en Caos Geométrico, jugar el desafío diario, medir tu desempeño en Duelo de jefes o avanzar por Persecución Infinita. En Combate puedes montar dos ejércitos y observar cómo se enfrentan. La experiencia está diseñada para teclado y ratón, y también incluye controles táctiles para móvil. Abre «Cómo jugar» desde el menú o durante una partida para consultar los controles, las cartas, las reliquias, el inventario y las señales de combate.'}];
const GUIDE=[
 ['↔','Movimiento','WASD o flechas. En móvil, mueve el joystick izquierdo.'],
 ['◎','Apuntar y disparar','Mantén el botón principal o mueve el joystick derecho. Con Rayo Láser, suelta para disparar.'],
 ['▣','Inventario y cartas','Pulsa E o Inventario. Las cartas normales se aplican al elegirlas. Asigna las especiales a una de las cinco ranuras.'],
 ['»','Dash y habilidades','Usa las teclas 1–5 o toca la ranura. Dash sale hacia tu puntero y consume una carga.'],
 ['◇','Experiencia y reliquias','Recoge orbes para subir de nivel. Cada reliquia de jefe también te deja elegir una carta entre tres.'],
 ['◌','Cancelación','Tus balas desgastan las enemigas. Una bala grande puede necesitar varios impactos pequeños.'],
 ['◈','Encuentros','Los avisos anticipan cada patrón. Tras los jefes individuales llegan duplas, tríos y grupos mayores.'],
 ['±','Vista y pausa','En móvil, + y − cambian el zoom. P abre el menú de partida. En línea el mundo sigue avanzando.']
];

const prefs=readLocal('preferences',{});
for(const k of Object.keys(visualPrefs))if(Number.isFinite(prefs[k]))visualPrefs[k]=clamp(prefs[k],0,1);
visualPrefs.music=Number.isFinite(prefs.music)?clamp(prefs.music,0,1):.3;
visualPrefs.musicEnabled=prefs.musicEnabled!==false;
GameMusic.setVolume(visualPrefs.music);GameMusic.setEnabled(visualPrefs.musicEnabled);
let launchDialog=false;
let activity=null;
function checkpointActivity(force=false){
  if(!activity||playMode==='menu'||state.waiting)return;
  if(!force&&state.time-activity.time<10&&!state.over)return;
  const stats=readLocal('stats',{}),count=k=>Number.isFinite(stats[k])?stats[k]:0;
  stats.sessions=count('sessions')+Number(!activity.started);activity.started=true;
  stats.time=count('time')+Math.max(0,state.time-activity.time);activity.time=state.time;
  const defeats=state.totalDefeats||0;
  stats.bosses=count('bosses')+Math.max(0,defeats-activity.defeats);activity.defeats=defeats;
  stats.level=Math.max(count('level'),state.level);stats.round=Math.max(count('round'),state.rush?.round||0);
  stats.wave=Math.max(count('wave'),state.extra?.cleared||0);stats.distance=Math.max(count('distance'),state.extra?.distance||0);
  writeLocal('stats',stats);if(state.over)activity=null;
}
function startActivity(){activity={started:false,time:0,defeats:0};}
function setupLaunchUI(){
  const el=id=>document.getElementById(id),dialog=el('launchDialog'),body=el('launchBody');
  let index=ACTS.length-1;
  function board(mark=false){
    const act=ACTS[index];if(mark)writeLocal('lastAct',act.version);
    el('newAct').hidden=readLocal('lastAct','')===ACTS.at(-1).version;
    el('actName').textContent='VERSIÓN '+act.version+(act.title?' — '+act.title.toUpperCase():'');
    el('actVersion').textContent='';el('actHeading').textContent=act.label?.toUpperCase()||'';el('actHeading').hidden=!act.label;el('actIntro').textContent=act.description||act.summary||'';
    el('actPrev').hidden=index===0;el('actNext').hidden=index===ACTS.length-1;
  }
  const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
  function button(text,fn){const b=node('button',text);b.onclick=fn;body.append(b);}
  function open(page){
    mouse.down=false;touchMove.x=touchMove.y=0;for(const k in keys)keys[k]=false;
    launchDialog=true;if(!dialog.open)dialog.showModal();body.replaceChildren();el('launchTitle').textContent=page;
    if(page==='Menú de partida'){
      button('Continuar',()=>dialog.close());button('Cómo jugar',()=>open('Cómo jugar'));button('Audio y efectos',()=>open('Audio y efectos'));
      button('Salir al menú',()=>{dialog.close();el('exit').click();});
    }else if(page==='Cómo jugar'){
      for(const [symbol,title,text] of GUIDE){const row=node('article','');row.className='guideRow';row.append(node('i',symbol),node('strong',title),node('p',text));body.append(row);}
    }else if(page==='Contenido del juego'){
      body.append(node('p',ACTS.at(-1).description));const list=node('ul','');
      for(const text of ['Singleplayer y salas multijugador.','Sandbox y modos Boss Rush, Asedio Infinito, Contrarreloj y Caos Geométrico.','Desafío diario, Duelo de jefes y Persecución infinita.','Dieciséis jefes, cartas acumulables, cinco ranuras especiales y Bot Play.'])list.append(node('li',text));body.append(list);
    }else if(page==='Audio y efectos'){
      for(const [k,label] of Object.entries({volume:'Volumen general',effects:'Efectos sonoros',music:'Música',shake:'Sacudidas de cámara',flash:'Destellos de pantalla',particles:'Partículas decorativas'})){
        const box=node('label',label),slider=node('input','');slider.type='range';slider.min=0;slider.max=100;slider.value=visualPrefs[k]*100;box.append(slider);body.append(box);
        slider.oninput=()=>{visualPrefs[k]=Number(slider.value)/100;writeLocal('preferences',visualPrefs);GameMusic.setVolume(visualPrefs.music);if(Sfx.master)Sfx.master.gain.value=.5*visualPrefs.volume*visualPrefs.effects;};
      }
      const toggle=node('input',''),label=node('label','Activar música');
      toggle.type='checkbox';toggle.checked=visualPrefs.musicEnabled;
      toggle.onchange=()=>{visualPrefs.musicEnabled=toggle.checked;GameMusic.setEnabled(toggle.checked);writeLocal('preferences',visualPrefs);};
      label.append(toggle);body.append(label);
    }else if(page==='Estadísticas'){
      const stats=readLocal('stats',{});for(const [k,name] of Object.entries({sessions:'Partidas',time:'Tiempo jugado',level:'Mayor nivel',bosses:'Jefes derrotados',round:'Ronda de Boss Rush',wave:'Oleada superada',distance:'Distancia récord'})){
        body.append(node('p',name+' · '+(k==='time'?clockText(stats[k]||0):stats[k]||0)));
      }
    }else if(page==='Créditos'){body.append(node('p','Un proyecto de Ekarealoficial, construido con JavaScript, Canvas 2D, Web Audio, Node.js y WebSocket.'),node('p','Gracias a quienes ponen a prueba las peleas. La coreografía geométrica toma inspiración de Just Shapes & Beats, Geometry Dash, Terraria, Hollow Knight, Touhou y The Binding of Isaac.'));}
    else {const act=ACTS[index];body.append(node('h3','VERSIÓN '+act.version+(act.title?' — '+act.title:'')),node('p',[act.label,act.summary].filter(Boolean).join('. ')));
      for(const [category,items] of Object.entries(act.changes||{})){if(!Array.isArray(items)||!items.length)continue;body.append(node('h4',category.toUpperCase()));const list=node('ul','');for(const change of items)list.append(node('li',change));body.append(list);}}
    if(playMode!=='menu'&&page!=='Menú de partida')button('Volver al menú de partida',()=>open('Menú de partida'));
  }
  board();el('actRead').onclick=()=>{board(true);open(el('actName').textContent);};
  el('actPrev').onclick=()=>{index--;board(true);};el('actNext').onclick=()=>{index++;board(true);};
  for(const b of document.querySelectorAll('[data-launch]'))b.onclick=()=>open(b.dataset.launch);
  el('launchClose').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{launchDialog=false;});
  window.addEventListener('keydown',e=>{if(playMode!=='menu'&&playMode!=='battle'&&!state.over&&e.key.toLowerCase()==='p'&&!e.repeat&&!sandboxTab){
    e.preventDefault();if(dialog.open)dialog.close();else open('Menú de partida');
  }});
  window.addEventListener('pagehide',()=>checkpointActivity(true));
}
window.addEventListener('DOMContentLoaded',setupLaunchUI);
