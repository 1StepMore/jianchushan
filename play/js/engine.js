/* engine.js — 仙侠Roguelike 竖屏切片·核心状态机（多妖兽/4构筑/召灵/Boss）
 * 复用 AdAdapter(激励复活/双倍)+HermesStorage(meta)。无DOM，可headless测。
 */
(function (root) {
  var UPGRADES = [
    {id:'sw_dmg',   build:'剑', rarity:'white',  label:'剑气伤害 +4',              apply:function(p){ p.atk+=4; }},
    {id:'sw_fire',  build:'剑', rarity:'green',  label:'剑系·出剑更快 +18%（仅剑）', apply:function(p){ p.swordSpd=(p.swordSpd||1)*1.18; }},
    {id:'sw_multi', build:'剑', rarity:'purple', label:'多一道剑气 +1',            apply:function(p){ p.atkCount=Math.min(6,(p.atkCount||1)+1); }},
    {id:'au_hp',    build:'体', rarity:'white',  label:'生命 +20',                 apply:function(p){ p.maxHp+=20; p.hp+=20; }},
    {id:'au_dr',    build:'体', rarity:'green',  label:'减伤 +8%',                 apply:function(p){ p.dmgReduce=Math.min(0.6,(p.dmgReduce||0)+0.08); }},
    {id:'au_regen', build:'体', rarity:'green',  label:'每秒回血 +1',               apply:function(p){ p.regen=(p.regen||0)+1; }},
    {id:'mo_speed', build:'身法', rarity:'blue', label:'移速 +12%',                apply:function(p){ p.speed*=1.12; }},
    {id:'mo_small', build:'身法', rarity:'blue', label:'身形缩小（更难被命中）',     apply:function(p){ p.r=Math.max(8,p.r-2); }},
    {id:'mo_fire',  build:'身法', rarity:'blue', label:'全·攻速 +12%（剑符灵通用）', apply:function(p){ p.atkSpd=(p.atkSpd||1)*1.12; }},
    {id:'su_summon',build:'灵', rarity:'purple', label:'召唤灵兽 +1 只',            apply:function(p){}},
    {id:'or_homing',build:'剑', rarity:'orange', unique:true, label:'传说·剑气追魂（普攻自动索敌）', apply:function(p){ p.homing=true; }},
    {id:'or_reflect',build:'体',rarity:'orange', unique:true, label:'传说·以彼之道（受伤反弹35%）', apply:function(p){ p.reflect=(p.reflect||0)+0.35; }}
  ];
  // 升级出现权重（平衡：多一道剑气+50% 边际过高→权重1最稀有；伤害/攻击向常规）
  var UPW={sw_dmg:5, sw_fire:3, sw_multi:1, au_hp:4, au_dr:4, au_regen:3, mo_speed:4, mo_small:3, mo_fire:4, su_summon:4, or_homing:1, or_reflect:1};
  function enemyStats(type, base) {
    if (type==='tree')   return { r:17, hp: base*1.6, dmg:15, speed:26 };
    if (type==='spirit') return { r:11, hp: base*0.7, dmg:10, speed:84 };
    if (type==='boss')   return { r:40, hp: base*14,  dmg:32, speed:24 };
    if (type==='archer') return { r:12, hp: base*0.8, dmg:7,  speed:42 };
    if (type==='elite')  return { r:22, hp: base*3.2, dmg:20, speed:30 };
    return { r:14, hp: base, dmg:12, speed:52 }; // wolf
  }
  function createEngine(cfg, store) {
    var S = { state:'menu', player:null, enemies:[], projectiles:[], companions:[], eproj:[], orbs:[], taken:{}, lastElite:0,
      time:0, kills:0, exp:0, level:1, pending:[], spawnAcc:0, fireAcc:0, coins:0, baseCoins:0,
      reviveUsed:false, doubled:false, bossSpawned:false,
      meta:{ totalExp:0, level:0, pts:0, talents:{hp:0,atk:0} } };
    try { var raw = store.storage.getItem('xxl_meta'); if (raw) S.meta = JSON.parse(raw); } catch(e){}
    function resetPlayer() {
      var maxHp = (cfg.MAXHP0||100) + (S.meta.talents.hp||0)*20;
      var atk = 10 + (S.meta.talents.atk||0)*3;
      S.player = { x:cfg.W/2, y:cfg.H*0.72, r:14, hp:maxHp, maxHp:maxHp, atk:atk, speed:cfg.PSPEED, fireCd:cfg.FIRE_CD, atkCount:1, dmgReduce:0, regen:0, homing:false, reflect:0, atkSpd:1, swordSpd:1 };
      S.enemies=[]; S.projectiles=[]; S.companions=[]; S.eproj=[]; S.orbs=[]; S.taken={}; S.lastElite=0; S.time=0; S.kills=0; S.exp=0; S.level=1;
      S.pending=[]; S.spawnAcc=0; S.fireAcc=0; S.coins=0; S.baseCoins=0; S.reviveUsed=false; S.doubled=false; S.bossSpawned=false;
    }
    function startRun(){ resetPlayer(); S.state='playing'; }
    function expNeed(){ return 18 + S.level*14; }
    function edgePos(){ var s=Math.floor(Math.random()*4),x,y;
      if(s===0){x=Math.random()*cfg.W;y=-24;} else if(s===1){x=cfg.W+24;y=Math.random()*cfg.H;}
      else if(s===2){x=Math.random()*cfg.W;y=cfg.H+24;} else {x=-24;y=Math.random()*cfg.H;} return {x:x,y:y}; }
    function spawnEnemy(DPS){ DPS=DPS||10; var t=Math.random(); var type = t<0.42?'wolf':(t<0.66?'tree':(t<0.86?'spirit':'archer'));
      var hp=cfg.EHP0+cfg.EHP_DPS*DPS; var st=enemyStats(type,hp); var p=edgePos();
      S.enemies.push({ x:p.x,y:p.y,r:st.r,hp:st.hp,maxHp:st.hp,dmg:st.dmg,speed:st.speed,type:type }); }
    function spawnBoss(DPS){ var p=edgePos(); var base=cfg.EHP0+cfg.EHP_DPS*(DPS||10); var st=enemyStats('boss', base*cfg.BOSS_HP_MUL);
      S.enemies.push({ x:p.x,y:p.y,r:st.r,hp:st.hp,maxHp:st.hp,dmg:st.dmg,speed:st.speed,type:'boss' }); }
    function spawnElite(DPS){ var p=edgePos(); var base=cfg.EHP0+cfg.EHP_DPS*(DPS||10); var st=enemyStats('elite', base);
      S.enemies.push({ x:p.x,y:p.y,r:st.r,hp:st.hp,maxHp:st.hp,dmg:st.dmg,speed:st.speed,type:'elite',shootCd:0 }); }
    function killEnemy(e){ var ix=S.enemies.indexOf(e); if(ix<0) return; S.enemies.splice(ix,1); S.kills++;
      S.orbs.push({x:e.x,y:e.y,v:(e.type==='boss'?120:(e.type==='elite'?30:6))}); }
    function rollUpgrades(){ var pool=UPGRADES.filter(function(u){ return !(u.unique && S.taken && S.taken[u.id]); }); var out=[];
      while(out.length<5 && pool.length){
        var tot=0,i; for(i=0;i<pool.length;i++) tot+=(UPW[pool[i].id]||3);
        var r=Math.random()*tot, acc=0, idx=0;
        for(i=0;i<pool.length;i++){ acc+=(UPW[pool[i].id]||3); if(r<=acc){ idx=i; break; } }
        out.push(pool.splice(idx,1)[0]); }
      if(S.level%5===0 && !out.some(function(u){return u.rarity==='orange';})){
        var ors=pool.filter(function(u){return u.rarity==='orange';});
        if(ors.length) out[out.length-1]=ors[Math.floor(Math.random()*ors.length)];
      }
      return out; }
    function applyUpgrade(i){ var u=S.pending[i]; if(!u) return false;
      if(u.id==='su_summon'){ S.companions.push({ angle:Math.random()*6.28, cd:0 }); }
      else { u.apply(S.player); }
      if(u.unique && S.taken){ S.taken[u.id]=1; }
      S.pending.splice(i,1); return true; }
    function endLevel(){ S.pending=[]; S.exp=0; S.level++; S.state='playing'; }
    function chooseUpgrade(i){ if(applyUpgrade(i)) endLevel(); }
    function onDeath(){ S.state='dead'; S.baseCoins=10+Math.floor(S.time)*2+S.kills*3; S.coins=S.baseCoins; }
    function tick(dt, input){
      if(S.state!=='playing') return; input=input||{}; dt=Math.min(dt,0.05); S.time+=dt;
      var p=S.player;
      if(p.regen>0) p.hp=Math.min(p.maxHp, p.hp+p.regen*dt);
      var dx=(input.right?1:0)-(input.left?1:0), dy=(input.down?1:0)-(input.up?1:0), len=Math.hypot(dx,dy)||1;
      p.x+=dx/len*p.speed*dt; p.y+=dy/len*p.speed*dt;
      p.x=Math.max(p.r,Math.min(cfg.W-p.r,p.x)); p.y=Math.max(p.r,Math.min(cfg.H-p.r,p.y));
      var DPSproxy=p.atk*(p.atkCount||1)*((p.atkSpd||1)*(p.swordSpd||1))/p.fireCd;
      if(S.time>=cfg.BOSS_T && !S.bossSpawned){ S.bossSpawned=true; spawnBoss(DPSproxy); }
      var tgt=cfg.TGT0+(cfg.TGT_MAX-cfg.TGT0)*Math.min(1,S.time/cfg.TGT_RAMP);
      S.spawnAcc+=dt; var capRate=8;
      while(S.enemies.length<tgt && S.spawnAcc>=1/capRate){ S.spawnAcc-=1/capRate; spawnEnemy(DPSproxy); }
      if(S.spawnAcc>1) S.spawnAcc=1;
      var _en=Math.floor(S.time/60); if(_en>(S.lastElite||0)){ S.lastElite=_en; spawnElite(DPSproxy); }
      for(var i=0;i<S.enemies.length;i++){ var e=S.enemies[i]; var ex=p.x-e.x, ey=p.y-e.y, d=Math.hypot(ex,ey)||1;
        if(e.type==='archer'){
          if(d>200){ e.x+=ex/d*e.speed*dt; e.y+=ey/d*e.speed*dt; } else if(d<150){ e.x-=ex/d*e.speed*0.7*dt; e.y-=ey/d*e.speed*0.7*dt; }
          e.shootCd=(e.shootCd||0)-dt; if(e.shootCd<=0 && d<270){ e.shootCd=1.3; var tn=d||1; S.eproj.push({x:e.x,y:e.y,vx:ex/tn*180,vy:ey/tn*180,dmg:e.dmg,life:2.2}); }
        } else { e.x+=ex/d*e.speed*dt; e.y+=ey/d*e.speed*dt; }
        if(d<e.r+p.r){ p.hp-=e.dmg*dt*2*(1-(p.dmgReduce||0)); if(p.reflect){ e.hp-=e.dmg*dt*2*p.reflect*3; if(e.hp<=0){ killEnemy(e); i--; } } } }
      for(var q=S.eproj.length-1;q>=0;q--){ var epj=S.eproj[q]; epj.x+=epj.vx*dt; epj.y+=epj.vy*dt; epj.life-=dt;
        if(Math.hypot(epj.x-p.x,epj.y-p.y)<p.r+5){ p.hp-=epj.dmg*(1-(p.dmgReduce||0)); epj.life=-1; }
        if(epj.life<=0||epj.x<-30||epj.x>cfg.W+30||epj.y<-30||epj.y>cfg.H+30) S.eproj.splice(q,1); }
      for(var oi=S.orbs.length-1;oi>=0;oi--){ var ob=S.orbs[oi]; var ox=p.x-ob.x, oy=p.y-ob.y, od=Math.hypot(ox,oy)||1;
        if(od<130){ var mv=Math.min(od,320*dt); ob.x+=ox/od*mv; ob.y+=oy/od*mv; }
        if(od<p.r+12){ S.exp+=ob.v; S.orbs.splice(oi,1); if(S.state==='playing' && S.exp>=expNeed()){ S.pending=rollUpgrades(); S.state='levelup'; } } }
      // 召灵协战（主动索敌：绕身游走 + 自动向最近敌发射灵弹）
      for(var ci=0;ci<S.companions.length;ci++){ var c=S.companions[ci]; c.angle+=dt*2.2;
        c.x=p.x+Math.cos(c.angle)*58; c.y=p.y+Math.sin(c.angle)*58; c.cd=(c.cd||0)-dt;
        if(c.cd<=0 && S.enemies.length){ var be=null,bd=1e9; for(var ei=0;ei<S.enemies.length;ei++){ var en2=S.enemies[ei]; var dd2=Math.hypot(en2.x-c.x,en2.y-c.y); if(dd2<bd){bd=dd2;be=en2;} }
          if(be){ c.cd=0.55; S.projectiles.push({x:c.x,y:c.y,tx:be.x,ty:be.y,dmg:12,speed:cfg.PROJ_SPEED,life:1.6}); } } }
      // 自动攻击（多道剑气）
      S.fireAcc+=dt; var _effCd=p.fireCd/((p.atkSpd||1)*(p.swordSpd||1));
      if(S.fireAcc>=_effCd && S.enemies.length){ S.fireAcc=0;
        var ne=null,nd=1e9; for(var a=0;a<S.enemies.length;a++){ var ee=S.enemies[a]; var dd=Math.hypot(ee.x-p.x,ee.y-p.y); if(dd<nd){nd=dd;ne=ee;} }
        if(ne){ var base=Math.atan2(ne.y-p.y,ne.x-p.x), n=p.atkCount||1;
          for(var s=0;s<n;s++){ var ang=base+(s-(n-1)/2)*0.18; S.projectiles.push({x:p.x,y:p.y,tx:p.x+Math.cos(ang)*500,ty:p.y+Math.sin(ang)*500,dmg:p.atk,speed:cfg.PROJ_SPEED,life:2.5,homing:p.homing?1:0}); } } }
      for(var j=S.projectiles.length-1;j>=0;j--){ var pr=S.projectiles[j]; if(pr.homing && S.enemies.length){ var hn=null,hd=1e9; for(var hh=0;hh<S.enemies.length;hh++){ var he=S.enemies[hh]; var hdd=Math.hypot(he.x-pr.x,he.y-pr.y); if(hdd<hd){hd=hdd;hn=he;} } if(hn){ pr.tx=hn.x; pr.ty=hn.y; } } var pdx=pr.tx-pr.x,pdy=pr.ty-pr.y,pd=Math.hypot(pdx,pdy)||1; pr.x+=pdx/pd*pr.speed*dt; pr.y+=pdy/pd*pr.speed*dt; pr.life-=dt;
        for(var k=S.enemies.length-1;k>=0;k--){ var en=S.enemies[k]; if(Math.hypot(en.x-pr.x,en.y-pr.y)<en.r+6){ en.hp-=pr.dmg; pr.life=-1; if(en.hp<=0) killEnemy(en); break; } }
        if(pr.life<=0) S.projectiles.splice(j,1); }
      if(p.hp<=0){ p.hp=0; onDeath(); }
    }
    function adShow(kind,onReward,onFail){ try{ if(root.AdAdapter&&root.AdAdapter.isReal&&root.AdAdapter.isReal()&&root.AdAdapter.showRewarded){ root.AdAdapter.showRewarded(kind,{onReward:onReward,onFail:onFail}); } else { onReward(); } }catch(e){ onFail&&onFail(); } }
    function requestRevive(onFailStay){ adShow('revive',function(){ S.reviveUsed=true; S.player.hp=Math.floor(S.player.maxHp*0.5); S.state='playing'; }, function(){ onFailStay&&onFailStay(); }); }
    function requestDouble(){ adShow('double',function(){ if(!S.doubled){S.doubled=true;S.coins*=2;} finishRun(); }, function(){ finishRun(); }); }
    function finishRun(){ S.meta.totalExp+=S.coins; var lv=Math.floor(S.meta.totalExp/100); S.meta.pts+=Math.max(0,lv-S.meta.level); S.meta.level=lv; persist(); S.state='settle'; }
    function persist(){ try{ store.storage.setItem('xxl_meta', JSON.stringify(S.meta)); }catch(e){} }
    function restart(){ persist(); S.state='menu'; }
    return { S:S, get state(){return S.state;}, startRun:startRun, tick:tick, chooseUpgrade:chooseUpgrade, applyUpgrade:applyUpgrade, endLevel:endLevel,
      requestRevive:requestRevive, requestDouble:requestDouble, finishRun:finishRun, restart:restart, expNeed:expNeed, _onDeath:onDeath };
  }
  root.createEngine = createEngine;
})(typeof window!=='undefined'?window:globalThis);
