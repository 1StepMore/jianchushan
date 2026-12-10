/* config.js — 竖屏切片数值（外置，便于调） */
(function (r) {
  r.CONFIG = Object.assign(r.CONFIG || {}, {
    AdProvider: 'fake',
    W: 390, H: 844,           // 竖屏 9:16
    PSPEED: 130, FIRE_CD: 0.7, SPAWN_IVL: 0.6, PROJ_SPEED: 420,
    // —— 数值策划 v1：密度控制器 + 自适应敌血（详见 design/数值策划-剑出山-v1.md）——
    TGT0:10, TGT_MAX:36, TGT_RAMP:480,   // 屏幕目标怪量 10→36/480s
    EHP0:14, EHP_DPS:0.05,               // 敌血 = EHP0 + EHP_DPS*玩家DPS（自适应）
    BOSS_T:210, BOSS_HP_MUL:22, MAXHP0:160,
    colors: { bg:'#141821', player:'#5fd0ff', enemy:'#ff6b8a', proj:'#ffe066', exp:'#8affc1', ui:'#f2e9da' }
  });
})(typeof window !== 'undefined' ? window : globalThis);
