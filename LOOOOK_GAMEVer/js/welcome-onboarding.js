
/* LOOOOK Eye Prep Exact Art v12 (home and game unaffected); originally Complete Independent Layers v9
   Interface-only integration. Does not edit game.js or gaze.js.
   Camera and nine-point calibration remain owned by gaze.js. */
(() => {
  'use strict';
  const game = document.getElementById('game');
  const shell = document.querySelector('.shell');
  const status = document.getElementById('cameraStatus');
  const camera = document.getElementById('startCamera');
  const calibrate = document.getElementById('calibrateEyes');
  const mouseMode = document.getElementById('useMouse');
  const cursor = document.getElementById('gazeCursor');
  if (!game || !shell || !status || !camera || !calibrate || !mouseMode) return;
  const style = document.createElement('style');
  style.textContent = `
  #looook-onboard {position:absolute;inset:0;z-index:50;overflow:auto;color:#493247;
    font-family:system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;
    background:linear-gradient(180deg,#cdebf5 0%,#e8f5e3 74%,#d5eabb 100%);}
  #looook-onboard * {box-sizing:border-box;}
  #looook-onboard .ob-scene{position:absolute;inset:0;background:
    url('./assets/backgrounds/chapter1-garden.png') center/cover no-repeat;
    opacity:.70;pointer-events:none;}
  #looook-onboard .ob-page{position:relative;display:flex;flex-direction:column;align-items:center;
    justify-content:center;gap:clamp(9px,1.5vw,19px);min-height:100%;padding:clamp(20px,4vw,48px);}
  #looook-onboard h1{font-size:clamp(42px,7vw,86px);line-height:.95;margin:0;color:#51314d;
    text-shadow:0 3px white;font-weight:1000;letter-spacing:.025em;}
  #looook-onboard h2{font-size:clamp(24px,3.7vw,45px);margin:0;color:#54344e;}
  #looook-onboard p{margin:0;line-height:1.5;font-size:clamp(15px,1.75vw,23px);font-weight:600;}
  #looook-onboard .ob-sub{background:#ffe5a7;padding:6px 23px;border-radius:30px;
    font-size:clamp(14px,2vw,25px);color:#823b5f;font-weight:800;}
  #looook-onboard .ob-hero{width:clamp(110px,15vw,210px);
    animation:ob-hover 3s ease-in-out infinite;filter:drop-shadow(0 12px 14px #71483430);}
  #looook-onboard .ob-bakery{position:absolute;right:3%;bottom:18%;width:clamp(105px,19vw,255px);
    opacity:.9;z-index:-1;pointer-events:none;}
  #looook-onboard .ob-copy{max-width:650px;filter:drop-shadow(0 1px #fff);}
  #looook-onboard .ob-actions{display:flex;flex-wrap:wrap;gap:16px;justify-content:center;max-width:840px;}
  #looook-onboard button{font:800 clamp(14px,1.6vw,21px) system-ui,sans-serif;
    padding:clamp(13px,1.6vw,20px) clamp(20px,3.1vw,41px);border-radius:999px;
    border:3px solid #fff;cursor:pointer;background:#d96890;color:white;
    box-shadow:0 5px 0 #b84d78;transition:transform .15s;}
  #looook-onboard button:hover,#looook-onboard button:focus-visible{transform:translateY(-3px);
    outline:3px solid #ffc871;outline-offset:3px;}
  #looook-onboard button.alt{background:#fff9f1;color:#653b55;border:2px solid #e9aabc;
    box-shadow:0 4px 0 #e1bdc7;}
  #looook-onboard button:disabled{opacity:.58;cursor:not-allowed;box-shadow:none;transform:none;}
  #looook-onboard .ob-card{background:#fffaf1ee;border:2px solid #f1d5d9;border-radius:30px;
    padding:clamp(18px,2.7vw,34px);max-width:850px;box-shadow:0 14px 36px #634d4a19;}
  #looook-onboard .ob-tips{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px;}
  #looook-onboard .ob-tip{padding:15px;background:#fff;border-radius:18px;line-height:1.5;font-weight:700;}
  #looook-onboard .ob-tip b{display:block;font-size:35px;margin-bottom:8px;}
  #looook-onboard .ob-note{background:#fff8eced;color:#7e586a;
    padding:10px 20px;border-radius:20px;max-width:750px;font-size:clamp(12px,1.3vw,16px);}
  #looook-onboard .ob-target{width:145px;height:145px;border-radius:100%;display:grid;place-items:center;
    background:conic-gradient(#d96890 var(--fill,0%),#f8dfe8 0);
    box-shadow:0 0 0 7px #fff7;transition:background .1s;}
  #looook-onboard .ob-target-inner{width:117px;height:117px;border-radius:50%;display:grid;
    place-items:center;background:#fff9ef;font-size:65px;}
  #looook-onboard .ob-feedback{min-height:27px;font-size:18px;color:#945570;font-weight:800;}
  @keyframes ob-hover{0%,100%{transform:translateY(-5px) rotate(-2deg)}
    50%{transform:translateY(7px) rotate(2deg)}}
  @media(max-width:600px){#looook-onboard .ob-tip{font-size:11px;padding:8px}
    #looook-onboard .ob-tip b{font-size:23px}#looook-onboard .ob-bakery{opacity:.28}
    #looook-onboard .ob-card{padding:12px}#looook-onboard .ob-page{gap:10px;}}
  /* v18: typography ONLY for the CALIBRATING waiting page. No visual geometry or behavior changes. */
  #looook-onboard .ob-calibrating,
  #looook-onboard .ob-calibrating h2,
  #looook-onboard .ob-calibrating p,
  #looook-onboard .ob-calibrating button {
    font-family:"Arial Rounded MT Bold","Nunito","Trebuchet MS",ui-rounded,system-ui,sans-serif;
    font-weight:900;
  }
  /* v20: practice screen only. Keep background and 9-point calibration unchanged. */
  #looook-onboard .ob-practice,
  #looook-onboard .ob-practice h2,
  #looook-onboard .ob-practice p,
  #looook-onboard .ob-practice button,
  #looook-onboard .ob-practice .ob-feedback {
    font-family:"Arial Rounded MT Bold","Nunito","Trebuchet MS",ui-rounded,system-ui,sans-serif;
    font-weight:900;
  }
  #looook-onboard .ob-practice h2 {
    color:#74364f; letter-spacing:.005em; line-height:1.12;
    -webkit-text-stroke:1.8px #fff9f8;paint-order:stroke fill;
    text-shadow:0 3px 0 #f2bad0,0 7px 14px #643c5230;
  }
  #looook-onboard .ob-practice .ob-copy {color:#70425b;}
  #looook-onboard .ob-practice .ob-feedback {color:#a85079;}
  #looook-onboard .ob-practice .ob-target-inner {font-size:initial;}
  #looook-onboard .ob-practice-flower {display:block;width:90px;height:90px;filter:drop-shadow(0 3px 2px #b36c8040);}
  /* v21: final ready screen only. Preserve all existing geometry and background. */
  #looook-onboard .ob-done,
  #looook-onboard .ob-done h2,
  #looook-onboard .ob-done p,
  #looook-onboard .ob-done button {
    font-family:"Arial Rounded MT Bold","Nunito","Trebuchet MS",ui-rounded,system-ui,sans-serif;
    font-weight:900;
  }
  #looook-onboard .ob-done h2 {
    letter-spacing:.005em;line-height:1.12;color:#74364f;
    -webkit-text-stroke:1.8px #fff9f8;paint-order:stroke fill;
    text-shadow:0 3px 0 #f2bad0,0 7px 14px #643c5230;
  }
  #looook-onboard .ob-done .ob-copy {color:#70425b;}
  #looook-onboard .ob-done #ob-enter {
    outline:none!important;outline-offset:0!important;
    position:relative;isolation:isolate;
    box-shadow:0 5px 0 #b84d78;
    transition:filter .15s,box-shadow .15s,transform .15s;
  }
  #looook-onboard .ob-done #ob-enter:hover,
  #looook-onboard .ob-done #ob-enter:focus-visible,
  #looook-onboard .ob-done #ob-enter.ob-gaze-holding {
    outline:none!important;filter:brightness(1.05);
    box-shadow:0 5px 0 #b84d78,0 0 0 5px #ffb9d5a6,0 0 21px #f58bbaaa;
    transform:none;
  }
  #looook-onboard .ob-done #ob-enter.ob-gaze-confirmed {
    filter:brightness(1.1);transform:scale(.98);
    box-shadow:0 2px 0 #b84d78,0 0 0 7px #ffbadad4,0 0 24px #ed89b7b8;
  }
  #looook-onboard .ob-done .ob-gaze-progress {
    width:min(310px,75vw);height:8px;overflow:hidden;
    border-radius:999px;background:#f4dbe6;box-shadow:inset 0 1px 3px #9f6b7b33;
    margin:-6px auto 0;pointer-events:none;
  }
  #looook-onboard .ob-done .ob-gaze-progress-bar {
    width:0%;height:100%;background:linear-gradient(90deg,#f59ac1,#d76599);
    border-radius:inherit;transition:width .06s linear;
  }
  #looook-onboard .ob-done .ob-gaze-hint {
    color:#925c78;font-size:clamp(12px,1.3vw,17px);font-weight:800;
    min-height:1.5em;pointer-events:none;
  }

  /* v23: replace ONLY the three HOW TO PLAY emoji with game-art icons. */
  #looook-onboard .ob-how-page .ob-tip .ob-game-icon{
    width:68px;height:68px;max-width:100%;object-fit:contain;
    display:block;margin:0 auto 9px;pointer-events:none;
    filter:drop-shadow(0 3px 2px rgba(104,61,76,.10));
  }
  #looook-onboard .ob-how-page .ob-tip .ob-game-icon--bee{width:77px;}
  #looook-onboard .ob-how-page .ob-tip .ob-game-icon--cake{width:80px;}
  @media(max-width:600px){
    #looook-onboard .ob-how-page .ob-tip .ob-game-icon{width:45px;height:45px;margin-bottom:5px;}
    #looook-onboard .ob-how-page .ob-tip .ob-game-icon--bee{width:51px;}
    #looook-onboard .ob-how-page .ob-tip .ob-game-icon--cake{width:53px;}
  }

  /* v22: HOW TO PLAY only — rounded typography and button-attached gaze feedback. */
  #looook-onboard .ob-how-page,
  #looook-onboard .ob-how-page h2,
  #looook-onboard .ob-how-page p,
  #looook-onboard .ob-how-page .ob-tip,
  #looook-onboard .ob-how-page button {
    font-family:"Arial Rounded MT Bold","Nunito","Trebuchet MS",ui-rounded,system-ui,sans-serif;
    font-weight:900;
  }
  #looook-onboard .ob-how-page h2 {
    color:#74364f;letter-spacing:.005em;line-height:1.12;
    -webkit-text-stroke:1.8px #fff9f8;paint-order:stroke fill;
    text-shadow:0 3px 0 #f2bad0,0 7px 14px #643c5230;
  }
  #looook-onboard .ob-how-page .ob-tip{color:#65445b;}
  #looook-onboard .ob-how-page #ob-back{
    position:relative;outline:none!important;outline-offset:0!important;
    transition:box-shadow .16s,filter .16s,transform .16s;
  }
  #looook-onboard .ob-how-page #ob-back:hover,
  #looook-onboard .ob-how-page #ob-back:focus-visible,
  #looook-onboard .ob-how-page #ob-back.ob-gaze-holding{
    outline:none!important;transform:none;filter:brightness(1.035);
    box-shadow:0 4px 0 #e1bdc7,0 0 0 5px #f7b9d5a8,0 0 19px #e88db69c;
  }
  #looook-onboard .ob-how-page #ob-back.ob-gaze-confirmed{
    outline:none!important;transform:scale(.98);filter:brightness(1.07);
    box-shadow:0 2px 0 #e1bdc7,0 0 0 6px #f7b9d5d0;
  }
  #looook-onboard .ob-how-page #ob-back .ob-how-progress{
    pointer-events:none;position:absolute;bottom:5px;left:14%;width:72%;height:5px;
    border-radius:99px;overflow:hidden;background:#f1e0e8;
    opacity:0;transition:opacity .12s;
  }
  #looook-onboard .ob-how-page #ob-back.ob-gaze-holding .ob-how-progress{opacity:1;}
  #looook-onboard .ob-how-page #ob-back .ob-how-progress > span{
    display:block;width:0;height:100%;background:#d76599;border-radius:inherit;
  }
  /* v17: calibration instruction screen only. Keep existing background, page size and gaze algorithm. */
  #looook-onboard .ob-ready{font-family:"Arial Rounded MT Bold","Nunito","Trebuchet MS",ui-rounded,system-ui,sans-serif;}
  #looook-onboard .ob-ready h2{
    font-family:inherit;font-size:clamp(34px,4.3vw,62px);font-weight:900;
    letter-spacing:.006em;line-height:1.1;color:#74364f;
    -webkit-text-stroke:2.2px #fffaf8;
    paint-order:stroke fill;
    text-shadow:0 4px 0 #f4b8c9,0 6px 12px #72445b30;
  }
  #looook-onboard .ob-ready .ob-card{
    border:3px solid #f1cbd7;border-radius:36px;
    background:rgba(255,250,241,.96);
    box-shadow:0 9px 0 #f4cad833,0 12px 25px #634d4a16;
  }
  #looook-onboard .ob-ready .ob-card > p:not(.ob-note){
    font-family:inherit;font-size:clamp(19px,2.1vw,30px);font-weight:800;line-height:1.55;
    color:#68405a;
  }
  #looook-onboard .ob-ready .ob-note{
    font-family:inherit;font-size:clamp(13px,1.35vw,19px);font-weight:700;
    background:#fae8e6;color:#835b70;
  }
  #looook-onboard .ob-ready .ob-actions{gap:22px;align-items:center;overflow:visible;padding:10px 12px 13px;}
  #looook-onboard .ob-ready .ob-actions button{
    font-family:inherit;font-weight:900;font-size:clamp(16px,1.8vw,25px);
    letter-spacing:0;border:4px solid #fff7f6;border-radius:999px;
    background:linear-gradient(180deg,#f48bb4 0%,#d95f91 100%);color:white;
    padding:clamp(14px,1.65vw,22px) clamp(23px,2.8vw,39px);
    box-shadow:0 6px 0 #ac4778,0 11px 22px #b9557b28;
    outline:none!important;outline-offset:0!important;
    transform:none;transition:transform .16s ease,filter .16s ease,box-shadow .16s ease;
    -webkit-tap-highlight-color:transparent;position:relative;
  }
  #looook-onboard .ob-ready .ob-actions button.alt{
    color:#703d59;background:#fff9f2;border:4px solid #f4bdcf;
    box-shadow:0 6px 0 #e2a4bf,0 9px 19px #9c557024;
  }
  #looook-onboard .ob-ready .ob-actions button:hover,
  #looook-onboard .ob-ready .ob-actions button:focus-visible{
    transform:scale(1.035);outline:none!important;
    filter:brightness(1.04);
    box-shadow:0 6px 0 #ac4778,0 0 0 5px #f5b7d5b3,0 0 23px #ef90c09c;
  }
  #looook-onboard .ob-ready .ob-actions button.alt:hover,
  #looook-onboard .ob-ready .ob-actions button.alt:focus-visible{
    box-shadow:0 6px 0 #e2a4bf,0 0 0 5px #f5b7d5b3,0 0 20px #ef90c09c;
  }
  #looook-onboard .ob-ready .ob-actions button:active,
  #looook-onboard .ob-ready .ob-actions button.ob-confirmed{
    transform:scale(.975);filter:brightness(1.1);
    box-shadow:0 2px 0 #ac4778,0 0 0 6px #f5b7d5bb,0 0 27px #f68dbec9;
  }
  #looook-onboard .ob-ready .ob-actions button.alt:active,
  #looook-onboard .ob-ready .ob-actions button.alt.ob-confirmed{
    box-shadow:0 2px 0 #e2a4bf,0 0 0 6px #f5b7d5bb,0 0 22px #f68dbec9;
  }
  @media(prefers-reduced-motion:reduce){#looook-onboard .ob-ready .ob-actions button{transition:none}}
  @media(prefers-reduced-motion:reduce){#looook-onboard .ob-hero{animation:none}}

  /* v2: the approved full illustrated welcome is the actual browser background. */
  #looook-onboard .ob-home {position:relative; width:100%; height:100%; min-height:0; overflow:hidden;
    background:#d9f1dc url('./assets/ui/welcome-screen.webp') center / 100% 100% no-repeat;}
  #looook-onboard .ob-hotspot {position:absolute;display:block; padding:0;border:0; background:transparent;
    color:transparent; box-shadow:none; border-radius:100px; cursor:pointer; font-size:1px;
    transition:box-shadow .16s, transform .16s; transform-origin:center;}
  #looook-onboard .ob-hotspot:hover,#looook-onboard .ob-hotspot:focus-visible {
    background:#fff4; box-shadow:0 0 0 4px #fff,0 0 0 8px #ee80af,0 0 25px #f3bd54;
    outline:none; transform:scale(1.015);}
  #looook-onboard .ob-hotspot:active {transform:scale(.975);}
  #looook-onboard #ob-eyes {left:23.1%;top:64.7%;width:27.5%;height:14.0%;}
  #looook-onboard #ob-mouse {left:51.0%;top:64.7%;width:29%;height:14.0%;}
  #looook-onboard #ob-how {left:38.7%;top:80.4%;width:22.5%;height:10%;}
  #looook-onboard .ob-tooltip {position:absolute;left:26%;right:23%;bottom:1%;
    color:#61405c;background:#fffbe8e8;border:1px solid #fff; border-radius:30px;
    font-size:clamp(11px,1.3vw,17px);padding:6px 12px;pointer-events:none;opacity:0;
    transition:opacity .15s;}
  #looook-onboard .ob-home:focus-within .ob-tooltip {opacity:1;}

  /* v5 visible decorative motion. The approved artwork is preserved pixel-for-pixel. */
  #looook-onboard .ob-home { isolation:isolate; }
  #looook-onboard .ob-motion-layer {position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden;}
  #looook-onboard .ob-hotspot {z-index:3;}
  #looook-onboard .ob-tooltip{z-index:4;}
  #looook-onboard .ob-floatcloud {position:absolute;opacity:.78;border-radius:50%;
    background:#ffffff9c;box-shadow:27px -8px 0 6px #ffffffb0,55px 1px 0 4px #ffffff85;
    width:47px;height:21px;filter:blur(1px);animation:ob-cloud-drift 12s ease-in-out infinite alternate;}
  #looook-onboard .ob-floatcloud.c1{left:38%;top:5%;width:36px;height:13px;animation-duration:16s;}
  #looook-onboard .ob-floatcloud.c2{left:71%;top:28%;opacity:.62;animation-duration:21s;animation-delay:-8s;}
  #looook-onboard .ob-pollen{position:absolute;width:7px;height:7px;border-radius:50%;
    background:#ffe3a1;box-shadow:0 0 0 3px #fff1b855;animation:ob-pollen-drift 6s ease-in-out infinite;}
  #looook-onboard .ob-pollen.p1{left:16%;top:58%;animation-delay:-.9s;}
  #looook-onboard .ob-pollen.p2{left:22%;top:54%;animation-duration:7.4s;animation-delay:-4s;}
  #looook-onboard .ob-pollen.p3{left:68%;top:53%;animation-duration:8.5s;animation-delay:-3s;}
  #looook-onboard .ob-pollen.p4{left:79%;top:63%;animation-duration:5.7s;animation-delay:-2s;}
  #looook-onboard .ob-pollen.p5{left:8%;top:80%;animation-duration:9s;animation-delay:-5s;}
  #looook-onboard .ob-pollen.p6{left:91%;top:73%;animation-duration:8s;animation-delay:-6s;}
  #looook-onboard .ob-smoke{position:absolute;left:90.5%;top:11%;
    width:15px;height:29px;border:3px solid #fff9f5b0;border-radius:48% 52% 50% 50%;
    filter:blur(1px);animation:ob-smoke-rise 4.4s ease-out infinite;}
  #looook-onboard .ob-smoke.s2{animation-delay:-2.2s;left:91.3%;}
  #looook-onboard .ob-light {position:absolute;color:#fff6d1;font-size:clamp(14px,2vw,25px);
    text-shadow:0 0 10px #ffca5c;animation:ob-twinkle 3.9s ease-in-out infinite;}
  #looook-onboard .ob-light.l1{left:34%;top:17%;animation-delay:-.4s;}
  #looook-onboard .ob-light.l2{left:66%;top:40%;animation-delay:-2.4s;}
  #looook-onboard .ob-light.l3{left:26%;top:53%;animation-delay:-1.5s;}
  #looook-onboard .ob-light.l4{left:91%;top:58%;animation-delay:-3s;}
  #looook-onboard .ob-flower-sway{position:absolute;width:21px;height:28px;
    color:#ffafcc;font-size:22px;transform-origin:50% 100%;
    animation:ob-flower-bob 5s ease-in-out infinite alternate;opacity:.86;}
  #looook-onboard .ob-flower-sway.f1{left:10%;top:77%;}
  #looook-onboard .ob-flower-sway.f2{left:82%;top:85%;animation-delay:-2.2s;animation-duration:6.1s;}
  #looook-onboard .ob-flower-sway.f3{left:93%;top:77%;animation-delay:-1.2s;animation-duration:4.6s;}
  #looook-onboard #ob-eyes:before{content:'';position:absolute;inset:-6px;border-radius:inherit;
    box-shadow:0 0 0 0 rgba(255,245,195,.55);animation:ob-btn-breathe 3.4s ease-in-out infinite;}
  #looook-onboard #ob-eyes:after{content:'';position:absolute;inset:8px 2px;
    background:linear-gradient(110deg,transparent 0%,#ffffff15 40%,#ffffff8f 50%,transparent 60%);
    border-radius:inherit;transform:translateX(-140%);animation:ob-shine 6.8s ease-in-out infinite;}
  @keyframes ob-cloud-drift{from{transform:translateX(-15px)}to{transform:translateX(43px)}}
  @keyframes ob-pollen-drift{0%,100%{opacity:.1;transform:translate(0,16px) scale(.7)}
    45%{opacity:.95;transform:translate(10px,-14px) scale(1.4)}
    75%{opacity:.45;transform:translate(22px,-28px) scale(.85)}}
  @keyframes ob-smoke-rise{0%{opacity:0;transform:translate(0,3px) scale(.6)}
    24%{opacity:.85}100%{opacity:0;transform:translate(-18px,-65px) scale(1.9)}}
  @keyframes ob-twinkle{0%,100%{opacity:.15;transform:scale(.65) rotate(-10deg)}
    44%{opacity:1;transform:scale(1.2) rotate(10deg)}}
  @keyframes ob-flower-bob{0%{transform:rotate(-9deg)}100%{transform:rotate(10deg)}}
  @keyframes ob-btn-breathe{0%,100%{box-shadow:0 0 0 0 #ffeaa500}
    50%{box-shadow:0 0 0 9px #ffeaa56b}}
  @keyframes ob-shine{0%,53%,100%{transform:translateX(-145%)}75%{transform:translateX(145%)}}
  @media(prefers-reduced-motion:reduce){
    #looook-onboard .ob-motion-layer * ,#looook-onboard #ob-eyes:before,
    #looook-onboard #ob-eyes:after{animation:none!important;display:none!important;}}

  body.looook-welcome-active #eyePanel {z-index:85!important;}
  body.looook-welcome-active #eyePanel.is-collapsed {max-width:min(245px,24vw);}
  @media(max-width:700px){body.looook-welcome-active #eyePanel {bottom:7px;left:7px;max-width:30vw;}
  body.looook-welcome-active #eyePanel.is-collapsed .eyePanelHeader {padding:5px;}
  body.looook-welcome-active #eyePanel.is-collapsed .eyePanelTitle {font-size:10px;}}
  

/* v10 safety repair: original approved artwork is the ONLY image layer.
   No generated/inpainted background, duplicate bee/bakery/cloud/flower raster layers. */
#looook-onboard .ob-home{background:#bde7fa url('./assets/ui/welcome-v10/approved-original.webp') center/100% 100% no-repeat;isolation:isolate}
#looook-onboard .v10-effects{position:absolute;inset:0;pointer-events:none;z-index:2;overflow:hidden}
#looook-onboard .v10-smoke{position:absolute;left:89.8%;top:7.7%;width:1.2%;height:3.2%;border:3px solid #fff9;border-radius:50%;opacity:0;animation:v10-smoke 4.4s ease-out infinite;filter:blur(.3px)}
#looook-onboard .v10-smoke:nth-child(2){animation-delay:-2.2s;left:90.5%}
#looook-onboard .v10-glint{position:absolute;top:19%;left:33%;font-size:clamp(13px,2vw,30px);color:#fff8c4;text-shadow:0 0 10px #ffc451;opacity:0;animation:v10-glint 4.8s ease-in-out infinite}
#looook-onboard .v10-glint.two{top:17%;left:68%;animation-delay:-2.3s}
#looook-onboard .v10-glint.three{top:12%;left:57%;animation-delay:-3.6s;font-size:clamp(9px,1.3vw,20px)}
@keyframes v10-smoke{0%{opacity:0;transform:translateY(5px) scale(.65)}27%{opacity:.72}100%{opacity:0;transform:translate(-10px,-50px) scale(1.6)}}
@keyframes v10-glint{0%,18%,100%{opacity:0;transform:scale(.5) rotate(-10deg)}38%{opacity:1;transform:scale(1.2) rotate(10deg)}58%{opacity:0;transform:scale(.65) rotate(15deg)}}
@media(prefers-reduced-motion:reduce){#looook-onboard .v10-effects{display:none}}


  /* v30 HOME HOTSPOT FEEDBACK: no displaced outline */
  /* Buttons are hotspots over the approved illustrated image, not drawn buttons.
     Never draw a rounded frame on their hit rectangles: it won't match artwork. */
  #looook-onboard .ob-home .ob-hotspot,
  #looook-onboard .ob-home .ob-hotspot:hover,
  #looook-onboard .ob-home .ob-hotspot:focus,
  #looook-onboard .ob-home .ob-hotspot:focus-visible,
  #looook-onboard .ob-home .ob-hotspot:active {
    background:transparent!important;
    border:0!important;
    outline:0!important;
    outline-offset:0!important;
    box-shadow:none!important;
    filter:none!important;
    transform:none!important;
    transition:none!important;
    overflow:visible!important;
  }
  /* Remove the previously animated glowing frame and sweep on the eyes hotspot. */
  #looook-onboard .ob-home .ob-hotspot::before {content:none!important;display:none!important;}
  #looook-onboard .ob-home .ob-hotspot::after {
    content:'✦'!important;
    display:block!important;
    position:absolute!important;
    top:-17%!important;
    right:6%!important;
    left:auto!important;
    bottom:auto!important;
    width:auto!important;height:auto!important;
    padding:0!important;margin:0!important;
    border:0!important;background:none!important;
    color:#fff7bf!important;
    font:900 clamp(18px,2.4vw,34px)/1 system-ui,sans-serif!important;
    text-shadow:0 0 5px #fff,0 0 13px #ffb966,0 0 20px #f59bbf!important;
    pointer-events:none!important;
    opacity:0!important;
    transform:scale(.55) rotate(-20deg)!important;
    animation:none!important;
    transition:opacity .16s ease,transform .16s ease!important;
  }
  #looook-onboard .ob-home .ob-hotspot:hover::after,
  #looook-onboard .ob-home .ob-hotspot:focus-visible::after,
  #looook-onboard .ob-home .ob-hotspot:active::after {
    opacity:1!important;
    transform:scale(1) rotate(5deg)!important;
  }
  #looook-onboard .ob-home .ob-hotspot:active::after {
    transform:scale(1.3) rotate(20deg)!important;
  }
  /* Align click targets to the approved 16:9 illustration. No page geometry changes. */
  #looook-onboard .ob-home #ob-eyes {left:23.1%;top:65.0%;width:27.8%;height:14.7%;}
  #looook-onboard .ob-home #ob-mouse {left:51.5%;top:65.0%;width:28.0%;height:14.7%;}
  #looook-onboard .ob-home #ob-how {left:38.7%;top:81.4%;width:22.5%;height:11.0%;}

  `;
  document.head.appendChild(style);
  const prepStyles = document.createElement('link');
  prepStyles.rel = 'stylesheet';
  prepStyles.href = './css/eye-prep-v13.css';
  document.head.appendChild(prepStyles);
  const wrap = document.createElement('div');
  wrap.id = 'looook-onboard';
  wrap.setAttribute('role','region');
  wrap.setAttribute('aria-label','LOOOOK game onboarding');
  shell.appendChild(wrap);
  let page = 'home', calibrationStarted = false;
  let dwell = 0, last = performance.now(), celebrated = false;
  let doneDwell = 0, doneTriggered = false;
  let howDwell = 0, howTriggered = false;
  // Show the existing gaze cursor on practice, final ready, and HOW TO PLAY screens.
  const cursorOriginalZ = cursor?.style.getPropertyValue('z-index') || '';
  const cursorOriginalZPriority = cursor?.style.getPropertyPriority('z-index') || '';
  function syncPracticeCursor() {
    if (!cursor) return;
    if (page === 'practice' || page === 'done' || page === 'how') cursor.style.setProperty('z-index','10001','important');
    else if (cursorOriginalZ) cursor.style.setProperty('z-index',cursorOriginalZ,cursorOriginalZPriority);
    else cursor.style.removeProperty('z-index');
  }
  const bg = `<div class="ob-scene"></div>`;
  const bee = `<img class="ob-hero" src="./assets/characters/bee-main.svg" alt="LOOOOK bee">`;
  const bakery = `<img class="ob-bakery" src="./assets/objects/bakery-house.svg" alt="">`;
  const btn = (id,text,alt=false)=>`<button id="${id}" class="${alt?'alt':''}" type="button">${text}</button>`;
  function draw(next){
    page=next;
    syncPracticeCursor();
    if(next==='home'){
      wrap.innerHTML=`<div class="ob-home" aria-label="LOOOOK: A Gaze Adventure">
       <div class="v10-effects" aria-hidden="true">
         <span class="v10-smoke"></span><span class="v10-smoke"></span>
         <span class="v10-glint">✦</span><span class="v10-glint two">✦</span><span class="v10-glint three">✧</span>
       </div>
       <button class="ob-hotspot" id="ob-eyes" aria-label="Play with Eyes" title="Play with Eyes" type="button">Play with Eyes</button>
       <button class="ob-hotspot" id="ob-mouse" aria-label="Play with Mouse" title="Play with Mouse" type="button">Play with Mouse</button>
       <button class="ob-hotspot" id="ob-how" aria-label="How to Play" title="How to Play" type="button">How to Play</button>
       <span class="ob-tooltip">Choose your game mode to begin!</span>
      </div>`;
      if (new URLSearchParams(location.search).has('static')) {
        const home=wrap.querySelector('.ob-home');
        home.querySelector('.v10-effects')?.remove();
      }
    }else if(next==='how'){
      howDwell=0;howTriggered=false;
      wrap.innerHTML=bg+`<div class="ob-page ob-how-page"><div class="ob-card">
      <h2>HOW TO PLAY</h2><p>Look · Hold · Follow · Create</p>
      <div class="ob-tips"><div class="ob-tip"><img class="ob-game-icon" src="./assets/flowers/flower-pink.svg" alt="" onerror="this.onerror=null;this.src='./assets/ui/how-to-play-v23/flower.png'">Look at flowers to collect honey</div>
      <div class="ob-tip"><img class="ob-game-icon ob-game-icon--bee" src="./assets/ui/how-to-play-v23/bee.svg" alt="">Guide your bee home</div>
      <div class="ob-tip"><img class="ob-game-icon ob-game-icon--cake" src="./assets/ui/how-to-play-v23/cake.svg" alt="">Make your own honey cake</div></div>
      <p class="ob-note">Eye mode: calibrate your gaze and dwell on targets. Mouse mode: use your pointer.</p></div>
      <button id="ob-back" class="alt" type="button">← BACK<span class="ob-how-progress" aria-hidden="true"><span id="ob-how-progress-fill"></span></span></button></div>`;
    }else if(next==='prep'){
      wrap.innerHTML=bg+`<div class="ep12-page" aria-label="Get ready for eye tracking">
        <div class="ep12-stage">
          <img class="ep12-title" src="./assets/ui/eye-prep-v13/title.png" alt="GET READY FOR EYE TRACKING">
          <img class="ep12-board" src="./assets/ui/eye-prep-v13/board.png" alt="">
          <button id="ob-start-camera" class="ep12-hit ep12-start" type="button" aria-label="Start Camera"><img src="./assets/ui/eye-prep-v13/start-clean-v16.png" alt="START CAMERA"></button>
          <button id="ob-back" class="ep12-hit ep12-back" type="button" aria-label="Back"><img src="./assets/ui/eye-prep-v13/back-clean-v16.png" alt="BACK"></button>
          <div id="ob-message" class="ep12-message" role="status" aria-live="polite"></div>
        </div>
      </div>`;
    }else if(next==='ready'){
      wrap.innerHTML=bg+`<div class="ob-page ob-ready"><h2>9-POINT CALIBRATION</h2>
      <div class="ob-card"><p>Follow each pink dot with your eyes.</p>
      <p>Keep your head steady while each point is measured.</p>
      <p class="ob-note">The calibration uses your team's existing 9-point system. No new tracking algorithm is installed.</p></div>
      <div class="ob-actions">${btn('ob-calibrate','START 9-POINT CALIBRATION')}${btn('ob-back','← BACK',true)}</div></div>`;
    }else if(next==='calibrating'){
      wrap.innerHTML=bg+`<div class="ob-page ob-calibrating"><h2>CALIBRATING...</h2>
      <p class="ob-note">Look at the pink dot in the full-screen calibration view.</p>
      ${btn('ob-retry','RESTART CALIBRATION',true)}</div>`;
    }else if(next==='practice'){
      dwell=0;
      wrap.innerHTML=bg+`<div class="ob-page ob-practice"><h2>PRACTICE YOUR GAZE</h2>
      <p class="ob-copy">Look at the flower and hold your gaze for 2 seconds.</p>
      <div id="ob-target" class="ob-target" role="img" aria-label="Pink flower gaze target"><div class="ob-target-inner">
        <svg class="ob-practice-flower" viewBox="0 0 100 100" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
          <g stroke="#bf5e80" stroke-width="2.5" stroke-linejoin="round">
            <ellipse cx="50" cy="27" rx="17" ry="22" fill="#ffa1c3"/>
            <ellipse cx="72" cy="43" rx="17" ry="22" transform="rotate(70 72 43)" fill="#ffbad0"/>
            <ellipse cx="64" cy="70" rx="17" ry="22" transform="rotate(145 64 70)" fill="#ffa1c3"/>
            <ellipse cx="35" cy="70" rx="17" ry="22" transform="rotate(215 35 70)" fill="#ffbad0"/>
            <ellipse cx="28" cy="43" rx="17" ry="22" transform="rotate(290 28 43)" fill="#ffa1c3"/>
          </g>
          <circle cx="50" cy="50" r="16" fill="#ffe278" stroke="#e2a548" stroke-width="3"/>
          <circle cx="45" cy="44" r="4" fill="#fff8c5" opacity=".75"/>
        </svg>
      </div></div>
      <div id="ob-practice-msg" class="ob-feedback">Look at the flower!</div>
      <p class="ob-note">Your eye tracking has been calibrated. Try to stay in the same position.</p>
      ${btn('ob-recalibrate','RECALIBRATE',true)}</div>`;
    }else if(next==='done'){
      doneDwell=0;doneTriggered=false;
      wrap.innerHTML=bg+`<div class="ob-page ob-done">${bee}<h2>GREAT! YOU'RE READY!</h2>
      <p class="ob-copy">Your gaze can help our little bee!</p>
      ${btn('ob-enter','START THE ADVENTURE')}
      <div class="ob-gaze-progress" aria-hidden="true"><div id="ob-enter-progress" class="ob-gaze-progress-bar"></div></div>
      <p id="ob-enter-hint" class="ob-gaze-hint" role="status">Look at the button for 2 seconds to start</p></div>`;
    }
  }
  function bindClick(id,fn){const el=wrap.querySelector('#'+id); if(el)el.addEventListener('click',fn);}
  function enterGame(){
    doneTriggered=true;
    page='entered';
    syncPracticeCursor();
    wrap.remove();
    document.body.classList.remove('looook-welcome-active');
    document.getElementById('eyePanel')?.classList.remove('onboard-active');
    // The original canvas home stays in place. We do not force an internal game transition.
    // Player continues via START ADVENTURE, keeping the original game logic untouched.
  }
  // v24: Mouse Mode skips the canvas home menu and starts Chapter 1 directly.
  // Use the existing Chapter 1 canvas button's original pointer handler, rather
  // than modifying game.js, gaze.js, or introducing a second state machine.
  function startChapterOneFromOriginalMenu(){
    const input=window.LOOOOK_INPUT;
    if(input?.getMode?.()!=='mouse')input?.setMode?.('mouse');
    const start=()=>{
      // Avoid accidental clicks on another state if this is ever called twice.
      if(input?.getState?.()!=='home')return;
      const rect=game.getBoundingClientRect();
      if(!rect.width||!rect.height)return;
      // Chapter 1 menu button: x=270..480, y=596..648 on the 1280x720 canvas.
      const x=rect.left+(375/1280)*rect.width;
      const y=rect.top+(622/720)*rect.height;
      const EventType=typeof PointerEvent==='function'?PointerEvent:MouseEvent;
      game.dispatchEvent(new EventType('pointerdown',{
        bubbles:true,cancelable:true,clientX:x,clientY:y,pointerType:'mouse',button:0
      }));
      // Prevent a stale artificial pointer from lingering over the flower scene.
      game.dispatchEvent(new EventType('pointerleave',{
        bubbles:false,clientX:x,clientY:y,pointerType:'mouse'
      }));
    };
    // All canvas events are registered by the already-loaded game.js.
    requestAnimationFrame(start);
  }
  wrap.addEventListener('click',(event)=>{
    const id=event.target?.closest?.('button')?.id || event.target?.id;
    if(id==='ob-eyes'){
      if (eyePanel?.classList.contains('is-collapsed')) toggle?.click();
      draw('prep');
    }
    else if(id==='ob-how')draw('how');
    else if(id==='ob-back'){
      wrap.querySelector('#ob-back')?.classList.add('ep14-selected');
      if (eyePanel && !eyePanel.classList.contains('is-collapsed')) toggle?.click();
      draw('home');
    }
    else if(id==='ob-mouse'){
      mouseMode.click();
      enterGame();
      startChapterOneFromOriginalMenu();
    }
    else if(id==='ob-start-camera'){
      wrap.querySelector('#ob-start-camera')?.classList.add('ep14-selected');
      camera.click();
      const msg=wrap.querySelector('#ob-message');
      if(msg)msg.textContent='Requesting camera access and preparing tracking...';
    }else if(id==='ob-calibrate'){
      if(!calibrate.disabled){
        const selected=wrap.querySelector('#ob-calibrate');
        selected?.classList.add('ob-confirmed');
        selected?.setAttribute('aria-busy','true');
        // A short, visible positive confirmation before the real nine-point overlay opens.
        setTimeout(()=>{
          if(page!=='ready')return;
          calibrationStarted=true;draw('calibrating');calibrate.click();
        },190);
      }
    }else if(id==='ob-retry'||id==='ob-recalibrate'){
      calibrationStarted=false;
      draw(calibrate.disabled?'prep':'ready');
    }else if(id==='ob-enter')enterGame();
  });
  document.body.classList.add('looook-welcome-active');
  // The real eye controls remain on top of the illustrated onboarding.
  const eyePanel = document.getElementById('eyePanel');
  const toggle = document.getElementById('toggleEyePanel');
  if (eyePanel && !eyePanel.classList.contains('is-collapsed')) toggle?.click();
  draw('home');
  if (new URLSearchParams(location.search).has('static')) {
    const home = wrap.querySelector('.ob-home');
    if (home) {home.querySelector('.v10-effects')?.remove();}
  }

  function tick(t){
    if(!wrap.isConnected)return;
    const dt=Math.min(.06,(t-last)/1000);last=t;
    const s=(status.textContent||'').toLowerCase();
    const calibrated=window.LOOOOK_INPUT?.getMode?.()==='gaze'&&s.includes('eye mode on');
    if(page==='prep'){
      const m=wrap.querySelector('#ob-message');
      if(m){
        if(s.includes('error')||s.includes('failed'))m.textContent=status.textContent;
        else if(!calibrate.disabled){draw('ready');}
        else if(s.includes('loading'))m.textContent='Loading eye tracking...';
      }
    }
    if(page==='calibrating'&&calibrationStarted&&calibrated)draw('practice');
    if(page==='practice'){
      if(!calibrated){dwell=0;}
      else {
        const target=wrap.querySelector('#ob-target');
        const r=target.getBoundingClientRect();
        const x=r.left+r.width/2,y=r.top+r.height/2;
        // Both positions must be in the same viewport coordinate system.
        // The tracker cursor can be positioned relative to the game shell, so
        // reading cursor.style.left/top directly introduces a systematic offset.
        const c=cursor?.getBoundingClientRect();
        const cx=c ? c.left+c.width/2 : NaN;
        const cy=c ? c.top+c.height/2 : NaN;
        const cursorVisible=!!(cursor && !cursor.hidden && c && c.width>0 && c.height>0 &&
          getComputedStyle(cursor).visibility!=='hidden');
        const inRange=cursorVisible&&Number.isFinite(cx)&&Number.isFinite(cy)&&Math.hypot(cx-x,cy-y)<75;
        dwell=Math.max(0,Math.min(2,dwell+(inRange?dt:-dt*1.7)));
        target.style.setProperty('--fill',(dwell/2*100).toFixed(0)+'%');
        const msg=wrap.querySelector('#ob-practice-msg');
        if(msg)msg.textContent=inRange?'Hold your gaze...':'Look at the flower!';
        if(dwell>=2&&!celebrated){celebrated=true;draw('done');}
      }
    }
    // v22: HOW TO PLAY — gaze dwell on the real BACK button, after successful calibration.
    // Use viewport coordinates for both cursor and button; never synthesize calibration.
    if(page==='how' && !howTriggered){
      const button=wrap.querySelector('#ob-back');
      const c=cursor?.getBoundingClientRect();
      const r=button?.getBoundingClientRect();
      const visible=!!(cursor && c && c.width>0 && c.height>0 && !cursor.hidden &&
        getComputedStyle(cursor).visibility!=='hidden' && getComputedStyle(cursor).display!=='none');
      const cx=c ? c.left+c.width/2 : NaN;
      const cy=c ? c.top+c.height/2 : NaN;
      const hovering=!!(calibrated && visible && r && Number.isFinite(cx) &&
        Number.isFinite(cy) && cx>=r.left && cx<=r.right && cy>=r.top && cy<=r.bottom);
      howDwell=Math.max(0,Math.min(2,howDwell+(hovering?dt:-dt*2)));
      button?.classList.toggle('ob-gaze-holding',hovering);
      const fill=wrap.querySelector('#ob-how-progress-fill');
      if(fill)fill.style.width=(howDwell/2*100).toFixed(1)+'%';
      if(howDwell>=2 && button){
        howTriggered=true;
        button.classList.add('ob-gaze-confirmed');
        button.click();
      }
    }
    // v21: gaze-dwell on the real START THE ADVENTURE button. Use the same
    // viewport coordinate system as the practice flower. Never simulate
    // calibration success, and use the existing click handler for activation.
    if(page==='done' && !doneTriggered){
      const button=wrap.querySelector('#ob-enter');
      const c=cursor?.getBoundingClientRect();
      const r=button?.getBoundingClientRect();
      const visible=!!(cursor && c && c.width>0 && c.height>0 &&
        !cursor.hidden && getComputedStyle(cursor).visibility!=='hidden' &&
        getComputedStyle(cursor).display!=='none');
      const cx=c ? c.left+c.width/2 : NaN;
      const cy=c ? c.top+c.height/2 : NaN;
      // The visible button is the actual hitbox: no off-center extra ring.
      const hovering=!!(calibrated && visible && r && Number.isFinite(cx) &&
        Number.isFinite(cy) && cx>=r.left && cx<=r.right && cy>=r.top && cy<=r.bottom);
      doneDwell=Math.max(0,Math.min(2,doneDwell+(hovering?dt:-dt*2)));
      button?.classList.toggle('ob-gaze-holding',hovering);
      const fill=wrap.querySelector('#ob-enter-progress');
      if(fill)fill.style.width=(doneDwell/2*100).toFixed(1)+'%';
      const hint=wrap.querySelector('#ob-enter-hint');
      if(hint)hint.textContent=hovering?'Keep looking... '+Math.ceil(2-doneDwell)+'s':'Look at the button for 2 seconds to start';
      if(doneDwell>=2 && button){
        doneTriggered=true;
        button.classList.add('ob-gaze-confirmed');
        button.click(); // identical action to a normal mouse click
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
