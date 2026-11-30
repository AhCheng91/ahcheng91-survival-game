// Four seeded tableaux, rehearsed with the real fixed-step simulation and a small scripted pilot.
import { UI } from './config.js';
import { emptyInput } from './input.js';
import { makeNode, makeCreature, distance } from './world.js';
import { craft, place, equip } from './crafting.js';
import { setPhase } from './daynight.js';
import { updateLights } from './lighting.js';

function tick(game,actions=[],x=0,y=0,pointer=null) {
  const controls=emptyInput();controls.actions=new Set(actions);controls.x=x;controls.y=y;
  if(pointer)controls.pointer={...pointer,active:true};
  game.step(controls);
}
function wait(game,steps) {for(let i=0;i<steps;i++)tick(game);}
function walkTo(game,target) {
  for(let i=0;i<420&&distance(game.player,target)>12;i++) {
    const dx=target.x-game.player.x,dy=target.y-game.player.y,d=Math.hypot(dx,dy)||1;
    tick(game,[],dx/d,dy/d);
  }
  wait(game,18);
}

function rehearse(seed,createGame) {
  const g=createGame(seed),w=g.world;
  // The pilot follows an abandoned provision trail, collecting through pickup collisions.
  g.player.x=1060;g.player.y=1430;g.camera.x=500;g.camera.y=1000;
  w.nodes=w.nodes.filter(n=>!(n.x>1000&&n.x<1350&&n.y>1350&&n.y<1490));
  for(const [kind,count,x] of [['wood',34,1110],['stone',25,1165],['berries',12,1220],['meat',1,1275]])w.pickups.push({kind,count,x,y:1430,age:0});
  walkTo(g,{x:1300,y:1430});
  craft(g,0);craft(g,1);craft(g,2);
  return g;
}

function build(game,kind,x,y) {
  const index=kind==='campfire'?3:4,p=game.player;
  const old={x:p.x,y:p.y};p.x=x-65;p.y=y+80;
  craft(game,index);
  game.placement={kind,x,y,rotation:0,valid:true};place(game);
  p.x=old.x;p.y=old.y;
}

function dress(game,scene) {
  const w=game.world;
  // These are stage directions for a real clearing, never an alternate renderer or fake frame.
  w.nodes=w.nodes.filter(n=>!(n.x>775&&n.x<1790&&n.y>780&&n.y<1275));
  w.creatures=[];w.pickups=[];w.particles=[];
  makeNode(w,'tree',826,765,1.22);makeNode(w,'tree',1130,731,1.02);
  makeNode(w,'tree',1675,800,1.21);makeNode(w,'tree',1740,1064,1.14);
  makeNode(w,'tree',808,1246,1.2);makeNode(w,'tree',1460,1292,1.18);
  makeNode(w,'rock',1605,990,0.75);makeNode(w,'bush',1540,1120,0.9);
  build(game,'campfire',1240,975);
  if(scene==='cover'||scene==='night'||scene==='title') {
    for(const [x,y] of [[1156,899],[1228,888],[1300,900]])build(game,'wall',x,y);
    w.pickups.push({kind:'wood',count:6,x:1138,y:968,age:0});
  }
  game.camera={x:510,y:500};game.banner=null;game.notice=null;game.prompt='';
  game.player.vx=0;game.player.vy=0;
  return game;
}

export function stageShot(name,seed,createGame) {
  const scene=['cover','night','craft','day','title'].includes(name)?name:'cover';
  const g=dress(rehearse(seed,createGame),scene),w=g.world,p=g.player;
  g.shot=scene;
  if(scene==='cover'||scene==='title') {
    const tree=makeNode(w,'tree',958,994,1.12);tree.hits=1;
    p.x=893;p.y=1016;equip(w,'axe');
    setPhase(g.clock,'dusk',1,0.55);
    makeCreature(w,'wolf',1558,817);makeCreature(w,'wolf',1640,858);
    g.camera={x:510,y:500};
    tick(g,['strike'],0,0,{x:tree.x-510,y:tree.y-530});
    for(let i=0;i<5;i++)tick(g,[],0,0,{x:tree.x-g.camera.x,y:tree.y-25-g.camera.y});
    p.hearts=2;p.hunger=40;
    g.banner={title:'THE LONG DUSK',subtitle:'Gather by day. Keep the dark at bay.',time:UI.bannerTime};
  } else if(scene==='night') {
    setPhase(g.clock,'night',2,0.54);equip(w,'spear');
    p.x=1060;p.y=1058;p.aim=Math.PI;p.facing=-1;
    // One wolf commits to a real lunge; a second bites the actual palisade model.
    const attacker=makeCreature(w,'wolf',850,1058);attacker.mode='lunge';attacker.timer=0.48;attacker.lungeX=1;attacker.lungeY=0;attacker.facing=1;
    makeCreature(w,'wolf',1410,1125);makeCreature(w,'wolf',1470,884);
    const wallWolf=makeCreature(w,'wolf',1320,895);wallWolf.facing=-1;
    const wall=w.structures.find(s=>s.kind==='wall'&&s.x===1300);wall.hp=70;
    g.camera={x:510,y:500};
    tick(g,['strike'],0,0,{x:attacker.x-510,y:attacker.y-25-500});
    for(let i=0;i<9;i++)tick(g,[],0,0,{x:attacker.x-g.camera.x,y:attacker.y-25-g.camera.y});
    p.hearts=1;p.hunger=18;
    g.banner={title:'A CIRCLE OF BORROWED SUN',subtitle:'Night two. Hold until the dawn.',time:UI.bannerTime};
  } else if(scene==='craft') {
    setPhase(g.clock,'day',2,0.6);
    p.x=1340;p.y=1020;equip(w,'axe');wait(g,24);
    g.panel=true;g.craftSelection=3;
    p.hearts=3;p.hunger=76;
    g.banner={title:'MAKE A LITTLE LIGHT',subtitle:'',time:UI.bannerTime};
  } else {
    setPhase(g.clock,'day',1,0.62);
    const bush=makeNode(w,'bush',1018,1005,1.1);
    makeNode(w,'rock',1118,960,1.08);makeNode(w,'tree',1177,875,1.07);
    p.x=959;p.y=1044;w.selected=2;
    const deer=makeCreature(w,'deer',1645,1044);deer.facing=-1;deer.phase=1.5;
    g.camera={x:510,y:500};
    tick(g,['gather'],0,0,{x:bush.x-510,y:bush.y-20-500});wait(g,8);
    deer.x=1640;deer.y=1080;deer.facing=-1;
    // Berries remain in the real inventory; the burst is the gather action's real effect.
    p.hearts=3;p.hunger=88;
    g.banner={title:'THE HEATH PROVIDES',subtitle:'Take only what the long night needs.',time:UI.bannerTime};
  }
  g.camera={x:510,y:500};g.shake=0;g.prompt='';g.pointer.active=false;
  p.vx=0;p.vy=0;
  updateLights(g);
  return g;
}
