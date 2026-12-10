/* ============================================================
 * 暖香小屋 H5 · 存档平台 Driver（storage.js）
 * 依据各平台官方存档 API（见 platform-docs/02、03）：
 *   - CrazyGames : CrazyGames.SDK.data.getItem/setItem/removeItem （同步，同 localStorage 语义）
 *   - GamePix    : GamePix(.SDK).getItem/setItem/removeItem        （同步）
 *   - Y8         : y8Sdk.saveData/loadData/removeData              （异步；本地 localStorage 兜底 + flush）
 *   - TapTap     : tap 云存档/文件                                  （异步；本地 localStorage 兜底）
 *   - Poki / GameDistribution / GameMonetize / fake : localStorage（或内存兜底）
 * 设计：同步 getItem/setItem/removeItem 作"工作档"（游戏逻辑是同步存读档）；
 *       平台原生 store 若为同步则直接用作 backend；异步平台( Y8/TapTap )用 localStorage 兜底 + cloud.flush/hydrate 异步镜像。
 *       无任何 SDK 时干净降级到 localStorage，再降内存，绝不抛错。
 * ============================================================ */
(function () {
  'use strict';

  function createMemoryStorage() {
    const map = Object.create(null);
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
      setItem: function (k, v) { map[k] = String(v); },
      removeItem: function (k) { delete map[k]; },
      clear: function () { for (const k in map) delete map[k]; }
    };
  }

  function resolveLocal(scope) {
    try {
      const ls = scope && scope.localStorage;
      if (!ls) return { storage: createMemoryStorage(), available: false };
      const probe = '__nxxw_probe__';
      ls.setItem(probe, '1');
      ls.removeItem(probe);
      return { storage: ls, available: true };
    } catch (e) {
      return { storage: createMemoryStorage(), available: false };
    }
  }

  // 把平台同步 store 包成防御式 getItem/setItem/removeItem（字符串语义 + try/catch）
  function wrap(o) {
    return {
      getItem: function (k) { try { var v = o.getItem(k); return (v == null) ? null : String(v); } catch (e) { return null; } },
      setItem: function (k, v) { try { o.setItem(k, String(v)); } catch (e) { /* 降级由调用方处理 */ } },
      removeItem: function (k) { try { o.removeItem(k); } catch (e) {} }
    };
  }

  function detectPlatform(scope) {
    scope = scope || (typeof window !== 'undefined' ? window : globalThis);
    if (scope.CrazyGames && scope.CrazyGames.SDK && scope.CrazyGames.SDK.data) return 'crazygames';
    if (scope.GamePix || scope.GamePixSDK) return 'gamepix';
    if (scope.y8Sdk || (scope.y8 && (scope.y8.saveData || scope.y8.sdk))) return 'y8';
    if (scope.tap && (scope.tap.getCloudSaveManager || scope.tap.getFileSystemManager)) return 'taptap';
    if (scope.PokiSDK) return 'poki';
    if (scope.gdsdk) return 'gamedistribution';
    return 'fake';
  }

  function makeStorage(scope) {
    scope = scope || (typeof window !== 'undefined' ? window : globalThis);
    const platform = detectPlatform(scope);
    const local = resolveLocal(scope);

    // CrazyGames：SDK.data 同步，直接用作 backend
    if (platform === 'crazygames') {
      const d = scope.CrazyGames.SDK.data;
      if (d && typeof d.setItem === 'function') {
        return { platform: platform, available: true, storage: wrap(d), cloud: null };
      }
    }

    // GamePix：GamePix(.SDK) 同步，直接用作 backend
    if (platform === 'gamepix') {
      const gp = scope.GamePix || scope.GamePixSDK;
      if (gp && typeof gp.setItem === 'function') {
        return { platform: platform, available: true, storage: wrap(gp), cloud: null };
      }
    }

    // Y8：异步 saveData/loadData → localStorage 工作档 + cloud.flush/hydrate
    if (platform === 'y8') {
      return {
        platform: platform, available: local.available, storage: local.storage,
        cloud: {
          flush: function (key, value) {
            try {
              if (scope.y8Sdk && scope.y8Sdk.saveData) return scope.y8Sdk.saveData({ key: key, value: value, retries: false });
              if (scope.y8 && scope.y8.saveData) return scope.y8.saveData(key, value);
            } catch (e) {}
            return null;
          },
          hydrate: function (key) {
            try { if (scope.y8Sdk && scope.y8Sdk.loadData) return scope.y8Sdk.loadData({ key: key }); } catch (e) {}
            return null;
          }
        }
      };
    }

    // TapTap：云存档/文件异步 → localStorage 工作档 + 兜底 flush/hydrate
    if (platform === 'taptap') {
      return {
        platform: platform, available: local.available, storage: local.storage,
        cloud: {
          flush: function (key, value) {
            try { if (scope.tap && scope.tap.writeFileSync) scope.tap.writeFileSync('tapfile://usr/' + key, String(value)); } catch (e) {}
            return null;
          },
          hydrate: function (key) {
            try { if (scope.tap && scope.tap.readFileSync) return scope.tap.readFileSync('tapfile://usr/' + key, 'utf8'); } catch (e) {}
            return null;
          }
        }
      };
    }

    // Poki / GameDistribution / GameMonetize / fake：localStorage（Poki 账号体系自动同步）
    return { platform: platform, available: local.available, storage: local.storage, cloud: null };
  }

  var api = { detectPlatform: detectPlatform, makeStorage: makeStorage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HermesStorage = api;
  else if (typeof globalThis !== 'undefined') globalThis.HermesStorage = api;
})();