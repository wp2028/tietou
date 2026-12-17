/* 模拟小红书容器 API（仅测试用） */
(function () {
  var store = {}, calls = [];
  try { store = JSON.parse(sessionStorage.getItem('__xhsmock') || '{}'); } catch (e) { store = {}; }
  function p(v) { return new Promise(function (r) { setTimeout(function () { r(v); }, 20); }); }
  window.__xhsCalls = calls;
  window.xhs = {
    launchOptions: { miniToolEnv: { buildVersion: '9562004' } },
    miniTool: {
      getLaunchOptions: function () { calls.push(['getLaunchOptions']); return p({ miniToolEnv: { buildVersion: '9562004' } }); },
      setStorage: function (o) { calls.push(['setStorage', o.key, o.data]); store[o.key] = o.data; sessionStorage.setItem('__xhsmock', JSON.stringify(store)); return p({}); },
      getStorage: function (o) { calls.push(['getStorage', o.key]); return p({ data: store[o.key] === undefined ? '' : store[o.key] }); },
      getWindowInfo: function () { calls.push(['getWindowInfo']); return p({ pixelRatio: 3, windowWidth: innerWidth, windowHeight: innerHeight, safeArea: { left: 0, top: 47, right: innerWidth, bottom: innerHeight - 34, width: innerWidth, height: innerHeight - 81 }, menuButtons: { capsule: { left: innerWidth - 97, top: 51, right: innerWidth - 10, bottom: 83, width: 87, height: 32 } } }); },
      postNote: function (o) { window.__lastNote = o; calls.push(['postNote', o.title, o.content.length, o.pageType, o.mediaInfo.image_resources[0].url.slice(0, 30)]); return p({}); },
      setKeepScreenOn: function (o) { calls.push(['setKeepScreenOn', o.keepScreenOn]); return p({}); },
      vibrateShort: function (o) { calls.push(['vibrateShort', o.type]); return p({}); },
      writeTempFile: function (o) { calls.push(['writeTempFile']); return p({ filePath: '/tmp/x.png' }); }
    }
  };
})();
