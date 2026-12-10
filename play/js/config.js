/* config.js — 竖屏切片数值（外置，便于调） */
(function (r) {
  r.CONFIG = Object.assign(r.CONFIG || {}, {
    AdProvider: 'fake',
    W: 390, H: 844,           // 竖屏 9:16
    PSPEED: 130, FIRE_CD: 0.7, SPAWN_IVL: 0.6, PROJ_SPEED: 420,
    colors: { bg:'#141821', player:'#5fd0ff', enemy:'#ff6b8a', proj:'#ffe066', exp:'#8affc1', ui:'#f2e9da' }
  });
})(typeof window !== 'undefined' ? window : globalThis);
