/* ui.js — 竖屏 Canvas 渲染 + 输入 + 弹窗（复用 engine + AdAdapter + StorageDriver） */
(function () {
  var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  // ===== 贴图加载 =====
  // 主路径：图集（8 个请求替代 69 个）。每个 key 仍是一个 <img>（从图集切出来转 data URL），
  //         所以下游所有 IMG.x.complete / .naturalWidth / ctx.drawImage 逻辑一行都不用改。
  // 回退路径：atlasmap.js 缺失时按文件逐张加载（与旧行为完全一致）。
  var IMG={};
  // ===== 启动进度：让玩家看到"在加载"，而不是黑屏等图集 =====
  var BOOT={total:1, done:0, closed:false};
  function bootPaint(){
    var bar=document.getElementById('bootBar'); if(bar){
      bar.style.width=Math.min(100, Math.round(BOOT.done/BOOT.total*100))+'%';
    }
  }
  function bootFinish(){
    if(BOOT.closed) return; BOOT.closed=true;
    var b=document.getElementById('boot');
    if(b){ b.classList.add('hide'); setTimeout(function(){ if(b.parentNode) b.parentNode.removeChild(b); }, 700); }
  }
  function bootStep(){ BOOT.done++; bootPaint(); if(BOOT.done>=BOOT.total) bootFinish(); }
  setTimeout(bootFinish, 8000);   // 兜底：8 秒还没齐也放行，别把玩家卡在加载页
  function loadFromAtlas(M){
    var cvA=document.createElement('canvas'), cxA=cvA.getContext('2d');
    Object.keys(M.keys).forEach(function(k){ IMG[k]=new Image(); });
    BOOT.total=Object.keys(M.atlas).length+1;   // +1 给字体
    bootPaint();
    Object.keys(M.atlas).forEach(function(name){
      var a=new Image();
      a.onerror=function(){ bootStep(); };
      a.onload=function(){
        var ks=Object.keys(M.keys);
        for(var i=0;i<ks.length;i++){
          var k=ks[i], r=M.keys[k];
          if(r[0]!==name) continue;
          cvA.width=r[3]; cvA.height=r[4];
          cxA.clearRect(0,0,r[3],r[4]);
          cxA.drawImage(a, r[1],r[2],r[3],r[4], 0,0,r[3],r[4]);
          try{ IMG[k].src=cvA.toDataURL('image/png'); }catch(e){}
        }
        bootStep();
      };
      a.src=M.atlas[name];
    });
    // 各图集切完（load 回调是同步执行的）后再等字体，然后放行
    var _waitFont=function(){ bootStep(); };
    if(document.fonts && document.fonts.ready && document.fonts.ready.then){
      document.fonts.ready.then(_waitFont, _waitFont);
    } else { setTimeout(_waitFont, 300); }
  }
  function loadPerFile(){
    var IMG={player:new Image(),wolf:new Image(),tree:new Image(),spirit:new Image(),bg:new Image(),bg2:new Image(),boss:new Image(),sword:new Image(),jujian:new Image(),beast:new Image(),shuling:new Image(),qiling:new Image(),archer:new Image(),elite:new Image(),fx_ice:new Image(),fx_fire:new Image(),fx_wind:new Image(),fx_earth:new Image(),fx_lightning:new Image(),fx_talisman:new Image(),wolf_atk:new Image(),archer_atk:new Image(),elite_atk:new Image(),boss_atk:new Image(),tree_atk:new Image(),wolf_hit:new Image(),archer_hit:new Image(),elite_hit:new Image(),boss_hit:new Image(),tree_hit:new Image(),fx_ring:new Image(),player_atk:new Image(),player_hit:new Image(),player_dash:new Image(),fx_orb:new Image()};
    IMG.player.src='assets/spr_player.png'; IMG.wolf.src='assets/spr_wolf.png'; IMG.tree.src='assets/spr_tree.png'; IMG.spirit.src='assets/spr_spirit.png'; IMG.boss.src='assets/spr_boss.png'; IMG.sword.src='assets/spr_sword.png'; IMG.jujian.src='assets/spr_jujian.png'; IMG.beast.src='assets/spr_beast.png'; IMG.shuling.src='assets/spr_shuling.png'; IMG.qiling.src='assets/spr_qiling.png'; IMG.bg.src='assets/bg.png'; IMG.bg390=new Image(); IMG.bg390.src='assets/bg_390.png'; IMG.bg2.src='assets/bg2.png'; IMG.archer.src='assets/spr_archer.png'; IMG.elite.src='assets/spr_elite.png'; IMG.fx_ice.src='assets/fx_ice_m.png'; IMG.fx_fire.src='assets/fx_fire_m.png'; IMG.fx_wind.src='assets/fx_wind.png'; IMG.fx_earth.src='assets/fx_earth_m.png';  IMG.fx_lightning.src='assets/fx_lightning.png'; IMG.fx_talisman.src='assets/fx_talisman.png';
    // —— 元素命中特效：AI 出图（黑底）→ vfx_black2alpha 转加色贴图 ——
    ['water','ice','thunder','fire','earth','slash','swordburst','spirit','wind','impact','talisman','crack','firezone'].forEach(function(k){ var _i=new Image(); _i.src='assets/vfx_'+k+'.png'; IMG['vfx_'+k]=_i; });
    IMG.wolf_atk.src='assets/spr_wolf_atk.png'; IMG.archer_atk.src='assets/spr_archer_atk.png'; IMG.elite_atk.src='assets/spr_elite_atk.png'; IMG.boss_atk.src='assets/spr_boss_atk.png'; IMG.tree_atk.src='assets/spr_tree_atk.png';
    IMG.wolf_hit.src='assets/spr_wolf_hit.png'; IMG.archer_hit.src='assets/spr_archer_hit.png'; IMG.elite_hit.src='assets/spr_elite_hit.png'; IMG.boss_hit.src='assets/spr_boss_hit.png'; IMG.tree_hit.src='assets/spr_tree_hit.png'; IMG.fx_ring.src='assets/fx_ring.png'; IMG.fx_crack=new Image(); IMG.fx_crack.src='assets/fx_crack.png';
    IMG.player_atk.src='assets/spr_player_atk.png'; IMG.player_hit.src='assets/spr_player_hit.png'; IMG.player_dash.src='assets/spr_player_dash.png'; IMG.fx_orb.src='assets/fx_orb.png';
    // —— 三个道途各自的角色贴图（2026-12-12 换用同款 Qwen-Image 画风）——
    ['player_sword','player_fu','player_ling'].forEach(function(k){ IMG[k]=new Image(); IMG[k].src='assets/spr_'+k+'.png';
      ['_atk','_hit'].forEach(function(sfx){ IMG[k+sfx]=new Image(); IMG[k+sfx].src='assets/spr_'+k+sfx+'.png'; }); });
    // —— 地面装饰（石头/草丛/枯树/石板）——
    ['decor_rock','decor_grass','decor_deadtree','decor_slab'].forEach(function(k){ IMG[k]=new Image(); IMG[k].src='assets/'+k+'.png'; });
  }
  if(window.ATLAS_MAP && window.ATLAS_MAP.keys && window.ATLAS_MAP.atlas) loadFromAtlas(window.ATLAS_MAP); else loadPerFile();
  var CHAR_IMG={swordsman:'player_sword', fushi:'player_fu', lingmei:'player_ling'};
  function playerImgSet(){ var k=CHAR_IMG[(eng.S&&eng.S.char)||'swordsman']||'player_sword';
    if(IMG[k] && IMG[k].complete && IMG[k].naturalWidth) return k; return 'player'; }
  var eng = createEngine(CONFIG, window.HermesStorage.makeStorage(window));
  // ===== 音效 + BGM（WebAudio 合成，0 素材）=====
  var AC=null, muted=(localStorage.getItem('xxl_mute')==='1'), bgmTimer=null;
  function ac(){ if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ AC=null; } } return AC; }
  function beep(f,d,type,vol){ if(muted) return; var a=ac(); if(!a) return; var o=a.createOscillator(),g=a.createGain(); o.type=type||'square'; o.frequency.value=f; var t=a.currentTime; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(vol||0.05,t); g.gain.exponentialRampToValueAtTime(0.0008,t+d); o.start(t); o.stop(t+d+0.02); }
  // ===== 真实音效（Kenney CC0，见 assets/_sources.json）=====
  // 素材优先：有 ogg 就走 <audio>；取不到才回落到振荡器合成（离线兜底）
  var SFX={}, SFX_FILES={hit_light:'assets/sfx/hit_light.ogg',hit_crit:'assets/sfx/hit_crit.ogg',hurt:'assets/sfx/hurt.ogg',swing:'assets/sfx/swing.ogg',coin:'assets/sfx/coin.ogg',dash:'assets/sfx/dash.ogg',levelup:'assets/sfx/levelup.ogg',boss:'assets/sfx/boss.ogg',win:'assets/sfx/win.ogg',die:'assets/sfx/die.ogg'};
  function loadSfx(){ for(var k in SFX_FILES){ try{ var a=new Audio(SFX_FILES[k]); a.preload='auto'; SFX[k]=a; }catch(e){} } }
  function playSfx(k,vol){ if(muted) return false; var a=SFX[k]; if(!a) return false; try{ a.currentTime=0; a.volume=(vol==null?0.55:vol); var p=a.play(); if(p&&p.catch) p.catch(function(){}); return true; }catch(e){ return false; } }
  var SWORD_SPR_ROT=-2.109; // 贴图剑尖朝左下(120.8°)，减掉它剑尖才朝飞行方向
  loadSfx();
  function sfxHit(crit){ if(playSfx(crit?'hit_crit':'hit_light',crit?0.6:0.34)) return; beep(260+Math.random()*90,0.05,'square',0.035); }
  function sfxLevel(){ if(playSfx('levelup',0.6)) return; beep(520,0.12,'triangle',0.08); setTimeout(function(){beep(720,0.14,'triangle',0.08);},90); }
  function sfxBoss(){ if(playSfx('boss',0.7)) return; beep(90,0.5,'sawtooth',0.12); setTimeout(function(){beep(66,0.6,'sawtooth',0.12);},130); }
  function sfxWin(){ if(playSfx('win',0.7)) return; [523,659,784,1046].forEach(function(f,i){ setTimeout(function(){ beep(f,0.2,'triangle',0.09); }, i*140); }); }
  function sfxDie(){ if(playSfx('die',0.7)) return; [400,300,200].forEach(function(f,i){ setTimeout(function(){ beep(f,0.22,'sawtooth',0.08); }, i*160); }); }
  function sfxSwing(){ if(playSfx('swing',0.28)) return; }
  function sfxCoin(){ if(playSfx('coin',0.32)) return; beep(880,0.05,'triangle',0.03); }
  function sfxHurt(){ if(playSfx('hurt',0.55)) return; beep(180,0.09,'sawtooth',0.06); }
  function sfxDash(){ if(playSfx('dash',0.3)) return; }
  function startBGM(){ if(bgmTimer||muted) return; var notes=[220,262,294,262,220,196,262,294], i=0; bgmTimer=setInterval(function(){ if(!muted) beep(notes[i%notes.length],0.42,'triangle',0.028); i++; },480); }
  function stopBGM(){ if(bgmTimer){ clearInterval(bgmTimer); bgmTimer=null; } }
  function unlockAudio(){ var a=ac(); if(a&&a.state==='suspended') a.resume(); startBGM(); }
  var muteBtn=document.createElement('button'); muteBtn.id='muteBtn'; muteBtn.textContent=(muted?'🔇':'🔊'); muteBtn.style.cssText='position:fixed;top:calc(8px + env(safe-area-inset-top,0px));right:calc(8px + env(safe-area-inset-right,0px));z-index:50;width:34px;height:34px;border-radius:0;border:2px solid #0a0e14;background:#1c2636;color:#ffe066;font-size:15px;cursor:pointer'; document.body.appendChild(muteBtn);
  muteBtn.onclick=function(){ muted=!muted; localStorage.setItem('xxl_mute',muted?'1':'0'); muteBtn.textContent=(muted?'🔇':'🔊'); if(muted) stopBGM(); else { unlockAudio(); } };
  function renderTalents(){ var box=document.getElementById('talentPanel'); if(!box){ box=document.createElement('div'); box.id='talentPanel'; box.style.cssText='margin:12px auto 0;max-width:340px;text-align:left'; var set=document.getElementById('settle'); if(set) set.appendChild(box); }
    var pts=(eng.S.meta&&eng.S.meta.pts)||0; var nodes=(eng.talentNodes?eng.talentNodes():[]);
    var html='<div style="color:#ffe066;font:bold 13px \'Courier New\',monospace;margin-bottom:6px">境界点: '+pts+'（点 + 加天赋，下局生效）</div>';
    nodes.forEach(function(n){ var can=n.ready&&pts>0; var lock=n.ready?'':' 🔒'; var col=n.ready?'#cfe0f0':'#6b7a88';
      html+='<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font:12px \'Courier New\',monospace;color:'+col+';margin:3px 0"><span>'+n.name+' <b style="color:#ffe066">'+n.level+'/'+n.max+'</b>'+lock+'<br><span style="font-size:10px;color:#7f8d9a">'+n.desc+'</span></span><button data-t="'+n.id+'" class="talplus" '+(can?'':'disabled')+' style="border:2px solid #0a0e14;background:'+(can?'#8affc1':'#33424f')+';color:#04121c;font-weight:700;padding:2px 12px;cursor:'+(can?'pointer':'not-allowed')+'">+</button></div>'; });
    box.innerHTML=html; Array.prototype.forEach.call(box.querySelectorAll('.talplus'), function(b){ b.onclick=function(){ eng.spendTalent(b.getAttribute('data-t')); renderTalents(); }; }); }
  var keys = {}, pointer = null, stick = null;
  function $(id){ return document.getElementById(id); }
  addEventListener('keydown', function(e){ keys[e.key]=1; });
  addEventListener('keyup', function(e){ keys[e.key]=0; });
  cv.addEventListener('pointerdown', function(e){ var r=cv.getBoundingClientRect(); var c={x:(e.clientX-r.left)*CONFIG.W/r.width, y:(e.clientY-r.top)*CONFIG.H/r.height}; stick={ox:c.x,oy:c.y,x:c.x,y:c.y}; pointer=c; });
  cv.addEventListener('pointermove', function(e){ if(!stick) return; var r=cv.getBoundingClientRect(); var c={x:(e.clientX-r.left)*CONFIG.W/r.width, y:(e.clientY-r.top)*CONFIG.H/r.height}; stick.x=c.x; stick.y=c.y; pointer=c; });
  cv.addEventListener('pointerup', function(){ stick=null; pointer=null; });
  cv.addEventListener('pointerleave', function(){ stick=null; pointer=null; });

  function input() {
    var inp = {};
    if (keys['ArrowUp']||keys['w']||keys['W']) inp.up=1;
    if (keys['ArrowDown']||keys['s']||keys['S']) inp.down=1;
    if (keys['ArrowLeft']||keys['a']||keys['A']) inp.left=1;
    if (keys['ArrowRight']||keys['d']||keys['D']) inp.right=1;
    var p = eng.S.player;
    if (stick && p) { var _sdx=stick.x-stick.ox,_sdy=stick.y-stick.oy,_sm=Math.hypot(_sdx,_sdy); if(_sm>10){ var _nx=_sdx/_sm,_ny=_sdy/_sm; if(_nx>0.38)inp.right=1; if(_nx<-0.38)inp.left=1; if(_ny>0.38)inp.down=1; if(_ny<-0.38)inp.up=1; } }
    return inp;
  }
  function show(id){ ['menu','levelup','dead','settle','pause','tut','ach'].forEach(function(k){ $(k).classList.toggle('show', k===id); }); }
  var lastLevelupState = null, prevState=null;
  function statsHtml(){ var S=eng.S; var t=Math.floor(S.time||0); return '⏱ '+(Math.floor(t/60))+':'+('0'+(t%60)).slice(-2)+' · ☠ '+(S.kills||0)+' · Lv'+(S.level||1)+' · 第'+(S.stage||1)+'关<br>攻击 '+(Math.round((S.player&&S.player.atk)||0))+' · 本局金币 💰'+(S.runCoins||0); }
  // ===== 轻量本地埋点（不联网、不收集身份；平台侧的留存靠平台后台）=====
  var STATS_KEY='xxl_stats';
  function statsLoad(){ try{ var s=JSON.parse(localStorage.getItem(STATS_KEY)||'null'); if(!s||typeof s!=='object') s={pv:0,runs:[]}; s.runs=s.runs||[]; return s; }catch(e){ return {pv:0,runs:[]}; } }
  function statsSave(s){ try{ localStorage.setItem(STATS_KEY, JSON.stringify(s)); }catch(e){} }
  (function(){ var s=statsLoad(); s.pv=(s.pv||0)+1; s.first=s.first||Date.now(); s.last=Date.now(); statsSave(s); })();
  function logRun(result){
    try{
      var s=statsLoad(), S2=eng.S;
      s.runs.push({ t:Date.now(), result:result, sec:Math.round(S2.time||0), kills:S2.kills|0,
                    lv:S2.level|0, char:S2.char||'?', diff:(S2.diff||'normal'),
                    firstLvSec: (S2._firstLvSec===undefined?null:Math.round(S2._firstLvSec)) });
      if(s.runs.length>50) s.runs=s.runs.slice(-50);
      statsSave(s);
    }catch(e){}
  }
  // 对外可查：控制台 window.__stats() 或在地址后加 ?stats=1
  window.__stats=function(){ var s=statsLoad(); var n=s.runs.length;
    var avgT=n?Math.round(s.runs.reduce(function(a,r){return a+r.sec;},0)/n):0;
    var avgK=n?Math.round(s.runs.reduce(function(a,r){return a+r.kills;},0)/n):0;
    return { pv:s.pv||0, firstRunAt:s.first||null, runs:n, avgSec:avgT, avgKills:avgK,
             winRate:n?+(s.runs.filter(function(r){return r.result==='victory';}).length/n).toFixed(2):0,
             recent:s.runs.slice(-10) };
  };
  if(/[?&]stats=1/.test(location.search)){ setTimeout(function(){ try{ alert(JSON.stringify(window.__stats(),null,1)); }catch(e){} }, 1200); }

  function syncUI(){
    var st = eng.state;
    if(st==='playing') eng.S._logged=false;
    // 首局引导度量：第一次升级发生在第几秒（判断"三选一"是否在前 30 秒被理解）
    if(!eng.S._firstLvSec && (eng.S.level|0)>=2){ eng.S._firstLvSec = eng.S.time||0; }
    if((st==='dead'||st==='settle'||st==='victory') && !eng.S._logged){ eng.S._logged=true; logRun(st); }
    if (st==='menu') show('menu');
    else if (st==='dead'){ $('deadCoins').textContent = eng.S.baseCoins; var _ds=$('deadStats'); if(_ds)_ds.innerHTML=statsHtml(); show('dead'); }
    else if (st==='settle'){ var _h=$('settle').querySelector('h2'); if(_h) _h.textContent='本局结算'; $('settleCoins').textContent = eng.S.coins; var _ss=$('settleStats'); if(_ss)_ss.innerHTML=statsHtml(); renderTalents(); show('settle'); }
    else if (st==='victory'){ var _h2=$('settle').querySelector('h2'); if(_h2) _h2.textContent='通关胜利！'; $('settleCoins').textContent = eng.S.coins; var _s2=$('settleStats'); if(_s2)_s2.innerHTML=statsHtml(); renderTalents(); show('settle'); }
    else if (st==='paused'){ var _ps=$('pauseStats'); if(_ps)_ps.innerHTML=statsHtml(); show('pause'); }
    else if (st==='tut'){ show('tut'); }
    else if (st==='levelup'){ if(lastLevelupState!=='levelup'){ renderCards(); sfxLevel(); } show('levelup'); }
    else show(null);
    // 冲刺/暂停按钮只在真正能操作时才显示：选卡/结算/菜单时藏着，否则会压住卡片（线上截图实见）
    var _dsh=document.getElementById('dashBtn'), _pau=document.getElementById('pauseBtn');
    if(_dsh) _dsh.style.visibility = (st==='playing') ? 'visible' : 'hidden';
    if(_pau) _pau.style.visibility = (st==='playing') ? 'visible' : 'hidden';
    panelBtn.style.display=(st==='playing'||st==='paused'||st==='levelup')?'block':'none';
    if(st!=='playing'&&st!=='paused'&&st!=='levelup') panelBox.style.display='none';
    if(st==='dead' && prevState!=='dead') sfxDie();
    if(st==='victory' && prevState!=='victory') sfxWin();
    lastLevelupState = st; prevState = st;
  }
  var picksNeeded=1, lastRenderLv=-1, adUsed=false;
  function renderCards(){
    if(eng.S.level!==lastRenderLv){ picksNeeded=1; adUsed=false; lastRenderLv=eng.S.level; }
    var box=$('cards'); box.innerHTML=''; var RC={white:'#e6e6e6',green:'#7ad86b',blue:'#5fa8ff',purple:'#b06bff',orange:'#ff9a3c',curse:'#ff3ad0'};
    var tip=document.createElement('div'); tip.style.cssText='width:100%;text-align:center;color:#ffe066;font:bold 13px "FusionPixel","Courier New",monospace;margin:0 0 6px'; tip.textContent='选 '+picksNeeded+' 张'+(picksNeeded===1?'（看广告可多选1）':''); box.appendChild(tip);
    eng.S.pending.forEach(function(u,i){ var b=document.createElement('button'); b.className='card'; var col=u.curse?RC.curse:(RC[u.rarity]||'#e6e6e6'); b.style.borderColor=col; b.style.boxShadow='0 0 0 2px '+col+', 4px 4px 0 #0a0e14'; b.style.color=col; b.textContent=(u.build?'【'+u.build+'】':'')+(u.label||u.id);
      b.onclick=function(){ var idx=eng.S.pending.indexOf(u); if(idx<0) return; eng.applyUpgrade(idx); picksNeeded--; if(picksNeeded<=0){ eng.endLevel(); picksNeeded=1; syncUI(); } else { renderCards(); } }; box.appendChild(b); if(u.id){ var bn=document.createElement('button'); bn.textContent='🚫禁'; bn.style.cssText='align-self:flex-end;margin:-6px 0 2px;background:#1a1414;color:#ff6b6b;border:1px solid #ff6b6b;border-radius:4px;font-size:11px;padding:2px 8px'; bn.onclick=function(ev){ ev.stopPropagation(); eng.banUpgrade(u.id); renderCards(); }; box.appendChild(bn); } });
    var _isWeap = eng.S.pending.some(function(u){ return u.kind==='addslot' || u.kind==='evolve'; });
    if(picksNeeded===1 && !adUsed && eng.S.pending.length>1 && !_isWeap){
      var _adLeft=4-(eng.S.adShown||0);
      var ad=document.createElement('button'); ad.className='card'; ad.style.cssText='border-color:#5fd0ff;color:#5fd0ff;box-shadow:0 0 0 2px #5fd0ff,4px 4px 0 #0a0e14';
      if(_adLeft<=0){ ad.textContent='📺 本局广告已用完 (4/4)'; ad.disabled=true; ad.style.opacity='0.5'; ad.onclick=function(){}; }
      else { ad.textContent='📺 看广告 · 多选1（剩'+_adLeft+'次）';
        ad.onclick=function(){ function grant(){ adUsed=true; picksNeeded=2; eng.S.adShown=(eng.S.adShown||0)+1; renderCards(); } if(window.AdAdapter&&window.AdAdapter.isReal&&window.AdAdapter.isReal()&&window.AdAdapter.showRewarded){ window.AdAdapter.showRewarded('pick2',{onReward:grant,onFail:function(){}}); } else { grant(); } }; }
      box.appendChild(ad);
    }
    if(picksNeeded===1 && !adUsed && eng.S.pending.length>1 && !_isWeap && (eng.S.runCoins||0)>=60){
      var _cb=document.createElement('button'); _cb.className='card'; _cb.style.cssText='border-color:#ffd24a;color:#ffd24a;box-shadow:0 0 0 2px #ffd24a,4px 4px 0 #0a0e14';
      _cb.textContent='💰 花60金币 · 多选1 张（现有'+(eng.S.runCoins||0)+'）';
      _cb.onclick=function(){ eng.S.runCoins=(eng.S.runCoins||0)-60; picksNeeded=2; renderCards(); };
      box.appendChild(_cb);
    }
    if(!_isWeap && eng.S.pending.length>1){ var rb=document.createElement('button'); rb.className='card'; rb.style.cssText='border-color:#b06bff;color:#b06bff;box-shadow:0 0 0 2px #b06bff,4px 4px 0 #0a0e14'; rb.textContent='🎲 重roll 换一批'; rb.onclick=function(){ eng.rerollLevel(); renderCards(); }; box.appendChild(rb); }
  }
  // 角色卡 = 初始武器（点卡即开局，避免「剑客配灵」的自相矛盾）
  window.__startWithChar=function(cid){ unlockAudio(); window.__lastBase=eng.charBase(cid); window.__lastChar=cid;
    eng.startRun(window.__lastBase, localStorage.getItem('xxl_diff')||'normal', cid);
    if(localStorage.getItem('xxl_tut')!=='1'){ eng.S.state='tut'; } syncUI(); };
  var _tutS=$('tutStart'); if(_tutS) _tutS.onclick=function(){ localStorage.setItem('xxl_tut','1'); eng.S.state='playing'; syncUI(); };

  // ——— 人物面板：属性 + 已选词条（点左上 📋 打开）———
  var panelBtn=document.createElement('button');
  panelBtn.id='panelBtn'; panelBtn.textContent='📋';
  panelBtn.style.cssText='position:fixed;top:calc(8px + env(safe-area-inset-top,0px));left:calc(8px + env(safe-area-inset-left,0px));z-index:60;width:34px;height:34px;border-radius:0;border:2px solid #0a0e14;background:#1c2636;color:#ffe066;font-size:16px;cursor:pointer;display:none';
  var panelBox=document.createElement('div');
  panelBox.id='panelBox';
  panelBox.style.cssText='position:fixed;inset:0;z-index:90;background:rgba(8,12,18,0.95);color:#e8eef6;display:none;overflow-y:auto;padding:14px 12px 28px;font:13px/1.55 "FusionPixel","Courier New",monospace';
  document.body.appendChild(panelBtn); document.body.appendChild(panelBox);
  function _pct(v){ return (Math.round((v||0)*1000)/10)+'%'; }
  function _n(v){ return Math.round((v||0)*10)/10; }
  function panelHtml(){
    var S=eng.S, p=S.player||{}, b=p.buff||{};
    var sysDmg=function(extra){ return 1+(b.all||0)+(extra||0); };
    var swordM=sysDmg(b.sword); if(p.cntSword) swordM*=Math.pow(1.30,p.cntSword)/(1+p.cntSword);
    var talM=sysDmg(b.talisman); if(p.cntTal) talM*=Math.pow(1.28,p.cntTal)/(1+p.cntTal);
    var spiM=sysDmg(b.spirit); if(p.cntSpirit) spiM*=Math.pow(1.25,p.cntSpirit)/(1+p.cntSpirit);
    var h='';
    h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="color:#ffe066;font-size:15px">人物面板</b><button id="panelClose" style="border:2px solid #0a0e14;background:#33424f;color:#e8eef6;padding:2px 10px;cursor:pointer">关闭</button></div>';
    // 武器槽
    var slotNames={feijian:'飞剑',jujian:'巨剑',jiangang:'剑罡',jianren:'剑刃',firefu:'火符',waterfu:'水符',windfu:'风符',earthfu:'土符',thunderfu:'雷符',shouling:'兽灵',shuling:'树灵',qiling:'器灵'};
    h+='<div style="margin:6px 0 10px;padding:6px;border:1px solid #33424f"><b style="color:#8affc1">武器槽</b><br>';
    (p.slots||[]).forEach(function(sl,i){ h+='· '+['一','二','三'][i]+'槽：'+sl.base+' → <b>'+(slotNames[sl.evo]||'基础'+sl.base)+'</b><br>'; });
    if(!(p.slots||[]).length) h+='· （未装备）<br>';
    h+='</div>';
    // 基础属性
    h+='<div style="margin:6px 0 10px;padding:6px;border:1px solid #33424f"><b style="color:#8affc1">基础属性</b><br>';
    h+='· 生命 '+Math.ceil(p.hp||0)+' / '+(p.maxHp||0)+'<br>';
    h+='· 攻击力 '+_n(p.atk)+'<br>';
    h+='· 移速 '+_n(p.speed)+'<br>';
    h+='· 每秒回血 '+_n(p.regen)+'<br>';
    h+='· 减伤 '+_pct(p.dmgReduce)+(p.shieldStacks?(' · 护体 '+p.shieldStacks+'/'+(p.shieldCap||3)):'')+'<br>';
    h+='· 暴击率 '+_pct(p.critChance)+' · 暴击伤害 ×'+_n(p.critMult)+'<br>';
    if(p.reflect) h+='· 伤害反弹 '+_pct(p.reflect)+'<br>';
    if(p.leech) h+='· 击杀回血 2%<br>';
    h+='</div>';
    // 分系
    h+='<div style="margin:6px 0 10px;padding:6px;border:1px solid #33424f"><b style="color:#8affc1">分系伤害 / 攻速 / 数量</b><br>';
    var _ns=1+(p.cntSword||0), _nt=1+(p.cntTal||0), _nl=1+(p.cntSpirit||0);
    h+='· 剑：单道 ×'+_n(swordM)+' × '+_ns+' 道 → <b>总量 ×'+_n(swordM*_ns)+'</b> · 攻速 ×'+_n((p.swordSpd||1)*(p.atkSpd||1))+(p.pierce?(' · 穿透 '+p.pierce):'')+'<br>';
    h+='· 符：单道 ×'+_n(talM)+' × '+_nt+' 道 → <b>总量 ×'+_n(talM*_nt)+'</b> · 攻速 ×'+_n((p.talismanSpd||1)*(p.atkSpd||1))+'<br>';
    h+='· 灵：单个 ×'+_n(spiM)+' × '+_nl+' 只 → <b>总量 ×'+_n(spiM*_nl)+'</b> · 攻速 ×'+_n((p.compSpd||1)*(p.atkSpd||1))+'<br>';
    h+='· 通用：伤害 ×'+_n(1+(b.all||0))+' · 攻速 ×'+_n(p.atkSpd||1)+'<br>';
    var _el=[['fire','火'],['water','水'],['wind','风'],['earth','土'],['thunder','雷']].filter(function(e){return (b[e[0]]||0)>0;});
    if(_el.length) h+='· 元素加成：'+_el.map(function(e){return e[1]+' '+_pct(b[e[0]]);}).join(' · ')+'<br>';
    if(b.dot) h+='· 状态(DOT)伤害 '+_pct(b.dot)+'<br>';
    h+='</div>';
    // 已选词条
    var hist=p.history||[], agg={}, order=[];
    hist.forEach(function(x){ if(!agg[x.id]){ agg[x.id]={n:0,label:x.label,rarity:x.rarity}; order.push(x.id);} agg[x.id].n++; });
    var RC={white:'#e6e6e6',green:'#7ad86b',blue:'#5fa8ff',purple:'#b06bff',orange:'#ff9a3c'};
    h+='<div style="margin:6px 0 10px;padding:6px;border:1px solid #33424f"><b style="color:#8affc1">已选词条（'+hist.length+'）</b><br>';
    if(!order.length) h+='· （本局还没选过词条）<br>';
    order.forEach(function(id){ var a=agg[id]; h+='· <span style="color:'+(RC[a.rarity]||'#e8eef6')+'">'+a.label+'</span>'+(a.n>1?(' <b>×'+a.n+'</b>'):'')+'<br>'; });
    h+='</div>';
    return h;
  }
  function openPanel(){ panelBox.innerHTML=panelHtml(); panelBox.style.display='block'; var c=document.getElementById('panelClose'); if(c) c.onclick=function(){ panelBox.style.display='none'; }; }
  panelBtn.onclick=openPanel;

  var _pb=$('pauseBtn'); if(_pb) _pb.onclick=function(){ if(eng.S.state==='playing'){ eng.S.state='paused'; syncUI(); } };
  var _rs=$('resume'); if(_rs) _rs.onclick=function(){ eng.S.state='playing'; syncUI(); };
  var _rt=$('restart'); if(_rt) _rt.onclick=function(){ eng.startRun(window.__lastBase||'剑', localStorage.getItem('xxl_diff')||'normal', window.__lastChar||'swordsman'); syncUI(); };
  var _tm=$('toMenu'); if(_tm) _tm.onclick=function(){ eng.S.state='menu'; syncUI(); };
  var _sf=$('sfxToggle'); if(_sf){ _sf.textContent='音效：'+(muted?'关':'开'); _sf.onclick=function(){ muted=!muted; localStorage.setItem('xxl_mute',muted?'1':'0'); _sf.textContent='音效：'+(muted?'关':'开'); }; }
  var _shk=$('shakeToggle'); if(_shk){ var _so=localStorage.getItem('xxl_shake')!=='0'; _shk.textContent='震动：'+(_so?'开':'关'); _shk.onclick=function(){ var on=localStorage.getItem('xxl_shake')!=='0'; on=!on; localStorage.setItem('xxl_shake',on?'1':'0'); _shk.textContent='震动：'+(on?'开':'关'); }; }
  var _cbT=$('cbToggle'); if(_cbT){ var _cbo=localStorage.getItem('xxl_cb')==='1'; _cbT.textContent='色盲模式：'+(_cbo?'开':'关'); _cbT.onclick=function(){ var on=localStorage.getItem('xxl_cb')==='1'; on=!on; localStorage.setItem('xxl_cb',on?'1':'0'); _cbT.textContent='色盲模式：'+(on?'开':'关'); }; }
  var _db=$('dashBtn'); if(_db) _db.onclick=function(){ eng.dash(); };
  var _diffActive=localStorage.getItem('xxl_diff')||'normal'; var _char='swordsman';
  function paintDiff(){ var a=$('diffNormal'),b=$('diffHard'); if(a&&b){ a.style.opacity=(_diffActive==='normal'?'1':'0.55'); b.style.opacity=(_diffActive==='hard'?'1':'0.55'); } }
  if($('diffNormal')) $('diffNormal').onclick=function(){ _diffActive='normal'; eng.setDiff('normal'); localStorage.setItem('xxl_diff','normal'); paintDiff(); };
  if($('diffHard')) $('diffHard').onclick=function(){ _diffActive='hard'; eng.setDiff('hard'); localStorage.setItem('xxl_diff','hard'); paintDiff(); };
  paintDiff();
  function paintChars(){ var row=$('charRow'); if(!row) return; row.innerHTML='';
    eng.charsList().forEach(function(c){
      var b=document.createElement('button'); b.className='btn sm';
      var base=c.base||'剑', icon=(base==='剑'?'🗡':(base==='符'?'📜':'👻'));
      b.style.cssText='display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;flex:1 1 96px;max-width:120px;padding:8px 6px;font-size:12px;line-height:1.25;'+(c.unlock?'':'opacity:.45');
      b.innerHTML=(c.unlock?'':'🔒')+'<b style="font-size:13px">'+c.name+'</b><span style="color:#8affc1">'+icon+' 初始'+base+'</span>';
      b.title=c.desc; if(!c.unlock) b.disabled=true;
      b.onclick=function(){ if(!c.unlock) return; window.__startWithChar(c.id); };
      row.appendChild(b); }); }
  paintChars();
  if($('achBtn')) $('achBtn').onclick=function(){ var L=eng.achList(); var g=L.filter(function(a){return a.got;}).length; $('achList').innerHTML=L.map(function(a){ return '<div style="margin:3px 0;color:'+(a.got?'#8affc1':'#6b7a88')+'">'+(a.got?'✅':'🔒')+' '+a.name+' — <span style="font-size:11px">'+a.desc+'</span></div>'; }).join('')+'<div style="margin-top:8px;color:#ffe066">已解锁 '+g+'/'+L.length+'</div>'; show('ach'); };
  if($('achClose')) $('achClose').onclick=function(){ show('menu'); };
  if($('start')) $('start').onclick=function(){ unlockAudio(); eng.startRun('剑'); syncUI(); };
  $('revive').onclick=function(){ eng.requestRevive(function(){ /* 广告失败留在 dead */ syncUI(); }); };
  $('giveup').onclick=function(){ if(eng.finishRun) eng.finishRun(); else eng.S.state='settle'; syncUI(); };
  $('double').onclick=function(){ eng.requestDouble(); };
  $('again').onclick=function(){ eng.restart(); syncUI(); };

  // ===== 妖异录图鉴（遭遇即录，未遇唯剪影）=====
  var CODEX=[
    {id:'wolf', name:'妖狼·狰', cat:'小兽·群行', sprite:'assets/spr_wolf.png',
     lore:'《山海经·西山经》：「有兽焉，其状如赤豹，五尾一角，其音如击石，其名曰狰。」出山所见之妖狼，形近狰而群行夜雾，利爪裂石，衔恨而来。',
     attack:'直线冲锋 · 撕咬', feature:'最快近战，成群突进以势压人', flavor:'狼首常朝山口而伏——似在守望某物归来。', cite:'《山海经·西山经》'},
    {id:'tree', name:'木魅·老树精', cat:'草木·守林', sprite:'assets/spr_tree.png',
     lore:'木魅者，古树吸日月之精所化，源出《左传》「魑魅」，《说文》释为「老精物」。干如老叟，枝叶皆兵，盘踞山径而不移。',
     attack:'缓行碾压', feature:'血厚如墙，挡住去路', flavor:'伐木者言，其根下埋着未归樵夫的斧。', cite:'《左传》《说文解字》'},
    {id:'spirit', name:'游魂·魑魅', cat:'山林·无形', sprite:'assets/spr_spirit.png',
     lore:'魑魅者，山林川泽之精，形无定质，聚则为触手游魂，散则成雾。古称「魑魅魍魉」，害人于无形。',
     attack:'高速缠击', feature:'数目最多、移速极快，触之即缠', flavor:'夜半溪畔，常闻其声如婴儿啼。', cite:'《左传·宣公三年》'},
    {id:'archer', name:'精魅·吐珠', cat:'山精·远袭', sprite:'assets/spr_archer.png',
     lore:'精魅者，草木积年所化，无骨而能浮。其吐纳山川灵气凝为一珠，掷之如电，触者神魂俱震。',
     attack:'吐天地精华光球 · 贴身即遁走', feature:'远程消耗，逼人近身缠斗', flavor:'山中人言：见浮光而不知其来，则精魅已在侧。', cite:'《搜神记》·山精木魅'},
    {id:'elite', name:'赤魃·鬼将', cat:'精英·一怒动地', sprite:'assets/spr_elite.png',
     lore:'赤魃者，旱魃之属，赤身尖角、爪如铁钩，绕身有火环旋转不去。所至地裂生烟，草木尽焦。',
     attack:'蓄地裂 · 一击震地 ＋ 近身撕咬', feature:'高血爆发，地裂范围伤害', flavor:'旱魃过境，赤地千里，掘井十丈无水。', cite:'《山海经·大荒北经》（旱魃）'},
    {id:'boss', name:'妖王·赤炎', cat:'大妖·据山口', sprite:'assets/spr_boss.png',
     lore:'赤炎者，火之妖王。或谓得毕方一足之遗火，或谓生于《神异经》火山不尽之木——衔火而啸，所过焦土。今据山口，为万妖之帅。',
     attack:'炎矢 / 召妖 / 震地（三式循环）', feature:'半血入狂，多段压迫', flavor:'传说斩之，山口火种方熄；火种不熄，妖王不死。', cite:'《山海经·西山经》（毕方）·《神异经》（火光兽）'}
  ];
  function bxUnlocked(id){ var b=eng.S.meta&&eng.S.meta.bestiary; return !!(b&&b[id]); }
  function renderCodex(){ var grid=document.getElementById('codexGrid'); if(!grid) return; grid.innerHTML='';
    CODEX.forEach(function(en){ var un=bxUnlocked(en.id); var c=document.createElement('div'); c.className='bx'+(un?'':' locked');
      c.innerHTML='<div class="thumb"><img src="'+en.sprite+'" alt=""></div><div class="nm">'+(un?en.name:'？？？')+'</div><div class="cat">'+(un?en.cat:'未遇之妖')+'</div>';
      c.onclick=function(){ if(un){ showBx(en); } else { c.style.borderColor='#ff4d4d'; setTimeout(function(){ c.style.borderColor='#0a0e14'; },220); } };
      grid.appendChild(c); }); }
  function showBx(en){ var body=document.getElementById('codexDetailBody'); if(!body) return;
    body.innerHTML='<div class="big"><img src="'+en.sprite+'" alt=""></div>'+
      '<h3>'+en.name+' <span style="color:#9fb0c4;font-size:12px">· '+en.cat+'</span></h3>'+
      '<div class="lore">'+en.lore+'</div>'+
      '<div class="kv">⚔ 攻击：'+en.attack+'</div>'+
      '<div class="kv">✦ 特色：'+en.feature+'</div>'+
      '<div class="secret">『'+en.flavor+'』</div>'+
      '<div class="cite">典籍：'+en.cite+'</div>';
    document.getElementById('codex').classList.remove('show'); document.getElementById('codexDetail').classList.add('show'); }
  var _cxBtn=document.getElementById('codexBtn'); if(_cxBtn) _cxBtn.onclick=function(){ renderCodex(); var m=document.getElementById('menu'); if(m) m.classList.remove('show'); document.getElementById('codex').classList.add('show'); };
  var _cxClose=document.getElementById('codexClose'); if(_cxClose) _cxClose.onclick=function(){ document.getElementById('codex').classList.remove('show'); var m=document.getElementById('menu'); if(m) m.classList.add('show'); };
  var _cxDClose=document.getElementById('codexDetailClose'); if(_cxDClose) _cxDClose.onclick=function(){ document.getElementById('codexDetail').classList.remove('show'); renderCodex(); document.getElementById('codex').classList.add('show'); };

  /* 贴图主体框缓存：按 alpha 内容（而非画布）绘制，避免"图内留白多 ⇒ 游戏里看着偏小"。
     这样攻击帧不必被硬放大去凑尺寸（放大=糊），三态尺寸天然一致。 */
  var _cbox = {};
  function contentBox(img){
    if(!img || !img.complete || !img.naturalWidth) return null;
    var key = img.src;
    if(_cbox[key]) return _cbox[key];
    try{
      var c=document.createElement('canvas'); c.width=img.naturalWidth; c.height=img.naturalHeight;
      var g=c.getContext('2d'); g.drawImage(img,0,0);
      var d=g.getImageData(0,0,c.width,c.height).data, x0=c.width,y0=c.height,x1=-1,y1=-1;
      for(var y=0;y<c.height;y++) for(var x=0;x<c.width;x++){
        if(d[(y*c.width+x)*4+3] > 40){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
      }
      var box = (x1<0) ? null : {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
      _cbox[key]=box; return box;
    }catch(e){ _cbox[key]=null; return null; }
  }

  function drawSpr(img,cx,cy,h,color,r,byW){
    if(img && img.complete && img.naturalWidth){
      var box=contentBox(img);
      if(box && box.h>0 && box.h<img.naturalHeight){
        // 按主体绘制：默认按高度（h=目标主体高）；byW=true 时按宽度（h 当作目标主体宽）。
        // 攻击帧（横向扑/拉长）必须按宽度对齐——否则按高度放大会把"扑咬"放大成"变大一号"。
        var k=(byW? h/box.w : h/box.h), W=img.naturalWidth*k, H=img.naturalHeight*k;
        var ox=(box.x+box.w/2)*k - img.naturalWidth*k/2, oy=(box.y+box.h/2)*k - img.naturalHeight*k/2;
        ctx.drawImage(img, cx-W/2+ox, cy-H/2+oy, W, H);
      } else {
        var w=h*img.naturalWidth/img.naturalHeight; ctx.drawImage(img,cx-w/2,cy-h/2,w,h);
      }
    }
    else { ctx.fillStyle=color; ctx.beginPath(); ctx.arc(cx,cy,r||10,0,7); ctx.fill(); }
  }
  function drawEnemyStatus(e){
    var t=performance.now()/300, r=(e.r||14);
    if(e.freeze>0){ ctx.save(); ctx.globalAlpha=0.5; ctx.fillStyle='#bfeaff'; ctx.beginPath(); ctx.arc(e.x,e.y,r+3,0,7); ctx.fill(); ctx.strokeStyle='#eaffff'; ctx.lineWidth=1.5; for(var a=0;a<6;a++){ var an=a*Math.PI/3+t*0.4; ctx.beginPath(); ctx.moveTo(e.x,e.y); ctx.lineTo(e.x+Math.cos(an)*(r+5),e.y+Math.sin(an)*(r+5)); ctx.stroke(); } ctx.restore(); }
    if(e.slow>0 && !(e.freeze>0)){ ctx.save(); ctx.globalAlpha=0.16; ctx.fillStyle='#bfe9ff'; ctx.beginPath(); ctx.arc(e.x,e.y,r+2,0,7); ctx.fill(); ctx.globalAlpha=0.92; ctx.fillStyle='#eaffff'; for(var _si=0;_si<4;_si++){ var _sa2=t*0.6+_si*Math.PI/2, _sx2=e.x+Math.cos(_sa2)*(r+3), _sy2=e.y+Math.sin(_sa2)*(r+3); ctx.beginPath(); ctx.moveTo(_sx2,_sy2-3); ctx.lineTo(_sx2+2.4,_sy2); ctx.lineTo(_sx2,_sy2+3); ctx.lineTo(_sx2-2.4,_sy2); ctx.closePath(); ctx.fill(); } ctx.restore(); }
    if(e.burn>0){ var bs=e.burnStk||1; ctx.save(); ctx.globalAlpha=0.55; ctx.strokeStyle='#ff7a3c'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(e.x,e.y,r+2,0,7); ctx.stroke(); for(var i=0;i<bs;i++){ var fx=e.x+Math.cos(i*1.3)*r*0.7, fy=e.y+r-((t*22+i*7)%16); ctx.globalAlpha=0.8; ctx.fillStyle='#ff9a4d'; ctx.beginPath(); ctx.arc(fx,fy,2.2,0,7); ctx.fill(); } ctx.restore(); }
    if(e.poison>0){ var ps=e.poisonStk||1; ctx.save(); for(var j=0;j<ps;j++){ var px=e.x+Math.sin(j*1.7+t)*r*0.8, py=e.y-r*0.6-Math.abs(Math.sin(t+j))*10; ctx.globalAlpha=0.75; ctx.fillStyle='#8aff9a'; ctx.beginPath(); ctx.arc(px,py,1.8,0,7); ctx.fill(); } ctx.globalAlpha=0.5; ctx.strokeStyle='#5fd06a'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(e.x,e.y,r+1,0,7); ctx.stroke(); ctx.restore(); }
    if(e.bleed>0){ var bl=e.bleedStk||1; ctx.save(); for(var k2=0;k2<bl;k2++){ var bx=e.x-r*0.6+k2*3, by=e.y+r*0.3+((t*30+k2*5)%14); ctx.globalAlpha=0.8; ctx.fillStyle='#e23b3b'; ctx.beginPath(); ctx.arc(bx,by,1.8,0,7); ctx.fill(); } ctx.restore(); }
    if(e.stun>0){ ctx.save(); ctx.fillStyle='#ffe066'; for(var s=0;s<3;s++){ var sa=t*1.2+s*2.1; ctx.beginPath(); ctx.arc(e.x+Math.cos(sa)*(r+6),e.y-r-6+Math.sin(sa)*3,2,0,7); ctx.fill(); } ctx.restore(); }
  }
  function render(){
    var S=eng.S, C=CONFIG.colors;
    // —— NaN 兜底：任何一个脏字段都会让 createRadialGradient/translate 抛错 → 整帧挂 → 游戏看似冻死
    (function(){ var _fix=function(o,fx,df){ if(!o) return; if(o.x1!==undefined||o.x2!==undefined) return;   // 线段型雷不补点状字段
        if(o[fx]===undefined || !isFinite(o[fx])) o[fx]=df; };
      ['beams','projectiles','eproj','zones','orbs','enemies','dmgs'].forEach(function(k){
        var A=S[k]; if(!A||!A.length) return;
        for(var i=0;i<A.length;i++){ var o=A[i]; if(!o) continue;
          _fix(o,'x',0); _fix(o,'y',0); _fix(o,'r',12); _fix(o,'life',0.2);
          if(o.maxLife!==undefined && (!isFinite(o.maxLife)||o.maxLife<=0)) o.maxLife=Math.max(0.01,o.life);
        } }); })();
    ctx.fillStyle=C.bg; ctx.fillRect(0,0,CONFIG.W,CONFIG.H);
    var _bgImg=((S.stage||1)>=2 && IMG.bg2.complete && IMG.bg2.naturalWidth)?IMG.bg2:IMG.bg;
    if(_bgImg.complete && _bgImg.naturalWidth){
      var _sm=ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled=false;
      if(_bgImg===IMG.bg && IMG.bg390.complete && IMG.bg390.naturalWidth){ ctx.globalAlpha=0.85; ctx.drawImage(IMG.bg390,0,0,CONFIG.W,CONFIG.H); }
      else { var iw=_bgImg.naturalWidth, ih=_bgImg.naturalHeight; var sc=Math.ceil(Math.max(CONFIG.W/iw,CONFIG.H/ih)); var dw=iw*sc, dh=ih*sc;
        ctx.globalAlpha=((S.stage||1)>=2?0.96:0.85); ctx.drawImage(_bgImg,Math.floor((CONFIG.W-dw)/2),Math.floor((CONFIG.H-dh)/2),dw,dh); }
      ctx.imageSmoothingEnabled=_sm; ctx.globalAlpha=1;
    }
    // —— 地面装饰层（石头/草丛/枯树/石板）：固定种子的散点，让场景不再是空毯子 ——
    if(!window.__DECOR){ var _sd=987654321, _rnd=function(){ _sd=(_sd*1103515245+12345)&0x7fffffff; return _sd/0x7fffffff; };
      // 簇状分布：先选区中心，再在中心周围撒 2-5 个同族物件；中心避开发育区(玩家出生与 Boss 圈)
      var _d=[], _CL=[['decor_grass',3,6],['decor_grass',2,5],['decor_rock',2,4],['decor_slab',1,3],['decor_deadtree',1,2],['decor_grass',3,6],['decor_slab',2,4],['decor_rock',2,3],['decor_grass',4,7],['decor_slab',1,2]];
      var _SHAPE=['blob','line','arc'];
      for(var _ci=0;_ci<_CL.length;_ci++){
        var _k=_CL[_ci][0], _n=_CL[_ci][1]+Math.floor(_rnd()*(_CL[_ci][2]-_CL[_ci][1]+1));
        var _cx=16+_rnd()*(CONFIG.W-32), _cy=108+_rnd()*(CONFIG.H-210);
        var _rr=13+_rnd()*34, _base=(_k==='decor_deadtree'?0.80:0.42)+_rnd()*0.55;
        var _rot0=(_rnd()-0.5)*0.7, _shape=_SHAPE[Math.floor(_rnd()*3)], _lineA=_rnd()*3.1416;
        if(Math.abs(_cx-CONFIG.W/2)<52 && Math.abs(_cy-CONFIG.H*0.62)<70){ _cx=(_cx<CONFIG.W/2)?_cx-60:_cx+60; }
        for(var _nj=0;_nj<_n;_nj++){
          var _px,_py;
          if(_shape==='line'){ var _t=(_nj/(_n-1||1))-0.5; _px=_cx+Math.cos(_lineA)*_rr*1.9*_t; _py=_cy+Math.sin(_lineA)*_rr*1.9*_t*0.72; }
          else if(_shape==='arc'){ var _aa=_lineA+(_nj/(_n-1||1))*1.9; _px=_cx+Math.cos(_aa)*_rr; _py=_cy+Math.sin(_aa)*_rr*0.72; }
          else { var _ang=_rnd()*6.283, _rad=_rr*(0.2+0.8*_rnd()); _px=_cx+Math.cos(_ang)*_rad; _py=_cy+Math.sin(_ang)*_rad*0.72; }
          _d.push({ k:_k, x:_px, y:_py, s:_base*(0.72+_rnd()*0.62), a:_rot0+(_rnd()-0.5)*0.55, al:0.36+_rnd()*0.34 }); } }
      _d.sort(function(a,b){ return a.y-b.y; });   // 按 y 排序，远者先画，避免成簇互相压边
      window.__DECOR=_d; }
    (function(){ var _sm2=ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled=false;
      for(var _i=0;_i<window.__DECOR.length;_i++){ var _o=window.__DECOR[_i], _im=IMG[_o.k];
        if(!_im || !_im.complete || !_im.naturalWidth) continue;
        var _hh=30*_o.s, _ww=_hh*_im.naturalWidth/_im.naturalHeight;
        ctx.save(); ctx.globalAlpha=_o.al; ctx.translate(_o.x,_o.y); ctx.rotate(_o.a);
        ctx.drawImage(_im,-_ww/2,-_hh/2,_ww,_hh); ctx.restore(); }
      ctx.imageSmoothingEnabled=_sm2; })();
    if((S.stage||1)>=2){
      var _rg=ctx.createRadialGradient(CONFIG.W/2,CONFIG.H*0.72,20,CONFIG.W/2,CONFIG.H*0.72,CONFIG.H*0.6);
      _rg.addColorStop(0,'rgba(255,110,30,0.11)'); _rg.addColorStop(1,'rgba(255,110,30,0)');
      ctx.fillStyle=_rg; ctx.fillRect(0,0,CONFIG.W,CONFIG.H);
      ctx.save(); ctx.globalCompositeOperation='lighter'; var _t=performance.now()/1000;
      for(var _i=0;_i<20;_i++){ var _ex=((_i*97+_t*22)%CONFIG.W), _ey=CONFIG.H-(((_t*55+_i*67)%CONFIG.H)); ctx.globalAlpha=0.22+0.33*Math.abs(Math.sin(_t*2+_i)); ctx.fillStyle=(_i%3?'#ff7a1e':'#ffd24a'); ctx.fillRect(_ex,_ey,2,2); }
      ctx.globalAlpha=1; ctx.restore();
    }
    if(S.boss && S.boss.hp>0){ var bw=CONFIG.W-40, bx=20, by=88; var hpr=Math.max(0,S.boss.hp)/S.boss.maxHp;
      ctx.fillStyle='#000'; ctx.fillRect(bx-2,by-2,bw+4,16); ctx.fillStyle='#3a0e0e'; ctx.fillRect(bx,by,bw,12); ctx.fillStyle='#ff4d4d'; ctx.fillRect(bx,by,bw*hpr,12); ctx.strokeStyle='#ffe066'; ctx.lineWidth=2; ctx.strokeRect(bx,by,bw,12);
      ctx.fillStyle='#ffe066'; ctx.font='bold 12px "FusionPixel","Courier New",monospace'; ctx.textAlign='center'; ctx.fillText((S.boss.name||'妖王')+'  '+Math.ceil(Math.max(0,S.boss.hp))+'/'+S.boss.maxHp, CONFIG.W/2, by-4); ctx.textAlign='left'; }
    if(S.bossIntro>0){ ctx.globalAlpha=Math.min(1,S.bossIntro); ctx.fillStyle='#ffe066'; ctx.font='bold 22px "FusionPixel","Courier New",monospace'; ctx.textAlign='center'; ctx.fillText('⚠ 妖王现身',CONFIG.W/2,CONFIG.H*0.38); ctx.textAlign='left'; ctx.globalAlpha=1;    }
    ctx.save(); var _sk=(localStorage.getItem('xxl_shake')==='0')?0:(S.shake||0); if(_sk>0.2) ctx.translate((Math.random()*2-1)*_sk,(Math.random()*2-1)*_sk);
    var _patk=(S.player&&S.player.atk)||10; var _sca=1+Math.min(0.6,Math.max(0,(_patk-10)/60)*0.6);
    S.projectiles.forEach(function(pr){ var ang=Math.atan2(pr.ty-pr.y,pr.tx-pr.x); ctx.save(); ctx.translate(pr.x,pr.y); ctx.rotate(ang);
      var _M=(pr.kind==='greatsword')?IMG.jujian:IMG.sword;
      if(pr.kind==='talisman'){ ctx.save(); ctx.scale(_sca,_sca); ctx.fillStyle='#ffe08a'; ctx.fillRect(-6,-8,12,16); ctx.strokeStyle='#b5322a'; ctx.lineWidth=1.5; ctx.strokeRect(-6,-8,12,16); ctx.strokeStyle='#d23b2a'; ctx.beginPath(); ctx.moveTo(0,-6); ctx.lineTo(0,6); ctx.moveTo(-4,0); ctx.lineTo(4,0); ctx.stroke(); ctx.restore(); }
      else if(pr.kind==='sword' && IMG.sword.complete && IMG.sword.naturalWidth){ var sh=20*_sca; var sw=sh*IMG.sword.naturalWidth/IMG.sword.naturalHeight; ctx.save(); ctx.rotate(SWORD_SPR_ROT); ctx.shadowColor='#bfe9ff'; ctx.shadowBlur=4*_sca; ctx.drawImage(IMG.sword,-sw/2,-sh/2,sw,sh); ctx.shadowBlur=0; ctx.restore(); }
      else if(pr.kind==='greatsword'){ var _gL=46*_sca,_gW=14*_sca; ctx.shadowColor='#e8f3ff'; ctx.shadowBlur=9; ctx.fillStyle='#e6eefa'; ctx.beginPath(); ctx.moveTo(-_gL*0.5,-_gW/2); ctx.lineTo(_gL*0.62,-_gW*0.16); ctx.lineTo(_gL*0.8,0); ctx.lineTo(_gL*0.62,_gW*0.16); ctx.lineTo(-_gL*0.5,_gW/2); ctx.closePath(); ctx.fill(); ctx.shadowBlur=0; ctx.fillStyle='#9fb6cf'; ctx.fillRect(-_gL*0.58,-_gW*0.72,_gW*0.5,_gW*1.44); ctx.strokeStyle='#6f849c'; ctx.lineWidth=1; ctx.strokeRect(-_gL*0.58,-_gW*0.72,_gW*0.5,_gW*1.44); }
      else if(pr.kind==='wind'){ ctx.fillStyle='#bff0ff'; ctx.shadowColor='#7fe0ff'; ctx.shadowBlur=6; var L=11*_sca; for(var _f=0;_f<3;_f++){ var _o=-4+_f*4; ctx.beginPath(); ctx.moveTo(-L,_o); ctx.lineTo(L*0.6,_o); ctx.strokeStyle='#bff0ff'; ctx.lineWidth=2; ctx.stroke(); } ctx.beginPath(); ctx.moveTo(L*0.6,-5); ctx.lineTo(L+5,0); ctx.lineTo(L*0.6,5); ctx.closePath(); ctx.fill(); ctx.shadowBlur=0; }
      else { var L=(pr.kind==='greatsword'?22:15)*_sca, Th=(pr.kind==='greatsword'?6:3); ctx.fillStyle='#cfe0f0';
        ctx.fillRect(-L,-Th/2,L+6,Th); ctx.beginPath(); ctx.moveTo(L-3,-Th); ctx.lineTo(L+7,0); ctx.lineTo(L-3,Th); ctx.closePath(); ctx.fill(); }
      ctx.restore(); });
    (S.eproj||[]).forEach(function(pr){ var _orb=(IMG.vfx_spirit&&IMG.vfx_spirit.complete&&IMG.vfx_spirit.naturalWidth)?IMG.vfx_spirit:IMG.fx_orb; if(_orb.complete && _orb.naturalWidth){ var _os=(_orb===IMG.vfx_spirit)?26:12; ctx.save(); ctx.globalCompositeOperation=(_orb===IMG.vfx_spirit)?'lighter':'source-over'; ctx.translate(pr.x,pr.y); ctx.rotate(performance.now()/220); ctx.drawImage(_orb,-_os/2,-_os/2,_os,_os); ctx.restore(); } else { ctx.fillStyle='#59f0c8'; ctx.beginPath(); ctx.arc(pr.x,pr.y,2.4,0,7); ctx.fill(); } });
    (S.orbs||[]).forEach(function(o){ if(o.kind==='coin'){ ctx.fillStyle='#ffd24a'; ctx.beginPath(); ctx.arc(o.x,o.y,4,0,7); ctx.fill(); ctx.strokeStyle='#8a6a1a'; ctx.lineWidth=1; ctx.stroke(); return; } if(o.kind==='heart'){ ctx.fillStyle='#ff5a6a'; ctx.beginPath(); ctx.moveTo(o.x,o.y+4); ctx.bezierCurveTo(o.x-6,o.y-2,o.x-2,o.y-7,o.x,o.y-3); ctx.bezierCurveTo(o.x+2,o.y-7,o.x+6,o.y-2,o.x,o.y+4); ctx.fill(); return; } ctx.fillStyle='#8affc1'; ctx.beginPath(); ctx.moveTo(o.x,o.y-5); ctx.lineTo(o.x+5,o.y); ctx.lineTo(o.x,o.y+5); ctx.lineTo(o.x-5,o.y); ctx.closePath(); ctx.fill(); ctx.strokeStyle='#0a0e14'; ctx.lineWidth=1; ctx.stroke(); });
    (S.zones||[]).forEach(function(z){ if(z.kind==='fire'){ ctx.save(); ctx.globalAlpha=0.24; ctx.fillStyle='#ff5a1e'; ctx.beginPath(); ctx.arc(z.x,z.y,z.r,0,7); ctx.fill(); ctx.globalAlpha=0.85; for(var _fz=0;_fz<7;_fz++){ var _fa=_fz/7*Math.PI*2+performance.now()/600, _fr=z.r*(0.55+0.4*Math.abs(Math.sin(performance.now()/300+_fz))); var _fx=z.x+Math.cos(_fa)*_fr, _fy=z.y+Math.sin(_fa)*_fr; ctx.fillStyle=_fz%2?'#ffd24a':'#ff7a1e'; ctx.beginPath(); ctx.moveTo(_fx-3,_fy+3); ctx.lineTo(_fx,_fy-6-2*Math.sin(performance.now()/180+_fz)); ctx.lineTo(_fx+3,_fy+3); ctx.closePath(); ctx.fill(); } ctx.globalAlpha=0.7; ctx.fillStyle='#ffe08a'; for(var _em=0;_em<5;_em++){ var _ex=z.x+Math.sin(performance.now()/400+_em*2)*z.r*0.6, _ey=z.y-((performance.now()/8+_em*20)%(z.r*1.2)); ctx.beginPath(); ctx.arc(_ex,_ey,1.6,0,7); ctx.fill(); } ctx.restore(); } else { ctx.globalAlpha=0.30; ctx.fillStyle=(z.kind==='water'?'#5fd0ff':'#ffcf5a'); ctx.beginPath(); ctx.arc(z.x,z.y,z.r,0,7); ctx.fill(); ctx.globalAlpha=1; } });
    (S.beams||[]).forEach(function(b){
      // 剑/冲刺/命中/击退：走独立分支并直接 return，避免掉进下面用代码画圈的旧兜底
      if(b.kind==='slash'||b.kind==='dash'||b.kind==='hit'||b.kind==='knock'){
        var _kt=(b.kind==='slash')?'swordburst':((b.kind==='dash')?'slash':'impact');
        var _kti=IMG['vfx_'+_kt];
        var _kml=(b.maxLife||((b.kind==='slash')?0.16:b.life)||0.16), _kP=1-Math.max(0,b.life)/_kml;
        if(_kti && _kti.complete && _kti.naturalWidth){
          var _kK=(b.kind==='slash')?2.30:((b.kind==='dash')?2.10:1.75);
          var _ksc=b.r*_kK*(0.60+0.55*_kP);
          var _ksd=((b.x*0.013+b.y*0.029)%1)*6.283;
          ctx.save(); var _sm4=ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled=false;
          ctx.globalCompositeOperation='lighter';
          ctx.globalAlpha=Math.max(0,Math.min(1,(1-_kP)*(0.80+0.20*Math.min(1,_kP*6))));
          ctx.translate(b.x,b.y); ctx.rotate(_ksd+_kP*((b.kind==='slash')?0.75:0.20)); ctx.scale(1,0.88);
          ctx.drawImage(_kti,-_ksc/2,-_ksc/2,_ksc,_ksc);
          ctx.imageSmoothingEnabled=_sm4; ctx.restore();
        }
        return;
      }
      ctx.globalAlpha=Math.max(0,Math.min(1,b.life*4)); if(b.kind==='thunder'){ ctx.strokeStyle='#dff4ff'; ctx.shadowColor='#7fd0ff'; ctx.shadowBlur=6; ctx.lineWidth=2; ctx.beginPath(); var _dx=b.x2-b.x1,_dy=b.y2-b.y1,_len=Math.hypot(_dx,_dy)||1,_nx=-_dy/_len,_ny=_dx/_len,_seg=6; ctx.moveTo(b.x1,b.y1); for(var _s=1;_s<_seg;_s++){ var _p=_s/_seg, _jx=b.x1+_dx*_p+_nx*((_s%2?1:-1)*6), _jy=b.y1+_dy*_p+_ny*((_s%2?1:-1)*6); ctx.lineTo(_jx,_jy); } ctx.lineTo(b.x2,b.y2); ctx.stroke(); ctx.shadowBlur=0; } else if(b.kind==='sector'){ ctx.save(); ctx.globalAlpha=Math.min(0.5,b.life*3); ctx.fillStyle='#dfeaff'; ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.arc(b.x,b.y,b.r,b.ang-b.half,b.ang+b.half); ctx.closePath(); ctx.fill(); ctx.globalAlpha=Math.max(0,Math.min(1,b.life*5)); ctx.strokeStyle='#f2f7ff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,b.ang-b.half,b.ang+b.half); ctx.stroke(); if(IMG.sword.complete&&IMG.sword.naturalWidth){ var sx=b.x+Math.cos(b.ang)*b.r*0.6, sy=b.y+Math.sin(b.ang)*b.r*0.6; ctx.translate(sx,sy); ctx.rotate(b.ang+SWORD_SPR_ROT); var _sh=28,_sw=_sh*IMG.sword.naturalWidth/IMG.sword.naturalHeight; ctx.drawImage(IMG.sword,-_sw/2,-_sh/2,_sw,_sh); } ctx.restore(); } else if(b.kind==='beastclaw'){ ctx.save(); ctx.globalAlpha=Math.max(0,Math.min(1,b.life*7)); ctx.strokeStyle='#ff8a3c'; ctx.lineWidth=2.5; for(var _c3=0;_c3<3;_c3++){ var _ca=b.ang0!==undefined?b.ang0:_c3*2.1; ctx.beginPath(); ctx.arc(b.x,b.y,b.r+_c3*3,_ca,_ca+0.9); ctx.stroke(); } ctx.restore(); } else if(b.kind==='slam'){ var _t=1-Math.max(0,b.life)/0.5; ctx.save();
        if(IMG.fx_crack.complete&&IMG.fx_crack.naturalWidth){ var _cs=b.r*2*(0.72+0.28*_t); ctx.globalAlpha=Math.max(0,0.9*(1-_t*0.6)); ctx.drawImage(IMG.fx_crack,b.x-_cs/2,b.y-_cs/2,_cs,_cs); }
        ctx.globalAlpha=Math.min(0.85,1.4*(1-_t)); ctx.strokeStyle='#ffd08a'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(b.x,b.y,b.r*(0.9+0.1*_t),0,Math.PI*2); ctx.stroke();
        ctx.globalAlpha=Math.max(0,(1-_t))*0.9; ctx.strokeStyle='#c9a15a'; ctx.lineWidth=2;
        for(var _pc=0;_pc<10;_pc++){ var _pa=_pc/10*Math.PI*2+0.2, _pr0=b.r*(0.35+0.65*_t), _pr1=b.r*(0.55+0.45*_t);
          ctx.beginPath(); ctx.moveTo(b.x+Math.cos(_pa)*_pr0,b.y+Math.sin(_pa)*_pr0*0.62); ctx.lineTo(b.x+Math.cos(_pa)*_pr1,b.y+Math.sin(_pa)*_pr1*0.62); ctx.stroke(); }
        ctx.restore(); } else if(b.kind==='earth'){ ctx.strokeStyle='#a9852f'; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,7); ctx.stroke(); ctx.strokeStyle='#6f5a1f'; ctx.lineWidth=2; for(var _e=0;_e<10;_e++){ var _ea=_e/10*Math.PI*2, _r0=b.r*0.82, _r1=b.r*1.02; ctx.beginPath(); ctx.moveTo(b.x+Math.cos(_ea)*_r0,b.y+Math.sin(_ea)*_r0); ctx.lineTo(b.x+Math.cos(_ea)*_r1,b.y+Math.sin(_ea)*_r1); ctx.stroke(); } } else if(b.kind==='water' && !(IMG.vfx_water&&IMG.vfx_water.complete)){ ctx.save(); ctx.globalAlpha=Math.max(0,Math.min(0.45,b.life*2)); ctx.fillStyle='#5fd0ff'; ctx.beginPath(); ctx.arc(b.x,b.y,b.r*0.9,0,7); ctx.fill(); ctx.globalAlpha=Math.max(0,Math.min(1,b.life*4)); ctx.strokeStyle='#eaffff'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(b.x,b.y,b.r*0.55,0,7); ctx.stroke(); ctx.strokeStyle='#5fd0ff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,7); ctx.stroke(); ctx.fillStyle='#eaffff'; for(var _w=0;_w<6;_w++){ var _wa=_w/6*Math.PI*2; ctx.beginPath(); ctx.arc(b.x+Math.cos(_wa)*b.r*0.95,b.y+Math.sin(_wa)*b.r*0.95,2,0,7); ctx.fill(); } ctx.restore(); } else if(b.kind==='ice' && !(IMG.vfx_ice&&IMG.vfx_ice.complete)){ ctx.save(); if(b.x1!==undefined){ for(var _ic=0;_ic<6;_ic++){ var _it=_ic/6, _ipx=b.x1+(b.x-b.x1)*_it, _ipy=b.y1+(b.y-b.y1)*_it; ctx.globalAlpha=0.9; ctx.fillStyle='#dff4ff'; ctx.beginPath(); ctx.moveTo(_ipx,_ipy-4); ctx.lineTo(_ipx+3,_ipy); ctx.lineTo(_ipx,_ipy+4); ctx.lineTo(_ipx-3,_ipy); ctx.closePath(); ctx.fill(); } } var _iR=b.r*(0.45+0.55*(1-Math.max(0,b.life)/0.45)); ctx.globalAlpha=0.85; ctx.strokeStyle='#bfeaff'; ctx.lineWidth=2; ctx.beginPath(); for(var _ih=0;_ih<6;_ih++){ var _iha=_ih/6*Math.PI*2, _ihx=b.x+Math.cos(_iha)*_iR, _ihy=b.y+Math.sin(_iha)*_iR; _ih?ctx.lineTo(_ihx,_ihy):ctx.moveTo(_ihx,_ihy); } ctx.closePath(); ctx.stroke(); ctx.fillStyle='#eaffff'; for(var _ic2=0;_ic2<6;_ic2++){ var _ica=_ic2/6*Math.PI*2; ctx.globalAlpha=0.9; ctx.beginPath(); ctx.arc(b.x+Math.cos(_ica)*b.r*0.7,b.y+Math.sin(_ica)*b.r*0.7,2.2,0,7); ctx.fill(); } ctx.restore(); } else if(b.kind==='hit' && !(IMG.vfx_impact&&IMG.vfx_impact.complete)){ ctx.save(); ctx.globalAlpha=Math.max(0,Math.min(1,b.life*8)); ctx.strokeStyle='#fff2b0'; ctx.lineWidth=1.5; for(var _hx2=0;_hx2<4;_hx2++){ var _ha2=_hx2/4*Math.PI*2+0.4; ctx.beginPath(); ctx.moveTo(b.x+Math.cos(_ha2)*2,b.y+Math.sin(_ha2)*2); ctx.lineTo(b.x+Math.cos(_ha2)*(b.r+3),b.y+Math.sin(_ha2)*(b.r+3)); ctx.stroke(); } ctx.restore(); } else if(b.kind==='knock'){ /* 击退爆闪在敌人之上层绘制(见后) */ } else if(b.kind==='slash'||b.kind==='dash'||b.kind==='hit'||b.kind==='knock'){
        var _kt=(b.kind==='slash')?'swordburst':((b.kind==='dash')?'slash':'impact');
        var _kti=IMG['vfx_'+_kt];
        if(_kti && _kti.complete && _kti.naturalWidth){
          var _kml=(b.maxLife||(b.kind==='slash'?0.16:b.life)), _kP=1-Math.max(0,b.life)/_kml;
          var _ksc=b.r*((_kt==='swordburst')?2.15:(_kt==='impact'?1.5:2.0))*(0.62+0.55*_kP);
          var _ksd=((b.x*0.013+b.y*0.029)%1)*6.283;
          ctx.save(); var _sm3=ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled=false;
          ctx.globalCompositeOperation='lighter';
          ctx.globalAlpha=Math.max(0,Math.min(1,(1-_kP)*(0.75+0.25*Math.min(1,_kP*5))));
          ctx.translate(b.x,b.y); ctx.rotate(_ksd+_kP*(_kt==='swordburst'?0.7:0.25)); ctx.scale(1,0.86);
          ctx.drawImage(_kti,-_ksc/2,-_ksc/2,_ksc,_ksc);
          ctx.imageSmoothingEnabled=_sm3; ctx.restore();
        } else { ctx.strokeStyle=(b.kind==='slash'?'#e8eef6':'#ffe066'); ctx.lineWidth=3; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,7); ctx.stroke(); }
      } else if(['ice','water','earth','thunder'].indexOf(b.kind)<0){ ctx.strokeStyle=(b.kind==='slash'?'#e8eef6':(b.kind==='dash'?'#5fd0ff':'#ffe066')); ctx.lineWidth=3; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,7); ctx.stroke(); } ctx.globalAlpha=1; });
    S.enemies.forEach(function(e){
      var _ek=(e.type==='boss')?'boss':((e.type==='tree')?'tree':((e.type==='archer')?'archer':((e.type==='elite')?'elite':((e.type==='spirit')?null:'wolf'))));
      var img=(_ek && e.atkT>0 && IMG[_ek+'_atk'].complete && IMG[_ek+'_atk'].naturalWidth)?IMG[_ek+'_atk']:((_ek && e.hitT>0 && IMG[_ek+'_hit'].complete && IMG[_ek+'_hit'].naturalWidth)?IMG[_ek+'_hit']:(e.type==='boss')?IMG.boss:((e.type==='tree')?IMG.tree:((e.type==='archer')?IMG.archer:((e.type==='elite')?IMG.elite:((e.type==='spirit')?IMG.spirit:IMG.wolf)))));
      var hs=(e.r||14)*((e.type==='boss')?3.0:((e.type==='elite')?2.7:2.4));
      var _dx=eng.S.player.x-e.x, _dy=eng.S.player.y-e.y, _d=Math.hypot(_dx,_dy)||1, _a=Math.atan2(_dy,_dx);
      // 统一落地投影：让所有怪从暗背景里「站住」，不再漂浮
      { var _shw=(e.type==='boss')?1.30:((e.type==='elite')?1.00:0.88), _sha=(e.type==='boss')?0.30:0.24;
        ctx.save(); ctx.globalAlpha=_sha; ctx.fillStyle='#000'; ctx.beginPath();
        ctx.ellipse(e.x, e.y+e.r*0.92, e.r*_shw, e.r*0.30, 0, 0, 7); ctx.fill(); ctx.restore(); }
      if(e.type==='boss'){ ctx.save(); ctx.globalAlpha=0.13+0.05*Math.sin(performance.now()/190); ctx.fillStyle='#3a0a08'; ctx.beginPath(); ctx.arc(e.x,e.y,e.r*1.45,0,7); ctx.fill(); ctx.globalAlpha=0.22; ctx.strokeStyle='#6e1b17'; ctx.lineWidth=2; ctx.setLineDash([10,8]); ctx.beginPath(); ctx.arc(e.x,e.y,e.r*1.45,0,7); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
      if(e.type==='elite' && (e.slamCd||0)<0.75){ var _ke=1-((e.slamCd||0)/0.75); var _ck=(IMG.vfx_crack&&IMG.vfx_crack.complete&&IMG.vfx_crack.naturalWidth)?IMG.vfx_crack:IMG.fx_crack; if(_ck.complete&&_ck.naturalWidth){ var _cs=((e.slamR||112)*2*0.92)*(0.62+0.38*_ke);  ctx.save(); ctx.globalAlpha=(0.35+0.5*_ke)*(0.8+0.2*Math.sin(performance.now()/90)); ctx.translate(e.x,e.y+e.r*0.75);  ctx.drawImage(IMG.fx_crack,-_cs/2,-_cs/2,_cs,_cs); ctx.restore(); } else { ctx.save(); ctx.globalAlpha=0.18+0.25*_ke; ctx.fillStyle='#2a1a10';  ctx.beginPath(); ctx.ellipse(e.x,e.y+e.r*0.7,(e.r*1.6)*(0.5+0.5*_ke),(e.r*0.7)*(0.5+0.5*_ke),0,0,7); ctx.fill(); ctx.restore(); } }
      if(e.type==='boss' && (e.skillCd||0)<0.7){ var _pc2=(e.skillN||0)%3, _cl2=_pc2===0?'#ff5a5a':(_pc2===1?'#ffe066':'#7fd0ff'), _kb2=1-((e.skillCd||0)/0.7); if(IMG.fx_ring.complete&&IMG.fx_ring.naturalWidth){ var _bs2=(e.r*1.7+_kb2*46)*2; ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=0.5+0.4*_kb2; ctx.drawImage(IMG.fx_ring,e.x-_bs2/2,e.y-_bs2/2,_bs2,_bs2); ctx.globalAlpha=0.35*_kb2; ctx.fillStyle=_cl2; ctx.beginPath(); ctx.arc(e.x,e.y,e.r*(1.2+_kb2*0.6),0,7); ctx.fill(); ctx.restore(); } }
      if(e.type==='archer'){ var _chg=Math.max(0,1-((e.shootCd||0)/0.55)); if(_chg>0){ var _ox=e.x+Math.cos(_a)*e.r*1.5, _oy=e.y+Math.sin(_a)*e.r*1.5, _ors=4+_chg*7; ctx.save(); ctx.globalAlpha=0.35+0.55*_chg; if(IMG.fx_orb.complete&&IMG.fx_orb.naturalWidth){ ctx.shadowColor='#59f0c8'; ctx.shadowBlur=12*_chg; ctx.drawImage(IMG.fx_orb,_ox-_ors/2,_oy-_ors/2,_ors,_ors); } else { ctx.fillStyle='#59f0c8'; ctx.beginPath(); ctx.arc(_ox,_oy,_ors*0.4,0,7); ctx.fill(); } ctx.restore(); } }
      var _atk=((e.type==='wolf'||e.type==='tree'||e.type==='spirit') && _d < e.r+14+22), _lx=0,_ly=0;
      if(_atk){ var _lun=Math.max(0,Math.sin(performance.now()/120))*6; _lx=_dx/_d*_lun; _ly=_dy/_d*_lun; }
      var _mv=(Math.abs(e.x-(e._px===undefined?e.x:e._px))+Math.abs(e.y-(e._py===undefined?e.y:e._py)))>0.35; e._px=e.x; e._py=e.y;
      var _bob=_mv?Math.sin(performance.now()/105+e.x)*2.0:Math.sin(performance.now()/260+e.x)*0.7;
      if(e.freeze>0){ ctx.save(); ctx.globalAlpha=0.25; ctx.fillStyle='#bfeaff'; ctx.beginPath(); ctx.arc(e.x,e.y,e.r+3,0,7); ctx.fill(); ctx.restore(); }
      var _isAtk = !!(_ek && img===IMG[_ek+'_atk']);
      drawSpr(img, e.x+_lx, e.y+_ly+_bob, _isAtk? hs*1.35 : hs, C.enemy, e.r, _isAtk);
      if(e.hitT>0 && !(img===IMG[(_ek||'')+'_hit'])){ ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=Math.min(0.45,e.hitT/0.12*0.45); ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(e.x+_lx,e.y+_ly+_bob,e.r*1.15,0,7); ctx.fill(); ctx.restore(); }
      if(false){ ctx.save(); ctx.beginPath(); ctx.arc(e.x+_lx,e.y+_ly+_bob-e.r*0.2,2.4,0,7); ctx.fill(); ctx.restore(); }
      if(e.type==='boss' && e.phase===2){ ctx.save(); ctx.globalAlpha=0.5+0.2*Math.sin(performance.now()/90); ctx.strokeStyle='#ff3a3a'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(e.x,e.y,e.r*1.5,0,7); ctx.stroke(); ctx.restore(); }
      if(_atk){ /* 攻击意图由攻击贴图体现，去掉生硬弧线 */ }
      drawEnemyStatus(e);
    });
    ctx.save(); ctx.globalCompositeOperation='lighter';
    (S.zones||[]).forEach(function(z){ if(z.kind==='fire'){ var _fz=(IMG.vfx_firezone&&IMG.vfx_firezone.complete&&IMG.vfx_firezone.naturalWidth)?IMG.vfx_firezone:(IMG.fx_fire.complete?IMG.fx_fire:null);
      var _fzc=(IMG.vfx_fire&&IMG.vfx_fire.complete&&IMG.vfx_fire.naturalWidth)?IMG.vfx_fire:_fz;
      if(_fzc){ // 不用硬圆形裁剪（会看出一个火球边）：改成多簇小火舌按距离淡出，边缘自然散开
        ctx.save(); ctx.imageSmoothingEnabled=false; ctx.globalCompositeOperation='lighter';
        var _tt2=performance.now()/700, _n2=7;
        for(var _fi=0;_fi<_n2;_fi++){
          var _fa=_tt2*(0.35+0.10*_fi)+_fi*0.897, _fr=z.r*(0.15+0.62*((_fi*0.37)%1));
          var _fx=z.x+Math.cos(_fa)*_fr*0.85, _fy=z.y+Math.sin(_fa)*_fr*0.60;
          var _edge=Math.hypot(_fx-z.x,(_fy-z.y)/0.72)/Math.max(1,z.r);
          if(_edge>1.05) continue;
          var _fsc=z.r*(0.55+0.22*Math.sin(_tt2*2.1+_fi*2.3));
          ctx.globalAlpha=(0.30+0.16*Math.sin(_tt2*3.1+_fi*1.7))*(1-0.55*_edge);
          ctx.drawImage(_fzc,_fx-_fsc/2,_fy-_fsc*0.42,_fsc,_fsc);
        }
        ctx.restore(); } } });
    (S.beams||[]).forEach(function(b){
      // —— 元素命中特效：统一「贴图管形态、代码管运动」——
      (function(){
        var _t=IMG['vfx_'+b.kind];
        if(!_t || !_t.complete || !_t.naturalWidth) return;
        // 线段型雷（只有 x1/y1/x2/y2，无 x/y/r）不能用点状贴图 → 直接跳过，避免 NaN 进 createRadialGradient
        if(!isFinite(b.x)||!isFinite(b.y)||!isFinite(b.r)||b.r<=0) return;
        var _ml=(isFinite(b.maxLife)&&b.maxLife>0)?b.maxLife:0.45;
        var _P=isFinite(b.life)?Math.max(0,Math.min(1,1-Math.max(0,b.life)/_ml)):0.5;   // 0→1 生命周期
        var _floor=(b.kind==='earth'||b.kind==='water');                 // 地面型：压扁 + 不旋太狠
        var _sc=b.r*(b.kind==='earth'?3.4:2.9)*(0.55+0.70*_P);
        var _sd=((b.x*0.017+b.y*0.031)%1)*6.283;
        ctx.save();
        var _smv=ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled=false;
        ctx.globalCompositeOperation='lighter';
        var _a=(1-_P)*(0.62+0.38*Math.min(1,_P*5)); ctx.globalAlpha=Math.max(0,Math.min(1,_a));
        ctx.translate(b.x,b.y); ctx.rotate(_sd+_P*(_floor?0.35:1.1)); ctx.scale(1,_floor?0.70:0.88);
        ctx.drawImage(_t,-_sc/2,-_sc/2,_sc,_sc);
        // 命中点实心闪光（water 是空心环，靠这层给"打到了"的反馈）
        ctx.rotate(-(_sd+_P*(_floor?0.35:1.1)));
        var _cr=b.r*(0.85-0.35*_P); if(!isFinite(_cr)||_cr<=0) _cr=Math.max(4,(isFinite(b.r)?b.r:16)*0.6);
        var _cg=ctx.createRadialGradient(0,0,0,0,0,Math.max(1,_cr));
        _cg.addColorStop(0,'rgba(255,255,255,'+(0.85*(1-_P)).toFixed(3)+')');
        _cg.addColorStop(0.55,'rgba(255,255,255,'+(0.28*(1-_P)).toFixed(3)+')');
        _cg.addColorStop(1,'rgba(255,255,255,0)');
        ctx.fillStyle=_cg; ctx.beginPath(); ctx.arc(0,0,Math.max(1,_cr),0,7); ctx.fill();
        ctx.imageSmoothingEnabled=_smv;
        ctx.restore();
      })();
      if(b.kind==='earth' && !(IMG.vfx_earth&&IMG.vfx_earth.complete) && IMG.fx_earth.complete && IMG.fx_earth.naturalWidth){ var _es=b.r*2.4; ctx.save(); ctx.beginPath(); ctx.arc(b.x,b.y,b.r*1.05,0,7); ctx.clip(); ctx.globalAlpha=Math.max(0,Math.min(0.9,b.life*2.5)); ctx.drawImage(IMG.fx_earth, b.x-_es/2, b.y-_es/2, _es, _es); ctx.restore(); }
      if(b.kind==='thunder' && !(IMG.vfx_thunder&&IMG.vfx_thunder.complete) && b.x2!==undefined && IMG.fx_lightning.complete && IMG.fx_lightning.naturalWidth){ var _ls=54; ctx.globalAlpha=Math.max(0,Math.min(0.95,b.life*4)); ctx.save(); ctx.translate(b.x2,b.y2); ctx.drawImage(IMG.fx_lightning,-_ls/2,-_ls/2,_ls,_ls); ctx.restore(); }
      if(b.kind==='death'){ ctx.globalAlpha=Math.max(0,b.life/0.3); ctx.fillStyle='#ffb066'; ctx.beginPath(); ctx.arc(b.x,b.y,b.r*(1+(0.3-b.life)*3),0,7); ctx.fill(); }
    });
    (S.projectiles||[]).forEach(function(pr){ if(pr.kind==='wind' && (IMG.vfx_wind&&IMG.vfx_wind.complete)){ var _ws=60; ctx.save(); ctx.imageSmoothingEnabled=false; ctx.globalCompositeOperation='lighter'; ctx.translate(pr.x,pr.y); ctx.rotate(Math.atan2(pr.ty-pr.y,pr.tx-pr.x)); ctx.globalAlpha=1.0; ctx.drawImage(IMG.vfx_wind,-_ws/2,-_ws/2,_ws,_ws); ctx.restore(); } else if(pr.kind==='wind' && IMG.fx_wind.complete && IMG.fx_wind.naturalWidth){ var _ws=42; ctx.globalAlpha=0.95; ctx.save(); ctx.translate(pr.x,pr.y); ctx.rotate(Math.atan2(pr.ty-pr.y,pr.tx-pr.x)); ctx.drawImage(IMG.fx_wind,-_ws/2,-_ws/2,_ws,_ws); ctx.restore(); } });
    ctx.globalAlpha=1; ctx.restore();
    (S.projectiles||[]).forEach(function(pr){ if(pr.kind==='talisman' && (IMG.vfx_talisman&&IMG.vfx_talisman.complete)){ var _ts=38; ctx.save(); ctx.imageSmoothingEnabled=false; ctx.translate(pr.x,pr.y); ctx.rotate(Math.atan2(pr.ty-pr.y,pr.tx-pr.x)+0.35*Math.sin(performance.now()/120)); ctx.globalAlpha=0.98; ctx.drawImage(IMG.vfx_talisman,-_ts/2,-_ts/2,_ts,_ts); ctx.restore(); } else if(pr.kind==='talisman' && IMG.fx_talisman.complete && IMG.fx_talisman.naturalWidth){ var _ts=32; ctx.save(); ctx.translate(pr.x,pr.y); ctx.rotate(Math.atan2(pr.ty-pr.y,pr.tx-pr.x)); ctx.globalAlpha=0.96; ctx.drawImage(IMG.fx_talisman,-_ts/2,-_ts/2,_ts,_ts); ctx.restore(); } });
    (S.dmgs||[]).forEach(function(d){ var _a=Math.max(0,Math.min(1,d.life*1.6)); ctx.save(); ctx.globalAlpha=_a; ctx.textAlign='center'; ctx.font=(d.crit?'bold 15px':'bold 12px')+' "FusionPixel","Courier New",monospace'; ctx.fillStyle='#000'; ctx.fillText(d.v,d.x+1,d.y+1); ctx.fillStyle=d.crit?((localStorage.getItem('xxl_cb')==='1')?'#7fd0ff':'#ffd24a'):'#ffffff'; ctx.fillText(d.v,d.x,d.y); ctx.restore(); });
    (S.beams||[]).forEach(function(b){ if(b.kind==='knock'){ ctx.save(); ctx.globalAlpha=Math.max(0,Math.min(1,b.life*6)); ctx.strokeStyle='#ffffff'; ctx.shadowColor='#ffffff'; ctx.shadowBlur=4; ctx.lineWidth=2.5; ctx.beginPath(); for(var _kk=0;_kk<7;_kk++){ var _ka=_kk/7*Math.PI*2; ctx.moveTo(b.x,b.y); ctx.lineTo(b.x+Math.cos(_ka)*b.r,b.y+Math.sin(_ka)*b.r); } ctx.stroke(); ctx.shadowBlur=0; ctx.restore(); } });
    // 协战灵仆：按类型差异化(基础灵小/兽灵大橙环/树灵绿/器灵紫) + 友方地环(与小怪区分)
    (S.companions||[]).forEach(function(c){
      var isPet=(c.type==='pet'), isBeast=(c.type==='beast');
      var im=(c.type==='tree')?IMG.shuling:((c.type==='artifact')?IMG.qiling:IMG.beast);
      var baseH=42*((S.player&&S.player.compSize)||1);
      var scale=isPet?0.72:(isBeast?1.24:1.0);
      var ring=isPet?'#5fd0ff':(isBeast?'#ff8a3c':(c.type==='tree'?'#8affc1':'#b06bff'));
      if(c.type==='tree'){ var _tp=0.14+0.05*Math.sin((S.time||0)*4); ctx.save(); ctx.globalAlpha=_tp; ctx.fillStyle='#7CFC00'; ctx.beginPath(); ctx.arc(c.x,c.y,82,0,7); ctx.fill(); ctx.globalAlpha=0.6; ctx.strokeStyle='#8affc1'; ctx.setLineDash([6,6]); ctx.lineWidth=2; ctx.beginPath(); ctx.arc(c.x,c.y,82,0,7); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
      ctx.save(); ctx.globalAlpha=0.55; ctx.strokeStyle=ring; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(c.x,c.y+baseH*0.42,baseH*0.34,baseH*0.16,0,0,7); ctx.stroke(); ctx.restore();
      if(isBeast){ ctx.save(); ctx.globalAlpha=0.30; ctx.fillStyle='#ff8a3c'; ctx.beginPath(); ctx.arc(c.x,c.y,baseH*0.58,0,7); ctx.fill(); ctx.restore(); }
      drawSpr(im,c.x,c.y,baseH*scale,ring,10);
      if(isBeast){ ctx.strokeStyle='#ffe066'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(c.x,c.y,baseH*0.5,0,7); ctx.stroke(); }
      ctx.fillStyle=ring; ctx.beginPath(); ctx.arc(c.x,c.y-baseH*0.58,3,0,7); ctx.fill(); });
    // 玩家落地投影（与敌人一致，去掉"贴纸感"）
    if(S.player){ var _pr=(S.player.r||13); ctx.save(); ctx.globalAlpha=0.28; ctx.fillStyle='#000';
      ctx.beginPath(); ctx.ellipse(S.player.x, S.player.y+_pr*0.95, _pr*0.92, _pr*0.32, 0, 0, 7); ctx.fill(); ctx.restore();
      // 道途色带：剑客玉青 / 符师朱红 / 灵媒苔绿 —— 小尺寸下靠颜色区分职业
      var _cc=({swordsman:'#7FD8C4',fushi:'#E0563C',lingmei:'#8AFFC1'})[eng.S.char]||'#7FD8C4';
      ctx.save(); ctx.globalAlpha=0.40; ctx.strokeStyle=_cc; ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(S.player.x, S.player.y+_pr*0.85, _pr*1.20, 0.18*Math.PI, 0.82*Math.PI); ctx.stroke(); ctx.restore(); }
    if(S.player){ var _pk=playerImgSet(); var _IA=IMG[_pk+'_atk']||IMG.player_atk, _IH=IMG[_pk+'_hit']||IMG.player_hit, _ID=IMG.player_dash; var _pimg=(S.player.atkAnim>0 && _IA && _IA.complete && _IA.naturalWidth)?_IA:((S.player.dashT>0 && _ID.complete && _ID.naturalWidth)?_ID:((S.player.flashT>0 && _IH && _IH.complete && _IH.naturalWidth)?_IH:(IMG[_pk]||IMG.player)));
      drawSpr(_pimg,S.player.x,S.player.y,41,C.player,S.player.r);
      if(S.player.invuln>0){ ctx.save(); ctx.globalAlpha=0.45+0.25*Math.sin(performance.now()/40); ctx.strokeStyle='#bfe9ff'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(S.player.x,S.player.y,23,0,7); ctx.stroke(); ctx.restore(); }
      if(stick){ ctx.save(); ctx.globalAlpha=0.35; ctx.strokeStyle='#bfe9ff'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(stick.ox,stick.oy,46,0,7); ctx.stroke(); var _qdx=stick.x-stick.ox,_qdy=stick.y-stick.oy,_qm=Math.hypot(_qdx,_qdy)||1,_qcl=Math.min(46,_qm); ctx.fillStyle='#dff4ff'; ctx.beginPath(); ctx.arc(stick.ox+_qdx/_qm*_qcl,stick.oy+_qdy/_qm*_qcl,16,0,7); ctx.fill(); ctx.restore(); }
      if(S.player.atkAnim>0){ var _aa2=S.player.atkAng||0, _pr2=Math.max(0,Math.min(1,S.player.atkAnim/0.18)); ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=0.85*_pr2; ctx.strokeStyle='#eaf4ff'; ctx.lineWidth=3.5; ctx.beginPath(); ctx.arc(S.player.x,S.player.y,26+8*(1-_pr2),_aa2-0.9+1.5*(1-_pr2),_aa2+0.9+1.5*(1-_pr2)); ctx.stroke(); ctx.globalAlpha=0.5*_pr2; ctx.strokeStyle='#9fd8ff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(S.player.x,S.player.y,18,_aa2-0.7+1.5*(1-_pr2),_aa2+0.7+1.5*(1-_pr2)); ctx.stroke(); ctx.restore(); } if(S.player.flashT>0){ ctx.save(); ctx.globalAlpha=Math.min(0.6,S.player.flashT*4); ctx.fillStyle='#ff5a5a'; ctx.beginPath(); ctx.arc(S.player.x,S.player.y,S.player.r+6,0,7); ctx.fill(); ctx.restore(); }
      var _jg=(S.player.slots||[]).filter(function(s){return s.evo==='jiangang';}).length;
      if(_jg>0){ var _tt=performance.now()/1000, _nn=3+Math.min(3,_jg), _rr=82; for(var _i3=0;_i3<_nn;_i3++){ var _aa=_tt*2.2+_i3*Math.PI*2/_nn, _sx=S.player.x+Math.cos(_aa)*_rr, _sy=S.player.y+Math.sin(_aa)*_rr; if(IMG.sword.complete&&IMG.sword.naturalWidth){ ctx.save(); ctx.translate(_sx,_sy); ctx.rotate(_aa+Math.PI/2); var _hh=22,_ww=_hh*IMG.sword.naturalWidth/IMG.sword.naturalHeight; ctx.drawImage(IMG.sword,-_ww/2,-_hh/2,_ww,_hh); ctx.restore(); } else { ctx.fillStyle='#dfeaff'; ctx.beginPath(); ctx.arc(_sx,_sy,4,0,7); ctx.fill(); } } }
      var _stk=S.player.shieldStacks||0; if(_stk>0){ ctx.save(); for(var _k2=0;_k2<_stk;_k2++){ ctx.globalAlpha=0.30; ctx.strokeStyle='#bfe9ff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(S.player.x,S.player.y,20+_k2*3,0,7); ctx.stroke(); } ctx.restore(); } if(S.player.shieldFlash>0){ ctx.save(); ctx.globalAlpha=Math.min(0.85,S.player.shieldFlash*2.5); ctx.strokeStyle='#eaffff'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(S.player.x,S.player.y,24+(0.35-S.player.shieldFlash)*140,0,7); ctx.stroke(); ctx.restore(); } }
    if((S.stage||1)>=2){ ctx.save();
      var _gL=ctx.createLinearGradient(0,0,64,0); _gL.addColorStop(0,'rgba(6,5,5,0.88)'); _gL.addColorStop(1,'rgba(6,5,5,0)');
      ctx.fillStyle=_gL; ctx.fillRect(0,0,64,CONFIG.H);
      var _gR=ctx.createLinearGradient(CONFIG.W,0,CONFIG.W-64,0); _gR.addColorStop(0,'rgba(6,5,5,0.88)'); _gR.addColorStop(1,'rgba(6,5,5,0)');
      ctx.fillStyle=_gR; ctx.fillRect(CONFIG.W-64,0,64,CONFIG.H);
      ctx.fillStyle='#140c0a'; ctx.beginPath(); ctx.moveTo(0,CONFIG.H);
      for(var _fx2=0;_fx2<=CONFIG.W;_fx2+=26){ ctx.lineTo(_fx2, CONFIG.H-16-((_fx2*7)%14)); }
      ctx.lineTo(CONFIG.W,CONFIG.H); ctx.closePath(); ctx.fill();
      ctx.restore(); }
    ctx.restore();
    if (S.player){
      ctx.font='bold 12px "FusionPixel","Courier New",monospace'; ctx.textBaseline='alphabetic';
      function ptxt(s,x,y,col){ ctx.fillStyle='#000'; ctx.fillText(s,x+1,y+1); ctx.fillStyle=col||'#ffe066'; ctx.fillText(s,x,y); }
      ptxt('HP '+Math.max(0,Math.round(S.player.hp))+'/'+S.player.maxHp,8,18);
      ptxt('境界 '+S.level+'  斩 '+S.kills+'  刻 '+Math.floor(S.time),8,34,'#bfe9ff');
      var segs=20, sw=10, gap=1, x0=8, y0=40, lit=Math.round(segs*Math.max(0,S.player.hp)/S.player.maxHp);
      for(var si=0;si<segs;si++){ ctx.fillStyle = si<lit ? '#8affc1' : '#3a2b22'; ctx.fillRect(x0+si*(sw+gap), y0, sw, 9); ctx.strokeStyle='#0a0e14'; ctx.lineWidth=1; ctx.strokeRect(x0+si*(sw+gap), y0, sw, 9); }
      var need=(eng.expNeed?eng.expNeed():1)||1; var ew=200, ex=8, ey=56;
      ctx.fillStyle='#2a2018'; ctx.fillRect(ex,ey,ew,7);
      ctx.fillStyle='#ffe066'; ctx.fillRect(ex,ey,ew*Math.min(1,S.exp/need),7);
      ctx.strokeStyle='#0a0e14'; ctx.lineWidth=1; ctx.strokeRect(ex,ey,ew,7);
      ptxt('EXP '+Math.floor(S.exp)+'/'+need, 8, ey+19, '#ffe066');
      ptxt('💰 '+(S.runCoins||0), CONFIG.W-64, ey+19, '#ffd24a');
    }
    if(S.player){ var _hr=(S.player.hp/S.player.maxHp); if(_hr<0.3){ ctx.save(); ctx.globalAlpha=(0.14+0.12*Math.sin(performance.now()/180))*(1-_hr/0.3); ctx.fillStyle=(localStorage.getItem('xxl_cb')==='1')?'#ff3ad0':'#ff2a2a'; var _vb=14; ctx.fillRect(0,0,CONFIG.W,_vb); ctx.fillRect(0,CONFIG.H-_vb,CONFIG.W,_vb); ctx.fillRect(0,0,_vb,CONFIG.H); ctx.fillRect(CONFIG.W-_vb,0,_vb,CONFIG.H); ctx.restore(); } }
    if(S.achToast && S.achToast.life>0){ S.achToast.life-=0.016; ctx.save(); ctx.globalAlpha=Math.min(1,S.achToast.life); ctx.fillStyle='#ffe066'; ctx.font='bold 15px "FusionPixel","Courier New",monospace'; ctx.textAlign='center'; ctx.fillText('🏆 成就解锁：'+S.achToast.n, CONFIG.W/2, 120); ctx.textAlign='left'; ctx.restore(); }
  }
  var last=performance.now();
  // 切后台必须有明确行为：停 BGM、暂停音频上下文、叫停主循环；回来时重置时间基准并解锁音频。
  // 否则：后台期间 rAF 被浏览器暂停 → 回来 dt 巨大（已 clamp 0.05）但仍会瞬间结算；且 BGM 定时器会在后台继续跑。
  var _hidden=false;
  document.addEventListener('visibilitychange', function(){
    _hidden=!!document.hidden;
    if(_hidden){
      stopBGM();
      try{ if(AC && AC.state==='running') AC.suspend(); }catch(e){}
    } else {
      last=performance.now();
      try{ var _a=ac(); if(_a && _a.state==='suspended') _a.resume(); }catch(e){}
      if(!muted) startBGM();
    }
  });
  var _prevBossIntro=0,_lastKills=0,_lastHit=0,_lastCoins=0,_lastHp=0,_prevDash=0,_lastSwing=0;
  function frame(now){ var dt=Math.min(0.05,(now-last)/1000); last=now; if(_hidden){ requestAnimationFrame(frame); return; } if(eng.S&&eng.S.hitstop>0){ eng.S.hitstop-=dt; render(); syncUI(); requestAnimationFrame(frame); return; } eng.tick(dt,input()); render(); syncUI();
    var S=eng.S; if((S.bossIntro||0)>0 && _prevBossIntro<=0) sfxBoss(); _prevBossIntro=S.bossIntro||0;
    if(S.kills>_lastKills){ if(now-_lastHit>80){ sfxHit(); _lastHit=now; } _lastKills=S.kills; }
    // 金币 / 受击 / 冲刺 / 挥砍 —— 用状态增量触发，避免在引擎里塞表现层
    if(S.coins>_lastCoins){ if(now-_lastHit>60) sfxCoin(); _lastCoins=S.coins; }
    var _hpNow=(S.player&&S.player.hp)||0;
    if(_lastHp>0 && _hpNow<_lastHp-0.5){ if(now-_lastHit>90) sfxHurt(); }
    _lastHp=_hpNow;
    var _dashNow=(S.player&&S.player.dashT>0)?1:0;
    if(_dashNow && !_prevDash) sfxDash();
    _prevDash=_dashNow;
    if(S.player && S.player.atkAnim>0 && now-_lastSwing>110){ sfxSwing(); _lastSwing=now; }
    requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
  // 长按不弹系统菜单（移动端 500ms 长按会选中/弹菜单，打断操作）
  document.addEventListener('contextmenu', function(e){ e.preventDefault(); }, {passive:false});
  // ===== 真机诊断（?diag=1）=====
  // 目的：把"只有真机能验证的三条"（音频解锁 / 安全区 / 切后台）压成一串可粘贴文本，
  //      你只需在手机上打开一次、点一下「开始」，然后把这一串发我。
  var DIAG = { t0: Date.now(), firstGestureMs: null, vis: 0 };
  (function initDiagHooks(){
    function mark(){ if (DIAG.firstGestureMs === null) DIAG.firstGestureMs = Date.now() - DIAG.t0; }
    ['pointerdown','touchstart','click','keydown'].forEach(function(ev){
      document.addEventListener(ev, mark, { passive: true });
    });
    document.addEventListener('visibilitychange', function(){ DIAG.vis++; });
  })();

  window.__diag = function(){
    var o = {};
    try { o.ua = navigator.userAgent; } catch(e){}
    try { o.viewport = innerWidth + 'x' + innerHeight; o.dpr = devicePixelRatio; o.screen = screen.width + 'x' + screen.height; } catch(e){}
    try {
      var p = document.createElement('div');
      p.style.cssText = 'position:absolute;left:-9999px;top:0;' +
        'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
      document.body.appendChild(p);
      var cs = getComputedStyle(p);
      o.safeArea = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].join('/');
      p.parentNode.removeChild(p);
    } catch(e){}
    try { o.audioState = AC ? AC.state : 'no-ctx'; } catch(e){}
    try { o.firstGestureMs = DIAG.firstGestureMs; } catch(e){}
    try { o.visibilityChanges = DIAG.vis; } catch(e){}
    try { var m = JSON.parse(localStorage.getItem('xxl_meta') || 'null'); o.saveVer = m && m.v; } catch(e){}
    try { o.state = eng.state; o.time = +(eng.S.time||0).toFixed(1); } catch(e){}
    try { var s = window.__stats && window.__stats(); if (s) o.runs = s.runs; } catch(e){}
    return o;
  };

  function buildDiagPanel(){
    var box = document.createElement('div');
    box.id = 'diagBox';
    box.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9998;max-height:52vh;overflow:auto;' +
      'background:rgba(8,12,18,.94);color:#bfe9ff;font:11px/1.5 ui-monospace,Menlo,monospace;padding:10px 12px;' +
      'border-top:2px solid #2a3546;white-space:pre-wrap;word-break:break-all';
    var bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:8px;margin-bottom:6px';
    var bCopy = document.createElement('button'), bHide = document.createElement('button');
    bCopy.textContent = '复制诊断 / Copy'; bHide.textContent = '收起 / Hide';
    [bCopy, bHide].forEach(function(b){ b.style.cssText = 'flex:1;padding:6px;border:2px solid #0a0e14;background:#1b2733;color:#cfe0f0;font:11px ui-monospace,monospace'; });
    var pre = document.createElement('div');
    function render(){
      var d = window.__diag();
      pre.textContent = 'DIAG v1\n' + Object.keys(d).map(function(k){ return k + ' = ' + (typeof d[k] === 'object' ? JSON.stringify(d[k]) : d[k]); }).join('\n');
    }
    bCopy.onclick = function(){
      var txt = pre.textContent;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
        else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); }
        bCopy.textContent = '已复制 ✓';
      } catch(e){ bCopy.textContent = '复制失败，手动选字'; }
      setTimeout(function(){ bCopy.textContent = '复制诊断 / Copy'; }, 1600);
    };
    bHide.onclick = function(){ box.remove(); };
    bar.appendChild(bCopy); bar.appendChild(bHide);
    box.appendChild(bar); box.appendChild(pre);
    document.body.appendChild(box);
    render();
    setInterval(render, 1000);
  }
  if (/[?&]diag=1/.test(location.search)) setTimeout(buildDiagPanel, 600);
  window.__eng=eng; window.__st=function(){return eng.state;};
})();
