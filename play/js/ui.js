/* ui.js — 竖屏 Canvas 渲染 + 输入 + 弹窗（复用 engine + AdAdapter + StorageDriver） */
(function () {
  var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  var IMG={player:new Image(),wolf:new Image(),tree:new Image(),spirit:new Image(),bg:new Image()};
  IMG.player.src='assets/spr_player.png'; IMG.wolf.src='assets/spr_wolf.png'; IMG.tree.src='assets/spr_tree.png'; IMG.spirit.src='assets/spr_spirit.png'; IMG.bg.src='assets/bg.png';
  var eng = createEngine(CONFIG, window.HermesStorage.makeStorage(window));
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
  var lastLevelupState = null;
  function syncUI(){
    var st = eng.state;
    if (st==='menu') show('menu');
    else if (st==='dead'){ $('deadCoins').textContent = eng.S.baseCoins; show('dead'); }
    else if (st==='settle'){ var _h=$('settle').querySelector('h2'); if(_h) _h.textContent='本局结算'; $('settleCoins').textContent = eng.S.coins; show('settle'); }
    else if (st==='victory'){ var _h2=$('settle').querySelector('h2'); if(_h2) _h2.textContent='通关胜利！'; $('settleCoins').textContent = eng.S.coins; show('settle'); }
    else if (st==='levelup'){ if(lastLevelupState!=='levelup'){ renderCards(); } show('levelup'); }
    else show(null);
    lastLevelupState = st;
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
  Object.keys(_baseSel).forEach(function(id){ var el=$(id); if(el) el.onclick=function(){ eng.startRun(_baseSel[id]); syncUI(); }; });
  if($('start')) $('start').onclick=function(){ eng.startRun('剑'); syncUI(); };
  $('revive').onclick=function(){ eng.requestRevive(function(){ /* 广告失败留在 dead */ syncUI(); }); };
  $('giveup').onclick=function(){ eng.S.state='settle'; syncUI(); };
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
      var L=(pr.kind==='greatsword'?22:(pr.kind==='wind'?8:15)), Th=(pr.kind==='greatsword'?6:3);
      ctx.fillStyle=(pr.kind==='wind'?'#bff0ff':(pr.kind==='greatsword'?'#e8eef6':'#cfe0f0'));
      ctx.fillRect(-L,-Th/2,L+6,Th); ctx.beginPath(); ctx.moveTo(L-3,-Th); ctx.lineTo(L+7,0); ctx.lineTo(L-3,Th); ctx.closePath(); ctx.fill(); ctx.restore(); });
    ctx.fillStyle='#ff5a5a'; (S.eproj||[]).forEach(function(pr){ ctx.beginPath(); ctx.arc(pr.x,pr.y,3,0,7); ctx.fill(); });
    (S.orbs||[]).forEach(function(o){ ctx.fillStyle='#8affc1'; ctx.beginPath(); ctx.moveTo(o.x,o.y-5); ctx.lineTo(o.x+5,o.y); ctx.lineTo(o.x,o.y+5); ctx.lineTo(o.x-5,o.y); ctx.closePath(); ctx.fill(); ctx.strokeStyle='#0a0e14'; ctx.lineWidth=1; ctx.stroke(); });
    (S.zones||[]).forEach(function(z){ ctx.globalAlpha=0.30; ctx.fillStyle=(z.kind==='fire'?'#ff7a3c':(z.kind==='water'?'#5fd0ff':'#ffcf5a')); ctx.beginPath(); ctx.arc(z.x,z.y,z.r,0,7); ctx.fill(); ctx.globalAlpha=1; });
    (S.beams||[]).forEach(function(b){ ctx.globalAlpha=Math.max(0,Math.min(1,b.life*4)); if(b.kind==='thunder'){ ctx.strokeStyle='#9ad0ff'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.moveTo(b.x1,b.y1); ctx.lineTo(b.x2,b.y2); ctx.stroke(); } else { ctx.strokeStyle=(b.kind==='slash'?'#e8eef6':(b.kind==='earth'?'#c9973c':(b.kind==='water'?'#5fd0ff':'#ffe066'))); ctx.lineWidth=3; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,7); ctx.stroke(); } ctx.globalAlpha=1; });
    var halo={wolf:'rgba(120,200,255,0.30)',tree:'rgba(120,230,140,0.30)',spirit:'rgba(200,140,255,0.35)',archer:'rgba(255,180,120,0.35)',elite:'rgba(255,90,90,0.42)',boss:'rgba(255,60,60,0.45)'};
    S.enemies.forEach(function(e){ var big=(e.type==='boss'?1.9:(e.type==='elite'?2.2:2.6)); var h=(e.r||14)*big; ctx.beginPath(); ctx.fillStyle=halo[e.type]||'rgba(255,120,120,0.3)'; ctx.arc(e.x,e.y,h,0,7); ctx.fill();
      var img=(e.type==='tree')?IMG.tree:((e.type==='spirit'||e.type==='archer')?IMG.spirit:IMG.wolf); var hs=(e.r||14)*((e.type==='boss')?4.2:((e.type==='elite')?3.8:3.4)); drawSpr(img,e.x,e.y,hs,C.enemy,e.r); });
    // 协战灵兽
    (S.companions||[]).forEach(function(c){ ctx.beginPath(); ctx.fillStyle='rgba(180,150,255,0.25)'; ctx.arc(c.x,c.y,15,0,7); ctx.fill(); var im=(c.type==='beast')?IMG.wolf:((c.type==='tree')?IMG.tree:IMG.spirit); drawSpr(im,c.x,c.y,34,'#b08cff',10); });
    if(S.player) drawSpr(IMG.player,S.player.x,S.player.y,64,C.player,S.player.r);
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
  function frame(now){ var dt=Math.min(0.05,(now-last)/1000); last=now; eng.tick(dt,input()); render(); syncUI(); requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
  window.__eng=eng; window.__st=function(){return eng.state;};
})();
