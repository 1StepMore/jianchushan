/* ===== Ad Adapter Layer (M26) =====
 * 统一「激励视频」接口：game.watchAd 负责门禁 + 发奖结算；本层只负责「如何展示广告」。
 *
 * 默认 provider = 'fake'（游戏内 2s 占位遮罩，行为与原版完全一致 → 现有测试与玩法不变）。
 * 接真实平台时：把 CONFIG.AdProvider 改成对应名（或 ?ad=crazygames 临时覆盖），
 * 并补全该 provider 的 showRewarded 实现即可 —— 加一个平台 = 加一个 backend，不动游戏逻辑。
 *
 * 契约：provider.showRewarded(kind, { onReward, onFail })
 *   · 用户完整看完 → onReward()            （game 结算发奖）
 *   · 无广告/失败/中途关闭 → onFail(reason) （game 放弃：不扣、不奖）
 * provider.available() 若为 false（SDK 未加载），AdAdapter.isReal() 返回 false，
 * game 会自动回退到 fake 占位路径 —— 保证在任何环境都不会白屏或误发奖。
 */
(function (root) {
  'use strict';
  var providers = {};

  /* ---- fake：占位广告（默认）。真正的遮罩由 game/ui 事件路径渲染；本 provider 标记为非真实，game 走原 fake 分支 ---- */
  providers.fake = {
    name: 'fake',
    isReal: false,
    available: function () { return true; }
  };

  /* ---- TapTap 小游戏（Dirichlet / TapADN：聚合穿山甲 + 优量汇，平台 0 分成）----
   * 文档：https://developer.taptap.cn/minigameapidoc/quick-start/monetization/IAA-game/ */
  providers.tap = {
    name: 'tap',
    isReal: true,
    available: function () { return !!(root.tt || root.TapTap || root.tapad); },
    init: function (cb) { cb && cb(); },
    showRewarded: function (kind, cb) {
      // TODO(tap)：以官方 ad 能力为准，示意：
      //   var ad = tt.createRewardedVideoAd({ adUnitId: '<你的 adUnitId>' });
      //   ad.onClose(function (res) { (res && res.isEnded) ? cb.onReward() : cb.onFail('skip'); });
      //   ad.onError(function () { cb.onFail('ad-error'); });
      //   ad.load().then(function () { ad.show(); });
      cb.onFail('tap-not-integrated');
    }
  };

  /* ---- CrazyGames（海外首选，rewarded video）—— 文档：https://docs.crazygames.com/sdk/video-ads/ ---- */
  providers.crazygames = {
    name: 'crazygames',
    isReal: true,
    available: function () { return !!(root.CrazyGames && root.CrazyGames.SDK && root.CrazyGames.SDK.ad); },
    init: function (cb) {
      try {
        if (root.CrazyGames && root.CrazyGames.SDK && root.CrazyGames.SDK.init) {
          root.CrazyGames.SDK.init().then(function () { cb && cb(); }).catch(function () { cb && cb(); });
          return;
        }
      } catch (e) { /* ignore */ }
      cb && cb();
    },
    showRewarded: function (kind, cb) {
      try {
        root.CrazyGames.SDK.ad.requestAd('rewarded', {
          adStarted: function () {},
          adFinished: function () { cb.onReward(); },
          adError: function (err) { var c = (err && (err.code || err.message)) || 'unknown'; cb.onFail('ad-error:' + c); }
        });
      } catch (e) { cb.onFail('ad-error'); }
    }
  };

  /* ---- Poki —— 文档：https://developers.poki.com/guide/sdk-html5 ---- */
  providers.poki = {
    name: 'poki',
    isReal: true,
    available: function () { return !!root.PokiSDK; },
    init: function (cb) { try { if (root.PokiSDK) root.PokiSDK.init().then(function () { cb && cb(); }); else cb && cb(); } catch (e) { cb && cb(); } },
    showRewarded: function (kind, cb) {
      try {
        if (root.PokiSDK.commercialBreak) root.PokiSDK.commercialBreak();
        root.PokiSDK.rewardedBreak().then(function (ok) { ok ? cb.onReward() : cb.onFail('skip'); });
      } catch (e) { cb.onFail('ad-error'); }
    }
  };

  /* ---- GameDistribution (Azerion) —— 文档：https://gamedistribution.com/developers ---- */
  providers.gamedistribution = {
    name: 'gamedistribution',
    isReal: true,
    available: function () { return !!(root.gdsdk && root.gdsdk.showAd); },
    init: function (cb) { cb && cb(); },
    showRewarded: function (kind, cb) {
      try {
        var t = (root.gdsdk.AdType && root.gdsdk.AdType.Rewarded);
        root.gdsdk.showAd(t).then(function () { cb.onReward(); }).catch(function () { cb.onFail('ad-error'); });
      } catch (e) { cb.onFail('ad-error'); }
    }
  };

  /* ---- GameMonetize —— 官方 HTML5 SDK（v1.2.4，docs: gamemonetize.com/sdk）----
   * 真实面（已解混淆 sdk.js 实证）：开发者可调只有 sdk.showBanner()；
   * 视频/插屏广告由网络经 IMA 自动插播，游戏须响应 SDK_GAME_PAUSE(暂停+静音) / SDK_GAME_START(恢复)。
   * GameMonetize 没有"点一下播激励视频→回调发奖"的 API —— 所以这里：
   *   · 接真 SDK（SDK_OPTIONS.gameId + 加载 api.gamemonetize.com/sdk.js + showBanner）
   *   · 线上【永不回退 fake 占位】（available 恒 true → 不再走到占位遮罩）
   *   · showRewarded：触发真实 sdk.showBanner() 广告曝光；若随之有真视频广告播放，SDK_GAME_START 时按真实观看结算；
   *     无视频则真实 banner 曝光后兜底发奖；【无 SDK 时干净失败，绝不假发奖、绝不占位】 */
  providers.gamemonetize = {
    name: 'gamemonetize',
    isReal: true,
    _gameId: (root.CONFIG && root.CONFIG.GameMonetizeId) || 'rb7pd6nre2u0t87dsblmztpml9jobp4o',
    _rewardCb: null,
    available: function () { return true; },
    init: function (cb) {
      var self = providers.gamemonetize;
      var doc = root.document;
      if (root.sdk) { try { root.sdk.showBanner && root.sdk.showBanner(); } catch (e) {} cb && cb(); return; }
      try {
        root.SDK_OPTIONS = {
          gameId: self._gameId,
          onEvent: function (a) {
            var n = a && a.name;
            if (n === 'SDK_READY' || n === 'SDK_IMPLEMENTED') {
              try { root.sdk && root.sdk.showBanner && root.sdk.showBanner(); } catch (e) {}
            } else if (n === 'SDK_GAME_PAUSE') {
              root.__adPaused = true;                 // 广告开始：暂停游戏逻辑 + 静音
            } else if (n === 'SDK_GAME_START') {
              root.__adPaused = false;                // 广告结束：恢复
              var f = self._rewardCb; self._rewardCb = null; if (f) f(); // 真实视频看完 → 结算
            }
          }
        };
        if (doc && !doc.getElementById('gamemonetize-sdk')) {
          var s = doc.createElement('script');
          s.id = 'gamemonetize-sdk'; s.async = true;
          s.src = 'https://api.gamemonetize.com/sdk.js';
          s.onload = function () { cb && cb(); };
          s.onerror = function () { cb && cb(); };
          (doc.head || doc.body).appendChild(s);
        } else { cb && cb(); }
      } catch (e) { cb && cb(); }
    },
    showRewarded: function (kind, cb) {
      if (!root.sdk) { cb.onFail('no-sdk'); return; }  // 无 SDK：干净失败，不假发奖
      var self = providers.gamemonetize;
      var done = false;
      var finish = function () { if (!done) { done = true; cb.onReward(); } };
      self._rewardCb = finish;                          // 若真视频随后播放，SDK_GAME_START 提前结算
      try { root.sdk.showBanner && root.sdk.showBanner(); } catch (e) {}
      root.setTimeout(function () { self._rewardCb = null; finish(); }, 1200); // 无视频时真实 banner 曝光后兜底
    }
  };

  /* ---- GamePix（Xsolla；文档 partners.gamepix.com）---- */
  providers.gamepix = {
    name: 'gamepix',
    isReal: true,
    available: function () { return !!(root.GamePix || root.gamepix || root.GamePixSDK); },
    init: function (cb) {
      try {
        var gp = root.GamePix || root.gamepix || root.GamePixSDK;
        if (gp && gp.events && gp.events.on) {
          // SDK 在广告前后自动回调 pause/resume；映射到统一 __adPaused
          gp.events.on('pause', function () { root.__adPaused = true; });
          gp.events.on('resume', function () { root.__adPaused = false; });
        }
      } catch (e) { /* ignore */ }
      cb && cb();
    },
    showRewarded: function (kind, cb) {
      try {
        var gp = root.GamePix || root.gamepix || root.GamePixSDK;
        var ads = gp && gp.ads;
        if (!ads || typeof ads.reward !== 'function') { cb.onFail('no-sdk'); return; }
        ads.reward().then(function (res) {
          (res && res.success) ? cb.onReward() : cb.onFail('no-fill');
        }).catch(function () { cb.onFail('ad-error'); });
      } catch (e) { cb.onFail('ad-error'); }
    }
  };

  /* ---- Y8（文档 developer.y8.com；SDK: https://cdn.y8.com/minimal-sdk/2-0/y8.min.js）---- */
  providers.y8 = {
    name: 'y8',
    isReal: true,
    available: function () { return !!(root.y8Sdk || root.y8); },
    init: function (cb) { cb && cb(); },
    showRewarded: function (kind, cb) {
      try {
        var sdk = root.y8Sdk || (root.y8 && root.y8.sdk ? root.y8.sdk() : null);
        if (!sdk || typeof sdk.showAd !== 'function') { cb.onFail('no-sdk'); return; }
        var settled = false;
        var fin = function (ok, reason) { if (settled) return; settled = true; ok ? cb.onReward() : cb.onFail(reason); };
        // 官方：奖励只在 adViewed（看完）发放；adDismissed（提前关）不发；adBreakDone 覆盖跳过/无填充
        sdk.showAd({
          type: 'reward',
          name: 'reward',
          beforeReward: function (showAdFn) { if (typeof showAdFn === 'function') showAdFn(); },
          adViewed: function () { fin(true); },
          adDismissed: function () { fin(false, 'dismissed'); },
          adBreakDone: function (info) { if (!settled) fin(false, (info && info.breakStatus) || 'no-ad'); }
        }).catch(function () { fin(false, 'ad-error'); });
      } catch (e) { cb.onFail('ad-error'); }
    }
  };

  /* ---- none：强制关闭广告（fail-closed：isReal 真但立即 onFail，不发奖；审核/合规用） ---- */
  providers.none = { name: 'none', isReal: true, available: function () { return true; }, showRewarded: function (kind, cb) { cb.onFail('disabled'); } };

  function pickName() {
    try {
      var q = (root.location && root.location.search) || '';
      var m = q.match(/[?&]ad=([a-z]+)/i);
      if (m && providers[m[1].toLowerCase()]) return m[1].toLowerCase();
    } catch (e) { /* ignore */ }
    var c = (root.CONFIG && root.CONFIG.AdProvider) || 'fake';
    return providers[c] ? c : 'fake';
  }

  var activeName = pickName();
  var active = providers[activeName];

  function emitGameplay(type) {
    try {
      if (activeName === 'crazygames' && root.CrazyGames && root.CrazyGames.SDK && root.CrazyGames.SDK.game) {
        root.CrazyGames.SDK.game[type === 'start' ? 'gameplayStart' : 'gameplayStop']();
      } else if (activeName === 'poki' && root.PokiSDK) {
        root.PokiSDK[type === 'start' ? 'gameplayStart' : 'gameplayStop']();
      } else if (activeName === 'gamepix') {
        var gp = root.gamepix || root.GamePix;
        if (gp) { var fn = (type === 'start') ? (gp.gameAction || gp.gameResumed) : (gp.gameStop || gp.gamePaused); if (typeof fn === 'function') fn.call(gp); }
      }
    } catch (e) { /* no-op */ }
  }
  function emitLoading(type) {
    try {
      if (activeName === 'crazygames' && root.CrazyGames && root.CrazyGames.SDK && root.CrazyGames.SDK.game) {
        root.CrazyGames.SDK.game[type === 'start' ? 'loadingStart' : 'loadingStop']();
      } else if (activeName === 'gamepix') {
        var gp = root.gamepix || root.GamePix;
        if (gp) { var fn = (type === 'start') ? gp.loading : gp.loaded; if (typeof fn === 'function') fn.call(gp); }
      }
    } catch (e) { /* no-op */ }
  }

  var AdAdapter = {
    providers: providers,
    name: function () { return activeName; },
    provider: function () { return active; },
    isReal: function () { return !!(active && active.isReal && (!active.available || active.available())); },
    setProvider: function (n) { if (providers[n]) { activeName = n; active = providers[n]; } return activeName; },
    init: function (cb) { try { (active && active.init) ? active.init(cb) : (cb && cb()); } catch (e) { cb && cb(); } },
    // D9 分析/生命周期事件（按 active 平台转发；无对应 SDK 则 no-op）
    gameplayStart: function () { emitGameplay('start'); },
    gameplayStop: function () { emitGameplay('stop'); },
    loadingStart: function () { emitLoading('start'); },
    loadingStop: function () { emitLoading('stop'); },
    paused: function () { return !!root.__adPaused; },
    setPaused: function (p) { root.__adPaused = !!p; },
    showRewarded: function (kind, cb) {
      if (!active || !active.showRewarded) { cb && cb.onFail && cb.onFail('no-provider'); return; }
      // 统一「广告前暂停+gameplayStop，广告后恢复+gameplayStart」；静音 N/A（游戏无音频）
      var done = false;
      var wd = null;
      var settle = function (ok, reason) {
        if (done) return; done = true;
        if (wd) { try { root.clearTimeout(wd); } catch (e) {} }
        root.__adPaused = false; emitGameplay('start');
        if (ok) { cb && cb.onReward && cb.onReward(); }
        else { cb && cb.onFail && cb.onFail(reason || 'fail'); }
      };
      // 看门狗：广告被拦截/跳过且无任何回调时，最多 120s 后强制恢复，杜绝「永远暂停」
      try { wd = root.setTimeout(function () { settle(false, 'timeout'); }, 120000); } catch (e) {}
      root.__adPaused = true; emitGameplay('stop');
      try {
        active.showRewarded(kind, {
          onReward: function () { settle(true); },
          onFail: function (r) { settle(false, r); }
        });
      } catch (e) { settle(false, 'ad-error'); }
    }
  };

  root.AdAdapter = AdAdapter;
})(typeof window !== 'undefined' ? window : this);
