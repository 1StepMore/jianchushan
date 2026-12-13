/* engine.js — 仙侠Roguelike 竖屏切片·核心状态机（多妖兽/4构筑/召灵/Boss）
 * 复用 AdAdapter(激励复活/双倍)+HermesStorage(meta)。无DOM，可headless测。
 */
(function (root) {
  function unlockWeapon(p,id){ if(!p.weapons) p.weapons=[]; for(var i=0;i<p.weapons.length;i++){ if(p.weapons[i].id===id) return; } p.weapons.push({id:id,t:0}); }
  var UPGRADES = [
    {id:'sw_dmg',   build:'通', rarity:'white',  label:'基础攻击 +4（全武器通用，非某系）', apply:function(p){ p.atk+=4; }},
    {id:'sw_fire',  build:'剑', rarity:'green',  label:'剑·攻速 +18%（仅剑）', apply:function(p){ p.swordSpd=(p.swordSpd||1)*1.18; }},
    {id:'sw_cnt', build:'剑', rarity:'purple', evoOnly:true, label:'剑·剑气 +1 道（追加的剑气 60% 伤害，原有剑气不减）', apply:function(p){ p.cntSword=Math.min(3,(p.cntSword||0)+1); p.atkCount=1+p.cntSword; }},
    {id:'fu_cnt', build:'符', rarity:'purple', label:'符·符箓 +1 道（单道伤害 64%，总量 +28%）', apply:function(p){ p.cntTal=Math.min(3,(p.cntTal||0)+1); }},
    {id:'li_cnt', build:'灵', rarity:'purple', label:'灵·灵仆 +1 只（单个伤害 62%，总量 +25%）', apply:function(p){ p.cntSpirit=Math.min(2,(p.cntSpirit||0)+1); }},
    {id:'au_hp',    build:'体', rarity:'white',  label:'生命 +20',                 apply:function(p){ p.maxHp+=20; p.hp+=20; }},
    {id:'au_dr',    build:'体', rarity:'green',  label:'减伤 +8%',                 apply:function(p){ p.dmgReduce=Math.min(0.6,(p.dmgReduce||0)+0.08); }},
    {id:'au_regen', build:'体', rarity:'green',  label:'每秒回血 +1',               apply:function(p){ p.regen=(p.regen||0)+1; }},
    {id:'mo_speed', build:'身法', rarity:'blue', label:'移速 +12%',                apply:function(p){ p.speed*=1.12; }},
    {id:'mo_small', build:'身法', rarity:'blue', label:'身形缩小（更难被命中）',     apply:function(p){ p.r=Math.max(8,p.r-2); }},
    {id:'mo_fire',  build:'通', rarity:'blue', label:'通用·攻速 +8%（三系通用，取值必低于专精）', apply:function(p){ p.atkSpd=(p.atkSpd||1)*1.08; }},
    {id:'or_echo',build:'剑', rarity:'orange', unique:true, evoOnly:true, label:'传说·剑意回响（击杀时对最近敌追加一次 50% 剑气）', apply:function(p){ p.echoOnKill=true; }},
    {id:'or_reflect',build:'体',rarity:'orange', unique:true, label:'传说·以彼之道（受伤反弹35%）', apply:function(p){ p.reflect=(p.reflect||0)+0.35; }},
    // —— 三系统一：每系只有 伤害/攻速/数量+1 各一张（禁止第二张同义卡）——
    {id:'t_sword',   build:'剑', rarity:'blue',  label:'剑·伤害 +20%', apply:function(p){ p.buff.sword+=0.2; }},
    {id:'t_talisman',build:'符', rarity:'blue',  label:'符·伤害 +20%', apply:function(p){ p.buff.talisman+=0.2; }},
    {id:'t_spirit',  build:'灵', rarity:'blue',  label:'灵·伤害 +20%', apply:function(p){ p.buff.spirit+=0.2; }},
    {id:'t_all',     build:'通', rarity:'purple',label:'全·伤害 +8%',  apply:function(p){ p.buff.all+=0.08; }},
    {id:'sw_pierce', build:'剑', rarity:'blue', evoOnly:true, label:'剑·穿透 +1 目标', apply:function(p){ p.pierce=(p.pierce||0)+1; }},
    {id:'fu_fe',     build:'符', rarity:'green',label:'符·元素强度 +15%（火/水/风/土/雷通用）', apply:function(p){ var b=p.buff; b.fire+=0.15; b.water+=0.15; b.wind+=0.15; b.earth+=0.15; b.thunder+=0.15; }},
    {id:'fu_cd',     build:'符', rarity:'blue', label:'符·攻速 +15%', apply:function(p){ p.talismanSpd=(p.talismanSpd||1)*1.15; }},
    {id:'li_spd',    build:'灵', rarity:'green',label:'灵·攻速 +15%', apply:function(p){ p.compSpd=(p.compSpd||1)*1.15; }},
    {id:'li_hp',     build:'灵', rarity:'blue', label:'灵·灵仆体型 +15%（判定更大更稳）', apply:function(p){ p.compSize=(p.compSize||1)+0.15; }},
    // —— 流派词条：暴击流 / 状态流（直伤=物魔元素已有 t_*，此处补暴击与DoT）——
    {id:'cr_chance', build:'暴击', rarity:'blue', label:'暴击率 +8%',        apply:function(p){ p.critChance=Math.min(0.6,(p.critChance||0)+0.08); }},
    {id:'cr_dmg',    build:'暴击', rarity:'purple',label:'暴击伤害 +20%',     apply:function(p){ p.critMult=(p.critMult||1.5)+0.20; }},
    {id:'dot_amp',   build:'状态', rarity:'green', label:'状态伤害(流/毒/烧) +12%', apply:function(p){ p.buff.dot=(p.buff.dot||0)+0.12; }},
    {id:'cur_glass', build:'诅咒', rarity:'orange', curse:true, label:'诅咒·玻璃大炮（受伤+50% 伤害+40%）', apply:function(p){ p.takenMul=1.5; p.buff.all+=0.4; }},
    {id:'cur_sacrifice', build:'诅咒', rarity:'orange', curse:true, label:'诅咒·舍身（生命-30% 全伤+30%）', apply:function(p){ p.maxHp=Math.floor(p.maxHp*0.7); p.hp=Math.min(p.hp,p.maxHp); p.buff.all+=0.3; }},
    {id:'cur_noheal', build:'诅咒', rarity:'orange', curse:true, label:'诅咒·禁疗（不能回血 伤害+35%）', apply:function(p){ p.noHeal=true; p.buff.all+=0.35; }},
    {id:'cur_bind', build:'诅咒', rarity:'orange', curse:true, label:'诅咒·自缚（移速-20% 全伤+25%）', apply:function(p){ p.speed*=0.8; p.buff.all+=0.25; }}
  ];
  // 升级出现权重（平衡：多一道剑气+50% 边际过高→权重1最稀有；伤害/攻击向常规）
  var UPW={sw_dmg:5, sw_fire:3, sw_cnt:1.2, au_hp:4, au_dr:4, au_regen:3, mo_speed:4, mo_small:3, mo_fire:4, or_echo:1, or_reflect:1, sw_pierce:2, fu_fe:3, fu_cd:3, li_spd:3, li_hp:2, fu_cnt:1.2, li_cnt:1.2, cr_chance:3, cr_dmg:2, dot_amp:4, cur_glass:1, cur_sacrifice:1, cur_noheal:1, cur_bind:1};
  function enemyStats(type, base) {
    if (type==='tree')   return { r:17, hp: base*1.6, dmg:15, speed:26 };
    if (type==='spirit') return { r:11, hp: base*0.7, dmg:10, speed:84 };
    if (type==='boss')   return { r:40, hp: base*14,  dmg:32, speed:24 };
    if (type==='archer') return { r:12, hp: base*0.8, dmg:7,  speed:42 };
    if (type==='elite')  return { r:22, hp: base*3.2, dmg:20, speed:30 };
    return { r:14, hp: base, dmg:12, speed:52 }; // wolf
  }
  function createEngine(cfg, store) {
    var S = { state:'menu', player:null, enemies:[], projectiles:[], companions:[], eproj:[], orbs:[], zones:[], beams:[], taken:{}, lastElite:0, boss:null, bossIntro:0,
      time:0, kills:0, exp:0, level:1, pending:[], spawnAcc:0, fireAcc:0, coins:0, baseCoins:0, runCoins:0,
      reviveUsed:false, doubled:false, bossSpawned:false,
      meta:{ totalExp:0, level:0, pts:0, talents:{hp:0,atk:0,spd:0,fire:0} } };
    var META_VER=2;
    // 存档迁移：老档无 v 字段视为 v1；缺字段补默认值，绝不因结构变化崩
    function migrateMeta(m){
      if(!m||typeof m!=='object') m={};
      var v=m.v||1;
      m.talents=m.talents||{hp:0,atk:0,spd:0,fire:0};
      ['hp','atk','spd','fire'].forEach(function(k){ if(m.talents[k]==null) m.talents[k]=0; });
      if(v<2){ m.pts=(m.pts|0); m.ach=m.ach||{}; m.stats=m.stats||{kills:0,victories:0}; m.diff=m.diff||'normal'; }
      m.v=META_VER; return m;
    }
    try { var raw = store.storage.getItem('xxl_meta'); if (raw) S.meta = migrateMeta(JSON.parse(raw)); } catch(e){} S.meta.talents=S.meta.talents||{hp:0,atk:0,spd:0,fire:0}; ['hp','atk','spd','fire'].forEach(function(k){ if(S.meta.talents[k]==null) S.meta.talents[k]=0; }); if(S.meta.pts==null)S.meta.pts=0;
    if(!S.meta.tree){ S.meta.tree={}; ['hp','atk','spd','fire'].forEach(function(k){ if(S.meta.talents[k]) S.meta.tree[k]=S.meta.talents[k]; }); }
    S.meta.ach=S.meta.ach||{}; S.meta.stats=S.meta.stats||{kills:0,victories:0}; S.meta.diff=S.meta.diff||'normal';
    var TALENT_TREE=[
      {id:'hp',name:'体魄',desc:'生命+20',req:[],max:6,effect:function(p,n){p.maxHp+=20*n;}},
      {id:'atk',name:'锋锐',desc:'攻击+3',req:[],max:6,effect:function(p,n){p.atk+=3*n;}},
      {id:'spd',name:'疾行',desc:'移速+8%',req:[],max:5,effect:function(p,n){p.speed*=Math.pow(1.08,n);}},
      {id:'fire',name:'迅捷',desc:'攻速+5%',req:[],max:5,effect:function(p,n){p.atkSpd*=Math.pow(1.05,n);}},
      {id:'vit2',name:'血契',desc:'生命+15%/级（需体魄3）',req:[{id:'hp',lv:3}],max:2,effect:function(p,n){p.maxHp=Math.floor(p.maxHp*Math.pow(1.15,n));}},
      {id:'pow2',name:'破军',desc:'攻击+10%/级（需锋锐3）',req:[{id:'atk',lv:3}],max:2,effect:function(p,n){p.atk=Math.floor(p.atk*Math.pow(1.10,n));}},
      {id:'crit',name:'悟道',desc:'暴击率+8%/级（需迅捷2）',req:[{id:'fire',lv:2}],max:3,effect:function(p,n){p.critChance=Math.min(0.6,(p.critChance||0)+0.08*n);}},
      {id:'critdmg',name:'破妄',desc:'暴伤+20%/级（需悟道1）',req:[{id:'crit',lv:1}],max:2,effect:function(p,n){p.critMult=(p.critMult||1.5)+0.2*n;}},
      {id:'armor',name:'铁骨',desc:'减伤+6%/级（需体魄2）',req:[{id:'hp',lv:2}],max:3,effect:function(p,n){p.dmgReduce=Math.min(0.6,(p.dmgReduce||0)+0.06*n);}},
      {id:'regen',name:'回春',desc:'每秒回血+1/级（需体魄2）',req:[{id:'hp',lv:2}],max:3,effect:function(p,n){p.regen=(p.regen||0)+n;}}
    ];
    function resetPlayer() {
      var maxHp = (cfg.MAXHP0||100);
      var atk = 10; var _spdMul=1; var _fireMul=1;
      S.player = { x:cfg.W/2, y:cfg.H*0.72, r:14, hp:maxHp, maxHp:maxHp, atk:atk, speed:cfg.PSPEED*_spdMul, fireCd:cfg.FIRE_CD, atkCount:1, cntSword:0, cntTal:0, cntSpirit:0, dmgReduce:0, regen:0, homing:false, reflect:0, atkSpd:_fireMul, swordSpd:1, critChance:0, critMult:1.5, poisonHit:false, pierce:0, shieldStacks:0, shieldTimer:0, shieldCap:3, dashCd:0, dashT:0, invuln:0, dashDx:0, dashDy:-1, lastDx:0, lastDy:-1, slots:[], buff:{all:0,phys:0,magic:0,sword:0,talisman:0,spirit:0,fire:0,water:0,wind:0,earth:0,thunder:0,dot:0} };
      (TALENT_TREE||[]).forEach(function(nd){ var lv=(S.meta.tree&&S.meta.tree[nd.id])||0; if(lv>0&&nd.effect) nd.effect(S.player,lv); }); S.player.hp=S.player.maxHp;
      S.enemies=[]; S.projectiles=[]; S.castQ=[]; S.companions=[]; S.eproj=[]; S.orbs=[]; S.zones=[]; S.beams=[]; S.taken={}; S.lastElite=0; S.boss=null; S.bossIntro=0; S._need=0; S.time=0; S.kills=0; S.exp=0; S.level=1;
      S.pending=[]; S.spawnAcc=0; S.fireAcc=0; S.coins=0; S.baseCoins=0; S.runCoins=0; S.reviveUsed=false; S.doubled=false; S.bossSpawned=false; S.banked=false; S.banned={}; S.stage=1; S.adShown=0; S.dmgs=[]; S.shake=0; S.hitstop=0;
    }
    function startRun(base,diff,char){ resetPlayer(); S.diff=diff||S.meta.diff||'normal'; S.char=char||'swordsman'; S._dm = (S.diff==='hard')?{hp:1.35,dmg:1.25,spd:1.08}:{hp:1,dmg:1,spd:1};
      if(S.char==='fushi') S.player.buff.talisman=(S.player.buff.talisman||0)+0.08;
      else if(S.char==='lingmei'){ S.player.compSpd=(S.player.compSpd||1)*1.15; S.player.buff.spirit=(S.player.buff.spirit||0)+0.05; }
      else S.player.buff.sword=(S.player.buff.sword||0)+0.05;
      var _b=base||charBase(S.char); if(base && base!==charBase(S.char)) _b=charBase(S.char); addSlot(_b); S.state='playing'; }
    function expNeed(){ return 18 + S.level*14; }
    function markSeen(t){ if(!t) return; if(!S.meta.bestiary) S.meta.bestiary={}; if(!S.meta.bestiary[t]){ S.meta.bestiary[t]=1; persist(); } }
    function edgePos(){ var s=Math.floor(Math.random()*4),x,y;
      if(s===0){x=Math.random()*cfg.W;y=-24;} else if(s===1){x=cfg.W+24;y=Math.random()*cfg.H;}
      else if(s===2){x=Math.random()*cfg.W;y=cfg.H+24;} else {x=-24;y=Math.random()*cfg.H;} return {x:x,y:y}; }
    function spawnEnemy(DPS,phase){ DPS=DPS||10; var t=Math.random(); var type; if(phase>=1){ type = t<0.4?'wolf':(t<0.62?'tree':(t<0.82?'spirit':'archer')); } else { type = t<0.5?'wolf':(t<0.8?'tree':'spirit'); }
      var _coeff=(cfg.EHP_DPS||0.05)+(((S.stage)||1)-1)*(cfg.EHP_DPS_STAGE||0.12); var hp=cfg.EHP0+_coeff*DPS; var st=enemyStats(type,hp); var p=edgePos(); var _dm=S._dm||{hp:1,dmg:1,spd:1}; var _h2=st.hp*_dm.hp;
      S.enemies.push({ x:p.x,y:p.y,r:st.r,hp:_h2,maxHp:_h2,dmg:st.dmg*_dm.dmg,speed:st.speed*_dm.spd,type:type }); markSeen(type); }
    function spawnBoss(DPS){ var p={x:cfg.W/2,y:96}; var st=enemyStats('boss', 1); var _hp;
      var _stage=(S.stage||1);
      if(cfg.BOSS_MODE==='decoupled'){
        var _refD=(cfg.BOSS_REF_D||150)*Math.pow(1+(cfg.BOSS_RAMP||0), _stage-1);
        var _ttk=(_stage%5===0)?(cfg.BOSS_TTK_MILE||55):(cfg.BOSS_TTK_TGT||45);
        _hp=_ttk*_refD*(cfg.BOSS_K_REF||0.6)*(S._dm?S._dm.hp:1);
      } else { var _base=cfg.EHP0+cfg.EHP_DPS*(DPS||10); _hp=enemyStats('boss', _base*cfg.BOSS_HP_MUL).hp*(S._dm?S._dm.hp:1); }
      if(_stage>=2) _hp*=1.4;
      var b={ x:p.x,y:p.y,r:st.r,hp:_hp,maxHp:_hp,dmg:st.dmg*(_stage>=2?1.2:1),speed:st.speed,type:'boss', skillCd:2.6, phase:1, skillN:0, name:(_stage>=2?'妖王·噬雷':'妖王·赤炎') };
      S.enemies.push(b); S.boss=b; markSeen('boss'); }
    function bossSkill(e,pp){ var _st=S.stage||1; e.skillN=(e.skillN||0)+1;
      if(_st>=2){ var k2=e.skillN%3;
        if(k2===1){ var n=8; for(var i=0;i<n;i++){ var an=i/n*Math.PI*2; S.eproj.push({x:e.x,y:e.y,vx:Math.cos(an)*210,vy:Math.sin(an)*210,dmg:e.dmg*1.2,life:3}); } }
        else if(k2===2){ if(Math.hypot(pp.x-e.x,pp.y-e.y)<230){ hurtPlayer(e.dmg*2.2); } S.beams.push({x:e.x,y:e.y,r:150,life:0.5,kind:'thunder'}); }
        else { if(S.enemies.length<16){ for(var j2=0;j2<3;j2++){ spawnEnemy(90,1); } } }
        return; }
      var k=e.skillN%3;
      if(k===1){ var an=Math.atan2(pp.y-e.y,pp.x-e.x); S.eproj.push({x:e.x,y:e.y,vx:Math.cos(an)*250,vy:Math.sin(an)*250,dmg:e.dmg*1.6,life:3.2}); S.beams.push({x1:e.x,y1:e.y,x2:e.x+Math.cos(an)*300,y2:e.y+Math.sin(an)*300,life:0.35,kind:'thunder'}); }
      else if(k===2){ if(S.enemies.length<14){ for(var i2=0;i2<3;i2++){ spawnEnemy(80, 1); } } }
      else { if(Math.hypot(pp.x-e.x,pp.y-e.y)<210){ hurtPlayer(e.dmg*2.0); } S.beams.push({x:e.x,y:e.y,r:130,life:0.5,kind:'earth'}); } }
    function victory(){ S.state='victory'; S.meta.stats.victories=(S.meta.stats.victories||0)+1; if(S.diff==='hard') S._hardWin=true; persist(); S.baseCoins=40+Math.floor(S.time)+S.kills*3+(S.runCoins||0); S.coins=S.baseCoins; bankBase(); }
    function spawnElite(DPS){ var p=edgePos(); var _coeff=(cfg.EHP_DPS||0.05)+(((S.stage)||1)-1)*(cfg.EHP_DPS_STAGE||0.12); var base=cfg.EHP0+_coeff*(DPS||10); var st=enemyStats('elite', base);
      S.enemies.push({ x:p.x,y:p.y,r:st.r,hp:st.hp*(S._dm?S._dm.hp:1),maxHp:st.hp*(S._dm?S._dm.hp:1),dmg:st.dmg*(S._dm?S._dm.dmg:1),speed:st.speed*(S._dm?S._dm.spd:1),type:'elite',shootCd:0,slamCd:2.5,slamR:112 }); markSeen('elite'); }
    function nearestEnemy(X,Y,noBoss){ var be=null,bd=1e9; for(var i=0;i<S.enemies.length;i++){ var e=S.enemies[i]; if(noBoss && e.type==='boss') continue; var d=Math.hypot(e.x-X,e.y-Y); if(d<bd){bd=d;be=e;} } return be; }
    // 目标选择：默认优先清小怪（否则玩家会被小怪围死），「优先劈妖王」这类卡才把火力拉去 Boss
    function pickTargets(p,n){ var list=[],X=(p&&p.x)||0,Y=(p&&p.y)||0;
      for(var i=0;i<S.enemies.length;i++){ var e=S.enemies[i]; if(e.type==='boss' && !(p&&p.bossFirst)) continue; list.push(e); }
      if(!list.length && S.boss && S.boss.hp>0) list.push(S.boss);
      list.sort(function(a2,b2){ return Math.hypot(a2.x-X,a2.y-Y)-Math.hypot(b2.x-X,b2.y-Y); });
      var out=[]; for(var k=0;k<n;k++) out.push(list[k]||list[0]||null); return out; }
    function pickTarget(p,X,Y){ X=(X==null)?p.x:X; Y=(Y==null)?p.y:Y;
      if(p && p.bossFirst && S.boss && S.boss.hp>0) return S.boss;
      var mob=nearestEnemy(X,Y,true);
      if(mob) return mob;
      return (S.boss && S.boss.hp>0) ? S.boss : nearestEnemy(X,Y);
    }
    function applyStatus(e,st){ if(!e||!st) return; var _cap=(S.player&&S.player.dotCap)||5; var _step=(S.player&&S.player.dotFast)?2:1; if(st.bleed){ e.bleedStk=Math.min(_cap,(e.bleedStk||0)+_step); e.bleedPer=st.bleedDps||5; e.bleedDps=e.bleedPer*e.bleedStk; e.bleed=Math.max(e.bleed||0,st.bleed); e.physVuln=e.bleedStk*0.04; } if(st.burn){ e.burnStk=Math.min(_cap,(e.burnStk||0)+_step); e.burnPer=st.burnDps||5; e.burnDps=e.burnPer*e.burnStk; e.burn=Math.max(e.burn||0,st.burn); e.magVuln=e.burnStk*0.04; } if(st.poison){ e.poisonStk=Math.min(_cap,(e.poisonStk||0)+_step); e.poisonPer=st.poisonDps||5; e.poisonDps=e.poisonPer*e.poisonStk; e.poison=Math.max(e.poison||0,st.poison); e.allVuln=e.poisonStk*0.03; } if(st.slow){ e.slow=Math.max(e.slow||0,st.slow); } if(st.freeze){ e.freeze=Math.max(e.freeze||0,st.freeze); } if(st.stun){ e.stun=Math.max(e.stun||0,st.stun); } }
    function enemyHit(en,dmg,canCrit,cat){ if(!en) return; var p=S.player; var _crit=false; if(canCrit && p && Math.random()<(p.critChance||0)){ dmg*=(p.critMult||1.6); _crit=true; } if(cat){ var v=1+(en.allVuln||0); if(cat==='phys') v+=(en.physVuln||0); else if(cat==='magic') v+=(en.magVuln||0); dmg*=v; }      if(p&&p.decapi&&en.type==='boss') dmg*=1.25; en.hitT=0.12; en.hp-=dmg; if(S.beams && dmg>1) S.beams.push({x:en.x+(Math.random()*12-6),y:en.y+(Math.random()*12-6),r:7,life:0.12,kind:'hit'}); if(!S.dmgs)S.dmgs=[]; S.dmgs.push({x:en.x+(Math.random()*10-5),y:en.y-6,v:Math.max(1,Math.round(dmg)),crit:_crit,life:0.7}); if(_crit){ S.hitstop=Math.max(S.hitstop||0,0.04); } if(p&&p.critBoom&&_crit){ for(var _i=0;_i<S.enemies.length;_i++){ var _e=S.enemies[_i]; if(_e!==en && Math.hypot(_e.x-en.x,_e.y-en.y)<45){ enemyHit(_e,dmg*0.4,false,null); if(_e.hp<=0) killEnemy(_e); } } } if(p&&p.execute && en.type!=='boss' && en.hp>0 && en.hp < (en.maxHp||1)*0.15){ en.hp=-1; } }
    function _cat(sys){ return sys==='剑'?'phys':'magic'; }
    function aoe(X,Y,R,dmg,status,TS,TE,excl){ var m=calcMult(TS!=null?TS:curSys, TE!=null?TE:curElem); for(var i=S.enemies.length-1;i>=0;i--){ var en=S.enemies[i]; if(en===excl) continue; if(Math.hypot(en.x-X,en.y-Y)<=R+en.r){ enemyHit(en,dmg*m,true,_cat(TS!=null?TS:curSys)); if(status) applyStatus(en,status); if(en.hp<=0) killEnemy(en); } } }
    function hurtPlayer(dmg,soft){ var p=S.player; if(!p) return false; if(p.invuln>0) return true; if((p.shieldStacks||0)>0){ p.shieldStacks--; p.shieldTimer=0; p.flashT=0.15; p.shieldFlash=0.35; return true; } p.hp-=dmg*(1-(p.dmgReduce||0))*(p.takenMul||1); p.flashT=0.15; p.shieldTimer=0; if(!soft){ S.shake=Math.max(S.shake||0,4); S.hitstop=Math.max(S.hitstop||0,0.05); } return false; }
    function hasComp(t){ for(var i=0;i<S.companions.length;i++) if(S.companions[i].type===t) return true; return false; }
    function addComp(t){ S.companions.push({type:t, angle:Math.random()*6.28, cd:0}); }
    var LINGMAP={shouling:'beast', shuling:'tree', qiling:'artifact'};
    function unlockWeapon(p,id){ if(!p.weapons)p.weapons=[]; for(var i=0;i<p.weapons.length;i++) if(p.weapons[i].id===id) return; p.weapons.push({id:id,t:0}); if(LINGMAP[id] && !hasComp(LINGMAP[id])) addComp(LINGMAP[id]); }
    // 「剑气/剑势」统一口径：所有剑形态共用（旧版只有飞剑读 atkCount，巨剑/剑罡/剑刃/基础剑全无效）
    // syn_xj「召唤物带剑气」：原来 spiritBoost 全引擎 0 读取（死卡）
    function emitSpiritQi(p,x,y){ if(!p||!p.spiritBoost) return; var t=nearestEnemy(x,y); if(!t) return; S.projectiles.push({x:x,y:y,tx:t.x,ty:t.y,dmg:p.atk*0.5*calcMult('剑'),speed:480,life:1.6,kind:'sword',pierce:(p.pierce||0),homing:1,sys:'剑'}); }
    function swordArcs(p){ return Math.max(1, Math.min(8, (p&&p.atkCount)||1)); }
    // 单道伤害倍率：总量目标 = 1.30^n × 基础道数；再摊到实际道数上
    // ⇒ 飞剑(基础1道+额外2道)、巨剑(基础3道) 等不同形态都不会出现「多拿卡反而更弱」
    // 追加的剑气只吃 60% 伤害；第一道全额 ⇒ 命中数变化时也绝不倒扣
    function swArcMul(p, baseArcs){ return 1; }
    function arcMul(i){ return i===0?1:0.60; }
    var WEAPONS={
      feijian:{name:'飞剑',sys:'剑',baseCd:0.46,dmgMul:1.30,fire:function(p){ var ne=pickTarget(p); if(p.markBurning){ for(var _i=0;_i<S.enemies.length;_i++){ if((S.enemies[_i].burn||0)>0){ ne=S.enemies[_i]; break; } } } if(!ne) return;
        var n=(p.atkCount||1)+(p.extraFly||0), _tg=pickTargets(p,n);
        for(var s2=0;s2<n;s2++){ var _t=_tg[s2]||ne; var a=Math.atan2(_t.y-p.y,_t.x-p.x); var _o=s2-(n-1)/2;
          var _fx=p.x+Math.cos(a+Math.PI/2)*_o*8, _fy=p.y+Math.sin(a+Math.PI/2)*_o*8;
          S.projectiles.push({x:_fx,y:_fy,tx:_fx+Math.cos(a)*600,ty:_fy+Math.sin(a)*600,dmg:p.atk*1.30*arcMul(s2),speed:cfg.PROJ_SPEED,life:2.5,kind:'sword',pierce:1+(p.pierce||0),homing:p.homing?1:0,bleed:p.atk*0.06}); } }},
      jujian:{name:'巨剑',sys:'剑',baseCd:1.28,dmgMul:3.0,fire:function(p){ var ne=pickTarget(p); if(!ne) return;
        var _B=(p.gbSalvo?3:1), n=Math.max(_B+(p.gbSalvo?(p.cntSword||0):0), swordArcs(p));
        var _dm0=(p.gbSalvo?p.atk*3*0.6:p.atk*3), _tgs=pickTargets(p,n);
        for(var s3=0;s3<n;s3++){ var _tt=_tgs[s3]||ne; var _an=Math.atan2(_tt.y-p.y,_tt.x-p.x); var _of=s3-(n-1)/2;
          var _px=p.x+Math.cos(_an+Math.PI/2)*_of*12, _py=p.y+Math.sin(_an+Math.PI/2)*_of*12;
          S.projectiles.push({x:_px,y:_py,tx:_px+Math.cos(_an)*600,ty:_py+Math.sin(_an)*600,dmg:_dm0*arcMul(s3),speed:280,life:2.5,kind:'greatsword',pierce:(p.pierce||0),aoe:(p.quake?105:70)}); } }},
      jiangang:{name:'剑罡',sys:'剑',baseCd:0.3,dmgMul:0.45,fire:function(p){ var n=swordArcs(p); var m=calcMult('剑',null); for(var a=0;a<n;a++){ var R=(p.jgBlaze?520:82)*(1+0.05*a); for(var i=S.enemies.length-1;i>=0;i--){ var en=S.enemies[i]; if(Math.hypot(en.x-p.x,en.y-p.y)<=R+en.r){ enemyHit(en,p.atk*0.45*m*arcMul(a),true,'phys'); applyStatus(en,p.jgSlow===false?null:{slow:1.6}); if(en.hp<=0) killEnemy(en);} } } }},
      jianren:{name:'剑刃',sys:'剑',baseCd:0.55,dmgMul:1.5,fire:function(p){ var n=swordArcs(p); for(var a=0;a<n;a++){ var _an=a*Math.PI*2/n; aoe(p.x+Math.cos(_an)*22,p.y+Math.sin(_an)*22,82,p.atk*1.5*arcMul(a),{bleed:2,bleedDps:p.atk*0.18}); S.beams.push({x:p.x,y:p.y,r:82,life:0.16,kind:'slash'}); } }},
      firefu:{name:'火符',sys:'符',baseCd:1.4,dmgMul:0.5,fire:function(p){ var ne=pickTarget(p); if(!ne) return; S.zones.push({x:ne.x,y:ne.y,r:p.fireWide?92:64,life:3.2,tick:0,dmg:p.atk*0.52,status:{burn:2.5,burnDps:p.atk*0.26},kind:'fire'}); if(p.fireDouble){ S.zones.push({x:ne.x+34,y:ne.y-20,r:p.fireWide?92:64,life:3.2,tick:0,dmg:p.atk*0.52,status:{burn:2.5,burnDps:p.atk*0.22},kind:'fire'}); } }},
      waterfu:{name:'水符',sys:'符',baseCd:1.45,dmgMul:1.25,fire:function(p){ var ne=pickTarget(p); if(!ne) return; aoe(ne.x,ne.y,104,p.atk*2.70*(p.waterPure?5:1),p.waterPure?null:{slow:2.5,freeze:(p.frostHold?2.4:1.2)}); S.beams.push({x:ne.x,y:ne.y,x1:p.x,y1:p.y,r:92,life:0.45,kind:'ice'}); }},
      windfu:{name:'风符',sys:'符',baseCd:0.72,dmgMul:0.70,fire:function(p){ var ne=pickTarget(p); if(!ne) return; var a=Math.atan2(ne.y-p.y,ne.x-p.x), dm=p.atk*0.88*(p.windPure?5:1), kn=p.windPure?0:7, cnt=p.wingExtra?6:5; for(var k=0;k<cnt;k++){ var an=a+(k-(cnt-1)/2)*0.10; S.projectiles.push({x:p.x,y:p.y,tx:p.x+Math.cos(an)*520,ty:p.y+Math.sin(an)*520,dmg:dm,speed:540,life:1.2,kind:'wind',knock:kn}); } }},
      earthfu:{name:'土符',sys:'符',baseCd:1.75,dmgMul:1.35,fire:function(p){ var ne=pickTarget(p); if(!ne) return; aoe(ne.x,ne.y,92,p.atk*3.20*(p.earthPure?5:1),p.earthPure?null:{stun:1.2}); S.beams.push({x:ne.x,y:ne.y,r:72,life:0.3,kind:'earth'}); }},
      thunderfu:{name:'雷符',sys:'符',baseCd:1.5,dmgMul:2.4,fire:function(p){ var ne=pickTarget(p); if(!ne) return;  var chain=[ne],cur=ne,_max=p.chain2?5:3; for(var c=0;c<_max;c++){ var nx=null,nd=190; for(var i=0;i<S.enemies.length;i++){ var en=S.enemies[i]; if(chain.indexOf(en)>=0) continue; var d=Math.hypot(en.x-cur.x,en.y-cur.y); if(d<nd){nd=d;nx=en;} } if(!nx)break; chain.push(nx); cur=nx; } for(var j=0;j<chain.length;j++){ var e2=chain[j]; enemyHit(e2,p.atk*2.4*calcMult('符','thunder'),true,'magic'); S.beams.push({x1:(j?chain[j-1].x:p.x),y1:(j?chain[j-1].y:p.y),x2:e2.x,y2:e2.y,life:0.2,kind:'thunder'}); if(e2.hp<=0) killEnemy(e2); } }},
      shouling:{name:'兽灵',sys:'灵',baseCd:999,dmgMul:0,fire:function(){}},
      shuling:{name:'树灵',sys:'灵',baseCd:999,dmgMul:0,fire:function(){}},
      qiling:{name:'器灵',sys:'灵',baseCd:999,dmgMul:0,fire:function(){}},
      base_sword:{name:'基础剑·挥砍',sys:'剑',baseCd:0.6,dmgMul:1.1,fire:function(p){ var ne=pickTarget(p); var R=95,half=Math.PI/2; var base=ne?Math.atan2(ne.y-p.y,ne.x-p.x):-Math.PI/2; var m=calcMult('剑',null); var n=swordArcs(p); for(var a=0;a<n;a++){ var ang=base+(a-(n-1)/2)*0.30;  for(var i=S.enemies.length-1;i>=0;i--){ var en=S.enemies[i]; var dx=en.x-p.x,dy=en.y-p.y,dist=Math.hypot(dx,dy);   if(dist<=R+en.r){ var da=Math.abs(((Math.atan2(dy,dx)-ang+Math.PI*3)%(Math.PI*2))-Math.PI);    if(da<=half){ enemyHit(en,p.atk*1.05*m*arcMul(a),true,'phys'); if(en.hp<=0) killEnemy(en); } } }  S.beams.push({x:p.x,y:p.y,r:R,ang:ang,half:half,life:0.18,kind:'sector'}); } }},
      base_talisman:{name:'基础符·符箓',sys:'符',baseCd:0.7,dmgMul:1.35,fire:function(p){ var ne=pickTarget(p); if(!ne) return; S.projectiles.push({x:p.x,y:p.y,tx:ne.x,ty:ne.y,dmg:p.atk*1.12,speed:300,life:3,kind:'talisman',homing:1,aoe:65,rot:Math.random()*6.28}); }},
      base_spirit:{name:'基础灵',sys:'灵',baseCd:999,dmgMul:0,fire:function(){}}
    };
    var BASEMAP={剑:'base_sword',符:'base_talisman',灵:'base_spirit'};
    var SUBOPTS={剑:[{id:'feijian',name:'飞剑'},{id:'jujian',name:'巨剑'},{id:'jiangang',name:'剑罡'}],符:[{id:'firefu',name:'火符'},{id:'waterfu',name:'水符'},{id:'windfu',name:'风符'},{id:'earthfu',name:'土符'},{id:'thunderfu',name:'雷符'}],灵:[{id:'shouling',name:'兽灵'},{id:'shuling',name:'树灵'},{id:'qiling',name:'器灵'}]};
    function addSlot(base){ if(!S.player.slots) S.player.slots=[]; S.player.slots.push({base:base,evo:null,t:0}); }
    function spiritType(sl){ if(sl.base!=='灵') return null; if(sl.evo==='shouling') return 'beast'; if(sl.evo==='shuling') return 'tree'; if(sl.evo==='qiling') return 'artifact'; return 'pet'; }
    // —— 器灵·拟态（数据驱动，非三套分支）：扫描构筑→输出 profile，开火统一读它 ——
    function qilingMimic(p){ var has={bleed:0,burn:0,poison:0}, inv={fire:0,water:0,wind:0,earth:0,thunder:0};
      (p.slots||[]).forEach(function(sl){ var id=sl.evo||''; if(id==='feijian')has.bleed=1; if(id==='firefu'){has.burn=1;inv.fire++;} if(id==='waterfu')inv.water++; if(id==='windfu')inv.wind++; if(id==='earthfu')inv.earth++; if(id==='thunderfu')inv.thunder++; if(id==='shuling')has.poison=1; });
      var b=p.buff||{},el=null,ev=0; ['fire','water','wind','earth','thunder'].forEach(function(k){ var v=(b[k]||0)+inv[k]*0.5; if(v>ev){ev=v;el=k;} });
      var dots=has.bleed+has.burn+has.poison;
      if(dots>=1){ var miss=!has.burn?'burn':(!has.poison?'poison':(!has.bleed?'bleed':'burn')); return {mode:'dot',elem:el||'fire',debuff:miss}; }
      if(el && (b[el]||0)>0){ var map={fire:'burn',water:'freeze',earth:'stun',wind:'knock',thunder:null}; return {mode:'element',elem:el,debuff:map[el]||null}; }
      return {mode:'phys',elem:null,debuff:null}; }
    function qilingStatus(d,p){ if(d==='burn') return {burn:2.5,burnDps:p.atk*0.4}; if(d==='poison') return {poison:3,poisonDps:p.atk*0.3}; if(d==='bleed') return {bleed:2,bleedDps:p.atk*0.3}; if(d==='freeze') return {freeze:1.2}; if(d==='stun') return {stun:0.9}; return null; }
    function ensureComp(idx,type){ if(!type) return; for(var i=0;i<S.companions.length;i++){ if(S.companions[i].slot===idx){ if(S.companions[i].type!==type) S.companions[i].type=type; return; } } S.companions.push({slot:idx,type:type,angle:Math.random()*6.28,cd:0}); }
    function evoCountOf(base){ return (SUBOPTS[base]||[]).length; }
    function baseUsedCount(base){ var n=0;(S.player.slots||[]).forEach(function(s){ if(s.base===base) n++; }); return n; }
    function baseChoiceCards(){ var all=[['剑','直刺剑气'],['符','追踪法球'],['灵','跟随灵仆']]; var out=[]; for(var i=0;i<all.length;i++){ var b=all[i][0]; if(baseUsedCount(b)<evoCountOf(b)) out.push({kind:'addslot',base:b,rarity:'white',build:b,label:'获得基础武器·'+b+'（'+all[i][1]+'）'}); } return out; }
    function hasWeapon(id){ return (S.player.slots||[]).some(function(s){ return s.evo===id; }); }
    var curSys=null, curElem=null;
    function calcMult(sys,ele){ var b=(S.player&&S.player.buff)||{}; var m=1+(b.all||0); var _p=S.player||{}; if(sys==='剑'){ m+=(b.phys||0)+(b.sword||0); }
      else if(sys==='符'){ m+=(b.magic||0)+(b.talisman||0); if(_p.cntTal) m*=Math.pow(1.28,_p.cntTal)/(1+_p.cntTal); }
      else if(sys==='灵'){ m+=(b.magic||0)+(b.spirit||0); if(_p.cntSpirit) m*=Math.pow(1.25,_p.cntSpirit)/(1+_p.cntSpirit); } if(ele){ m+=(b[ele]||0); } if(S.player&&S.player.rage){ m+=(1-(S.player.hp/(S.player.maxHp||1)))*0.5; } return m; }
    function investCounts(){ var inv={'剑':0,'符':0,'灵':0}; (S.player.slots||[]).forEach(function(sl){ inv[sl.base]=(inv[sl.base]||0)+1; }); return inv; }
    function orangesAvailable(){ var p=S.player, inv=investCounts(), arr=[], ev={}; (p.slots||[]).forEach(function(sl){ if(sl.evo) ev[sl.base]=1; });
      function has(id){ return S.taken && S.taken[id]; }
      if(inv['剑']>0&&inv['符']>0&&!has('syn_fs')) arr.push({id:'syn_fs',rarity:'orange',unique:true,build:'剑',label:'传说联动·烈焰剑（飞剑命中灼烧·可叠）',apply:function(x){x.swordBurn=true;},_s:['剑','符']});
      if(inv['剑']>0&&inv['符']>0&&!has('syn_yh')) arr.push({id:'syn_yh',rarity:'orange',unique:true,build:'剑',label:'传说联动·引火（飞剑优先打灼烧敌）',apply:function(x){x.markBurning=true;},_s:['剑','符']});
      if(inv['剑']>0&&inv['灵']>0&&!has('syn_xj')) arr.push({id:'syn_xj',rarity:'orange',unique:true,build:'灵',label:'传说联动·心剑相契（召唤物带剑气）',apply:function(x){x.spiritBoost=true; x.buff.spirit+=0.3;},_s:['剑','灵']});
      if(inv['符']>0&&inv['灵']>0&&!has('syn_ys')) arr.push({id:'syn_ys',rarity:'orange',unique:true,build:'灵',label:'传说联动·元素灵体（召唤物带灼烧）',apply:function(x){x.compElem='fire';},_s:['符','灵']});
      if(inv['剑']>=2&&!has('spec_sw')) arr.push({id:'spec_sw',rarity:'orange',unique:true,build:'剑',label:'传说专精·万剑归宗（剑系伤害大增）',apply:function(x){x.buff.sword+=0.6;},_s:['剑']});
      if(inv['符']>=2&&!has('spec_fu')) arr.push({id:'spec_fu',rarity:'orange',unique:true,build:'符',label:'传说专精·元素共鸣（符系伤害大增）',apply:function(x){x.buff.talisman+=0.6;},_s:['符']});
      if(inv['灵']>=2&&!has('spec_li')) arr.push({id:'spec_li',rarity:'orange',unique:true,build:'灵',label:'传说专精·灵契（灵系伤害大增）',apply:function(x){x.buff.spirit+=0.6;},_s:['灵']});
      var _hw=function(id){ return (p.slots||[]).some(function(s){return s.evo===id;}); };
      if(_hw('jujian') && !has('or_gbl')) arr.push({id:'or_gbl',rarity:'orange',unique:true,build:'剑',label:'传说·血染重剑（巨剑命中施流血）',apply:function(x){x.greatswordBleed=true;},_s:['剑']});
      if(_hw('windfu') && !has('or_wp')) arr.push({id:'or_wp',rarity:'orange',unique:true,build:'符',label:'传说·疾风（风不再击退·伤害+400%）',apply:function(x){x.windPure=true;},_s:['符']});
      if(_hw('waterfu') && !has('or_wt')) arr.push({id:'or_wt',rarity:'orange',unique:true,build:'符',label:'传说·破冰（水不再减速冰冻·伤害+400%）',apply:function(x){x.waterPure=true;},_s:['符']});
      if(_hw('jiangang') && !has('or_jb')) arr.push({id:'or_jb',rarity:'orange',unique:true,build:'剑',label:'传说·罡气外放（弃护体·范围+1000%）',apply:function(x){x.jgBlaze=true;},_s:['剑']});
      if((_hw('feijian')||_hw('firefu')||_hw('shuling')) && !has('or_ent')) arr.push({id:'or_ent',rarity:'orange',unique:true,build:'通',label:'传说·熵增（DOT叠加上限5→20）',apply:function(x){x.dotCap=20;},_s:['剑','符','灵']});
      if(_hw('jujian') && !has('or_gbs')) arr.push({id:'or_gbs',rarity:'orange',unique:true,build:'剑',label:'传说·裂空巨剑（一次3道·各60%）',apply:function(x){x.gbSalvo=true;},_s:['剑']});
      if(_hw('thunderfu') && !has('or_tb')) arr.push({id:'or_tb',rarity:'orange',unique:true,build:'符',label:'传说·雷霆贯顶（雷优先劈妖王）',apply:function(x){x.bossFirst=true;},_s:['符']});
      if(_hw('thunderfu') && !has('or_tc')) arr.push({id:'or_tc',rarity:'orange',unique:true,build:'符',label:'传说·雷链延展（链数+2）',apply:function(x){x.chain2=true;},_s:['符']});
      if(_hw('feijian') && !has('or_mf')) arr.push({id:'or_mf',rarity:'orange',unique:true,build:'剑',label:'传说·万剑齐发（飞剑+2道）',apply:function(x){x.extraFly=2;},_s:['剑']});
      if(_hw('firefu') && !has('or_fw')) arr.push({id:'or_fw',rarity:'orange',unique:true,build:'符',label:'传说·焚天火海（火域范围+50%）',apply:function(x){x.fireWide=true;},_s:['符']});
      if(!has('or_df')) arr.push({id:'or_df',rarity:'orange',unique:true,build:'通',label:'传说·剧毒速发（DOT每次叠2层·上限+5）',apply:function(x){x.dotFast=true; x.dotCap=(x.dotCap||5)+5;},_s:['剑','符','灵']});
      if(!has('or_ex')) arr.push({id:'or_ex',rarity:'orange',unique:true,build:'通',label:'传说·处决（非Boss残血<15%秒杀）',apply:function(x){x.execute=true;},_s:['剑','符','灵']});
      if(!has('or_lc')) arr.push({id:'or_lc',rarity:'orange',unique:true,build:'通',label:'传说·噬血（击杀回2%血）',apply:function(x){x.leech=true;},_s:['剑','符','灵']});
      if(!has('or_cb')) arr.push({id:'or_cb',rarity:'orange',unique:true,build:'通',label:'传说·暴击爆裂（暴击引发小范围爆）',apply:function(x){x.critBoom=true;},_s:['剑','符','灵']});
      if(_hw('windfu') && !has('or_wg')) arr.push({id:'or_wg',rarity:'orange',unique:true,build:'符',label:'传说·乱刃（风羽+2道）',apply:function(x){x.wingExtra=true;},_s:['符']});
      if(_hw('firefu') && !has('or_ff')) arr.push({id:'or_ff',rarity:'orange',unique:true,build:'符',label:'传说·燎原（同放双火域）',apply:function(x){x.fireDouble=true;},_s:['符']});
      if(_hw('earthfu') && !has('or_ep')) arr.push({id:'or_ep',rarity:'orange',unique:true,build:'符',label:'传说·震岳（土去晕·伤害+400%）',apply:function(x){x.earthPure=true;},_s:['符']});
      if(_hw('waterfu') && !has('or_fh')) arr.push({id:'or_fh',rarity:'orange',unique:true,build:'符',label:'传说·冻滞（冰冻延时×2）',apply:function(x){x.frostHold=true;},_s:['符']});
      if(_hw('jiangang') && !has('or_sh')) arr.push({id:'or_sh',rarity:'orange',unique:true,build:'剑',label:'传说·护体扩容（护体上限+2）',apply:function(x){x.shieldCap=(x.shieldCap||3)+2;},_s:['剑']});
      if(_hw('jujian') && !has('or_qk')) arr.push({id:'or_qk',rarity:'orange',unique:true,build:'剑',label:'传说·巨剑震波（落点范围+50%）',apply:function(x){x.quake=true;},_s:['剑']});
      if(!has('or_bw')) arr.push({id:'or_bw',rarity:'orange',unique:true,build:'通',label:'传说·铁壁（减伤+20%）',apply:function(x){x.dmgReduce=Math.min(0.6,(x.dmgReduce||0)+0.2);},_s:['剑','符','灵']});
      if(!has('or_rp')) arr.push({id:'or_rp',rarity:'orange',unique:true,build:'通',label:'传说·收割（击杀累伤+2%）',apply:function(x){x.reap=true;},_s:['剑','符','灵']});
      if(!has('or_rg')) arr.push({id:'or_rg',rarity:'orange',unique:true,build:'通',label:'传说·狂怒（越残血越强）',apply:function(x){x.rage=true;},_s:['剑','符','灵']});
      if(!has('or_dc')) arr.push({id:'or_dc',rarity:'orange',unique:true,build:'通',label:'传说·斩首（对Boss+25%）',apply:function(x){x.decapi=true;},_s:['剑','符','灵']});
      arr.sort(function(a,b){ var av=(a._s||[]).some(function(s){return ev[s];})?0:1; var bv=(b._s||[]).some(function(s){return ev[s];})?0:1; return av-bv; });
      return arr; }
    function killEnemy(e){ var ix=S.enemies.indexOf(e); if(ix<0) return; S.enemies.splice(ix,1); S.kills++; S.meta.stats.kills=(S.meta.stats.kills||0)+1; if(S.player&&S.player.reap){ S.player.atk*=1.02; } S.shake=Math.max(S.shake||0,((e.type==='boss'||e.type==='elite')?3:0)); S.hitstop=Math.max(S.hitstop||0,0.028); for(var _dp=0;_dp<7;_dp++){ S.beams.push({x:e.x+(Math.random()*16-8),y:e.y+(Math.random()*16-8),r:3+Math.random()*3,life:0.3,kind:'death'}); }
      if(S.player&&S.player.leech&&!S.player.noHeal){ S.player.hp=Math.min(S.player.maxHp,(S.player.hp||0)+S.player.maxHp*0.02); }
      if(S.player&&S.player.echoOnKill){ var _te=nearestEnemy(e.x,e.y); if(_te){ S.projectiles.push({x:e.x,y:e.y,tx:_te.x,ty:_te.y,speed:540,life:2,dmg:S.player.atk*0.5,sys:'剑',kind:'sword',pierce:(S.player.pierce||0)}); } }
      if(e.type==='boss'){ S.boss=null; if((S.stage||1)<2){ S.stage=(S.stage||1)+1; S.bossSpawned=false; S.player.hp=Math.min(S.player.maxHp,S.player.hp+S.player.maxHp*0.3); S.bossIntro=1.6; } else { victory(); } return; }
      S.orbs.push({x:e.x,y:e.y,v:(e.type==='elite'?30:6)}); if(Math.random()<0.55) S.orbs.push({x:e.x+10,y:e.y+4,kind:'coin'}); if(Math.random()<0.08) S.orbs.push({x:e.x-10,y:e.y+4,kind:'heart'}); }
    function rollUpgrades(){ var _p=S.player;
      if(S.level%5===0 && S.level>0){
        var _cards=[];
        if(!_p.slots || _p.slots.length<3){ var _b=baseChoiceCards(); for(var _bi=0;_bi<_b.length;_bi++) _cards.push(_b[_bi]); }
        for(var _ei=0;_ei<_p.slots.length;_ei++){ var _sl=_p.slots[_ei]; if(_sl.evo) continue; var _taken={}; for(var _qi=0;_qi<_p.slots.length;_qi++){ var _qs=_p.slots[_qi]; if(_qi!==_ei && _qs.base===_sl.base && _qs.evo) _taken[_qs.evo]=1; } var _subs=SUBOPTS[_sl.base]||[]; for(var _ej=0;_ej<_subs.length;_ej++){ if(_taken[_subs[_ej].id]) continue; _cards.push({kind:'evolve',slotIdx:_ei,subId:_subs[_ej].id,build:_sl.base,rarity:'blue',label:'进化 第'+(_ei+1)+'把·'+_sl.base+'→'+_subs[_ej].name}); } }
        for(var _z=_cards.length-1;_z>0;_z--){ var _r=Math.floor(Math.random()*(_z+1)); var _t=_cards[_z];_cards[_z]=_cards[_r];_cards[_r]=_t; }
        var _out=_cards.slice(0,5);
        if((_p.slots||[]).length<3 && !_out.some(function(u){return u.kind==='addslot';})){ var _bb=baseChoiceCards(); if(_bb.length) _out[_out.length-1]=_bb[0]; }
        if(S.level%10===0){ var _om=orangesAvailable(); if(_om.length){ _out=_out.slice(0,4); _out.push(_om[0]); } }
        if(_out.length) return _out;
      }
      var _hasEvoB=function(b){ return (S.player.slots||[]).some(function(s){ return s.base===b && s.evo; }); };
      var pool=UPGRADES.filter(function(u){ if(u.unique && S.taken && S.taken[u.id]) return false; if(u.id && S.banned && S.banned[u.id]) return false; if(u.evoOnly && !_hasEvoB(u.build)) return false; if(u.id==='sw_pierce' && !(S.player.slots||[]).some(function(x){return x.evo==='feijian'||x.evo==='jujian';})) return false; if(u.rarity==='orange' && !u.curse && (S.level%10!==0 || S.level<10)) return false; if(u.curse && S.level<6) return false; return true; }); var out=[];
      var inv=investCounts(); var _isW=function(b){ return b==='剑'||b==='符'||b==='灵'; };
      var _hasDot=(S.player.slots||[]).some(function(s){return s.evo==='feijian'||s.evo==='firefu'||s.evo==='shuling';}) || (((S.player.buff&&S.player.buff.dot)||0)>0);
      var _isCrit=((S.player.critChance||0)>=0.08)||((S.player.critMult||1.5)>1.5);
      function wt(u){ var w=UPW[u.id]||3; var b=u.build; if(_isW(b)) w*=(inv[b]>0?4:0.3); else w*=1.6; var id=u.id; if(id==='dot_amp') w*=(_hasDot?3:0.5); else if(id==='cr_chance'||id==='cr_dmg') w*=(_isCrit?3:0.6); return w; }
      while(out.length<5 && pool.length){
        var tot=0,i; for(i=0;i<pool.length;i++) tot+=wt(pool[i]);
        var r=Math.random()*tot, acc=0, idx=0;
        for(i=0;i<pool.length;i++){ acc+=wt(pool[i]); if(r<=acc){ idx=i; break; } }
        out.push(pool.splice(idx,1)[0]); }
      // 防"5张全同系"：若5张全是同一武器系，末位替换为通用/身法
      if(out.length===5){ var f=out[0].build; if(_isW(f) && out.every(function(u){return u.build===f;})){ var gen=UPGRADES.filter(function(u){ return u.build&&['体','身法','通'].indexOf(u.build)>=0 && !(u.unique&&S.taken&&S.taken[u.id]); }); if(gen.length) out[4]=gen[Math.floor(Math.random()*gen.length)]; } }
      return out; }
    function applyUpgrade(i){ var u=S.pending[i]; if(!u) return false; if(u.rarity==='orange'){ S.player.orangesGot=(S.player.orangesGot||0)+1; }
      if(u.kind==='addslot'){ addSlot(u.base); }
      else if(u.kind==='evolve'){ var _sl=S.player.slots[u.slotIdx]; if(_sl && !_sl.evo) _sl.evo=u.subId; }
      else { u.apply(S.player); if(u.unique && S.taken){ S.taken[u.id]=1; }
        if(u.id){ S.player.history=S.player.history||[]; S.player.history.push({id:u.id,label:u.label,rarity:u.rarity}); } }
      S.pending.splice(i,1); return true; }
    function endLevel(){ S.pending=[]; S.exp=Math.max(0,(S.exp||0)-(S._need||0)); S._need=0; S.level++;
      if(S.exp>=expNeed()){ S._need=expNeed(); S.pending=rollUpgrades(); S.state='levelup'; } else { S.state='playing'; } }
    function chooseUpgrade(i){ if(applyUpgrade(i)) endLevel(); }
    function rerollLevel(){ if(S.state==='levelup'){ S.pending=rollUpgrades(); } }
    function banUpgrade(id){ if(!id) return; if(!S.banned) S.banned={}; S.banned[id]=1; for(var i=S.pending.length-1;i>=0;i--){ if(S.pending[i].id===id) S.pending.splice(i,1); } if(S.pending.length===0) S.pending=rollUpgrades(); }
    function onDeath(){ S.state='dead'; S.baseCoins=10+Math.floor(S.time)*2+S.kills*3+(S.runCoins||0); S.coins=S.baseCoins; }
    function tick(dt, input){ var _caps={beams:200,projectiles:80,dmgs:60,eproj:60,orbs:120,zones:40}; for(var _k in _caps){ var _arr=S[_k]; if(_arr && _arr.length>_caps[_k]) _arr.splice(0,_arr.length-_caps[_k]); }
      if(S.state!=='playing') return; input=input||{}; dt=Math.min(dt,0.05); S.time+=dt;
      // 符·数量+1 的错帧连发（避免同一帧多道完全重叠→看起来只剩一道）
      if(S.castQ && S.castQ.length){ var p0=S.player;
        for(var _cq=S.castQ.length-1;_cq>=0;_cq--){ var cq=S.castQ[_cq]; cq.t-=dt;
          if(cq.t<=0){ var _wd=WEAPONS[cq.aid]; if(_wd){ curSys=cq.sys; try{ _wd.fire(p0); }catch(e){} } S.castQ.splice(_cq,1); } } }
      S._achT=(S._achT||0)+dt; if(S._achT>0.5){ S._achT=0; try{ checkAch(); }catch(e){} }
      if(S.shake>0)S.shake=Math.max(0,S.shake*Math.pow(0.0008,dt)); if(S.dmgs){ for(var _dm=S.dmgs.length-1;_dm>=0;_dm--){ var _d=S.dmgs[_dm]; _d.life-=dt; _d.y-=34*dt; if(_d.life<=0)S.dmgs.splice(_dm,1); } }
      var p=S.player; var _dotAmp=1+((p.buff&&p.buff.dot)||0);
      if(p.regen>0 && !p.noHeal) p.hp=Math.min(p.maxHp, p.hp+p.regen*dt); if(p.flashT>0) p.flashT-=dt; if(p.atkAnim>0)p.atkAnim-=dt;
      if(hasWeapon('jiangang') && !p.jgBlaze){ p.shieldTimer=(p.shieldTimer||0)+dt; var _sc=p.shieldCap||3; if(p.shieldTimer>=30 && (p.shieldStacks||0)<_sc){ p.shieldStacks=(p.shieldStacks||0)+1; p.shieldTimer=0; } } if(p.shieldFlash>0) p.shieldFlash-=dt;
      if(p.dashCd>0)p.dashCd-=dt; if(p.invuln>0)p.invuln-=dt;
      var dx=(input.right?1:0)-(input.left?1:0), dy=(input.down?1:0)-(input.up?1:0), len=Math.hypot(dx,dy)||1;
      if((dx||dy) && len>0.01){ p.lastDx=dx/len; p.lastDy=dy/len; }
      if(p.dashT>0){ p.dashT-=dt; p.x+=p.dashDx*520*dt; p.y+=p.dashDy*520*dt; }
      else { p.x+=dx/len*p.speed*dt; p.y+=dy/len*p.speed*dt; }
      p.x=Math.max(p.r,Math.min(cfg.W-p.r,p.x)); p.y=Math.max(p.r,Math.min(cfg.H-p.r,p.y));
      var DPSproxy=0; for(var _i=0;_i<(p.slots||[]).length;_i++){ var _sl=p.slots[_i]; var _aid=_sl.evo||BASEMAP[_sl.base]; var _d=WEAPONS[_aid]; if(!_d) continue; var _ec=_d.baseCd/((p.atkSpd||1)*(_d.sys==='剑'?(p.swordSpd||1):1)); DPSproxy+=(p.atk*_d.dmgMul)*(_d.sys==='剑'?swordArcs(p):((_d.sys==='符')?(1+(p.cntTal||0)):(1+(p.cntSpirit||0))))/Math.max(0.1,_ec); } DPSproxy=Math.max(DPSproxy,p.atk);
      if(S.bossIntro>0) S.bossIntro-=dt;
      var bossAt=cfg.BOSS_T;
      if(S.time>=bossAt){
        if(!S.bossSpawned){ S.bossSpawned=true; spawnBoss(Math.min(DPSproxy,900)); S.bossIntro=1.8; }
        S.spawnAcc+=dt; var addTgt=6;
        while(S.enemies.length<addTgt && S.spawnAcc>=0.34){ S.spawnAcc-=0.34; spawnEnemy(DPSproxy,1); }
        if(S.spawnAcc>1) S.spawnAcc=1;
      } else {
        var phase=(S.time<35)?0:1;
        var tgt=cfg.TGT0+(cfg.TGT_MAX-cfg.TGT0)*Math.min(1,S.time/bossAt);
        S.spawnAcc+=dt; var capRate=8;
        while(S.enemies.length<tgt && S.spawnAcc>=1/capRate){ S.spawnAcc-=1/capRate; spawnEnemy(DPSproxy,phase); }
        if(S.spawnAcc>1) S.spawnAcc=1;
        if(phase>=1){ var _en=Math.floor((S.time-35)/12); if(_en>(S.lastElite||0)){ S.lastElite=_en; spawnElite(DPSproxy); } }
      }
      for(var i=0;i<S.enemies.length;i++){ var e=S.enemies[i];
        if(e.bleed>0){ e.bleed-=dt; e.hp-=(e.bleedDps||0)*dt*_dotAmp; if(e.bleed<=0){e.bleedStk=0;e.physVuln=0;} if(e.hp<=0){ killEnemy(e); i--; continue; } }
        if(e.burn>0){ e.burn-=dt; e.hp-=(e.burnDps||0)*dt*_dotAmp; if(e.burn<=0){e.burnStk=0;e.magVuln=0;} if(e.hp<=0){ killEnemy(e); i--; continue; } }
        if(e.poison>0){ e.poison-=dt; e.hp-=(e.poisonDps||0)*dt*_dotAmp; if(e.poison<=0){e.poisonStk=0;e.allVuln=0;} if(e.hp<=0){ killEnemy(e); i--; continue; } }
        var spd=e.speed*((e.slow>0)?0.4:1); if(e.slow>0) e.slow-=dt;
        if(e.hitT>0)e.hitT-=dt; if(e.atkT>0)e.atkT-=dt;
        var ex=p.x-e.x, ey=p.y-e.y, d=Math.hypot(ex,ey)||1;
        if(e.type==='boss'){ var spd2=e.speed; e.x+=ex/d*spd2*dt; e.y+=ey/d*spd2*dt; if(e.hp/e.maxHp<0.5) e.phase=2; e.skillCd=(e.skillCd||0)-dt; if(e.skillCd<=0){ e.skillCd=(e.phase===2?2.0:3.2); e.atkT=0.85; bossSkill(e,p); } }
        else if(e.stun>0||e.freeze>0){ if(e.stun>0)e.stun-=dt; if(e.freeze>0){ e.freeze-=dt; } }
        else if(e.type==='archer'){ if(d>200){ e.x+=ex/d*spd*dt; e.y+=ey/d*spd*dt; } else if(d<150){ e.x-=ex/d*spd*0.7*dt; e.y-=ey/d*spd*0.7*dt; } e.shootCd=(e.shootCd||0)-dt; if(e.shootCd<=0 && d<270){ e.shootCd=1.3; e.atkT=0.5; var tn=d||1; S.eproj.push({x:e.x,y:e.y,vx:ex/tn*180,vy:ey/tn*180,dmg:e.dmg,life:2.2}); } }
        else if(e.type==='elite'){ if(d>e.r+p.r+4){ e.x+=ex/d*spd*dt; e.y+=ey/d*spd*dt; } e.slamCd=(e.slamCd||2.5)-dt; var _SR=e.slamR||112; if(e.slamCd<=0){ e.slamCd=3.4; e.atkT=0.75; if(d<=_SR+p.r){ hurtPlayer(e.dmg*1.6); } S.beams.push({x:e.x,y:e.y,r:_SR,life:0.5,kind:'slam'}); } }
        else { e.x+=ex/d*spd*dt; e.y+=ey/d*spd*dt; }
        if(d<e.r+p.r){ e.atkT=0.45; var _bl=hurtPlayer(e.dmg*dt*2,true); if(!_bl && p.reflect){ e.hp-=e.dmg*dt*2*p.reflect*3; if(e.hp<=0){ killEnemy(e); i--; } } } }
      // 轻量分离：敌人重叠时互相推开(防穿模堆叠)
      for(var si=0;si<S.enemies.length;si++){ for(var sj=si+1;sj<S.enemies.length;sj++){ var ea=S.enemies[si],eb=S.enemies[sj]; var sdx=eb.x-ea.x,sdy=eb.y-ea.y,sd=Math.hypot(sdx,sdy),minD=(ea.r+eb.r)*0.9; if(sd>0.01&&sd<minD){ var push=(minD-sd)*0.3/sd; ea.x-=sdx*push; ea.y-=sdy*push; eb.x+=sdx*push; eb.y+=sdy*push; } } }
      for(var q=S.eproj.length-1;q>=0;q--){ var epj=S.eproj[q]; epj.x+=epj.vx*dt; epj.y+=epj.vy*dt; epj.life-=dt;
        if(Math.hypot(epj.x-p.x,epj.y-p.y)<p.r+5){ hurtPlayer(epj.dmg); epj.life=-1; }
        if(epj.life<=0||epj.x<-30||epj.x>cfg.W+30||epj.y<-30||epj.y>cfg.H+30) S.eproj.splice(q,1); }
      for(var zi=S.zones.length-1;zi>=0;zi--){ var zn2=S.zones[zi]; zn2.life-=dt; zn2.tick=(zn2.tick||0)+dt; if(zn2.tick>=0.4){ zn2.tick=0; for(var ei2=S.enemies.length-1;ei2>=0;ei2--){ var ee2=S.enemies[ei2]; if(Math.hypot(ee2.x-zn2.x,ee2.y-zn2.y)<=zn2.r){ enemyHit(ee2,zn2.dmg*calcMult(zn2.sys||'符',zn2.elem),false); if(zn2.status) applyStatus(ee2,zn2.status); if(ee2.hp<=0) killEnemy(ee2); } } } if(zn2.life<=0) S.zones.splice(zi,1); }
      for(var bi=S.beams.length-1;bi>=0;bi--){ S.beams[bi].life-=dt; if(S.beams[bi].life<=0) S.beams.splice(bi,1); }
      for(var oi=S.orbs.length-1;oi>=0;oi--){ var ob=S.orbs[oi]; var ox=p.x-ob.x, oy=p.y-ob.y, od=Math.hypot(ox,oy)||1;
        if(od<130){ var mv=Math.min(od,320*dt); ob.x+=ox/od*mv; ob.y+=oy/od*mv; }
        if(od<p.r+12){ if(ob.kind==='coin'){ S.runCoins=(S.runCoins||0)+1; S.orbs.splice(oi,1); continue; } if(ob.kind==='heart'){ S.player.hp=Math.min(S.player.maxHp,S.player.hp+S.player.maxHp*0.12); S.orbs.splice(oi,1); continue; } S.exp+=ob.v; S.orbs.splice(oi,1); if(S.state==='playing' && S.exp>=expNeed()){ S._need=expNeed(); S.pending=rollUpgrades(); S.state='levelup'; } } }
      for(var ci=0;ci<S.companions.length;ci++){ var c=S.companions[ci]; if(c.x===undefined){ c.x=p.x+40; c.y=p.y; } c.cd=(c.cd||0)-dt;
        if(c.type==='beast'||c.type==='pet'){ var be=nearestEnemy(c.x,c.y); if(be){ var ang=Math.atan2(be.y-c.y,be.x-c.x); var sp=(c.type==='pet'?120:150); c.x+=Math.cos(ang)*sp*dt; c.y+=Math.sin(ang)*sp*dt; if(Math.hypot(be.x-c.x,be.y-c.y)<be.r+16 && c.cd<=0){ if(c.type==='beast'){ enemyHit(be,p.atk*3.40*calcMult('灵'),true,'phys'); applyStatus(be,{bleed:2,bleedDps:p.atk*0.22}); S.beams.push({x:be.x,y:be.y,r:30,life:0.16,kind:'beastclaw'}); emitSpiritQi(p,be.x,be.y); } else { enemyHit(be,p.atk*0.7*calcMult('灵'),true,'magic'); aoe(be.x,be.y,56,p.atk*1.00,null,'灵',null,be); } c.cd=(c.type==='pet'?0.6:0.5)/(p.compSpd||1); if(be.hp<=0) killEnemy(be); } } }
        else { c.angle+=dt*1.6; c.x=p.x+Math.cos(c.angle)*60; c.y=p.y+Math.sin(c.angle)*60; if(c.cd<=0){ curSys='灵'; curElem=(S.player.compElem||null); if(c.type==='tree'){ var _ts={poison:3,poisonDps:p.atk*0.24}; if(S.player.compElem==='fire'){ _ts.burn=2; _ts.burnDps=p.atk*0.20; } aoe(c.x,c.y,92,p.atk*1.35,_ts); emitSpiritQi(p,c.x,c.y); c.cd=0.95/(p.compSpd||1); } else { var ne=nearestEnemy(c.x,c.y); if(ne){ var prof=qilingMimic(S.player); var _st=qilingStatus(prof.debuff,p); enemyHit(ne,p.atk*4.70*calcMult('灵',prof.elem),true,'magic'); aoe(ne.x,ne.y,46,p.atk*0.65,null,'灵',prof.elem,ne); if(_st)applyStatus(ne,_st); if(prof.debuff==='knock'){ var kx=ne.x-c.x,ky=ne.y-c.y,kd=Math.hypot(kx,ky)||1; ne.x+=kx/kd*14; ne.y+=ky/kd*14; } emitSpiritQi(p,ne.x,ne.y); S.beams.push({x:ne.x,y:ne.y,r:72,life:0.25,kind:'thunder'}); if(ne.hp<=0) killEnemy(ne); c.cd=0.85/(p.compSpd||1); } } } } }
      // 武器系统：遍历 3 槽，各槽按(基础/进化后)武器开火
      for(var wi=0;wi<(p.slots||[]).length;wi++){ var sl=p.slots[wi]; var aid=sl.evo||BASEMAP[sl.base]; var wd=WEAPONS[aid]; if(!wd) continue; sl.t=(sl.t||0)+dt;
        var wcd=wd.baseCd/((p.atkSpd||1)*(wd.sys==='剑'?(p.swordSpd||1):1)*((wd.sys==='符')?(p.talismanSpd||1):1));
        curSys=wd.sys; curElem=(wd.elem||({firefu:'fire',waterfu:'water',windfu:'wind',earthfu:'earth',thunderfu:'thunder'}[aid]||null));
        var _pj=S.projectiles.length, _zj=S.zones.length;
        if(sl.t>=wcd){ sl.t=0; var _casts=(wd.sys==='符')?(1+(p.cntTal||0)):1;
          try{ wd.fire(p); }catch(err){}
          for(var _cst=1;_cst<_casts;_cst++){ S.castQ.push({aid:aid,sys:wd.sys,t:0.08*_cst,slot:wi}); }
          p.atkAnim=0.18; var _tgt=nearestEnemy(p.x,p.y); if(_tgt) p.atkAng=Math.atan2(_tgt.y-p.y,_tgt.x-p.x); for(var _q=_pj;_q<S.projectiles.length;_q++){ S.projectiles[_q].sys=curSys; S.projectiles[_q].elem=curElem; } for(var _z2=_zj;_z2<S.zones.length;_z2++){ S.zones[_z2].sys=curSys; S.zones[_z2].elem=curElem; } }
        if(sl.base==='灵'){ var _ct=spiritType(sl), _cn=1+(p.cntSpirit||0);
          for(var _cx=0;_cx<_cn;_cx++) ensureComp(wi*10+_cx,_ct);
          } }
      for(var j=S.projectiles.length-1;j>=0;j--){ var pr=S.projectiles[j]; if(pr.homing && S.enemies.length){ var hn=null,hd=1e9; for(var hh=0;hh<S.enemies.length;hh++){ var he=S.enemies[hh]; var hdd=Math.hypot(he.x-pr.x,he.y-pr.y); if(hdd<hd){hd=hdd;hn=he;} } if(hn){ pr.tx=hn.x; pr.ty=hn.y; } } var pdx=pr.tx-pr.x,pdy=pr.ty-pr.y,pd=Math.hypot(pdx,pdy)||1; pr.x+=pdx/pd*pr.speed*dt; pr.y+=pdy/pd*pr.speed*dt; pr.life-=dt;
        for(var k=S.enemies.length-1;k>=0;k--){ var en=S.enemies[k]; if(Math.hypot(en.x-pr.x,en.y-pr.y)<en.r+6){ enemyHit(en,pr.dmg*calcMult(pr.sys,pr.elem),true,_cat(pr.sys)); if(pr.bleed) applyStatus(en,{bleed:2,bleedDps:pr.bleed}); if(pr.kind==='greatsword'&&S.player.greatswordBleed) applyStatus(en,{bleed:2,bleedDps:S.player.atk*0.15}); if(pr.sys==='剑'&&S.player.swordBurn) applyStatus(en,{burn:2,burnDps:S.player.atk*0.4}); if(pr.aoe) aoe(pr.x,pr.y,pr.aoe,pr.dmg*0.6,null,pr.sys,pr.elem,en); if(pr.knock){ var kx=en.x-pr.x,ky=en.y-pr.y,kd=Math.hypot(kx,ky)||1; en.x+=kx/kd*pr.knock; en.y+=ky/kd*pr.knock; S.beams.push({x:en.x,y:en.y,r:14,life:0.18,kind:'knock'}); } if(pr.pierce&&pr.pierce>0){ pr.pierce--; } else { pr.life=-1; } if(en.hp<=0) killEnemy(en); break; } }
        if(pr.life<=0) S.projectiles.splice(j,1); }
      if(p.hp<=0){ p.hp=0; onDeath(); }
    }
    function adShow(kind,onReward,onFail){ if((S.adShown||0)>=4){ onFail&&onFail(); return; } function _ok(){ S.adShown=(S.adShown||0)+1; onReward&&onReward(); } try{ if(root.AdAdapter&&root.AdAdapter.isReal&&root.AdAdapter.isReal()&&root.AdAdapter.showRewarded){ root.AdAdapter.showRewarded(kind,{onReward:_ok,onFail:onFail}); } else { _ok(); } }catch(e){ onFail&&onFail(); } }
    function requestRevive(onFailStay){ adShow('revive',function(){ S.reviveUsed=true; S.player.hp=Math.floor(S.player.maxHp*0.5); S.state='playing'; }, function(){ onFailStay&&onFailStay(); }); }
    function addExp(n){ S.meta.totalExp=(S.meta.totalExp||0)+Math.max(0,(n|0)); var _lv=Math.floor(S.meta.totalExp/100); S.meta.pts=(S.meta.pts||0)+Math.max(0,_lv-(S.meta.level||0)); S.meta.level=_lv; persist(); }
    function bankBase(){ if(S.banked) return; S.banked=true; addExp(S.baseCoins||0); }
    function requestDouble(){ adShow('double',function(){ if(!S.doubled){ S.doubled=true; addExp(S.baseCoins||0); S.coins=(S.baseCoins||0)*2; } finishRun(); }, function(){ finishRun(); }); }
    function finishRun(){ bankBase(); S.state='settle'; }
    function persist(){ try{ S.meta.v=(typeof META_VER!=='undefined'?META_VER:2); store.storage.setItem('xxl_meta', JSON.stringify(S.meta)); }catch(e){} }
    var ACH=[ {id:'a_k10',n:'初出茅庐',d:'累计击杀 10 只'}, {id:'a_k100',n:'百妖斩',d:'累计击杀 100 只'}, {id:'a_k500',n:'千妖辟易',d:'累计击杀 500 只'}, {id:'a_lv10',n:'十级突破',d:'单局达到 10 级'}, {id:'a_lv20',n:'二十级',d:'单局达到 20 级'}, {id:'a_boss',n:'首斩妖王',d:'击败第一关 Boss'}, {id:'a_win',n:'出山',d:'通关（两关）'}, {id:'a_orange',n:'传说在手',d:'拿到任意橙色词条'}, {id:'a_coin',n:'富甲一方',d:'单局金币达 100'}, {id:'a_hard',n:'道心坚定',d:'困难难度通关'} ];
    function achList(){ return ACH.map(function(a){ return {id:a.id,name:a.n,desc:a.d,got:!!(S.meta.ach&&S.meta.ach[a.id])}; }); }
    function _achDone(id){ return !!(S.meta.ach&&S.meta.ach[id]); }
    function checkAch(){ var st=S.meta.stats||{kills:0,victories:0}; var got=false;
      function u(id,cond){ if(!_achDone(id) && cond){ if(!S.meta.ach) S.meta.ach={}; S.meta.ach[id]=1; var nm=id; for(var i=0;i<ACH.length;i++) if(ACH[i].id===id) nm=ACH[i].n; S.achToast={n:nm,life:2.6}; got=true; } }
      u('a_k10', st.kills>=10); u('a_k100', st.kills>=100); u('a_k500', st.kills>=500);
      u('a_lv10',(S.level||1)>=10); u('a_lv20',(S.level||1)>=20);
      u('a_boss',(S.stage||1)>=2); u('a_win', st.victories>=1);
      u('a_orange', !!(S.player&&S.player.orangesGot)); u('a_coin',(S.runCoins||0)>=100);
      u('a_hard', st.victories>=1 && S._hardWin===true);
      if(got) persist(); }
    function charsList(){ var st=S.meta.stats||{kills:0,victories:0}; return [
      {id:'swordsman',name:'剑客',base:'剑',desc:'初始武器·剑 · 剑系伤害 +5% · 近身劈砍、贴脸换命',unlock:true},
      {id:'fushi',    name:'符师',base:'符',desc:'初始武器·符 · 符系伤害 +8% · 远程投放、范围消耗',unlock:true},
      {id:'lingmei',  name:'灵媒',base:'灵',desc:'初始武器·灵 · 灵仆攻速+15% 灵伤+5% · 灵仆代打、本体走位',unlock:true} ]; }
    function charBase(id){ var l=charsList(); for(var i=0;i<l.length;i++) if(l[i].id===id) return l[i].base||'剑'; return '剑'; }
    function setDiff(d){ S.meta.diff=(d==='hard'?'hard':'normal'); persist(); }
    function spendTalent(id){ var nd=null; for(var i=0;i<TALENT_TREE.length;i++){ if(TALENT_TREE[i].id===id){ nd=TALENT_TREE[i]; break; } } if(!nd) return false; if((S.meta.pts||0)<=0) return false; if(!S.meta.tree) S.meta.tree={}; var lv=S.meta.tree[id]||0; if(lv>=nd.max) return false; if(!nd.req.every(function(r){ return (S.meta.tree[r.id]||0)>=r.lv; })) return false; S.meta.tree[id]=lv+1; S.meta.pts--; persist(); return true; }
    function talentNodes(){ var tr=S.meta.tree||{}; return TALENT_TREE.map(function(nd){ var lv=tr[nd.id]||0; var ready=(lv<nd.max)&&nd.req.every(function(r){ return (tr[r.id]||0)>=r.lv; }); return {id:nd.id,name:nd.name,desc:nd.desc,level:lv,max:nd.max,ready:ready}; }); }
    function restart(){ persist(); S.state='menu'; }
    function dash(){ var p=S.player; if(!p||S.state!=='playing'||p.dashCd>0) return false; var ddx=p.lastDx||0, ddy=p.lastDy||-1, dl=Math.hypot(ddx,ddy)||1; p.dashDx=ddx/dl; p.dashDy=ddy/dl; p.dashT=0.16; p.invuln=0.35; p.dashCd=2.2; S.beams.push({x:p.x,y:p.y,r:30,life:0.25,kind:'dash'}); return true; }
    return { S:S, get state(){return S.state;}, startRun:startRun, rerollLevel:rerollLevel, banUpgrade:banUpgrade, tick:tick, chooseUpgrade:chooseUpgrade, applyUpgrade:applyUpgrade, endLevel:endLevel, dash:dash,
      _allCards:function(){ return UPGRADES.concat(orangesAvailable()); },
      requestRevive:requestRevive, requestDouble:requestDouble, finishRun:finishRun, restart:restart, expNeed:expNeed, spendTalent:spendTalent, talentNodes:talentNodes, achList:achList, charsList:charsList, charBase:charBase, setDiff:setDiff, _onDeath:onDeath };
  }
  root.createEngine = createEngine;
})(typeof window!=='undefined'?window:globalThis);
