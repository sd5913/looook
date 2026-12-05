// LOOOOK_GAZE_RANGE_V27: gaze hitbox tolerance only. Mouse rules are unchanged.
const LOOOOK_GAZE_RANGE_V27=1.35;

'use strict';

(() => {
const cv=document.getElementById('game');
const ctx=cv.getContext('2d');
const W=1280,H=720,TAU=Math.PI*2;

const C={
  ink:'#42384d',dim:'#8b8091',pink:'#ed8eaa',
  deep:'#d96890',mint:'#82c9b1',green:'#7cab72',
  cream:'#fff9e9',gold:'#efb84a',
  blue:'#94bbda',purple:'#b7a2d9'
};

let mouse={x:640,y:400,inside:false};
let state='home',last=performance.now(),time=0;
let flowers=0,carrying=false,targetFlower=-1,bottle=0;
// LOOOOK_CH1_JAR_V3: animated collection sequence; no jar gaze target.
const jarCenter={x:640,y:603};
const beeIdlePos={x:105,y:505};
const collectedFlowers=new Set();
let collectPhase='idle', collectClock=0;
// LOOOOK_CH1_CELEBRATION_V6: short confetti flourish, then gaze-selectable overlay.
const chapter1CelebrateDelay=1.25;
// LOOOOK_CH3_CREAM_CELEBRATION_V1: show confetti before the next-step button.
const creamCelebrateDelay=1.25;
// LOOOOK_CH3_HONEY_CELEBRATION_V1: preserve zoomed cake, celebrate, then DECORATE.
const honeyCelebrateDelay=1.25;
let visibleBottle=0, pendingFlower=-1;
// LOOOOK_CH1_POLISH_V4: keep the bee near the jar after each delivery.
const collectDurations={toFlower:.75,collect:.42,toJar:.85,pour:.58};
let beeRestPos={...beeIdlePos};
let beeLegStart={...beeIdlePos};
let beeFacing=-1; // The original bee artwork faces left; +1 faces right.
let beePreviousPos=null;
const beeDirectionThreshold=0.25;
const easeBee=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function beePath(a,b,t,arc=32){
  const p=easeBee(t);
  return {x:a.x+(b.x-a.x)*p,y:a.y+(b.y-a.y)*p-Math.sin(Math.PI*p)*arc};
}
function flowerBeePoint(i){return {x:flowerPos[i][0]-69,y:flowerPos[i][1]-45};}
const jarBeePoint={x:jarCenter.x-108,y:jarCenter.y-106};

// LOOOOK_CH2_MAZE_CELEBRATION_V2
const chapter2MazePanelDelay=1.22;
function chapter2MazeConfetti(t){
  // Deterministic paper pieces: no per-frame randomness or flashing.
  const colors=['#f3abc2','#f6d07a','#b3d5ad','#bfc8e7','#f3c7a0'];
  const fade=clamp(t/0.35,0,1)*clamp((3.1-t)/1.0,0,1);
  ctx.save();
  for(let i=0;i<48;i++){
    const x=65+(i*137)%1148+Math.sin(i*1.27+t*1.5)*14;
    const y=-40-(i*43)%210+t*(78+(i%7)*17);
    if(y<142||y>720)continue;
    ctx.save();ctx.globalAlpha=.8*fade;
    ctx.translate(x,y);ctx.rotate(t*(.7+(i%4)*.15)+i);
    ctx.fillStyle=colors[i%colors.length];ctx.fillRect(-3,-5,6,10);
    ctx.restore();
  }
  // Soft golden sparkles at the Bakery, behind the completion panel.
  for(let i=0;i<5;i++){
    const a=i*TAU/5;
    const x=1158+Math.cos(a)*105;
    const y=470+Math.sin(a)*97;
    ctx.globalAlpha=.65*fade;
    ellipse(x,y,3.5,3.5,'#f6c755');
  }
  ctx.restore();
}
function chapter2MazeResultPanel(t){
  const progress=clamp((t-0.60)/0.62,0,1);
  const ease=progress*progress*(3-2*progress);
  ctx.save();ctx.globalAlpha=ease;
  ctx.translate(640,359);
  ctx.scale(0.95+0.05*ease,0.95+0.05*ease);
  ctx.translate(-640,-359+(1-ease)*14);
  overlay('You made it home!',
    'Let’s bake a beautiful honey cake.',
    'MAKE THE CAKE');
  ctx.restore();
}

// LOOOOK_CH2_FLIGHT_POLISH_V1 — visual direction for the Flight chapter only.
let flightFacing=1;
const chapter2PanelDuration=0.7;
let flightStep=0,bee={x:170,y:460};
let mazeFails=0,mazeCheckpoint=0;
let mazeFacing=1; // Chapter 2 Maze bee follows actual horizontal travel direction.
let cream=0,honeyTime=0,honeyDistance=0;
let honeyTiles=new Set(),honeyPath=[];
// LOOOOK_CH3_DWELL_RESTORE_V2: deliberate dwell selection and placement in BOTH input modes.
// Each item records its type and placement, so repeats are allowed.
let chosen=null,decorations=[];
let lastGazeDecorPoint=null;
// LOOOOK_DECOR_RIGHT_EYE_FRIENDLY_V1 — final chapter only.
// Put the ingredient controls beside (not below) the cake to make gaze
// selection easier. Coordinates are in the existing 1280 x 720 game canvas.
const decorButtons=[{x:1084,y:222},{x:1084,y:328},{x:1084,y:434}];
const decorCard={x:1026,w:232,h:88};
const decorFinish={x:1026,y:515,w:232,h:66};
// The three tall cards are easy to target without overlapping the cake.
// Small added tolerance is applied to gaze only, beyond the visible cards.
function decorButtonIndex(p){
  if(!p.inside)return -1;
  const px=inputMode==='gaze'?18:0;
  const py=inputMode==='gaze'?7:0;
  return decorButtons.findIndex(b=>{
    const top=b.y-decorCard.h/2;
    return p.x>=decorCard.x-px&&p.x<=decorCard.x+decorCard.w+px&&
      p.y>=top-py&&p.y<=top+decorCard.h+py;
  });
}
const decorMax=60;
const decorSelectSeconds=1.15;
const decorPlaceSeconds=1.45;
const honeyRequiredSeconds=mode=>(mode==='gaze'?12:20);
let hold={key:null,t:0},message='',messageTime=0;
let totalStart=performance.now(),gazeBreaks=0;
let completedTimes={},particles=[];

const flowerPos=[
  [185,355],[380,464],[600,334],
  [850,472],[1045,340]
];
const cp=[
  [310,455],[515,344],[760,450],[1016,336]
];
// LOOOOK_CH2_MAZE_V1 — one continuous, more intricate trail inspired by
// the approved wireframe; every checkpoint corresponds to a real corner.
// Keep corridor width and mouse/gaze navigation consistent with this route.
const mazePath=[
  {x:142,y:430}, {x:255,y:430}, {x:255,y:268},
  {x:528,y:268}, {x:528,y:365}, {x:400,y:365},
  {x:400,y:548}, {x:704,y:548}, {x:704,y:471},
  {x:618,y:471}, {x:618,y:339}, {x:829,y:339},
  {x:829,y:240}, {x:1008,y:240}, {x:1008,y:441},
  {x:922,y:441}, {x:922,y:561}, {x:1078,y:561}
];
const cake={x:640,y:415,rx:255,ry:155};
// LOOOOK_CH3_HONEY_ZOOM_V1 — smooth enlargement without changing game coordinates.
// CH3_HONEY_FOCUS_V2: zoom into the cake while the kitchen scene fades away.
const honeyZoomDuration=1.05;
const honeyZoomScale=1.80;
const honeyZoomLift=38;
function honeyZoomProgress(){
  return state==='honey'?easeBee(time/honeyZoomDuration):
    state==='honeyDone'?1:0;
}
function honeyViewTransform(){
  const p=honeyZoomProgress();
  return {scale:1+(honeyZoomScale-1)*p,lift:honeyZoomLift*p};
}
function honeyPointFromScreen(p){
  const v=honeyViewTransform();
  return {x:cake.x+(p.x-cake.x)/v.scale,
    y:cake.y+(p.y+v.lift-cake.y)/v.scale};
}
function applyHoneyView(){
  const v=honeyViewTransform();
  ctx.translate(0,-v.lift);
  ctx.translate(cake.x,cake.y);
  ctx.scale(v.scale,v.scale);
  ctx.translate(-cake.x,-cake.y);
}
function honeyRosetteCenters(){
  const pts=[];
  for(let i=0;i<10;i++){
    const a=-Math.PI/2+(i+.5)*TAU/10;
    pts.push({x:cake.x+Math.cos(a)*208,y:cake.y+Math.sin(a)*113});
  }
  return pts;
}
// The frosting center is a generous, continuous drawing target. Its edge stays
// clear of the ten pink rosettes. The drawing is clipped only at this boundary;
// no additional white mask is ever painted over honey strokes.
const honeyPaintRegion={rx:179,ry:94,cy:-10};
function honeyAllowed(p){
  const dx=(p.x-cake.x)/honeyPaintRegion.rx;
  const dy=(p.y-(cake.y+honeyPaintRegion.cy))/honeyPaintRegion.ry;
  return dx*dx+dy*dy<=0.97*0.97;
}
function drawHoneyProtected(){
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cake.x,cake.y+honeyPaintRegion.cy,
    honeyPaintRegion.rx,honeyPaintRegion.ry,0,0,TAU);
  ctx.clip();
  ctx.beginPath();
  let open=false;
  for(const p of honeyPath){
    if(p){
      if(!open){ctx.moveTo(p.x,p.y);open=true;}
      else ctx.lineTo(p.x,p.y);
    }else open=false;
  }
  // Single warm-gold stroke, without the heavy outlined/tube appearance.
  ctx.strokeStyle='#f2b640';
  ctx.lineWidth=16;
  ctx.lineJoin='round';
  ctx.lineCap='round';
  ctx.stroke();
  ctx.restore();
}

// Decoration targets stay on the cake (not over frosting rosettes or outside it).
function decorationPointAllowed(p){
  const rx=210,ry=117;
  const dx=(p.x-cake.x)/rx,dy=(p.y-(cake.y-10))/ry;
  if(dx*dx+dy*dy>1)return false;
  for(const r of honeyRosetteCenters()){
    if(Math.hypot(p.x-r.x,p.y-r.y)<43)return false;
  }
  return true;
}
function addDecoration(type,p){
  if(type===null||decorations.length>=decorMax||!decorationPointAllowed(p))return false;
  // Prevent stacking identical toppings in nearly the same location.
  if(decorations.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<28))return false;
  decorations.push({type,x:p.x,y:p.y});
  toast(`${['Strawberry','Blueberries','Star'][type]} added!`);
  resetHold();
  lastGazeDecorPoint={...p};
  return true;
}
function finishDecorating(){
  if(state!=='decorate'||decorations.length<1)return;
  chosen=null;
  transition('result');
}

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

