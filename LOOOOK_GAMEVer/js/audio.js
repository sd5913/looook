/* LOOOOK AUDIO V3 — one BGM player, quiet music, prominent interactions. */
(() => {
  'use strict';
  // One manager per page. Older v1/v2 instances are not re-created on navigation.
  if (window.LOOOOK_AUDIO && window.LOOOOK_AUDIO.version === 3) return;
  const BASE = './assets/audio/';
  const musicFiles = {home:'bgm-home.wav',garden:'bgm-garden.wav',flight:'bgm-flight.wav',bakery:'bgm-bakery.wav'};
  const effectFiles = {
    click:'sfx-click.wav', gaze:'sfx-gaze-success.wav', honey:'sfx-honey.wav',
    checkpoint:'sfx-checkpoint.wav',error:'sfx-soft-error.wav', decoration:'sfx-decoration.wav',
    victory:'sfx-victory.wav',nectar:'sfx-nectar-start.wav',cream:'sfx-cream-puff.wav',
    draw:'sfx-honey-draw.wav',buzz:'sfx-bee-buzz.wav',pick:'sfx-decor-pick.wav',
    clear:'sfx-stage-clear.wav',confetti:'sfx-confetti.wav',pour:'sfx-honey-pour.wav',
    cheer:'sfx-cheer.wav',shutter:'sfx-camera-shutter.wav',honeyFlow:'sfx-honey-flow-v3.wav',
    celebrate:'sfx-victory-original-v1.wav'
  };
  const get = (k,fallback) => {try {const v=localStorage.getItem('looook-audio-'+k); return v === null ? fallback : v;} catch{return fallback;}};
  const put = (k,v) => {try{localStorage.setItem('looook-audio-'+k,String(v));}catch{}};
  const clamp = n => Math.max(0,Math.min(1,Number(n)||0));
  let unlocked = false;
  let musicEnabled=get('music','true')==='true';
  let effectsEnabled=get('effects','true')==='true';
  // Separate gains: old volume preference remains the *master* volume.
  let volume=clamp(get('volume','0.50'));
  let musicLevel=clamp(get('music-level','0.15'));
  let effectsLevel=clamp(get('effects-level','1.0'));
  let current='home', lastStage=null, photoTimer=null, celebrationTimer=null, duckTimer=null;
  // V9: separate continuous honey-brush voice, independent of short SFX.
  const honeyBrush=new Audio(BASE+'sfx-honey-brush-v9.wav');
  honeyBrush.loop=true; honeyBrush.preload='auto';
  let honeyBrushTimer=null;
  const lastBySound=Object.create(null);
  const playingEffects=new Set();
  // A single HTMLAudioElement is the ONLY owner of background music.
  const bgm=new Audio(); bgm.loop=true; bgm.preload='auto'; bgm.dataset.looookMusic='v3';
  let loadedTrack='';
  let duck=1;
  const soundTemplates=Object.fromEntries(Object.entries(effectFiles).map(([k,name])=>{
    const a=new Audio(BASE+name);a.preload='auto';return [k,a];
  }));
  const group = stage => {
    if (['flower','flowerDone'].includes(stage)) return 'garden';
    if (['flight','flightDone','maze','mazeDone'].includes(stage)) return 'flight';
    if (['cream','creamDone','honey','honeyDone','decorate','result'].includes(stage)) return 'bakery';
    return 'home';
  };
  function setBgmVolume(){bgm.volume=clamp(volume*musicLevel*duck);}
  function syncTrack(){
    const wanted=musicFiles[current];
    if(loadedTrack!==wanted){
      // Pause/remove the OLD source *before* selecting a new one.
      bgm.pause(); bgm.removeAttribute('src');bgm.load();
      bgm.src=BASE+wanted;loadedTrack=wanted;bgm.currentTime=0;
    }
    setBgmVolume();
    if(!unlocked || !musicEnabled || volume<=0 || musicLevel<=0){bgm.pause();return;}
    if(bgm.paused) bgm.play().catch(()=>{});
  }
  function start(){unlocked=true;syncTrack();}
  function duckMusic(ms=950){
    duck=.38;setBgmVolume();clearTimeout(duckTimer);
    duckTimer=setTimeout(()=>{duck=1;setBgmVolume();},ms);
  }
  function effect(key){
    // V8: use the original V1 victory sound for every legacy celebration trigger.
    // Do not play additional confetti or cheer files on top of the original victory sound.
    if(['victory','clear','confetti','cheer','stage-clear','celebration'].includes(key)) key='celebrate';
    if(!unlocked || !effectsEnabled || volume<=0 || effectsLevel<=0 || !soundTemplates[key])return;
    const now=performance.now();
    const limits={buzz:1600,draw:420,honeyFlow:600,cream:120,pick:170,celebrate:1600,shutter:2200};
    if(now-(lastBySound[key]??-Infinity)<(limits[key]??110))return;
    lastBySound[key]=now;
    const s=soundTemplates[key].cloneNode();
    // Higher priority SFX, deliberately quieter BGM.
    const gains={buzz:.20,draw:.77,honeyFlow:.88,shutter:1,celebrate:.82};
    s.volume=clamp(volume*effectsLevel*(gains[key]??.90)*1.75);
    playingEffects.add(s);
    const cleanup=()=>{playingEffects.delete(s);s.removeEventListener('ended',cleanup);s.removeEventListener('error',cleanup);};
    s.addEventListener('ended',cleanup);s.addEventListener('error',cleanup);
    s.play().catch(cleanup);
    if(['celebrate','shutter'].includes(key))duckMusic(key==='shutter'?450:1050);
  }
  function stopHoneyBrush(){
    clearTimeout(honeyBrushTimer); honeyBrushTimer=null;
    honeyBrush.pause();
    try{honeyBrush.currentTime=0;}catch{}
  }
  function honeyStroke(){
    // Called ONLY after game.js adds a new visible honey-path segment.
    if(lastStage!=='honey' || !unlocked || !effectsEnabled || volume<=0 || effectsLevel<=0){stopHoneyBrush();return;}
    honeyBrush.volume=clamp(volume*effectsLevel*.85);
    if(honeyBrush.paused)honeyBrush.play().catch(()=>{});
    clearTimeout(honeyBrushTimer);
    honeyBrushTimer=setTimeout(stopHoneyBrush,170); // silence after the pen stops moving
  }
  function scene(stage){
    const next=group(stage);
    if(current!==next){current=next;syncTrack();}
    if(stage===lastStage)return;
    stopHoneyBrush();
    lastStage=stage;
    // LOOOOK_RESULT_EXTRA_AUDIO_V17: 额外的拍立得结算音，不替代快门或旧胜利提示。
    if (stage === 'result') {
      // 原有相机快门通常在 1.5 秒响起；此声音在其后开始，避免叠在同一拍。
      setTimeout(() => {
        if (lastStage !== 'result' || !unlocked || !effectsEnabled || volume <= 0 || effectsLevel <= 0) return;
        const resultExtra = new Audio('./assets/audio/sfx-result-extra-user.mp3');
        resultExtra.volume = clamp(volume * effectsLevel * 1.35);
        // 结算时压低背景音乐，让声音清楚；其他关卡的混音不变。
        if (typeof duckMusic === 'function') duckMusic(4400);
        resultExtra.play().catch(() => {});
      }, 2300);
    }

    clearTimeout(photoTimer);clearTimeout(celebrationTimer);
    // A single original V1 victory sound per completed stage; no layered confetti/cheer.
    if(['flowerDone','flightDone','mazeDone','creamDone','honeyDone','result'].includes(stage)){
      effect('celebrate');
    }
    // In the existing game the camera flash starts ~1.50s after entering result.
    if(stage==='result')photoTimer=setTimeout(()=>{if(lastStage==='result')effect('shutter');},1500);
  }
  function feedback(message){
    const s=String(message||'').toLowerCase();
    if(/collecting nectar/.test(s))effect('nectar');
    else if(/honey collected/.test(s))effect('honey');
    else if(/checkpoint|great turn/.test(s))effect('checkpoint');
    else if(/oops|miss|try again|collision/.test(s))effect('error');
    else if(/cream swirl/.test(s))effect('cream');
    else if(/decoration placed|added!/.test(s))effect('decoration');
    else if(/selected/.test(s))effect('pick');
  }
  function interaction(kind){
    if(kind==='honey-stroke')honeyStroke();
    // Ignore old repeated honey-draw short-beeps (if an earlier installer left them in game.js).
    else if(kind==='bee-flying')effect('buzz');
    else if(kind==='honey-pour')effect('pour');
    else if(kind==='camera-photo')effect('shutter');
    else if(kind==='cheer')effect('cheer');
  }
  window.addEventListener('looook:scene',e=>scene(e.detail?.stage));
  window.addEventListener('looook:feedback',e=>feedback(e.detail?.message));
  window.addEventListener('looook:interaction',e=>interaction(e.detail?.kind));
  document.addEventListener('pointerdown',e=>{
    if(!unlocked)start();
    if(e.target.closest('button,[role="button"]'))effect('click');
  },{capture:true,passive:true});
  document.addEventListener('keydown',e=>{if(!unlocked&&(e.key==='Enter'||e.key===' '))start();},{capture:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){bgm.pause();stopHoneyBrush();}else syncTrack();});
  window.addEventListener('pagehide',()=>{bgm.pause();stopHoneyBrush();playingEffects.forEach(s=>s.pause());});
  function installUI(){
    const old=document.getElementById('looook-audio-ui');if(old)old.remove();
    const style=document.createElement('style');
    style.textContent=`#looook-audio-ui{position:fixed;right:14px;top:14px;z-index:1000;font-family:"Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif;display:flex;align-items:flex-start;gap:7px;pointer-events:auto}
      #looook-audio-ui button{font:inherit;cursor:pointer;color:#713b60;border:2px solid #f5bbd1;background:#fff8ec;box-shadow:0 3px 0 #e5a7bf;border-radius:25px;padding:8px 12px;min-height:39px}
      #looook-audio-ui button:focus-visible,#looook-audio-ui input:focus-visible{outline:3px solid #d36594;outline-offset:3px}
      #looook-audio-ui .looook-audio-panel{background:#fff9ee;border:2px solid #f2bed3;border-radius:17px;box-shadow:0 5px 16px #754b6228;padding:11px;display:none;min-width:215px;color:#713b60}
      #looook-audio-ui.open .looook-audio-panel{display:grid;gap:9px}
      #looook-audio-ui label{display:flex;align-items:center;gap:6px;font-size:13px;justify-content:space-between}
      #looook-audio-ui input[type="range"]{width:100px;accent-color:#de6797}
      @media(max-width:600px){#looook-audio-ui{top:5px;right:5px;transform:scale(.85);transform-origin:top right}}`;
    document.head.appendChild(style);
    const root=document.createElement('div');root.id='looook-audio-ui';
    root.innerHTML=`<button type="button" class="looook-audio-toggle" aria-label="Sound settings" aria-expanded="false">🔊</button><div class="looook-audio-panel"><strong>♫ Sound Settings</strong><label>Music <input type="checkbox" data-audio="music"></label><label>Effects <input type="checkbox" data-audio="effects"></label><label>Master <input type="range" min="0" max="100" data-audio="volume"></label><label>Music level <input type="range" min="0" max="100" data-audio="music-level"></label><label>Effects level <input type="range" min="0" max="100" data-audio="effects-level"></label></div>`;
    document.body.appendChild(root);
    const toggle=root.querySelector('.looook-audio-toggle');
    const control=name=>root.querySelector('[data-audio="'+name+'"]');
    control('music').checked=musicEnabled;control('effects').checked=effectsEnabled;
    control('volume').value=Math.round(volume*100);
    control('music-level').value=Math.round(musicLevel*100);
    control('effects-level').value=Math.round(effectsLevel*100);
    function updateIcon(){toggle.textContent=(volume===0||(!musicEnabled&&!effectsEnabled))?'🔇':'🔊';}
    toggle.addEventListener('click',()=>{root.classList.toggle('open');toggle.setAttribute('aria-expanded',String(root.classList.contains('open')));start();});
    control('music').addEventListener('change',()=>{musicEnabled=control('music').checked;put('music',musicEnabled);syncTrack();updateIcon();});
    control('effects').addEventListener('change',()=>{effectsEnabled=control('effects').checked;put('effects',effectsEnabled);if(!effectsEnabled)stopHoneyBrush();updateIcon();});
    control('volume').addEventListener('input',()=>{volume=clamp(Number(control('volume').value)/100);put('volume',volume);syncTrack();honeyBrush.volume=clamp(volume*effectsLevel*.85);if(!volume)stopHoneyBrush();updateIcon();});
    control('music-level').addEventListener('input',()=>{musicLevel=clamp(Number(control('music-level').value)/100);put('music-level',musicLevel);syncTrack();});
    control('effects-level').addEventListener('input',()=>{effectsLevel=clamp(Number(control('effects-level').value)/100);put('effects-level',effectsLevel);honeyBrush.volume=clamp(volume*effectsLevel*.85);if(!effectsLevel)stopHoneyBrush();});
    updateIcon();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installUI,{once:true});else installUI();
  window.LOOOOK_AUDIO={version:3,start,scene,effect,feedback,interaction,settings:()=>({unlocked,current,musicEnabled,effectsEnabled,volume,musicLevel,effectsLevel}),_bgm:bgm,_honeyBrush:honeyBrush};
})();
