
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
let flightStep=0,bee={x:170,y:460};
let mazeFails=0,mazeCheckpoint=0;
let cream=0,honeyTime=0,honeyDistance=0;
let honeyTiles=new Set(),honeyPath=[];
let chosen=null,placed=[false,false,false];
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
const mazePath=[
  {x:166,y:370},{x:365,y:370},
  {x:365,y:530},{x:610,y:530},
  {x:610,y:306},{x:890,y:306},
  {x:890,y:460},{x:1115,y:460}
];
const cake={x:640,y:415,rx:255,ry:155};
const decorPos=[[450,566],[650,568],[856,568]];
const decorPlace=[[557,390],[720,394],[638,453]];

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

let inputMode='mouse';
let lastGazeAt=0;

window.LOOOOK_INPUT={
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
      decorations:placed.filter(Boolean).length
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
  ctx.font=`${weight} ${size}px system-ui,-apple-system,Segoe UI,sans-serif`;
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
  message=t;
  messageTime=2.2;
}
function transition(s){
  completedTimes[state]=time;
  state=s;
  time=0;
  resetHold();
  clearMenuHeat();
  if(s==='flight')bee={x:165,y:478};
  if(s==='maze'){
    bee={x:166,y:370};
    mazeCheckpoint=0;
  }
  if(s==='result')toast('You made a honey cake!');
}
function restart(){
  flowers=0;carrying=false;targetFlower=-1;
  bottle=0;flightStep=0;cream=0;
  honeyTime=0;honeyDistance=0;
  honeyTiles.clear();honeyPath=[];
  chosen=null;placed=[false,false,false];
  mazeFails=0;gazeBreaks=0;completedTimes={};
  totalStart=performance.now();
  transition('home');
}
function sky(){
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
function beeDraw(x, y, scale = 1) {
  const wingFrame = Math.floor(time * 10) % 4;
  const antennaFrame = Math.floor(time / 0.7) % 8;
  const isBlinking = (time % 4.7) > 4.55;
  const image = beeFrames[isBlinking ? 'blink' : 'open'][wingFrame][antennaFrame];
  const backup = beeFrames.open[0][0];
  const ready = image && image.complete && image.naturalWidth > 0;
  const backupReady = backup.complete && backup.naturalWidth > 0;
  const selected = ready ? image : (backupReady ? backup : null);
  if (!selected) {
    beeDrawFallback(x, y, scale);
    return;
  }
  const width = 110 * scale;
  const height = 89 * scale;
  const floatY = Math.sin(time * 2.2) * 4;
  ctx.drawImage(selected, x - width / 2, y - height / 2 + floatY, width, height);
}

function flowerDraw(x,y,col='#f39dba',s=1){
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
function jar(x,y,fill=0){
  round(x-65,y-69,130,142,26,'#ffffffb9','#9cc9cb');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x-57,y-58,114,125,20);
  ctx.clip();
  round(x-57,y+67-fill*125,114,fill*125,5,'#f7bb49');
  ctx.restore();
  round(x-54,y-82,108,25,10,'#e7a5ad','#cc879c');
  txt('HONEY',x,y+5,16,'#80616c');
}
function cakeDraw(){
  ellipse(cake.x,cake.y+71,280,165,'#b07e8466');
  ellipse(cake.x,cake.y+44,265,154,'#efbe91','#c28c68',4);
  ellipse(cake.x,cake.y,255,155,'#fff1d3','#d1a788',7);
  ellipse(cake.x,cake.y-10,236,138,'#fffefa','#f0d9cb',3);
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
    if(!carrying){
      let index=flowerPos.findIndex(p=>
        inEllipse(p[0],p[1],
          inputMode==='gaze'?86:52,
          inputMode==='gaze'?80:58)
      );
      if(dwell('flower-'+index,index>=0,dt,
        inputMode==='gaze'?1.6:5)){
        targetFlower=index;
        carrying=true;
        bee.x=flowerPos[index][0]-65;
        bee.y=flowerPos[index][1]-50;
        toast('Nectar collected! Look at the honey jar.');
      }
    }else if(dwell(
      'jar',
      inEllipse(1060,510,
        inputMode==='gaze'?115:82,
        inputMode==='gaze'?115:93),
      dt,inputMode==='gaze'?1.6:5
    )){
      flowers++;
      bottle=flowers/5;
      carrying=false;
      toast('Honey +20%!');
      if(flowers>=5)transition('flowerDone');
    }

  }else if(state==='flight'){
    let p=cp[flightStep];
    if(p&&mouse.inside){
      let aim=inputMode==='gaze'&&
        Math.hypot(mouse.x-p[0],mouse.y-p[1])<195
        ? {x:p[0],y:p[1]} : mouse;
      let vx=aim.x-bee.x,vy=aim.y-bee.y;
      let dd=Math.hypot(vx,vy);
      if(dd>6){
        let speed=Math.min(210*dt,dd);
        bee.x+=vx/dd*speed;
        bee.y+=vy/dd*speed;
      }
    }
    if(p&&d(bee,{x:p[0],y:p[1]})<43){
      flightStep++;
      toast('Checkpoint!');
      if(flightStep>=4)transition('flightDone');
    }

  }else if(state==='maze'){
    if(mouse.inside){
      const goal=mazePath[mazeCheckpoint+1];
      if(inputMode==='gaze'&&goal&&d(mouse,goal)<240){
        const vx=goal.x-bee.x,vy=goal.y-bee.y;
        const dd=Math.hypot(vx,vy);
        if(dd>0){
          const speed=Math.min(145*dt,dd);
          bee.x+=vx/dd*speed;
          bee.y+=vy/dd*speed;
        }
      }else if(inputMode==='mouse'){
        let vx=mouse.x-bee.x,vy=mouse.y-bee.y;
        let dd=Math.hypot(vx,vy);
        if(dd>8){
          let speed=Math.min(138*dt,dd);
          let next={
            x:bee.x+vx/dd*speed,
            y:bee.y+vy/dd*speed
          };
          let seg=mazePath[mazeCheckpoint];
          let end=mazePath[mazeCheckpoint+1];
          if(end){
            const dist=pointSegmentDistance(next,seg,end);
            if(dist>42){
              mazeFails++;
              bee.x=seg.x;
              bee.y=seg.y;
              toast('Oops! Follow the path.');
            }else{
              bee.x=next.x;
              bee.y=next.y;
            }
          }
        }
      }
    }
    let goal=mazePath[mazeCheckpoint+1];
    if(goal&&d(bee,goal)<32){
      mazeCheckpoint++;
      toast('Great turn!');
      if(mazeCheckpoint>=mazePath.length-1)
        transition('mazeDone');
    }

  }else if(state==='cream'){
    const dx=mouse.x-cake.x,dy=mouse.y-cake.y;
    const norm=Math.hypot(dx/214,dy/118);
    const angle=(Math.atan2(dy/118,dx/214)+TAU)%TAU;
    const sector=Math.floor(
      ((angle+Math.PI/2+TAU)%TAU)/TAU*10
    )%10;
    const a=-Math.PI/2+(cream+.5)*TAU/10;
    const px=cake.x+Math.cos(a)*208;
    const py=cake.y+Math.sin(a)*113;
    const valid=mouse.inside&&(
      inputMode==='gaze'
        ? Math.hypot(mouse.x-px,mouse.y-py)<79
        : norm>.70&&norm<1.26&&sector===cream
    );
    if(dwell('cream-'+cream,valid,dt,
      inputMode==='gaze'?.65:.44)){
      cream++;
      toast('Cream swirl!');
      if(cream===10)transition('creamDone');
    }

  }else if(state==='honey'){
    const valid=inEllipse(cake.x,cake.y-10,213,117);
    if(valid){
      const p={x:mouse.x,y:mouse.y};
      if(honeyPath.length){
        let lastp=honeyPath[honeyPath.length-1];
        if(lastp===null){
          honeyPath.push(p);
        }else if(d(lastp,p)>2){
          honeyDistance+=Math.min(d(lastp,p),50);
          honeyPath.push(p);
        }
      }else{
        honeyPath.push(p);
      }
      honeyTiles.add(
        `${Math.floor((p.x-425)/20)}:${Math.floor((p.y-295)/20)}`
      );
    }else if(
      honeyPath.length&&
      honeyPath[honeyPath.length-1]!==null
    ){
      honeyPath.push(null);
    }
    honeyTime+=dt;
    if(
      honeyTime>=(inputMode==='gaze'?12:20)&&
      honeyTiles.size>=(inputMode==='gaze'?12:60)
    ){
      transition('honeyDone');
    }

  }else if(state==='decorate'){
    if(chosen===null){
      let idx=decorPos.findIndex((p,i)=>
        !placed[i]&&inEllipse(p[0],p[1],
          inputMode==='gaze'?66:48,
          inputMode==='gaze'?57:43)
      );
      if(dwell('choose-'+idx,idx>=0,dt,
        inputMode==='gaze'?1.3:3)){
        chosen=idx;
        toast(
          ['Strawberry','Blueberries','Star'][idx]+
          ' selected! Move to cake.'
        );
      }
    }else{
      const valid=inEllipse(cake.x,cake.y-10,210,118);
      if(dwell('place-'+chosen,valid,dt,
        inputMode==='gaze'?1.3:3)){
        placed[chosen]=true;
        chosen=null;
        toast('Decoration placed!');
        if(placed.every(Boolean))transition('result');
      }
    }
  }
}

