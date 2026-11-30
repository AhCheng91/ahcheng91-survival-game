// Boot, fixed-step orchestration, state transitions, wave scoring, and the fifth dawn.
import { VIEW, MAP, CLOCK, UI, BUILD } from './config.js';
import { createWorld, clamp, distance, stepWorld, nearestNode } from './world.js';
import { createSurvivor, stepSurvivor } from './survivor.js';
import { stepCreatures, spawnWave } from './creatures.js';
import { createClock, stepClock } from './daynight.js';
import { craft, recipeAt, canPlace, place } from './crafting.js';
import { stepEffects } from './effects.js';
import { updateLights } from './lighting.js';
import { createAudio } from './audio.js';
import { createInput, emptyInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

export function createGame(seed=MAP.seed) {
  const game={
    seed,world:createWorld(seed),player:createSurvivor(),clock:createClock(),tick:0,
    camera:{x:MAP.spawn.x-VIEW.width/2,y:MAP.spawn.y-VIEW.height/2},
    screen:'play',panel:false,craftSelection:0,placement:null,pointer:{x:760,y:430,active:false},
    banner:null,notice:null,shake:0,emberTimer:0,prompt:'',shot:null,
  };
  updateLights(game);
  game.step=(input=emptyInput())=>stepGame(game,input);
  return game;
}

export function stepGame(game,input) {
  const dt=VIEW.step,w=game.world,p=game.player;
  w.events.length=0;
  game.pointer=input.pointer;
  if(input.actions.has('craft')) {game.panel=!game.panel;game.placement=null;}
  if(input.actions.has('escape')) {if(game.panel||game.placement){game.panel=false;game.placement=null;}else game.screen=game.screen==='paused'?'play':'paused';}
  if(input.actions.has('pause'))game.screen=game.screen==='paused'?'play':'paused';
  if(game.screen!=='play')return;
  if(game.panel) {
    if(input.slot>=0)craft(game,input.slot);
    if(input.actions.has('strike')) {const row=recipeAt(input.pointer.x,input.pointer.y);if(row>=0)craft(game,row);}
    return;
  }
  if(game.placement) {
    const ghost=game.placement;
    ghost.x=input.pointer.x+game.camera.x;ghost.y=input.pointer.y+game.camera.y;
    if(input.actions.has('rotate'))ghost.rotation=(ghost.rotation+Math.PI/2)%Math.PI;
    ghost.valid=canPlace(w,p,ghost.kind,ghost.x,ghost.y);
    if(input.actions.has('strike')) {place(game);input.actions.delete('strike');}
  }
  game.tick++;
  stepSurvivor(game,input,dt);
  stepWorld(w,p,dt);
  updateLights(game);
  const phaseEvent=stepClock(game.clock,w.beacon,dt);
  if(phaseEvent==='dusk')game.banner={title:'THE LONG DUSK',subtitle:'The hollow stir. Find a fire before the light leaves.',time:UI.bannerTime};
  if(phaseEvent==='night'&&!game.clock.wave) {spawnWave(game);game.clock.wave=true;game.banner={title:'KEEP THE FIRE ALIVE',subtitle:'The hollow wolves have found your scent.',time:3.2};}
  if(phaseEvent==='dawn') {
    w.stats.nights=game.clock.survived;
    for(const c of w.creatures)if(c.kind==='wolf')c.retreat=true;
    w.events.push({type:'dawn'});
    game.banner={title:game.clock.survived===CLOCK.nightsToWin?'THE FIFTH DAWN':'ANOTHER DAWN',subtitle:`${game.clock.survived} of 4 nights survived. The heath remembers.`,time:UI.bannerTime};
    if(game.clock.survived>=CLOCK.nightsToWin&&w.beacon.repaired) {game.screen='win';w.events.push({type:'win'});}
  }
  stepCreatures(game,dt);
  stepEffects(game,dt);
  for(const key of ['banner','notice'])if(game[key]){game[key].time-=dt;if(game[key].time<=0)game[key]=null;}
  if(p.hearts<=0)game.screen='over';
  const cx=p.x-VIEW.width/2+Math.cos(p.aim)*MAP.lookAhead,cy=p.y-VIEW.height/2+Math.sin(p.aim)*MAP.lookAhead;
  game.camera.x+=(clamp(cx,0,MAP.width-VIEW.width)-game.camera.x)*MAP.cameraLerp;
  game.camera.y+=(clamp(cy,0,MAP.height-VIEW.height)-game.camera.y)*MAP.cameraLerp;
  if(game.placement)game.prompt='Click to build   ·   R rotate   ·   Esc cancel';
  else if(distance(p,w.beacon)<140)game.prompt=w.beacon.repaired?(game.clock.phase==='night'||game.clock.phase==='dusk'?'E  Feed the beacon · 6 wood':'The beacon waits for nightfall.'):'B  Mend the beacon · 12 wood + 10 stone';
  else if(w.structures.some(s=>s.kind==='campfire'&&distance(p,s)<BUILD.fireInteract))game.prompt='E  Tend fire / cook meat   ·   F eat berries';
  else {const n=nearestNode(w,p);game.prompt=n?`E  ${n.kind==='tree'?'Chop wood':n.kind==='rock'?'Gather stone':'Gather berries'}   ·   B craft`:'E gather   ·   B craft   ·   Keep the beacon burning';}
}

const params=new URLSearchParams(location.search);
const parsedSeed=Number.parseInt(params.get('seed')??'1',10),seed=Number.isFinite(parsedSeed)?parsedSeed:MAP.seed;
const canvas=document.getElementById('game'),status=document.getElementById('status');
const renderer=createRenderer(canvas,seed),audio=createAudio(seed);
const input=createInput(canvas,()=>audio.start());
let game=createGame(seed),accumulator=0,last=0;
let shot=params.get('shot');
if(shot) {
  // Legacy screenshot names still resolve without changing the starter's hand-in manifest.
  shot=({start:'cover',play:'night',end:'craft'})[shot]||shot;
  game=stageShot(shot,seed,createGame);
  let paints=0;
  function paint(){renderer.draw(game);if(++paints<2)requestAnimationFrame(paint);else window.__shotReady=true;}
  requestAnimationFrame(paint);
} else {
  game=stageShot('title',seed,createGame);game.screen='title';
  status.textContent='Emberfall. Click or press Space to begin. Survive four nights and mend the beacon.';
  function frame(now) {
    requestAnimationFrame(frame);
    if(!last)last=now;
    accumulator=Math.min(VIEW.maxFrame,accumulator+(now-last)/1000);last=now;
    while(accumulator>=VIEW.step) {
      const controls=input.sample();
      if(['title','over','win'].includes(game.screen)) {
        if(['strike','roll','confirm'].some(k=>controls.actions.has(k))) {
          game=createGame(seed);status.textContent='The first day. Gather wood, stone and berries. B opens your workbench.';
          game.banner={title:'A SMALL FLAME IN A WIDE WORLD',subtitle:'Mend the beacon. Feed it at night. Survive to the fifth dawn.',time:6};
        }
      } else {
        const previous=game.screen,phase=game.clock.phase;
        game.step(controls);
        if(previous!==game.screen||phase!==game.clock.phase)status.textContent=game.screen==='over'?'The flame has gone out. Press Space to try again.':game.screen==='win'?'The fifth dawn. You kept the beacon burning.':`Day ${game.clock.day}, ${game.clock.phase}. ${game.player.hearts} hearts.`;
        for(const event of game.world.events)audio.play(event.type);
        audio.tick(VIEW.step,game.world.lights.some(l=>l.kind!=='lantern'&&distance(l,game.player)<180));
      }
      accumulator-=VIEW.step;
    }
    renderer.draw(game);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.screen==='play'){game.screen='paused';input.clear();}last=0;accumulator=0;});
  requestAnimationFrame(frame);
}

// A small transparent inspection surface, also useful for deterministic replay and accessibility tools.
window.emberfall={
  get state(){return game;},
  step(count,controls={}) {for(let i=0;i<count;i++){const sample={...emptyInput(),...controls};sample.actions=new Set(controls.actions||[]);game.step(sample);}renderer.draw(game);return {tick:game.tick,day:game.clock.day,phase:game.clock.phase,hearts:game.player.hearts};},
  restart(){game=createGame(seed);return game;},
};
window.__state=()=>{
  const {phase,day}=game.clock,{hearts,hunger}=game.player,{world}=game,{inventory}=world;
  return {phase,day,hearts,hunger,wolves:world.creatures.filter(c=>c.kind==='wolf').length,structures:world.structures.length,beacon:world.beacon.state,wood:inventory.wood};
};