let inputMode='mouse';
let lastGazeAt=0;
// V7.4: temporarily freeze chapter logic while the illustrated quick tune
// overlay is open. This does not reset the level or change mouse rules.
let gamePausedForFineTune=false;

window.LOOOOK_INPUT={
  setPaused(value){
    gamePausedForFineTune=!!value;
    if(gamePausedForFineTune){
      mouse.inside=false;
      resetHold();
      clearMenuHeat();
    }
    return gamePausedForFineTune;
  },
  isPaused(){return gamePausedForFineTune;},
  setMode(mode){
    const next=mode==='gaze'?'gaze':'mouse';
    if(next!==inputMode){
      inputMode=next;
      mouse.inside=false;
      resetHold();
      clearMenuHeat();
    }
  },
  getMode(){return inputMode;},
  getState(){return state;},
  getProgress(){
    return {
      flowers,flightStep,mazeCheckpoint,cream,
      honeyTime,honeyTiles:honeyTiles.size,
      decorations:decorations.length
    };
  },
  setGaze(x,y,valid=true){
    if(inputMode!=='gaze')return;
    if(!valid){
      mouse.inside=false;
      resetHold();
      return;
    }
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    mouse.x=clamp(x,0,1)*W;
    mouse.y=clamp(y,0,1)*H;
    mouse.inside=true;
    lastGazeAt=performance.now();
  }
};

function round(x,y,w,h,r,fill,stroke){
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,r);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){
    ctx.strokeStyle=stroke;
    ctx.lineWidth=2;
    ctx.stroke();
  }
}
function txt(t,x,y,size=24,color=C.ink,align='center',weight=600){
  ctx.fillStyle=color;
  ctx.font=`${weight} ${size}px "Arial Rounded MT Bold","Nunito","Trebuchet MS",ui-rounded,system-ui,sans-serif`;
  ctx.textAlign=align;
  ctx.textBaseline='middle';
  ctx.fillText(t,x,y);
}
function ellipse(x,y,rx,ry,fill,stroke,lw=2){
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,TAU);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){
    ctx.strokeStyle=stroke;
    ctx.lineWidth=lw;
    ctx.stroke();
  }
}
function line(a,b,color,width=4,dash=[]){
  ctx.beginPath();
  ctx.setLineDash(dash);
  ctx.moveTo(a.x,a.y);
  ctx.lineTo(b.x,b.y);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.lineCap='round';
  ctx.stroke();
  ctx.setLineDash([]);
}
function btn(label,x,y,w,h,accent=false){
  round(x,y,w,h,22,
    accent?C.deep:'#fffdfb',
    accent?'#d96890':'#e9dce5');
  txt(label,x+w/2,y+h/2,21,accent?'white':C.ink);
}
function hit(x,y,w,h){
  return mouse.inside&&
    mouse.x>=x&&mouse.x<=x+w&&
    mouse.y>=y&&mouse.y<=y+h;
}
function inEllipse(x,y,rx,ry){
  return mouse.inside&&
    Math.pow((mouse.x-x)/rx,2)+
    Math.pow((mouse.y-y)/ry,2)<1;
}
function resetHold(){
  if(hold.key!==null&&hold.t>.22)gazeBreaks++;
  hold.key=null;
  hold.t=0;
}
function dwell(key,valid,dt,seconds){
  if(!valid){
    if(hold.key===key)resetHold();
    return false;
  }
  if(hold.key!==key){
    hold.key=key;
    hold.t=0;
  }
  hold.t+=dt;
  if(hold.t>=seconds){
    resetHold();
    return true;
  }
  return false;
}
function ring(x,y,p,r=39){
  ctx.beginPath();
  ctx.arc(x,y,r,-Math.PI/2,-Math.PI/2+TAU*clamp(p,0,1));
  ctx.strokeStyle=C.deep;
  ctx.lineWidth=9;
  ctx.lineCap='round';
  ctx.stroke();
  ellipse(x,y,r+7,r+7,null,'#ffffffaf',2);
}
function toast(t){
  window.dispatchEvent(new CustomEvent("looook:feedback", {detail:{message:t}}));
  message=t;
  messageTime=2.2;
}
function transition(s){
  /* LOOOOK_AUDIO_ORIGINAL_V1 */
  window.dispatchEvent(new CustomEvent("looook:scene", {detail:{stage:s}}));
  completedTimes[state]=time;
  state=s;
  time=0;
  resetHold();
  clearMenuHeat();
  if(s==='flower'){collectPhase='idle';collectClock=0;pendingFlower=-1;carrying=false;beeRestPos={...beeIdlePos};beeLegStart={...beeIdlePos};beeFacing=-1;beePreviousPos=null;}
  if(s==='flight'){bee={x:165,y:478};flightFacing=1;}
  if(s==='maze'){
    bee={...mazePath[0]};
    mazeCheckpoint=0;
    mazeFacing=1;
  }
  if(s==='decorate'){chosen=null;lastGazeDecorPoint=null;}
  if(s==='result')toast('You made a honey cake!');
}
function restart(){
  flowers=0;carrying=false;targetFlower=-1;
  bottle=0;visibleBottle=0;collectedFlowers.clear();
  collectPhase='idle';collectClock=0;pendingFlower=-1;
  beeRestPos={...beeIdlePos};beeLegStart={...beeIdlePos};beeFacing=-1;beePreviousPos=null;
  flightStep=0;flightFacing=1;cream=0;
  honeyTime=0;honeyDistance=0;
  honeyTiles.clear();honeyPath=[];
  chosen=null;decorations=[];lastGazeDecorPoint=null;
  mazeFails=0;mazeFacing=1;gazeBreaks=0;completedTimes={};
  totalStart=performance.now();
  // Return to the illustrated welcome screen; do not show the legacy canvas menu.
  // Reload also resets the prior session cleanly so the player can choose a mode again.
  window.location.reload();
}

// LOOOOK_CH3_BAKERY_KITCHEN_V1: a separate illustrated kitchen, only in Chapter 3.
const bakeryKitchenImage=new Image();
bakeryKitchenImage.src='./assets/objects/bakery-kitchen.svg?v=kitchen-v1';
function isBakingStage(){
  return ['cream','creamDone','honey','honeyDone','decorate','result'].includes(state);
}
function drawBakeryBackground(){
  if(bakeryKitchenImage.complete && bakeryKitchenImage.naturalWidth){
    ctx.drawImage(bakeryKitchenImage,0,0,W,H);
  }else{
    // Stable, readable fallback while the kitchen SVG loads.
    ctx.fillStyle='#fbf2e9';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#efceb8';ctx.fillRect(0,374,W,346);
  }
  // Gentle repeating sparkle from the cream bowl and honey jar.
  for(const [x,y,phase] of [[232,488,0],[1037,510,1.9]]){
    const p=(Math.sin(time*2+phase)+1)/2;
    ctx.save();ctx.globalAlpha=0.25+0.45*p;
    ctx.strokeStyle='#fff6c9';ctx.lineWidth=3;
    const r=5+3*p;
    ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);
    ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);ctx.stroke();ctx.restore();
  }
}

// LOOOOK_CH1_GARDEN_BACKGROUND_V1
// Member C approved garden artwork; all interactive objects remain separate.
const chapter1GardenBackground = new Image();
chapter1GardenBackground.src = './assets/backgrounds/chapter1-garden.png';

function chapter1GardenAir() {
  // Approved background is a single PNG: its original clouds stay static.
  // These translucent, very slow-moving clouds add gentle atmosphere without
  // moving gaze targets. Keep opacity low to avoid distracting from flowers.
  ctx.save();
  ctx.globalAlpha = 0.20;
  const clouds = [
    {x:175,y:253,w:53,speed:5.0},
    {x:976,y:280,w:64,speed:3.7}
  ];
  for (let i=0;i<clouds.length;i++) {
    const c=clouds[i];
    const dx=Math.sin(time*.12+i*1.3)*c.speed*3;
    ellipse(c.x+dx,c.y,c.w,13,'#ffffff');
    ellipse(c.x+dx+24,c.y-9,c.w*.56,17,'#ffffff');
  }
  ctx.restore();
}

function sky(){
  if ((['flower','flowerDone','flight','flightDone','maze','mazeDone'].includes(state)) && chapter1GardenBackground.complete && chapter1GardenBackground.naturalWidth) {
    ctx.drawImage(chapter1GardenBackground, 0, 0, W, H);
    chapter1GardenAir();
    return;
  }
  const gr=ctx.createLinearGradient(0,0,0,H);
  gr.addColorStop(0,'#d8eff5');
  gr.addColorStop(.65,'#f6f8dd');
  gr.addColorStop(1,'#e4efd0');
  ctx.fillStyle=gr;
  ctx.fillRect(0,0,W,H);
  for(let i=0;i<5;i++){
    let x=112+i*280+Math.sin(time*.23+i)*9;
    ellipse(x,160+i%2*41,82,22,'#fffefa95');
    ellipse(x+40,146+i%2*41,52,23,'#fffefa95');
  }
  ellipse(1067,93,48,48,'#ffe6a3');
}
function grass(){
  if ((['flower','flowerDone','flight','flightDone','maze','mazeDone'].includes(state)) && chapter1GardenBackground.complete && chapter1GardenBackground.naturalWidth) {
    return; // Garden image already includes rolling grass.
  }
  ctx.fillStyle='#c1dca2';
  ctx.beginPath();
  ctx.moveTo(0,596);
  ctx.quadraticCurveTo(310,525,615,583);
  ctx.quadraticCurveTo(930,535,1280,574);
  ctx.lineTo(1280,720);
  ctx.lineTo(0,720);
  ctx.fill();
  ctx.fillStyle='#a8d092';
  ctx.fillRect(0,665,W,55);
  for(let i=0;i<35;i++){
    let x=(i*119+35)%W,y=600+(i*53)%106;
    ellipse(x,y,4,4,i%2?'#fff5cc':'#e89fb3');
  }
}
function header(chapter,prompt,count){
  round(26,21,1228,94,27,'#fffcf5dd','#ffffffb0');
  txt('LOOOOK',82,59,28,C.ink,'left',900);
  txt(chapter,83,90,15,C.dim,'left',600);
  txt(prompt,644,66,22,C.ink,'center',650);
  round(1097,44,127,48,23,'#fbe7ef');
  txt(count,1160,68,22,C.deep);
}
function beeDrawFallback(x,y,scale=1){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  ellipse(-11,-22,17,26,'#ffffffc9','#d5e8ed',2);
  ellipse(13,-24,17,25,'#ffffffb9','#d5e8ed',2);
  ellipse(0,0,37,26,'#f7cf68','#cba458',2);
  round(-11,-23,11,46,6,'#8c6f69');
  round(10,-23,10,46,6,'#8c6f69');
  ellipse(34,-8,20,19,'#f9d579','#cba458');
  ellipse(42,-12,3.3,3.3,C.ink);
  ctx.beginPath();
  ctx.arc(43,-5,7,0,Math.PI);
  ctx.strokeStyle='#b56d73';
  ctx.lineWidth=2;
  ctx.stroke();
  ctx.restore();
}

