/* ui.js — 竖屏 Canvas 渲染 + 输入 + 弹窗（复用 engine + AdAdapter + StorageDriver） */
(function () {
  var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  var IMG={player:new Image(),wolf:new Image(),tree:new Image(),spirit:new Image(),bg:new Image(),boss:new Image(),sword:new Image(),jujian:new Image(),beast:new Image(),shuling:new Image(),qiling:new Image()};
  IMG.player.src='assets/spr_player.png'; IMG.wolf.src='assets/spr_wolf.png'; IMG.tree.src='assets/spr_tree.png'; IMG.spirit.src='assets/spr_spirit.png'; IMG.boss.src='assets/spr_boss.png'; IMG.sword.src='assets/spr_sword.png'; IMG.jujian.src='assets/spr_jujian.png'; IMG.beast.src='assets/spr_beast.png'; IMG.shuling.src='assets/spr_shuling.png'; IMG.qiling.src='assets/spr_qiling.png'; IMG.bg.src='assets/bg.png';
  var eng = createEngine(CONFIG, window.HermesStorage.makeStorage(window));
  // ===== 音效 + BGM（WebAudio 合成，0 素材）=====
  var AC=null, muted=(localStorage.getItem('xxl_mute')==='1'), bgmTimer=null;
  function ac(){ if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ AC=null; } } return AC; }
  function beep(f,d,type,vol){ if(muted) return; var a=ac(); if(!a) return; var o=a.createOscillator(),g=a.createGain(); o.type=type||'square'; o.frequency.value=f; var t=a.currentTime; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(vol||0.05,t); g.gain.exponentialRampToValueAtTime(0.0008,t+d); o.start(t); o.stop(t+d+0.02); }
  function sfxHit(){ beep(260+Math.random()*90,0.05,'square',0.035); }
  function sfxLevel(){ beep(520,0.12,'triangle',0.08); setTimeout(function(){beep(720,0.14,'triangle',0.08);},90); }
  function sfxBoss(){ beep(90,0.5,'sawtooth',0.12); setTimeout(function(){beep(66,0.6,'sawtooth',0.12);},130); }
  function sfxWin(){ [523,659,784,1046].forEach(function(f,i){ setTimeout(function(){ beep(f,0.2,'triangle',0.09); }, i*140); }); }
  function sfxDie(){ [400,300,200].forEach(function(f,i){ setTimeout(function(){ beep(f,0.22,'sawtooth',0.08); }, i*160); }); }
  function startBGM(){ if(bgmTimer||muted) return; var notes=[220,262,294,262,220,196,262,294], i=0; bgmTimer=setInterval(function(){ if(!muted) beep(notes[i%notes.length],0.42,'triangle',0.028); i++; },480); }
  function stopBGM(){ if(bgmTimer){ clearInterval(bgmTimer); bgmTimer=null; } }
  function unlockAudio(){ var a=ac(); if(a&&a.state==='suspended') a.resume(); startBGM(); }
  var muteBtn=document.createElement('button'); muteBtn.id='muteBtn'; muteBtn.textContent=(muted?'🔇':'🔊'); muteBtn.style.cssText='position:fixed;top:8px;right:8px;z-index:50;width:34px;height:34px;border-radius:0;border:2px solid #0a0e14;background:#1c2636;color:#ffe066;font-size:15px;cursor:pointer'; document.body.appendChild(muteBtn);
  muteBtn.onclick=function(){ muted=!muted; localStorage.setItem('xxl_mute',muted?'1':'0'); muteBtn.textContent=(muted?'🔇':'🔊'); if(muted) stopBGM(); else { unlockAudio(); } };
  var _TAL={hp:'生命 +20',atk:'攻击 +3',spd:'移速 +8%',fire:'攻速 +5%'};
  function renderTalents(){ var box=document.getElementById('talentPanel'); if(!box){ box=document.createElement('div'); box.id='talentPanel'; box.style.cssText='margin:12px auto 0;max-width:320px;text-align:left'; var set=document.getElementById('settle'); if(set) set.appendChild(box); }
    var pts=(eng.S.meta&&eng.S.meta.pts)||0, tal=(eng.S.meta&&eng.S.meta.talents)||{};
    var html='<div style="color:#ffe066;font:bold 13px \'Courier New\',monospace;margin-bottom:6px">境界点: '+pts+'（点 + 加天赋，下局生效）</div>';
    Object.keys(_TAL).forEach(function(k){ var lv=tal[k]||0; html+='<div style="display:flex;justify-content:space-between;align-items:center;font:13px \'Courier New\',monospace;color:#cfe0f0;margin:3px 0"><span>'+_TAL[k]+' (Lv'+lv+')</span><button data-t="'+k+'" class="talplus" style="border:2px solid #0a0e14;background:'+(pts>0?'#8affc1':'#33424f')+';color:#04121c;font-weight:700;padding:2px 12px;cursor:pointer">+</button></div>'; });
    box.innerHTML=html; Array.prototype.forEach.call(box.querySelectorAll('.talplus'), function(b){ b.onclick=function(){ eng.spendTalent(b.getAttribute('data-t')); renderTalents(); }; }); }
  var keys = {}, pointer = null;
  function $(id){ return document.getElementById(id); }
  addEventListener('keydown', function(e){ keys[e.key]=1; });
  addEventListener('keyup', function(e){ keys[e.key]=0; });
  cv.addEventListener('pointerdown', function(e){ var r=cv.getBoundingClientRect(); pointer={x:(e.clientX-r.left)*CONFIG.W/r.width, y:(e.clientY-r.top)*CONFIG.H/r.height}; });
  cv.addEventListener('pointermove', function(e){ if(!pointer) return; var r=cv.getBoundingClientRect(); pointer={x:(e.clientX-r.left)*CONFIG.W/r.width, y:(e.clientY-r.top)*CONFIG.H/r.height}; });
  cv.addEventListener('pointerup', function(){ pointer=null; });
  cv.addEventListener('pointerleave', function(){ pointer=null; });

  function input() {
    var inp = {};
    if (keys['ArrowUp']||keys['w']||keys['W']) inp.up=1;
    if (keys['ArrowDown']||keys['s']||keys['S']) inp.down=1;
    if (keys['ArrowLeft']||keys['a']||keys['A']) inp.left=1;
    if (keys['ArrowRight']||keys['d']||keys['D']) inp.right=1;
    var p = eng.S.player;
    if (pointer && p) { if(pointer.x>p.x+8)inp.right=1; if(pointer.x<p.x-8)inp.left=1; if(pointer.y>p.y+8)inp.down=1; if(pointer.y<p.y-8)inp.up=1; }
    return inp;
  }
  function show(id){ ['menu','levelup','dead','settle'].forEach(function(k){ $(k).classList.toggle('show', k===id); }); }
  var lastLevelupState = null, prevState=null;
  function syncUI(){
    var st = eng.state;
    if (st==='menu') show('menu');
    else if (st==='dead'){ $('deadCoins').textContent = eng.S.baseCoins; show('dead'); }
    else if (st==='settle'){ var _h=$('settle').querySelector('h2'); if(_h) _h.textContent='本局结算'; $('settleCoins').textContent = eng.S.coins; renderTalents(); show('settle'); }
    else if (st==='victory'){ var _h2=$('settle').querySelector('h2'); if(_h2) _h2.textContent='通关胜利！'; $('settleCoins').textContent = eng.S.coins; renderTalents(); show('settle'); }
    else if (st==='levelup'){ if(lastLevelupState!=='levelup'){ renderCards(); sfxLevel(); } show('levelup'); }
    else show(null);
    if(st==='dead' && prevState!=='dead') sfxDie();
    if(st==='victory' && prevState!=='victory') sfxWin();
    lastLevelupState = st; prevState = st;
  }
  var picksNeeded=1, lastRenderLv=-1, adUsed=false;
  function renderCards(){
    if(eng.S.level!==lastRenderLv){ picksNeeded=1; adUsed=false; lastRenderLv=eng.S.level; }
    var box=$('cards'); box.innerHTML=''; var RC={white:'#e6e6e6',green:'#7ad86b',blue:'#5fa8ff',purple:'#b06bff',orange:'#ff9a3c'};
    var tip=document.createElement('div'); tip.style.cssText='width:100%;text-align:center;color:#ffe066;font:bold 13px "Courier New",monospace;margin:0 0 6px'; tip.textContent='选 '+picksNeeded+' 张'+(picksNeeded===1?'（看广告可多选1）':''); box.appendChild(tip);
    eng.S.pending.forEach(function(u,i){ var b=document.createElement('button'); b.className='card'; var col=RC[u.rarity]||'#e6e6e6'; b.style.borderColor=col; b.style.boxShadow='0 0 0 2px '+col+', 4px 4px 0 #0a0e14'; b.style.color=col; b.textContent=(u.build?'【'+u.build+'】':'')+(u.label||u.id);
      b.onclick=function(){ var idx=eng.S.pending.indexOf(u); if(idx<0) return; eng.applyUpgrade(idx); picksNeeded--; if(picksNeeded<=0){ eng.endLevel(); picksNeeded=1; syncUI(); } else { renderCards(); } }; box.appendChild(b); });
    var _isWeap = eng.S.pending.some(function(u){ return u.kind==='addslot' || u.kind==='evolve'; });
    if(picksNeeded===1 && !adUsed && eng.S.pending.length>1 && !_isWeap){
      var ad=document.createElement('button'); ad.className='card'; ad.style.cssText='border-color:#5fd0ff;color:#5fd0ff;box-shadow:0 0 0 2px #5fd0ff,4px 4px 0 #0a0e14'; ad.textContent='📺 看广告 · 多选 1 张';
      ad.onclick=function(){ function grant(){ adUsed=true; picksNeeded=2; renderCards(); } if(window.AdAdapter&&window.AdAdapter.isReal&&window.AdAdapter.isReal()&&window.AdAdapter.showRewarded){ window.AdAdapter.showRewarded('pick2',{onReward:grant,onFail:function(){}}); } else { grant(); } };
      box.appendChild(ad);
    }
  }
  var _baseSel={baseSword:'剑',baseFu:'符',baseLing:'灵'};
  Object.keys(_baseSel).forEach(function(id){ var el=$(id); if(el) el.onclick=function(){ unlockAudio(); eng.startRun(_baseSel[id]); syncUI(); }; });
  if($('start')) $('start').onclick=function(){ unlockAudio(); eng.startRun('剑'); syncUI(); };
  $('revive').onclick=function(){ eng.requestRevive(function(){ /* 广告失败留在 dead */ syncUI(); }); };
  $('giveup').onclick=function(){ if(eng.finishRun) eng.finishRun(); else eng.S.state='settle'; syncUI(); };
  $('double').onclick=function(){ eng.requestDouble(); };
  $('again').onclick=function(){ eng.restart(); syncUI(); };

  function drawSpr(img,cx,cy,h,color,r){
    if(img && img.complete && img.naturalWidth){ var w=h*img.naturalWidth/img.naturalHeight; ctx.drawImage(img,cx-w/2,cy-h/2,w,h); }
    else { ctx.fillStyle=color; ctx.beginPath(); ctx.arc(cx,cy,r||10,0,7); ctx.fill(); }
  }
  function render(){
    var S=eng.S, C=CONFIG.colors;
    ctx.fillStyle=C.bg; ctx.fillRect(0,0,CONFIG.W,CONFIG.H);
    if(IMG.bg.complete && IMG.bg.naturalWidth){
      var iw=IMG.bg.naturalWidth, ih=IMG.bg.naturalHeight, sc=Math.max(CONFIG.W/iw,CONFIG.H/ih), dw=iw*sc, dh=ih*sc;
      ctx.globalAlpha=0.85; ctx.drawImage(IMG.bg,(CONFIG.W-dw)/2,(CONFIG.H-dh)/2,dw,dh); ctx.globalAlpha=1;
    }
    if(S.boss && S.boss.hp>0){ var bw=CONFIG.W-40, bx=20, by=88; var hpr=Math.max(0,S.boss.hp)/S.boss.maxHp;
      ctx.fillStyle='#000'; ctx.fillRect(bx-2,by-2,bw+4,16); ctx.fillStyle='#3a0e0e'; ctx.fillRect(bx,by,bw,12); ctx.fillStyle='#ff4d4d'; ctx.fillRect(bx,by,bw*hpr,12); ctx.strokeStyle='#ffe066'; ctx.lineWidth=2; ctx.strokeRect(bx,by,bw,12);
      ctx.fillStyle='#ffe066'; ctx.font='bold 12px "Courier New",monospace'; ctx.textAlign='center'; ctx.fillText((S.boss.name||'妖王')+'  '+Math.ceil(Math.max(0,S.boss.hp))+'/'+S.boss.maxHp, CONFIG.W/2, by-4); ctx.textAlign='left'; }
    if(S.bossIntro>0){ ctx.globalAlpha=Math.min(1,S.bossIntro); ctx.fillStyle='#ffe066'; ctx.font='bold 22px "Courier New",monospace'; ctx.textAlign='center'; ctx.fillText('⚠ 妖王现身',CONFIG.W/2,CONFIG.H*0.38); ctx.textAlign='left'; ctx.globalAlpha=1; }
    S.projectiles.forEach(function(pr){ var ang=Math.atan2(pr.ty-pr.y,pr.tx-pr.x); ctx.save(); ctx.translate(pr.x,pr.y); ctx.rotate(ang);
      var _M=(pr.kind==='greatsword')?IMG.jujian:IMG.sword;
      if((pr.kind==='sword'||pr.kind==='greatsword') && _M.complete && _M.naturalWidth){ var sh=(pr.kind==='greatsword'?38:20); var sw=sh*_M.naturalWidth/_M.naturalHeight; ctx.drawImage(_M,-sw/2,-sh/2,sw,sh); }
      else { var L=(pr.kind==='greatsword'?22:(pr.kind==='wind'?8:15)), Th=(pr.kind==='greatsword'?6:3);
        ctx.fillStyle=(pr.kind==='wind'?'#bff0ff':(pr.kind==='greatsword'?'#e8eef6':'#cfe0f0'));
        ctx.fillRect(-L,-Th/2,L+6,Th); ctx.beginPath(); ctx.moveTo(L-3,-Th); ctx.lineTo(L+7,0); ctx.lineTo(L-3,Th); ctx.closePath(); ctx.fill(); }
      ctx.restore(); });
    ctx.fillStyle='#ff5a5a'; (S.eproj||[]).forEach(function(pr){ ctx.beginPath(); ctx.arc(pr.x,pr.y,3,0,7); ctx.fill(); });
    (S.orbs||[]).forEach(function(o){ ctx.fillStyle='#8affc1'; ctx.beginPath(); ctx.moveTo(o.x,o.y-5); ctx.lineTo(o.x+5,o.y); ctx.lineTo(o.x,o.y+5); ctx.lineTo(o.x-5,o.y); ctx.closePath(); ctx.fill(); ctx.strokeStyle='#0a0e14'; ctx.lineWidth=1; ctx.stroke(); });
    (S.zones||[]).forEach(function(z){ ctx.globalAlpha=0.30; ctx.fillStyle=(z.kind==='fire'?'#ff7a3c':(z.kind==='water'?'#5fd0ff':'#ffcf5a')); ctx.beginPath(); ctx.arc(z.x,z.y,z.r,0,7); ctx.fill(); ctx.globalAlpha=1; });
    (S.beams||[]).forEach(function(b){ ctx.globalAlpha=Math.max(0,Math.min(1,b.life*4)); if(b.kind==='thunder'){ ctx.strokeStyle='#9ad0ff'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.moveTo(b.x1,b.y1); ctx.lineTo(b.x2,b.y2); ctx.stroke(); } else { ctx.strokeStyle=(b.kind==='slash'?'#e8eef6':(b.kind==='earth'?'#c9973c':(b.kind==='water'?'#5fd0ff':'#ffe066'))); ctx.lineWidth=3; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,7); ctx.stroke(); } ctx.globalAlpha=1; });
    var halo={wolf:'rgba(120,200,255,0.30)',tree:'rgba(120,230,140,0.30)',spirit:'rgba(200,140,255,0.35)',archer:'rgba(255,180,120,0.35)',elite:'rgba(255,90,90,0.42)',boss:'rgba(255,60,60,0.45)'};
    S.enemies.forEach(function(e){ var big=(e.type==='boss'?1.6:(e.type==='elite'?1.7:1.8)); var h=(e.r||14)*big; ctx.beginPath(); ctx.fillStyle=halo[e.type]||'rgba(255,120,120,0.3)'; ctx.arc(e.x,e.y,h,0,7); ctx.fill();
      var img=(e.type==='boss')?IMG.boss:((e.type==='tree')?IMG.tree:((e.type==='spirit'||e.type==='archer')?IMG.spirit:IMG.wolf)); var hs=(e.r||14)*((e.type==='boss')?3.0:((e.type==='elite')?2.7:2.4)); drawSpr(img,e.x,e.y,hs,C.enemy,e.r); });
    // 协战灵兽
    (S.companions||[]).forEach(function(c){ ctx.beginPath(); ctx.fillStyle='rgba(180,150,255,0.25)'; ctx.arc(c.x,c.y,15,0,7); ctx.fill(); var im=(c.type==='beast')?IMG.beast:((c.type==='tree')?IMG.shuling:((c.type==='artifact')?IMG.qiling:IMG.spirit)); drawSpr(im,c.x,c.y,40,'#b08cff',10); });
    if(S.player){ drawSpr(IMG.player,S.player.x,S.player.y,36,C.player,S.player.r);
      if(S.player.flashT>0){ ctx.save(); ctx.globalAlpha=Math.min(0.6,S.player.flashT*4); ctx.fillStyle='#ff5a5a'; ctx.beginPath(); ctx.arc(S.player.x,S.player.y,S.player.r+6,0,7); ctx.fill(); ctx.restore(); } }
    if (S.player){
      ctx.font='bold 12px "Courier New",monospace'; ctx.textBaseline='alphabetic';
      function ptxt(s,x,y,col){ ctx.fillStyle='#000'; ctx.fillText(s,x+1,y+1); ctx.fillStyle=col||'#ffe066'; ctx.fillText(s,x,y); }
      ptxt('HP '+Math.max(0,Math.round(S.player.hp))+'/'+S.player.maxHp,8,18);
      ptxt('LV'+S.level+'  KILL '+S.kills+'  T'+Math.floor(S.time)+'s',8,34,'#bfe9ff');
      var segs=20, sw=10, gap=1, x0=8, y0=40, lit=Math.round(segs*Math.max(0,S.player.hp)/S.player.maxHp);
      for(var si=0;si<segs;si++){ ctx.fillStyle = si<lit ? '#8affc1' : '#3a2b22'; ctx.fillRect(x0+si*(sw+gap), y0, sw, 9); ctx.strokeStyle='#0a0e14'; ctx.lineWidth=1; ctx.strokeRect(x0+si*(sw+gap), y0, sw, 9); }
      var need=(eng.expNeed?eng.expNeed():1)||1; var ew=200, ex=8, ey=56;
      ctx.fillStyle='#2a2018'; ctx.fillRect(ex,ey,ew,7);
      ctx.fillStyle='#ffe066'; ctx.fillRect(ex,ey,ew*Math.min(1,S.exp/need),7);
      ctx.strokeStyle='#0a0e14'; ctx.lineWidth=1; ctx.strokeRect(ex,ey,ew,7);
      ptxt('EXP '+Math.floor(S.exp)+'/'+need, 8, ey+19, '#ffe066');
    }
  }
  var last=performance.now();
  var _prevBossIntro=0,_lastKills=0,_lastHit=0;
  function frame(now){ var dt=Math.min(0.05,(now-last)/1000); last=now; eng.tick(dt,input()); render(); syncUI();
    var S=eng.S; if((S.bossIntro||0)>0 && _prevBossIntro<=0) sfxBoss(); _prevBossIntro=S.bossIntro||0;
    if(S.kills>_lastKills){ if(now-_lastHit>80){ sfxHit(); _lastHit=now; } _lastKills=S.kills; }
    requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
  window.__eng=eng; window.__st=function(){return eng.state;};
})();
