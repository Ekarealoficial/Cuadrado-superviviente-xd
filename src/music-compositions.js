'use strict';

// Motifs are relative to the tonic. A dash is a rest; harmonic values are chord roots.
function composition(title, genre, bpm, root, motif, counter, harmony, kit, instruments, meters=[4], bars=[4,8,8,4,8]){
  const notes=value=>value.split(' ').map(note=>note==='-'?null:Number(note));
  return {title,genre,bpm,root,motif:notes(motif),counter:notes(counter),harmony,kit,instruments,meters,bars};
}
const BOSS_MUSIC={
  boss:composition('Gran Malabarista','Electro-swing y breakbeat',134,50,'0 - 7 9 - 3 5 - 10 9 7 -','12 - 15 14 - 12 10 -',[0,5,2,7],'swing',['piano','brass','fm'],[4,4,3],[4,8,6,4,10]),
  worm:composition('Gusano Esmeralda','Drum and bass industrial',174,42,'0 0 - 3 2 0 7 - 6 3 2 -','12 - 14 18 17 - 15 12',[0,-2,-5,3],'dnb',['guitar','lead','reese']),
  singular:composition('Círculo Singular','Dark ambient y dubstep',142,37,'12 - - 13 - - 19 - 18 - - 15','0 - 6 - 1 7 - -',[0,1,-6,-5],'half',['choir','lead','fm'],[4],[6,8,8,6,8]),
  fractal:composition('Cuadrado Fractal','Breakcore y glitchcore',181,46,'0 12 - 6 15 3 - 17 16 - 7 2','19 - 8 20 4 - 13 3',[0,3,-2,-6],'break',['pluck','fm','reese'],[4,7,4,3],[4,6,8,3,10]),
  clock:composition('Reloj Roto','Metal progresivo',148,43,'0 - 0 7 6 - 3 2 0 - 5 1 -','14 13 - 10 12 - 7',[0,-1,3,-5],'metal',['guitar','piano','sub'],[7,5,4],[4,6,9,3,8]),
  crown:composition('Corona Vacía','Electrónica melódica',160,52,'0 4 7 11 12 14 11 7 9 12 16 14','19 16 12 9 - 7 11 14',[0,-3,-7,-5],'dnb',['piano','lead','sub']),
  beacon:composition('Faro de Aniquilación','Metal industrial y dubstep',146,38,'0 - 1 - 6 7 - 13 12 - 6 1','24 - 18 19 - 13 12 -',[0,1,-6,3],'half',['guitar','brass','fm']),
  twins:composition('Gemelos de Polaridad','Metal electrónico y drum and bass',168,47,'0 4 - 7 9 - 12 11','12 - 10 7 - 5 2 4',[0,-5,-2,-3],'dnb',['guitar','lead','reese'],[4,4,5]),
  heart:composition('Corazón Mecánico','Thrash industrial',174,40,'0 0 3 0 - 6 5 0 0 1 - 7 6 3','12 15 - 18 19 - 13 12',[0,-1,3,-2],'metal',['guitar','solo','reese'],[4,4,4,5],[4,8,8,3,10]),
  monolith:composition('Monolito Sísmico','Doom metal cinematográfico',83,38,'0 - - 7 - 6 - 3 - - 1 -','19 - - 18 15 - 12 -',[0,-5,1,-2],'doom',['guitar','brass','sub'],[4,6],[3,6,6,4,6]),
  dawn:composition('La Madre del Alba','Metal sinfónico y coro sacro',126,50,'0 - 7 12 - 14 15 19 - 17 14 12','7 10 - 15 14 - 19 17',[0,-4,-2,-5,1,-5],'sacred',['organ','choir','sub'],[6,6,4],[4,8,8,4,10]),
  prism:composition('Emperatriz Prismática','Hardcore y metal melódico',189,53,'0 7 12 16 19 21 19 16 14 17 21 24','24 23 21 17 19 16 - 12',[0,-2,-5,-7],'hard',['lead','solo','fm']),
  sovereign:composition('Gran Invocador','Death metal y orquesta oscura',168,41,'0 1 0 - 6 3 0 7 6 - 1 0','12 - 13 18 - 15 10 -',[0,-1,-6,-3],'metal',['guitar','choir','reese'],[4,5,4],[5,8,8,4,10]),
  channel:composition('CANAL CERO','Electro-funk y breakcore',143,48,'0 - 3 5 9 - 10 12 9 - 5 3','19 16 - 14 18 15 12 -',[0,5,3,7],'swing',['brass','pluck','fm'],[4,4,7],[4,6,9,4,10]),
  general:composition('La Última Orden','Marcha sinfónica industrial',117,45,'0 - 7 5 3 - 2 0 - 10 7 -','12 - 15 - 17 19 17 14',[0,-4,-2,-5],'march',['brass','solo','sub'],[4,4,6],[6,8,9,4,8]),
  frontier:composition('La Frontera Voraz','Metal industrial y breakcore',132,39,'0 0 - 6 1 0 7 - 3 0 1 -','12 18 13 19 - 15 14 12',[0,1,-5,-6],'metal',['guitar','lead','reese'],[4,5],[4,8,8,4,8])
};
const MUSIC_TRACKS={
  menu:composition('Menú principal','Synthwave melódico',108,50,'0 - 7 9 12 - 10 7','15 - 14 10 12 - 7 -',[0,-3,-5,-2],'swing',['piano','lead','sub']),
  extras:composition('Extras','Electrónica experimental',116,45,'0 5 - 9 7 - 14 12','19 - 16 - 14 12 - 7',[0,2,-3,-5],'swing',['pluck','fm','sub']),
  solo:composition('Singleplayer','Electrónica de acción',135,46,'0 - 7 5 3 - 10 12','12 15 - 17 19 - 14 12',[0,-5,-2,-3],'dnb',['lead','pluck','reese']),
  online:composition('Multijugador','Electrónica de club',126,48,'0 7 - 0 5 9 - 12','19 - 17 16 - 14 12 -',[0,5,-2,-5],'hard',['pluck','brass','fm']),
  sandbox:composition('Sandbox','Ambient',76,52,'7 - - 12 14 - 16 -','19 - 23 - 21 - 16 -',[0,-2,-5,2],'ambient',['piano','strings','sub'],[4,6],[4,6,6,4,6]),
  rush:composition('Boss Rush','Hardcore industrial',168,42,'0 1 5 6 7 - 12 10','18 17 - 15 13 12 10 -',[0,3,1,-5],'hard',['guitar','lead','fm']),
  siege:composition('Asedio Infinito','Metal electrónico',144,40,'0 - 3 0 7 6 - 5','12 19 - 17 22 19 - 15',[0,-3,-5,-2],'metal',['guitar','brass','reese'],[4,4,5]),
  trial:composition('Contrarreloj','Drum and bass',166,50,'0 2 7 9 - 7 4 2','12 16 19 - 21 19 16 14',[0,2,-5,-7],'dnb',['pluck','piano','sub']),
  chaos:composition('Caos Geométrico','Electrónica quebrada',154,43,'0 6 1 - 12 3 8 2','13 18 - 11 7 10 3 -',[0,6,1,-3],'break',['fm','pluck','reese'],[4,5,3,7]),
  daily:composition('Desafío Diario','Electrónica melódica',120,55,'0 - 4 9 7 - 12 14','16 12 9 - 7 5 - 2',[0,-3,-7,-5],'swing',['piano','pluck','sub']),
  duel:composition('Duelo de Jefes','Electrónica industrial',143,44,'0 - 7 - 8 7 3 1','12 15 - 17 20 19 17 -',[0,-5,1,-2],'half',['guitar','lead','fm']),
  pursuit:composition('Persecución Infinita','Breakcore y drum and bass',184,42,'0 0 3 0 7 5 10 7','12 10 15 14 19 17 15 12',[0,-2,-5,-7],'break',['lead','guitar','reese']),
  battlePrep:composition('Preparación de Combate','Ambient electrónico',92,45,'0 - - 7 - 10 - 12','19 - 17 14 - 15 - 12',[0,-3,-5,2],'ambient',['pluck','strings','sub']),
  combat:composition('Combate','Electrónica y metal sinfónico',146,44,'0 - 7 3 10 8 - 5','12 15 19 22 20 15 17 -',[0,-3,-5,1],'metal',['guitar','strings','reese']),
  victory:composition('Victoria','Fanfarria orquestal',112,53,'0 4 7 - 12 14 16 -','19 - 21 19 24 - 19 -',[0,5,-3,0],'march',['brass','strings','sub'],[4],[2,2,2,2,2]),
  defeat:composition('Derrota','Elegía ambiental',73,45,'12 - 10 - 7 - 3 -','15 - - 14 - 12 - 7',[0,-4,-2,-5],'ambient',['piano','choir','sub'],[4],[2,2,2,2,2]),
  results:composition('Resultados','Electrónica tranquila',99,48,'0 - 7 9 5 - 4 2','14 - 12 - 9 7 - 5',[0,2,-5,-3],'ambient',['pluck','strings','sub'])
};

const MUSIC_SECTIONS=['intro','theme','variation','bridge','climax'];
const MUSIC_SECTION_NAMES={intro:'Introducción',theme:'Primera fase',variation:'Segunda fase',bridge:'Puente',climax:'Fase avanzada',death:'Secuencia de muerte',chase:'Persecución',positive:'Polaridad positiva',negative:'Polaridad negativa'};
