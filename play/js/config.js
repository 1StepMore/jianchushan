/* config.js — 竖屏切片数值（外置，便于调） */
(function (r) {
  r.CONFIG = Object.assign(r.CONFIG || {}, {
    AdProvider: 'fake',
    W: 390, H: 844,           // 竖屏 9:16
    PSPEED: 130, FIRE_CD: 0.7, SPAWN_IVL: 0.6, PROJ_SPEED: 420,
    // —— 数值策划 v1：密度控制器 + 自适应敌血（详见 design/数值策划-剑出山-v1.md）——
    TGT0:10, TGT_MAX:36, TGT_RAMP:480,   // 屏幕目标怪量 10→36/480s
    EHP0:14, EHP_DPS:0.05, EHP_DPS_STAGE:0.12, // 敌血 = EHP0 + (EHP_DPS + (STAGE-1)*EHP_DPS_STAGE)*D
                                               // 第1关保持0.05(可过); 每+1关系数+0.12 → 高关自然治割草
    BOSS_T:75, BOSS_HP_MUL:22, MAXHP0:160,
    // —— Boss 解耦 + 关卡 ramp（模型B，可开关）——
    BOSS_MODE:'decoupled',   // 'decoupled'=按本关期望D定血(治流派失衡/方向反) | 'adaptive'=旧全自适应
    BOSS_REF_D:150,          // 本关"期望DPSproxy"基准(第1关)
    BOSS_K_REF:0.6,          // 单体命中效率基准
    BOSS_TTK_TGT:45,         // 普通Boss目标TTK(秒)
    BOSS_TTK_MILE:55,        // 每5关里程碑Boss目标TTK(秒)→造墙
    BOSS_RAMP:0.10,          // 每过一关期望D×1.10（关卡ramp）
    STAGE:1,                 // 当前关卡序号(单关垂直切片=1)

    colors: { bg:'#141821', player:'#5fd0ff', enemy:'#ff6b8a', proj:'#ffe066', exp:'#8affc1', ui:'#f2e9da' }
  });
})(typeof window !== 'undefined' ? window : globalThis);