// =========================================
// LOOOOK_BEE_ASSET_V1
// Visual design by Member C
// =========================================

// LOOOOK_BEE_ANIMATION_V2
// LOOOOK_BEE_ANTENNA_SLOW_V4 — Member C visual refinement.
// Independent subtle antenna loop (~5.6 s); wings and blink continue as before.
const beeFrames = { open: [], blink: [] };
for (const eyeState of ['open', 'blink']) {
  for (let wing = 0; wing < 4; wing++) {
    const poses = [];
    for (let antenna = 0; antenna < 8; antenna++) {
      const image = new Image();
      image.src = `./assets/characters/bee-animation/bee-${eyeState}-${wing}-antenna-${antenna}.svg`;
      poses.push(image);
    }
    beeFrames[eyeState].push(poses);
  }
}
function beeDraw(x, y, scale = 1, facing = -1) {
  const wingFrame = Math.floor(time * 10) % 4;
  const antennaFrame = Math.floor(time / 0.7) % 8;
  const isBlinking = (time % 4.7) > 4.55;
  const image = beeFrames[isBlinking ? 'blink' : 'open'][wingFrame][antennaFrame];
  const backup = beeFrames.open[0][0];
  const ready = image && image.complete && image.naturalWidth > 0;
  const backupReady = backup.complete && backup.naturalWidth > 0;
  const selected = ready ? image : (backupReady ? backup : null);
  const width = 110 * scale;
  const height = 89 * scale;
  const floatY = Math.sin(time * 2.2) * 4;
  ctx.save();
  ctx.translate(x, y + floatY);
  // Artwork currently faces left. Flip horizontally only while facing right.
  if (facing > 0) ctx.scale(-1, 1);
  if (selected) {
    ctx.drawImage(selected, -width / 2, -height / 2, width, height);
  } else {
    beeDrawFallback(0, 0, scale);
  }
  ctx.restore();
}

function flowerDrawFallback(x,y,col='#f39dba',s=1){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(s,s);
  line({x:0,y:8},{x:-6,y:87},'#6aa275',8);
  ellipse(-25,54,22,11,'#86bc81');
  ellipse(20,68,22,11,'#81ae73');
  for(let i=0;i<7;i++){
    const a=i*TAU/7;
    ellipse(Math.cos(a)*33,Math.sin(a)*33,23,25,
      col,'#ffffff80',1);
  }
  ellipse(0,0,20,20,'#f6ca63','#dca449',2);
  for(let i=0;i<7;i++){
    let a=i*TAU/7;
    ellipse(Math.cos(a)*7,Math.sin(a)*7,2.5,2.5,'#e5a944');
  }
  ctx.restore();
}
// LOOOOK_FLOWERS_V1 — Independent SVG flowers for Chapter 1.
// Existing gaze target coordinates, hitboxes, dwell logic and other chapters are unchanged.
const flowerAssetNames = [
  'flower-pink.svg', 'flower-orange.svg', 'flower-purple.svg',
  'flower-rose.svg', 'flower-blue.svg'
];
const flowerAssetColors = [
  '#eb9cbb', '#f1bf81', '#c0aee2', '#f2a7c0', '#b2cdd8'
];
const flowerImages = flowerAssetNames.map(name => {
  const img = new Image();
  img.src = './assets/flowers/' + name;
  return img;
});
function flowerDraw(x,y,col='#f39dba',s=1){
  const index = flowerAssetColors.indexOf(String(col).toLowerCase());
  const img = index >= 0 ? flowerImages[index] : null;
  if (img && img.complete && img.naturalWidth > 0) {
    // SVG's flower center is (80,73). Align this to the original game's (x,y).
    ctx.drawImage(img, x - 80*s, y - 73*s, 160*s, 190*s);
  } else {
    flowerDrawFallback(x,y,col,s);
  }
}

// LOOOOK_CH1_JAR_V3: approved wooden lid + cream cloth + bee charm.
const honeyJarFrame=new Image();
honeyJarFrame.src='./assets/objects/honey-jar-frame.svg';
function jar(x,y,fill=0){
  ctx.save();
  ctx.translate(x-100,y-112);
  ctx.scale(200/240,225/270);
  // Honey sits behind the transparent glass artwork.
  ctx.beginPath();
  ctx.moveTo(52,85);
  ctx.bezierCurveTo(36,99,32,115,31,135);
  ctx.lineTo(29,208);
  ctx.quadraticCurveTo(29,256,80,254);
  ctx.lineTo(162,254);
  ctx.quadraticCurveTo(211,255,210,210);
  ctx.lineTo(208,135);
  ctx.bezierCurveTo(207,109,198,92,190,85);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle='#e7f7f8a8';
  ctx.fillRect(25,84,195,173);
  const f=clamp(fill,0,1);
  if(f>0){
    const upper=255-f*165;
    ctx.fillStyle='#ffcb53';
    ctx.beginPath();
    ctx.moveTo(28,upper);
    ctx.quadraticCurveTo(120,upper-8+Math.sin(time*3)*1.8,212,upper);
    ctx.lineTo(212,270);
    ctx.lineTo(28,270);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle='#f5a72c9c';
    ctx.fillRect(31,upper+12,177,170);
    ctx.strokeStyle='#ffe68d';
    ctx.lineWidth=7;
    ctx.beginPath();
    ctx.moveTo(44,upper+5);
    ctx.quadraticCurveTo(120,upper-6,198,upper+4);
    ctx.stroke();
  }
  ctx.restore();
  if(honeyJarFrame.complete&&honeyJarFrame.naturalWidth){
    ctx.drawImage(honeyJarFrame,x-100,y-112,200,225);
  }else{
    // SVG load failure fallback: keep jar visible without changing game state.
    round(x-77,y-57,154,166,35,'#f8fdfb77','#9bb9bd');
    round(x-73,y-94,146,42,19,'#f5d199','#9b645a');
  }
  // Percentage is always programmatically drawn and kept legible.
  round(x-37,y+49,74,31,15,'#fff7ddf0');
  txt(`${Math.round(fill*100)}%`,x,y+65,22,'#895169','center',800);
}
function honeyDrop(x,y,size=12){
  ctx.save();
  ctx.translate(x,y);
  ctx.beginPath();
  ctx.moveTo(0,-size);
  ctx.bezierCurveTo(size*.5,-size*.1,size*.8,size*.25,size*.6,size*.75);
  ctx.arc(0,size*.23,size*.62,0,Math.PI,false);
  ctx.bezierCurveTo(-size*.8,size*.25,-size*.5,-size*.1,0,-size);
  ctx.closePath();
  ctx.fillStyle='#ffc744';ctx.fill();
  ctx.strokeStyle='#eaa52e';ctx.lineWidth=2;ctx.stroke();
  ellipse(-size*.18,size*.1,size*.12,size*.22,'#fff5b4');
  ctx.restore();
}
function chapter1BeePosition(){
  if(collectPhase==='idle'||pendingFlower<0)return beeRestPos;
  const toFlower=flowerBeePoint(pendingFlower);
  if(collectPhase==='toFlower')return beePath(beeLegStart,toFlower,collectClock/collectDurations.toFlower,35);
  if(collectPhase==='collect')return toFlower;
  if(collectPhase==='toJar')return beePath(toFlower,jarBeePoint,collectClock/collectDurations.toJar,54);
  if(collectPhase==='pour')return jarBeePoint;
  return beeRestPos;
}
function chapter1BeeFacing(pos){
  // Update only when there is meaningful horizontal movement; otherwise
  // hold the last direction while collecting, pouring or hovering.
  if(beePreviousPos){
    const dx=pos.x-beePreviousPos.x;
    if(Math.abs(dx)>beeDirectionThreshold) beeFacing=dx>0?1:-1;
  }
  beePreviousPos={x:pos.x,y:pos.y};
  return beeFacing;
}
// LOOOOK_CH1_FLOWER_SWAY_V5: visible, gentle sway around each flower stem.
function flowerSway(i){
  if(collectedFlowers.has(i))return 0;
  // Different phases keep the five flowers from moving in lockstep.
  const angle=Math.sin(time*1.25+i*1.55)*0.070;
  // Smoothly settle while the flower is being focused, without moving its gaze target.
  if(hold.key==='flower-'+i && collectPhase==='idle'){
    return angle*Math.max(0,1-hold.t/0.40);
  }
  return angle;
}