function draw(){
  sky();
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

  }else if(state==='flower'){
    header(
      'CHAPTER 1 · COLLECT THE HONEY',
      carrying
        ? (inputMode==='gaze'
          ? 'Look at the jar to store nectar'
          : 'Hold over the jar for 5 seconds')
        : (inputMode==='gaze'
          ? 'Look at a flower to collect nectar'
          : 'Hold on any flower for 5 seconds'),
      `${flowers}/5`
    );
    for(let i=0;i<5;i++){
      flowerDraw(
        ...flowerPos[i],
        ['#eb9cbb','#f1bf81','#c0aee2',
         '#f2a7c0','#b2cdd8'][i]
      );
      if(!carrying&&hold.key==='flower-'+i){
        ring(...flowerPos[i],
          hold.t/(inputMode==='gaze'?1.6:5),55);
      }
    }
    jar(1060,510,bottle);
    if(carrying&&hold.key==='jar')
      ring(1060,510,hold.t/(inputMode==='gaze'?1.6:5),93);
    beeDraw(carrying?bee.x:105,505,1.2);
    txt('NECTAR '+(carrying?'READY':'WAITING'),
      153,574,17,C.ink);
    gardenDecor();

  }else if(state==='flowerDone'){
    chapterDone(
      'Chapter 1 complete!',
      'Your honey jar is full. Time to fly home!',
      'FLY HOME'
    );

  }else if(state==='flight'){
    header(
      'CHAPTER 2 · BEE FLIGHT',
      'Guide the bee through the glowing checkpoints',
      `${flightStep}/4`
    );
    ctx.beginPath();
    ctx.moveTo(170,478);
    for(let p of cp)ctx.lineTo(...p);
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
    beeDraw(bee.x,bee.y,1.2);
    txt(inputMode==='gaze'
      ? 'Look toward the next numbered checkpoint'
      : 'Move the pointer ahead of the bee to steer',
      640,626,20,C.dim);

  }else if(state==='flightDone'){
    chapterDone(
      'Beautiful flying!',
      'Now follow the winding trail to the bakery.',
      'ENTER MAZE'
    );

  }else if(state==='maze'){
    header(
      'CHAPTER 2 · BEE MAZE',
      'Stay on the trail · avoid the garden walls',
      `${mazeCheckpoint}/${mazePath.length-1}`
    );
    ctx.beginPath();
    ctx.moveTo(mazePath[0].x,mazePath[0].y);
    for(let p of mazePath.slice(1))
      ctx.lineTo(p.x,p.y);
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.strokeStyle='#719879';
    ctx.lineWidth=117;
    ctx.stroke();
    ctx.strokeStyle='#fff7d9';
    ctx.lineWidth=99;
    ctx.stroke();
    ctx.strokeStyle='#e7d4ac';
    ctx.lineWidth=4;
    ctx.setLineDash([12,12]);
    ctx.stroke();
    ctx.setLineDash([]);
    for(let i=1;i<mazePath.length;i++){
      let p=mazePath[i];
      ellipse(p.x,p.y,13,13,
        i<=mazeCheckpoint?'#81c6a1':'#f6bf70');
    }
    beeDraw(bee.x,bee.y,.88);
    round(1030,392,165,110,25,'#f4cfa8','#c29576');
    txt('BAKERY',1112,439,21,'#8d566d');

  }else if(state==='mazeDone'){
    chapterDone(
      'You made it home!',
      'Let’s bake a beautiful honey cake.',
      'MAKE THE CAKE'
    );

  }else if([
    'cream','creamDone','honey',
    'honeyDone','decorate','result'
  ].includes(state)){
    const stage=
      state==='cream'?'SPREAD CREAM':
      state==='honey'?'DRAW HONEY':
      state==='decorate'?'ADD DECORATIONS':
      state==='result'?'YOUR CREATION':'LET’S BAKE';

    header(
      'CHAPTER 3 · MAKE THE CAKE',
      stage,
      state==='cream'?`${cream}/10`:
      state==='honey'?`${Math.floor(honeyTime)}s / 20s`:
      state==='decorate'?`${placed.filter(Boolean).length}/3`:'✓'
    );

    round(82,147,1116,532,35,'#fff8edcf','#fff');
    cakeDraw();

    for(let i=0;i<10;i++){
      let a=-Math.PI/2+(i+.5)*TAU/10;
      let px=cake.x+Math.cos(a)*208;
      let py=cake.y+Math.sin(a)*113;
      if(i<cream||state!=='cream'){
        ellipse(px,py,22,13,'#fefeff','#f0dce5',2);
      }else if(i===cream){
        ellipse(px,py,27,19,'#f8bdd1','#dd83a7',2);
      }
    }

    if(state==='cream'){
      let a=-Math.PI/2+(cream+.5)*TAU/10;
      const px=cake.x+Math.cos(a)*208;
      const py=cake.y+Math.sin(a)*113;
      if(hold.key==='cream-'+cream)
        ring(px,py,
          hold.t/(inputMode==='gaze'?.65:.44),28);
      txt('Follow the pink cream puffs in order',
        640,624,19,C.dim);
    }

    if([
      'honey','honeyDone','decorate','result'
    ].includes(state)){
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cake.x,cake.y-10,213,117,0,0,TAU);
      ctx.clip();
      ctx.beginPath();
      let open=false;
      for(let p of honeyPath){
        if(p){
          if(!open){
            ctx.moveTo(p.x,p.y);
            open=true;
          }else{
            ctx.lineTo(p.x,p.y);
          }
        }else{
          open=false;
        }
      }
      ctx.strokeStyle='#e8ac43';
      ctx.lineWidth=15;
      ctx.lineJoin='round';
      ctx.lineCap='round';
      ctx.stroke();
      ctx.restore();

      if(state==='honey'){
        txt(
          `Draw honey freely · ${Math.floor(honeyTime)} / ${inputMode==='gaze'?12:20} seconds · ${honeyTiles.size}/${inputMode==='gaze'?12:60} coverage`,
          640,626,19,C.dim
        );
        round(400,656,480,9,5,'#eedacf');
        round(
          400,656,
          480*clamp(
            Math.min(
              honeyTime/(inputMode==='gaze'?12:20),
              honeyTiles.size/(inputMode==='gaze'?12:60)
            ),0,1
          ),
          9,5,C.gold
        );
      }
    }

    if(state==='decorate'){
      for(let i=0;i<3;i++){
        if(placed[i]){
          decoDraw(i,...decorPlace[i],1);
        }else if(chosen!==i){
          ellipse(...decorPos[i],51,45,
            '#fff0e2','#ead4c8');
          decoDraw(i,...decorPos[i]);
          if(hold.key==='choose-'+i)
            ring(...decorPos[i],
              hold.t/(inputMode==='gaze'?1.3:3),47);
        }
      }
      if(chosen!==null){
        if(mouse.inside)
          decoDraw(chosen,mouse.x,mouse.y,1.1);
        if(hold.key==='place-'+chosen)
          ring(mouse.x,mouse.y,
            hold.t/(inputMode==='gaze'?1.3:3),48);
        txt('Move to the cake and hold',
          640,625,20,C.deep);
      }else{
        txt('Hold over a topping to select',
          640,625,20,C.dim);
      }
      txt('🍓',450,661,15);
      txt('🫐',650,661,15);
      txt('⭐',855,661,15);
    }

    if(state==='creamDone')
      overlay('Cream complete!',
        'Next, draw your golden honey.',
        'DRAW HONEY');

    if(state==='honeyDone')
      overlay('Honey complete!',
        'Time to add your cake decorations.',
        'DECORATE');

    if(state==='result'){
      for(let i=0;i<3;i++)
        decoDraw(i,...decorPlace[i],1.25);
      round(345,151,590,122,24,'#fff7f2e8','#f2d9d8');
      txt('YOU DID IT!',640,194,36,C.deep,'center',900);
      txt('One lovely honey cake, made by you!',
        640,234,20);
      round(358,574,564,105,22,
        '#fffaf3e9','#e9dad5');
      txt(
        `Honey ${flowers}/5  ·  Flight 4/4  ·  Decorations 3/3`,
        640,601,18
      );
      txt(
        `Maze bumps ${mazeFails}  ·  Gaze breaks ${gazeBreaks}`,
        640,632,17,C.dim
      );
      btn('PLAY AGAIN',500,650,280,51,true);
    }
  }

  if(messageTime>0&&state!=='home'&&state!=='result'){
    round(424,125,430,43,19,'#fff9f2ed');
    txt(message,639,147,17,C.deep);
  }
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
  }else if(state==='flowerDone'&&hit(452,409,376,69)){
    flightStep=0;
    transition('flight');
  }else if(state==='flightDone'&&hit(452,409,376,69)){
    transition('maze');
  }else if(state==='mazeDone'&&hit(452,409,376,69)){
    cream=0;
    transition('cream');
  }else if(state==='creamDone'&&hit(452,409,376,69)){
    transition('honey');
  }else if(state==='honeyDone'&&hit(452,409,376,69)){
    transition('decorate');
  }else if(state==='result'&&hit(500,650,280,51)){
    restart();
  }else if(
    state==='decorate'&&
    chosen!==null&&
    inEllipse(cake.x,cake.y-10,210,118)
  ){
    placed[chosen]=true;
    chosen=null;
    resetHold();
    toast('Decoration placed!');
    if(placed.every(Boolean))transition('result');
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
const MENU_MARGIN_X=72;
const MENU_MARGIN_Y=60;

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
    flowerDone:[
      ['next',452,409,376,69]
    ],
    flightDone:[
      ['next',452,409,376,69]
    ],
    mazeDone:[
      ['next',452,409,376,69]
    ],
    creamDone:[
      ['next',452,409,376,69]
    ],
    honeyDone:[
      ['next',452,409,376,69]
    ],
    result:[
      ['restart',500,650,280,51]
    ]
  };
  return actions[state]||[];
}

function scoreMenuArea(area){
  if(!mouse.inside)return 0;

  const [,x,y,w,h]=area;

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
  let dt=Math.min((t-last)/1000,.045);
  last=t;

  if(
    inputMode==='gaze'&&
    t-lastGazeAt>550
  ){
    mouse.inside=false;
    resetHold();
  }

  update(dt);
  gazeMenu(dt);

  ctx.clearRect(0,0,W,H);
  draw();

  // Draw the accumulated attention indicator.
  drawMenuHeat();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

})();
