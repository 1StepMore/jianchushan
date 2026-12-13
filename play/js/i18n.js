/* i18n.js —— 中英双语（英文优先用于海外平台，中文保留原味）
 *
 * 为什么不逐个改调用点：全库 300+ 条中文散落在 HTML 拼接、canvas fillText、引擎数据里，
 * 逐处替换既慢又容易漏。这里用「短语替换表 + 三个渲染钩子」：
 *   ① CanvasRenderingContext2D.prototype.fillText —— 覆盖所有 canvas 文字
 *   ② MutationObserver 监听 DOM —— 覆盖 innerHTML/模板字符串生成的界面
 *   ③ document.title
 * 替换按短语长度降序进行，长句优先，避免「妖王」先被替换导致「妖王·赤炎」翻不全。
 *
 * 语言选择：?lang=en / ?lang=zh 显式指定；否则 navigator.language 以 zh 开头用中文，其余英文。
 */
(function () {
  'use strict';

  var ZH = [
    // ===== 界面骨架 =====
    ['出山 · 新手引导', 'Chu Shan · Tutorial'],
    ['出山 · 竖屏切片', 'Chu Shan · Vertical Slice'],
    ['竖屏垂直切片 · 试用核心循环', 'Vertical slice · try the core loop'],
    ['WASD/方向键 或 触摸拖动移动 · 自动攻击', 'WASD / arrows or drag to move · auto-attack'],
    ['拖动屏幕 / WASD 移动，角色', 'Drag or WASD to move; your hero'],
    ['吃绿色菱形', 'grab green gems'],
    ['5 级补第二把武器 / 进化，10 级必出', 'Lv5 unlocks a 2nd weapon / evolution, Lv10 guaranteed'],
    ['可在升级页换"多选1张"，血包 ❤ 回血', 'buys "pick 1 more card" on level-up, ❤ heals'],
    ['共两关 Boss；血量低于 30% 屏幕泛红警示', 'two Boss stages; screen turns red below 30% HP'],
    ['点道途即开局 · 每5级补槽/进化 · 上限3把', 'pick a path to start · +1 slot/evolution every 5 lv · 3 weapons max'],
    ['升级，每级三选一词条', 'level up: choose 1 of 3 upgrades'],
    ['选择道途（= 初始武器，名字与打法一致）', 'Choose a path (= starting weapon; name matches playstyle)'],
    ['遭遇即录 · 未遇者唯余剪影', 'Recorded on encounter · unmet ones stay silhouettes'],
    ['本局广告已用完', 'No ads left this run'],
    ['本局结算', 'Run results'],
    ['本局灵力', 'Run EXP'],
    ['本局金币', 'Run gold'],
    ['看广告双倍', 'Watch ad: double'],
    ['看广告复活（半血）', 'Watch ad: revive (50% HP)'],
    ['看广告 · 多选1', 'Watch ad · pick 1'],
    ['花60金币 · 多选1 张', 'Spend 60 gold · pick 1'],
    ['点一下播激励视频→回调发奖', 'Tap to play a rewarded ad → callback grants reward'],
    ['重roll 换一批', 'Reroll cards'],
    ['重roll', 'Reroll'],
    ['重开本局', 'Restart run'],
    ['返回山门', 'Back to gate'],
    ['回主菜单', 'Main menu'],
    ['回图鉴', 'Bestiary'],
    ['妖异录 · 图鉴', 'Bestiary'],
    ['妖异录', 'Bestiary'],
    ['道消身陨', 'You fell'],
    ['通关胜利！', 'Victory!'],
    ['获得灵力', 'EXP gained'],
    ['境界点', 'Realm pts'],
    ['点 + 加天赋，下局生效', 'tap + to spend (applies next run)'],
    ['成就解锁', 'Achievement'],
    ['🔊', '🔊'],
    ['音效：开', 'SFX: on'],
    ['音效：关', 'SFX: off'],
    ['震动：开', 'Shake: on'],
    ['震动：关', 'Shake: off'],
    ['色盲模式：开', 'Color-blind: on'],
    ['色盲模式：关', 'Color-blind: off'],
    ['色盲模式', 'Color-blind'],
    ['音效', 'SFX'],
    ['震动', 'Shake'],
    ['暂停', 'Pause'],
    ['开始', 'Start'],
    ['继续', 'Continue'],
    ['返回', 'Back'],
    ['重开', 'Restart'],
    ['结算', 'Settle'],
    ['确认', 'OK'],
    ['普通', 'Normal'],
    ['困难', 'Hard'],
    ['禁', 'Ban'],
    ['未遇之妖', 'Unmet'],
    ['橙色词条', 'Legendary'],
    ['（未装备）', '(none equipped)'],
    ['（本局还没选过词条）', '(no upgrades yet this run)'],
    ['运存出错', 'Runtime error'],
    ['运行出错（点击重载）', 'Runtime error (tap to reload)'],
    ['Promise 未捕获', 'Unhandled promise'],
    ['见浮光而不知其来，则精魅已在侧。', 'See a glimmer you cannot trace — the spirit is already beside you.'],
    ['正在搬运山门…', 'Loading the mountain gate…'],
    ['复制诊断 / Copy', 'Copy'],
    ['复制诊断', 'Copy'],
    ['复制失败，手动选字', 'Copy failed — select manually'],
    ['已复制 ✓', 'Copied ✓'],
    ['收起 / Hide', 'Hide'],
    ['收起', 'Hide'],
    // ===== 角色/道途/资源 =====
    ['出山', 'Chu Shan'],
    ['剑客', 'Swordsman'],
    ['符师', 'Talisman Adept'],
    ['灵媒', 'Spirit Medium'],
    ['初始剑', 'Start: Sword'],
    ['初始符', 'Start: Sigil'],
    ['初始灵', 'Start: Spirit'],
    ['金币', 'gold'],
    ['灵力', 'EXP'],
    ['成就', 'Achievements'],
    ['天赋', 'talents'],
    ['图鉴', 'Bestiary'],
    ['妖异', 'Foes'],
    // ===== HUD 数值行 =====
    ['· 每秒回血', '· HP/s'],
    ['· 击杀回血', '· lifesteal'],
    ['· 伤害反弹', '· reflect'],
    ['· 元素加成', '· element bonus'],
    ['· 状态(DOT)伤害', '· DoT damage'],
    ['· 暴击伤害 ×', '· crit dmg ×'],
    ['· 暴击率', '· crit chance'],
    ['· 攻速 ×', '· atk spd ×'],
    ['· 攻击力', '· attack'],
    ['· 移速', '· move spd'],
    ['· 穿透', '· pierce'],
    ['· 减伤', '· dmg reduction'],
    ['· 生命', '· HP'],
    ['· 护体', '· guard'],
    ['· 通用：伤害 ×', '· generic: damage ×'],
    ['· 剑：单道 ×', '· Sword: single ×'],
    ['· 符：单道 ×', '· Talisman: single ×'],
    ['· 灵：单个 ×', '· Spirit: single ×'],
    ['· 第', '· stage'],
    ['· 本局金币', '· run gold'],
    ['⚔ 攻击：', '⚔ ATK: '],
    ['✦ 特色：', '✦ Trait: '],
    ['典籍：', 'Lore: '],
    ['槽：', 'slots: '],
    ['突破！选择', 'Level up! Choose'],
    ['选择', 'Choose'],
    ['经验', 'EXP'],
    ['境界', 'Realm'],
    ['妖王现身', 'Demon King appears'],
    ['妖王', 'Demon King'],
    ['大妖·据山口', 'Great demon · holds the pass'],
    ['小兽·群行', 'Beast · prowls in packs'],
    ['山林·无形', 'Mountain spirit · formless'],
    ['山精·远袭', 'Sprite · ranged'],
    ['精英·一怒动地', 'Elite · earthshaker'],
    ['草木·守林', 'Flora · warden'],
    ['半血入狂，多段压迫', 'Enrages at half HP, relentless combos'],
    ['蓄地裂 · 一击震地 ＋ 近身撕咬', 'Charges ground-split · slam + bite'],
    ['炎矢 / 召妖 / 震地（三式循环）', 'Flame bolt / summon / quake (cycling)'],
    ['吐天地精华光球 · 贴身即遁走', 'Spits essence orbs · flees when closed in'],
    ['直线冲锋 · 撕咬', 'Straight charge · bite'],
    ['高速缠击', 'Fast harrying strikes'],
    ['缓行碾压', 'Slow crushing advance'],
    ['高血爆发，地裂范围伤害', 'High HP burst, ground-split AoE'],
    ['远程消耗，逼人近身缠斗', 'Chip damage, forces you into melee'],
    ['最快近战，成群突进以势压人', 'Fastest melee, pack rushes'],
    ['数目最多、移速极快，触之即缠', 'Most numerous, very fast, entangles on touch'],
    ['血厚如墙，挡住去路', 'Wall of HP, blocks the path'],
    ['变大一号', 'One size bigger'],
    ['最近的妖物', 'Nearest foe'],
    ['直线冲锋', 'Straight charge'],
    ['扑咬', 'Pounce'],
    ['打到了', 'Hit'],
    // ===== 妖怪名录 =====
    ['妖狼·狰', 'Dire Wolf · Zheng'],
    ['木魅·老树精', 'Tree Wraith · Old Root'],
    ['游魂·魑魅', 'Wandering Soul · Chimei'],
    ['精魅·吐珠', 'Sprite · Orb Spitter'],
    ['赤魃·鬼将', 'Red Drought · Ghost General'],
    ['妖王·赤炎', 'Demon King · Chiyan'],
    ['兽灵', 'Beast spirit'],
    ['器灵', 'Weapon spirit'],
    ['树灵', 'Tree spirit'],
    // ===== 武器/流派 =====
    ['基础剑·挥砍', 'Basic Sword · Slash'],
    ['基础符·符箓', 'Basic Talisman · Sigil'],
    ['飞剑', 'Flying Sword'],
    ['巨剑', 'Greatsword'],
    ['剑罡', 'Sword Aura'],
    ['剑刃', 'Blade'],
    ['火符', 'Fire Talisman'],
    ['水符', 'Water Talisman'],
    ['风符', 'Wind Talisman'],
    ['土符', 'Earth Talisman'],
    ['雷符', 'Thunder Talisman'],
    ['御剑', 'Sword Path'],
    ['护体', 'Guard Path'],
    ['身法', 'Mobility Path'],
    ['召灵', 'Summon Path'],
    ['多选1张', 'pick 1 more'],
    ['自动攻击', 'Auto attack'],
    ['冲刺', 'Dash'],
    ['道途', 'Path'],
    // ===== 引擎数据（卡牌/成就/妖怪/诅咒）=====
    ["5张全同系", "All 5 same school"],
    ["二十级", "Level 20"],
    ["传说·万剑齐发（飞剑+2道）", "Legendary · Myriad Swords (Flying Sword +2)"],
    ["传说·乱刃（风羽+2道）", "Legendary · Blade Storm (Wind Feather +2)"],
    ["传说·以彼之道（受伤反弹35%）", "Legendary · Retribution (reflect 35%)"],
    ["传说·冻滞（冰冻延时×2）", "Legendary · Deep Freeze (freeze ×2)"],
    ["传说·剑意回响（击杀时对最近敌追加一次 50% 剑气）", "Legendary · Echo Blade (on kill, 50% slash)"],
    ["传说·剧毒速发（DOT每次叠2层·上限+5）", "Legendary · Virulent (DoT x2, cap +5)"],
    ["传说·噬血（击杀回2%血）", "Legendary · Bloodthirst (heal 2% on kill)"],
    ["传说·处决（非Boss残血<15%秒杀）", "Legendary · Execute (non-boss under 15% dies)"],
    ["传说·巨剑震波（落点范围+50%）", "Legendary · Shockwave (AoE +50%)"],
    ["传说·护体扩容（护体上限+2）", "Legendary · Bulwark (guard cap +2)"],
    ["传说·收割（击杀累伤+2%）", "Legendary · Reaper (+2% dmg per kill)"],
    ["传说·斩首（对Boss+25%）", "Legendary · Decapitate (+25% vs boss)"],
    ["传说·暴击爆裂（暴击引发小范围爆）", "Legendary · Crit Burst (crits explode)"],
    ["传说·焚天火海（火域范围+50%）", "Legendary · Inferno (fire zone +50%)"],
    ["传说·熵增（DOT叠加上限5→20）", "Legendary · Entropy (DoT cap 5 to 20)"],
    ["传说·燎原（同放双火域）", "Legendary · Wildfire (double fire zones)"],
    ["传说·狂怒（越残血越强）", "Legendary · Fury (stronger at low HP)"],
    ["传说·疾风（风不再击退·伤害+400%）", "Legendary · Gale (no knockback, dmg +400%)"],
    ["传说·破冰（水不再减速冰冻·伤害+400%）", "Legendary · Icebreak (no slow, dmg +400%)"],
    ["传说·罡气外放（弃护体·范围+1000%）", "Legendary · Aura Release (range +1000%)"],
    ["传说·血染重剑（巨剑命中施流血）", "Legendary · Bleeding Blade (greatsword bleeds)"],
    ["传说·裂空巨剑（一次3道·各60%）", "Legendary · Rift Cleave (3 swings, 60% each)"],
    ["传说·铁壁（减伤+20%）", "Legendary · Iron Wall (dmg -20%)"],
    ["传说·雷链延展（链数+2）", "Legendary · Chain (+2 links)"],
    ["传说·雷霆贯顶（雷优先劈妖王）", "Legendary · Thunderfall (hits boss first)"],
    ["传说·震岳（土去晕·伤害+400%）", "Legendary · Mountainfall (dmg +400%)"],
    ["传说专精·万剑归宗（剑系伤害大增）", "Legendary Spec · Sword Origin"],
    ["传说专精·元素共鸣（符系伤害大增）", "Legendary Spec · Resonance"],
    ["传说专精·灵契（灵系伤害大增）", "Legendary Spec · Spirit Pact"],
    ["传说在手", "Legendary in hand"],
    ["传说联动·元素灵体（召唤物带灼烧）", "Legendary Combo · Elemental Body (pets burn)"],
    ["传说联动·引火（飞剑优先打灼烧敌）", "Legendary Combo · Kindle (swords hit burning)"],
    ["传说联动·心剑相契（召唤物带剑气）", "Legendary Combo · Mind Blade (pets slash)"],
    ["传说联动·烈焰剑（飞剑命中灼烧·可叠）", "Legendary Combo · Flame Sword (burn stacks)"],
    ["体魄", "Vigor"],
    ["全·伤害 +8%", "All · dmg +8%"],
    ["兽灵", "Beast Spirit"],
    ["减伤 +8%", "Dmg -8%"],
    ["减伤+6%/级（需体魄2）", "Dmg -6%/lv (needs Vigor 2)"],
    ["击败第一关 Boss", "Defeat stage 1 boss"],
    ["初出茅庐", "First Steps"],
    ["初始武器·剑 · 剑系伤害 +5% · 近身劈砍、贴脸换命", "Start: Sword · +5% sword dmg · close-range slashes"],
    ["初始武器·灵 · 灵仆攻速+15% 灵伤+5% · 灵仆代打、本体走位", "Start: Spirit · pets +15% spd · pets fight, you dodge"],
    ["初始武器·符 · 符系伤害 +8% · 远程投放、范围消耗", "Start: Sigil · +8% sigil dmg · ranged AoE"],
    ["剑·伤害 +20%", "Sword dmg +20%"],
    ["剑·剑气 +1 道（追加的剑气 60% 伤害，原有剑气不减）", "Sword · +1 slash (60% dmg each)"],
    ["剑·攻速 +18%（仅剑）", "Sword spd +18%"],
    ["剑·穿透 +1 目标", "Sword pierce +1"],
    ["十级突破", "Level 10"],
    ["千妖辟易", "Thousandfold"],
    ["单局达到 10 级", "Reach lv10 in one run"],
    ["单局达到 20 级", "Reach lv20 in one run"],
    ["单局金币达 100", "100 gold in one run"],
    ["器灵", "Weapon Spirit"],
    ["回春", "Rejuvenate"],
    ["困难难度通关", "Clear on Hard"],
    ["土符", "Earth Talisman"],
    ["基础剑·挥砍", "Basic Sword · Slash"],
    ["基础攻击 +4（全武器通用，非某系）", "Base atk +4 (all weapons)"],
    ["基础灵", "Basic Spirit"],
    ["基础符·符箓", "Basic Talisman · Sigil"],
    ["妖王·噬雷", "Demon King · Thunderdevour"],
    ["妖王·赤炎", "Demon King · Chiyan"],
    ["富甲一方", "Wealthy"],
    ["巨剑", "Greatsword"],
    ["悟道", "Enlightenment"],
    ["把·", "×"],
    ["拿到任意橙色词条", "Get any legendary"],
    ["攻击+10%/级（需锋锐3）", "Atk +10%/lv (needs Edge 3)"],
    ["攻击+3", "Atk +3"],
    ["攻速+5%", "Atk spd +5%"],
    ["暴伤+20%/级（需悟道1）", "Crit dmg +20%/lv (needs Enlight 1)"],
    ["暴击伤害 +20%", "Crit dmg +20%"],
    ["暴击率 +8%", "Crit chance +8%"],
    ["暴击率+8%/级（需迅捷2）", "Crit +8%/lv (needs Haste 2)"],
    ["暴击", "Crit"],
    ["树灵", "Tree Spirit"],
    ["每秒回血 +1", "+1 HP/s"],
    ["每秒回血+1/级（需体魄2）", "+1 HP/s per lv (needs Vigor 2)"],
    ["水符", "Water Talisman"],
    ["火符", "Fire Talisman"],
    ["灵·伤害 +20%", "Spirit dmg +20%"],
    ["灵·攻速 +15%", "Spirit spd +15%"],
    ["灵·灵仆 +1 只（单个伤害 62%，总量 +25%）", "Spirit · +1 pet (62% each, total +25%)"],
    ["灵·灵仆体型 +15%（判定更大更稳）", "Spirit · pets +15% size"],
    ["灵媒", "Spirit Medium"],
    ["状态伤害(流/毒/烧) +12%", "DoT dmg (bleed/poison/burn) +12%"],
    ["生命 +20", "HP +20"],
    ["生命+15%/级（需体魄3）", "HP +15%/lv (needs Vigor 3)"],
    ["生命+20", "HP +20"],
    ["疾行", "Swift"],
    ["百妖斩", "Hundred Slain"],
    ["直刺剑气", "Piercing Slash"],
    ["破军", "Formation Breaker"],
    ["破妄", "Illusion Breaker"],
    ["移速 +12%", "Move spd +12%"],
    ["移速+8%", "Move spd +8%"],
    ["符·伤害 +20%", "Sigil dmg +20%"],
    ["符·元素强度 +15%（火/水/风/土/雷通用）", "Sigil element power +15%"],
    ["符·攻速 +15%", "Sigil spd +15%"],
    ["符·符箓 +1 道（单道伤害 64%，总量 +28%）", "Sigil · +1 talisman (64% each, total +28%)"],
    ["符师", "Talisman Adept"],
    ["累计击杀 10 只", "10 total kills"],
    ["累计击杀 100 只", "100 total kills"],
    ["累计击杀 500 只", "500 total kills"],
    ["获得基础武器·", "Got base weapon ·"],
    ["血契", "Blood Pact"],
    ["诅咒·玻璃大炮（受伤+50% 伤害+40%）", "Curse · Glass Cannon (+50% taken, +40% dealt)"],
    ["诅咒·禁疗（不能回血 伤害+35%）", "Curse · No Heal (+35% dmg)"],
    ["诅咒·自缚（移速-20% 全伤+25%）", "Curse · Shackled (-20% spd, +25% dmg)"],
    ["诅咒·舍身（生命-30% 全伤+30%）", "Curse · Sacrifice (-30% HP, +30% dmg)"],
    ["诅咒", "Curse"],
    ["跟随灵仆", "Following pet"],
    ["身形缩小（更难被命中）", "Smaller hitbox"],
    ["身法", "Mobility"],
    ["迅捷", "Haste"],
    ["进化 第", "Evolution"],
    ["追踪法球", "Homing orb"],
    ["通关（两关）", "Clear both stages"],
    ["通用·攻速 +8%（三系通用，取值必低于专精）", "Generic atk spd +8% (weaker than spec)"],
    ["道心坚定", "Steadfast"],
    ["铁骨", "Iron Bone"],
    ["锋锐", "Edge"],
    ["雷符", "Thunder Talisman"],
    ["风符", "Wind Talisman"],
    ["飞剑", "Flying Sword"],
    ["首斩妖王", "First King Slain"],
    ["选 1 张（看广告可多选1）", "pick 1 (watch ad for +1)"],
    ["（剩", " ("],
    ["次）", " left)"],
    ["【剑】", "[Sword] "],
    ["【符】", "[Sigil] "],
    ["【灵】", "[Spirit] "],
    ["【体】", "[Body] "],
    ["【通】", "[Generic] "],
    ["【身法】", "[Mobility] "],
    ["【状态】", "[Status] "],
    ["境界 ", "Realm "],
    [" 斩 ", " kills "],
    [" 刻 ", "s "],
    ["每秒回血", "HP regen/s"],
    ["减伤", "Dmg reduction"],
    ["移速", "Move spd"],
    ["剑·剑气", "Sword slash"],
    ["剑气", "slash"],
    ["符箓", "talisman"],
    ["灵仆", "pet"],
    // ===== 图鉴典籍 / 单字标签 =====
    ["《山海经·西山经》：「有兽焉，其状如赤豹，五尾一角，其音如击石，其名曰狰。」出山所见之妖狼，形近狰而群行夜雾，利爪裂石，衔恨而来。", "Classic of Mountains and Seas, West Mountains: \"A beast shaped like a red leopard, five tails, one horn, its cry like striking stone; named Zheng.\" The dire wolves beyond the pass resemble Zheng — they prowl the night fog in packs, claws split rock, and they come bearing a grudge."],
    ["狼首常朝山口而伏——似在守望某物归来。", "The wolf head always lies facing the pass — as if watching for something to return."],
    ["木魅者，古树吸日月之精所化，源出《左传》「魑魅」，《说文》释为「老精物」。干如老叟，枝叶皆兵，盘踞山径而不移。", "The tree wraith is an ancient tree steeped in sun and moon essence. \"Chimei\" appears in the Zuo Zhuan, and the Shuowen glosses it as \"an old spirit\". Trunk like an old man, every branch a weapon, it holds the mountain path and never moves."],
    ["伐木者言，其根下埋着未归樵夫的斧。", "Woodcutters say an unreturned axe lies buried beneath its roots."],
    ["魑魅者，山林川泽之精，形无定质，聚则为触手游魂，散则成雾。古称「魑魅魍魉」，害人于无形。", "Chimei are spirits of hills, forests and waters, without fixed form: gathered they are a soul you can touch, scattered they are mist. The ancients called them chimei-wangliang — they harm the unseen."],
    ["精魅者，草木积年所化，无骨而能浮。其吐纳山川灵气凝为一珠，掷之如电，触者神魂俱震。", "A sprite is grass and wood transformed over long years — boneless, yet it floats. It breathes the land's essence into a pearl and hurls it like lightning; whoever it strikes feels the soul shake."],
    ["赤魃者，旱魃之属，赤身尖角、爪如铁钩，绕身有火环旋转不去。所至地裂生烟，草木尽焦。", "The red drought is kin to the hanba: crimson body, horned head, claws like iron hooks, a ring of fire circling it without end. Where it walks the ground cracks and smokes, every plant scorched."],
    ["赤炎者，火之妖王。或谓得毕方一足之遗火，或谓生于《神异经》火山不尽之木——衔火而啸，所过焦土。今据山口，为万妖之帅。", "Chiyan, demon king of fire. Some say it carries the leftover flame of Bifang; others that it was born from the never-consumed wood of the Shenyi Jing. It howls with fire in its jaws and leaves scorched earth behind. It now holds the pass, commander of ten thousand demons."],
    ["旱魃过境，赤地千里，掘井十丈无水。", "Where the hanba passes, a thousand li burn red and wells dug thirty meters yield nothing."],
    ["夜半溪畔，常闻其声如婴儿啼。", "At midnight by the stream you often hear it cry like an infant."],
    ["传说斩之，山口火种方熄；火种不熄，妖王不死。", "Legend says only by slaying it does the pass's flame die; while the flame burns, the demon king cannot."],
    ["山中人言：见浮光而不知其来，则精魅已在侧。", "Hill folk say: see a glimmer you cannot trace, and the sprite is already beside you."],
    ["《山海经·大荒北经》", "Classic of Mountains and Seas · Great Wilderness North"],
    ["《山海经·西山经》（毕方）·《神异经》（火光兽）", "Classic of Mountains and Seas · West Mountains (Bifang) · Shenyi Jing (Firelight Beast)"],
    ["《左传·宣公三年》", "Zuo Zhuan · Duke Xuan, Year 3"],
    ["《左传》《说文解字》", "Zuo Zhuan · Shuowen Jiezi"],
    ["《搜神记》·山精木魅", "Soushen Ji · mountain sprites and tree wraiths"],
    ["《山海经·西山经》", "Classic of Mountains and Seas · West Mountains"],
    ["第一", "Stage 1"],
    ["第二", "Stage 2"],
    ["第三", "Stage 3"],
    ["攻击", "ATK"],
    ["现有", "have"],
    ["基础", "Basic"],
    ["总量", "total"],
    ["音效：", "SFX: "],
    ["震动：", "Shake: "],
    ["色盲模式：", "Color-blind: "],
    ["开", "On"],
    ["关", "Off"],
    ["剑", "Sword"],
    ["符", "Sigil"],
    ["火", "Fire"],
    ["水", "Water"],
    ["风", "Wind"],
    ["土", "Earth"],
    ["雷", "Thunder"],
    ["灵", "Spirit"],
    ["图内留白多", "lots of empty space in the frame"],
    ["游戏里看着偏小", "looks small in-game"],
    ["贴纸感", "sticker-like"],
    ["旱魃", "hanba"],
    ["状态", "Status"],
    ["一", "I"],
    ["二", "II"],
    ["三", "III"],
    ["道", "path"],
    ["只", " pets"],
    ["通", "Gen"],
    ["体", "Body"],
  ];

  var lang = (function () {
    try {
      var q = (location.search.match(/[?&]lang=([a-zA-Z-]+)/) || [])[1];
      if (q) return q.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
      var n = (navigator.language || 'zh').toLowerCase();
      return n.indexOf('zh') === 0 ? 'zh' : 'en';
    } catch (e) { return 'zh'; }
  })();

  // 长句优先，避免短词先命中
  var sorted = ZH.slice().sort(function (a, b) { return b[0].length - a[0].length; });

  function apply(s) {
    if (lang === 'zh' || typeof s !== 'string' || !s) return s;
    var out = s;
    for (var i = 0; i < sorted.length; i++) {
      var zh = sorted[i][0];
      if (out.indexOf(zh) !== -1) out = out.split(zh).join(sorted[i][1]);
    }
    return out;
  }

  window.I18N = { lang: lang, apply: apply, phrases: ZH };

  // ① canvas 文字
  try {
    var proto = CanvasRenderingContext2D.prototype;
    var origFill = proto.fillText, origStroke = proto.strokeText;
    proto.fillText = function (t, x, y, mw) {
      t = apply(t);
      return mw === undefined ? origFill.call(this, t, x, y) : origFill.call(this, t, x, y, mw);
    };
    proto.strokeText = function (t, x, y, mw) {
      t = apply(t);
      return mw === undefined ? origStroke.call(this, t, x, y) : origStroke.call(this, t, x, y, mw);
    };
  } catch (e) {}

  // ② DOM 文本节点
  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      var v = node.nodeValue;
      if (v && /[\u4e00-\u9fff]/.test(v)) {
        var nv = apply(v);
        if (nv !== v) node.nodeValue = nv;
      }
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE') return;
    for (var i = 0; i < node.childNodes.length; i++) walk(node.childNodes[i]);
  }

  function translateDom() {
    if (lang === 'zh') return;
    try { walk(document.body); } catch (e) {}
  }

  // ③ title + 首屏
  function applyAll() {
    if (lang === 'zh') return;
    try { document.title = apply(document.title); } catch (e) {}
    translateDom();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyAll);
  } else { applyAll(); }

  // 动态界面（innerHTML 重绘）用观察器兜住
  try {
    new MutationObserver(function (muts) {
      if (lang === 'zh') return;
      for (var i = 0; i < muts.length; i++) {
        walk(muts[i].target);
        for (var j = 0; j < muts[i].addedNodes.length; j++) walk(muts[i].addedNodes[j]);
      }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  } catch (e) {}
})();