function chapter1CollectionDecor(){
  if(pendingFlower<0)return;
  const b=chapter1BeePosition();
  if(collectPhase==='toJar')honeyDrop(b.x+27,b.y+30,9);
  if(collectPhase==='pour'){
    const t=easeBee(collectClock/collectDurations.pour);
    honeyDrop(jarBeePoint.x+34+(jarCenter.x-jarBeePoint.x-34)*t,
              jarBeePoint.y+26+(jarCenter.y-70-jarBeePoint.y-26)*t,10);
  }
}
// LOOOOK_CH3_PINK_CREAM_V1: original flat cake base + approved pink piping SVG.
// LOOOOK_CH3_FLAT_CAKE_SHORT_CREAM_V2: restores the exact original flat cake appearance.
const flatCakeBaseImage=new Image();
flatCakeBaseImage.src='./assets/objects/cream-cake-base.svg?v=flat-base-v2';
function cakeDraw(){
  if(flatCakeBaseImage.complete&&flatCakeBaseImage.naturalWidth>0){
    ctx.drawImage(flatCakeBaseImage,cake.x-320,cake.y-165,640,410);
  }else{
    // Original Canvas fallback, pixel-for-pixel matching the standalone SVG geometry.
    ellipse(cake.x,cake.y+71,280,165,'#b07e8466');
    ellipse(cake.x,cake.y+44,265,154,'#efbe91','#c28c68',4);
    ellipse(cake.x,cake.y,255,155,'#fff1d3','#d1a788',7);
    ellipse(cake.x,cake.y-10,236,138,'#fffefa','#f0d9cb',3);
  }
}
const pinkCreamImage=new Image();
pinkCreamImage.src='./assets/objects/pink-cream-puff.svg?v=short-cream-v2';
// LOOOOK_CH3_PINK_CREAM_140_V3: render only pink cream at 140% original size.
const pinkCreamWidth=58*1.4, pinkCreamHeight=39*1.4;
function creamRosette(x,y,kind='done'){
  ctx.save();
  if(kind==='waiting'){
    ctx.beginPath();
    ctx.ellipse(x,y,22,14,0,0,TAU);
    ctx.setLineDash([6,5]);
    ctx.strokeStyle='#eda9c0';
    ctx.lineWidth=2.3;
    ctx.stroke();
    ctx.setLineDash([]);
  }else if(kind==='active'){
    // Same asset at gentle opacity marks the next flower-like target.
    ctx.globalAlpha=0.55+0.12*Math.sin(time*3);
    if(pinkCreamImage.complete&&pinkCreamImage.naturalWidth>0){
      ctx.drawImage(pinkCreamImage,x-pinkCreamWidth/2,y-4.5-pinkCreamHeight/2,pinkCreamWidth,pinkCreamHeight);
    }else{
      ellipse(x,y,25,17,'#f7c1d5','#e19cbb',2);
    }
  }else if(pinkCreamImage.complete&&pinkCreamImage.naturalWidth>0){
    ctx.drawImage(pinkCreamImage,x-pinkCreamWidth/2,y-4.5-pinkCreamHeight/2,pinkCreamWidth,pinkCreamHeight);
  }else{
    ellipse(x,y,25,17,'#f7c1d5','#e19cbb',2);
  }
  ctx.restore();
}
function decoDraw(i,x,y,s=1){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(s,s);
  if(i===0){
    ellipse(0,3,23,26,'#f17883','#d55261',2);
    for(let j=0;j<6;j++){
      const a=j/6*TAU;
      ellipse(Math.cos(a)*11,Math.sin(a)*13+4,2,3,'#ffe3a3');
    }
    for(let j=-1;j<=1;j++)
      ellipse(j*7,-19,9,5,'#6fb07d');
  }else if(i===1){
    for(let j=0;j<3;j++)
      ellipse((j-1)*19,j%2*7,19,18,'#728bbd','#526c9b',2);
  }else{
    ctx.beginPath();
    for(let j=0;j<10;j++){
      const a=-Math.PI/2+j*Math.PI/5;
      const r=j%2?14:30;
      ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    ctx.closePath();
    ctx.fillStyle='#f1c16d';
    ctx.fill();
    ctx.strokeStyle='#d99d43';
    ctx.lineWidth=2;
    ctx.stroke();
  }
  ctx.restore();
}
function gardenDecor(){
  for(let i=0;i<11;i++)
    flowerDraw(40+i*120,624+(i*19%37),
      i%2?'#fff4c1':'#e8b5d1',.23);
}
function pointSegmentDistance(p,a,b){
  let dx=b.x-a.x,dy=b.y-a.y;
  let t=clamp(
    ((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy),
    0,1
  );
  return Math.hypot(
    p.x-(a.x+dx*t),
    p.y-(a.y+dy*t)
  );
}

function update(dt){
  time+=dt;
  if(messageTime>0)messageTime-=dt;

  if(state==='flower'){
    if(collectPhase==='idle'){
      const index=flowerPos.findIndex((p,i)=>
        !collectedFlowers.has(i)&&inEllipse(p[0],p[1],
          inputMode==='gaze'?Math.round(86*LOOOOK_GAZE_RANGE_V27):52,
          inputMode==='gaze'?Math.round(80*LOOOOK_GAZE_RANGE_V27):58)
      );
      if(dwell('flower-'+index,index>=0,dt,3)){
        pendingFlower=index;
        targetFlower=index;
        carrying=true;
        beeLegStart={...beeRestPos};
        collectPhase='toFlower';
        collectClock=0;
        toast('Great! Bee is collecting nectar!');
      }
    }else{
      // Interaction locked only during the short collection animation.
      collectClock+=dt;
      if(collectClock>=collectDurations[collectPhase]){
        const finished=collectPhase;
        collectClock=0;
        if(finished==='toFlower')collectPhase='collect';
        else if(finished==='collect')collectPhase='toJar';
        else if(finished==='toJar'){
          collectPhase='pour';
          // LOOOOK_AUDIO_V2_POUR
          window.dispatchEvent(new CustomEvent('looook:interaction',{detail:{kind:'honey-pour'}}));
        }
        else if(finished==='pour'){
          collectedFlowers.add(pendingFlower);
          flowers=collectedFlowers.size;
          bottle=flowers/5;
          visibleBottle=bottle;
          // Stay hovering beside the jar; next collection starts from here.
          beeRestPos={...jarBeePoint};
          collectPhase='idle';carrying=false;pendingFlower=-1;targetFlower=-1;
          toast(`Honey collected! ${flowers*20}%`);
          if(flowers>=5)transition('flowerDone');
        }
      }
      if(collectPhase==='pour'){
        const target=(collectedFlowers.size+1)/5;
        visibleBottle=collectedFlowers.size/5 +
          (target-collectedFlowers.size/5)*easeBee(collectClock/collectDurations.pour);
      }
    }

  }else if(state==='flight'){
    let p=cp[flightStep];
    if(p&&mouse.inside){
      let aim=inputMode==='gaze'&&
        Math.hypot(mouse.x-p[0],mouse.y-p[1])<(195*LOOOOK_GAZE_RANGE_V27)
        ? {x:p[0],y:p[1]} : mouse;
      let vx=aim.x-bee.x,vy=aim.y-bee.y;
      let dd=Math.hypot(vx,vy);
      if(dd>6){
        // LOOOOK_AUDIO_V2_FLIGHT: quiet wings while moving.
        window.dispatchEvent(new CustomEvent('looook:interaction',{detail:{kind:'bee-flying'}}));
        let speed=Math.min(210*dt,dd);
        bee.x+=vx/dd*speed;
        bee.y+=vy/dd*speed;
        // The artwork faces left by default; positive X faces right.
        // Keep the last facing during pauses to avoid jitter.
        if(Math.abs(vx)>3)flightFacing=vx>0?1:-1;
      }
    }
    if(p&&d(bee,{x:p[0],y:p[1]})<43){
      flightStep++;
      toast('Checkpoint!');
      if(flightStep>=4)transition('flightDone');
    }

  }else if(state==='maze'){
    // Eye tracking follows the next corner when it is looked at. Mouse mode
    // still requires staying inside the path corridor, as in the original.
    const goal=mazePath[mazeCheckpoint+1];
    if(goal&&mouse.inside){
      const beforeX=bee.x;
      if(inputMode==='gaze' && d(mouse,goal)<(220*LOOOOK_GAZE_RANGE_V27)){
        const vx=goal.x-bee.x,vy=goal.y-bee.y;
        const distance=Math.hypot(vx,vy);
        if(distance>0){
          const step=Math.min(138*dt,distance);
          bee.x+=vx/distance*step;
          bee.y+=vy/distance*step;
        }
      }else if(inputMode==='mouse'){
        const vx=mouse.x-bee.x,vy=mouse.y-bee.y;
        const distance=Math.hypot(vx,vy);
        if(distance>8){
          const step=Math.min(136*dt,distance);
          const next={x:bee.x+vx/distance*step,y:bee.y+vy/distance*step};
          const here=mazePath[mazeCheckpoint];
          // Accept movement on the current corridor or into the next corner.
          const wallDistance=pointSegmentDistance(next,here,goal);
          if(wallDistance>46){
            mazeFails++;
            bee.x=here.x;
            bee.y=here.y;
            toast('Oops! Follow the path.');
          }else{
            bee.x=next.x;
            bee.y=next.y;
          }
        }
      }
      if(Math.abs(bee.x-beforeX)>0.12){
        mazeFacing=bee.x>beforeX?1:-1;
      }
    }
    if(goal&&d(bee,goal)<32){
      bee={...goal};
      mazeCheckpoint++;
      toast('Great turn!');
      if(mazeCheckpoint>=mazePath.length-1)
        transition('mazeDone');
    }

  }else if(state==='cream'){
    // Chapter 3: current cream puff only. Visual artwork and mouse rules unchanged.
    const dx=mouse.x-cake.x,dy=mouse.y-cake.y;
    const norm=Math.hypot(dx/214,dy/118);
    const angle=(Math.atan2(dy/118,dx/214)+TAU)%TAU;
    const sector=Math.floor(
      ((angle+Math.PI/2+TAU)%TAU)/TAU*10
    )%10;
    const a=-Math.PI/2+(cream+.5)*TAU/10;
    const px=cake.x+Math.cos(a)*208;
    const py=cake.y+Math.sin(a)*113;

    if(inputMode==='gaze'){
      // A single active target: never count completed or future cream puffs.
      // Slightly elliptical tolerance absorbs horizontal and vertical drift.
      const inTarget=mouse.inside &&
        Math.pow((mouse.x-px)/126,2)+
        Math.pow((mouse.y-py)/110,2)<1;

      // Keep the game-state dwell clock through brief tracking jitter.
      // The next puff needs a genuine gaze shift, preventing auto-completion.
      const assist=update.creamGazeAssist ||
        (update.creamGazeAssist={target:-1,miss:0,waitMove:false,x:0,y:0});
      if(assist.target!==cream){
        assist.target=cream;
        assist.miss=0;
      }
      if(assist.waitMove && mouse.inside &&
         Math.hypot(mouse.x-assist.x,mouse.y-assist.y)>42){
        assist.waitMove=false;
      }

      const key='cream-'+cream;
      if(inTarget && !assist.waitMove){
        assist.miss=0;
        if(hold.key!==key){hold.key=key;hold.t=0;}
        hold.t+=dt;
        if(hold.t>=.65){
          assist.x=mouse.x;
          assist.y=mouse.y;
          assist.waitMove=true;
          assist.miss=0;
          resetHold();
          cream++;
          toast('Cream swirl!');
          if(cream===10)transition('creamDone');
        }
      }else if(hold.key===key){
        // Freeze for 0.40 s; then fade progress instead of instantly losing it.
        assist.miss+=dt;
        if(assist.miss>.40){
          hold.t=Math.max(0,hold.t-dt*.75);
          if(hold.t<=0){resetHold();assist.miss=0;}
        }
      }
    }else{
      // Original mouse behavior is deliberately unchanged.
      update.creamGazeAssist=null;
      const valid=mouse.inside&&norm>.70&&norm<1.26&&sector===cream;
      if(dwell('cream-'+cream,valid,dt,.44)){
        cream++;
        toast('Cream swirl!');
        if(cream===10)transition('creamDone');
      }
    }

  }else if(state==='honey'){
    // Ignore drawing input during the initial zoom animation.
    const ready=time>=honeyZoomDuration;
    const p=honeyPointFromScreen(mouse);
    const valid=ready&&mouse.inside&&honeyAllowed(p);
    if(valid){
      const prev=honeyPath.length?honeyPath[honeyPath.length-1]:null;
      if(!honeyPath.length||prev===null){
        honeyPath.push(p);
      }else if(d(prev,p)>2){
        // If a drag jumps across a cream puff, start a new stroke instead.
        const steps=Math.max(1,Math.ceil(d(prev,p)/4));
        let unobstructed=true;
        for(let k=1;k<=steps;k++){
          const q={x:prev.x+(p.x-prev.x)*k/steps,y:prev.y+(p.y-prev.y)*k/steps};
          if(!honeyAllowed(q)){unobstructed=false;break;}
        }
        if(!unobstructed)honeyPath.push(null);
        honeyPath.push(p);
        if(unobstructed){
          const honeyBeforeStroke=honeyDistance;
          honeyDistance+=Math.min(d(prev,p),50);
          if(honeyDistance>honeyBeforeStroke) window.dispatchEvent(new CustomEvent('looook:interaction',{detail:{kind:'honey-stroke'}})); // LOOOOK_AUDIO_V10_REAL_HONEY_STROKE
        }
      }
      // LOOOOK_AUDIO_V2_DRAW: gentle drawing sound, throttled by the audio module.
      window.dispatchEvent(new CustomEvent('looook:interaction',{detail:{kind:'honey-draw'}}));
      honeyTiles.add(`${Math.floor((p.x-425)/20)}:${Math.floor((p.y-295)/20)}`);
    }else if(honeyPath.length&&honeyPath[honeyPath.length-1]!==null){
      honeyPath.push(null);
    }
    if(ready)honeyTime+=dt;
    if(honeyTime>=honeyRequiredSeconds(inputMode)&&
       honeyTiles.size>=(inputMode==='gaze'?12:60)){
      transition('honeyDone');
    }

  }else if(state==='decorate'){
    // Both Mouse and Eye Mode use dwell. Hovering/clicking is not instantaneous.
    const idx=decorButtonIndex(mouse);
    if(idx>=0){
      if(dwell('decor-select-'+idx,true,dt,decorSelectSeconds)){
        chosen=idx;
        lastGazeDecorPoint=null;
        toast(['Strawberry','Blueberries','Star'][idx]+' selected');
      }
    }else if(chosen!==null&&mouse.inside&&decorationPointAllowed(mouse)){
      // Require a new location between placements; prevent accidental repeats
      // when the player keeps looking at the same point.
      const moved=!lastGazeDecorPoint||
        Math.hypot(mouse.x-lastGazeDecorPoint.x,mouse.y-lastGazeDecorPoint.y)>45;
      if(dwell('decor-place',moved,dt,decorPlaceSeconds)){
        addDecoration(chosen,{x:mouse.x,y:mouse.y});
      }
    }else if(hold.key&&hold.key.startsWith('decor-')){
      resetHold();
    }

  }
}

// LOOOOK_CH3_POLAROID_SHOWCASE_V2 — photo keeps player's own honey and toppings.
// The cake and its photo use the SAME top-down artwork. No side-view pedestal.
const showcasePhotoAt=1.50;
const showcasePanelAt=2.15;
const showcaseRestart={x:501,y:638,w:278,h:57};
function showcaseStar(x,y,r,alpha=1){
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);
  ctx.fillStyle='#ffd67c';ctx.strokeStyle='#e8af55';ctx.lineWidth=1.7;
  ctx.beginPath();
  for(let i=0;i<8;i++){
    const a=-Math.PI/2+i*Math.PI/4, rr=i%2?r*.38:r;
    const xx=Math.cos(a)*rr, yy=Math.sin(a)*rr;
    if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
  }
  ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
function drawShowcaseCake(centerX,centerY,scale){
  // All cake layers share one transform. Player input is preserved, not regenerated.
  ctx.save();
  ctx.translate(centerX,centerY);
  ctx.scale(scale,scale);
  ctx.translate(-cake.x,-cake.y);
  cakeDraw();
  drawHoneyProtected();
  for(let i=0;i<10;i++){
    const a=-Math.PI/2+(i+.5)*TAU/10;
    creamRosette(cake.x+Math.cos(a)*208,cake.y+Math.sin(a)*113,'done');
  }
  for(const item of decorations)decoDraw(item.type,item.x,item.y,0.92);
  ctx.restore();
}
function drawFinalShowcase(){
  // First, present the completed cake from the same slightly top-down angle.
  const approach=easeBee(clamp(time/.95,0,1));
  ctx.save();ctx.globalAlpha=.90*approach;
  ctx.fillStyle='#fff8eb';ctx.fillRect(0,118,W,H-118);ctx.restore();
  const photoStart=showcasePhotoAt+.17;
  if(time<photoStart){
    const floatIn=1-.05*approach;
    // No extra floor shadow: the cake SVG already supplies its contact shadow.
    drawShowcaseCake(640,417-26*approach,floatIn);
    for(let i=0;i<13;i++){
      const a=i*2.399963,rr=270+(i%3)*22;
      const sparkle=clamp((time-.55)/.4,0,1);
      showcaseStar(640+Math.cos(a)*rr,382+Math.sin(a)*rr*.62,
        i%3===0?10:6,sparkle*.7);
    }
  }
  // One short camera flash creates the transition from live scene to photo.
  const flash=Math.max(0,1-Math.abs(time-showcasePhotoAt)/.20);
  if(flash>0){
    ctx.save();ctx.globalAlpha=flash*.9;ctx.fillStyle='#ffffff';
    ctx.fillRect(0,118,W,H-118);ctx.restore();
  }
  if(time>=photoStart){
    const appear=easeBee(clamp((time-photoStart)/.55,0,1));
    ctx.save();ctx.globalAlpha=appear;
    // A small, tasteful angle and drop give it the feel of a printed Polaroid.
    ctx.translate(640,393+(1-appear)*36);
    ctx.rotate((-0.055+0.073*appear));
    const sc=.90+.10*appear;ctx.scale(sc,sc);ctx.translate(-640,-393);
    // Drop shadow is behind the whole card; all perspective remains flat.
    round(348,165,584,463,22,'#8c66702a');
    round(342,154,584,463,21,'#fffefa','#e8dcd2');
    // Photo image area: softly lit pastry-photo backdrop.
    round(361,173,546,353,12,'#f9eee0');
    ctx.save();
    ctx.beginPath();ctx.roundRect(361,173,546,353,12);ctx.clip();
    const grad=ctx.createLinearGradient(0,173,0,526);
    grad.addColorStop(0,'#fffaf1');grad.addColorStop(1,'#f2dbc7');
    ctx.fillStyle=grad;ctx.fillRect(361,173,546,353);
    // Keep only the shadow already embedded in cream-cake-base.svg.
    // Actual honey strokes and decorations are rendered inside the print.
    drawShowcaseCake(640,355,.70);
    ctx.restore();
    // Wide white lower edge is the recognizable instant-photo signature.
    txt('My Honey Cake',634,558,27,C.deep,'center',800);
    txt('Made by you  ·  LOOOOK',634,591,16,C.dim);
    ctx.restore();
    // Small non-obstructive stars sit outside the photograph.
    for(let i=0;i<10;i++){
      const angle=i*2.4;
      const xx=640+Math.cos(angle)*(343+i%2*24);
      const yy=372+Math.sin(angle)*(234+i%3*8);
      showcaseStar(xx,yy,i%2?6:9,appear*.75);
    }
  }
  // Restart appears only after the photo has landed and been held on screen.
  if(time>=showcasePanelAt){
    const p=easeBee(clamp((time-showcasePanelAt)/.48,0,1));
    ctx.save();ctx.globalAlpha=p;
    // Keep text outside the printed picture.
    btn('PLAY AGAIN',showcaseRestart.x,showcaseRestart.y,
      showcaseRestart.w,showcaseRestart.h,true);
    ctx.restore();
  }
}

function draw(){
  if(isBakingStage())drawBakeryBackground();
  else sky();
  if([
    'home','calibration','flower','flowerDone',
    'flight','flightDone','maze','mazeDone'
  ].includes(state))grass();

  if(state==='home'){
    for(let i=0;i<5;i++){
      flowerDraw(
        195+i*220,460+(i%2)*43,
        ['#e6afcc','#fae5a1','#aebadd',
         '#ef9eac','#e9a3d2'][i],.7
      );
    }
    beeDraw(295,284,1.45);
    round(378,139,555,278,32,'#fffaf4e9','#fff');
    txt('LOOOOK',655,201,66,C.ink,'center',900);
    txt('The Honey Cake Adventure',655,265,27,C.deep);
    txt('Look · Hold · Shift · Follow · Create',655,311,19,C.dim);
    btn('START ADVENTURE',482,350,350,63,true);
    txt(inputMode==='gaze'
      ? 'Gaze control active · Look to select'
      : 'Mouse or eye tracking · Choose a mode below',
      640,548,18,C.ink);
    btn('Chapter 1',270,596,210,52);
    btn('Chapter 2',535,596,210,52);
    btn('Chapter 3',800,596,210,52);

  }else if(state==='calibration'){
    header('WELCOME','Practice looking at the target','READY');
    round(275,174,730,397,32,'#fffdf4da');
    txt('A little eye-control practice',640,240,31);
    txt(inputMode==='gaze'
      ? 'Look at BEGIN COLLECTING to start.'
      : 'This version follows your mouse pointer.',
      640,299,21,C.dim);
    txt(inputMode==='gaze'
      ? 'Your calibrated eyes are now the controller.'
      : 'Start camera and calibrate to use gaze control.',
      640,341,19,C.dim);
    ellipse(640,416,52,52,'#f0bcce');
    ellipse(640,416,30,30,'#fffdf9');
    btn('BEGIN COLLECTING',455,506,370,60,true);

  }else if(state==='flower' || state==='flowerDone'){
    const completed=state==='flowerDone';
    header('CHAPTER 1 · COLLECT THE HONEY',
      completed ? 'Sweet success! Your honey jar is full!' :
      collectPhase==='idle'?'Hold on any flower for 3 seconds':
      'Watch the bee deliver the nectar!',
      `${flowers}/5`);
    for(let i=0;i<5;i++){
      // Rotate only the drawing around the stem base. Gaze hitboxes stay fixed.
      ctx.save();
      const [fx,fy]=flowerPos[i];
      const pivotY=fy+108;
      ctx.translate(fx,pivotY);
      ctx.rotate(flowerSway(i));
      ctx.translate(-fx,-pivotY);
      flowerDraw(...flowerPos[i],
        ['#eb9cbb','#f1bf81','#c0aee2','#f2a7c0','#b2cdd8'][i]);
      ctx.restore();
      if(collectedFlowers.has(i)){
        ellipse(flowerPos[i][0]+42,flowerPos[i][1]-45,15,15,'#ffecb4','#fff7d9',2);
        txt('✓',flowerPos[i][0]+42,flowerPos[i][1]-45,18,'#8a7652');
      }
      if(collectPhase==='idle'&&hold.key==='flower-'+i)
        ring(...flowerPos[i],hold.t/3,55);
    }
    // Same garden scene and sprites remain visible behind the final panel.
    jar(jarCenter.x,jarCenter.y,visibleBottle);
    if(!completed)chapter1CollectionDecor();
    const pos=chapter1BeePosition();
    beeDraw(pos.x,pos.y,1.2,completed ? -1 : chapter1BeeFacing(pos));
    if(!completed){
      txt(collectPhase==='idle'?'NECTAR WAITING':'NECTAR DELIVERY',153,574,17,C.ink);
    }else{
      chapter1Confetti(time);
      if(time>=0.65){
        chapter1CelebrationPanel(clamp((time-0.65)/0.55,0,1));
      }
    }

  }else if(state==='flight'){
    drawChapter2FlightTrail();
    header('CHAPTER 2 · BEE FLIGHT',
      'Guide the bee through the glowing checkpoints',`${flightStep}/4`);
    txt(inputMode==='gaze'
      ? 'Look toward the next numbered checkpoint'
      : 'Move the pointer ahead of the bee to steer',
      640,626,20,C.dim);

  }else if(state==='flightDone'){
    // Keep the completed flight scene visible behind the result panel.
    drawChapter2FlightTrail();
    header('LOOOOK','Your adventure continues','★');
    chapter2FlightResultPanel(time);

  }else if(state==='maze'){
    drawChapter2Maze();
    header('CHAPTER 2 · BEE MAZE',
      'Stay on the trail · avoid the garden walls',
      `${mazeCheckpoint}/${mazePath.length-1}`);


  }else if(state==='mazeDone'){
    // Retain the actual maze + Bakery as the celebration backdrop.
    drawChapter2Maze();
    header('CHAPTER 2 · BEE MAZE',
      'You made it home!',`${mazePath.length-1}/${mazePath.length-1}`);
    chapter2MazeConfetti(time);
    if(time>=0.60)chapter2MazeResultPanel(time);

  }else if([
    'cream','creamDone','honey',
    'honeyDone','decorate','result'
  ].includes(state)){
    const stage=
      state==='cream'?'SPREAD CREAM':
      state==='honey'?'DRAW HONEY':
      state==='honeyDone'?'HONEY COMPLETE':
      state==='decorate'?'ADD DECORATIONS':
      state==='result'?'YOUR CREATION':'LET’S BAKE';

    header(
      'CHAPTER 3 · MAKE THE CAKE',
      stage,
      state==='cream'?`${cream}/10`:
      state==='honey'?`${Math.max(0,Math.ceil(honeyRequiredSeconds(inputMode)-honeyTime))}s left`:
      state==='decorate'?`${decorations.length} added`:'✓'
    );

    const honeyViewing=state==='honey'||state==='honeyDone';
    // The camera moves forward: fade out the kitchen until only the cake and
    // a quiet neutral backdrop remain. UI stays above the cake at fixed size.
    if(honeyViewing){
      const focus=honeyZoomProgress();
      ctx.save();
      ctx.globalAlpha=focus;
      ctx.fillStyle='#fff8ee';
      ctx.fillRect(0,116,W,H-116);
      ctx.restore();
    }
    // Only cream/honey steps use a bottom status background.
    // Decorate and final result deliberately have no white toolbar.
    if(state==='cream'||state==='honey'||state==='creamDone'||state==='honeyDone')
      round(320,645,640,62,24,'#fffaf2e2','#ffffff9c');
    if(state!=='result'){
    ctx.save();
    if(honeyViewing)applyHoneyView();
    cakeDraw();
    if(state==='honey' && time>=honeyZoomDuration){
      ctx.save();
      // Guide fades out after zoom settles; it is never part of honey strokes.
      ctx.globalAlpha=0.24*clamp(1-(time-honeyZoomDuration)/1.6,0,1);
      ctx.beginPath();ctx.ellipse(cake.x,cake.y-10,honeyPaintRegion.rx,honeyPaintRegion.ry,0,0,TAU);
      ctx.setLineDash([8,12]);ctx.lineWidth=2;ctx.strokeStyle='#e9bf74';ctx.stroke();
      ctx.setLineDash([]);ctx.restore();
    }

    // Honey is rendered *before* pink puffs, and clipped to avoid all puff zones.
    if(['honey','honeyDone','decorate','result'].includes(state)){
      drawHoneyProtected();
    }
    for(let i=0;i<10;i++){
      const a=-Math.PI/2+(i+.5)*TAU/10;
      const px=cake.x+Math.cos(a)*208;
      const py=cake.y+Math.sin(a)*113;
      if(i<cream||state!=='cream')creamRosette(px,py,'done');
      else if(i===cream)creamRosette(px,py,'active');
      else creamRosette(px,py,'waiting');
    }
    ctx.restore();

    if(state==='cream'){
      const a=-Math.PI/2+(cream+.5)*TAU/10;
      const px=cake.x+Math.cos(a)*208;
      const py=cake.y+Math.sin(a)*113;
      if(hold.key==='cream-'+cream)
        ring(px,py,hold.t/(inputMode==='gaze'?.65:.44),28);
      txt('Follow the pink cream puffs in order',640,664,19,C.dim);
    }
    if(state==='honey'){
      const ready=time>=honeyZoomDuration;
      txt(ready
          ?`Honey time left: ${Math.max(0,Math.ceil(honeyRequiredSeconds(inputMode)-honeyTime))}s · ${honeyTiles.size}/${inputMode==='gaze'?12:60} coverage`
          :'Cake is getting closer... Start drawing when it settles!',
        640,664,18,C.dim);
      round(415,691,450,8,4,'#eedacf');
      round(415,691,450*clamp(Math.min(
        honeyTime/honeyRequiredSeconds(inputMode),
        honeyTiles.size/(inputMode==='gaze'?12:60)),0,1),8,4,C.gold);
    }

    if(state==='decorate'){
      // Already placed toppings are always visible and never move again.
      for(const item of decorations){
        decoDraw(item.type,item.x,item.y,0.92);
      }
      // A preview follows the user's pointer (or gaze), with a soft position cue.
      if(chosen!==null && mouse.inside && decorationPointAllowed(mouse)){
        ctx.save();ctx.globalAlpha=0.70;
        decoDraw(chosen,mouse.x,mouse.y,0.94);
        ctx.restore();
        if(hold.key==='decor-place'){
          ring(mouse.x,mouse.y,hold.t/decorPlaceSeconds,35);
        }
      }
      // Large labelled ingredient cards, moved to the RIGHT of the cake.
      // The cards are outside the allowed cake-placement region, so a player
      // can select another fruit without accidentally placing an item.
      for(let i=0;i<3;i++){
        const b=decorButtons[i];
        round(decorCard.x,b.y-decorCard.h/2,
          decorCard.w,decorCard.h,25,
          chosen===i?'#ffecf3':'#fffaf7f0',
          chosen===i?C.deep:'#e5cbd0');
        ellipse(b.x,b.y+3,41,41,'#8f665223');
        ellipse(b.x,b.y,38,38,
          chosen===i?'#ffe8f0':'#fff9f4',
          chosen===i?C.deep:'#e2b9b9',chosen===i?4:2);
        decoDraw(i,b.x,b.y,0.89);
        txt(['STRAWBERRY','BLUEBERRY','STAR'][i],
          1190,b.y,14,chosen===i?C.deep:C.ink);
        if(hold.key==='decor-select-'+i)
          ring(b.x,b.y,hold.t/decorSelectSeconds,45);
      }
      const canFinish=decorations.length>0;
      round(decorFinish.x,decorFinish.y,decorFinish.w,decorFinish.h,22,
        canFinish?C.deep:'#e5dce0',canFinish?'#c96186':'#d4cbd0');
      txt('FINISH DECORATING',decorFinish.x+decorFinish.w/2,
        decorFinish.y+decorFinish.h/2,18,canFinish?'#ffffff':C.dim);
      txt(chosen===null?'Choose a topping on the right':
          'Hold on the cake to place · move to a new spot to repeat',
          640,602,17,C.dim);
    }

    if(state==='creamDone'){
      chapter3CreamConfetti(time);
      if(time>=0.65)chapter3CreamResultPanel(time);
    }

    if(state==='honeyDone'){
      chapter3HoneyConfetti(time);
      if(time>=0.65)chapter3HoneyResultPanel(time);
    }

    } else {
      drawFinalShowcase();
    }
  }

  if(messageTime>0&&state!=='home'&&state!=='result'){
    round(424,125,430,43,19,'#fff9f2ed');
    txt(message,639,147,17,C.deep);
  }
}

// Completion effects use only Canvas shapes; no additional image assets needed.
// LOOOOK_CH2_MAZE_V1: live Canvas maze + separate Bakery SVG.
const bakeryHouse=new Image();
bakeryHouse.src='./assets/objects/bakery-house.svg?v=smoke-fix-31';
// LOOOOK_CH2_BAKERY_SMOKE_V3_1: more visible, independently animated chimney steam.
// Smoke is placed at the house chimney mouth in native SVG coordinates.
function drawBakerySmoke(){
  const houseX=1041, houseY=367, houseW=207, houseH=209;
  const mouthX=houseX+207*(houseW/260);
  const mouthY=houseY+43*(houseH/260);
  ctx.save();
  for(let i=0;i<4;i++){
    // Each puff takes about 3 seconds to rise; new puffs start every 0.75 s.
    const progress=((time/3)+i/4)%1;
    const fadeIn=clamp(progress*9,0,1);
    const fadeOut=clamp((1-progress)*3.2,0,1);
    const opacity=Math.min(fadeIn,fadeOut)*0.85;
    const x=mouthX+Math.sin(time*1.15+i*1.9)*6 + 19*progress;
    const y=mouthY-94*progress;
    const r=7+10*progress;
    ctx.globalAlpha=opacity;
    ellipse(x-r*.42,y,r*.80,r*.68,'#fffdf7','#bca79e',1.1);
    ellipse(x+r*.32,y-r*.34,r*.77,r*.83,'#fffdf7','#bca79e',1.1);
    ellipse(x+r*.68,y+r*.12,r*.65,r*.56,'#fffdf7','#bca79e',1.1);
  }
  ctx.restore();
}

function mazeBush(x,y,scale=1){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ellipse(-23,3,30,18,'#a8d09b');
  ellipse(1,-9,34,25,'#b7dba5');
  ellipse(28,4,29,19,'#99c68d');
  ellipse(5,9,45,13,'#a8d09b');
  ctx.restore();
}
function mazeStone(x,y,scale=1){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ellipse(-19,7,25,14,'#c6c5c2','#a4aaa6',2);
  ellipse(19,3,32,20,'#d1cfcd','#a4aaa6',2);
  ellipse(12,-2,14,5,'#e6e3df');
  ctx.restore();
}
function drawChapter2Maze(){
  // The same approved low-saturation garden is already drawn by sky().
  // All trail and navigation share mazePath, so the displayed maze is playable.
  // Removed floating stones and bushes; approved garden background provides decoration.
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();
  ctx.moveTo(mazePath[0].x,mazePath[0].y);
  for(const p of mazePath.slice(1))ctx.lineTo(p.x,p.y);
  ctx.strokeStyle='#759d7b';ctx.lineWidth=91;ctx.stroke();
  ctx.strokeStyle='#fff6d9';ctx.lineWidth=79;ctx.stroke();
  ctx.strokeStyle='#e5d2aa';ctx.lineWidth=3.5;
  ctx.setLineDash([12,14]);ctx.stroke();ctx.setLineDash([]);
  ctx.restore();
  // Subtle corner guidance, not a dense row of numbered buttons.
  mazePath.slice(1).forEach((p,i)=>{
    const reached=i<mazeCheckpoint;
    const next=i===mazeCheckpoint;
    ellipse(p.x,p.y,next?10:6,next?10:6,
      reached?'#9acfa5':next?'#efb96a':'#edddaf');
    if(next){
      ctx.save();ctx.globalAlpha=.22+.09*Math.sin(time*3);
      ellipse(p.x,p.y,17,17,'#f7ce75');ctx.restore();
    }
  });
  // Bakery occupies the right-hand destination; only its image is decorative.
  if(bakeryHouse.complete&&bakeryHouse.naturalWidth){
    ctx.drawImage(bakeryHouse,1041,367,207,209);
  }else{
    round(1050,415,179,133,24,'#fff1d9','#ce9d8c');
    txt('BAKERY',1138,478,22,C.deep);
  }
  drawBakerySmoke();
  beeDraw(bee.x,bee.y,.88,mazeFacing);
}

// LOOOOK_CH2_FLIGHT_POLISH_V1
// Reuses the real flight trail on both the gameplay and the result screen.
function drawChapter2FlightTrail(){
  ctx.beginPath();
  ctx.moveTo(170,478);
  for(const p of cp)ctx.lineTo(...p);
  ctx.strokeStyle='#ffffffd9';
  ctx.lineWidth=82;
  ctx.lineCap='round';
  ctx.lineJoin='round';
  ctx.stroke();
  ctx.strokeStyle='#a6cbb6';
  ctx.lineWidth=4;
  ctx.setLineDash([12,15]);
  ctx.stroke();
  ctx.setLineDash([]);
  cp.forEach((p,i)=>{
    ellipse(...p,34,34,
      i<flightStep?'#9bd4a6':
      i===flightStep?'#f2bdcb':'#fffce5',
      '#ffffff',4);
    txt(String(i+1),p[0],p[1],21,C.ink);
  });
  beeDraw(bee.x,bee.y,1.2,flightFacing);
}
function chapter2FlightResultPanel(t){
  const p=clamp(t/chapter2PanelDuration,0,1);
  const ease=1-Math.pow(1-p,3);
  // Soft fade + gentle pop, while the button keeps its original hitbox.
  ctx.save();
  ctx.globalAlpha=ease;
  ctx.translate(640,359);
  const scale=0.94+0.06*ease;
  ctx.scale(scale,scale);
  ctx.translate(-640,-359+(1-ease)*14);
  overlay('Beautiful flying!',
    'Now follow the winding trail to the bakery.',
    'ENTER MAZE');
  ctx.restore();
}

// LOOOOK_CH3_CREAM_CELEBRATION_V1 — stays on the finished cream cake.
// LOOOOK_CH3_HONEY_CELEBRATION_V1
// Canvas-only celebration in screen coordinates, over the zoomed cake.
function chapter3HoneyConfetti(t){
  const colors=['#ed9cb8','#f7c86c','#a7cfb6','#bcaee5','#a7d2e2'];
  const fade=clamp(t/.28,0,1)*clamp((3.7-t)/1.1,0,1);
  if(fade<=0)return;
  ctx.save();
  for(let i=0;i<56;i++){
    const y=-80-((i*37)%275)+t*(96+(i%7)*18);
    if(y<143||y>690)continue;
    const x=95+((i*139)%1100)+Math.sin(t*1.4+i*1.4)*16;
    ctx.save();
    ctx.globalAlpha=fade*.83;
    ctx.translate(x,y);
    ctx.rotate(t*(.75+(i%5)*.12)+i*.6);
    ctx.fillStyle=colors[i%colors.length];
    if(i%4===0)ellipse(0,0,4,4,colors[i%colors.length]);
    else ctx.fillRect(-3,-6,6,12);
    ctx.restore();
  }
  for(let i=0;i<9;i++){
    const a=i*TAU/9+.18;
    const x=640+Math.cos(a)*480;
    const y=415+Math.sin(a)*230;
    const r=5+1.5*Math.sin(t*3+i);
    ctx.globalAlpha=fade*(.62+.22*Math.sin(t*2+i)**2);
    ctx.fillStyle=i%2?'#f7c15e':'#f2a4bc';
    ctx.beginPath();
    ctx.moveTo(x,y-r*1.7);
    ctx.quadraticCurveTo(x+r*.23,y-r*.23,x+r,y);
    ctx.quadraticCurveTo(x+r*.23,y+r*.23,x,y+r*1.7);
    ctx.quadraticCurveTo(x-r*.23,y+r*.23,x-r,y);
    ctx.quadraticCurveTo(x-r*.23,y-r*.23,x,y-r*1.7);
    ctx.fill();
  }
  ctx.restore();
}
function chapter3HoneyResultPanel(t){
  const p=clamp((t-.65)/.55,0,1);
  const ease=p*p*(3-2*p);
  ctx.save();
  ctx.globalAlpha=ease;
  ctx.translate(640,359);
  const scale=.95+.05*ease;
  ctx.scale(scale,scale);
  ctx.translate(-640,-359+(1-ease)*16);
  overlay('Honey complete!',
    'Beautiful! Your golden honey is ready.',
    'DECORATE');
  ctx.restore();
}

function chapter3CreamConfetti(t){
  const colors=['#ec9db7','#f2cb74','#9fceaa','#b8a9df','#a6cdda'];
  const fade=clamp(t/0.3,0,1)*clamp((3.8-t)/1.2,0,1);
  if(fade<=0)return;
  ctx.save();
  // Confetti is intentionally light and stays below the top instruction bar.
  for(let i=0;i<52;i++){
    const x0=140+((i*151)%1000);
    const y=-70-((i*43)%290)+t*(89+(i%8)*17);
    if(y<158||y>665)continue;
    const x=x0+Math.sin(t*1.35+i*1.41)*16;
    ctx.save();
    ctx.globalAlpha=fade*.84;
    ctx.translate(x,y);
    ctx.rotate(t*(.7+(i%4)*.19)+i*.8);
    ctx.fillStyle=colors[i%colors.length];
    if(i%4===0)ellipse(0,0,4,4,colors[i%colors.length]);
    else ctx.fillRect(-3,-5,6,10);
    ctx.restore();
  }
  // Subtle four-point stars frame the cake without covering frosting targets.
  for(let i=0;i<8;i++){
    const a=i*TAU/8+.14;
    const x=cake.x+Math.cos(a)*315;
    const y=cake.y+Math.sin(a)*177;
    const sz=5+2*Math.sin(t*3+i*2);
    ctx.save();
    ctx.globalAlpha=fade*(.55+.3*Math.sin(t*2+i)**2);
    ctx.fillStyle=i%2?'#f4bb68':'#e9a4c1';
    ctx.beginPath();
    ctx.moveTo(x,y-sz*1.7);
    ctx.quadraticCurveTo(x+sz*.22,y-sz*.22,x+sz,y);
    ctx.quadraticCurveTo(x+sz*.22,y+sz*.22,x,y+sz*1.7);
    ctx.quadraticCurveTo(x-sz*.22,y+sz*.22,x-sz,y);
    ctx.quadraticCurveTo(x-sz*.22,y-sz*.22,x,y-sz*1.7);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
function chapter3CreamResultPanel(t){
  const p=clamp((t-0.65)/0.55,0,1);
  const ease=p*p*(3-2*p);
  ctx.save();
  ctx.globalAlpha=ease;
  ctx.translate(640,359);
  const scale=.95+.05*ease;
  ctx.scale(scale,scale);
  ctx.translate(-640,-359+(1-ease)*16);
  overlay('Cream complete!',
    'Beautiful! Now add your golden honey.',
    'DRAW HONEY');
  ctx.restore();
}

function chapter1Confetti(t){
  const colors=['#f1a6bd','#f5c95c','#a5cfb5','#b6a9e0','#a6cfe4'];
  ctx.save();
  const active=clamp(t/0.4,0,1)*clamp((3.2-t)/0.9,0,1);
  // Deterministic positions keep the animation smooth between frames.
  for(let i=0;i<54;i++){
    const seed=((i*73+29)%101)/101;
    const x0=75+((i*137)%1130);
    const speed=64+(i%7)*19;
    const x=x0+Math.sin(t*1.5+i*1.23)*18;
    const y=-55-((i*31)%230)+t*speed;
    if(y<105||y>H+18)continue; // keep the top UI readable
    ctx.save();
    ctx.globalAlpha=active*0.83;
    ctx.translate(x,y);
    ctx.rotate(t*(0.8+(i%5)*0.13)+i);
    ctx.fillStyle=colors[i%colors.length];
    if(i%3===0)ellipse(0,0,4.5,4.5,colors[i%colors.length]);
    else ctx.fillRect(-3.5,-6,7,12);
    ctx.restore();
  }
  // A small golden sparkle above the full jar.
  for(let i=0;i<6;i++){
    const a=i*TAU/6+t*0.14;
    const radius=104+7*Math.sin(t*3+i);
    const x=jarCenter.x+Math.cos(a)*radius;
    const y=jarCenter.y-110+Math.sin(a)*55;
    ctx.globalAlpha=active*0.72;
    ellipse(x,y,3.5+Math.sin(t*4+i),3.5+Math.sin(t*4+i),'#ffc650');
  }
  ctx.restore();
}
function chapter1CelebrationPanel(progress){
  const alpha=progress*progress*(3-2*progress);
  ctx.save();
  ctx.globalAlpha=alpha;
  // Same button placement as the original game, so mouse and gaze targets remain valid.
  round(320,184+(1-alpha)*18,640,350,34,'#fffcf2f0','#ebd9d9');
  txt('Chapter 1 complete!',640,260+(1-alpha)*18,37,C.deep);
  txt('Great job! Your honey jar is full.',640,325+(1-alpha)*18,21,C.dim);
  txt('Ready to fly home?',640,357+(1-alpha)*18,19,C.dim);
  btn('FLY HOME',452,409,376,69,true);
  ctx.restore();
}

function overlay(title,desc,button){
  round(320,184,640,350,34,
    '#fffcf2f4','#ebd9d9');
  txt(title,640,260,37,C.deep);
  txt(desc,640,329,21,C.dim);
  btn(button,452,409,376,69,true);
}

function chapterDone(title,desc,button){
  header('LOOOOK','Your adventure continues','★');
  beeDraw(632,291,1.5);
  overlay(title,desc,button);
}

function click(){
  if(state==='home'){
    if(hit(482,350,350,63)){
      transition('calibration');
    }else if(hit(270,596,210,52)){
      transition('flower');
    }else if(hit(535,596,210,52)){
      flightStep=0;
      transition('flight');
    }else if(hit(800,596,210,52)){
      cream=0;
      transition('cream');
    }
  }else if(state==='calibration'&&hit(455,506,370,60)){
    transition('flower');
  }else if(state==='flowerDone'&&time>=chapter1CelebrateDelay&&hit(452,409,376,69)){
    flightStep=0;
    transition('flight');
  }else if(state==='flightDone'&&time>=chapter2PanelDuration&&hit(452,409,376,69)){
    transition('maze');
  }else if(state==='mazeDone'&&time>=chapter2MazePanelDelay&&hit(452,409,376,69)){
    cream=0;
    transition('cream');
  }else if(state==='creamDone'&&time>=creamCelebrateDelay&&hit(452,409,376,69)){
    transition('honey');
  }else if(state==='honeyDone'&&time>=honeyCelebrateDelay&&hit(452,409,376,69)){
    transition('decorate');
  }else if(state==='decorate'){
    // Explicit completion is clickable in Mouse Mode. Ingredient selection
    // and topping placement are intentionally dwell-only in both modes.
    if(hit(decorFinish.x,decorFinish.y,decorFinish.w,decorFinish.h)){
      finishDecorating();
      return;
    }
  }else if(state==='result'&&time>=showcasePanelAt+.48&&hit(showcaseRestart.x,showcaseRestart.y,showcaseRestart.w,showcaseRestart.h)){
    restart();
  }
}

// ========================================
// REGION-BASED GAZE HEAT
// ========================================

// How much accumulated attention is needed.
const MENU_HEAT_REQUIRED=1.20;

// How slowly heat falls when gaze moves away.
const MENU_DECAY_PER_SECOND=0.33;

// Extra recognition area outside visible buttons.
const MENU_MARGIN_X=72*LOOOOK_GAZE_RANGE_V27;
const MENU_MARGIN_Y=60*LOOOOK_GAZE_RANGE_V27;

let menuHeat=Object.create(null);
let menuActiveKey=null;
let menuLock=0;

function clearMenuHeat(){
  menuHeat=Object.create(null);
  menuActiveKey=null;
}

function menuActions(){
  const actions={
    home:[
      ['start',482,350,350,63],
      ['chapter1',270,596,210,52],
      ['chapter2',535,596,210,52],
      ['chapter3',800,596,210,52]
    ],
    calibration:[
      ['continue',455,506,370,60]
    ],
    flowerDone:time>=chapter1CelebrateDelay ? [
      ['next',452,409,376,69]
    ] : [],
    flightDone:time>=chapter2PanelDuration ? [
      ['next',452,409,376,69]
    ] : [],
    mazeDone:time>=chapter2MazePanelDelay ? [
      ['next',452,409,376,69]
    ] : [],
    creamDone:time>=creamCelebrateDelay ? [
      ['next',452,409,376,69]
    ] : [],
    honeyDone:time>=honeyCelebrateDelay ? [
      ['next',452,409,376,69]
    ] : [],
    decorate:decorations.length>0 ? [
      ['finishDecor',decorFinish.x,decorFinish.y,decorFinish.w,decorFinish.h]
    ] : [],
    result:time>=showcasePanelAt+.48 ? [
      ['restart',showcaseRestart.x,showcaseRestart.y,showcaseRestart.w,showcaseRestart.h]
    ] : []
  };
  return actions[state]||[];
}

function scoreMenuArea(area){
  if(!mouse.inside)return 0;

  const [,x,y,w,h]=area;
  if(area[0]==='finishDecor'){
    // Use a larger gaze-safe target around the raised FINISH button.
    // Only the gaze menu uses this margin; mouse clicking stays exact.
    return mouse.x>=x-16&&mouse.x<=x+w+16&&
      mouse.y>=y-14&&mouse.y<=y+h+15 ? 1 : 0;
  }

  // Calculate distance outside the visible button.
  const dx=Math.max(x-mouse.x,0,mouse.x-(x+w));
  const dy=Math.max(y-mouse.y,0,mouse.y-(y+h));

  if(dx>MENU_MARGIN_X||dy>MENU_MARGIN_Y){
    return 0;
  }

  // Full attention inside the button.
  if(dx===0&&dy===0){
    return 1;
  }

  // Partial attention in the surrounding area.
  return 0.68+0.32*(
    1-Math.max(
      dx/MENU_MARGIN_X,
      dy/MENU_MARGIN_Y
    )
  );
}

function gazeMenu(dt){
  if(inputMode!=='gaze'){
    clearMenuHeat();
    return;
  }

  if(menuLock>0){
    menuLock=Math.max(0,menuLock-dt);
    return;
  }

  const areas=menuActions();

  if(!areas.length){
    clearMenuHeat();
    return;
  }

  let best=null;
  let bestScore=0;

  for(const area of areas){
    const score=scoreMenuArea(area);

    if(score>bestScore){
      best=area;
      bestScore=score;
    }
  }

  const activeKey=best
    ? `${state}:${best[0]}`
    : null;

  menuActiveKey=activeKey;

  for(const area of areas){
    const key=`${state}:${area[0]}`;
    const old=menuHeat[key]||0;

    if(key===activeKey){
      menuHeat[key]=Math.min(
        MENU_HEAT_REQUIRED,
        old+dt*bestScore
      );
    }else{
      menuHeat[key]=Math.max(
        0,
        old-dt*MENU_DECAY_PER_SECOND
      );
    }
  }

  if(
    !best||
    menuHeat[activeKey]<MENU_HEAT_REQUIRED
  ){
    return;
  }

  // Trigger the original game's click action
  // using the real button center.
  const [,x,y,w,h]=best;
  const saved={...mouse};

  mouse.x=x+w/2;
  mouse.y=y+h/2;
  mouse.inside=true;

  clearMenuHeat();
  menuLock=0.65;

  click();

  Object.assign(mouse,saved);
}

function drawMenuHeat(){
  if(inputMode!=='gaze')return;

  for(const area of menuActions()){
    const [id,x,y,w,h]=area;
    const heat=menuHeat[`${state}:${id}`]||0;

    if(heat<0.02)continue;

    const progress=clamp(
      heat/MENU_HEAT_REQUIRED,0,1
    );

    // Yellow bar shows accumulated gaze heat.
    round(
      x+10,y+h-11,w-20,6,3,
      '#ffe5ed'
    );

    round(
      x+10,y+h-11,
      (w-20)*progress,
      6,3,C.gold
    );

    if(`${state}:${id}`===menuActiveKey){
      ring(
        x+w/2,
        y+h/2,
        progress,
        Math.min(h/2+19,58)
      );
    }
  }
}

// ========================================
// MOUSE INPUT
// ========================================

function pointer(e){
  const r=cv.getBoundingClientRect();

  mouse.x=(e.clientX-r.left)/r.width*W;
  mouse.y=(e.clientY-r.top)/r.height*H;

  mouse.inside=
    mouse.x>=0&&mouse.x<=W&&
    mouse.y>=0&&mouse.y<=H;
}

cv.addEventListener('pointermove',e=>{
  if(inputMode==='mouse')pointer(e);
});

cv.addEventListener('pointerenter',e=>{
  if(inputMode==='mouse')pointer(e);
});

cv.addEventListener('pointerleave',()=>{
  if(inputMode!=='mouse')return;
  mouse.inside=false;
  resetHold();
});

cv.addEventListener('pointerdown',e=>{
  if(inputMode!=='mouse')return;
  pointer(e);
  click();
});

// ========================================
// MAIN GAME LOOP
// ========================================

function frame(t){
  // The first RAF timestamp may precede performance.now(): never step time backwards.
  let dt=Math.max(0,Math.min((t-last)/1000,.045));
  last=t;

  if(!gamePausedForFineTune){
    if(
      inputMode==='gaze'&&
      t-lastGazeAt>550
    ){
      mouse.inside=false;
      resetHold();
    }
    update(dt);
    gazeMenu(dt);
  }

  ctx.clearRect(0,0,W,H);
  draw();

  // Draw the accumulated attention indicator only during gameplay.
  if(!gamePausedForFineTune)drawMenuHeat();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

})();
